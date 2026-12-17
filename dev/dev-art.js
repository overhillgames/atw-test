/* dev-art.js: the Art pack tab of the dev page (plan .plans/ltw-dev-page.md, step 2; contracts B, C, D and E).

   What it shows, top to bottom: a slim bar (the pack picker, the Blank / Filled switch, the two sheet Save buttons and the main
   button "Play a match in this pack"); the stage (the whole sprite sheet, the played-back preview beside it at the same height,
   and a narrow column with the spec line and "Try your own sheet"); one card "Pack icon"; a closed <details> "What goes
   in each row". The pack page's own script (TWC.packPage.boot, called once by dev.js after every build) fills the ids of contract
   C, draws the pictures, plays the preview and reads the dropped files. This file adds only:
     - the highlight: pointing at a cell outlines it and the preview tile that plays it, pointing at a preview tile outlines it and
       its cells, and the spec line says what goes in the cell; a click pins it until the next click;
     - the match: a centred overlay that mounts the game's own match once (round five) and pauses it when closed;
     - which buttons the match wears: 'tower' (the game's own), except while the worn pack is the visitor's own and brought a UI sheet.

   DEV.data.art (contract E), set at load and usable with no DOM:
     spec(cell)        one line for a cell of TWC.packPage.layout().cells, built only from the cell's own fields (and whether the
                       preview plays it). Never empty.
     tileOf(cellName)  the first tile of layout().preview.tiles whose cells hold that name (a copy), or null (the flag, the dart,
                       the colour squares). guard_stand_2 is in two tiles (Stand and Strike): tileOf gives Stand; the highlight
                       outlines both.
     note(text)        the pack page's file note with every ask for a background left out (the game draws the ground itself);
                       '' for anything that is not a string; idempotent.

   NO DOM AT LOAD: at load this file reads globalThis.TWC, sets DEV.data.art and calls DEV.tab. No long dashes in this file. */
