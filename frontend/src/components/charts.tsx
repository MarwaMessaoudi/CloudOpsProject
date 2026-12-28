"use client";

import { useRef, useState } from "react";

export interface ChartPoint {
  t: number; // timestamp in ms
  v: number | null; // null = no data (gap in the line)
}
export interface ChartSeries {
  name: string;
  color: string;
  points: ChartPoint[];
}

const W = 800;
const PAD = { l: 44, r: 14, t: 14, b: 30 };

function tick(t: number, spanMs: number) {
  const d = new Date(t);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return spanMs > 36 * 3600 * 1000 ? `${d.getDate()}/${d.getMonth() + 1} ${time}` : time;
}

/** Simple responsive SVG line chart (0-100 %) with a hover tooltip. */
export function LineChart({ series, height = 250, yMax = 100 }: { series: ChartSeries[]; height?: number; yMax?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<{ x: number; t: number; values: { name: string; color: string; v: number | null }[] } | null>(null);

  const times = series.flatMap((s) => s.points.map((p) => p.t));
  if (!times.length) return <div className="state-box">No measures for this period yet.</div>;

  const tMin = Math.min(...times);
  const tMax = Math.max(...times) === tMin ? tMin + 1 : Math.max(...times);
  const span = tMax - tMin;
  const x = (t: number) => PAD.l + ((t - tMin) / span) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - Math.min(v, yMax) / yMax) * (height - PAD.t - PAD.b);

  const path = (points: ChartPoint[]) => {
    let d = "";
    let pen = false;
    [...points]
      .sort((a, b) => a.t - b.t)
      .forEach((p) => {
        if (p.v === null) {
          pen = false;
          return;
        }
        d += `${pen ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)} `;
        pen = true;
      });
    return d;
  };

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const t = tMin + ((px - PAD.l) / (W - PAD.l - PAD.r)) * span;
    const values = series.map((s) => {
      const nearest = s.points.reduce<ChartPoint | null>(
        (best, p) => (!best || Math.abs(p.t - t) < Math.abs(best.t - t) ? p : best),
        null,
      );
      return { name: s.name, color: s.color, v: nearest?.v ?? null };
    });
    const nearestT = times.reduce((best, c) => (Math.abs(c - t) < Math.abs(best - t) ? c : best), times[0]);
    setHover({ x: x(nearestT), t: nearestT, values });
  }

  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => tMin + f * span);

  return (
    <div className="chart-box">
      <svg ref={ref} viewBox={`0 0 ${W} ${height}`} className="chart-svg" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {grid.map((g) => (
          <g key={g}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} className="chart-grid" />
            <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" className="chart-label">
              {g}%
            </text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <text key={i} x={x(t)} y={height - 8} textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"} className="chart-label">
            {tick(t, span)}
          </text>
        ))}
        {series.map((s) => (
          <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth={2.2} strokeLinejoin="round" />
        ))}
        {series.map((s) =>
          s.points.length <= 40
            ? s.points.map((p) =>
                p.v === null ? null : <circle key={`${s.name}${p.t}`} cx={x(p.t)} cy={y(p.v)} r={3} fill={s.color} />,
              )
            : null,
        )}
        {hover && <line x1={hover.x} x2={hover.x} y1={PAD.t} y2={height - PAD.b} className="chart-cursor" />}
      </svg>

      {hover && (
        <div className="chart-tip" style={{ left: `${(hover.x / W) * 100}%` }}>
          <strong>{tick(hover.t, 0)}</strong>
          {hover.values.map((v) => (
            <span key={v.name}>
              <i style={{ background: v.color }} /> {v.name}: {v.v === null ? "n/a" : `${v.v}%`}
            </span>
          ))}
        </div>
      )}

      <div className="chart-legend">
        {series.map((s) => (
          <span key={s.name}>
            <i style={{ background: s.color }} /> {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Stacked bars: alerts per day and severity. */
export function AlertBars({ days }: { days: { date: string; INFO: number; WARNING: number; CRITICAL: number; total: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  return (
    <div>
      <div className="bars">
        {days.map((d) => (
          <div className="bar-col" key={d.date} title={`${d.date}: ${d.total} alert(s)`}>
            <strong>{d.total || ""}</strong>
            <div className="bar-track">
              <div className="bar-stack" style={{ height: `${(d.total / max) * 100}%` }}>
                {(["CRITICAL", "WARNING", "INFO"] as const).map(
                  (sev) => d[sev] > 0 && <div key={sev} className={`seg seg-${sev}`} style={{ flex: d[sev] }} />,
                )}
              </div>
            </div>
            <small>{d.date.slice(5).replace("-", "/")}</small>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        <span><i className="seg-CRITICAL" /> Critical</span>
        <span><i className="seg-WARNING" /> Warning</span>
        <span><i className="seg-INFO" /> Info</span>
      </div>
    </div>
  );
}