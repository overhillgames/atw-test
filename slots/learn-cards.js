/* Tower Wars concept sheet 9, second round: the Cards tab (plan .plans/ltw-slots-sheet-9-guided-match-three-ways.md, step 3).
   A classic script on the one global TWC. It loads after learn-core.js (TWC.learn) and sheet 7's scripts, and only registers
   TWC.learnModes.cards at load: no match is made, no DOM is touched, no timer is set. No Math.random, no Date, no wall clock:
   the screen has no scene and no match, nothing on it moves by itself, so a frame depends only on the state and on TWC.learn.names.

   ===== TWC.learnModes.cards = { id: 'cards', name: 'Cards', runnable, marks(opts), text: { what, tryThis, open }, parts } =====
   runnable (for TWC.mount; 360 x 640 logical units): { id 'cards', title 'Cards', length 0, create(seed), step(st, dt),
     draw(ctx, st, th), onPointer(st, type, x, y) }. create opens on the list, or straight on one card's panel when
     TWC.learn.open = { card: '<id>' } is set when create runs (read, never cleared: a seek recreates the state).
   st (read it, never write it): t (seconds since create, for the card rims), card (the open card's id or null), down (the control a
     touch went down on, or null).
   TWC.learn.backdrop (set by the game beside trials and open; default null, set in learn-core.js): null, or a function
     backdrop(ctx, th, t, layout) that paints the list's whole 360 x 640 screen in place of the look's flat bg fill. t is the state's
     clock (st.t), layout is listLayout()'s result. The list calls it once per draw inside ctx.save() and ctx.restore(), before the
     title and the cards. When it is not a function the fill is drawn exactly as before; when it throws, the fill is drawn instead
     (the hook may have painted part of the screen, the fill then covers it). The opened card's panel does not use it and is the
     same either way.
   The screen: the title "Cards", the line "Tap a card to see what it does.", and the eleven cards in the three groups of
     TWC.learn.cards (Army, Boosts, Defence), each drawn with the game's card art (sheet 7's kit: cardIcon, rim, a gold cost badge)
     with its name per TWC.learn.names (read every frame) and its cost. All eleven stay on screen above the panel's box, so any card
     can be tapped while one is open. Nothing scrolls; every card is at least 44 px in both directions.
   The panel (open card only): a box over the lower part of the same screen. The name per TWC.learn.names and, for a card with a trial
     name, the other name small under it (TWC.learn.nameOf: "try: ..." or "now: ..."), a "Cost n" pill and the rarity word,
     "Does: ..." and "Use it: ..." from TWC.learn.cards (wrapped with TWC.learn.fit), and a Close button (66 x 44). The open card keeps
     a gold ring (an ink edge under a gold line, 4.35 px).
   Touches: a tap on a card opens its panel (a tap on the open card leaves it open); a tap on another card switches the panel to it;
     a tap on Close, or on any place that is not a card and not the panel, closes it; a tap inside the panel does nothing. A touch
     counts when it goes down and comes up on the same control. With the panel closed, a tap outside the cards does nothing.
   marks(opts): with opts.card, [{ id: '<card>-open', t, label }] (the panel up; [] for an id that is not a card); with no card,
     [{ id: 'list', t, label }]. t is seconds for seek() on a mount of this runnable (with TWC.learn.open set for a card).
   parts (for the check and the page; read only): { BOOK, LIST, PANEL, RING, listLayout(), pageLayout(id, names?), ringOf(st), hitAt(st, x, y),
     open(st, id), close(st) }. */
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
  function book() { return learn().BOOK; }
  let CARDS = null;                        // the card table, made on first use (never at load)
  function cardTable() { if (!CARDS) CARDS = learn().cards(learn().rulesOf(learn().SYSTEM)); return CARDS; }
  function cardOf(id) { return cardTable().find((c) => c.id === id) || null; }
  function word(r) { return r ? r.charAt(0).toUpperCase() + r.slice(1) : ''; }

  /* ------------------------------------------------------------------ the list's layout (pure) */
  const LIST = Object.freeze({ title: 'Cards', sub: 'Tap a card to see what it does.', titleY: 30, titleSize: 28, subY: 54, subSize: 13,
    w: 100, h: 64, gapX: 14, gapY: 8, labelH: 20, groupGap: 6, top: 66, labelSize: 15, nameSize: 14, nameMin: 9.5, iconSize: 30 });
  function listLayout() {
    const C = cardTable(), out = { groups: [], cards: [] };
    let y = LIST.top;
    for (const gp of learn().GROUPS) {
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
    out.bottom = Math.max(...out.cards.map((c) => c.rect.y + c.rect.h));   // the last row's bottom edge
    return out;
  }

  /* ------------------------------------------------------------------ the panel's layout (pure; fit with no canvas, as the coach does) */
  // The box is fixed (the tallest text, three lines each, fits in it) and sits below every card, so the list never hides under it.
  const PANEL = Object.freeze({ x: 6, y: 434, w: 348, h: 200, pad: 12, close: { x: 280, y: 442, w: 66, h: 44 },
    nameX: 18, nameW: 254, nameSize: 20, nameMin: 12, altSize: 12, altMin: 9, pillsDy: 66, pillSize: 11,
    textDy: 88, textSize: 13, textMin: 10.5, textLines: 3, lh: 1.24, gap: 5, bottomPad: 6 });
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
      panel: { x: P.x, y: P.y, w: P.w, h: P.h }, close: Object.assign({}, P.close),
      main: { text: nm.main, fit: main, x: P.nameX, y: P.y + (alt ? 22 : 30) }, alt: alt ? { text: nm.alt, fit: alt, x: P.nameX, y: P.y + 41 } : null,
      cost: c.cost, rarity: c.rarity, pills: { x: P.x + P.pad, y: P.y + P.pillsDy },
      does: { fit: does, x: P.x + P.pad, y: doesY, lh: lhD, w: inW }, when: { fit: when, x: P.x + P.pad, y: whenY, lh: lhW, w: inW },
      bottom, fits: main.fits && (!alt || alt.fits) && does.fits && when.fits && bottom <= P.y + P.h - P.bottomPad + 1e-9,
    };
  }

  /* ------------------------------------------------------------------ the runnable */
  function open(st, id) { if (book().indexOf(id) < 0) return; st.card = id; st.down = null; }
  function close(st) { st.card = null; st.down = null; }
  function create() {
    const st = { t: 0, card: null, down: null };
    const o = learn().open;
    if (o && typeof o === 'object' && typeof o.card === 'string' && book().indexOf(o.card) >= 0) open(st, o.card);
    return st;
  }
  function step(st, dt) {
    if (!st) return;
    st.t += Math.max(0, Math.min(0.25, num(dt, 0)));
  }
  // the control under a point: a list card 'card:<id>', 'close' and 'panel' while a card is open, else 'outside'
  function hitAt(st, x, y) {
    if (st.card) {
      if (inR(PANEL.close, x, y)) return 'close';
      if (inR(PANEL, x, y)) return 'panel';
    }
    const c = listLayout().cards.find((q) => inR(q.rect, x, y));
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
    else if ((d === 'close' || d === 'outside') && st.card) close(st);
  }
  function ringOf(st) {
    if (!st || !st.card) return null;
    const c = listLayout().cards.find((q) => q.id === st.card);
    if (!c) return null;
    const p = RING.pad, r = c.rect;
    return { x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p };
  }

  /* ------------------------------------------------------------------ drawing */
  function face(ctx, th, K, id, r, t, label, nameFit, pressed) {
    const D = TWC.draw;
    const y0 = r.y + (pressed ? 2 : 0);
    TWC.shape.rrect(ctx, th, r.x, y0, r.w, r.h, 10, 'panel', { lw: 1 });
    TWC.shape.rrect(ctx, th, r.x + 8, y0 + 8, r.w - 16, r.h - 32, 8, 'cardArt', { lw: 0.6 });
    K.cardIcon(ctx, id, r.x + r.w / 2, y0 + 8 + (r.h - 32) / 2, LIST.iconSize, th, 'you');
    D.text(ctx, th, label, r.x + r.w / 2, y0 + r.h - 12, { size: nameFit.size, weight: 900, colourKey: 'ink', maxW: r.w - 12, glow: false });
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
  function drawList(ctx, st, th) {
    const K = kit(), D = TWC.draw, Lt = listLayout(), L = learn();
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
    const K = kit(), D = TWC.draw, Lp = pageLayout(st.card), P = Lp.panel, btn = (K && isFn(K.button)) ? K.button : D.button;
    ctx.save();
    TWC.shape.rrect(ctx, th, P.x, P.y, P.w, P.h, 14, 'panel', { stroke: 'ink', lw: 1 });
    btn(ctx, th, Lp.close.x, Lp.close.y, Lp.close.w, Lp.close.h, 'Close', { colourKey: 'you', size: 15, pressed: st.down === 'close' ? 1 : 0 });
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
    if (!id) return [{ id: 'list', t: 0.5, label: 'The card list' }];
    if (book().indexOf(id) < 0) return [];
    return [{ id: id + '-open', t: 0.5, label: learn().nameOf(id, 'current').main + ': the card\'s panel' }];
  }

  /* ------------------------------------------------------------------ the side text (drafts) */
  const text = {
    what: 'All eleven cards on one screen. Tap a card to read what it does and when to use it. Nothing plays and nothing moves.',
    tryThis: [
      'Tap a card. A panel comes up under the list with what it does and when to use it.',
      'Tap another card to switch the panel. Tap Close, or an empty spot, to put it away.',
      'Press Names under the phone: Rally reads Push harder and the Giant reads King.',
    ],
    open: [
      'Every line here is Claude\'s draft. Nobody has read it on a phone yet.',
      'The trial names Double energy and Lightning are Claude\'s ideas; Push harder and King are Baz\'s.',
      'The trial names show only on this screen, not on the card faces in the dock.',
    ],
  };

  TWC.learnModes.cards = {
    id: 'cards', name: 'Cards', runnable, marks, text,
    parts: { get BOOK() { return book(); }, LIST, PANEL, RING, listLayout, pageLayout, ringOf, hitAt, open, close },
  };
})(globalThis);
