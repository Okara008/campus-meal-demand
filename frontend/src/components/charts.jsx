// Small dependency-free SVG charts. They scale to the width of their container.

export const PALETTE = [
  "#e87524", "#f4a261", "#16a34a", "#9333ea", "#dc2626", "#0891b2",
  "#ca8a04", "#db2777", "#4b5563", "#65a30d", "#7c3aed",
];

function niceTicks(max, count = 5) {
  if (!max || max <= 0) return [0, 1];
  const rough = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough);
  const ticks = [];
  for (let v = 0; v <= max + step * 0.999; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

const fmt = (n) => (n == null ? "–" : Number(n).toLocaleString(undefined, { maximumFractionDigits: 1 }));

const W = 720;
const H = 380;

export function BarChart({ labels, values, title, xLabel, yLabel, color = "#e87524", rotate = false }) {
  const m = { top: 16, right: 16, bottom: rotate ? 92 : 64, left: 64 };
  const iw = W - m.left - m.right;
  const ih = H - m.top - m.bottom;
  const ticks = niceTicks(Math.max(...values.map((v) => v || 0)));
  const top = ticks[ticks.length - 1];
  const slot = iw / labels.length;
  const bw = Math.min(56, slot * 0.7);
  const y = (v) => m.top + ih - (v / top) * ih;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={title}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={m.left} x2={W - m.right} y1={y(t)} y2={y(t)} className="gridline" />
          <text x={m.left - 8} y={y(t) + 4} textAnchor="end" className="tick">{fmt(t)}</text>
        </g>
      ))}
      {labels.map((l, i) => {
        const cx = m.left + slot * i + slot / 2;
        const v = values[i] || 0;
        return (
          <g key={l}>
            <rect x={cx - bw / 2} y={y(v)} width={bw} height={m.top + ih - y(v)} rx="3" fill={color}>
              <title>{`${l}: ${fmt(values[i])}`}</title>
            </rect>
            {labels.length <= 8 && (
              <text x={cx} y={y(v) - 6} textAnchor="middle" className="tick strong">{fmt(values[i])}</text>
            )}
            <text
              x={cx}
              y={m.top + ih + 16}
              textAnchor={rotate ? "end" : "middle"}
              className="tick"
              transform={rotate ? `rotate(-40 ${cx} ${m.top + ih + 16})` : undefined}
            >
              {l}
            </text>
          </g>
        );
      })}
      <line x1={m.left} x2={m.left} y1={m.top} y2={m.top + ih} className="axis" />
      <line x1={m.left} x2={W - m.right} y1={m.top + ih} y2={m.top + ih} className="axis" />
      <text x={m.left + iw / 2} y={H - 8} textAnchor="middle" className="axis-label">{xLabel}</text>
      <text transform={`translate(16 ${m.top + ih / 2}) rotate(-90)`} textAnchor="middle" className="axis-label">{yLabel}</text>
    </svg>
  );
}

// series: [{ name, color, values:[number|null], width?, opacity? }]
export function LineChart({ dates, series, title, xLabel, yLabel }) {
  const m = { top: 16, right: 16, bottom: 56, left: 64 };
  const iw = W - m.left - m.right;
  const ih = H - m.top - m.bottom;
  const all = series.flatMap((s) => s.values).filter((v) => v != null);
  const ticks = niceTicks(Math.max(...all, 1));
  const top = ticks[ticks.length - 1];
  const x = (i) => m.left + (dates.length <= 1 ? 0 : (i / (dates.length - 1)) * iw);
  const y = (v) => m.top + ih - (v / top) * ih;

  // x ticks: first day of each month
  const xt = [];
  dates.forEach((d, i) => {
    if (d.endsWith("-01")) xt.push({ i, label: new Date(d + "T00:00:00").toLocaleDateString(undefined, { month: "short" }) });
  });
  const yearLabel = dates.length ? dates[0].slice(0, 4) : "";

  const path = (vals) => {
    let d = "";
    let pen = false;
    vals.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={title}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={m.left} x2={W - m.right} y1={y(t)} y2={y(t)} className="gridline" />
          <text x={m.left - 8} y={y(t) + 4} textAnchor="end" className="tick">{fmt(t)}</text>
        </g>
      ))}
      {xt.map((t) => (
        <g key={t.i}>
          <line x1={x(t.i)} x2={x(t.i)} y1={m.top + ih} y2={m.top + ih + 5} className="axis" />
          <text x={x(t.i)} y={m.top + ih + 20} textAnchor="middle" className="tick">{t.label}</text>
        </g>
      ))}
      {series.map((s) => (
        <path key={s.name} d={path(s.values)} fill="none" stroke={s.color}
              strokeWidth={s.width || 2} strokeOpacity={s.opacity ?? 1}
              strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <line x1={m.left} x2={m.left} y1={m.top} y2={m.top + ih} className="axis" />
      <line x1={m.left} x2={W - m.right} y1={m.top + ih} y2={m.top + ih} className="axis" />
      <text x={m.left + iw / 2} y={H - 8} textAnchor="middle" className="axis-label">{xLabel}{yearLabel ? ` (${yearLabel})` : ""}</text>
      <text transform={`translate(16 ${m.top + ih / 2}) rotate(-90)`} textAnchor="middle" className="axis-label">{yLabel}</text>
    </svg>
  );
}

export function Legend({ items }) {
  return (
    <ul className="legend">
      {items.map((it) => (
        <li key={it.name}><span className="swatch" style={{ background: it.color }} />{it.name}</li>
      ))}
    </ul>
  );
}
