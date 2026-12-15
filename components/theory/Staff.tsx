"use client";
import React from "react";
import { Noto_Music } from "next/font/google";
import { type Clef, ledgerSteps } from "@/libs/musicTheory";

// Clef symbols come from a web font so they're sized and placed the same on every device
const music = Noto_Music({ weight: "400", subsets: ["music"], display: "block" });

// One clef + one whole note on a five-line staff, with ledger lines as needed.
// `lo`/`hi` are the lowest/highest steps the game can show, so the staff only
// reserves room for the ledger lines that difficulty uses.

const LS = 14; // px between staff lines
const HALF = LS / 2;
const W = 300;

export default function Staff({ clef, step, color = "#111827", lo = -8, hi = 16 }: {
  clef: Clef; step: number | null; color?: string; lo?: number; hi?: number;
}) {
  const x = 190;
  // Room above/below the staff: the furthest note plus a little air (the clefs need ~3 steps)
  const above = Math.max(hi - 8, 0) + 4;
  const below = Math.max(-lo, 0) + 4;
  const bottomY = (8 + above) * HALF;
  const H = (8 + above + below) * HALF;
  const yOf = (st: number) => bottomY - st * HALF;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 420, display: "block", margin: "0 auto" }} role="img"
      aria-label={`${clef} clef staff with a note`}>
      {[0, 2, 4, 6, 8].map(s => (
        <line key={s} x1={20} x2={W - 20} y1={yOf(s)} y2={yOf(s)} stroke="#374151" strokeWidth={1.6} />
      ))}
      <line x1={20} x2={20} y1={yOf(8)} y2={yOf(0)} stroke="#374151" strokeWidth={1.6} />
      {/* Sized from Noto Music's glyph ink so the treble clef wraps the G line and the bass clef's dots sit around the F line */}
      <text x={26} y={clef === "treble" ? yOf(-0.08) : yOf(-0.06)} fontSize={clef === "treble" ? LS * 4.06 : LS * 4.43} fill="#111827"
        className={music.className}>
        {clef === "treble" ? "\u{1D11E}" : "\u{1D122}"}
      </text>
      {step !== null && (
        <g>
          {ledgerSteps(step).map(s => (
            <line key={s} x1={x - 17} x2={x + 17} y1={yOf(s)} y2={yOf(s)} stroke="#374151" strokeWidth={1.6} />
          ))}
          {/* Whole note: open oval with a tilted hole */}
          <ellipse cx={x} cy={yOf(step)} rx={10} ry={HALF - 0.4} fill={color} />
          <ellipse cx={x} cy={yOf(step)} rx={4.2} ry={HALF - 2.6} fill="#fff" transform={`rotate(-35 ${x} ${yOf(step)})`} />
        </g>
      )}
    </svg>
  );
}
