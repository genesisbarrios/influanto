// Music theory helpers for the Music Theory Games: correctly spelled notes,
// scales and chords (D major has F# and C#, F major has Bb), plus staff positions.

export type Letter = "C" | "D" | "E" | "F" | "G" | "A" | "B";
export const LETTERS: Letter[] = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PC: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export type PitchName = { letter: Letter; acc: number }; // acc: -2..2 (flats negative)
export type Note = PitchName & { octave: number };

export const mod12 = (n: number) => ((n % 12) + 12) % 12;
export const pcOf = (p: PitchName) => mod12(LETTER_PC[p.letter] + p.acc);
export const midiOf = (n: Note) => (n.octave + 1) * 12 + LETTER_PC[n.letter] + n.acc;

const ACC_SYMBOL: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "", 1: "♯", 2: "𝄪" };
export const pitchLabel = (p: PitchName) => `${p.letter}${ACC_SYMBOL[p.acc] ?? ""}`;
export const noteLabel = (n: Note) => `${pitchLabel(n)}${n.octave}`;

/** Both common names for a pitch class, e.g. "C♯/D♭" (white keys just "C"). */
const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
export const pcLabel = (pc: number) => (SHARP_NAMES[pc] === FLAT_NAMES[pc] ? SHARP_NAMES[pc] : `${SHARP_NAMES[pc]}/${FLAT_NAMES[pc]}`);
export const isBlackPc = (pc: number) => [1, 3, 6, 8, 10].includes(mod12(pc));

/** Spell the note `semis` semitones and `degree` letter-steps above `root`. */
export function spell(root: PitchName, semis: number, degree: number): PitchName {
  const letter = LETTERS[(LETTERS.indexOf(root.letter) + degree) % 7];
  const target = mod12(pcOf(root) + semis);
  let acc = mod12(target - LETTER_PC[letter]);
  if (acc > 6) acc -= 12;
  return { letter, acc };
}

// [semitones above root, letter-steps above root]
type Tone = readonly [number, number];
export type ScaleDef = { id: string; name: string; tones: readonly Tone[] };
export type ChordDef = { id: string; name: string; symbol: string; tones: readonly Tone[] };

export const SCALES: Record<string, ScaleDef> = {
  major: { id: "major", name: "major", tones: [[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [9, 5], [11, 6]] },
  minor: { id: "minor", name: "natural minor", tones: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [8, 5], [10, 6]] },
  harmonicMinor: { id: "harmonicMinor", name: "harmonic minor", tones: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [8, 5], [11, 6]] },
  majorPent: { id: "majorPent", name: "major pentatonic", tones: [[0, 0], [2, 1], [4, 2], [7, 4], [9, 5]] },
  minorPent: { id: "minorPent", name: "minor pentatonic", tones: [[0, 0], [3, 2], [5, 3], [7, 4], [10, 6]] },
};

export const CHORDS: Record<string, ChordDef> = {
  maj: { id: "maj", name: "major", symbol: "", tones: [[0, 0], [4, 2], [7, 4]] },
  min: { id: "min", name: "minor", symbol: "m", tones: [[0, 0], [3, 2], [7, 4]] },
  dim: { id: "dim", name: "diminished", symbol: "dim", tones: [[0, 0], [3, 2], [6, 4]] },
  aug: { id: "aug", name: "augmented", symbol: "aug", tones: [[0, 0], [4, 2], [8, 4]] },
  sus2: { id: "sus2", name: "sus2", symbol: "sus2", tones: [[0, 0], [2, 1], [7, 4]] },
  sus4: { id: "sus4", name: "sus4", symbol: "sus4", tones: [[0, 0], [5, 3], [7, 4]] },
  maj7: { id: "maj7", name: "major 7", symbol: "maj7", tones: [[0, 0], [4, 2], [7, 4], [11, 6]] },
  min7: { id: "min7", name: "minor 7", symbol: "m7", tones: [[0, 0], [3, 2], [7, 4], [10, 6]] },
  dom7: { id: "dom7", name: "dominant 7", symbol: "7", tones: [[0, 0], [4, 2], [7, 4], [10, 6]] },
  m7b5: { id: "m7b5", name: "half-diminished (m7♭5)", symbol: "m7♭5", tones: [[0, 0], [3, 2], [6, 4], [10, 6]] },
};

