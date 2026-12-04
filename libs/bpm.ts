// Tempo estimation for uploaded audio.
//
// 1. Mix to mono and downsample to ~11 kHz (beats live in the low/mid range; 4x less work).
// 2. Onset strength = spectral flux on log-compressed magnitudes, so quiet and loud sections
//    count equally and kick/snare/hat attacks stand out rather than overall loudness.
// 3. Remove the local average and autocorrelate (normalized per lag, so short lags aren't favored).
// 4. Score each candidate period with its multiples (a real beat repeats at 2x and 4x the period)
//    and a gentle preference for common tempos, which resolves most half/double-time confusion.
// 5. Refine the winning lag with parabolic interpolation, giving sub-frame (≈0.1 BPM) precision
//    instead of whole-frame steps (which were ~3 BPM apart around 120 BPM).

const TARGET_RATE = 11025;
const FRAME = 512;
const HOP = 128;
const MIN_BPM = 60;
const MAX_BPM = 200;
const MAX_SECONDS = 120; // analyze up to two minutes from the middle of the track

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/** Mono, downsampled (box filter) to roughly TARGET_RATE, trimmed to the middle MAX_SECONDS. */
function prepare(channels: Float32Array[], sampleRate: number): { x: Float32Array; rate: number } {
  const factor = Math.max(1, Math.round(sampleRate / TARGET_RATE));
  const rate = sampleRate / factor;
  const total = channels[0].length;
  const keep = Math.min(total, Math.floor(MAX_SECONDS * sampleRate));
  const start = Math.floor((total - keep) / 2);
  const n = Math.floor(keep / factor);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    const base = start + i * factor;
    for (let c = 0; c < channels.length; c++) for (let k = 0; k < factor; k++) s += channels[c][base + k] ?? 0;
    x[i] = s / (factor * channels.length);
  }
  return { x, rate };
}

/** Spectral-flux onset envelope (one value per hop). */
function onsetEnvelope(x: Float32Array): Float64Array {
  const frames = Math.max(0, Math.floor((x.length - FRAME) / HOP) + 1);
  const win = new Float64Array(FRAME);
  for (let i = 0; i < FRAME; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FRAME);
  const bins = FRAME / 2;
  let prev = new Float64Array(bins);
  const env = new Float64Array(frames);
  const re = new Float64Array(FRAME), im = new Float64Array(FRAME);
  for (let f = 0; f < frames; f++) {
    const off = f * HOP;
    for (let i = 0; i < FRAME; i++) { re[i] = x[off + i] * win[i]; im[i] = 0; }
    fft(re, im);
    const mag = new Float64Array(bins);
    let flux = 0;
    for (let k = 1; k < bins; k++) {
      mag[k] = Math.log1p(100 * Math.hypot(re[k], im[k]));
      const d = mag[k] - prev[k];
      if (d > 0) flux += d;
    }
    env[f] = flux;
    prev = mag;
  }
  return env;
}

/** Subtract a moving average (~0.4 s) and half-wave rectify, so only onsets above the local level remain. */
function highpass(env: Float64Array, envRate: number): Float64Array {
  const w = Math.max(1, Math.round(0.4 * envRate));
  const out = new Float64Array(env.length);
  let sum = 0;
  for (let i = 0; i < env.length; i++) {
    sum += env[i];
    if (i >= w) sum -= env[i - w];
    const mean = sum / Math.min(i + 1, w);
    out[i] = Math.max(0, env[i] - mean);
  }
  return out;
}

export type TempoOptions = { center?: number; sigma?: number; w2?: number; w4?: number; wHalf?: number };

export function detectBPM(channels: Float32Array[], sampleRate: number, opts: TempoOptions = {}): number {
  const { center = 120, sigma = 0.5, w2 = 0.5, w4 = 0, wHalf = 0.5 } = opts;
  if (!channels.length || channels[0].length < sampleRate * 4) return 0; // need a few seconds
  const { x, rate } = prepare(channels, sampleRate);
  const envRate = rate / HOP;
  const onset = highpass(onsetEnvelope(x), envRate);
  const n = onset.length;

  const minLag = Math.floor((60 * envRate) / MAX_BPM);
  const maxLag = Math.ceil((60 * envRate) / MIN_BPM);
  const acMax = Math.min(n - 1, maxLag * 4 + 2);
  const ac = new Float64Array(acMax + 1);
  for (let lag = 1; lag <= acMax; lag++) {
    let s = 0;
    for (let i = lag; i < n; i++) s += onset[i] * onset[i - lag];
    ac[lag] = s / (n - lag);
  }

  const acAt = (l: number) => {
    const i = Math.floor(l), t = l - i;
    return i + 1 <= acMax ? ac[i] * (1 - t) + ac[i + 1] * t : 0;
  };

  let bestLag = -1, best = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    const bpm = (60 * envRate) / lag;
    // A true beat period also lines up at 2x and 4x; a gentle log-normal prior around 120 BPM
    // breaks the remaining half/double ties.
    const comb = ac[lag] + w2 * acAt(lag * 2) + w4 * acAt(lag * 4) + wHalf * acAt(lag / 2);
    const prior = Math.exp(-0.5 * (Math.log2(bpm / center) / sigma) ** 2);
    const score = comb * prior;
    if (score > best) { best = score; bestLag = lag; }
  }
  if (bestLag <= 0) return 0;

  // Sub-frame refinement: parabola through the autocorrelation peak.
  let lag = bestLag;
  if (bestLag > 1 && bestLag < acMax) {
    const a = ac[bestLag - 1], b = ac[bestLag], c = ac[bestLag + 1];
    const denom = a - 2 * b + c;
    if (denom < 0) lag = bestLag + Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom));
  }
  // Use the 4x period too when it's clearly present: averaging over a longer span sharpens the estimate.
  const l4 = lag * 4;
  if (Math.round(l4) + 1 < acMax) {
    const i = Math.round(l4);
    const a = ac[i - 1], b = ac[i], c = ac[i + 1];
    const denom = a - 2 * b + c;
    if (b > 0 && denom < 0 && b >= a && b >= c) lag = (i + Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom))) / 4;
  }

  const bpm = (60 * envRate) / lag;
  return Math.round(bpm * 10) / 10;
}
