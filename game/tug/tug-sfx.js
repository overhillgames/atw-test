// Line Tower Wars runtime, tug mode: the battle screen's sound kit (plan .plans/ltw-battle-feel-pass.md step 1). Classic
// script sharing the one global scope: index.html loads it after tug/tug-pixi.js and before tug/tug-feel.js and
// tug/tug-mode.js.
//
// Every sound is a recipe in TUG_SFX, played live with WebAudio like the existing sounds in 15-audio.js; there are no audio
// files. The kit serves the menus too (plan .plans/ltw-feel-tuning-menus.md step 1): the `ui*` ids at the end of the table are
// played by game/09a-menu-feel.js. The voicing is wood, paper and dull metal: triangle tones through a lowpass, filtered noise,
// and minor steps on the ladders. It uses ensureAudioContext() (null before the first user gesture) and connectSfxOutput(node) from 15-audio.js, so the
// SFX volume setting applies. Nothing here touches the audio context, window or document at load time, only inside tugSfx().
//
// A recipe is { minGap, ladder, voices }:
//   minGap  seconds between two plays of the id, measured on the audio context's clock (default 0.03).
//   ladder  semitone offsets, picked by opts.step (clamped to the last entry; absent = no ladder) and applied to every
//           tone's f0 and f1 as x 2^(semis / 12). Noise voices ignore it.
//   voices  plain data objects of two kinds:
//     tone   { v: "tone", wave, f0, f1, glide, a, d, g, at, lp }: an oscillator of `wave` at f0 Hz, gliding exponentially to
//            f1 over `glide` seconds when f1 is given; gain 0.0001 -> g over a (default 0.003), then -> 0.0001 over d; starts
//            `at` seconds after the call (default 0); through a lowpass at `lp` Hz when given.
//     noise  { v: "noise", d, g, at, type, f0, f1, q }: white noise (one shared 1-second buffer per audio context, filled
//            from this file's own seeded generator) through a biquad of `type` at f0 Hz, sweeping exponentially to f1 over
//            d when given, q default 1; gain 0.0001 -> g over 0.003, then -> 0.0001 over d.
//
// Public surface (the contract tug-feel.js and tug-mode.js code against):
//   const TUG_SFX             the recipe table below.
//   const TUG_SFX_GAIN        multiplies every recipe.
//   tugSfx(id, opts)          plays recipe `id`. opts.step (integer >= 0) picks the ladder entry; opts.gain (default 1)
//                             multiplies the recipe. Unknown id, no audio context, or a call inside the recipe's minGap:
//                             silent return. Never throws.
//
// No unseeded randomness anywhere (the test harness seeds and counts the global generator): the noise buffer comes from this file's mulberry32 with a
// fixed seed. Helper names start with tugSfx so they cannot collide with other files' globals.

// -------------------------------------------------------------------------------------------------
// Constants
// -------------------------------------------------------------------------------------------------

const TUG_SFX_GAIN = 1; // multiplies every recipe: the one master knob for the kit. It was 0.5 for a few hours on 2026-11-09 and Baz could not hear the small sounds; the big hits are tamed in their own recipes instead
const TUG_SFX_FLOOR = 0.0001; // exponential ramps cannot target 0
const TUG_SFX_NOISE_SEED = 0x7a6b5c4d; // fixed seed for the shared noise buffer

