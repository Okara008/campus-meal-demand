"""Reusable Pandas/NumPy calculations, taken from the group's notebook.

Every function takes the CLEANED DataFrame from cleaning.clean() and returns plain,
JSON-safe Python data (NaN becomes None), so the API can send it straight to React.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from cleaning import DAY_ORDER, FOODS


def _num(x, digits: int | None = None):
    """JSON-safe number: NaN/inf -> None, numpy types -> Python types."""
    if x is None:
        return None
    x = float(x)
    if not np.isfinite(x):
        return None
    return round(x, digits) if digits is not None else x


def _total_purchases(df: pd.DataFrame) -> pd.Series:
    """Daily total, counted only when all 11 foods were recorded (as in the notebook)."""
    return df[FOODS].sum(axis=1, min_count=len(FOODS))


def _filled_for_trends(df: pd.DataFrame) -> pd.DataFrame:
    """Copy where each missing food count = median of that food on the same weekday.
    Used only for the line graphs so every day appears without making the trend jump."""
    filled = df.copy()
    for f in FOODS:
        filled[f] = filled[f].fillna(filled.groupby("Day")[f].transform("median"))
    filled["Total Meals"] = filled[FOODS].sum(axis=1)
    return filled


# ---------------------------------------------------------------- NumPy analysis
def numpy_analysis(df: pd.DataFrame) -> dict:
    data = df[FOODS].to_numpy(dtype=float)
    students = df["Students Present"].to_numpy(dtype=float)

    mean_d = np.nanmean(data, axis=0)
    median_d = np.nanmedian(data, axis=0)
    min_d = np.nanmin(data, axis=0)
    max_d = np.nanmax(data, axis=0)
    std_d = np.nanstd(data, axis=0, ddof=1)  # sample standard deviation
    cv_d = std_d / mean_d * 100
    n_valid = np.sum(~np.isnan(data), axis=0)

    foods = []
    for i, f in enumerate(FOODS):
        foods.append({
            "food": f,
            "average": _num(mean_d[i], 1),
            "median": _num(median_d[i], 1),
            "min": _num(min_d[i]),
            "max": _num(max_d[i]),
            "std_dev": _num(std_d[i], 1),
            "cv_percent": _num(cv_d[i], 1),
            "valid_days": int(n_valid[i]),
        })
    foods.sort(key=lambda r: r["average"], reverse=True)

    complete = ~np.isnan(students) & ~np.isnan(data).any(axis=1)
    total = data[complete].sum(axis=1)
    att = students[complete]
    r = np.corrcoef(att, total)[0, 1]
    if r >= 0.7:
        strength = "strong positive"
    elif r >= 0.4:
        strength = "moderate positive"
    elif r > -0.4:
        strength = "weak"
    else:
        strength = "negative"

    return {
        "foods": foods,
        "highest_average": foods[0]["food"],
        "lowest_average": foods[-1]["food"],
        "most_variable": max(foods, key=lambda r: r["std_dev"])["food"],
        "correlation": {
            "r": _num(r, 3),
            "strength": strength,
            "days_used": int(complete.sum()),
            "days_total": int(len(students)),
            "purchases_per_student": _num(np.mean(total / att), 2),
        },
    }


# --------------------------------------------------------------- Pandas analysis
def pandas_analysis(df: pd.DataFrame) -> dict:
    total_sales = df[FOODS].sum().sort_values(ascending=False)
    grand_total = total_sales.sum()
    pct = (total_sales / grand_total * 100).round(2)
    missing_cells = df[FOODS].isna().sum()

    ranking = [
        {"rank": i + 1, "food": f, "total": int(total_sales[f]), "percent": _num(pct[f], 2),
         "missing_days": int(missing_cells[f])}
        for i, f in enumerate(total_sales.index)
    ]

    d = df.copy()
    d["Total Purchases"] = _total_purchases(d)
    daily = [
        {"date": dt.strftime("%Y-%m-%d"), "day": dy, "total": _num(t)}
        for dt, dy, t in zip(d["Date"], d["Day"], d["Total Purchases"])
    ]

    by_day = (d.groupby("Day")[["Total Purchases"] + FOODS].mean().reindex(DAY_ORDER))
    day_counts = d.dropna(subset=["Total Purchases"]).groupby("Day").size().reindex(DAY_ORDER)
    weekday = [
        {"day": day, "average_total": _num(by_day.loc[day, "Total Purchases"], 1),
         "days_used": int(day_counts.get(day, 0)),
         "foods": {f: _num(by_day.loc[day, f], 1) for f in FOODS}}
        for day in DAY_ORDER
    ]
    avg_total = by_day["Total Purchases"]

    return {
        "total_per_food": ranking,
        "most_popular": ranking[0],
        "least_popular": ranking[-1],
        "grand_total": int(grand_total),
        "daily_totals": daily,
        "days_with_complete_total": int(d["Total Purchases"].notna().sum()),
        "weekday_demand": weekday,
        "busiest_weekday": avg_total.idxmax(),
        "quietest_weekday": avg_total.idxmin(),
    }


# ------------------------------------------------------------------ Visualisations
def bar_data(df: pd.DataFrame) -> dict:
    pa = pandas_analysis(df)
    return {
        "total_per_food": {
            "labels": [r["food"] for r in pa["total_per_food"]],
            "values": [r["total"] for r in pa["total_per_food"]],
        },
        "average_by_weekday": {
            "labels": [w["day"] for w in pa["weekday_demand"]],
            "values": [w["average_total"] for w in pa["weekday_demand"]],
            "days_used": [w["days_used"] for w in pa["weekday_demand"]],
        },
    }


def line_data(df: pd.DataFrame, window: int = 7) -> dict:
    filled = _filled_for_trends(df)
    dates = [d.strftime("%Y-%m-%d") for d in filled["Date"]]
    ma = lambda s: [_num(v, 1) for v in s.rolling(window, center=True).mean()]
    top = filled[FOODS].sum().sort_values(ascending=False)
    n_filled = int(df[FOODS].isna().sum().sum())
    return {
        "dates": dates,
        "window": window,
        "filled_cells": n_filled,
        "total_meals": {
            "daily": [_num(v) for v in filled["Total Meals"]],
            "moving_average": ma(filled["Total Meals"]),
        },
        "foods": {
            f: {"daily": [_num(v) for v in filled[f]], "moving_average": ma(filled[f])}
            for f in FOODS
        },
        "default_foods": top.head(4).index.tolist(),
        "food_order": top.index.tolist(),
    }


# ----------------------------------------------------------------------- Overview
def overview(df: pd.DataFrame) -> dict:
    na = numpy_analysis(df)
    pa = pandas_analysis(df)
    totals = _total_purchases(df).dropna()
    return {
        "cards": {
            "records": int(len(df)),
            "food_categories": len(FOODS),
            "total_purchases": pa["grand_total"],
            "average_daily_purchases": _num(totals.mean(), 1),
            "average_daily_days_used": int(len(totals)),
        },
        "period": {"start": df["Date"].min().strftime("%Y-%m-%d"),
                   "end": df["Date"].max().strftime("%Y-%m-%d")},
        "key_findings": {
            "most_popular_food": pa["most_popular"],
            "least_popular_food": pa["least_popular"],
            "busiest_weekday": pa["busiest_weekday"],
            "busiest_weekday_average": next(w["average_total"] for w in pa["weekday_demand"]
                                            if w["day"] == pa["busiest_weekday"]),
            "quietest_weekday": pa["quietest_weekday"],
            "correlation": na["correlation"],
        },
        "preview_chart": bar_data(df)["total_per_food"],
    }
