<p align="center">
  <h1 align="center">🧠 DocuMind AI</h1>
  <p align="center">
    <strong>Talk to any document using AI</strong>
  </p>
  <p align="center">
    Upload a PDF, DOCX, or TXT file → Ask questions in plain English → Get instant answers with source references
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/Next.js-14-black?logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Groq-LLaMA_3.1-orange?logo=meta" alt="Groq" />
    <img src="https://img.shields.io/badge/ChromaDB-Vector_Store-blue" alt="ChromaDB" />
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb" alt="MongoDB" />
    <img src="https://img.shields.io/badge/License-MIT-green" alt="License" />
  </p>
</p>

---

## ✨ Features

- **📄 Multi-Format Upload** — PDF, DOCX, and TXT files supported with drag-and-drop
- **🧠 RAG-Powered Q&A** — Retrieval-Augmented Generation for accurate, context-grounded answers
- **📖 Source References** — Every answer includes page numbers and text excerpts
- **⚡ Real-Time Processing** — Background job queue with live status updates
- **💬 Chat History** — Persistent conversations saved per document
- **🔒 Secure Authentication** — JWT-based auth with bcrypt password hashing
- **🎨 Modern Dark UI** — Catppuccin-inspired design with glassmorphism and animations
- **📱 Fully Responsive** — Works on desktop, tablet, and mobile

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────────┐     ┌──────────────┐
│   Next.js 14    │────▶│   FastAPI Backend    │────▶│   ChromaDB   │
│   Frontend      │     │   (AI Service)       │     │ Vector Store │
│                 │     │                      │     └──────────────┘
│  • React UI     │     │  • PDF Extraction    │
│  • API Routes   │     │  • Text Chunking     │     ┌──────────────┐
│  • JWT Auth     │     │  • Embeddings        │────▶│  Groq API    │
│                 │     │  • RAG Pipeline      │     │  (LLaMA 3.1) │
└────────┬────────┘     └──────────┬───────────┘     └──────────────┘
         │                         │
         └────────┬────────────────┘
                  ▼
         ┌──────────────┐
         │  MongoDB     │
         │  Atlas       │
         └──────────────┘
