# Amazon Appstore, Samsung Galaxy Store & Google Play Submission Guide
## Don's Grounded AI Empire (20-in-1 Suite)

## 1. Unified App Identifiers & Release Info
* **App Title:** `Don's Grounded AI Empire`
* **Package ID (`applicationId`):** `com.donsempire`
* **Version Code:** `6`
* **Version Name:** `1.5.0`
* **Min SDK / Target SDK:** `minSdk 24` / `targetSdk 36` (Fire OS 7+, Fire OS 8+, Android 7.0–16+)
* **Primary Category:** Productivity
* **Google Play Services Dependency:** None (`com.google.gms:google-services` removed for full Fire OS compatibility)
* **Advertising SDKs:** None (zero AdMob SDKs, zero simulated ads)
* **Support Email:** `dondonaldson800@gmail.com`

---

## 2. Building Signed Release Binaries (`.apk` AND `.aab`)

### A. Build Web Bundle & Sync Capacitor Android
```bash
npm install
npm run lint
npm run build
npx cap sync android
```

### B. Build Signed Release `.apk` (Amazon Appstore & Samsung Galaxy Store) AND `.aab` (Google Play & Samsung Galaxy Store)
Set your release signing environment variables (never commit keystore files to Git):
```bash
export ANDROID_KEYSTORE_PATH="/secure/path/to/release.keystore"
export ANDROID_KEYSTORE_PASSWORD="your-keystore-password"
export ANDROID_KEY_ALIAS="your-key-alias"
export ANDROID_KEY_PASSWORD="your-key-password"

cd android
./gradlew assembleRelease bundleRelease
```

**Built release artifacts:**
* **Signed Universal APK (Amazon Appstore / Samsung Galaxy Store / Direct Install):**
  `android/app/build/outputs/apk/release/app-release.apk`
* **Signed Android App Bundle (Google Play / Samsung Galaxy Store):**
  `android/app/build/outputs/bundle/release/app-release.aab`

### C. Automated CI Builds (GitHub Actions)
The workflow `.github/workflows/android-build.yml` automatically builds and uploads **both** `.apk` and `.aab` artifacts on push to `main` or manual dispatch (`workflow_dispatch`). Configure these repository secrets for signed release outputs:
* `ANDROID_KEYSTORE_BASE64`
* `ANDROID_KEYSTORE_PASSWORD`
* `ANDROID_KEY_ALIAS`
* `ANDROID_KEY_PASSWORD`
* Optional: `VITE_API_BASE_URL` (if routing mobile AI traffic through a hosted `server.ts` backend)

---

## 3. Store Submission Graphics (`store-assets/`)
Ready-to-upload submission assets are included in `store-assets/`:
* `store-assets/icon-512.png` — 512×512 PNG high-res app icon (Amazon Appstore, Samsung Galaxy Store, Google Play)
* `store-assets/icon-114.png` — 114×114 PNG small app icon (Amazon Appstore)
* `store-assets/feature-1024x500.png` — 1024×500 PNG promotional feature graphic (Amazon Appstore, Samsung Galaxy Store, Google Play)

---

## 4. Store Listing Copy

### Short Description
```
20-in-1 grounded AI productivity suite featuring OmniChat, live search grounding, Creative Lab, Audio Hub, Music Studio, and interactive domain calculators.
```

### Product Feature Bullets
```
• Complete 20-in-1 professional AI workspace and interactive domain calculators
• OmniChat, Grounded Explorer (Search & Maps), Creative Lab, Audio Hub, and Music Studio
• Bring-your-own Gemini API key configuration directly in App Settings
• Built-in offline-accessible Privacy Policy and Terms of Service viewer
• Full Amazon Fire OS, Samsung Galaxy, and Android tablet & phone compatibility with zero ad trackers
```

### Full Description
```
Don's Grounded AI Empire is a 20-in-1 suite of domain-specialized artificial intelligence assistants and interactive calculators built for professionals, homeowners, students, and tradespeople.

CORE WORKSPACES:
• OmniChat: Multi-turn Gemini AI assistant with Thinking Mode, Fast Lite mode, file attachments, and optional web search grounding
• Grounded Explorer: Live web search grounding and location discovery with source citations
• Creative Lab: AI image generation and motion creation tools
• Audio Hub & Music Studio: Text-to-speech synthesis, microphone transcription, and melodic soundscape tools
• Code Smith & Health Sync: Developer code assistant and wellness education tools

20 SPECIALIZED MODULES & INTERACTIVE CALCULATORS:
01. Legal Eagle & Contract Review • 02. Code Smith & Dev Studio • 03. Health Sync & Wellness • 04. Finance Pilot • 05. Creative Forge • 06. Auto Assist (OBD-II) • 07. Real Estate Valuation • 08. Tax Shield • 09. Dental Care • 10. Chiro Connect • 11. Roofing Estimator • 12. HVAC Master • 13. IT Support • 14. Insurance Advisor • 15. Home Security • 16. Credit Repair Planner • 17. Fitness Coach • 18. Nutrition Guide • 19. Landscaping Pro • 20. Senior Care Companion

TRANSPARENCY & PRIVACY:
• No Google Play Services required — runs cleanly on Amazon Fire tablets and Android devices
• No AdMob or third-party advertising SDKs
• Enter your own Gemini API key (or optional hosted backend URL) in Settings at any time
• Informational & educational output only — always consult licensed professionals for legal, medical, financial, or safety decisions.
```

### Keywords / Search Terms
```
ai assistant, grounded ai, productivity suite, calculator, voice transcription, code assistant, real estate calculator, hvac sizing, tax estimator, fire tablet tools
```

---

## 5. Store-Specific Submission Checklist

### Amazon Appstore
1. Upload `app-release.apk` (package `com.donsempire`, version `1.5.0` / `versionCode 6`).
2. Upload `store-assets/icon-512.png`, `store-assets/icon-114.png`, and `store-assets/feature-1024x500.png`.
3. Under **In-App Purchasing / Ads**: select **No** external payment links and **No** advertising SDKs.
4. Under **Review Notes**: inform reviewers that all 20 modules and calculators work out of the box and AI queries accept any user-supplied Gemini API key in the in-app **Settings (⚙️)** modal.

### Samsung Galaxy Store
1. Upload `app-release.apk` or `app-release.aab` (`com.donsempire`, `1.5.0`).
2. Upload `store-assets/icon-512.png` and `store-assets/feature-1024x500.png`.
3. Confirm no competing store names appear in listing text or in-app UI.

### Google Play Console
1. Upload signed `app-release.aab` (`com.donsempire`, `versionCode 6`, `versionName 1.5.0`, `targetSdkVersion 36`).
2. Upload `store-assets/icon-512.png` and `store-assets/feature-1024x500.png`.
3. Complete **Data Safety** (no third-party ads, no data sold, optional user-entered prompts sent over HTTPS to configured Gemini API) and **App Access** notes.

---

## 6. Legal & Support
* **In-App Policies:** Accessible offline inside the app via Header / Settings -> Privacy Policy & Terms of Service.
* **Web Legal Pages:** `/privacy-policy.html`, `/terms-of-service.html`, `/privacy.html`
* **Support Contact:** `dondonaldson800@gmail.com`
