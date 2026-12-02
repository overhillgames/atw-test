/* Tower slots (concept sheet 7): slots-packs.js, the packs, the looks and the drawing helpers (TWC.slotsPacks). Plan
   .plans/ltw-slots-run-2-packs.md, step 2. Checked by tools/check-looks.mjs.
   A classic script, loaded after slots-view.js and pack-page.js. Loading it defines TWC.slotsPacks and does nothing else: no canvas,
   no image, no timer, no storage. It touches no window or document until a function is called, so it loads in a bare node:vm context.

   WORDS. A pack is three pictures and a few facts about them. A look is a pack made ready to draw. Each player wears one look.

   TWC.slotsPacks = {
     PACKS            frozen, in picker order: { id 'toy', name 'Toybox', theme 'toy', made 'code' }, { id 'neon', name 'Neon', theme
                      'glow', made 'code' }. The first is the default.
     ART              'sheet' (default) or 'code'. 'code' makes every figure helper (unit, guard, gate, tower, dart) return false, so the
                      view draws every figure with the engine in the look's theme. ring, ground and icon do not read it.
     TURN             the top player's rule per figure (a fresh copy on every read), TWC.packPage.layout().turn: { grunt, brute, giant,
                      guard, gate, tower: 'none', charger: 'flip', dart: 'aim' }. A pack with topDown: true makes every 'none' a 'flip'.
     lastError        null, or the plain reason the last add() was refused.
     list()           [{ id, name, made: 'code' | 'files' }]: PACKS, then the packs added from files, a fresh copy.
     add(record)      { id, name?, theme?: 'toy', sheet, background?, icon?, topDown?: false }. sheet, background and icon are an address,
                      a data address, or an image or canvas. Returns the id, or null with the reason in lastError (no record, a bad id,
                      an id of PACKS, no sheet). Adding the same id again replaces that pack and drops its look.
     remove(id)       removes a pack made from files (true), else false.
     other(id)        the id after id in list(), wrapping (an unknown id counts as the first pack): the Rival's pack when you wear id.
     prepare(id, done) makes the look if it is not made and returns it (null for an unknown id). A code pack is drawn at once through
                      TWC.packPage.draw(ctx, part, { filled: true, theme }) into TWC.makeCanvas canvases; a file pack when its pictures
                      have loaded. done(look) is optional and is called once, when the look is ready or has failed.
     get(id)          the look, or null (unknown id, or not prepared yet):
                      { id, name, th, made, ready, failed, sheet, background, icon, cells, colours, topDown }
                        th         the engine theme the look draws everything else in (and the engine figures when not ready)
                        ready      true once its sheet is drawn or loaded and checked; failed: null or a plain reason
                        sheet, background, icon   canvases or images, or null
                        cells      the layout's cells by name, scaled to the sheet's real size (x, y, w, h, feet, centre, hand, pivot)
                        colours    for a file pack whose colour squares could be read: { you, youLight, youDark, lane1, bg } as laid
                                   over a copy of its base theme; null for a code pack (its theme is used untouched) and when the
                                   browser refuses the read (the base theme is used as it is)
     wear(you, them)  sets who wears what (an unknown id reads as the first pack; them left out: other(you)), prepares both, returns
                      worn().
     worn()           null until wear() and after clear(); else { you: look, them: look, same: you.id === them.id }.
     clear()          nobody wears anything: the view draws as it did before this run.
     UIS              frozen, in picker order: { id 'clean', name 'Clean' }, { id 'deck', name 'Deck' }, { id 'plain', name 'Plain' }. The
                      first is the default wherever "the first UI" is used.
     uiList()         [{ id, name }]: UIS, a fresh copy.
     setUi(id)        an id of UIS puts that UI style in force and returns the id; anything else (null, undefined, 'look', an unknown
                      id) puts none in force and returns null. wear() and clear() never touch it.
     ui()             null (the default: the UI follows the look you wear), or { id, name, th } for the style in force: th is an
                      engine theme object made once, on first use, from TWC.themes (id and name 'ui-<id>', label the display name,
                      every field the engine's theme comment lists); null when the engine's themes are missing.
                      THE SKIN. 'clean' and 'deck' are the designed styles: lw 2.4, r 10, and th.skin, a frozen object
                      { tray, well, plate, cardShadow, sheet } with all five true (the dock and the view draw a designed shape where
                      a flag is set). They carry five more colour keys in th.c: tray, trayEdge, trayInk, well, plate; Deck differs
                      from Clean in tray, trayEdge, trayInk and well only. 'plain' is the toy theme drained of colour, as it was played, and has
                      no skin. A theme with no skin is drawn as before.
     draw            the helpers below.
   }
   A sheet of another size with the same shape (3072 x 4096, say) is accepted and its cells are scaled; any other shape fails with
   "This picture is W x H. A sheet is 1536 x 2048." A background that is not 9:16 and an icon that is not square are left out (that
   look draws the engine's field, and has no icon).

   THE HELPERS. Each draws in logical 360 x 640 units into the context it is given and never touches TWC.slotsView state. Each
   figure helper returns false and draws nothing when ART is 'code' or the look has no ready sheet, so the caller draws the engine's
   version; true when it drew. Positions are the ones the view passes to the engine today, converted as said per helper.
     unit(ctx, look, kind, x, feetY, o)   kind 'grunt' | 'brute' | 'giant' | 'charger'. feetY is the unit's feet: the view's r.sf
                      (the engine was given y = feetY - BODY x scale). o { top, scale 1, phase 0, attack 0..1, hit 0..1, hp (a fraction
                      or undefined), alpha 1, th (the theme of the attack's swoosh and ground crack, the hit flash and the health
                      bar; default the look's; the ground shadow always follows the look's theme), shadow true }.
                      Walk and run frames follow the engine's stride sin(phase x freq), freq 8 (Grunt), 5 (Brute, Giant), 14 (Charger):
                      above 0.5 is frame 1, below -0.5 frame 3, else frame 2. An attack (not the Charger) is the pose cell lunged
                      5 x scale toward the facing by sin(pi k), the weapon cell turned about its pivot at the pose's hand point on the
                      engine's angle (sweep fa - 1.15 fy + 2.3 fy k; slam fa + fy (0.25 - 2.3 up) x -1), the Grunt's swoosh and the
                      Brute's and Giant's ground crack. The hit flash is the engine's white circle on the body centre; the health
                      bar is TWC.draw.miniBar at the engine's place (topY - 8) and width (max(16, unit size x 0.9)), both times scale.
     guard(ctx, look, x, feetY, o)        feetY: the guard's feet (the view's f.sf). o { top, scale 1, phase 0, alpha 1, jab 0 (px
                      toward its facing), shadow true }. Stand 1, 2, 3, 2 from his bob |sin(phase x 8)|: under 1/3 stand 1, over 2/3
                      stand 3, else stand 2 (the bob is in the frames, so do not take it off y). To jab toward a target instead, add
                      the jab to x and feetY and leave o.jab 0.
     gate(ctx, look, x, y, stage, o)      x, y: the wall's centre, the x, y given to TWC.draw.gate. stage 0 whole, 1 under 75%, 2 under
                      50%, 3 under 25%, 4 destroyed. o { top, scale 1 (about x, y), alpha 1, shadow true }. The wall is the engine
                      gate's 150 wide. It stands in for the engine's part 'back' and its damage stage; part 'front' (the HP bar) is
                      still the view's.
     tower(ctx, look, x, baseY, o)        x, baseY: the base point given to TWC.draw.tower. o { top, scale 1, recoil 0, pop 0, stage
                      1 (only sizes the pop ring), alpha 1, th, shadow true }. recoil under 0.25 idle, over 0.75 firing 1, else firing
                      2; pop squashes about the base point and rings as the engine's pop.
     dart(ctx, look, x, y, angle, scale)  x, y: the tip, as TWC.draw.shot 'bolt' takes it; angle: the way it flies (canvas radians;
                      atan2(y - y0, x - x0)); scale 1.
     ground(ctx, look, rect, o)           the look's background picture over rect (default the 360 x 640 box), clipped to o.clip
                      { x, y, w, h } when given; returns true. With no background picture it draws TWC.draw.field in look.th (no look:
                      the toy theme) with the view's lane from o.top to o.bottom (default rect's top and bottom) and returns false:
                      the one helper that draws when it returns false, so the caller never draws a second field.
     ring(ctx, th, x, feetY, halfW, sideKey, alpha)   an oval under the feet, halfW wide each side and a third as tall, in th's
                      side colour ('you' or 'foe', or 0 and 1): filled at 0.35 and edged at 0.95 (flat themes: edged at 0.95 with a
                      glow, filled at 0.18). Returns true.
     icon(ctx, look, x, y, size)          the look's icon picture with its top left at x, y, size px square (default 96).
   The top player's figures: o.top and TURN[figure] 'flip' (or topDown) flip the picture about the figure's body centre (the gate
   about its wall centre, the tower about its middle); 'none' draws it as it is, and its attack lunges and swings down the field.

   NUMBERS RESTATED HERE (private in pack-page.js or engine.js; tools/check-looks.mjs proves each against the drawing calls the pack
   page makes for its own sheet, or against the engine):
     FIG       each figure's drawing scale on the sheet and the Grunt's 19 px shift right: pack-page.js FIG, lines 128 to 137; the dart's
               tip 62 px below its cell's top is FIG.dart.feet there
     BODY      body centre above the feet, x scale: pack-page.js line 139 (slots-view.js BODY too)
     FREQ      the engine's stride frequencies: pack-page.js WALK_FREQ, line 140; the guard's bob, 8: line 142
     GATE_H    the gate wall's height (its centre is GATE_H / 2 x scale above the feet line): pack-page.js line 145
     LUNGE     5 x scale: pack-page.js line 158 (engine.js unit, line 1526)
     the weapon angle: pack-page.js weaponAngle, lines 667 to 672, for both facings as engine.js attackFx, lines 1445 to 1462
     the swoosh and the crack: engine.js attackFx, lines 1446 to 1478
     SHADOW_W, TOP_Y: the engine unit's ground shadow widths and the top of its body at rest, engine.js lines 1529 to 1581
     TOWER_TALL: engine.js line 1197; the tower's 8 px lift on wheels and its pop: engine.js lines 1359 to 1392
     the gate's ground shadow: engine.js line 1104
*/
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2;

  /* ------------------------------------------------------------------ sizes and restated numbers */
  const CELL = 256, SHEET = { w: 1536, h: 2048 }, BG = { w: 1080, h: 1920 };
  const FIG = {
    grunt: { s: 6.5, dx: 19 }, brute: { s: 4.3 }, giant: { s: 4.3 }, charger: { s: 5.5 }, guard: { s: 4.8 },
    gate: { s: 2.85 }, tower: { s: 2.7 }, dart: { s: 4.4, tip: 62 },
  };
  const BODY = { grunt: 11, brute: 15, giant: 15, charger: 9, guard: 11 };
  const FREQ = { grunt: 8, brute: 5, giant: 5, charger: 14 };
  const GUARD_BOB_FREQ = 8;
  const GATE_H = 40;
  const LUNGE = 5;
  // The engine kind each figure is drawn as, and that kind's shadow width and the top of its body at rest (from the body centre).
  const EKIND = { grunt: 'grunt', brute: 'brute', giant: 'brute', charger: 'runner' };
  const SHADOW_W = { grunt: 24, brute: 36, runner: 16 };
  const TOP_Y = { grunt: -11, brute: -22, runner: -13, runnerTop: -9 };
  const UNIT_W = { grunt: 20, brute: 30, runner: 16 };      // a fallback; TWC.unitSize is read when the engine is there
  const TOWER_TALL = [0, 46, 52, 58];
  const TOWER_WHEELS = 8;
  const GATE_NAMES = ['gate_whole', 'gate_75', 'gate_50', 'gate_25', 'gate_broken'];
  const TURN_FALLBACK = { grunt: 'none', brute: 'none', giant: 'none', guard: 'none', gate: 'none', tower: 'none', charger: 'flip', dart: 'aim' };
  const ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/i;

  const PACKS = Object.freeze([
    Object.freeze({ id: 'toy', name: 'Toybox', theme: 'toy', made: 'code' }),
    Object.freeze({ id: 'neon', name: 'Neon', theme: 'glow', made: 'code' }),
  ]);

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function pos(v, d) { const n = num(v, d); return n > 0 ? n : d; }
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function obj(o) { return o && typeof o === 'object' ? o : {}; }
  function isTheme(th) { return !!th && typeof th === 'object' && !!th.c && typeof th.c === 'object'; }
  function toy() { return TWC.themes && TWC.themes.toy ? TWC.themes.toy : null; }
  function themeOf(id) { return TWC.themes && isTheme(TWC.themes[id]) ? TWC.themes[id] : toy(); }
  function colour(th, key, d) { const v = th && th.c && th.c[key]; return typeof v === 'string' ? v : d; }
  function rgba(c, a) {
    if (typeof TWC.rgba === 'function') return TWC.rgba(c, a);
    const m = /^#([0-9a-f]{6})$/i.exec(String(c));
    if (!m) return c;
    const n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.round(c01(a) * 1000) / 1000 + ')';
  }
  function hex2(n) { const s = Math.max(0, Math.min(255, Math.round(n))).toString(16); return s.length < 2 ? '0' + s : s; }
  function sizeOf(img) {
    if (!img || typeof img !== 'object') return { w: 0, h: 0 };
    return { w: num(img.naturalWidth, 0) || num(img.width, 0), h: num(img.naturalHeight, 0) || num(img.height, 0) };
  }
  function loaded(img) { const s = sizeOf(img); return img.complete !== false && s.w > 0 && s.h > 0; }

  /* ------------------------------------------------------------------ the packs */
  const FILES = [];          // packs added from files, in the order added: { id, name, theme, made: 'files', src, topDown }
  const LOOKS = new Map();   // id -> look
  let WORN = null;           // { you, them } ids while somebody wears something

  function packOf(id) { return PACKS.find((p) => p.id === id) || FILES.find((p) => p.id === id) || null; }
  function list() { return PACKS.concat(FILES).map((p) => ({ id: p.id, name: p.name, made: p.made })); }
  function known(id) { return typeof id === 'string' && !!packOf(id); }
  function resolve(id) { return known(id) ? id : PACKS[0].id; }

  function refuse(why) { API.lastError = why; return null; }
  function add(record) {
    if (!record || typeof record !== 'object') return refuse('A pack is a record: { id, name, sheet }.');
    const id = record.id;
    if (typeof id !== 'string' || !ID_RE.test(id)) return refuse('A pack id is 1 to 32 letters, digits, - or _, starting with a letter or a digit.');
    if (PACKS.some((p) => p.id === id)) return refuse('"' + id + '" is a pack made in code. Choose another id.');
    const pic = (v) => (typeof v === 'string' && v.length > 0) || (!!v && typeof v === 'object');
    if (!pic(record.sheet)) return refuse('A pack needs a sheet.');
    const theme = typeof record.theme === 'string' && TWC.themes && isTheme(TWC.themes[record.theme]) ? record.theme : 'toy';
    const pack = {
      id, name: typeof record.name === 'string' && record.name.trim() ? record.name.trim() : id, theme, made: 'files',
      src: { sheet: record.sheet, background: pic(record.background) ? record.background : null, icon: pic(record.icon) ? record.icon : null },
      topDown: record.topDown === true,
    };
    const i = FILES.findIndex((p) => p.id === id);
    if (i >= 0) FILES[i] = pack; else FILES.push(pack);
    LOOKS.delete(id);
    API.lastError = null;
    return id;
  }
  function remove(id) {
    const i = FILES.findIndex((p) => p.id === id);
    if (i < 0) return false;
    FILES.splice(i, 1);
    LOOKS.delete(id);
    return true;
  }
  function other(id) {
    const L = list();
    let i = L.findIndex((p) => p.id === id);
    if (i < 0) i = 0;
    return L[(i + 1) % L.length].id;
  }
  // The turn table, read once from the pack page's layout (layout() builds every cell, too much for every figure of every frame);
  // the plan's table while the pack page is not loaded.
  let TURN_READ = null;
  function turnBase() {
    if (!TURN_READ) {
      const P = TWC.packPage;
      if (P && typeof P.layout === 'function') {
        try { const t = P.layout().turn; if (t && typeof t === 'object') TURN_READ = Object.freeze(Object.assign({}, t)); } catch (e) { /* fall back */ }
      }
    }
    return TURN_READ || TURN_FALLBACK;
  }
  function turnTable() { return Object.assign({}, turnBase()); }

  /* ------------------------------------------------------------------ the looks */
  // The layout's cells by name, every sheet measure times k.
  function cellsAt(k) {
    const P = TWC.packPage;
    if (!P || typeof P.layout !== 'function') return null;
    const out = {};
    const pt = (p) => (p ? { x: p.x * k, y: p.y * k } : null);
    for (const c of P.layout().cells) {
      out[c.name] = Object.assign({}, c, {
        x: c.x * k, y: c.y * k, w: c.w * k, h: c.h * k, feet: c.feet == null ? null : c.feet * k,
        centre: pt(c.centre), hand: pt(c.hand), pivot: pt(c.pivot), colour: c.colour ? Object.assign({}, c.colour) : null,
      });
    }
    return out;
  }
  function settle(look) {
    const w = look._wait || [];
    look._wait = [];
    for (const fn of w) fn(look);
  }
  function fail(look, why) { look.ready = false; look.failed = why; settle(look); return look; }
  function newLook(pack) {
    const look = {
      id: pack.id, name: pack.name, th: themeOf(pack.theme), made: pack.made, ready: false, failed: null,
      sheet: null, background: null, icon: null, cells: null, colours: null, topDown: pack.topDown === true,
    };
    Object.defineProperty(look, '_wait', { value: [], writable: true, enumerable: false });
    return look;
  }

  function prepare(id, done) {
    const pack = typeof id === 'string' ? packOf(id) : null;
    if (!pack) return null;
    let look = LOOKS.get(id);
    if (look) {
      if (typeof done === 'function') { if (look.ready || look.failed) done(look); else look._wait.push(done); }
      return look;
    }
    look = newLook(pack);
    LOOKS.set(id, look);
    if (typeof done === 'function') look._wait.push(done);
    if (pack.made === 'code') makeCode(look);
    else makeFiles(look, pack);
    return look;
  }

  // A code pack: its sheet, background and icon drawn by the pack page's own drawing code in the pack's theme.
  function makeCode(look) {
    const P = TWC.packPage;
    if (!P || typeof P.draw !== 'function') return fail(look, 'The pack page script is not loaded.');
    if (!isTheme(look.th)) return fail(look, 'The engine\'s themes are not loaded.');
    const mk = (w, h) => {
      let cv = null;
      try { cv = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(w, h) : null; } catch (e) { cv = null; }
      const ctx = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
      return ctx ? { cv, ctx } : null;
    };
    const sheet = mk(SHEET.w, SHEET.h);
    if (!sheet) return fail(look, 'No canvas could be made here.');
    const bg = mk(BG.w, BG.h), icon = mk(CELL, CELL);
    try {
      P.draw(sheet.ctx, 'sheet', { filled: true, theme: look.th });
      if (bg) P.draw(bg.ctx, 'background', { guides: false, theme: look.th });
      if (icon) P.draw(icon.ctx, 'icon', { theme: look.th });
    } catch (e) { return fail(look, 'The pack could not be drawn: ' + (e && e.message ? e.message : String(e))); }
    const cells = cellsAt(1);
    if (!cells) return fail(look, 'The pack page script is not loaded.');
    look.sheet = sheet.cv; look.background = bg ? bg.cv : null; look.icon = icon ? icon.cv : null; look.cells = cells;
    look.ready = true;
    settle(look);
    return look;
  }

  // A picture from an address, a data address, or an image or canvas; cb(img or null) once, when it has loaded or failed.
  function makeImage() {
    try {
      if (typeof g.Image === 'function') return new g.Image();
      if (g.document && typeof g.document.createElement === 'function') return g.document.createElement('img');
    } catch (e) { /* no images here */ }
    return null;
  }
  function picture(src, cb) {
    let over = false;
    const once = (img) => { if (!over) { over = true; cb(img); } };
    const listen = (img) => {
      const ok = () => once(loaded(img) ? img : null), bad = () => once(null);
      if (typeof img.addEventListener === 'function') { img.addEventListener('load', ok); img.addEventListener('error', bad); }
      else { img.onload = ok; img.onerror = bad; }
    };
    if (typeof src === 'string') {
      const img = makeImage();
      if (!img) { once(null); return; }
      listen(img);
      try { img.src = src; } catch (e) { once(null); }
      return;
    }
    if (src && typeof src === 'object') {
      if (loaded(src)) { once(src); return; }
      if (typeof src.addEventListener === 'function' || 'onload' in src) { listen(src); return; }
    }
    once(null);
  }
  function makeFiles(look, pack) {
    const parts = ['sheet', 'background', 'icon'].filter((p) => pack.src[p] != null);
    const got = {};
    let left = parts.length;
    parts.forEach((p) => picture(pack.src[p], (img) => { got[p] = img; left--; if (left === 0) finishFiles(look, got); }));
  }
  function finishFiles(look, got) {
    const sheet = got.sheet;
    if (!sheet) return fail(look, 'The sheet could not be loaded.');
    const s = sizeOf(sheet);
    if (s.w * SHEET.h !== s.h * SHEET.w) return fail(look, 'This picture is ' + s.w + ' x ' + s.h + '. A sheet is ' + SHEET.w + ' x ' + SHEET.h + '.');
    const cells = cellsAt(s.w / SHEET.w);
    if (!cells) return fail(look, 'The pack page script is not loaded.');
    const b = sizeOf(got.background), ic = sizeOf(got.icon);
    look.sheet = sheet;
    look.background = got.background && b.w * BG.h === b.h * BG.w ? got.background : null;
    look.icon = got.icon && ic.w === ic.h ? got.icon : null;
    look.cells = cells;
    const read = readColours(sheet, cells);
    if (read && isTheme(look.th)) {
      look.colours = read;
      look.th = Object.assign({}, look.th, { c: Object.assign({}, look.th.c, read) });
    }
    look.ready = true;
    settle(look);
    return look;
  }
  // The five colour squares, one pixel at each square's centre, through a 1 x 1 canvas; null when there is no canvas or the browser
  // refuses the read (a picture from a plain file address taints the canvas).
  function readColours(img, cells) {
    let cv = null;
    try { cv = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(1, 1) : null; } catch (e) { cv = null; }
    const c = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
    if (!c || typeof c.getImageData !== 'function' || typeof c.drawImage !== 'function') return null;
    try {
      const out = {};
      let n = 0;
      for (const name of Object.keys(cells)) {
        const cell = cells[name];
        if (cell.kind !== 'colour' || !cell.colour || typeof cell.colour.key !== 'string') continue;
        const px = Math.floor(cell.x + cell.w / 2), py = Math.floor(cell.y + cell.h / 2);
        if (typeof c.clearRect === 'function') c.clearRect(0, 0, 1, 1);
        c.drawImage(img, px, py, 1, 1, 0, 0, 1, 1);
        const d = c.getImageData(0, 0, 1, 1).data;
        out[cell.colour.key] = '#' + hex2(d[0]) + hex2(d[1]) + hex2(d[2]);
        n++;
      }
      return n ? out : null;
    } catch (e) { return null; }
  }

  function get(id) { return typeof id === 'string' && packOf(id) ? LOOKS.get(id) || null : null; }
  function wear(you, them) {
    const a = resolve(you), b = them === undefined || them === null ? other(a) : resolve(them);
    WORN = { you: a, them: b };
    prepare(a); prepare(b);
    return worn();
  }
  function worn() {
    if (!WORN) return null;
    const a = resolve(WORN.you), b = resolve(WORN.them);
    const you = get(a) || prepare(a), them = get(b) || prepare(b);
    return { you, them, same: you.id === them.id };
  }
  function clear() { WORN = null; }

  /* ------------------------------------------------------------------ the UI styles */
  // A UI style is one more engine theme object, made here from TWC.themes (the engine is never edited): the base's fields, the
  // style's flags, and the colours laid over a copy of the toy colour table. Plain is the toy theme drained of colour, as it was
  // played. Clean and Deck are the designed styles (2026-12-02, plan .plans/ltw-slots-plain-design.md): Plain's colours with a
  // lighter line and the extra keys, plus a frozen skin that the dock and the view read; Deck is Clean with a dark tray. The colours
  // are laid in this order: the toy table, Plain's, the style's own (Deck: Clean's too, then its own).
  const UIS = Object.freeze([
    Object.freeze({ id: 'clean', name: 'Clean' }),
    Object.freeze({ id: 'deck', name: 'Deck' }),
    Object.freeze({ id: 'plain', name: 'Plain' }),
  ]);
  const UI_BASE = { clean: 'toy', deck: 'toy', plain: 'toy' };          // the theme whose top-level fields are copied
  const UI_FROM = { clean: 'toy', deck: 'toy', plain: 'toy' };          // the theme whose colour table the colours are laid over
  const UI_CHAIN = { clean: ['plain', 'clean'], deck: ['plain', 'clean', 'deck'], plain: ['plain'] };   // the tables, in the order they are laid
  const UI_FLAGS = {
    clean: { lw: 2.4, r: 10 },
    deck: { lw: 2.4, r: 10 },
    plain: {},
  };
  const UI_SKIN = { clean: true, deck: true };                          // the styles that carry a skin (plain has none)
  const UI_COLOURS = {
    plain: {
      bg: '#b9bec6', bg2: '#c4c9d0', tuft: '#9aa1ab',
      lane1: '#e6e8ec', lane2: '#dfe2e7', lane3: '#e3e1ea', laneEdge1: '#a9afb8', laneEdge2: '#a7b0ba', laneEdge3: '#aaa6bb',
      ink: '#262a33', text: '#262a33', dark: '#1a1d24', track: '#3a3f4a',
      wood: '#8d949e', woodDark: '#5d636c', stone: '#d9dce1', stoneDark: '#9da3ac', bone: '#eceef1',
      smoke: '#eef0f2', dirt: '#9aa1ab', panel: '#f4f5f7', panelDark: '#d5d9df', cardArt: '#e3e6ea',
      shade: 'rgba(20,24,32,0.2)',
    },
    clean: {
      ink: '#2b303b', text: '#2b303b', panel: '#ffffff', panelDark: '#cdd2d9', cardArt: '#e9ecf0',
      shade: 'rgba(20,24,32,0.18)',
      tray: '#e3e6eb', trayEdge: '#aeb4be', trayInk: '#2b303b', well: '#d2d7de', plate: '#3a404c',
    },
    deck: {
      tray: '#2f3440', trayEdge: '#191c23', trayInk: '#f1f3f6', well: '#252932',
    },
  };
  const UI_MADE = {};        // id -> the theme, made on first use
  let UI_ID = null;          // the id in force, or null: the UI follows the look you wear

  function uiList() { return UIS.map((u) => ({ id: u.id, name: u.name })); }
  function uiTheme(id) {
    if (UI_MADE[id]) return UI_MADE[id];
    const all = TWC.themes, base = all && all[UI_BASE[id]], from = all && all[UI_FROM[id]];
    if (!isTheme(base) || !isTheme(from)) return null;
    const label = UIS.find((u) => u.id === id).name;
    const c = Object.assign({}, from.c);
    for (const t of UI_CHAIN[id]) Object.assign(c, UI_COLOURS[t]);
    const th = Object.assign({}, base, UI_FLAGS[id], { id: 'ui-' + id, name: 'ui-' + id, label, c });
    if (UI_SKIN[id]) th.skin = Object.freeze({ tray: true, well: true, plate: true, cardShadow: true, sheet: true });
    UI_MADE[id] = th;
    return UI_MADE[id];
  }
  function setUi(id) {
    UI_ID = typeof id === 'string' && UIS.some((u) => u.id === id) ? id : null;
    return UI_ID;
  }
  function ui() {
    if (!UI_ID) return null;
    const th = uiTheme(UI_ID);
    return th ? { id: UI_ID, name: UIS.find((u) => u.id === UI_ID).name, th } : null;
  }

  /* ------------------------------------------------------------------ drawing */
  function hasSheet(look) { return !!look && look.ready === true && !!look.sheet && !!look.cells; }
  function sheetK(look) { return sizeOf(look.sheet).w / SHEET.w; }
  function figureTurn(look, fig) {
    const t = turnBase()[fig] || 'none';
    return t === 'none' && look && look.topDown ? 'flip' : t;
  }
  // Copy one cell with the sheet point (ax, ay) on the current origin, one sheet pixel to one unit.
  function blit(ctx, img, c, ax, ay) {
    try { ctx.drawImage(img, c.x, c.y, c.w, c.h, c.x - ax, c.y - ay, c.w, c.h); } catch (e) { /* not drawable */ }
  }
  function flipAbout(ctx, x, y) { ctx.translate(x, y); ctx.scale(1, -1); ctx.translate(-x, -y); }
  function shadow(ctx, th, x, y, sc, off, w) {
    const D = TWC.draw;
    if (!D || typeof D.shadow !== 'function' || !isTheme(th)) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); D.shadow(ctx, th, 0, off, w); ctx.restore();
  }
  function frameOf(fig, phase) {
    const s = Math.sin(num(phase, 0) * FREQ[fig]);
    return s > 0.5 ? 1 : s < -0.5 ? 3 : 2;
  }
  function guardFrame(phase) {
    const b = Math.abs(Math.sin(num(phase, 0) * GUARD_BOB_FREQ));
    return b < 1 / 3 ? 1 : b > 2 / 3 ? 3 : 2;
  }
  // The engine's weapon angle for facing fy (-1 up, your side; +1 down, the top player's).
  function weaponAngle(swing, k, fy) {
    const fa = fy > 0 ? PI / 2 : -PI / 2;
    if (swing === 'sweep') return fa - 1.15 * fy + 2.3 * fy * k;
    const up = k < 0.5 ? 1 - (1 - k / 0.5) * (1 - k / 0.5) : 1 - ((k - 0.5) / 0.5) * ((k - 0.5) / 0.5);
    return fa + fy * (0.25 - 2.3 * up) * -1;
  }
  // The Grunt's swoosh about the body centre bx, by (u: one engine unit), as engine.js attackFx draws it.
  function swoosh(ctx, th, bx, by, u, k, fy) {
    const flash = Math.sin(PI * k);
    if (flash <= 0.02 || !isTheme(th)) return;
    const fa = fy > 0 ? PI / 2 : -PI / 2, a0 = fa - 1.15 * fy, a = a0 + 2.3 * fy * k, white = colour(th, 'white', '#ffffff');
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha *= c01(flash * 1.6);
    ctx.beginPath(); ctx.moveTo(bx + u + Math.cos(a0) * 17 * u, by + Math.sin(a0) * 17 * u); ctx.arc(bx + u, by, 17 * u, a0, a, fy < 0);
    ctx.strokeStyle = rgba(white, th.flat ? 0.8 : 0.9); ctx.lineWidth = (4 * flash + 1) * u;
    if (th.flat && th.glow) { ctx.shadowColor = white; ctx.shadowBlur = th.glow * 0.6; }
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (!th.flat) {
      ctx.beginPath(); ctx.moveTo(bx + u + Math.cos(a0) * 20 * u, by + Math.sin(a0) * 20 * u); ctx.arc(bx + u, by, 20 * u, a0, a, fy < 0);
      ctx.strokeStyle = rgba(colour(th, 'ink', '#2b2238'), 0.5); ctx.lineWidth = 1.2 * u; ctx.stroke();
    }
    ctx.restore();
  }
  // The Brute's and Giant's ground crack and dust ring in the second half of the slam, as engine.js attackFx draws it.
  function crack(ctx, th, bx, by, u, k, fy) {
    if (k <= 0.5 || !isTheme(th)) return;
    const gk = c01((k - 0.5) / 0.5), cy = by + fy * 22 * u;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha *= 1 - gk * 0.8;
    ctx.beginPath();
    ctx.moveTo(bx + 4 * u, cy); ctx.lineTo(bx + 9 * u, cy + fy * 3 * u); ctx.lineTo(bx + 7 * u, cy + fy * 7 * u);
    ctx.moveTo(bx + 12 * u, cy); ctx.lineTo(bx + 17 * u, cy - fy * 2 * u); ctx.lineTo(bx + 22 * u, cy + fy * 2 * u);
    ctx.strokeStyle = th.flat ? rgba(colour(th, 'dirt', '#b98a55'), 0.9) : colour(th, 'ink', '#2b2238'); ctx.lineWidth = (th.flat ? 1.5 : 1.8) * u; ctx.stroke();
    const rx = (6 + 12 * gk) * u, ry = (2 + 3 * gk) * u;
    ctx.beginPath(); ctx.moveTo(bx + 12 * u + rx, cy); ctx.ellipse(bx + 12 * u, cy, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = rgba(colour(th, th.flat ? 'dirt' : 'smoke', '#f1ede8'), 0.8); ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.restore();
  }

  function drawUnit(ctx, look, kind, x, feetY, o) {
    if (!ctx || API.ART === 'code' || !hasSheet(look) || !FREQ[kind]) return false;
    o = obj(o);
    const fig = kind, ek = EKIND[fig], C = look.cells;
    const sc = pos(o.scale, 1), top = o.top === true, alpha = c01(num(o.alpha, 1));
    const k = fig === 'charger' ? 0 : c01(num(o.attack, 0));
    const pose = C[fig + '_pose'], weapon = C[fig + '_weapon'];
    const swinging = k > 0 && k < 1 && !!pose && !!weapon && !!pose.hand && !!weapon.pivot;
    const cell = swinging ? pose : C[(fig === 'charger' ? 'charger_run_' : fig + '_walk_') + frameOf(fig, o.phase)];
    if (!cell || cell.feet == null) return false;
    x = num(x, 0); feetY = num(feetY, 0);
    const flip = top && figureTurn(look, fig) === 'flip';
    const fy = top && !flip ? 1 : -1;                     // the facing it is drawn for (inside a flip, as your side)
    const ks = sheetK(look), kk = sc / (FIG[fig].s * ks);
    const ax = cell.x + (CELL / 2 + (FIG[fig].dx || 0)) * ks, ay = cell.feet;
    const bodyY = feetY - BODY[fig] * sc;
    const ly = swinging ? (top ? 1 : -1) * LUNGE * sc * Math.sin(PI * k) : 0;   // the lunge on screen: toward its facing
    const fx = isTheme(o.th) ? o.th : look.th;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (o.shadow !== false) shadow(ctx, look.th, x, bodyY + ly, sc, BODY[fig], SHADOW_W[ek]);
    ctx.save();
    ctx.translate(0, ly);
    if (flip) flipAbout(ctx, x, bodyY);
    ctx.save(); ctx.translate(x, feetY); ctx.scale(kk, kk); blit(ctx, look.sheet, cell, ax, ay); ctx.restore();
    if (swinging) {
      if (weapon.swing === 'sweep') swoosh(ctx, fx, x, bodyY, sc, k, fy);
      ctx.save();
      ctx.translate(x, feetY); ctx.scale(kk, kk);
      ctx.translate(pose.hand.x - ax, pose.hand.y - ay); ctx.rotate(weaponAngle(weapon.swing, k, fy) + PI / 2);
      blit(ctx, look.sheet, weapon, weapon.pivot.x, weapon.pivot.y);
      ctx.restore();
      if (weapon.swing === 'slam') crack(ctx, fx, x, bodyY, sc, k, fy);
    }
    ctx.restore();
    // the hit flash and the health bar, unflipped, on the body as the engine puts them
    const hit = c01(num(o.hit, 0)), hp = o.hp;
    const barOn = typeof hp === 'number' && Number.isFinite(hp) && hp < 1;
    if (hit > 0 || barOn) {
      const US = TWC.unitSize && typeof TWC.unitSize === 'object' ? TWC.unitSize : UNIT_W, uw = num(US[ek], UNIT_W[ek]);
      ctx.save();
      ctx.translate(x, bodyY + ly); ctx.scale(sc, sc);
      if (hit > 0) {
        ctx.beginPath(); ctx.moveTo(uw * 0.6, 0); ctx.arc(0, 0, uw * 0.6, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,' + Math.round(hit * 60) / 100 + ')'; ctx.fill();
      }
      if (barOn && TWC.draw && typeof TWC.draw.miniBar === 'function') {
        const topY = ek === 'runner' ? (top ? TOP_Y.runnerTop : TOP_Y.runner) : TOP_Y[ek];
        TWC.draw.miniBar(ctx, fx, 0, topY - 8, Math.max(16, uw * 0.9), hp);
      }
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  function drawGuard(ctx, look, x, feetY, o) {
    if (!ctx || API.ART === 'code' || !hasSheet(look)) return false;
    o = obj(o);
    const cell = look.cells['guard_stand_' + guardFrame(o.phase)];
    if (!cell || cell.feet == null) return false;
    x = num(x, 0); feetY = num(feetY, 0);
    const sc = pos(o.scale, 1), top = o.top === true, alpha = c01(num(o.alpha, 1));
    const flip = top && figureTurn(look, 'guard') === 'flip';
    const jy = (top ? 1 : -1) * num(o.jab, 0), ks = sheetK(look), kk = sc / (FIG.guard.s * ks);
    const bodyY = feetY - BODY.guard * sc;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (o.shadow !== false) shadow(ctx, look.th, x, bodyY + jy, sc, BODY.guard, 28);
    ctx.translate(0, jy);
    if (flip) flipAbout(ctx, x, bodyY);
    ctx.translate(x, feetY); ctx.scale(kk, kk);
    blit(ctx, look.sheet, cell, cell.x + (CELL / 2) * ks, cell.feet);
    ctx.restore();
    return true;
  }

  function drawGate(ctx, look, x, y, stage, o) {
    if (!ctx || API.ART === 'code' || !hasSheet(look)) return false;
    o = obj(o);
    const st = Math.max(0, Math.min(4, Math.round(num(stage, 0))));
    const cell = look.cells[GATE_NAMES[st]];
    if (!cell || cell.feet == null) return false;
    x = num(x, 0); y = num(y, 0);
    const sc = pos(o.scale, 1), top = o.top === true, alpha = c01(num(o.alpha, 1)), th = look.th;
    const flip = top && figureTurn(look, 'gate') === 'flip';
    const ks = sheetK(look), kk = 1 / (FIG.gate.s * ks);
    const ax = cell.x + cell.w / 2, ay = cell.feet - (GATE_H / 2) * FIG.gate.s * ks;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y); ctx.scale(sc, sc);
    // the engine's wall shadow (a non-flat theme only), in the gate's own units
    if (o.shadow !== false && isTheme(th) && !th.flat) {
      ctx.beginPath();
      if (TWC.path && typeof TWC.path.rrect === 'function') TWC.path.rrect(ctx, -71, 15, 150, 10, 5); else ctx.rect(-71, 15, 150, 10);
      ctx.fillStyle = colour(th, 'shade', 'rgba(0,0,0,0)'); ctx.fill();
    }
    if (flip) flipAbout(ctx, 0, 0);
    ctx.scale(kk, kk);
    blit(ctx, look.sheet, cell, ax, ay);
    ctx.restore();
    return true;
  }

  function drawTower(ctx, look, x, baseY, o) {
    if (!ctx || API.ART === 'code' || !hasSheet(look)) return false;
    o = obj(o);
    const rec = c01(num(o.recoil, 0));
    const cell = look.cells[rec < 0.25 ? 'tower_idle' : rec > 0.75 ? 'tower_fire_1' : 'tower_fire_2'];
    if (!cell || cell.feet == null) return false;
    x = num(x, 0); baseY = num(baseY, 0);
    const sc = pos(o.scale, 1), top = o.top === true, alpha = c01(num(o.alpha, 1)), pop = c01(num(o.pop, 0));
    const st = Math.max(1, Math.min(3, Math.round(num(o.stage, 1))));
    const flip = top && figureTurn(look, 'tower') === 'flip';
    const ks = sheetK(look), mid = -(TOWER_WHEELS + TOWER_TALL[1] / 2);
    const fx = isTheme(o.th) ? o.th : look.th;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, baseY); ctx.scale(sc, sc);
    if (o.shadow !== false && TWC.draw && typeof TWC.draw.shadow === 'function' && isTheme(look.th)) TWC.draw.shadow(ctx, look.th, 0, 0, 50);
    const sp = Math.sin(PI * pop);
    ctx.scale(1 + 0.16 * sp, 1 + 0.28 * sp);
    ctx.save();
    if (flip) flipAbout(ctx, 0, mid);
    ctx.scale(1 / (FIG.tower.s * ks), 1 / (FIG.tower.s * ks));
    blit(ctx, look.sheet, cell, cell.x + (CELL / 2) * ks, cell.feet);
    ctx.restore();
    if (pop > 0) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(14 + 26 * pop, -TOWER_WHEELS - TOWER_TALL[st] / 2); ctx.arc(0, -TOWER_WHEELS - TOWER_TALL[st] / 2, 14 + 26 * pop, 0, TAU);
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.round((1 - pop) * 90) / 100 + ')';
      ctx.lineWidth = 4;
      if (isTheme(fx) && fx.flat) { ctx.shadowColor = colour(fx, 'core', '#ffffff'); ctx.shadowBlur = 12; }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  function drawDart(ctx, look, x, y, angle, scale) {
    if (!ctx || API.ART === 'code' || !hasSheet(look)) return false;
    const cell = look.cells.dart;
    if (!cell) return false;
    const ks = sheetK(look), kk = pos(scale, 1) / (FIG.dart.s * ks);
    ctx.save();
    ctx.translate(num(x, 0), num(y, 0)); ctx.rotate(num(angle, -PI / 2) + PI / 2); ctx.scale(kk, kk);
    blit(ctx, look.sheet, cell, cell.x + (CELL / 2) * ks, cell.y + FIG.dart.tip * ks);
    ctx.restore();
    return true;
  }

  function drawGround(ctx, look, rect, o) {
    if (!ctx) return false;
    o = obj(o);
    const r = rect && typeof rect === 'object' ? { x: num(rect.x, 0), y: num(rect.y, 0), w: num(rect.w, 360), h: num(rect.h, 640) } : { x: 0, y: 0, w: 360, h: 640 };
    const clip = o.clip && typeof o.clip === 'object' ? o.clip : null;
    ctx.save();
    if (clip) { ctx.beginPath(); ctx.rect(num(clip.x, 0), num(clip.y, 0), num(clip.w, 0), num(clip.h, 0)); ctx.clip(); }
    const bg = look && look.ready === true ? look.background : null;
    if (bg) {
      const s = sizeOf(bg);
      try { ctx.drawImage(bg, 0, 0, s.w, s.h, r.x, r.y, r.w, r.h); } catch (e) { /* not drawable */ }
      ctx.restore();
      return true;
    }
    const th = look && isTheme(look.th) ? look.th : toy();
    const L = TWC.slotsView && TWC.slotsView.layout && TWC.slotsView.layout.lane;
    const lane = L && Number.isFinite(L.cx) && Number.isFinite(L.w) ? { x: L.cx, w: L.w } : { x: 180, w: 136 };
    if (th && TWC.draw && typeof TWC.draw.field === 'function') {
      TWC.draw.field(ctx, th, { lanes: [lane], top: num(o.top, r.y), bottom: num(o.bottom, r.y + r.h) });
    }
    ctx.restore();
    return false;
  }

  function drawRing(ctx, th, x, feetY, halfW, sideKey, alpha) {
    if (!ctx) return false;
    th = isTheme(th) ? th : toy();
    const key = sideKey === 'foe' || sideKey === 1 ? 'foe' : 'you';
    const c = colour(th, key, key === 'foe' ? '#f2685a' : '#2fa3dc'), a = c01(num(alpha, 1)), hw = Math.max(0, num(halfW, 12));
    x = num(x, 0); feetY = num(feetY, 0);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x + hw, feetY); ctx.ellipse(x, feetY, hw, hw / 3, 0, 0, TAU);
    if (th && th.flat) {
      ctx.fillStyle = rgba(c, 0.18 * a); ctx.fill();
      if (th.glow) { ctx.shadowColor = c; ctx.shadowBlur = 8; }
      ctx.strokeStyle = rgba(c, 0.95 * a); ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.fillStyle = rgba(c, 0.35 * a); ctx.fill();
      ctx.strokeStyle = rgba(c, 0.95 * a); ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  function drawIcon(ctx, look, x, y, size) {
    if (!ctx || !look || look.ready !== true || !look.icon) return false;
    const s = sizeOf(look.icon), n = pos(size, 96);
    try { ctx.drawImage(look.icon, 0, 0, s.w, s.h, num(x, 0), num(y, 0), n, n); } catch (e) { return false; }
    return true;
  }

  const API = {
    PACKS,
    ART: 'sheet',
    get TURN() { return turnTable(); },
    lastError: null,
    list, add, remove, other, prepare, get, wear, worn, clear,
    UIS, uiList, setUi, ui,
    draw: { unit: drawUnit, guard: drawGuard, gate: drawGate, tower: drawTower, dart: drawDart, ground: drawGround, ring: drawRing, icon: drawIcon },
  };
  TWC.slotsPacks = API;
})(globalThis);
