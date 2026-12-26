"use client";

import { Lock } from "lucide-react";

export default function LockFx({ show, label = "Bloqueado" }: { show: boolean; label?: string }) {
  if (!show) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-[inherit]">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px]" />
      <svg className="absolute inset-0 h-full w-full opacity-80" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="chainG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d7d7d7" />
            <stop offset="50%" stopColor="#7a7a7a" />
            <stop offset="100%" stopColor="#ececec" />
          </linearGradient>
        </defs>
        <g stroke="url(#chainG)" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M-5 20 L105 78" />
          <path d="M-5 78 L105 20" />
          {Array.from({ length: 9 }).map((_, i) => {
            const t = i / 8;
            const x1 = -5 + 110 * t; const y1 = 20 + 58 * t;
            const x2 = -5 + 110 * t; const y2 = 78 - 58 * t;
            return (
              <g key={i}>
                <ellipse cx={x1} cy={y1} rx="3.2" ry="5.2" />
                <ellipse cx={x2} cy={y2} rx="3.2" ry="5.2" />
              </g>
            );
          })}
        </g>
      </svg>
      <div className="relative flex flex-col items-center gap-2">
        <div className="grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-black/70 shadow-[0_0_30px_rgba(0,0,0,.8)] ring-1 ring-white/10">
          <Lock size={34} className="text-white drop-shadow-[0_0_10px_rgba(255,255,255,.35)]" />
        </div>
        <span className="rounded-md border border-white/15 bg-black/75 px-2.5 py-1 font-display text-[10px] font-bold tracking-[0.2em] text-white/90 uppercase">{label}</span>
      </div>
    </div>
  );
}
