"use client";
import React, { useEffect, useRef, useState } from "react";
import CircleWheel, { WHEEL, slotColor, type WheelSelection } from "./CircleWheel";

// The circle of fifths as a 3D, draggable disc in a little music room.
// Drag (or swipe) to spin it; let go and it snaps so the key at the top is selected.
// Picking a key any other way spins that key to the top.

const SIZE = WHEEL.CX * 2;
const RIM = 12; // layers that make the disc's edge

// Instruments around the room: x/y are % of the stage, size in px, depth 0 (back) – 1 (front)
const INSTRUMENTS = [
  { src: "musical_keyboard", x: 4, y: 52, size: 120, depth: 0.2, rot: -6 },
  { src: "drum", x: 80, y: 50, size: 120, depth: 0.25, rot: 4 },
  { src: "guitar", x: -2, y: 66, size: 150, depth: 0.9, rot: -14 },
  { src: "saxophone", x: 86, y: 64, size: 140, depth: 0.85, rot: 10 },
  { src: "violin", x: 10, y: 14, size: 92, depth: 0.1, rot: 18 },
  { src: "trumpet", x: 76, y: 14, size: 96, depth: 0.1, rot: -16 },
  { src: "banjo", x: 22, y: 78, size: 100, depth: 0.6, rot: 8 },
  { src: "accordion", x: 64, y: 80, size: 104, depth: 0.6, rot: -6 },
  { src: "studio_microphone", x: 88, y: 30, size: 84, depth: 0.15, rot: 0 },
];

const NOTE_GLYPHS = ["♪", "♫", "♩", "♬"];
// Notes floating around the wheel: angle around the centre, distance (% of stage), size, timing
const NOTES = Array.from({ length: 16 }, (_, i) => {
  // Keep clear of the pointer at the top (270°)
  let angle = (i / 16) * 360 + (i % 3) * 9;
  if (Math.abs(angle - 270) < 22) angle += angle < 270 ? -22 : 22;
  return {
    glyph: NOTE_GLYPHS[i % 4],
    angle,
    dist: 44 + (i % 4) * 2.5,
    size: 20 + ((i * 7) % 4) * 6,
    dur: 5 + ((i * 3) % 5),
    delay: -((i * 1.3) % 6),
    color: slotColor(Math.round(angle / 30) % 12),
  };
});

