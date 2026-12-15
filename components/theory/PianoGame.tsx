"use client";
import React, { useEffect, useMemo, useState } from "react";
import PianoKeyboard, { type KeyMark } from "./PianoKeyboard";
import Icon3D, { type Icon3DName } from "@/components/Icon3D";
import {
  CHORDS, type ChordDef, LETTERS, type Note, type PitchName, SCALES, type ScaleDef, bestRoot, isBlackPc, midiOf, mod12,
  noteLabel, pcLabel, pcOf, pitchLabel, rand, shuffle, spellTones,
} from "@/libs/musicTheory";
import { playMidi, playMidis } from "@/libs/theoryAudio";

type Mode = "find" | "name" | "scale" | "chord" | "chordName";
type Level = "easy" | "medium" | "hard";

const START = 48; // keyboard shows C3..C5, middle C (C4) is marked
const END = START + 24;

const MODES: { id: Mode; icon: Icon3DName; title: string; desc: string; levels: Record<Level, string> }[] = [
  { id: "find", icon: "target", title: "Find the Note", desc: "Tap the key for the note shown", levels: {
    easy: "White keys (C D E F G A B)", medium: "All 12 notes, sharps and flats", hard: "Exact octave around middle C, plus E♯, F♭, B♯, C♭" } },
  { id: "name", icon: "zoom", title: "Name the Key", desc: "A key lights up, you name it", levels: {
    easy: "White keys", medium: "All 12 keys", hard: "Name it with its octave" } },
  { id: "scale", icon: "notebook", title: "Scales", desc: "Tap every note in the scale", levels: {
    easy: "C, G, D, F and B♭ major", medium: "All major and natural minor scales", hard: "Plus harmonic minor and pentatonic scales" } },
  { id: "chord", icon: "puzzle", title: "Build the Chord", desc: "Tap the notes of the chord", levels: {
    easy: "Major and minor triads", medium: "Plus diminished, augmented, sus2, sus4", hard: "Plus 7th chords (maj7, m7, 7, m7♭5)" } },
  { id: "chordName", icon: "headphone", title: "Name the Chord", desc: "See (and hear) a chord, name it", levels: {
    easy: "Major and minor triads", medium: "Plus diminished, augmented, sus2, sus4", hard: "Plus 7th chords" } },
];

const ROUND: Record<Mode, number> = { find: 15, name: 15, scale: 10, chord: 10, chordName: 10 };

const SCALE_SETS: Record<Level, ScaleDef[]> = {
  easy: [SCALES.major],
  medium: [SCALES.major, SCALES.minor],
  hard: [SCALES.major, SCALES.minor, SCALES.harmonicMinor, SCALES.majorPent, SCALES.minorPent],
};
const EASY_SCALE_ROOTS: PitchName[] = [
  { letter: "C", acc: 0 }, { letter: "G", acc: 0 }, { letter: "D", acc: 0 }, { letter: "F", acc: 0 }, { letter: "B", acc: -1 },
];
const CHORD_SETS: Record<Level, ChordDef[]> = {
  easy: [CHORDS.maj, CHORDS.min],
  medium: [CHORDS.maj, CHORDS.min, CHORDS.dim, CHORDS.aug, CHORDS.sus2, CHORDS.sus4],
  hard: [CHORDS.maj, CHORDS.min, CHORDS.dim, CHORDS.aug, CHORDS.sus2, CHORDS.sus4, CHORDS.maj7, CHORDS.min7, CHORDS.dom7, CHORDS.m7b5],
};

const chordTitle = (root: PitchName, c: ChordDef) => `${pitchLabel(root)} ${c.name}`;
const chordSymbol = (root: PitchName, c: ChordDef) => `${pitchLabel(root)}${c.symbol}`;

// ── Questions ─────────────────────────────────────────────────────────────────

type Q =
  | { mode: "find"; note: Note; exactOctave: boolean; prompt: string }
  | { mode: "name"; midi: number; answer: string; choices: string[] }
  | { mode: "scale" | "chord"; root: PitchName; title: string; symbol: string; spelled: PitchName[]; pcs: number[]; rootMidi: number }
  | { mode: "chordName"; midis: number[]; answer: string; choices: string[]; spelled: PitchName[] };