// Frequencies in Hz, times in seconds, g = peak gain. A first guess, never heard before this file was written.
// Every sound keeps something between about 250 Hz and 3 kHz: laptop and phone speakers play little below that, and the
// first dark voicing (tones at 110 to 220 Hz) vanished on them (Baz, 2026-11-09).
const TUG_SFX = {
  // a tab, trait frame or turret slot answers a tap: a dry wooden tick
  press: { minGap: 0.04, voices: [
    { v: "noise", type: "bandpass", f0: 1400, q: 3, d: 0.025, g: 0.035 },
    { v: "tone", wave: "triangle", f0: 240, f1: 180, glide: 0.035, d: 0.045, g: 0.03, lp: 1400 },
  ] },
  // a mob card bought: a dull metal clink; climbs the ladder in minor steps when buying fast
  buy: { minGap: 0.03, ladder: [0, 3, 5, 7, 10, 12, 15, 17], voices: [
    { v: "tone", wave: "triangle", f0: 293.66, f1: 220, glide: 0.05, a: 0.002, d: 0.1, g: 0.06, lp: 1600 },
    { v: "noise", type: "bandpass", f0: 1100, q: 3, d: 0.02, g: 0.03 },
  ] },
  // a refused tap
  nope: { minGap: 0.12, voices: [
    { v: "tone", wave: "triangle", f0: 196, f1: 147, glide: 0.12, a: 0.004, d: 0.16, g: 0.05, lp: 900 },
    { v: "tone", wave: "triangle", f0: 185, d: 0.16, g: 0.02, lp: 900 },
    { v: "noise", type: "bandpass", f0: 700, q: 2, d: 0.04, g: 0.03 }, // a knock small speakers can play
  ] },
  // my turret goes up
  build: { minGap: 0.1, voices: [
    { v: "tone", wave: "sine", f0: 150, f1: 70, glide: 0.09, d: 0.14, g: 0.07 },
    { v: "noise", type: "bandpass", f0: 900, q: 1.2, d: 0.05, g: 0.04 },
    { v: "noise", type: "bandpass", f0: 1300, d: 0.04, g: 0.035, at: 0.11 },
    { v: "tone", wave: "sine", f0: 392, d: 0.1, g: 0.03, at: 0.11 },
  ] },
  // a turret level is ready: three rising notes (C5, E-flat5, G5), the last one held, with a small tick and a high ring
  ready: { minGap: 0.2, voices: [
    { v: "noise", type: "bandpass", f0: 2600, q: 4, d: 0.03, g: 0.02 },
    { v: "tone", wave: "triangle", f0: 523.25, d: 0.16, g: 0.07, lp: 3200 },
    { v: "tone", wave: "triangle", f0: 622.25, a: 0.004, d: 0.18, g: 0.07, at: 0.09, lp: 3200 },
    { v: "tone", wave: "triangle", f0: 783.99, a: 0.004, d: 0.45, g: 0.08, at: 0.18, lp: 3600 },
    { v: "tone", wave: "sine", f0: 1567.98, d: 0.3, g: 0.014, at: 0.18 },
  ] },
  // a level pick: a low wooden knock, then a dark open fifth with a faint rustle
  pick: { minGap: 0.1, voices: [
    { v: "tone", wave: "sine", f0: 130.81, f1: 92, glide: 0.08, d: 0.16, g: 0.07 },
    { v: "noise", type: "bandpass", f0: 700, q: 1.5, d: 0.05, g: 0.04 },
    { v: "tone", wave: "triangle", f0: 293.66, a: 0.005, d: 0.32, g: 0.04, at: 0.06, lp: 1800 },
    { v: "tone", wave: "triangle", f0: 440, a: 0.005, d: 0.32, g: 0.035, at: 0.06, lp: 1800 },
    { v: "noise", type: "highpass", f0: 4000, d: 0.08, g: 0.008, at: 0.06 },
  ] },
  // a turret destroyed
  turretDown: { minGap: 0.15, voices: [
    { v: "noise", type: "lowpass", f0: 1200, f1: 200, d: 0.32, g: 0.06 },
    { v: "tone", wave: "sine", f0: 120, f1: 42, glide: 0.25, d: 0.35, g: 0.06 },
    { v: "tone", wave: "square", f0: 90, d: 0.06, g: 0.015, lp: 400 },
  ] },
  // my gate is hit
  gateHit: { minGap: 0.3, voices: [
    { v: "tone", wave: "sine", f0: 110, f1: 62, glide: 0.08, d: 0.13, g: 0.07 },
    { v: "noise", type: "bandpass", f0: 500, d: 0.05, g: 0.035 },
  ] },
  // their gate is hit
  gateKnock: { minGap: 0.3, voices: [
    { v: "tone", wave: "sine", f0: 330, f1: 260, glide: 0.06, d: 0.08, g: 0.035 },
    { v: "noise", type: "bandpass", f0: 1500, d: 0.03, g: 0.02 },
  ] },
  // a gate falls: a crack, a long low boom, a rumble, then three bits of debris landing
  gateFall: { minGap: 0.5, voices: [
    { v: "noise", type: "highpass", f0: 1800, d: 0.05, g: 0.05 },
    { v: "noise", type: "lowpass", f0: 1000, f1: 80, d: 0.8, g: 0.08 },
    { v: "tone", wave: "sine", f0: 90, f1: 30, glide: 0.5, d: 0.75, g: 0.08 },
    { v: "tone", wave: "triangle", f0: 55, d: 0.5, g: 0.03, at: 0.12 },
    { v: "noise", type: "bandpass", f0: 900, q: 2, d: 0.03, g: 0.02, at: 0.22 },
    { v: "noise", type: "bandpass", f0: 1200, q: 2, d: 0.03, g: 0.016, at: 0.33 },
    { v: "noise", type: "bandpass", f0: 800, q: 2, d: 0.03, g: 0.012, at: 0.47 },
  ] },
  // a coin lands on the gold chip: a small dull metal tap; climbs the ladder in minor steps when coins land fast
  coin: { minGap: 0.05, ladder: [0, 2, 3, 5, 7, 8], voices: [
    { v: "tone", wave: "triangle", f0: 587.33, a: 0.001, d: 0.07, g: 0.035, lp: 2200 },
    { v: "tone", wave: "sine", f0: 869, d: 0.04, g: 0.012 },
    { v: "noise", type: "bandpass", f0: 3000, q: 4, d: 0.012, g: 0.012 },
  ] },
  // match-end stings. win: two drum hits (each with a knock small speakers can play) and an open chord
  win: { minGap: 1, voices: [
    { v: "tone", wave: "sine", f0: 98, f1: 55, glide: 0.12, d: 0.3, g: 0.08 },
    { v: "noise", type: "lowpass", f0: 600, f1: 150, d: 0.18, g: 0.05 },
    { v: "noise", type: "bandpass", f0: 900, q: 1.5, d: 0.05, g: 0.04 },
    { v: "tone", wave: "sine", f0: 82.41, f1: 49, glide: 0.14, d: 0.4, g: 0.08, at: 0.28 },
    { v: "noise", type: "lowpass", f0: 500, f1: 120, d: 0.22, g: 0.05, at: 0.28 },
    { v: "noise", type: "bandpass", f0: 800, q: 1.5, d: 0.05, g: 0.04, at: 0.28 },
    { v: "tone", wave: "triangle", f0: 293.66, a: 0.02, d: 0.9, g: 0.04, at: 0.34, lp: 2000 },
    { v: "tone", wave: "triangle", f0: 440, a: 0.02, d: 0.9, g: 0.035, at: 0.34, lp: 2000 },
    { v: "tone", wave: "triangle", f0: 587.33, a: 0.02, d: 0.9, g: 0.03, at: 0.34, lp: 2000 },
    { v: "tone", wave: "sine", f0: 1174.66, a: 0.02, d: 0.6, g: 0.006, at: 0.34 },
  ] },
  // lose: three falling dull notes over a sinking low tone
  lose: { minGap: 1, voices: [
    { v: "tone", wave: "triangle", f0: 392, d: 0.35, g: 0.05, lp: 1500 },
    { v: "tone", wave: "triangle", f0: 311.13, d: 0.35, g: 0.05, at: 0.22, lp: 1500 },
    { v: "tone", wave: "triangle", f0: 261.63, d: 0.7, g: 0.05, at: 0.44, lp: 1500 },
    { v: "tone", wave: "sine", f0: 130.81, f1: 92, glide: 0.5, d: 0.7, g: 0.05, at: 0.44 },
  ] },
  // draw: the same dull note twice
  draw: { minGap: 1, voices: [
    { v: "tone", wave: "triangle", f0: 293.66, d: 0.25, g: 0.045, lp: 1500 },
    { v: "tone", wave: "triangle", f0: 293.66, d: 0.45, g: 0.045, at: 0.22, lp: 1500 },
  ] },

  // -----------------------------------------------------------------------------------------------
  // the menus: played by game/09a-menu-feel.js (the title screen, the option screens, the Gauntlet map)
  // -----------------------------------------------------------------------------------------------
  // a menu button tap: a dry wooden tick
  uiTap: { minGap: 0.04, voices: [
    { v: "noise", type: "bandpass", f0: 1200, q: 3, d: 0.03, g: 0.045 },
    { v: "tone", wave: "triangle", f0: 293.66, f1: 220, glide: 0.04, d: 0.06, g: 0.045, lp: 1500 },
  ] },
  // a back or cancel button: a lower, duller tick
  uiBack: { minGap: 0.04, voices: [
    { v: "noise", type: "bandpass", f0: 800, q: 2, d: 0.03, g: 0.04 },
    { v: "tone", wave: "triangle", f0: 220, f1: 165, glide: 0.06, d: 0.08, g: 0.04, lp: 1200 },
  ] },
  // an option card chosen: a tick and two soft low notes
  uiSelect: { minGap: 0.06, voices: [
    { v: "noise", type: "bandpass", f0: 1200, q: 3, d: 0.025, g: 0.04 },
    { v: "tone", wave: "triangle", f0: 220, d: 0.16, g: 0.045, lp: 1600 },
    { v: "tone", wave: "triangle", f0: 329.63, d: 0.2, g: 0.035, at: 0.05, lp: 1600 },
  ] },
  // a slider step: a small click that rises with the value (opts.step 0 to 10)
  uiTick: { minGap: 0.05, ladder: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], voices: [
    { v: "noise", type: "bandpass", f0: 2200, q: 4, d: 0.012, g: 0.04 },
    { v: "tone", wave: "triangle", f0: 330, d: 0.03, g: 0.04, lp: 1800 },
  ] },
  // a screen change: a paper whoosh
  uiPage: { minGap: 0.12, voices: [
    { v: "noise", type: "bandpass", f0: 500, f1: 2600, q: 0.8, d: 0.16, g: 0.05 },
    { v: "noise", type: "highpass", f0: 3500, d: 0.07, g: 0.018, at: 0.05 },
  ] },
  // a match starts: a drum hit with a knock, and an open chord
  uiStart: { minGap: 0.4, voices: [
    { v: "tone", wave: "sine", f0: 110, f1: 55, glide: 0.14, d: 0.35, g: 0.08 },
    { v: "noise", type: "lowpass", f0: 700, f1: 160, d: 0.2, g: 0.05 },
    { v: "noise", type: "bandpass", f0: 900, q: 1.5, d: 0.05, g: 0.04 },
    { v: "tone", wave: "triangle", f0: 220, a: 0.01, d: 0.5, g: 0.03, at: 0.08, lp: 1600 },
    { v: "tone", wave: "triangle", f0: 329.63, a: 0.01, d: 0.5, g: 0.025, at: 0.08, lp: 1600 },
  ] },
  // a Gauntlet stage stamped as cleared: a heavy thud
  uiStamp: { minGap: 0.3, voices: [
    { v: "tone", wave: "sine", f0: 140, f1: 60, glide: 0.07, d: 0.18, g: 0.08 },
    { v: "noise", type: "bandpass", f0: 800, q: 1.2, d: 0.05, g: 0.06 },
    { v: "noise", type: "highpass", f0: 3000, d: 0.04, g: 0.015, at: 0.02 },
  ] },
  // a Gauntlet marker chosen, or the orb landing on a stage: a soft knock
  uiStep: { minGap: 0.08, voices: [
    { v: "tone", wave: "triangle", f0: 329.63, f1: 246.94, glide: 0.05, d: 0.09, g: 0.04, lp: 1600 },
    { v: "noise", type: "bandpass", f0: 1000, q: 2, d: 0.02, g: 0.025 },
  ] },
};

