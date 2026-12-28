import { GoogleGenAI, Modality, ThinkingLevel } from "@google/genai";

const API_KEY_STORAGE = 'gemini_api_key';
const API_BASE_URL_STORAGE = 'empire_api_base_url';

export const isNativeCapacitor = (): boolean => {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return Boolean(cap.isNativePlatform());
  }
  return cap.getPlatform?.() === 'android' || cap.getPlatform?.() === 'ios';
};

// Shared utility to handle base64 encoding if needed manually
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = error => reject(error);
  });
};

export const getCustomApiKey = (): string => {
  let stored = '';
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      stored = (localStorage.getItem(API_KEY_STORAGE) || '').trim();
    }
  } catch {
    stored = '';
  }
  if (stored) return stored;

  const envKey = (
    (import.meta as any).env?.VITE_GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY ||
    ''
  );
  return typeof envKey === 'string' ? envKey.trim() : '';
};

export const setCustomApiKey = (apiKey: string): void => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const trimmed = apiKey.trim();
  try {
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

export const getApiBaseUrl = (): string => {
  let stored = '';
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      stored = (localStorage.getItem(API_BASE_URL_STORAGE) || '').trim();
    }
  } catch {
    stored = '';
  }
  const envUrl = ((import.meta as any).env?.VITE_API_BASE_URL || '').trim();
  const raw = stored || envUrl;
  return raw ? raw.replace(/\/+$/, '') : '';
};

