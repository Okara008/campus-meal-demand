"""Data-cleaning functions for the Campus Meal Demand project.

These functions follow the group's notebook (notebooks/campus_meal_analysis.ipynb).
The original CSV is never modified: it is read as text, and cleaning is done on a copy.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

DATA_PATH = Path(__file__).parent / "data" / "Campus_Meal_Demand_Dataset.csv"

FOODS = [
    "Beans", "Rice", "Spaghetti", "Yam", "Amala", "Chicken",
    "Ice cream", "Cake", "Moi moi", "Potatoes", "Plantain",
]
NUM_COLS = ["Students Present"] + FOODS
DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
PLACEHOLDERS = ["N/A", "-"]

# A value is flagged when it is above: median + MAD_K * 1.4826 * MAD  (robust spread).
MAD_K = 5
# A flagged value is only set to missing automatically when it is also this many
# times the food's median (an extreme value). Milder flags are reported but kept.
EXTREME_MULTIPLE = 3


def load_raw(path: Path = DATA_PATH) -> pd.DataFrame:
    """Read the CSV exactly as written (all text). Nothing is converted or lost."""
    return pd.read_csv(path, dtype=str, keep_default_na=False)


def _parse_dates(series: pd.Series) -> pd.Series:
    """ISO (YYYY-MM-DD) first, then DD/MM/YYYY, so day and month stay in the right order."""
    s = series.astype(str).str.strip()
    iso = pd.to_datetime(s, format="%Y-%m-%d", errors="coerce")
    dmy = pd.to_datetime(s, format="%d/%m/%Y", errors="coerce")
    return iso.fillna(dmy)


def find_unusual_high(df: pd.DataFrame, foods: list[str] = FOODS) -> list[dict]:
    """NumPy check: values far above a food's typical level, for review against the source."""
    arr = df[foods].to_numpy(dtype=float)
    med = np.nanmedian(arr, axis=0)
    mad = np.nanmedian(np.abs(arr - med), axis=0)
    threshold = med + MAD_K * 1.4826 * mad
    with np.errstate(invalid="ignore"):
        rows, cols = np.where(arr > threshold)
    out = []
    for r, c in zip(rows, cols):
        out.append({
            "date": df["Date"].iloc[r].strftime("%Y-%m-%d"),
            "day": df["Day"].iloc[r],
            "food": foods[c],
            "value": float(arr[r, c]),
            "food_median": float(med[c]),
            "threshold": round(float(threshold[c]), 1),
        })
    return out


def data_quality_report(raw: pd.DataFrame | None = None) -> dict:
    """Describe the problems found in the raw file BEFORE any cleaning."""
    raw = load_raw() if raw is None else raw
    issues: list[dict] = []

    stripped = raw["Date"].str.strip()
    iso_ok = pd.to_datetime(stripped, format="%Y-%m-%d", errors="coerce").notna()
    dmy_ok = pd.to_datetime(stripped, format="%d/%m/%Y", errors="coerce").notna()
    alt = raw.loc[~iso_ok & dmy_ok, "Date"].tolist()
    unparsed = raw.loc[~iso_ok & ~dmy_ok, "Date"].tolist()
    issues.append({"issue": "Dates written as DD/MM/YYYY instead of YYYY-MM-DD",
                   "count": len(alt), "examples": alt[:5]})
    if unparsed:
        issues.append({"issue": "Dates that could not be read", "count": len(unparsed),
                       "examples": unparsed[:5]})

    parsed = _parse_dates(raw["Date"])
    expected_day = parsed.dt.day_name()
    bad_day = raw["Day"] != expected_day
    issues.append({
        "issue": "Day label missing, misspelled or with extra spaces (checked against the date)",
        "count": int(bad_day.sum()),
        "examples": [f"{repr(d)} on {p.date()}" for d, p in
                     zip(raw.loc[bad_day, "Day"].head(5), parsed[bad_day].head(5))],
    })

    num = raw[NUM_COLS]
    blank = (num.apply(lambda c: c.str.strip()) == "")
    placeholder = num.isin(PLACEHOLDERS)
    for label, mask in (("Blank (missing) cells", blank),
                        ("Text placeholders such as N/A or '-'", placeholder)):
        locs = [f"{parsed.iloc[r].date()} · {mask.columns[c]}"
                for r, c in zip(*np.where(mask.to_numpy()))]
        issues.append({"issue": label, "count": len(locs), "examples": locs[:6]})

    numeric = num.replace(PLACEHOLDERS + [""], np.nan).apply(pd.to_numeric, errors="coerce")
    non_numeric = num.notna() & numeric.isna() & ~blank & ~placeholder
    issues.append({"issue": "Other non-numeric text in count columns",
                   "count": int(non_numeric.to_numpy().sum()), "examples": []})
    issues.append({"issue": "Negative counts",
                   "count": int((numeric < 0).to_numpy().sum()), "examples": []})
    issues.append({"issue": "Duplicate dates",
                   "count": int(parsed.duplicated().sum()), "examples": []})
    issues.append({"issue": "Fully duplicated rows",
                   "count": int(raw.duplicated().sum()), "examples": []})

    tmp = raw.copy()
    tmp["Date"] = parsed
    tmp["Day"] = expected_day
    tmp[NUM_COLS] = numeric
    unusual = find_unusual_high(tmp)
    issues.append({
        "issue": "Unusually high food counts (flagged for review against the original record)",
        "count": len(unusual),
        "examples": [f"{u['date']} · {u['food']} = {u['value']:.0f} "
                     f"(typical ≈ {u['food_median']:.0f})" for u in unusual[:6]],
    })

    return {
        "rows": int(len(raw)),
        "columns": list(raw.columns),
        "issues": issues,
        "total_issue_cells": int(sum(i["count"] for i in issues)),
    }


