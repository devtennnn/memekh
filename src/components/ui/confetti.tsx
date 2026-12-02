"use client";
import { useMemo } from "react";

const COLORS = ["#A8F04A", "#7655E8", "#FF6B78", "#FFD84A", "#FFF8E9"];

/** CSS-only confetti burst (no library). Mount it to play once. */
export function Confetti({ count = 36 }: { count?: number }) {
  // deterministic pseudo-random spread (pure render; same burst every time is fine)
  const rnd = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      left: rnd(i, 1) * 100,
      delay: rnd(i, 2) * 0.25,
      dur: 0.9 + rnd(i, 3) * 0.9,
      drift: (rnd(i, 4) - 0.5) * 220,
      rot: rnd(i, 5) * 720,
      color: COLORS[i % COLORS.length],
      round: i % 3 === 0,
    })),
    [count],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[300] overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece absolute top-0 block size-2.5 border border-ink"
          style={{
            left: `${p.left}%`,
            background: p.color,
            borderRadius: p.round ? "9999px" : "2px",
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            ["--drift" as string]: `${p.drift}px`,
            ["--rot" as string]: `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}
