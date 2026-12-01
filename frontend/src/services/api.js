// All requests to the Python API go through here.
export const API_BASE = ("https://campus-meal-demand.onrender.com" || "http://localhost:8000").replace(/\/+$/, "");

// Empty or missing = show the "coming soon" card. No URL is hardcoded.
export const EXTERNAL_ANALYSIS_URL = (import.meta.env.VITE_EXTERNAL_ANALYSIS_URL || "").trim();

async function get(path, params) {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  let res;
  try {
    res = await fetch(`${API_BASE}${path}${qs}`);
  } catch {
    throw new Error("Cannot reach the analysis server. It may be starting up. Please try again in a minute.");
  }
  if (!res.ok) throw new Error(`The server returned an error (${res.status}).`);
  return res.json();
}

export const getOverview = () => get("/api/overview");
export const getDataset = (params) => get("/api/dataset", params);
export const getQuality = () => get("/api/dataset/quality");
export const getNumpy = () => get("/api/analysis/numpy");
export const getPandas = () => get("/api/analysis/pandas");
export const getBar = () => get("/api/visualizations/bar");
export const getLine = () => get("/api/visualizations/line");
export const downloadUrl = (version = "raw") => `${API_BASE}/api/dataset/download?version=${version}`;
