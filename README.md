# Campus Meal Demand Analysis: website

A React website backed by a Python (FastAPI) API. The API cleans and analyses the supplied CSV with
Pandas and NumPy, using the methods from the group's notebook, and React displays the results.
This is a data-analysis project, not a machine-learning system. The data is **simulated practice data**.

```
campus-meal-demand/
├── frontend/   React + Vite website (5 pages)
├── backend/    FastAPI app: main.py, cleaning.py, analysis.py, data/ (original CSV, never modified)
├── notebooks/  campus_meal_analysis.ipynb (the group's notebook)
└── README.md
```

`cleaning.py` and `analysis.py` contain the notebook's calculations as reusable functions, and the API calls
them, so there is only one version of the maths.

## Run locally

Backend (Python 3.10+):
```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Check http://localhost:8000/api/health, and http://localhost:8000/docs for all routes.

Frontend (Node 18+), in a second terminal:
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open http://localhost:5173.

## API routes
`GET /api/health` · `/api/overview` · `/api/dataset` (`version`, `page`, `page_size`, `search`) ·
`/api/dataset/quality` · `/api/dataset/download` · `/api/analysis/numpy` · `/api/analysis/pandas` ·
`/api/visualizations/bar` · `/api/visualizations/line` · `/api/predict?students=800&day=Monday&date=2026-01-05`

## Environment variables
| Where | Name | Purpose |
|---|---|---|
| frontend | `VITE_API_BASE_URL` | Backend address, e.g. `https://your-api.onrender.com` (no trailing slash) |
| frontend | `VITE_EXTERNAL_ANALYSIS_URL` | Optional extended-dashboard link. Leave empty for "Link coming soon" |
| backend | `ALLOWED_ORIGINS` | Comma-separated website addresses allowed by CORS, e.g. `https://my-site.vercel.app` |

## Deploy
**Backend (Render):** New Web Service from the repo, root directory `backend`, build `pip install -r requirements.txt`,
start `uvicorn main:app --host 0.0.0.0 --port $PORT`. Set `ALLOWED_ORIGINS` to your frontend address.
(`render.yaml` in the repo root does this for you.)

**Frontend (Vercel or Netlify):** root directory `frontend`, build `npm run build`, output `dist`.
Set `VITE_API_BASE_URL` to the Render address. `vercel.json` / `netlify.toml` handle page-refresh routing.

## Adding the extended-analysis link later
1. Deploy the Streamlit (or other) dashboard and copy its public URL.
2. In Vercel/Netlify, set `VITE_EXTERNAL_ANALYSIS_URL` to that URL.
3. **Redeploy the frontend** (Vite reads variables at build time). The Data Analysis page then shows an
   "Open Extended Analysis" button that opens the link in a new tab. Locally, put it in `frontend/.env.local` and restart `npm run dev`.

## Cleaning decisions
- Original CSV is read as text and never changed; cleaning works on a copy.
- Dates read as `YYYY-MM-DD`, then `DD/MM/YYYY` (day first). The Day column is rebuilt from the date.
- `N/A`, `-` and blanks become missing values, never zero. No rows are deleted.
- Unusual high values are flagged (median + 5 × MAD-based spread). Only extreme ones (over 3× the food's median)
  are set to missing, pending a check against the original vendor record; this is listed on the Dataset page.
- Daily totals and the correlation only use days where all values were recorded. Line graphs fill missing food counts
  with that food's weekday median (on a separate copy) so every day shows.

## Meal Demand Prediction page
The form asks for the expected number of students, the day and the date. The backend estimates each food's
demand from past records: for that weekday, the median portions bought per student, multiplied by the students
expected. It is a planning estimate from historical data, not a trained machine-learning model. The notebook
is unchanged; the method is in `backend/prediction.py`.
