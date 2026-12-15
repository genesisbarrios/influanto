"use client";
import React from "react";
import KeySignatureStaff from "./KeySignatureStaff";
import PianoKeyboard from "./PianoKeyboard";
import CircleWheel, { slotColor, slotInk } from "./CircleWheel";
import { pitchLabel } from "@/libs/musicTheory";
import { majorFromFifths, sigWords, signature, slotOf } from "@/libs/circleOfFifths";

// The illustrated "how the circle of fifths works" explainer under the interactive circle.
// Every picture is drawn live from the same components as the tools.

const Section = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-8">
    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 flex items-center gap-3">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-full text-white text-base shrink-0" style={{ background: slotColor((n * 5) % 12) }}>{n}</span>
      {title}
    </h2>
    <div className="text-gray-700 leading-relaxed space-y-4">{children}</div>
  </section>
);

const Figure = ({ caption, children }: { caption: string; children: React.ReactNode }) => (
  <figure className="rounded-xl bg-slate-50 border border-slate-200 p-4 sm:p-5 my-2">
    {children}
    <figcaption className="text-sm text-gray-500 text-center mt-3">{caption}</figcaption>
  </figure>
);

const Chip = ({ slot, children }: { slot: number; children: React.ReactNode }) => (
  <span className="inline-block px-2.5 py-0.5 rounded-full text-white font-bold text-sm mx-0.5" style={{ background: slotColor(slot) }}>{children}</span>
);

const keyName = (f: number) => pitchLabel(majorFromFifths(f));

