/* dev.js: the shell of the dev page (plan .plans/ltw-dev-page.md, contracts A, B and D). It holds no tab content.

   FOR TAB BUILDERS: THE DEV API (globalThis.DEV, made when this file loads)

     DEV.GAME          where the game's files are (DEV_GAME from base.js), always ending with '/'. Locally "../www/".
                       A game file's address is DEV.GAME + 'assets/music/x.m4a' (paths relative to www/).
     DEV.SYSTEM        'round5', the rules the game plays.       DEV.BOARD_LANE   240, the house board's lane.
     DEV.data          {}: each tab file sets DEV.data.<its id> AT LOAD (plain data and pure functions, contract E).
     DEV.tab(id, def)  registers a tab. id: 'art' | 'game' | 'sound' | 'music' | 'ui'. def: { title, build(el), ready(),
                       show(), hide() }, all but title optional. Call it at load; boot builds every tab in the order
                       art, game, sound, music, ui. build(el) gets the empty <section id="dev-tab-<id>" class="dev-tab">.
                       title is the section's label and the name on its error card (the header buttons keep fixed names).
     DEV.go(id)        shows that tab, hides the others (the `hidden` attribute), sets location.hash, calls the old tab's
                       hide() then the new tab's show(). An unknown id means 'art'. Going to the tab already shown does nothing.
     DEV.current       id of the shown tab (null before boot).
     DEV.ready         true when every build() and ready() has run (html also gets class 'dev-ready').
     DEV.errors        'tab id: message' for every build, ready, show or hide that threw. That tab gets an error card
                       at its top; the other tabs carry on. Shell problems are filed as 'shell: message'.
     DEV.el(tag, cls, text)   document.createElement(tag), className cls (when given), textContent text (when not null).
     DEV.save(canvas, fileName)  downloads the canvas as a PNG (toBlob and a temporary <a download>). Returns false on failure.
     DEV.drop(zone, input)    makes zone a drag and drop target for the file <input>: a drop sets input.files and dispatches
                       'change' (bubbles) on the input; zone has class 'is-over' while files are dragged over it.
     DEV.sound(fn)     call from a click: TWC.slotsSfx.unlock(), resumes a suspended audio context, then returns fn().
     DEV.onHush(fn)    registers fn for "Stop sound".
     DEV.hush()        what "Stop sound" in the header does: every onHush fn, then TWC.slotsTune.stop(), TWC.fxTakes.hush(),
                       TWC.sparkTakes.hush(), and pauses every <audio> on the page.

   Boot (DOMContentLoaded): (1) no globalThis.TWC: one plain message naming DEV.GAME, stop; (2) the game switches below;
   (3) one section per tab id in order, build(section), a tab that never registered gets a "Not built yet" card;
   (4) TWC.packPage.boot(document) once (it fills the ids of contract C, so they must exist after step 3);
   (5) each tab's ready(); (6) route: #art #game #sound #music #ui, anything else #art, and on every hashchange;
   (7) DEV.ready = true, class dev-ready on <html>.

   NO DOM AT LOAD. This file and every tab file touch document, window, location or a canvas only inside functions that run
   from DOMContentLoaded, build, ready, show, hide or an event. At load a file may only read globalThis.TWC, set DEV.data.<id>
   and call DEV.tab(...). That is what lets tools/check-dev.mjs load every file in bare Node.

   The shared classes (styled in dev.css, listed at its top): dev-card, dev-btn (is-main, is-on, is-plain, is-small, is-stop),
   dev-chip, dev-badge (by-game, by-pack, in-game), dev-drop, dev-tile, dev-row, dev-play, dev-note, dev-grid, dev-pic, and the
   helpers listed in dev.css. The line every "try your own file" place carries:
     "Nothing is uploaded: it stays in your browser. Happy with it? Send the file to Baz."
*/
(function () {
  'use strict';
  const G = globalThis;
  const IDS = ['art', 'game', 'sound', 'music', 'ui'];
  const NAMES = { art: 'Art pack', game: 'Game art', sound: 'Sound', music: 'Music', ui: 'UI' };

  const gameAt = (() => {
    const g = typeof G.DEV_GAME === 'string' && G.DEV_GAME ? G.DEV_GAME : '../www/';
    return g.endsWith('/') ? g : g + '/';
  })();

  const defs = {};          // id -> def, as registered
  const sections = {};      // id -> <section>, after boot
  const hushers = [];       // DEV.onHush fns
  let booted = false;
  let wanted = null;        // a go() asked for before boot

  const isFn = (f) => typeof f === 'function';
  const msgOf = (e) => (e && e.message ? e.message : String(e));
  function twc() { return G.TWC && typeof G.TWC === 'object' ? G.TWC : null; }
  function titleOf(id) { const d = defs[id]; return d && typeof d.title === 'string' && d.title ? d.title : NAMES[id] || id; }
  function log(e) { try { if (G.console && isFn(G.console.error)) G.console.error(e); } catch (x) { /* never throws */ } }

  // files an error: 'id: message' in DEV.errors, and an error card at the top of that tab when it has a section
  function fail(id, phase, e) {
    const line = id + ': ' + (phase ? phase + ': ' : '') + msgOf(e);
    DEV.errors.push(line);
    log(e);
    const sec = sections[id];
    if (sec && typeof document !== 'undefined') {
      try {
        const card = el('div', 'dev-card is-error');
        card.appendChild(el('h2', null, titleOf(id) + ' hit a problem'));
        card.appendChild(el('p', 'dev-note', 'The other tabs still work. Tell Baz what you did just before this showed.'));
        card.appendChild(el('code', 'dev-code', line));
        sec.insertBefore(card, sec.firstChild);
      } catch (x) { log(x); }
    }
  }
  // runs def[phase] for tab id, filing a throw; true when it ran with no throw (or there was nothing to run)
  function call(id, phase, arg) {
    const d = defs[id];
    if (!d || !isFn(d[phase])) return true;
    try { d[phase](arg); return true; } catch (e) { fail(id, phase, e); return false; }
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = String(text);
    return e;
  }

  function tab(id, def) {
    if (IDS.indexOf(id) < 0) { DEV.errors.push('shell: DEV.tab: unknown tab id ' + String(id)); return; }
    defs[id] = def && typeof def === 'object' ? def : {};
    // registered after boot: build it in place of its "Not built yet" card
    if (booted && sections[id]) {
      const sec = sections[id];
      while (sec.firstChild) sec.removeChild(sec.firstChild);
      sec.setAttribute('aria-label', titleOf(id));
      if (call(id, 'build', sec)) call(id, 'ready');
      if (DEV.current === id) call(id, 'show');
    }
  }

  function markTabs(id) {
    if (typeof document === 'undefined') return;
    for (const t of IDS) {
      const b = document.getElementById('dev-tabbtn-' + t);
      if (!b) continue;
      b.setAttribute('aria-selected', t === id ? 'true' : 'false');
      b.classList.toggle('is-on', t === id);
    }
  }

  function go(id) {
    if (IDS.indexOf(id) < 0) id = 'art';
    if (!booted) { wanted = id; return; }
    const old = DEV.current;
    if (old !== id) {
      for (const t of IDS) if (sections[t]) sections[t].hidden = t !== id;
      DEV.current = id;
      markTabs(id);
      if (old) call(old, 'hide');
      call(id, 'show');
    }
    try { if (G.location && G.location.hash !== '#' + id) G.location.hash = id; } catch (e) { log(e); }
  }

  function save(canvas, fileName) {
    if (!canvas || typeof document === 'undefined') return false;
    const name = typeof fileName === 'string' && fileName ? fileName : 'picture.png';
    const send = (url, revoke) => {
      const a = el('a');
      a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { a.remove(); if (revoke) { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } } }, 2000);
    };
    const who = DEV.current || 'shell';
    try {
      if (isFn(canvas.toBlob)) {
        canvas.toBlob((blob) => {
          try {
            if (blob) send(URL.createObjectURL(blob), true);
            else send(canvas.toDataURL('image/png'), false);
          } catch (e) { fail(who, 'save', e); }
        }, 'image/png');
      } else send(canvas.toDataURL('image/png'), false);
      return true;
    } catch (e) { fail(who, 'save', e); return false; }
  }

  function hasFiles(ev) {
    const dt = ev && ev.dataTransfer;
    if (!dt || !dt.types) return false;
    for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === 'Files') return true;
    return false;
  }
  function drop(zone, input) {
    if (!zone || !input || !isFn(zone.addEventListener)) return;
    let depth = 0;
    const off = () => { depth = 0; zone.classList.remove('is-over'); };
    zone.addEventListener('dragenter', (ev) => {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      depth++;
      zone.classList.add('is-over');
    });
    zone.addEventListener('dragover', (ev) => {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      zone.classList.add('is-over');
    });
    zone.addEventListener('dragleave', () => {
      depth = Math.max(0, depth - 1);
      if (!depth) zone.classList.remove('is-over');
    });
    zone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      off();
      const files = ev.dataTransfer && ev.dataTransfer.files;
      if (!files || !files.length) return;
      try { input.files = files; } catch (e) {
        try {
          const dt = new G.DataTransfer();
          for (let i = 0; i < files.length; i++) dt.items.add(files[i]);
          input.files = dt.files;
        } catch (x) { fail(DEV.current || 'shell', 'drop', x); return; }
      }
      input.dispatchEvent(new G.Event('change', { bubbles: true }));
    });
  }

  function sound(fn) {
    const T = twc(), S = T && T.slotsSfx;
    try { if (S && isFn(S.unlock)) S.unlock(); } catch (e) { log(e); }
    try {
      const c = S && isFn(S.context) ? S.context() : null;
      if (c && c.state === 'suspended' && isFn(c.resume)) {
        const p = c.resume();
        if (p && isFn(p.catch)) p.catch(log);
      }
    } catch (e) { log(e); }
    if (!isFn(fn)) return undefined;
    try { return fn(); } catch (e) { fail(DEV.current || 'shell', 'sound', e); return undefined; }
  }

  function onHush(fn) { if (isFn(fn)) hushers.push(fn); }
  function hush() {
    for (const fn of hushers.slice()) { try { fn(); } catch (e) { log(e); } }
    const T = twc();
    if (T) {
      try { if (T.slotsTune && isFn(T.slotsTune.stop)) T.slotsTune.stop(); } catch (e) { log(e); }
      try { if (T.fxTakes && isFn(T.fxTakes.hush)) T.fxTakes.hush(); } catch (e) { log(e); }
      try { if (T.sparkTakes && isFn(T.sparkTakes.hush)) T.sparkTakes.hush(); } catch (e) { log(e); }
    }
    if (typeof document !== 'undefined') {
      const list = document.querySelectorAll('audio');
      for (let i = 0; i < list.length; i++) { try { list[i].pause(); } catch (e) { log(e); } }
    }
  }

  const DEV = {
    GAME: gameAt,
    SYSTEM: 'round5',
    BOARD_LANE: 240,
    data: {},
    tab,
    go,
    current: null,
    ready: false,
    errors: [],
    el,
    save,
    drop,
    sound,
    onHush,
    hush,
  };
  G.DEV = DEV;

  /* ------------------------------------------------------------------ boot (only with a document) */

  // Contract A: the switches the game's own boot sets (www/slots/slots-app.js 405, 408, 432, 1554-1570), each guarded
  function gameSwitches(T) {
    const step = (what, fn) => { try { fn(); } catch (e) { DEV.errors.push('shell: ' + what + ': ' + msgOf(e)); log(e); } };
    DEV.SYSTEM = 'round5';
    DEV.BOARD_LANE = 240;
    const V = T.slotsView;
    step('board', () => {
      if (V && typeof V === 'object' && V.boardLive && typeof V.boardLive === 'object' && V.BOARD_NEW && typeof V.BOARD_NEW === 'object') {
        V.boardLive.base = Object.freeze(Object.assign({ laneW: DEV.BOARD_LANE }, V.BOARD_NEW));
      }
    });
    step('flags', () => {
      if (V && typeof V === 'object' && V.FEEL && typeof V.FEEL === 'object' && V.FEEL.flags && typeof V.FEEL.flags === 'object') {
        V.FEEL.flags.on = true;
      }
    });
    step('roster', () => { if (T.slotsRoster && isFn(T.slotsRoster.apply)) T.slotsRoster.apply(); });
    step('ui', () => { if (T.slotsPacks && isFn(T.slotsPacks.setUi)) T.slotsPacks.setUi('tower'); });
  }

  function showBuild() {
    const out = document.getElementById('dev-build');
    if (!out) return;
    const B = G.ATW_BUILD;
    out.textContent = B && typeof B.label === 'string' && B.label ? 'Game build: ' + B.label : '';
  }

  function notBuilt(sec, id) {
    const card = el('div', 'dev-card dev-empty');
    card.appendChild(el('h2', null, titleOf(id) + ': not built yet'));
    card.appendChild(el('p', 'dev-note', 'This part of the page is still to come.'));
    sec.appendChild(card);
  }

  function noGame(main) {
    const line = 'The game did not load. This page looks for it at ' + gameAt + '.';
    DEV.errors.push('shell: ' + line);
    log(line);
    document.documentElement.classList.add('dev-failed');
    const card = el('div', 'dev-card is-error');
    card.appendChild(el('h2', null, 'The game did not load'));
    card.appendChild(el('p', null, 'This page looks for the game\'s files at ' + gameAt + ' (next to this folder).'));
    card.appendChild(el('p', 'dev-note', 'Open dev/index.html from inside the game\'s folder, or reload the page.'));
    main.appendChild(card);
  }

  function route() {
    let h = '';
    try { h = String(G.location.hash || '').replace(/^#/, ''); } catch (e) { h = ''; }
    go(IDS.indexOf(h) >= 0 ? h : 'art');
  }

  function boot() {
    if (booted) return;
    const main = document.getElementById('dev-main') || document.body;
    showBuild();
    const hushBtn = document.getElementById('dev-hush');
    if (hushBtn) hushBtn.addEventListener('click', hush);

    // a file dropped outside a drop zone must not open in the tab and replace the page
    G.addEventListener('dragover', (ev) => { if (!ev.defaultPrevented) { ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'none'; } });
    G.addEventListener('drop', (ev) => { ev.preventDefault(); });

    // (1) the game
    const T = twc();
    if (!T) { noGame(main); return; }
    // (2) the switches
    gameSwitches(T);
    // (3) the sections, in order
    booted = true;
    for (const id of IDS) {
      const sec = el('section', 'dev-tab');
      sec.id = 'dev-tab-' + id;
      sec.hidden = true;
      sec.setAttribute('role', 'tabpanel');
      sec.setAttribute('aria-labelledby', 'dev-tabbtn-' + id);
      sec.setAttribute('aria-label', titleOf(id));
      main.appendChild(sec);
      sections[id] = sec;
      if (defs[id]) call(id, 'build', sec);
      else notBuilt(sec, id);
    }
    // (4) the pack page, once
    try {
      if (T.packPage && isFn(T.packPage.boot)) T.packPage.boot(document);
    } catch (e) { DEV.errors.push('shell: pack page: ' + msgOf(e)); log(e); }
    // (5) ready
    for (const id of IDS) if (defs[id]) call(id, 'ready');
    // the header's tab buttons
    for (const id of IDS) {
      const b = document.getElementById('dev-tabbtn-' + id);
      if (b) b.addEventListener('click', () => go(id));
    }
    // (6) route
    if (wanted) { const w = wanted; wanted = null; go(w); } else route();
    G.addEventListener('hashchange', route);
    // (7) ready
    DEV.ready = true;
    document.documentElement.classList.add('dev-ready');
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else setTimeout(boot, 0);
  }
})();
