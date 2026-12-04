// Built-in Synthfluanto presets, available to everyone (signed in or not).
// Each one is a full settings object in the same shape getCurrentSettings() saves.

const BASE = {
  synthType: "Synth", oscType: "sine",
  attack: 0.01, decay: 0.4, sustain: 0.5, release: 1, glide: 0, gain: 0.9,
  lowpass: 20000, hipass: 20, filterRolloff: -24,
  reverb: 0.2, feedbackDelay: 0, feedbackDelayTime: 0.25, feedbackDelayFeedback: 0.3,
  pingPong: 0, pingPongDelayTime: 0.25, pingPongFeedback: 0.3,
  distortion: 0, chorusWet: 0.5, chorusFreq: 1.5, chorusDepth: 0.5, tremolo: 0, tremoloFreq: 5,
};

export const DEFAULT_PRESETS: { name: string; settings: typeof BASE }[] = [
  { name: "Init", settings: { ...BASE } },
  { name: "Warm Pad", settings: { ...BASE, oscType: "sawtooth", attack: 0.8, decay: 1, sustain: 0.8, release: 3, gain: 0.8, lowpass: 1800, reverb: 0.5, chorusWet: 0.6, chorusDepth: 0.7 } },
  { name: "Pluck", settings: { ...BASE, oscType: "triangle", attack: 0.005, decay: 0.25, sustain: 0, release: 0.4, lowpass: 6000, reverb: 0.25, chorusWet: 0.2, feedbackDelay: 0.2 } },
  { name: "Fat Bass", settings: { ...BASE, synthType: "MonoSynth", oscType: "sawtooth", attack: 0.01, decay: 0.3, sustain: 0.6, release: 0.2, lowpass: 900, reverb: 0, chorusWet: 0, distortion: 0.15 } },
  { name: "FM Bell", settings: { ...BASE, synthType: "FMSynth", attack: 0.001, decay: 1.2, sustain: 0, release: 2, gain: 0.8, reverb: 0.4, chorusWet: 0.2, pingPong: 0.25, pingPongDelayTime: 0.375 } },
  { name: "Chiptune Lead", settings: { ...BASE, oscType: "square", attack: 0.001, decay: 0.1, sustain: 0.7, release: 0.1, gain: 0.6, lowpass: 8000, reverb: 0.1, chorusWet: 0 } },
  { name: "Supersaw Lead", settings: { ...BASE, oscType: "sawtooth", attack: 0.01, decay: 0.2, sustain: 0.8, release: 0.5, gain: 0.7, lowpass: 9000, reverb: 0.3, chorusWet: 0.8, chorusDepth: 0.8, chorusFreq: 2.5, feedbackDelay: 0.25 } },
  { name: "AM Organ", settings: { ...BASE, synthType: "AMSynth", attack: 0.02, decay: 0.1, sustain: 1, release: 0.3, reverb: 0.25, chorusWet: 0.3, tremolo: 0.4, tremoloFreq: 6 } },
  { name: "Dirty Saw", settings: { ...BASE, oscType: "sawtooth", attack: 0.005, decay: 0.3, sustain: 0.6, release: 0.3, gain: 0.6, lowpass: 3000, distortion: 0.5, reverb: 0.15, chorusWet: 0.3 } },
  { name: "Glide Lead", settings: { ...BASE, synthType: "MonoSynth", oscType: "square", attack: 0.01, decay: 0.2, sustain: 0.7, release: 0.4, glide: 0.08, gain: 0.7, lowpass: 5000, reverb: 0.25, chorusWet: 0.3, feedbackDelay: 0.2 } },
];