function SignatureRow({ fifths }: { fifths: number[] }) {
  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2 flex-wrap">
      {fifths.map((f, i) => (
        <React.Fragment key={f}>
          {i > 0 && <span className="text-2xl font-bold" style={{ color: slotColor(slotOf(f)) }}>{f > 0 ? "→" : "←"}</span>}
          <div className="w-[44%] sm:w-[22%]">
            <KeySignatureStaff accidentals={signature(f)} highlightLast={f !== 0} highlightColor={slotInk(slotOf(f))}
              caption={`${keyName(f)} major · ${sigWords(f)}`} width={190} />
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

const C_MAJOR = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];

export default function CircleOfFifthsGuide() {
  return (
    <div className="space-y-6">
      <div className="text-center mt-4 mb-2">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">How the Circle of Fifths Works</h2>
        <p className="text-gray-500 mt-2">Everything the circle tells you, one picture at a time.</p>
      </div>

      <Section n={1} title="What is the circle of fifths?">
        <p>
          The circle of fifths puts all 12 major keys around a circle like the numbers on a clock, with their relative minor keys on the inside.
          Start at <Chip slot={0}>C</Chip> at the top. Every step <strong>clockwise</strong> moves <strong>up a perfect fifth</strong>, which is
          7 half steps (C to G). Every step <strong>counterclockwise</strong> moves down a fifth (C to F). After 12 steps you land back on C.
        </p>
        <Figure caption="A perfect fifth is 7 half steps: C up to G. Count the keys, black ones included.">
          <PianoKeyboard start={48} octaves={2}
            marks={{ 60: "highlight", 67: "correct" }} labels={{ 60: "C", 67: "G (7)", 61: "1", 62: "2", 63: "3", 64: "4", 65: "5", 66: "6" }} />
        </Figure>
        <p className="flex flex-wrap items-center gap-y-2">
          <span className="mr-1">Going clockwise:</span>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0].map((s, i) => (
            <React.Fragment key={i}>{i > 0 && <span className="text-gray-400 mx-0.5">→</span>}<Chip slot={s}>{keyName(s <= 6 ? s : s - 12)}</Chip></React.Fragment>
          ))}
        </p>
        <p>
          It&apos;s the most useful map in music theory: it tells you how many sharps or flats each key has, which keys sound good next to
          each other, and which chords belong together in a song.
        </p>
      </Section>

      <Section n={2} title="Clockwise, each step adds one sharp">
        <p>
          C major has no sharps or flats (all white keys). Take one step clockwise to <Chip slot={1}>G</Chip> and the key needs one sharp: F♯.
          One more step to <Chip slot={2}>D</Chip> keeps F♯ and adds C♯. Every step to the right keeps the sharps you already have and adds
          exactly one more, all the way to C♯ major with all 7 notes sharp.
        </p>
        <Figure caption="The coloured sharp is the new one each step adds. It's always the 7th note of the new key, a half step below its name.">
          <SignatureRow fifths={[0, 1, 2, 3]} />
        </Figure>
      </Section>

      <Section n={3} title="Counterclockwise, each step adds one flat">
        <p>
          Go the other way from C. One step counterclockwise to <Chip slot={11}>F</Chip> adds one flat, B♭. The next step to{" "}
          <Chip slot={10}>B♭</Chip> keeps B♭ and adds E♭, and so on to C♭ major with 7 flats. Moving left on the circle always means
          <strong> one more flat</strong>; moving right means <strong>one more sharp</strong> (or one less flat).
        </p>
        <Figure caption="The coloured flat is the new one. It's the 4th note of the new key, and the next key to the left is named after it.">
          <SignatureRow fifths={[0, -1, -2, -3]} />
        </Figure>
      </Section>

      <Section n={4} title="The order of sharps and flats never changes">
        <p>
          Sharps are always added in the same order: <strong>F C G D A E B</strong>. A popular way to remember it is
          &ldquo;<em>Father Charles Goes Down And Ends Battle</em>&rdquo;. Flats use the exact reverse, <strong>B E A D G C F</strong>:
          &ldquo;<em>Battle Ends And Down Goes Charles&apos; Father</em>&rdquo;. That&apos;s why a key with 3 sharps always has F♯, C♯ and G♯, and
          never any other three.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Figure caption="All 7 sharps, in order (C♯ major). Each key uses the first few.">
            <KeySignatureStaff accidentals={signature(7)} showLetters width={240} />
            <KeySignatureStaff clef="bass" accidentals={signature(7)} showLetters width={240} />
          </Figure>
          <Figure caption="All 7 flats, in order (C♭ major). The same letters, backwards.">
            <KeySignatureStaff accidentals={signature(-7)} showLetters width={240} />
            <KeySignatureStaff clef="bass" accidentals={signature(-7)} showLetters width={240} />
          </Figure>
        </div>
        <p className="text-sm text-gray-500">
          Bonus: the order of sharps is just the circle read clockwise starting from F (F, C, G, D, A, E, B), and the order of flats is the
          circle read counterclockwise starting from B♭ (B♭, E♭, A♭, D♭, G♭, C♭, F♭).
        </p>
      </Section>

      <Section n={5} title="Find the key from any key signature">
        <p>Two shortcuts read any key signature in a second, no circle needed:</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Figure caption="Sharps: take the last sharp (G♯) and go up a half step: A major.">
            <KeySignatureStaff accidentals={signature(3)} highlightLast highlightColor={slotInk(3)} showLetters width={220} />
            <p className="text-center font-bold mt-2" style={{ color: slotInk(3) }}>Last sharp G♯ → half step up → A major</p>
          </Figure>
          <Figure caption="Flats: the second-to-last flat names the key. Here it's A♭, so A♭ major.">
            <KeySignatureStaff accidentals={signature(-4)} highlightIndex={2} highlightColor={slotInk(8)} showLetters width={220} />
            <p className="text-center font-bold mt-2" style={{ color: slotInk(8) }}>Second-to-last flat A♭ → A♭ major</p>
          </Figure>
        </div>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>One flat</strong> has no second-to-last flat, so just remember it: one flat is <Chip slot={11}>F</Chip> major.</li>
          <li><strong>No sharps or flats</strong> is <Chip slot={0}>C</Chip> major (or A minor).</li>
          <li>For the <strong>minor</strong> key with the same signature, find the major key and go down 3 half steps (A major → F♯ minor).</li>
        </ul>
      </Section>

      <Section n={6} title="Relative minor keys share a key signature">
        <p>
          The inner ring shows each major key&apos;s <strong>relative minor</strong>. They use exactly the same notes and the same key
          signature; the minor scale just starts on the 6th note of the major scale, 3 half steps lower. C major and A minor are both all
          white keys. G major and E minor both have one sharp.
        </p>
        <Figure caption="C major (from C) and A minor (from A) use the same 7 white keys, so they share a key signature.">
          <PianoKeyboard start={48} octaves={2}
            marks={Object.fromEntries(C_MAJOR.map(m => [m, m === 60 ? "correct" : m === 57 ? "highlight" : "selected"])) as Record<number, "correct" | "highlight" | "selected">}
            labels={{ 60: "C", 57: "A" }} />
        </Figure>
        <p>Songs in a minor key often borrow the chords of their relative major, and the other way around, which is why the two sound so close.</p>
      </Section>

      <Section n={7} title="Enharmonic keys at the bottom">
        <p>
          At the bottom of the circle the sharp side and the flat side meet. Some keys can be written two ways that sound the same on a piano
          (enharmonic keys):
        </p>
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-50 border"><Chip slot={5}>B</Chip> 5 sharps = <Chip slot={5}>C♭</Chip> 7 flats</span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-50 border"><Chip slot={6}>F♯</Chip> 6 sharps = <Chip slot={6}>G♭</Chip> 6 flats</span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-50 border"><Chip slot={7}>C♯</Chip> 7 sharps = <Chip slot={7}>D♭</Chip> 5 flats</span>
        </div>
        <p>
          The sharps and flats of the two spellings always add up to 12. Another handy trick: a key and the same letter with a ♭ always add up
          to 7. G has 1 sharp, so G♭ has 6 flats; E has 4 sharps, so E♭ has 3 flats.
        </p>
      </Section>

      <Section n={8} title="Use it to pick chords and write songs">
        <p>
          The chords that belong to a key sit right next to it on the circle. For C major: the key itself (<strong>I</strong>), its neighbours on
          the left (<strong>IV</strong>, F) and right (<strong>V</strong>, G), and the three minor keys just inside them (<strong>ii</strong> Dm,{" "}
          <strong>vi</strong> Am, <strong>iii</strong> Em). That slice of six is where most pop, hip-hop, R&amp;B and rock songs live.
        </p>
        <Figure caption="C major's chord family: I, IV and V on the outside, ii, vi and iii on the inside. Pick any key above to see its family.">
          <CircleWheel selected={{ slot: 0, minor: false, alt: false }} maxWidth={360} />
        </Figure>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>Moving counterclockwise sounds like resolving.</strong> Chords that step left around the circle pull home: Am → Dm → G → C (vi–ii–V–I) is one of the most used progressions ever.</li>
          <li><strong>Neighbour keys share 6 of 7 notes</strong>, so changing key to the next slot (a modulation) sounds smooth. Jumping across the circle sounds dramatic.</li>
          <li><strong>DJs mix in neighbouring keys</strong> for the same reason: tracks next to each other on the circle blend without clashing.</li>
        </ul>
      </Section>
    </div>
  );
}
