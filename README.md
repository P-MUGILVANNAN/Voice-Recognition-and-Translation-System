# VoiceBridge AI – AI-Powered Voice Recognition and Real-Time Language Translation System

VoiceBridge AI is a modern, responsive, serverless web application built with **React.js (Vite)**, **Tailwind CSS**, and **Supabase**. It enables users to speak through their microphone, convert speech into editable text in real time, translate across 17+ languages using the free MyMemory Translation API, listen to natural text-to-speech output, hold two-way bilingual conversations, and manage personal translation history and analytics.

---

## 1. Problem Statement & Proposed Solution

### Problem Statement
Language barriers slow down everyday communication, education, travel, and collaboration. Many existing translation apps either require paid AI subscriptions, lack two-way conversation support, or do not provide personal history and analytics.

### Proposed Solution
VoiceBridge AI bridges spoken and written communication using free-tier web standards and serverless infrastructure:
- **Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)** for live speech-to-text.
- **Supabase Edge Functions (`translate-text`) + MyMemory Translation API** for real translation with server-side quota enforcement.
- **Browser Speech Synthesis API** for language-matched text-to-speech playback.
- **Supabase PostgreSQL + Auth + Row Level Security (RLS)** for user accounts, preferences, history, favourites, and conversation sessions.

---

## 2. Project Objectives

- Provide real-time voice recognition with live interim transcripts and manual text fallback.
- Support 17 languages with separate mappings for Speech Recognition, Translation, and Speech Synthesis.
- Enforce server-side daily translation character budgets atomically without paid AI APIs.
- Protect all user-owned data using PostgreSQL Row Level Security (RLS).
- Deliver a responsive SaaS dashboard with real-time KPIs and Recharts visualizations.

---

## 3. Application Features

- **Guest Access**: Try live voice/text translation and speech playback on the Landing Page and `/translate` (with a daily guest preview limit).
- **Authentication**: Registration with email verification, login, logout, forgot password, reset password, persistent sessions, and protected routes.
- **Voice Recognition**: Microphone permission handling, live interim results, final editable text, animated waveform indicator, duplicate-segment prevention, and automatic cleanup on route/language change.
- **Translation**: Voice-to-text and text-to-text translation, auto-translate toggle, character counter (2,000 max), retry on error, copy, download `.txt`, and save to favourites.
- **Text-to-Speech**: Listen to original or translated text with play, pause, resume, stop, speed, pitch, volume, and dynamic voice selection (plus clear notice when a compatible voice is missing).
- **Two-Way Conversation Mode**: Person A and Person B panels with single-mic enforcement, automatic recognition pause during TTS playback, timestamps, `.txt` export, and Supabase session saving.
- **Dashboard Analytics**: Real-time KPIs, 7-day translation activity chart, voice vs. text distribution chart, frequently used languages, recent history, and favourites preview.
- **History & Favourites**: Server-side pagination (10 per page), debounced search, language/type/date filters, sorting, reuse, copy, listen, delete, clear all, and export.
- **Profile & Settings**: Update full name, avatar URL, password, default languages, speech defaults, auto-translate, and history-saving preferences.

---

## 4. Technology Stack

- **Frontend**: React 19, Vite, JavaScript (ES6+), Tailwind CSS v4, React Router DOM, Lucide React, Recharts
- **Backend & Database**: Supabase (PostgreSQL, Supabase Auth, Edge Functions, Row Level Security)
- **Voice & Translation**: Web Speech API, Speech Synthesis API, MyMemory Translation API, Browser Clipboard API
- **Deployment**: Vercel (Frontend) & Supabase Cloud (Backend/DB)

---

## 5. System Architecture & Database Schema

### Architecture Flow
1. User speaks or types in the React frontend.
2. `useSpeechRecognition` captures live speech transcripts in the browser (raw audio is never stored).
3. `translationService` sends text and language codes to the Supabase Edge Function `translate-text`.
4. `translate-text` validates inputs, checks rate limits, atomically consumes daily quota via `consume_translation_quota` RPC, calls MyMemory API, and saves history for authenticated users.
5. `useSpeechSynthesis` speaks the translated text using a language-matched browser voice.