// -------------------------------------------------------------------------------------------------
// State (module-level, touched only inside functions)
// -------------------------------------------------------------------------------------------------

let tugSfxNoiseCtx = null; // the audio context the cached noise buffer belongs to
let tugSfxNoiseBuf = null; // the shared 1-second white-noise buffer
let tugSfxLastCtx = null; // the audio context the play times below were measured on
let tugSfxLastAt = {}; // id -> audio-clock time of its last accepted play

// -------------------------------------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------------------------------------

function tugSfxMulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The shared noise buffer, made once per audio context (re-made when the context object changed).
function tugSfxNoiseBuffer(ctxAudio) {
  if (tugSfxNoiseBuf && tugSfxNoiseCtx === ctxAudio) {
    return tugSfxNoiseBuf;
  }
  const rate = ctxAudio.sampleRate || 44100;
  const buf = ctxAudio.createBuffer(1, Math.max(1, Math.floor(rate)), rate);
  const data = buf.getChannelData(0);
  const rand = tugSfxMulberry32(TUG_SFX_NOISE_SEED);
  for (let i = 0; i < data.length; i++) {
    data[i] = rand() * 2 - 1;
  }
  tugSfxNoiseCtx = ctxAudio;
  tugSfxNoiseBuf = buf;
  return buf;
}

