"use client";
import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolSeo from "@/components/ToolSeo";
import ToolJoinSidebar, { useShowJoinSidebar, toolPaneClass } from "@/components/ToolJoinSidebar";
import CircleStage from "@/components/theory/CircleStage";
import { WHEEL, type WheelSelection, slotColor, slotInk } from "@/components/theory/CircleWheel";
import KeySignatureStaff from "@/components/theory/KeySignatureStaff";
import CircleOfFifthsGuide from "@/components/theory/CircleOfFifthsGuide";
import { pitchLabel } from "@/libs/musicTheory";
import { SLOTS, ascendingMidis, keyInfo, sigWords, slotOf } from "@/libs/circleOfFifths";
import { playMidis } from "@/libs/theoryAudio";

export default function CircleOfFifthsPage() {
  const showSidebar = useShowJoinSidebar();
  const [sel, setSel] = useState<WheelSelection>({ slot: 0, minor: false, alt: false });

  const slot = SLOTS[sel.slot];
  const fifths = sel.alt && slot.alt !== undefined ? slot.alt : slot.fifths;
  const info = useMemo(() => keyInfo(fifths, sel.minor), [fifths, sel.minor]);
  const color = slotColor(sel.slot);
  const ink = slotInk(sel.slot);

  const step = useCallback((dir: 1 | -1) => setSel(s => ({ ...s, slot: (s.slot + dir + 12) % 12, alt: false })), []);

  // ← / → walk around the circle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const playScale = () => playMidis([...ascendingMidis(info.scale, info.minor ? 3 : 4), ...ascendingMidis([info.tonic], info.minor ? 4 : 5)], { arpeggio: true, gap: 0.2 });
  const playChord = (notes: typeof info.scale) => playMidis(ascendingMidis(notes, 3));

  const select = (s: WheelSelection) => {
    setSel(s);
    const f = s.alt && SLOTS[s.slot].alt !== undefined ? SLOTS[s.slot].alt! : SLOTS[s.slot].fifths;
    const k = keyInfo(f, s.minor);
    playMidis(ascendingMidis(k.chords[0].notes, 3));
  };

  const hub = (
    <g pointerEvents="none">
      <text x={WHEEL.CX} y={WHEEL.CY - 12} textAnchor="middle" fontSize={info.name.length > 9 ? 22 : 26} fontWeight={800} fill={ink}>{info.name}</text>
      <text x={WHEEL.CX} y={WHEEL.CY + 16} textAnchor="middle" fontSize={15} fill="#6b7280">{sigWords(fifths)}</text>
      <text x={WHEEL.CX} y={WHEEL.CY + 38} textAnchor="middle" fontSize={13} fill="#9ca3af">relative: {info.relative}</text>
    </g>
  );

  return (
    <>
      <Suspense><Header /></Suspense>
      <div className="flex flex-col sm:flex-row w-full">
        <div className={toolPaneClass(showSidebar, "px-4 py-8 sm:p-8")}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-6">
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Interactive Circle of Fifths</h1>
              <p className="text-gray-500">Tap any key to see its key signature, scale and chords, and hear them. Use ← → to walk around the circle.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-6 items-start">
              <div>
                <CircleStage sel={sel} onSelect={select} hub={hub} />
                <div className="flex justify-center gap-2 mt-4 flex-wrap">
                  <button onClick={() => step(-1)} className="btn btn-sm bg-white border-gray-300 text-gray-700 normal-case hover:bg-gray-100">← Counterclockwise · one more flat</button>
                  <button onClick={() => step(1)} className="btn btn-sm bg-white border-gray-300 text-gray-700 normal-case hover:bg-gray-100">Clockwise · one more sharp →</button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6" style={{ borderTop: `6px solid ${color}` }}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="text-3xl font-extrabold" style={{ color: ink }}>{info.name}</h2>
                    <p className="text-gray-500 text-sm">
                      {sigWords(fifths)}{info.signature.length > 0 && `: ${info.signature.map(pitchLabel).join(" ")}`} · relative {info.minor ? "major" : "minor"}:{" "}
                      <button className="link link-hover font-semibold" onClick={() => select({ ...sel, minor: !sel.minor })}>{info.relative}</button>
                    </p>
                  </div>
                  {slot.alt !== undefined && (
                    <button onClick={() => setSel(s => ({ ...s, alt: !s.alt }))} className="btn btn-xs btn-outline">
                      Spell as {pitchLabel(keyInfo(sel.alt ? slot.fifths : slot.alt, sel.minor).tonic)} {sel.minor ? "minor" : "major"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4">
                  <KeySignatureStaff accidentals={info.signature} width={200} />
                  <KeySignatureStaff clef="bass" accidentals={info.signature} width={200} />
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-gray-900">Scale</h3>
                    <button onClick={playScale} className="btn btn-xs btn-primary">▶ Play scale</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {info.scale.map((p, i) => (
                      <span key={i} className="px-3 py-1 rounded-lg font-bold text-sm border-2" style={{ borderColor: color, color: i === 0 ? "#fff" : "#111827", background: i === 0 ? color : "#fff" }}>
                        {pitchLabel(p)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="font-bold text-gray-900 mb-2">Chords in this key <span className="font-normal text-gray-400 text-sm">(tap to hear)</span></h3>
                  <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 xl:grid-cols-7 gap-1.5">
                    {info.chords.map((c, i) => {
                      // Where this chord sits on the wheel, relative to the key (the diminished chord isn't on it)
                      const offset = (info.minor ? [0, null, 0, -1, 1, -1, 1] : [0, -1, 1, -1, 1, 0, null])[i];
                      const onWheel = offset !== null;
                      const chordSlot = slotOf(sel.slot + (offset ?? 0));
                      return (
                        <button key={c.numeral} onClick={() => playChord(c.notes)}
                          className="rounded-xl border-2 py-2 px-1 text-center hover:shadow-md transition-all cursor-pointer"
                          style={{ borderColor: onWheel ? slotColor(chordSlot) : "#e5e7eb" }}>
                          <div className="text-xs font-bold text-gray-400">{c.numeral}</div>
                          <div className={`font-extrabold text-gray-900 ${c.name.length > 4 ? "text-sm" : ""}`}>{c.name}</div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-500 mt-3">
                    Tip: the keys either side of {pitchLabel(info.tonic)} on the circle are this key&apos;s {info.minor ? "iv and v" : "IV and V"} chords,
                    and the minor keys inside them are the {info.minor ? "VI, III and VII" : "ii, vi and iii"}. That six-chord slice covers most songs in {info.name}.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-14">
              <CircleOfFifthsGuide />
            </div>
          </div>
        </div>
        <ToolJoinSidebar show={showSidebar} />
      </div>
      <ToolSeo slug="Circle-of-Fifths" />
      <Footer />
    </>
  );
}
