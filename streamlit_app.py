from __future__ import annotations

import json
import os
from datetime import timedelta
from typing import Any

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st
from plotly.subplots import make_subplots
from pathlib import Path

from main import (
    forecast_vectors_to_frame,
    load_artifacts,
    run_prediction,
    stock_signals_to_frame,
)

try:
    from dotenv import load_dotenv
except Exception:
    load_dotenv = None

try:
    from google import genai
    from google.genai import types as genai_types
except Exception:
    genai = None
    genai_types = None

try:
    from train import load_training_data, preprocess_frame
except Exception as exc:
    TRAIN_IMPORT_ERROR: Exception | None = exc
else:
    TRAIN_IMPORT_ERROR = None


def load_project_env() -> None:
    if load_dotenv is None:
        return
    load_dotenv(Path(__file__).resolve().parent / ".env", override=False)


load_project_env()

st.set_page_config(
    page_title="ClimateGuard Command Center",
    page_icon="C",
    layout="wide",
    initial_sidebar_state="expanded",
)

PLOTLY_TEMPLATE = "plotly_white"
CITY_OPTIONS = {
    "sj": {
        "ui_name": "Delhi, India",
        "benchmark_name": "San Juan, Puerto Rico",
    },
    "iq": {
        "ui_name": "Mumbai, India",
        "benchmark_name": "Iquitos, Peru",
    },
}
EXPECTED_DATA_COLUMNS = [
    "city",
    "year",
    "weekofyear",
    "week_start_date",
    "precipitation_amt_mm",
    "reanalysis_relative_humidity_percent",
    "reanalysis_specific_humidity_g_per_kg",
    "reanalysis_dew_point_temp_k",
    "station_avg_temp_c",
    "station_min_temp_c",
    "station_max_temp_c",
    "station_diur_temp_rng_c",
    "station_precip_mm",
    "total_cases",
]


def get_setting(name: str, default: str = "") -> str:
    try:
        value = st.secrets.get(name, default)
        if value:
            return str(value)
    except Exception:
        pass
    return os.getenv(name, default)


def display_city_name(city: str) -> str:
    return CITY_OPTIONS[city]["ui_name"]


def benchmark_city_name(city: str) -> str:
    return CITY_OPTIONS[city]["benchmark_name"]


def inject_styles() -> None:
    st.markdown(
        """
        <style>
        .stApp {
            background:
                radial-gradient(circle at top left, rgba(18,179,168,0.14), transparent 26%),
                radial-gradient(circle at top right, rgba(247,108,58,0.12), transparent 28%),
                linear-gradient(180deg, #fbf7f1 0%, #f6f9fb 100%);
        }
        .hero-card {
            background: linear-gradient(135deg, #081c2e 0%, #12435a 100%);
            color: #ffffff;
            border-radius: 24px;
            padding: 1.6rem 1.8rem;
            box-shadow: 0 20px 40px rgba(8,28,46,0.16);
            border: 1px solid rgba(255,255,255,0.08);
        }
        .hero-label {
            letter-spacing: 0.08em;
            font-size: 0.78rem;
            color: #ccefeb;
            text-transform: uppercase;
            margin-bottom: 0.3rem;
        }
        .hero-value {
            font-size: 3rem;
            font-weight: 800;
            line-height: 1;
            margin-bottom: 0.3rem;
        }
        .hero-note {
            font-size: 0.95rem;
            color: #d5e8f4;
        }
        .soft-card {
            background: rgba(255,255,255,0.76);
            border: 1px solid rgba(16,37,52,0.08);
            border-radius: 20px;
            padding: 1rem 1.1rem;
            box-shadow: 0 10px 30px rgba(16,37,52,0.06);
            backdrop-filter: blur(10px);
        }
        .status-pill {
            display: inline-block;
            padding: 0.2rem 0.7rem;
            border-radius: 999px;
            margin: 0 0.4rem 0.4rem 0;
            font-size: 0.78rem;
            font-weight: 600;
        }
        .status-ok { background: #d8f4ee; color: #0d5f58; }
        .status-warn { background: #fdf2da; color: #936312; }
        .status-bad { background: #ffe0d7; color: #8d3b1e; }
        .section-copy { color: #486175; font-size: 0.96rem; }
        div[data-testid="stMetric"] {
            background: rgba(255,255,255,0.8);
            border: 1px solid rgba(16,37,52,0.08);
            padding: 0.7rem 0.8rem;
            border-radius: 18px;
            box-shadow: 0 10px 24px rgba(16,37,52,0.05);
        }
        </style>
        """,
        unsafe_allow_html=True,
    )


