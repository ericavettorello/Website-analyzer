from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers.llm import router as llm_router

tags_metadata = [
    {"name": "llm", "description": "LLM endpoints"},
    {"name": "system", "description": "System endpoints"},
]

app = FastAPI(title="LLM Backend", openapi_tags=tags_metadata)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/llm/ping", tags=["system"])
def llm_ping():
    return {"status": "ok"}

@app.get("/", tags=["system"])
def root():
    return {"message": "LLM Backend is running"}

@app.get("/health", tags=["system"])
def health():
    return {"status": "ok"}

app.include_router(llm_router, prefix="/llm", tags=["llm"])