export const setApiBaseUrl = (url: string): void => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const trimmed = url.trim().replace(/\/+$/, '');
  try {
    if (trimmed) {
      localStorage.setItem(API_BASE_URL_STORAGE, trimmed);
    } else {
      localStorage.removeItem(API_BASE_URL_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
};

export const hasConfiguredApiKey = (): boolean => {
  return Boolean(getCustomApiKey() || getApiBaseUrl());
};

const resolveProxyUrl = (endpointPath: string): string | null => {
  const baseUrl = getApiBaseUrl();
  if (baseUrl) {
    return `${baseUrl}${endpointPath}`;
  }
  // In Capacitor Android/Fire OS WebViews, relative /api/* routes do not exist locally
  if (isNativeCapacitor()) {
    return null;
  }
  return endpointPath;
};

export const getAIInstance = () => {
  const apiKey = getCustomApiKey();
  if (!apiKey) {
    throw new Error(
      "Gemini API key is not configured. Open Settings to enter your Gemini API key or a hosted API server URL."
    );
  }
  return new GoogleGenAI({ apiKey });
};

export const formatAIError = (err: unknown): string => {
  const message = err instanceof Error ? err.message : String(err || '');
  if (!message) {
    return "Unable to reach the Gemini AI service. Open Settings to verify your Gemini API key or hosted API URL.";
  }
  if (/API key|not configured|API_KEY_INVALID|401|403/i.test(message)) {
    return "Gemini API key is missing or invalid. Open Settings to add a valid Gemini API key or hosted API server URL.";
  }
  return message;
};

export const GEMINI_MODELS = {
  FLASH_3_8: 'gemini-3.8-flash',
  FLASH_3_5_LITE: 'gemini-3.5-flash-lite',
  PRO_3_1: 'gemini-3.1-pro-preview',
  IMAGE: 'gemini-3.1-flash-image',
  IMAGE_LITE: 'gemini-3.1-flash-lite-image',
  VIDEO: 'gemini-omni-1.2-flash',
  TTS: 'gemini-3.8-flash-tts',
  TTS_LITE: 'gemini-3.8-flash-lite-tts',
  LIVE: 'gemini-3.1-flash-live-preview',
  // Legacy aliases retained for backwards compatibility
  FLASH_3_7: 'gemini-3.8-flash',
  PRO_3_7: 'gemini-3.1-pro-preview',
  FLASH_2_5: 'gemini-3.5-flash-lite',
  PRO_2_5: 'gemini-3.8-flash'
};

const buildChatContents = (history: any[], currentParts: any[]) => {
  const turns: Array<{ role: 'user' | 'model'; parts: any[] }> = [];
  if (Array.isArray(history)) {
    for (const item of history) {
      const text = typeof item?.text === 'string' ? item.text.trim() : '';
      if (!text) continue;
      const role: 'user' | 'model' = item.role === 'user' ? 'user' : 'model';
      if (turns.length === 0 && role === 'model') continue;
      turns.push({ role, parts: [{ text }] });
    }
  }
  turns.push({ role: 'user', parts: currentParts });
  return turns;
};

const base64ToBlobUrl = (base64: string, mimeType: string) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
};

const extractOmniVideoUrl = async (interactionData: any, apiKey: string): Promise<string> => {
  const candidateItems: any[] = [];
  if (interactionData?.output_video) {
    candidateItems.push(interactionData.output_video);
  }
  if (Array.isArray(interactionData?.outputs)) {
    candidateItems.push(...interactionData.outputs);
  }
  if (Array.isArray(interactionData?.steps)) {
    for (const step of interactionData.steps) {
      if (Array.isArray(step?.content)) {
        candidateItems.push(...step.content);
      } else if (step?.content) {
        candidateItems.push(step.content);
      }
    }
  }

  for (const item of candidateItems) {
    if (item?.type === 'video' || item?.mime_type?.startsWith('video/')) {
      if (item.data) {
        return base64ToBlobUrl(item.data, item.mime_type || 'video/mp4');
      }
      if (item.uri) {
        const res = await fetch(item.uri, {
          method: 'GET',
          headers: { 'x-goog-api-key': apiKey }
        });
        if (!res.ok) throw new Error(`Failed to download generated video (${res.status})`);
        return URL.createObjectURL(await res.blob());
      }
    }
  }

  throw new Error("Video generation did not return video output");
};

export const runChat = async (
  message: string,
  history: any[],
  options: {
    thinking?: boolean;
    lowLatency?: boolean;
    model?: string;
    attachments?: Array<{ data: string; mimeType: string }>;
    search?: boolean;
  } = {}
) => {
  const proxyUrl = resolveProxyUrl('/api/gemini/chat');
  if (proxyUrl) {
    try {
      const customKey = getCustomApiKey();
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customKey ? { 'x-gemini-api-key': customKey } : {})
        },
        body: JSON.stringify({ message, history, options })
      });

      if (res.ok) {
        const data = await res.json();
        return {
          text: data.text || "No response received.",
          modelUsed: data.modelUsed || GEMINI_MODELS.FLASH_3_8,
          groundingChunks: data.groundingChunks || []
        };
      }
    } catch (backendErr) {
      console.warn("Backend chat proxy unreachable, trying direct client-side SDK:", backendErr);
    }
  }

  const ai = getAIInstance();
  let modelName = options.model || (options.thinking ? GEMINI_MODELS.PRO_3_1 : GEMINI_MODELS.FLASH_3_8);
  if (options.lowLatency) modelName = GEMINI_MODELS.FLASH_3_5_LITE;

  const config: any = {};
  if (options.thinking) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
  }

  if (options.search) {
    config.tools = [{ googleSearch: {} }];
  }

  const parts: any[] = [{ text: message }];

  if (options.attachments && options.attachments.length > 0) {
    options.attachments.forEach(attachment => {
      parts.push({ inlineData: attachment });
    });
  }

  const contents = buildChatContents(history, parts);

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config
    });

    return {
      text: response.text || "No response received.",
      modelUsed: modelName,
      groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  } catch (err) {
    console.warn(`Attempt with ${modelName} failed, falling back to ${GEMINI_MODELS.FLASH_3_5_LITE}:`, err);
    const fallbackResponse = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_5_LITE,
      contents,
      config: options.search ? { tools: [{ googleSearch: {} }] } : {}
    });

    return {
      text: fallbackResponse.text || "No response received.",
      modelUsed: `${GEMINI_MODELS.FLASH_3_5_LITE} (fallback)`,
      groundingChunks: fallbackResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  }
};

