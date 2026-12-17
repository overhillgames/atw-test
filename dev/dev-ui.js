/* dev-ui.js: the UI tab of the dev page (plan .plans/ltw-dev-page.md, step 6, contracts B, C, D and E).
   Three cards:
     "The UI sheet"                 (From the pack)  the pack page's own UI ids (contract C), filled by TWC.packPage.boot, plus a
                                                     drop zone that hands a dropped file to the Art pack tab's #pack-file.
     "How each piece stretches"                      every piece of TWC.packPage.uiLayout() drawn at four sizes with the UI in use
                                                     (the worn pack's UI sheet when it has a ready one, else the base UI, Clean).
     "Menu pieces the game draws itself" (Drawn by the game)  TWC.menuKit's button, round, panel, slider and title.
   NO DOM AT LOAD (contract B): at load this file reads globalThis.TWC, sets DEV.data.ui and calls DEV.tab. Everything else runs
   from build, ready, show, hide or an event.
   DEV.data.ui = { pieces: [{ name, slice: 'nine' | 'three', title, what, sizes: [{ w, h, label }] }] }, built from uiLayout() on
   first read (a getter, so the file loads before or without the pack page script). Sizes are game units.
   Sizes for a nine-slice: small (the box at 60%, never under its corner insets), normal (the box), large (2.5 x 2.2), long and thin
   (4 x wide, as short as the insets allow). For a three-slice, one height (the box's) and four widths. */
