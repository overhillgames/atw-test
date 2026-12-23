/* Tower slots (concept sheet 7): slots-packs.js, the packs, the looks and the drawing helpers (TWC.slotsPacks). Plan
   .plans/ltw-slots-run-2-packs.md, step 2. Checked by tools/check-looks.mjs.
   A classic script, loaded after slots-view.js and pack-page.js. Loading it defines TWC.slotsPacks and does nothing else: no canvas,
   no image, no timer, no storage. It touches no window or document until a function is called, so it loads in a bare node:vm context.

   WORDS. A pack is three pictures and a few facts about them, and a fourth picture, the UI sheet, when it brings its own UI. A look
   is a pack made ready to draw. Each player wears one look.

   TWC.slotsPacks = {
     PACKS            frozen, in picker order: { id 'toy', name 'Blobbins', theme 'toy', made 'code' }, { id 'neon', name 'Neon', theme
                      'glow', made 'code', ui 'neon' }. The first is the default. ui is the UI style a code pack's UI sheet is drawn in
                      (Blobbins has none). The id 'toy' and the theme 'toy' stay; only the shown name is Blobbins (it was Humans until .plans/ltw-board-round-2.md, step 4; plan
                      .plans/ltw-slots-humans-orcs.md, step 2, made that the shown name).
     RIVAL            'rival': the id of the red Blobbins (plan .plans/ltw-slots-sheet-8-base-ui.md, step 3), the pack the Rival
                      wears only when there is no other pack or Looks is closed.
                      A hidden code pack { id 'rival', name 'Blobbins', made 'code' }: not in PACKS, list() or other() (so the pickers
                      and "the next pack" do not change), and add() refuses its id; prepare, get and wear know it. Its look's th is a
                      copy of the toy theme made once, id and name 'toy-rival', in which every colour key starting with 'you' takes
                      the value of its 'foe' twin (you, youLight, youDark take foe, foeLight, foeDark); every other field and colour
                      is the toy theme's. Its sheet, icon and every engine figure are drawn in that copy, so the fighters, the guard,
                      the gate's band and flags and the tower are red, and its ground is Toybox's. colours null, ui null.
     ART              'sheet' (default) or 'code'. 'code' makes every figure helper (unit, guard, gate, tower, dart) return false, so the
                      view draws every figure with the engine in the look's theme. ring, ground and icon do not read it.
     TURN             the top player's rule per figure (a fresh copy on every read), TWC.packPage.layout().turn: { grunt, brute, giant,
                      guard, gate, tower: 'none', charger: 'flip', dart: 'aim' }. A pack with topDown: true makes every 'none' a 'flip'.
     lastError        null, or the plain reason the last add() was refused.
     list()           [{ id, name, made: 'code' | 'files', ui: true | false }]: PACKS, then the packs added from files, a fresh copy,
                      without the retired packs. ui: whether the pack brings a UI sheet (a code pack with a ui style; a file pack
                      added with a ui picture).
     retire(id)       hides a code pack from list() (and so from other() and every picker): id is the id of a PACKS entry other than
                      the first. Returns true (also when it is already retired); anything else (the first pack, 'rival', a pack from
                      files, an unknown id, a non-string) returns false and changes nothing. There is no way back. An explicit
                      retired id still prepares, gets and wears; nothing in the game asks for one.
     retired()        a fresh array of the retired ids, in PACKS order.
     add(record)      { id, name?, theme?: 'toy', sheet, background?, icon?, ui?, topDown?: false }. sheet, background, icon and ui are an
                      address, a data address, or an image or canvas (ui is kept in the pack's src.ui). Returns the id, or null with the
                      reason in lastError (no record, a bad id, an id of PACKS, no sheet). Adding the same id again replaces that pack
                      and drops its look.
     remove(id)       removes a pack made from files (true), else false.
     other(id)        the id after id in list(), wrapping (an unknown id counts as the first pack): the Rival's pack when you wear id.
     prepare(id, done) makes the look if it is not made and returns it (null for an unknown id). A code pack is drawn at once through
                      TWC.packPage.draw(ctx, part, { filled: true, theme }) into TWC.makeCanvas canvases; a file pack when its pictures
                      have loaded. done(look) is optional and is called once, when the look is ready or has failed.
     get(id)          the look, or null (unknown id, or not prepared yet):
                      { id, name, th, made, ready, failed, sheet, background, icon, cells, colours, topDown, ui }
                        th         the engine theme the look draws everything else in (and the engine figures when not ready)
                        ui         null for a pack with no UI sheet, else its UI look (see THE UI SHEET below). Never part of ready:
                                   a UI never delays or fails the look itself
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
     setUi(id)        an id of UIS, or 'tower' (THE TOWER UI STYLE below), puts that UI style in force and returns the id; 'pack' puts
                      "match my pack" in force and returns 'pack'; anything else (null, undefined, 'look', 'neon', an unknown id) puts
                      none in force and returns null. wear() and clear() never touch it.
     ui()             null (the default: the UI follows the look you wear), or { id, name, th } for the style in force ('tower' gives
                      { id 'tower', name 'Tower', th }): th is an
                      engine theme object made once, on first use, from TWC.themes (id and name 'ui-<id>', label the display name,
                      every field the engine's theme comment lists); null when the engine's themes are missing. These themes never
                      carry pieces.
                      With 'pack' in force: { id 'pack', name, th, from }. When someone wears something and the look you wear has a
                      ready ui: from 'pack', name the pack's name, th that ui.th. Otherwise from 'base', name the first style's name,
                      th uiSheet(UIS[0].id).th when that sheet is ready, else the first style's plain theme (the very object
                      setUi(UIS[0].id) gives). Called every frame: once the sheets and looks are made it builds nothing.
     uiSheet(id)      for 'clean', 'deck' or 'neon': the UI sheet of that style drawn in code, made once on first call and kept:
                      { id, name, sheet, cells, th, ready, failed }; th is a copy of the style's theme with pieces when ready, else null.
                      null for anything else ('plain' has no skin, so no sheet; 'tower' has none drawn).
                      THE SKIN. 'clean' and 'deck' are the designed styles: lw 2.4, r 10, and th.skin, a frozen object
                      { tray, well, plate, cardShadow, sheet } with all five true (the dock and the view draw a designed shape where
                      a flag is set). They carry five more colour keys in th.c: tray, trayEdge, trayInk, well, plate; Deck differs
                      from Clean in tray, trayEdge, trayInk and well only. 'plain' is the toy theme drained of colour, as it was played, and has
                      no skin. A theme with no skin is drawn as before.
                      THE NEON UI STYLE. Not in UIS (so uiList() and the ?ui= ids do not change), reachable only as Neon's ui and
                      uiSheet('neon'): the glow theme's fields and flags as they are, glow's colour table with five keys laid over
                      (tray '#0b1029' a very dark navy, trayEdge '#3fe0ff' a lit cyan, trayInk '#dff4ff' pale, well '#050817' darker
                      than the tray, plate '#03040c' near black), id and name 'ui-neon', label 'Neon', and the frozen skin of five flags.
                      THE TOWER UI STYLE (plan .plans/ltw-slots-sheet-8-base-ui.md, step 3). The game's one UI, in the main menu's
                      family and quieter than it. Not in UIS, uiList() or the UI sheets (uiSheet('tower') is null), but setUi('tower')
                      puts it in force. The toy theme's fields as they are (its own lw 3 and r 9), the toy colour table with five keys
                      laid over (tray '#f3e6c8' a warm cream, trayEdge '#2b2238' and trayInk '#2b2238' the toy ink, well '#e2d2ad' a
                      deeper cream, plate '#f8eed8' a pale cream), id and name 'ui-tower', label 'Tower', and the frozen skin
                      { tray, well, plate, cardShadow, sheet, calm }, all six true. calm asks the view, the dock and the engine for
                      the quiet battle (they read it from th.skin only); no other style's skin has it.
     draw            the helpers below.
     flagOf(look)    the Rally flag a look brings, or null (THE RALLY FLAG below).
   }
   A sheet of another size with the same shape (3072 x 4096, say) is accepted and its cells are scaled; any other shape fails with
   "This picture is W x H. A sheet is 1536 x 2048." A background that is not 9:16 and an icon that is not square are left out (that
   look draws the engine's field, and has no icon).

   THE UI SHEET (plan .plans/ltw-slots-ui-pack.md, step 2). The table is TWC.packPage.uiLayout() (1280 x 768, cells of 256, 4 sheet
   pixels a game unit); nothing here restates it but the sheet's size.
     look.ui          null, or { sheet, cells, colours, th, ready, failed }: cells are uiLayout()'s cells by name, scaled to the sheet's
                      real size (x, y, w, h, box, inset); th is a UI theme with skin and pieces when ready, else null.
                      A code pack with a ui style: the sheet, cells and th of uiSheet(style), made the first time look.ui is read;
                      colours null.
                      A file pack added with a ui picture: the picture loads beside the others but on its own, so the look's ready
                      never waits for it. It must be 1280 x 768 or the same shape bigger (its cells are then scaled), else failed is
                      "This picture is W x H. A UI sheet is 1280 x 768."; a picture that does not load fails with a plain reason.
                      colours are the five squares read as the character sheet's are ({ ink, trayInk, panel, panelDark, plate }; null
                      when the browser refuses the read); th is a copy of Clean's theme with those colours laid over (ink sets text too),
                      Clean's skin, and pieces.
                      With no canvas, no pack page script or no engine themes, ready stays false with a plain reason; nothing throws.
     th.pieces        frozen { has(name), draw(ctx, name, x, y, w, h, o) }, bound to one UI look. has: the name is a piece of the sheet
                      (not a colour square), the UI look is ready and the piece is not missing. draw: x, y, w, h (game units) is where
                      the piece's box goes; the source is the whole cell less SEAM_IN image pixel(s) on each outer edge (nothing from the next
                      cell), so the bleed round the box comes along and the target grows by it on each side, less the same. 'nine': nine drawImage calls (a slice with no size is skipped); corners keep their size
                      (bleed plus inset, over the sheet's pixels a game unit: 4 times its scale), the edges and the middle stretch;
                      when the target is narrower than its two side insets or shorter than its top and bottom ones, every corner
                      (bleed included) shrinks by one factor so they just fit. 'three': three drawImage calls; the whole piece scales
                      by the target's height over the box's, the two ends keep their shape at that scale (squeezed sideways only when
                      the target is narrower than the two ends), the middle stretches sideways. o { alpha 1 } multiplies globalAlpha.
                      Returns true when it drew; false (with the context as it was found) for an unknown or missing piece, a UI look
                      not ready, a target with no size, or a drawImage that threw.
                      A missing piece: on an artist's sheet, a piece whose box is see-through at five points (its centre and the
                      middle of each edge, 4 sheet pixels in); read once, when the picture loads; when the browser refuses the read
                      every piece counts as present. A sheet drawn in code has every piece.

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
     piece(ctx, th, name, x, y, w, h, o)  th.pieces.draw(ctx, name, x, y, w, h, o) when th has pieces, else false (draws nothing).
   The top player's figures: o.top and TURN[figure] 'flip' (or topDown) flip the picture about the figure's body centre (the gate
   about its wall centre, the tower about its middle); 'none' draws it as it is, and its attack lunges and swings down the field.

   THE RALLY FLAG (plan .plans/ltw-pack-flag-and-check-cleanup.md, Contract F3). The pack page's cell "flag" (row 1, column 6) holds one
   picture of a flag on its pole; the game's Rally flags are drawn by sheet 13's take, which can draw a picture it is given instead of its
   own code flag. flagOf(look) is that picture: a fresh { image: look.sheet, x, y, w, h } (the flag cell's rectangle in the sheet's own
   pixels, from look.cells.flag) when ART is not 'code', the look has a sheet (ready, with its sheet and cells), the look was not made in
   code (made is not 'code'), its cells have a flag and look.flagSeen is not false; otherwise null, so the view keeps drawing the take's
   own flag, handing the take the look's own theme (opts.wear, plan .plans/ltw-lock-rule-flag-music.md, Contract F) so its cloth is
   the look's own 'you' colour from either seat (a look with no theme of its own keeps the seat's colour). A code pack (Blobbins, the
   red Rival, Neon) therefore never brings one, and neither does a file pack whose flag cell is empty (a sheet made from the older
   template, where that cell was "not used"). Each call hands out a new object.
   look.flagSeen is set by makeFiles' last step, before the look is ready: true when any of eight probe points of the flag cell has an alpha
   above 0, false when none has, null when there is no canvas or the browser refuses the read (the same 1 x 1 canvas as the UI pieces'
   read; null counts as drawn, as a refused read counts every UI piece present). The points, in cell pixels times the sheet's scale
   (the cell's top left added): the pole's line x 128 at y 50, 100, 150, 200 and 240, and the cloth's middle y 86 at x 150, 180 and 210.
   A code pack's look has no flagSeen (nothing is read).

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
    Object.freeze({ id: 'toy', name: 'Blobbins', theme: 'toy', made: 'code' }),
    Object.freeze({ id: 'neon', name: 'Neon', theme: 'glow', made: 'code', ui: 'neon' }),
  ]);
  // The red Toybox (plan .plans/ltw-slots-sheet-8-base-ui.md, step 3): the pack the Rival wears, hidden. Not in PACKS, so list(),
  // other() and the pickers do not change; packOf knows it, so prepare, get and wear do. Its look's theme is rivalTheme(), not toy.
  const RIVAL = 'rival';
  const RIVAL_PACK = Object.freeze({ id: RIVAL, name: 'Blobbins', theme: 'toy', made: 'code' });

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
  const FILES = [];          // packs added from files, in the order added: { id, name, theme, made: 'files', src, topDown } (src.ui: the UI picture or null)
  const LOOKS = new Map();   // id -> look
  let WORN = null;           // { you, them } ids while somebody wears something

  function packOf(id) { return PACKS.find((p) => p.id === id) || (id === RIVAL ? RIVAL_PACK : null) || FILES.find((p) => p.id === id) || null; }
  function hasUi(p) { return p.made === 'code' ? typeof p.ui === 'string' : !!p.src && p.src.ui != null; }
  const RETIRED = new Set();   // ids of PACKS (never the first) hidden from list(); there is no way back
  function list() { return PACKS.concat(FILES).filter((p) => !RETIRED.has(p.id)).map((p) => ({ id: p.id, name: p.name, made: p.made, ui: hasUi(p) })); }
  function retire(id) {
    if (typeof id !== 'string' || id === PACKS[0].id || !PACKS.some((p) => p.id === id)) return false;
    RETIRED.add(id);
    return true;
  }
  function retired() { return PACKS.filter((p) => RETIRED.has(p.id)).map((p) => p.id); }
  function known(id) { return typeof id === 'string' && !!packOf(id); }
  function resolve(id) { return known(id) ? id : PACKS[0].id; }

  function refuse(why) { API.lastError = why; return null; }
  function add(record) {
    if (!record || typeof record !== 'object') return refuse('A pack is a record: { id, name, sheet }.');
    const id = record.id;
    if (typeof id !== 'string' || !ID_RE.test(id)) return refuse('A pack id is 1 to 32 letters, digits, - or _, starting with a letter or a digit.');
    if (PACKS.some((p) => p.id === id) || id === RIVAL) return refuse('"' + id + '" is a pack made in code. Choose another id.');
    const pic = (v) => (typeof v === 'string' && v.length > 0) || (!!v && typeof v === 'object');
    if (!pic(record.sheet)) return refuse('A pack needs a sheet.');
    const theme = typeof record.theme === 'string' && TWC.themes && isTheme(TWC.themes[record.theme]) ? record.theme : 'toy';
    const pack = {
      id, name: typeof record.name === 'string' && record.name.trim() ? record.name.trim() : id, theme, made: 'files',
      src: {
        sheet: record.sheet, background: pic(record.background) ? record.background : null, icon: pic(record.icon) ? record.icon : null,
        ui: pic(record.ui) ? record.ui : null,
      },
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
  // The red Toybox's theme: a copy of the toy theme, made once (again only if TWC.themes.toy is replaced), id and name 'toy-rival',
  // in which every colour key starting with 'you' takes the value of its 'foe' twin when the toy table has one (you, youLight and
  // youDark take foe, foeLight and foeDark). Every other field and colour is the toy theme's, so its ground is Toybox's. null with no
  // toy theme.
  let RIVAL_TH = null, RIVAL_FROM = null;
  function rivalTheme() {
    const t = toy();
    if (!isTheme(t)) return null;
    if (RIVAL_TH && RIVAL_FROM === t) return RIVAL_TH;
    const c = Object.assign({}, t.c);
    for (const k of Object.keys(t.c)) {
      if (k.indexOf('you') !== 0) continue;
      const twin = 'foe' + k.slice(3);
      if (Object.prototype.hasOwnProperty.call(t.c, twin)) c[k] = t.c[twin];
    }
    RIVAL_TH = Object.assign({}, t, { id: 'toy-rival', name: 'toy-rival', c });
    RIVAL_FROM = t;
    return RIVAL_TH;
  }
  function packTheme(pack) { return pack === RIVAL_PACK ? rivalTheme() : themeOf(pack.theme); }
  function newLook(pack) {
    const look = {
      id: pack.id, name: pack.name, th: packTheme(pack), made: pack.made, ready: false, failed: null,
      sheet: null, background: null, icon: null, cells: null, colours: null, topDown: pack.topDown === true,
    };
    Object.defineProperty(look, '_wait', { value: [], writable: true, enumerable: false });
    // ui: a code pack's UI look is made the first time it is read (undefined until then); a file pack's is set by makeFiles.
    Object.defineProperty(look, '_ui', { value: pack.made === 'code' ? undefined : null, writable: true, enumerable: false });
    Object.defineProperty(look, 'ui', { get() { return lookUi(look); }, enumerable: true });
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
    // the UI picture first and on its own, so a picture already loaded has its UI ready before done() is called, and the look never
    // waits for it
    if (pack.src.ui != null) {
      const rec = { sheet: null, cells: null, colours: null, th: null, ready: false, failed: null };
      look._ui = rec;
      picture(pack.src.ui, (img) => finishUi(rec, img));
    }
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
    look.flagSeen = readFlag(sheet, cells.flag, s.w / SHEET.w);   // THE RALLY FLAG: before ready, files looks only
    const read = readColours(sheet, cells);
    if (read && isTheme(look.th)) {
      look.colours = read;
      look.th = Object.assign({}, look.th, { c: Object.assign({}, look.th.c, read) });
    }
    look.ready = true;
    settle(look);
    return look;
  }
  // THE RALLY FLAG: whether the flag cell has anything drawn, from eight points of it (the pole's line x 128 at y 50, 100, 150, 200 and
  // 240, the cloth's middle y 86 at x 150, 180 and 210, in cell pixels times k, the cell's top left added), through a 1 x 1 canvas.
  // true when any point has an alpha above 0, false when none has; null when there is no canvas, no flag cell or the browser refuses
  // the read (the same way readPresent reads the UI pieces).
  const FLAG_PROBES = [[128, 50], [128, 100], [128, 150], [128, 200], [128, 240], [150, 86], [180, 86], [210, 86]];
  function readFlag(img, cell, k) {
    if (!cell || !img) return null;
    let cv = null;
    try { cv = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(1, 1) : null; } catch (e) { cv = null; }
    const c = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
    if (!c || typeof c.getImageData !== 'function' || typeof c.drawImage !== 'function') return null;
    try {
      for (const [px, py] of FLAG_PROBES) {
        if (typeof c.clearRect === 'function') c.clearRect(0, 0, 1, 1);
        c.drawImage(img, Math.floor(cell.x + px * k), Math.floor(cell.y + py * k), 1, 1, 0, 0, 1, 1);
        if (c.getImageData(0, 0, 1, 1).data[3] > 0) return true;
      }
      return false;
    } catch (e) { return null; }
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
  // Neon's UI style (plan .plans/ltw-slots-ui-pack.md, step 2) is made by the same tables but is not in UIS: it is reached only as
  // Neon's ui and through uiSheet('neon'). Its colours are laid over glow's own table, and it keeps glow's fields and flags.
  // The Tower style (plan .plans/ltw-slots-sheet-8-base-ui.md, step 3) is made by the same tables and is not in UIS either, but unlike
  // Neon's it can be put in force by id (UI_BY_ID): the game's one UI, in the main menu's family. Its colours are laid over the toy
  // theme's own table (not Plain's greys), it keeps the toy theme's own line and radius, and its skin carries one more flag, calm.
  const UI_MORE = Object.freeze([Object.freeze({ id: 'neon', name: 'Neon' }), Object.freeze({ id: 'tower', name: 'Tower' })]);
  const UI_BY_ID = ['tower'];                                          // the hidden styles setUi() takes by id
  const UI_BASE = { clean: 'toy', deck: 'toy', plain: 'toy', neon: 'glow', tower: 'toy' };   // the theme whose top-level fields are copied
  const UI_FROM = { clean: 'toy', deck: 'toy', plain: 'toy', neon: 'glow', tower: 'toy' };   // the theme whose colour table the colours are laid over
  const UI_CHAIN = { clean: ['plain', 'clean'], deck: ['plain', 'clean', 'deck'], plain: ['plain'], neon: ['neon'], tower: ['tower'] };   // the tables, in the order they are laid
  const UI_FLAGS = {
    clean: { lw: 2.4, r: 10 },
    deck: { lw: 2.4, r: 10 },
    plain: {},
    neon: {},
    tower: {},
  };
  const UI_SKIN = { clean: true, deck: true, neon: true, tower: true }; // the styles that carry a skin (plain has none)
  const UI_CALM = { tower: true };                                     // the skins that also carry calm: true (the quiet battle)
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
    // a very dark navy tray with a lit cyan edge and pale words, wells darker than the tray, a near-black plate (picked without a screen)
    neon: {
      tray: '#0b1029', trayEdge: '#3fe0ff', trayInk: '#dff4ff', well: '#050817', plate: '#03040c',
    },
    // the menu's family, quieter than the menu: a warm cream tray edged in the toy ink (the menu's outline), its words in that ink,
    // wells a deeper cream, and a pale cream plate so the pictures keep their ink outlines (picked without a screen)
    tower: {
      tray: '#f3e6c8', trayEdge: '#2b2238', trayInk: '#2b2238', well: '#e2d2ad', plate: '#f8eed8',
    },
  };
  const UI_MADE = {};        // id -> the theme, made on first use
  let UI_ID = null;          // the id in force ('pack' for "match my pack"), or null: the UI follows the look you wear

  function uiList() { return UIS.map((u) => ({ id: u.id, name: u.name })); }
  function uiName(id) { const u = UIS.find((s) => s.id === id) || UI_MORE.find((s) => s.id === id); return u ? u.name : null; }
  function uiTheme(id) {
    if (UI_MADE[id]) return UI_MADE[id];
    if (!uiName(id)) return null;
    const all = TWC.themes, base = all && all[UI_BASE[id]], from = all && all[UI_FROM[id]];
    if (!isTheme(base) || !isTheme(from)) return null;
    const label = uiName(id);
    const c = Object.assign({}, from.c);
    for (const t of UI_CHAIN[id]) Object.assign(c, UI_COLOURS[t]);
    const th = Object.assign({}, base, UI_FLAGS[id], { id: 'ui-' + id, name: 'ui-' + id, label, c });
    if (UI_SKIN[id]) {
      const skin = { tray: true, well: true, plate: true, cardShadow: true, sheet: true };
      if (UI_CALM[id]) skin.calm = true;
      th.skin = Object.freeze(skin);
    }
    UI_MADE[id] = th;
    return UI_MADE[id];
  }
  function setUi(id) {
    UI_ID = id === 'pack' ? 'pack' : typeof id === 'string' && (UIS.some((u) => u.id === id) || UI_BY_ID.includes(id)) ? id : null;
    return UI_ID;
  }
  function ui() {
    if (!UI_ID) return null;
    if (UI_ID === 'pack') return packUi();
    const th = uiTheme(UI_ID);
    return th ? { id: UI_ID, name: uiName(UI_ID), th } : null;
  }
  // "Match my pack": the UI of the look you wear when it is ready, else the base (the first style's sheet, or its plain theme while
  // that sheet is not ready). The answer is kept and handed out again while it is the same, so a frame makes nothing new.
  let UI_PACK_LAST = null;
  function packUi() {
    const w = WORN ? worn() : null, you = w ? w.you : null, u = you ? you.ui : null;
    let name, th, from;
    if (u && u.ready === true && isTheme(u.th)) { name = you.name; th = u.th; from = 'pack'; }
    else {
      const first = UIS[0], s = uiSheet(first.id);
      th = s && s.ready === true && isTheme(s.th) ? s.th : uiTheme(first.id);
      name = first.name; from = 'base';
      if (!th) return null;
    }
    const L = UI_PACK_LAST;
    if (L && L.th === th && L.name === name && L.from === from) return L;
    UI_PACK_LAST = { id: 'pack', name, th, from };
    return UI_PACK_LAST;
  }

  /* ------------------------------------------------------------------ the UI sheets and their pieces */
  // The UI sheet's size, restated from pack-page.js uiLayout() for the shape test and its sentence; every other measure is read from
  // uiLayout(). The styles a sheet is drawn for in code: the two designed ones and Neon's (plain has no skin, so no sheet).
  const UI_SIZE = { w: 1280, h: 768 };
  const UI_SHEET_IDS = ['clean', 'deck', 'neon'];
  const UI_SHEETS = {};      // id -> the code-made UI look of that style, made on first use and kept
  const UI_IN = 4;           // sheet pixels (times the sheet's scale) inside a box's edge where a missing piece is sampled
  // Image pixels (whatever size the sheet was loaded at) that every copy of PART of a sheet keeps clear of the cell's outer edge:
  // the source starts this far inside the cell and the target moves and shrinks by the same amount, so the picture stays where it
  // was at the size it was. Why: when a picture lands between screen pixels the browser blends in the neighbouring cell, and a
  // source that runs to the cell's edge picks up a sliver of it. Measured 2026-12-10: the three tower cells sit right above solid
  // colour squares, so a tower showed a one-pixel line in that square's colour under it. A source 0.5, 1 or 2 pixels in gave no
  // stray pixel; a clip did not help. Draws of a whole image (a background, an icon) and the 1 x 1 colour reads are not changed.
  const SEAM_IN = 1;

  function newCanvas(w, h) {
    let cv = null;
    try { cv = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(w, h) : null; } catch (e) { cv = null; }
    const ctx = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
    return ctx ? { cv, ctx } : null;
  }
  // uiLayout()'s cells by name, every sheet measure times k (box and inset too), and the sheet's pixels a game unit; null without
  // the pack page's uiLayout.
  function uiCellsAt(k) {
    const P = TWC.packPage;
    if (!P || typeof P.uiLayout !== 'function') return null;
    let L = null;
    try { L = P.uiLayout(); } catch (e) { return null; }
    if (!L || !Array.isArray(L.cells)) return null;
    const cells = {};
    for (const c of L.cells) {
      cells[c.name] = Object.assign({}, c, {
        x: c.x * k, y: c.y * k, w: c.w * k, h: c.h * k,
        box: c.box ? { x: c.box.x * k, y: c.box.y * k, w: c.box.w * k, h: c.box.h * k } : null,
        inset: c.inset ? { l: c.inset.l * k, t: c.inset.t * k, r: c.inset.r * k, b: c.inset.b * k } : null,
        label: Array.isArray(c.label) ? c.label.slice() : c.label, colour: c.colour ? Object.assign({}, c.colour) : null,
      });
    }
    return { cells, ppu: pos(L.scale, 4) * k };
  }

  function uiSheet(id) {
    if (typeof id !== 'string' || !UI_SHEET_IDS.includes(id)) return null;
    if (UI_SHEETS[id]) return UI_SHEETS[id];
    const rec = { id, name: uiName(id), sheet: null, cells: null, th: null, ready: false, failed: null };
    UI_SHEETS[id] = rec;
    const P = TWC.packPage;
    if (!P || typeof P.draw !== 'function' || typeof P.uiLayout !== 'function') { rec.failed = 'The pack page script is not loaded.'; return rec; }
    const base = uiTheme(id);
    if (!base) { rec.failed = 'The engine\'s themes are not loaded.'; return rec; }
    const at = uiCellsAt(1);
    if (!at) { rec.failed = 'The pack page script is not loaded.'; return rec; }
    const cv = newCanvas(UI_SIZE.w, UI_SIZE.h);
    if (!cv) { rec.failed = 'No canvas could be made here.'; return rec; }
    try { P.draw(cv.ctx, 'ui', { filled: true, theme: base }); } catch (e) {
      rec.failed = 'The UI sheet could not be drawn: ' + (e && e.message ? e.message : String(e));
      return rec;
    }
    rec.sheet = cv.cv; rec.cells = at.cells;
    rec.th = Object.assign({}, base, { pieces: makePieces(rec, null, at.ppu) });
    rec.ready = true;
    return rec;
  }

  // A look's ui: a code pack's is made from uiSheet(its style) the first time it is read; a file pack's was set by makeFiles.
  function lookUi(look) {
    if (look._ui !== undefined) return look._ui;
    const pack = packOf(look.id);
    const s = pack && pack.made === 'code' && typeof pack.ui === 'string' ? uiSheet(pack.ui) : null;
    look._ui = s ? { sheet: s.sheet, cells: s.cells, colours: null, th: s.th, ready: s.ready, failed: s.failed } : null;
    return look._ui;
  }

  // An artist's UI picture has loaded (img) or failed (null): check its shape, read its squares and its missing pieces, once.
  function finishUi(rec, img) {
    const no = (why) => { rec.ready = false; rec.failed = why; return rec; };
    if (!img) return no('The UI sheet could not be loaded.');
    const s = sizeOf(img);
    if (s.w * UI_SIZE.h !== s.h * UI_SIZE.w || s.w < UI_SIZE.w) return no('This picture is ' + s.w + ' x ' + s.h + '. A UI sheet is ' + UI_SIZE.w + ' x ' + UI_SIZE.h + '.');
    const k = s.w / UI_SIZE.w, at = uiCellsAt(k);
    if (!at) return no('The pack page script is not loaded.');
    const base = uiTheme('clean');
    if (!base) return no('The engine\'s themes are not loaded.');
    const read = readColours(img, at.cells);
    const over = read ? Object.assign({}, read, typeof read.ink === 'string' ? { text: read.ink } : {}) : {};
    rec.sheet = img; rec.cells = at.cells; rec.colours = read;
    rec.th = Object.assign({}, base, { c: Object.assign({}, base.c, over) });
    rec.th.pieces = makePieces(rec, readPresent(img, at.cells, k), at.ppu);
    rec.ready = true; rec.failed = null;
    return rec;
  }
  // Which pieces have something drawn: { name: true | false } from five points of each box (alpha above 0 at any of them), through a
  // 1 x 1 canvas; null (every piece present) when there is no canvas or the browser refuses the read.
  function readPresent(img, cells, k) {
    let cv = null;
    try { cv = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(1, 1) : null; } catch (e) { cv = null; }
    const c = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
    if (!c || typeof c.getImageData !== 'function' || typeof c.drawImage !== 'function') return null;
    const d = Math.max(1, Math.round(UI_IN * k));
    try {
      const out = {};
      for (const name of Object.keys(cells)) {
        const cell = cells[name];
        if (cell.kind !== 'piece' || !cell.box) continue;
        const b = cell.box, mx = b.x + b.w / 2, my = b.y + b.h / 2;
        const pts = [[mx, my], [mx, b.y + d], [mx, b.y + b.h - 1 - d], [b.x + d, my], [b.x + b.w - 1 - d, my]];
        let seen = false;
        for (const [x, y] of pts) {
          if (typeof c.clearRect === 'function') c.clearRect(0, 0, 1, 1);
          c.drawImage(img, Math.floor(x), Math.floor(y), 1, 1, 0, 0, 1, 1);
          if (c.getImageData(0, 0, 1, 1).data[3] > 0) { seen = true; break; }
        }
        out[name] = seen;
      }
      return out;
    } catch (e) { return null; }
  }

  // The pieces of one UI look (rec: its sheet, cells and ready), present: { name: false } for the missing ones (null: none missing),
  // ppu: the sheet's pixels a game unit.
  function makePieces(rec, present, ppu) {
    const pieceOf = (name) => {
      if (rec.ready !== true || !rec.sheet || !rec.cells || typeof name !== 'string') return null;
      const c = Object.prototype.hasOwnProperty.call(rec.cells, name) ? rec.cells[name] : null;
      if (!c || c.kind !== 'piece' || !c.box || !c.inset || (c.mode !== 'nine' && c.mode !== 'three')) return null;
      if (present && present[name] === false) return null;
      return c;
    };
    const fin = (v) => typeof v === 'number' && Number.isFinite(v);
    function has(name) { return !!pieceOf(name); }
    function draw(ctx, name, x, y, w, h, o) {
      const c = pieceOf(name);
      if (!c || !ctx || typeof ctx.drawImage !== 'function' || typeof ctx.save !== 'function') return false;
      if (!fin(x) || !fin(y) || !fin(w) || !fin(h) || !(w > 0) || !(h > 0)) return false;
      const cuts = c.mode === 'nine' ? nineCuts(c, x, y, w, h, ppu) : threeCuts(c, x, y, w, h);
      if (!cuts.length) return false;
      const a = c01(num(obj(o).alpha, 1));
      ctx.save();
      try {
        ctx.globalAlpha *= a;
        for (const s of cuts) ctx.drawImage(rec.sheet, s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7]);
      } catch (e) { ctx.restore(); return false; }
      ctx.restore();
      return true;
    }
    return Object.freeze({ has, draw });
  }
  // A cell's bleed: from each cell edge to its box's edge, in sheet pixels.
  function bleedOf(c) {
    const b = c.box;
    return { l: b.x - c.x, t: b.y - c.y, r: c.x + c.w - (b.x + b.w), b: c.y + c.h - (b.y + b.h) };
  }
  // Nine slices: corners at (bleed + inset) / ppu game units, all shrunk by one factor when the insets do not fit the target.
  function nineCuts(c, x, y, w, h, ppu) {
    const e = bleedOf(c), n = c.inset;
    const fw = n.l + n.r > 0 ? (w * ppu) / (n.l + n.r) : 1, fh = n.t + n.b > 0 ? (h * ppu) / (n.t + n.b) : 1;
    const u = Math.min(1, fw, fh) / ppu;               // game units a sheet pixel in the corners
    const sx = [c.x, c.x + e.l + n.l, c.x + c.w - e.r - n.r, c.x + c.w];
    const sy = [c.y, c.y + e.t + n.t, c.y + c.h - e.b - n.b, c.y + c.h];
    const dx = [x - e.l * u, x + n.l * u, x + w - n.r * u, x + w + e.r * u];
    const dy = [y - e.t * u, y + n.t * u, y + h - n.b * u, y + h + e.b * u];
    return slices(seamIn(sx, dx, u), seamIn(sy, dy, u), dx, dy);
  }
  // Three slices, the whole cell's height each: everything at the target's height over the box's; the ends squeezed sideways only
  // when the target is narrower than the two of them.
  function threeCuts(c, x, y, w, h) {
    const e = bleedOf(c), n = c.inset;
    const u = h / c.box.h;                              // game units a sheet pixel
    const ux = n.l + n.r > 0 ? Math.min(u, w / (n.l + n.r)) : u;
    const sx = [c.x, c.x + e.l + n.l, c.x + c.w - e.r - n.r, c.x + c.w];
    const dx = [x - e.l * ux, x + n.l * ux, x + w - n.r * ux, x + w + e.r * ux];
    const sy = [c.y, c.y + c.h], dy = [y - e.t * u, y + h + e.b * u];
    return slices(seamIn(sx, dx, ux), seamIn(sy, dy, u), dx, dy);
  }
  // Takes the two outer edges of a run of cuts SEAM_IN sheet pixels inside the cell: the first source edge moves in and the first
  // target edge moves in with it, the last likewise, each by SEAM_IN times u (the target units a sheet pixel has at that end). The
  // cuts between stay. Edits dx in place and returns the new sx.
  function seamIn(s, d, u) {
    const n = s.length - 1, out = s.slice();
    out[0] += SEAM_IN; d[0] += SEAM_IN * u;
    out[n] -= SEAM_IN; d[n] -= SEAM_IN * u;
    return out;
  }
  // Every slice with a size as [sx, sy, sw, sh, dx, dy, dw, dh], row by row.
  function slices(sx, sy, dx, dy) {
    const out = [];
    for (let j = 0; j < sy.length - 1; j++) {
      for (let i = 0; i < sx.length - 1; i++) {
        const sw = sx[i + 1] - sx[i], sh = sy[j + 1] - sy[j], dw = dx[i + 1] - dx[i], dh = dy[j + 1] - dy[j];
        if (sw > 0 && sh > 0 && dw > 0 && dh > 0) out.push([sx[i], sy[j], sw, sh, dx[i], dy[j], dw, dh]);
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ drawing */
  function hasSheet(look) { return !!look && look.ready === true && !!look.sheet && !!look.cells; }
  function sheetK(look) { return sizeOf(look.sheet).w / SHEET.w; }
  function figureTurn(look, fig) {
    const t = turnBase()[fig] || 'none';
    return t === 'none' && look && look.topDown ? 'flip' : t;
  }
  // Copy one cell with the sheet point (ax, ay) on the current origin, one sheet pixel to one unit (less SEAM_IN on each side).
  function blit(ctx, img, c, ax, ay) {
    const s = SEAM_IN;       // the source and the target both lose s on every side (see SEAM_IN), so the picture stays where it was
    try { ctx.drawImage(img, c.x + s, c.y + s, c.w - 2 * s, c.h - 2 * s, c.x + s - ax, c.y + s - ay, c.w - 2 * s, c.h - 2 * s); } catch (e) { /* not drawable */ }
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

  function drawPiece(ctx, th, name, x, y, w, h, o) {
    return th && th.pieces && typeof th.pieces.draw === 'function' ? th.pieces.draw(ctx, name, x, y, w, h, o) : false;
  }

  // THE RALLY FLAG: the flag picture a look brings, as { image, x, y, w, h } (a new object each call), or null (see the header).
  function flagOf(look) {
    if (API.ART === 'code' || !hasSheet(look) || look.made === 'code') return null;
    const c = look.cells && typeof look.cells === 'object' ? look.cells.flag : null;
    if (!c || look.flagSeen === false) return null;
    if (!(Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.w) && Number.isFinite(c.h) && c.w > 0 && c.h > 0)) return null;
    return { image: look.sheet, x: c.x, y: c.y, w: c.w, h: c.h };
  }

  const API = {
    PACKS,
    RIVAL,
    ART: 'sheet',
    get TURN() { return turnTable(); },
    lastError: null,
    list, add, remove, retire, retired, other, prepare, get, wear, worn, clear,
    UIS, uiList, setUi, ui, uiSheet,
    flagOf,
    draw: {
      unit: drawUnit, guard: drawGuard, gate: drawGate, tower: drawTower, dart: drawDart, ground: drawGround, ring: drawRing, icon: drawIcon,
      piece: drawPiece,
    },
  };
  TWC.slotsPacks = API;
})(globalThis);
