"use client";
import React from "react";
import { isBlackPc, mod12 } from "@/libs/musicTheory";

export type KeyMark = "selected" | "highlight" | "correct" | "wrong" | "missed";

const WHITE_W = 40, WHITE_H = 170, BLACK_W = 24, BLACK_H = 108;
// x offset of each black key inside its octave, in white-key widths
const BLACK_X: Record<number, number> = { 1: 0.68, 3: 1.72, 6: 3.65, 8: 4.7, 10: 5.74 };
const WHITE_INDEX: Record<number, number> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };

const FILL: Record<KeyMark, { white: string; black: string; text: string }> = {
  selected: { white: "#bfdbfe", black: "#2563eb", text: "#1e3a8a" },
  highlight: { white: "#c4b5fd", black: "#7c3aed", text: "#4c1d95" },
  correct: { white: "#bbf7d0", black: "#16a34a", text: "#14532d" },
  wrong: { white: "#fecaca", black: "#dc2626", text: "#7f1d1d" },
  missed: { white: "#fef08a", black: "#ca8a04", text: "#713f12" },
};

export default function PianoKeyboard({
  start = 48, octaves = 2, marks = {}, labels = {}, onKey, disabled = false,
}: {
  start?: number; // a C (48 = C3)
  octaves?: number;
  marks?: Record<number, KeyMark>;
  labels?: Record<number, string>; // text drawn on a key (by midi)
  onKey?: (midi: number) => void;
  disabled?: boolean;
}) {
  const midis = Array.from({ length: octaves * 12 + 1 }, (_, i) => start + i); // ends on a C
  const xOf = (m: number) => {
    const oct = Math.floor((m - start) / 12);
    const pc = mod12(m);
    return (oct * 7 + (isBlackPc(pc) ? BLACK_X[pc] : WHITE_INDEX[pc])) * WHITE_W;
  };
  const whites = midis.filter(m => !isBlackPc(m));
  const blacks = midis.filter(m => isBlackPc(m));
  const width = whites.length * WHITE_W;
  const click = (m: number) => { if (!disabled && onKey) onKey(m); };
  const cursor = disabled || !onKey ? "default" : "pointer";

  return (
    <svg viewBox={`0 0 ${width + 2} ${WHITE_H + 2}`} width="100%" style={{ maxWidth: width + 2, display: "block", margin: "0 auto", touchAction: "manipulation", userSelect: "none" }}>
      {whites.map(m => {
        const mark = marks[m];
        const label = labels[m] ?? (m === 60 ? "C4" : mod12(m) === 0 ? `C${Math.floor(m / 12) - 1}` : "");
        return (
          <g key={m} onPointerDown={() => click(m)} style={{ cursor }}>
            <rect x={xOf(m) + 1} y={1} width={WHITE_W - 1.5} height={WHITE_H} rx={4}
              fill={mark ? FILL[mark].white : "#fff"} stroke="#9ca3af" strokeWidth={1} />
            {m === 60 && <circle cx={xOf(m) + 1 + (WHITE_W - 1.5) / 2} cy={WHITE_H - 38} r={3} fill="#9ca3af" />}
            {label && (
              <text x={xOf(m) + 1 + (WHITE_W - 1.5) / 2} y={WHITE_H - 14} textAnchor="middle" fontSize={labels[m] ? 13 : 10}
                fontWeight={labels[m] ? 700 : 500} fill={mark ? FILL[mark].text : labels[m] ? "#111827" : "#9ca3af"}>
                {label}
              </text>
            )}
          </g>
        );
      })}
      {blacks.map(m => {
        const mark = marks[m];
        return (
          <g key={m} onPointerDown={() => click(m)} style={{ cursor }}>
            <rect x={xOf(m) + 1} y={1} width={BLACK_W} height={BLACK_H} rx={3}
              fill={mark ? FILL[mark].black : "#1f2937"} stroke="#111827" strokeWidth={1} />
            {labels[m] && (
              <text x={xOf(m) + 1 + BLACK_W / 2} y={BLACK_H - 10} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff">
                {labels[m]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
