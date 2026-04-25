import os
import json
from datetime import timedelta, datetime
from typing import Any, List, Optional, Dict
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd

from main import (
    load_project_env,
    run_prediction,
    forecast_vectors_to_frame,
    stock_signals_to_frame,
)
from streamlit_app import (
    derive_thresholds,
    prepare_history_frame,
    summarize_window,
    cached_history_state,
    build_ai_context_packet,
)

try:
    from google import genai
    from google.genai import types as genai_types
except Exception:
    genai = None
    genai_types = None

load_project_env()

app = FastAPI(title="ClimateGuard API", description="Live weather, outbreak forecasting, and stock intelligence.")

# Allow CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_setting(name: str, default: str = "") -> str:
    return os.getenv(name, default)

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    city: str
    question: str
    history: List[ChatMessage]

@app.get("/api/forecast")
def get_forecast(city: str = "sj"):
    api_key = get_setting("OPENWEATHER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENWEATHER_API_KEY is missing.")
    
    try:
        result = run_prediction(city=city, api_key=api_key)
        
        history_state = cached_history_state()
        metadata = result["metadata"]
        thresholds = derive_thresholds(metadata, history_state["frame"]) if history_state.get("available") else {}
        history_frame = prepare_history_frame(history_state["frame"], thresholds) if history_state.get("available") else pd.DataFrame()
        
        historical_summary = {}
        city_history = pd.DataFrame()
        if history_state.get("available") and not history_frame.empty:
            city_history = history_frame[history_frame["city"] == city].copy()
            if not city_history.empty:
                historical_summary = summarize_window(city_history, thresholds.get(city, {}))
        
        if isinstance(result.get("timestamp_utc"), datetime):
            result["timestamp_utc"] = result["timestamp_utc"].isoformat()
            
        payload = {
            "city": result["city"],
            "city_cfg": result["city_cfg"],
            "timestamp_utc": result["timestamp_utc"],
            "current_vector": result["current_vector"],
            "forecast_vectors": result["forecast_vectors"],
            "outbreak_probability": result["outbreak_probability"],
            "risk_level": result["risk_level"],
            "estimated_case_band": result["estimated_case_band"],
            "stock_signals": result["stock_signals"],
            "stock_data_available": result["stock_data_available"],
            "historical_summary": historical_summary
        }
        
        return payload
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat")
def ai_chat(req: ChatRequest):
    gemini_key = get_setting("GEMINI_API_KEY") or get_setting("GOOGLE_API_KEY")
    gemini_model = get_setting("GEMINI_MODEL", "gemini-2.5-flash")
    
    if not gemini_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is missing.")
    if genai is None or genai_types is None:
        raise HTTPException(status_code=500, detail="google-genai not installed.")
        
    api_key = get_setting("OPENWEATHER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENWEATHER_API_KEY is missing.")

    try:
        result = run_prediction(city=req.city, api_key=api_key)
        
        history_state = cached_history_state()
        metadata = result["metadata"]
        thresholds = derive_thresholds(metadata, history_state["frame"]) if history_state.get("available") else {}
        history_frame = prepare_history_frame(history_state["frame"], thresholds) if history_state.get("available") else pd.DataFrame()
        
        historical_summary = {}
        date_window = (None, None)
        if history_state.get("available") and not history_frame.empty:
            city_history = history_frame[history_frame["city"] == req.city].copy()
            if not city_history.empty:
                historical_summary = summarize_window(city_history, thresholds.get(req.city, {}))
                date_window = (city_history["week_start_date"].min().date(), city_history["week_start_date"].max().date())
        
        context_packet = build_ai_context_packet(result, historical_summary, date_window)
        trimmed_history = req.history[-8:]
        history_block = "\n".join(
            f"{message.role.upper()}: {message.content}" for message in trimmed_history
        )
        
        prompt = f"""
        You are the ClimateGuard dashboard copilot.
        Answer only from the provided context and prior conversation.
        If the answer is not supported by the data, say so clearly.

        Dashboard context:
        {json.dumps(context_packet, indent=2, default=str)}

        Conversation so far:
        {history_block or "No prior conversation."}

        User question:
        {req.question}

        Answer style:
        - Be specific and useful.
        - Use short paragraphs or bullets when helpful.
        - Explain the reasoning from the actual dashboard numbers.
        - Avoid generic health or market advice beyond the context.
        - Mention uncertainty when appropriate.
        """.strip()

        with genai.Client(api_key=gemini_key) as client:
            response = client.models.generate_content(
                model=gemini_model,
                contents=prompt,
                config=genai_types.GenerateContentConfig(
                    system_instruction="You are a careful outbreak-risk and climate analytics assistant. Stay grounded in the provided dashboard context.",
                    temperature=0.3,
                    max_output_tokens=900,
                ),
            )
        return {"answer": (response.text or "").strip()}
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend_api:app", host="0.0.0.0", port=8000, reload=True)
