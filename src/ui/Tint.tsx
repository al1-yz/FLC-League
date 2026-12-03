"use client";

import { useEffect, useRef } from "react";

/**
 * Gives a page or panel the colours of its splash art: samples the image once and sets
 * `--tint-1` (the strongest accent) and `--tint-2` (a second accent of another hue) as RGB triplets
 * on its own element, for styles such as `rgb(var(--tint-1) / 0.3)`. Without an image, or until it
 * loads, the palette's own lavender and blush apply.
 */
export function Tint({ image, className, children }: { image?: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!image) return;
    let cancelled = false;
    const img = new Image();
    img.decoding = "async";
    img.src = image;
    img.onload = () => {
      if (cancelled || !ref.current) return;
      const [a, b] = sampleAccents(img);
      ref.current.style.setProperty("--tint-1", a.join(" "));
      ref.current.style.setProperty("--tint-2", b.join(" "));
      ref.current.dataset.tinted = "true";
    };
    return () => {
      cancelled = true;
    };
  }, [image]);

  return (
    <div ref={ref} className={`tint ${className ?? ""}`}>
      {children}
    </div>
  );
}

type RGB = [number, number, number];

/** Picks two vivid colours of different hue from a downscaled copy of the image. */
function sampleAccents(img: HTMLImageElement): [RGB, RGB] {
  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [[184, 179, 202], [229, 184, 168]];
  context.drawImage(img, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);

  // Bucket colours (4 bits per channel) and score each bucket by how often and how vivid it is.
  const buckets = new Map<number, { count: number; sum: RGB }>();
  for (let i = 0; i < data.length; i += 4) {
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const bucket = buckets.get(key) ?? { count: 0, sum: [0, 0, 0] };
    bucket.count++;
    bucket.sum[0] += data[i];
    bucket.sum[1] += data[i + 1];
    bucket.sum[2] += data[i + 2];
    buckets.set(key, bucket);
  }
  const ranked = [...buckets.values()]
    .map(({ count, sum }) => {
      const rgb = sum.map((v) => Math.round(v / count)) as RGB;
      const [h, s, l] = hsl(rgb);
      const lightness = l < 0.25 || l > 0.85 ? 0.15 : 1;
      return { rgb, h, score: count * s * s * lightness };
    })
    .sort((x, y) => y.score - x.score);

  const first = ranked[0];
  const second = ranked.find((c) => Math.min(Math.abs(c.h - first.h), 360 - Math.abs(c.h - first.h)) > 40) ?? ranked[1] ?? first;
  return [lift(first.rgb), lift(second.rgb)];
}

/** Brightens dark accents a little so they read as glow on the near-black background. */
function lift(rgb: RGB): RGB {
  const [, , l] = hsl(rgb);
  const k = l < 0.55 ? 0.55 / Math.max(l, 0.05) : 1;
  return rgb.map((v) => Math.min(255, Math.round(v * Math.min(k, 2.2)))) as RGB;
}

function hsl([r, g, b]: RGB): [number, number, number] {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60 : max === gn ? ((bn - rn) / d + 2) * 60 : ((rn - gn) / d + 4) * 60;
  return [h, s, l];
}
