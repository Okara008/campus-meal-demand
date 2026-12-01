import useApi from "../services/useApi.js";
import { getNumpy, getPandas } from "../services/api.js";
import DataState from "../components/DataState.jsx";
import { AnalysisCard, MiniTable } from "../components/AnalysisCard.jsx";
import ExternalLinkCard from "../components/ExternalLinkCard.jsx";

const n = (v) => (v == null ? "–" : Number(v).toLocaleString());

function NumpySection() {
  const { data, error, loading, reload } = useApi(getNumpy);
  return (
    <DataState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="grid cards2">
          <AnalysisCard number="1" title="Average demand"
            explain="The average number of purchases per day for each food. A higher average means more of that food is usually needed."
            note="Missing days are ignored for that food.">
            <MiniTable head={["Food", "Average / day"]} rows={data.foods.map((f) => [f.food, f.average])} />
          </AnalysisCard>
          <AnalysisCard number="2" title="Median demand"
            explain="The middle daily purchase count when the days are put in order. Less affected by a few very busy or very quiet days.">
            <MiniTable head={["Food", "Median / day"]} rows={data.foods.map((f) => [f.food, f.median])} />
          </AnalysisCard>
          <AnalysisCard number="3" title="Minimum and maximum demand"
            explain="The lowest and highest number of purchases recorded on any single day.">
            <MiniTable head={["Food", "Lowest", "Highest"]} rows={data.foods.map((f) => [f.food, n(f.min), n(f.max)])} />
          </AnalysisCard>
          <AnalysisCard number="4" title="Demand variation (standard deviation)"
            explain="How much daily demand typically moves away from the average. A bigger number means demand is less predictable. CV shows the spread as a percentage of the average."
            note={`Most variable food in absolute terms: ${data.most_variable}.`}>
            <MiniTable head={["Food", "Std dev", "CV (%)", "Days used"]}
              rows={data.foods.map((f) => [f.food, f.std_dev, f.cv_percent, f.valid_days])} />
          </AnalysisCard>
          <AnalysisCard number="5" title="Attendance and total purchases (correlation)"
            explain="Do more students present mean more meals bought? A correlation close to +1 means the two rise together; close to 0 means little relationship."
            note={`Only days with attendance and all 11 foods recorded are used (${data.correlation.days_used} of ${data.correlation.days_total} days), so a missing value cannot make a day's total look too low.`}>
            <div className="bigstat">r = {data.correlation.r}</div>
            <p><strong>{data.correlation.strength[0].toUpperCase() + data.correlation.strength.slice(1)}</strong> relationship.
              On average, {data.correlation.purchases_per_student} meals were bought per student present.</p>
            <p className="small muted">Correlation shows the two move together. It does not prove that one causes the other.</p>
          </AnalysisCard>
        </div>
      )}
    </DataState>
  );
}

function PandasSection() {
  const { data, error, loading, reload } = useApi(getPandas);
  return (
    <DataState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="grid cards2">
          <AnalysisCard number="6" title="Total sales per food"
            explain="All daily purchases added up for each food over the whole period."
            note="Totals skip missing cells, so a food with a missing day is slightly low.">
            <MiniTable head={["Food", "Total purchases"]} rows={data.total_per_food.map((f) => [f.food, n(f.total)])} />
          </AnalysisCard>
          <AnalysisCard number="7" title="Most and least popular foods"
            explain="Foods ranked from the highest to the lowest total purchases.">
            <p>
              <strong>Most popular:</strong> {data.most_popular.food} ({n(data.most_popular.total)})<br />
              <strong>Least popular:</strong> {data.least_popular.food} ({n(data.least_popular.total)})
            </p>
            <MiniTable head={["Rank", "Food", "Total"]} rows={data.total_per_food.map((f) => [f.rank, f.food, n(f.total)])} />
          </AnalysisCard>
          <AnalysisCard number="8" title="Total meal purchases per day"
            explain="The counts for all 11 foods added together for each date. A day is only totalled when every food was recorded, so incomplete days do not look quiet."
            note={`${data.days_with_complete_total} days have a complete total. The full day-by-day series is plotted on the Visualizations page.`}>
            <div className="scroll-box">
              <MiniTable head={["Date", "Day", "Total meals"]}
                rows={data.daily_totals.map((d) => [d.date, d.day, d.total == null ? "incomplete" : n(d.total)])} />
            </div>
          </AnalysisCard>
          <AnalysisCard number="9" title="Demand by day of the week"
            explain="Records grouped by weekday, then the average total meals per day compared."
            note={`Busiest: ${data.busiest_weekday}. Quietest: ${data.quietest_weekday}.`}>
            <MiniTable head={["Weekday", "Average meals", "Days used"]}
              rows={data.weekday_demand.map((w) => [w.day, w.average_total, w.days_used])} />
          </AnalysisCard>
          <AnalysisCard number="10" title="Food demand percentage"
            explain="Each food's share of all recorded meal purchases.">
            <MiniTable head={["Food", "Share"]} rows={data.total_per_food.map((f) => [f.food, `${f.percent}%`])} />
          </AnalysisCard>
        </div>
      )}
    </DataState>
  );
}

export default function Analysis() {
  return (
    <>
      <h1>Data Analysis</h1>
      <p className="muted">
        Every result below is calculated from the cleaned dataset by the Python backend. Averages and patterns
        are estimates from past records and a planning guide, not guaranteed predictions.
      </p>
      <h2>A. Analysis with NumPy</h2>
      <NumpySection />
      <h2>B. Analysis with Pandas</h2>
      <PandasSection />
      <ExternalLinkCard />
    </>
  );
}
