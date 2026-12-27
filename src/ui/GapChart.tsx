"use client";

import { useId, useState } from "react";
import { signed } from "@/ui/format";

/** What the chart says when nothing is pointed at: the minute lanes are compared at. */
const LANE_END = 15;
const W = 360;
const H = 150;
const PAD = { left: 8, right: 8, top: 14, bottom: 20 };

/** One gap per minute: above the line you are ahead, below it the opponent is. */
export function GapChart({ title, gaps, you, opponent }: { title: string; gaps: number[]; you: string; opponent: string }) {
  const [at, setAt] = useState<number>();
  const clip = useId();
  const last = gaps.length - 1;
  const most = Math.max(1, ...gaps.map(Math.abs));
  const x = (minute: number) => PAD.left + (minute / Math.max(1, last)) * (W - PAD.left - PAD.right);
  const y = (gap: number) => PAD.top + ((most - gap) / (2 * most)) * (H - PAD.top - PAD.bottom);
  const line = gaps.map((g, m) => `${m ? "L" : "M"}${x(m).toFixed(1)},${y(g).toFixed(1)}`).join("");
  const area = `${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`;
  const shown = at ?? Math.min(LANE_END, last);
  const gap = gaps[shown];

  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-ink">{title}</span>
        <span className="tabular-nums text-ink-muted">
          {shown}:00 <span className="ml-1 text-ink">{signed(gap)}</span> {gap ? (gap > 0 ? you : opponent) : "even"}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${title} per minute, ${you} minus ${opponent}. At the end: ${signed(gaps[last])}.`}
        className="mt-1 w-full touch-pan-y"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const minute = Math.round((((e.clientX - box.left) / box.width) * W - PAD.left) / ((W - PAD.left - PAD.right) / Math.max(1, last)));
          setAt(Math.min(last, Math.max(0, minute)));
        }}
        onPointerLeave={() => setAt(undefined)}
      >
        <clipPath id={`${clip}-up`}><rect x="0" y="0" width={W} height={y(0)} /></clipPath>
        <clipPath id={`${clip}-down`}><rect x="0" y={y(0)} width={W} height={H} /></clipPath>
        {[5, 10, 15, 20, 25, 30, 35, 40, 45, 50].filter((m) => m <= last).map((m) => (
          <g key={m}>
            <line x1={x(m)} x2={x(m)} y1={PAD.top} y2={H - PAD.bottom} stroke="rgb(242 238 234 / 0.07)" />
            <text x={x(m)} y={H - 5} textAnchor="middle" fontSize="10" fill="var(--color-ink-faint)">{m}</text>
          </g>
        ))}
        <path d={area} fill="#d07f60" fillOpacity="0.28" clipPath={`url(#${clip}-up)`} />
        <path d={area} fill="#8878cc" fillOpacity="0.28" clipPath={`url(#${clip}-down)`} />
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="rgb(242 238 234 / 0.3)" />
        <path d={line} fill="none" stroke="#d07f60" strokeWidth="2" strokeLinejoin="round" clipPath={`url(#${clip}-up)`} />
        <path d={line} fill="none" stroke="#8878cc" strokeWidth="2" strokeLinejoin="round" clipPath={`url(#${clip}-down)`} />
        <text x={PAD.left} y={10} fontSize="10" fill="var(--color-ink-faint)">{you} ahead</text>
        <text x={PAD.left} y={H - PAD.bottom - 3} fontSize="10" fill="var(--color-ink-faint)">{opponent} ahead</text>
        {gaps.length > 0 && (
          <>
            <line x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={H - PAD.bottom} stroke="rgb(242 238 234 / 0.4)" />
            <circle cx={x(shown)} cy={y(gap)} r="4" fill="var(--color-ink)" stroke="var(--color-night-900)" strokeWidth="2" />
          </>
        )}
      </svg>
    </figure>
  );
}
