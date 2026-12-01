import { useState } from "react";
import useApi from "../services/useApi.js";
import { getBar, getLine } from "../services/api.js";
import DataState from "../components/DataState.jsx";
import { BarChart, LineChart, Legend, PALETTE } from "../components/charts.jsx";

function ChartCard({ title, explain, children }) {
  return (
    <section className="card">
      <h3 className="flush">{title}</h3>
      {children}
      <p className="muted small">{explain}</p>
    </section>
  );
}

function BarCharts() {
  const { data, error, loading, reload } = useApi(getBar);
  return (
    <DataState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="stack">
          <ChartCard title="Total Purchases Across 11 Foods"
            explain="Each bar is one food's total purchases over the whole period, sorted from most to least popular.">
            <BarChart labels={data.total_per_food.labels} values={data.total_per_food.values}
              title="Total purchases across 11 foods" xLabel="Food items" yLabel="Total purchases" rotate />
          </ChartCard>
          <ChartCard title="Average Meal Demand Across Days of the Week"
            explain="Average total meals bought on each weekday. Only days with all 11 foods recorded are included. Weekends are much quieter.">
            <BarChart labels={data.average_by_weekday.labels} values={data.average_by_weekday.values}
              title="Average meal demand across days of the week" xLabel="Days of the week"
              yLabel="Average meals per day" color="#e87524" rotate />
          </ChartCard>
        </div>
      )}
    </DataState>
  );
}

function LineGraphs() {
  const { data, error, loading, reload } = useApi(getLine);
  const [selected, setSelected] = useState(null);

  return (
    <DataState loading={loading} error={error} onRetry={reload}>
      {data && (() => {
        const chosen = selected ?? data.default_foods;
        const colorOf = (f) => PALETTE[data.food_order.indexOf(f) % PALETTE.length];
        const toggle = (f) =>
          setSelected(chosen.includes(f) ? chosen.filter((x) => x !== f) : [...chosen, f]);
        const totalSeries = [
          { name: "Daily total", color: "#9db4d3", values: data.total_meals.daily, width: 1.2 },
          { name: `${data.window}-day average`, color: "#d96316", values: data.total_meals.moving_average, width: 2.6 },
        ];
        const foodSeries = chosen.map((f) => ({
          name: f, color: colorOf(f), values: data.foods[f].moving_average, width: 2.2,
        }));
        return (
          <div className="stack">
            <ChartCard title="Total Daily Meal Purchases"
              explain={`The light line is each day's total; the dark line is a ${data.window}-day average that smooths out weekend dips. Missing food counts (${data.filled_cells} cells) are filled with that food's median for the same weekday so every day can be shown.`}>
              <LineChart dates={data.dates} series={totalSeries} title="Total daily meal purchases"
                xLabel="Date" yLabel="Meals purchased" />
              <Legend items={totalSeries} />
            </ChartCard>
            <ChartCard title="Daily Demand for Selected Foods (7-day average)"
              explain="Pick the foods to compare. Lines are 7-day averages so the trend is easier to read than the raw daily counts. The four most popular foods are shown first.">
              <div className="chips" role="group" aria-label="Choose foods">
                {data.food_order.map((f) => (
                  <button key={f} className={"chip" + (chosen.includes(f) ? " on" : "")}
                    style={chosen.includes(f) ? { borderColor: colorOf(f), background: colorOf(f) + "22" } : undefined}
                    onClick={() => toggle(f)} aria-pressed={chosen.includes(f)}>
                    {f}
                  </button>
                ))}
              </div>
              {foodSeries.length === 0 ? (
                <p className="state muted">Select at least one food to draw its line.</p>
              ) : (
                <>
                  <LineChart dates={data.dates} series={foodSeries} title="Daily demand for selected foods"
                    xLabel="Date" yLabel="Portions purchased per day" />
                  <Legend items={foodSeries} />
                </>
              )}
            </ChartCard>
          </div>
        );
      })()}
    </DataState>
  );
}

export default function Visualizations() {
  return (
    <>
      <h1>Visualizations</h1>
      <p className="muted">All charts are drawn from the cleaned dataset served by the Python backend.</p>
      <h2>A. Bar Charts</h2>
      <BarCharts />
      <h2>B. Line Graphs</h2>
      <LineGraphs />
    </>
  );
}