export const runUniversalQuery = async (params: {
  systemInstruction?: string;
  domainContext?: string;
  query: string;
  searchGrounding?: boolean;
}): Promise<{ text: string; links: Array<{ title: string; uri: string }> }> => {
  const proxyUrl = resolveProxyUrl('/api/gemini/universal');
  if (proxyUrl) {
    try {
      const customKey = getCustomApiKey();
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customKey ? { 'x-gemini-api-key': customKey } : {})
        },
        body: JSON.stringify(params)
      });

      if (res.ok) {
        const data = await res.json();
        return {
          text: data.text || "No analysis generated.",
          links: data.links || []
        };
      }
    } catch (e) {
      console.warn("Universal backend proxy unreachable, trying direct client-side SDK:", e);
    }
  }

  const ai = getAIInstance();
  const config: any = {
    systemInstruction: params.systemInstruction || "You are an expert AI assistant."
  };
  if (params.searchGrounding) {
    config.tools = [{ googleSearch: {} }];
  }

  const contents = `${params.domainContext ? `Domain: ${params.domainContext}\n\n` : ''}${params.query}`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_8,
      contents,
      config
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const links = groundingChunks.map((chunk: any) => ({
      title: chunk.web?.title || 'Reference',
      uri: chunk.web?.uri
    })).filter((l: any) => l.uri);

    return {
      text: response.text || "No analysis generated.",
      links
    };
  } catch (err: any) {
    console.warn(`Universal query with ${GEMINI_MODELS.FLASH_3_8} failed, retrying with ${GEMINI_MODELS.FLASH_3_5_LITE}:`, err);
    const fallback = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_5_LITE,
      contents,
      config: { systemInstruction: config.systemInstruction }
    });
    return {
      text: fallback.text || "No analysis generated.",
      links: []
    };
  }
};

export const transcribeAudio = async (audioData: string, mimeType: string) => {
  const ai = getAIInstance();
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_8,
      contents: {
        parts: [
          { inlineData: { data: audioData, mimeType } },
          { text: "Please transcribe this audio accurately. Return only the transcription text." }
        ]
      }
    });
    return response.text || "";
  } catch (err) {
    console.warn(`Transcribe with ${GEMINI_MODELS.FLASH_3_8} failed, falling back to ${GEMINI_MODELS.FLASH_3_5_LITE}:`, err);
    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_5_LITE,
      contents: {
        parts: [
          { inlineData: { data: audioData, mimeType } },
          { text: "Please transcribe this audio accurately." }
        ]
      }
    });
    return response.text || "";
  }
};

export const analyzeVideo = async (videoData: string, mimeType: string, prompt: string) => {
  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model: GEMINI_MODELS.FLASH_3_8,
    contents: {
      parts: [
        { inlineData: { data: videoData, mimeType } },
        { text: prompt }
      ]
    }
  });
  return response.text;
};

export const analyzeImage = async (imageData: string, mimeType: string, prompt: string) => {
  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model: GEMINI_MODELS.FLASH_3_8,
    contents: {
      parts: [
        { inlineData: { data: imageData, mimeType } },
        { text: prompt }
      ]
    }
  });
  return response.text;
};

export const searchGrounding = async (query: string) => {
  const proxyUrl = resolveProxyUrl('/api/gemini/search');
  if (proxyUrl) {
    try {
      const customKey = getCustomApiKey();
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customKey ? { 'x-gemini-api-key': customKey } : {})
        },
        body: JSON.stringify({ query })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn("Backend search proxy unreachable:", e);
    }
  }

  const ai = getAIInstance();
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_8,
      contents: query,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const links = groundingChunks.map((chunk: any) => ({
      title: chunk.web?.title || "Reference",
      uri: chunk.web?.uri
    })).filter((l: any) => l.uri);

    return {
      text: response.text || "No results returned.",
      links
    };
  } catch (err) {
    console.warn(`Search grounding with ${GEMINI_MODELS.FLASH_3_8} failed, retrying with ${GEMINI_MODELS.FLASH_3_5_LITE}:`, err);
    const fallback = await ai.models.generateContent({
      model: GEMINI_MODELS.FLASH_3_5_LITE,
      contents: query,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    const groundingChunks = fallback.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const links = groundingChunks.map((chunk: any) => ({
      title: chunk.web?.title || "Reference",
      uri: chunk.web?.uri
    })).filter((l: any) => l.uri);
    return {
      text: fallback.text || "No results returned.",
      links
    };
  }
};

export const mapsGrounding = async (query: string, location?: { lat: number; lng: number }) => {
  const proxyUrl = resolveProxyUrl('/api/gemini/maps');
  if (proxyUrl) {
    try {
      const customKey = getCustomApiKey();
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customKey ? { 'x-gemini-api-key': customKey } : {})
        },
        body: JSON.stringify({ query, location })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn("Backend maps proxy unreachable:", e);
    }
  }

  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model: GEMINI_MODELS.FLASH_3_8,
    contents: query,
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

  return {
    text: response.text || "No places found.",
    links
  };
};

