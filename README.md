# 🌙 Siraj-NoorAI (NoorKids)

An Islamic storytelling and Quran recitation practice app for children — kids read and listen to Prophet stories in Urdu, ask an AI companion questions about each story, play quizzes and word games, and practise Quran recitation with AI Tajweed feedback.

## ✨ Features

- 📚 **Story library** — Prophet stories in Urdu with English titles/categories, search and category filters, bookmarks, reading progress and continue-reading
- 🔊 **Urdu narration** — listen to stories with playback speed control and offline download (PWA)
- 🤖 **Ask Noor** — an AI companion that answers questions using only the content of the story being read (RAG)
- 📝 **Quizzes** — a short quiz per story with instant feedback, scores and quiz history
- 🕌 **Quran section** — Juz' Amma (Para 30) + Al-Fatiha: read, listen, and view Tajweed colour-coding and stopping rules
- 🎙️ **Recitation practice with AI Tajweed feedback** — record an ayah and get per-word green/red highlighting, pronunciation (GOP) scoring and Tajweed rule notes
- 📜 **Recitation mistake history** — every graded attempt is saved, with weak-spot summaries (most frequent issues and letters)
- 🙈 **Hide & Recite mode** — hide the ayah text, recite from memory, Peek for 3 seconds when stuck (peeks are flagged in history)
- 🎮 **Vocab games** — Quran vocabulary flashcards and a matching game
- 🏆 **Achievements, XP, levels & streaks** — badges, a reward shop, and daily streak tracking
- 👨‍👩‍👧 **Parent dashboard** — stories completed, recitation attempts, score trends and Tajweed weak spots at a glance
- 🛠️ **Admin panel** — story upload and processing pipeline, user and review management
- 📱 **Android app** — the web app is wrapped with Capacitor and builds to an installable APK

## 🧰 Tech stack

| Layer | Tech |
|---|---|
| Client | React 19 + Vite, React Router 7, Tailwind CSS v4, Framer Motion, Lucide, vite-plugin-pwa |
| Backend | Node.js / Express (port 5000) — REST API, story processing, audio proxy, SSE |
| AI engine | Python FastAPI (port 8000) — Whisper (`tarteel-ai/whisper-base-ar-quran`) + `obadx/quran-muaalem` CTC phoneme alignment → GOP scoring and Tajweed checks, Levenshtein fallback |
| Data / Auth | Supabase (Postgres + Auth + Storage + Row Level Security) |
| Cloud APIs | OpenAI (Ask Noor RAG + embeddings), Groq (quizzes/indexing), ElevenLabs / Google TTS (Urdu narration), Quran.com API v4 |
| Mobile | Capacitor (Android) |

## 📁 Project structure

```
client/            React + Vite web app (also the Capacitor Android app source)
  src/pages/       Home, Stories, StoryLibrary, Quran, SurahDetails, Vocab,
                   Profile, Parent, RecitationHistory, Quiz, …
  src/components/  Dashboard, Achievements, PracticeRecitation, BottomNav, …
  src/services/    Supabase data access (profile, progress, recitation history, …)
  android/         Capacitor-generated Android project
server/            Express API (routes/, controllers/, scripts/)
  ai-engine/       FastAPI recitation/Tajweed engine (app.py, inference.py, …)
  scripts/         Story/quiz/audio builders + buildQuranData.js
supabase/          schema.sql + migrations/
```

## 🚀 Running the web app locally

You need Node.js 18+, Python 3.10–3.12, ffmpeg, and your own Supabase project + API keys (see the MVP runbook for the full, verified step-by-step, including the phone/APK flow).

**1. Client** — create `client/.env` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=http://localhost:5000`, then:

```bash
cd client && npm install && npm run dev   # http://localhost:5173
```

**2. Express server** — create `server/.env` with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `ELEVENLABS_API_KEY` (and optionally `AI_ENGINE_URL`, default `http://127.0.0.1:8000`), then:

```bash
cd server && npm install && npm run dev   # http://localhost:5000  (GET / → "NoorKids AI Server Running")
```

First-time Quran data: `cd server && node scripts/buildQuranData.js`

**3. AI engine** (needed for recitation grading):

```bash
cd server/ai-engine
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                                      # http://127.0.0.1:8000  (check /health)
```

The first run downloads the Whisper model (~300 MB). CPU works; a CUDA GPU is used automatically when available.

**4. Database** — run `supabase/migrations/20261203_recitation_history.sql` in the Supabase SQL Editor (creates the recitation history tables used by the history and parent pages).

## 📱 Android (Capacitor)

```bash
cd client
# set VITE_API_BASE_URL in client/.env to http://<YOUR-PC-LAN-IP>:5000 first —
# the phone must be able to reach the Express server (same Wi-Fi)
npm run mobile:build     # vite build + cap sync
npx cap open android     # Android Studio → Build → Build APK(s)
# …or from client/android/:  gradlew.bat assembleDebug  (Windows) / ./gradlew assembleDebug
```

The debug APK lands in `client/android/app/build/outputs/apk/debug/app-debug.apk`. Keep the Express server and AI engine running on the PC while testing on the phone.
