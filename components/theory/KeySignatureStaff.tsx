"use client";
import React from "react";
import { Accidental, ClefGlyph, HALF, LS } from "./Staff";
import { type Clef, type PitchName, pitchLabel } from "@/libs/musicTheory";
import { signatureStep } from "@/libs/circleOfFifths";

// A staff with a clef and a key signature. Optional: colour the newest accidental,
// write the letter under each one, and put a caption under the staff.

export default function KeySignatureStaff({
  clef = "treble", accidentals, highlightLast = false, highlightIndex, highlightColor = "#e11d48",
  showLetters = false, caption, width = 220, maxWidth,
}: {
  clef?: Clef;
  accidentals: PitchName[];
  highlightLast?: boolean;
  highlightIndex?: number;
  highlightColor?: string;
  showLetters?: boolean;
  caption?: string;
  width?: number;
  maxWidth?: number;
}) {
  const top = 7 * HALF; // room above the staff
  const bottomY = top + 8 * HALF;
  const H = bottomY + (showLetters ? 9 : 5) * HALF + (caption ? 26 : 0);
  const yOf = (st: number) => bottomY - st * HALF;
  const x0 = clef === "bass" ? 70 : 62;
  const gap = LS * 0.95;
  const W = Math.max(width, x0 + accidentals.length * gap + 24);
  const hi = highlightIndex ?? (highlightLast ? accidentals.length - 1 : -1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: maxWidth ?? W * 1.35, display: "block", margin: "0 auto" }} role="img"
      aria-label={`${clef} clef key signature: ${accidentals.length ? accidentals.map(pitchLabel).join(" ") : "no sharps or flats"}`}>
      {[0, 2, 4, 6, 8].map(s => <line key={s} x1={8} x2={W - 8} y1={yOf(s)} y2={yOf(s)} stroke="#374151" strokeWidth={1.4} />)}
      <line x1={8} x2={8} y1={yOf(8)} y2={yOf(0)} stroke="#374151" strokeWidth={1.4} />
      <ClefGlyph clef={clef} x={12} yOf={yOf} />
      {accidentals.map((p, i) => {
        const x = x0 + i * gap;
        const color = i === hi ? highlightColor : "#111827";
        return (
          <g key={`${p.letter}${p.acc}${i}`}>
            <Accidental kind={p.acc > 0 ? "sharp" : "flat"} x={x} y={yOf(signatureStep(p, clef))} color={color} />
            {showLetters && (
              <text x={x} y={yOf(clef === "bass" ? -4.5 : -3)} textAnchor="middle" fontSize={12} fontWeight={700} fill={i === hi ? highlightColor : "#4b5563"}>{p.letter}</text>
            )}
          </g>
        );
      })}
      {caption && (
        <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill="#111827">{caption}</text>
      )}
    </svg>
  );
}