@st.cache_resource
def cached_artifact_state() -> dict[str, Any]:
    try:
        outbreak_model, weather_model, weather_scaler, metadata = load_artifacts()
    except Exception as exc:
        return {"available": False, "error": str(exc), "artifacts": None, "metadata": {}}
    return {
        "available": True,
        "error": "",
        "artifacts": (outbreak_model, weather_model, weather_scaler, metadata),
        "metadata": metadata,
    }


@st.cache_data(ttl=3600, show_spinner=False)
def cached_history_state() -> dict[str, Any]:
    if TRAIN_IMPORT_ERROR is not None:
        return {"available": False, "error": str(TRAIN_IMPORT_ERROR), "frame": pd.DataFrame()}
    try:
        frame = preprocess_frame(load_training_data())
    except Exception as exc:
        return {"available": False, "error": str(exc), "frame": pd.DataFrame()}
    return {"available": True, "error": "", "frame": frame}


@st.cache_data(ttl=900, show_spinner=False)
def cached_prediction(city: str, api_key: str) -> dict[str, Any]:
    return run_prediction(city=city, api_key=api_key)


def derive_thresholds(metadata: dict[str, Any], frame: pd.DataFrame) -> dict[str, dict[str, float]]:
    if metadata.get("outbreak_thresholds"):
        return metadata["outbreak_thresholds"]

    thresholds: dict[str, dict[str, float]] = {}
    for city, city_frame in frame.groupby("city"):
        thresholds[city] = {
            "baseline_median": float(city_frame["total_cases"].median()),
            "outbreak_threshold": float(city_frame["total_cases"].quantile(0.75)),
            "severe_threshold": float(city_frame["total_cases"].quantile(0.90)),
        }
    return thresholds


def prepare_history_frame(frame: pd.DataFrame, thresholds: dict[str, dict[str, float]]) -> pd.DataFrame:
    prepared = frame.copy()
    prepared["week_start_date"] = pd.to_datetime(prepared["week_start_date"])
    prepared["cases_4w_avg"] = (
        prepared.groupby("city")["total_cases"].transform(lambda series: series.rolling(4, min_periods=1).mean())
    )
    prepared["outbreak_threshold"] = prepared["city"].map(
        lambda city: thresholds[city]["outbreak_threshold"]
    )
    prepared["outbreak_flag"] = prepared["total_cases"] >= prepared["outbreak_threshold"]
    prepared["year_month"] = prepared["week_start_date"].dt.to_period("M").astype(str)
    return prepared


def summarize_window(city_frame: pd.DataFrame, thresholds: dict[str, float]) -> dict[str, Any]:
    if city_frame.empty:
        return {}

    return {
        "weeks": int(len(city_frame)),
        "outbreak_weeks": int(city_frame["outbreak_flag"].sum()),
        "peak_cases": int(city_frame["total_cases"].max()),
        "median_cases": round(float(city_frame["total_cases"].median()), 1),
        "avg_temp": round(float(city_frame["station_avg_temp_c"].mean()), 2),
        "avg_humidity": round(float(city_frame["reanalysis_relative_humidity_percent"].mean()), 2),
        "total_rain": round(float(city_frame["precipitation_amt_mm"].sum()), 2),
        "threshold": round(float(thresholds["outbreak_threshold"]), 1),
    }


def build_status_pill(label: str, level: str) -> str:
    classes = {"ok": "status-ok", "warn": "status-warn", "bad": "status-bad"}
    return f'<span class="status-pill {classes[level]}">{label}</span>'