```

### RAG Pipeline Flow

```
Upload → Extract Text → Chunk (500 tokens, 50 overlap) → Embed (384-dim)
→ Store in ChromaDB → Query → Semantic Search → Top-K Context → LLM Answer
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 14, React, TypeScript | UI, routing, API proxy |
| Backend | FastAPI, Python | AI/ML processing, RAG pipeline |
| LLM | Groq (LLaMA 3.1 8B) | Chat completions (free API) |
| Embeddings | scikit-learn HashingVectorizer | 384-dim vector embeddings (no API needed) |
| Vector Store | ChromaDB | Semantic similarity search |
| Database | MongoDB Atlas | User data, documents, chat history |
| Auth | JWT + bcrypt | Secure authentication |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js 20+** and **npm**
- **Python 3.12+**
- **MongoDB** connection string ([free Atlas cluster](https://www.mongodb.com/atlas))
- **Groq API key** ([free at console.groq.com](https://console.groq.com))

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/documind-ai.git
cd documind-ai
```

### 2. Set up the backend (AI Service)

```bash
cd ai-service
python -m venv venv

# Windows
.\venv\Scripts\Activate.ps1
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `ai-service/.env` from the example:

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

```env
GROQ_API_KEY=gsk_your_key_here
JWT_SECRET=your-random-secret
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/documind
```

Start the backend:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Set up the frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local` from the example:

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your values:

```env
NEXTAUTH_SECRET=your-random-secret
NEXTAUTH_URL=http://localhost:3000
JWT_SECRET=your-random-secret          # must match backend
MONGODB_URI=mongodb+srv://...          # must match backend
AI_SERVICE_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

### 4. Open the app

Visit **http://localhost:3000** — register an account, upload a document, and start chatting!

---

## 🐳 Docker

Run everything with Docker Compose:

```bash
# Set required env vars
export GROQ_API_KEY=your_key
export JWT_SECRET=your_secret
export NEXTAUTH_SECRET=your_secret
export NEXTAUTH_URL=http://localhost:3000

docker compose up --build
```

---

## 🌐 Deployment

### Frontend → Vercel

1. Push to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) → Import your repo
3. Set **Root Directory** to `frontend`
4. Add environment variables:

| Variable | Value |
|----------|-------|
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Same secret as backend |
| `NEXTAUTH_SECRET` | Random secret string |
| `NEXTAUTH_URL` | Your Vercel URL (e.g., `https://documind-ai.vercel.app`) |
| `AI_SERVICE_URL` | Your Render backend URL (e.g., `https://documind-ai-backend.onrender.com`) |

5. Deploy!

### Backend → Render

1. Go to [render.com](https://render.com) → New Web Service
2. Connect your GitHub repo
3. Set **Root Directory** to `ai-service`
4. Set **Build Command**: `pip install -r requirements.txt`
5. Set **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Add environment variables:

| Variable | Value |
|----------|-------|
| `GROQ_API_KEY` | Your Groq API key |
| `JWT_SECRET` | Same secret as frontend |
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `CORS_ORIGINS` | Your Vercel URL (e.g., `https://documind-ai.vercel.app`) |

7. Deploy!

### Database → MongoDB Atlas

Your MongoDB Atlas cluster works as-is. Just ensure:
- **Network Access**: Add `0.0.0.0/0` to IP whitelist for cloud deployments
- **Connection String**: Use the same URI in both frontend and backend

---

## 📁 Project Structure

```
documind-ai/
├── frontend/                  # Next.js 14 application
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/           # Next.js API routes (auth, chat, documents)
│   │   │   ├── chat/          # Chat interface page
│   │   │   ├── components/    # Reusable React components
│   │   │   ├── dashboard/     # Document management page
│   │   │   ├── login/         # Login page
│   │   │   ├── register/      # Registration page
│   │   │   ├── globals.css    # Design system & styles
│   │   │   ├── layout.tsx     # Root layout with metadata
│   │   │   └── page.tsx       # Landing page
│   │   ├── lib/               # Shared utilities
│   │   │   ├── auth.ts        # JWT sign/verify helpers
│   │   │   ├── models.ts      # Mongoose schemas
│   │   │   └── mongodb.ts     # Database connection
│   │   └── types/             # TypeScript declarations
│   ├── Dockerfile
│   ├── next.config.js
│   ├── package.json
│   └── vercel.json
│
├── ai-service/                # FastAPI backend
│   ├── core/
│   │   ├── auth.py            # JWT token verification
│   │   ├── cache.py           # In-memory response cache
│   │   ├── chunker.py         # Text chunking with overlap
│   │   ├── embedder.py        # Vector embeddings (scikit-learn)
│   │   ├── job_queue.py       # Background processing queue
│   │   ├── mongo.py           # MongoDB connection
│   │   ├── openai_client.py   # Groq LLM integration
│   │   ├── pdf_extractor.py   # PDF/DOCX/TXT text extraction
│   │   ├── rate_limiter.py    # Request rate limiting
│   │   └── vector_store.py    # ChromaDB operations
│   ├── routes/
│   │   ├── ingest.py          # File upload & processing
│   │   └── query.py           # RAG query pipeline
│   ├── Dockerfile
│   ├── main.py                # FastAPI app entry point
│   └── requirements.txt
│
├── docker-compose.yml         # Multi-service Docker setup
├── render.yaml                # Render deployment blueprint
├── LICENSE
└── README.md
```

---

## 🔑 Environment Variables Reference

### Backend (`ai-service/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | ✅ | Groq API key (free at console.groq.com) |
| `GROQ_CHAT_MODEL` | ❌ | LLM model name (default: `llama-3.1-8b-instant`) |
| `JWT_SECRET` | ✅ | JWT signing secret (must match frontend) |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `CORS_ORIGINS` | ❌ | Comma-separated allowed origins |
| `CHROMA_DB_PATH` | ❌ | ChromaDB storage path (default: `./chroma_db`) |
| `UPLOAD_DIR` | ❌ | File upload directory (default: `./uploads`) |
| `MAX_UPLOAD_MB` | ❌ | Max file size in MB (default: `25`) |

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | ✅ | MongoDB connection string (must match backend) |
| `JWT_SECRET` | ✅ | JWT signing secret (must match backend) |
| `NEXTAUTH_SECRET` | ✅ | NextAuth session secret |
| `NEXTAUTH_URL` | ✅ | App URL (e.g., `http://localhost:3000`) |
| `AI_SERVICE_URL` | ✅ | Backend URL (e.g., `http://localhost:8000`) |

---

## 🧪 API Endpoints

### Frontend API Routes (Next.js)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Create new account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Sign out |
| `GET` | `/api/auth/me` | Get current user |
| `POST` | `/api/documents` | Upload document |
| `GET` | `/api/documents` | List all documents |
| `GET` | `/api/documents?docId=...` | Get document details |
| `DELETE` | `/api/documents?docId=...` | Delete document |
| `POST` | `/api/chat` | Ask a question |
| `GET` | `/api/chat?docId=...` | Get chat history |

### Backend API Routes (FastAPI)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ingest/upload` | Upload & process document |
| `POST` | `/query/ask` | RAG query pipeline |
| `GET` | `/health` | Service health check |

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with ❤️ by <strong>Asad Kaladiya</strong>
</p>
