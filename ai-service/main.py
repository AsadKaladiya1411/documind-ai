from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from core.job_queue import start_ingest_worker
from routes.ingest import router as ingest_router
from routes.query import router as query_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start background workers on startup."""
    start_ingest_worker()
    yield


app = FastAPI(
    title="DocuMind AI Service",
    description="RAG-powered document intelligence backend",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — read allowed origins from env so deployments work without code changes
_default_origins = "http://localhost:3000,http://127.0.0.1:3000"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*", "Authorization"],
)

app.include_router(ingest_router, prefix="/ingest", tags=["Ingest"])
app.include_router(query_router, prefix="/query", tags=["Query"])


@app.get("/")
def root():
    return {"status": "ok", "message": "DocuMind AI Service is running 🧠"}


@app.get("/health")
def health_check():
    """Health check — verifies the service is alive and MongoDB is reachable."""
    try:
        from core.mongo import _client
        _client().admin.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "unreachable"

    return {"status": "healthy", "service": "documind-ai", "database": db_status}