function tugSfxNum(value, fallback) {
  return typeof value === "number" && isFinite(value) ? value : fallback;
}

// Gain envelope: 0.0001 -> peak over a, then -> 0.0001 over d. Returns the time the envelope ends.
function tugSfxEnvelope(gainNode, t0, a, d, peak) {
  const top = Math.max(TUG_SFX_FLOOR * 2, peak);
  gainNode.gain.setValueAtTime(TUG_SFX_FLOOR, t0);
  gainNode.gain.exponentialRampToValueAtTime(top, t0 + a);
  gainNode.gain.exponentialRampToValueAtTime(TUG_SFX_FLOOR, t0 + a + d);
  return t0 + a + d;
}

// Frees the nodes once the source has stopped.
function tugSfxRelease(source, nodes) {
  source.onended = function () {
    for (let i = 0; i < nodes.length; i++) {
      try {
        nodes[i].disconnect();
      } catch (err) {
        // already disconnected
      }
    }
  };
}

function tugSfxTone(ctxAudio, voice, t0, ratio, level) {
  const a = Math.max(0.0005, tugSfxNum(voice.a, 0.003));
  const d = Math.max(0.005, tugSfxNum(voice.d, 0.1));
  const f0 = Math.max(1, voice.f0 * ratio);
  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();
  const nodes = [osc, gain];
  osc.type = voice.wave || "sine";
  osc.frequency.setValueAtTime(f0, t0);
  if (tugSfxNum(voice.f1, 0) > 0) {
    const glide = Math.max(0.005, tugSfxNum(voice.glide, d));
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, voice.f1 * ratio), t0 + glide);
  }
  const end = tugSfxEnvelope(gain, t0, a, d, voice.g * level);
  if (tugSfxNum(voice.lp, 0) > 0) {
    const lp = ctxAudio.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(voice.lp, t0);
    osc.connect(lp);
    lp.connect(gain);
    nodes.push(lp);
  } else {
    osc.connect(gain);
  }
  connectSfxOutput(gain);
  osc.start(t0);
  osc.stop(end + 0.02);
  tugSfxRelease(osc, nodes);
}

