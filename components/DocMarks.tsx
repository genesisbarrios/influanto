"use client";
import React from "react";
import type { DocField } from "@/libs/documentFields";

/** A pen drawing scaled into its box (the parent positions and sizes it). */
export function DrawingSvg({ f }: { f: DocField }) {
  const pts = f.pts || [];
  const points: string[] = [];
  for (let i = 0; i + 1 < pts.length; i += 2) points.push(`${pts[i]},${pts[i + 1]}`);
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none">
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={f.color || "#111111"}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The sender's text and drawings on one page, read-only (what signers see). */
export default function DocMarks({ marks, page }: { marks: DocField[]; page: number }) {
  return (
    <>
      {marks.filter((f) => f.page === page).map((f) => {
        const box = { left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%` };
        return f.type === "drawing" ? (
          <div key={f.id} className="absolute pointer-events-none" style={box}><DrawingSvg f={f} /></div>
        ) : (
          <div
            key={f.id}
            className="absolute pointer-events-none flex items-center px-0.5 overflow-hidden whitespace-nowrap text-black"
            style={{ ...box, fontSize: "clamp(8px, 1.5vw, 14px)" }}
          >
            {f.value}
          </div>
        );
      })}
    </>
  );
}