def build_cases_chart(city_frame: pd.DataFrame) -> go.Figure:
    figure = go.Figure()
    figure.add_trace(go.Scatter(x=city_frame["week_start_date"], y=city_frame["total_cases"], name="Weekly cases", line={"color": "#081c2e", "width": 2.2}))
    figure.add_trace(go.Scatter(x=city_frame["week_start_date"], y=city_frame["cases_4w_avg"], name="4-week avg", line={"color": "#f76c3a", "width": 2}))
    figure.add_trace(go.Scatter(x=city_frame["week_start_date"], y=city_frame["outbreak_threshold"], name="Outbreak threshold", line={"color": "#12b3a8", "dash": "dash"}))
    outbreak_points = city_frame[city_frame["outbreak_flag"]]
    if not outbreak_points.empty:
        figure.add_trace(go.Scatter(x=outbreak_points["week_start_date"], y=outbreak_points["total_cases"], mode="markers", name="Outbreak weeks", marker={"color": "#f4b544", "size": 8}))
    figure.update_layout(template=PLOTLY_TEMPLATE, margin={"l": 10, "r": 10, "t": 10, "b": 10}, legend={"orientation": "h", "y": 1.08})
    return figure


def build_climate_chart(city_frame: pd.DataFrame) -> go.Figure:
    figure = make_subplots(specs=[[{"secondary_y": True}]])
    figure.add_trace(go.Scatter(x=city_frame["week_start_date"], y=city_frame["station_avg_temp_c"], name="Avg temp (C)", line={"color": "#f76c3a", "width": 2}), secondary_y=False)
    figure.add_trace(go.Scatter(x=city_frame["week_start_date"], y=city_frame["reanalysis_relative_humidity_percent"], name="Humidity (%)", line={"color": "#12b3a8", "width": 2}), secondary_y=False)
    figure.add_trace(go.Bar(x=city_frame["week_start_date"], y=city_frame["precipitation_amt_mm"], name="Rain (mm)", marker={"color": "#8ecae6", "opacity": 0.65}), secondary_y=True)
    figure.update_layout(template=PLOTLY_TEMPLATE, margin={"l": 10, "r": 10, "t": 10, "b": 10}, legend={"orientation": "h", "y": 1.08}, barmode="overlay")
    figure.update_yaxes(title_text="Temp / Humidity", secondary_y=False)
    figure.update_yaxes(title_text="Rain (mm)", secondary_y=True)
    return figure


def build_monthly_outbreak_chart(city_frame: pd.DataFrame) -> go.Figure:
    monthly = city_frame.groupby("year_month", as_index=False)["outbreak_flag"].sum()
    figure = px.bar(monthly, x="year_month", y="outbreak_flag", labels={"year_month": "Month", "outbreak_flag": "Outbreak weeks"}, color="outbreak_flag", color_continuous_scale=["#d8f4ee", "#f76c3a"])
    figure.update_layout(template=PLOTLY_TEMPLATE, margin={"l": 10, "r": 10, "t": 10, "b": 10}, coloraxis_showscale=False)
    return figure


def build_forecast_chart(result: dict[str, Any]) -> go.Figure:
    forecast_df = forecast_vectors_to_frame(result["forecast_vectors"])
    current_row = pd.DataFrame([{
        "week_ahead": "Now",
        "avg_temp_c": round(float(result["current_vector"]["station_avg_temp_c"]), 2),
        "humidity_pct": round(float(result["current_vector"]["reanalysis_relative_humidity_percent"]), 2),
        "rain_mm": round(float(result["current_vector"]["precipitation_amt_mm"]), 2),
    }])
    chart_df = pd.concat([current_row, forecast_df], ignore_index=True)
    figure = px.line(chart_df, x="week_ahead", y=["avg_temp_c", "humidity_pct", "rain_mm"], markers=True, labels={"value": "Value", "variable": "Signal", "week_ahead": "Week"})
    figure.update_layout(template=PLOTLY_TEMPLATE, margin={"l": 10, "r": 10, "t": 10, "b": 10}, legend={"orientation": "h", "y": 1.08})
    return figure