/** All spellings of a pitch class with at most one accidental (plus E♯/F♭/B♯/C♭ when `rare`). */
function spellingsOf(pc: number, rare: boolean): PitchName[] {
  const out: PitchName[] = [];
  for (const letter of LETTERS) for (const acc of [-1, 0, 1]) {
    const p = { letter, acc };
    if (pcOf(p) !== pc) continue;
    const isRare = (letter === "E" && acc === 1) || (letter === "F" && acc === -1) || (letter === "B" && acc === 1) || (letter === "C" && acc === -1);
    if (isRare && !rare) continue;
    out.push(p);
  }
  return out;
}

/** Lowest midi of `pc` inside the keyboard, at or above `from`. */
const placePc = (pc: number, from = START) => from + mod12(pc - from);

function makeQuestion(mode: Mode, level: Level): Q {
  if (mode === "find") {
    if (level === "hard") {
      // Exact octave: any key on the keyboard, sometimes spelled the rare way
      const midi = START + Math.floor(Math.random() * 25);
      const rareOnes = spellingsOf(mod12(midi), true).filter(p => spellingsOf(mod12(midi), false).every(q => q.letter !== p.letter));
      const p = rareOnes.length && Math.random() < 0.25 ? rand(rareOnes) : rand(spellingsOf(mod12(midi), false));
      // The octave number belongs to the letter: B♯3 is the same key as C4, C♭4 the same as B3
      const octave = (midi - midiOf({ ...p, octave: -1 })) / 12 - 1;
      const note: Note = { ...p, octave };
      return { mode, note, exactOctave: true, prompt: noteLabel(note) };
    }
    const pc = level === "easy" ? rand([0, 2, 4, 5, 7, 9, 11]) : Math.floor(Math.random() * 12);
    const p = rand(spellingsOf(pc, false));
    return { mode, note: { ...p, octave: 4 }, exactOctave: false, prompt: pitchLabel(p) };
  }

  if (mode === "name") {
    const pool = Array.from({ length: 25 }, (_, i) => START + i).filter(m => level !== "easy" || !isBlackPc(m));
    const midi = rand(pool);
    if (level === "hard") {
      const answer = `${pcLabel(mod12(midi))} ${Math.floor(midi / 12) - 1}`;
      const wrong = new Set<string>();
      const near = [midi + 12, midi - 12, midi + 1, midi - 1, midi + 2, midi - 2, midi + 13, midi - 11].filter(m => m >= START && m <= END);
      for (const m of shuffle(near)) { if (wrong.size >= 3) break; wrong.add(`${pcLabel(mod12(m))} ${Math.floor(m / 12) - 1}`); }
      return { mode, midi, answer, choices: shuffle([answer, ...wrong]) };
    }
    const answer = pcLabel(mod12(midi));
    const choices = level === "easy" ? ["C", "D", "E", "F", "G", "A", "B"] : Array.from({ length: 12 }, (_, i) => pcLabel(i));
    return { mode, midi, answer, choices };
  }

  if (mode === "scale") {
    const def = rand(SCALE_SETS[level]);
    let root: PitchName | null = level === "easy" ? rand(EASY_SCALE_ROOTS) : null;
    while (!root) root = bestRoot(Math.floor(Math.random() * 12), def.tones);
    const spelled = spellTones(root, def.tones);
    return { mode, root, title: `${pitchLabel(root)} ${def.name}`, symbol: "", spelled, pcs: spelled.map(pcOf), rootMidi: placePc(pcOf(root)) };
  }

  // chord / chordName
  const def = rand(CHORD_SETS[level]);
  let root: PitchName | null = null;
  while (!root) root = bestRoot(Math.floor(Math.random() * 12), def.tones);
  const spelled = spellTones(root, def.tones);
  if (mode === "chord") {
    return { mode, root, title: chordTitle(root, def), symbol: chordSymbol(root, def), spelled, pcs: spelled.map(pcOf), rootMidi: placePc(pcOf(root)) };
  }
  // Name the chord: root position, rooted in the lower octave
  const rootMidi = placePc(pcOf(root));
  const midis = def.tones.map(([s]) => rootMidi + s);
  const answer = chordTitle(root, def);
  const others = new Set<string>();
  const pool = shuffle([
    ...CHORD_SETS[level].filter(c => c.id !== def.id).map(c => chordTitle(root!, c)), // same root, other qualities
    ...shuffle(Array.from({ length: 12 }, (_, i) => i).filter(i => i !== pcOf(root!)))
      .map(pc => bestRoot(pc, def.tones)).filter((r): r is PitchName => !!r).slice(0, 3).map(r => chordTitle(r, def)), // other roots
  ]);
  for (const c of pool) { if (others.size >= 3) break; if (c !== answer) others.add(c); }
  return { mode, midis, answer, choices: shuffle([answer, ...others]), spelled };
}

