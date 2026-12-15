"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Staff from "./Staff";
import { type Clef, type Letter, LETTERS, describeStep, midiOf, noteLabel, stepToNote } from "@/libs/musicTheory";
import { playMidi } from "@/libs/theoryAudio";

type ClefMode = Clef | "both";
type Level = "easy" | "medium" | "hard";

// Step ranges: 0..8 is the staff itself; each 2 steps beyond is one more ledger line.
const LEVELS: Record<Level, { label: string; desc: string; lo: number; hi: number }> = {
  easy: { label: "Easy", desc: "Notes on the staff, no ledger lines", lo: 0, hi: 8 },
  medium: { label: "Medium", desc: "Up to 2 ledger lines above and below", lo: -4, hi: 12 },
  hard: { label: "Hard", desc: "Up to 4 ledger lines above and below", lo: -8, hi: 16 },
};
const ROUND = 20;

type Q = { clef: Clef; step: number };

function nextQuestion(clefMode: ClefMode, level: Level, prev: Q | null): Q {
  const { lo, hi } = LEVELS[level];
  for (;;) {
    const clef: Clef = clefMode === "both" ? (Math.random() < 0.5 ? "treble" : "bass") : clefMode;
    // In Medium/Hard, half the notes are off the staff so the ledger lines get real practice
    const offStaff = level !== "easy" && Math.random() < 0.5;
    const pool: number[] = [];
    for (let s = lo; s <= hi; s++) if (!offStaff || s < 0 || s > 8) pool.push(s);
    const step = pool[Math.floor(Math.random() * pool.length)];
    if (!prev || prev.step !== step || prev.clef !== clef) return { clef, step };
  }
}

const bestKey = (c: ClefMode, l: Level) => `influanto.theory.notes.${c}.${l}`;

