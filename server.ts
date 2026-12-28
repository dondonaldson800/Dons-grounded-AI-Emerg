import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { execFile } from "child_process";
import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_MODEL = "gemini-3.8-flash";
const FAST_MODEL = "gemini-3.5-flash-lite";
const THINKING_MODEL = "gemini-3.1-pro-preview";

function getAIClient(customKey?: string) {
  const apiKey = (customKey || process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("Gemini API key is not configured on the server or in the request header.");
  }
  return new GoogleGenAI({ apiKey });
}

function buildChatContents(history: any[], currentParts: any[]) {
  const turns: Array<{ role: "user" | "model"; parts: any[] }> = [];
  if (Array.isArray(history)) {
    for (const item of history) {
      const text = typeof item?.text === "string" ? item.text.trim() : "";
      if (!text) continue;
      const role: "user" | "model" = item.role === "user" ? "user" : "model";
      // Skip leading model welcome greetings so multi-turn contents start with a user turn
      if (turns.length === 0 && role === "model") continue;
      turns.push({ role, parts: [{ text }] });
    }
  }
  turns.push({ role: "user", parts: currentParts });
  return turns;
}

function isAuthorizedBuildRequest(providedToken: string | undefined): boolean {
  const expectedToken = process.env.ADMIN_BUILD_TOKEN;
  if (!expectedToken || !providedToken) return false;
  const expectedBuf = Buffer.from(expectedToken);
  const providedBuf = Buffer.from(providedToken);
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Body parser with 50mb limit for multimodal images & audio
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Allow Capacitor/mobile clients to call hosted /api/gemini/* endpoints when VITE_API_BASE_URL is configured
  app.use("/api", (req, res, next) => {
    const allowedOrigin = (process.env.CORS_ALLOWED_ORIGIN || "*").trim();
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,x-gemini-api-key,x-admin-build-token");
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    next();
  });

  // Serve static files from public directory
  app.use(express.static("public"));

  // API Health & Status
  app.get("/api/health", (req, res) => {
    const hasKey = Boolean((process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim());
    res.json({
      status: "ok",
      message: "Don's Empire Backend is Live",
      geminiConfigured: hasKey
    });
  });

  app.get("/api/gemini/status", (req, res) => {
    const hasKey = Boolean((process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim());
    res.json({ configured: hasKey });
  });

  // Server-side Gemini Chat Proxy
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const customKey = ((req.headers["x-gemini-api-key"] as string) || "").trim();
      const ai = getAIClient(customKey);
      const { message, history, options = {} } = req.body;

      let modelName = options.model || (options.thinking ? THINKING_MODEL : DEFAULT_MODEL);
      if (options.lowLatency) modelName = FAST_MODEL;

      const config: any = {};
      if (options.thinking) {
        config.thinkingConfig = { thinkingLevel: "HIGH" };
      }
      if (options.search) {
        config.tools = [{ googleSearch: {} }];
      }

      const parts: any[] = [{ text: message || "Hello" }];
      if (options.attachments && Array.isArray(options.attachments)) {
        options.attachments.forEach((att: any) => {
          if (att.data && att.mimeType) {
            parts.push({ inlineData: { data: att.data, mimeType: att.mimeType } });
          }
        });
      }

      const contents = buildChatContents(history, parts);

      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config
        });

        res.json({
          text: response.text || "No response received.",
          modelUsed: modelName,
          groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
        });
      } catch (primaryErr: any) {
        console.warn(`Primary chat with ${modelName} failed, retrying with ${FAST_MODEL}:`, primaryErr?.message);
        const fallbackResponse = await ai.models.generateContent({
          model: FAST_MODEL,
          contents,
          config: options.search ? { tools: [{ googleSearch: {} }] } : {}
        });

        res.json({
          text: fallbackResponse.text || "No response received.",
          modelUsed: `${FAST_MODEL} (fallback)`,
          groundingChunks: fallbackResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || []
        });
      }
    } catch (err: any) {
      console.error("Chat error in server:", err);
      res.status(500).json({ error: err?.message || "Failed to generate chat response" });
    }
  });

  // Server-side Universal Empire Tools (For all 20 apps)
  app.post("/api/gemini/universal", async (req, res) => {
    try {
      const customKey = ((req.headers["x-gemini-api-key"] as string) || "").trim();
      const ai = getAIClient(customKey);
      const { systemInstruction, domainContext, query, searchGrounding } = req.body;

      const config: any = {
        systemInstruction: systemInstruction || "You are an expert AI assistant."
      };
      if (searchGrounding) {
        config.tools = [{ googleSearch: {} }];
      }

      const contents = `${domainContext ? `Domain: ${domainContext}\n\n` : ""}${query || ""}`;

      let responseText = "";
      let links: any[] = [];

      try {
        const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents,
          config
        });
        responseText = response.text || "No analysis generated.";
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        links = groundingChunks.map((chunk: any) => ({
          title: chunk.web?.title || "Reference",
          uri: chunk.web?.uri
        })).filter((l: any) => l.uri);
      } catch (err: any) {
        console.warn(`Universal prompt retry with ${FAST_MODEL}:`, err?.message);
        const response = await ai.models.generateContent({
          model: FAST_MODEL,
          contents,
          config: { systemInstruction: config.systemInstruction }
        });
        responseText = response.text || "No analysis generated.";
      }

      res.json({ text: responseText, links });
    } catch (err: any) {
      console.error("Universal app generation error in server:", err);
      res.status(500).json({ error: err?.message || "Generation error" });
    }
  });

  // Server-side Image Generator
  app.post("/api/gemini/image", async (req, res) => {
    try {
      const customKey = ((req.headers["x-gemini-api-key"] as string) || "").trim();
      const ai = getAIClient(customKey);
      const { prompt, aspectRatio = "1:1", size = "1K" } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-image",
          contents: { parts: [{ text: prompt }] },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio as any,
              imageSize: size as any
            }
          }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            return res.json({ imageUrl: `data:image/png;base64,${part.inlineData.data}` });
          }
        }
        throw new Error("No image data returned from model");
      } catch (primaryErr: any) {
        console.warn("gemini-3.1-flash-image failed, trying gemini-3.1-flash-lite-image:", primaryErr?.message);
        const fallback = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite-image",
          contents: { parts: [{ text: prompt }] }
        });
        for (const part of fallback.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            return res.json({ imageUrl: `data:image/png;base64,${part.inlineData.data}` });
          }
        }
        throw primaryErr;
      }
    } catch (err: any) {
      console.error("Image generation error in server:", err);
      res.status(500).json({ error: err?.message || "Failed to generate image" });
    }
  });

  // Server-side Search Grounding
  app.post("/api/gemini/search", async (req, res) => {
    try {
      const customKey = ((req.headers["x-gemini-api-key"] as string) || "").trim();
      const ai = getAIClient(customKey);
      const { query } = req.body;

      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: query || "Trending tech news",
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const links = groundingChunks.map((chunk: any) => ({
        title: chunk.web?.title || "Reference",
        uri: chunk.web?.uri
      })).filter((l: any) => l.uri);

      res.json({
        text: response.text || "",
        links
      });
    } catch (err: any) {
      console.error("Search grounding error:", err);
      res.status(500).json({ error: err?.message || "Failed to search" });
    }
  });

  // Server-side Maps Grounding
  app.post("/api/gemini/maps", async (req, res) => {
    try {
      const customKey = ((req.headers["x-gemini-api-key"] as string) || "").trim();
      const ai = getAIClient(customKey);
      const { query, location } = req.body;

      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: query || "Find places nearby",
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: location ? {
            retrievalConfig: {
              latLng: {
                latitude: location.lat,
                longitude: location.lng
              }
            }
          } : undefined
        }
      });

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const links = groundingChunks.map((chunk: any) => ({
        title: chunk.maps?.title || "Place",
        uri: chunk.maps?.uri
      })).filter((l: any) => l.uri);

      res.json({
        text: response.text || "",
        links
      });
    } catch (err: any) {
      console.error("Maps grounding error:", err);
      res.status(500).json({ error: err?.message || "Failed to search maps" });
    }
  });

  // Authenticated EAS Build Trigger (requires ADMIN_BUILD_TOKEN in server environment)
  app.post("/api/build", (req, res) => {
    if (!process.env.ADMIN_BUILD_TOKEN) {
      return res.status(503).json({ error: "Build endpoint disabled: ADMIN_BUILD_TOKEN is not configured" });
    }
    const providedToken = req.headers["x-admin-build-token"] as string | undefined;
    if (!isAuthorizedBuildRequest(providedToken)) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = process.env.EXPO_TOKEN;
    if (!token) {
      return res.status(400).json({ error: "EXPO_TOKEN not found in server environment" });
    }

    console.log("Triggering authenticated EAS Build...");
    execFile(
      "npx",
      ["eas", "build", "--platform", "android", "--profile", "preview", "--non-interactive"],
      { env: { ...process.env, EXPO_TOKEN: token } },
      (error) => {
        if (error) {
          console.error(`Build error: ${error.message}`);
        }
      }
    );

    res.json({ status: "Build triggered" });
  });

  // Empire stats
  app.get("/api/empire/stats", (req, res) => {
    res.json({
      totalUsers: 1250,
      activeNodes: 42,
      empireValue: "1.2B Credits"
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Don's Empire Server running on http://localhost:${PORT}`);
  });
}

startServer();