### Database Tables (`supabase/migrations/20260101000000_initial_schema.sql`)
- `profiles`: User profile metadata (`id`, `full_name`, `avatar_url`, timestamps), auto-created on signup.
- `translations`: Saved translations (`user_id`, `source_language`, `target_language`, `original_text`, `translated_text`, `input_type`, `character_count`, `is_favourite`).
- `user_preferences`: Per-user default languages, speech rate/pitch/volume, `auto_translate`, `save_history`.
- `conversations`: Saved two-way conversation sessions (`user_id`, `title`, `person_a_language`, `person_b_language`).
- `conversation_messages`: Ordered messages (`conversation_id`, `speaker`, `original_text`, `translated_text`, `source_language`, `target_language`).
- `translation_usage`: Shared daily character & request counter (`usage_date`, `character_count`, `request_count`), locked down from direct client access.

---

## 6. Installation & Local Development

### Prerequisites
- Node.js 20+ and npm
- A free [Supabase](https://supabase.com) project
- Supabase CLI (for deploying Edge Functions and migrations)

### Steps
```bash
git clone <your-repo-url>
cd Voice-Recognition-System
npm install
cp .env.example .env
```

Fill in `.env`:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Run locally:
```bash
npm run dev
```

---

## 7. Supabase Configuration

1. **Run SQL Migration**:
   - Open your Supabase Dashboard &rarr; **SQL Editor**, or run `supabase db push` with the Supabase CLI, using `supabase/migrations/20260101000000_initial_schema.sql`.
2. **Configure Authentication Redirect URLs**:
   - In Supabase Dashboard &rarr; **Authentication &rarr; URL Configuration**:
     - Site URL: `https://your-vercel-domain.vercel.app` (or `http://localhost:5173` locally)
     - Redirect URLs: add `http://localhost:5173/login`, `http://localhost:5173/reset-password`, `https://your-vercel-domain.vercel.app/login`, `https://your-vercel-domain.vercel.app/reset-password`.
3. **Deploy Edge Function & Secrets**:
   ```bash
   supabase functions deploy translate-text --no-verify-jwt
   supabase secrets set TRANSLATION_DAILY_CHARACTER_LIMIT=5000
   # Optional: increase MyMemory daily limit with a valid contact email
   # supabase secrets set MYMEMORY_CONTACT_EMAIL=your-email@example.com
   # Optional: restrict CORS origins in production
   # supabase secrets set ALLOWED_ORIGINS=https://your-vercel-domain.vercel.app
   ```

---

## 8. Edge Function API Documentation (`translate-text`)

- **Endpoint**: `POST /functions/v1/translate-text`
- **Headers**: `Content-Type: application/json`, `apikey: <VITE_SUPABASE_ANON_KEY>`, `Authorization: Bearer <USER_JWT_OR_ANON_KEY>`
- **Request Body**:
  ```json
  {
    "text": "Hello, how are you?",
    "sourceLanguage": "en",
    "targetLanguage": "ta",
    "inputType": "voice",
    "saveHistory": true
  }
  ```
- **Success Response (`200`)**:
  ```json
  {
    "translatedText": "வணக்கம், எப்படி இருக்கிறீர்கள்?",
    "sourceLanguage": "en",
    "targetLanguage": "ta",
    "characterCount": 19,
    "savedRecord": { "...": "..." },
    "quota": { "used": 19, "remaining": 4981, "limit": 5000 }
  }
  ```

---

## 9. Testing & Verification

Run automated unit tests, linting, and production build:
```bash
npm run lint
npm test
npm run build
```

---

## 10. Vercel Deployment

1. Push your code to GitHub (`.env` is gitignored).
2. Import the repository in [Vercel](https://vercel.com).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. `vercel.json` is preconfigured with SPA rewrites (`/(.*) -> /index.html`) and `Permissions-Policy: microphone=(self)` over HTTPS (required by browsers for microphone access).

---

## 11. Browser Compatibility & Limitations

- **Speech Recognition**: Supported in Chromium-based browsers (Google Chrome, Microsoft Edge) and Safari. Firefox does not enable Web Speech Recognition by default; VoiceBridge AI automatically falls back to manual text input.
- **Text-to-Speech Voices**: Available voices depend on the user's OS and browser. If a voice for a target language is missing, VoiceBridge AI displays a clear notice instead of reading with the wrong accent.
- **Free-Tier Translation Quota**: MyMemory's anonymous tier allows 5,000 characters/day shared across the application (configurable via `TRANSLATION_DAILY_CHARACTER_LIMIT` and `MYMEMORY_CONTACT_EMAIL`).

---

## 12. Future Enhancements

- Offline phrasebook caching for frequent travel phrases.
- Custom glossary / pronunciation overrides for domain-specific terms.
- Multi-speaker group rooms using Supabase Realtime.
