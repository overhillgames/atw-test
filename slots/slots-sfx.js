/* Tower slots (concept sheet 7): slots-sfx.js, the sound effects (TWC.slotsSfx). Plan .plans/ltw-slots-run-1-sound-no-big-pack-page.md,
   step 2, "Contracts the builders share". A classic script: loading it runs nothing but the tables below; it touches no window, no
   document and no audio object until a function is called, so it loads in a bare node:vm context. It defines nothing global but TWC.

   WHAT IT OWNS
   The one audio context of the page, two buses (sfx and music), and 30 sound effects made live in code: oscillators and one seeded noise
   buffer through gain envelopes. There are no audio files and no network. The effects are shaped as a pack: SLOTS is the fixed list of
   30 named slots a pack must fill, PACK is the one pack made in code that fills them.

   Chain: each bus (a gain node) -> master gain -> one gentle compressor -> destination. A context with no createDynamicsCompressor
   skips the compressor (master -> destination). The effects bus starts at 0.5, the music bus at 0.5. The music script (slots-tune.js)
   reaches the context only through context() and bus('music').

   PUBLIC SURFACE
     SLOTS          frozen array of frozen { id, name, when, max }, in the plan's order; max = the longest the sound may last, seconds
                    (0.6 at most; gateFall and rare 1.2 at most).
     PACK           { id: 'toy', name: 'Toy box (made in code)', sounds: { <slot id>: recipe } }, one recipe per slot.
     GAIN           the one number that scales every recipe (read only here; tune it in this file).
     unlock()       creates the audio context the first time (globalThis.AudioContext or webkitAudioContext) with its buses, and
                    resumes it when suspended. Call it from a user's tap. Safe to call any number of times; safe with no audio API;
                    does nothing in capture mode (TWC.capture true). Returns true when a context exists afterwards. Never throws.
     context()      the audio context, or null.
     bus(name)      'sfx' or 'music': that bus's gain node, or null (before unlock, no audio, or another name).
     play(id, opts) plays one sound. opts = { step, gain, delay }, all optional:
                      step   integer >= 0 (default 0). On a recipe with a ladder it picks the ladder's pitch (clamped to the last
                             rung); on a recipe whose voices carry steps it picks the variant (clamped to the highest step named).
                      gain   multiplies the recipe (default 1; 0 to 2). The Rival's sounds are played with gain 0.6 by the caller.
                      delay  seconds on the audio clock before the sound starts (default 0; 0 to 10).
                    Returns true when the sound was scheduled, false when silent. Silent (creates no node) when: sound is off; there
                    is no context; the context is not running (suspended or closed); the id is unknown; the call falls inside the
                    recipe's minGap; TWC.capture is true; gain is 0. Never throws.
     setOn(bool)    turns the effects on or off (future plays only). The page stores the choice; this file stores nothing.
     on             readable boolean, true by default.
     level(x)       sets the effects bus to x (clamped 0 to 1; anything not a finite number leaves it alone) and returns the level.
                    Kept and applied at unlock when called before.
     state()        plain data: { on, unlocked, running, level, context, compressor, played } (context: 'none' or the context's
                    state word; compressor: whether the chain has one; played: how many sounds were scheduled so far).

   A RECIPE is { minGap, ladder?, voices } in the style of the game's tug-sfx.js:
     minGap  seconds. A play is silent when its start time (audio clock now plus delay) is within minGap of the last accepted start of
             the same sound. A recipe with step variants keeps one clock per variant, so a Giant falling is never swallowed by a grunt
             falling, nor your gate's knock by theirs. Only the audio clock (context().currentTime) is used, never wall time.
     ladder  optional semitone offsets picked by step and applied to every tone's f0 and f1 as x 2^(semis / 12). Noise ignores it.
     voices  plain data, two kinds, each optionally limited to some steps by `steps: [k, ...]` (absent = every step):
       tone   { v: 'tone', wave, f0, f1, glide, a, d, g, at, lp }: an oscillator (sine, triangle, square, sawtooth) at f0 Hz, gliding
              exponentially to f1 over glide seconds when f1 is given; gain from a floor of 0.0001 up to g over a (default 0.003),
              then down to the floor over d; starts `at` seconds after the play (default 0); through a lowpass at lp Hz when given.
       noise  { v: 'noise', type, f0, f1, q, a, d, g, at }: the shared noise buffer through a biquad of `type` (default bandpass) at
              f0 Hz, sweeping exponentially to f1 over d when given, q default 1; the same envelope as a tone.
     Every source stops 0.02 s after its envelope reaches the floor, and its nodes disconnect when it ends. A sound's length is the
     latest of its voices' at + a + d + 0.02, and stays within its slot's max (tools/check-sfx.mjs proves it). Envelopes never ramp
     to zero exponentially and every attack is a short ramp, so nothing clicks.

   THE SOUND FAMILY
   Wooden knocks, plastic pops, music-box chimes and tin drums, in D (the music is in D minor). Heavier and lower for the Giant, the gate
   and your own side. Frequent sounds (hit, dart, spawn, death, deal, tick) are short and quiet so dozens can stack; rare, important
   ones (gateFall, rare, giant, late, raid) are bigger. Every heavy sound keeps a knock between about 400 Hz and 3 kHz so a phone
   speaker, which plays little below that, still carries it. Nobody listened to these before they were written: every row is a first
   guess, tuned by editing that row.

   Deterministic: no system random and no clock but the audio clock. The noise buffer is filled from this file's own mulberry32 with a
   fixed seed; each noise voice starts at an offset into it picked from a play counter, so repeated knocks do not sound copied.
   No timers.
*/
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  // ------------------------------------------------------------------ constants
  const GAIN = 1;               // scales every recipe: the one knob for the whole pack
  const SFX_DEFAULT = 0.5;      // the effects bus at unlock
  const MUSIC_DEFAULT = 0.5;    // the music bus at unlock
  const MASTER = 0.9;           // the master gain under both buses
  const FLOOR = 0.0001;         // exponential ramps cannot reach 0
  const PAD = 0.02;             // a source stops this long after its envelope ends
  const NOISE_SEED = 0x51a7b0c5;
  const NOISE_SECONDS = 2;      // the shared buffer; offsets stay under 0.6 s so the longest burst (0.8 s) fits
  const MAX_DELAY = 10;
  const WAVES = { sine: 1, triangle: 1, square: 1, sawtooth: 1 };
  const FILTERS = { lowpass: 1, highpass: 1, bandpass: 1 };
  // A gentle compressor: only the loudest pile-ups are touched.
  const COMP = { threshold: -14, knee: 10, ratio: 3, attack: 0.004, release: 0.25 };

  // ------------------------------------------------------------------ the 30 slots (the pack contract)
  function slot(id, name, when, max) { return Object.freeze({ id: id, name: name, when: when, max: max }); }
  const SLOTS = Object.freeze([
    slot('tap', 'Tap', 'a menu button or Rival chip is pressed', 0.12),
    slot('start', 'Match start', 'a match begins', 0.6),
    slot('play', 'Card played', 'you play a card (step = its cost)', 0.3),
    slot('nope', 'Refused', 'a tap is refused', 0.25),
    slot('lock', 'Lock', 'you lock a card (step 1) or release it (step 0)', 0.15),
    slot('reroll', 'Re-roll', 'you re-roll', 0.4),
    slot('deal', 'Card dealt', 'a new card flips into your hand', 0.12),
    slot('rare', 'Rare dealt', 'a rare card is dealt to you', 1.2),
    slot('spawn', 'Brute out', 'a Brute walks out', 0.25),
    slot('giant', 'Giant out', 'a Giant walks out', 0.6),
    slot('yank', 'Chargers yank', 'chargers yank the line', 0.4),
    slot('rally', 'Rally', 'Rally', 0.6),
    slot('march', 'Quick march', 'Quick march', 0.5),
    slot('overclock', 'Overclock', 'Overclock', 0.5),
    slot('upgrade', 'Tower upgrade', 'Tower upgrade', 0.5),
    slot('spark', 'Spark', 'Spark', 0.4),
    slot('garrison', 'Guard joins', 'a guard joins the gate', 0.4),
    slot('shield', 'Shield lands', 'a Gate shield lands', 0.45),
    slot('shieldBreak', 'Shield used up', 'a Gate shield is used up', 0.4),
    slot('wall', 'Barricade', 'a Barricade rises, or a yank bounces off one', 0.3),
    slot('bombard', 'Bombard', 'a Bombard starts (the towers fire twice as hard for a while)', 0.5),
    slot('hit', 'Blow', 'a unit or a guard lands a blow', 0.1),
    slot('death', 'Unit falls', 'a unit falls (step 0 grunt, 1 Brute, 2 Giant)', 0.4),
    slot('dart', 'Dart', 'a tower throws a dart', 0.12),
    slot('gateHit', 'Gate hit', 'a ball lands on a gate (step 0 theirs, 1 yours)', 0.3),
    slot('gateCrack', 'Gate cracks', 'a gate drops a damage stage (step 0 theirs, 1 yours)', 0.6),
    slot('raid', 'Raid line', 'the line crosses a raid line (step 0 you raid, 1 you are raided)', 0.6),
    slot('late', 'Double damage', 'double damage starts', 0.6),
    slot('tick', 'Last ten seconds', 'each of the last ten seconds', 0.1),
    slot('gateFall', 'Gate falls', 'a gate breaks', 1.2),
  ]);

  // ------------------------------------------------------------------ the recipes (one row per sound; frequencies Hz, times s)
  // Notes used: D3 146.83, A3 220, D4 293.66, F4 349.23, A4 440, D5 587.33, F5 698.46, F#5 739.99, A5 880, D6 1174.66.
  const T = (o) => Object.assign({ v: 'tone' }, o);
  const N = (o) => Object.assign({ v: 'noise' }, o);

  const SOUNDS = {
    // a dry wooden tick
    tap: { minGap: 0.04, voices: [
      N({ type: 'bandpass', f0: 1500, q: 3, d: 0.025, g: 0.12 }),
      T({ wave: 'triangle', f0: 660, f1: 520, glide: 0.04, d: 0.05, g: 0.1, lp: 2600 }),
    ] },
    // a low drum hit, then a rising two-note chime (A4, D5)
    start: { minGap: 0.5, voices: [
      T({ wave: 'sine', f0: 130, f1: 62, glide: 0.14, d: 0.3, g: 0.35 }),
      N({ type: 'lowpass', f0: 900, f1: 200, d: 0.16, g: 0.2 }),
      N({ type: 'bandpass', f0: 800, q: 1.5, d: 0.05, g: 0.16 }),
      T({ wave: 'triangle', f0: 440, a: 0.006, d: 0.26, g: 0.12, at: 0.1, lp: 3200 }),
      T({ wave: 'triangle', f0: 587.33, a: 0.006, d: 0.38, g: 0.14, at: 0.17, lp: 3600 }),
      T({ wave: 'sine', f0: 1174.66, a: 0.006, d: 0.3, g: 0.04, at: 0.17 }),
    ] },
    // a plastic pop and a music-box note that climbs with the card's cost (step = cost; cost 1 sits on A4)
    play: { minGap: 0.05, ladder: [-5, 0, 3, 5, 7, 10, 12, 15, 17, 19, 22], voices: [
      T({ wave: 'sine', f0: 320, f1: 900, glide: 0.03, d: 0.06, g: 0.16 }),
      N({ type: 'highpass', f0: 2500, d: 0.015, g: 0.05 }),
      T({ wave: 'triangle', f0: 440, a: 0.004, d: 0.18, g: 0.13, at: 0.025, lp: 4000 }),
      T({ wave: 'sine', f0: 880, a: 0.004, d: 0.12, g: 0.035, at: 0.025 }),
    ] },
    // "uh-uh": two short buzzy knocks, the second lower
    nope: { minGap: 0.12, voices: [
      T({ wave: 'triangle', f0: 220, f1: 200, glide: 0.06, d: 0.07, g: 0.16, lp: 1000 }),
      T({ wave: 'square', f0: 110, d: 0.06, g: 0.035, lp: 700 }),
      N({ type: 'bandpass', f0: 700, q: 2, d: 0.03, g: 0.1 }),
      T({ wave: 'triangle', f0: 185, f1: 160, glide: 0.09, d: 0.1, g: 0.16, at: 0.1, lp: 900 }),
      T({ wave: 'square', f0: 92.5, d: 0.08, g: 0.035, at: 0.1, lp: 600 }),
      N({ type: 'bandpass', f0: 600, q: 2, d: 0.03, g: 0.1, at: 0.1 }),
    ] },
    // a latch: step 1 closes (high click, then a falling clack), step 0 opens (a rising clack, then a high click)
    lock: { minGap: 0.06, voices: [
      N({ steps: [1], type: 'bandpass', f0: 3200, q: 5, d: 0.012, g: 0.12 }),
      N({ steps: [1], type: 'bandpass', f0: 1700, q: 4, d: 0.02, g: 0.16, at: 0.045 }),
      T({ steps: [1], wave: 'triangle', f0: 880, f1: 660, glide: 0.04, d: 0.05, g: 0.08, at: 0.045, lp: 3000 }),
      N({ steps: [0], type: 'bandpass', f0: 1700, q: 4, d: 0.02, g: 0.14 }),
      T({ steps: [0], wave: 'triangle', f0: 660, f1: 880, glide: 0.04, d: 0.05, g: 0.07, lp: 3000 }),
      N({ steps: [0], type: 'bandpass', f0: 3200, q: 5, d: 0.012, g: 0.1, at: 0.05 }),
    ] },
    // dice in a cup: four small clicks over a whoosh, then two rising notes
    reroll: { minGap: 0.15, voices: [
      N({ type: 'bandpass', f0: 2000, q: 4, d: 0.02, g: 0.1 }),
      N({ type: 'bandpass', f0: 1600, q: 4, d: 0.02, g: 0.09, at: 0.045 }),
      N({ type: 'bandpass', f0: 2400, q: 4, d: 0.02, g: 0.1, at: 0.1 }),
      N({ type: 'bandpass', f0: 1800, q: 4, d: 0.02, g: 0.08, at: 0.16 }),
      N({ type: 'bandpass', f0: 600, f1: 2400, q: 0.8, a: 0.03, d: 0.15, g: 0.06 }),
      T({ wave: 'triangle', f0: 659.25, d: 0.06, g: 0.07, at: 0.2, lp: 3000 }),
      T({ wave: 'triangle', f0: 880, d: 0.1, g: 0.08, at: 0.25, lp: 3200 }),
    ] },
    // a card flick: a short paper swish and a tiny tick
    deal: { minGap: 0.04, voices: [
      N({ type: 'bandpass', f0: 2600, f1: 4800, q: 1, a: 0.004, d: 0.05, g: 0.09 }),
      T({ wave: 'sine', f0: 1318.5, d: 0.03, g: 0.03, at: 0.012 }),
    ] },
    // a music-box run up a D major chord, the top note held with a shimmer
    rare: { minGap: 0.5, voices: [
      N({ type: 'bandpass', f0: 2500, q: 3, d: 0.015, g: 0.05 }),
      T({ wave: 'triangle', f0: 587.33, a: 0.004, d: 0.35, g: 0.09, lp: 5000 }),
      T({ wave: 'triangle', f0: 739.99, a: 0.004, d: 0.35, g: 0.09, at: 0.07, lp: 5000 }),
      T({ wave: 'triangle', f0: 880, a: 0.004, d: 0.35, g: 0.09, at: 0.14, lp: 5000 }),
      T({ wave: 'triangle', f0: 1174.66, a: 0.004, d: 0.8, g: 0.1, at: 0.21, lp: 6000 }),
      T({ wave: 'sine', f0: 2349.32, a: 0.004, d: 0.5, g: 0.025, at: 0.21 }),
      T({ wave: 'sine', f0: 1760, a: 0.004, d: 0.6, g: 0.02, at: 0.28 }),
      N({ type: 'highpass', f0: 6000, a: 0.02, d: 0.4, g: 0.02, at: 0.21 }),
    ] },
    // a Brute steps out: two wooden footfalls
    spawn: { minGap: 0.08, voices: [
      T({ wave: 'sine', f0: 180, f1: 110, glide: 0.06, d: 0.1, g: 0.2 }),
      N({ type: 'bandpass', f0: 700, q: 1.5, d: 0.04, g: 0.13 }),
      T({ wave: 'sine', f0: 160, f1: 100, glide: 0.06, d: 0.08, g: 0.12, at: 0.09 }),
      N({ type: 'bandpass', f0: 600, q: 1.5, d: 0.035, g: 0.09, at: 0.09 }),
    ] },
    // a Giant steps out: two heavy stomps over a low growl
    giant: { minGap: 0.4, voices: [
      T({ wave: 'sine', f0: 110, f1: 52, glide: 0.16, d: 0.26, g: 0.4 }),
      N({ type: 'lowpass', f0: 700, f1: 150, d: 0.18, g: 0.25 }),
      N({ type: 'bandpass', f0: 450, q: 1.2, d: 0.06, g: 0.22 }),
      T({ wave: 'square', f0: 55, d: 0.4, g: 0.05, lp: 320 }),
      T({ wave: 'sine', f0: 98, f1: 46, glide: 0.16, d: 0.26, g: 0.42, at: 0.28 }),
      N({ type: 'lowpass', f0: 600, f1: 120, d: 0.2, g: 0.24, at: 0.28 }),
      N({ type: 'bandpass', f0: 400, q: 1.2, d: 0.06, g: 0.22, at: 0.28 }),
    ] },
    // a rope zips taut and cracks, then twangs
    yank: { minGap: 0.15, voices: [
      N({ type: 'bandpass', f0: 400, f1: 3000, q: 2, a: 0.01, d: 0.12, g: 0.15 }),
      T({ wave: 'triangle', f0: 220, f1: 660, glide: 0.12, d: 0.13, g: 0.08, lp: 2000 }),
      N({ type: 'highpass', f0: 2500, d: 0.03, g: 0.15, at: 0.12 }),
      T({ wave: 'triangle', f0: 146.83, d: 0.2, g: 0.13, at: 0.13, lp: 1200 }),
      T({ wave: 'triangle', f0: 293.66, d: 0.14, g: 0.05, at: 0.13, lp: 1500 }),
    ] },
    // three tin drum taps, then a toy bugle call (A4, D5)
    rally: { minGap: 0.4, voices: [
      N({ type: 'bandpass', f0: 1200, q: 3, d: 0.05, g: 0.12 }),
      T({ wave: 'triangle', f0: 330, d: 0.05, g: 0.06 }),
      N({ type: 'bandpass', f0: 1200, q: 3, d: 0.05, g: 0.12, at: 0.07 }),
      T({ wave: 'triangle', f0: 330, d: 0.05, g: 0.06, at: 0.07 }),
      N({ type: 'bandpass', f0: 1200, q: 3, d: 0.05, g: 0.14, at: 0.14 }),
      T({ wave: 'triangle', f0: 330, d: 0.05, g: 0.07, at: 0.14 }),
      T({ wave: 'square', f0: 440, a: 0.01, d: 0.14, g: 0.07, at: 0.2, lp: 1600 }),
      T({ wave: 'square', f0: 587.33, a: 0.01, d: 0.25, g: 0.08, at: 0.3, lp: 1800 }),
      T({ wave: 'triangle', f0: 587.33, a: 0.01, d: 0.25, g: 0.06, at: 0.3, lp: 2400 }),
    ] },
    // left, right, left, right on drum and woodblock, then a whistle
    march: { minGap: 0.3, voices: [
      N({ type: 'bandpass', f0: 1800, q: 2, d: 0.04, g: 0.1 }),
      T({ wave: 'triangle', f0: 784, d: 0.03, g: 0.07, lp: 3000 }),
      N({ type: 'bandpass', f0: 1500, q: 2, d: 0.04, g: 0.08, at: 0.08 }),
      T({ wave: 'triangle', f0: 587.33, d: 0.03, g: 0.07, at: 0.08, lp: 3000 }),
      N({ type: 'bandpass', f0: 1800, q: 2, d: 0.04, g: 0.1, at: 0.16 }),
      T({ wave: 'triangle', f0: 784, d: 0.03, g: 0.07, at: 0.16, lp: 3000 }),
      N({ type: 'bandpass', f0: 1500, q: 2, d: 0.04, g: 0.08, at: 0.24 }),
      T({ wave: 'triangle', f0: 587.33, d: 0.03, g: 0.07, at: 0.24, lp: 3000 }),
      T({ wave: 'sine', f0: 1318.5, f1: 1760, glide: 0.07, a: 0.005, d: 0.12, g: 0.06, at: 0.3 }),
    ] },
    // a clockwork key wound in six rising clicks, then a ding
    overclock: { minGap: 0.3, voices: [
      N({ type: 'bandpass', f0: 1600, q: 6, d: 0.012, g: 0.09 }),
      N({ type: 'bandpass', f0: 1800, q: 6, d: 0.012, g: 0.09, at: 0.04 }),
      N({ type: 'bandpass', f0: 2000, q: 6, d: 0.012, g: 0.09, at: 0.08 }),
      N({ type: 'bandpass', f0: 2200, q: 6, d: 0.012, g: 0.09, at: 0.12 }),
      N({ type: 'bandpass', f0: 2500, q: 6, d: 0.012, g: 0.09, at: 0.16 }),
      N({ type: 'bandpass', f0: 2800, q: 6, d: 0.012, g: 0.09, at: 0.2 }),
      T({ wave: 'sine', f0: 1760, d: 0.2, g: 0.07, at: 0.24 }),
      T({ wave: 'triangle', f0: 880, d: 0.2, g: 0.06, at: 0.24, lp: 4000 }),
    ] },
    // two hammer clinks on tin, then a bright note
    upgrade: { minGap: 0.3, voices: [
      T({ wave: 'square', f0: 1250, d: 0.08, g: 0.05, lp: 3000 }),
      T({ wave: 'sine', f0: 3170, d: 0.1, g: 0.03 }),
      N({ type: 'bandpass', f0: 3500, q: 3, d: 0.02, g: 0.1 }),
      T({ wave: 'sine', f0: 200, f1: 140, glide: 0.04, d: 0.05, g: 0.1 }),
      T({ wave: 'square', f0: 1400, d: 0.08, g: 0.05, at: 0.14, lp: 3200 }),
      T({ wave: 'sine', f0: 3500, d: 0.1, g: 0.03, at: 0.14 }),
      N({ type: 'bandpass', f0: 3800, q: 3, d: 0.02, g: 0.1, at: 0.14 }),
      T({ wave: 'sine', f0: 210, f1: 150, glide: 0.04, d: 0.05, g: 0.1, at: 0.14 }),
      T({ wave: 'triangle', f0: 880, a: 0.004, d: 0.18, g: 0.08, at: 0.28, lp: 4000 }),
      T({ wave: 'sine', f0: 1318.5, a: 0.004, d: 0.16, g: 0.03, at: 0.28 }),
    ] },
    // an electric zap falling fast, a fizz and three crackles
    spark: { minGap: 0.2, voices: [
      T({ wave: 'sawtooth', f0: 1200, f1: 200, glide: 0.12, d: 0.15, g: 0.07, lp: 4000 }),
      T({ wave: 'sine', f0: 3520, f1: 1200, glide: 0.05, d: 0.05, g: 0.03 }),
      N({ type: 'highpass', f0: 3000, d: 0.08, g: 0.12 }),
      N({ type: 'bandpass', f0: 2000, f1: 6000, q: 1.5, a: 0.005, d: 0.22, g: 0.05, at: 0.05 }),
      N({ type: 'bandpass', f0: 5000, q: 4, d: 0.015, g: 0.08, at: 0.05 }),
      N({ type: 'bandpass', f0: 5000, q: 4, d: 0.015, g: 0.08, at: 0.11 }),
      N({ type: 'bandpass', f0: 5000, q: 4, d: 0.015, g: 0.07, at: 0.18 }),
    ] },
    // two boot steps, then a tin shield clank
    garrison: { minGap: 0.2, voices: [
      N({ type: 'bandpass', f0: 900, q: 1.5, d: 0.035, g: 0.12 }),
      T({ wave: 'sine', f0: 200, f1: 130, glide: 0.05, d: 0.06, g: 0.12 }),
      N({ type: 'bandpass', f0: 850, q: 1.5, d: 0.035, g: 0.12, at: 0.1 }),
      T({ wave: 'sine', f0: 190, f1: 125, glide: 0.05, d: 0.06, g: 0.12, at: 0.1 }),
      T({ wave: 'triangle', f0: 523.25, d: 0.14, g: 0.06, at: 0.2, lp: 3000 }),
      T({ wave: 'triangle', f0: 784, d: 0.14, g: 0.05, at: 0.2, lp: 3000 }),
      T({ wave: 'sine', f0: 1960, d: 0.08, g: 0.02, at: 0.2 }),
      N({ type: 'bandpass', f0: 3000, q: 3, d: 0.015, g: 0.06, at: 0.2 }),
    ] },
    // a metal plate set down: a thud, a tin ring, a second higher ring
    shield: { minGap: 0.25, voices: [
      T({ wave: 'sine', f0: 150, f1: 90, glide: 0.06, d: 0.08, g: 0.15 }),
      N({ type: 'bandpass', f0: 2500, q: 2, d: 0.02, g: 0.1 }),
      T({ wave: 'triangle', f0: 392, d: 0.3, g: 0.12, lp: 3000 }),
      T({ wave: 'sine', f0: 1175, d: 0.2, g: 0.04 }),
      T({ wave: 'sine', f0: 1660, d: 0.12, g: 0.03 }),
      T({ wave: 'triangle', f0: 587.33, a: 0.006, d: 0.3, g: 0.08, at: 0.08, lp: 3400 }),
    ] },
    // a crack, a falling tin note and two shards
    shieldBreak: { minGap: 0.25, voices: [
      N({ type: 'highpass', f0: 2000, d: 0.05, g: 0.18 }),
      N({ type: 'bandpass', f0: 3000, f1: 800, q: 2, d: 0.2, g: 0.1 }),
      T({ wave: 'triangle', f0: 587.33, f1: 293.66, glide: 0.25, d: 0.3, g: 0.1, lp: 3000 }),
      T({ wave: 'sine', f0: 1175, f1: 700, glide: 0.15, d: 0.15, g: 0.04 }),
      N({ type: 'bandpass', f0: 4500, q: 5, d: 0.02, g: 0.06, at: 0.12 }),
      N({ type: 'bandpass', f0: 4000, q: 5, d: 0.02, g: 0.05, at: 0.2 }),
    ] },
    // planks slammed into place: a thunk, a second plank, a rattle
    wall: { minGap: 0.15, voices: [
      T({ wave: 'sine', f0: 220, f1: 110, glide: 0.05, d: 0.12, g: 0.25 }),
      N({ type: 'bandpass', f0: 500, q: 1, d: 0.08, g: 0.2 }),
      N({ type: 'bandpass', f0: 650, q: 1.2, d: 0.06, g: 0.15, at: 0.07 }),
      T({ wave: 'triangle', f0: 165, d: 0.1, g: 0.1, at: 0.07, lp: 800 }),
      N({ type: 'bandpass', f0: 1500, q: 3, d: 0.03, g: 0.06, at: 0.15 }),
    ] },
    // a cannon: a whistle up, a crack, a low thud and a rolling boom (BOMBARD, 2026-12-09; made like the wall's: a thud and noise bursts)
    bombard: { minGap: 0.2, voices: [
      T({ wave: 'sine', f0: 500, f1: 1100, glide: 0.1, d: 0.12, g: 0.05 }),
      N({ type: 'highpass', f0: 1800, d: 0.04, g: 0.16, at: 0.08 }),
      T({ wave: 'sine', f0: 170, f1: 55, glide: 0.2, d: 0.3, g: 0.3, at: 0.08 }),
      N({ type: 'lowpass', f0: 1200, f1: 150, d: 0.3, g: 0.2, at: 0.08 }),
      T({ wave: 'triangle', f0: 330, d: 0.1, g: 0.1, at: 0.08, lp: 1800 }),
      N({ type: 'bandpass', f0: 900, q: 1.5, d: 0.05, g: 0.1, at: 0.2 }),
    ] },
    // a tiny wooden knock
    hit: { minGap: 0.045, voices: [
      N({ type: 'bandpass', f0: 1100, q: 2.5, d: 0.025, g: 0.1 }),
      T({ wave: 'triangle', f0: 260, f1: 200, glide: 0.03, d: 0.045, g: 0.08, lp: 1600 }),
    ] },
    // a unit falls: step 0 a grunt pops, step 1 a Brute drops with a thud, step 2 a Giant crashes and its pieces land
    death: { minGap: 0.04, voices: [
      T({ steps: [0], wave: 'sine', f0: 700, f1: 250, glide: 0.06, d: 0.07, g: 0.12 }),
      N({ steps: [0], type: 'bandpass', f0: 1500, f1: 600, q: 1.5, d: 0.06, g: 0.06 }),
      T({ steps: [1], wave: 'sine', f0: 420, f1: 140, glide: 0.09, d: 0.12, g: 0.16 }),
      N({ steps: [1], type: 'lowpass', f0: 900, f1: 250, d: 0.12, g: 0.12 }),
      N({ steps: [1], type: 'bandpass', f0: 700, q: 1.5, d: 0.04, g: 0.1 }),
      T({ steps: [2], wave: 'sine', f0: 150, f1: 48, glide: 0.25, d: 0.3, g: 0.32 }),
      N({ steps: [2], type: 'lowpass', f0: 700, f1: 100, d: 0.3, g: 0.22 }),
      N({ steps: [2], type: 'bandpass', f0: 500, q: 1.2, d: 0.06, g: 0.2 }),
      N({ steps: [2], type: 'bandpass', f0: 900, q: 2, d: 0.03, g: 0.08, at: 0.15 }),
      T({ steps: [2], wave: 'triangle', f0: 196, d: 0.06, g: 0.05, at: 0.15, lp: 1000 }),
      N({ steps: [2], type: 'bandpass', f0: 700, q: 2, d: 0.03, g: 0.06, at: 0.23 }),
    ] },
    // a small dart flicked through the air
    dart: { minGap: 0.05, voices: [
      N({ type: 'bandpass', f0: 3000, f1: 1500, q: 3, d: 0.04, g: 0.05 }),
      T({ wave: 'sine', f0: 1600, f1: 1100, glide: 0.05, d: 0.06, g: 0.03 }),
    ] },
    // a ball on a gate: step 0 (theirs) a bright knock on a wooden door, step 1 (yours) a low heavy boom
    gateHit: { minGap: 0.15, voices: [
      T({ steps: [0], wave: 'sine', f0: 330, f1: 220, glide: 0.05, d: 0.09, g: 0.15 }),
      N({ steps: [0], type: 'bandpass', f0: 1300, q: 1.5, d: 0.04, g: 0.12 }),
      T({ steps: [0], wave: 'triangle', f0: 660, d: 0.06, g: 0.04, lp: 3000 }),
      T({ steps: [1], wave: 'sine', f0: 130, f1: 65, glide: 0.1, d: 0.2, g: 0.35 }),
      N({ steps: [1], type: 'bandpass', f0: 550, q: 1.2, d: 0.06, g: 0.2 }),
      N({ steps: [1], type: 'lowpass', f0: 800, f1: 200, d: 0.15, g: 0.12 }),
      T({ steps: [1], wave: 'square', f0: 98, d: 0.15, g: 0.05, lp: 400 }),
    ] },
    // a gate drops a damage stage (plays with the ball's gateHit, so it sits above it): step 0 (theirs) a sharp stone crack and a short
    // crumble of falling ticks, step 1 (yours) the same lower and heavier, with a low knock and a longer rubble trail
    gateCrack: { minGap: 0.2, voices: [
      N({ steps: [0], type: 'highpass', f0: 2200, d: 0.03, g: 0.16 }),
      T({ steps: [0], wave: 'sine', f0: 520, f1: 300, glide: 0.04, d: 0.07, g: 0.12 }),
      N({ steps: [0], type: 'bandpass', f0: 1800, f1: 700, q: 1.5, a: 0.005, d: 0.16, g: 0.07, at: 0.03 }),
      N({ steps: [0], type: 'bandpass', f0: 1500, q: 4, d: 0.02, g: 0.07, at: 0.14 }),
      T({ steps: [0], wave: 'triangle', f0: 392, d: 0.04, g: 0.04, at: 0.14, lp: 1500 }),
      N({ steps: [0], type: 'bandpass', f0: 1200, q: 4, d: 0.02, g: 0.05, at: 0.22 }),
      T({ steps: [0], wave: 'triangle', f0: 330, d: 0.04, g: 0.03, at: 0.22, lp: 1500 }),
      N({ steps: [0], type: 'bandpass', f0: 1000, q: 4, d: 0.02, g: 0.04, at: 0.31 }),
      N({ steps: [1], type: 'highpass', f0: 1500, d: 0.04, g: 0.2 }),
      T({ steps: [1], wave: 'sine', f0: 200, f1: 85, glide: 0.08, d: 0.16, g: 0.3 }),
      N({ steps: [1], type: 'lowpass', f0: 1100, f1: 250, a: 0.005, d: 0.22, g: 0.2, at: 0.02 }),
      N({ steps: [1], type: 'bandpass', f0: 700, q: 1.5, d: 0.05, g: 0.16 }),
      N({ steps: [1], type: 'bandpass', f0: 900, q: 2, d: 0.03, g: 0.08, at: 0.2 }),
      T({ steps: [1], wave: 'triangle', f0: 196, d: 0.05, g: 0.05, at: 0.2, lp: 1200 }),
      N({ steps: [1], type: 'bandpass', f0: 750, q: 2, d: 0.03, g: 0.06, at: 0.31 }),
      T({ steps: [1], wave: 'triangle', f0: 165, d: 0.05, g: 0.04, at: 0.31, lp: 1200 }),
      N({ steps: [1], type: 'bandpass', f0: 650, q: 2, d: 0.03, g: 0.05, at: 0.42 }),
      T({ steps: [1], wave: 'triangle', f0: 147, d: 0.05, g: 0.03, at: 0.42, lp: 1200 }),
    ] },
    // the raid line: step 0 (you raid) a drum and a rising toy horn A4 D5 F5 A5; step 1 (you are raided) a low boom and a falling
    // reedy alarm A5 F5 D5 A4
    raid: { minGap: 0.5, voices: [
      N({ steps: [0], type: 'bandpass', f0: 1200, q: 2, d: 0.06, g: 0.12 }),
      N({ steps: [0], type: 'bandpass', f0: 500, f1: 3000, q: 1, a: 0.05, d: 0.25, g: 0.05 }),
      T({ steps: [0], wave: 'square', f0: 440, a: 0.006, d: 0.1, g: 0.06, lp: 2200 }),
      T({ steps: [0], wave: 'square', f0: 587.33, a: 0.006, d: 0.1, g: 0.06, at: 0.08, lp: 2200 }),
      T({ steps: [0], wave: 'square', f0: 698.46, a: 0.006, d: 0.1, g: 0.06, at: 0.16, lp: 2400 }),
      T({ steps: [0], wave: 'square', f0: 880, a: 0.006, d: 0.3, g: 0.07, at: 0.24, lp: 2600 }),
      T({ steps: [0], wave: 'triangle', f0: 880, a: 0.006, d: 0.3, g: 0.05, at: 0.24, lp: 3000 }),
      T({ steps: [1], wave: 'sine', f0: 110, f1: 55, glide: 0.2, d: 0.25, g: 0.25 }),
      N({ steps: [1], type: 'lowpass', f0: 900, f1: 200, d: 0.15, g: 0.15 }),
      N({ steps: [1], type: 'bandpass', f0: 3000, f1: 500, q: 1, a: 0.02, d: 0.25, g: 0.05 }),
      T({ steps: [1], wave: 'sawtooth', f0: 880, a: 0.006, d: 0.1, g: 0.05, lp: 1600 }),
      T({ steps: [1], wave: 'sawtooth', f0: 698.46, a: 0.006, d: 0.1, g: 0.05, at: 0.08, lp: 1600 }),
      T({ steps: [1], wave: 'sawtooth', f0: 587.33, a: 0.006, d: 0.1, g: 0.05, at: 0.16, lp: 1500 }),
      T({ steps: [1], wave: 'sawtooth', f0: 440, a: 0.006, d: 0.3, g: 0.06, at: 0.24, lp: 1400 }),
    ] },
    // double damage: two tin drum booms, the second higher, and a bright ring
    late: { minGap: 1, voices: [
      T({ wave: 'sine', f0: 98, f1: 70, glide: 0.2, d: 0.25, g: 0.25 }),
      N({ type: 'bandpass', f0: 1000, q: 1, d: 0.08, g: 0.15 }),
      T({ wave: 'triangle', f0: 196, d: 0.3, g: 0.1, lp: 1500 }),
      T({ wave: 'sine', f0: 466.16, d: 0.25, g: 0.04 }),
      T({ wave: 'sine', f0: 110, f1: 78, glide: 0.2, d: 0.25, g: 0.27, at: 0.2 }),
      N({ type: 'bandpass', f0: 1100, q: 1, d: 0.08, g: 0.16, at: 0.2 }),
      T({ wave: 'triangle', f0: 220, d: 0.3, g: 0.1, at: 0.2, lp: 1500 }),
      T({ wave: 'triangle', f0: 587.33, a: 0.005, d: 0.33, g: 0.07, at: 0.2, lp: 3000 }),
    ] },
    // a clock tick: a high woodblock
    tick: { minGap: 0.3, voices: [
      T({ wave: 'triangle', f0: 1046.5, f1: 990, glide: 0.03, d: 0.04, g: 0.12, lp: 3200 }),
      N({ type: 'bandpass', f0: 2500, q: 5, d: 0.015, g: 0.1 }),
    ] },
    // a gate falls: a crack, a long low boom and rumble, four pieces landing and one tin bell
    gateFall: { minGap: 1, voices: [
      N({ type: 'highpass', f0: 1800, d: 0.05, g: 0.2 }),
      N({ type: 'lowpass', f0: 1000, f1: 80, d: 0.8, g: 0.3 }),
      T({ wave: 'sine', f0: 90, f1: 30, glide: 0.5, d: 0.75, g: 0.35 }),
      T({ wave: 'triangle', f0: 55, d: 0.5, g: 0.1, at: 0.12 }),
      N({ type: 'bandpass', f0: 900, q: 2, d: 0.03, g: 0.1, at: 0.22 }),
      T({ wave: 'triangle', f0: 196, d: 0.06, g: 0.06, at: 0.22, lp: 1200 }),
      N({ type: 'bandpass', f0: 1200, q: 2, d: 0.03, g: 0.08, at: 0.33 }),
      T({ wave: 'triangle', f0: 165, d: 0.06, g: 0.05, at: 0.33, lp: 1200 }),
      T({ wave: 'triangle', f0: 293.66, a: 0.01, d: 0.6, g: 0.06, at: 0.35, lp: 1800 }),
      T({ wave: 'sine', f0: 587.33, a: 0.01, d: 0.4, g: 0.02, at: 0.35 }),
      N({ type: 'bandpass', f0: 800, q: 2, d: 0.03, g: 0.06, at: 0.47 }),
      T({ wave: 'triangle', f0: 147, d: 0.06, g: 0.04, at: 0.47, lp: 1200 }),
      N({ type: 'bandpass', f0: 700, q: 2, d: 0.03, g: 0.05, at: 0.6 }),
    ] },
  };

  const PACK = { id: 'toy', name: 'Toy box (made in code)', sounds: SOUNDS };

  // ------------------------------------------------------------------ state (touched only inside functions)
  let ctx = null;        // the audio context, once unlock() has built its chain
  let sfxBus = null;
  let musicBus = null;
  let master = null;
  let comp = null;
  let noiseBuf = null;
  let on = true;
  let sfxLevel = SFX_DEFAULT;
  let played = 0;        // accepted plays; also picks each noise voice's offset into the buffer
  let noiseCount = 0;
  const lastAt = {};     // minGap key -> audio-clock start time of the last accepted play

  // ------------------------------------------------------------------ helpers
  function num(v, fallback) { return typeof v === 'number' && isFinite(v) ? v : fallback; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function capture() { return !!(g.TWC && g.TWC.capture === true); }

  function mulberry32(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoise(c) {
    const rate = num(c.sampleRate, 44100) > 0 ? num(c.sampleRate, 44100) : 44100;
    const len = Math.max(1, Math.floor(rate * NOISE_SECONDS));
    const buf = c.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    const rand = mulberry32(NOISE_SEED);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    return buf;
  }

  // A frequency the context can play: above 20 Hz and under 45% of the sample rate.
  function hz(c, f) { return clamp(num(f, 440), 20, num(c.sampleRate, 44100) * 0.45); }

  // Gain envelope: floor -> peak over a, then -> floor over d. Returns the time the envelope ends.
  function envelope(param, t0, a, d, peak) {
    const top = Math.max(FLOOR * 2, peak);
    param.setValueAtTime(FLOOR, t0);
    param.exponentialRampToValueAtTime(top, t0 + a);
    param.exponentialRampToValueAtTime(FLOOR, t0 + a + d);
    return t0 + a + d;
  }

  function release(src, nodes) {
    src.onended = function () {
      for (let i = 0; i < nodes.length; i++) {
        try { if (nodes[i]) nodes[i].disconnect(); } catch (e) { /* already disconnected */ }
      }
    };
  }

  function playTone(c, v, t0, ratio, level) {
    const a = Math.max(0.001, num(v.a, 0.003));
    const d = Math.max(0.005, num(v.d, 0.1));
    const osc = c.createOscillator();
    const gn = c.createGain();
    let lp = null;
    osc.type = has(WAVES, v.wave) ? v.wave : 'sine';
    osc.frequency.setValueAtTime(hz(c, v.f0 * ratio), t0);
    if (num(v.f1, 0) > 0) {
      const glide = clamp(num(v.glide, a + d), 0.005, a + d);
      osc.frequency.exponentialRampToValueAtTime(hz(c, v.f1 * ratio), t0 + glide);
    }
    const end = envelope(gn.gain, t0, a, d, num(v.g, 0) * level);
    if (num(v.lp, 0) > 0) {
      lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(hz(c, v.lp), t0);
      osc.connect(lp);
      lp.connect(gn);
    } else {
      osc.connect(gn);
    }
    gn.connect(sfxBus);
    osc.start(t0);
    osc.stop(end + PAD);
    release(osc, [osc, lp, gn]);
  }

  function playNoise(c, v, t0, level) {
    const a = Math.max(0.001, num(v.a, 0.003));
    const d = Math.max(0.005, num(v.d, 0.05));
    const src = c.createBufferSource();
    const filt = c.createBiquadFilter();
    const gn = c.createGain();
    src.buffer = noiseBuf;
    filt.type = has(FILTERS, v.type) ? v.type : 'bandpass';
    filt.Q.setValueAtTime(clamp(num(v.q, 1), 0.0001, 30), t0);
    filt.frequency.setValueAtTime(hz(c, v.f0), t0);
    if (num(v.f1, 0) > 0) filt.frequency.exponentialRampToValueAtTime(hz(c, v.f1), t0 + a + d);
    const end = envelope(gn.gain, t0, a, d, num(v.g, 0) * level);
    src.connect(filt);
    filt.connect(gn);
    gn.connect(sfxBus);
    noiseCount++;
    const offset = ((noiseCount * 0.2371) % 0.6);
    src.start(t0, offset);
    src.stop(end + PAD);
    release(src, [src, filt, gn]);
  }

  // The highest step a recipe answers to (its ladder's last rung, or the highest step any voice names).
  function topStep(r) {
    let top = Array.isArray(r.ladder) && r.ladder.length > 0 ? r.ladder.length - 1 : 0;
    for (let i = 0; i < r.voices.length; i++) {
      const s = r.voices[i] && r.voices[i].steps;
      if (Array.isArray(s)) for (let k = 0; k < s.length; k++) top = Math.max(top, num(s[k], 0));
    }
    return top;
  }
  function hasVariants(r) {
    for (let i = 0; i < r.voices.length; i++) if (r.voices[i] && Array.isArray(r.voices[i].steps)) return true;
    return false;
  }

  function setParam(param, value) {
    if (!param) return;
    const t = ctx ? num(ctx.currentTime, 0) : 0;
    if (typeof param.cancelScheduledValues === 'function' && typeof param.setTargetAtTime === 'function') {
      param.cancelScheduledValues(t);
      param.setTargetAtTime(value, t, 0.015);
    } else {
      param.value = value;
    }
  }

  // ------------------------------------------------------------------ public
  function unlock() {
    try {
      if (capture()) return false;
      if (!ctx) {
        const C = g.AudioContext || g.webkitAudioContext;
        if (typeof C !== 'function') return false;
        const c = new C();
        const m = c.createGain();
        m.gain.value = MASTER;
        let k = null;
        if (typeof c.createDynamicsCompressor === 'function') {
          try {
            k = c.createDynamicsCompressor();
            k.threshold.value = COMP.threshold;
            k.knee.value = COMP.knee;
            k.ratio.value = COMP.ratio;
            k.attack.value = COMP.attack;
            k.release.value = COMP.release;
          } catch (e) { k = null; }
        }
        if (k) { m.connect(k); k.connect(c.destination); } else { m.connect(c.destination); }
        const s = c.createGain();
        s.gain.value = sfxLevel;
        s.connect(m);
        const mu = c.createGain();
        mu.gain.value = MUSIC_DEFAULT;
        mu.connect(m);
        const nb = makeNoise(c);
        ctx = c; master = m; comp = k; sfxBus = s; musicBus = mu; noiseBuf = nb;
      }
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
      return true;
    } catch (e) {
      return !!ctx;
    }
  }

  function context() { return ctx; }

  function bus(name) {
    if (!ctx) return null;
    if (name === 'sfx') return sfxBus;
    if (name === 'music') return musicBus;
    return null;
  }

  function play(id, opts) {
    try {
      if (!on || !ctx || !sfxBus || !noiseBuf) return false;
      if (capture()) return false;
      if (typeof id !== 'string' || !has(SOUNDS, id)) return false;
      const r = SOUNDS[id];
      if (!r || !Array.isArray(r.voices)) return false;
      if (ctx.state !== 'running') return false;
      const o = opts && typeof opts === 'object' ? opts : {};
      const level = clamp(num(o.gain, 1), 0, 2) * GAIN;
      if (!(level > 0)) return false;
      const step = clamp(Math.floor(num(o.step, 0)), 0, topStep(r));
      const now = num(ctx.currentTime, 0);
      const start = now + clamp(num(o.delay, 0), 0, MAX_DELAY);
      const key = hasVariants(r) ? id + '#' + step : id;
      const gap = Math.max(0, num(r.minGap, 0.03));
      if (has(lastAt, key) && Math.abs(start - lastAt[key]) < gap) return false;
      lastAt[key] = start;
      let ratio = 1;
      if (Array.isArray(r.ladder) && r.ladder.length > 0) ratio = Math.pow(2, num(r.ladder[Math.min(step, r.ladder.length - 1)], 0) / 12);
      for (let i = 0; i < r.voices.length; i++) {
        const v = r.voices[i];
        if (!v) continue;
        if (Array.isArray(v.steps) && v.steps.indexOf(step) < 0) continue;
        const t0 = start + Math.max(0, num(v.at, 0));
        if (v.v === 'tone') playTone(ctx, v, t0, ratio, level);
        else if (v.v === 'noise') playNoise(ctx, v, t0, level);
      }
      played++;
      return true;
    } catch (e) {
      return false; // a sound must never break the match
    }
  }

  function setOn(v) { on = !!v; return on; }

  function level(x) {
    try {
      if (typeof x === 'number' && isFinite(x)) {
        sfxLevel = clamp(x, 0, 1);
        if (ctx && sfxBus) setParam(sfxBus.gain, sfxLevel);
      }
    } catch (e) { /* the level is kept; the bus picks it up next time */ }
    return sfxLevel;
  }

  function state() {
    let word = 'none';
    try { if (ctx) word = String(ctx.state); } catch (e) { word = 'unknown'; }
    return {
      on: on,
      unlocked: !!ctx,
      running: word === 'running',
      level: sfxLevel,
      context: word,
      compressor: !!comp,
      played: played,
    };
  }

  TWC.slotsSfx = {
    SLOTS: SLOTS,
    PACK: PACK,
    GAIN: GAIN,
    unlock: unlock,
    context: context,
    bus: bus,
    play: play,
    setOn: setOn,
    get on() { return on; },
    level: level,
    state: state,
  };
})(globalThis);
