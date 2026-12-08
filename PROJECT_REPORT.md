# 🌙 NoorKids Architecture & Technical Report

> **⚠️ PROPRIETARY AND CONFIDENTIAL**  
> This document details the technical architecture, design patterns, data pipelines, and infrastructure of **NoorKids** — a proprietary Islamic storytelling and Quranic recitation learning application for children.

---

## 📑 Table of Contents
1. [Executive Summary & Purpose](#1-executive-summary--purpose)
2. [Complete Technology Stack](#2-complete-technology-stack)
3. [System Architecture & Core Pipelines](#3-system-architecture--core-pipelines)
   - [A. "Ask Noor" RAG Story Companion Pipeline](#a-ask-noor-rag-story-companion-pipeline)
   - [B. Quran Recitation & Tajweed Evaluation Hybrid Pipeline](#b-quran-recitation--tajweed-evaluation-hybrid-pipeline)
4. [Directory & Project File Structure](#4-directory--project-file-structure)
5. [Database Schema & Security Infrastructure](#5-database-schema--security-infrastructure)
6. [Admin Panel & Operations Flow](#6-admin-panel--operations-flow)
7. [Audio Proxying & Range Request Handling](#7-audio-proxying--range-request-handling)
8. [PWA & Offline Capabilities](#8-pwa--offline-capabilities)
9. [Deployment & Containerization (Docker)](#9-deployment--containerization-docker)
10. [Setup & Local Development Guide](#10-setup--local-development-guide)

---

## 1. Executive Summary & Purpose

**NoorKids** is a dual-audience mobile/web application designed for young children (ages 5–10) and their parents. It combines interactive Islamic storytelling (Prophets' lives) with real-time Quranic recitation and Tajweed pronunciation feedback.

### Key Features
* **Prophet Story Library**: Illustrated stories written in Urdu with English metadata, available for reading and listening.
* **"Ask Noor" AI Companion**: A RAG-driven AI companion restricted strictly to the story's own text to deliver safe, accurate, kid-friendly answers without hallucinations.
* **Quran Recitation Practice**: Real-time acoustic phoneme alignment scoring (Goodness of Pronunciation - GOP) detecting Tajweed rules (Qalqalah, Ghunnah) and unrecited words.
* **Interactive Quizzes**: Auto-generated comprehension quizzes for each story with immediate score tracking.
* **Parental & Child Profiles**: Progress tracking per child profile (read stories, total reading duration, quiz scores).
* **Admin Control Center**: Web panel for managing story uploads (`.docx`), monitoring chat logs, and triggering automated background processing pipelines.

---

## 2. Complete Technology Stack

| Layer | Technology / Tool | Primary Responsibility |
|---|---|---|
| **Frontend Framework** | React 19, Vite | Fast SPA user interface rendering & component lifecycle management |
| **Styling & Fonts** | Tailwind CSS v4, Noto Nastaliq Urdu | Dark-mode UI aesthetics, glassmorphism, Urdu typography |
| **Icons & Visuals** | Lucide React, HTML5 Web Audio API | Icons, native audio recording/playback controls |
| **Offline & PWA** | Vite PWA Plugin, Workbox | Service Worker runtime caching of audio streams & Quran JSON data |
| **Backend Server** | Node.js (Express) | REST API endpoints, audio proxying, SSE streaming, file parsing |
| **Database & Auth** | Supabase (PostgreSQL, GoTrue Auth) | Relational storage, user authentication, RLS policies, Storage buckets |
| **Local AI Engine** | Python 3.10, FastAPI, PyTorch | Heavy AI inference server running speech models on CPU/GPU |
| **Speech STT Model** | `tarteel-ai/whisper-base-ar-quran` | Greedy decoding Arabic Quran speech-to-text transcription |
| **Phoneme & Tajweed Model** | `obadx/quran-muaalem-model-v3_2` | CTC-based acoustic alignment, phoneme timing, and GOP scoring |
| **Quran Phonetizer** | `quran-phonetizer` | Converts Uthmani Arabic script into expected phoneme sequences (QPS) |
| **Cloud LLMs** | OpenAI (`gpt-4o-mini`, `text-embedding-3-small`) | Conversational story companion (RAG) & vector embeddings |
| **Batch LLMs** | Groq (`llama-3.3-70b-versatile`) | High-speed batch processing for quizzes, moral lessons, and story index |
| **TTS Engines** | ElevenLabs API / Google Cloud TTS | Natural Urdu voice narration synthesis |
| **Containerization** | Docker, Docker Compose | Multi-container orchestration (`client`, `server`, `ai-engine`) |

---

## 3. System Architecture & Core Pipelines

```mermaid
graph TD
    Client[React 19 Frontend Client] <-->|REST API / SSE| Express[Node.js Express Server]
    Express <-->|Auth & Data RLS| Supabase[(Supabase Postgres & Storage)]
    Express <-->|Proxy Audio & RAG Queries| CloudAI[OpenAI / Groq / ElevenLabs]
    Express <-->|Multipart Audio POST| AIEngine[FastAPI Local AI Engine]
    
    subgraph Local AI Engine
        AIEngine --> Whisper[Whisper Base Quran STT]
        AIEngine --> Phonetizer[Quran Phonetizer]
        Phonetizer --> Muaalem[Obadx Muaalem CTC Model]
        Muaalem --> GOP[GOP & Tajweed Verifier]
    end
```

---

### A. "Ask Noor" RAG Story Companion Pipeline

To guarantee that the companion chatbot only answers questions using details from the specific story being read (avoiding external lookups or inappropriate content), NoorKids employs a strict localized Retrieval-Augmented Generation (RAG) workflow.

```mermaid
flowchart LR
    A[Docx Story File] --> B[Text Cleaner & Extractor]
    B --> C[Sliding Window Chunking ~300 words]
    C --> D[OpenAI text-embedding-3-small]
    D --> E[(Local JSON Vector Index)]
    
    F[Child Question] --> G[Generate Query Vector]
    E --> H[Cosine Similarity Search]
    G --> H
    H --> I[Retrieve Top-K Chunks]
    I --> J[System Prompt Augmentation]
    J --> K[OpenAI gpt-4o-mini]
    K --> L[Child-Friendly Answer]
```

1. **Ingestion**: `.docx` files are parsed via `mammoth`, stripping images and formatting.
2. **Chunking**: Text is split into ~300-word blocks with 50-word overlaps.
3. **Embeddings**: Chunks are embedded into 1536-dimensional vectors and stored in `server/output/stories-index/[story-slug].json`.
4. **Retrieval**: When a child asks a question, Cosine Similarity identifies the top 3 most relevant story chunks.
5. **System Prompt Constraint**: The retrieved text is injected into a strict prompt enforcing a warm, child-safe persona ("Noor") forbidden from answering outside the provided story context.

---

### B. Quran Recitation & Tajweed Evaluation Hybrid Pipeline

Evaluating Quranic recitation in real time requires overcoming standard Speech-to-Text (STT) language-model bias (which auto-corrects bad pronunciation). NoorKids uses a dual-engine approach combining **Whisper STT** with **Muaalem CTC Phoneme Alignment**.

```mermaid
flowchart TD
    UserAudio[User Spoken Audio WebM/WAV] --> ExpressProxy[Express Backend]
    ExpressProxy --> FFmpeg[FFmpeg Normalization: 16kHz Mono WAV]
    FFmpeg --> AIEngine[FastAPI Engine]
    
    AIEngine --> Branch1[Whisper Greedy Decoding]
    AIEngine --> Branch2[Uthmani Text Phonetizer]
    
    Branch1 --> WhisperText[Transcribed Text]
    Branch2 --> PhoneSeq[Expected Phone Sequence]
    
    PhoneSeq --> MuaalemModel[obadx/quran-muaalem-model-v3_2]
    FFmpeg --> MuaalemModel
    
    MuaalemModel --> CTC[CTC Frame Alignment & GOP Scoring]
    CTC --> TajweedCheck[Tajweed Verifier: Qalqalah / Ghunnah]
    
    WhisperText --> CrossRef[Cross-Reference Validator]
    TajweedCheck --> CrossRef
    
    CrossRef --> Resilient[Resilient Fallback Engine]
    Resilient --> FinalJSON[Per-Word Color Feedback & Scores]
```

#### Verification Steps:
1. **Audio Normalization**: Express converts input audio using `ffmpeg` to `16000Hz` single-channel (`mono`), signed 16-bit PCM WAV format.
2. **Greedy STT Transcription**: `tarteel-ai/whisper-base-ar-quran` transcribes the audio using greedy decoding (`num_beams=1`, `do_sample=False`) to capture exact spoken mistakes.
3. **CTC Phoneme Alignment**: `quran-phonetizer` converts the target Uthmani verse into target phonemes. `obadx/quran-muaalem-model-v3_2` calculates the **Goodness of Pronunciation (GOP)** acoustic log-probabilities for each phoneme.
4. **Cross-Reference Validation**: Words with less than a 30% similarity match with the Whisper output are flagged as `"not_recited"` (preventing silent/unrecited words from appearing green).
5. **UI Rendering**: The React UI highlights correct words in **green** and errors/unrecited words in **red** with interactive tooltips.

---

## 4. Directory & Project File Structure

```
Siraj-NoorApp
├── docker-compose.yml
└── NoorKidsApp
    └── NoorKidsApp
        ├── README.md
        ├── PROJECT_REPORT.md
        ├── client
        │   ├── index.html
        │   ├── vite.config.js
        │   ├── package.json
        │   └── src
        │       ├── admin/              # Admin Panel Dashboard, Stories, Users, Logs
        │       ├── assets/             # Images and visual branding
        │       ├── components/         # Shared UI: Navbar, AudioPlayer, AI Chat
        │       ├── context/            # AuthContext (Supabase state management)
        │       ├── data/               # Static mappings (e.g. quranVocab.js)
        │       ├── pages/              # Landing, Stories, Quran, SurahDetails, Quiz
        │       └── services/           # API handlers & Speech service wrappers
        ├── server
        │   ├── server.js               # Express entrypoint & rate limiting
        │   ├── package.json
        │   ├── ai-engine/              # Python FastAPI AI Inference Service
        │   │   ├── app.py              # FastAPI router & Whisper loader
        │   │   ├── inference.py        # Tajweed & CTC Alignment Evaluator
        │   │   ├── phonetizer.py       # Arabic phoneme mapping
        │   │   ├── mdd_model.py        # Pronunciation error detector
        │   │   └── requirements.txt
        │   ├── controllers/            # Logic for stories, quiz, quran, admin, AI
        │   ├── routes/                 # Express API routes
        │   ├── scripts/                # Story build pipelines & Quran data builders
        │   └── output/                 # Generated indexes, quizzes, audio, quran JSONs
        ├── stories                     # Source docx story files
        └── supabase
            └── schema.sql              # Database DDL, RLS policies, and triggers
```

---

## 5. Database Schema & Security Infrastructure

The application relies on Supabase PostgreSQL with strict Row Level Security (RLS).

### Database Schema Overview

```sql
-- Profiles Table (Extends Supabase Auth users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  updated_at TIMESTAMP WITH TIME ZONE,
  username TEXT,
  full_name TEXT,
  avatar_url TEXT,
  is_admin BOOLEAN DEFAULT false
);

-- Stories Metadata Table
CREATE TABLE public.stories (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_ur TEXT,
  summary TEXT,
  moral_lesson TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Reading Progress Table
CREATE TABLE public.user_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  story_id TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  reading_time_seconds INTEGER DEFAULT 0,
  last_read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, story_id)
);
```

### Rate Limiting & Security Limits

* **`aiLimiter`**: 2,000 requests per 15 minutes per IP (protects LLM APIs).
* **`adminLimiter`**: 5,000 requests per 15 minutes per IP.
* **`generalLimiter`**: 15,000 requests per 15 minutes per IP.
* **CORS**: Explicitly controlled cross-origin header handling on Express backend.

---

## 6. Admin Panel & Operations Flow

The Admin Panel provides real-time monitoring and upload workflows:

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant UI as Admin Dashboard (React)
    participant Server as Express Server
    participant Bucket as Supabase Storage (story-uploads)
    participant Pipeline as Build Pipeline (Stories/Quiz/Audio)

    Admin->>UI: Upload .docx file
    UI->>Server: POST /api/admin/stories/upload
    Server->>Bucket: Save .docx file
    Admin->>UI: Click "Confirm & Process"
    UI->>Server: GET /api/admin/stories/process-stream (SSE)
    Server->>Pipeline: Trigger processStory(), generateQuiz(), generateAudio()
    Pipeline-->>Server: Progress updates
    Server-->>UI: Real-time SSE status event stream
    UI-->>Admin: Visual step-by-step progress complete
```

---

## 7. Audio Proxying & Range Request Handling

To stream Quranic recitation audio reliably across desktop and mobile browsers, the backend proxy (`proxyAudio` in `quranController.js`) handles range requests and CDN fallback logic:

* **HTTP 206 (Partial Content) Support**: Supports HTML5 `<audio>` range requests (`Range: bytes=X-Y`).
* **Header Forwarding**: Streams `Content-Range`, `Content-Length`, `Content-Type`, and `Accept-Ranges` headers back to the browser.
* **Fallback Mirror**: If the primary `verses.quran.com` CDN fails or times out, the backend automatically fails over to the `EveryAyah` audio CDN mirror (`https://everyayah.com/data/Alafasy_128kbps/...`).

---

## 8. PWA & Offline Capabilities

NoorKids is configured as a Progressive Web App (PWA):
* **Offline Audio Caching**: Uses Workbox `CacheFirst` strategies to download and store full Surah audio files locally in the browser's Cache Storage.
* **Offline Quran JSON**: Uses `NetworkFirst` strategies for Quran text data, ensuring children can practice recitations without an active internet connection.

---

## 9. Deployment & Containerization (Docker)

The project includes a multi-container `docker-compose.yml` for unified development and production deployment.

### Service Architecture

| Service Name | Context Directory | Exposed Port | Environment / Volume Mounts |
|---|---|---|---|
| **`ai-engine`** | `./server/ai-engine` | `8000:8000` | Mounted `hf-cache` volume for HuggingFace model cache |
| **`server`** | `./server` | `5000:5000` | Env file `./server/.env`, links `AI_ENGINE_URL=http://ai-engine:8000` |
| **`client`** | `./client` | `5173:5173` | Env file `./client/.env` |

### Essential Docker Commands

```powershell
# Start all containers in background
docker compose up -d

# Rebuild images after code updates and start
docker compose up -d --build

# View real-time logs
docker compose logs -f

# Stop services
docker compose down
```

---

## 10. Setup & Local Development Guide

### Prerequisites
* Node.js v18+
* Python 3.10+ (with PyTorch and FFmpeg installed)
* Docker & Docker Compose (optional, for containerized run)

### Environment Variables Setup

Create `client/.env`:
```env
VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Create `server/.env`:
```env
GROQ_API_KEY=your_groq_api_key
OPENAI_API_KEY=your_openai_api_key
ELEVENLABS_API_KEY=your_elevenlabs_api_key
SUPABASE_URL=https://your-supabase-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### Running Locally (Without Docker)

1. **Start Local AI Engine**:
   ```bash
   cd server/ai-engine
   python -m venv venv
   source venv/bin/activate # or venv\Scripts\activate on Windows
   pip install -r requirements.txt
   python app.py
   ```

2. **Start Backend Server**:
   ```bash
   cd server
   npm install
   npm run dev
   ```

3. **Start Frontend Client**:
   ```bash
   cd client
   npm install
   npm run dev
   ```

---

*Report generated for NoorKids Application Architecture.*
