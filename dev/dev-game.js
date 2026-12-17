/* dev-game.js: the "Game art" tab (plan .plans/ltw-dev-page.md, step 3 and contracts B, D and E).
   Everything here is what the game draws itself in every pack: the title screen, the scenery, the menu icons, the board, the card
   pictures and the three effects. Each tile is drawn by the game's own drawing code on a canvas of twice its game size (theme toy)
   and carries "Drawn by the game", its name, its size in game units, one line about it and a Save button.

   DEV.data.game = { items() -> [{ id, group, name, w, h, about }], takes }. items() lists, it does not draw, so it works with no DOM.
   NO DOM AT LOAD: at load this file reads globalThis.TWC, sets DEV.data.game and calls DEV.tab('game', ...). Nothing else.

   Calls (verified against www/slots/): menuScreen.make(...).create() / .draw(ctx, st, th) (menu-screen.js 274), menuArt.scene,
   logo, prop (menu-art.js 737), menuKit.icon (menu-kit.js 643), slotsView.create / update / draw and kit.cardIcon / cardName
   (slots-view.js 5929), slotsPacks.prepare, fxTakes.draw, sparkTakes.draw and timeOf, rallyTakes.draw. */
(function () {
  'use strict';
  const G = globalThis;
  const DEV = G.DEV;
  if (!DEV) return;

  const SCALE = 2;                                   // tiles are drawn at twice their game size
  const MT_TAKE = 'mt-streak', CLOUD_TAKE = 'drop';  // the take ids the view plays (slots-view.js 2262-2263)
  const RALLY_LOOP = 7;                              // seconds the flags tile loops over
  const RALLY_PICK = Object.freeze({ entry: 'rush', cheer: 'beat', size: 'medium', place: 'wide', clock: 'stay', exit: 'run' });
  const CLOUD_BAND = { a: 50, b: 62 };
  const FX_SHOWN = 180;                              // an effect tile is shown at half its game width
  const PROP_TILE = {
    pine: { w: 120, h: 120, x: 60, base: 112, size: 100 },   // the pine at height 100
    rock: { w: 64, h: 64, x: 32, base: 48, size: 14 },       // the rock at radius 14
    tuft: { w: 64, h: 48, x: 32, base: 42, size: 1.25 },     // the tuft at scale 1.25
  };
  const PROP_NAME = { pine: 'Pine tree', rock: 'Rock', tuft: 'Grass tuft' };

  const GROUPS = [
    { id: 'title', title: 'Title screen', grid: 'dev-grid is-wide' },
    { id: 'props', title: 'Trees, rocks and grass', grid: 'dev-grid' },
    { id: 'icons', title: 'Menu icons', grid: 'dev-grid is-small' },
    { id: 'board', title: 'The board', grid: 'dev-grid is-wide' },
    { id: 'cards', title: 'Card pictures', grid: 'dev-grid is-small' },
    { id: 'effects', title: 'Effects', grid: 'dev-grid game-fx-grid' },
  ];
  const GROUP_NAME = {};
  for (const g of GROUPS) GROUP_NAME[g.id] = g.title;

  /* ------------------------------------------------------------------ small helpers (no DOM) */
  function twc() { return G.TWC && typeof G.TWC === 'object' ? G.TWC : null; }
  const isFn = (f) => typeof f === 'function';
  const msgOf = (e) => (e && e.message ? e.message : String(e));
  function theme() { const T = twc(); return T && T.themes ? T.themes.toy : null; }
  function cap(s) { s = String(s); return s.charAt(0).toUpperCase() + s.slice(1); }
  function num(n) { return String(+Number(n).toFixed(2)); }
  function range(list) {
    const v = list.filter((n) => typeof n === 'number' && Number.isFinite(n));
    if (!v.length) return null;
    const lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    return lo === hi ? num(lo) : num(lo) + ' to ' + num(hi);
  }
  // the sizes the game really uses for a scenery kind, read from its own tables: title screen (menuArt.LAYOUT) and board (slotsField.PROPS)
  function boardSizes(kind) {
    const T = twc(), F = T && T.slotsField;
    return F && Array.isArray(F.PROPS) ? F.PROPS.filter((p) => p && p.kind === kind).map((p) => p.size) : [];
  }
  function titleSizes(kind) {
    const T = twc(), A = T && T.menuArt, L = A && A.LAYOUT;
    if (!L) return [];
    if (kind === 'pine' && Array.isArray(L.trees)) return L.trees.map((e) => e[2]);
    if (kind === 'rock' && Array.isArray(L.rocks)) return L.rocks.map((e) => e[2]);
    return [];
  }
  function propAbout(kind) {
    const parts = [];
    const t = range(titleSizes(kind)), b = range(boardSizes(kind));
    if (kind === 'pine') {
      if (t) parts.push('Title screen: ' + t + ' tall.');
      if (b) parts.push('Board: ' + b + '.');
    } else if (kind === 'rock') {
      if (t) parts.push('Title screen: radius ' + t + '.');
      if (b) parts.push('Board: radius ' + b + '.');
    } else {
      parts.push('Title screen: scale 1 is its own size, bigger toward the bottom.');
      if (b) parts.push('Board: scale ' + b + '.');
    }
    return parts.join(' ');
  }
  function poolOf() {
    const T = twc();
    try {
      const m = T.slots.create({ system: DEV.SYSTEM, seed: 1 });
      return { m, pool: Array.isArray(m.R.pool) ? m.R.pool.slice() : [] };
    } catch (e) { return { m: null, pool: [] }; }
  }
  function cardNameOf(id) {
    const T = twc(), K = T && T.slotsView && T.slotsView.kit;
    try { return K && isFn(K.cardName) ? K.cardName(id) : id; } catch (e) { return id; }
  }

  /* ------------------------------------------------------------------ the board picture, made once and reused */
  const board = { cv: null, pending: false };

  function lookReady(l) { return !!l && (l.ready === true || !!l.failed); }
  function renderBoard() {
    const T = twc(), P = T.slotsPacks, th = theme();
    const cv = document.createElement('canvas');
    cv.width = 360 * SCALE; cv.height = 640 * SCALE;
    const ctx = cv.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const m = T.slots.create({ system: DEV.SYSTEM, seed: 1 });
    const v = T.slotsView.create(m, { seed: 1, dock: false });
    T.slotsView.update(v, m, 0);
    T.slotsView.draw(ctx, v, m, th, {
      dock: false, hud: false, banner: false, you: false, flies: false,
      looks: { you: P.get('toy') || P.prepare('toy'), them: P.get(P.RIVAL) || P.prepare(P.RIVAL) },
    });
    return cv;
  }
  // prepare both looks; when both are ready (or one failed) draw the board once and tell `then`
  function boardWhenReady(then) {
    const T = twc(), P = T && T.slotsPacks;
    if (!P || !isFn(P.prepare)) { then(new Error('The pack script is not loaded.')); return; }
    const attempt = () => {
      if (board.cv) return;
      const a = P.get('toy') || P.prepare('toy'), b = P.get(P.RIVAL) || P.prepare(P.RIVAL);
      if (!lookReady(a) || !lookReady(b)) return;
      try { board.cv = renderBoard(); then(null); } catch (e) { then(e); }
    };
    try {
      P.prepare('toy', attempt);
      P.prepare(P.RIVAL, attempt);
    } catch (e) { then(e); return; }
    attempt();
  }

  /* ------------------------------------------------------------------ the list (no drawing, no DOM) */
  // Each record: the public fields id, group, name, w, h, about, and for the page: shown (width in px), quiet (no about line),
  // draw(ctx, th) (drawn on a context already scaled to game units), fx (an effect: a function of c), link (a "Hear it" link).
  function records() {
    const T = twc();
    const out = [];
    if (!T) return out;
    const add = (r) => { out.push(r); return r; };

    // Title screen
    add({
      id: 'title', group: 'title', name: 'Title screen', w: 360, h: 640, shown: 360,
      about: 'The menu as the game draws it: the scene, the logo and the buttons.',
      draw(ctx, th) { const r = T.menuScreen.make({ onTap() {} }); r.draw(ctx, r.create(), th); },
    });
    add({
      id: 'scene', group: 'title', name: 'Scene behind the title', w: 360, h: 640, shown: 360,
      about: 'Sky, grass, lane, gates and fighters. The buttons sit on top.',
      draw(ctx, th) { T.menuArt.scene(ctx, th, 0, { look: null, far: null, fighters: true, walker: true }); },
    });
    add({
      id: 'logo', group: 'title', name: 'Logo', w: 228, h: 152, shown: 228,
      about: 'TOWER over WARS, with its battlement and flags.',
      draw(ctx, th) { T.menuArt.logo(ctx, th, 114, 0, { scale: 1, t: 0 }); },
    });

    // Trees, rocks and grass
    const kinds = T.menuArt && Array.isArray(T.menuArt.PROPS) ? T.menuArt.PROPS : [];
    for (const kind of kinds) {
      const P = PROP_TILE[kind] || { w: 96, h: 96, x: 48, base: 80, size: 40 };
      add({
        id: 'prop:' + kind, group: 'props', name: PROP_NAME[kind] || cap(kind), w: P.w, h: P.h, shown: P.w, measure: true,
        about: propAbout(kind),
        draw(ctx, th) { T.menuArt.prop(ctx, th, kind, P.x, P.base, P.size, 0); },
      });
    }

    // Menu icons: drawn 52 across in a 64 x 64 box
    const icons = T.menuKit && Array.isArray(T.menuKit.ICONS) ? T.menuKit.ICONS : [];
    for (const name of icons) {
      add({
        id: 'icon:' + name, group: 'icons', name: cap(name), w: 64, h: 64, shown: 64, quiet: true,
        about: 'Drawn 52 across in a 64 x 64 box.',
        draw(ctx, th) { T.menuKit.icon(ctx, th, name, 32, 32, 52); },
      });
    }

    // The board
    add({
      id: 'board', group: 'board', name: 'Board', w: 360, h: 640, shown: 360, isBoard: true,
      about: 'Ground, lane, gates, guard posts and push flags come from the game. The figures come from the pack.',
      draw(ctx) { ctx.drawImage(board.cv, 0, 0, 360, 640); },
    });

    // Card pictures: one per card in the round five pool
    const P5 = poolOf();
    for (const id of P5.pool) {
      const card = P5.m && P5.m.R && P5.m.R.cards ? P5.m.R.cards[id] : null;
      const bits = [];
      if (card && typeof card.cost === 'number') bits.push('Cost ' + card.cost + '.');
      if (card && typeof card.rarity === 'string') bits.push(cap(card.rarity) + '.');
      add({
        id: 'card:' + id, group: 'cards', name: cardNameOf(id), w: 96, h: 96, shown: 96,
        about: bits.join(' '),
        draw(ctx, th) { T.slotsView.kit.cardIcon(ctx, id, 48, 48, 72, th, 'you'); },
      });
    }

    // Effects: each loops over the board picture while the tab is shown
    add({
      id: 'fx:meteor', group: 'effects', name: 'Meteor', w: 360, h: 640, shown: FX_SHOWN, link: true,
      about: 'The Meteor card: a streak across the board, then the crash.',
      end() { const t = T.fxTakes.get(MT_TAKE); return t.end; },
      frame(ctx, th, c) { T.fxTakes.draw(ctx, th, MT_TAKE, 'cast', c, {}); },
    });
    const cloudOpts = () => ({
      view: null, match: null, caster: 0, shadow: { back: 6, fwd: 6 }, delay: 0.3, spread: 0, band: { a: CLOUD_BAND.a, b: CLOUD_BAND.b },
      victims: null, hits: null,
    });
    add({
      id: 'fx:cloud', group: 'effects', name: 'Spark cloud', w: 360, h: 640, shown: FX_SHOWN, link: true,
      about: 'The Spark card: a cloud over their line, then the strike.',
      end() { return T.sparkTakes.timeOf(CLOUD_TAKE, cloudOpts()).end; },
      frame(ctx, th, c) { T.sparkTakes.draw(ctx, th, CLOUD_TAKE, 'cast', c, cloudOpts()); },
    });
    add({
      id: 'fx:rally', group: 'effects', name: 'Rally flags', w: 360, h: 640, shown: FX_SHOWN, link: true,
      about: 'The Rally card: flags run in over the board. The flag picture itself comes from the pack (Art pack, row 1).',
      end() { return RALLY_LOOP; },
      frame(ctx, th, c) {
        T.rallyTakes.draw(ctx, th, 'you', c, {
          view: null, match: null, caster: 0, lane: 100, pick: Object.assign({}, RALLY_PICK),
          rally: { on: true, left: 6, full: 6, until: 6, plays: [0], endC: null },
        });
      },
    });
    return out;
  }

  function items() {
    return records().map((r) => ({ id: r.id, group: GROUP_NAME[r.group] || r.group, name: r.name, w: r.w, h: r.h, about: r.about }));
  }

  DEV.data.game = { items, takes: { meteor: MT_TAKE, cloud: CLOUD_TAKE } };

  /* ------------------------------------------------------------------ the page (DOM only inside these functions) */
  const view = { tiles: new Map(), fx: [], raf: 0, t0: 0, shown: false };

  function fileOf(r) { return 'game-' + r.id.replace(/[^a-z0-9]+/gi, '-') + '-' + r.w + 'x' + r.h + '.png'; }

  function setError(tile, text) {
    let err = tile.el.querySelector('.dev-tile-err');
    if (!text) { if (err) err.remove(); return; }
    if (!err) {
      err = DEV.el('p', 'dev-tile-err');
      const pic = tile.el.querySelector('.dev-pic');
      pic.insertAdjacentElement('afterend', err);
    }
    err.textContent = text;
  }
  function clearFace(tile) {
    const ctx = tile.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tile.cv.width, tile.cv.height);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  }
  // the opaque box of a drawn picture in game units, shown for the scenery ("how big does the tree have to be")
  function measure(tile) {
    try {
      const w = tile.cv.width, h = tile.cv.height;
      const px = tile.ctx.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (px[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
      }
      if (x1 < 0) return null;
      return Math.round((x1 - x0 + 1) / SCALE) + ' x ' + Math.round((y1 - y0 + 1) / SCALE);
    } catch (e) { return null; }
  }
  function drawTile(tile) {
    const r = tile.rec;
    try {
      clearFace(tile);
      if (isFn(r.draw)) r.draw(tile.ctx, theme());
      setError(tile, '');
      if (r.measure && tile.aboutEl) {
        const box = measure(tile);
        if (box) tile.aboutEl.textContent = r.about + ' Drawn about ' + box + '.';
      }
    } catch (e) {
      clearFace(tile);
      setError(tile, 'This picture did not draw: ' + msgOf(e));
    }
  }

  function makeTile(r) {
    const root = DEV.el('div', 'dev-tile');
    const pic = DEV.el('div', 'dev-pic is-fit');
    const cv = document.createElement('canvas');
    cv.width = r.w * SCALE; cv.height = r.h * SCALE;
    cv.style.width = r.shown + 'px';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', r.name);
    pic.appendChild(cv);
    root.appendChild(pic);
    const text = DEV.el('div', 'dev-tile-text');
    text.appendChild(DEV.el('strong', 'dev-tile-name', r.name));
    text.appendChild(DEV.el('span', 'dev-tile-size', r.w + ' x ' + r.h));
    root.appendChild(text);
    let aboutEl = null;
    if (!r.quiet && r.about) {
      aboutEl = DEV.el('p', 'dev-tile-about', r.about);
      if (r.link) {
        aboutEl.appendChild(document.createTextNode(' Hear it: '));
        const a = DEV.el('a', null, 'Sound tab');
        a.href = '#sound';
        aboutEl.appendChild(a);
      }
      root.appendChild(aboutEl);
    }
    const foot = DEV.el('div', 'dev-tile-foot');
    foot.appendChild(DEV.el('span', 'dev-badge by-game'));
    const save = DEV.el('button', 'dev-btn is-small', 'Save');
    save.type = 'button';
    save.setAttribute('aria-label', 'Save ' + r.name + ' as a picture');
    save.addEventListener('click', () => { DEV.save(cv, fileOf(r)); });
    foot.appendChild(save);
    root.appendChild(foot);
    const ctx = cv.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const tile = { rec: r, el: root, cv, ctx, aboutEl, failed: false, end: 0 };
    view.tiles.set(r.id, tile);
    return tile;
  }

  function build(el) {
    el.appendChild(DEV.el('p', 'dev-note', 'Sizes are in game units. The game draws at up to twice that, so paint at double.'));
    const recs = records();
    for (const g of GROUPS) {
      const list = recs.filter((r) => r.group === g.id);
      if (!list.length) continue;
      const card = DEV.el('div', 'dev-card game-group game-' + g.id);
      const head = DEV.el('div', 'dev-card-head');
      head.appendChild(DEV.el('h2', null, g.title));
      card.appendChild(head);
      const grid = DEV.el('div', g.grid);
      card.appendChild(grid);
      for (const r of list) {
        const tile = makeTile(r);
        grid.appendChild(tile.el);
        if (r.frame) view.fx.push(tile);
        else if (r.isBoard) { /* drawn when both looks are ready */ }
        else drawTile(tile);
      }
      el.appendChild(card);
    }
    // the board tile starts as a plain wait picture
    const bt = view.tiles.get('board');
    if (bt) {
      bt.ctx.fillStyle = '#e2d2ad';
      bt.ctx.fillRect(0, 0, 360, 640);
      bt.ctx.fillStyle = '#2b2238';
      bt.ctx.font = '700 16px sans-serif';
      bt.ctx.textAlign = 'center';
      bt.ctx.fillText('Getting the board ready', 180, 320);
    }
  }

  function ready() {
    boardWhenReady((err) => {
      const bt = view.tiles.get('board');
      if (err) { if (bt) setError(bt, 'The board did not draw: ' + msgOf(err)); for (const t of view.fx) setError(t, 'No board to draw on: ' + msgOf(err)); return; }
      if (bt) drawTile(bt);
      if (view.shown) startLoop();
    });
  }

  /* ------------------------------------------------------------------ the effects loop (only while this tab is shown) */
  function drawFx(tile, now) {
    const r = tile.rec;
    if (tile.failed) return;
    try {
      if (!tile.end) {
        tile.end = Number(r.end());
        if (!(tile.end > 0)) { tile.end = 0; throw new Error('the take has no length'); }
      }
      const c = (now - view.t0) / 1000 % tile.end;
      const ctx = tile.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, tile.cv.width, tile.cv.height);
      ctx.drawImage(board.cv, 0, 0);
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      r.frame(ctx, theme(), c);
    } catch (e) {
      tile.failed = true;
      setError(tile, 'This effect did not draw: ' + msgOf(e));
    }
  }
  function frame(now) {
    view.raf = G.requestAnimationFrame(frame);
    if (!board.cv) return;
    if (!view.t0) view.t0 = now;
    for (const t of view.fx) drawFx(t, now);
  }
  function startLoop() {
    if (view.raf || !board.cv || !isFn(G.requestAnimationFrame)) return;
    view.t0 = 0;
    view.raf = G.requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (view.raf && isFn(G.cancelAnimationFrame)) G.cancelAnimationFrame(view.raf);
    view.raf = 0;
    view.t0 = 0;
  }
  function show() { view.shown = true; startLoop(); }
  function hide() { view.shown = false; stopLoop(); }

  DEV.tab('game', { title: 'Game art', build, ready, show, hide });
})();
