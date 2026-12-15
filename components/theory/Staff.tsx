"use client";
import React from "react";
import { Noto_Music } from "next/font/google";
import { type Clef, ledgerSteps } from "@/libs/musicTheory";

// Clef symbols come from a web font so they're sized and placed the same on every device
const music = Noto_Music({ weight: "400", subsets: ["music"], display: "block" });

// One clef + one whole note on a five-line staff, with ledger lines as needed.
// `lo`/`hi` are the lowest/highest steps the game can show, so the staff only
// reserves room for the ledger lines that difficulty uses.

export const LS = 14; // px between staff lines
export const HALF = LS / 2;

/** Treble or bass clef. Sized from Noto Music's glyph ink so the treble clef wraps
 *  the G line and the bass clef's dots sit around the F line. */
export function ClefGlyph({ clef, x, yOf, ls = LS }: { clef: Clef; x: number; yOf: (step: number) => number; ls?: number }) {
  return (
    <text x={x} y={clef === "treble" ? yOf(-0.08) : yOf(-0.06)} fontSize={clef === "treble" ? ls * 4.06 : ls * 4.43} fill="#111827"
      className={music.className}>
      {clef === "treble" ? "\u{1D11E}" : "\u{1D122}"}
    </text>
  );
}

/** Sharp/flat drawn as paths (no font needed), centred on the given step's y. */
export function Accidental({ kind, x, y, color = "#111827", ls = LS }: { kind: "sharp" | "flat" | "natural"; x: number; y: number; color?: string; ls?: number }) {
  const k = ls / 14;
  if (kind === "sharp") {
    return (
      <g transform={`translate(${x} ${y}) scale(${k})`} fill={color}>
        <rect x={-3.6} y={-15} width={1.5} height={28} />
        <rect x={2.1} y={-17} width={1.5} height={28} />
        <polygon points="-7,-2.5 7,-6.5 7,-2.5 -7,1.5" />
        <polygon points="-7,6.5 7,2.5 7,6.5 -7,10.5" />
      </g>
    );
  }
  if (kind === "flat") {
    return (
      <g transform={`translate(${x} ${y}) scale(${k})`} fill={color}>
        <rect x={-5} y={-22} width={1.6} height={29} />
        <path d="M-3.6 -0.5 C 1 -6, 7.5 -3.5, 4.8 1.5 C 2.8 5, -0.5 6.5, -3.6 7 L -3.6 4.6 C -0.8 3.8, 2.6 1.6, 2.4 -0.6 C 2.2 -2.6, -1 -2.4, -3.6 0.9 Z" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} fill={color}>
      <rect x={-4} y={-15} width={1.5} height={21} />
      <rect x={2.5} y={-6} width={1.5} height={21} />
      <polygon points="-4,-3 4,-5.5 4,-2 -4,0.5" />
      <polygon points="-4,5 4,2.5 4,6 -4,8.5" />
    </g>
  );
}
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
      <ClefGlyph clef={clef} x={26} yOf={yOf} />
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