def build_stock_chart(stock_df: pd.DataFrame) -> go.Figure:
    figure = px.bar(stock_df, x="ticker", y="signal_score", color="recommendation", text="signal_score", color_discrete_map={"BUY": "#0d9488", "WATCH": "#f59e0b", "HOLD": "#64748b"})
    figure.update_layout(template=PLOTLY_TEMPLATE, margin={"l": 10, "r": 10, "t": 10, "b": 10}, coloraxis_showscale=False)
    figure.update_traces(texttemplate="%{text:.3f}", textposition="outside")
    return figure


def build_driver_frame(result: dict[str, Any]) -> pd.DataFrame:
    city = result["city"]
    metadata = result["metadata"]
    medians = metadata["city_feature_medians"][city]
    current_vector = result["current_vector"]
    forecast_mean = pd.DataFrame(result["forecast_vectors"]).mean(numeric_only=True).to_dict()
    factors = [
        ("Temperature", "station_avg_temp_c", "Warmer conditions can accelerate mosquito activity when sustained."),
        ("Humidity", "reanalysis_relative_humidity_percent", "High humidity often supports mosquito survival."),
        ("Rainfall", "precipitation_amt_mm", "Rainfall changes breeding-site availability."),
        ("Specific humidity", "reanalysis_specific_humidity_g_per_kg", "Moisture load captures atmospheric suitability."),
    ]
    rows = []
    for label, feature_name, note in factors:
        baseline = float(medians[feature_name])
        current_value = float(current_vector[feature_name])
        forecast_value = float(forecast_mean.get(feature_name, current_value))
        delta = current_value - baseline
        direction = "Above baseline" if delta > 0.5 else "Below baseline" if delta < -0.5 else "Near baseline"
        rows.append({
            "factor": label,
            "current": round(current_value, 2),
            "baseline": round(baseline, 2),
            "forecast_avg": round(forecast_value, 2),
            "signal": direction,
            "why_it_matters": note,
            "magnitude": abs(delta),
        })
    driver_frame = pd.DataFrame(rows).sort_values("magnitude", ascending=False).drop(columns="magnitude")
    return driver_frame


def build_snapshot_json(result: dict[str, Any], summary: dict[str, Any], date_window: tuple[Any, Any]) -> str:
    payload = {
        "city": result.get("ui_city_name", result.get("city_cfg", {}).get("display_name")),
        "benchmark_city_name": result.get("benchmark_city_name", result.get("city_cfg", {}).get("display_name")),
        "timestamp_utc": str(result.get("timestamp_utc")),
        "outbreak_probability": result.get("outbreak_probability"),
        "risk_level": result.get("risk_level"),
        "estimated_case_band": result.get("estimated_case_band"),
        "historical_window": {"start": str(date_window[0]), "end": str(date_window[1]), "summary": summary},
        "forecast_vectors": result.get("forecast_vectors"),
        "stock_signals": result.get("stock_signals"),
    }
    return json.dumps(payload, indent=2, default=str)


def build_ai_context_packet(result: dict[str, Any], summary: dict[str, Any], date_window: tuple[Any, Any]) -> dict[str, Any]:
    forecast_df = forecast_vectors_to_frame(result["forecast_vectors"])
    stock_df = stock_signals_to_frame(result["stock_signals"])
    driver_df = build_driver_frame(result)
    return {
        "display_city_name": result.get("ui_city_name", result["city_cfg"]["display_name"]),
        "benchmark_city_name": result.get("benchmark_city_name", result["city_cfg"]["display_name"]),
        "timestamp_utc": str(result["timestamp_utc"]),
        "historical_window": {
            "start": str(date_window[0]),
            "end": str(date_window[1]),
            "summary": summary,
        },
        "outbreak_probability": round(float(result["outbreak_probability"]), 6),
        "risk_level": result["risk_level"],
        "estimated_case_band": list(result["estimated_case_band"]),
        "current_vector": result["current_vector"],
        "forecast_weather": forecast_df.to_dict(orient="records"),
        "stock_signals": stock_df.to_dict(orient="records"),
        "driver_frame": driver_df.to_dict(orient="records"),
    }