export const generateImage = async (prompt: string, aspectRatio: string = "1:1", size: "512px" | "1K" | "2K" | "4K" = "1K") => {
  const proxyUrl = resolveProxyUrl('/api/gemini/image');
  if (proxyUrl) {
    try {
      const customKey = getCustomApiKey();
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customKey ? { 'x-gemini-api-key': customKey } : {})
        },
        body: JSON.stringify({ prompt, aspectRatio, size })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) return data.imageUrl;
      }
    } catch (backendErr) {
      console.warn("Backend image proxy unreachable:", backendErr);
    }
  }

  const ai = getAIInstance();
  for (const model of [GEMINI_MODELS.IMAGE, GEMINI_MODELS.IMAGE_LITE]) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: { parts: [{ text: prompt }] },
        config: model === GEMINI_MODELS.IMAGE ? {
          imageConfig: {
            aspectRatio: aspectRatio as any,
            imageSize: size
          }
        } : undefined
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    } catch (fallbackErr) {
      console.warn(`Client-side image generation error with ${model}:`, fallbackErr);
    }
  }

  throw new Error("Image generation failed. Verify your Gemini API key in Settings and try again.");
};

export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16') => {
  const apiKey = getCustomApiKey();
  if (!apiKey) throw new Error("Gemini API key is required for video generation. Add one in Settings.");

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      model: GEMINI_MODELS.VIDEO,
      input: `${prompt} (Aspect ratio: ${aspectRatio})`,
      response_format: {
        type: 'video',
        resolution: '720p',
        aspect_ratio: aspectRatio
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Video generation failed (${response.status}): ${errText || response.statusText}`);
  }

  const data = await response.json();
  return extractOmniVideoUrl(data, apiKey);
};

export const animateImage = async (imageData: string, mimeType: string, prompt: string, aspectRatio: '16:9' | '9:16') => {
  const apiKey = getCustomApiKey();
  if (!apiKey) throw new Error("Gemini API key is required for image animation. Add one in Settings.");

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      model: GEMINI_MODELS.VIDEO,
      input: [
        { type: 'image', data: imageData, mime_type: mimeType },
        { type: 'text', text: `${prompt || 'Animate this image smoothly.'} (Aspect ratio: ${aspectRatio})` }
      ],
      response_format: {
        type: 'video',
        resolution: '720p',
        aspect_ratio: aspectRatio
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Image animation failed (${response.status}): ${errText || response.statusText}`);
  }

  const data = await response.json();
  return extractOmniVideoUrl(data, apiKey);
};

export const generateTTS = async (text: string, voiceName: string = 'Kore') => {
  const ai = getAIInstance();
  const speechConfig = {
    voiceConfig: {
      prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
    },
  };

  for (const model of [GEMINI_MODELS.TTS, GEMINI_MODELS.TTS_LITE]) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig,
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) return base64Audio;
    } catch (err) {
      console.warn(`${model} TTS error, trying fallback:`, err);
    }
  }

  throw new Error("Audio generation failed");
};

export const generateMusic = async (prompt: string) => {
  const ai = getAIInstance();
  const part: any = {
    text: prompt,
    speech_metadata: {
      style: 'melodic, rhythmic vocal soundscape'
    }
  };

  for (const model of [GEMINI_MODELS.TTS, GEMINI_MODELS.TTS_LITE]) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ parts: [part] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Puck' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) return base64Audio;
    } catch (err) {
      console.warn(`${model} audio synthesis error, trying fallback:`, err);
    }
  }

  throw new Error("Music generation failed");
};

export const connectLive = (callbacks: any) => {
  const ai = getAIInstance();
  return ai.live.connect({
    model: GEMINI_MODELS.LIVE,
    callbacks,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
      },
      systemInstruction: "You are a helpful assistant in a real-time voice conversation.",
    },
  });
};
