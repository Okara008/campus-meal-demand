export function AnalysisCard({ number, title, explain, note, children }) {
  return (
    <section className="card analysis">
      <h3><span className="num">{number}</span>{title}</h3>
      <p className="muted">{explain}</p>
      {children}
      {note && <p className="small muted note">{note}</p>}
    </section>
  );
}

// rows: [[label, value], ...]
export function MiniTable({ head, rows }) {
  return (
    <table className="mini">
      {head && (
        <thead>
          <tr>{head.map((h, i) => <th key={h} className={i ? "num-col" : ""}>{h}</th>)}</tr>
        </thead>
      )}
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]}>
            {r.map((c, i) => <td key={i} className={i ? "num-col" : ""}>{c ?? "–"}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