function tugSfxNoise(ctxAudio, voice, t0, level) {
  const d = Math.max(0.005, tugSfxNum(voice.d, 0.05));
  const src = ctxAudio.createBufferSource();
  const filter = ctxAudio.createBiquadFilter();
  const gain = ctxAudio.createGain();
  src.buffer = tugSfxNoiseBuffer(ctxAudio);
  filter.type = voice.type || "bandpass";
  filter.Q.setValueAtTime(tugSfxNum(voice.q, 1), t0);
  filter.frequency.setValueAtTime(Math.max(1, tugSfxNum(voice.f0, 1000)), t0);
  if (tugSfxNum(voice.f1, 0) > 0) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(1, voice.f1), t0 + d);
  }
  const end = tugSfxEnvelope(gain, t0, 0.003, d, voice.g * level);
  src.connect(filter);
  filter.connect(gain);
  connectSfxOutput(gain);
  src.start(t0);
  src.stop(end + 0.02);
  tugSfxRelease(src, [src, filter, gain]);
}

// -------------------------------------------------------------------------------------------------
// Public
// -------------------------------------------------------------------------------------------------

function tugSfx(id, opts) {
  try {
    const recipe = TUG_SFX[id];
    if (!recipe || !Array.isArray(recipe.voices)) {
      return;
    }
    const ctxAudio = ensureAudioContext();
    if (!ctxAudio) {
      return;
    }
    const now = ctxAudio.currentTime;
    if (tugSfxLastCtx !== ctxAudio) {
      tugSfxLastCtx = ctxAudio;
      tugSfxLastAt = {};
    }
    const minGap = tugSfxNum(recipe.minGap, 0.03);
    const last = tugSfxLastAt[id];
    if (typeof last === "number" && now >= last && now - last < minGap) {
      return;
    }
    tugSfxLastAt[id] = now;

    const o = opts || {};
    const level = Math.max(0, tugSfxNum(o.gain, 1)) * TUG_SFX_GAIN;
    let ratio = 1;
    if (Array.isArray(recipe.ladder) && recipe.ladder.length > 0) {
      const step = Math.max(0, Math.min(recipe.ladder.length - 1, Math.floor(tugSfxNum(o.step, 0))));
      ratio = Math.pow(2, tugSfxNum(recipe.ladder[step], 0) / 12);
    }
    for (let i = 0; i < recipe.voices.length; i++) {
      const voice = recipe.voices[i];
      const t0 = now + Math.max(0, tugSfxNum(voice.at, 0));
      if (voice.v === "noise") {
        tugSfxNoise(ctxAudio, voice, t0, level);
      } else if (voice.v === "tone") {
        tugSfxTone(ctxAudio, voice, t0, ratio, level);
      }
    }
  } catch (err) {
    // a sound must never break the match
  }
}
