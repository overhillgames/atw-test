/* Tower Wars concept sheet 8: menu-battle.js, the corner button, the paused or leave card and the result card round a match (TWC.menuBattle).
   Plan .plans/ltw-slots-sheet-8-base-ui.md, step 6, "The contract", .plans/ltw-slots-sheet-8-result-card.md, step 4 (the result card),
   and .plans/ltw-slots-menu-into-game.md, step 1, contract A (the options the game needs). A classic script on the one global TWC, loaded
   after menu-kit.js (TWC.menuKit, read at call time, never kept). Loading it defines TWC.menuBattle and does nothing else: no DOM, no
   canvas, no timer, no storage, no random source, no clock. It keeps no time of its own: the inner runnable is stepped by the wrapper's
   step, so everything that moves is a function of the clock the inner runnable advances in its own step, and a paused match stands still.

   WHY A WRAPPER. The new battle has no strip button for Menu. A pause button on the field takes its place, and the game's match runnable
   is not changed for it. The wrapper goes round the match (inside TWC.menuTrans.wrap, which goes round everything) and is safe round
   any runnable { id, title, length, create(seed), step, draw, onPointer, targets? }. The game also wraps the tutorial and a few screens
   that are not matches, so every option below is opt-in and every default is the behaviour the sheet has always had.

   ===== TWC.menuBattle =====
   PAUSE      frozen { x 4, y 4, w 44, h 44 }: the corner control's square, top left (the top right holds "Damage x2").
   RESULT     frozen { card { x 30, y 150, w 300, h 340 }, again { x 72, y 356, w 216, h 56 }, menu { x 72, y 424, w 216, h 48 },
              delay 1.4, in 0.4 }: the result card and its two buttons; delay and in are the session's CARD_DELAY and CARD_IN, restated.
   wrap(runnable, opts) -> runnable   opts { top, onQuit(), onLeave(), buttons, onResult(id), session(st) }, all optional. A new object
              with the same id, title and length as the runnable, carrying over every other own property of it that it does not replace
              (caption, events, status, send, ...), so code that calls them with the state still works. It replaces create, step, draw,
              onPointer and targets, and adds paused. A runnable without create, step or draw makes wrap throw an Error that names what
              is missing.
   pause(st), resume(st), ask(st, on), asking(st), paused(st)   functions of a wrapped state, below. Each is a no-op returning false
              for anything that is not a state a wrap made (null, a plain object, a state of another script). TWC.menuBattle is frozen
              and holds exactly PAUSE, RESULT, ask, asking, pause, paused, resume and wrap.

   opts.top   what sits in the top left corner, in the PAUSE square (a wrap reads it once). Missing, null or any value not listed
              here means 'pause'.
     'pause'  (the default) the pause button and the paused card, as described under draw, onPointer and targets below.
     'leave'  for online play, where a match cannot be paused. A round button (menuKit.round, icon 'back', blue, sunk while it is down)
              in the PAUSE square. A touch that goes down and comes up on it plays the tap sound and opens the leave card. The match is
              never paused: the inner step always runs, with the card up or not. The leave card is drawn over the match when the card is
              up: the paused card's dark wash, its panel on the same rect, the title "Leave the match?" in the kit's lettering (the
              kit shrinks it to fit), one line "It counts as a loss." centred under it (TWC.draw.text, size 15, weight 800, ink), then
              two menuKit.buttons on the same rects as Resume and Quit: "Keep playing" (gold, font 22) and "Leave" (red, font 18), each
              sunk while it is down. A touch counts when it goes down and comes up on the same control: "Keep playing" closes the card;
              "Leave" plays the tap sound and calls opts.onLeave() once for that tap (the card stays up). While the card is up nothing
              reaches the inner onPointer, and a touch elsewhere does nothing. Targets: running { id 'leave', label 'Leave', rect a
              copy of PAUSE, dim false } after the inner's; card up only { id 'keep', label 'Keep playing' } and { id 'go', label
              'Leave' } on the two button rects (each at least 44 x 44, on the screen, apart).
     'none'   no corner control and no card: nothing is drawn, no touch is taken, no target is added. The result card still works.
     { id, icon, label, onTap(), shown(st) }   a corner control with no card. With icon (a non-empty string, a kit icon name) it is a
              round button (menuKit.round, blue) in the PAUSE square. With label (a non-empty string) and no icon it is a small grey
              menuKit.button on { x 4, y 4, w 76, h 44 }, font 16, centre true, drawing the label. An object with neither is an
              unknown value and means 'pause'. Both are sunk while down. A touch that goes down and comes up on it plays the tap
              sound and calls onTap() once; a down on it and an up elsewhere does nothing. shown(st) is optional (default: always
              shown); it is asked with the wrapped state on every draw, pointer and targets call while the match is running, and
              while it does not return exactly true (a throw counts as false) the control is not drawn, takes no touch (the touch
              goes to the inner onPointer like any other) and is not in targets. Target { id: id or 'corner', label: label or id,
              rect a copy of the control's rect, dim false }, after the inner's.
     In every mode the corner control is hidden once the wrapped session's match is over (m.over set): not drawn, no touch, not in
     targets, a touch that went down on it before the end is dropped, as the pause button always was.

   opts.buttons   the result card's buttons: an array of one or two { id, label } (both non-empty strings; entries that are not are
              left out, and only the first two valid ones are used), or a function (result) -> that array. A function is called
              once per result object, with a copy of the result, the first time the card needs it (the match is over by then, never
              before); what it returned is kept for that result. A throw, a non-array or no valid entry gives the default
              [{ id 'again', label 'Play again' }, { id 'menu', label 'Menu' }]. The first button is the gold one on RESULT.again
              (font 22, pulsing once the card has settled); the second is the grey one on RESULT.menu (font 18). With one button
              it is gold on RESULT.again and RESULT.menu is empty: nothing drawn there, no touch, no target. opts.onResult(id)
              gets the tapped button's id. The targets follow the list: { id, label, rect } for each, in order. While a touch is
              down on a button, __bt.down is 'again' for the first and 'menu' for the second, whatever their ids.
   opts.session(st)   optional, a function giving the session state inside the wrapped state (a director that keeps its match state in
              st.s gives st.s). Default: the state itself. Everything the wrapper reads to decide "the match is over" and to draw the
              result card (host, host.card, host.result, m, m.over, overT, t) is read from the object it gives. A throw or a value that
              is not an object reads as no session: never over, no card. opts.top's shown(st) still gets the wrapped state.
   opts.onQuit, opts.onLeave, opts.onResult   called with no arguments (onResult with the id); read at the moment of the tap.

   create(seed)  returns the very object the runnable's create returned, with one more property __bt added by Object.defineProperty
                 (not enumerable, writable): { paused: false, down: null } (down is the control a touch went down on: 'pause', 'resume'
                 or 'quit', or null; 'leave' under top 'leave', 'corner' under an object top, 'keep' and 'go' on the leave card, 'again'
                 and 'menu' on the result card). Under top 'leave' it also has asking: false. A state that is not an object, is frozen,
                 sealed or not extensible, or already carries __bt makes create throw an Error.
   step(st, dt)  the runnable's step with the same arguments, unless the match is paused: then nothing is stepped.
   draw(ctx, st, th)   the runnable's draw, then the corner control (see opts.top; not drawn once the match is over). While paused,
                 over that: a dark wash over the whole screen, a menuKit.panel, the title "Paused" in the kit's lettering, and two
                 buttons: Resume (gold) and Quit (grey), menuKit.button, each sunk while it is down. The leave card likewise while it
                 is up. Nothing of either card is drawn while the match runs without one.
   onPointer(st, type, x, y)   a touch counts when it goes down and comes up on the same control. Running: a down on the corner
                 control is the wrapper's, not the match's; an up on that same control acts (plays the game's button sound,
                 TWC.slotsSfx 'tap', behind typeof guards) and a down on it with an up elsewhere does nothing; under 'pause' the act is
                 to pause. Every other touch, and a 'move', goes to the runnable's onPointer unchanged. Paused: nothing reaches the
                 runnable; Resume on both ends unpauses; Quit on both ends calls opts.onQuit() once for that tap; a down on one
                 control and an up on another or on nothing does nothing.
   targets(st)   running: the runnable's targets(st) when it has them and they are an array, then the corner control's target (under
                 'pause' { id: 'pause', label: 'Pause', rect: a copy of PAUSE, dim: false }). Paused: only { id: 'resume', label:
                 'Resume', rect, dim: false } and { id: 'quit', label: 'Quit', rect, dim: false } (each at least 44 x 44, on the
                 screen, apart).
   paused(st)    true while the state is paused (false for a state this wrapper did not make). Also TWC.menuBattle.paused(st).

   FROM CODE (the game holds the state and the wrapped runnable's methods are not at hand)
   TWC.menuBattle.pause(st)   under top 'pause' and only while the match is not over: pauses, clears a touch in progress, returns true;
                 false when it changes nothing (already paused, over, another mode, a foreign state).
   TWC.menuBattle.resume(st)  unpauses and returns true; false when the state was not paused or is foreign.
   TWC.menuBattle.ask(st, on) under top 'leave' only: opens (on true) or closes (on false) the leave card and clears a touch in
                 progress; returns true when it changed the card, false otherwise (already so, another mode, a foreign state, and
                 opening a card on a match that is over). Closing never calls onLeave.
   TWC.menuBattle.asking(st)  true while the leave card is up (false once the match is over, in another mode, or for a foreign state).

   THE RESULT CARD. It is the wrapper's when the session says so: session.host.card === false, session.m.over is set, session.host.result
   is an object and session.overT is a number (a hosted session that was told the host draws the card; sheet 7's slots-view.js,
   TWC.host.card false, keeps the result in host.result with lines { how, hp }). With k = (session.t - session.overT - RESULT.delay) /
   RESULT.in:
     draw     nothing while k <= 0. After that a dark wash over the whole screen (the paused card's, times the card's alpha), then the card
              with alpha min(1, 2k) and scale 0.6 + 0.4 * TWC.ease.outBack(min(1, k)) about its centre (1 when that ease is missing):
              menuKit.panel on RESULT.card (radius 18); menuKit.title (top at card y + 26, size 40, maxW 252): "VICTORY" in gold when
              result.won is true, "DEFEAT" in white when it is false, "DRAW" in white when it is null; result.lines.how centred at card
              y + 104 (size 17, weight 800, ink, wrapped to 252 wide, at most two lines 20 apart); result.lines.hp centred at card y + 152
              (size 14, weight 800, ink, alpha 0.8, maxW 260); "Match m:ss" (result.time in whole seconds) centred at card y + 176 in the
              same style; then the opts.buttons list as menuKit.buttons (by default "Play again" gold, font 22, pulsing on session.t
              once k >= 1, and "Menu" grey, font 18), each sunk while it is down. A missing lines.how or lines.hp draws no line there.
              No cards played, no Rival name.
     onPointer  none counts before k >= 1. After that a touch counts when it goes down and comes up on the same button; it plays the tap
              sound and calls opts.onResult(id) once, with that button's id. Nothing reaches the runnable's onPointer once the match is over.
     targets  [] before k >= 1, then one { id, label, rect, dim: false } per button of the list only.
   For any wrapped state whose session's m.over is set, the wrapper's card or the session's own, the corner control is not drawn, takes
   no touch and is not in targets. When the session draws its own card (no card: false on its host) every touch goes to the runnable as
   before. A state with no host, m or overT behaves exactly as before: the corner control for the life of the screen. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 640, CX = W / 2;

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function isFn(f) { return typeof f === 'function'; }
  function isObj(v) { return !!v && typeof v === 'object'; }
  function str(v) { return typeof v === 'string' && v ? v : ''; }
  function copyRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function inRect(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  // a plain copy of a result for the caller's buttons function (objects and arrays, a few levels deep)
  function copyOf(v, depth) {
    if (!isObj(v) || depth > 6) return v;
    if (Array.isArray(v)) return v.map((x) => copyOf(x, depth + 1));
    const o = {};
    for (const k of Object.keys(v)) o[k] = copyOf(v[k], depth + 1);
    return o;
  }

  const PAUSE = Object.freeze({ x: 4, y: 4, w: 44, h: 44 });
  // a small labelled corner button (the object form of opts.top with a label and no icon)
  const CORNER_LABEL = Object.freeze({ x: 4, y: 4, w: 76, h: 44 });
  // the paused card (logical units): the panel, the two buttons inside it; the leave card uses the same rects
  const CARD = Object.freeze({ x: 44, y: 196, w: 272, h: 232 });
  const RESUME = Object.freeze({ x: 72, y: 286, w: 216, h: 56 });
  const QUIT = Object.freeze({ x: 72, y: 354, w: 216, h: 48 });
  const CONTROLS = Object.freeze([
    Object.freeze({ id: 'resume', label: 'Resume', rect: RESUME, colour: 'gold', font: 22 }),
    Object.freeze({ id: 'quit', label: 'Quit', rect: QUIT, colour: 'grey', font: 18 }),
  ]);
  const ASK_CONTROLS = Object.freeze([
    Object.freeze({ id: 'keep', label: 'Keep playing', rect: RESUME, colour: 'gold', font: 22 }),
    Object.freeze({ id: 'go', label: 'Leave', rect: QUIT, colour: 'red', font: 18 }),
  ]);
  const ASK_TITLE = 'Leave the match?';
  const ASK_LINE = 'It counts as a loss.';
  const ASK_LINE_Y = CARD.y + 74;
  const TITLE_SIZE = 34;
  const WASH = 'rgba(20, 16, 32, 0.58)';
  // the result card (logical units): the panel, its two buttons, and the session's CARD_DELAY and CARD_IN restated
  const RESULT = Object.freeze({
    card: Object.freeze({ x: 30, y: 150, w: 300, h: 340 }),
    again: Object.freeze({ x: 72, y: 356, w: 216, h: 56 }),
    menu: Object.freeze({ x: 72, y: 424, w: 216, h: 48 }),
    delay: 1.4,
    in: 0.4,
  });
  const RESULT_TEXT = Object.freeze({ title: 26, how: 104, hp: 152, time: 176, titleSize: 40, titleW: 252, howSize: 17, howW: 252, howGap: 20, hpSize: 14, hpW: 260 });
  // the result card's two slots, in order: where each button is drawn, its colour and font
  const SLOTS = Object.freeze([
    Object.freeze({ key: 'again', rect: RESULT.again, colour: 'gold', font: 22 }),
    Object.freeze({ key: 'menu', rect: RESULT.menu, colour: 'grey', font: 18 }),
  ]);
  const DEFAULT_BUTTONS = Object.freeze([
    Object.freeze({ id: 'again', label: 'Play again' }),
    Object.freeze({ id: 'menu', label: 'Menu' }),
  ]);
  const RESULT_TEXT_ALPHA = 0.8;

  // wrapped states by their __bt object: how the state's wrap was made (read by the functions on TWC.menuBattle)
  const MADE = new WeakMap();

  function sound() {
    const S = TWC.slotsSfx;
    if (!S || !isFn(S.play)) return;
    try { if (isFn(S.unlock)) S.unlock(); S.play('tap'); } catch (e) { /* no sound here */ }
  }
  function btOf(st) {
    const b = st && typeof st === 'object' ? st.__bt : null;
    return b && typeof b === 'object' ? b : null;
  }
  function pausedHit(x, y) {
    for (const c of CONTROLS) if (inRect(c.rect, x, y)) return c.id;
    return null;
  }
  function askHit(x, y) {
    for (const c of ASK_CONTROLS) if (inRect(c.rect, x, y)) return c.id;
    return null;
  }
  // the match is over (the session's m.over is set): no corner control, whoever draws the card
  function overOf(s) { return !!(s && typeof s === 'object' && s.m && typeof s.m === 'object' && s.m.over); }
  // the host's result when the result card is the wrapper's (host card false, match over, a result object, a number overT), else null
  function cardOf(s) {
    const h = s && s.host;
    if (!h || typeof h !== 'object' || h.card !== false || !overOf(s)) return null;
    const r = h.result;
    if (!r || typeof r !== 'object' || typeof s.overT !== 'number' || !Number.isFinite(s.overT)) return null;
    return r;
  }
  // how far the card is: <= 0 not yet, 1 settled (touches count from there)
  function cardK(s) { return (num(s.t, 0) - s.overT - RESULT.delay) / RESULT.in; }
  function clockText(secs) {
    const s = Math.max(0, Math.floor(num(secs, 0) + 1e-6));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  // one or two valid { id, label } from what the caller gave, or null
  function cleanList(src) {
    if (!Array.isArray(src)) return null;
    const out = [];
    for (const e of src) {
      if (out.length >= 2) break;
      if (isObj(e) && str(e.id) && str(e.label)) out.push({ id: e.id, label: e.label });
    }
    return out.length ? out : null;
  }
  // which result button a point is on: the slot key ('again', 'menu') or null; the second slot exists only with two buttons
  function resultHit(list, x, y) {
    for (let i = 0; i < list.length && i < SLOTS.length; i++) if (inRect(SLOTS[i].rect, x, y)) return SLOTS[i].key;
    return null;
  }
  function drawResult(ctx, th, K, s, b, res, list) {
    const k = cardK(s);
    if (!(k > 0)) return;
    const a = Math.min(1, 2 * k), C = RESULT.card, cx = C.x + C.w / 2, cy = C.y + C.h / 2, T = RESULT_TEXT;
    const E = TWC.ease, sc = 0.6 + 0.4 * (E && isFn(E.outBack) ? E.outBack(Math.min(1, k)) : 1);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = WASH;
    ctx.fillRect(0, 0, W, H);
    ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    K.panel(ctx, th, C, { radius: 18 });
    const won = res.won === true, lost = res.won === false;
    K.title(ctx, th, won ? 'VICTORY' : lost ? 'DEFEAT' : 'DRAW', cx, C.y + T.title, { size: T.titleSize, colour: won ? 'gold' : 'white', maxW: T.titleW });
    const lines = res.lines && typeof res.lines === 'object' ? res.lines : {};
    const D = TWC.draw;
    if (D && isFn(D.text)) {
      if (typeof lines.how === 'string' && lines.how) {
        let rows = [lines.how];
        if (isFn(TWC.font) && isFn(TWC.wrap)) { TWC.font(ctx, T.howSize, 800, th); rows = TWC.wrap(ctx, lines.how, T.howW).slice(0, 2); }
        rows.forEach((ln, j) => D.text(ctx, th, ln, cx, C.y + T.how + j * T.howGap, { size: T.howSize, weight: 800, colourKey: 'ink', maxW: T.howW, glow: false }));
      }
      if (typeof lines.hp === 'string' && lines.hp) D.text(ctx, th, lines.hp, cx, C.y + T.hp, { size: T.hpSize, weight: 800, colourKey: 'ink', alpha: RESULT_TEXT_ALPHA, maxW: T.hpW, glow: false });
      D.text(ctx, th, 'Match ' + clockText(res.time), cx, C.y + T.time, { size: T.hpSize, weight: 800, colourKey: 'ink', alpha: RESULT_TEXT_ALPHA, maxW: T.hpW, glow: false });
    }
    for (let i = 0; i < list.length && i < SLOTS.length; i++) {
      const sl = SLOTS[i], o = { colour: sl.colour, font: sl.font, pressed: b.down === sl.key ? 1 : 0 };
      if (i === 0) { o.pulse = k >= 1 ? true : 0; o.t = num(s.t, 0); }
      K.button(ctx, th, sl.rect, list[i].label, o);
    }
    ctx.restore();
  }

  function wrap(runnable, opts) {
    if (!runnable || typeof runnable !== 'object') throw new Error('menuBattle.wrap needs a runnable');
    for (const k of ['create', 'step', 'draw']) {
      if (!isFn(runnable[k])) throw new Error('menuBattle.wrap: the runnable has no ' + k + '() function');
    }
    opts = opts && typeof opts === 'object' ? opts : {};

    // the corner mode, read once: 'pause' (default), 'leave', 'none' or 'corner' (the object form)
    const topIn = opts.top;
    let mode = 'pause';
    if (topIn === 'leave' || topIn === 'none') mode = topIn;
    else if (isObj(topIn) && !Array.isArray(topIn) && (str(topIn.icon) || str(topIn.label))) mode = 'corner';
    // the corner control's fixed parts: key (what __bt.down holds while a touch is on it), target id and label, its rect, icon or label
    let ctl = null;
    if (mode === 'pause') ctl = { key: 'pause', id: 'pause', label: 'Pause', icon: 'pause', rect: PAUSE };
    else if (mode === 'leave') ctl = { key: 'leave', id: 'leave', label: 'Leave', icon: 'back', rect: PAUSE };
    else if (mode === 'corner') {
      const icon = str(topIn.icon), label = str(topIn.label), id = str(topIn.id) || 'corner';
      ctl = { key: 'corner', id, label: label || id, text: label, icon, rect: icon ? PAUSE : CORNER_LABEL };
    }
    const lists = new WeakMap();

    // the session state: the wrapped state itself, or what opts.session gives; null when that is not an object
    function sessOf(st) {
      if (!isFn(opts.session)) return st;
      let v = null;
      try { v = opts.session(st); } catch (e) { v = null; }
      return isObj(v) ? v : null;
    }
    // the corner control now, or null (none, hidden by shown(), or the match is over)
    function cornerOf(st, over) {
      if (!ctl || over) return null;
      if (mode === 'corner' && isFn(topIn.shown)) {
        let v = false;
        try { v = topIn.shown(st); } catch (e) { v = false; }
        if (v !== true) return null;
      }
      return ctl;
    }
    // the result card's buttons for this result, worked out the first time they are needed
    function listOf(res) {
      let l = lists.get(res);
      if (l) return l;
      let src = opts.buttons;
      if (isFn(src)) { try { src = src(copyOf(res, 0)); } catch (e) { src = null; } }
      l = cleanList(src) || DEFAULT_BUTTONS;
      lists.set(res, l);
      return l;
    }

    function create(seed) {
      const st = runnable.create(seed);
      if (!st || typeof st !== 'object') throw new Error('menuBattle.wrap: the state must be an object (got ' + typeof st + ')');
      if (Object.prototype.hasOwnProperty.call(st, '__bt')) throw new Error('menuBattle.wrap: this state already carries __bt');
      if (!Object.isExtensible(st)) throw new Error('menuBattle.wrap: the state is frozen, sealed or not extensible');
      const bt = { paused: false, down: null };
      if (mode === 'leave') bt.asking = false;
      Object.defineProperty(st, '__bt', { value: bt, writable: true, enumerable: false, configurable: true });
      MADE.set(bt, { mode, session: sessOf });
      return st;
    }
    function step(st, dt) {
      const b = btOf(st);
      if (b && b.paused) return;
      runnable.step(st, dt);
    }
    function drawCorner(ctx, th, K, b, c) {
      const pressed = b.down === c.key ? 1 : 0;
      if (c.icon) K.round(ctx, th, c.rect, c.icon, { colour: 'blue', pressed });
      else K.button(ctx, th, c.rect, c.text, { colour: 'grey', font: 16, centre: true, pressed });
    }
    function draw(ctx, st, th) {
      runnable.draw(ctx, st, th);
      const b = btOf(st), K = TWC.menuKit;
      if (!b || !K) return;
      th = th && th.c ? th : TWC.themes.toy;
      const s = sessOf(st), over = overOf(s);
      ctx.save();
      const c = cornerOf(st, over);
      if (c) drawCorner(ctx, th, K, b, c);
      if (b.paused || (b.asking && !over)) {
        const asking = !b.paused, set = asking ? ASK_CONTROLS : CONTROLS;
        ctx.fillStyle = WASH;
        ctx.fillRect(0, 0, W, H);
        K.panel(ctx, th, CARD, { radius: 18 });
        K.title(ctx, th, asking ? ASK_TITLE : 'Paused', CX, CARD.y + 22, { size: TITLE_SIZE, colour: 'gold', maxW: CARD.w - 40 });
        if (asking && TWC.draw && isFn(TWC.draw.text)) TWC.draw.text(ctx, th, ASK_LINE, CX, ASK_LINE_Y, { size: 15, weight: 800, colourKey: 'ink', maxW: CARD.w - 40, glow: false });
        for (const k of set) K.button(ctx, th, k.rect, k.label, { colour: k.colour, font: k.font, pressed: b.down === k.id ? 1 : 0 });
      } else if (over) {
        const res = cardOf(s);
        if (res && cardK(s) > 0) drawResult(ctx, th, K, s, b, res, listOf(res));
      }
      ctx.restore();
    }
    function onPointer(st, type, x, y) {
      const b = btOf(st);
      if (!b) { if (isFn(runnable.onPointer)) runnable.onPointer(st, type, x, y); return; }
      x = num(x, -1); y = num(y, -1);
      if (b.paused) {
        if (type === 'down') { b.down = pausedHit(x, y); return; }
        if (type !== 'up') return;
        const d = b.down;
        b.down = null;
        if (d == null || d !== pausedHit(x, y)) return;
        sound();
        if (d === 'resume') b.paused = false;
        else if (d === 'quit' && isFn(opts.onQuit)) opts.onQuit();
        return;
      }
      const s = sessOf(st);
      if (overOf(s)) {
        // over: no corner control. The wrapper's own result card takes the touch (nothing reaches the runnable); the session's own card
        // (or no card) gets every touch as before
        if (b.down !== 'again' && b.down !== 'menu') b.down = null;
        const res = cardOf(s);
        if (!res) { if (isFn(runnable.onPointer)) runnable.onPointer(st, type, x, y); return; }
        if (type === 'down') { b.down = cardK(s) >= 1 ? resultHit(listOf(res), x, y) : null; return; }
        if (type !== 'up') return;
        const d = b.down;
        b.down = null;
        if (d == null || cardK(s) < 1 || d !== resultHit(listOf(res), x, y)) return;
        sound();
        const list = listOf(res);
        if (isFn(opts.onResult)) opts.onResult(list[d === SLOTS[0].key ? 0 : 1].id);
        return;
      }
      if (b.asking) {
        // the leave card is up: it takes every touch, the match runs on behind it
        if (type === 'down') { b.down = askHit(x, y); return; }
        if (type !== 'up') return;
        const d = b.down;
        b.down = null;
        if (d == null || d !== askHit(x, y)) return;
        sound();
        if (d === 'keep') b.asking = false;
        else if (d === 'go' && isFn(opts.onLeave)) opts.onLeave();
        return;
      }
      const c = cornerOf(st, false);
      const mine = ctl && b.down === ctl.key;
      if (type === 'down') {
        if (c && inRect(c.rect, x, y)) { b.down = c.key; return; }
      } else if (type === 'up') {
        if (mine) {
          b.down = null;
          if (c && inRect(c.rect, x, y)) {
            sound();
            if (mode === 'pause') b.paused = true;
            else if (mode === 'leave') b.asking = true;
            else if (isFn(topIn.onTap)) topIn.onTap();
          }
          return;
        }
      } else if (mine) return;
      if (isFn(runnable.onPointer)) runnable.onPointer(st, type, x, y);
    }
    function targets(st) {
      const b = btOf(st);
      if (b && b.paused) return CONTROLS.map((c) => ({ id: c.id, label: c.label, rect: copyRect(c.rect), dim: false }));
      const s = sessOf(st), over = overOf(s);
      if (b && b.asking && !over) return ASK_CONTROLS.map((c) => ({ id: c.id, label: c.label, rect: copyRect(c.rect), dim: false }));
      if (b && over) {
        const res = cardOf(s);
        if (res) {
          if (!(cardK(s) >= 1)) return [];
          const list = listOf(res);
          return list.slice(0, SLOTS.length).map((e, i) => ({ id: e.id, label: e.label, rect: copyRect(SLOTS[i].rect), dim: false }));
        }
        const own = isFn(runnable.targets) ? runnable.targets(st) : null;
        return Array.isArray(own) ? own.slice() : [];
      }
      const inner = isFn(runnable.targets) ? runnable.targets(st) : null;
      const out = Array.isArray(inner) ? inner.slice() : [];
      const c = cornerOf(st, false);
      if (c) out.push({ id: c.id, label: c.label, rect: copyRect(c.rect), dim: false });
      return out;
    }
    function paused(st) { const b = btOf(st); return !!(b && b.paused); }

    return Object.assign({}, runnable, { id: runnable.id, title: runnable.title, length: runnable.length, create, step, draw, onPointer, targets, paused });
  }

  // functions of a wrapped state, for the code that holds the state (the game's app); each is a no-op returning false for a foreign one
  function madeOf(st) {
    const b = btOf(st), i = b ? MADE.get(b) : null;
    return i ? { b, i, over: overOf(i.session(st)) } : null;
  }
  function pause(st) {
    const x = madeOf(st);
    if (!x || x.i.mode !== 'pause' || x.b.paused || x.over) return false;
    x.b.paused = true; x.b.down = null;
    return true;
  }
  function resume(st) {
    const x = madeOf(st);
    if (!x || !x.b.paused) return false;
    x.b.paused = false; x.b.down = null;
    return true;
  }
  function ask(st, on) {
    const x = madeOf(st);
    if (!x || x.i.mode !== 'leave') return false;
    on = !!on;
    if (x.b.asking === on || (on && x.over)) return false;
    x.b.asking = on; x.b.down = null;
    return true;
  }
  function asking(st) {
    const x = madeOf(st);
    return !!(x && x.i.mode === 'leave' && x.b.asking && !x.over);
  }
  function paused(st) { const b = btOf(st); return !!(b && b.paused); }

  TWC.menuBattle = Object.freeze({ PAUSE, RESULT, ask, asking, pause, paused, resume, wrap });
})(globalThis);
