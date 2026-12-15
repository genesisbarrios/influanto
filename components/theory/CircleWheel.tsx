"use client";
import React from "react";
import { pitchLabel } from "@/libs/musicTheory";
import { SLOTS, majorFromFifths, relativeMinor, sigLabel } from "@/libs/circleOfFifths";

// The circle of fifths as an SVG wheel: major keys outside, relative minors in the
// middle ring, number of sharps/flats in the inner ring. Each slot has its own hue.

export type WheelSelection = { slot: number; minor: boolean; alt: boolean };

const SIZE = 640, CX = 320, CY = 320;
const R = { outer: 312, mid: 228, inner: 156, hub: 108 };

export const slotHue = (slot: number) => (slot * 30 + 350) % 360;
export const slotColor = (slot: number, ring: "major" | "minor" | "sig" = "major") =>
  ring === "major" ? `hsl(${slotHue(slot)} 82% 56%)` : ring === "minor" ? `hsl(${slotHue(slot)} 78% 72%)` : `hsl(${slotHue(slot)} 70% 90%)`;
/** Darker shade of a slot colour, readable as text on white. */
export const slotInk = (slot: number) => `hsl(${slotHue(slot)} 80% 38%)`;

const rad = (deg: number) => (deg * Math.PI) / 180;
// Rounded so server and client render identical numbers
const pt = (r: number, deg: number) => [Math.round((CX + r * Math.cos(rad(deg))) * 100) / 100, Math.round((CY + r * Math.sin(rad(deg))) * 100) / 100] as const;

