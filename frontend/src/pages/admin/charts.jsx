import { useEffect, useRef, useState } from "react";
import { count, short } from "../../lib/admin.js";
import { money } from "../../lib/money.js";

// Drawn at its real width, so the words stay the same size on every screen
function useWidth() {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return [box, width];
}

// A smooth line that never goes above or below its own points
const curve = (points) => points.map(([x, y], i) => {
  if (!i) return `M${x},${y}`;
  const [px, py] = points[i - 1], mid = (px + x) / 2;
  return `C${mid},${py} ${mid},${y} ${x},${y}`;
}).join("");

export function Spark({ values, colour }) {
  const top = Math.max(...values);
  if (!top) return null;   // a flat line at zero says nothing
  const points = values.map((v, i) => [2 + (i * 76) / (values.length - 1), 36 - (v / top) * 32]);
  return <svg className="adm-spark" viewBox="0 0 80 40" aria-hidden="true"><path d={curve(points)} stroke={colour} /></svg>;
}

function niceStep(top) {
  const rough = top / 5, power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 2.5, 5, 10].find((n) => n * power >= rough) * power;
}

export function RevenueChart({ months }) {
  const [box, width] = useWidth();
  const [at, setAt] = useState(null);
  const total = months.reduce((n, m) => n + m.value, 0);
  const H = 200, left = 46, right = 14, top = 10, bottom = 28;
  const step = niceStep(Math.max(...months.map((m) => m.value), 1000)), max = step * 5;
  const x = (i) => left + (i * (width - left - right)) / (months.length - 1);
  const y = (v) => H - bottom - (v / max) * (H - top - bottom);
  const points = months.map((m, i) => [x(i), y(m.value)]);
  const line = width ? curve(points) : "";
  const every = width < 480 && months.length > 6 ? 2 : 1;
  const shown = months[at];
  const point = (e) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setAt(Math.max(0, Math.min(months.length - 1, Math.round(((px - left) / (width - left - right)) * (months.length - 1)))));
  };
  return (
    <div className="adm-chart" ref={box}>
      {width > 0 && (
        <svg style={{ width, height: H }} role="img" aria-label={`Revenue by month, ${money(total)} in total. The numbers are in the table on the Reports page.`} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)}>
          <defs><linearGradient id="admArea" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e8323f" stopOpacity=".55" /><stop offset="1" stopColor="#e8323f" stopOpacity=".04" /></linearGradient></defs>
          {[0, 1, 2, 3, 4, 5].map((n) => <g key={n}><line className="adm-grid" x1={left} x2={width - right} y1={y(n * step)} y2={y(n * step)} /><text x={left - 10} y={y(n * step) + 4} textAnchor="end">{short(n * step)}</text></g>)}
          {months.map((m, i) => (months.length - 1 - i) % every === 0 && <text key={m.id} x={x(i)} y={H - 6} textAnchor={i === months.length - 1 ? "end" : "middle"}>{m.label}</text>)}
          {total > 0 && <><path d={`${line}L${x(months.length - 1)},${y(0)}L${left},${y(0)}Z`} fill="url(#admArea)" stroke="none" /><path d={line} className="adm-line" /></>}
          {shown && <line className="adm-cross" x1={x(at)} x2={x(at)} y1={top} y2={y(0)} />}
          {total > 0 && points.map(([px, py], i) => <circle key={i} className="adm-dot" cx={px} cy={py} r={i === at ? 6 : 4} />)}
        </svg>
      )}
      {shown && <p className="adm-tip" style={{ left: Math.max(70, Math.min(width - 70, x(at))), top: Math.max(4, y(shown.value) - 62) }}><b>{money(shown.value)}</b>{shown.label} {shown.year}</p>}
      {total === 0 && <p className="adm-chart__none">Revenue appears here when you confirm the first order.</p>}
    </div>
  );
}

export function ServiceDonut({ services }) {
  const [on, setOn] = useState(null);
  const total = services.reduce((n, s) => n + s.count, 0);
  const percent = (s) => (total ? Math.round((s.count / total) * 100) : 0);
  let start = 0;
  const shown = services.find((s) => s.key === on);
  return (
    <div className="adm-donut">
      <div>
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="64" className="adm-donut__track" />
          {services.filter((s) => s.count).map((s) => {
            const part = (s.count / total) * 100, from = start, gap = part === 100 ? 0 : 0.6;   // a small gap between the parts
            start += part;
            return <circle key={s.key} cx="80" cy="80" r="64" pathLength="100" stroke={s.colour} strokeDasharray={`${Math.max(0.4, part - gap)} 100`} strokeDashoffset={-from} className={on && on !== s.key ? "is-dim" : undefined} onPointerEnter={() => setOn(s.key)} onPointerLeave={() => setOn(null)} />;
          })}
        </svg>
        <p><b>{count(shown ? shown.count : total)}</b>{shown ? shown.label : total === 1 ? "Order" : "Orders"}</p>
      </div>
      <ul>{services.map((s) => <li key={s.key} className={on && on !== s.key ? "is-dim" : undefined} onPointerEnter={() => setOn(s.key)} onPointerLeave={() => setOn(null)}><i style={{ background: s.colour }} />{s.label}<b>{percent(s)}%</b></li>)}</ul>
    </div>
  );
}