const norm180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export default function CircleStage({ sel, onSelect, hub }: {
  sel: WheelSelection;
  onSelect: (s: WheelSelection) => void;
  hub: React.ReactNode;
}) {
  const [rot, setRot] = useState(-sel.slot * 30);
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const discRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; touch: boolean; x0: number; y0: number; last: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const rotRef = useRef(rot);
  rotRef.current = rot;

  // Spin the selected key to the top (the short way round)
  useEffect(() => {
    if (drag.current?.moved) return;
    setRot(r => r + norm180(-sel.slot * 30 - r));
  }, [sel.slot]);

  const angleAt = (x: number, y: number) => {
    const b = discRef.current!.getBoundingClientRect();
    return (Math.atan2(y - (b.top + b.height / 2), x - (b.left + b.width / 2)) * 180) / Math.PI;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { id: e.pointerId, touch: e.pointerType === "touch", x0: e.clientX, y0: e.clientY, last: e.pointerType === "touch" ? e.clientX : angleAt(e.clientX, e.clientY), moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return;
        d.moved = true;
        setDragging(true);
        discRef.current?.setPointerCapture(e.pointerId);
      }
      if (d.touch) {
        // Swipe left/right to spin (vertical swipes still scroll the page)
        setRot(r => r + (e.clientX - d.last) * 0.6);
        d.last = e.clientX;
      } else {
        const a = angleAt(e.clientX, e.clientY);
        const delta = norm180(a - d.last);
        d.last = a;
        setRot(r => r + delta);
      }
      return;
    }
    if (e.pointerType === "mouse") {
      const b = e.currentTarget.getBoundingClientRect();
      setTilt({ x: ((e.clientY - b.top) / b.height - 0.5) * -10, y: ((e.clientX - b.left) / b.width - 0.5) * 12 });
    }
  };

  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    setDragging(false);
    justDragged.current = true;
    setTimeout(() => { justDragged.current = false; }, 0);
    // Snap to the nearest key and select the one at the top
    const snapped = Math.round(rotRef.current / 30) * 30;
    const slot = ((Math.round(-snapped / 30) % 12) + 12) % 12;
    setRot(snapped);
    if (slot !== sel.slot) onSelect({ slot, minor: sel.minor, alt: false });
  };

  return (
    <div className="cof-stage relative mx-auto w-full select-none" style={{ maxWidth: 640 }}
      onPointerMove={onPointerMove} onPointerLeave={() => setTilt({ x: 0, y: 0 })}>
      <style>{`
        @keyframes cofFloat { 0%,100% { transform: translate(-50%,-50%) translateY(0) rotate(-6deg); opacity:.55 } 50% { transform: translate(-50%,-50%) translateY(-18px) rotate(8deg); opacity:1 } }
        @media (prefers-reduced-motion: reduce) { .cof-stage .cof-note { animation: none !important } }
      `}</style>

      {/* The room, fading out at the edges */}
      <div aria-hidden className="absolute -inset-x-6 -inset-y-8 sm:-inset-x-10 sm:-inset-y-10 overflow-hidden pointer-events-none"
        style={{
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 42%, transparent 72%)",
          maskImage: "radial-gradient(ellipse at center, #000 42%, transparent 72%)",
          perspective: 700,
        }}>
        {/* back wall */}
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 35%, #f5f3ff 0%, #e0e7ff 45%, #c7d2fe 100%)" }} />
        {/* floor */}
        <div className="absolute left-[-50%] right-[-50%] bottom-[-10%] h-[60%] origin-bottom"
          style={{
            transform: "rotateX(72deg)",
            background: "repeating-linear-gradient(90deg, rgba(99,102,241,.18) 0 2px, transparent 2px 64px), repeating-linear-gradient(0deg, rgba(99,102,241,.18) 0 2px, transparent 2px 64px), linear-gradient(#c4b5fd, #a5b4fc)",
          }} />
        {INSTRUMENTS.map(it => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={it.src} src={`/theory/room/${it.src}.png`} alt="" loading="lazy"
            className="absolute"
            style={{
              left: `${it.x}%`, top: `${it.y}%`, width: `clamp(${it.size * 0.45}px, ${it.size / 7}vw, ${it.size}px)`,
              transform: `rotate(${it.rot}deg)`,
              filter: `blur(${(1 - it.depth) * 1.6}px) drop-shadow(0 10px 12px rgba(30,27,75,.25))`,
              opacity: 0.55 + it.depth * 0.4,
            }} />
        ))}
      </div>

      {/* Floating notes */}
      <div aria-hidden className="absolute inset-0 pointer-events-none z-20">
        {NOTES.map((n, i) => (
          <span key={i} className="cof-note absolute font-bold"
            style={{
              left: `${50 + Math.cos((n.angle * Math.PI) / 180) * n.dist}%`,
              top: `${50 + Math.sin((n.angle * Math.PI) / 180) * n.dist}%`,
              fontSize: `clamp(${n.size * 0.6}px, ${n.size / 16}vw, ${n.size}px)`,
              color: n.color,
              textShadow: "0 2px 6px rgba(0,0,0,.18)",
              animation: `cofFloat ${n.dur}s ease-in-out ${n.delay}s infinite`,
            }}>{n.glyph}</span>
        ))}
      </div>

      {/* The 3D disc */}
      <div className="relative z-10 py-6 sm:py-8 px-[7%]" style={{ perspective: 1100 }}>
        {/* pointer marking the top (selected) slot */}
        <div aria-hidden className="absolute left-1/2 -translate-x-1/2 top-0 sm:top-1 z-30 w-0 h-0"
          style={{ borderLeft: "11px solid transparent", borderRight: "11px solid transparent", borderTop: "16px solid #1f2937" }} />
        <div className="relative mx-auto aspect-square w-full"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${16 + tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: "transform .3s ease-out",
          }}>
          {/* ground shadow */}
          <div aria-hidden className="absolute inset-[4%] rounded-full" style={{ transform: `translateZ(-${RIM * 2 + 30}px)`, background: "rgba(30,27,75,.35)", filter: "blur(18px)" }} />
          {/* disc edge */}
          {Array.from({ length: RIM }, (_, i) => (
            <div key={i} aria-hidden className="absolute rounded-full" style={{ inset: `${(8 / SIZE) * 100}%`, transform: `translateZ(-${(i + 1) * 2}px)`, background: i === RIM - 1 ? "#1e1b4b" : `hsl(245 30% ${34 - i}%)` }} />
          ))}
          {/* light base so faded keys stay pastel */}
          <div aria-hidden className="absolute rounded-full bg-white" style={{ inset: `${(8 / SIZE) * 100}%` }} />
          {/* spinning face */}
          <div ref={discRef}
            className={dragging ? "cursor-grabbing" : "cursor-grab"}
            style={{
              position: "absolute", inset: 0,
              transform: `rotate(${rot}deg)`,
              transition: dragging ? "none" : "transform .55s cubic-bezier(.2,.9,.25,1.15)",
              touchAction: "pan-y",
            }}
            onPointerDown={onPointerDown} onPointerUp={endDrag} onPointerCancel={endDrag}
            onClickCapture={e => { if (justDragged.current) { e.stopPropagation(); e.preventDefault(); } }}>
            <CircleWheel selected={sel} onSelect={onSelect} maxWidth={2000} />
          </div>
          {/* hub text stays upright */}
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: "translateZ(1px)" }}>
            {hub}
          </svg>
        </div>
      </div>
      <p className="relative z-20 text-center -mt-1"><span className="inline-block text-xs text-gray-600 bg-white/80 rounded-full px-3 py-1">Drag the wheel to spin it · the key at the top is selected</span></p>
    </div>
  );
}
