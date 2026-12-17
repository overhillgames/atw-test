/* Tower Wars concept sheet 9, the Cards tab, two tabs and the Elemental group (plan .plans/ltw-cards-two-tabs-elemental-into-game.md,
   step 1, Contract C; first written for .plans/ltw-slots-sheet-9-guided-match-three-ways.md, step 3).
   A classic script on the one global TWC. It loads after learn-core.js (TWC.learn) and sheet 7's scripts, and only registers
   TWC.learnModes.cards at load: no match is made, no DOM is touched, no timer is set. No Math.random, no Date, no wall clock:
   the screen has no scene and no match, nothing on it moves by itself, so a frame depends only on the state and on TWC.learn.names.
   The file owns its card table and its layout (thirteen ids, four groups, two tabs, the rule set 'round5' that the game plays) and
   reads from learn-core.js only the helpers rulesOf, cards, fit, nameOf and the hooks names, open, backdrop. TWC.learn.SYSTEM (the
   tutorial's 'round4') and TWC.learn.BOOK (twelve cards) are not read. The drawing and the layout are a port of sheet 14's
   cards-takes.js with the pick { layout: 'pairA', names: 'groups', icon: 'bolt' } fixed: for equal state and no backdrop the canvas
   calls are the same, call for call.

   ===== TWC.learnModes.cards = { id: 'cards', name: 'Cards', runnable, marks(opts), text: { what, tryThis, open }, parts } =====
   runnable (for TWC.mount; 360 x 640 logical units): { id 'cards', title 'Cards', length 0, create(seed), step(st, dt),
     draw(ctx, st, th), onPointer(st, type, x, y) }. One card is always open (plan .plans/ltw-cards-always-one-open.md): create opens
     the card TWC.learn.open = { card: '<id>' } names, when it names a card of BOOK when create runs (read, never cleared: a seek
     recreates the state), on that card's tab; otherwise it opens firstOf(0), Brute, the first card of tab 0. A state made by create
     always has a card open.
   st (read it, never write it): t (seconds since create, for the card rims), card (the open card's id; null only in a state built by
     hand, which draw still draws as the bare list with no panel), down (the control a touch went down on, or null), tab (the shown
     tab, 0 or 1).
   TWC.learn.backdrop (set by the game beside trials and open; default null, set in learn-core.js): null, or a function
     backdrop(ctx, th, t, layout) that paints the list's whole 360 x 640 screen in place of the look's flat bg fill. t is the state's
     clock (st.t), layout is listLayout(st.tab)'s result. The list calls it once per draw inside ctx.save() and ctx.restore(), before
     the title and the cards. When it is not a function the fill is drawn exactly as before; when it throws, the fill is drawn instead
     (the hook may have painted part of the screen, the fill then covers it). The opened card's panel does not use it and is the
     same either way.
   The screen: the title "Cards", the line "Tap a card to see what it does.", two tabs "Army . Defence" and "Boosts . Elemental" (the
     dot is U+00B7; the shown tab is filled in the 'you' colour with a white label, the other is cream with an ink label), and under
     them the shown tab's two groups with their headings. Thirteen cards in four groups (Army, Boosts, Defence, Elemental), each
     drawn with the game's card art (sheet 7's kit: cardIcon, rim, a gold cost badge) with its name per TWC.learn.names (read every
     frame) and its cost. The cards of the shown tab stay on screen above the panel's box, so any of them can be tapped while one is
     open. Nothing scrolls; every card and tab is at least 44 px in both directions.
   The panel (open card only): a box over the lower part of the same screen. The name per TWC.learn.names and, for a card with a trial
     name, the other name small under it (TWC.learn.nameOf: "try: ..." or "now: ..."), a "Cost n" pill and the rarity word,
     and "Does: ..." and "Use it: ..." from the card table (wrapped with TWC.learn.fit). There is no Close button. The open card keeps
     a gold ring (an ink edge under a gold line, 4.35 px).
   Touches: a tap on a card opens its panel (a tap on the open card leaves it open); a tap on another card switches the panel to it;
     a tap on the other tab shows that tab and opens its first card (firstOf(i): Rally on tab 1); a tap on the shown tab does nothing;
     a tap inside the panel, or on any place that is not a tab, a card and not the panel, does nothing, so one card stays open. A
     touch counts when it goes down and comes up on the same control.
   marks(opts): with opts.card, [{ id: '<card>-open', t, label }] (the panel up; [] for an id that is not a card); with no card,
     [{ id: 'list', t, label }] (the list with its first card open). t is seconds for seek() on a mount of this runnable (with
     TWC.learn.open set for a card).
   parts (for the check and the page; read only): { SYSTEM, GROUPS, BOOK, TABS, LIST, TABBAR, PANEL, RING, listLayout(tab),
     pageLayout(id, names?), ringOf(st), hitAt(st, x, y), tabOf(id), table(), open(st, id) }. hitAt gives 'panel', 'tab:<i>',
     'card:<id>' or 'outside'; it never gives 'close'.
   listLayout(tab) (tab 0 or 1, anything else reads as 0) -> { groups: [{ name, y (the heading's centre), ids }], cards: [{ id, group,
     rect }], tabs: [{ index, label, rect, on, fit }], tabBottom (that tab's last row's bottom edge), bottom (the lower of the two
     tabs' tabBottom, the same on both tabs: the game sizes its cream panel from it) }. Only the shown tab's groups and cards.
   table() -> fresh copies of the thirteen rows { id, name, trial, group, cost, rarity, does, when } in BOOK order, made on first use
     (never at load) from TWC.learn.rulesOf(SYSTEM), every number formatted with the kit's fmtN. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  if (!TWC.learnModes || typeof TWC.learnModes !== 'object') TWC.learnModes = {};

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function isFn(f) { return typeof f === 'function'; }
  function learn() { return TWC.learn; }
  function kit() { return TWC.slotsView && TWC.slotsView.kit; }
  function inR(r, x, y) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function word(r) { return r ? r.charAt(0).toUpperCase() + r.slice(1) : ''; }
  function fmt(n) { const K = kit(); return K && isFn(K.fmtN) ? K.fmtN(n) : String(Math.round(num(n, 0) * 10) / 10); }
  const DOT = String.fromCharCode(0xb7);   // the middle dot, U+00B7 (kept out of the file's bytes so no page encoding can garble it)

  /* ------------------------------------------------------------------ the tables */
  const SYSTEM = 'round5';                 // the rule set the list describes (the game's); the tutorial's learn.SYSTEM is not read
  const GROUPS = Object.freeze(['Army', 'Boosts', 'Defence', 'Elemental']);
  const BOOK = Object.freeze(['brute', 'giant', 'chargers', 'rally', 'march', 'overclock', 'upgrade', 'bombard',
    'garrison', 'gshield', 'barricade', 'spark', 'meteor']);
  const GROUP_OF = Object.freeze({ brute: 'Army', giant: 'Army', chargers: 'Army', rally: 'Boosts', march: 'Boosts', overclock: 'Boosts',
    upgrade: 'Boosts', bombard: 'Boosts', garrison: 'Defence', gshield: 'Defence', barricade: 'Defence', spark: 'Elemental', meteor: 'Elemental' });
  const TABS = Object.freeze([
    Object.freeze({ index: 0, label: 'Army ' + DOT + ' Defence', groups: Object.freeze(['Army', 'Defence']) }),
    Object.freeze({ index: 1, label: 'Boosts ' + DOT + ' Elemental', groups: Object.freeze(['Boosts', 'Elemental']) }),
  ]);
  // the tab bar: y 64 to 108 (under the line), from x 10 to 350; two tabs 166 x 44 at x 10 and x 184
  const TABBAR = Object.freeze({ y: 64, h: 44, x0: 10, x1: 350, gap: 8, r: 12, size: 14, min: 10, press: 2 });
  // the list: the old numbers, with the top moved down under the tab bar
  const LIST = Object.freeze({ title: 'Cards', sub: 'Tap a card to see what it does.', titleY: 30, titleSize: 28, subY: 54, subSize: 13,
    w: 100, h: 64, gapX: 14, gapY: 8, labelH: 20, groupGap: 6, top: 112, labelSize: 15, nameSize: 14, nameMin: 9.5, iconSize: 30 });
  // the face's inner numbers (the art window is inset artPad from the top and sides and ends nameBand above the bottom)
  const FACE = Object.freeze({ artPad: 8, nameBand: 24, nameDy: 12, artR: 8 });

  /* ------------------------------------------------------------------ the card table (made on first use, never at load) */
  let CARDS = null;
  function cardTable() {
    if (CARDS) return CARDS;
    const L = learn(), K = kit(), R5 = L.rulesOf(SYSTEM), C = R5.cards;
    const twelve = L.cards(R5), sp = C.spark, cl = sp.cloud || {}, me = C.meteor;
    const rows = {};
    for (const c of twelve) rows[c.id] = Object.assign({}, c, { group: GROUP_OF[c.id] });
    rows.spark.does = 'A storm cloud drops on their side of the line. ' + fmt(cl.delay) + ' s later it strikes every enemy fighter under it for ' + fmt(sp.dmg) + ' damage.';
    rows.spark.when = 'When their fighters bunch up near the line. Chargers are hit too. Guards are not.';
    rows.meteor = {
      id: 'meteor', name: K && isFn(K.cardName) ? K.cardName('meteor') : 'meteor', trial: null, group: GROUP_OF.meteor,
      cost: num(me.cost, 0), rarity: me.rarity,
      does: 'A rock falls from the sky and takes ' + fmt(me.dmg) + ' off their gate, ' + fmt(me.fly) + ' s after you play it.',
      when: 'To finish a gate that is low. A Gate shield soaks it, so wait if theirs is up.',
    };
    CARDS = BOOK.map((id) => rows[id]);
    return CARDS;
  }
  function cardOf(id) { return cardTable().find((c) => c.id === id) || null; }
  function table() { return cardTable().map((c) => Object.assign({}, c)); }
  // the index of the tab that holds a card (0 for an id that is not a card)
  function tabOf(id) {
    const gp = GROUP_OF[id];
    const t = gp ? TABS.find((q) => q.groups.indexOf(gp) >= 0) : null;
    return t ? t.index : 0;
  }
  function tabIndex(tab) { return tab === 1 ? 1 : 0; }
  // the first card of a tab in the list's order: the first id of BOOK whose group is that tab's first group (brute on tab 0, rally on tab 1)
  function firstOf(tab) { const gp = TABS[tabIndex(tab)].groups[0]; return BOOK.find((id) => GROUP_OF[id] === gp); }

  /* ------------------------------------------------------------------ the list's layout (pure) */
  function tabRects() {
    const n = TABS.length, w = (TABBAR.x1 - TABBAR.x0 - (n - 1) * TABBAR.gap) / n, out = [];
    for (let i = 0; i < n; i++) out.push({ x: TABBAR.x0 + i * (w + TABBAR.gap), y: TABBAR.y, w, h: TABBAR.h });
    return out;
  }
  // one tab's groups and cards, flowed from LIST.top
  function flow(C, groups) {
    const out = { groups: [], cards: [] };
    let y = LIST.top;
    for (const gp of groups) {
      const ids = C.filter((c) => c.group === gp).map((c) => c.id);
      out.groups.push({ name: gp, y: y + LIST.labelH / 2, ids });
      y += LIST.labelH;
      for (let i = 0; i < ids.length; i += 3) {
        const row = ids.slice(i, i + 3), rw = row.length * LIST.w + (row.length - 1) * LIST.gapX, x0 = (360 - rw) / 2;
        row.forEach((id, k) => out.cards.push({ id, group: gp, rect: { x: x0 + k * (LIST.w + LIST.gapX), y, w: LIST.w, h: LIST.h } }));
        y += LIST.h + LIST.gapY;
      }
      y += LIST.groupGap;
    }
    out.tabBottom = Math.max(...out.cards.map((c) => c.rect.y + c.rect.h));   // the last row's bottom edge
    return out;
  }
  function listLayout(tab) {
    const ti = tabIndex(tab), C = cardTable();
    const base = flow(C, TABS[ti].groups);
    const bottom = Math.max(...TABS.map((q) => flow(C, q.groups).tabBottom));   // the lower of the two tabs, the same on both
    const rects = tabRects();
    const tabs = TABS.map((q, i) => ({ index: i, label: q.label, rect: rects[i], on: i === ti,
      fit: learn().fit(null, null, q.label, rects[i].w - 12, { size: TABBAR.size, min: TABBAR.min, lines: 1, weight: 900 }) }));
    return { groups: base.groups, cards: base.cards, tabs, tabBottom: base.tabBottom, bottom };
  }

  /* ------------------------------------------------------------------ the panel's layout (pure; fit with no canvas, as the coach does) */
  // The box is fixed: it runs from 6 under the game's cream list panel (which ends at y 382) to y 634, the tallest text (three lines each at 15 px) fits in it, and it sits below every card, so the list never hides under it.
  const PANEL = Object.freeze({ x: 6, y: 388, w: 348, h: 246, pad: 12,
    nameX: 18, nameW: 254, nameSize: 20, nameMin: 12, altSize: 12, altMin: 9, pillsDy: 66, pillSize: 11,
    textDy: 96, textSize: 15, textMin: 10.5, textLines: 3, lh: 1.24, gap: 10, bottomPad: 6 });
  const RING = Object.freeze({ pad: 3, r: 12, lw: 4.35, edge: 3 });      // the open card's gold ring (the ink edge under it is lw + 2 x edge)
  function pageLayout(id, names) {
    const L = learn(), c = cardOf(id), P = PANEL;
    const nm = L.nameOf(id, names), inW = P.w - 2 * P.pad;
    const main = L.fit(null, null, nm.main, P.nameW, { size: P.nameSize, min: P.nameMin, lines: 1, weight: 900 });
    const alt = nm.alt ? L.fit(null, null, nm.alt, P.nameW, { size: P.altSize, min: P.altMin, lines: 1, weight: 800 }) : null;
    const opt = { size: P.textSize, min: P.textMin, lines: P.textLines, weight: 700 };
    const does = L.fit(null, null, 'Does: ' + c.does, inW, opt), when = L.fit(null, null, 'Use it: ' + c.when, inW, opt);
    const lhD = does.size * P.lh, lhW = when.size * P.lh;
    const top = P.y + P.textDy;
    const doesY = top + lhD / 2, whenY = top + does.lines.length * lhD + P.gap + lhW / 2;
    const bottom = whenY + (when.lines.length - 1) * lhW + lhW / 2;       // the last line's lower edge
    return {
      id, names: names === 'trial' ? 'trial' : names === 'current' ? 'current' : L.names === 'trial' ? 'trial' : 'current',
      panel: { x: P.x, y: P.y, w: P.w, h: P.h },
      main: { text: nm.main, fit: main, x: P.nameX, y: P.y + (alt ? 22 : 30) }, alt: alt ? { text: nm.alt, fit: alt, x: P.nameX, y: P.y + 41 } : null,
      cost: c.cost, rarity: c.rarity, pills: { x: P.x + P.pad, y: P.y + P.pillsDy },
      does: { fit: does, x: P.x + P.pad, y: doesY, lh: lhD, w: inW }, when: { fit: when, x: P.x + P.pad, y: whenY, lh: lhW, w: inW },
      bottom, fits: main.fits && (!alt || alt.fits) && does.fits && when.fits && bottom <= P.y + P.h - P.bottomPad + 1e-9,
    };
  }

  /* ------------------------------------------------------------------ the runnable */
  // a card opens (or switches) and its tab is shown; an id that is not a card does nothing
  function open(st, id) { if (BOOK.indexOf(id) < 0) return; st.card = id; st.down = null; st.tab = tabOf(id); }
  function create() {
    const st = { t: 0, card: null, down: null, tab: 0 };
    const o = learn().open;
    if (o && typeof o === 'object' && typeof o.card === 'string' && BOOK.indexOf(o.card) >= 0) open(st, o.card);
    else open(st, firstOf(0));
    return st;
  }
  function step(st, dt) {
    if (!st) return;
    st.t += Math.max(0, Math.min(0.25, num(dt, 0)));
  }
  // the control under a point: 'panel' while a card is open, then a tab 'tab:<i>', then a card of the shown tab 'card:<id>', else 'outside' (never 'close')
  function hitAt(st, x, y) {
    if (st.card && inR(PANEL, x, y)) return 'panel';
    const Lt = listLayout(st.tab);
    const t = Lt.tabs.find((q) => inR(q.rect, x, y));
    if (t) return 'tab:' + t.index;
    const c = Lt.cards.find((q) => inR(q.rect, x, y));
    return c ? 'card:' + c.id : 'outside';
  }
  function onPointer(st, type, x, y) {
    if (!st) return;
    if (type === 'down') { st.down = hitAt(st, x, y); return; }
    if (type !== 'up') return;
    const d = st.down, h = hitAt(st, x, y);
    st.down = null;
    if (!d || d !== h) return;
    if (d.indexOf('card:') === 0) open(st, d.slice(5));
    else if (d.indexOf('tab:') === 0) {
      const i = Number(d.slice(4));
      if (i !== tabIndex(st.tab) && i >= 0 && i < TABS.length) open(st, firstOf(i));
    }
  }
  function ringOf(st) {
    if (!st || !st.card) return null;
    const c = listLayout(st.tab).cards.find((q) => q.id === st.card);
    if (!c) return null;
    const p = RING.pad, r = c.rect;
    return { x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p };
  }

  /* ------------------------------------------------------------------ drawing */
  function face(ctx, th, K, id, r, t, label, nameFit, pressed) {
    const D = TWC.draw;
    const y0 = r.y + (pressed ? 2 : 0), artH = r.h - FACE.artPad - FACE.nameBand;
    TWC.shape.rrect(ctx, th, r.x, y0, r.w, r.h, 10, 'panel', { lw: 1 });
    TWC.shape.rrect(ctx, th, r.x + FACE.artPad, y0 + FACE.artPad, r.w - 2 * FACE.artPad, artH, FACE.artR, 'cardArt', { lw: 0.6 });
    K.cardIcon(ctx, id, r.x + r.w / 2, y0 + FACE.artPad + artH / 2, LIST.iconSize, th, 'you');
    D.text(ctx, th, label, r.x + r.w / 2, y0 + r.h - FACE.nameDy, { size: nameFit.size, weight: 900, colourKey: 'ink', maxW: r.w - 12, glow: false });
    K.rim(ctx, { x: r.x, y: y0, w: r.w, h: r.h }, K.rarity(id), t, th, 10);
    TWC.shape.circle(ctx, th, r.x + 12, y0 + 12, 10, 'gold', { lw: 1 });
    D.text(ctx, th, K.fmtN(cardOf(id).cost), r.x + 12, y0 + 12.5, { size: 12, weight: 900, colourKey: 'white', outline: true, maxW: 14, glow: false });
  }
  function drawRing(ctx, th, r) {
    ctx.save();
    ctx.lineJoin = 'round';
    TWC.path.begin(ctx); TWC.path.rrect(ctx, r.x, r.y, r.w, r.h, RING.r);
    ctx.strokeStyle = TWC.col(th, 'ink'); ctx.lineWidth = RING.lw + 2 * RING.edge; ctx.stroke();
    ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = RING.lw; ctx.stroke();
    ctx.restore();
  }
  // the two tabs: the shown one filled 'you' with a white outlined label, the other cream with an ink label (2 px lower while pressed)
  function drawTabs(ctx, th, Lt, st) {
    const D = TWC.draw;
    for (const q of Lt.tabs) {
      const r = q.rect, y0 = r.y + (!q.on && st.down === 'tab:' + q.index ? TABBAR.press : 0);
      TWC.shape.rrect(ctx, th, r.x, y0, r.w, r.h, TABBAR.r, q.on ? 'you' : 'panel', { stroke: 'ink', lw: 1 });
      D.text(ctx, th, q.label, r.x + r.w / 2, y0 + r.h / 2, { size: q.fit.size, weight: 900, colourKey: q.on ? 'white' : 'ink', outline: q.on,
        role: 'head', maxW: r.w - 12, glow: false });
    }
  }
  function drawList(ctx, st, th) {
    const K = kit(), D = TWC.draw, Lt = listLayout(st.tab), L = learn();
    // the backdrop: the game's hook paints the whole screen inside a save/restore; no hook, or a hook that throws: the look's own fill
    let painted = false;
    if (isFn(L.backdrop)) {
      ctx.save();
      try { L.backdrop(ctx, th, st.t, Lt); painted = true; } catch (e) { painted = false; } finally { ctx.restore(); }
    }
    if (!painted) {
      ctx.fillStyle = TWC.col(th, 'bg');
      ctx.fillRect(0, 0, 360, 640);
    }
    D.text(ctx, th, LIST.title, 180, LIST.titleY, { size: LIST.titleSize, weight: 900, colourKey: 'ink', role: 'head', maxW: 320, glow: false });
    D.text(ctx, th, LIST.sub, 180, LIST.subY, { size: LIST.subSize, weight: 800, colourKey: 'ink', alpha: 0.8, maxW: 320, glow: false });
    drawTabs(ctx, th, Lt, st);
    for (const gp of Lt.groups) D.text(ctx, th, gp.name, 18, gp.y, { size: LIST.labelSize, weight: 900, colourKey: 'ink', align: 'left', maxW: 200, glow: false });
    for (const c of Lt.cards) {
      const nm = L.nameOf(c.id).main;
      const f = L.fit(null, null, nm, c.rect.w - 12, { size: LIST.nameSize, min: LIST.nameMin, lines: 1, weight: 900 });
      face(ctx, th, K, c.id, c.rect, st.t, nm, f, st.down === 'card:' + c.id);
    }
    const ring = ringOf(st);
    if (ring) drawRing(ctx, th, ring);
  }
  function drawPanel(ctx, st, th) {
    const K = kit(), D = TWC.draw, Lp = pageLayout(st.card), P = Lp.panel;
    ctx.save();
    TWC.shape.rrect(ctx, th, P.x, P.y, P.w, P.h, 14, 'panel', { stroke: 'ink', lw: 1 });
    D.text(ctx, th, Lp.main.text, Lp.main.x, Lp.main.y, { size: Lp.main.fit.size, weight: 900, colourKey: 'ink', role: 'head', align: 'left', maxW: PANEL.nameW, glow: false });
    if (Lp.alt) D.text(ctx, th, Lp.alt.text, Lp.alt.x, Lp.alt.y, { size: Lp.alt.fit.size, weight: 800, colourKey: 'ink', alpha: 0.7, align: 'left', maxW: PANEL.nameW, glow: false });
    // the cost and the rarity word
    const pl = (K && isFn(K.pill)) ? K.pill : D.pill;
    const w1 = pl(ctx, th, Lp.pills.x, Lp.pills.y, 'Cost ' + K.fmtN(Lp.cost), { size: PANEL.pillSize, colourKey: 'gold', align: 'left' });
    pl(ctx, th, Lp.pills.x + num(w1, 60) + 6, Lp.pills.y, word(Lp.rarity), { size: PANEL.pillSize, colourKey: K.rarityKey(Lp.rarity), align: 'left' });
    // Does and Use it
    for (const part of [Lp.does, Lp.when]) {
      part.fit.lines.forEach((ln, i) => D.text(ctx, th, ln, part.x, part.y + i * part.lh, { size: part.fit.size, weight: 700, colourKey: 'ink', align: 'left', maxW: part.w, glow: false }));
    }
    ctx.restore();
  }
  function draw(ctx, st, th) {
    if (!st) return;
    drawList(ctx, st, th);
    if (st.card) drawPanel(ctx, st, th);
  }

  const runnable = { id: 'cards', title: 'Cards', length: 0, create, step, draw, onPointer };

  /* ------------------------------------------------------------------ marks (nothing is played: a mark is a fixed moment) */
  function marks(opts) {
    const id = opts && typeof opts.card === 'string' ? opts.card : null;
    if (!id) return [{ id: 'list', t: 0.5, label: 'The card list, its first card open' }];
    if (BOOK.indexOf(id) < 0) return [];
    return [{ id: id + '-open', t: 0.5, label: learn().nameOf(id, 'current').main + ': the card\'s panel' }];
  }

  /* ------------------------------------------------------------------ the side text (drafts; no digits) */
  const text = {
    what: 'All thirteen cards on two tabs. Tap a card to read what it does and when to use it. Nothing plays and nothing moves.',
    tryThis: [
      'Tap a card. The panel under the list shows what it does and when to use it.',
      'Tap the other tab to see the rest of the cards. Its first card opens.',
      'One card is always open: tap another card to switch the panel.',
      'Press Names under the phone: Rally reads Push harder and the Giant reads King.',
    ],
    open: [
      'Every line here is Claude\'s draft. Nobody has read it on a phone yet.',
      'The trial names Double energy and Lightning are Claude\'s ideas; Push harder and King are Baz\'s.',
      'The trial names show only on this screen, not on the card faces in the dock.',
      'The two tabs and the Elemental group are the layout Baz chose on the layout sheet.',
    ],
  };

  TWC.learnModes.cards = {
    id: 'cards', name: 'Cards', runnable, marks, text,
    parts: { SYSTEM, GROUPS, BOOK, TABS, LIST, TABBAR, PANEL, RING, listLayout, pageLayout, ringOf, hitAt, tabOf, table, open },
  };
})(globalThis);