export default function NoteReadingGame({ onBack }: { onBack: () => void }) {
  const [clefMode, setClefMode] = useState<ClefMode>("treble");
  const [level, setLevel] = useState<Level>("easy");
  const [started, setStarted] = useState(false);
  const [q, setQ] = useState<Q | null>(null);
  const [picked, setPicked] = useState<Letter | null>(null);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const startTime = useRef(0);
  const [seconds, setSeconds] = useState(0);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const v = typeof window !== "undefined" ? window.localStorage.getItem(bestKey(clefMode, level)) : null;
    setBest(v ? Number(v) : null);
  }, [clefMode, level]);

  const toSettings = () => { setStarted(false); setDone(false); };

  const start = () => {
    setStarted(true);
    setDone(false);
    setCount(0);
    setCorrect(0);
    setStreak(0);
    setBestStreak(0);
    setPicked(null);
    setQ(nextQuestion(clefMode, level, null));
    startTime.current = Date.now();
  };

  const next = useCallback(() => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
    if (count >= ROUND) {
      setDone(true);
      setSeconds(Math.round((Date.now() - startTime.current) / 1000));
      const pct = Math.round((correct / ROUND) * 100);
      if (best === null || pct > best) {
        window.localStorage.setItem(bestKey(clefMode, level), String(pct));
        setBest(pct);
      }
      return;
    }
    setPicked(null);
    setQ(prev => nextQuestion(clefMode, level, prev));
  }, [count, correct, best, clefMode, level]);

  const answer = useCallback((letter: Letter) => {
    if (!q || picked || done) return;
    const note = stepToNote(q.clef, q.step);
    const ok = letter === note.letter;
    setPicked(letter);
    setCount(c => c + 1);
    playMidi(midiOf(note));
    if (ok) {
      setCorrect(c => c + 1);
      setStreak(s => { const n = s + 1; setBestStreak(b => Math.max(b, n)); return n; });
    } else {
      setStreak(0);
    }
  }, [q, picked, done]);

  // Correct answers move on by themselves; wrong ones wait so you can read why.
  useEffect(() => {
    if (!picked || !q) return;
    if (picked === stepToNote(q.clef, q.step).letter) advanceTimer.current = setTimeout(next, 650);
    return () => { if (advanceTimer.current) clearTimeout(advanceTimer.current); };
  }, [picked, q, next]);

  // Keyboard: letters answer, Enter/Space goes to the next note
  useEffect(() => {
    if (!started || done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (LETTERS.includes(k as Letter)) { e.preventDefault(); answer(k as Letter); }
      else if ((e.key === "Enter" || e.key === " ") && picked) { e.preventDefault(); next(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, done, answer, next, picked]);

  const note = q ? stepToNote(q.clef, q.step) : null;
  const isRight = picked && note ? picked === note.letter : null;

  const pill = (active: boolean) =>
    `px-4 py-1.5 rounded-full text-sm font-semibold border-2 transition-all cursor-pointer ${active ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 bg-white text-gray-600 hover:border-gray-400"}`;

  return (
    <div>
      <button onClick={started ? toSettings : onBack} className="mb-6 text-sm text-gray-500 hover:text-gray-800">
        ← {started ? "Change clef or difficulty" : "Back to games"}
      </button>

      {!started && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Note Reading</h2>
          <p className="text-gray-500 text-sm mb-6">Name each note on the staff. Use the buttons or type the letter on your keyboard.</p>

          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Clef</p>
          <div className="flex justify-center gap-2 mb-6 flex-wrap">
            {([["treble", "Treble 𝄞"], ["bass", "Bass 𝄢"], ["both", "Both"]] as const).map(([id, label]) => (
              <button key={id} onClick={() => setClefMode(id)} className={pill(clefMode === id)}>{label}</button>
            ))}
          </div>

          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Difficulty</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            {(Object.keys(LEVELS) as Level[]).map(l => (
              <button key={l} onClick={() => setLevel(l)}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${level === l ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white hover:border-gray-400"}`}>
                <div className="font-bold text-gray-900">{LEVELS[l].label}</div>
                <div className="text-xs text-gray-500">{LEVELS[l].desc}</div>
              </button>
            ))}
          </div>

          <button onClick={start} className="btn btn-primary px-10">Start</button>
          {best !== null && <p className="text-xs text-gray-400 mt-3">Your best here: {best}%</p>}
        </div>
      )}

      {started && !done && q && note && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
          <div className="flex justify-between items-center mb-2 text-sm">
            <span className="font-semibold text-gray-700">{LEVELS[level].label} · {q.clef === "treble" ? "Treble" : "Bass"} clef</span>
            <span className="text-gray-500">
              {Math.min(count + (picked ? 0 : 1), ROUND)}/{ROUND} · <span className="text-green-600 font-semibold">{correct} right</span>
              {streak >= 3 && <span className="ml-2 text-orange-500 font-semibold">🔥 {streak}</span>}
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-1.5 mb-4 overflow-hidden">
            <div className="h-1.5 bg-blue-500 transition-all" style={{ width: `${(count / ROUND) * 100}%` }} />
          </div>

          <Staff clef={q.clef} step={q.step} lo={LEVELS[level].lo} hi={LEVELS[level].hi} color={isRight === null ? "#111827" : isRight ? "#16a34a" : "#dc2626"} />

          <div className="h-12 flex items-center justify-center text-center">
            {isRight === true && <p className="font-bold text-green-600">Correct, {noteLabel(note)}</p>}
            {isRight === false && (
              <p className="font-semibold text-red-500 text-sm sm:text-base">
                That&apos;s {noteLabel(note)}, {describeStep(q.step)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 max-w-lg mx-auto">
            {LETTERS.map(l => {
              let cls = "bg-white border-gray-200 text-gray-800 hover:border-blue-400 hover:bg-blue-50";
              if (picked) {
                if (l === note.letter) cls = "bg-green-50 border-green-500 text-green-700";
                else if (l === picked) cls = "bg-red-50 border-red-400 text-red-700";
                else cls = "bg-white border-gray-200 text-gray-300";
              }
              return (
                <button key={l} onClick={() => answer(l)} disabled={!!picked}
                  className={`py-3 sm:py-4 rounded-xl border-2 font-bold text-lg transition-all ${cls}`}>{l}</button>
              );
            })}
          </div>

          {isRight === false && (
            <div className="text-center mt-4">
              <button onClick={next} className="btn btn-primary btn-sm">{count >= ROUND ? "See results" : "Next note"}</button>
              <p className="text-xs text-gray-400 mt-1 hidden sm:block">or press Enter</p>
            </div>
          )}
        </div>
      )}

      {done && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Round complete</h2>
          <p className="text-5xl font-extrabold mb-1" style={{ color: correct / ROUND >= 0.8 ? "#16a34a" : correct / ROUND >= 0.5 ? "#d97706" : "#dc2626" }}>
            {Math.round((correct / ROUND) * 100)}%
          </p>
          <p className="text-gray-500 mb-1">{correct} of {ROUND} notes · best streak {bestStreak} · {seconds}s ({(seconds / ROUND).toFixed(1)}s per note)</p>
          {best !== null && <p className="text-xs text-gray-400 mb-5">Your best on {LEVELS[level].label} ({clefMode}): {best}%</p>}
          <div className="flex justify-center gap-3 flex-wrap">
            <button onClick={start} className="btn btn-primary btn-sm">Play again</button>
            {level !== "hard" && correct / ROUND >= 0.8 && (
              <button onClick={() => { setLevel(level === "easy" ? "medium" : "hard"); toSettings(); }} className="btn btn-outline btn-sm">
                Try {level === "easy" ? "Medium" : "Hard"}
              </button>
            )}
            <button onClick={toSettings} className="btn btn-outline btn-sm">Change settings</button>
          </div>
        </div>
      )}
    </div>
  );
}
