// Tiny piano-ish voice for the Music Theory Games (Web Audio, no samples).

let ctx: AudioContext | null = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export function playMidi(midi: number, { delay = 0, dur = 1.1, vol = 0.22 } = {}) {
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  out.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.25);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(c.destination);
  // Fundamental + a quieter octave partial for a soft, piano-like tone
  ([[1, "triangle", 1], [2, "sine", 0.25]] as const).forEach(([mult, type, level]) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq(midi) * mult;
    g.gain.value = level;
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}

/** Play notes together (chord) or one after another (arpeggio/scale). */
export function playMidis(midis: number[], { arpeggio = false, gap = 0.18 } = {}) {
  midis.forEach((m, i) => playMidi(m, { delay: arpeggio ? i * gap : 0, vol: arpeggio ? 0.22 : 0.16 }));
}
