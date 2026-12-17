/* Tower slots: Spark cloud (concept sheet 12): spark-takes.js, the six ways in and the four thunders (plan
   .plans/ltw-sheet-12-spark-cloud.md, step 4, "Contract T", drawn against the opts of "Contract G"). Spark becomes a storm cloud that
   comes in, strikes every one of their units inside its shadow band on the lane with lightning, and leaves. A classic script: nothing
   runs at load but building the tables; it needs sheet 7's engine.js loaded first (TWC.hash, TWC.seg, TWC.ease, TWC.rng, TWC.col and
   the themes; every one has a local fallback, so a missing helper never throws) and reads TWC.slotsView.layout (yOf, the HUD and the
   dock) and TWC.slotsSfx (the sound) only when called. The stage (spark-stage.js, TWC.sparkStage) calls it behind typeof guards;
   without this file the stage plays its placeholder.

   What a take is. One way the cloud could come in, strike and leave, drawn over the real match screen on both phones: phone 'cast'
   (you at the bottom cast it on their units) and phone 'hit' (the Rival at the top casts it on yours). c is seconds after the tap.
   D is the delay (opts.delay, the picked timing: 0, 0.3 or 0.6). The way in runs from c = 0 for max(D, 0.12) s and ends at the
   strike; at "At once" (D 0) the strike lands at c = 0 while the cloud is still arriving, so the six differ mostly in how they leave.
   The strike's first moment S0 is the first hit's moment (D before any hit has landed). The cloud holds over the band until the last
   bolt (S0 + spread on a flurry with two or more victims, or the last hit's moment if later) plus the take's hold, then leaves over
   its leave time; hold + leave is the take's `after`, so on one strike the drawing ends `after` seconds after the strike's first
   moment, and on a flurry `after` seconds after its last bolt (at most D + 0.4 + 0.1 + 1.2, inside the stage's D + 2.0). The last
   "-25" pop (0.75 s) can hold the end a little later. Nothing is drawn before c = 0 or from that end on.

   The takes (TAKES, in this order; hold and leave in seconds, SPEC; the entry marked def: true is the picked one, Drops in, which the
   page opens on; the order is never changed by that):
     sweep  Sweeps over          the cloud comes from the caster's end (from under the dock's edge on 'cast', from under the HUD on
                                 'hit'), along the lane over the caster's own army, eases to rest over the band, with wind streaks
                                 behind it while it moves; strikes; carries on the same way over their side and fades past their
                                 gate. Hold 0.3, leave 0.9 (after 1.2).
     roll   Rolls in from the side   enters from the screen's left edge with a little overshoot, tilting and its puffs wobbling as
                                 it rolls, sits over the band, strikes, rolls out past the right edge. Hold 0.25, leave 0.75
                                 (after 1.0).
     boil   Boils up             eight small dark puffs appear at seeded spots on the band itself and rise and swell, one after
                                 another, into one cloud above it (flickering inside as it forms); strike; it thins to wisps that
                                 stretch out sideways and fade. Hold 0.3, leave 0.8 (after 1.1).
     drop   Drops in             comes down from above: large and faint (1.7 times its size, 50 px higher) shrinking down onto its
                                 place as a thing coming down from the sky, while a darker patch grows inside the shadow from a
                                 third of the band to the whole band; strikes; lifts away the same way. Hold 0.25, leave 0.75
                                 (after 1.0).
     swarm  Many small clouds    five to seven small clouds (round(band px / 22) + 3, kept to 5..7: small 5, theirs 6, wide and deep 7) pop in across the
                                 band one after another in a seeded order, each bobbing over its own spot; each bolt comes from the
                                 small cloud nearest the unit it strikes, which lights; then they pop away one after another with a
                                 white ring each. Hold 0.3, leave 0.7 (after 1.0).
     snap   Snap                 the field dims (an ink veil over the field box, 0.2) and the whole cloud is simply there (a 0.1 s
                                 settle from 1.08 times its size); strike; gone in 0.35 s: the cloud puffs out in 0.12 s and five
                                 wisps drift off and fade. Hold 0.25, leave 0.35 (after 0.6).

   What every take draws, from c = 0 on, clipped to the field box (y from the HUD's bottom to the dock's top; nothing over the HUD or
   the dock), back to front:
     the shadow   an ink patch over opts.band across the lane's whole width (view.board's x0 to x1), its top and bottom edges exactly at
                  yOf(b) and yOf(a), with a row of small cloud bumps (5 px) outside each edge and a dashed ink line on each true edge,
                  so the band's extent reads exactly (the band is the rule). It fades in over the way in (0.1 to 0.3), darkens at each
                  strike (up to +0.12), holds and fades out over the leave. snap's is full at once; drop adds its growing patch.
     the cloud    dark storm puffs (slate, a darker underside, a lighter top, a thick ink outline in the sheet 11 manner: one ink
                  silhouette, then the bodies), above the band: its underside 4 px above the band's far edge, kept clear of the HUD.
                  It is lit from inside at each bolt (the theme's spark colour and white, decaying over about 0.07 s) and flickers
                  twice during a way in of 0.25 s or more.
     the bolts    for every entry of opts.hits, at its moment: a jagged bolt from the cloud's underside (above the unit, inside the
                  cloud's span) to the unit's body, re-jagged every 0.06 s and flickering for 0.24 s: a soft glow, an ink edge, the
                  theme's spark colour (TWC.col(th, 'spark'), else '#ffe54d') and a white core, with one side branch; a white flash
                  and a spark ring on the unit (0.16 s); six ground sparks from its feet (0.4 s); "-n" (the hit's own damage, hp0 -
                  hp1, else 25) popping up beside it (0.75 s); a unit that survives crackles with small sparks for 0.5 s. A killed
                  Charger gets the same bolt.
     the flash    one white flash over the field box at the strike (0.32 for two frames, gone by 0.1 s) on "One strike"; on "A
                  flurry" (spread > 0) a small flicker (0.1 for 0.05 s) at every bolt. With no victim the strike still lights the
                  cloud and flashes, with no bolt.
   Nothing is drawn on guards (they are not units and are never in opts.hits) or on the caster's units (only hit units get bolts; the
   shadow is the band, which may lie over the caster's units nearest the line, by the rule).

   Reading opts (Contract G: { view, match, caster, target, speed, shadow, timing, strike, delay, spread, band: { a, b }, victims,
   hits, lead? }); every field is guarded, a missing one never throws:
     caster     0 or 1; else from the phone ('hit' is 1, anything else 0); the target is the other side
     delay      seconds from the tap to the strike; else timing.delay; else 0
     spread     seconds over which a flurry's bolts fall; else strike.spread; else 0
     band       { a, b } in lanes; else from match.line (or view.lineShown, or 50) and shadow { back, fwd } by Contract G's rule (else
                6 and 6); clamped to 0..100
     victims    the chosen ids (the count n spaces a flurry's ticks)
     hits       [{ t, id, kind, x, hp0, hp1, killed, c? }]. A hit's moment c (seconds after the tap) is hits[i].c when it is a
                number; else hits[i].t - opts.lead when opts.lead is a number (t on the stage's cycle clock); else the first of
                t - TWC.sparkStage.LEAD and t itself that lies within 0.02 s before to 0.2 s after the hit's planned moment (D + spread
                x i / (n - 1), i its place in victims); else that planned moment.
     view       view.board (x0, x1: the lane's edges; else the house lane 240, 60 to 300) and view.units, the view's own Map of unit
                records (slots-view.js newRec: sx the screen x, sf the feet's y, kind, big, side), read never written: a bolt ends
                on the record's body point (sf less BODY[kind] x SCALE[size], the view's recBody); a hit whose record is missing
                (or of the other side) falls back to its lane x on the lane's centre line (cx, yOf(x) plus the side's feet offset).
     speed      1 or 0.5 (the sound's lead-in stretches at half speed)
   Geometry: TWC.slotsView.layout.yOf, layout.hud.h (36) and layout.dock.y (500), else the house numbers (yOf(u) = 440 - 3.38 u).

   shake(id, c, opts) -> { x, y } px: zero before the strike's first moment S0, a kick of 3.5 px (mostly downward) at it, decaying
   (quadratic) to zero by S0 + 0.25; zero after.

   The sounds (SOUNDS; the entry marked def: true, Boom, is picked at load, else the first; soundPick(id), soundPicked). Every voice is a layer of data, as on sheet 11: a noise
   buffer ('white', 'brown' or 'crackle'; Zap's buzz an oscillator) through a highpass of 110 Hz or more, more filters (none resonant,
   Q 0.8 or less), an optional flutter (a seeded gain curve) and an envelope gain. Cues: a swell over the way in when D is 0.3 or
   more (none at "At once"), stretched at half speed; the strike sound at D (the planned strike, which the stage lands exactly: the
   hits are written after the frame's sound call, so the cue is planned, not read from hits); on a flurry with n >= 2 victims a short
   tick at D + spread x i / (n - 1) for i = 1 to n - 1 (planned; without victims, each later hit one frame after it lands). Strike and
   ticks are never stretched.
     swell     brown noise below a lowpass opening 250 to 700 Hz with a slow flutter, rising to 0.2 by 0.85 D, plus faint static
               (crackle above 2 kHz); silent at the strike
     crack     Crack: a snap (white above 2.2 kHz, gone by 35 ms), a split (white at 1.6 kHz, to 0.22 s), a thump (brown below 520 Hz,
               to 0.4 s), a crackling tail above 1.5 kHz to 0.5 s
     thunder   Crack and rumble: crack's snap, split and thump, then a fluttering rumble (brown below 380 Hz, from 0.06 s, to 1.56 s)
               and a slower roll under it (brown below 260 Hz, from 0.3 s, to 1.55 s)
     zap       Zap: a buzz (a sawtooth at 110 Hz under a lowpass of 2.6 kHz with a fast 32 a second flutter, and a square at 165 Hz),
               a fluttering sizzle (white above 3 kHz) and crackle, a small snap; all gone by 0.45 s, no thunder
     boom      Boom: a smaller snap, a deep clap (brown below 200 Hz, attack 8 ms, to 1.15 s), a body (brown below 600 Hz, to 0.7 s)
               and a rumble (brown below 300 Hz, fluttering, from 0.08 s to 1.18 s)
     ticks     crack, thunder, boom: a small snap and split (to 0.14 s); zap: a short buzz and sizzle (to 0.14 s)
   peak(id) estimates a version's strike peak (the summed envelopes, sampled every millisecond, flutter left at 1); every version
   stays at or under 1.3 times Crack's. sound(id, phone, c0, c1, opts) plays the cues whose moment lies in [c0, c1), from phone 'cast'
   only (the stage may call it on both phones; the other stays silent so nothing doubles). Made live with WebAudio on
   TWC.slotsSfx.context() into TWC.slotsSfx.bus('sfx'), no audio files, no timers (all scheduled on the audio clock). Silent when the
   sfx script is missing or off, there is no context, it is not running, or TWC.capture is true; never throws.

   Contract (TWC.sparkTakes):
     TAKES                 frozen [{ id, name, about, after, def? }], the order above; def: true on drop alone
     get(id)               the take with that id, or null (the stage's takeOf gives an unknown id the take marked def)
     draw(ctx, th, id, phone, c, opts)   draws take id at c; nothing when c < 0, at or after the take's end (above) or for an unknown
                           id. Pure: everything is a function of its arguments and the view's records (no state between frames,
                           TWC.hash for every scatter, never the system random); one save round the whole take, restored in a
                           finally; a missing theme draws in the toy palette.
     shake(id, c, opts)    above
     SOUNDS                frozen [{ id, name, about, def? }]: crack, thunder, zap, boom; def: true on boom alone
     soundPick(id)         picks a version (false for an unknown id, the pick unchanged); soundPicked reads it (a getter; boom at load)
     sound(id, phone, c0, c1, opts)   above
     hush()                fades out within 0.05 s every voice this file is playing or has scheduled, then forgets them
     peak(id)              the estimated strike peak of a version (above); null for an unknown id
     SPEC                  frozen { <take id>: { hold, leave } }, and the shared timings (for the check)
     LAYERS                frozen { strike: { <sound id>: [layers] }, tick: { <sound id>: [layers] } } (for the check)
     timeOf(id, opts)      the take's time plan at those opts: { D, sp, n, inT, S0, last, leaveAt, leaveEnd, end, hits: [{ c, id,
                           kind, x, dmg, killed }] } (for the check and the page)
   This file keeps per audio context its noise buffers and the list of voices for hush(), and one pick, the sound version. The only
   global it adds is TWC.sparkTakes. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2;
  const W = 360;
  const EPS = 1e-6;
  const WAY_MIN = 0.12;      // the shortest way in (s)
  const DMG = 25;            // Spark's damage today, when a hit carries no hp0 and hp1
  const BOLT_LIFE = 0.24, UNIT_FLASH = 0.16, SPARKS_LIFE = 0.4, CRACKLE_AT = 0.06, CRACKLE_LEN = 0.5, POP_LIFE = 0.75;
  const KICK = 3.5, KICK_T = 0.25;

  /* ------------------------------------------------------------------ the takes */
  // def true marks the picked take (Drops in); the order of the list never changes
  function tk(id, name, about, after, def) { return Object.freeze(def ? { id, name, about, after, def: true } : { id, name, about, after }); }
  const TAKES = Object.freeze([
    tk('sweep', 'Sweeps over',
      'The cloud comes in from the caster\'s end over its own army, strikes everything in its shadow, then carries on over their side and fades past their gate.', 1.2),
    tk('roll', 'Rolls in from the side',
      'The cloud rolls in from the left edge of the screen, sits over the shadow, strikes and rolls out to the right.', 1.0),
    tk('boil', 'Boils up',
      'Small dark puffs rise from the shadow and swell into one cloud, which strikes and then thins away to wisps.', 1.1),
    tk('drop', 'Drops in',
      'The cloud comes down from the sky while its shadow grows darker, strikes and lifts away.', 1.0, true),
    tk('swarm', 'Many small clouds',
      'Five to seven small clouds pop in across the shadow one after another, each strikes what is under it, then they pop away.', 1.0),
    tk('snap', 'Snap',
      'The field dims and the cloud is simply there; it strikes and is gone in a moment with a few wisps.', 0.6),
  ]);
  const BY_ID = {};
  for (const t of TAKES) BY_ID[t.id] = t;
  function get(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null; }
  // hold over the band after the last bolt, then the leave; hold + leave = the take's after
  const SPEC = Object.freeze({
    sweep: Object.freeze({ hold: 0.3, leave: 0.9 }),
    roll: Object.freeze({ hold: 0.25, leave: 0.75 }),
    boil: Object.freeze({ hold: 0.3, leave: 0.8 }),
    drop: Object.freeze({ hold: 0.25, leave: 0.75 }),
    swarm: Object.freeze({ hold: 0.3, leave: 0.7 }),
    snap: Object.freeze({ hold: 0.25, leave: 0.35 }),
    shared: Object.freeze({ wayMin: WAY_MIN, dmg: DMG, bolt: BOLT_LIFE, unitFlash: UNIT_FLASH, sparks: SPARKS_LIFE, crackle: CRACKLE_LEN, pop: POP_LIFE, kick: KICK, kickT: KICK_T }),
  });

  /* ------------------------------------------------------------------ small helpers (engine first, local fallback) */
  function isFn(v) { return typeof v === 'function'; }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function fin(v) { return typeof v === 'number' && Number.isFinite(v); }
  function c01(v) { v = num(v, 0); return v < 0 ? 0 : v > 1 ? 1 : v; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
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

  // the toy palette, the fallback for every theme key this file reads; the storm colours are literal (no theme has them)
  const TOY = { ink: '#2b2238', white: '#ffffff', spark: '#ffe54d' };
  const STORM = { body: '#5a5f82', dark: '#3b3e5c', top: '#8b91b9', wisp: '#9aa0c4' };
  function pal(th) {
    const ok = !!(th && th.c && typeof th.c === 'object');
    const c = ok ? th.c : TWC.themes && TWC.themes.toy && TWC.themes.toy.c ? TWC.themes.toy.c : {};
    const out = {};
    for (const k in TOY) out[k] = typeof c[k] === 'string' && c[k] ? c[k] : TOY[k];
    if (ok && isFn(TWC.col)) { try { const s = TWC.col(th, 'spark'); if (typeof s === 'string' && s) out.spark = s; } catch (e) { /* the fallback stands */ } }
    return Object.assign(out, STORM);
  }
  function fontOf(th) { return th && typeof th.fontHead === 'string' && th.fontHead ? th.fontHead : 'system-ui, sans-serif'; }

  /* ------------------------------------------------------------------ geometry */
  const HOUSE = { x0: 60, x1: 300, hud: 36, dockY: 500, Y0: 440, PXL: 3.38 };
  const FEET_OFF = [9, -1];   // a unit's feet below its lane point (px), per side (slots-view.js)
  const BODY = { grunt: 11, brute: 15, giant: 15, charger: 9, guard: 11 };
  const SCALE = { grunt: 0.9, brute: 1, giant: 1.55, charger: 0.95, guard: 1, bigbrute: 1.35, biggiant: 2.0, bigcharger: 1.5 };
  function geom(view) {
    const G = { x0: HOUSE.x0, x1: HOUSE.x1, cx: 180, hud: HOUSE.hud, dockY: HOUSE.dockY, yOfL: null };
    const L = TWC.slotsView && TWC.slotsView.layout;
    if (L && typeof L === 'object') {
      try {
        if (L.hud && fin(L.hud.h)) G.hud = L.hud.h;
        if (L.dock && fin(L.dock.y)) G.dockY = L.dock.y;
        if (isFn(L.yOf)) G.yOfL = L.yOf;
      } catch (e) { /* the house numbers stand */ }
    }
    const b = view && typeof view === 'object' ? view.board : null;
    if (b && fin(b.x0) && fin(b.x1) && b.x1 > b.x0) { G.x0 = b.x0; G.x1 = b.x1; }
    G.cx = (G.x0 + G.x1) / 2;
    G.yOf = (u) => {
      u = num(u, 50);
      if (G.yOfL) { try { const y = G.yOfL(u); if (fin(y)) return y; } catch (e) { /* fall through */ } }
      return HOUSE.Y0 - u * HOUSE.PXL;
    };
    return G;
  }
  function casterOf(phone, opts) {
    if (opts && (opts.caster === 0 || opts.caster === 1)) return opts.caster;
    return phone === 'hit' ? 1 : 0;
  }
  // the band in lanes { a, b } (a <= b), from opts.band, else Contract G's rule from the line and the shadow
  function bandOf(opts, caster) {
    const B = opts.band;
    let a, b;
    if (B && typeof B === 'object' && fin(B.a) && fin(B.b)) { a = Math.min(B.a, B.b); b = Math.max(B.a, B.b); }
    else {
      const line = num(opts.match && opts.match.line, num(opts.view && opts.view.lineShown, 50));
      const sh = opts.shadow && typeof opts.shadow === 'object' ? opts.shadow : {};
      const back = Math.max(0, num(sh.back, 6)), fwd = Math.max(0, num(sh.fwd, 6));
      if (caster === 1) { a = line - fwd; b = line + back; } else { a = line - back; b = line + fwd; }
    }
    return { a: clamp(a, 0, 100), b: clamp(b, 0, 100) };
  }
  // a hit unit's screen points: { x, feet, body, from ('view' | 'lane') }
  function posOf(G, opts, h, target) {
    const U = opts.view && typeof opts.view === 'object' ? opts.view.units : null;
    let r = null;
    if (U && isFn(U.get)) {
      try {
        r = U.get(h.id);
        if (!r && typeof h.id === 'string' && h.id !== '' && fin(Number(h.id))) r = U.get(Number(h.id));
      } catch (e) { r = null; }
    }
    if (r && typeof r === 'object' && fin(r.sx) && fin(r.sf) && (r.side === undefined || r.side === target)) {
      const kind = typeof r.kind === 'string' ? r.kind : h.kind;
      const key = r.big && (kind === 'brute' || kind === 'giant' || kind === 'charger') ? 'big' + kind : kind;
      const sc = SCALE[key] || SCALE[kind] || 1;
      const feet = clamp(r.sf, G.hud + 4, G.dockY - 2);
      return { x: clamp(r.sx, 4, W - 4), feet, body: feet - (BODY[kind] || 11) * sc, from: 'view' };
    }
    const feet = clamp(G.yOf(clamp(num(h.x, 50), 0, 100)) + FEET_OFF[target === 1 ? 1 : 0], G.hud + 4, G.dockY - 2);
    return { x: G.cx, feet, body: feet - 10, from: 'lane' };
  }

  /* ------------------------------------------------------------------ the time plan */
  function hitsOf(opts, D, sp) {
    const list = Array.isArray(opts.hits) ? opts.hits : [];
    const vic = Array.isArray(opts.victims) ? opts.victims : null;
    const n = vic ? vic.length : list.length;
    const lead = num(opts.lead, NaN);
    const SS = TWC.sparkStage && typeof TWC.sparkStage === 'object' ? TWC.sparkStage : null;
    let sLead = NaN;
    try { sLead = SS ? num(SS.LEAD, NaN) : NaN; } catch (e) { sLead = NaN; }
    const out = [];
    list.forEach((h, i) => {
      if (!h || typeof h !== 'object') return;
      let idx = vic ? vic.indexOf(h.id) : -1;
      if (idx < 0) idx = i;
      const plan = D + (n > 1 ? sp * idx / (n - 1) : 0);
      let c;
      if (fin(h.c)) c = h.c;
      else if (fin(lead) && fin(h.t)) c = h.t - lead;
      else {
        const cands = [];
        if (fin(sLead) && fin(h.t)) cands.push(h.t - sLead);
        if (fin(h.t)) cands.push(h.t);
        c = cands.find((x) => x >= plan - 0.02 && x <= plan + 0.2);
        if (c === undefined) c = plan;
      }
      c = Math.max(0, c);
      const hp0 = num(h.hp0, NaN), hp1 = num(h.hp1, NaN);
      const dmg = fin(hp0) && fin(hp1) && hp0 > hp1 ? hp0 - hp1 : DMG;
      out.push({ c, id: h.id, kind: typeof h.kind === 'string' ? h.kind : 'grunt', x: num(h.x, 50), dmg, killed: h.killed === true || (fin(hp1) && hp1 <= 0), i: out.length, seed: num(Number(h.id), i) * 7.13 + i * 1.91 + 3 });
    });
    out.sort((p, q) => p.c - q.c || p.i - q.i);
    return out;
  }
  function timeOf(id, opts) {
    opts = opts && typeof opts === 'object' ? opts : {};
    const S = SPEC[id] && SPEC[id].hold !== undefined ? SPEC[id] : SPEC.sweep;
    const D = Math.max(0, num(opts.delay, num(opts.timing && opts.timing.delay, 0)));
    const sp = Math.max(0, num(opts.spread, num(opts.strike && opts.strike.spread, 0)));
    const hits = hitsOf(opts, D, sp);
    const n = Array.isArray(opts.victims) ? opts.victims.length : hits.length;
    const inT = Math.max(D, WAY_MIN);
    const S0 = hits.length ? hits[0].c : D;
    const lastHit = hits.length ? hits[hits.length - 1].c : S0;
    const last = Math.max(S0 + (n > 1 ? sp : 0), lastHit);
    const leaveAt = Math.max(last, inT) + S.hold, leaveEnd = leaveAt + S.leave;
    const end = Math.max(leaveEnd, hits.length ? lastHit + POP_LIFE : 0);
    return { D, sp, n, flurry: sp > 0, inT, S0, last, leaveAt, leaveEnd, end, hits };
  }

  /* ------------------------------------------------------------------ drawing pieces (raw canvas calls; alpha by globalAlpha) */
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }
  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), num(rot, 0), 0, TAU); }
  function fillA(ctx, col, a) {
    if (!(a > 0.002)) return;
    ctx.globalAlpha = c01(a); ctx.fillStyle = col; ctx.fill();
  }
  function strokeA(ctx, col, a, lw) {
    if (!(a > 0.002)) return;
    ctx.globalAlpha = c01(a); ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.3, lw); ctx.stroke();
  }
  function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
  function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); }

  // The cloud's puffs in units of its half width hw: [x, y, rx, ry]; the first three make the flat underside (bottom at +0.34), the
  // top reaches -0.70
  const PUFF = [
    [-0.6, 0.14, 0.24, 0.2], [0, 0.16, 0.3, 0.18], [0.6, 0.14, 0.24, 0.2],
    [-0.74, 0.04, 0.26, 0.26], [-0.42, -0.14, 0.36, 0.36], [-0.02, -0.26, 0.44, 0.44], [0.4, -0.14, 0.36, 0.36], [0.74, 0.04, 0.27, 0.27],
  ];
  const UNDER = 0.34, TOPX = 0.70;
  // the puffs of a cloud centred at x, y of half width hw (seeded jitter); each { x, y, r, ry, u, v }
  function puffsAt(x, y, hw, seed) {
    return PUFF.map((p, i) => {
      const k = 0.94 + 0.12 * hash(seed + i * 1.7);
      return { x: x + (p[0] + (hash(seed + i * 3.1) - 0.5) * 0.05) * hw, y: y + p[1] * hw, r: p[2] * hw * k, ry: p[3] * hw * k, u: p[0], v: p[1], i };
    });
  }
  // a storm cloud from its puffs: one ink silhouette, the slate bodies, a darker underside, a lighter top, lit from inside
  function drawCloud(ctx, P, puffs, a, lit, lw) {
    if (!(a > 0.01) || !puffs.length) return;
    lw = num(lw, 3);
    for (const p of puffs) { ell(ctx, p.x, p.y, p.r + lw, p.ry + lw); fillA(ctx, P.ink, a); }
    for (const p of puffs) { ell(ctx, p.x, p.y, p.r, p.ry); fillA(ctx, P.body, a); }
    for (const p of puffs) { ell(ctx, p.x, p.y + p.ry * 0.3, p.r * 0.75, p.ry * 0.7); fillA(ctx, P.dark, a * 0.85); }
    for (const p of puffs) { if (p.v < 0.1) { ell(ctx, p.x - p.r * 0.2, p.y - p.ry * 0.25, p.r * 0.55, p.ry * 0.55); fillA(ctx, P.top, a * 0.9); } }
    if (lit > 0.02) {
      for (const p of puffs) { ell(ctx, p.x, p.y, p.r * 0.72, p.ry * 0.72); fillA(ctx, P.spark, a * lit * 0.6); }
      for (const p of puffs) { ell(ctx, p.x, p.y, p.r * 0.36, p.ry * 0.36); fillA(ctx, P.white, a * lit * 0.7); }
    }
  }
  // the band's shadow: an ink patch exactly over the band across the lane, small cloud bumps outside each edge, a dashed ink line on
  // each true edge
  function drawShadow(ctx, P, G, yT, yB, a) {
    if (!(a > 0.004) || !(yB > yT)) return;
    const x0 = G.x0, x1 = G.x1, n = Math.max(4, Math.round((x1 - x0) / 26)), r = (x1 - x0) / n / 2, bump = Math.min(5, r * 0.45);
    ctx.beginPath();
    ctx.moveTo(x0, yT);
    for (let i = 0; i < n; i++) ctx.ellipse(x0 + r + 2 * r * i, yT, r, bump, 0, PI, TAU, false);
    ctx.lineTo(x1, yB);
    for (let i = n - 1; i >= 0; i--) ctx.ellipse(x0 + r + 2 * r * i, yB, r, bump, 0, 0, PI, false);
    ctx.closePath();
    fillA(ctx, P.ink, a);
    ctx.setLineDash([6, 5]);
    for (const y of [yT, yB]) { line(ctx, x0, y, x1, y); strokeA(ctx, P.ink, Math.min(0.6, a * 1.6), 1.6); }
    ctx.setLineDash([]);
  }
  // a jagged bolt's points from (x0, y0) to (x1, y1), re-jagged per flick
  function boltPts(x0, y0, x1, y1, seed) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const n = Math.max(4, Math.round(L / 15)), amp = Math.min(11, L * 0.12), pts = [{ x: x0, y: y0 }];
    for (let i = 1; i < n; i++) {
      const t = i / n, o = (hash(seed + i * 2.3) - 0.5) * 2 * amp * Math.sqrt(Math.sin(PI * t));
      pts.push({ x: x0 + dx * t + nx * o, y: y0 + dy * t + ny * o });
    }
    pts.push({ x: x1, y: y1 });
    return pts;
  }
  function strokeBolt(ctx, P, pts, a, w) {
    poly(ctx, pts); strokeA(ctx, P.spark, a * 0.3, 12 * w);
    poly(ctx, pts); strokeA(ctx, P.ink, a * 0.9, 6.5 * w);
    poly(ctx, pts); strokeA(ctx, P.spark, a, 4.4 * w);
    poly(ctx, pts); strokeA(ctx, P.white, a, 1.8 * w);
  }
  // one bolt with a side branch, u seconds after its moment
  function drawBolt(ctx, P, o, p, u, seed) {
    if (u < 0 || u >= BOLT_LIFE) return;
    const f = u < 0.07 ? 1 : u < 0.1 ? 0.35 : u < 0.17 ? 1 : 1 - (u - 0.17) / (BOLT_LIFE - 0.17);
    const sd = seed + Math.floor(u / 0.06) * 13.7;
    const pts = boltPts(o.x, o.y, p.x, p.body, sd);
    strokeBolt(ctx, P, pts, f, 1);
    const k = Math.max(1, Math.floor(pts.length * 0.4)), b0 = pts[k], side = hash(sd + 5) < 0.5 ? -1 : 1;
    const bx = b0.x + side * (14 + 10 * hash(sd + 7)), by = b0.y + 12 + 8 * hash(sd + 9);
    strokeBolt(ctx, P, boltPts(b0.x, b0.y, bx, by, sd + 31), f * 0.8, 0.6);
  }
  // the unit's flash and spark ring, its ground sparks, its crackle (survivors), u seconds after its hit
  function drawStruck(ctx, P, p, u, seed, killed) {
    if (u < UNIT_FLASH) {
      const q = u / UNIT_FLASH;
      circle(ctx, p.x, p.body, 9 + 13 * q); fillA(ctx, P.white, 0.9 * (1 - q));
      circle(ctx, p.x, p.body, 8 + 20 * ease('outCubic', q)); strokeA(ctx, P.spark, 1 - q, 3.2 * (1 - q) + 0.6);
    }
    if (u < SPARKS_LIFE) {
      const q = u / SPARKS_LIFE;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const an = -PI * (0.1 + 0.8 * (i + hash(seed + i * 3.3)) / 6), sp = 70 + 60 * hash(seed + i * 5.1);
        const u0 = Math.max(0, u - 0.04);
        const x0 = p.x + Math.cos(an) * sp * u0, y0 = p.feet + Math.sin(an) * sp * u0 + 220 * u0 * u0;
        const x1 = p.x + Math.cos(an) * sp * u, y1 = p.feet + Math.sin(an) * sp * u + 220 * u * u;
        line(ctx, x0, y0, x1, y1); strokeA(ctx, i % 2 ? P.white : P.spark, 1 - q, 2.6 * (1 - q) + 0.6);
      }
    }
    if (!killed && u >= CRACKLE_AT && u < CRACKLE_AT + CRACKLE_LEN) {
      const q = (u - CRACKLE_AT) / CRACKLE_LEN, sd = seed + 50 + Math.floor(u / 0.05) * 3.9;
      ctx.lineCap = 'round';
      for (let j = 0; j < 3; j++) {
        const an = hash(sd + j * 2.1) * TAU, r0 = 7 + 4 * hash(sd + j * 1.3);
        const pts = [];
        for (let s = 0; s < 4; s++) {
          const aa = an + s * 0.45, rr = r0 + (s % 2 ? 5 : 0);
          pts.push({ x: p.x + Math.cos(aa) * rr, y: p.body + Math.sin(aa) * rr * 0.9 });
        }
        poly(ctx, pts); strokeA(ctx, P.ink, 0.6 * (1 - q), 3.2);
        poly(ctx, pts); strokeA(ctx, j % 2 ? P.white : P.spark, 1 - q, 1.7);
      }
    }
  }
  // "-n" popping up beside the unit
  function drawPop(ctx, P, th, p, u, dmg) {
    if (u < 0 || u >= POP_LIFE) return;
    const k = ease('outBack', seg(u, 0, 0.14)), a = 1 - seg(u, POP_LIFE - 0.25, POP_LIFE);
    const px = Math.round(16 * (0.55 + 0.45 * k));
    const x = clamp(p.x + 16, 20, W - 20), y = p.body - 12 - 18 * ease('outCubic', u / POP_LIFE);
    ctx.font = '900 ' + px + 'px ' + fontOf(th);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const txt = '-' + Math.round(dmg);
    ctx.globalAlpha = c01(a); ctx.lineWidth = 4.5; ctx.strokeStyle = P.ink; ctx.strokeText(txt, x, y);
    ctx.fillStyle = P.spark; ctx.fillText(txt, x, y);
  }

  /* ------------------------------------------------------------------ the six ways in: the clouds at c */
  // X: { G, P, TM, cs, tg, yT, yB, hw, cyRest, dir (-1: the target is up the screen) }. Each returns [cloud] where a cloud is
  // { puffs, a, cx, cy, hw (its drawn half width), lw } and draws its own extras (wind, wisps, rings) through X.after.
  function single(X, x, y, s, a) {
    const hw = X.hw * s;
    return { puffs: puffsAt(x, y, hw, 17), a, cx: x, cy: y, hw, lw: 3 };
  }
  function moveQ(c, X) { const T = X.TM; return { q: seg(c, 0, T.inT), lq: seg(c, T.leaveAt, T.leaveEnd) }; }

  function cloudsSweep(ctx, c, X) {
    const G = X.G, { q, lq } = moveQ(c, X), up = X.dir < 0;
    const yStart = up ? G.dockY + 0.15 * X.hw : G.hud + 0.05 * X.hw;
    const yEnd = up ? G.hud - 0.4 * X.hw : G.dockY + 0.75 * X.hw;
    let y, a = 1, moving;
    if (c < X.TM.leaveAt) { y = lerp(yStart, X.cyRest, ease('outCubic', q)); moving = 1 - q; }
    else { y = lerp(X.cyRest, yEnd, ease('inQuad', lq)); a = 1 - seg(lq, 0.6, 1); moving = Math.sin(PI * Math.min(1, lq * 1.3)); }
    const x = G.cx + 6 * Math.sin(c * 5);
    const cl = single(X, x, y, 1, a);
    // wind streaks behind it (toward where it came from) while it moves
    if (moving > 0.05) {
      const back = -X.dir;   // it always moves toward the target's end, so the streaks trail toward the caster's
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const lx = x + (i - 1.5) * X.hw * 0.42, ly = y + back * (X.hw * (0.25 + 0.12 * (i % 2)));
        line(ctx, lx, ly, lx, ly + back * (26 + 16 * hash(i * 3.7 + 1)));
        strokeA(ctx, X.P.white, 0.75 * moving * a, 2.4);
      }
    }
    return [cl];
  }

  function cloudsRoll(ctx, c, X) {
    const G = X.G, { q, lq } = moveQ(c, X);
    const xStart = -0.8 * X.hw, xEnd = W + 0.95 * X.hw;
    let x, moving;
    if (c < X.TM.leaveAt) { x = lerp(xStart, G.cx, ease('outBack', q)); moving = 1 - q; }
    else { x = lerp(G.cx, xEnd, ease('inQuad', lq)); moving = lq > 0 ? 1 : 0; }
    const cl = single(X, x, X.cyRest, 1, 1);
    // it tumbles as it rolls: the puffs turn a little about the centre and wobble
    const ang = -(x - G.cx) / X.hw * 0.22, ca = Math.cos(ang), sa = Math.sin(ang);
    cl.puffs = cl.puffs.map((p, i) => {
      const dx = p.x - x, dy = p.y - X.cyRest, w = 1 + 0.1 * moving * Math.sin(c * 16 + i * 1.4);
      return Object.assign({}, p, { x: x + dx * ca - dy * sa, y: X.cyRest + dx * sa + dy * ca, r: p.r * w, ry: p.ry * w });
    });
    return [cl];
  }

  function cloudsBoil(ctx, c, X) {
    const G = X.G, { q, lq } = moveQ(c, X), fin0 = puffsAt(G.cx, X.cyRest, X.hw, 17), N = fin0.length;
    let a = 1;
    const puffs = fin0.map((p, i) => {
      if (c < X.TM.leaveAt) {
        const qi = c01((q - 0.06 * i) / (1 - 0.06 * (N - 1)));
        const sx = G.cx + (hash(41 + i * 5.1) - 0.5) * (G.x1 - G.x0) * 0.85, sy = lerp(X.yT + 6, Math.max(X.yT + 6, X.yB - 6), hash(43 + i * 7.3));
        const e = ease('outCubic', qi), s = 0.18 + 0.82 * ease('outBack', qi);
        return Object.assign({}, p, { x: lerp(sx, p.x, e), y: lerp(sy, p.y, e), r: p.r * s, ry: p.ry * s });
      }
      // the leave: thin to wisps, stretched sideways and drifting apart
      const side = p.u < -0.05 ? -1 : p.u > 0.05 ? 1 : (i % 2 ? 1 : -1);
      return Object.assign({}, p, { x: p.x + side * X.hw * 0.7 * ease('outCubic', lq), y: p.y - 10 * lq, r: p.r * (1 + 0.6 * lq), ry: p.ry * (1 - 0.78 * lq) });
    });
    if (c >= X.TM.leaveAt) a = 1 - ease('inQuad', lq);
    else a = 0.55 + 0.45 * q;
    return [{ puffs, a, cx: G.cx, cy: X.cyRest, hw: X.hw, lw: c >= X.TM.leaveAt ? 3 * (1 - 0.6 * lq) : 2 + q }];
  }

  function cloudsDrop(ctx, c, X) {
    const G = X.G, P = X.P, { q, lq } = moveQ(c, X);
    let s, a, y, grow;
    if (c < X.TM.leaveAt) { const e = ease('outCubic', q); s = lerp(1.7, 1, e); a = 0.35 + 0.65 * seg(q, 0, 0.7); y = X.cyRest - 50 * (1 - e); grow = q; }
    else { const e = ease('inQuad', lq); s = lerp(1, 1.7, e); a = 1 - seg(lq, 0.2, 1); y = X.cyRest - 50 * e; grow = 1 - lq; }
    // the darker patch growing inside the shadow (the true band is the shadow under it)
    const hb = (X.yB - X.yT) / 2, k = 0.3 + 0.7 * grow;
    ell(ctx, G.cx, X.yT + hb, (G.x1 - G.x0) / 2 * k, hb * k); fillA(ctx, P.ink, 0.06 + 0.16 * grow);
    return [single(X, G.cx, y, s, a)];
  }

  function swarmSpots(X) {
    const G = X.G, hB = X.yB - X.yT, n = clamp(Math.round(hB / 22) + 3, 5, 7), hs = Math.min(34, (G.x1 - G.x0) / n * 0.72);
    const ranks = [];
    for (let i = 0; i < n; i++) ranks.push({ i, h: hash(61 + i * 4.3) });
    ranks.sort((p, q) => p.h - q.h);
    const rank = [];
    ranks.forEach((r, k) => { rank[r.i] = k; });
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = G.x0 + (i + 0.5) * (G.x1 - G.x0) / n, gy = X.yT + hB * (i % 2 ? 0.72 : 0.3);
      const cy = Math.max(gy - UNDER * hs - 18, G.hud + (TOPX + UNDER) * hs + 4);
      out.push({ i, x, cy, hs, rank: rank[i] });
    }
    return out;
  }
  function cloudsSwarm(ctx, c, X) {
    const P = X.P, T = X.TM, spots = swarmSpots(X), n = spots.length, out = [];
    for (const sp of spots) {
      const ti = T.inT * (0.05 + 0.8 * sp.rank / (n - 1));
      const pop = seg(c, ti, ti + 0.12);
      if (!(pop > 0)) { out.push(null); continue; }
      const tj = T.leaveAt + (T.leaveEnd - T.leaveAt - 0.16) * sp.rank / (n - 1), lp = seg(c, tj, tj + 0.16);
      const s = Math.max(0.05, ease('outBack', pop)) * (1 + 0.3 * lp), a = 1 - lp;
      const y = sp.cy + 2.5 * Math.sin(c * 7 + sp.i * 1.9);
      if (lp > 0 && lp < 1) { circle(ctx, sp.x, y, sp.hs * (0.5 + 0.9 * lp)); strokeA(ctx, P.white, 1 - lp, 3.5 * (1 - lp) + 0.6); }
      out.push(a > 0.01 ? { puffs: puffsAt(sp.x, y, sp.hs * s, 71 + sp.i * 9), a, cx: sp.x, cy: y, hw: sp.hs * s, lw: 2.4 } : null);
    }
    return out;
  }

  function cloudsSnap(ctx, c, X) {
    const G = X.G, P = X.P, T = X.TM;
    if (c < T.leaveAt) {
      const s = 1 + 0.08 * (1 - ease('outCubic', seg(c, 0, 0.1)));
      return [single(X, G.cx, X.cyRest, s, 1)];
    }
    const lq = seg(c, T.leaveAt, T.leaveEnd), pq = seg(c, T.leaveAt, T.leaveAt + 0.12);
    // five wisps drift off from the puffs
    const base = puffsAt(G.cx, X.cyRest, X.hw, 17);
    for (let j = 0; j < 5; j++) {
      const p = base[3 + j], side = p.u < 0 ? -1 : 1, wq = seg(c, T.leaveAt + 0.03, T.leaveEnd);
      const wx = p.x + side * 44 * ease('outCubic', wq), wy = p.y - 12 * wq;
      ell(ctx, wx, wy, p.r * (0.7 + 0.5 * wq), Math.max(1.5, p.ry * 0.28 * (1 - wq))); fillA(ctx, P.wisp, 0.85 * (1 - wq) * seg(c, T.leaveAt, T.leaveAt + 0.05));
    }
    return lq < 1 && pq < 1 ? [single(X, G.cx, X.cyRest, 1 + 0.12 * pq, 1 - pq)] : [];
  }
  const CLOUDS = { sweep: cloudsSweep, roll: cloudsRoll, boil: cloudsBoil, drop: cloudsDrop, swarm: cloudsSwarm, snap: cloudsSnap };

  /* ------------------------------------------------------------------ the drawing */
  // how bright a cloud is lit at c: the bolts it threw (decay 0.07 s), the dry strike, two flickers in a long way in
  function litAt(c, X, moments) {
    let l = 0;
    for (const m of moments) { const u = c - m; if (u >= 0 && u < 0.3) l = Math.max(l, Math.exp(-u / 0.07)); }
    const T = X.TM;
    if (T.inT >= 0.25 && c < T.S0) for (const f of [0.45, 0.75]) { const u = c - T.inT * f; if (u >= 0 && u < 0.12) l = Math.max(l, 0.45 * Math.exp(-u / 0.04)); }
    return c01(l);
  }
  // the shadow's darkness at c
  function shadowA(id, c, X) {
    const T = X.TM;
    const q = id === 'snap' ? seg(c, 0, 0.06) : seg(c, 0, T.inT);
    let a = c >= T.S0 - EPS ? 0.3 : 0.1 + 0.2 * q;
    const ms = T.hits.length ? T.hits.map((h) => h.c) : [T.S0];
    let pulse = 0;
    for (const m of ms) { const u = c - m; if (u >= 0 && u < 0.3) pulse = Math.max(pulse, 0.12 * (1 - u / 0.3)); }
    a += pulse;
    return a * (1 - seg(c, T.leaveAt, T.leaveEnd));
  }
  // the cloud a bolt to x comes from: the nearest drawn cloud by x
  function nearest(clouds, x) {
    let best = null, d = Infinity;
    for (const cl of clouds) { if (!cl) continue; const dd = Math.abs(cl.cx - x); if (dd < d) { d = dd; best = cl; } }
    return best;
  }
  function originOf(cl, x, seed) {
    const hw = cl.hw;
    return { x: clamp(x, cl.cx - 0.62 * hw, cl.cx + 0.62 * hw) + (hash(seed + 0.5) - 0.5) * 8, y: cl.cy + 0.28 * hw };
  }

  function draw(ctx, th, id, phone, c, opts) {
    const T = get(id);
    if (!ctx || !T || !(typeof c === 'number' && c >= 0)) return;
    opts = opts && typeof opts === 'object' ? opts : {};
    const TM = timeOf(id, opts);
    if (c >= TM.end) return;
    const P = pal(th), G = geom(opts.view), cs = casterOf(phone, opts), tg = 1 - cs, B = bandOf(opts, cs);
    let yT = G.yOf(B.b), yB = G.yOf(B.a);
    if (yT > yB) { const s = yT; yT = yB; yB = s; }
    const hw = Math.min(110, (G.x1 - G.x0) * 0.46);
    const uy = Math.max(yT - 4, G.hud + (TOPX + UNDER) * hw + 4);
    const X = { G, P, TM, cs, tg, yT, yB, hw, cyRest: uy - UNDER * hw, dir: cs === 0 ? -1 : 1 };
    ctx.save();
    try {
      // the field box: nothing over the HUD or the dock
      ctx.beginPath(); ctx.rect(0, G.hud, W, G.dockY - G.hud); ctx.clip();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // snap: the field dims
      if (id === 'snap') {
        const dim = 0.2 * seg(c, 0, Math.min(TM.inT, 0.15)) * (1 - seg(c, TM.leaveAt, TM.leaveAt + 0.2));
        if (dim > 0.004) { ctx.globalAlpha = dim; ctx.fillStyle = P.ink; ctx.fillRect(0, G.hud, W, G.dockY - G.hud); }
      }
      drawShadow(ctx, P, G, yT, yB, shadowA(id, c, X));
      // the clouds (and each take's extras)
      const clouds = CLOUDS[id](ctx, c, X);
      const live = TM.hits.filter((h) => c >= h.c - EPS);
      // which cloud each bolt comes from, its points on the screen; with no cloud drawn yet (swarm at "At once": none has popped at
      // c 0) the bolt still falls at its moment, from the cloud's resting place above the unit
      const shots = live.map((h) => { const p = posOf(G, opts, h, tg); return { h, p, cl: nearest(clouds, p.x), u: Math.max(0, c - h.c) }; });
      const dry = TM.hits.length ? [] : [TM.S0];
      for (const cl of clouds) {
        if (!cl) continue;
        const ms = dry.concat(shots.filter((s) => s.cl === cl).map((s) => s.h.c));
        drawCloud(ctx, P, cl.puffs, cl.a, litAt(c, X, ms), cl.lw);
      }
      // the bolts, then the struck units, then the numbers (u: seconds since the hit, 0 for a hit that is live by EPS a hair early)
      const rest = { cx: G.cx, cy: X.cyRest, hw: X.hw };
      for (const s of shots) drawBolt(ctx, P, originOf(s.cl || rest, s.p.x, s.h.seed), s.p, s.u, s.h.seed);
      for (const s of shots) drawStruck(ctx, P, s.p, s.u, s.h.seed, s.h.killed);
      for (const s of shots) drawPop(ctx, P, th, s.p, s.u, s.h.dmg);
      // the flash over the field
      let fl = 0;
      if (!TM.flurry) { const u = c - TM.S0; if (u >= -EPS && u < 0.1) fl = u < 0.035 ? 0.32 : 0.32 * (1 - (u - 0.035) / 0.065); }
      else {
        const ms = TM.hits.length ? TM.hits.map((h) => h.c) : [TM.S0];
        for (const m of ms) { const u = c - m; if (u >= -EPS && u < 0.05) fl = 0.1; }
      }
      if (fl > 0.004) { ctx.globalAlpha = c01(fl); ctx.fillStyle = P.white; ctx.fillRect(0, G.hud, W, G.dockY - G.hud); }
    } finally {
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ the shake */
  function shake(id, c, opts) {
    if (!get(id) || !(typeof c === 'number' && c >= 0)) return { x: 0, y: 0 };
    const TM = timeOf(id, opts), u = c - TM.S0;
    if (u < -EPS || u >= KICK_T) return { x: 0, y: 0 };
    const uu = Math.max(0, u), a = KICK * Math.pow(1 - uu / KICK_T, 2);
    return { x: Math.round(a * 0.3 * Math.sin(uu * 90 + 0.4) * 100) / 100, y: Math.round(a * Math.cos(uu * 70) * 100) / 100 };
  }

  /* ------------------------------------------------------------------ the sound */
  const FLOOR = 0.0001;
  // def true marks the picked sound (Boom); the order of the list never changes
  function sv(id, name, about, def) { return Object.freeze(def ? { id, name, about, def: true } : { id, name, about }); }
  const SOUNDS = Object.freeze([
    sv('crack', 'Crack', 'A sharp dry snap with a short crackling tail.'),
    sv('thunder', 'Crack and rumble', 'The snap, then a low rumble of thunder rolling out.'),
    sv('zap', 'Zap', 'An electric buzz and sizzle, with no thunder.'),
    sv('boom', 'Boom', 'A deep thunderclap with a heavy low end.', true),
  ]);
  const PICK = { id: (SOUNDS.find((s) => s.def) || SOUNDS[0]).id };
  function soundPick(id) {
    if (typeof id !== 'string' || !SOUNDS.some((s) => s.id === id)) return false;
    PICK.id = id;
    return true;
  }

  // A layer is one voice: buf (the noise buffer: 'white', 'brown' or 'crackle') or osc (an oscillator type, with hz), hp (its
  // highpass, 110 Hz or more), f (more filters: [type, freq, Q, freq it ramps to, over seconds]), fl (a flutter: [rate a second,
  // depth, seed], a gain curve), env (the gain: [seconds after the start, value, 'lin' | 'exp'], from silence and back to it) and at
  // (a delay).
  const F_ = 'lowpass', B_ = 'bandpass';
  function swellLayers(D) {
    return [
      { buf: 'brown', hp: 110, f: [[F_, 250, 0.6, 700, D]], fl: [8, 0.3, 401], env: [[D * 0.85, 0.2, 'lin'], [D, FLOOR, 'exp']] },
      { buf: 'crackle', hp: 2000, f: [[F_, 6000, 0.7]], env: [[D * 0.8, 0.08, 'lin'], [D, FLOOR, 'exp']] },
    ];
  }
  const L_SNAP = { buf: 'white', hp: 2200, f: [[F_, 9000, 0.7]], env: [[0.001, 0.62, 'lin'], [0.035, FLOOR, 'exp']] };
  const L_SPLIT = { buf: 'white', hp: 600, f: [[B_, 1600, 0.8]], env: [[0.002, 0.36, 'lin'], [0.09, 0.1, 'exp'], [0.22, FLOOR, 'exp']] };
  const L_THUMP = { buf: 'brown', hp: 120, f: [[F_, 520, 0.6]], env: [[0.004, 0.4, 'lin'], [0.12, 0.14, 'exp'], [0.4, FLOOR, 'exp']] };
  const L_TAIL = { buf: 'crackle', hp: 1500, f: [[F_, 7000, 0.7]], env: [[0.012, 0.36, 'lin'], [0.25, 0.16, 'exp'], [0.5, FLOOR, 'exp']] };
  const L_RUMBLE = { buf: 'brown', at: 0.06, hp: 110, f: [[F_, 380, 0.6]], fl: [5, 0.5, 211], env: [[0.15, 0.46, 'lin'], [0.6, 0.32, 'exp'], [1.5, FLOOR, 'exp']] };
  const L_ROLL = { buf: 'brown', at: 0.3, hp: 110, f: [[F_, 260, 0.6]], fl: [3, 0.4, 223], env: [[0.25, 0.3, 'lin'], [1.25, FLOOR, 'exp']] };
  const L_BUZZ = { osc: 'sawtooth', hz: 110, hp: 150, f: [[F_, 2600, 0.7]], fl: [32, 0.7, 307], env: [[0.008, 0.26, 'lin'], [0.3, 0.14, 'exp'], [0.45, FLOOR, 'exp']] };
  const L_BUZZ2 = { osc: 'square', hz: 165, hp: 200, f: [[F_, 1800, 0.6]], fl: [24, 0.6, 311], env: [[0.01, 0.1, 'lin'], [0.38, FLOOR, 'exp']] };
  const L_SIZZLE = { buf: 'white', hp: 3000, f: [[F_, 9000, 0.7]], fl: [45, 0.75, 313], env: [[0.004, 0.36, 'lin'], [0.2, 0.18, 'exp'], [0.45, FLOOR, 'exp']] };
  const L_ZCRACKLE = { buf: 'crackle', hp: 1800, f: [[F_, 8000, 0.7]], env: [[0.01, 0.3, 'lin'], [0.44, FLOOR, 'exp']] };
  const L_ZSNAP = { buf: 'white', hp: 2500, f: [[F_, 9000, 0.7]], env: [[0.001, 0.4, 'lin'], [0.025, FLOOR, 'exp']] };
  const L_BSNAP = { buf: 'white', hp: 2200, f: [[F_, 8000, 0.7]], env: [[0.001, 0.4, 'lin'], [0.03, FLOOR, 'exp']] };
  const L_CLAP = { buf: 'brown', hp: 110, f: [[F_, 200, 0.6]], env: [[0.008, 0.72, 'lin'], [0.35, 0.36, 'exp'], [1.15, FLOOR, 'exp']] };
  const L_BODY = { buf: 'brown', hp: 140, f: [[F_, 600, 0.6]], env: [[0.01, 0.3, 'lin'], [0.2, 0.12, 'exp'], [0.7, FLOOR, 'exp']] };
  const L_BRUMBLE = { buf: 'brown', at: 0.08, hp: 110, f: [[F_, 300, 0.6]], fl: [4, 0.45, 229], env: [[0.2, 0.3, 'lin'], [1.1, FLOOR, 'exp']] };
  const L_TSNAP = { buf: 'white', hp: 2200, f: [[F_, 9000, 0.7]], env: [[0.001, 0.3, 'lin'], [0.03, FLOOR, 'exp']] };
  const L_TSPLIT = { buf: 'white', hp: 600, f: [[B_, 1600, 0.8]], env: [[0.002, 0.16, 'lin'], [0.05, 0.05, 'exp'], [0.14, FLOOR, 'exp']] };
  const L_TBUZZ = { osc: 'sawtooth', hz: 120, hp: 150, f: [[F_, 2400, 0.7]], fl: [32, 0.7, 317], env: [[0.006, 0.14, 'lin'], [0.14, FLOOR, 'exp']] };
  const L_TSIZZLE = { buf: 'white', hp: 3000, f: [[F_, 9000, 0.7]], fl: [45, 0.75, 319], env: [[0.004, 0.18, 'lin'], [0.14, FLOOR, 'exp']] };
  function frz(list) { return Object.freeze(list.map((L) => Object.freeze(L))); }
  const LAYERS = Object.freeze({
    strike: Object.freeze({
      crack: frz([L_SNAP, L_SPLIT, L_THUMP, L_TAIL]),
      thunder: frz([L_SNAP, L_SPLIT, L_THUMP, L_RUMBLE, L_ROLL]),
      zap: frz([L_BUZZ, L_BUZZ2, L_SIZZLE, L_ZCRACKLE, L_ZSNAP]),
      boom: frz([L_BSNAP, L_CLAP, L_BODY, L_BRUMBLE]),
    }),
    tick: Object.freeze({
      crack: frz([L_TSNAP, L_TSPLIT]),
      thunder: frz([L_TSNAP, L_TSPLIT]),
      zap: frz([L_TBUZZ, L_TSIZZLE]),
      boom: frz([L_TSNAP, L_TSPLIT]),
    }),
  });
  // a layer's envelope value at t seconds after its own start (after at); 0 outside it
  function envAt(L, t) {
    const env = L.env;
    if (!(t >= 0) || !env || !env.length || t >= env[env.length - 1][0]) return 0;
    let t0 = 0, v0 = FLOOR;
    for (const p of env) {
      const t1 = Math.max(0.001, p[0]), v1 = Math.max(FLOOR, p[1]);
      if (t <= t1) {
        const k = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
        return p[2] === 'lin' ? v0 + (v1 - v0) * k : v0 * Math.pow(v1 / v0, k);
      }
      t0 = t1; v0 = v1;
    }
    return 0;
  }
  // the estimated peak of a version's strike: the summed envelopes, every millisecond over 2 s (flutter left at 1)
  function peak(id) {
    const list = LAYERS.strike[id];
    if (!list) return null;
    let mx = 0;
    for (let t = 0; t < 2; t += 0.001) {
      let s = 0;
      for (const L of list) s += envAt(L, t - num(L.at, 0));
      if (s > mx) mx = s;
    }
    return Math.round(mx * 10000) / 10000;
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
  function rateOf(c) { const r = num(c.sampleRate, 44100); return r > 0 ? r : 44100; }
  function noiseBuffer(c) {
    try {
      const rate = rateOf(c), n = Math.floor(rate * 2);
      const b = c.createBuffer(1, n, rate), d = b.getChannelData(0), r = rngOf(0x5a4c11);
      for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
      return b;
    } catch (e) { return null; }
  }
  function rngOf(seed) {
    if (isFn(TWC.rng)) return TWC.rng(seed);
    let i = 0;
    return () => hash(seed + (i++) * 0.731);
  }
  //   brown    4 s, white noise through a leaky integrator (flat to 150 Hz, falling above), no DC, RMS 0.5: thunder's body
  //   crackle  4 s, sparse clicks (about 90 a second, a few loud pops among many small ones), each a burst of 0.5 to 3 ms: static
  const MAKE = {
    brown: [4, 0x5a4c21, (d, rate, r) => {
      const n = d.length, p = Math.exp(-TAU * 150 / rate);
      let y = 0, s = 0, s2 = 0;
      for (let i = 0; i < n; i++) { y = p * y + (1 - p) * (r() * 2 - 1); d[i] = y; s += y; }
      const mean = s / n;
      for (let i = 0; i < n; i++) { d[i] -= mean; s2 += d[i] * d[i]; }
      const k = s2 > 0 ? 0.5 / Math.sqrt(s2 / n) : 0;
      for (let i = 0; i < n; i++) d[i] *= k;
    }],
    crackle: [4, 0x5a4c31, (d, rate, r) => {
      const n = d.length;
      for (let i = 0; i < n; i++) {
        if (r() >= 90 / rate) continue;
        const big = r() < 0.12, a = big ? 0.8 + 0.2 * r() : 0.15 + 0.5 * r() * r(), L = Math.max(2, Math.floor(rate * (big ? 0.003 : 0.0005 + 0.0015 * r())));
        for (let j = 0; j < L && i + j < n; j++) d[i + j] += a * (r() * 2 - 1) * Math.exp(-5 * j / L);
      }
    }],
  };
  function bufOf(A, name) {
    if (name === 'white') return { b: A.buf, len: 2 };
    if (!AUD.more || !Object.prototype.hasOwnProperty.call(MAKE, name)) return null;
    if (!(name in AUD.more)) {
      const m = MAKE[name];
      try {
        const c = A.c, rate = rateOf(c), n = Math.floor(rate * m[0]);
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
  function flutter(fl, dur) {
    const n = Math.max(2, Math.ceil(dur * fl[0] * 2) + 1), out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = 1 - fl[1] * hash(fl[2] + i * 1.618);
    return out;
  }
  function hz(A, f) { const top = rateOf(A.c) * 0.45; f = num(f, 440); return f < 20 ? 20 : f > top ? top : f; }
  function done(src, nodes) { src.onended = () => { for (const n of nodes) { try { if (n) n.disconnect(); } catch (e) { /* gone */ } } }; }
  // one voice: source -> highpass -> filters -> flutter gain -> envelope gain -> the sfx bus
  function voice(A, now, L) {
    const c = A.c, t0 = now + Math.max(0, num(L.at, 0)), env = L.env, last = env[env.length - 1][0];
    if (!(last > 0.01)) return;
    let src, B = null;
    if (L.osc) {
      src = c.createOscillator();
      src.type = L.osc;
      src.frequency.setValueAtTime(hz(A, L.hz), t0);
    } else {
      B = bufOf(A, L.buf);
      if (!B || !B.b) return;
      src = c.createBufferSource();
      src.buffer = B.b;
    }
    const hp = c.createBiquadFilter(), nodes = [src, hp];
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(hz(A, Math.max(110, num(L.hp, 130))), t0);
    hp.Q.setValueAtTime(0.7, t0);
    src.connect(hp);
    let tail = hp;
    for (const f of L.f || []) {
      const n = c.createBiquadFilter();
      n.type = f[0];
      n.frequency.setValueAtTime(hz(A, f[1]), t0);
      n.Q.setValueAtTime(Math.max(0.0001, Math.min(0.8, num(f[2], 0.7))), t0);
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
    if (L.osc) src.start(t0);
    else src.start(t0, hash(t0 * 7.3 + num(L.fl && L.fl[2], 0)) * Math.max(0, B.len - last - num(L.at, 0) - 0.1));
    src.stop(t0 + last + 0.03);
    track(src, gn, t0 + last + 0.03);
    done(src, nodes);
  }
  function play(A, layers) {
    const now = num(A.c.currentTime, 0);
    for (const L of layers) { try { voice(A, now, L); } catch (e) { /* one voice never stops another */ } }
  }
  // the cues at these opts: [moment (s after the tap), kind]
  function cuesOf(o) {
    const D = Math.max(0, num(o.delay, num(o.timing && o.timing.delay, 0)));
    const sp = Math.max(0, num(o.spread, num(o.strike && o.strike.spread, 0)));
    const out = [];
    if (D >= 0.3 - 1e-9) out.push([0, 'swell', D]);
    out.push([D, 'strike']);
    if (sp > 0) {
      if (Array.isArray(o.victims)) {
        const n = o.victims.length;
        for (let i = 1; i < n; i++) out.push([D + sp * i / (n - 1), 'tick']);
      } else if (Array.isArray(o.hits)) {
        // no victims list: each later hit, one frame after it lands (the hits are written after the frame's sound call)
        const hs = hitsOf(o, D, sp);
        for (let i = 1; i < hs.length; i++) out.push([hs[i].c + 1 / 60, 'tick']);
      }
    }
    return out;
  }
  function sound(id, phone, c0, c1, o) {
    try {
      if (phone !== 'cast' || !get(id)) return;
      if (!(typeof c0 === 'number' && typeof c1 === 'number' && c1 > c0)) return;
      o = o && typeof o === 'object' ? o : {};
      const due = cuesOf(o).filter((q) => q[0] >= c0 && q[0] < c1);
      if (!due.length) return;
      const A = audio();
      if (!A) return;
      const sp = num(o.speed, 1), k = sp > 0 && sp < 1 ? 1 / sp : 1, v = PICK.id;
      for (const q of due) {
        try {
          if (q[1] === 'swell') play(A, swellLayers(q[2] * k));
          else if (q[1] === 'strike') play(A, LAYERS.strike[v]);
          else play(A, LAYERS.tick[v]);
        } catch (e) { /* one cue never stops another */ }
      }
    } catch (e) { /* a sound never stops a phone */ }
  }

  TWC.sparkTakes = {
    TAKES, get, draw, shake, sound, SOUNDS, soundPick, hush, peak, SPEC, LAYERS, timeOf,
    get soundPicked() { return PICK.id; },
  };
})(globalThis);
