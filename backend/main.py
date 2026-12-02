"""FastAPI application for the Campus Meal Demand website.

Run locally:   uvicorn main:app --reload --port 8000
All numbers come from cleaning.py / analysis.py, which use the supplied CSV.
"""
from __future__ import annotations

import math
import os
from functools import lru_cache
from typing import Literal

from datetime import datetime

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response

import analysis
import cleaning
import prediction
from cleaning import DAY_ORDER

app = FastAPI(title="Campus Meal Demand API", version="1.0.0")

# Comma-separated list of allowed website addresses, e.g.
#   ALLOWED_ORIGINS=https://my-site.vercel.app,https://my-site.netlify.app
origins = [o.strip() for o in os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET"], allow_headers=["*"])


@lru_cache(maxsize=1)
def _data():
    """Load the CSV once: (raw text copy, cleaned copy, cleaning actions)."""
    raw = cleaning.load_raw()
    cleaned, actions = cleaning.clean(raw)
    return raw, cleaned, actions


@app.get("/api/health")
def health():
    raw, cleaned, _ = _data()
    return {"status": "ok", "records": int(len(cleaned))}


@app.get("/api/overview")
def get_overview():
    return analysis.overview(_data()[1])


@app.get("/api/dataset")
def get_dataset(
    version: Literal["cleaned", "raw"] = "cleaned",
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    search: str = "",
):
    raw, cleaned, _ = _data()
    if version == "raw":
        table = raw
    else:
        table = cleaned.copy()
        table["Date"] = table["Date"].dt.strftime("%Y-%m-%d")
    text = table.astype(str)
    if search.strip():
        mask = text.apply(lambda c: c.str.contains(search.strip(), case=False, regex=False)).any(axis=1)
        table = table[mask]
    total = int(len(table))
    start = (page - 1) * page_size
    chunk = table.iloc[start:start + page_size]
    rows = [[None if (isinstance(v, float) and math.isnan(v)) else (v if isinstance(v, str) else
             (int(v) if float(v).is_integer() else float(v))) for v in rec]
            for rec in chunk.itertuples(index=False, name=None)]
    return {
        "version": version,
        "columns": list(table.columns),
        "rows": rows,
        "total": total,
        "page": page,
        "pages": max(1, math.ceil(total / page_size)),
        "dimensions": {"rows": int(len(cleaned)), "columns": int(cleaned.shape[1])},
        "simulated": True,
    }


@app.get("/api/dataset/quality")
def get_quality():
    raw, cleaned, actions = _data()
    report = cleaning.data_quality_report(raw)
    report["cleaning_actions"] = actions
    report["missing_after_cleaning"] = cleaning.missing_summary(cleaned)
    return report


@app.get("/api/dataset/download")
def download(version: Literal["raw", "cleaned"] = "raw"):
    if version == "raw":
        if not cleaning.DATA_PATH.exists():
            raise HTTPException(404, "Dataset file not found")
        return FileResponse(cleaning.DATA_PATH, media_type="text/csv",
                            filename="Campus_Meal_Demand_Dataset.csv")
    cleaned = _data()[1].copy()
    cleaned["Date"] = cleaned["Date"].dt.strftime("%Y-%m-%d")
    return Response(cleaned.to_csv(index=False), media_type="text/csv", headers={
        "Content-Disposition": 'attachment; filename="Campus_Meal_Demand_Cleaned.csv"'})


@app.get("/api/analysis/numpy")
def get_numpy():
    return analysis.numpy_analysis(_data()[1])


@app.get("/api/analysis/pandas")
def get_pandas():
    return analysis.pandas_analysis(_data()[1])


@app.get("/api/visualizations/bar")
def get_bar():
    return analysis.bar_data(_data()[1])


@app.get("/api/visualizations/line")
def get_line():
    return analysis.line_data(_data()[1])


@app.get("/api/predict")
def get_predict(
    students: int = Query(..., ge=1, le=2000, description="Expected number of students"),
    day: str = Query(..., description="Day of the week, e.g. Monday"),
    date: str = Query(..., description="Date in YYYY-MM-DD format"),
):
    day = day.strip().capitalize()
    if day not in DAY_ORDER:
        raise HTTPException(400, "Choose a day of the week from the list.")
    try:
        parsed = datetime.strptime(date.strip(), "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(400, "Enter a valid date.")
    if parsed.strftime("%A") != day:
        raise HTTPException(400, f"{parsed.isoformat()} is a {parsed.strftime('%A')}, not a {day}. "
                                 "Please check the date or the day.")
    return prediction.predict_demand(_data()[1], students, day, parsed.isoformat())
