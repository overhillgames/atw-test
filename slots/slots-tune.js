// slots-tune.js: "Tower slots" (concept sheet 7): the battle music, made live with WebAudio from note data. No audio files.
// Exposes TWC.slotsTune. A classic page script: loading it defines TWC.slotsTune and nothing else; it touches no audio, starts no timer
// and reads no page object at load. It loads in a bare Node vm context that has only `console`.
//
// TRACKS. The music is a list of tracks (TRACKS, in order; the first is the default). Every track fills the same five slots (SLOTS):
// a loop that always plays, a raid layer, a late layer, a win sting and a lose sting. A track is data only: its spec (tempo and bars),
// its keys and chords, its note tables, which instrument plays each part (parts), the level of each part (mix) and a short account
// of its form (form, read by tools/check-tune.mjs). The scheduler, the layers, the stings and the audio rules below are the same for
// every track, so adding a track is adding one function that returns its data to TRACK_DEFS (plus any instrument it needs in
// INSTRUMENTS). One pass of every track's loop lasts exactly 30 seconds (bars x beatsPerBar x 60 / bpm = 30), so the match's double
// damage at 1:00 lands on the start of the third pass and the 2:00 cap on the end of the fourth, whatever the tempo. The first piece
// made here (a toy march) and its toy instruments were removed on 2026-12-01: the designer heard a toy workshop, not a battle.
// Two tracks, in order: Siege (fast and driving, the default: the designer picked it on 2026-12-01) and War drums (slow and heavy).
// They are two candidates to choose between by ear, so they are two different pieces: other tempo, key colour, chords, theme,
// drum pattern and instruments. The order of the two descriptions below follows the order in which the pieces were written.
//
// WAR DRUMS (id 'warDrums', the second track). Slow and heavy, for a war or tower defence screen: D minor, 96 beats a
// minute, 12 bars of 4 (2.5 s a bar, 30 s a pass). Drums in front, low strings for weight, a horn theme in long notes.
//   Chords, one a bar, falling:  1-4  Dm C Bb A     5-8  Dm C Bb A     9-12  Bb C Dm A  (the bass climbs Bb C D, then A back to bar 1)
//   loop   bars 1 to 4 are drums and strings alone. Big war drums: a boom on 1 and a late answer on beats 4 and 4-and, beat 3 added in
//          the building bars (3, 7, 9 to 11), and a fill with falling low toms in every fourth bar (4, 8, 12); timpani on the phrase
//          starts (bars 1, 5, 9, and 11) and a timpani roll on A through bar 12 into bar 1. Low strings hold root, fifth and a falling
//          inner line (F E D C sharp) a bar at a time; a short low string figure on the root, "DUM . da DUM . . . DUM . . da DUM",
//          with approach notes into bars 5, 12 and 1. The horn theme (bars 5 to 12, doubled an octave below, D4 to D5):
//            5 Dm  D4 . A4 - - -            the call: up a fifth, held
//            6 C   G4 . F4 . E4 .  (rest)   falls by step and breathes
//            7 Bb  F4 . Bb4 - - -           the answer: the call's shape, a fourth, a step higher
//            8 A   A4 . G4 F4 E4 . (rest)   falls to E over A, a half cadence, and breathes
//            9 Bb  F4 . G4 A4 Bb4 - -       the climb begins, by step
//           10 C   G4 . C5 - - -            the call again, higher
//           11 Dm  A4 . D5 - - -            the top D
//           12 A   C#5 . A4 . E4 C#4 (rest) down the A major chord to the leading tone; the drums and strings lead back to bar 1
//   raid   a military snare (backbeats with ghost notes, a rising roll through the second half of bars 4, 8 and 12) and the string
//          figure an octave up in driving sixteenths, accented 3 + 3 + 2. It fades in over two beats.
//   late   a choir-like pad on the chords (D4 to A4), the horn theme doubled an octave up, extra war drum hits in the gaps, a cymbal
//          swell into bars 1, 5 and 9 and a crash on them.
//   win    1.5 bars (3.75 s): a D major horn fanfare (A3 A3 A3 D4, F#4 A4, a held D5 on a full D major chord) over a timpani roll.
//   lose   1.5 bars: low brass in octaves falling A G F E to a held low D over a D pedal, with one war drum on the D.
// Key: every note is inside a note set declared in PACK.keys (each { name, tonic, mode, pcs }). The loop and its layers are in D minor:
// bars on Dm, C or Bb use D natural minor; the A major bars (4, 8, 12) use D harmonic minor, which swaps C for C sharp, the leading
// tone that pulls back to D (PACK.barKeys names the set of each bar). `win` is in D major, `lose` in D natural minor.
//
// SIEGE (id 'siege', the first track and the default). Fast, driving and urgent: E Phrygian (E minor with F natural, the flat second), 160 beats a
// minute, 20 bars of 4 (1.5 s a bar, 30 s a pass). The drums are in half time (the snare only on beat 3), so it pushes without
// sounding cheerful; a staccato low string ostinato in eighths never stops; brass stabs in fifths and octaves; a horn theme from bar 9.
//   Chords, one a bar:  1-4  Em Em F Em    5-8  Em F G F    9-12  Em C D Em    13-16  Em C D F    17-20  Am C D F  (F to Em back to 1)
//          (the bass: E E F E, then climbs E F G and falls to F; under the theme E C D E, then E C D F, then A C D F rising, and F
//          falls a half step to E at bar 1, the Phrygian close)
//   loop   bars 1 to 4 are drums and the ostinato alone; brass stabs join in bar 5; the horn theme enters in bar 9 and is doubled an
//          octave below from bar 13. The ostinato, low strings an octave doubled, on each bar's root: "DUM da da DUM da (up) DUM (next)",
//          eighths accented 3 + 3 + 2 (steps 0, 6, 12), the upper neighbour on step 10 (F over Em, the Phrygian rub) and a last note
//          a step or less from the next bar's root (F into E, D into C, E into D); in bars 4, 8, 12, 16 and 20 the last beat turns to
//          sixteenths. Drums, in sixteenths:  bar a  kick 0 6 10, snare 8, low tom (E2) 14;  bar b  kick 0 3 6 11, snare 8 (and a ghost
//          on 15), toms 12 (A2) 14 (E2);  fill (every fourth bar)  kick 0 6, snare 8, toms A2 G2 E2 E2 on 12 to 15. The kicks on 0 and
//          6 lock with the ostinato's accents, the toms on 14 push into the next bar. A war drum booms on the phrase starts (bars 1, 5,
//          9, 13, 17) and under the top note (bar 19). The stabs (E3 B3 E4 on Em, and so on) hit the ostinato's accents 0, 6 and 12
//          in bars 5 to 8 (and push into bar 9 on step 14 of bar 8), then only 0 and 6 under the theme. The horn theme (E4 to D5):
//            9  Em  E4 - - F4 G4 - -        the motif: up by step through the flat second
//           10  C   G4 . A4 G4 E4 - -       turns and falls back
//           11  D   F#4 - - G4 A4 - -       the motif a step higher, with F sharp
//           12  Em  B4 - - - E4 - -         up to B, then down a fifth
//           13  Em  G4 - - A4 B4 - -        the motif a third higher (the octave below joins)
//           14  C   C5 . B4 A4 G4 - -       falls by step from C
//           15  D   A4 . F#4 . D4 - -       down the D major chord
//           16  F   A4 - - - F4 - -         the leap back up, then F
//           17  Am  E4 - - G4 A4 - -        the climb: the motif on A
//           18  C   G4 - - B4 C5 - -        the motif on C
//           19  D   A4 . D5 - - - - -       the top D, held
//           20  F   C5 . A4 . F4 . E4 .     down the F chord to E, into bar 1
//   raid   an alarm: high strings in sixteenths between E5 and F5 (F sharp 5 over D), accented with the ostinato; and tom fills
//          (A2 off the beat in odd bars; C3 C3 B2 . A2 . G2 rolling into the next bar in even bars).
//   late   full brass on the chord on every beat (E3 G3 B3 on Em, and so on, marcato), a cymbal swell into bars 1, 5, 9, 13 and 17
//          and a crash on them.
//   win    2 bars (3 s): an E major horn fanfare (E4 E4 F#4 G#4, B4, A4 B4, a held E5) over brass chords E, A, B to a full E major,
//          the ostinato on E driving into it, a snare run, and a war drum and crash on the last chord.
//   lose   2 bars: low brass in octaves falling C B A G F (the flat second last) to a held low E over an E pedal, toms falling with
//          it and one war drum on the E.
// Key: the loop and its layers are in E Phrygian: every bar uses E Phrygian (E F G A B C D) except the D major bars (11, 15, 19),
// which use E natural minor (F sharp for F). `win` is in E major, `lose` in E Phrygian.
//
// NOTES ARE DATA. PACK.slots.<id> = { bars, steps, keys, parts }; parts.<part> is a list of { step, midi, len, vel }: `step` counts
// sixteenth notes from the slot's start (0 to bars x 16 - 1 in the loop and the layers, 0 to steps - 1 in a sting), `len` is in
// sixteenths, `midi` is the pitch (null for unpitched drums), `vel` 0 to 1. PACK.parts names each part's instrument and PACK.mix its
// level; GAIN scales them all. The instruments are built from oscillators, the one seeded noise buffer, filters and envelopes:
// warDrum (a sine falling fast from about 90 Hz with a low noise thump, a skin tone, a slap and a long tail), timpani (pitched, a
// short pitch settle, two partials, a long ring), stringsShort (two detuned saws through a lowpass falling from about 1500 to 900 Hz,
// a fast envelope), stringsLong (the same with a slow bow attack and a long release), horn (two detuned saws and a sine body through
// a lowpass that opens over 60 ms and settles, a slight swell on long notes), choir (detuned saws through two vowel formants and a
// lowpass, slow attack), snare (seeded noise through a bandpass and a short falling tone), tom (a sine that drops onto its pitch, a
// thump), swell (noise through a rising highpass, getting louder) and crash; and for Siege: kick (a tight kick, a sine falling from
// about 160 Hz to 44 Hz in a fifth of a second, a beater click and a short low thump), stringsStab (three saws through a lowpass that
// snaps from 2000 to 3000 Hz down to 1100 Hz in 70 ms, very short: more bite than stringsShort), stringsHigh (two saws through an
// open lowpass, 4200 to 2800 Hz, very short: the alarm) and brassStab (two detuned saws and a sine body through a resonant lowpass
// that opens in 25 ms and closes over 0.2 s, a short fall). The noise is one buffer filled from a seeded generator
// (an LCG), never from the system random generator. Every envelope starts with a short ramp and ends in an exponential fall to a
// small floor, so nothing clicks.
//
// TIMING. The scheduler reads the audio clock, context().currentTime, and schedules about AHEAD (0.3 s) ahead. Every loop note is
// placed from one anchor time: note time = anchor + (pass x loop steps + step) x the track's sixteenth (0.15625 s for War drums,
// 0.09375 s for Siege, both exact in binary), never by adding up durations, so the loop cannot drift: bar 1 of the third pass lands at exactly anchor + 60 s.
// A note whose time has already passed (a stalled page) is skipped on the same grid, never played late. The anchor is LEAD_IN
// (0.05 s) after the pass that starts the loop. A sting rings 4 s at most; after it the loop rests one bar and comes back alone.
//
// AUDIO. It reaches audio only through TWC.slotsSfx.context() (the audio context) and TWC.slotsSfx.bus('music') (the music bus, a
// gain node), both read at call time behind guards; slots-sfx.js owns the context and the buses. It is silent, and creates no node,
// when TWC.slotsSfx or either of those is missing, when off, when TWC.capture is true, while the page is hidden (document.hidden),
// and while the context is suspended or closed. The music bus level is this file's: volume(x) sets the bus gain (default 0.5, applied
// when the bus is first reached). Its own nodes: one trim gain into the bus, one gain per run of the loop (so a restart, a track
// switch or a stop silences notes already scheduled ahead) with one gain per layer under it, and one gain per sting.
//
// TWC.slotsTune = {
//   TRACKS   frozen list of { id, name, about, spec }, in order: siege ("Siege"), warDrums ("War drums"). The first is the
//            default.
//   PACKS    frozen map of every track's note data by id.
//   SPEC     read only: the current track's { bpm, beatsPerBar, bars, seconds } (seconds is always 30), frozen.
//   PACK     read only: the current track's note data { id, name, about, spec, tonic, keys, chords, barKeys, chordTones, parts, mix,
//            form, slots }, frozen.
//   SLOTS    frozen list of { id, name, kind ('loop' | 'layer' | 'sting'), when, max (seconds) } for loop, raid, late, win, lose; the
//            same for every track.
//   track()      the current track's id.
//   setTrack(id) an unknown id returns false and changes nothing; the current id returns true and changes nothing. Another id
//            silences everything already scheduled at once and returns true; if the loop was running in the scene 'menu' or 'match'
//            it restarts from bar 1 on the new track in that scene (the layers come back on the next set); in 'preview' or 'end'
//            everything stops (as stop()); when stopped, the next start plays the new track. It makes no audio node by itself: the
//            next scheduling pass does.
//   on       readable: true unless setOn(false). setOn(bool) turns the music on or off (off silences at once; on again restarts the
//            loop from bar 1 if it was running). Returns the new value.
//   volume(x)   0 to 1, the music bus level; a number outside is clamped, anything else is ignored. Returns the level.
//   start()     starts the loop at bar 1 with no layers, scene 'menu', unless it is already running.
//   stop()      stops everything at once (a short fade), scene 'menu'.
//   match('begin')       restarts the loop at bar 1 with both layers off, scene 'match'.
//   set({ raid, late })  called every step of a match: asks for each layer on or off; a layer changes on the next beat the scheduler
//            reaches. If set is not called for SET_TIMEOUT (1.5 s of audio clock) while the scene is 'match', both layers drop and the
//            scene is 'menu' (a match that was quit); a later set brings the scene back to 'match'. Ignored after match('end') until
//            the next match('begin'), and during a preview.
//   match('end', won)    won true plays `win`, false plays `lose`, both from the loop's next beat, where the loop stops; anything else
//            (null) fades the loop out over one bar. Then, after one bar of rest, the loop comes back alone from bar 1, no layers, and
//            the scene goes from 'end' to 'menu'. A second end before the next begin is ignored.
//   preview(slotId)      for the pack page: 'loop' plays the loop from bar 1 with no layers; 'raid' or 'late' adds that layer from
//            the next beat (starting the loop if it is not running); 'win' or 'lose' plays the sting (on the loop's next beat if the
//            loop is playing, which then stops) and then stops. Scene 'preview'. Returns false for an unknown id.
//   state()  { on, running, scene ('menu' | 'match' | 'end' | 'preview'), bar (1 to the track's bars, 0 when the loop is not
//            sounding), beat (1 to 4, or 0), layers: { raid, late } (as scheduled), track (the current id) }.
//   pump()   one scheduling pass; returns how many notes it scheduled. start, match and preview start an interval that calls it
//            every TICK_MS when globalThis.setInterval exists (stop clears it); without one, the caller pumps by hand.
//   trace(fn)  for checks: fn(note) is called for every note scheduled, with { slot, layer, part, time, step, midi, len, vel, pass,
//            track }; trace(null) turns it off.
// }
// No public function throws.
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  // ================================================================================================================================
  // Constants shared by every track
  // ================================================================================================================================
  const STEPS_PER_BEAT = 4;                                // the grid is sixteenth notes
  const LOOP_SECONDS = 30;                                 // one pass of every track's loop
  const STING_MAX = 4;                                     // seconds, the longest a sting may ring
  const AHEAD = 0.3;                                       // seconds scheduled ahead of the clock
  const LEAD_IN = 0.05;                                    // seconds from a start to bar 1
  const SET_TIMEOUT = 1.5;                                 // seconds of audio clock without set() before the layers drop
  const LATE_EPS = 0.005;                                  // a note closer than this to the clock counts as late and is skipped
  const TICK_MS = 50;                                      // the interval's period
  const VOLUME_DEFAULT = 0.5;                              // the music bus
  const GAIN = 0.8;                                        // scales every part
  const FLOOR = 0.0001;                                    // envelopes fall to this
  const RAID_FADE_BEATS = 2;
  const LATE_FADE_BEATS = 1;
  const SLOT_IDS = ['loop', 'raid', 'late', 'win', 'lose'];

  // ================================================================================================================================
  // Note helpers
  // ================================================================================================================================
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  // 'A4' -> 69, 'Bb2' -> 46, 'C#5' -> 73. A name that does not parse gives NaN (the check refuses it).
  function midiOf(name) {
    const m = /^([A-G])(#|b)?(\d)$/.exec(String(name));
    if (!m) return NaN;
    return 12 * (Number(m[3]) + 1) + LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const pcOf = (name) => ((midiOf(name + '4') % 12) + 12) % 12;
  // Scales as semitones above the tonic.
  const MODES = {
    naturalMinor: [0, 2, 3, 5, 7, 8, 10],
    harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    major: [0, 2, 4, 5, 7, 9, 11],
  };
  // A declared note set: { name, tonic (pitch class, C = 0), mode, pcs (its pitch classes) }.
  function keySet(tonic, mode, name) {
    const t = pcOf(tonic);
    return { name, tonic: t, mode, pcs: MODES[mode].map((i) => (t + i) % 12) };
  }
  // Chord names: a root, then nothing (major), 'm' (minor), 'dim' or '5' (root and fifth).
  const SHAPES = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], 5: [0, 7] };
  function tonesOf(chord) {
    const m = /^([A-G](?:#|b)?)(m|dim|5)?$/.exec(String(chord));
    if (!m) return [];
    const root = pcOf(m[1]);
    return SHAPES[m[2] || ''].map((i) => (root + i) % 12);
  }
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const N = (step, midi, len, vel) => ({ step, midi, len, vel: r3(vel) });
  // A sting table { part: [[step, name or [names] or null, len, vel], ...] } as note lists.
  function stingParts(table) {
    const parts = {};
    for (const part of Object.keys(table)) {
      parts[part] = [];
      for (const [s, nm, len, vel] of table[part]) {
        for (const one of Array.isArray(nm) ? nm : [nm]) parts[part].push(N(s, one == null ? null : midiOf(one), len, vel));
      }
    }
    return parts;
  }
  function deepFreeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); }
    return o;
  }

  // ================================================================================================================================
  // Track 1: War drums
  // ================================================================================================================================
  function warDrums() {
    const spec = Object.freeze({ bpm: 96, beatsPerBar: 4, bars: 12, seconds: 30 });
    const BS = 16, BARS = spec.bars, M = midiOf;
    const chords = ['Dm', 'C', 'Bb', 'A', 'Dm', 'C', 'Bb', 'A', 'Bb', 'C', 'Dm', 'A'];
    const keys = {
      naturalMinor: keySet('D', 'naturalMinor', 'D minor (natural)'),
      harmonicMinor: keySet('D', 'harmonicMinor', 'D minor (harmonic: C sharp, the leading tone, only in the A major bars)'),
      major: keySet('D', 'major', 'D major (the win sting)'),
    };
    const barKeys = chords.map((c) => (c === 'A' ? 'harmonicMinor' : 'naturalMinor'));

    // The horn theme, bar by bar: [step in the bar, note, length in sixteenths]. Bars 1 to 4 have none.
    const THEME = [
      null, null, null, null,
      [[0, 'D4', 4], [4, 'A4', 12]],                                   // 5  Dm  the call: up a fifth, held
      [[0, 'G4', 4], [4, 'F4', 4], [8, 'E4', 4]],                      // 6  C   falls by step, breathes
      [[0, 'F4', 4], [4, 'Bb4', 12]],                                  // 7  Bb  the answer: the call's shape a step higher
      [[0, 'A4', 4], [4, 'G4', 2], [6, 'F4', 2], [8, 'E4', 4]],        // 8  A   falls to E, a half cadence, breathes
      [[0, 'F4', 4], [4, 'G4', 2], [6, 'A4', 2], [8, 'Bb4', 8]],       // 9  Bb  the climb begins, by step
      [[0, 'G4', 4], [4, 'C5', 12]],                                   // 10 C   the call again, higher
      [[0, 'A4', 4], [4, 'D5', 12]],                                   // 11 Dm  the top D
      [[0, 'C#5', 4], [4, 'A4', 4], [8, 'E4', 2], [10, 'C#4', 2]],     // 12 A   down the A major chord to the leading tone
    ];
    const SHAPE = [0, 0, 0, 0, 0.88, 0.84, 0.9, 0.85, 0.9, 0.95, 1, 0.9];   // phrase dynamics: the top at bar 11
    const LOW = { Dm: 'D2', C: 'C2', Bb: 'Bb1', A: 'A1' };                     // the root, low strings
    const LONG = { Dm: ['D2', 'A2', 'F3'], C: ['C2', 'G2', 'E3'], Bb: ['Bb1', 'F2', 'D3'], A: ['A1', 'E2', 'C#3'] };
    const LONG_VEL = [0.9, 0.7, 0.8];
    // The short figure: [step, len, vel, note (default: the root)], and the octave above at half the velocity.
    const FIG = [[0, 2, 1], [3, 1, 0.55], [4, 2, 0.82], [8, 2, 0.92], [11, 1, 0.55], [12, 2, 0.8]];
    const FIG_LAST = [[0, 2, 1], [3, 1, 0.55], [4, 2, 0.82], [8, 2, 0.92], [11, 1, 0.55], [12, 1, 0.74], [13, 1, 0.8], [14, 1, 0.88], [15, 1, 1, 'C#2']];
    const FIG_END = { 4: [[14, 2, 0.72, 'C#2']], 11: [[14, 2, 0.72, 'Bb1']] };   // approach notes into bars 5 and 12
    const DRUM = {
      plain: [[0, 1], [12, 0.62], [14, 0.82]],
      build: [[0, 1], [8, 0.55], [12, 0.66], [14, 0.86]],
      fill: [[0, 1], [8, 0.7], [10, 0.6]],
    };
    const DRUM_BAR = ['plain', 'plain', 'build', 'fill', 'plain', 'plain', 'build', 'fill', 'build', 'build', 'build', 'fill'];
    const TOM_FILL = [[12, 'A2', 0.7], [13, 'A2', 0.76], [14, 'F2', 0.86], [15, 'D2', 0.96]];
    const ROLL = [];
    for (let s = 8; s < 16; s++) ROLL.push([s, 'A2', 0.3 + 0.08 * (s - 8)]);
    const TIMP = { 1: [[0, 'D2', 1]], 5: [[0, 'D2', 0.95]], 9: [[0, 'F2', 0.9]], 11: [[0, 'D2', 0.95]], 12: ROLL };
    const SN_PLAIN = [[2, 0.3], [3, 0.38], [4, 1], [7, 0.35], [10, 0.32], [11, 0.4], [12, 1], [15, 0.45]];
    const SN_ROLL = [[2, 0.3], [3, 0.38], [4, 1], [6, 0.36], [7, 0.4], [8, 0.36], [9, 0.42], [10, 0.5], [11, 0.58], [12, 0.66], [13, 0.75], [14, 0.86], [15, 1]];
    const DRIVE_ACC = [1, 0.5, 0.5, 0.9, 0.5, 0.5, 0.9, 0.5, 1, 0.5, 0.5, 0.9, 0.5, 0.5, 0.9, 0.5];   // 3 + 3 + 2, twice
    const CHOIR = { Dm: ['D4', 'F4', 'A4'], C: ['C4', 'E4', 'G4'], Bb: ['Bb3', 'D4', 'F4'], A: ['A3', 'C#4', 'E4'] };
    const CHOIR_12 = ['C#4', 'E4', 'A4'];                     // bar 12 from bar 11's Dm: D4 to C#4, F4 to E4, A4 held
    const DRUM2 = { plain: [[4, 0.5], [6, 0.4], [10, 0.55]], build: [[4, 0.5], [6, 0.4], [10, 0.55]], fill: [[4, 0.5], [6, 0.45]] };

    const horn = [], hornLow = [], strings = [], figure = [], drum = [], timp = [], tom = [];
    const snare = [], drive = [];
    const choir = [], drum2 = [], swell = [], crash = [];
    for (let b = 1; b <= BARS; b++) {
      const ch = chords[b - 1], o = (b - 1) * BS, kind = DRUM_BAR[b - 1];
      for (const [s, nm, len] of THEME[b - 1] || []) {
        const vel = (s === 4 && len >= 8 ? 1 : s === 0 ? 0.9 : 0.8) * SHAPE[b - 1];
        horn.push(N(o + s, M(nm), len, vel));
        hornLow.push(N(o + s, M(nm) - 12, len, vel * 0.8));
      }
      LONG[ch].forEach((nm, i) => strings.push(N(o, M(nm), 16, LONG_VEL[i])));
      for (const [s, len, vel, nm] of (b === BARS ? FIG_LAST : FIG).concat(FIG_END[b] || [])) {
        const m = M(nm || LOW[ch]);
        figure.push(N(o + s, m, len, vel));
        figure.push(N(o + s, m + 12, len, vel * 0.5));
      }
      for (const [s, vel] of DRUM[kind]) drum.push(N(o + s, null, 1, vel));
      if (kind === 'fill') for (const [s, nm, vel] of TOM_FILL) tom.push(N(o + s, M(nm), 1, vel));
      for (const [s, nm, vel] of TIMP[b] || []) timp.push(N(o + s, M(nm), 1, vel));   // the timpani rings by velocity, not length
      // raid
      for (const [s, vel] of (b % 4 === 0 ? SN_ROLL : SN_PLAIN)) snare.push(N(o + s, null, 1, vel));
      const root = M(LOW[ch]) + 12;
      for (let s = 0; s < BS; s++) drive.push(N(o + s, (b === 4 || b === 12) && s === 15 ? M('C#3') : root, 1, DRIVE_ACC[s]));
      // late
      (b === 12 ? CHOIR_12 : CHOIR[ch]).forEach((nm, i) => choir.push(N(o, M(nm), 16, i === 2 ? 0.8 : 0.85)));
      for (const [s, vel] of DRUM2[kind]) drum2.push(N(o + s, null, 1, vel));
      if (b % 4 === 0) swell.push(N(o + 8, null, 8, 1));
      if (b % 4 === 1) crash.push(N(o, null, 1, 0.9));
    }
    const high = horn.map((n) => N(n.step, n.midi + 12, n.len, n.vel * 0.85));

    const WIN = {
      lead: [[0, 'A3', 2, 0.85], [2, 'A3', 1, 0.7], [3, 'A3', 1, 0.78], [4, 'D4', 4, 1], [8, 'F#4', 2, 0.9], [10, 'A4', 2, 0.92], [12, 'D5', 8, 1]],
      brass: [[4, ['F#3', 'A3', 'D4'], 4, 0.85], [8, ['A3', 'D4', 'F#4'], 4, 0.85], [12, ['D3', 'A3', 'D4', 'F#4', 'A4'], 8, 0.95]],
      strings: [[0, 'A1', 4, 0.7], [4, 'D2', 8, 0.85], [12, 'D2', 8, 0.95], [12, 'A2', 8, 0.8]],
      timp: [[0, 'A2', 1, 0.4], [1, 'A2', 1, 0.48], [2, 'A2', 1, 0.56], [3, 'A2', 1, 0.66], [4, 'D2', 1, 1], [8, 'A2', 1, 0.8], [10, 'A2', 1, 0.8], [12, 'D2', 1, 1]],
      drum: [[4, null, 1, 0.9], [12, null, 1, 1]],
      crash: [[12, null, 1, 0.9]],
    };
    const LOSE = {
      lead: [[0, 'A3', 3, 1], [3, 'G3', 3, 0.92], [6, 'F3', 3, 0.86], [9, 'E3', 3, 0.82], [12, 'D3', 8, 0.9]],
      low: [[0, 'A2', 3, 0.85], [3, 'G2', 3, 0.8], [6, 'F2', 3, 0.76], [9, 'E2', 3, 0.72], [12, 'D2', 8, 0.85]],
      strings: [[0, 'D2', 12, 0.75], [0, 'A2', 12, 0.55], [12, 'D2', 8, 0.9]],
      drum: [[12, null, 1, 1]],
    };
    const MINOR = ['naturalMinor', 'harmonicMinor'], LOOP_STEPS = BS * BARS;
    return {
      id: 'warDrums',
      name: 'War drums',
      about: 'Slow and heavy: big war drums with space in them, low strings and a horn theme in D minor, 96 beats a minute.',
      spec,
      tonic: keys.naturalMinor.tonic,
      keys,
      chords,
      barKeys,
      parts: {
        horn: 'horn', hornLow: 'horn', strings: 'stringsLong', figure: 'stringsShort', drum: 'warDrum', timp: 'timpani', tom: 'tom',
        snare: 'snare', drive: 'stringsShort',
        choir: 'choir', high: 'horn', drum2: 'warDrum', swell: 'swell', crash: 'crash',
        lead: 'horn', brass: 'horn', low: 'horn',
      },
      mix: {
        horn: 0.13, hornLow: 0.07, strings: 0.055, figure: 0.09, drum: 0.7, timp: 0.45, tom: 0.36,
        snare: 0.22, drive: 0.05,
        choir: 0.06, high: 0.06, drum2: 0.45, swell: 0.08, crash: 0.08,
        lead: 0.13, brass: 0.06, low: 0.09,
      },
      // For the check: bars are counted from 1.
      form: {
        theme: 'horn', from: 5, motif: 5, echoes: [7, 10, 11], climb: [9, 10, 11], doubled: 'high',
        bass: 'figure', drum: 'drum', timpani: 'timp', phrases: [1, 5, 9], rolls: { part: 'snare', bars: [4, 8, 12] },
        drive: 'drive', chordPart: 'choir', cadence: true, lead: 'lead',
      },
      slots: {
        loop: { steps: LOOP_STEPS, keys: MINOR, parts: { horn, hornLow, strings, figure, drum, timp, tom } },
        raid: { steps: LOOP_STEPS, keys: MINOR, parts: { snare, drive } },
        late: { steps: LOOP_STEPS, keys: MINOR, parts: { choir, high, drum2, swell, crash } },
        win: { steps: 24, keys: ['major'], parts: stingParts(WIN) },
        lose: { steps: 24, keys: ['naturalMinor'], parts: stingParts(LOSE) },
      },
    };
  }

  // ================================================================================================================================
  // Track 2: Siege
  // ================================================================================================================================
  function siege() {
    const spec = Object.freeze({ bpm: 160, beatsPerBar: 4, bars: 20, seconds: 30 });
    const BS = 16, BARS = spec.bars, M = midiOf;
    const chords = ['Em', 'Em', 'F', 'Em', 'Em', 'F', 'G', 'F', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'D', 'F', 'Am', 'C', 'D', 'F'];
    const keys = {
      phrygian: keySet('E', 'phrygian', 'E Phrygian (E minor with F natural, the flat second: the home colour of the loop)'),
      naturalMinor: keySet('E', 'naturalMinor', 'E minor (natural: F sharp, only in the D major bars)'),
      major: keySet('E', 'major', 'E major (the win sting)'),
    };
    const barKeys = chords.map((c) => (c === 'D' ? 'naturalMinor' : 'phrygian'));
    const isFill = (b) => b % 4 === 0;             // bars 4, 8, 12, 16 and 20 end a phrase
    const isPhrase = (b) => b % 4 === 1;           // bars 1, 5, 9, 13 and 17 start one

    // The ostinato, staccato low strings in eighths that never stop, accented 3 + 3 + 2 (steps 0, 6, 12), the octave above at half
    // velocity. Step 10 is the upper neighbour; the last note of each bar steps into the next bar's root (bar 20's back to bar 1).
    const ROOT = { Em: 'E2', F: 'F2', G: 'G2', C: 'C2', D: 'D2', Am: 'A1' };
    const NEIGHBOUR = { Em: 'F2', F: 'G2', G: 'A2', C: 'D2', D: 'E2', Am: 'B1' };
    const LAST = ['F2', 'E2', 'F2', 'D2', 'E2', 'F2', 'G2', 'F2', 'D2', 'E2', 'F#2', 'F2', 'D2', 'E2', 'E2', 'B1', 'B1', 'C2', 'E2', 'F2'];
    // [step, len, vel, which ('n' the neighbour, 'last' the bar's last note, else the root)]
    const OST = [[0, 2, 1], [2, 2, 0.55], [4, 2, 0.62], [6, 2, 0.95], [8, 2, 0.6], [10, 2, 0.72, 'n'], [12, 2, 0.9], [14, 2, 0.8, 'last']];
    const OST_FILL = [[0, 2, 1], [2, 2, 0.55], [4, 2, 0.62], [6, 2, 0.95], [8, 2, 0.6], [10, 2, 0.72, 'n'], [12, 1, 0.85], [13, 1, 0.7], [14, 1, 0.85], [15, 1, 0.95, 'last']];
    const SHAPE = [0.86, 0.86, 0.9, 0.9, 0.9, 0.92, 0.94, 0.96, 0.95, 0.93, 0.95, 0.95, 0.96, 0.95, 0.97, 0.98, 1, 1, 1, 1];

    // The horn theme, bar by bar: [step in the bar, note, length in sixteenths]. Bars 1 to 8 have none.
    const THEME = [
      null, null, null, null, null, null, null, null,
      [[0, 'E4', 6], [6, 'F4', 2], [8, 'G4', 6]],                      // 9  Em  the motif: up by step through the flat second
      [[0, 'G4', 4], [4, 'A4', 2], [6, 'G4', 2], [8, 'E4', 6]],        // 10 C   turns and falls back
      [[0, 'F#4', 6], [6, 'G4', 2], [8, 'A4', 6]],                     // 11 D   the motif a step higher, F sharp now
      [[0, 'B4', 8], [8, 'E4', 6]],                                    // 12 Em  up to B, down a fifth
      [[0, 'G4', 6], [6, 'A4', 2], [8, 'B4', 6]],                      // 13 Em  the motif a third higher, doubled below from here
      [[0, 'C5', 4], [4, 'B4', 2], [6, 'A4', 2], [8, 'G4', 6]],        // 14 C   falls by step from C
      [[0, 'A4', 4], [4, 'F#4', 4], [8, 'D4', 6]],                     // 15 D   down the D major chord
      [[0, 'A4', 8], [8, 'F4', 6]],                                    // 16 F   the leap back up, then F
      [[0, 'E4', 6], [6, 'G4', 2], [8, 'A4', 6]],                      // 17 Am  the climb: the motif on A
      [[0, 'G4', 6], [6, 'B4', 2], [8, 'C5', 6]],                      // 18 C   the motif on C
      [[0, 'A4', 4], [4, 'D5', 12]],                                   // 19 D   the top D, held
      [[0, 'C5', 4], [4, 'A4', 4], [8, 'F4', 4], [12, 'E4', 4]],       // 20 F   down the F chord to E, the Phrygian close
    ];
    // Brass stabs in fifths and octaves: bars 5 to 8 on the ostinato's accents, bars 9 to 20 only on steps 0 and 6.
    const STAB = { Em: ['E3', 'B3', 'E4'], F: ['F3', 'C4', 'F4'], G: ['G3', 'D4', 'G4'], C: ['C3', 'G3', 'C4'], D: ['D3', 'A3', 'D4'], Am: ['A2', 'E3', 'A3'] };
    const STAB_BUILD = [[0, 2, 1], [6, 2, 0.85], [12, 2, 0.8]];
    const STAB_THEME = [[0, 2, 0.95], [6, 2, 0.7]];
    // Drums in half time: a kick on 1 and off the beat, the snare only on beat 3, low toms off the beat, a fill into each phrase.
    const KICK = { a: [[0, 1], [6, 0.85], [10, 0.6]], b: [[0, 1], [3, 0.6], [6, 0.85], [11, 0.55]], fill: [[0, 1], [6, 0.85]] };
    const TOM = {
      a: [[14, 'E2', 0.8]],
      b: [[12, 'A2', 0.6], [14, 'E2', 0.85]],
      fill: [[12, 'A2', 0.75], [13, 'G2', 0.8], [14, 'E2', 0.9], [15, 'E2', 1]],
    };
    const SNARE = { a: [[8, 0.95]], b: [[8, 0.95], [15, 0.32]], fill: [[8, 1]] };
    const BOOM = [1, 5, 9, 13, 17, 19];
    const kindOf = (b) => (isFill(b) ? 'fill' : b % 2 ? 'a' : 'b');
    // raid: the alarm, sixteenths between E5 and the half step above (F sharp over D), and tom fills
    const ALARM_VEL = [1, 0.5, 0.55, 0.6, 0.55, 0.6, 0.95, 0.55, 0.6, 0.55, 0.6, 0.55, 0.9, 0.6, 0.85, 0.65];
    const RAID_TOM = {
      odd: [[3, 'A2', 0.5], [11, 'A2', 0.55]],
      even: [[9, 'C3', 0.5], [10, 'C3', 0.56], [11, 'B2', 0.62], [13, 'A2', 0.7], [15, 'G2', 0.8]],
    };
    // late: full brass on the chord on every beat, a cymbal swell into each phrase and a crash on it
    const BRASS = { Em: ['E3', 'G3', 'B3'], F: ['F3', 'A3', 'C4'], G: ['G3', 'B3', 'D4'], C: ['E3', 'G3', 'C4'], D: ['D3', 'F#3', 'A3'], Am: ['E3', 'A3', 'C4'] };
    const BRASS_HITS = [[0, 3, 0.95], [4, 3, 0.62], [8, 3, 0.85], [12, 3, 0.66]];

    const horn = [], themeLow = [], figure = [], stab = [], kick = [], snare = [], tom = [], boom = [];
    const alarm = [], raidTom = [];
    const brass = [], swell = [], crash = [];
    for (let b = 1; b <= BARS; b++) {
      const ch = chords[b - 1], o = (b - 1) * BS, kind = kindOf(b), sh = SHAPE[b - 1];
      for (const [s, nm, len] of THEME[b - 1] || []) {
        const vel = (len >= 6 ? 0.95 : s === 0 ? 0.9 : 0.78) * sh;
        horn.push(N(o + s, M(nm), len, vel));
        if (b >= 13) themeLow.push(N(o + s, M(nm) - 12, len, vel * 0.75));
      }
      for (const [s, len, vel, which] of (isFill(b) ? OST_FILL : OST)) {
        const m = M(which === 'n' ? NEIGHBOUR[ch] : which === 'last' ? LAST[b - 1] : ROOT[ch]);
        figure.push(N(o + s, m, len, vel * sh));
        figure.push(N(o + s, m + 12, len, vel * sh * 0.5));
      }
      if (b >= 5) {
        for (const [s, len, vel] of (b <= 8 ? STAB_BUILD : STAB_THEME)) for (const nm of STAB[ch]) stab.push(N(o + s, M(nm), len, vel));
        if (b === 8) for (const nm of STAB.Em) stab.push(N(o + 14, M(nm), 2, 0.9));   // the push into the theme's entry
      }
      for (const [s, vel] of KICK[kind]) kick.push(N(o + s, null, 1, vel));
      for (const [s, vel] of SNARE[kind]) snare.push(N(o + s, null, 1, vel));
      for (const [s, nm, vel] of TOM[kind]) tom.push(N(o + s, M(nm), 1, vel));
      if (BOOM.includes(b)) boom.push(N(o, null, 1, b === 19 ? 0.9 : 1));
      // raid
      const lo = M('E5'), hi = M(ch === 'D' ? 'F#5' : 'F5');
      for (let s = 0; s < BS; s++) alarm.push(N(o + s, s % 2 ? hi : lo, 1, ALARM_VEL[s]));
      for (const [s, nm, vel] of RAID_TOM[b % 2 ? 'odd' : 'even']) raidTom.push(N(o + s, M(nm), 1, vel));
      // late
      for (const [s, len, vel] of BRASS_HITS) for (const nm of BRASS[ch]) brass.push(N(o + s, M(nm), len, vel));
      if (isFill(b)) swell.push(N(o + 8, null, 8, 1));
      if (isPhrase(b)) crash.push(N(o, null, 1, 0.9));
    }

    const WIN = {
      lead: [[0, 'E4', 2, 0.9], [2, 'E4', 1, 0.72], [3, 'F#4', 1, 0.8], [4, 'G#4', 4, 0.95], [8, 'B4', 4, 0.92], [12, 'A4', 2, 0.85], [14, 'B4', 2, 0.9], [16, 'E5', 12, 1]],
      brass: [[0, ['E3', 'B3'], 2, 0.85], [4, ['E3', 'G#3', 'B3'], 4, 0.85], [8, ['G#3', 'B3', 'E4'], 4, 0.85], [12, ['A3', 'C#4', 'E4'], 2, 0.85], [14, ['B3', 'D#4', 'F#4'], 2, 0.9], [16, ['E3', 'B3', 'E4', 'G#4'], 12, 0.95]],
      figure: [[0, 'E2', 2, 1], [2, 'E2', 1, 0.6], [3, 'E2', 1, 0.7], [4, 'E2', 2, 0.9], [6, 'E2', 2, 0.6], [8, 'E2', 2, 0.9], [10, 'E2', 2, 0.6], [12, 'A1', 2, 0.9], [14, 'B1', 2, 0.95]],
      strings: [[16, ['E2', 'B2'], 12, 0.9]],
      kick: [[0, null, 1, 1], [4, null, 1, 0.9], [8, null, 1, 0.9], [12, null, 1, 0.85], [14, null, 1, 0.9], [16, null, 1, 1]],
      snare: [[12, null, 1, 0.45], [13, null, 1, 0.6], [14, null, 1, 0.75], [15, null, 1, 0.9]],
      boom: [[16, null, 1, 1]],
      crash: [[16, null, 1, 0.9]],
    };
    const LOSE = {
      lead: [[0, 'C4', 4, 1], [4, 'B3', 2, 0.9], [6, 'A3', 2, 0.86], [8, 'G3', 2, 0.84], [10, 'F3', 2, 0.88], [12, 'E3', 16, 0.9]],
      low: [[0, 'C3', 4, 0.85], [4, 'B2', 2, 0.8], [6, 'A2', 2, 0.78], [8, 'G2', 2, 0.76], [10, 'F2', 2, 0.8], [12, 'E2', 16, 0.85]],
      strings: [[0, 'E2', 12, 0.7], [12, 'E2', 16, 0.9]],
      tom: [[0, 'A2', 1, 0.8], [4, 'G2', 1, 0.75], [8, 'F2', 1, 0.8]],
      boom: [[12, null, 1, 1]],
    };
    const MINOR = ['phrygian', 'naturalMinor'], LOOP_STEPS = BS * BARS;
    return {
      id: 'siege',
      name: 'Siege',
      about: 'Fast and driving: staccato low strings that never stop, kick and low toms in half time, brass stabs and a climbing horn theme in E Phrygian, 160 beats a minute.',
      spec,
      tonic: keys.phrygian.tonic,
      keys,
      chords,
      barKeys,
      parts: {
        horn: 'horn', themeLow: 'horn', figure: 'stringsStab', stab: 'brassStab', kick: 'kick', snare: 'snare', tom: 'tom', boom: 'warDrum',
        alarm: 'stringsHigh', raidTom: 'tom',
        brass: 'horn', swell: 'swell', crash: 'crash',
        lead: 'horn', strings: 'stringsLong', low: 'horn',
      },
      mix: {
        horn: 0.13, themeLow: 0.06, figure: 0.075, stab: 0.055, kick: 0.7, snare: 0.24, tom: 0.36, boom: 0.55,
        alarm: 0.035, raidTom: 0.3,
        brass: 0.045, swell: 0.08, crash: 0.08,
        lead: 0.13, strings: 0.06, low: 0.09,
      },
      // For the check: bars are counted from 1.
      form: {
        theme: 'horn', from: 9, motif: 9, echoes: [11, 13, 17, 18], climb: [17, 18, 19],
        bass: 'figure', drum: 'kick', chordPart: 'brass', lead: 'lead',
      },
      slots: {
        loop: { steps: LOOP_STEPS, keys: MINOR, parts: { horn, themeLow, figure, stab, kick, snare, tom, boom } },
        raid: { steps: LOOP_STEPS, keys: MINOR, parts: { alarm, raidTom } },
        late: { steps: LOOP_STEPS, keys: MINOR, parts: { brass, swell, crash } },
        win: { steps: 32, keys: ['major'], parts: stingParts(WIN) },
        lose: { steps: 32, keys: ['phrygian'], parts: stingParts(LOSE) },
      },
    };
  }

  // The track list, in order. The first is the default.
  const TRACK_DEFS = [siege(), warDrums()];

  // ================================================================================================================================
  // Compiled tracks: the frozen data plus the timing and the tables the scheduler reads
  // ================================================================================================================================
  function compile(def) {
    const spec = def.spec, beat = 60 / spec.bpm, six = beat / STEPS_PER_BEAT, barSteps = STEPS_PER_BEAT * spec.beatsPerBar;
    const loopSteps = barSteps * spec.bars;
    const slots = {}, chordTones = {};
    for (const id of SLOT_IDS) {
      const d = def.slots[id];
      slots[id] = { bars: d.steps / barSteps, steps: d.steps, keys: d.keys.slice(), parts: d.parts };
    }
    for (const ch of def.chords) chordTones[ch] = tonesOf(ch);
    const pack = deepFreeze({
      id: def.id, name: def.name, about: def.about, spec, tonic: def.tonic, keys: def.keys, chords: def.chords.slice(),
      barKeys: def.barKeys.slice(), chordTones, parts: def.parts, mix: def.mix, form: def.form, slots,
    });
    const byStep = {}, stingList = {};
    for (const id of ['loop', 'raid', 'late']) {
      const out = [];
      for (let k = 0; k < loopSteps; k++) out.push([]);
      for (const part of Object.keys(pack.slots[id].parts)) {
        for (const n of pack.slots[id].parts[part]) if (n.step >= 0 && n.step < loopSteps) out[n.step].push({ part, note: n });
      }
      byStep[id] = out;
    }
    for (const id of ['win', 'lose']) {
      const out = [], parts = pack.slots[id].parts;
      for (const part of Object.keys(parts)) for (const n of parts[part]) out.push({ part, note: n });
      stingList[id] = out.sort((a, b) => a.note.step - b.note.step);
    }
    return { id: def.id, spec, beat, six, bar: beat * spec.beatsPerBar, loopSteps, pack, byStep, stingList };
  }
  const COMPILED = TRACK_DEFS.map(compile);
  const BY_ID = {};
  for (const c of COMPILED) BY_ID[c.id] = c;
  const TRACKS = deepFreeze(COMPILED.map((c) => ({ id: c.id, name: c.pack.name, about: c.pack.about, spec: c.spec })));
  const PACKS = {};
  for (const c of COMPILED) PACKS[c.id] = c.pack;
  deepFreeze(PACKS);
  const SLOTS = deepFreeze([
    { id: 'loop', name: 'Battle loop', kind: 'loop', when: 'always, through the menu and the match', max: LOOP_SECONDS },
    { id: 'raid', name: 'Raid layer', kind: 'layer', when: 'while the line is inside either end zone', max: LOOP_SECONDS },
    { id: 'late', name: 'Late layer', kind: 'layer', when: 'from double damage to the end of the match', max: LOOP_SECONDS },
    { id: 'win', name: 'Win sting', kind: 'sting', when: 'you win', max: STING_MAX },
    { id: 'lose', name: 'Lose sting', kind: 'sting', when: 'you lose', max: STING_MAX },
  ]);

  // ================================================================================================================================
  // Instruments: each schedules one note into `d` at time t (f in Hz, dur in seconds, v the peak gain, vel the note's 0 to 1)
  // ================================================================================================================================
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function env(ctx, dest, t, attack, peak, end) {
    const n = ctx.createGain(), p = n.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + attack);
    p.exponentialRampToValueAtTime(FLOOR, end);
    n.connect(dest);
    return n;
  }
  function osc(ctx, dest, type, f, t, end) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.connect(dest);
    o.start(t);
    o.stop(end + 0.02);
    return o;
  }
  function biquad(ctx, dest, type, f, q, t) {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.setValueAtTime(f, t);
    b.Q.setValueAtTime(q, t);
    b.connect(dest);
    return b;
  }
  function noiseSrc(gr, dest, t, end, offset) {
    if (!gr.noise) return null;
    const s = gr.ctx.createBufferSource();
    s.buffer = gr.noise;
    s.connect(dest);
    s.start(t, offset);
    s.stop(end + 0.02);
    return s;
  }
  const noiseOffset = (idx) => ((((idx * 37) % 61) + 61) % 61) / 61 * 0.8;
  // A gain that rises to v, holds near it to `hold` and falls to the floor at `end` (attack is a linear ramp, the fall exponential).
  function held(ctx, dest, t, attack, v, hold, end) {
    const amp = ctx.createGain(), p = amp.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(v, t + attack);
    p.linearRampToValueAtTime(v * 0.85, Math.max(hold, t + attack + 0.01));
    p.exponentialRampToValueAtTime(FLOOR, Math.max(end, hold + 0.03, t + attack + 0.04));
    amp.connect(dest);
    return amp;
  }
  // Bowed strings: two detuned saws through a lowpass that moves from cut0 to cut1 over `sweep` seconds.
  function bowed(gr, d, t, f, v, attack, hold, release, cut0, cut1, sweep, cents) {
    const ctx = gr.ctx, end = hold + release;
    const lp = biquad(ctx, held(ctx, d, t, attack, v, hold, end), 'lowpass', cut0, 1.1, t);
    lp.frequency.exponentialRampToValueAtTime(cut1, t + sweep);
    for (const c of cents) osc(ctx, lp, 'sawtooth', f, t, end).detune.setValueAtTime(c, t);
  }

  const INSTRUMENTS = {
    warDrum(gr, d, t, f, dur, v, vel, idx) {   // a big low drum: body, skin, thump and slap, with a long tail
      const ctx = gr.ctx, end = t + 0.75 + 0.35 * vel;
      const amp = ctx.createGain(), p = amp.gain;
      p.setValueAtTime(0, t);
      p.linearRampToValueAtTime(v, t + 0.003);
      p.exponentialRampToValueAtTime(v * 0.45, t + 0.14);
      p.exponentialRampToValueAtTime(FLOOR, end);
      amp.connect(d);
      const body = osc(ctx, amp, 'sine', 80 + 12 * vel, t, end);
      body.frequency.exponentialRampToValueAtTime(52, t + 0.09);
      body.frequency.exponentialRampToValueAtTime(46, t + 0.5);
      const skin = osc(ctx, env(ctx, d, t, 0.002, v * 0.3, t + 0.32), 'sine', 150, t, t + 0.32);
      skin.frequency.exponentialRampToValueAtTime(78, t + 0.12);
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.002, v * 0.55, t + 0.16), 'lowpass', 260, 0.9, t), t, t + 0.16, noiseOffset(idx));
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.001, v * 0.16, t + 0.045), 'bandpass', 1100, 1.1, t), t, t + 0.045, noiseOffset(idx + 5));
    },
    kick(gr, d, t, f, dur, v, vel, idx) {      // a tight kick: a sine that drops fast from about 160 Hz to 44, a beater click, a thump
      const ctx = gr.ctx, end = t + 0.26 + 0.12 * vel;
      const amp = ctx.createGain(), p = amp.gain;
      p.setValueAtTime(0, t);
      p.linearRampToValueAtTime(v, t + 0.002);
      p.exponentialRampToValueAtTime(v * 0.55, t + 0.07);
      p.exponentialRampToValueAtTime(FLOOR, end);
      amp.connect(d);
      const body = osc(ctx, amp, 'sine', 150 + 25 * vel, t, end);
      body.frequency.exponentialRampToValueAtTime(58, t + 0.045);
      body.frequency.exponentialRampToValueAtTime(44, t + 0.22);
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.001, v * 0.22, t + 0.018), 'highpass', 2600, 0.7, t), t, t + 0.018, noiseOffset(idx + 7));
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.002, v * 0.3, t + 0.06), 'lowpass', 220, 0.9, t), t, t + 0.06, noiseOffset(idx + 11));
    },
    timpani(gr, d, t, f, dur, v, vel, idx) {   // pitched: settles onto f, two partials, a mallet thump, a long ring
      const ctx = gr.ctx, end = t + 0.6 + 0.8 * vel, mid = t + 0.55 + 0.3 * vel;
      const amp = ctx.createGain(), p = amp.gain;
      p.setValueAtTime(0, t);
      p.linearRampToValueAtTime(v, t + 0.004);
      p.exponentialRampToValueAtTime(v * 0.5, t + 0.18);
      p.exponentialRampToValueAtTime(FLOOR, end);
      amp.connect(d);
      osc(ctx, amp, 'sine', f * 1.04, t, end).frequency.exponentialRampToValueAtTime(f, t + 0.09);
      osc(ctx, env(ctx, d, t, 0.004, v * 0.32, mid), 'sine', f * 1.5, t, mid);
      osc(ctx, env(ctx, d, t, 0.004, v * 0.16, t + 0.35), 'sine', f * 1.99, t, t + 0.35);
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.002, v * 0.35, t + 0.06), 'lowpass', 500, 0.8, t), t, t + 0.06, noiseOffset(idx + 3));
    },
    stringsShort(gr, d, t, f, dur, v, vel) {   // a short bite: fast attack, the lowpass falls from about 1500 to 900 Hz
      bowed(gr, d, t, f, v, 0.008, t + Math.max(0.06, dur * 0.8), 0.09, 1000 + 500 * vel, 900, 0.12, [-8, 8]);
    },
    stringsLong(gr, d, t, f, dur, v) {         // a slow bow: the attack swells, the lowpass opens a little with it
      const attack = Math.min(0.3, Math.max(0.05, dur * 0.4));
      bowed(gr, d, t, f, v, attack, t + Math.max(dur, attack + 0.05), 0.45, 750, 1150, attack, [-11, 11]);
    },
    horn(gr, d, t, f, dur, v) {                // two detuned saws and a sine body through a lowpass that opens and settles
      const ctx = gr.ctx, hold = t + Math.max(dur, 0.14), end = hold + 0.16;
      const amp = ctx.createGain(), p = amp.gain;
      p.setValueAtTime(0, t);
      p.linearRampToValueAtTime(v, t + 0.05);
      p.exponentialRampToValueAtTime(v * 0.78, t + 0.12);
      p.linearRampToValueAtTime(v * 0.86, hold);                     // a slight swell through a long note
      p.exponentialRampToValueAtTime(FLOOR, end);
      amp.connect(d);
      const lp = biquad(ctx, amp, 'lowpass', Math.max(300, f * 1.6), 0.7, t);
      lp.frequency.exponentialRampToValueAtTime(Math.min(2600, Math.max(600, f * 7)), t + 0.06);
      lp.frequency.exponentialRampToValueAtTime(Math.min(1600, Math.max(700, f * 4)), t + 0.25);
      for (const c of [-6, 6]) osc(ctx, lp, 'sawtooth', f, t, end).detune.setValueAtTime(c, t);
      const body = ctx.createGain();
      body.gain.value = 0.4;
      body.connect(amp);
      osc(ctx, body, 'sine', f, t, end);
    },
    stringsStab(gr, d, t, f, dur, v, vel) {    // a harder bite: three saws, the lowpass snaps from 2000 to 3000 Hz down to 1100 in 70 ms
      bowed(gr, d, t, f, v, 0.004, t + Math.max(0.045, Math.min(dur * 0.55, 0.14)), 0.07, 2000 + 1000 * vel, 1100, 0.07, [-9, 0, 9]);
    },
    stringsHigh(gr, d, t, f, dur, v) {         // a high, bright string for the alarm: two saws through an open lowpass, very short
      bowed(gr, d, t, f, v, 0.005, t + Math.max(0.035, dur * 0.7), 0.05, 4200, 2800, 0.06, [-6, 6]);
    },
    brassStab(gr, d, t, f, dur, v) {           // a brass stab: two detuned saws and a sine body, the lowpass snaps open in 25 ms and closes
      const ctx = gr.ctx, hold = t + Math.max(0.08, Math.min(dur * 0.6, 0.22)), end = hold + 0.1;
      const amp = ctx.createGain(), p = amp.gain;
      p.setValueAtTime(0, t);
      p.linearRampToValueAtTime(v, t + 0.012);
      p.exponentialRampToValueAtTime(v * 0.6, t + 0.07);
      p.linearRampToValueAtTime(v * 0.5, hold);
      p.exponentialRampToValueAtTime(FLOOR, end);
      amp.connect(d);
      const lp = biquad(ctx, amp, 'lowpass', Math.max(400, f * 2), 1.4, t);
      lp.frequency.exponentialRampToValueAtTime(Math.min(4200, Math.max(1400, f * 9)), t + 0.025);
      lp.frequency.exponentialRampToValueAtTime(Math.min(1800, Math.max(600, f * 3)), t + 0.18);
      for (const c of [-9, 9]) osc(ctx, lp, 'sawtooth', f, t, end).detune.setValueAtTime(c, t);
      const body = ctx.createGain();
      body.gain.value = 0.35;
      body.connect(amp);
      osc(ctx, body, 'sine', f, t, end);
    },
    choir(gr, d, t, f, dur, v) {               // a soft pad: detuned saws through two vowel formants and a lowpass, slow attack
      const ctx = gr.ctx, attack = Math.min(0.6, Math.max(0.05, dur * 0.4)), hold = t + Math.max(dur, attack + 0.05), end = hold + 0.7;
      const amp = held(ctx, d, t, attack, v, hold, end);
      const f1 = biquad(ctx, amp, 'bandpass', 760, 3, t), f2 = biquad(ctx, amp, 'bandpass', 1180, 4, t), low = biquad(ctx, amp, 'lowpass', 900, 0.5, t);
      for (const c of [-12, 12]) {
        const o = osc(ctx, f1, 'sawtooth', f, t, end);
        o.connect(f2);
        o.connect(low);
        o.detune.setValueAtTime(c, t);
      }
    },
    snare(gr, d, t, f, dur, v, vel, idx) {     // seeded noise through a bandpass, and a short falling tone for the drum's body
      const ctx = gr.ctx, end = t + 0.11 + 0.09 * vel;
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.001, v, end), 'bandpass', 2300, 0.9, t), t, end, noiseOffset(idx));
      const o = osc(ctx, env(ctx, d, t, 0.001, v * 0.5, t + 0.09), 'triangle', 200, t, t + 0.09);
      o.frequency.exponentialRampToValueAtTime(150, t + 0.06);
    },
    tom(gr, d, t, f, dur, v, vel, idx) {       // a low tom: a sine that drops onto its pitch, and a short thump
      const ctx = gr.ctx, end = t + 0.45;
      const o = osc(ctx, env(ctx, d, t, 0.002, v, end), 'sine', f * 1.6, t, end);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.1);
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.001, v * 0.3, t + 0.05), 'lowpass', 700, 0.8, t), t, t + 0.05, noiseOffset(idx + 2));
    },
    swell(gr, d, t, f, dur, v) {               // a cymbal swell: noise through a rising highpass, getting louder to the next downbeat
      const ctx = gr.ctx, top = t + Math.max(0.2, Math.min(dur, 1.5)), end = top + 0.06;
      const amp = ctx.createGain(), p = amp.gain;
      p.setValueAtTime(FLOOR, t);
      p.exponentialRampToValueAtTime(v, top);
      p.exponentialRampToValueAtTime(FLOOR, end);
      amp.connect(d);
      const hp = biquad(ctx, amp, 'highpass', 1800, 0.7, t);
      hp.frequency.exponentialRampToValueAtTime(5500, top);
      noiseSrc(gr, hp, t, end, 0);
    },
    crash(gr, d, t, f, dur, v) {               // a long wash of highpassed noise
      const ctx = gr.ctx, end = t + 1.1;
      noiseSrc(gr, biquad(ctx, env(ctx, d, t, 0.002, v, end), 'highpass', 5200, 0.6, t), t, end, 0);
    },
  };

  // One buffer of seeded noise (an LCG), two seconds long, made once per context.
  function makeNoise(ctx) {
    if (typeof ctx.createBuffer !== 'function') return null;
    const rate = ctx.sampleRate > 0 ? ctx.sampleRate : 44100, len = Math.floor(rate * 2);
    const buf = ctx.createBuffer(1, len, rate), data = buf.getChannelData(0);
    let s = 0x2f6b1d35;
    for (let i = 0; i < len; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      data[i] = s / 2147483648 - 1;
    }
    return buf;
  }

  // ================================================================================================================================
  // State
  // ================================================================================================================================
  let cur = COMPILED[0];      // the current track
  let on = true;
  let running = false;        // the music is wanted (it sounds when audio is there)
  let loopWanted = false;     // the loop is wanted (false while a previewed sting plays alone)
  let scene = 'menu';
  let ended = false;          // match('end') came; set() is ignored until the next begin
  let volumeLevel = VOLUME_DEFAULT;
  let pending = { raid: false, late: false };
  let layers = { raid: false, late: false };
  let lastSet = null;         // audio time of the last set()
  let timer = null;
  let traceFn = null;
  let graph = null;           // { ctx, bus, out, noise }
  let grid = null;            // { tr, anchor, next, until, gen }: the loop's grid on its track; next is the next unscheduled sixteenth
  let ret = null;             // { at }: where the loop comes back after a match end
  let stings = [];            // { tr, slot, at, i, gen }
  let finishAt = null;        // a previewed sting: stop running after this audio time
  let dead = [];              // { gen, at }: silenced gains to disconnect after `at`

  function clockCtx() {
    try {
      const s = TWC.slotsSfx;
      if (!s || typeof s.context !== 'function') return null;
      const c = s.context();
      if (!c || typeof c !== 'object' || typeof c.currentTime !== 'number' || !isFinite(c.currentTime)) return null;
      return c;
    } catch (e) { return null; }
  }
  function hidden() {
    try { const d = g.document; return !!(d && d.hidden); } catch (e) { return false; }
  }
  // The context and the music bus when the music may sound, else null.
  function audio() {
    if (!on || TWC.capture === true || hidden()) return null;
    const ctx = clockCtx();
    if (!ctx || typeof ctx.createGain !== 'function' || typeof ctx.createOscillator !== 'function') return null;
    if (ctx.state === 'suspended' || ctx.state === 'closed') return null;
    let bus = null;
    try { bus = TWC.slotsSfx.bus('music'); } catch (e) { bus = null; }
    if (!bus || typeof bus !== 'object') return null;
    return { ctx, bus };
  }
  function applyVolume() {
    try { if (graph && graph.bus && graph.bus.gain) graph.bus.gain.value = volumeLevel; } catch (e) { /* the bus is not ours to break */ }
  }
  function ensureGraph(a) {
    if (graph && graph.ctx === a.ctx && graph.bus === a.bus) return graph;
    if (graph) { grid = null; stings = []; ret = null; dead = []; if (scene === 'end') scene = 'menu'; }
    const out = a.ctx.createGain();
    out.gain.value = 1;
    out.connect(a.bus);
    graph = { ctx: a.ctx, bus: a.bus, out, noise: makeNoise(a.ctx) };
    applyVolume();
    return graph;
  }
  function makeGen(gr) {
    const node = gr.ctx.createGain();
    node.gain.value = 1;
    node.connect(gr.out);
    const raid = gr.ctx.createGain(), late = gr.ctx.createGain();
    raid.gain.value = 1;
    late.gain.value = 1;
    raid.connect(node);
    late.connect(node);
    return { node, raid, late };
  }
  function fade(gen, now) {
    try {
      const p = gen.node.gain;
      if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(now); else p.cancelScheduledValues(now);
      p.setTargetAtTime(0, now, 0.015);
    } catch (e) { /* already gone */ }
  }
  function killGen(gen, now) {
    if (!gen) return;
    fade(gen, now);
    dead.push({ gen, at: now + 0.5 });
  }
  function cleanDead(now) {
    if (!dead.length) return;
    dead = dead.filter((d) => {
      if (now <= d.at) return true;
      try { d.gen.node.disconnect(); } catch (e) { /* already gone */ }
      return false;
    });
  }
  // Silences everything scheduled (a short fade), the tails of finished stings and runs included, and forgets the grid and the
  // stings. Makes no node.
  function silenceAll() {
    const c = clockCtx(), now = c ? c.currentTime : 0;
    if (graph && c === graph.ctx) {
      for (const d of dead) if (now <= d.at) fade(d.gen, now);
      if (grid) killGen(grid.gen, now);
      for (const st of stings) killGen(st.gen, now);
    }
    grid = null;
    stings = [];
    ret = null;
  }
  function ensureTimer() {
    try {
      if (timer === null && typeof g.setInterval === 'function') timer = g.setInterval(pump, TICK_MS);
    } catch (e) { timer = null; }
  }
  function clearTimer() {
    try { if (timer !== null && typeof g.clearInterval === 'function') g.clearInterval(timer); } catch (e) { /* nothing to clear */ }
    timer = null;
  }
  const off = () => ({ raid: false, late: false });

  // ================================================================================================================================
  // Scheduler
  // ================================================================================================================================
  function voice(gr, tr, part, n, t, dest, idx) {
    const inst = INSTRUMENTS[tr.pack.parts[part]];
    if (!inst) return 0;
    const v = Math.max(0.0002, GAIN * (tr.pack.mix[part] || 0) * n.vel);
    inst(gr, dest, t, n.midi == null ? 0 : hz(n.midi), n.len * tr.six, v, n.vel, idx);
    return 1;
  }
  function traced(tr, slot, layer, part, n, t, pass) {
    if (!traceFn) return;
    try {
      traceFn({ slot, layer, part, time: t, step: n.step, midi: n.midi, len: n.len, vel: n.vel, pass, track: tr.id });
    } catch (e) { /* a broken tracer never stops the music */ }
  }
  function applyLayers(gd, t) {
    for (const name of ['raid', 'late']) {
      if (pending[name] === layers[name]) continue;
      layers[name] = pending[name];
      if (!layers[name]) continue;
      const p = gd.gen[name].gain;
      p.cancelScheduledValues(t);
      p.setValueAtTime(name === 'raid' ? 0.35 : 0.6, t);
      p.linearRampToValueAtTime(1, t + gd.tr.beat * (name === 'raid' ? RAID_FADE_BEATS : LATE_FADE_BEATS));
    }
  }
  function scheduleStep(gr, gd, k, t) {
    const tr = gd.tr, s = k % tr.loopSteps, pass = Math.floor(k / tr.loopSteps);
    if (s % STEPS_PER_BEAT === 0) applyLayers(gd, t);
    let n = 0;
    for (const it of tr.byStep.loop[s]) { n += voice(gr, tr, it.part, it.note, t, gd.gen.node, k); traced(tr, 'loop', 'loop', it.part, it.note, t, pass); }
    if (layers.raid) for (const it of tr.byStep.raid[s]) { n += voice(gr, tr, it.part, it.note, t, gd.gen.raid, k); traced(tr, 'raid', 'raid', it.part, it.note, t, pass); }
    if (layers.late) for (const it of tr.byStep.late[s]) { n += voice(gr, tr, it.part, it.note, t, gd.gen.late, k); traced(tr, 'late', 'late', it.part, it.note, t, pass); }
    return n;
  }
  function newGrid(gr, at) {
    return { tr: cur, anchor: at, next: 0, until: Infinity, gen: makeGen(gr) };
  }
  function pumpLoop(gr, now, horizon) {
    let n = 0;
    for (let guard = 0; grid && guard < 4096; guard++) {
      const t = grid.anchor + grid.next * grid.tr.six;
      if (t >= grid.until) {
        if (!ret) break;
        dead.push({ gen: grid.gen, at: grid.until + 1.5 });
        grid = newGrid(gr, ret.at);
        ret = null;
        layers = off();
        pending = off();
        continue;
      }
      if (t >= horizon) break;
      if (t < now + LATE_EPS) {            // behind the clock: skip forward on the same grid, never play in the past
        grid.next = Math.max(grid.next + 1, Math.ceil((now + LATE_EPS - grid.anchor) / grid.tr.six));
        continue;
      }
      n += scheduleStep(gr, grid, grid.next, t);
      grid.next += 1;
    }
    return n;
  }
  function pumpStings(gr, now, horizon) {
    let n = 0;
    for (const st of stings) {
      const list = st.tr.stingList[st.slot];
      while (st.i < list.length) {
        const it = list[st.i], t = st.at + it.note.step * st.tr.six;
        if (t >= horizon) break;
        st.i += 1;
        if (t < now + LATE_EPS) continue;
        n += voice(gr, st.tr, it.part, it.note, t, st.gen.node, it.note.step);
        traced(st.tr, st.slot, 'sting', it.part, it.note, t, 0);
      }
    }
    stings = stings.filter((st) => {
      if (st.i < st.tr.stingList[st.slot].length) return true;
      dead.push({ gen: st.gen, at: st.at + STING_MAX + 0.5 });
      return false;
    });
    return n;
  }
  // The loop's next beat boundary that is not scheduled yet and not behind the clock.
  function nextBeatTime(now) {
    const tr = grid.tr;
    let k = Math.ceil(grid.next / STEPS_PER_BEAT) * STEPS_PER_BEAT;
    const min = Math.ceil((now + LATE_EPS - grid.anchor) / tr.beat) * STEPS_PER_BEAT;
    if (k < min) k = min;
    return grid.anchor + k * tr.six;
  }

  function pump() {
    try {
      if (!running) return 0;
      const a = audio();
      if (!a) return 0;
      const gr = ensureGraph(a), now = a.ctx.currentTime;
      cleanDead(now);
      if (scene === 'match') {
        if (lastSet === null) lastSet = now;
        else if (now - lastSet > SET_TIMEOUT) { scene = 'menu'; pending = off(); }
      }
      if (loopWanted && !grid) grid = newGrid(gr, now + LEAD_IN);
      const horizon = now + AHEAD;
      const n = pumpStings(gr, now, horizon) + pumpLoop(gr, now, horizon);
      if (scene === 'end' && !ret && grid && grid.until === Infinity && now >= grid.anchor) scene = 'menu';
      if (finishAt !== null && now >= finishAt && !stings.length) {
        if (grid) dead.push({ gen: grid.gen, at: now + 0.5 });
        grid = null;
        finishAt = null;
        running = false;
        scene = 'menu';
        clearTimer();
      }
      return n;
    } catch (e) { return 0; }
  }

  // ================================================================================================================================
  // Public functions
  // ================================================================================================================================
  function startLoop(sceneName) {
    silenceAll();
    const c = clockCtx();
    running = true;
    loopWanted = true;
    scene = sceneName;
    ended = false;
    finishAt = null;
    pending = off();
    layers = off();
    lastSet = sceneName === 'match' && c ? c.currentTime : null;
    ensureTimer();
    pump();
  }
  function halt() {
    silenceAll();
    running = false;
    loopWanted = false;
    scene = 'menu';
    ended = false;
    finishAt = null;
    lastSet = null;
    pending = off();
    layers = off();
    clearTimer();
  }
  function start() {
    try {
      if (running && loopWanted) { ensureTimer(); pump(); return true; }
      startLoop('menu');
      return true;
    } catch (e) { return false; }
  }
  function stop() {
    try { halt(); return true; } catch (e) { return false; }
  }
  function track() {
    try { return cur.id; } catch (e) { return COMPILED[0].id; }
  }
  function setTrack(id) {
    try {
      if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(BY_ID, id)) return false;
      const next = BY_ID[id];
      if (next === cur) return true;
      const wasLoop = running && loopWanted, was = scene, keepEnded = ended;
      silenceAll();
      cur = next;
      if (was === 'preview' || was === 'end') { halt(); return true; }
      if (!wasLoop) return true;               // stopped: the next start plays the new track
      // The loop restarts from bar 1 on the new track in the same scene. No node is made here: the next pump lays the new grid.
      running = true;
      loopWanted = true;
      scene = was;
      ended = keepEnded;
      finishAt = null;
      pending = off();
      layers = off();
      const c = clockCtx();
      lastSet = was === 'match' && c ? c.currentTime : null;
      if (on) ensureTimer();
      return true;
    } catch (e) { return false; }
  }
  function setOn(v) {
    try {
      const was = on;
      on = !!v;
      if (was && !on) {
        silenceAll();
        if (scene === 'end') scene = 'menu';
        layers = off();
        if (!loopWanted) { running = false; finishAt = null; scene = 'menu'; }
        clearTimer();
      } else if (!was && on && running) {
        ensureTimer();
        pump();
      }
      return on;
    } catch (e) { return on; }
  }
  function volume(x) {
    try {
      if (typeof x === 'number' && !isNaN(x)) {
        volumeLevel = Math.max(0, Math.min(1, x));
        applyVolume();
      }
      return volumeLevel;
    } catch (e) { return volumeLevel; }
  }
  function set(o) {
    try {
      if (ended || scene === 'preview' || !o || typeof o !== 'object') return false;
      const c = clockCtx();
      if (c) lastSet = c.currentTime;
      scene = 'match';
      pending = { raid: !!o.raid, late: !!o.late };
      return true;
    } catch (e) { return false; }
  }
  function match(kind, won) {
    try {
      if (kind === 'begin') { startLoop('match'); return true; }
      if (kind !== 'end' || ended) return false;
      ended = true;
      pending = off();
      const a = running ? audio() : null;
      if (!a || !grid || !graph || graph.ctx !== a.ctx || grid.until !== Infinity) {
        // Nothing is sounding: no sting; the loop starts again from bar 1 whenever the music can sound.
        silenceAll();
        layers = off();
        scene = 'menu';
        return true;
      }
      const tr = grid.tr, now = a.ctx.currentTime, endAt = nextBeatTime(now);
      scene = 'end';
      if (won === true || won === false) {
        const slot = won ? 'win' : 'lose';
        grid.until = endAt;
        stings.push({ tr, slot, at: endAt, i: 0, gen: makeGen(graph) });
        ret = { at: endAt + tr.pack.slots[slot].steps * tr.six + tr.bar };
      } else {
        grid.until = endAt + tr.bar;
        const p = grid.gen.node.gain;
        p.setValueAtTime(1, endAt);
        p.linearRampToValueAtTime(0, endAt + tr.bar);
        ret = { at: endAt + 2 * tr.bar };
      }
      pump();
      return true;
    } catch (e) { return false; }
  }
  function playSting(id) {
    const a = audio();
    stings.forEach((st) => killGen(st.gen, a ? a.ctx.currentTime : 0));
    stings = [];
    ret = null;
    ended = false;
    pending = off();
    if (!a) { silenceAll(); running = false; loopWanted = false; finishAt = null; scene = 'menu'; return true; }
    const gr = ensureGraph(a), now = a.ctx.currentTime;
    let at = now + LEAD_IN;
    if (grid && grid.until === Infinity && loopWanted && running) {
      at = nextBeatTime(now);
      grid.until = at;
    } else if (grid) {
      killGen(grid.gen, now);
      grid = null;
    }
    running = true;
    loopWanted = false;
    scene = 'preview';
    stings.push({ tr: cur, slot: id, at, i: 0, gen: makeGen(gr) });
    finishAt = at + STING_MAX;
    ensureTimer();
    pump();
    return true;
  }
  function preview(slotId) {
    try {
      if (slotId === 'loop') { startLoop('preview'); return true; }
      if (slotId === 'raid' || slotId === 'late') {
        if (!running || !loopWanted || ended || (grid && grid.until !== Infinity)) startLoop('preview');
        scene = 'preview';
        pending[slotId] = true;
        ensureTimer();
        pump();
        return true;
      }
      if (slotId === 'win' || slotId === 'lose') return playSting(slotId);
      return false;
    } catch (e) { return false; }
  }
  function state() {
    try {
      let bar = 0, beat = 0;
      const c = clockCtx();
      if (c && grid && audio()) {
        const tr = grid.tr, now = c.currentTime, t = now - grid.anchor;
        if (t >= 0 && now < grid.until) {
          bar = (Math.floor(t / tr.bar) % tr.spec.bars) + 1;
          beat = (Math.floor(t / tr.beat) % tr.spec.beatsPerBar) + 1;
        }
      }
      return { on, running, scene, bar, beat, layers: { raid: layers.raid, late: layers.late }, track: cur.id };
    } catch (e) {
      return { on: true, running: false, scene: 'menu', bar: 0, beat: 0, layers: { raid: false, late: false }, track: COMPILED[0].id };
    }
  }
  function trace(fn) {
    try { traceFn = typeof fn === 'function' ? fn : null; return true; } catch (e) { return false; }
  }

  TWC.slotsTune = {
    TRACKS,
    PACKS,
    SLOTS,
    get SPEC() { return cur.spec; },
    get PACK() { return cur.pack; },
    get on() { return on; },
    track,
    setTrack,
    setOn,
    volume,
    start,
    stop,
    match,
    set,
    preview,
    state,
    pump,
    trace,
  };
})(globalThis);