def generate_ai_brief(result: dict[str, Any], summary: dict[str, Any], date_window: tuple[Any, Any], api_key: str, model_name: str) -> str:
    if genai is None or genai_types is None:
        raise RuntimeError("google-genai is not available in the current environment.")

    context_packet = build_ai_context_packet(result, summary, date_window)
    prompt = f"""
    You are writing a detailed climate-risk dashboard briefing for a hackathon demo.
    Use only the structured context below. Do not invent missing data. Do not claim model certainty.

    Context:
    {json.dumps(context_packet, indent=2, default=str)}

    Write a rich markdown briefing with these exact sections:
    1. Executive Summary
    2. Historical Context
    3. Climate Driver Interpretation
    4. Forecast Outlook
    5. Public Health Actions
    6. Market Watch
    7. Caveats and Model Limits

    Requirements:
    - Each section should contain 2 to 4 high-signal bullet points.
    - Explain why the current risk is high, moderate, elevated, or low using the climate signals.
    - Reference the selected historical window when useful.
    - Mention the benchmark-city mapping carefully without making it the focus.
    - Keep the tone executive, analytical, and presentation-ready.
    """.strip()

    with genai.Client(api_key=api_key) as client:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=genai_types.GenerateContentConfig(
                system_instruction="You are an epidemiology and market-risk analyst. Be factual, cautious, and concise. Do not give medical or investment advice.",
                temperature=0.35,
                max_output_tokens=1400,
            ),
        )
    return (response.text or "").strip()


