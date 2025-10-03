from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, HttpUrl
from app.services.Ilm_client import LLMClient
from app.services.analyzer import analyze_url

router = APIRouter()
client = LLMClient()

class ChatRequest(BaseModel):
    prompt: str

class ChatWithSystemRequest(BaseModel):
    system_prompt: str
    user_prompt: str

class ChatJsonRequest(BaseModel):
    system_prompt: str
    user_prompt: str
    jsonStandard: str

@router.post("/chat")
def chat_endpoint(payload: ChatRequest) -> dict:
    response_text = client.chat(payload.prompt)
    return {"response": response_text}

@router.post("/chat-with-system")
def chat_with_system_endpoint(payload: ChatWithSystemRequest) -> dict:
    response_text = client.chat_with_system(payload.system_prompt, payload.user_prompt)
    return {"response": response_text}
    
@router.post("/chat-json")
def chat_json_endpoint(payload: ChatJsonRequest) -> dict:
    json_system_prompt = f"{payload.system_prompt}\n\nОтветь строго в формате JSON. Стандарт: {payload.jsonStandard}"
    result = client.chat_json(json_system_prompt, payload.user_prompt)
    return result

class AnalyzeRequest(BaseModel):
    url: HttpUrl

@router.post("/analyze-site")
async def analyze_site(request: AnalyzeRequest) -> dict:
    try:
        result = analyze_url(str(request.url), client)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