const bestKey = (m: Mode, l: Level) => `influanto.theory.piano.${m}.${l}`;

// ── Component ─────────────────────────────────────────────────────────────────

export default function PianoGame({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [level, setLevel] = useState<Level>("easy");
  const [q, setQ] = useState<Q | null>(null);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [result, setResult] = useState<null | boolean>(null); // answer to the current question
  const [tapped, setTapped] = useState<number | null>(null); // find mode
  const [picked, setPicked] = useState<string | null>(null); // name modes
  const [selected, setSelected] = useState<number[]>([]); // scale/chord modes (midis)
  const [done, setDone] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [showNames, setShowNames] = useState(false);

  const total = mode ? ROUND[mode] : 0;

  useEffect(() => {
    if (!mode) return;
    const v = window.localStorage.getItem(bestKey(mode, level));
    setBest(v ? Number(v) : null);
  }, [mode, level]);

  const newQuestion = (m: Mode, l: Level) => {
    setQ(makeQuestion(m, l));
    setResult(null);
    setTapped(null);
    setPicked(null);
    setSelected([]);
  };

  const begin = (m: Mode) => {
    setMode(m);
    setCount(0);
    setCorrect(0);
    setStreak(0);
    setDone(false);
    newQuestion(m, level);
  };

  const finishOrNext = () => {
    if (!mode) return;
    if (count >= total) {
      setDone(true);
      const pct = Math.round((correct / total) * 100);
      if (best === null || pct > best) { window.localStorage.setItem(bestKey(mode, level), String(pct)); setBest(pct); }
      return;
    }
    newQuestion(mode, level);
  };

  const score = (ok: boolean) => {
    setResult(ok);
    setCount(c => c + 1);
    if (ok) { setCorrect(c => c + 1); setStreak(s => s + 1); } else setStreak(0);
  };

  // Play the highlighted key / chord when a question appears
  useEffect(() => {
    if (!q) return;
    if (q.mode === "name") playMidi(q.midi);
    if (q.mode === "chordName") playMidis(q.midis);
  }, [q]);

  const onKey = (midi: number) => {
    if (!q || result !== null) return;
    playMidi(midi);
    if (q.mode === "find") {
      setTapped(midi);
      const ok = q.exactOctave ? midi === midiOf(q.note) : mod12(midi) === pcOf(q.note);
      score(ok);
    } else if (q.mode === "scale" || q.mode === "chord") {
      setSelected(s => (s.includes(midi) ? s.filter(x => x !== midi) : [...s, midi]));
    }
  };

  const check = () => {
    if (!q || (q.mode !== "scale" && q.mode !== "chord")) return;
    const chosen = new Set(selected.map(mod12));
    const want = new Set(q.pcs);
    const ok = chosen.size === want.size && [...want].every(pc => chosen.has(pc));
    score(ok);
    // Play the answer: scale up to the octave, chord all together
    const midis = q.pcs.map(pc => placePc(pc, q.rootMidi));
    if (q.mode === "scale") playMidis([...midis, q.rootMidi + 12], { arpeggio: true });
    else playMidis(midis);
  };

  const pickName = (choice: string) => {
    if (!q || result !== null || (q.mode !== "name" && q.mode !== "chordName")) return;
    setPicked(choice);
    score(choice === q.answer);
  };

  // Key colors and labels for the current state
  const { marks, labels } = useMemo(() => {
    const marks: Record<number, KeyMark> = {};
    const labels: Record<number, string> = {};
    if (!q) return { marks, labels };
    const nameAll = () => { for (let m = START; m <= END; m++) labels[m] = pcLabel(mod12(m)).split("/")[0]; };
    if (showNames && result === null && q.mode !== "name" && q.mode !== "find") nameAll();
    if (q.mode === "find" && tapped !== null) {
      const target = q.exactOctave ? [midiOf(q.note)] : Array.from({ length: 25 }, (_, i) => START + i).filter(m => mod12(m) === pcOf(q.note));
      target.forEach(m => { marks[m] = "correct"; labels[m] = pitchLabel(q.note); });
      if (!target.includes(tapped)) { marks[tapped] = "wrong"; labels[tapped] = pcLabel(mod12(tapped)).split("/")[0]; }
    }
    if (q.mode === "name") {
      marks[q.midi] = result === null ? "highlight" : result ? "correct" : "missed";
      if (result !== null) labels[q.midi] = pcLabel(mod12(q.midi)).split("/")[0];
    }
    if (q.mode === "chordName") {
      q.midis.forEach((m, i) => { marks[m] = "highlight"; if (result !== null) labels[m] = pitchLabel(q.spelled[i]); });
    }
    if (q.mode === "scale" || q.mode === "chord") {
      if (result === null) selected.forEach(m => { marks[m] = "selected"; });
      else {
        selected.forEach(m => { marks[m] = q.pcs.includes(mod12(m)) ? "correct" : "wrong"; });
        q.pcs.forEach((pc, i) => {
          const already = selected.find(m => mod12(m) === pc);
          const m = already ?? placePc(pc, q.rootMidi);
          if (!already) marks[m] = "missed";
          labels[m] = pitchLabel(q.spelled[i]);
        });
      }
    }
    return { marks, labels };
  }, [q, tapped, result, selected, showNames]);

  const pill = (active: boolean) =>
    `px-4 py-1.5 rounded-full text-sm font-semibold border-2 transition-all cursor-pointer ${active ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 bg-white text-gray-600 hover:border-gray-400"}`;

  const modeInfo = MODES.find(m => m.id === mode);

  // ── Menu ──
  if (!mode) {
    return (
      <div>
        <button onClick={onBack} className="mb-6 text-sm text-gray-500 hover:text-gray-800">← Back to games</button>
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-1 text-center">Piano</h2>
          <p className="text-gray-500 text-sm mb-5 text-center">Learn the keys, then build scales and chords on them.</p>
          <div className="flex justify-center gap-2 mb-6 flex-wrap">
            {(["easy", "medium", "hard"] as Level[]).map(l => (
              <button key={l} onClick={() => setLevel(l)} className={pill(level === l)}>{l[0].toUpperCase() + l.slice(1)}</button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MODES.map(m => (
              <button key={m.id} onClick={() => begin(m.id)}
                className="p-5 rounded-xl border-2 border-gray-200 bg-white hover:border-blue-500 hover:shadow-md transition-all text-left cursor-pointer">
                <div className="mb-2"><Icon3D name={m.icon} size={56} /></div>
                <div className="font-bold text-gray-900">{m.title}</div>
                <div className="text-sm text-gray-500">{m.desc}</div>
                <div className="text-xs text-blue-600 mt-1">{m.levels[level]}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Results ──
  if (done) {
    const pct = Math.round((correct / total) * 100);
    return (
      <div>
        <button onClick={() => setMode(null)} className="mb-6 text-sm text-gray-500 hover:text-gray-800">← Piano games</button>
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{modeInfo?.title} complete</h2>
          <p className="text-5xl font-extrabold mb-1" style={{ color: pct >= 80 ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626" }}>{pct}%</p>
          <p className="text-gray-500 mb-1">{correct} of {total} right</p>
          {best !== null && <p className="text-xs text-gray-400 mb-5">Your best on {level}: {best}%</p>}
          <div className="flex justify-center gap-3 flex-wrap">
            <button onClick={() => begin(mode)} className="btn btn-primary btn-sm">Play again</button>
            {level !== "hard" && pct >= 80 && (
              <button onClick={() => { const l = level === "easy" ? "medium" : "hard"; setLevel(l); setMode(mode); setCount(0); setCorrect(0); setStreak(0); setDone(false); newQuestion(mode, l); }}
                className="btn btn-outline btn-sm">Try {level === "easy" ? "Medium" : "Hard"}</button>
            )}
            <button onClick={() => setMode(null)} className="btn btn-outline btn-sm">Other piano games</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Playing ──
  const shownCount = Math.min(count + (result === null ? 1 : 0), total);
  return (
    <div>
      <button onClick={() => setMode(null)} className="mb-6 text-sm text-gray-500 hover:text-gray-800">← Piano games</button>
      <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
        <div className="flex justify-between items-center mb-2 text-sm">
          <span className="font-semibold text-gray-700">{modeInfo?.title} · {level[0].toUpperCase() + level.slice(1)}</span>
          <span className="text-gray-500">
            {shownCount}/{total} · <span className="text-green-600 font-semibold">{correct} right</span>
            {streak >= 3 && <span className="ml-2 text-orange-500 font-semibold">🔥 {streak}</span>}
          </span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5 mb-5 overflow-hidden">
          <div className="h-1.5 bg-blue-500 transition-all" style={{ width: `${(count / total) * 100}%` }} />
        </div>

        {/* Prompt */}
        {q && (
          <div className="text-center mb-4 min-h-[64px]">
            {q.mode === "find" && (
              <>
                <p className="text-gray-500 text-sm">Tap {q.exactOctave ? "exactly this key (middle C is C4)" : "any key that plays"}</p>
                <p className="text-4xl font-extrabold text-gray-900">{q.prompt}</p>
              </>
            )}
            {q.mode === "name" && <p className="text-gray-500">What note is the purple key?</p>}
            {(q.mode === "scale" || q.mode === "chord") && (
              <>
                <p className="text-gray-500 text-sm">Tap every note {q.mode === "scale" ? "in the scale (any octave), then Check" : "of the chord (any octave), then Check"}</p>
                <p className="text-3xl font-extrabold text-gray-900">{q.title}</p>
              </>
            )}
            {q.mode === "chordName" && (
              <>
                <p className="text-gray-500">What chord is this?</p>
                <button onClick={() => playMidis(q.midis)} className="btn btn-ghost btn-xs mt-1">▶ Hear it again</button>
              </>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <PianoKeyboard start={START} octaves={2} marks={marks} labels={labels} onKey={onKey}
            disabled={result !== null || q?.mode === "name" || q?.mode === "chordName"} />
        </div>

        {(q?.mode === "scale" || q?.mode === "chord") && result === null && (
          <div className="flex justify-center items-center gap-3 mt-4 flex-wrap">
            <button onClick={check} disabled={selected.length === 0} className="btn btn-primary btn-sm">Check</button>
            <button onClick={() => setSelected([])} disabled={selected.length === 0} className="btn btn-ghost btn-sm">Clear</button>
            <label className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer">
              <input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={showNames} onChange={e => setShowNames(e.target.checked)} />
              Show key names
            </label>
          </div>
        )}

        {(q?.mode === "name" || q?.mode === "chordName") && (
          <div className={`grid gap-2 mt-5 max-w-2xl mx-auto ${q.choices.length > 7 ? "grid-cols-3 sm:grid-cols-4" : q.choices.length === 7 ? "grid-cols-7" : "grid-cols-2"}`}>
            {q.choices.map(c => {
              let cls = "bg-white border-gray-200 text-gray-800 hover:border-blue-400 hover:bg-blue-50";
              if (result !== null) {
                if (c === q.answer) cls = "bg-green-50 border-green-500 text-green-700";
                else if (c === picked) cls = "bg-red-50 border-red-400 text-red-700";
                else cls = "bg-white border-gray-200 text-gray-300";
              }
              return (
                <button key={c} onClick={() => pickName(c)} disabled={result !== null}
                  className={`py-3 px-2 rounded-xl border-2 font-semibold text-sm sm:text-base transition-all ${cls}`}>{c}</button>
              );
            })}
          </div>
        )}

        {/* Feedback */}
        {q && result !== null && (
          <div className="text-center mt-5">
            <p className={`font-bold ${result ? "text-green-600" : "text-red-500"}`}>
              {result ? "Correct!" : "Not quite."}
              {q.mode === "find" && !result && ` Green is ${q.prompt}.`}
              {q.mode === "name" && !result && ` It's ${q.answer}.`}
              {q.mode === "chordName" && !result && ` It's ${q.answer}.`}
            </p>
            {(q.mode === "scale" || q.mode === "chord" || q.mode === "chordName") && (
              <p className="text-gray-600 text-sm mt-1">
                {"title" in q ? q.title : q.answer}{"symbol" in q && q.symbol ? ` (${q.symbol})` : ""}: {q.spelled.map(pitchLabel).join(" – ")}
              </p>
            )}
            {(q.mode === "scale" || q.mode === "chord") && !result && (
              <p className="text-xs text-gray-400 mt-1">Yellow keys were missing, red keys aren&apos;t in it.</p>
            )}
            <button onClick={finishOrNext} className="btn btn-primary btn-sm mt-3">{count >= total ? "See results" : "Next"}</button>
          </div>
        )}
      </div>
    </div>
  );
}
