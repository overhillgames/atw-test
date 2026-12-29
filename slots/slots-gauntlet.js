/* Tower slots inside the game: slots-gauntlet.js, the Gauntlet screen (plan .plans/ltw-gauntlet-road-map.md, step 3, contract C3).
   Registers TWC.slotsScreens.gauntlet and exposes TWC.slotsGauntlet = { fights, resultButtons, read }. It replaced the older screen
   of eight stages with rule twists (concept sheet 2's map).

   A classic script on the one global TWC, loaded after slots-ui.js, slots-app.js and slots-road.js. Nothing runs at load but building
   the table of fights: no DOM, no drawing, no match, no look is made. Deterministic: no system random, no wall clock, no network, no
   timer; every motion (the scroll, the glide, the ring, the marker) advances in step, never in draw. It never reads the Rival's dock,
   never sets TWC.host, TWC.rival or TWC.capture, and writes only the store key it owns, gauntlet.

   THE FIGHTS (TWC.slotsGauntlet.fights, frozen, 15 entries { n, area, level, enemy }): three in each of the five areas of
   TWC.slotsRoad.AREAS, bottom to top; level = area, an index into app.levelIds (0 Very easy to 4 Very hard): the name shown on the
   map, the card and the match. The strength is the brain's FIGHTS (TWC.rivalBrain, rival-brain.js), a row for each fight and one
   climb over the fifteen: the match plays fightDials(n), and without them the level's dials (slots-app.js, THE HOSTED MATCH).
   enemy = the pack ids toy, orcs, aliens in turn (Blobbins, D'Orks, Inkvaders). Plain matches: no twist, no rules override. One
   fight in each area is against your own race.

   THE MAP. TWC.slotsRoad (slots-road.js) draws the land, the road and the stones; this file scrolls it. s.top is the world y at the
   canvas's top edge, 0 (the enemy castle) to TWC.slotsRoad.H - 640 (your own castle). The land gets state(n): 'beaten' (won), 'open' or
   'locked'. On every stone in view this file draws the enemy's race icon (TWC.slotsPacks.draw.icon, ICON.size; without a ready picture a
   plain tile with the race's first letter), greyed on a locked one; a round badge at the stone's lower right, a tick when beaten, a
   padlock when locked; a gold ring that breathes round the selected stone; a bobbing gold arrow over the current fight (unlocked).
   Along the top a pill, centred, y 8 to 44, clear of the app's corner Back (4, 4, 44, 44): the area at canvas y 290, the middle of the free view, and its
   level, "Deep woods <middle dot> Easy".

   THE CARD (x 8, y 510, 344 x 124, 6 above the bottom edge): left the enemy's icon in a frame; middle "Fight 5 of 15", "vs D'Orks", then
   the level's name and a status pill (Beaten, Open, Locked); right the gold Fight button (TWC.menuKit.button, 100 x 56, centre, pulse; the
   older slotsUI button without TWC.menuKit) or, on a locked fight, a plate with a padlock and "Beat fight 6 first" (the fight before
   it). A beaten fight can be played again.

   POINTER (nothing while TWC.capture is true). A 'down' starts a press and stops any motion of the land. A 'move' more than DRAG_AT (8)
   units from where it went down makes the press a drag: from then on the land follows the finger, up to its ends, wherever the press
   began (the card and Fight included). An 'up' without a drag is a tap; it acts when it went down on the same control: Fight starts the
   fight; a stop's box selects that fight, a locked one too; the rest of the card and the pill do nothing. A drag let go keeps gliding at
   the speed the finger had in the last steps, slows down (GLIDE) and stops at the ends. Selecting leaves the scroll alone unless the
   card or the top bar covers part of the stop's box: then the land glides just far enough to show it.
   targets(s): 'fight' (label "Fight", when the selected fight is open or beaten), then 'stop<n>' (label "Fight <n>") for every stop whose
   box (72 x 60) is at least 44 tall inside the free band between the top bar (y 50) and the card (y 508); the app's corner Back follows.
   layout(s), read never write: { n, status, card, fight (rect or null), lock (rect or null), pill (rect plus text), top, stops: [{ n, id,
   label, status, x, y (the stone's centre on the canvas), rect }] (the stops of targets only) }.

   ON ENTRY the selected fight is app.params.stage (1 to 15) when given, else the current one, and the map is already scrolled so that
   its stone sits at canvas y 290 (or as near as the ends allow). The three races' looks are prepared in create, never in draw.

   THE SCREEN'S ENTRY: { title: 'Gauntlet', back: 'menu', corner, make }. The corner is the round blue Back button (id 'back', icon
   'back', onTap app.back(), which goes to the menu) that the app has TWC.menuBattle.wrap draw and touch in the top left 44 x 44 square;
   it is the last of app.targets(). The map is entered with the app's default doors; the screen has no doors of its own, the match it
   starts has. Without TWC.slotsRoad or TWC.slotsPacks the screen is a plain list with a Back that goes to 'menu'.

   A MATCH. Fight calls app.play({ kind: 'gauntlet', stage, level, enemy, title: 'Fight n', buttons, onEnd, onButton }) (contract C2 of the
   plan; slots-app.js, THE HOSTED MATCH). The app enters it through the doors (enter 'gate', the default), whose card reads "Fight n", and
   wraps the match in TWC.menuBattle, which draws the result card and hands its button taps to onButton:
     onEnd(result)    a win (result.won === true) saves progress: fight n joins cleared and unlocked becomes at least n + 1 (at most
                      15). A loss or a draw saves nothing. Never changes screens.
     buttons(result)  resolved on the end frame after onEnd: a win on fights 1 to 14 "Next fight" (next) and "Map" (map); a win on
                      fight 15 "Map" only; a loss or a draw "Try again" (retry) and "Map".
     onButton(id, result)   next: plays fight n + 1 at once, through the doors with its own title; retry: plays fight n again on a new
                      seed (the app's seedNext) with enter 'again' (the doors shut and open, no card) and the same title; map: back to
                      this screen (app.go('gauntlet', { stage })) with fight n + 1 selected after a win on 1 to 14, else fight n.
   THE STORE KEY gauntlet (owned here): { v: 2, unlocked: 1..15, cleared: [fight numbers won, ascending] }. The current fight is unlocked.
   read(raw) -> { v: 2, unlocked, cleared } repairs a stored value: anything without v: 2 (the older eight stages, or nothing) is a fresh
   start; cleared keeps whole numbers 1 to 15 once each, ascending; unlocked is at least the fights won in a row plus 1 and at most 15.
   slots-screens.js (Records) reads the key through it. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  /* ------------------------------------------------------------------ the table of fights */

  const LAST = 15, PER_AREA = 3, VERSION = 2;
  const ENEMIES = ['toy', 'orcs', 'aliens'];
  const FIGHTS = [];
  for (let n = 1; n <= LAST; n++) {
    const area = Math.floor((n - 1) / PER_AREA);
    FIGHTS.push(Object.freeze({ n, area, level: area, enemy: ENEMIES[(n - 1) % ENEMIES.length] }));
  }
  Object.freeze(FIGHTS);
  // the words when the brain or the pack list does not give them (the names slots-screens.js and slots-roster.js use), and the
  // colour of the plain tile that stands in for a missing icon
  const LEVEL_NAMES = ['Very easy', 'Easy', 'Normal', 'Hard', 'Very hard'];
  const RACES = {
    toy: { name: 'Blobbins', colour: 'you' }, orcs: { name: "D'Orks", colour: 'hp' }, aliens: { name: 'Inkvaders', colour: 'crystal' },
  };
  const STATUS = {
    beaten: { word: 'Beaten', colour: 'hp' }, open: { word: 'Open', colour: 'you' }, locked: { word: 'Locked', colour: 'iron' },
  };

  /* ------------------------------------------------------------------ sizes and motion */

  const W = 360, H = 640, MIN_H = 44;
  const INK = '#2b2238', LIP = '#d9c29a', DOT = ' \u00B7 ';
  const CARD = { x: 8, y: 510, w: 344, h: 124 };
  const FACE_H = 118;                                              // the card's face: the kit's panel keeps 6 for its lip
  const FRAME = { x: 18, w: 66, icon: 62 };                        // the icon's frame on the card
  const TEXT = { x: 93, w: 140 };                                  // the card's middle column
  const FIGHT = { x: 240, w: 100, h: 56 };
  const PILL = { y: 8, h: 36, lip: 4, size: 15, pad: 16, maxW: 252 };  // x 54 to 306 at its widest: clear of the corner Back
  const BAND = { y0: 50, y1: CARD.y - 2 };                         // where a stop can be touched
  const BOX = { w: 72, up: 32, down: 28 };                         // a stop's box round its stone's centre (72 x 60)
  const SHOW = { up: 62, down: 38 };                               // the room a covered stop is given when it is selected
  const ICON = { size: 38, up: 8 };                                // on a stone: the tile it shows is about 32 wide
  const TILE = { inset: 15 / 256, r: 43 / 256 };                   // the rounded tile inside a pack's icon picture
  const BADGE = { x: 20, y: 12, r: 9 };
  const ENTRY_Y = 290;
  const DRAG_AT = 8;
  // the glide: slow (per second), its smallest and largest speed (units a second), the time the finger's speed is averaged over
  const GLIDE = { slow: 3.6, min: 24, max: 2200, average: 0.045 };
  const PAN = { rate: 9, done: 0.5 };                              // the glide to a covered stop

  /* ------------------------------------------------------------------ small helpers */

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function isFn(v) { return typeof v === 'function'; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function fightNo(v) {
    const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
    return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= LAST ? n : null;
  }
  function log(what, e) {
    try { if (g.console) g.console.error('[tower slots gauntlet] ' + what + ':', e); } catch (x) { /* ignore */ }
  }
  function sound() {
    const S = TWC.slotsSfx;
    if (!S || !isFn(S.play)) return;
    try { if (isFn(S.unlock)) S.unlock(); S.play('tap'); } catch (e) { /* no sound here */ }
  }
  function roadApi() {
    const R = TWC.slotsRoad;
    return isObj(R) && isFn(R.draw) && Array.isArray(R.STOPS) && R.STOPS.length === LAST && Array.isArray(R.AREAS) && R.AREAS.length ? R : null;
  }
  function packsApi() {
    const P = TWC.slotsPacks;
    return isObj(P) && isFn(P.list) && isFn(P.get) && P.draw && isFn(P.draw.icon) ? P : null;
  }
  function raceName(id) {
    const P = packsApi();
    if (P) {
      try {
        const p = P.list().find((x) => x && x.id === id);
        if (p && typeof p.name === 'string' && p.name) return p.name;
      } catch (e) { log('pack list', e); }
    }
    return RACES[id] ? RACES[id].name : String(id);
  }
  // the brain's name of a level (the name the match shows), else the same words here
  function levelName(i) {
    const B = TWC.rivalBrain, L = isObj(B) && Array.isArray(B.LEVELS) ? B.LEVELS[i] : null;
    return L && typeof L.name === 'string' && L.name ? L.name : LEVEL_NAMES[i] || '';
  }

  /* ------------------------------------------------------------------ progress (store key gauntlet) */

  function read(raw) {
    const o = isObj(raw) && raw.v === VERSION ? raw : {};
    const seen = {};
    const cleared = (Array.isArray(o.cleared) ? o.cleared : [])
      .filter((n) => typeof n === 'number' && fightNo(n) && !seen[n] && (seen[n] = true)).sort((a, b) => a - b);
    let run = 0;
    while (run < LAST && seen[run + 1]) run++;
    return { v: VERSION, unlocked: clamp(Math.max(Math.floor(num(o.unlocked, 1)), run + 1), 1, LAST), cleared };
  }
  function saveWin(app, n) {
    const p = read(app.store.get('gauntlet'));
    const cleared = p.cleared.indexOf(n) >= 0 ? p.cleared : p.cleared.concat([n]);
    app.store.set('gauntlet', read({ v: VERSION, unlocked: Math.max(p.unlocked, n + 1), cleared }));
  }

  /* ------------------------------------------------------------------ the result buttons */

  function resultButtons(n, result) {
    const map = { id: 'map', label: 'Map' };
    if (result && result.won === true) return n < LAST ? [{ id: 'next', label: 'Next fight' }, map] : [map];
    return [{ id: 'retry', label: 'Try again' }, map];
  }

  /* ------------------------------------------------------------------ drawing pieces */

  // A race's icon, size px square, centred on cx, cy; locked: greyed. Without a ready picture a plain tile with its first letter.
  function drawRace(ctx, th, id, cx, cy, size, locked) {
    const P = packsApi(), x = cx - size / 2, y = cy - size / 2;
    const inset = size * TILE.inset, tile = size - inset * 2, r = size * TILE.r;
    let done = false;
    ctx.save();
    if (P) { try { done = P.draw.icon(ctx, P.get(id), x, y, size) === true; } catch (e) { done = false; } }
    if (!done) {
      const race = RACES[id] || RACES.toy;
      TWC.shape.rrect(ctx, th, x + inset, y + inset, tile, tile, r, race.colour, { stroke: 'ink', lw: 0.8 });
      TWC.draw.text(ctx, th, raceName(id).charAt(0), cx, cy + 0.5, { size: size * 0.5, weight: 900, colourKey: 'white', outline: true, role: 'head', glow: false });
    }
    if (locked) {
      ctx.beginPath(); TWC.path.rrect(ctx, x + inset, y + inset, tile, tile, r); ctx.clip();
      // the colour is taken out where the canvas can do it (a context that does not know the mode keeps its old one)
      ctx.globalCompositeOperation = 'saturation';
      if (ctx.globalCompositeOperation === 'saturation') { ctx.fillStyle = '#808080'; ctx.fillRect(x, y, size, size); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(126,134,148,0.5)'; ctx.fillRect(x, y, size, size);
    }
    ctx.restore();
  }
  function drawBadge(ctx, th, x, y, status) {
    const beaten = status === 'beaten';
    TWC.shape.circle(ctx, th, x, y, BADGE.r, beaten ? '#5ccf61' : '#e3e8ec', { stroke: 'ink', lw: 0.7 });
    if (!beaten) TWC.draw.icon(ctx, th, 'lock', x, y - 0.3, 5.4, 'iron');
    else if (TWC.menuKit && isFn(TWC.menuKit.icon)) TWC.menuKit.icon(ctx, th, 'check', x, y, 13);
    else TWC.shape.line(ctx, th, [x - 4, y, x - 1, y + 3.5, x + 4.5, y - 3.5], 'white', 2.5);
  }
  // the gold ring round a stone: outside it, breathing on t
  function drawRing(ctx, x, y, stone, t) {
    const b = 0.5 + 0.5 * Math.sin(t * 4.2);
    const rx = stone.rx + 6 + 2.5 * b, ry = stone.ry + stone.depth / 2 + 5 + 2 * b;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y + stone.depth / 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.stroke();
    ctx.strokeStyle = b > 0.5 ? '#ffd75e' : '#ffc83a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }
  // the arrow over the current fight, its tip at tipY
  function drawMarker(ctx, th, x, tipY) {
    TWC.shape.poly(ctx, th, [x, tipY, x - 12, tipY - 11, x - 5, tipY - 11, x - 5, tipY - 21, x + 5, tipY - 21, x + 5, tipY - 11, x + 12, tipY - 11], 'gold', { stroke: 'ink', lw: 0.9 });
  }

  /* ------------------------------------------------------------------ the screen */

  function make(app) {
    const U = TWC.slotsUI, road = roadApi();
    if (!road || !packsApi()) {
      return U.listScreen({
        id: 'slots-gauntlet', title: 'Gauntlet', lines: ['The Gauntlet map did not load.'],
        buttons: [{ id: 'back', label: 'Back', colour: 'iron', size: 'small', onTap: () => app.go('menu') }],
      });
    }
    const prog = read(app.store.get('gauntlet'));
    const maxTop = Math.max(0, num(road.H, H) - H);
    const st0 = road.STONE || {};
    const stone = { rx: num(st0.rx, 34), ry: num(st0.ry, 20), depth: num(st0.depth, 10) };
    const first = fightNo(app.params && app.params.stage) || prog.unlocked;

    function statusOf(n) { return prog.cleared.indexOf(n) >= 0 ? 'beaten' : n <= prog.unlocked ? 'open' : 'locked'; }
    function topOf(v) { return clamp(v, 0, maxTop); }
    function areaAt(y) { return road.AREAS.find((a) => y >= a.y0 && y < a.y1) || road.AREAS[y < H ? road.AREAS.length - 1 : 0]; }

    function layout(s) {
      const n = s ? s.n : first, top = s ? s.top : topOf(road.STOPS[n - 1].y - ENTRY_Y), status = statusOf(n);
      const card = { x: CARD.x, y: CARD.y, w: CARD.w, h: CARD.h };
      const btn = { x: FIGHT.x, y: CARD.y + (FACE_H - FIGHT.h) / 2, w: FIGHT.w, h: FIGHT.h };
      const area = areaAt(top + ENTRY_Y);   // where the picked stop sits on entry, so the pill names its own area
      const text = area.name + DOT + levelName(area.level);
      const pw = Math.min(PILL.maxW, Math.ceil(U.measure(null, null, text, { size: PILL.size, weight: 900 })) + PILL.pad * 2);
      const stops = [];
      for (const p of road.STOPS) {
        const y = p.y - top;
        const y0 = Math.max(BAND.y0, y - BOX.up), y1 = Math.min(BAND.y1, y + BOX.down);
        if (y1 - y0 < MIN_H) continue;
        const x0 = Math.max(0, p.x - BOX.w / 2), x1 = Math.min(W, p.x + BOX.w / 2);
        stops.push({ n: p.n, id: 'stop' + p.n, label: 'Fight ' + p.n, status: statusOf(p.n), x: p.x, y, rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } });
      }
      return {
        n, status, card, fight: status === 'locked' ? null : btn, lock: status === 'locked' ? btn : null,
        pill: { x: (W - pw) / 2, y: PILL.y, w: pw, h: PILL.h, text }, top, stops,
      };
    }

    // enter: undefined for the doors (the default 'gate', its card reading "Fight n"), 'again' for a replay of the same fight
    function start(n, enter) {
      const f = FIGHTS[n - 1];
      if (!f) return;
      const opts = {
        kind: 'gauntlet', stage: n, level: f.level, enemy: f.enemy, title: 'Fight ' + n,
        buttons: (result) => resultButtons(n, result),
        onEnd(result) { if (result && result.won === true) saveWin(app, n); },
        onButton(id, result) {
          if (id === 'next' && n < LAST) start(n + 1);
          else if (id === 'retry') start(n, 'again');
          else app.go('gauntlet', { stage: result && result.won === true && n < LAST ? n + 1 : n });
        },
      };
      if (enter) opts.enter = enter;
      app.play(opts);
    }

    // Select fight n. The land stays where it is unless the top bar or the card covers part of the stop's box.
    function select(s, n) {
      s.n = n;
      const y = road.STOPS[n - 1].y;
      let to = s.top;
      if (y - s.top - BOX.up < BAND.y0) to = y - SHOW.up - BAND.y0;
      else if (y - s.top + BOX.down > BAND.y1) to = y + SHOW.down - BAND.y1;
      to = topOf(to);
      s.pan = Math.abs(to - s.top) > PAN.done ? to : null;
    }
    // the control under x, y: 'fight', 'stop<n>', 'card' or 'pill' (which do nothing), or null
    function under(L, x, y) {
      if (L.fight && U.inRect(x, y, L.fight)) return 'fight';
      if (U.inRect(x, y, L.card)) return 'card';
      if (U.inRect(x, y, L.pill)) return 'pill';
      const h = U.hit(L.stops, x, y);
      return h ? h.id : null;
    }
    // the land's speed while a finger drags it, averaged over the last steps
    function track(s, dt) {
      if (!(dt > 0)) return;
      const now = (s.top - s.was) / dt;
      s.v += (now - s.v) * (1 - Math.exp(-dt / GLIDE.average));
      s.was = s.top;
    }

    function drawPill(ctx, th, r) {
      const fh = r.h - PILL.lip;
      TWC.shape.rrect(ctx, th, r.x, r.y + PILL.lip, r.w, fh, fh / 2, LIP, { stroke: 'ink', lw: 0.9 });
      TWC.shape.rrect(ctx, th, r.x, r.y, r.w, fh, fh / 2, 'panel', { stroke: 'ink', lw: 0.9 });
      TWC.draw.text(ctx, th, r.text, r.x + r.w / 2, r.y + fh / 2 + 0.5, { size: PILL.size, weight: 900, colourKey: 'ink', role: 'head', maxW: r.w - PILL.pad, glow: false });
    }
    function drawStops(ctx, th, s) {
      const shown = road.STOPS.filter((p) => p.y - s.top > -70 && p.y - s.top < H + 70);
      for (const p of shown) {
        const y = p.y - s.top, status = statusOf(p.n);
        if (p.n === s.n) drawRing(ctx, p.x, y, stone, s.t);
        ctx.fillStyle = 'rgba(43,34,56,0.28)';
        ctx.beginPath(); ctx.ellipse(p.x, y + 9, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
        drawRace(ctx, th, FIGHTS[p.n - 1].enemy, p.x, y - ICON.up, ICON.size, status === 'locked');
        if (status !== 'open') drawBadge(ctx, th, p.x + BADGE.x, y + BADGE.y, status);
        if (p.n === prog.unlocked) drawMarker(ctx, th, p.x, y - ICON.up - ICON.size / 2 - 5 - 3 * Math.sin(s.t * 4.2));
      }
    }
    function drawCard(ctx, th, s, L) {
      const D = TWC.draw, K = TWC.menuKit, f = FIGHTS[L.n - 1], c = L.card, cy = c.y + FACE_H / 2;
      if (K && isFn(K.panel)) K.panel(ctx, th, c, { radius: 18 });
      else U.panel(ctx, th, c, { radius: 18 });
      // left: the enemy in its frame
      TWC.shape.rrect(ctx, th, FRAME.x, cy - FRAME.w / 2, FRAME.w, FRAME.w, 14, 'panelDark', { stroke: 'ink', lw: 0.8 });
      drawRace(ctx, th, f.enemy, FRAME.x + FRAME.w / 2, cy, FRAME.icon, false);
      // middle: which fight, the race, the level and the status
      const line = (str, y, size, o) => D.text(ctx, th, str, TEXT.x, y, Object.assign({ size, weight: 800, colourKey: 'ink', align: 'left', maxW: TEXT.w, glow: false }, o));
      line('Fight ' + L.n + ' of ' + LAST, cy - 28, 13, { alpha: 0.72 });
      line('vs ' + raceName(f.enemy), cy - 5, 20, { weight: 900, role: 'head' });
      const lw = line(levelName(f.level), cy + 22, 13, { maxW: 66 });
      D.pill(ctx, th, TEXT.x + lw + 7, cy + 22, STATUS[L.status].word, { size: 11, colourKey: STATUS[L.status].colour, align: 'left' });
      // right: the Fight button, or the locked plate
      if (L.fight) {
        const held = s.press && s.press.id === 'fight' && !s.press.drag;
        const pressed = held ? 1 : s.tap === null ? 0 : U.pressK(s.t, s.tap, 0.15);
        if (K && isFn(K.button)) K.button(ctx, th, L.fight, 'Fight', { colour: 'gold', centre: true, pulse: true, t: s.t, pressed });
        else U.button(ctx, th, { rect: L.fight, label: 'Fight', colour: 'you', size: 'mid', pulse: true, pressed }, s.t);
      } else {
        const r = L.lock, x = r.x + r.w / 2;
        TWC.shape.rrect(ctx, th, r.x, r.y - 4, r.w, r.h + 8, 12, 'panelDark', { stroke: 'ink', lw: 0.8 });
        D.icon(ctx, th, 'lock', x, r.y + 11, 9);
        D.text(ctx, th, 'Beat fight ' + (L.n - 1), x, r.y + 33, { size: 12.5, weight: 900, colourKey: 'ink', maxW: r.w - 12, glow: false });
        D.text(ctx, th, 'first', x, r.y + 48, { size: 12.5, weight: 900, colourKey: 'ink', maxW: r.w - 12, glow: false });
      }
    }

    return {
      id: 'slots-gauntlet', title: 'Gauntlet', length: 0,
      // s { t (screen seconds), n (the selected fight), top (the scroll), v (the land's speed, units a second), was (top at the last
      // step of a drag), pan (the scroll a selected stop asked for, or null), press { id, x, y, last, drag } | null, tap (when Fight
      // was tapped, or null) }
      create() {
        const P = packsApi();
        if (P && isFn(P.prepare)) for (const id of ENEMIES) { try { P.prepare(id); } catch (e) { log('prepare', e); } }
        const top = topOf(road.STOPS[first - 1].y - ENTRY_Y);
        return { t: 0, n: first, top, v: 0, was: top, pan: null, press: null, tap: null };
      },
      step(s, dt) {
        if (!s) return;
        dt = clamp(dt, 0, 0.25);
        s.t += dt;
        if (s.press) { if (s.press.drag) track(s, dt); return; }
        if (s.pan !== null) {
          s.top = topOf(s.top + (s.pan - s.top) * (1 - Math.exp(-PAN.rate * dt)));
          if (Math.abs(s.pan - s.top) <= PAN.done) { s.top = s.pan; s.pan = null; }
          return;
        }
        if (s.v === 0) return;
        const k = Math.exp(-GLIDE.slow * dt), want = s.top + (s.v * (1 - k)) / GLIDE.slow;
        s.top = topOf(want);
        s.v = s.top !== want || Math.abs(s.v * k) < GLIDE.min ? 0 : s.v * k;
      },
      draw(ctx, s, th) {
        th = U.theme(th);
        const L = layout(s);
        ctx.save();
        road.draw(ctx, th, { top: s.top, height: H, t: s.t, state: statusOf });
        drawStops(ctx, th, s);
        drawPill(ctx, th, L.pill);
        drawCard(ctx, th, s, L);
        ctx.restore();
      },
      onPointer(s, type, x, y) {
        if (!s || TWC.capture === true) return;
        x = num(x, -1); y = num(y, -1);
        if (type === 'down') {
          s.v = 0; s.pan = null; s.was = s.top;
          s.press = { id: under(layout(s), x, y), x, y, last: y, drag: false };
          return;
        }
        const p = s.press;
        if (!p) return;
        if (type === 'move') {
          if (!p.drag && Math.hypot(x - p.x, y - p.y) > DRAG_AT) p.drag = true;
          if (p.drag) { s.top = topOf(s.top - (y - p.last)); p.last = y; }
          return;
        }
        if (type !== 'up') return;
        s.press = null;
        if (p.drag) {
          // the last moves may not have seen a step yet: they count as one frame of it
          if (s.top !== s.was) track(s, 1 / 60);
          s.v = Math.abs(s.v) < GLIDE.min ? 0 : clamp(s.v, -GLIDE.max, GLIDE.max);
          return;
        }
        const id = under(layout(s), x, y);
        if (!id || id !== p.id) return;
        if (id === 'fight') {
          s.tap = s.t;
          sound();
          try { start(s.n); } catch (e) { log('start', e); }
        } else if (id.indexOf('stop') === 0) {
          sound();
          select(s, Number(id.slice(4)));
        }
      },
      targets(s) {
        const L = layout(s), out = [];
        if (L.fight) out.push({ id: 'fight', label: 'Fight', rect: Object.assign({}, L.fight) });
        for (const p of L.stops) out.push({ id: p.id, label: p.label, rect: Object.assign({}, p.rect) });
        return out;
      },
      layout,
    };
  }

  TWC.slotsGauntlet = { fights: FIGHTS, resultButtons, read };
  TWC.slotsScreens.gauntlet = {
    title: 'Gauntlet', back: 'menu',
    corner: (app) => ({ id: 'back', icon: 'back', onTap: () => app.back() }),
    make,
  };
})(globalThis);