function sector(r1: number, r2: number, a1: number, a2: number) {
  const [x1, y1] = pt(r2, a1), [x2, y2] = pt(r2, a2), [x3, y3] = pt(r1, a2), [x4, y4] = pt(r1, a1);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`;
}

/** Roman numerals of the chords in the selected key that sit on the wheel. */
function familyNumerals(sel: WheelSelection | null) {
  const major: Record<number, string> = {};
  const minor: Record<number, string> = {};
  if (!sel) return { major, minor };
  const p = sel.slot, l = (p + 11) % 12, r = (p + 1) % 12;
  if (!sel.minor) {
    Object.assign(major, { [l]: "IV", [p]: "I", [r]: "V" });
    Object.assign(minor, { [l]: "ii", [p]: "vi", [r]: "iii" });
  } else {
    Object.assign(minor, { [l]: "iv", [p]: "i", [r]: "v" });
    Object.assign(major, { [l]: "VI", [p]: "III", [r]: "VII" });
  }
  return { major, minor };
}

export default function CircleWheel({
  selected, onSelect, showNumerals = true, dimOthers = true, maxWidth = 560, center,
}: {
  selected: WheelSelection | null;
  onSelect?: (s: WheelSelection) => void;
  showNumerals?: boolean;
  dimOthers?: boolean;
  maxWidth?: number;
  center?: React.ReactNode; // text lines for the hub
}) {
  const fam = familyNumerals(selected);
  const inFamily = (slot: number, ring: "major" | "minor") => (ring === "major" ? fam.major[slot] : fam.minor[slot]) !== undefined;
  const interactive = !!onSelect;

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" style={{ maxWidth, display: "block", margin: "0 auto", userSelect: "none", touchAction: "manipulation" }}
      role="img" aria-label="Circle of fifths">
      <defs>
        <filter id="cof-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity="0.25" />
        </filter>
      </defs>
      <circle cx={CX} cy={CY} r={R.outer + 4} fill="#0f172a" opacity={0.06} />
      {SLOTS.map(s => {
        const a1 = s.index * 30 - 90 - 15, a2 = s.index * 30 - 90 + 15, mid = s.index * 30 - 90;
        const maj = majorFromFifths(s.fifths);
        const majAlt = s.alt !== undefined ? majorFromFifths(s.alt) : null;
        const min = relativeMinor(maj);
        const minAlt = majAlt ? relativeMinor(majAlt) : null;
        const isSelMaj = selected?.slot === s.index && !selected.minor;
        const isSelMin = selected?.slot === s.index && selected.minor;
        const dim = (ring: "major" | "minor") => dimOthers && selected && !inFamily(s.index, ring) ? 0.32 : 1;
        const push = (on: boolean) => (on ? `translate(${Math.cos(rad(mid)) * 8} ${Math.sin(rad(mid)) * 8})` : undefined);
        const [mx, my] = pt((R.outer + R.mid) / 2, mid);
        const [nx, ny] = pt((R.mid + R.inner) / 2, mid);
        const [sx, sy] = pt((R.inner + R.hub) / 2, mid);
        const click = (minor: boolean) => onSelect?.({ slot: s.index, minor, alt: selected?.slot === s.index ? selected.alt : false });
        const majLabel = majAlt ? `${pitchLabel(maj)}/${pitchLabel(majAlt)}` : pitchLabel(maj);
        const minLabel = minAlt ? `${pitchLabel(min)}m/${pitchLabel(minAlt)}m` : `${pitchLabel(min)}m`;
        const longMaj = majLabel.length > 3, longMin = minLabel.length > 4;
        return (
          <g key={s.index}>
            {/* Major ring */}
            <g transform={push(isSelMaj)} opacity={dim("major")} onClick={() => click(false)} style={{ cursor: interactive ? "pointer" : "default", transition: "opacity .25s" }}
              filter={isSelMaj ? "url(#cof-shadow)" : undefined}>
              <path d={sector(R.mid, R.outer, a1, a2)} fill={slotColor(s.index)} stroke="#fff" strokeWidth={isSelMaj ? 5 : 2} />
              <text x={mx} y={my + (showNumerals && fam.major[s.index] ? -4 : 8)} textAnchor="middle" fontSize={longMaj ? 21 : 30} fontWeight={800} fill="#fff"
                style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,.18)", strokeWidth: 3 }}>{majLabel}</text>
              {showNumerals && fam.major[s.index] && (
                <text x={mx} y={my + 22} textAnchor="middle" fontSize={17} fontWeight={800} fill="#fff" opacity={0.95}>{fam.major[s.index]}</text>
              )}
            </g>
            {/* Minor ring */}
            <g transform={push(isSelMin)} opacity={dim("minor")} onClick={() => click(true)} style={{ cursor: interactive ? "pointer" : "default", transition: "opacity .25s" }}
              filter={isSelMin ? "url(#cof-shadow)" : undefined}>
              <path d={sector(R.inner, R.mid, a1, a2)} fill={slotColor(s.index, "minor")} stroke="#fff" strokeWidth={isSelMin ? 5 : 2} />
              <text x={nx} y={ny + (showNumerals && fam.minor[s.index] ? -3 : 6)} textAnchor="middle" fontSize={longMin ? 13 : 19} fontWeight={700} fill="#1f2937">{minLabel}</text>
              {showNumerals && fam.minor[s.index] && (
                <text x={nx} y={ny + 16} textAnchor="middle" fontSize={14} fontWeight={800} fill="#1f2937">{fam.minor[s.index]}</text>
              )}
            </g>
            {/* Sharps / flats ring */}
            <path d={sector(R.hub, R.inner, a1, a2)} fill={slotColor(s.index, "sig")} stroke="#fff" strokeWidth={2} />
            <text x={sx} y={sy + 5} textAnchor="middle" fontSize={s.alt !== undefined ? 11 : 15} fontWeight={700} fill="#374151">
              {s.alt !== undefined ? `${sigLabel(s.fifths)}/${sigLabel(s.alt)}` : sigLabel(s.fifths)}
            </text>
          </g>
        );
      })}
      <circle cx={CX} cy={CY} r={R.hub} fill="#fff" stroke="#e5e7eb" strokeWidth={2} />
      {center}
    </svg>
  );
}

export const WHEEL = { CX, CY, hub: R.hub };