def clean(raw: pd.DataFrame | None = None) -> tuple[pd.DataFrame, list[dict]]:
    """Return (cleaned working copy, list of cleaning actions taken)."""
    raw = load_raw() if raw is None else raw
    df = raw.copy()  # the original stays unchanged
    actions: list[dict] = []

    df["Date"] = _parse_dates(df["Date"])
    n_bad_dates = int(df["Date"].isna().sum())
    n_alt = int((~raw["Date"].str.strip().str.match(r"^\d{4}-\d{2}-\d{2}$")).sum())
    actions.append({"step": "Standardise dates",
                    "detail": f"Converted all dates to YYYY-MM-DD ({n_alt} were written as DD/MM/YYYY "
                              f"and were read as day-first). Unreadable dates: {n_bad_dates}."})

    before = raw["Day"].copy()
    df["Day"] = df["Date"].dt.day_name()
    fixed = int((before != df["Day"]).sum())
    actions.append({"step": "Rebuild Day from the date",
                    "detail": f"{fixed} day labels corrected (misspellings, wrong case, extra spaces)."})

    num = df[NUM_COLS].apply(lambda c: c.str.strip())
    n_placeholders = int(num.isin(PLACEHOLDERS).to_numpy().sum())
    n_blank = int((num == "").to_numpy().sum())
    df[NUM_COLS] = num.replace(PLACEHOLDERS + [""], np.nan).apply(pd.to_numeric, errors="coerce")
    actions.append({"step": "Convert counts to numbers",
                    "detail": f"{n_placeholders} placeholders (N/A, '-') and {n_blank} blank cells became "
                              "missing values (not zero). Text numbers were converted to numeric."})

    arr = df[FOODS].to_numpy(dtype=float)
    actions.append({"step": "Check for invalid numbers",
                    "detail": f"Negative counts: {int(np.sum(arr < 0))}. "
                              f"Non-finite values: {int(np.sum(np.isinf(arr)))}."})

    flagged = find_unusual_high(df)
    set_missing = []
    for f in flagged:
        if f["value"] > EXTREME_MULTIPLE * f["food_median"]:
            mask = (df["Date"] == pd.Timestamp(f["date"])) & (df[f["food"]] == f["value"])
            df.loc[mask, f["food"]] = np.nan
            set_missing.append(f)
    kept = len(flagged) - len(set_missing)
    detail = (f"{len(flagged)} unusually high value(s) flagged. ")
    if set_missing:
        listing = "; ".join(f"{s['food']} = {s['value']:.0f} on {s['date']} "
                            f"(typical ≈ {s['food_median']:.0f})" for s in set_missing)
        detail += (f"Set to missing pending a check against the original vendor record: {listing}. ")
    detail += f"{kept} milder flag(s) were kept unchanged."
    actions.append({"step": "Review unusual values", "detail": detail})

    dup = int(df["Date"].duplicated().sum())
    actions.append({"step": "Check duplicates", "detail": f"Duplicate dates: {dup}."})

    df = df.sort_values("Date").reset_index(drop=True)
    actions.append({"step": "Missing values left as missing",
                    "detail": "No rows were deleted and no gaps were filled with zero. Calculations ignore "
                              "missing cells (or skip incomplete days), and each result states how many "
                              "values were used. Only the weekday-median fill used for line graphs "
                              "changes gaps, and it is applied to a separate copy."})
    return df, actions


def missing_summary(df: pd.DataFrame) -> dict[str, int]:
    return {c: int(v) for c, v in df[NUM_COLS].isna().sum().items() if v > 0}
