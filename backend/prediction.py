"""Demand estimate for a planned day, using the cleaned historical records.

Plain-language method:
  1. For each food and weekday, look at past days with that weekday and work out
     how many portions were bought per student present (the median of those daily ratios).
  2. Multiply that ratio by the expected number of students.
Weekday ratios are used because weekends are much quieter. If a weekday has fewer than
MIN_DAYS usable records, all days are used instead, and the result says so.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from cleaning import DAY_ORDER, FOODS

MIN_DAYS = 5


def _per_student_ratios(df: pd.DataFrame, day: str) -> dict[str, dict]:
    base = df.dropna(subset=["Students Present"])
    base = base[base["Students Present"] > 0]
    weekday = base[base["Day"] == day]
    out = {}
    for food in FOODS:
        pair = weekday[["Students Present", food]].dropna()
        scope = f"past {day}s"
        if len(pair) < MIN_DAYS:
            pair = base[["Students Present", food]].dropna()
            scope = "all past days"
        ratio = pair[food] / pair["Students Present"]
        out[food] = {"per_student": float(np.median(ratio)),
                     "days_used": int(len(pair)), "scope": scope}
    return out


def predict_demand(df: pd.DataFrame, students: int, day: str, date: str) -> dict:
    ratios = _per_student_ratios(df, day)
    foods = []
    for food in FOODS:  # keep the dataset's food order
        r = ratios[food]
        foods.append({
            "food": food,
            "quantity": int(round(students * r["per_student"])),
            "per_student": round(r["per_student"], 3),
            "days_used": r["days_used"],
            "scope": r["scope"],
        })
    high = max(foods, key=lambda f: f["quantity"])
    low = min(foods, key=lambda f: f["quantity"])
    scopes = sorted({f["scope"] for f in foods})
    return {
        "input": {"students": students, "day": day, "date": date},
        "foods": foods,
        "highest": {"food": high["food"], "quantity": high["quantity"]},
        "lowest": {"food": low["food"], "quantity": low["quantity"]},
        "total": sum(f["quantity"] for f in foods),
        "chart": {"labels": [f["food"] for f in foods], "values": [f["quantity"] for f in foods]},
        "days_used": min(f["days_used"] for f in foods),
        "scopes": scopes,
        "method": ("For each food, the median number of portions bought per student on "
                   f"{scopes[0] if len(scopes) == 1 else 'the matching days'} is multiplied by "
                   "the expected number of students."),
        "disclaimer": ("An estimate from past records, for planning only. "
                       "It is not a guaranteed prediction or a trained machine-learning model."),
    }
