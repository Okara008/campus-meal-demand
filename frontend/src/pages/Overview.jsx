import { Link } from "react-router-dom";
import useApi from "../services/useApi.js";
import { getOverview } from "../services/api.js";
import DataState from "../components/DataState.jsx";
import StatCard from "../components/StatCard.jsx";
import { BarChart } from "../components/charts.jsx";

const n = (v) => (v == null ? "–" : Number(v).toLocaleString());

export default function Overview() {
  const { data, error, loading, reload } = useApi(getOverview);

  return (
    <>
      <section className="hero">
        <h1>Campus Meal Demand Analysis</h1>
        <p>
          Which foods do students buy, and how does demand change from day to day? This project analyses daily
          campus food-purchase records with Python, Pandas, NumPy and Matplotlib, so that vendors can use past
          patterns as a guide when deciding how much food to prepare.
        </p>
      </section>

      <DataState loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="grid cards4">
              <StatCard label="Daily records" value={n(data.cards.records)}
                        note={`${data.period.start} to ${data.period.end}`} />
              <StatCard label="Food categories" value={n(data.cards.food_categories)} />
              <StatCard label="Total recorded purchases" value={n(data.cards.total_purchases)}
                        note="Missing cells are not counted" />
              <StatCard label="Average daily purchases" value={n(data.cards.average_daily_purchases)}
                        note={`Based on ${data.cards.average_daily_days_used} days with all 11 foods recorded`} />
            </div>

            <h2>Key findings</h2>
            <div className="grid cards3">
              <div className="card finding">
                <div className="stat-label">Most purchased food</div>
                <div className="finding-value">{data.key_findings.most_popular_food.food}</div>
                <p className="muted small">
                  {n(data.key_findings.most_popular_food.total)} purchases
                  ({data.key_findings.most_popular_food.percent}% of all purchases)
                </p>
              </div>
              <div className="card finding">
                <div className="stat-label">Busiest weekday</div>
                <div className="finding-value">{data.key_findings.busiest_weekday}</div>
                <p className="muted small">
                  Average of {n(data.key_findings.busiest_weekday_average)} meals. Quietest day:{" "}
                  {data.key_findings.quietest_weekday}.
                </p>
              </div>
              <div className="card finding">
                <div className="stat-label">Attendance vs purchases</div>
                <div className="finding-value">r = {data.key_findings.correlation.r}</div>
                <p className="muted small">
                  A {data.key_findings.correlation.strength} relationship across{" "}
                  {data.key_findings.correlation.days_used} complete days.
                </p>
              </div>
            </div>

            <h2>Preview: total purchases per food</h2>
            <div className="card">
              <BarChart
                labels={data.preview_chart.labels}
                values={data.preview_chart.values}
                title="Total purchases per food"
                xLabel="Food"
                yLabel="Total purchases"
                rotate
              />
              <div className="actions">
                <Link className="btn" to="/analysis">See the Data Analysis</Link>
                <Link className="btn ghost" to="/visualizations">See all Visualizations</Link>
              </div>
            </div>

            <p className="muted small">
              These figures are historical averages and totals. They are a guide for planning, not
              predictions from a machine-learning model.
            </p>
          </>
        )}
      </DataState>
    </>
  );
}
