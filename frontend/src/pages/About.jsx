import useApi from "../services/useApi.js";
import { getOverview } from "../services/api.js";

const tools = [
  ["Python", "The main programming language for cleaning and analysis."],
  ["Pandas", "Reading, cleaning, grouping and summarising the table of records."],
  ["NumPy", "Numerical checks and calculations such as averages and correlation."],
  ["Matplotlib", "Charts in the group's Jupyter notebook; this website redraws the same charts from the same results."],
  ["React", "This website, which shows the results served by the Python backend."],
];

export default function About() {
  const { data } = useApi(getOverview);
  return (
    <>
      <h1>About the Project</h1>

      <section className="card prose">
        <h2 className="flush">The problem</h2>
        <p>
          Campus food vendors have to decide each day how much to cook. Too little and students go without; too
          much and food is wasted. Understanding which foods are popular, and how demand changes across the week,
          gives vendors a better starting point for those decisions.
        </p>
        <p>
          This project studies the number of students who bought each food on each day, alongside how many
          students were present, to answer: which foods sell most, which days are busiest, and does attendance
          rise with purchases?
        </p>
      </section>

      <section className="card prose">
        <h2 className="flush">Tools used</h2>
        <ul className="tools">
          {tools.map(([t, d]) => (
            <li key={t}><strong>{t}</strong><span>{d}</span></li>
          ))}
        </ul>
      </section>

      <section className="card prose">
        <h2 className="flush">Workflow</h2>
        <ol className="steps">
          <li><strong>Data collection.</strong> One row per day: the date, students present and the number of students who bought each of 11 foods.</li>
          <li><strong>Data cleaning.</strong> Dates standardised, day names rebuilt from the date, placeholders turned into missing values, text turned into numbers, and unusual values flagged for checking. Missing values are never replaced with zero.</li>
          <li><strong>Data analysis.</strong> Averages, medians, ranges, variation and correlation with NumPy; totals, rankings, weekday comparisons and percentage shares with Pandas.</li>
          <li><strong>Data visualization.</strong> Two bar charts and two line graphs built from the cleaned data.</li>
        </ol>
      </section>

      <section className="card prose">
        <h2 className="flush">The dataset</h2>
        {data ? (
          <p>
            The dataset has <strong>{data.cards.records} daily records</strong> from{" "}
            <strong>{data.period.start}</strong> to <strong>{data.period.end}</strong>, covering{" "}
            {data.cards.food_categories} foods.
          </p>
        ) : (
          <p className="muted">Dataset details load from the analysis server.</p>
        )}
        <p>
          <strong>It is simulated practice data, not verified campus vendor records.</strong> It deliberately
          contains inconsistencies (mixed date formats, blanks, N/A placeholders, wrong day names and unusually
          high values) so that cleaning methods can be practised.
        </p>
        <h3>Assumptions</h3>
        <ul>
          <li>Each food column is the number of students who bought that food on that day.</li>
          <li>Dates such as 12/01/2026 are read as day/month/year (12 January), matching the rest of the file.</li>
          <li>A day is only included in a daily total when all 11 foods were recorded.</li>
          <li>An unusually high food count is flagged and set to missing until it can be checked against the original vendor record. It is not assumed to be an error without checking. The Dataset page lists exactly which values were flagged.</li>
        </ul>
      </section>

      <section className="card prose">
        <h2 className="flush">Limitations</h2>
        <p>
          Findings depend on the quality and coverage of the available records. The averages and patterns are
          estimates from past data and a planning guide for vendors. They are not guaranteed predictions and
          not the output of a trained machine-learning model.
        </p>
      </section>
    </>
  );
}
