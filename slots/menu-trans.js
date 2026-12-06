/* Tower Wars concept sheet 8, "the main menu": the screen transitions, TWC.menuTrans (plan .plans/ltw-slots-sheet-8-main-menu.md,
   step 3; the get ready card is the sheet 8 result card plan's step 3). A classic script on the one global TWC. It loads after sheet 7's
   engine.js (read only, never changed) and does not need menu-screen.js. The get ready card is drawn with TWC.menuKit (menu-kit.js,
   which loads after menu-art.js), read at call time and never kept: without the kit that card is not drawn (the doors and the
   countdown still are). Loading it defines TWC.menuTrans and does nothing else: no DOM, no canvas, no timer, no storage,
   no Math.random, no Date. Everything that moves is a function of the wrapper's own clock (__tr.t), which advances only in step.
   Later this file is copied into the game unchanged, so it must be safe round any runnable, including the real match.

   WHY A WRAPPER. The game mounts every screen afresh (slots-app.js show()), so two screens are never drawn at once. A transition is
   a cover drawn over the old screen until it is fully shut; the swap happens under the cover (in the leave's done callback); the new
   screen is created with the cover shut and opens it.

   ===== TWC.menuTrans =====
     off           false. Exactly true: every transition is skipped. It is read at create (true: no entrance, the screen is 'idle'
                   at once) and again at leave (true: done is called in that same call and nothing is drawn over the screen). With
                   off true from the start the wrapped screen steps, draws and takes taps exactly as the bare one.
     TIMES         frozen seconds. fade { out 0.10, in 0.10 }; gate { out 0.30, card 0.70, open 0.35, count 0.35 } (count is each
                   of "3", "2", "1"; out plus the whole way in is 2.4 s); again { out 0.25, open 0.25 }.
     KINDS         frozen ['fade', 'gate', 'again']. Any other kind (or none) counts as 'fade'.
     length(kind) -> { out, in }   the two totals, frozen: fade 0.10 / 0.10, gate 0.30 / 2.10, again 0.25 / 0.25.
     wrap(runnable, enter) -> runnable   see THE WRAPPER. Always returns a new wrapper object (also with off true).
     cover(st) -> { phase, kind, beat, wash, doors, card, digit, scale }   what the cover of a wrapped state shows now (for checks
                   and tools; a frozen copy, nothing in the state changes). wash and doors are 0 (open) to 1 (shut); card is the
                   get ready card's alpha; digit the big word showing ('3', '2', '1' or null) and scale its pop. beat is one
                   of 'idle', 'shut', 'out' (fade out), 'closing' (doors out), 'in' (fade in), 'card', 'opening', 'three', 'two',
                   'one'. A value with no __tr gives the idle cover.
     film(kind, from, to, info) -> runnable   for stills and checks only: from (wrapped, no entrance) runs 0.5 s, leaves with
                   kind, then to (wrapped, entering with kind and info) runs until 0.5 s after its entrance ends; length is the
                   sum (fade 1.2, gate 3.4, again 1.5). Its state is { t, kind, seed, on: 'from' | 'to', a, b } (a and b are the
                   two wrapped states; b is null until the swap).
     filmMarks(kind) -> [{ id, t, label }]   'before' at 0.25, then one mark in the middle of every beat in time order, then
                   'after' in the middle of the last 0.5 s. gate: before, closing, card, opening, three, two, one, after;
                   again: before, closing, opening, after; fade: before, out, in, after.

   ===== THE WRAPPER: wrap(runnable, enter) =====
   runnable is anything TWC.mount takes (create, step and draw must be functions; a throw names what is missing). enter is null (the
   screen is simply there) or { kind, info }, info { title: 'Get ready!' or 'Stage 3' } (only gate
   reads it; a missing, non-string or empty title falls back to 'Get ready!', and any other key of info, such as the old you, rival
   and stage, is ignored and never drawn).
   The wrapper has the same id, title and length as the runnable, and carries over every other own property of it that it does
   not replace (layout, caption, events, marks, status, send, ...), so code that calls them with the state still works. It
   replaces create, step, draw, onPointer and targets, and adds leave and busy.
     create(seed)  returns the very object the runnable's create returned, with one extra property __tr added by
                   Object.defineProperty (not enumerable, writable): { phase, kind, t, done, info, from, bare }. A state that is
                   not an object, or is frozen, sealed or otherwise not extensible, or already carries __tr, fails with a clear
                   error. phase 'in' with enter's kind (off false and an entrance given), else 'idle'.
     step(st, dt)  advances __tr.t by dt clamped as the engine does (never negative, never above 0.25 s; not a number is 0); the
                   runnable's own step gets dt unchanged.
                   'in'    a fade steps the runnable as usual; gate and again do not step it at all, so a match's clock starts only
                           after "1" (an again entrance shows no word: the match's own "FIGHT!" plays). When t reaches length(kind).in the phase becomes 'idle' (t back to 0); the step
                           that ends a gate or again entrance does not step the runnable yet, the next one does.
                   'idle'  steps the runnable.
                   'out'   steps the runnable. When t reaches TIMES[kind].out: the phase becomes 'shut', done is taken out of
                           __tr and then called, exactly once, from inside this step. A throw inside done goes out of step, and
                           done is never called again.
                   'shut'  the cover stays fully closed and the runnable is no longer stepped.
     draw(ctx, st, th)  the runnable's draw, then the cover for the phase (nothing more in 'idle' or after an off leave).
     onPointer(st, type, x, y)  passed to the runnable only in 'idle'.
     targets(st)   the runnable's targets(st) in 'idle', else []; [] when it has no targets.
     leave(st, kind, done) -> boolean   starts the way out and returns true; returns false and does nothing when the screen is
                   already on its way out or shut (or st was not made by a wrapper). An unknown kind counts as fade. Allowed
                   during an entrance: the way out starts from the entrance's current cover (no jump) and still lasts the kind's
                   full out time. With off true: done is called in this same call, the phase is 'shut' and nothing is drawn.
     busy(st)      true in every phase but 'idle'.

   ===== THE COVERS (drawn in the theme's colours) =====
     fade   a wash over the whole screen in the theme's ink colour (its 'dark' colour under a flat look such as glow, where ink is
            light, as draw.text's outline does), 0 to full on the way out (linear), full to 0 on the way in.
     gate   out: two door leaves slide in from the left and right edges and meet in the middle (eased in, a slam). Each leaf is
            half the 360-wide screen and the full 640 high: planks, two iron bands across, rivets, a ring handle by the meeting
            edge and a dark outline; under a flat look dark leaves with lit outlines. In: the doors stay shut for card seconds
            and show the get ready card: one title, info.title ("Get ready!" when it is missing or empty), in gold in the logo's
            lettering on the menu's own cream panel (TWC.menuKit.panel and TWC.menuKit.title, 252 x 104, centred on the screen's
            centre point, the lettering centred in the panel; nothing else is on it: no "You", "vs", Rival name or stage pill);
            the card pops in (scale 0.86 to 1 and a fade over its first 0.14 s); they slide open over open seconds on the held
            field (eased in and out; the card fades as they start); then "3", "2", "1" show large in the middle for count seconds each, white
            with a dark outline, each popping in (scale 1.3 to 1 over its first 0.12 s).
     again  the doors shut on the way out; on the way in they open over open seconds. No word is shown: the match's own "FIGHT!"
            plays, so nothing here draws "Go!".
     A leave from part way through an entrance holds the other cover where it was and moves its own from where it was to shut;
     the card and the digit fade out over the out time. The out kind's cover is drawn on top. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const W = 360, H = 640, HALF = W / 2, CX = W / 2, CY = 300;
  const DT_MAX = 0.25;     // the engine's clamp: never negative, never above 0.25 s
  const EPS = 1e-9;        // time comparisons, so 6 steps of 1/60 reach 0.10 s
  const FILM_HOLD = 0.5;   // film(): seconds before the leave and after the entrance

  const TIMES = Object.freeze({
    fade: Object.freeze({ out: 0.10, in: 0.10 }),
    gate: Object.freeze({ out: 0.30, card: 0.70, open: 0.35, count: 0.35 }),
    again: Object.freeze({ out: 0.25, open: 0.25 }),
  });
  const KINDS = Object.freeze(['fade', 'gate', 'again']);
  const COUNT = Object.freeze([Object.freeze({ id: 'three', word: '3' }), Object.freeze({ id: 'two', word: '2' }), Object.freeze({ id: 'one', word: '1' })]);

  // the look of the covers (logical units, seconds)
  const LOOK = Object.freeze({
    planks: 4,                   // per leaf
    bands: Object.freeze([118, 496]), bandH: 26,
    rivetR: 3.2,
    ringY: 322, ringR: 13, ringIn: 26,
    seam: 8,                     // the shade along the meeting edge
    card: Object.freeze({ w: 252, h: 104, r: 18, title: 36 }),
    titleBox: 1.28,              // the kit's title box is this many times its size tall (outline, capitals, descender, lip)
    cardPop: 0.14, cardFrom: 0.86, cardOff: 0.12,
    word: 112, pop: 0.12, popFrom: 1.3,
  });

  const LABELS = Object.freeze({
    before: 'Before the change', after: 'After the change', out: 'Fading out', in: 'Fading in',
    closing: 'The doors close', card: 'The get ready card', opening: 'The doors open',
    three: 'Three', two: 'Two', one: 'One',
  });

  /* ------------------------------------------------------------------ small helpers */

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function c01(v) { v = num(v, 0); return v < 0 ? 0 : v > 1 ? 1 : v; }
  function clampDt(dt) { dt = num(dt, 0); return dt < 0 ? 0 : dt > DT_MAX ? DT_MAX : dt; }
  function easeIn(k) { k = c01(k); return k * k; }
  function easeInOut(k) { k = c01(k); return k * k * (3 - 2 * k); }
  function easeOut(k) { k = c01(k); return 1 - (1 - k) * (1 - k); }
  function kindOf(kind) { return KINDS.indexOf(kind) >= 0 ? kind : 'fade'; }
  function str(v, d) { return typeof v === 'string' && v.trim() ? v : d; }
  function nameOf(r) { return typeof r.id === 'string' && r.id ? '"' + r.id + '"' : 'the runnable'; }

  // the beats of each way in: [{ id, at, len }], at from the start of the 'in' phase
  function beatsIn(kind) {
    const T = TIMES[kind];
    if (kind === 'gate') {
      const list = [{ id: 'card', at: 0, len: T.card }, { id: 'opening', at: T.card, len: T.open }];
      let at = T.card + T.open;
      for (const c of COUNT) { list.push({ id: c.id, at, len: T.count }); at += T.count; }
      return Object.freeze(list.map(Object.freeze));
    }
    if (kind === 'again') return Object.freeze([Object.freeze({ id: 'opening', at: 0, len: T.open })]);
    return Object.freeze([Object.freeze({ id: 'in', at: 0, len: T.in })]);
  }
  const BEATS = Object.freeze({ fade: beatsIn('fade'), gate: beatsIn('gate'), again: beatsIn('again') });
  const LENGTHS = Object.freeze({
    fade: Object.freeze({ out: TIMES.fade.out, in: TIMES.fade.in }),
    gate: Object.freeze({ out: TIMES.gate.out, in: TIMES.gate.card + TIMES.gate.open + 3 * TIMES.gate.count }),
    again: Object.freeze({ out: TIMES.again.out, in: TIMES.again.open }),
  });
  function length(kind) { return LENGTHS[kindOf(kind)]; }

  function infoOf(info) {
    const o = info && typeof info === 'object' ? info : {};
    return Object.freeze({ title: str(o.title, 'Get ready!') });
  }
  function enterOf(enter) {
    if (enter === null || enter === undefined) return null;
    if (typeof enter !== 'object') throw new TypeError('TWC.menuTrans.wrap: enter must be null or { kind, info }, not ' + typeof enter);
    return Object.freeze({ kind: kindOf(enter.kind), info: infoOf(enter.info) });
  }

  /* ------------------------------------------------------------------ the cover at a moment */

  const IDLE = Object.freeze({ beat: 'idle', wash: 0, doors: 0, card: 0, cardK: 1, digit: null, scale: 1, gold: false, washTop: false });
  function popScale(u) { return 1 + (LOOK.popFrom - 1) * (1 - easeOut(u / LOOK.pop)); }

  // the way in, t seconds into it
  function coverIn(kind, t) {
    if (kind === 'fade') return { beat: 'in', wash: 1 - c01(t / TIMES.fade.in), doors: 0, card: 0, cardK: 1, digit: null, scale: 1, gold: false, washTop: false };
    const list = BEATS[kind];
    let b = list[list.length - 1];
    for (const x of list) if (t < x.at + x.len - EPS) { b = x; break; }
    const u = Math.max(0, t - b.at);
    const c = { beat: b.id, wash: 0, doors: 0, card: 0, cardK: 1, digit: null, scale: 1, gold: false, washTop: false };
    if (b.id === 'card') {
      c.doors = 1;
      c.card = c01(u / LOOK.cardPop);
      c.cardK = LOOK.cardFrom + (1 - LOOK.cardFrom) * easeOut(u / LOOK.cardPop);
    } else if (b.id === 'opening') {
      c.doors = 1 - easeInOut(u / b.len);
      if (kind === 'gate') c.card = 1 - c01(u / LOOK.cardOff);
    } else {
      const n = COUNT.find((x) => x.id === b.id);
      c.digit = n ? n.word : null; c.scale = popScale(u);
    }
    return c;
  }

  function coverOf(tr) {
    if (!tr || typeof tr !== 'object' || tr.phase === 'idle' || tr.bare) return IDLE;
    const kind = kindOf(tr.kind);
    if (tr.phase === 'in') return coverIn(kind, num(tr.t, 0));
    // 'out' and 'shut': from the cover at the leave toward shut
    const F = tr.from || IDLE;
    const k = tr.phase === 'shut' ? 1 : c01(num(tr.t, 0) / TIMES[kind].out);
    const fade = kind === 'fade';
    const c = { beat: tr.phase === 'shut' ? 'shut' : fade ? 'out' : 'closing', wash: F.wash, doors: F.doors, card: F.card * (1 - k), cardK: F.cardK,
      digit: F.digit, scale: F.scale, gold: F.gold, alpha: 1 - k, washTop: fade };
    if (fade) c.wash = F.wash + (1 - F.wash) * k;
    else c.doors = F.doors + (1 - F.doors) * easeIn(k);
    if (c.digit && c.alpha <= 0) c.digit = null;
    return c;
  }

  function cover(st) {
    const tr = st && typeof st === 'object' ? st.__tr : null;
    const c = coverOf(tr);
    const phase = tr && typeof tr === 'object' && typeof tr.phase === 'string' ? tr.phase : 'idle';
    return Object.freeze({ phase, kind: tr && tr.kind ? tr.kind : null, beat: c.beat, wash: c.wash, doors: c.doors, card: c.card, digit: c.digit, scale: c.scale });
  }

  /* ------------------------------------------------------------------ drawing */

  function C(th, key) { return TWC.col(th, key); }
  function mixC(a, b, t) { return TWC.mix(a, b, t); }
  function washColour(th) { return C(th, th && th.flat ? 'dark' : 'ink'); }
  function glowOn(ctx, th, colour) {
    if (th && th.flat && num(th.glow, 0) > 0) { ctx.shadowColor = colour; ctx.shadowBlur = th.glow; }
  }
  function glowOff(ctx) { ctx.shadowBlur = 0; }

  function wash(ctx, th, a) {
    a = c01(a);
    if (a <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = washColour(th);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // one door leaf: left edge at x, HALF wide, the full height. side 0 left, 1 right (the meeting edge is x + HALF or x).
  function leaf(ctx, th, x, side) {
    const flat = !!(th && th.flat);
    const lw = Math.max(1, num(th && th.lw, 3));
    const ink = C(th, 'ink'), wood = C(th, 'wood'), woodDark = C(th, 'woodDark'), iron = C(th, 'iron'), ironDark = C(th, 'ironDark'), dark = C(th, 'dark');
    const pw = HALF / LOOK.planks;
    ctx.save();
    // the body and the planks
    ctx.fillStyle = flat ? mixC(woodDark, dark, 0.72) : wood;
    ctx.fillRect(x, 0, HALF, H);
    if (!flat) {
      ctx.fillStyle = mixC(wood, woodDark, 0.18);
      for (let i = 1; i < LOOK.planks; i += 2) ctx.fillRect(x + i * pw, 0, pw, H);
      // a light edge down each plank
      ctx.fillStyle = TWC.rgba('#ffffff', 0.12);
      for (let i = 0; i < LOOK.planks; i++) ctx.fillRect(x + i * pw + 2, 0, 3, H);
    }
    // grain: a few short strokes per plank, placed by hash (the same every frame)
    ctx.beginPath();
    for (let i = 0; i < LOOK.planks; i++) {
      for (let j = 0; j < 5; j++) {
        const n = side * 97 + i * 13 + j * 3.7;
        const gx = x + i * pw + 8 + TWC.hash(n) * (pw - 16), gy = 20 + TWC.hash(n + 0.5) * (H - 80);
        ctx.moveTo(gx, gy); ctx.lineTo(gx + (TWC.hash(n + 1.3) - 0.5) * 3, gy + 26 + TWC.hash(n + 2.1) * 34);
      }
    }
    ctx.strokeStyle = flat ? TWC.rgba(wood, 0.25) : TWC.rgba(woodDark, 0.55);
    ctx.lineWidth = flat ? 1 : 1.5; ctx.lineCap = 'round';
    ctx.stroke();
    // the seams between planks
    ctx.beginPath();
    for (let i = 1; i < LOOK.planks; i++) { ctx.moveTo(x + i * pw, 0); ctx.lineTo(x + i * pw, H); }
    ctx.strokeStyle = flat ? TWC.rgba(wood, 0.45) : woodDark;
    ctx.lineWidth = flat ? 1.25 : 2;
    ctx.stroke();
    // shade along the meeting edge
    if (!flat) {
      ctx.fillStyle = TWC.rgba(ink, 0.2);
      ctx.fillRect(side === 0 ? x + HALF - LOOK.seam : x, 0, LOOK.seam, H);
    }
    // two iron bands across, with rivets
    for (const by of LOOK.bands) {
      const bh = LOOK.bandH;
      ctx.fillStyle = flat ? mixC(iron, dark, 0.78) : iron;
      ctx.fillRect(x, by, HALF, bh);
      if (!flat) {
        ctx.fillStyle = mixC(iron, '#ffffff', 0.4); ctx.fillRect(x, by, HALF, 4);
        ctx.fillStyle = ironDark; ctx.fillRect(x, by + bh - 4, HALF, 4);
      }
      ctx.save();
      glowOn(ctx, th, iron);
      ctx.strokeStyle = flat ? iron : ink; ctx.lineWidth = flat ? 1.5 : 2;
      ctx.strokeRect(x, by, HALF, bh);
      ctx.restore();
      ctx.beginPath();
      for (let i = 0; i < LOOK.planks; i++) {
        const rx = x + (i + 0.5) * pw, ry = by + bh / 2;
        ctx.moveTo(rx + LOOK.rivetR, ry); ctx.arc(rx, ry, LOOK.rivetR, 0, Math.PI * 2);
      }
      ctx.fillStyle = flat ? iron : ironDark; ctx.fill();
    }
    // the ring handle by the meeting edge
    const hx = side === 0 ? x + HALF - LOOK.ringIn : x + LOOK.ringIn, hy = LOOK.ringY;
    ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fillStyle = flat ? mixC(iron, dark, 0.6) : ironDark; ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy + LOOK.ringR, LOOK.ringR, 0, Math.PI * 2);
    ctx.save();
    if (!flat) { ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.stroke(); }
    glowOn(ctx, th, iron);
    ctx.strokeStyle = iron; ctx.lineWidth = flat ? 2 : 3.2; ctx.stroke();
    ctx.restore();
    // the outline
    glowOn(ctx, th, wood);
    ctx.strokeStyle = flat ? wood : ink;
    ctx.lineWidth = flat ? lw * 1.1 : lw;
    ctx.lineJoin = 'round';
    ctx.strokeRect(x + ctx.lineWidth / 2, ctx.lineWidth / 2, HALF - ctx.lineWidth, H - ctx.lineWidth);
    glowOff(ctx);
    ctx.restore();
  }

  function doors(ctx, th, c) {
    c = c01(c);
    if (c <= 0.001) return;
    const off = HALF * (1 - c);
    leaf(ctx, th, -off, 0);
    leaf(ctx, th, HALF + off, 1);
  }

  function card(ctx, th, a, k, info) {
    a = c01(a);
    if (a <= 0.001) return;
    // the menu's own panel and lettering; the kit is read now and never kept, and without it nothing of the card is drawn
    const kit = TWC.menuKit;
    if (!kit || typeof kit.panel !== 'function' || typeof kit.title !== 'function') return;
    const L = LOOK.card, x = CX - L.w / 2, y = CY - L.h / 2;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(CX, CY); ctx.scale(k, k); ctx.translate(-CX, -CY);
    kit.panel(ctx, th, { x, y, w: L.w, h: L.h }, { radius: L.r });
    // the lettering's box (top y, LOOK.titleBox x its size tall) is centred in the panel
    kit.title(ctx, th, info.title, CX, y + (L.h - L.title * LOOK.titleBox) / 2, { size: L.title, colour: 'gold', maxW: L.w - 40 });
    ctx.restore();
  }

  function bigWord(ctx, th, word, k, a, gold) {
    a = c01(a);
    if (!word || a <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(CX, CY); ctx.scale(k, k);
    TWC.draw.text(ctx, th, word, 0, 0, { size: LOOK.word, weight: 900, colourKey: gold ? 'gold' : 'white', outline: true, role: 'head' });
    ctx.restore();
  }

  function paint(ctx, th, c, info) {
    const a = num(c.alpha, 1);
    if (!c.washTop) wash(ctx, th, c.wash);
    bigWord(ctx, th, c.digit, c.scale, a, c.gold);
    doors(ctx, th, c.doors);
    card(ctx, th, c.card, c.cardK, info);
    if (c.washTop) wash(ctx, th, c.wash);
  }
  function anything(c) { return c.wash > 0.001 || c.doors > 0.001 || c.card > 0.001 || (!!c.digit && num(c.alpha, 1) > 0.001); }

  /* ------------------------------------------------------------------ the wrapper */

  const REPLACED = Object.freeze(['id', 'title', 'length', 'create', 'step', 'draw', 'onPointer', 'targets', 'leave', 'busy']);
  function trOf(st) {
    const tr = st && typeof st === 'object' && Object.prototype.hasOwnProperty.call(st, '__tr') ? st.__tr : null;
    return tr && typeof tr === 'object' ? tr : null;
  }

  function wrap(runnable, enter) {
    if (!runnable || (typeof runnable !== 'object' && typeof runnable !== 'function')) throw new TypeError('TWC.menuTrans.wrap: no runnable given');
    for (const k of ['create', 'step', 'draw']) {
      if (typeof runnable[k] !== 'function') throw new TypeError('TWC.menuTrans.wrap: ' + nameOf(runnable) + ' has no ' + k + '() (a runnable needs create, step and draw)');
    }
    const inner = runnable, ent = enterOf(enter), who = nameOf(inner);
    const w = {};
    for (const k of Object.getOwnPropertyNames(inner)) {
      if (REPLACED.indexOf(k) >= 0) continue;
      Object.defineProperty(w, k, Object.getOwnPropertyDescriptor(inner, k));
    }
    w.id = inner.id;
    w.title = inner.title;
    w.length = inner.length;

    w.create = function (seed) {
      const st = inner.create(seed);
      if (st === null || typeof st !== 'object') {
        throw new TypeError('TWC.menuTrans: ' + who + '\'s create() returned ' + (st === null ? 'null' : typeof st) + ', not a state object; the transition wrapper needs an object to add __tr to');
      }
      if (Object.isFrozen(st) || !Object.isExtensible(st)) {
        throw new TypeError('TWC.menuTrans: ' + who + '\'s create() returned a frozen (or sealed, or non-extensible) state; the transition wrapper needs to add __tr to it');
      }
      if (Object.prototype.hasOwnProperty.call(st, '__tr')) {
        throw new Error('TWC.menuTrans: ' + who + '\'s state already carries __tr (wrapped twice?)');
      }
      const skip = API.off === true || !ent;
      const tr = { phase: skip ? 'idle' : 'in', kind: ent ? ent.kind : null, t: 0, done: null, info: ent ? ent.info : infoOf(null), from: null, bare: false };
      Object.defineProperty(st, '__tr', { value: tr, enumerable: false, writable: true, configurable: true });
      return st;
    };

    w.step = function (st, dt) {
      const tr = trOf(st);
      if (!tr) { inner.step(st, dt); return; }
      tr.t = num(tr.t, 0) + clampDt(dt);
      const kind = kindOf(tr.kind);
      if (tr.phase === 'in') {
        if (kind === 'fade') inner.step(st, dt);
        if (tr.t >= LENGTHS[kind].in - EPS) { tr.phase = 'idle'; tr.t = 0; }
      } else if (tr.phase === 'idle') {
        inner.step(st, dt);
      } else if (tr.phase === 'out') {
        inner.step(st, dt);
        if (tr.t >= TIMES[kind].out - EPS) {
          const fn = tr.done;
          tr.done = null;
          tr.phase = 'shut';
          tr.t = 0;
          if (typeof fn === 'function') fn();
        }
      }
      // 'shut': the cover stays closed and the screen is not stepped
    };

    w.draw = function (ctx, st, th) {
      const tr = trOf(st);
      const c = coverOf(tr);
      if (c === IDLE || !anything(c)) { inner.draw(ctx, st, th); return; }
      ctx.save();
      try { inner.draw(ctx, st, th); } finally { ctx.restore(); }
      ctx.save();
      try { paint(ctx, th, c, tr.info || infoOf(null)); } finally { ctx.restore(); }
    };

    w.onPointer = function (st, type, x, y) {
      const tr = trOf(st);
      if (tr && tr.phase !== 'idle') return;
      if (typeof inner.onPointer === 'function') inner.onPointer(st, type, x, y);
    };

    w.targets = function (st) {
      const tr = trOf(st);
      if (tr && tr.phase !== 'idle') return [];
      if (typeof inner.targets !== 'function') return [];
      return inner.targets(st);
    };

    w.leave = function (st, kind, done) {
      const tr = trOf(st);
      if (!tr || tr.phase === 'out' || tr.phase === 'shut') return false;
      const k = kindOf(kind);
      if (API.off === true) {
        tr.phase = 'shut'; tr.kind = k; tr.t = 0; tr.done = null; tr.from = null; tr.bare = true;
        if (typeof done === 'function') done();
        return true;
      }
      const c = coverOf(tr);
      tr.from = Object.freeze({ wash: c.wash, doors: c.doors, card: c.card, cardK: c.cardK, digit: c.digit, scale: c.scale, gold: c.gold });
      tr.phase = 'out'; tr.kind = k; tr.t = 0; tr.done = typeof done === 'function' ? done : null; tr.bare = false;
      return true;
    };

    w.busy = function (st) {
      const tr = trOf(st);
      return !!tr && tr.phase !== 'idle';
    };

    return w;
  }

  /* ------------------------------------------------------------------ the film (stills and checks only) */

  function filmMarks(kind) {
    const K = kindOf(kind), L = LENGTHS[K], r6 = (v) => Math.round(v * 1e6) / 1e6;
    const outId = K === 'fade' ? 'out' : 'closing';
    const list = [{ id: 'before', t: r6(FILM_HOLD / 2), label: LABELS.before }, { id: outId, t: r6(FILM_HOLD + L.out / 2), label: LABELS[outId] }];
    for (const b of BEATS[K]) list.push({ id: b.id, t: r6(FILM_HOLD + L.out + b.at + b.len / 2), label: LABELS[b.id] });
    list.push({ id: 'after', t: r6(FILM_HOLD + L.out + L.in + FILM_HOLD / 2), label: LABELS.after });
    return list;
  }

  function film(kind, from, to, info) {
    const K = kindOf(kind), L = LENGTHS[K];
    const A = wrap(from, null), B = wrap(to, { kind: K, info });
    return {
      id: 'trans-film-' + K,
      title: 'Transition: ' + K,
      length: FILM_HOLD + L.out + L.in + FILM_HOLD,
      create(seed) { return { t: 0, kind: K, seed, on: 'from', a: A.create(seed), b: null }; },
      step(st, dt) {
        const d = clampDt(dt);
        st.t += d;
        if (st.on === 'from') {
          A.step(st.a, d);
          if (st.on === 'from' && !A.busy(st.a) && st.t >= FILM_HOLD - EPS) {
            A.leave(st.a, K, () => { st.b = B.create(st.seed); st.on = 'to'; });
          }
        } else B.step(st.b, d);
      },
      draw(ctx, st, th) { if (st.on === 'from') A.draw(ctx, st.a, th); else B.draw(ctx, st.b, th); },
      onPointer(st, type, x, y) { if (st.on === 'from') A.onPointer(st.a, type, x, y); else B.onPointer(st.b, type, x, y); },
    };
  }

  /* ------------------------------------------------------------------ export */

  const API = {
    off: false,
    TIMES, KINDS, length, wrap, cover, film, filmMarks,
  };
  TWC.menuTrans = API;
})(globalThis);
