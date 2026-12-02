import { useState } from "react";
import { getPredict } from "../services/api.js";
import { BarChart } from "../components/charts.jsx";
import { MiniTable } from "../components/AnalysisCard.jsx";
import StatCard from "../components/StatCard.jsx";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Weekday name for a YYYY-MM-DD string, read without time-zone shifts.
const weekdayOf = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return DAYS[(new Date(y, m - 1, d).getDay() + 6) % 7];
};

const n = (v) => (v == null ? "–" : Number(v).toLocaleString());

export default function Predict() {
  const [form, setForm] = useState({ students: "", day: "Monday", date: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Picking a date sets the matching day, so the two cannot disagree by accident.
  const onDate = (date) =>
    setForm((f) => ({ ...f, date, day: date ? weekdayOf(date) : f.day }));

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!form.students || Number(form.students) < 1) {
      setError("Enter the expected number of students (at least 1).");
      return;
    }
    if (!form.date) {
      setError("Choose a date.");
      return;
    }
    setLoading(true);
    try {
      setResult(await getPredict({ students: form.students, day: form.day, date: form.date }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1>Meal Demand Prediction</h1>
      <p className="muted">
        Enter the expected attendance and the day. The estimate uses past records for that day of the week.
      </p>

      <form className="card" onSubmit={submit}>
        <div className="form-row">
          <label>
            <span className="stat-label">Expected number of students</span>
            <input
              type="number"
              min="1"
              max="2000"
              inputMode="numeric"
              value={form.students}
              onChange={(e) => setForm({ ...form, students: e.target.value })}
              placeholder="e.g. 800"
              required
            />
          </label>
          <label>
            <span className="stat-label">Day of the week</span>
            <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
              {DAYS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          <label>
            <span className="stat-label">Date</span>
            <input type="date" value={form.date} onChange={(e) => onDate(e.target.value)} required />
          </label>
        </div>
        <div className="actions">
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Predicting…" : "Predict Demand"}
          </button>
        </div>
        {error && <p className="state error" role="alert">{error}</p>}
      </form>

      {result && (
        <>
          <h2>Estimated meal demand</h2>
          <div className="grid cards3">
            <div className="card finding">
              <div className="stat-label">Highest expected demand</div>
              <div className="finding-value">{result.highest.food}</div>
              <p className="muted small">About {n(result.highest.quantity)} portions</p>
            </div>
            <div className="card finding">
              <div className="stat-label">Lowest expected demand</div>
              <div className="finding-value">{result.lowest.food}</div>
              <p className="muted small">About {n(result.lowest.quantity)} portions</p>
            </div>
            <StatCard label="Estimated total meals" value={n(result.total)}
                      note={`${result.input.students} students on ${result.input.day}, ${result.input.date}`} />
          </div>

          <div className="grid cards2" style={{ marginTop: 16 }}>
            <section className="card">
              <h3 className="flush">Estimated quantity per food</h3>
              <MiniTable head={["Food", "Estimated quantity"]}
                rows={result.foods.map((f) => [f.food, n(f.quantity)])} />
            </section>
            <section className="card">
              <h3 className="flush">Predicted demand for each food</h3>
              <BarChart labels={result.chart.labels} values={result.chart.values}
                title="Predicted demand for each food" xLabel="Food" yLabel="Estimated portions" rotate />
            </section>
          </div>

          <section className="card" style={{ marginTop: 16 }}>
            <h3 className="flush">How this was estimated</h3>
            <p className="muted">{result.method} Based on {result.days_used} or more past
              {" "}{result.input.day.toLowerCase()}s{result.scopes.includes("all past days") ? " (all days used where a food had too few)" : ""}.</p>
            <p className="small muted">{result.disclaimer}</p>
          </section>
        </>
      )}
    </>
  );
}
