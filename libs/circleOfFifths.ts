// Circle of fifths data, derived from the spelling helpers so every key, scale,
// chord and key signature is spelled correctly.
import { type Clef, type Letter, type PitchName, SCALES, mod12, pcOf, pitchLabel, spell, spellTones } from "@/libs/musicTheory";

const C: PitchName = { letter: "C", acc: 0 };

/** Major key `fifths` steps clockwise from C (negative = counterclockwise). F# = 6, Gb = -6, C# = 7, Cb = -7. */
export const majorFromFifths = (f: number): PitchName => spell(C, mod12(7 * f), (((4 * f) % 7) + 7) % 7);
export const relativeMinor = (major: PitchName): PitchName => spell(major, 9, 5);

export const SHARP_ORDER: Letter[] = ["F", "C", "G", "D", "A", "E", "B"];
export const FLAT_ORDER: Letter[] = ["B", "E", "A", "D", "G", "C", "F"];

/** Accidentals in a key signature, in the order they're written. */
export const signature = (f: number): PitchName[] =>
  f >= 0 ? SHARP_ORDER.slice(0, f).map(letter => ({ letter, acc: 1 })) : FLAT_ORDER.slice(0, -f).map(letter => ({ letter, acc: -1 }));

/** Staff step (0 = bottom line) of each accidental in a treble-clef key signature; bass is two steps lower. */
const TREBLE_SHARP_STEPS: Record<Letter, number> = { F: 8, C: 5, G: 9, D: 6, A: 3, E: 7, B: 4 };
const TREBLE_FLAT_STEPS: Record<Letter, number> = { B: 4, E: 7, A: 3, D: 6, G: 2, C: 5, F: 1 };
export const signatureStep = (p: PitchName, clef: Clef) =>
  (p.acc > 0 ? TREBLE_SHARP_STEPS : TREBLE_FLAT_STEPS)[p.letter] - (clef === "bass" ? 2 : 0);

export type Slot = {
  index: number; // 0..11 clockwise from C at the top
  fifths: number; // default spelling
  alt?: number; // enharmonic spelling at the bottom of the circle
};
export const SLOTS: Slot[] = Array.from({ length: 12 }, (_, i) => {
  if (i === 5) return { index: i, fifths: 5, alt: -7 }; // B / C♭
  if (i === 6) return { index: i, fifths: 6, alt: -6 }; // F♯ / G♭
  if (i === 7) return { index: i, fifths: -5, alt: 7 }; // D♭ / C♯
  return { index: i, fifths: i <= 6 ? i : i - 12 };
});
export const slotOf = (f: number) => ((f % 12) + 12) % 12;

export const sigLabel = (f: number) => (f === 0 ? "0" : f > 0 ? `${f}♯` : `${-f}♭`);
export const sigWords = (f: number) =>
  f === 0 ? "no sharps or flats" : `${Math.abs(f)} ${f > 0 ? "sharp" : "flat"}${Math.abs(f) > 1 ? "s" : ""}`;

// Chords built on each scale degree
const MAJOR_QUALITIES = [
  { numeral: "I", suffix: "" }, { numeral: "ii", suffix: "m" }, { numeral: "iii", suffix: "m" }, { numeral: "IV", suffix: "" },
  { numeral: "V", suffix: "" }, { numeral: "vi", suffix: "m" }, { numeral: "vii°", suffix: "dim" },
];
const MINOR_QUALITIES = [
  { numeral: "i", suffix: "m" }, { numeral: "ii°", suffix: "dim" }, { numeral: "III", suffix: "" }, { numeral: "iv", suffix: "m" },
  { numeral: "v", suffix: "m" }, { numeral: "VI", suffix: "" }, { numeral: "VII", suffix: "" },
];
const TRIAD_SEMIS: Record<string, [number, number]> = { "": [4, 7], m: [3, 7], dim: [3, 6] };

export type DiatonicChord = { numeral: string; name: string; notes: PitchName[] };

export function keyInfo(f: number, minor: boolean) {
  const major = majorFromFifths(f);
  const tonic = minor ? relativeMinor(major) : major;
  const scale = spellTones(tonic, (minor ? SCALES.minor : SCALES.major).tones);
  const qualities = minor ? MINOR_QUALITIES : MAJOR_QUALITIES;
  const chords: DiatonicChord[] = scale.map((root, i) => {
    const q = qualities[i];
    const [third, fifth] = TRIAD_SEMIS[q.suffix];
    return { numeral: q.numeral, name: `${pitchLabel(root)}${q.suffix}`, notes: [root, spell(root, third, 2), spell(root, fifth, 4)] };
  });
  return {
    major, tonic, minor,
    name: `${pitchLabel(tonic)} ${minor ? "minor" : "major"}`,
    relative: minor ? `${pitchLabel(major)} major` : `${pitchLabel(relativeMinor(major))} minor`,
    signature: signature(f),
    scale, chords,
  };
}

/** Midi numbers for notes going up from the tonic (tonic in octave 4, or 3 for low tonics). */
export function ascendingMidis(notes: PitchName[], startOctave = 4) {
  const out: number[] = [];
  let prev = -Infinity;
  for (const p of notes) {
    let m = (startOctave + 1) * 12 + pcOf(p);
    while (m <= prev) m += 12;
    out.push(m);
    prev = m;
  }
  return out;
}
