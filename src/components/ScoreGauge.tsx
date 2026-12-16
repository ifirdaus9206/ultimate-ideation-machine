"use client";

import React from "react";
import type { Recommendation } from "@/types/uim";

interface Props {
  score: number;
  recommendation: Recommendation;
  size?: number;
}

const COLOR_MAP: Record<Recommendation, { stroke: string; text: string; bg: string; label: string }> = {
  STRONG_GO: {
    stroke: "#10b981",
    text: "text-emerald-300",
    bg: "bg-emerald-500/15 border-emerald-500/40",
    label: "STRONG GO",
  },
  CONDITIONAL_GO: {
    stroke: "#38bdf8",
    text: "text-sky-300",
    bg: "bg-sky-500/15 border-sky-500/40",
    label: "CONDITIONAL GO",
  },
  ITERATE: {
    stroke: "#f59e0b",
    text: "text-amber-300",
    bg: "bg-amber-500/15 border-amber-500/40",
    label: "ITERATE",
  },
  KILL: {
    stroke: "#f43f5e",
    text: "text-rose-300",
    bg: "bg-rose-500/15 border-rose-500/40",
    label: "KILL",
  },
};

export default function ScoreGauge({ score, recommendation, size = 84 }: Props) {
  const clamped = Math.max(0, Math.min(100, score));
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const theme = COLOR_MAP[recommendation];

  return (
    <div className="flex items-center gap-3">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={theme.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-white leading-none">{clamped}</span>
          <span className="text-[10px] text-slate-400">/100</span>
        </div>
      </div>
      <div>
        <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${theme.bg} ${theme.text}`}>
          {theme.label}
        </span>
        <div className="text-[11px] text-slate-400 mt-1">Skor Objektif UIM</div>
      </div>
    </div>
  );
}
