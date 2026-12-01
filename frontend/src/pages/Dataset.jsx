import { useEffect, useState } from "react";
import useApi from "../services/useApi.js";
import { getDataset, getQuality, downloadUrl } from "../services/api.js";
import DataState from "../components/DataState.jsx";

function Quality() {
  const { data, error, loading, reload } = useApi(getQuality);
  return (
    <section className="card">
      <h2 className="flush">Data quality before cleaning</h2>
      <p className="muted">
        Problems found in the original file. The original CSV is never changed; cleaning is done on a copy.
      </p>
      <DataState loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="table-wrap">
              <table className="mini">
                <thead>
                  <tr><th>Check</th><th className="num-col">Found</th><th>Examples</th></tr>
                </thead>
                <tbody>
                  {data.issues.map((i) => (
                    <tr key={i.issue}>
                      <td>{i.issue}</td>
                      <td className="num-col"><strong>{i.count}</strong></td>
                      <td className="small muted">{i.examples.join(", ") || "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>What the cleaning did</h3>
            <ol className="steps">
              {data.cleaning_actions.map((a) => (
                <li key={a.step}><strong>{a.step}.</strong> {a.detail}</li>
              ))}
            </ol>
          </>
        )}
      </DataState>
    </section>
  );
}

export default function Dataset() {
  const [version, setVersion] = useState("cleaned");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, error, loading, reload } = useApi(
    () => getDataset({ version, page, page_size: 15, search }),
    [version, page, search]
  );

  return (
    <>
      <h1>Dataset</h1>

      <div className="card">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Data version">
            <button className={version === "cleaned" ? "on" : ""} onClick={() => { setVersion("cleaned"); setPage(1); }}>
              Cleaned data
            </button>
            <button className={version === "raw" ? "on" : ""} onClick={() => { setVersion("raw"); setPage(1); }}>
              Raw (original) data
            </button>
          </div>
          <input
            type="search"
            placeholder="Search dates, days or numbers…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search the dataset"
          />
        </div>

        {data && (
          <p className="muted small">
            {data.dimensions.rows} rows × {data.dimensions.columns} columns. Showing{" "}
            {version === "raw" ? "the original file exactly as supplied" : "the cleaned working copy (— = missing)"}.
            {" "}{data.total} matching rows.
          </p>
        )}

        <DataState loading={loading && !data} error={error} onRetry={reload}>
          {data && (
            <>
              <div className="table-wrap" style={{ opacity: loading ? 0.5 : 1 }}>
                <table className="data">
                  <thead>
                    <tr>{data.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {data.rows.length === 0 && (
                      <tr><td colSpan={data.columns.length} className="muted center">No rows match your search.</td></tr>
                    )}
                    {data.rows.map((r, i) => (
                      <tr key={i}>
                        {r.map((v, j) => {
                          const bad = version === "raw" && (v === "" || v === "N/A" || v === "-");
                          return (
                            <td key={j} className={(j > 1 ? "num-col " : "") + (v == null || bad ? "missing" : "")}>
                              {v == null ? "—" : v === "" ? "(blank)" : v}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pager">
                <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
                <span>Page {data.page} of {data.pages}</span>
                <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
              </div>
              <details className="cols">
                <summary>Column names</summary>
                <p>{data.columns.join(" · ")}</p>
              </details>
            </>
          )}
        </DataState>

        <div className="actions">
          <a className="btn" href={downloadUrl("raw")}>Download original CSV</a>
          <a className="btn ghost" href={downloadUrl("cleaned")}>Download cleaned CSV</a>
        </div>
      </div>

      <Quality />
    </>
  );
}