def generate_ai_chat_answer(
    result: dict[str, Any],
    summary: dict[str, Any],
    date_window: tuple[Any, Any],
    api_key: str,
    model_name: str,
    user_question: str,
    chat_history: list[dict[str, str]],
) -> str:
    if genai is None or genai_types is None:
        raise RuntimeError("google-genai is not available in the current environment.")

    context_packet = build_ai_context_packet(result, summary, date_window)
    trimmed_history = chat_history[-8:]
    history_block = "\n".join(
        f"{message['role'].upper()}: {message['content']}" for message in trimmed_history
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
    {user_question}

    Answer style:
    - Be specific and useful.
    - Use short paragraphs or bullets when helpful.
    - Explain the reasoning from the actual dashboard numbers.
    - Avoid generic health or market advice beyond the context.
    - Mention uncertainty when appropriate.
    """.strip()

    with genai.Client(api_key=api_key) as client:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=genai_types.GenerateContentConfig(
                system_instruction="You are a careful outbreak-risk and climate analytics assistant. Stay grounded in the provided dashboard context.",
                temperature=0.3,
                max_output_tokens=900,
            ),
        )
    return (response.text or "").strip()


def render_header(status_html: str) -> None:
    st.markdown("## ClimateGuard Command Center")
    st.markdown(
        "Live weather, outbreak forecasting, historical outbreak context, stock intelligence, and optional Gemini narrative analysis in one dashboard.",
    )
    st.caption("UI city labels are currently India-facing placeholders. The underlying trained benchmark mapping remains `sj -> San Juan` and `iq -> Iquitos` until the model is retrained on India data.")
    st.markdown(status_html, unsafe_allow_html=True)


def render_hero(result: dict[str, Any] | None, city_name: str, historical_summary: dict[str, Any]) -> None:
    if result is None:
        st.markdown(
            f"""
            <div class="hero-card">
                <div class="hero-label">{city_name}</div>
                <div class="hero-value">Dashboard ready</div>
                <div class="hero-note">Use the sidebar to select the city, date range, and refresh the live forecast.</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        return

    st.markdown(
        f"""
        <div class="hero-card">
            <div class="hero-label">{result.get('ui_city_name', result['city_cfg']['display_name'])}</div>
            <div class="hero-value">{result['outbreak_probability']:.1%}</div>
            <div class="hero-note">Risk level: {result['risk_level']} | Estimated weekly case band: {result['estimated_case_band'][0]} - {result['estimated_case_band'][1]} | Historical outbreak weeks in selected range: {historical_summary.get('outbreak_weeks', 'N/A')}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_model_room(metadata: dict[str, Any], artifact_state: dict[str, Any], history_state: dict[str, Any], thresholds: dict[str, dict[str, float]]) -> None:
    left_col, right_col = st.columns([1.0, 1.1])
    with left_col:
        st.markdown("### Model health")
        if artifact_state["available"]:
            classifier_metrics = metadata.get("classifier_metrics", {})
            weather_metrics = metadata.get("weather_metrics", {})
            metric_cols = st.columns(3)
            metric_cols[0].metric("Accuracy", f"{classifier_metrics.get('accuracy', 0.0):.2%}")
            metric_cols[1].metric("ROC-AUC", f"{classifier_metrics.get('roc_auc', 0.0):.2%}")
            metric_cols[2].metric("LSTM MSE", f"{weather_metrics.get('val_mse', 0.0):.3f}")
            st.json({
                "classifier_backend": metadata.get("classifier_backend"),
                "training_periods": metadata.get("training_periods", {}),
                "weather_metrics": weather_metrics,
            })
        else:
            st.warning(artifact_state["error"])
    with right_col:
        st.markdown("### Data and thresholds")
        st.write("Expected historical columns:")
        st.code(", ".join(EXPECTED_DATA_COLUMNS), language="text")
        if history_state["available"]:
            st.dataframe(pd.DataFrame(thresholds).T.reset_index().rename(columns={"index": "city"}), use_container_width=True, hide_index=True)
        else:
            st.info("Historical DengAI data is unavailable in this workspace, so date-driven historical views are disabled.")


def main() -> None:
    inject_styles()

    artifact_state = cached_artifact_state()
    metadata = artifact_state["metadata"]
    history_state = cached_history_state()
    thresholds = derive_thresholds(metadata, history_state["frame"]) if history_state["available"] else {}
    history_frame = prepare_history_frame(history_state["frame"], thresholds) if history_state["available"] else pd.DataFrame()

    openweather_key = get_setting("OPENWEATHER_API_KEY")
    gemini_key = get_setting("GEMINI_API_KEY") or get_setting("GOOGLE_API_KEY")
    gemini_model = get_setting("GEMINI_MODEL", "gemini-2.5-flash")

    st.sidebar.markdown("## Controls")
    city = st.sidebar.selectbox("City", options=list(CITY_OPTIONS.keys()), format_func=display_city_name)
    city_name = display_city_name(city)
    st.sidebar.caption(
        f"Display alias: {city_name} | Model mapping: {benchmark_city_name(city)}"
    )

    city_history = history_frame[history_frame["city"] == city].copy() if history_state["available"] else pd.DataFrame()
    if not city_history.empty:
        min_date = city_history["week_start_date"].min().date()
        max_date = city_history["week_start_date"].max().date()
        default_start = max(min_date, max_date - timedelta(days=365 * 2))
        date_window = st.sidebar.date_input("Historical date range", value=(default_start, max_date), min_value=min_date, max_value=max_date)
        if isinstance(date_window, (list, tuple)):
            if len(date_window) == 2:
                start_date, end_date = date_window[0], date_window[1]
            elif len(date_window) == 1:
                start_date = end_date = date_window[0]
            else:
                start_date = end_date = max_date
        else:
            start_date = end_date = date_window
        city_history = city_history[(city_history["week_start_date"].dt.date >= start_date) & (city_history["week_start_date"].dt.date <= end_date)].copy()
    else:
        start_date = end_date = None

    refresh_live = st.sidebar.button("Refresh live forecast", type="primary", use_container_width=True)
    ask_ai = st.sidebar.button("Generate AI briefing", use_container_width=True)

    status_html = "".join(
        [
            build_status_pill("Models ready" if artifact_state["available"] else "Models missing", "ok" if artifact_state["available"] else "bad"),
            build_status_pill("History ready" if history_state["available"] else "History unavailable", "ok" if history_state["available"] else "warn"),
            build_status_pill("OpenWeather connected" if openweather_key else "OpenWeather key missing", "ok" if openweather_key else "bad"),
            build_status_pill("Gemini connected" if gemini_key else "Gemini key missing", "ok" if gemini_key else "warn"),
        ]
    )
    render_header(status_html)

    if st.session_state.get("selected_city") != city:
        st.session_state["selected_city"] = city
        st.session_state["prediction_result"] = None
        st.session_state["ai_brief"] = ""
        st.session_state["ai_chat_history"] = []

    historical_summary = summarize_window(city_history, thresholds.get(city, {})) if not city_history.empty else {}

    if refresh_live:
        if not artifact_state["available"]:
            st.error("Run train.py first so the dashboard has the saved models it needs.")
        elif not openweather_key:
            st.error("Add OPENWEATHER_API_KEY to .env or Streamlit secrets. The dashboard reads it automatically.")
        else:
            with st.spinner("Fetching live weather, forecasting climate, and scoring risk..."):
                st.session_state["prediction_result"] = cached_prediction(city=city, api_key=openweather_key)
                st.session_state["prediction_result"]["ui_city_name"] = city_name
                st.session_state["prediction_result"]["benchmark_city_name"] = benchmark_city_name(city)
                st.session_state["ai_brief"] = ""
                st.session_state["ai_chat_history"] = []

    render_hero(st.session_state.get("prediction_result"), city_name, historical_summary)

    overview_tab, history_tab, forecast_tab, market_tab, model_tab = st.tabs(
        ["Command Center", "Historical Lens", "Forecast Lab", "Market Pulse", "Model Room"]
    )

    with overview_tab:
        result = st.session_state.get("prediction_result")
        if result is None:
            st.info("Refresh the live forecast to unlock the full command center. Historical analytics and model metadata are still available below.")
        else:
            summary_cols = st.columns(4)
            summary_cols[0].metric("Current avg temp", f"{result['current_vector']['station_avg_temp_c']:.2f} C")
            summary_cols[1].metric("Current humidity", f"{result['current_vector']['reanalysis_relative_humidity_percent']:.2f} %")
            summary_cols[2].metric("Rain proxy", f"{result['current_vector']['precipitation_amt_mm']:.2f} mm")
            summary_cols[3].metric("Case band", f"{result['estimated_case_band'][0]} - {result['estimated_case_band'][1]}")

            left_col, right_col = st.columns([1.35, 0.9])
            with left_col:
                st.markdown("### Forecast path")
                st.plotly_chart(build_forecast_chart(result), use_container_width=True, key="overview_forecast_chart")
                if not result["stock_data_available"]:
                    st.info("Yahoo Finance was unavailable during this refresh, so signal scores use outbreak intensity with the fallback logic.")
            with right_col:
                st.markdown("### AI narrative and copilot")
                action_cols = st.columns([1.0, 1.0])
                clear_chat = action_cols[1].button("Clear AI chat", use_container_width=True)
                if clear_chat:
                    st.session_state["ai_chat_history"] = []
                if ask_ai:
                    if not gemini_key:
                        st.warning("Add GEMINI_API_KEY to .env or Streamlit secrets to enable AI commentary.")
                    else:
                        with st.spinner("Writing a fuller executive briefing..."):
                            st.session_state["ai_brief"] = generate_ai_brief(
                                result=result,
                                summary=historical_summary,
                                date_window=(start_date, end_date),
                                api_key=gemini_key,
                                model_name=gemini_model,
                            )
                brief = st.session_state.get("ai_brief", "")
                if brief:
                    st.markdown(f'<div class="soft-card">{brief.replace(chr(10), "<br>")}</div>', unsafe_allow_html=True)
                else:
                    st.markdown('<div class="soft-card">Generate the AI briefing to produce a fuller executive summary with historical context, climate interpretation, public-health implications, market watch, and caveats.</div>', unsafe_allow_html=True)

                st.markdown("#### Ask the dashboard")
                st.caption("Ask follow-up questions like: What variables are driving risk? How does this compare to the selected historical period? Why is the stock signal only HOLD?")
                chat_history = st.session_state.setdefault("ai_chat_history", [])
                for index, message in enumerate(chat_history):
                    with st.chat_message("assistant" if message["role"] == "assistant" else "user"):
                        st.markdown(message["content"])

                user_question = st.chat_input("Ask a question about the current forecast, history, or stock signals...", key="command_center_chat_input")
                if user_question:
                    chat_history.append({"role": "user", "content": user_question})
                    with st.chat_message("user"):
                        st.markdown(user_question)
                    if not gemini_key:
                        answer = "Add GEMINI_API_KEY to `.env` or Streamlit secrets to enable the AI copilot."
                        with st.chat_message("assistant"):
                            st.markdown(answer)
                    else:
                        with st.chat_message("assistant"):
                            with st.spinner("Thinking through the dashboard context..."):
                                answer = generate_ai_chat_answer(
                                    result=result,
                                    summary=historical_summary,
                                    date_window=(start_date, end_date),
                                    api_key=gemini_key,
                                    model_name=gemini_model,
                                    user_question=user_question,
                                    chat_history=chat_history,
                                )
                                st.markdown(answer)
                    chat_history.append({"role": "assistant", "content": answer})
                snapshot_json = build_snapshot_json(result, historical_summary, (start_date, end_date))
                st.download_button("Download snapshot JSON", data=snapshot_json, file_name=f"climateguard_{city}_snapshot.json", mime="application/json", use_container_width=True)

    with history_tab:
        st.markdown("### Historical outbreak context")
        if city_history.empty:
            st.warning("Historical DengAI data is not available or is not in the expected schema. Use the canonical DengAI files in data/raw to unlock date-based history views.")
            st.code(", ".join(EXPECTED_DATA_COLUMNS), language="text")
        else:
            metric_cols = st.columns(4)
            metric_cols[0].metric("Weeks in view", historical_summary.get("weeks", 0))
            metric_cols[1].metric("Outbreak weeks", historical_summary.get("outbreak_weeks", 0))
            metric_cols[2].metric("Peak cases", historical_summary.get("peak_cases", 0))
            metric_cols[3].metric("Threshold", historical_summary.get("threshold", 0))
            st.plotly_chart(build_cases_chart(city_history), use_container_width=True, key="history_cases_chart")
            climate_left, climate_right = st.columns([1.2, 0.9])
            with climate_left:
                st.plotly_chart(build_climate_chart(city_history), use_container_width=True, key="history_climate_chart")
            with climate_right:
                st.plotly_chart(build_monthly_outbreak_chart(city_history), use_container_width=True, key="history_monthly_chart")

    with forecast_tab:
        st.markdown("### Forecast lab")
        result = st.session_state.get("prediction_result")
        if result is None:
            st.info("Refresh the live forecast to inspect the future weather path and driver signals.")
        else:
            st.plotly_chart(build_forecast_chart(result), use_container_width=True, key="forecast_lab_chart")
            driver_frame = build_driver_frame(result)
            left_col, right_col = st.columns([0.95, 1.05])
            with left_col:
                st.markdown("#### Forecast table")
                st.dataframe(forecast_vectors_to_frame(result["forecast_vectors"]), use_container_width=True, hide_index=True)
            with right_col:
                st.markdown("#### Climate drivers")
                st.dataframe(driver_frame, use_container_width=True, hide_index=True)

    with market_tab:
        st.markdown("### Market pulse")
        result = st.session_state.get("prediction_result")
        if result is None:
            st.info("Refresh the live forecast to generate the latest pharma signal table.")
        else:
            stock_df = stock_signals_to_frame(result["stock_signals"])
            st.plotly_chart(build_stock_chart(stock_df), use_container_width=True, key="market_stock_chart")
            st.dataframe(stock_df, use_container_width=True, hide_index=True)

    with model_tab:
        render_model_room(metadata, artifact_state, history_state, thresholds)


if __name__ == "__main__":
    main()
