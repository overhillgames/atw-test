/* Tower Wars concept sheet 8: menu-screen.js, the main menu as a screen (TWC.menuScreen). Plan .plans/ltw-slots-sheet-8-main-menu.md,
   step 2, "The contract"; since .plans/ltw-slots-sheet-8-base-ui.md step 2 its buttons and round icon buttons are drawn by TWC.menuKit
   (menu-kit.js), so a list screen and the menu cannot differ. A classic script on the one global TWC, loaded after menu-art.js and
   menu-kit.js (TWC.menuArt and TWC.menuKit, read at call time; without the kit the menu draws its scene and logo and no controls). Loading it
   defines TWC.menuScreen and does nothing else: no DOM, no canvas, no timer, no storage, no random source, no clock. Everything that moves
   is a function of the state's t, which advances only in step.

   ===== TWC.menuScreen =====
   IDS        frozen ['play', 'gauntlet', 'online', 'settings', 'howto', 'looks'].
   LABELS     frozen { play: 'Play', gauntlet: 'Gauntlet', online: 'Play Online', settings: 'Settings', howto: 'How to Play',
              looks: 'Looks' } (the last three name the icon buttons; they are not drawn).
   LAYOUT     frozen rects of the six controls (screen units, top-left x, y, w, h).
   FEEL       frozen tuning numbers: lips, pulse (the halo, its ring's line and its glow), shine, the press and the tap pop.
   layout()   { play, gauntlet, online, settings, howto, looks, logo }, each a fresh { x, y, w, h }. Every control is at least 44 x 44,
              inside the screen, and overlaps no other. Settings (gear) is top left; How to Play (question mark) and Looks (brush) are top
              right, one under the other. logo is the logo's box at rest (TWC.menuArt.LAYOUT.logo).
   make(opts) the runnable { id: 'menu', title: 'Tower Wars', length: 0, create, step, draw, onPointer, targets }.
              opts { onTap(id), stage: null or { n }, look: a function giving the look to draw in, or null, far: a function giving the
              look of the far gate, or null }. The menu never reads what is worn: with no look function the look is null (the engine draws
              the Toybox gates and fighters). A look function, when given, is still honoured. opts.far, when a function, is called each draw
              (behind try/catch: one that throws counts as null) and its value is passed to the scene as far (menuArt.scene draws the far
              gate from it, see there); with no opts.far, or a value that is not an object, the scene gets no far at all and the frame is
              what it was before the option. opts.soon: an array of ids from IDS (anything else is ignored, and 'play' is never soon;
              default none) for the controls that are closed for now: they are drawn dim, answer a touch with a "Coming soon" pill
              and nothing else (see touches and draw).
     state    { t, down: id or null, tapped: { id, t } or null, soon: { id, t } or null }.
     touches  a touch counts when it goes down and comes up on the same control: then the game's button sound plays (TWC.slotsSfx
              'tap', behind typeof guards; silent with no audio and in capture mode) and opts.onTap(id) is called once, at once. A down
              on one control and an up elsewhere (another control or no control) calls nothing. 'move' changes nothing. A whole touch
              on a soon control plays no sound, does not call opts.onTap, sets no tapped (no pop) and sets st.soon = { id, t } (t the
              state's clock).
     draw     TWC.menuArt.scene, the logo, then the controls, each drawn by TWC.menuKit (button and round): Play is the big gold button with white outlined letters and the "tap me"
              pulse (a halo and a slight swell) and a shine that sweeps across it every FEEL.shineEvery s; Gauntlet (trophy) and Play
              Online (globe) are the purple buttons, picture on the left and the label centred in the room between the picture and the
              button's right edge (at least 10 units from each end, the label shrinking to fit), and with opts.stage Gauntlet shows a
              small second line "Stage n" centred the same way under the label; the three round icon buttons (a blue disc with a ring, a lip and the icon). A control that is down
              sinks by its lip (buttons) or shrinks by 6% (icons). The last control tapped pops for FEEL.tapPop s. A soon control is
              drawn with menuKit's dim (button dim: true, round dim: true: the kit's grey at 0.7 alpha), never sinks and never pops;
              a soon mode button (Gauntlet, Play Online) shows the second line "Coming soon" in place of "Stage n" (Gauntlet) or of
              no line (Play Online). After a whole touch on a soon control (st.soon) a pill "Coming soon" is drawn centred at x 180, y 440 (above
              Play) for 1.4 s of the state's clock, fading out over its last 0.3 s (TWC.draw.pill, gold; nothing without it). With no
              opts.soon the frame is call for call what it was before the option.
     targets(st) the six controls in IDS order, the shape the game's list screen gives (www/slots/slots-ui.js listScreen):
              [{ id, label, rect: { x, y, w, h }, dim }], dim true for a soon control and false for the rest.
   marks()    [{ id: 'menu', t: 2.0, label: 'The menu' }, { id: 'menu-later', t: 2.8, label: 'The menu, 0.8 seconds later' }]. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI;
  const NO = Object.freeze({});

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function isFn(f) { return typeof f === 'function'; }
  function art() { return TWC.menuArt; }

  const IDS = Object.freeze(['play', 'gauntlet', 'online', 'settings', 'howto', 'looks']);
  const LABELS = Object.freeze({ play: 'Play', gauntlet: 'Gauntlet', online: 'Play Online', settings: 'Settings', howto: 'How to Play', looks: 'Looks' });
  const R = (x, y, w, h) => Object.freeze({ x, y, w, h });
  const LAYOUT = Object.freeze({
    play: R(56, 464, 248, 72),
    gauntlet: R(12, 550, 162, 62),
    online: R(186, 550, 162, 62),
    settings: R(8, 7, 48, 48),
    howto: R(304, 7, 48, 48),
    looks: R(304, 62, 48, 48),
  });
  const ICON_OF = Object.freeze({ settings: 'gear', howto: 'help', looks: 'brush', gauntlet: 'trophy', online: 'globe' });
  const FEEL = Object.freeze({
    lip: 7, modeLip: 6, radius: 18, modeRadius: 16,
    pulseSpeed: 4.2, pulseGrow: 0.03, halo: 6, ringWidth: 3.5, ringGlow: 10,
    shineEvery: 3.4, shineFor: 0.7, shineAt: 1.6,
    iconDown: 0.94, tapPop: 0.22, tapGrow: 0.06,
    playSize: 38, modeSize: 19, modeStageSize: 17, stageSize: 12, iconSize: 36, roundIcon: 27,
  });
  const SOON_SUB = 'Coming soon';
  const SOON_FOR = 1.4, SOON_FADE = 0.3, SOON_AT = Object.freeze({ x: 180, y: 440, size: 14 });

  function layout() {
    const out = {};
    for (const id of IDS) out[id] = Object.assign({}, LAYOUT[id]);
    const A = art(), lg = A && A.LAYOUT ? A.LAYOUT.logo : { x: 180, y: 12, w: 228, h: 152 };
    out.logo = { x: lg.x - lg.w / 2, y: lg.y, w: lg.w, h: lg.h };
    return out;
  }
  function inR(r, x, y) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function hitAt(x, y) {
    x = num(x, -1); y = num(y, -1);
    for (const id of IDS) if (inR(LAYOUT[id], x, y)) return id;
    return null;
  }
  /* ------------------------------------------------------------------ drawing the controls, through TWC.menuKit */
  // The buttons and the round icon buttons are TWC.menuKit's (menu-kit.js): the menu says which, where and in what state; the kit
  // draws them, so a list screen and the menu cannot differ. FEEL keeps the menu's own numbers (the kit's FEEL holds the same pulse,
  // press and pop numbers; tools/check-kit.mjs proves they agree).
  function popOf(st, id) {
    const tp = st.tapped;
    if (!tp || tp.id !== id) return 0;
    const k = (st.t - tp.t) / FEEL.tapPop;
    return k >= 0 && k < 1 ? Math.sin(PI * k) : 0;
  }
  function drawPlay(ctx, th, K, st) {
    K.button(ctx, th, LAYOUT.play, LABELS.play, {
      colour: 'gold', font: FEEL.playSize, lip: FEEL.lip, radius: FEEL.radius,
      pressed: st.down === 'play' ? 1 : 0, pulse: true, t: st.t, pop: popOf(st, 'play'),
    });
  }
  // one label size for both mode buttons, so the two read as a pair: the largest up to FEEL.modeSize at which both labels fit the
  // kit's label room (right of the icon, at least 10 units from each end)
  function modeSize(ctx, th, K) {
    let s = FEEL.modeSize;
    ctx.save();
    if (isFn(TWC.font)) TWC.font(ctx, FEEL.modeSize, 900, th, 'head');
    for (const id of ['gauntlet', 'online']) {
      const w = num(ctx.measureText(LABELS[id]).width, 0), maxW = K.room(LAYOUT[id], { icon: ICON_OF[id], lip: FEEL.modeLip }).maxW;
      // rounded down to a tenth (the engine's font sizes are whole tenths), so the label never comes out wider than the room
      if (w > maxW) s = Math.min(s, Math.floor((FEEL.modeSize * maxW * 10) / w + 1e-9) / 10);
    }
    ctx.restore();
    return s;
  }
  // a soon control (opts.soon) is drawn dim, never sinks and never pops; a soon mode button carries SOON_SUB in place of its stage line
  function drawMode(ctx, th, K, st, id, stage, size, soon) {
    if (soon) {
      K.button(ctx, th, LAYOUT[id], LABELS[id], {
        colour: 'purple', font: size, lip: FEEL.modeLip, radius: FEEL.modeRadius, icon: ICON_OF[id], sub: SOON_SUB, dim: true,
      });
      return;
    }
    K.button(ctx, th, LAYOUT[id], LABELS[id], {
      colour: 'purple', font: size, lip: FEEL.modeLip, radius: FEEL.modeRadius, icon: ICON_OF[id], sub: stage,
      pressed: st.down === id ? 1 : 0, pop: popOf(st, id),
    });
  }
  function drawRound(ctx, th, K, st, id, soon) {
    if (soon) { K.round(ctx, th, LAYOUT[id], ICON_OF[id], { colour: 'blue', dim: true }); return; }
    K.round(ctx, th, LAYOUT[id], ICON_OF[id], { colour: 'blue', pressed: st.down === id ? 1 : 0, pop: popOf(st, id) });
  }
  // the "Coming soon" pill after a whole touch on a soon control: SOON_FOR s, fading out over its last SOON_FADE s
  function drawSoonPill(ctx, th, st) {
    const s = st.soon;
    if (!s || !TWC.draw || !isFn(TWC.draw.pill)) return;
    const age = st.t - s.t;
    if (!(age >= 0 && age < SOON_FOR)) return;
    const a = age <= SOON_FOR - SOON_FADE ? 1 : Math.max(0, (SOON_FOR - age) / SOON_FADE);
    TWC.draw.pill(ctx, th, SOON_AT.x, SOON_AT.y, SOON_SUB, { size: SOON_AT.size, colourKey: 'gold', alpha: a });
  }

  /* ------------------------------------------------------------------ the runnable */
  function make(opts) {
    opts = opts && typeof opts === 'object' ? opts : NO;
    function lookNow() {
      // the menu never reads what is worn: only a look function the page gives it
      if (!isFn(opts.look)) return null;
      let l = null;
      try { l = opts.look(); } catch (e) { l = null; }
      return l && typeof l === 'object' ? l : null;
    }
    function farNow() {
      // the far gate's look: only a far function the page gives it, read each draw, a throwing one counts as none
      if (!isFn(opts.far)) return null;
      let l = null;
      try { l = opts.far(); } catch (e) { l = null; }
      return l && typeof l === 'object' ? l : null;
    }
    function stageText() {
      const s = opts.stage;
      return s && typeof s === 'object' && Number.isFinite(s.n) ? 'Stage ' + Math.round(s.n) : null;
    }
    // opts.soon: the ids (from IDS, never 'play') drawn dim and answered with the "Coming soon" pill; anything else is ignored
    const soonIds = Array.isArray(opts.soon) ? IDS.filter((id) => id !== 'play' && opts.soon.indexOf(id) >= 0) : [];
    function isSoon(id) { return soonIds.indexOf(id) >= 0; }
    function create() { return { t: 0, down: null, tapped: null, soon: null }; }
    function step(st, dt) {
      if (!st) return;
      st.t += Math.max(0, Math.min(0.25, num(dt, 0)));
    }
    function draw(ctx, st, th) {
      const A = art();
      if (!st || !A) return;
      th = th && th.c ? th : TWC.themes.toy;
      const K = TWC.menuKit, t = st.t;
      ctx.save();
      const far = farNow();
      A.scene(ctx, th, t, far ? { look: lookNow(), far, fighters: true } : { look: lookNow(), fighters: true });
      A.logo(ctx, th, A.LAYOUT.logo.x, A.LAYOUT.logo.y, { t });
      if (K) {
        drawPlay(ctx, th, K, st);
        const ms = modeSize(ctx, th, K);
        drawMode(ctx, th, K, st, 'gauntlet', stageText(), ms, isSoon('gauntlet'));
        drawMode(ctx, th, K, st, 'online', null, ms, isSoon('online'));
        for (const id of ['settings', 'howto', 'looks']) drawRound(ctx, th, K, st, id, isSoon(id));
        drawSoonPill(ctx, th, st);
      }
      ctx.restore();
    }
    function sound() {
      const S = TWC.slotsSfx;
      if (!S || !isFn(S.play)) return;
      try { if (isFn(S.unlock)) S.unlock(); S.play('tap'); } catch (e) { /* no sound here */ }
    }
    function onPointer(st, type, x, y) {
      if (!st) return;
      if (type === 'down') { st.down = hitAt(x, y); return; }
      if (type !== 'up') return;
      const d = st.down, h = hitAt(x, y);
      st.down = null;
      if (!d || d !== h) return;
      if (isSoon(d)) { st.soon = { id: d, t: st.t }; return; }
      st.tapped = { id: d, t: st.t };
      sound();
      if (isFn(opts.onTap)) opts.onTap(d);
    }
    function targets() {
      return IDS.map((id) => ({ id, label: LABELS[id], rect: Object.assign({}, LAYOUT[id]), dim: isSoon(id) }));
    }
    return { id: 'menu', title: 'Tower Wars', length: 0, create, step, draw, onPointer, targets };
  }
  function marks() {
    return [{ id: 'menu', t: 2.0, label: 'The menu' }, { id: 'menu-later', t: 2.8, label: 'The menu, 0.8 seconds later' }];
  }

  TWC.menuScreen = Object.freeze({ IDS, LABELS, LAYOUT, FEEL, layout, make, marks });
})(globalThis);