(function () {
  'use strict';
  const G = globalThis;
  const DEV = G.DEV;
  if (!DEV || !DEV.data || typeof DEV.tab !== 'function') return;

  const MARGIN = 12;      // game units round every picture: the bleed (shadows, the lip) comes along with a piece
  const ROUND = Math.round;
  const POLL_MS = 500;
  const NOTE_DROP = 'Nothing is uploaded: it stays in your browser. Happy with it? Send the file to Baz.';

  const isFn = (f) => typeof f === 'function';
  const msgOf = (e) => (e && e.message ? e.message : String(e));
  const twc = () => (G.TWC && typeof G.TWC === 'object' ? G.TWC : null);

  /* ------------------------------------------------------------------ DEV.data.ui (pure, no DOM) */

  function sizesFor(c, k) {
    const bw = c.box.w / k, bh = c.box.h / k;
    const iw = (c.inset.l + c.inset.r) / k, ih = (c.inset.t + c.inset.b) / k;
    let list;
    if (c.mode === 'nine') {
      list = [
        { w: Math.max(ROUND(bw * 0.6), Math.ceil(iw)), h: Math.max(ROUND(bh * 0.6), Math.ceil(ih)), label: 'Small' },
        { w: ROUND(bw), h: ROUND(bh), label: 'Normal' },
        { w: ROUND(bw * 2.5), h: ROUND(bh * 2.2), label: 'Large' },
        { w: ROUND(bw * 4), h: Math.max(Math.ceil(ih), ROUND(bh * 0.55)), label: 'Long and thin' },
      ];
    } else {
      const h = ROUND(bh);
      list = [
        { w: Math.max(ROUND(bw * 0.65), Math.ceil(iw) + 4), h, label: 'Short' },
        { w: ROUND(bw), h, label: 'Normal' },
        { w: ROUND(bw * 2.5), h, label: 'Long' },
        { w: ROUND(bw * 4), h, label: 'Longest' },
      ];
    }
    const seen = {};
    return list.filter((s) => {
      if (!(s.w > 0) || !(s.h > 0)) return false;
      const key = s.w + 'x' + s.h;
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  let piecesCache = null;
  function buildPieces() {
    const T = twc(), P = T && T.packPage;
    if (!P || !isFn(P.uiLayout)) return null;
    let L = null;
    try { L = P.uiLayout(); } catch (e) { return null; }
    if (!L || !Array.isArray(L.cells)) return null;
    const k = L.scale > 0 ? L.scale : 4;
    const out = [];
    for (const c of L.cells) {
      if (!c || c.kind !== 'piece' || !c.box || !c.inset || (c.mode !== 'nine' && c.mode !== 'three')) continue;
      out.push({
        name: c.name,
        slice: c.mode,
        title: Array.isArray(c.label) ? String(c.label[0]) : c.name,
        what: Array.isArray(c.label) ? String(c.label[1]) : '',
        says: typeof c.says === 'string' ? c.says : '',
        sizes: sizesFor(c, k),
      });
    }
    return out.length ? out : null;
  }
  DEV.data.ui = {
    get pieces() {
      if (!piecesCache) piecesCache = buildPieces();
      return piecesCache || [];
    },
  };

  /* ------------------------------------------------------------------ state (touched only after build) */

  const S = {
    root: null,
    figs: [],          // { name, w, h, canvas, fig, note }
    whose: null,       // the "whose pieces" line
    shown: null,       // { ui, id }: what the figures were last drawn with
    timer: 0,
    tiles: [],         // menu tiles
  };

  /* ------------------------------------------------------------------ the UI in use */

  // The UI the figures are drawn with: the worn pack's UI sheet when it is ready, else the base UI (Clean).
  function uiNow() {
    const T = twc(), P = T && T.slotsPacks;
    if (!P) return null;
    let worn = null;
    try { worn = isFn(P.worn) ? P.worn() : null; } catch (e) { worn = null; }
    const you = worn && worn.you;
    const own = you && you.ui && you.ui.ready && you.ui.th && you.ui.th.pieces ? you.ui : null;
    if (own) {
      const yours = you.id === 'yours';
      return { ui: own, id: you.id, text: yours ? 'Your sheet' : (you.name || you.id) + ' brings its own UI sheet' };
    }
    let base = null;
    try { base = isFn(P.uiSheet) ? P.uiSheet('clean') : null; } catch (e) { base = null; }
    if (base && base.ready && base.th && base.th.pieces) return { ui: base, id: 'base', text: 'The base UI, ' + (base.name || 'Clean') };
    return null;
  }

  /* ------------------------------------------------------------------ pictures */

  function paintSized(f, pieces) {
    const cv = f.canvas, ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    let ok = false;
    try { ok = !!pieces && pieces.has(f.name) && pieces.draw(ctx, f.name, MARGIN, MARGIN, f.w, f.h) === true; } catch (e) { ok = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    f.fig.classList.toggle('is-missing', !ok);
    f.note.hidden = ok;
  }

  function paintStretch() {
    if (!S.figs.length) return;
    const cur = uiNow();
    S.shown = cur ? { ui: cur.ui, id: cur.id } : { ui: null, id: null };
    if (S.whose) {
      S.whose.textContent = cur ? cur.text : 'No UI sheet could be made here.';
    }
    const pieces = cur ? cur.ui.th.pieces : null;
    for (const f of S.figs) paintSized(f, pieces);
  }

  function poll() {
    try {
      const cur = uiNow();
      const now = cur ? { ui: cur.ui, id: cur.id } : { ui: null, id: null };
      if (!S.shown || now.ui !== S.shown.ui || now.id !== S.shown.id) paintStretch();
    } catch (e) { /* the next tick tries again */ }
  }

  /* ------------------------------------------------------------------ the menu pieces the game draws itself */

  function toyTheme() {
    const T = twc();
    return T && T.themes && T.themes.toy ? T.themes.toy : null;
  }

  function colourName(key) { return key.charAt(0).toUpperCase() + key.slice(1); }
  function colourKeys() {
    const T = twc();
    const C = T && T.menuKit && T.menuKit.COLOURS;
    return C ? Object.keys(C) : ['gold', 'purple', 'blue', 'grey', 'red', 'green'];
  }
  function kit() {
    const T = twc();
    if (!T || !T.menuKit) throw new Error('The menu kit script is not loaded.');
    return T.menuKit;
  }

  // One tile: { id, name, w, h (the piece's size), about, cw, ch (the canvas in game units), paint(ctx, th, m) -> optional { w, h } }
  function tileSpecs() {
    const specs = [];
    const gap = 10, keys = colourKeys();
    for (const [w, h] of [[248, 62], [162, 54], [162, 44]]) {
      specs.push({
        id: 'button-' + w + 'x' + h, name: 'Button', w, h, about: 'In the six colours.',
        cw: w + 2 * MARGIN, ch: keys.length * h + (keys.length - 1) * gap + 2 * MARGIN,
        paint(ctx, th, m) {
          keys.forEach((key, i) => kit().button(ctx, th, { x: m, y: m + i * (h + gap), w, h }, colourName(key), { colour: key }));
        },
      });
    }
    specs.push({
      id: 'round-48x48', name: 'Round button', w: 48, h: 48, about: 'With the gear icon.',
      cw: 48 + 2 * MARGIN, ch: 48 + 2 * MARGIN,
      paint(ctx, th, m) { kit().round(ctx, th, { x: m, y: m, w: 48, h: 48 }, 'gear', { colour: 'blue' }); },
    });
    for (const [w, h, word] of [[220, 140, 'tall'], [320, 84, 'wide']]) {
      specs.push({
        id: 'panel-' + w + 'x' + h, name: 'Panel, ' + word, w, h, about: 'A cream panel for words and buttons.',
        cw: w + 2 * MARGIN, ch: h + 2 * MARGIN,
        paint(ctx, th, m) { kit().panel(ctx, th, { x: m, y: m, w, h }, {}); },
      });
    }
    specs.push({
      id: 'slider-240x44', name: 'Slider', w: 240, h: 44, about: 'At one half, labelled Music.',
      cw: 240 + 2 * MARGIN, ch: 44 + 2 * MARGIN,
      paint(ctx, th, m) { kit().slider(ctx, th, { x: m, y: m, w: 240, h: 44 }, 0.5, { label: 'Music', colour: 'blue' }); },
    });
    specs.push({
      id: 'title-cards', name: 'Title', w: 272, h: 40, about: 'The word Cards, as a screen title.',
      cw: 272 + 2 * MARGIN, ch: 40 + 2 * MARGIN,
      paint(ctx, th, m, tile) {
        const box = kit().title(ctx, th, 'Cards', m + 136, m, { size: 30 });
        if (box && box.w > 0 && tile && tile.size) tile.size.textContent = ROUND(box.w) + ' x ' + ROUND(box.h);
      },
    });
    return specs;
  }

  function paintTile(t) {
    const cv = t.canvas, ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    try {
      const th = toyTheme();
      if (!th) throw new Error('The toy theme is not loaded.');
      const T = twc();
      if (T && isFn(T.setLook)) T.setLook(th, 0);
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      t.spec.paint(ctx, th, MARGIN, t);
      t.err.hidden = true;
    } catch (e) {
      t.err.textContent = 'This one did not draw: ' + msgOf(e);
      t.err.hidden = false;
    } finally {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  /* ------------------------------------------------------------------ markup */

  function btn(label, cls, id) {
    const b = DEV.el('button', 'dev-btn ' + (cls || ''), label);
    b.type = 'button';
    if (id) b.id = id;
    return b;
  }

  function sheetCard() {
    const card = DEV.el('div', 'dev-card ui-sheet-card');
    const head = DEV.el('div', 'dev-card-head');
    head.appendChild(DEV.el('h2', null, 'The UI sheet'));
    head.appendChild(DEV.el('span', 'dev-badge by-pack'));
    card.appendChild(head);
    const note = DEV.el('p', 'dev-note');
    note.id = 'ui-pack-note';
    card.appendChild(note);

    const bar = DEV.el('div', 'dev-bar');
    const sw = DEV.el('div', 'dev-switch');
    sw.appendChild(btn('Blank', 'is-small is-plain', 'ui-show-blank'));
    sw.appendChild(btn('Filled', 'is-small is-plain', 'ui-show-filled'));
    bar.appendChild(sw);
    const end = DEV.el('div', 'dev-bar-end');
    end.appendChild(btn('Save blank sheet', 'is-small', 'save-ui-blank'));
    end.appendChild(btn('Save filled sheet', 'is-small is-main', 'save-ui-filled'));
    bar.appendChild(end);
    card.appendChild(bar);

    const stage = DEV.el('div', 'ui-stage');
    const left = DEV.el('div', 'ui-sheet-pic');
    // [box id, canvas id, word]: the ids are written out in full so a grep finds every one
    for (const [boxId, canvasId, which] of [['ui-blank-box', 'ui-blank', 'blank'], ['ui-filled-box', 'ui-filled', 'filled']]) {
      const box = DEV.el('div', 'dev-pic');
      box.id = boxId;
      const cv = DEV.el('canvas');
      cv.id = canvasId;
      cv.width = 1280;
      cv.height = 768;
      cv.setAttribute('aria-label', 'The ' + which + ' UI sheet');
      box.appendChild(cv);
      left.appendChild(box);
    }
    stage.appendChild(left);

    const side = DEV.el('div', 'dev-stack ui-side');
    const zone = DEV.el('div', 'dev-drop');
    zone.id = 'ui-drop';
    zone.appendChild(DEV.el('strong', null, 'Drop a UI sheet (1280 x 768)'));
    const pick = btn('Choose a file', 'is-small is-plain');
    pick.addEventListener('click', () => {
      const input = document.getElementById('pack-file');
      if (input) input.click();
    });
    zone.appendChild(pick);
    zone.appendChild(DEV.el('p', 'dev-note', NOTE_DROP));
    side.appendChild(zone);
    side.appendChild(DEV.el('p', 'dev-note', 'The game uses its own buttons today. A UI sheet you drop in shows in \'Play a match in this pack\' on the Art pack tab.'));
    stage.appendChild(side);
    card.appendChild(stage);

    const more = DEV.el('details');
    more.appendChild(DEV.el('summary', null, 'What each piece is'));
    more.appendChild(DEV.el('h4', null, 'Pieces'));
    const rows = DEV.el('ul', 'dev-list');
    rows.id = 'ui-rows';
    more.appendChild(rows);
    more.appendChild(DEV.el('h4', null, 'Colour squares'));
    const cols = DEV.el('ul', 'dev-list');
    cols.id = 'ui-colour-list';
    more.appendChild(cols);
    card.appendChild(more);
    return card;
  }

  function stretchCard() {
    const card = DEV.el('div', 'dev-card ui-stretch-card');
    card.appendChild(DEV.el('h2', null, 'How each piece stretches'));
    card.appendChild(DEV.el('p', 'dev-note', 'Each piece at four sizes. The corners should hold. The middle should stretch.'));
    S.whose = DEV.el('p', 'ui-whose');
    card.appendChild(S.whose);
    const pieces = DEV.data.ui.pieces;
    if (!pieces.length) {
      card.appendChild(DEV.el('p', 'dev-note is-warn', 'The UI sheet table did not load, so there is nothing to show here.'));
      return card;
    }
    const list = DEV.el('div', 'ui-pieces');
    for (const p of pieces) {
      const row = DEV.el('section', 'ui-piece');
      row.setAttribute('aria-label', p.title);
      const head = DEV.el('div', 'ui-piece-head');
      head.appendChild(DEV.el('h3', null, p.title));
      head.appendChild(DEV.el('span', 'dev-badge ui-slice', p.slice === 'nine' ? 'nine-slice' : 'three-slice'));
      if (p.what) head.appendChild(DEV.el('span', 'dev-muted ui-what', p.what));
      row.appendChild(head);
      const figs = DEV.el('div', 'ui-figs');
      for (const s of p.sizes) {
        const fig = DEV.el('figure', 'ui-fig');
        const pic = DEV.el('div', 'dev-pic ui-pic');
        const cv = DEV.el('canvas');
        cv.width = 2 * (s.w + 2 * MARGIN);
        cv.height = 2 * (s.h + 2 * MARGIN);
        cv.style.setProperty('--ui-w', (s.w + 2 * MARGIN) + 'px');
        cv.setAttribute('aria-label', p.title + ', ' + s.w + ' by ' + s.h);
        pic.appendChild(cv);
        fig.appendChild(pic);
        const cap = DEV.el('figcaption', 'ui-cap');
        cap.appendChild(DEV.el('strong', null, s.label));
        cap.appendChild(DEV.el('span', 'dev-tile-size', s.w + ' x ' + s.h));
        fig.appendChild(cap);
        const note = DEV.el('p', 'dev-tile-err', 'This sheet has nothing in this piece.');
        note.hidden = true;
        fig.appendChild(note);
        figs.appendChild(fig);
        S.figs.push({ name: p.name, w: s.w, h: s.h, canvas: cv, fig, note });
      }
      row.appendChild(figs);
      list.appendChild(row);
    }
    card.appendChild(list);
    return card;
  }

  function menuCard() {
    const card = DEV.el('div', 'dev-card ui-menu-card');
    const head = DEV.el('div', 'dev-card-head');
    head.appendChild(DEV.el('h2', null, 'Menu pieces the game draws itself'));
    head.appendChild(DEV.el('span', 'dev-badge by-game'));
    card.appendChild(head);
    card.appendChild(DEV.el('p', 'dev-note', 'Sizes are in game units. These are the same in every pack. Paint at double.'));
    const grid = DEV.el('div', 'dev-grid ui-menu-grid');
    for (const spec of tileSpecs()) {
      const tile = DEV.el('div', 'dev-tile');
      const pic = DEV.el('div', 'dev-pic ui-pic');
      const cv = DEV.el('canvas');
      cv.width = 2 * spec.cw;
      cv.height = 2 * spec.ch;
      cv.style.setProperty('--ui-w', spec.cw + 'px');
      cv.setAttribute('aria-label', spec.name + ', ' + spec.w + ' by ' + spec.h);
      pic.appendChild(cv);
      tile.appendChild(pic);
      const text = DEV.el('div', 'dev-tile-text');
      text.appendChild(DEV.el('strong', 'dev-tile-name', spec.name));
      const size = DEV.el('span', 'dev-tile-size', spec.w + ' x ' + spec.h);
      text.appendChild(size);
      tile.appendChild(text);
      tile.appendChild(DEV.el('p', 'dev-tile-about', spec.about));
      const err = DEV.el('p', 'dev-tile-err');
      err.hidden = true;
      tile.appendChild(err);
      const foot = DEV.el('div', 'dev-tile-foot');
      const save = btn('Save', 'is-small');
      const t = { spec, canvas: cv, err, size };
      save.addEventListener('click', () => DEV.save(cv, 'ui-' + spec.id + '.png'));
      foot.appendChild(save);
      tile.appendChild(foot);
      grid.appendChild(tile);
      S.tiles.push(t);
    }
    card.appendChild(grid);
    return card;
  }

  /* ------------------------------------------------------------------ the tab */

  function stop() {
    if (S.timer) { G.clearInterval(S.timer); S.timer = 0; }
  }

  DEV.tab('ui', {
    title: 'UI',
    build(el) {
      S.root = el;
      S.figs = [];
      S.tiles = [];
      S.shown = null;
      el.classList.add('ui-tab');
      el.appendChild(sheetCard());
      el.appendChild(stretchCard());
      el.appendChild(menuCard());
    },
    ready() {
      const zone = document.getElementById('ui-drop');
      const input = document.getElementById('pack-file');
      if (zone && input) DEV.drop(zone, input);
      for (const t of S.tiles) paintTile(t);
      paintStretch();
    },
    show() {
      paintStretch();
      stop();
      S.timer = G.setInterval(poll, POLL_MS);
    },
    hide() {
      stop();
    },
  });
})();
