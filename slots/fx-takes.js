/* Tower slots: Meteor (concept sheet 11): fx-takes.js, the six takes (plan .plans/ltw-sheet-11-meteor-fireball.md, step 2, "Contract
   T"; the first sound versions were plan .plans/ltw-fireball-sound-and-cost.md, step 2, "Contract N"; the Meteor's three hit looks and
   its four sounds are plan .plans/ltw-meteor-hit-looks-and-sounds.md, steps 2 and 3, "Contract L" and "Contract S"). The card is the
   Meteor across the sky (mt-streak); the other five takes stay as they were, to compare. A classic script: nothing runs at load but
   building the tables; it needs sheet 7's engine.js loaded first
   (TWC.hash, TWC.seg, TWC.ease, TWC.lob, the themes; every one has a local fallback, so a missing helper never throws) and reads
   TWC.slotsView.layout (the gates, their rects and the dock) and TWC.slotsSfx (the sound) only when they are called. The stage
   (fx-stage.js) calls it; without this file the stage plays its placeholder.

   What a take is. One way the new card could look when it hits the enemy gate, drawn over the real match screen on both phones:
   phone 'cast' (you at the bottom throw at the top gate) and phone 'hit' (the Rival at the top throws at your bottom gate). Each
   take has anticipation (a gather, a wind-up or a warning), a travel big enough to read from either end of the screen, a hard
   impact (a two-frame white flash, rings, flames and sparks or rock chips and dust, a whole-phone shake) and a readable
   aftermath (a scorch or a crater on the gate that fades before the take ends). At the impact the stage writes the real damage,
   so the view's own gate flash, gate shake, "-n" pop, cracks and gate sounds land on the same frame (every hit time below is a
   multiple of 0.1 s, the rules' tick). The "-n" number is left to the view: its pop already reads "-10" (or "-3", "-4") by the HP
   bar, and "-n" in the shield's colour by the shield bar when a Gate shield soaks it, so a second number from here would double it.

   The six takes (TAKES, in this order; times in seconds after the cast; R is the impact's size in px; shake in px):
     fb-lob     Fireball, lobbed. Gather 0 to 0.35 at the caster's gate, then a high slow arc (0.35 to 1.7, height 130 px), the
                ball biggest at the top of the arc, a flame tail, falling embers, its ground shadow sliding under it. Hit 10 at 1.7.
                R 54, shake 5. End 4.1.
     fb-shot    Fireball, straight shot. Wind-up 0 to 0.5 (the ball swells, sparks are sucked in, a recoil back), a muzzle blast,
                then a flat streak (0.5 to 0.9) with a long tail, speed lines and a scorch line on the lane that fades. Hit 10 at
                0.9. The biggest burst of the fireballs: R 74, shake 7.5, a light white wash over the whole phone. End 3.3.
     fb-curve   Fireball, wide curve. Gather 0 to 0.3, then a curve (0.3 to 1.7) that leaves the gate to the right, swings out past
                the lane's right edge (x 300 to 323 for about 40% of the flight) and hooks back onto the gate from the side, the
                tail tracing the curve. Hit 10 at 1.7. R 54, shake 5. End 4.1.
     mt-drop    Meteor, straight down. Warning 0 to 0.9: a dark round shadow and a dashed ring grow on the target gate and a flare
                rises from the caster's gate. The rock appears large and faint over the gate at 0.9 and shrinks fast onto it (scale
                5 to 1 by 1.3, as a thing falling away from the viewer), zoom lines round it, the shadow tightening to meet it. The
                same picture on both phones. Hit 10 at 1.3. R 66, shake 6. End 3.7.
     mt-streak  Meteor, across the sky (the card). A glint at the corner of the caster's end (0 to 0.2), then the rock enters at that
                corner (bottom left on 'cast', top right on 'hit'), crosses the whole board on a diagonal high up (0.2 to 1.4; large,
                scale 1.9 to 1.05, a fiery edge, a smoke trail that stays in the air, its shadow racing along the ground under it) and
                comes down on the gate. No aiming ring on the target. Hit 10 at 1.4. R 74, shake 7.5, the white wash. The hit is the
                picked look's (LOOKS below): dust, rising smoke, a flame burst, rock chips and sparks together, in the amounts of
                LOOK_MIX. No crater: with no shield the fireball's scorch is left on the gate and fades. End 3.8.
     mt-shower  Meteor shower. A flare from the caster's gate, then three smaller rocks, each with its own growing shadow (0.5 s
                before its hit) and a quick straight-down drop (the last 0.4 s, falling 70 px and shrinking 2.4 to 1), landing on
                the left (x -42), the right (x +42), then the middle of the gate. Hits 3 at 0.7, 3 at 0.9, 4 at 1.2 (0.2 then 0.3
                apart: the plan's 0.25 is not a multiple of the rules' 0.1 s tick). R 34, 34, 44; shake 2.5, 2.5, 3.5. End 3.6.
   Every take's end is its last hit plus 2.4 s, inside the stage's aftermath (last hit plus 2.5), so the cycle length is unchanged.
   On a Gate shield (opts.shield true; the stage soaks every hit in its shield of 15): each impact is a hit on the shield, a dome in
   the shield's colour over the gate with ripples from the point of impact, half the flames or a third of the chips (on mt-streak
   every count of its look halved, rounded up, and the flames at 0.65 of the look's size), smoke and sparks in the ice colours, no
   scorch or crater (the gate is not touched). The five other takes also play a lighter clang on a shield; the Meteor (mt-streak)
   does not: its hit sounds exactly as it does with no shield (below).

   The Meteor's hit looks (Contract L). LOOKS, in this order, 'rock' (Rock first) picked at load; LOOK_MIX holds the amounts, one row a look:
     full  Full        every part at full strength
     fire  Fire first  flames and smoke lead, the dust cut back
     rock  Rock first  the old rock hit with a short, small flame
   A row: dust (blobs rolling out along the ground), chips (rock chips thrown up), flame (blobs in the burst), size (multiplies the
   blob radius the fireballs' burst uses; the Meteor's R is 74 against the lob's 54), life (the burst's life in seconds), smoke (puffs
   rising), sparks, ring (the ground ring's colour: 'gold' or 'dirt'). Drawn back to front: the scorch, the smoke left in the air by
   the flight, the ground ring, dust, rising smoke, the flame burst, rock chips, sparks, the ring in the air, the glow, the white flash
   (and the wash). Each piece is the same drawing the other takes' hits use (impact), so only the counts, size and life differ.

   Contract (TWC.fxTakes):
     TAKES                  frozen [{ id, name, family ('fireball' | 'meteor'), about, hitAt: [{ t, dmg }], end }], the order above;
                            each take's damage sums to 10
     get(id)                the take with that id, or null
     geom(view)             the points a take needs, fresh each call: { gate: [{ x, y }, { x, y }] (side 0 yours, 1 theirs), rect:
                            [gateRect(0), gateRect(1)], shieldBar: [two rects], lane: { x0, x1, cx } (view.board's edges, else the
                            house lane 240: 60 and 300), hud (36, the HUD's height), dockY (500), screen: { x0: 0, y0: 0, x1: 360,
                            y1: dockY } (the screen box above the dock) }; gate, rect, shieldBar, hud and dockY from
                            TWC.slotsView.layout when it is loaded, else the house numbers (gates y 462 and 78, rects 100 x 418 and
                            100 x 34, 160 x 70)
     path(id, phone, k)     the body's screen point at flight progress k (0 to 1, clamped): { x, y, z, scale }, x and y where the body
                            is drawn, z its height above its ground point (its shadow is at x, y + z), scale its drawn size factor;
                            for the shower, the first rock. phone 'hit' casts from side 1, anything else from side 0. The geometry
                            is geom(null)'s, the same the drawing uses on the lane 240 board: draw places the body at
                            path(prog(t)) with the take's own easing of time into progress (PROG below). Unknown id: null.
                            Every fireball starts at the caster's gate centre moved 22 px toward the field (inside its gate rect);
                            every take ends on the target's gate (the shower's rocks at x -42, +42 and 0 from its centre).
     draw(ctx, th, id, phone, c, opts)   draws take id at c seconds after the cast; nothing when c < 0, c >= end or the id is
                            unknown. opts { shield, view, caster (0 | 1; else from phone), ... } as the stage passes them. Pure:
                            everything is a function of its arguments and the picked look (no state between frames, TWC.hash
                            for every scatter, never the system random); save and restore balanced (one save round the whole take, restored in a finally); a
                            missing theme draws in the toy palette, a missing view uses the house lane.
     shake(id, c)           { x, y } px: zero before the first hit and from end on; then per hit a shake of the take's size that
                            decays over 0.35 s (quadratic), summed over hits
     sound(id, phone, c0, c1, o)   plays the cues whose moment lies in [c0, c1), from phone 'cast' only (the stage calls it on both
                            phones; the other stays silent so nothing doubles). o (optional, added by step 2's stage edit):
                            { shield (a lighter clang on the Gate shield for the five other takes; the Meteor ignores it and sounds the
                            same with or without a shield), speed (1 or 0.5; the lead-in, flight and warning sounds
                            stretch to match, the hits do not) }. Which cues play: on a take of SOUND_TAKES (the Meteor), the
                            picked version's (below); on the other five, whatever is picked, their first sound (CUES): a gather
                            swell or a warning, a launch whoomph or a glint, a flight whoosh (a whistle for the rocks), an impact
                            boom (a low sine thump plus a noise burst) or, on a shield, a lighter metallic clang. Made live with
                            WebAudio on TWC.slotsSfx.context() into TWC.slotsSfx.bus('sfx'), no audio files, no timers (everything
                            is scheduled on the audio clock). Silent when the sfx script is missing or off, there is no context, it
                            is not running, or TWC.capture is true; never throws.
     SOUNDS                 frozen [{ id, name, about }], the Meteor's sound versions in this order (Contract S): 'crash' Crash,
                            'crash-heavy' Crash, heavier, 'crash-whoomph' Crash and whoomph, 'crash-burn' Crash and burn
     SOUND_TAKES            frozen ['mt-streak'], the takes the picked version plays on
     soundPick(id)          picks a version (false for an unknown id, the pick unchanged); soundPicked reads it (a getter); the
                            first of SOUNDS ('crash') at load
     LOOKS                  frozen [{ id, name, about }], the Meteor's hit looks in this order (Contract L): 'full' Full, 'fire'
                            Fire first, 'rock' Rock first
     LOOK_TAKES             frozen ['mt-streak'], the takes the picked look draws on
     lookPick(id)           picks a look (false for an unknown id, the pick unchanged); lookPicked reads it (a getter); 'rock'
                            (Rock first) at load
     LOOK_MIX               frozen { <look id>: { dust, chips, flame, size, life, smoke, sparks, ring } }, the amounts (for the check)
     hush()                 fades out within 0.05 s every voice this file is still playing or has scheduled (its last gain held at
                            the moment and ramped to 0 over 0.04 s, its source stopped at 0.05 s), then forgets them; never throws
     PROG(id, u)            the take's progress k for its flight's time fraction u (exported for the check)
     SPEC                   the timings and sizes above, frozen (for the check)

   The four Meteor sounds (no oscillator anywhere: every voice is a noise buffer through a highpass of 110 Hz or more, more filters,
   an optional flutter, which is a gain curve set from seeded values with setValueCurveAtTime, and an envelope gain). Timed from the
   take's own SPEC, the same lead-in, launch and flight for all four: a lead-in over pre (a rising breath of white noise, its lowpass
   opening 500 to 2000 Hz, under a swell of brown noise below 450 Hz), a launch at fly[0] (a fwoomp: brown noise, lowpass opening 380
   to 900 Hz in 60 ms, 0.32 s, at size 0.6), a flight over fly (an airy rush: brown noise 500 to 1000 Hz with hardly a flutter and a
   wide band of white noise opening 1400 to 2200 Hz, growing exponentially to its peak 0.16 s before the hit and silent from 0.05 s
   before it), and the hit at fly[1], never stretched. The hits are lists of layers in HITS, one layer a line:
     crash          a gritty crack above 1.5 kHz (gone by 50 ms), a hard thud of brown noise below 450 Hz (attack 6 ms, gone by 0.6 s),
                    a knock at 450 Hz, debris (a seeded buffer of grains thinning out over about a second, 500 Hz to 4 kHz) from 30 ms
                    to 1.33 s over a short fluttering rumble below 600 Hz
     crash-heavy    crash with the thud gone by 0.9 s, the rumble running to 1.4 s, and one more low thud of brown noise below 280 Hz
                    (attack 12 ms, gone by 0.8 s)
     crash-whoomph  crash plus a bloom of brown noise (attack 60 ms, lowpass opening 500 to 1000 Hz, a light flutter, burnt down by
                    0.9 s) and a fluttering band of flame at 750 Hz
     crash-burn     crash plus fire on the gate from 0.15 s to 1.6 s: a fluttering bed of brown noise below 700 Hz, a fluttering hiss
                    at 900 Hz and crackle above 1.2 kHz
   A hit on a Gate shield sounds exactly like a hit with no shield: the same layers of the same version, the same levels, the same
   length (Baz, 2026-12-12). Only the drawing of a shielded hit differs (the dome and ripples).
   Filters on a hit hold or open (only a lowpass moves, and only up), none is resonant (Q 0.8 or less), every hit's loud part sits
   between about 150 and 900 Hz with the top only in a crack, crackle, debris or the fizz, and every voice ends before the take does.
   This file keeps per audio context: the first sound's seeded noise buffer (2 s), the versions' three more buffers (brown 4 s, crackle
   4 s, debris 1.4 s, each seeded and made the first time a version needs it), and the list of voices for hush(); and two picks, the
   sound version and the hit look.
   The only global this file adds is TWC.fxTakes. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2;
  const W = 360, H = 640;
  const EPS = 1e-6;
  const FLASH = 0.03;          // the white flash on the gate: two frames at 60 a second
  const SHAKE_T = 0.35;        // each hit's shake decays over this long

  /* ------------------------------------------------------------------ the takes */
  function take(id, name, family, about, hits, end) {
    return Object.freeze({ id, name, family, about, hitAt: Object.freeze(hits.map((h) => Object.freeze({ t: h[0], dmg: h[1] }))), end });
  }
  const TAKES = Object.freeze([
    take('fb-lob', 'Fireball, lobbed', 'fireball',
      'A fireball swells at the gate, then sails high over the lane and drops onto the enemy gate in a burst of flame.',
      [[1.7, 10]], 4.1),
    take('fb-shot', 'Fireball, straight shot', 'fireball',
      'The fireball winds up at the gate, then streaks flat and fast down the lane and slams into the enemy gate, scorching the ground.',
      [[0.9, 10]], 3.3),
    take('fb-curve', 'Fireball, wide curve', 'fireball',
      'The fireball leaves the gate to one side, swings out past the edge of the lane and hooks back onto the enemy gate.',
      [[1.7, 10]], 4.1),
    take('mt-drop', 'Meteor, straight down', 'meteor',
      'A dark shadow grows on the enemy gate as a warning, then a big rock falls straight down onto it.',
      [[1.3, 10]], 3.7),
    take('mt-streak', 'Meteor, across the sky', 'meteor',
      'A huge rock flies in from behind the caster, crosses the whole sky with its shadow racing below and crashes onto the enemy gate in rock and flame.',
      [[1.4, 10]], 3.8),
    take('mt-shower', 'Meteor shower', 'meteor',
      'Three smaller rocks rain down one after another and hit the left, the right and then the middle of the enemy gate.',
      [[0.7, 3], [0.9, 3], [1.2, 4]], 3.6),
  ]);
  const BY_ID = {};
  for (const t of TAKES) BY_ID[t.id] = t;
  function get(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null; }

  // timings and sizes per take (seconds after the cast; px). pre: gather, wind-up or warning; fly: the flight, ending on the hit.
  const SPEC = Object.freeze({
    'fb-lob': Object.freeze({ fire: true, pre: [0, 0.35], fly: [0.35, 1.7], R: 54, ball: 15, shake: 5, arc: 130 }),
    'fb-shot': Object.freeze({ fire: true, pre: [0, 0.5], fly: [0.5, 0.9], R: 74, ball: 15, shake: 7.5, wash: true }),
    'fb-curve': Object.freeze({ fire: true, pre: [0, 0.3], fly: [0.3, 1.7], R: 54, ball: 14, shake: 5 }),
    'mt-drop': Object.freeze({ fire: false, pre: [0, 0.9], fly: [0.9, 1.3], R: 66, rock: 19, shake: 6 }),
    'mt-streak': Object.freeze({ fire: false, pre: [0, 0.2], fly: [0.2, 1.4], R: 74, rock: 17, shake: 7.5, wash: true, Z: 120 }),
    'mt-shower': Object.freeze({
      fire: false, fall: 0.4, warn: 0.5,
      rocks: Object.freeze([
        Object.freeze({ dx: -42, hit: 0.7, R: 34, rock: 11, shake: 2.5 }),
        Object.freeze({ dx: 42, hit: 0.9, R: 34, rock: 11, shake: 2.5 }),
        Object.freeze({ dx: 0, hit: 1.2, R: 44, rock: 13, shake: 3.5 }),
      ]),
    }),
  });

  /* ------------------------------------------------------------------ small helpers (engine first, local fallback) */
  function isFn(v) { return typeof v === 'function'; }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function c01(v) { v = num(v, 0); return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(n) {
    if (isFn(TWC.hash)) return TWC.hash(n);
    const s = Math.sin(num(n, 0) * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function seg(t, a, b) {
    if (isFn(TWC.seg)) return TWC.seg(t, a, b);
    if (b <= a) return t >= b ? 1 : 0;
    return c01((t - a) / (b - a));
  }
  const EASE0 = {
    inQuad: (t) => { t = c01(t); return t * t; },
    outQuad: (t) => { t = c01(t); return 1 - (1 - t) * (1 - t); },
    outCubic: (t) => { t = 1 - c01(t); return 1 - t * t * t; },
    outBack: (t) => { t = c01(t); const a = 1.70158, b = a + 1; return 1 + b * Math.pow(t - 1, 3) + a * Math.pow(t - 1, 2); },
  };
  function ease(name, t) { const E = TWC.ease && isFn(TWC.ease[name]) ? TWC.ease : EASE0; return num(E[name](t), c01(t)); }
  function lob(x0, y0, x1, y1, k, h) {
    if (isFn(TWC.lob)) { const p = TWC.lob(x0, y0, x1, y1, k, h); if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) return p; }
    k = c01(k);
    return { x: lerp(x0, x1, k), y: lerp(y0, y1, k), z: 4 * h * k * (1 - k) };
  }

  // the toy palette, the fallback for every key this file reads
  const TOY = {
    ink: '#2b2238', white: '#ffffff', spark: '#ffe54d', gold: '#ffc83a', goldDark: '#c98f12', copper: '#e0913f', foe: '#f2685a',
    foeDark: '#a9443a', hpLow: '#ff5b4b', smoke: '#f1ede8', stone: '#ddd3c4', stoneDark: '#a79a87', dirt: '#b98a55',
    shield: '#409dff', ice: '#eefcff', frost: '#c4f1ff',
  };
  function pal(th) {
    const c = th && th.c && typeof th.c === 'object' ? th.c : TWC.themes && TWC.themes.toy && TWC.themes.toy.c ? TWC.themes.toy.c : {};
    const out = {};
    for (const k in TOY) out[k] = typeof c[k] === 'string' && c[k] ? c[k] : TOY[k];
    return out;
  }

  /* ------------------------------------------------------------------ geometry */
  const HOUSE = {
    gate: [{ x: 180, y: 462 }, { x: 180, y: 78 }],
    rect: [{ x: 100, y: 418, w: 160, h: 70 }, { x: 100, y: 34, w: 160, h: 70 }],
    shieldBar: [{ x: 136, y: 441, w: 88, h: 12 }, { x: 136, y: 57, w: 88, h: 12 }],
    lane: { x0: 60, x1: 300 }, hud: 36, dockY: 500,
  };
  function okPt(p) { return !!p && Number.isFinite(p.x) && Number.isFinite(p.y); }
  function okRect(r) { return okPt(r) && Number.isFinite(r.w) && Number.isFinite(r.h); }
  function rectOf(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function geom(view) {
    const G = {
      gate: HOUSE.gate.map((p) => ({ x: p.x, y: p.y })),
      rect: HOUSE.rect.map(rectOf),
      shieldBar: HOUSE.shieldBar.map(rectOf),
      lane: { x0: HOUSE.lane.x0, x1: HOUSE.lane.x1, cx: 180 },
      hud: HOUSE.hud, dockY: HOUSE.dockY,
      screen: { x0: 0, y0: 0, x1: W, y1: HOUSE.dockY },
    };
    const L = TWC.slotsView && TWC.slotsView.layout;
    if (L && typeof L === 'object') {
      try {
        for (const s of [0, 1]) {
          const p = Array.isArray(L.gate) ? L.gate[s] : null;
          if (okPt(p)) G.gate[s] = { x: p.x, y: p.y };
          if (isFn(L.gateRect)) { const r = L.gateRect(s); if (okRect(r)) G.rect[s] = rectOf(r); }
          if (isFn(L.shieldBar)) { const r = L.shieldBar(s); if (okRect(r)) G.shieldBar[s] = rectOf(r); }
        }
        if (L.hud && Number.isFinite(L.hud.h)) G.hud = L.hud.h;
        if (L.dock && Number.isFinite(L.dock.y)) G.dockY = L.dock.y;
      } catch (e) { /* the house numbers stand */ }
    }
    const b = view && typeof view === 'object' ? view.board : null;
    if (b && Number.isFinite(b.x0) && Number.isFinite(b.x1) && b.x1 > b.x0) { G.lane.x0 = b.x0; G.lane.x1 = b.x1; }
    G.lane.cx = (G.lane.x0 + G.lane.x1) / 2;
    G.screen.y1 = G.dockY;
    return G;
  }
  // the caster's and target's gates, the way toward the target (dir -1 up the screen, +1 down) and the fireball's start S
  function ends(G, caster) {
    const cs = caster === 1 ? 1 : 0, tg = 1 - cs, A = G.gate[cs], B = G.gate[tg], dir = B.y < A.y ? -1 : 1;
    return { cs, tg, A, B, dir, S: { x: A.x, y: A.y + dir * 22 } };
  }
  function casterOf(phone, opts) {
    if (opts && (opts.caster === 0 || opts.caster === 1)) return opts.caster;
    return phone === 'hit' ? 1 : 0;
  }

  // the take's progress k for its flight's time fraction u (each reaches 1 at u = 1; most speed up into the hit)
  function PROG(id, u) {
    u = c01(u);
    switch (id) {
      case 'fb-lob': return 0.55 * u + 0.45 * u * u;
      case 'fb-shot': return 0.75 * u + 0.25 * u * u;
      case 'fb-curve': return 0.6 * u + 0.4 * u * u;
      case 'mt-streak': return 0.7 * u + 0.3 * u * u;
      default: return u;
    }
  }
  function bez(a, b, c, d, k) { const m = 1 - k; return m * m * m * a + 3 * m * m * k * b + 3 * m * k * k * c + k * k * k * d; }
  // the shower's rock i at progress k: a quick drop of 70 px onto its spot, shrinking 2.4 to 1
  function showerAt(G, caster, i, k) {
    k = c01(k);
    const e = ends(G, caster), r = SPEC['mt-shower'].rocks[i] || SPEC['mt-shower'].rocks[0];
    const z = 70 * (1 - k);
    return { x: e.B.x + r.dx, y: e.B.y - z, z, scale: 2.4 / (1 + 1.4 * k * k) };
  }
  // the body's screen point at progress k (see path in the header)
  function pathOf(id, G, caster, k) {
    k = c01(k);
    const e = ends(G, caster), S = e.S, B = e.B, dir = e.dir;
    switch (id) {
      case 'fb-lob': {
        const q = lob(S.x, S.y, B.x, B.y, k, SPEC['fb-lob'].arc);
        return { x: q.x + 14 * Math.sin(PI * k), y: q.y - q.z, z: q.z, scale: 1 + 0.55 * Math.sin(PI * k) };
      }
      case 'fb-shot': {
        const z = 8 * (1 - k);
        return { x: lerp(S.x, B.x, k), y: lerp(S.y, B.y, k) - z, z, scale: 1.1 };
      }
      case 'fb-curve': {
        const half = (G.lane.x1 - G.lane.x0) / 2, side = 1;
        const x = bez(S.x, S.x + side * (half + 50), B.x + side * (half + 90), B.x, k);
        const gy = bez(S.y, S.y + dir * 90, B.y - dir * 130, B.y, k);
        const z = 26 * Math.sin(PI * k);
        return { x, y: gy - z, z, scale: 1 + 0.2 * Math.sin(PI * k) };
      }
      case 'mt-drop': {
        const z = 34 * (1 - k);
        return { x: B.x, y: B.y - z, z, scale: 5 / (1 + 4 * k * k) };
      }
      case 'mt-streak': {
        const Z = SPEC['mt-streak'].Z;
        // drawn start: a corner on the caster's end (bottom left when the caster is at the bottom, top right when at the top)
        const D0 = dir < 0 ? { x: -40, y: 585 } : { x: W + 40, y: -30 };
        const gx = lerp(D0.x, B.x, k), gy = lerp(D0.y + Z, B.y, k), z = Z * Math.pow(1 - k, 1.3);
        return { x: gx, y: gy - z, z, scale: 1.05 + 0.85 * (1 - k) };
      }
      case 'mt-shower': return showerAt(G, caster, 0, k);
      default: return null;
    }
  }
  function path(id, phone, k) {
    if (!get(id)) return null;
    return pathOf(id, geom(null), phone === 'hit' ? 1 : 0, num(k, 0));
  }

  /* ------------------------------------------------------------------ drawing pieces (raw canvas calls; alpha by globalAlpha) */
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); }
  function fillA(ctx, col, a) {
    if (!(a > 0.002)) return;
    ctx.globalAlpha = c01(a); ctx.fillStyle = col; ctx.fill();
  }
  function strokeA(ctx, col, a, lw) {
    if (!(a > 0.002)) return;
    ctx.globalAlpha = c01(a); ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.3, lw); ctx.stroke();
  }
  function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }

  // a soft ground shadow: two ink ellipses, faint enough that the units under it still read
  function shadowBlob(ctx, P, x, y, rx, a) {
    if (!(rx > 0.5)) return;
    ell(ctx, x, y, rx * 1.3, rx * 0.52); fillA(ctx, P.ink, a * 0.45);
    ell(ctx, x, y, rx, rx * 0.4); fillA(ctx, P.ink, a);
  }

  // the fireball: a halo, an ink silhouette, flame licks, a copper body, a gold heart, a spark core and a shine
  function fireBall(ctx, P, x, y, r, t) {
    if (!(r > 0.6)) return;
    circle(ctx, x, y, r * 1.8); fillA(ctx, P.gold, 0.2);
    circle(ctx, x, y, r * 1.38); fillA(ctx, P.spark, 0.22);
    const licks = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + t * 5.5, rr = r * (0.4 + 0.12 * Math.sin(t * 31 + i * 1.7));
      licks.push({ x: x + Math.cos(a) * r * 0.8, y: y + Math.sin(a) * r * 0.8, r: rr });
    }
    const lw = Math.max(1.4, Math.min(2.6, r * 0.17));
    for (const l of licks) { circle(ctx, l.x, l.y, l.r + lw); fillA(ctx, P.ink, 1); }
    circle(ctx, x, y, r + lw); fillA(ctx, P.ink, 1);
    for (const l of licks) { circle(ctx, l.x, l.y, l.r); fillA(ctx, P.foe, 1); }
    circle(ctx, x, y, r); fillA(ctx, P.copper, 1);
    circle(ctx, x + r * 0.08, y + r * 0.08, r * 0.7); fillA(ctx, P.gold, 1);
    circle(ctx, x, y, r * 0.4 * (1 + 0.1 * Math.sin(t * 40))); fillA(ctx, P.spark, 1);
    circle(ctx, x - r * 0.36, y - r * 0.38, r * 0.17); fillA(ctx, P.white, 0.9);
  }

  // a flame tail through pts (pts[0] next to the body, the last the oldest): one ink silhouette, hot to cool, smoke at its end
  function fireTail(ctx, P, pts, r, smokeFrom) {
    const n = pts.length;
    if (!n || !(r > 0.6)) return;
    const sf = num(smokeFrom, 0.72), rad = (i) => r * (1 - (i + 1) / (n + 1)) * 0.92 + 1.2;
    for (let i = n - 1; i >= 0; i--) {
      const f = (i + 1) / (n + 1);
      if (f > sf) { circle(ctx, pts[i].x, pts[i].y, rad(i) * 1.5); fillA(ctx, P.smoke, 0.6 * (1 - f) / Math.max(0.05, 1 - sf)); }
    }
    for (let i = n - 1; i >= 0; i--) {
      if ((i + 1) / (n + 1) > sf) continue;
      circle(ctx, pts[i].x, pts[i].y, rad(i) + 2.2); fillA(ctx, P.ink, 1);
    }
    for (let i = n - 1; i >= 0; i--) {
      const f = (i + 1) / (n + 1);
      if (f > sf) continue;
      const col = f < 0.16 ? P.spark : f < 0.34 ? P.gold : f < 0.54 ? P.copper : P.foe;
      circle(ctx, pts[i].x, pts[i].y, rad(i)); fillA(ctx, col, 1);
    }
  }

  // a rock: a hot glow when falling, an irregular stone body with an ink edge, a dark facet, pits and a shine
  function rock(ctx, P, x, y, r, rot, a, heat, seed) {
    if (!(r > 0.6) || !(a > 0.01)) return;
    if (heat > 0.01) {
      circle(ctx, x, y, r * 1.55); fillA(ctx, P.copper, 0.32 * heat * a);
      circle(ctx, x, y, r * 1.25); fillA(ctx, P.gold, 0.45 * heat * a);
    }
    const body = () => {
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const an = rot + (i / 9) * TAU, rr = r * (0.82 + 0.26 * hash(seed + i * 3.1));
        const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    body(); fillA(ctx, P.stone, a);
    ctx.save();
    body(); ctx.clip();
    circle(ctx, x + r * 0.42, y + r * 0.45, r * 0.78); fillA(ctx, P.stoneDark, 0.75 * a);
    for (let i = 0; i < 3; i++) {
      const an = rot * 0.7 + i * 2.1 + hash(seed + 11 + i) , d = r * 0.45 * hash(seed + 17 + i);
      ell(ctx, x + Math.cos(an) * d, y + Math.sin(an) * d, r * 0.16, r * 0.12); fillA(ctx, P.stoneDark, 0.9 * a);
    }
    if (heat > 0.01) { circle(ctx, x - r * 0.1, y + r * 0.95, r * 0.7); fillA(ctx, P.copper, 0.55 * heat * a); }
    ctx.restore();
    body();
    ctx.lineJoin = 'round';
    strokeA(ctx, P.ink, a, Math.max(1.4, Math.min(3.4, r * 0.16)));
    circle(ctx, x - r * 0.35, y - r * 0.4, r * 0.15); fillA(ctx, P.white, 0.6 * a);
  }

  // a dashed warning ring on the ground (ellipse) with four ticks
  function targetRing(ctx, P, x, y, r, t, a) {
    if (!(a > 0.01) || !(r > 1)) return;
    ell(ctx, x, y, r, r * 0.5);
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -t * 34;
    strokeA(ctx, P.ink, a * 0.5, 4.5);
    strokeA(ctx, P.hpLow, a, 2.6);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      line(ctx, x + s * (r + 4), y, x + s * (r + 12), y); strokeA(ctx, P.hpLow, a, 3);
      line(ctx, x, y + s * (r * 0.5 + 3), x, y + s * (r * 0.5 + 9)); strokeA(ctx, P.hpLow, a, 3);
    }
  }

  // a four point sparkle
  function sparkle(ctx, P, x, y, r, a) {
    if (!(r > 0.5) || !(a > 0.01)) return;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * TAU - PI / 2, rr = i % 2 ? r * 0.3 : r;
      const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    strokeA(ctx, P.ink, a, 2.4);
    fillA(ctx, P.spark, a);
  }

  // the gather at the caster's gate: a glow, motes spiralling in, the ball growing (fireballs)
  function gather(ctx, P, S, q, r, t, seed) {
    circle(ctx, S.x, S.y, 22 + 14 * q); fillA(ctx, P.gold, 0.28 * q);
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const h = hash(seed + i * 5.3), an = (i / 10) * TAU + q * 4 + h, d = (46 + 18 * hash(seed + i * 2.9)) * (1 - q) + 5;
      const px = S.x + Math.cos(an) * d, py = S.y + Math.sin(an) * d * 0.8;
      const ix = S.x + Math.cos(an) * (d + 9), iy = S.y + Math.sin(an) * (d + 9) * 0.8;
      line(ctx, ix, iy, px, py); strokeA(ctx, i % 2 ? P.spark : P.gold, 0.4 + 0.6 * q, 2.4);
    }
    fireBall(ctx, P, S.x, S.y, r * (0.15 + 0.85 * ease('outBack', q)), t);
  }

  // the release: a white puff ring and smoke pushed back toward the caster, u seconds after the flight starts
  function launchPuff(ctx, P, e, u, big) {
    const life = big ? 0.32 : 0.26;
    if (u < 0 || u >= life) return;
    const q = u / life, S = e.S, back = -e.dir;
    if (u < 0.06) { circle(ctx, S.x, S.y, (big ? 30 : 20) * (1 - u / 0.06) + 6); fillA(ctx, P.white, 0.9 * (1 - u / 0.06)); }
    circle(ctx, S.x, S.y, (big ? 12 : 10) + (big ? 44 : 30) * ease('outCubic', q));
    strokeA(ctx, P.white, 1 - q, 5 * (1 - q) + 1);
    for (let i = 0; i < (big ? 4 : 3); i++) {
      const sx = (i - (big ? 1.5 : 1)) * 16, rr = 6 + 10 * q;
      circle(ctx, S.x + sx * (0.6 + q), S.y + back * (6 + 22 * q), rr);
      fillA(ctx, P.smoke, 0.75 * (1 - q));
    }
  }

  // falling embers spawned along a fireball's flight every 0.045 s, each living 0.6 s (pure in c)
  function embers(ctx, P, id, G, caster, c, seed) {
    const S = SPEC[id], f0 = S.fly[0], f1 = S.fly[1], life = 0.6;
    for (let i = 0; ; i++) {
      const ts = f0 + i * 0.045;
      if (ts >= f1 || ts > c) break;
      const age = c - ts;
      if (age >= life) continue;
      const p = pathOf(id, G, caster, PROG(id, (ts - f0) / (f1 - f0)));
      const h1 = hash(seed + i * 7.7), h2 = hash(seed + i * 3.3 + 1);
      const x = p.x + (h1 - 0.5) * 14 + (h1 - 0.5) * 50 * age, y = p.y + (h2 - 0.5) * 10 - 25 * age + 0.5 * 280 * age * age;
      const q = age / life;
      circle(ctx, x, y, 0.8 + 2.4 * (1 - q)); fillA(ctx, i % 2 ? P.spark : P.gold, 1 - q);
    }
  }

  // smoke puffs left in the air along a rock's flight (spawned every 0.03 s, each living 0.75 s)
  function smokeTrail(ctx, P, id, G, caster, c, r, pathFn, f0, f1, seed) {
    const life = 0.75;
    for (let i = 0; ; i++) {
      const ts = f0 + i * 0.03;
      if (ts >= f1 || ts > c) break;
      const age = c - ts;
      if (age >= life) continue;
      const p = pathFn((ts - f0) / (f1 - f0)), q = age / life, h = hash(seed + i * 4.1);
      const rr = r * p.scale * (0.35 + 0.65 * ease('outCubic', q)) * (0.8 + 0.4 * h);
      circle(ctx, p.x + (h - 0.5) * 8, p.y - 6 * age, rr);
      fillA(ctx, P.smoke, 0.62 * (1 - q));
      strokeA(ctx, P.ink, 0.22 * (1 - q), 1.4);
    }
  }

  // a cast flare: a gold streak rising from the caster's gate with a sparkle at its head (the meteors' "called it")
  function casterFlare(ctx, P, e, c) {
    const life = 0.45;
    if (c < 0 || c >= life) return;
    const q = c / life, S = e.S, hy = S.y - 170 * ease('outCubic', q);
    ctx.lineCap = 'round';
    line(ctx, S.x, S.y, S.x, hy); strokeA(ctx, P.ink, 0.5 * (1 - q), 6);
    line(ctx, S.x, S.y, S.x, hy); strokeA(ctx, P.gold, 1 - q, 3.5);
    sparkle(ctx, P, S.x, hy, 9 * (1 - 0.4 * q), 1 - q * 0.6);
    if (c < 0.15) { circle(ctx, S.x, S.y, 8 + 30 * (c / 0.15)); strokeA(ctx, P.gold, 1 - c / 0.15, 3); }
  }

  // the scorch (the fireballs and the Meteor across the sky) or crater (the other meteors) left on the gate, u seconds after the hit,
  // faded by fade (0 to 1)
  function markFire(ctx, P, x, y, R, u, fade, seed) {
    const a = c01(u / 0.08) * fade;
    if (!(a > 0.01)) return;
    for (let i = 0; i < 6; i++) {
      const h1 = hash(seed + i * 2.7), h2 = hash(seed + i * 5.9 + 3);
      const px = x + (h1 - 0.5) * R * 0.7, py = y + (h2 - 0.5) * R * 0.28 + 4;
      ell(ctx, px, py, R * (0.16 + 0.14 * h2), R * (0.09 + 0.07 * h1)); fillA(ctx, P.ink, 0.26 * a);
    }
    const glow = a * (1 - seg(u, 0.2, 1.5));
    for (let i = 0; i < 6; i++) {
      const h1 = hash(seed + 40 + i * 3.7), h2 = hash(seed + 60 + i * 1.9);
      circle(ctx, x + (h1 - 0.5) * R * 0.75, y + 4 + (h2 - 0.5) * R * 0.26, 2.2);
      fillA(ctx, i % 2 ? P.gold : P.copper, glow * (0.6 + 0.4 * Math.sin(u * 18 + i * 2)));
    }
    for (let j = 0; j < 2; j++) {
      const ph = (u * 0.7 + j * 0.5) % 1;
      circle(ctx, x + 6 * Math.sin(u * 3 + j * 2) + (j ? 10 : -8), y - 4 - 30 * ph, 3 + 6 * ph);
      fillA(ctx, P.smoke, 0.5 * (1 - ph) * a);
    }
  }
  function markRock(ctx, P, x, y, R, u, fade, rockR, seed) {
    const a = c01(u / 0.08) * fade;
    if (!(a > 0.01)) return;
    ell(ctx, x, y + 4, R * 0.44, R * 0.2); fillA(ctx, P.ink, 0.3 * a);
    ell(ctx, x, y + 3, R * 0.44, R * 0.2); strokeA(ctx, P.stoneDark, 0.75 * a, 3);
    ell(ctx, x, y + 5, R * 0.3, R * 0.12); fillA(ctx, P.dirt, 0.55 * a);
    rock(ctx, P, x, y - 1, rockR * 0.72, 0.4, a, 1 - seg(u, 0, 1.2), seed + 5);
    for (let j = 0; j < 2; j++) {
      const ph = (u * 0.8 + j * 0.5) % 1;
      circle(ctx, x + 5 * Math.sin(u * 3 + j * 2) + (j ? 8 : -6), y - 8 - 28 * ph, 3 + 6 * ph);
      fillA(ctx, P.smoke, 0.55 * (1 - ph) * a);
    }
  }

  // the Gate shield taking the hit: a dome in the shield's colour over the gate and ripples from the point of impact
  function ripple(ctx, P, gx, gy, x, y, u) {
    const q = c01(u / 0.7);
    if (q >= 1) return;
    ell(ctx, gx, gy - 4, 94, 46); fillA(ctx, P.shield, 0.3 * (1 - q));
    ell(ctx, gx, gy - 4, 94, 46); strokeA(ctx, P.shield, 0.95 * (1 - q), 3.2);
    ell(ctx, gx, gy - 4, 88, 41); strokeA(ctx, P.white, 0.6 * (1 - q), 1.5);
    ctx.save();
    ell(ctx, gx, gy - 4, 94, 46); ctx.clip();
    for (let j = 0; j < 3; j++) {
      const uj = u - j * 0.09;
      if (uj < 0 || uj >= 0.5) continue;
      const k = uj / 0.5, rr = 8 + 90 * ease('outCubic', k);
      ell(ctx, x, y, rr, rr * 0.5); strokeA(ctx, j % 2 ? P.white : P.shield, 1 - k, 3.2 * (1 - k) + 0.6);
    }
    ctx.restore();
  }

  // The impact's pieces, u seconds after the hit (x, y the point, R its size, sd the seed, sh on a Gate shield). impact below draws
  // the five other takes' hits from them exactly as before; impactMeteor draws the Meteor's from the same pieces in the picked look's
  // amounts.
  // the ring along the ground
  function groundRing(ctx, x, y, R, u, col) {
    const qg = c01(u / 0.6);
    if (qg < 1) {
      const rx = R * (0.4 + 1.5 * ease('outCubic', qg));
      ell(ctx, x, y + 4, rx, rx * 0.42); strokeA(ctx, col, 0.85 * (1 - qg), 5 * (1 - qg) + 1);
    }
  }
  // smoke rising from the burst (nS puffs)
  function riseSmoke(ctx, P, x, y, R, u, sd, nS, sh) {
    const sLife = 1.4;
    for (let i = 0; i < nS; i++) {
      const age = u - 0.12;
      if (age < 0 || age >= sLife) break;
      const h = hash(sd + i * 3.9), q = age / sLife, rr = R * 0.15 * (1 + 1.6 * ease('outCubic', q));
      circle(ctx, x + (h - 0.5) * R * 1.1, y - 8 - 55 * age * (0.6 + h), rr);
      fillA(ctx, sh ? P.ice : P.smoke, 0.72 * (1 - q));
      strokeA(ctx, P.ink, 0.3 * (1 - q), 1.5);
    }
  }
  // the flame burst: nF blobs flung out and rising over fLife seconds, hot to cool, one ink silhouette; size multiplies their radius
  function flameBurst(ctx, P, x, y, R, u, sd, nF, fLife, size) {
    if (u < fLife) {
      const blobs = [];
      for (let i = 0; i < nF; i++) {
        const h1 = hash(sd + i * 7.1), h2 = hash(sd + i * 2.3 + 5), h3 = hash(sd + i * 9.7 + 2);
        const an = h1 * TAU, d = R * (0.12 + 0.6 * h2) * ease('outCubic', u / 0.3);
        const rr = R * (0.2 + 0.2 * h3) * Math.pow(1 - u / fLife, 0.7) * size;
        blobs.push({ x: x + Math.cos(an) * d, y: y + Math.sin(an) * d * 0.7 - 34 * u * (0.5 + h3), r: rr, k: (u / fLife) * (0.8 + 0.4 * h2) });
      }
      const a = 1 - seg(u, fLife * 0.65, fLife);
      for (const b of blobs) { circle(ctx, b.x, b.y, b.r + 2.2); fillA(ctx, P.ink, a); }
      for (const b of blobs) {
        circle(ctx, b.x, b.y, b.r);
        fillA(ctx, b.k < 0.18 ? P.spark : b.k < 0.38 ? P.gold : b.k < 0.62 ? P.copper : P.foe, a);
      }
    }
  }
  // dust rolling out along the ground (nD blobs)
  function dustRoll(ctx, P, x, y, R, u, sd, nD) {
    const dLife = 1.1;
    if (u < dLife) {
      for (let i = 0; i < nD; i++) {
        const h = hash(sd + i * 4.7), an = (i / nD) * TAU + h, d = R * (0.25 + 0.95 * ease('outCubic', u / 0.7));
        const q = u / dLife, rr = R * 0.14 * (1 + 1.3 * ease('outCubic', q));
        circle(ctx, x + Math.cos(an) * d, y + 2 + Math.sin(an) * d * 0.45 - 8 * u, rr);
        fillA(ctx, i % 2 ? P.dirt : P.smoke, 0.78 * (1 - q));
        strokeA(ctx, P.ink, 0.28 * (1 - q), 1.4);
      }
    }
  }
  // rock chips thrown up, falling back to the ground and fading (nC chips, gone by 0.8 s)
  function rockChips(ctx, P, x, y, R, u, sd, nC) {
    const cLife = 0.8;
    if (u < cLife) {
      const a = 1 - seg(u, 0.55, cLife);
      for (let i = 0; i < nC; i++) {
        const h1 = hash(sd + i * 6.1), h2 = hash(sd + i * 2.9 + 7), h3 = hash(sd + i * 8.3 + 1);
        const vx = (h1 - 0.5) * 2 * (R * 2.6), vy = -(R * 2.2 + R * 3.4 * h2);
        const floor = y + 14 + h3 * 14;
        const py = Math.min(floor, y + vy * u + 0.5 * 760 * u * u), px = x + vx * Math.min(u, 0.6);
        const sz = 2.6 + 3.8 * h3 * (R / 60 + 0.4), rot = h1 * 6 + Math.min(u, 0.6) * (h2 - 0.5) * 24;
        ctx.beginPath();
        for (let j = 0; j < 4; j++) {
          const an = rot + (j / 4) * TAU, rr = sz * (0.75 + 0.5 * hash(sd + i * 3 + j));
          const qx = px + Math.cos(an) * rr, qy = py + Math.sin(an) * rr;
          if (j === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
        }
        ctx.closePath();
        fillA(ctx, i % 2 ? P.stone : P.stoneDark, a);
        ctx.lineJoin = 'round';
        strokeA(ctx, P.ink, a, 1.4);
      }
    }
  }
  // sparks streaking out (nK)
  function sparkBurst(ctx, P, x, y, R, u, sd, nK, sh) {
    const kLife = 0.5;
    if (u < kLife) {
      ctx.lineCap = 'round';
      const q = u / kLife;
      for (let i = 0; i < nK; i++) {
        const h1 = hash(sd + 100 + i * 3.1), h2 = hash(sd + 130 + i * 5.3);
        const an = h1 * TAU, sp = R * 3 + R * 3.6 * h2, vx = Math.cos(an) * sp, vy = Math.sin(an) * sp - 70;
        const u0 = Math.max(0, u - 0.035);
        line(ctx, x + vx * u0, y + vy * u0 + 260 * u0 * u0, x + vx * u, y + vy * u + 260 * u * u);
        strokeA(ctx, sh ? P.ice : P.spark, 1 - q, 2.8 * (1 - q) + 0.6);
      }
    }
  }
  // the ring in the air
  function airRing(ctx, P, x, y, R, u, sh) {
    const qa = c01(u / 0.42);
    if (qa < 1) {
      const rr = R * (0.3 + 1.05 * ease('outCubic', qa));
      circle(ctx, x, y, rr); strokeA(ctx, P.ink, 0.45 * (1 - qa), 9 * (1 - qa) + 2);
      circle(ctx, x, y, rr); strokeA(ctx, sh ? P.frost : P.white, 1 - qa, 6 * (1 - qa) + 1);
    }
  }
  // the hot glow and the white flash (two frames), and the light wash over the whole phone
  function glowFlash(ctx, P, x, y, R, u, sh, wash) {
    if (u < 0.2) { circle(ctx, x, y, R * (0.75 + u * 1.2)); fillA(ctx, sh ? P.ice : P.spark, 0.55 * (1 - u / 0.2)); }
    if (u < FLASH) {
      circle(ctx, x, y, R * 1.15); fillA(ctx, P.white, 0.95);
      if (wash) { ctx.globalAlpha = 0.22; ctx.fillStyle = P.white; ctx.fillRect(0, 0, W, H); }
    }
  }

  // the impact of the five other takes, u seconds after the hit (o: x, y the point, R its size, fire, shield, gx, gy the gate's
  // centre, seed, wash): a fire hit (smoke rising, a flame burst) or a rock hit (dust, chips)
  function impact(ctx, P, o, u) {
    if (u < 0) return;
    const x = o.x, y = o.y, R = o.R, sh = !!o.shield, sd = o.seed;
    if (sh) ripple(ctx, P, o.gx, o.gy, x, y, u);
    groundRing(ctx, x, y, R, u, sh ? P.shield : o.fire ? P.gold : P.dirt);
    if (o.fire) {
      riseSmoke(ctx, P, x, y, R, u, sd, sh ? 3 : 7, sh);
      flameBurst(ctx, P, x, y, R, u, sd, sh ? 5 : 10, 0.55, sh ? 0.65 : 1);
    } else {
      dustRoll(ctx, P, x, y, R, u, sd, sh ? 4 : 9);
      rockChips(ctx, P, x, y, R, u, sd, sh ? 4 : 11);
    }
    sparkBurst(ctx, P, x, y, R, u, sd, o.fire ? (sh ? 10 : 14) : (sh ? 9 : 7), sh);
    airRing(ctx, P, x, y, R, u, sh);
    glowFlash(ctx, P, x, y, R, u, sh, o.wash);
  }

  /* ------------------------------------------------------------------ the Meteor's hit looks (Contract L) */
  function lk(id, name, about) { return Object.freeze({ id, name, about }); }
  const LOOKS = Object.freeze([
    lk('full', 'Full', 'Rock and fire together, everything at once.'),
    lk('fire', 'Fire first', 'A big burst of flame, with less dust in the way.'),
    lk('rock', 'Rock first', 'Rock and dust as before, with a quick flash of flame.'),
  ]);
  const LOOK_TAKES = Object.freeze(['mt-streak']);   // the takes the picked look draws on
  // the amounts per look, one row a look (see the header): blobs of dust, rock chips, flame blobs, the flames' size and life (s), smoke
  // puffs rising, sparks, the ground ring's colour. The old rock hit was 9 dust, 11 chips, 7 sparks, no flame and no rising smoke; the
  // fireball's is 10 flames over 0.55 s at size 1, 7 smoke puffs, 14 sparks.
  function mixRow(dust, chips, flame, size, life, smoke, sparks, ring) { return Object.freeze({ dust, chips, flame, size, life, smoke, sparks, ring }); }
  const LOOK_MIX = Object.freeze({
    //           dust chips flame size  life  smoke sparks ring
    full: mixRow(9,   11,   10,   0.85, 0.55, 7,    14,    'gold'),
    fire: mixRow(4,   8,    12,   1.0,  0.6,  7,    14,    'gold'),
    rock: mixRow(9,   11,   5,    0.6,  0.35, 3,    9,     'dirt'),
  });
  // Rock first is the look picked at load (Baz's pick, 2026-12-12); LOOKS keeps its order
  const LOOK = { id: 'rock' };
  function lookPick(id) {
    if (typeof id !== 'string' || !LOOKS.some((l) => l.id === id)) return false;
    LOOK.id = id;
    return true;
  }
  // the Meteor's impact in a look's amounts (mix, a row of LOOK_MIX): the ground ring, dust, rising smoke, the flame burst, rock chips,
  // sparks, the ring in the air, the glow and the white flash; on a Gate shield the dome and ripples first, every count halved
  // (rounded up), the flames at 0.65 of the look's size, smoke and sparks in the ice colours
  function impactMeteor(ctx, P, o, u, mix) {
    if (u < 0) return;
    const x = o.x, y = o.y, R = o.R, sh = !!o.shield, sd = o.seed;
    const n = (v) => (sh ? Math.ceil(v / 2) : v);
    if (sh) ripple(ctx, P, o.gx, o.gy, x, y, u);
    groundRing(ctx, x, y, R, u, sh ? P.shield : mix.ring === 'gold' ? P.gold : P.dirt);
    dustRoll(ctx, P, x, y, R, u, sd, n(mix.dust));
    riseSmoke(ctx, P, x, y, R, u, sd, n(mix.smoke), sh);
    flameBurst(ctx, P, x, y, R, u, sd, n(mix.flame), mix.life, mix.size * (sh ? 0.65 : 1));
    rockChips(ctx, P, x, y, R, u, sd, n(mix.chips));
    sparkBurst(ctx, P, x, y, R, u, sd, n(mix.sparks), sh);
    airRing(ctx, P, x, y, R, u, sh);
    glowFlash(ctx, P, x, y, R, u, sh, o.wash);
  }

  /* ------------------------------------------------------------------ the six drawings */
  // X: { G, e (ends), cs (caster), sh (shield), T (the take), fade (the marks' fade at c) }
  function impactOf(X, id, x, y, R, seed, wash) {
    const e = X.e;
    return { x, y, R, fire: SPEC[id].fire, shield: X.sh, gx: e.B.x, gy: e.B.y, seed, wash: !!wash };
  }

  function drawFireball(ctx, P, id, c, X) {
    const S = SPEC[id], G = X.G, e = X.e, f0 = S.fly[0], hit = S.fly[1], seed = id === 'fb-lob' ? 11 : id === 'fb-shot' ? 23 : 37;
    const shot = id === 'fb-shot';
    const at = (u) => pathOf(id, G, X.cs, PROG(id, u));
    // under everything: the scorch on the gate, and the shot's scorch line on the lane
    if (c >= hit - EPS && !X.sh) markFire(ctx, P, e.B.x, e.B.y, S.R, c - hit, X.fade, seed);
    if (shot && c >= f0) {
      const p = c < hit ? at((c - f0) / (hit - f0)) : { x: e.B.x, y: e.B.y, z: 0 };
      const gx = p.x, gy = p.y + p.z;
      const coolA = c < hit ? 1 : X.fade, hotA = c < hit ? 1 : 1 - seg(c, hit, hit + 0.7);
      ctx.lineCap = 'round';
      line(ctx, e.S.x, e.S.y, gx, gy); strokeA(ctx, P.ink, 0.2 * coolA, 13);
      line(ctx, e.S.x, e.S.y, gx, gy); strokeA(ctx, P.copper, 0.55 * hotA, 4);
    }
    // the gather or wind-up
    if (c < S.pre[1]) {
      const q = seg(c, S.pre[0], S.pre[1]);
      if (!shot) gather(ctx, P, e.S, q, S.ball, c, seed);
      else {
        // the wind-up: sparks sucked in, the ball swells and pulses, then pulls back toward the caster before it fires
        const back = 9 * seg(q, 0.72, 0.97), bx = e.S.x, by = e.S.y - e.dir * back;
        ell(ctx, e.S.x, e.S.y + 4, 30 + 16 * q, 12 + 6 * q); fillA(ctx, P.gold, 0.3 * q);
        ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const an = (i / 12) * TAU + hash(seed + i) * 0.6, ph = (q * 2.6 + hash(seed + i * 3.7)) % 1, d = 70 * (1 - ph) + 12;
          line(ctx, bx + Math.cos(an) * (d + 14), by + Math.sin(an) * (d + 14) * 0.8, bx + Math.cos(an) * d, by + Math.sin(an) * d * 0.8);
          strokeA(ctx, i % 2 ? P.spark : P.white, ph * (0.3 + 0.7 * q), 2.4);
        }
        const r = S.ball * (0.35 + 1.0 * ease('outCubic', q)) * (1 + 0.08 * Math.sin(c * 38));
        fireBall(ctx, P, bx, by, r, c);
        if (q > 0.85) { circle(ctx, bx, by, r * (1.4 + 2 * (q - 0.85))); strokeA(ctx, P.white, (q - 0.85) / 0.15, 2.5); }
      }
    }
    // the flight
    if (c >= f0 && c < hit - EPS) {
      const u = (c - f0) / (hit - f0), p = at(u), r = S.ball * p.scale;
      launchPuff(ctx, P, e, c - f0, shot);
      // the shadow on the ground under the ball (fainter and wider the higher it is)
      const hz = id === 'fb-lob' ? c01(p.z / S.arc) : c01(p.z / 30);
      shadowBlob(ctx, P, p.x, p.y + p.z, r * (1.05 - 0.3 * hz), 0.26 - 0.12 * hz);
      if (!shot) embers(ctx, P, id, G, X.cs, c, seed);
      // the tail: earlier points of the real path
      const n = shot ? 14 : id === 'fb-curve' ? 14 : 10, du = shot ? 0.03 : id === 'fb-curve' ? 0.016 : 0.018;
      const pts = [];
      for (let i = 1; i <= n; i++) { const ui = u - i * du; if (ui < 0) break; pts.push(at(ui)); }
      fireTail(ctx, P, pts, r * (shot ? 1.05 : 0.95), shot ? 0.8 : 0.7);
      if (shot) {
        // speed lines beside the ball, behind it
        ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
          const lx = p.x + s * (r * 1.3 + 5);
          line(ctx, lx, p.y - e.dir * 6, lx, p.y - e.dir * 56); strokeA(ctx, P.white, 0.75, 2.2);
        }
      }
      fireBall(ctx, P, p.x, p.y, r, c);
    } else if (!shot && c >= hit - EPS) embers(ctx, P, id, G, X.cs, c, seed);   // the last embers still falling
    // the impact on the target gate
    if (c >= hit - EPS) impact(ctx, P, impactOf(X, id, e.B.x, e.B.y, S.R, seed + 3, S.wash), Math.max(0, c - hit));
  }

  function drawDrop(ctx, P, c, X) {
    const id = 'mt-drop', S = SPEC[id], e = X.e, B = e.B, f0 = S.fly[0], hit = S.fly[1], seed = 51;
    if (c >= hit - EPS) {
      if (!X.sh) markRock(ctx, P, B.x, B.y, S.R, c - hit, X.fade, S.rock, seed);
      impact(ctx, P, impactOf(X, id, B.x, B.y, S.R, seed + 3, false), Math.max(0, c - hit));
      return;
    }
    casterFlare(ctx, P, e, c);
    const q = seg(c, 0, f0), u = seg(c, f0, hit);
    const rx = c < f0 ? 8 + 30 * ease('outQuad', q) : 38 - 16 * u * u;
    const a = c < f0 ? 0.1 + 0.18 * q : 0.28 + 0.2 * u;
    shadowBlob(ctx, P, B.x, B.y, rx, a);
    const pulse = Math.sin(c * (8 + 16 * c));
    targetRing(ctx, P, B.x, B.y, rx + 12 + 3 * pulse, c, 0.45 + 0.55 * q);
    if (c >= f0) {
      const p = pathOf(id, X.G, X.cs, u), r = S.rock * p.scale, al = 0.22 + 0.78 * seg(u, 0, 0.65);
      // zoom lines round the rock: it is falling away from us
      ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const an = (i / 10) * TAU + 0.3, r0 = r * 1.2 + 4, r1 = r0 + 10 + 26 * (1 - u);
        line(ctx, p.x + Math.cos(an) * r0, p.y + Math.sin(an) * r0, p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1);
        strokeA(ctx, P.white, 0.55 * al, 2.4);
      }
      rock(ctx, P, p.x, p.y, r, c * 2.4, al, 1, seed);
    }
  }

  function drawStreak(ctx, P, c, X) {
    const id = 'mt-streak', S = SPEC[id], G = X.G, e = X.e, B = e.B, f0 = S.fly[0], hit = S.fly[1], seed = 67;
    const at = (u) => pathOf(id, G, X.cs, PROG(id, u));
    // under everything after the hit: the fireball's scorch, faded by the take's end fade (no crater; none on a shield)
    if (c >= hit - EPS && !X.sh) markFire(ctx, P, B.x, B.y, S.R, c - hit, X.fade, seed);
    // the smoke left in the air (lingers after the hit)
    if (c >= f0) smokeTrail(ctx, P, id, G, X.cs, c, S.rock, at, f0, hit, seed);
    if (c < hit - EPS) {
      // no aiming ring on the target; the glint at the entry corner
      if (c < f0 + 0.15) {
        const p0 = at(0), gx = Math.min(W - 16, Math.max(16, p0.x)), gy = Math.min(G.screen.y1 + 100, Math.max(16, p0.y));
        const q = seg(c, 0, f0 + 0.15);
        sparkle(ctx, P, gx, gy, 6 + 12 * Math.sin(PI * q), 1 - q * 0.5);
      }
      if (c >= f0) {
        const u = (c - f0) / (hit - f0), p = at(u), r = S.rock * p.scale, hz = c01(p.z / S.Z);
        // its shadow racing along the ground (smaller and fainter the higher the rock)
        shadowBlob(ctx, P, p.x, p.y + p.z, r * (1.2 - 0.45 * hz), 0.3 - 0.16 * hz);
        // the fiery edge behind it
        const pts = [];
        for (let i = 1; i <= 7; i++) { const ui = u - i * 0.02; if (ui < 0) break; pts.push(at(ui)); }
        fireTail(ctx, P, pts, r * 0.95, 0.75);
        rock(ctx, P, p.x, p.y, r, c * 3.1, 1, 1, seed);
      }
    } else impactMeteor(ctx, P, impactOf(X, id, B.x, B.y, S.R, seed + 3, S.wash), Math.max(0, c - hit), LOOK_MIX[LOOK.id]);
  }

  function drawShower(ctx, P, c, X) {
    const id = 'mt-shower', S = SPEC[id], G = X.G, e = X.e, B = e.B, rocks = S.rocks;
    casterFlare(ctx, P, e, c);
    // the marks first, then shadows and rings, then the falling rocks and their trails, then the impacts on top
    rocks.forEach((r, i) => { if (c >= r.hit - EPS && !X.sh) markRock(ctx, P, B.x + r.dx, B.y, r.R, c - r.hit, X.fade, r.rock, 80 + i * 9); });
    rocks.forEach((r, i) => {
      const w0 = r.hit - S.warn;
      if (c < w0 || c >= r.hit - EPS) return;
      const q = seg(c, w0, r.hit), x = B.x + r.dx;
      shadowBlob(ctx, P, x, B.y, 4 + r.rock * 1.3 * ease('outQuad', q), 0.08 + 0.3 * q);
      targetRing(ctx, P, x, B.y, 8 + r.rock * 1.2 * (1 - 0.4 * q), c + i, 0.3 + 0.7 * seg(q, 0, 0.3));
    });
    rocks.forEach((r, i) => {
      const fs = r.hit - S.fall;
      if (c < fs) return;
      const pf = (u) => showerAt(G, X.cs, i, u);
      smokeTrail(ctx, P, id, G, X.cs, c, r.rock * 0.8, pf, fs, r.hit, 90 + i * 13);
      if (c >= r.hit - EPS) return;
      const u = (c - fs) / S.fall, p = pf(u), rr = r.rock * p.scale;
      const pts = [];
      for (let j = 1; j <= 5; j++) { const uj = u - j * 0.06; if (uj < 0) break; pts.push(pf(uj)); }
      fireTail(ctx, P, pts, rr * 0.9, 0.7);
      rock(ctx, P, p.x, p.y, rr, c * 3 + i, 0.5 + 0.5 * seg(u, 0, 0.4), 1, 70 + i * 7);
    });
    rocks.forEach((r, i) => {
      if (c >= r.hit - EPS) impact(ctx, P, impactOf(X, id, B.x + r.dx, B.y, r.R, 120 + i * 17, false), Math.max(0, c - r.hit));
    });
  }

  function draw(ctx, th, id, phone, c, opts) {
    const T = get(id);
    if (!ctx || !T || !(typeof c === 'number' && c >= 0) || c >= T.end) return;
    opts = opts && typeof opts === 'object' ? opts : {};
    const P = pal(th), G = geom(opts.view), cs = casterOf(phone, opts);
    const X = { G, e: ends(G, cs), cs, sh: opts.shield === true, T, fade: 1 - seg(c, T.end - 1.6, T.end - 0.05) };
    ctx.save();
    try {
      ctx.lineJoin = 'round';
      if (T.family === 'fireball') drawFireball(ctx, P, id, c, X);
      else if (id === 'mt-drop') drawDrop(ctx, P, c, X);
      else if (id === 'mt-streak') drawStreak(ctx, P, c, X);
      else drawShower(ctx, P, c, X);
    } finally {
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ the shake */
  function hitsWithShake(id) {
    const T = get(id), S = SPEC[id];
    if (!T || !S) return [];
    if (S.rocks) return S.rocks.map((r) => ({ t: r.hit, a: r.shake }));
    return T.hitAt.map((h) => ({ t: h.t, a: S.shake }));
  }
  function shake(id, c) {
    const T = get(id);
    if (!T || !(typeof c === 'number' && c >= 0) || c >= T.end) return { x: 0, y: 0 };
    let x = 0, y = 0;
    hitsWithShake(id).forEach((h, i) => {
      const u = c - h.t;
      if (u < -EPS || u >= SHAKE_T) return;
      const uu = Math.max(0, u), a = h.a * Math.pow(1 - uu / SHAKE_T, 2);
      x += a * Math.sin(uu * 97 + i * 1.3 + 0.6);
      y += a * Math.cos(uu * 83 + i * 2.1 + 0.2);
    });
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  }

  /* ------------------------------------------------------------------ the sound */
  // cues per take: [moment (s after the cast), kind, options]; 'hit' is the boom, or the clang on a shield
  const CUES = Object.freeze({
    'fb-lob': [[0, 'gather', { dur: 0.35 }], [0.35, 'launch', { size: 1 }], [0.35, 'fly', { dur: 1.35, f0: 450, f1: 1300, g: 0.15, fire: true }], [1.7, 'hit', { size: 1, fire: true }]],
    'fb-shot': [[0, 'gather', { dur: 0.5 }], [0.5, 'launch', { size: 1.35 }], [0.5, 'fly', { dur: 0.4, f0: 1100, f1: 2800, g: 0.24, fire: true }], [0.9, 'hit', { size: 1.25, fire: true }]],
    'fb-curve': [[0, 'gather', { dur: 0.3 }], [0.3, 'launch', { size: 0.9 }], [0.3, 'fly', { dur: 1.4, f0: 500, f1: 1500, g: 0.15, fire: true }], [1.7, 'hit', { size: 1, fire: true }]],
    'mt-drop': [[0, 'warn', { n: 3, gap: 0.28 }], [0.9, 'whistle', { dur: 0.4, f0: 1900, f1: 420, g: 0.09 }], [1.3, 'hit', { size: 1.1 }]],
    'mt-streak': [[0, 'glint', {}], [0.2, 'roar', { dur: 1.2 }], [1.4, 'hit', { size: 1.3 }]],
    'mt-shower': [[0, 'warn', { n: 2, gap: 0.18 }], [0.3, 'whistle', { dur: 0.4, f0: 2300, f1: 700, g: 0.06 }], [0.5, 'whistle', { dur: 0.4, f0: 2100, f1: 650, g: 0.06 }],
      [0.8, 'whistle', { dur: 0.4, f0: 1900, f1: 520, g: 0.07 }], [0.7, 'hit', { size: 0.55 }], [0.9, 'hit', { size: 0.55 }], [1.2, 'hit', { size: 0.75 }]],
  });

  const FLOOR = 0.0001;

  // the Meteor's sound versions (Contract S): Crash and three versions of it, all made from noise alone
  function sv(id, name, about) { return Object.freeze({ id, name, about }); }
  const SOUNDS = Object.freeze([
    sv('crash', 'Crash', 'A heavy rock lands with a thud, and debris scatters.'),
    sv('crash-heavy', 'Crash, heavier', 'The same crash with a deeper, longer thud.'),
    sv('crash-whoomph', 'Crash and whoomph', 'The crash, with a burst of flame under it.'),
    sv('crash-burn', 'Crash and burn', 'The crash, then fire crackling on the gate.'),
  ]);
  const SOUND_TAKES = Object.freeze(['mt-streak']);   // the takes the picked version plays on; the other five keep CUES
  const LAUNCH = { 'mt-streak': 0.6 };                 // the size of the launch's fwoomp per take
  const PICK = { id: SOUNDS[0].id };
  function soundPick(id) {
    if (typeof id !== 'string' || !SOUNDS.some((s) => s.id === id)) return false;
    PICK.id = id;
    return true;
  }

  // The layers of the four versions. A layer is one voice (see voice below): buf (the noise buffer: 'white', 'brown', 'crackle' or
  // 'debris'), hp (its highpass, 110 Hz or more), f (more filters, [type, freq, Q, freq it ramps to, over seconds]), fl (a flutter:
  // [rate a second, depth, seed], a gain curve, never an oscillator), env (the gain: [seconds after the start, value, 'lin' | 'exp'],
  // from silence and back to it; a first point at FLOOR holds it silent until then) and at (a delay). The lead-in and the flight are
  // functions of their length D (stretched at half speed); the hits are not stretched.
  const F_ = 'lowpass', B_ = 'bandpass';
  function gatherLayers(D) {
    return [
      { buf: 'white', hp: 300, f: [[F_, 500, 0.5, 2000, D]], env: [[D * 0.85, 0.1, 'lin'], [D + 0.08, FLOOR, 'exp']] },
      { buf: 'brown', hp: 130, f: [[F_, 450, 0.6]], env: [[D * 0.9, 0.18, 'lin'], [D + 0.1, FLOOR, 'exp']] },
    ];
  }
  function launchLayers(s) {
    return [
      { buf: 'brown', hp: 120, f: [[F_, 380, 0.6, 900, 0.06]], env: [[0.03, 0.36 * s, 'lin'], [0.1, 0.2 * s, 'exp'], [0.32, FLOOR, 'exp']] },
      { buf: 'white', hp: 400, f: [[B_, 900, 0.6]], env: [[0.015, 0.13 * s, 'lin'], [0.2, FLOOR, 'exp']] },
    ];
  }
  // the flight: an airy rushing roar, hardly a flutter; grows as it comes in and is silent from 0.05 s before the hit
  function flyLayers(D) {
    const grow = (peak) => [[0.12, peak * 0.14, 'lin'], [D - 0.16, peak, 'exp'], [D - 0.05, FLOOR, 'exp']];
    return [
      { buf: 'brown', hp: 140, f: [[F_, 500, 0.5, 1000, D - 0.05]], fl: [6, 0.15, 301], env: grow(0.27) },
      { buf: 'white', hp: 500, f: [[B_, 1400, 0.4, 2200, D - 0.05]], env: grow(0.11) },
    ];
  }
  // the hits' layers, one a line. Crash's own five (a gritty crack on the first instant, a hard low-mid thud, a knock, debris
  // thinning out over a second, a short rumble), then what the three versions change or add
  const L_CRACK = { buf: 'white', hp: 1500, f: [[F_, 4500, 0.7]], env: [[0.002, 0.5, 'lin'], [0.05, FLOOR, 'exp']] };
  const L_THUD = { buf: 'brown', hp: 110, f: [[F_, 450, 0.6]], env: [[0.006, 1.0, 'lin'], [0.3, 0.45, 'exp'], [0.6, FLOOR, 'exp']] };
  const L_KNOCK = { buf: 'white', hp: 200, f: [[B_, 450, 0.8]], env: [[0.004, 0.35, 'lin'], [0.18, FLOOR, 'exp']] };
  const L_DEBRIS = { buf: 'debris', at: 0.03, hp: 500, f: [[F_, 4000, 0.7]], env: [[0.01, 0.6, 'lin'], [1.2, 0.4, 'exp'], [1.3, FLOOR, 'exp']] };
  const L_RUMBLE = { buf: 'brown', hp: 120, f: [[F_, 600, 0.6]], fl: [7, 0.3, 139], env: [[0.05, 0.4, 'lin'], [0.5, 0.25, 'exp'], [1.1, FLOOR, 'exp']] };
  // crash-heavy: the thud gone by 0.9 s, the rumble running to 1.4 s, one more low thud below 280 Hz
  const L_THUD_LONG = { buf: 'brown', hp: 110, f: [[F_, 450, 0.6]], env: [[0.006, 1.0, 'lin'], [0.45, 0.45, 'exp'], [0.9, FLOOR, 'exp']] };
  const L_RUMBLE_LONG = { buf: 'brown', hp: 120, f: [[F_, 600, 0.6]], fl: [7, 0.3, 139], env: [[0.05, 0.4, 'lin'], [0.65, 0.25, 'exp'], [1.4, FLOOR, 'exp']] };
  const L_LOW = { buf: 'brown', hp: 110, f: [[F_, 280, 0.6]], env: [[0.012, 0.55, 'lin'], [0.35, 0.25, 'exp'], [0.8, FLOOR, 'exp']] };
  // crash-whoomph: the old Whoomph's bloom of low flame and its band of flame at 750 Hz
  const L_BLOOM = { buf: 'brown', hp: 120, f: [[F_, 500, 0.6, 1000, 0.07]], fl: [10, 0.25, 101], env: [[0.06, 0.55, 'lin'], [0.4, 0.32, 'exp'], [0.9, FLOOR, 'exp']] };
  const L_FLAME = { buf: 'white', hp: 250, f: [[B_, 750, 0.5]], fl: [14, 0.5, 107], env: [[0.08, 0.2, 'lin'], [0.5, 0.1, 'exp'], [0.95, FLOOR, 'exp']] };
  // crash-burn: the old Engulf's three fire layers at about 0.7 of its levels, silent until 0.15 s, gone by about 1.6 s
  const L_BED = { buf: 'brown', hp: 140, f: [[F_, 700, 0.6]], fl: [9, 0.45, 131], env: [[0.15, FLOOR, 'lin'], [0.35, 0.22, 'lin'], [1.1, 0.15, 'exp'], [1.6, FLOOR, 'exp']] };
  const L_HISS = { buf: 'white', hp: 300, f: [[B_, 900, 0.5]], fl: [14, 0.55, 137], env: [[0.15, FLOOR, 'lin'], [0.3, 0.15, 'lin'], [1.1, 0.085, 'exp'], [1.55, FLOOR, 'exp']] };
  const L_CRACKLE = { buf: 'crackle', hp: 1200, f: [[F_, 5500, 0.7]], env: [[0.15, FLOOR, 'lin'], [0.22, 0.32, 'lin'], [1.15, 0.25, 'exp'], [1.6, FLOOR, 'exp']] };
  const HITS = Object.freeze({
    crash: [L_CRACK, L_THUD, L_KNOCK, L_DEBRIS, L_RUMBLE],
    'crash-heavy': [L_CRACK, L_THUD_LONG, L_KNOCK, L_DEBRIS, L_RUMBLE_LONG, L_LOW],
    'crash-whoomph': [L_CRACK, L_THUD, L_KNOCK, L_DEBRIS, L_RUMBLE, L_BLOOM, L_FLAME],
    'crash-burn': [L_CRACK, L_THUD, L_KNOCK, L_DEBRIS, L_RUMBLE, L_BED, L_HISS, L_CRACKLE],
  });
  // a hit on a Gate shield uses these same layers (cueN): it sounds exactly as it does with no shield
  // the cue list of a noise version on a sound take, from the take's own timings (SPEC pre and fly, the hit, the end)
  function noiseCues(id, v) {
    const S = SPEC[id], T = get(id), hit = S.fly[1];
    return Object.freeze([
      [S.pre[0], 'nGather', { dur: S.pre[1] - S.pre[0], v }],
      [S.fly[0], 'nLaunch', { size: LAUNCH[id], v }],
      [S.fly[0], 'nFly', { dur: S.fly[1] - S.fly[0], v }],
      [hit, 'nHit', { v, room: T.end - hit - 0.1 }],
    ]);
  }
  const NOISE_CUES = {};
  for (const s of SOUNDS) { NOISE_CUES[s.id] = {}; for (const id of SOUND_TAKES) NOISE_CUES[s.id][id] = noiseCues(id, s.id); }
  // the picked version's cues on a sound take; the first sound (CUES) on the other five
  function cuesOf(id) {
    if (typeof id !== 'string') return null;
    if (SOUND_TAKES.indexOf(id) >= 0) return NOISE_CUES[PICK.id][id];
    return Object.prototype.hasOwnProperty.call(CUES, id) ? CUES[id] : null;
  }

  const AUD = { ctx: null, buf: null, more: null };
  function audio() {
    const X = TWC.slotsSfx;
    if (!X || TWC.capture === true || !X.on || !isFn(X.context) || !isFn(X.bus)) return null;
    const c = X.context();
    if (!c || c.state !== 'running') return null;
    const bus = X.bus('sfx');
    if (!bus) return null;
    if (AUD.ctx !== c) { AUD.ctx = c; AUD.buf = noiseBuffer(c); AUD.more = {}; VOICES.length = 0; }
    return AUD.buf ? { c, bus, buf: AUD.buf } : null;
  }
  function noiseBuffer(c) {
    try {
      const rate = num(c.sampleRate, 44100) > 0 ? num(c.sampleRate, 44100) : 44100, n = Math.floor(rate * 2);
      const b = c.createBuffer(1, n, rate), d = b.getChannelData(0);
      const rnd = isFn(TWC.rng) ? TWC.rng(0x5eed11) : null;
      for (let i = 0; i < n; i++) d[i] = (rnd ? rnd() : hash(i * 0.731)) * 2 - 1;
      return b;
    } catch (e) { return null; }
  }
  // the noise versions' other buffers, made the first time a version needs one (per audio context), each from its own seed:
  //   brown    4 s, white noise through a leaky integrator (flat to 150 Hz, falling above), no DC, RMS 0.5: the body of the roar
  //   crackle  4 s, sparse clicks (about 70 a second, a few loud pops among many small ones), each a burst of 0.6 to 4 ms
  //   debris   1.4 s, grains of 6 to 28 ms, about 55 a second at the start, thinning out and softening over about a second
  function rngOf(seed) {
    if (isFn(TWC.rng)) return TWC.rng(seed);
    let i = 0;
    return () => hash(seed + (i++) * 0.731);
  }
  const MAKE = {
    brown: [4, 0x5eed21, (d, rate, r) => {
      const n = d.length, p = Math.exp(-TAU * 150 / rate);
      let y = 0, s = 0, s2 = 0;
      for (let i = 0; i < n; i++) { y = p * y + (1 - p) * (r() * 2 - 1); d[i] = y; s += y; }
      const mean = s / n;
      for (let i = 0; i < n; i++) { d[i] -= mean; s2 += d[i] * d[i]; }
      const k = s2 > 0 ? 0.5 / Math.sqrt(s2 / n) : 0;
      for (let i = 0; i < n; i++) d[i] *= k;
    }],
    crackle: [4, 0x5eed31, (d, rate, r) => {
      const n = d.length;
      for (let i = 0; i < n; i++) {
        if (r() >= 70 / rate) continue;
        const big = r() < 0.1, a = big ? 0.8 + 0.2 * r() : 0.15 + 0.5 * r() * r(), L = Math.max(2, Math.floor(rate * (big ? 0.004 : 0.0006 + 0.0018 * r())));
        for (let j = 0; j < L && i + j < n; j++) d[i + j] += a * (r() * 2 - 1) * Math.exp(-5 * j / L);
      }
    }],
    debris: [1.4, 0x5eed41, (d, rate, r) => {
      const n = d.length, step = Math.max(1, Math.floor(rate * 0.001)), at = Math.max(1, Math.floor(rate * 0.0008));
      for (let i = 0; i < n; i += step) {
        const t = i / rate;
        if (r() >= 55 * Math.exp(-t / 0.4) * 0.001) continue;
        const a = (0.35 + 0.65 * r()) * Math.exp(-t / 0.7), L = Math.floor(rate * (0.006 + 0.022 * r()));
        for (let j = 0; j < L && i + j < n; j++) d[i + j] += a * (r() * 2 - 1) * Math.min(1, j / at) * Math.exp(-4 * j / L);
      }
    }],
  };
  // { b, len (s) } for a buffer name; 'white' is the take sounds' own noise buffer (2 s)
  function bufOf(A, name) {
    if (name === 'white') return { b: A.buf, len: 2 };
    if (!AUD.more || !Object.prototype.hasOwnProperty.call(MAKE, name)) return null;
    if (!(name in AUD.more)) {
      const m = MAKE[name];
      try {
        const c = A.c, rate = num(c.sampleRate, 44100) > 0 ? num(c.sampleRate, 44100) : 44100, n = Math.floor(rate * m[0]);
        const b = c.createBuffer(1, n, rate);
        m[2](b.getChannelData(0), rate, rngOf(m[1]));
        AUD.more[name] = { b, len: m[0] };
      } catch (e) { AUD.more[name] = null; }
    }
    return AUD.more[name];
  }

  // every voice this file starts ({ src, gn (its last gain), end }), so hush() can fade them; pruned of ended voices as it grows
  const VOICES = [];
  function track(src, gn, end) {
    if (VOICES.length > 96 && AUD.ctx) {
      const now = num(AUD.ctx.currentTime, 0);
      for (let i = VOICES.length - 1; i >= 0; i--) if (!(VOICES[i].end > now)) VOICES.splice(i, 1);
    }
    VOICES.push({ src, gn, end });
  }
  // fades out within 0.05 s everything this file is still playing (or has scheduled), and forgets it
  function hush() {
    try {
      const c = AUD.ctx;
      if (c) {
        const now = num(c.currentTime, 0);
        for (const v of VOICES) {
          if (!(v.end > now)) continue;
          try {
            const p = v.gn.gain;
            if (isFn(p.cancelAndHoldAtTime)) p.cancelAndHoldAtTime(now);
            else { const cur = num(p.value, FLOOR); p.cancelScheduledValues(now); p.setValueAtTime(cur, now); }
            p.linearRampToValueAtTime(0, now + 0.04);
          } catch (e) { /* the stop below still ends it */ }
          try { v.src.stop(now + 0.05); } catch (e) { /* already gone */ }
        }
      }
    } catch (e) { /* a hush never throws */ }
    VOICES.length = 0;
  }
  // a flutter: gain values 1 - depth x a seeded scatter, two a cycle (set with setValueCurveAtTime, which glides between them)
  function flutter(fl, dur) {
    const n = Math.max(2, Math.ceil(dur * fl[0] * 2) + 1), out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = 1 - fl[1] * hash(fl[2] + i * 1.618);
    return out;
  }
  // one voice of the noise versions (the layer's shape is above HITS): buffer -> highpass -> filters -> flutter gain -> envelope gain -> bus
  function voice(A, now, L, room) {
    const c = A.c, B = bufOf(A, L.buf);
    if (!B || !B.b) return;
    const t0 = now + Math.max(0, num(L.at, 0));
    let env = L.env, last = env[env.length - 1][0];
    if (room > 0 && num(L.at, 0) + last > room) {   // never past the take's end
      const s = (room - num(L.at, 0)) / last;
      env = env.map((p) => [p[0] * s, p[1], p[2]]);
      last = env[env.length - 1][0];
    }
    if (!(last > 0.01)) return;
    const src = c.createBufferSource(), hp = c.createBiquadFilter(), nodes = [src, hp];
    src.buffer = B.b;
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(hz(A, Math.max(110, num(L.hp, 130))), t0);
    hp.Q.setValueAtTime(0.7, t0);
    src.connect(hp);
    let tail = hp;
    for (const f of L.f || []) {
      const n = c.createBiquadFilter();
      n.type = f[0];
      n.frequency.setValueAtTime(hz(A, f[1]), t0);
      n.Q.setValueAtTime(Math.max(0.0001, num(f[2], 0.7)), t0);
      if (num(f[3], 0) > 0) n.frequency.linearRampToValueAtTime(hz(A, f[3]), t0 + Math.max(0.01, Math.min(last, num(f[4], last))));
      tail.connect(n); tail = n; nodes.push(n);
    }
    if (L.fl) {
      const fl = c.createGain();
      fl.gain.setValueCurveAtTime(flutter(L.fl, last), t0, last);
      tail.connect(fl); tail = fl; nodes.push(fl);
    }
    const gn = c.createGain();
    gn.gain.setValueAtTime(FLOOR, t0);
    for (const p of env) {
      const v = Math.max(FLOOR, p[1]), t = t0 + Math.max(0.001, p[0]);
      if (p[2] === 'lin') gn.gain.linearRampToValueAtTime(v, t); else gn.gain.exponentialRampToValueAtTime(v, t);
    }
    tail.connect(gn); gn.connect(A.bus); nodes.push(gn);
    const off = L.buf === 'debris' ? 0 : hash(t0 * 7.3 + num(L.fl && L.fl[2], 0)) * Math.max(0, B.len - last - num(L.at, 0) - 0.1);
    src.start(t0, off);
    src.stop(t0 + last + 0.03);
    track(src, gn, t0 + last + 0.03);
    done(src, nodes);
  }
  // plays one cue of a noise version; k stretches the lead-in and the flight (2 at half speed); the Gate shield changes nothing here
  function cueN(A, kind, o, k) {
    const now = num(A.c.currentTime, 0);
    let layers = null, room = 0;
    if (kind === 'nGather') layers = gatherLayers(o.dur * k);
    else if (kind === 'nLaunch') layers = launchLayers(num(o.size, 1));
    else if (kind === 'nFly') layers = flyLayers(o.dur * k);
    else if (kind === 'nHit') { layers = HITS[o.v]; room = num(o.room, 0) * k; }
    if (!layers) return;
    for (const L of layers) { try { voice(A, now, L, room); } catch (e) { /* one voice never stops another */ } }
  }
  function hz(A, f) { const top = num(A.c.sampleRate, 44100) * 0.45; f = num(f, 440); return f < 20 ? 20 : f > top ? top : f; }
  function env(param, t0, a, d, peak) {
    param.setValueAtTime(FLOOR, t0);
    param.exponentialRampToValueAtTime(Math.max(FLOOR * 2, peak), t0 + a);
    param.exponentialRampToValueAtTime(FLOOR, t0 + a + d);
    return t0 + a + d;
  }
  function done(src, nodes) { src.onended = () => { for (const n of nodes) { try { if (n) n.disconnect(); } catch (e) { /* gone */ } } }; }
  // one tone: { wave, f0, f1, glide, a, d, g, lp, at }
  function tone(A, now, v) {
    const c = A.c, t0 = now + Math.max(0, num(v.at, 0)), a = Math.max(0.002, num(v.a, 0.004)), d = Math.max(0.01, num(v.d, 0.1));
    const osc = c.createOscillator(), gn = c.createGain();
    osc.type = v.wave || 'sine';
    osc.frequency.setValueAtTime(hz(A, v.f0), t0);
    if (num(v.f1, 0) > 0) osc.frequency.exponentialRampToValueAtTime(hz(A, v.f1), t0 + Math.max(0.01, num(v.glide, a + d)));
    const end = env(gn.gain, t0, a, d, num(v.g, 0.1));
    let lp = null;
    if (num(v.lp, 0) > 0) { lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(hz(A, v.lp), t0); osc.connect(lp); lp.connect(gn); } else osc.connect(gn);
    gn.connect(A.bus);
    osc.start(t0); osc.stop(end + 0.03);
    track(osc, gn, end + 0.03);
    done(osc, [osc, lp, gn]);
  }
  // one noise burst: { type, f0, f1, q, a, d, g, at }
  function noise(A, now, v) {
    const c = A.c, t0 = now + Math.max(0, num(v.at, 0)), a = Math.max(0.002, num(v.a, 0.003)), d = Math.max(0.01, num(v.d, 0.1));
    const src = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain();
    src.buffer = A.buf;
    f.type = v.type || 'bandpass';
    f.Q.setValueAtTime(Math.max(0.0001, num(v.q, 1)), t0);
    f.frequency.setValueAtTime(hz(A, v.f0), t0);
    if (num(v.f1, 0) > 0) f.frequency.exponentialRampToValueAtTime(hz(A, v.f1), t0 + a + d);
    const end = env(gn.gain, t0, a, d, num(v.g, 0.1));
    src.connect(f); f.connect(gn); gn.connect(A.bus);
    src.start(t0, hash(t0 * 7.3) * 0.5); src.stop(end + 0.03);
    track(src, gn, end + 0.03);
    done(src, [src, f, gn]);
  }
  // plays one cue; k stretches the timed sounds (2 at half speed)
  function cue(A, kind, o, k, shield) {
    const now = num(A.c.currentTime, 0);
    switch (kind) {
      case 'gather': {
        const dur = o.dur * k;
        noise(A, now, { type: 'lowpass', f0: 300, f1: 2400, a: dur * 0.85, d: 0.1, g: 0.12 });
        tone(A, now, { wave: 'sine', f0: 110, f1: 330, glide: dur, a: dur * 0.85, d: 0.08, g: 0.06 });
        break;
      }
      case 'launch': {
        const s = num(o.size, 1);
        noise(A, now, { type: 'bandpass', f0: 900, f1: 280, q: 0.8, a: 0.01, d: 0.3, g: 0.22 * s });
        tone(A, now, { wave: 'sine', f0: 170, f1: 70, glide: 0.2, d: 0.22, g: 0.22 * s });
        noise(A, now, { type: 'highpass', f0: 2500, d: 0.05, g: 0.08 * s });
        break;
      }
      case 'fly': {
        const dur = o.dur * k;
        noise(A, now, { type: 'bandpass', f0: o.f0, f1: o.f1, q: 1.2, a: dur * 0.7, d: dur * 0.3 + 0.05, g: o.g });
        if (o.fire) noise(A, now, { type: 'highpass', f0: 3500, a: dur * 0.5, d: dur * 0.5, g: o.g * 0.35 });
        break;
      }
      case 'warn': {
        for (let i = 0; i < o.n; i++) tone(A, now, { wave: 'triangle', f0: 880, f1: 600, glide: 0.12, d: 0.13, g: 0.07, lp: 3000, at: i * o.gap * k });
        noise(A, now, { type: 'lowpass', f0: 120, f1: 300, a: o.n * o.gap * k, d: 0.2, g: 0.08 });
        break;
      }
      case 'whistle': {
        const dur = o.dur * k;
        tone(A, now, { wave: 'sine', f0: o.f0, f1: o.f1, glide: dur, a: dur * 0.6, d: dur * 0.4, g: o.g });
        noise(A, now, { type: 'bandpass', f0: 1200, f1: 500, q: 2, a: dur * 0.6, d: dur * 0.4, g: o.g * 0.8 });
        break;
      }
      case 'glint': {
        tone(A, now, { wave: 'sine', f0: 1760, f1: 2640, glide: 0.1, d: 0.25, g: 0.06 });
        tone(A, now, { wave: 'triangle', f0: 2637, d: 0.2, g: 0.04, at: 0.06 * k });
        break;
      }
      case 'roar': {
        const dur = o.dur * k;
        noise(A, now, { type: 'lowpass', f0: 380, f1: 1000, a: dur * 0.85, d: dur * 0.15 + 0.05, g: 0.22 });
        noise(A, now, { type: 'bandpass', f0: 900, f1: 2200, q: 1.4, a: dur * 0.8, d: dur * 0.2 + 0.05, g: 0.08 });
        tone(A, now, { wave: 'sine', f0: 1500, f1: 380, glide: dur, a: dur * 0.7, d: dur * 0.3, g: 0.05 });
        break;
      }
      case 'hit': {
        const s = num(o.size, 1);
        if (shield) {
          // a lighter clang: bright partials, a tick and a small thump
          tone(A, now, { wave: 'triangle', f0: 880, d: 0.42, g: 0.12 * s });
          tone(A, now, { wave: 'triangle', f0: 1320, d: 0.28, g: 0.07 * s });
          tone(A, now, { wave: 'sine', f0: 440, d: 0.5, g: 0.1 * s });
          noise(A, now, { type: 'highpass', f0: 3500, d: 0.05, g: 0.12 * s });
          tone(A, now, { wave: 'sine', f0: 100, f1: 55, glide: 0.15, d: 0.18, g: 0.22 * s });
        } else {
          // the boom: a low sine thump falling away, a noise burst closing down, a crack on top
          tone(A, now, { wave: 'sine', f0: 120, f1: 34, glide: 0.35, d: 0.6, g: 0.55 * s });
          noise(A, now, { type: 'lowpass', f0: 3000, f1: 160, d: 0.45, g: 0.42 * s });
          noise(A, now, { type: 'highpass', f0: 1800, d: 0.06, g: 0.18 * s });
          if (o.fire) noise(A, now, { type: 'bandpass', f0: 2500, q: 0.7, a: 0.02, d: 0.4, g: 0.1 * s });
          else {
            noise(A, now, { type: 'bandpass', f0: 600, q: 1, d: 0.35, g: 0.18 * s, at: 0.04 });
            tone(A, now, { wave: 'square', f0: 70, d: 0.18, g: 0.06 * s, lp: 300 });
          }
        }
        break;
      }
      default: break;
    }
  }
  function sound(id, phone, c0, c1, o) {
    try {
      if (phone !== 'cast') return;
      const list = cuesOf(id);
      if (!list || !(typeof c0 === 'number' && typeof c1 === 'number' && c1 > c0)) return;
      const due = list.filter((q) => q[0] >= c0 && q[0] < c1);
      if (!due.length) return;
      const A = audio();
      if (!A) return;
      o = o && typeof o === 'object' ? o : {};
      const sp = num(o.speed, 1), k = sp > 0 && sp < 1 ? 1 / sp : 1;
      for (const q of due) {
        try {
          if (/^n[A-Z]/.test(q[1])) cueN(A, q[1], q[2], k);
          else cue(A, q[1], q[2], k, o.shield === true);
        } catch (e) { /* one cue never stops another */ }
      }
    } catch (e) { /* a sound never stops a phone */ }
  }

  TWC.fxTakes = {
    TAKES, get, geom, path, draw, shake, sound, PROG, SPEC, SOUNDS, SOUND_TAKES, soundPick, hush, LOOKS, LOOK_TAKES, LOOK_MIX, lookPick,
    get soundPicked() { return PICK.id; },
    get lookPicked() { return LOOK.id; },
  };
})(globalThis);