/** Roots people actually use: one spelling per pitch class, picked per scale/chord so nothing needs a double sharp/flat. */
const ROOT_CHOICES: PitchName[][] = [
  [{ letter: "C", acc: 0 }],
  [{ letter: "D", acc: -1 }, { letter: "C", acc: 1 }],
  [{ letter: "D", acc: 0 }],
  [{ letter: "E", acc: -1 }, { letter: "D", acc: 1 }],
  [{ letter: "E", acc: 0 }],
  [{ letter: "F", acc: 0 }],
  [{ letter: "F", acc: 1 }, { letter: "G", acc: -1 }],
  [{ letter: "G", acc: 0 }],
  [{ letter: "A", acc: -1 }, { letter: "G", acc: 1 }],
  [{ letter: "A", acc: 0 }],
  [{ letter: "B", acc: -1 }, { letter: "A", acc: 1 }],
  [{ letter: "B", acc: 0 }],
];

export const spellTones = (root: PitchName, tones: readonly Tone[]) => tones.map(([s, d]) => spell(root, s, d));
const accidentals = (ps: PitchName[]) => ps.reduce((n, p) => n + Math.abs(p.acc), 0);

/** Best spelling of a root for these tones: no double accidentals, fewest accidentals overall. */
export function bestRoot(pc: number, tones: readonly Tone[]): PitchName | null {
  let best: PitchName | null = null;
  let bestScore = Infinity;
  for (const r of ROOT_CHOICES[mod12(pc)]) {
    const ps = spellTones(r, tones);
    if (ps.some(p => Math.abs(p.acc) > 1)) continue;
    const score = accidentals(ps);
    if (score < bestScore) { best = r; bestScore = score; }
  }
  return best;
}

export const rand = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ── Staff ─────────────────────────────────────────────────────────────────────
// A "step" counts lines and spaces up from the bottom staff line (0). The five
// lines are steps 0, 2, 4, 6, 8; anything below 0 or above 8 needs ledger lines.

export type Clef = "treble" | "bass";
const diatonic = (letter: Letter, octave: number) => octave * 7 + LETTERS.indexOf(letter);
const BOTTOM_LINE: Record<Clef, number> = { treble: diatonic("E", 4), bass: diatonic("G", 2) };

export function stepToNote(clef: Clef, step: number): Note {
  const d = BOTTOM_LINE[clef] + step;
  return { letter: LETTERS[((d % 7) + 7) % 7], acc: 0, octave: Math.floor(d / 7) };
}
export const noteToStep = (clef: Clef, n: Note) => diatonic(n.letter, n.octave) - BOTTOM_LINE[clef];

/** Number of ledger lines a step needs (0 on the staff). */
export function ledgerCount(step: number) {
  if (step < 0) return Math.floor(-step / 2);
  if (step > 8) return Math.floor((step - 8) / 2);
  return 0;
}
/** Steps of the ledger lines to draw for a note. */
export function ledgerSteps(step: number): number[] {
  const out: number[] = [];
  for (let s = -2; s >= step; s -= 2) out.push(s);
  for (let s = 10; s <= step; s += 2) out.push(s);
  return out;
}

export function describeStep(step: number) {
  const n = ledgerCount(step);
  if (n === 0) {
    if (step < 0) return "in the space just below the staff";
    if (step > 8) return "in the space just above the staff";
    return step % 2 === 0 ? "on a line" : "in a space";
  }
  const where = step < 0 ? "below" : "above";
  const ord = ["", "1st", "2nd", "3rd", "4th", "5th"][n] ?? `${n}th`;
  return step % 2 === 0 ? `on the ${ord} ledger line ${where} the staff` : `${where} the ${ord} ledger line`;
}
