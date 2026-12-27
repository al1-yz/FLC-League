"use client";

import { useState } from "react";

const W = 360;
const H = 170;
const PAD = { left: 8, right: 8, top: 10, bottom: 20 };
const COLOURS = ["#d07f60", "#8878cc"];
const LANE_END = 15;

/** The same number, minute by minute, in two games. A shorter game's line simply ends. */
export function CompareChart({ title, lines }: { title: string; lines: [{ label: string; values: number[] }, { label: string; values: number[] }] }) {
  const [at, setAt] = useState<number>();
  const last = Math.max(...lines.map((l) => l.values.length)) - 1;
  const most = Math.max(1, ...lines.flatMap((l) => l.values));
  const x = (minute: number) => PAD.left + (minute / Math.max(1, last)) * (W - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + (1 - value / most) * (H - PAD.top - PAD.bottom);
  const shown = at ?? Math.min(LANE_END, last);

  return (
    <figure className="min-w-0">
      <figcaption className="text-sm">
        <span className="flex justify-between text-ink"><span>{title}</span><span className="tabular-nums text-ink-muted">{shown}:00</span></span>
        {lines.map((l, i) => (
          <span key={l.label} className="mt-1 flex items-center gap-2 text-ink-muted">
            <svg width="14" height="4" aria-hidden="true"><rect width="14" height="3" rx="1.5" fill={COLOURS[i]} /></svg>
            <span className="min-w-0 flex-1 truncate">{l.label}</span>
            <span className="tabular-nums text-ink">{shown < l.values.length ? l.values[shown].toLocaleString("en-US") : "ended"}</span>
          </span>
        ))}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${title} per minute: ${lines.map((l) => l.label).join(" and ")}`}
        className="mt-2 w-full touch-pan-y"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setAt(Math.min(last, Math.max(0, Math.round((((e.clientX - box.left) / box.width) * W - PAD.left) / ((W - PAD.left - PAD.right) / Math.max(1, last))))));
        }}
        onPointerLeave={() => setAt(undefined)}
      >
        {Array.from({ length: Math.floor(last / 5) }, (_, i) => (i + 1) * 5).map((m) => (
          <g key={m}>
            <line x1={x(m)} x2={x(m)} y1={PAD.top} y2={H - PAD.bottom} stroke="rgb(242 238 234 / 0.07)" />
            <text x={x(m)} y={H - 5} textAnchor="middle" fontSize="10" fill="var(--color-ink-faint)">{m}</text>
          </g>
        ))}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="rgb(242 238 234 / 0.3)" />
        <line x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={H - PAD.bottom} stroke="rgb(242 238 234 / 0.4)" />
        {lines.map((l, i) => (
          <path key={l.label} d={l.values.map((v, m) => `${m ? "L" : "M"}${x(m).toFixed(1)},${y(v).toFixed(1)}`).join("")} fill="none" stroke={COLOURS[i]} strokeWidth="2" strokeLinejoin="round" />
        ))}
        {lines.map((l, i) => shown < l.values.length && <circle key={l.label} cx={x(shown)} cy={y(l.values[shown])} r="4" fill={COLOURS[i]} stroke="var(--color-night-900)" strokeWidth="2" />)}
      </svg>
    </figure>
  );
}