(function () {
  'use strict';
  const G = globalThis;
  const DEV = G.DEV;
  if (!DEV || typeof DEV !== 'object') return;

  const SAFE = 'Nothing is uploaded: it stays in your browser. Happy with it? Send the file to Baz.';
  const REST = 'Point at a cell to see what goes in it.';

  /* ------------------------------------------------------------------ the data (no DOM) */
  function packPage() { const T = G.TWC; return T && T.packPage && typeof T.packPage.layout === 'function' ? T.packPage : null; }

  // the layout, read once (layout() builds a fresh copy on every call; nothing this file reads from it changes)
  let LAY = null;
  function lay() {
    if (LAY) return LAY;
    const P = packPage();
    if (!P) return null;
    try { LAY = P.layout(); } catch (e) { LAY = null; }
    return LAY;
  }
  function tilesOf(name) {
    const L = lay();
    if (!L || !L.preview || !Array.isArray(L.preview.tiles)) return [];
    return L.preview.tiles.filter((t) => Array.isArray(t.cells) && t.cells.indexOf(name) >= 0);
  }
  function copyTile(t) { return Object.assign({}, t, { cells: t.cells.slice() }); }
  function tileOf(cellName) {
    if (typeof cellName !== 'string') return null;
    const list = tilesOf(cellName);
    return list.length ? copyTile(list[0]) : null;
  }

  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  function spec(cell) {
    if (!cell || typeof cell !== 'object') return 'A cell of the sheet.';
    const label = Array.isArray(cell.label) ? cell.label : [String(cell.name || 'A cell')];
    const colour = cell.kind === 'colour';
    const out = [];
    let head = colour ? 'Colour square: ' + (label[1] || label[0]) : label[0] + (label[1] ? ', ' + label[1] : '');
    if (isNum(cell.frames) && cell.frames > 1) head += ' of ' + cell.frames;
    out.push(head + '.');
    if (isNum(cell.w) && isNum(cell.h)) {
      const span = cell.h > 0 ? Math.max(1, Math.round(cell.w / cell.h)) : 1;
      let where = 'Cell ' + cell.w + ' x ' + cell.h;
      if (isNum(cell.row)) where += ', row ' + cell.row;
      if (isNum(cell.col)) where += span > 1 ? ', columns ' + cell.col + ' to ' + (cell.col + span - 1) : ', column ' + cell.col;
      out.push(where + '.');
    }
    if (Array.isArray(cell.order) && cell.order.length) out.push('Plays ' + cell.order.join(', ') + (isNum(cell.fps) ? ' at ' + cell.fps + ' a second' : '') + '.');
    else if (isNum(cell.fps) && isNum(cell.frames) && cell.frames > 1) out.push('Plays at ' + cell.fps + ' a second.');
    if (isNum(cell.feet)) out.push('Stands on the feet line.');
    if (cell.hand) out.push('Hand on the hand mark.');
    if (cell.pivot) out.push('Grip on the grip mark.');
    if (colour) out.push('One flat colour.');
    if (typeof cell.name === 'string' && packPage() && !tilesOf(cell.name).length) out.push(colour ? 'Used in a match.' : 'Shown in a match.');
    return out.join(' ');
  }

  // The pack page still speaks of a background; the game draws the ground itself, so the dev page rewrites those sentences.
  const NOT_USED = ': not used. The game draws the ground itself, so a pack has no background picture.';
  function note(text) {
    if (typeof text !== 'string') return '';
    return text
      .replace(/You can add a background \(\d+ x \d+\), an icon/g, 'You can add an icon')
      .replace(/No background yet: the match uses the game's own ground\./g, '')
      .replace(/: used as the background \(\d+ x \d+\)\./g, NOT_USED)
      .replace(/: a background is already chosen, so this one is left out\./g, NOT_USED)
      .replace(/A background is \d+ x \d+, an icon is/g, 'An icon is')
      .replace(/\s+/g, ' ')
      .trim();
  }

  DEV.data.art = { spec, tileOf, note };

  /* ------------------------------------------------------------------ the page (only from build, ready, show, hide and events) */
  const S = {
    el: {},              // elements by role
    sheetHl: null, prevHl: null,
    pinned: false,
    handle: null,        // the mounted match
    open: false,
    timer: null,
    uiNow: null,         // the UI this tab last put in force ('tower' | 'pack'), null before the first decision
    keyFn: null,
    back: null,          // the element that had focus before the overlay opened
  };

  function el(tag, cls, text) { return DEV.el(tag, cls, text); }
  function attrs(e, a) { for (const k of Object.keys(a)) e.setAttribute(k, a[k]); return e; }
  function kids(e, list) { for (const c of list) if (c) e.appendChild(c); return e; }
  function btn(cls, text, id) { const b = el('button', cls, text); b.type = 'button'; if (id) b.id = id; return b; }
  function canvas(id, w, h) { const c = el('canvas'); c.id = id; c.width = w; c.height = h; return c; }

  function build(root) {
    root.classList.add('art-tab');
    const E = S.el;

    // the slim bar
    const picks = attrs(el('div', 'dev-switch'), { role: 'group', 'aria-label': 'Pack' }); picks.id = 'pack-picks';
    const showBlank = attrs(btn('dev-chip', 'Blank template', 'sheet-show-blank'), { 'aria-pressed': 'false' });
    const showFilled = attrs(btn('dev-chip', 'Filled', 'sheet-show-filled'), { 'aria-pressed': 'true' });
    E.play = btn('dev-btn is-main', 'Play a match in this pack');
    const bar = kids(el('div', 'dev-bar art-bar'), [
      kids(el('div', 'art-bar-group'), [el('span', 'art-bar-word', 'Pack'), picks]),
      kids(el('div', 'art-bar-group'), [
        el('span', 'art-bar-word', 'Sheet'),
        kids(attrs(el('div', 'dev-switch'), { role: 'group', 'aria-label': 'Sheet' }), [showBlank, showFilled]),
        btn('dev-btn is-small is-plain', 'Save blank', 'save-sheet-blank'),
        btn('dev-btn is-small is-plain', 'Save filled', 'save-sheet-filled'),
      ]),
      kids(el('div', 'dev-bar-end'), [E.play]),
    ]);
    root.appendChild(bar);

    // the stage: sheet, preview, side column
    const blankBox = el('div', 'art-fill'); blankBox.id = 'sheet-blank-box'; blankBox.hidden = true;
    blankBox.appendChild(canvas('sheet-blank', 1536, 2048));
    const filledBox = el('div', 'art-fill'); filledBox.id = 'sheet-filled-box';
    filledBox.appendChild(canvas('sheet-filled', 1536, 2048));
    S.sheetHl = attrs(el('div', 'art-hl'), { 'aria-hidden': 'true' });
    E.sheetPic = kids(el('div', 'dev-pic art-pic art-sheet'), [blankBox, filledBox, S.sheetHl]);
    attrs(E.sheetPic, { role: 'img', 'aria-label': 'The sprite sheet, 1536 x 2048: six cells across, eight down' });

    const prevBox = el('div', 'art-fill'); prevBox.appendChild(canvas('preview', 344, 948));
    S.prevHl = attrs(el('div', 'art-hl'), { 'aria-hidden': 'true' });
    E.prevPic = kids(el('div', 'dev-pic art-pic art-prev'), [prevBox, S.prevHl]);
    attrs(E.prevPic, { role: 'img', 'aria-label': 'Every animation, played straight from the sheet' });

    E.specLine = attrs(el('p', 'art-spec-line', REST), { 'aria-live': 'polite' });
    E.pin = el('span', 'dev-badge art-pin', 'Pinned'); E.pin.hidden = true;
    const specCard = kids(el('div', 'dev-card is-flat art-spec'), [
      kids(el('div', 'art-spec-head'), [el('h4', null, 'This cell'), E.pin]),
      E.specLine,
    ]);
    const file = attrs(el('input'), { type: 'file', accept: 'image/*', multiple: '', 'aria-label': 'Choose up to three pictures' }); file.id = 'pack-file';
    E.drop = kids(el('label', 'dev-drop art-drop'), [
      el('strong', null, 'Try your own sheet'),
      file,
      el('p', 'dev-note', 'Drop it here, or choose it. Up to three pictures at once.'),
      el('p', 'dev-note', SAFE),
    ]);
    const fileNote = el('p', 'dev-note art-file-note', 'Sheet 1536 x 2048. Also: icon 256 x 256, UI sheet 1280 x 768.');
    fileNote.id = 'pack-file-note';
    // the pack page writes this note itself; keep every sentence it writes free of a background
    if (typeof G.MutationObserver === 'function') {
      new G.MutationObserver(() => {
        const next = note(fileNote.textContent);
        if (next !== fileNote.textContent) fileNote.textContent = next;
      }).observe(fileNote, { childList: true, characterData: true, subtree: true });
    }
    const picksNote = el('p', 'dev-note dev-muted'); picksNote.id = 'pack-picks-note';
    const side = kids(el('div', 'art-side'), [specCard, E.drop, fileNote, picksNote]);

    const stage = kids(el('div', 'art-stage'), [
      kids(el('div', 'art-col'), [E.sheetPic, el('p', 'art-cap', 'The sprite sheet')]),
      kids(el('div', 'art-col'), [E.prevPic, el('p', 'art-cap', 'Played from the sheet')]),
      side,
    ]);
    root.appendChild(stage);

    // the pack icon
    const iconBox = kids(el('div', 'art-pic-save art-icon'), [kids(el('div', 'dev-pic'), [canvas('icon', 256, 256)]), btn('dev-btn is-small is-plain', 'Save icon', 'save-icon')]);
    const groundNote = el('p', 'dev-note', 'A pack has no background picture. The game draws the ground itself in every pack: see The board on the ');
    const gameLink = el('a', null, 'Game art tab');
    gameLink.href = '#game';
    groundNote.appendChild(gameLink);
    groundNote.appendChild(document.createTextNode('.'));
    const iconCard = kids(el('div', 'dev-card art-icon-card'), [
      kids(el('div', 'dev-card-head'), [el('h2', null, 'Pack icon'), el('span', 'dev-badge by-pack')]),
      kids(el('div', 'art-icon-row'), [
        iconBox,
        kids(el('div', 'art-icon-text dev-stack'), [
          el('h3', null, 'Icon, 256 x 256'),
          el('p', 'dev-note', 'The Brute, the Grunt and the tower in one clump, on a tile in the pack\'s colour.'),
          el('p', 'dev-note', 'Players tap it to choose the pack, so it must read when small.'),
          groundNote,
        ]),
      ]),
    ]);
    root.appendChild(iconCard);

    // what goes in each row
    const rows = el('ul', 'dev-list'); rows.id = 'sheet-rows';
    const colours = el('ul', 'dev-list'); colours.id = 'colour-list';
    const more = kids(el('details', 'art-more'), [
      el('summary', null, 'What goes in each row'),
      rows,
      el('h4', 'art-more-h', 'The five colour squares'),
      colours,
    ]);
    root.appendChild(more);

    // the match overlay
    buildOverlay(root);

    // the highlight
    wirePointer(E.sheetPic, 'sheet');
    wirePointer(E.prevPic, 'preview');

    // the drop zone and the main button
    DEV.drop(E.drop, file);
    E.play.addEventListener('click', openMatch);
  }

  function buildOverlay(root) {
    const E = S.el;
    E.ov = attrs(el('div', 'art-match'), { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'art-match-title' });
    E.ov.hidden = true;
    E.close = btn('dev-btn is-small is-plain', 'Close');
    E.restart = btn('dev-btn is-small', 'Restart');
    E.phone = el('div', 'art-phone');
    E.uiLine = el('p', 'dev-note art-ui-line');
    const note = el('p', 'dev-note art-match-note'); note.id = 'pack-match-note';
    const title = el('h2', null, 'A match in this pack'); title.id = 'art-match-title';
    const panel = kids(el('div', 'dev-card art-match-panel'), [
      kids(el('div', 'dev-card-head'), [title, E.close]),
      E.phone,
      kids(el('div', 'dev-bar art-match-bar'), [E.restart, note]),
      E.uiLine,
    ]);
    E.ov.appendChild(panel);
    root.appendChild(E.ov);
    E.close.addEventListener('click', closeMatch);
    E.restart.addEventListener('click', () => { if (S.handle && typeof S.handle.restart === 'function') S.handle.restart(); });
    E.ov.addEventListener('click', (ev) => { if (ev.target === E.ov) closeMatch(); });
  }

  /* ------------------------------------------------------------------ the highlight */
  function cellAt(sx, sy) {
    const L = lay();
    if (!L) return null;
    const inside = (c) => sx >= c.x && sx < c.x + c.w && sy >= c.y && sy < c.y + c.h;
    for (const c of L.cells) if (inside(c)) return c;
    for (const c of L.unused || []) if (inside(c)) return c;
    return null;
  }
  function tileAt(px, py) {
    const L = lay();
    if (!L || !L.preview) return null;
    for (const t of L.preview.tiles) if (px >= t.x && px < t.x + t.w && py >= t.y && py < t.y + t.h) return t;
    return null;
  }
  function cellByName(name) { const L = lay(); return L ? L.cells.find((c) => c.name === name) || null : null; }

  // what a pointer at (clientX, clientY) over one of the two pictures points at: { cells, tiles, text } or null
  function pickAt(kind, box, x, y) {
    const L = lay();
    if (!L) return null;
    const r = box.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    const fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
    if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return null;
    if (kind === 'sheet') {
      const c = cellAt(fx * L.sheet.w, fy * L.sheet.h);
      if (!c) return null;
      if (c.kind === 'unused') return { cells: [c], tiles: [], text: 'Not used: leave this cell clear.' };
      return { cells: [c], tiles: tilesOf(c.name), text: spec(c) };
    }
    const t = tileAt(fx * L.preview.w, fy * L.preview.h);
    if (!t) return null;
    const cells = t.cells.map(cellByName).filter(Boolean);
    return { cells, tiles: [t], text: cells.length ? spec(cells[0]) : t.row + ', ' + t.word + '.' };
  }

  function boxAt(parent, x, y, w, h, W, H) {
    const b = el('div', 'art-hl-box');
    b.style.left = (x / W * 100) + '%';
    b.style.top = (y / H * 100) + '%';
    b.style.width = (w / W * 100) + '%';
    b.style.height = (h / H * 100) + '%';
    parent.appendChild(b);
  }
  function paint(sel) {
    const L = lay();
    for (const hl of [S.sheetHl, S.prevHl]) {
      if (!hl) continue;
      while (hl.firstChild) hl.removeChild(hl.firstChild);
      hl.classList.toggle('is-pinned', !!(sel && S.pinned));
    }
    S.el.pin.hidden = !(sel && S.pinned);
    if (!sel || !L) { S.el.specLine.textContent = REST; S.el.specLine.classList.remove('is-on'); return; }
    for (const c of sel.cells) boxAt(S.sheetHl, c.x, c.y, c.w, c.h, L.sheet.w, L.sheet.h);
    for (const t of sel.tiles) boxAt(S.prevHl, t.x, t.y, t.w, t.h, L.preview.w, L.preview.h);
    S.el.specLine.textContent = sel.text;
    S.el.specLine.classList.add('is-on');
  }

  function wirePointer(box, kind) {
    box.addEventListener('pointermove', (ev) => {
      if (S.pinned) return;
      paint(pickAt(kind, box, ev.clientX, ev.clientY));
    });
    box.addEventListener('pointerleave', () => { if (!S.pinned) paint(null); });
    box.addEventListener('click', (ev) => {
      const sel = pickAt(kind, box, ev.clientX, ev.clientY);
      if (S.pinned) { S.pinned = false; paint(sel); return; }
      if (!sel) return;
      S.pinned = true;
      paint(sel);
    });
  }

  /* ------------------------------------------------------------------ the match */
  function packsScript() { const T = G.TWC; return T && T.slotsPacks && typeof T.slotsPacks === 'object' ? T.slotsPacks : null; }

  // The game uses its own buttons ('tower'); only the visitor's own pack with a UI sheet of its own puts 'pack' in force.
  function decideUi() {
    const P = packsScript();
    let want = 'tower';
    try {
      const w = P && typeof P.worn === 'function' ? P.worn() : null;
      const id = w && w.you ? w.you.id : null;
      if (id === 'yours' && typeof P.list === 'function') {
        const entry = P.list().find((p) => p.id === id);
        if (entry && entry.ui === true) want = 'pack';
      }
    } catch (e) { want = 'tower'; }
    if (want !== S.uiNow && P && typeof P.setUi === 'function') {
      try { P.setUi(want); S.uiNow = want; } catch (e) { /* the match keeps the UI it had */ }
    }
    S.el.uiLine.textContent = S.uiNow === 'pack'
      ? 'Buttons and cards: from your UI sheet.'
      : 'Buttons and cards: the game\'s own. A UI sheet shows only with your own sheet.';
  }

  function mount() {
    const T = G.TWC, E = S.el;
    const M = T && T.slotsModes && T.slotsModes[DEV.SYSTEM];
    if (!M || !M.runnable || typeof T.mount !== 'function') {
      E.uiLine.textContent = 'The match needs the game scripts, and they did not load.';
      E.uiLine.classList.add('is-warn');
      return;
    }
    S.handle = T.mount(E.phone, M.runnable, { look: 'toy', seed: 1, loop: false, controls: false, caption: false, frame: false, label: 'A match in the chosen pack' });
    const cv = S.handle && S.handle.root && typeof S.handle.root.querySelector === 'function' ? S.handle.root.querySelector('canvas') : null;
    // keep the pointer on the canvas while a finger or the mouse is down, so a drag that leaves it still ends there
    if (cv) cv.addEventListener('pointerdown', (ev) => { try { if (typeof cv.setPointerCapture === 'function') cv.setPointerCapture(ev.pointerId); } catch (e) { /* no capture here */ } });
  }

  function openMatch() {
    const E = S.el;
    if (S.open || !E.ov) return;
    S.open = true;
    S.back = document.activeElement;
    E.ov.hidden = false;
    decideUi();
    if (!S.handle) mount();
    else if (typeof S.handle.resume === 'function') S.handle.resume();
    S.timer = setInterval(decideUi, 500);
    S.keyFn = (ev) => { if (ev.key === 'Escape' || ev.key === 'Esc') { ev.preventDefault(); closeMatch(); } };
    document.addEventListener('keydown', S.keyFn);
    try { E.close.focus(); } catch (e) { /* no focus */ }
  }

  function closeMatch() {
    const E = S.el;
    if (!S.open) return;
    S.open = false;
    E.ov.hidden = true;
    if (S.handle && typeof S.handle.pause === 'function') S.handle.pause();
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    if (S.keyFn) { document.removeEventListener('keydown', S.keyFn); S.keyFn = null; }
    // back to the game's own buttons, so nothing else on the page wears a pack's UI
    const P = packsScript();
    if (S.uiNow === 'pack' && P && typeof P.setUi === 'function') { try { P.setUi('tower'); S.uiNow = 'tower'; } catch (e) { /* keep going */ } }
    const back = S.back && typeof S.back.focus === 'function' ? S.back : E.play;
    S.back = null;
    try { back.focus(); } catch (e) { /* no focus */ }
  }

  function ready() {
    const P = packPage();
    if (P && typeof P.draw === 'function') P.draw({ sheet: 'filled' });
  }

  DEV.tab('art', {
    title: 'Art pack',
    build,
    ready,
    hide() { closeMatch(); },
  });
})();
