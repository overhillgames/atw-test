/* dev-music.js: the Music tab of the dev page (plan .plans/ltw-dev-page.md, step 5, contracts B, C, D and E).
   Three cards: battle music made in code (the pack page's own ids, filled by TWC.packPage.boot), the composers' tracks in the
   game, and "Try your own track". No DOM at load: only globalThis.TWC is read, DEV.data.music is set and DEV.tab is called. */
(function () {
  'use strict';
  const G = globalThis;
  const DEV = G.DEV;
  if (!DEV) return;

  // The three composer packs of www/slots/slots-music.js (97-122), names spelled as it spells them.
  // file: relative to www/ (slots-music.js writes ../assets/music/<file>.m4a relative to www/slots/).
  const COMPOSERS = [
    {
      id: 'christopherJosephUehlein', name: 'Christopher Joseph Uehlein',
      tracks: [
        { name: 'ATW Track 01 Original', file: 'assets/music/christopher-joseph-uehlein-track-1.m4a' },
        { name: 'ATW Track 02 Military Snare', file: 'assets/music/christopher-joseph-uehlein-track-2.m4a' },
      ],
    },
    {
      id: 'martinBiesecke', name: 'Martin Biesecke',
      tracks: [
        { name: 'Calm Stamets Point Theme', file: 'assets/music/martin-biesecke-track-1.m4a' },
        { name: 'Singularity Theme', file: 'assets/music/martin-biesecke-track-2.m4a' },
        { name: 'Martin Robot Combo', file: 'assets/music/martin-biesecke-track-3.m4a' },
      ],
    },
    {
      id: 'appalachianDeathTrap', name: 'Appalachian Death Trap',
      tracks: [
        { name: 'Oxford Cloth Pyscho', file: 'assets/music/appalachian-death-trap-track-1.m4a' },
        { name: 'Into the Wilderness', file: 'assets/music/appalachian-death-trap-track-2.m4a' },
        { name: 'Stars', file: 'assets/music/appalachian-death-trap-track-3.m4a' },
        { name: 'Faces be Damed', file: 'assets/music/appalachian-death-trap-track-4.m4a' },
      ],
    },
  ];
  DEV.data.music = { composers: COMPOSERS };

  const KEEP_LINE = 'Nothing is uploaded: it stays in your browser. Happy with it? Send the file to Baz.';

  // "What to send": quoted from Reference/docs/COMPOSER_GUIDANCE.md (sections 2, 3, 3.1 and 5), nothing added.
  const SEND = [
    ['Format', 'Game-ready file: M4A using AAC-LC, stereo, 96-128 kbps. Use 96 kbps for simpler or ambient mixes when quality holds up. Use 128 kbps for denser arrangements or tracks with prominent transients.'],
    ['Master', 'Master/source file: WAV or FLAC, 44.1 kHz or 48 kHz, stereo, 24-bit preferred if available. Master files are for archiving, not for the app.'],
    ['Length and loop', 'Recommended track length: 90-150 seconds per track. Loopable tracks are preferred. If a track is not loopable, provide a clean ending.'],
    ['Feel', 'Avoid long silent intros. Avoid extreme bass that competes with gameplay sounds. Avoid sudden loud peaks.'],
    ['Loudness', 'Current target: integrated loudness -18 LUFS, true peak ceiling -1.5 dBTP.'],
    ['Size', 'Short high-quality loops are preferable to long full-length songs. Each contributor may provide up to 3 tracks.'],
    ['File names', 'Lowercase, no spaces: {composer-id}-track-1.m4a, {composer-id}-track-2.m4a.'],
  ];

  function tunes() { const T = G.TWC; return T && T.slotsTune ? T.slotsTune : null; }
  function stopCode() { const T = tunes(); try { if (T && typeof T.stop === 'function') T.stop(); } catch (e) { /* ignore */ } }

  let root = null;
  let ownUrl = null;
  const st = { audio: null, info: null, loop: true };

  function allAudio() { return root ? Array.prototype.slice.call(document.querySelectorAll('audio')) : []; }
  function pauseAll(except) {
    for (const a of allAudio()) { if (a !== except) { try { a.pause(); } catch (e) { /* ignore */ } } }
  }

  function fmtSize(n) {
    if (n >= 1048576) return (Math.round(n / 104857.6) / 10) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  function fmtLen(s) {
    if (!isFinite(s)) return '';
    const m = Math.floor(s / 60), r = Math.round(s - m * 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function build(el) {
    root = el;
    DEV.onHush(hush);
    // 1. battle music made in code (the pack page fills tune-*)
    const c1 = DEV.el('div', 'dev-card');
    const h1 = DEV.el('div', 'dev-card-head');
    h1.appendChild(DEV.el('h2', null, 'Battle music made in code'));
    h1.appendChild(DEV.el('span', 'dev-badge in-game', 'In the game'));
    c1.appendChild(h1);
    const tracks = DEV.el('div', 'dev-switch'); tracks.id = 'tune-tracks';
    c1.appendChild(tracks);
    const about = DEV.el('p', 'dev-note'); about.id = 'tune-about';
    c1.appendChild(about);
    const btns = DEV.el('div', 'dev-bar'); btns.id = 'tune-buttons';
    c1.appendChild(btns);
    const vol = DEV.el('label', 'dev-slider');
    vol.appendChild(DEV.el('span', null, 'Music volume'));
    const range = DEV.el('input'); range.type = 'range'; range.min = '0'; range.max = '100'; range.value = '50';
    range.setAttribute('aria-label', 'Music volume');
    range.addEventListener('input', () => { const T = tunes(); if (T && typeof T.volume === 'function') T.volume(Number(range.value) / 100); });
    vol.appendChild(range);
    c1.appendChild(vol);
    const more = DEV.el('details');
    more.appendChild(DEV.el('summary', null, 'The parts and when they play'));
    const spec = DEV.el('p', 'dev-note'); spec.id = 'tune-spec';
    more.appendChild(spec);
    const table = DEV.el('table');
    const thead = DEV.el('thead'), hr = DEV.el('tr');
    for (const w of ['Part', 'What it is', 'When it plays', 'Length']) hr.appendChild(DEV.el('th', null, w));
    thead.appendChild(hr); table.appendChild(thead);
    const tb = DEV.el('tbody'); tb.id = 'tune-rows';
    table.appendChild(tb);
    more.appendChild(table);
    c1.appendChild(more);
    el.appendChild(c1);

    // 2. the composers' tracks
    const c2 = DEV.el('div', 'dev-card');
    const h2 = DEV.el('div', 'dev-card-head');
    h2.appendChild(DEV.el('h2', null, 'Composers\' tracks in the game'));
    h2.appendChild(DEV.el('span', 'dev-badge in-game', 'In the game'));
    c2.appendChild(h2);
    const grid = DEV.el('div', 'music-composers');
    for (const comp of COMPOSERS) {
      const blk = DEV.el('div', 'dev-card is-flat music-composer');
      blk.appendChild(DEV.el('h3', null, comp.name));
      const ul = DEV.el('ul', 'dev-rows');
      for (const t of comp.tracks) {
        const li = DEV.el('li', 'dev-row music-track');
        const main = DEV.el('div', 'dev-row-main');
        main.appendChild(DEV.el('strong', 'dev-row-name', t.name));
        li.appendChild(main);
        const a = DEV.el('audio', 'music-audio');
        a.controls = true; a.preload = 'none'; a.src = DEV.GAME + t.file;
        const wrap = DEV.el('div', 'dev-row-play');
        wrap.appendChild(a);
        li.appendChild(wrap);
        ul.appendChild(li);
      }
      blk.appendChild(ul);
      grid.appendChild(blk);
    }
    c2.appendChild(grid);
    el.appendChild(c2);

    // 3. try your own track
    const c3 = DEV.el('div', 'dev-card');
    c3.appendChild(DEV.el('h2', null, 'Try your own track'));
    const zone = DEV.el('label', 'dev-drop');
    zone.appendChild(DEV.el('strong', null, 'Drop a music file here'));
    const input = DEV.el('input'); input.type = 'file'; input.accept = 'audio/*';
    zone.appendChild(input);
    zone.appendChild(DEV.el('p', 'dev-note', KEEP_LINE));
    c3.appendChild(zone);
    DEV.drop(zone, input);

    const player = DEV.el('div', 'music-own'); player.hidden = true;
    const facts = DEV.el('p', 'music-facts');
    player.appendChild(facts);
    const own = DEV.el('audio', 'music-audio'); own.controls = true; own.loop = true;
    player.appendChild(own);
    const bar = DEV.el('div', 'dev-bar');
    const sw = DEV.el('button', 'dev-btn is-small is-plain', 'Loop: on');
    sw.type = 'button'; sw.setAttribute('aria-pressed', 'true');
    sw.addEventListener('click', () => {
      st.loop = !st.loop; own.loop = st.loop;
      sw.setAttribute('aria-pressed', st.loop ? 'true' : 'false');
      sw.textContent = st.loop ? 'Loop: on' : 'Loop: off';
    });
    bar.appendChild(sw);
    bar.appendChild(DEV.el('span', 'dev-note', 'Loop on lets you hear the seam where the end meets the start.'));
    player.appendChild(bar);
    c3.appendChild(player);
    st.audio = own; st.info = facts;

    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      if (!f) return;
      if (ownUrl) { try { URL.revokeObjectURL(ownUrl); } catch (e) { /* ignore */ } ownUrl = null; }
      ownUrl = URL.createObjectURL(f);
      own.src = ownUrl;
      own.loop = st.loop;
      player.hidden = false;
      const base = f.name + ', ' + fmtSize(f.size);
      facts.textContent = base;
      own.onloadedmetadata = () => { facts.textContent = base + ', ' + fmtLen(own.duration) + ' long'; };
      own.onerror = () => { facts.textContent = base + '. This browser cannot play that file.'; };
    });

    const send = DEV.el('details');
    send.appendChild(DEV.el('summary', null, 'What to send'));
    const ul = DEV.el('ul', 'dev-list');
    for (const row of SEND) {
      const li = DEV.el('li');
      li.appendChild(DEV.el('strong', null, row[0] + ': '));
      li.appendChild(document.createTextNode(row[1]));
      ul.appendChild(li);
    }
    send.appendChild(ul);
    send.appendChild(DEV.el('p', 'dev-note', 'From the game\'s composer guidance. ' + KEEP_LINE));
    c3.appendChild(send);
    el.appendChild(c3);

    // only one thing plays at a time. 'play' does not bubble, so listen in the capture phase.
    el.addEventListener('play', (ev) => {
      if (ev.target && ev.target.tagName === 'AUDIO') { pauseAll(ev.target); stopCode(); }
    }, true);
    // a click on the code-music buttons or the track picker stops every audio element
    el.addEventListener('click', (ev) => {
      const t = ev.target;
      if (t && t.closest && (t.closest('#tune-buttons') || t.closest('#tune-tracks'))) pauseAll(null);
    });
  }

  function hush() { if (root) pauseAll(null); }

  DEV.tab('music', {
    title: 'Music',
    build,
    hide() { pauseAll(null); },
  });
})();
