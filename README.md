# Kisan Sahayak (किसान सहायक) — AI Crop Doctor & Weather-Smart Agronomist

**Kisan Sahayak** is a production-grade, mobile-responsive full-stack Next.js application built for the **Agriculture & Rural Development** hackathon track. It empowers farmers with instant multimodal crop disease diagnosis, live weather-aware spray timing, voice-first Hindi/English controls, context-aware agronomist follow-up chat, offline-friendly `localStorage` history, and 1-tap WhatsApp reporting.

---

## Key Features

1. **Multimodal Crop Diagnosis (`/api/diagnose`)**
   - Upload or capture a crop leaf photo (with automatic client-side canvas compression for low-bandwidth rural networks).
   - Combines leaf imagery, optional typed/dictated symptoms, selected language (`English`, `Hindi`, `Hinglish`), and live Open-Meteo weather metrics.
   - Uses Gemini structured JSON output (`response_format` with `mime_type: "application/json"` and strict JSON Schema + Zod validation) to return:
     - `crop`, `disease`, `confidence_percent`, `severity` (`Low` / `Medium` / `High`)
     - `cause`, `spray_weather_advice`, `immediate_steps`, `organic_remedy`, `estimated_cost_inr`, `prevention`, and `speech_summary`.

2. **Voice-First Controls (Web Speech API)**
   - **Dictate Symptoms:** Browser microphone button (`SpeechRecognition` / `webkitSpeechRecognition`) supporting `hi-IN` (Hindi/Hinglish) and `en-IN` (English).
   - **Listen Aloud:** Text-to-Speech (`window.speechSynthesis`) button reading `speech_summary` aloud in `hi-IN` or `en-IN`.

3. **Live Weather-Aware Spray Advisory (Open-Meteo)**
   - Uses browser GPS geolocation to fetch real-time temperature, humidity, wind speed, and precipitation probability via the free Open-Meteo API.
   - Automatically falls back to **Shivpuri, Madhya Pradesh (`25.43, 77.66`)** if GPS permission is denied or unavailable.

4. **Context-Aware Agronomist Follow-Up Chat (`/api/chat`)**
   - Appears directly below the diagnosis report.
   - Passes the full structured diagnosis, local weather context, conversation history, and `previous_interaction_id` to Gemini for multi-turn agronomic Q&A.

5. **Diagnosis History & WhatsApp Share**
   - Persists past diagnoses (with compressed thumbnails and follow-up chats) in `localStorage` inside a clean slide-over History drawer.
   - One-tap **Share on WhatsApp** (`wa.me`) link formatted cleanly for sharing with family farmers or local agro-dealers.

6. **5-Second Demo-Proof UX**
   - Includes **2 one-click sample presets** (*Tomato Early Blight* in English and *Wheat Yellow Rust / गेहूँ पीला रतुआ* in Hindi) stored in `public/samples/` for instant live demos.
   - Includes loading skeletons, clear error banners, and a footer advisory disclaimer with the toll-free **Kisan Call Centre (`1800-180-1551`)**.

---

## Architecture Overview

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Client (Next.js App Router, React 19, Tailwind CSS v4, Lucide Icons)    │
│  ├─ Geolocation + Open-Meteo Weather Fetch (fallback: 25.43, 77.66)     │
│  ├─ Client Canvas Image Compression + 2 One-Click Demo Presets          │
│  ├─ Web Speech API (Mic Dictation + TTS Listen in hi-IN / en-IN)        │
│  └─ localStorage History Drawer + WhatsApp (wa.me) Share                │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS POST (JSON)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Next.js Server API Routes (GEMINI_API_KEY kept strictly server-side)    │
│  ├─ POST /api/diagnose  ──▶ @google/genai (ai.models.generateContent)   │
│  │                          apiVersion: v1beta | Model: gemini-4-hydrogen│
│  │                          inlineData image + responseMimeType JSON     │
│  └─ POST /api/chat      ──▶ @google/genai (ai.models.generateContent)   │
│                             Multi-turn contextual agronomist Q&A         │
└─────────────────────────────────────────────────────────────────────────┘
```

> **Note on Gemini Models & Automatic Fallback:** Both `/api/diagnose` and `/api/chat` use `ai.models.generateContent` (`v1beta`) with automatic 503/429/`UNAVAILABLE` retry fallback across current non-deprecated models in order: `gemini-4-hydrogen` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` (replacing deprecated `gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.0-flash`).

---

## External Libraries & APIs Used

| Category | Library / Service | Purpose |
|---|---|---|
| Framework | **Next.js (App Router)** | Full-stack React framework & secure server API routes |
| Language | **TypeScript** | End-to-end type safety across API routes and UI |
| Styling | **Tailwind CSS v4** | Responsive emerald/slate agri-tech UI |
| Icons | **lucide-react** | Crisp agricultural, weather, and voice iconography |
| Validation | **Zod** | Runtime schema validation for API requests & Gemini JSON responses |
| AI SDK & Model | **Google Gemini API (`@google/genai`)** | Server-side multimodal vision diagnosis & follow-up chat (`gemini-4-hydrogen`) |
| Weather API | **Open-Meteo API** | Free, no-key live local temperature, humidity, wind, and rain probability |
| Voice & Browser APIs | **Web Speech API & `localStorage`** | Voice dictation, spoken summary playback (`hi-IN`/`en-IN`), and local persistence |

---

## Local Setup Steps

1. **Clone & install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Google AI Studio Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   ```
   > Never commit `.env.local` or expose `GEMINI_API_KEY` on the client.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

---

## Disclaimer

Kisan Sahayak provides AI-assisted crop guidance for educational and decision-support purposes. Farmers should confirm chemical dosages with a local **Krishi Vigyan Kendra (KVK)** or call the toll-free **Kisan Call Centre (`1800-180-1551`)** before spraying.
