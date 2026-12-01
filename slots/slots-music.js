/* Tower slots inside the game: slots-music.js, the music player (TWC.slotsMusic) and the 'music' screen. Plan
   .plans/ltw-tower-slots-full-ui.md, step 6; the sound effects row added by .plans/ltw-slots-run-1-sound-no-big-pack-page.md,
   step 8; the first code-made track taken off the list by .plans/ltw-slots-music-composer-default.md, step 1; the two code-made
   battle tracks put on the list by .plans/ltw-slots-battle-tracks.md, step 5 (2026-12-01); the first code-made track made the
   default by .plans/ltw-slots-siege-default.md, step 2 (2026-12-01). Loaded after slots-app.js and
   slots-ui.js (see the header of slots-app.js), and after the two synced sound scripts slots-sfx.js (TWC.slotsSfx) and
   slots-tune.js (TWC.slotsTune).

   A classic script on the one global TWC. Nothing here runs at load: no audio element is made, no DOM is touched, nothing is
   drawn, and neither sound script is called. Deterministic: no system random, no wall clock, no network. Every use of
   TWC.slotsSfx and TWC.slotsTune is behind a typeof guard, so a page without them still plays the composer packs.

   TWO KINDS OF MUSIC, NEVER BOTH AT ONCE. The composer packs play on one audio element. The code-made tracks are made live with
   WebAudio by slots-tune.js (TWC.slotsTune), which plays one track at a time and reacts to the match (the session in
   slots-view.js, also synced, drives it by itself: match('begin') at every match start, set(...) every step, match('end', won)).
   The choice decides which of the two may sound: under a code-made track the element is paused and the tune is set to that
   track and switched on; under a composer pack or Off the tune is switched off and stopped (setOn(false) and stop()), and while
   it is off it schedules no note, so a match start cannot play it under a composer's track.

   THE DATA. PACKS is a copy, as data, of MUSIC_PACK_OPTIONS in ../game/03-config.js (the unlocked packs only, in the game's
   order, with the game's display names), with every src made relative to this folder (../assets/music/...). The game's file is
   neither loaded nor edited here; tools/check-slots.mjs proves the two lists match. The game's default pack is
   christopherJosephUehlein and its default volume 50 of 100, which is 'mid' here; the volume is the default here too, and the
   pack is the fallback default here (see below).

   THE CODE-MADE CHOICES. Read at call time from TWC.slotsTune.TRACKS ({ id, name, ... }, in the tune's order: today Siege,
   then War drums), and only when the tune script is there with setTrack, setOn, start and stop; otherwise there are none. A
   choice id is 'tune:' + the track's id (for example 'tune:siege'); it is a good choice only while that track exists.

   THE DEFAULT (defaultPack(), read at call time): the first code-made track, today Siege ('tune:siege'), the designer's pick on
   2026-12-01; when the tune script is missing or offers no track, the composer pack christopherJosephUehlein. History: from
   2026-11-30 to 2026-12-01 the list had one code-made choice, 'synth' ("Toy battle (made in code)"), then the default; it was
   taken off on 2026-12-01, when the default went back to christopherJosephUehlein, and a stored 'synth' reads as the default;
   later that day the first code-made track became the default.

   TWC.slotsMusic = {
     packs                  (getter) a fresh copy of PACKS: [{ id, name, tracks: [{ title, src }] }]
     state()                { pack: a pack id | 'tune:<track id>' | 'off', volume: 'low' | 'mid' | 'high', sfx: boolean,
                            track: index, playing, unlocked }; track is the element's track index; playing is the tune's (on and
                            running) under a code-made choice, the audio element's otherwise
     choose(id)             'off' stops both and remembers; a pack id switches the tune off and stops it, then starts that pack
                            from track 0 (or keeps playing when it is already the pack in play); a code-made choice pauses the
                            element, sets the tune to that track, switches it on and, once unlocked, starts it (a switch between
                            tracks restarts the loop on the new one). Unknown ids are ignored. Before unlock it only stores the
                            choice and applies it to the tune (on or off, the track), starting nothing
     volume(level)          'low' | 'mid' | 'high' (0.2, 0.5, 0.8): the element's volume, slotsTune.volume and slotsSfx.level, all
                            from the same number; unknown levels are ignored
     sfx(on)                the sound effects on (true) or off (false): stored as music.sfx and handed to slotsSfx.setOn
     apply()                applies the stored choice without making or starting anything: the levels, slotsSfx.setOn, and the
                            tune (its track and on under a code-made choice; off and stopped otherwise). Called by the app in boot,
                            and by unlock
     unlock()               the first call (a user gesture, from the app, after slotsSfx.unlock()) creates the one audio element
                            through audioFactory (exactly one call), applies the choice and starts it: the tune for a code-made
                            choice (the element is not played), the pack for a pack, nothing for 'off'. Later calls make no second
                            element; they start the tune again when a code-made track is the choice and the tune is not running,
                            and otherwise only retry a play() that the browser rejected
     audioFactory()         returns an audio element; replaceable (a test passes a fake). Default: new Audio(), looked up only when
                            called
   }
   Tracks of a pack play in order and loop back to the first: 'ended' advances, 'error' skips to the next track, and when every
   track of the pack has failed in a row the player stops quietly. A rejected play() leaves playing false and never throws. The
   music keeps playing across the app's screens (the page never reloads between them); leaving the Music screen does not stop it.

   THE STORE KEY (owner: this file): music { pack: a pack id | 'tune:<track id>' | 'off', volume: 'low' | 'mid' | 'high',
   sfx: boolean }, read and written through TWC.slotsApp.store. With no stored value the choice is { pack: the default (the
   first code-made track, else 'christopherJosephUehlein'), volume: 'mid', sfx: true }; a stored pack that is not a good choice
   ('synth', a 'tune:' id whose track does not exist, anything else) reads as that default, and the stored value is not
   rewritten until the player chooses something; a stored good choice (a composer pack, 'off', either track) is kept as it is; a
   stored object with no sfx (written before the effects existed) means sfx on.

   THE SCREEN 'music' (back 'menu'): a list screen with the title "Music", one small line (what is playing: "Now playing: " and the
   track's title or the code-made track's name), "Off", one row per code-made track ("<name> (made in code)"), one row per pack
   (the current choice selected), then Low, Mid and High side by side on one row (three separate buttons, each 80 wide and 44
   tall, 8 px apart) and last "Sound effects: on" or "Sound effects: off". Every row is 44 tall with 6 px between rows (ROW_H,
   ROW_GAP). The levels share one row because ten stacked rows do not fit: with eight rows the screen fits the 360 x 640 canvas
   with the last button at least 16 px above the panel's bottom (tools/check-slots.mjs asserts it). slotsUI.column stacks or
   pairs only, so the row is Mid placed by the list screen (centred, 80 wide) with Low and High beside it, added by this file to
   the layout, the targets, the taps and the drawing. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const PACKS = [
    {
      id: 'christopherJosephUehlein', name: 'Christopher Joseph Uehlein',
      tracks: [
        { title: 'ATW Track 01 Original', src: '../assets/music/christopher-joseph-uehlein-track-1.m4a' },
        { title: 'ATW Track 02 Military Snare', src: '../assets/music/christopher-joseph-uehlein-track-2.m4a' },
      ],
    },
    {
      id: 'martinBiesecke', name: 'Martin Biesecke',
      tracks: [
        { title: 'Calm Stamets Point Theme', src: '../assets/music/martin-biesecke-track-1.m4a' },
        { title: 'Singularity Theme', src: '../assets/music/martin-biesecke-track-2.m4a' },
        { title: 'Martin Robot Combo', src: '../assets/music/martin-biesecke-track-3.m4a' },
      ],
    },
    {
      id: 'appalachianDeathTrap', name: 'Appalachian Death Trap',
      tracks: [
        { title: 'Oxford Cloth Pyscho', src: '../assets/music/appalachian-death-trap-track-1.m4a' },
        { title: 'Into the Wilderness', src: '../assets/music/appalachian-death-trap-track-2.m4a' },
        { title: 'Stars', src: '../assets/music/appalachian-death-trap-track-3.m4a' },
        { title: 'Faces be Damed', src: '../assets/music/appalachian-death-trap-track-4.m4a' },
      ],
    },
  ];
  // the composer pack that is the default when the tune script offers no track (see defaultPack)
  const FALLBACK_PACK = 'christopherJosephUehlein';
  const DEFAULT_VOLUME = 'mid';
  const LEVELS = { low: 0.2, mid: 0.5, high: 0.8 };
  const LEVEL_LABELS = [['low', 'Low'], ['mid', 'Mid'], ['high', 'High']];
  // the screen's rows: every button 44 tall (the smallest a canvas button may be) with 6 px between them; Low, Mid and High share
  // one row, each LEVEL_W wide and LEVEL_GAP_X apart (three of them span 256, the width of the other rows)
  const ROW_H = 44, ROW_GAP = 6, LEVELS_GAP = 6, LEVEL_W = 80, LEVEL_GAP_X = 8;
  const TUNE_PREFIX = 'tune:';

  function isFn(v) { return typeof v === 'function'; }
  function copyPacks() { return PACKS.map((p) => ({ id: p.id, name: p.name, tracks: p.tracks.map((t) => ({ title: t.title, src: t.src })) })); }
  function packOf(id) { for (const p of PACKS) if (p.id === id) return p; return null; }
  function goodPack(id) { return id === 'off' || !!packOf(id) || !!trackOf(id); }
  function goodLevel(l) { return typeof l === 'string' && Object.prototype.hasOwnProperty.call(LEVELS, l); }

  // The two synced sound scripts, each only when it is there with the functions used here.
  function tune() {
    const t = typeof TWC.slotsTune === 'object' && TWC.slotsTune ? TWC.slotsTune : null;
    return t && isFn(t.setOn) && isFn(t.stop) ? t : null;
  }
  // The code-made choices, read at call time: [{ id: 'tune:<track id>', track: <track id>, name }], none when the tune script,
  // the functions a choice needs or its TRACKS list are missing.
  function tuneChoices() {
    const t = tune();
    if (!t || !isFn(t.setTrack) || !isFn(t.start)) return [];
    let list = null;
    try { list = t.TRACKS; } catch (e) { list = null; }
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const tr of list) {
      if (tr && typeof tr === 'object' && typeof tr.id === 'string' && tr.id !== '') {
        out.push({ id: TUNE_PREFIX + tr.id, track: tr.id, name: typeof tr.name === 'string' && tr.name ? tr.name : tr.id });
      }
    }
    return out;
  }
  // The default choice, read at call time: the first code-made track ('tune:' + the first id of TWC.slotsTune.TRACKS) when the
  // tune script offers one, else the composer pack FALLBACK_PACK.
  function defaultPack() {
    const list = tuneChoices();
    return list.length ? list[0].id : FALLBACK_PACK;
  }
  // The code-made choice an id names, or null (a pack id, 'off', or a track that does not exist).
  function trackOf(id) {
    if (typeof id !== 'string' || id.indexOf(TUNE_PREFIX) !== 0) return null;
    for (const c of tuneChoices()) if (c.id === id) return c;
    return null;
  }
  // The tune is sounding as far as this file can tell: switched on and running (it is silent without an audio context).
  function tunePlaying() {
    const t = tune();
    if (!t || t.on !== true || !isFn(t.state)) return false;
    try { const s = t.state(); return !!(s && s.running === true); } catch (e) { return false; }
  }
  function sfxApi() {
    const f = typeof TWC.slotsSfx === 'object' && TWC.slotsSfx ? TWC.slotsSfx : null;
    return f && isFn(f.setOn) && isFn(f.level) ? f : null;
  }
  function tuneCall(name, arg) {
    const t = tune();
    if (!t || !isFn(t[name])) return undefined;
    try { return t[name](arg); } catch (e) { return undefined; }
  }

  /* ------------------------------------------------------------------ the stored choice */

  // Memory stand-in for the case where slots-app.js is missing (the store key would otherwise have nowhere to live).
  let memChoice = null;
  function storeOf() {
    const a = TWC.slotsApp;
    return a && a.store && isFn(a.store.get) && isFn(a.store.set) ? a.store : null;
  }
  function readChoice() {
    let v = null;
    const st = storeOf();
    if (st) { try { v = st.get('music', null); } catch (e) { v = null; } } else v = memChoice;
    const pack = v && typeof v === 'object' && goodPack(v.pack) ? v.pack : defaultPack();
    const volume = v && typeof v === 'object' && goodLevel(v.volume) ? v.volume : DEFAULT_VOLUME;
    const sfx = !(v && typeof v === 'object' && v.sfx === false);      // missing (or anything but false) means on
    return { pack, volume, sfx };
  }
  function writeChoice(c) {
    const v = { pack: c.pack, volume: c.volume, sfx: c.sfx !== false };
    const st = storeOf();
    if (st) { try { st.set('music', v); } catch (e) { /* ignore */ } } else memChoice = v;
  }

  /* ------------------------------------------------------------------ the player */

  // P: el the one audio element (null until unlock), unlocked, live (a pack is meant to be playing), pack (the pack in play),
  // track, playing, fails (errors in a row), token (which load a play() result belongs to), rejected (the last play() was refused).
  const P = { el: null, unlocked: false, live: false, pack: null, track: 0, playing: false, fails: 0, token: 0, rejected: false };

  // The level of all three from one number: the element, the tune's music bus and the effects bus.
  function applyLevels() {
    const v = LEVELS[readChoice().volume];
    if (P.el) { try { P.el.volume = v; } catch (e) { /* ignore */ } }
    tuneCall('volume', v);
    const f = sfxApi();
    if (f) { try { f.level(v); } catch (e) { /* ignore */ } }
  }
  // The tune for a choice. A code-made choice: set its track, then switch the tune on (it starts nothing; start() is called by
  // choose and unlock once unlocked). Anything else: switched off and stopped, so the session's match('begin') at the next match
  // schedules nothing under the composer's track or Off.
  function applyTune(pack) {
    const c = trackOf(pack);
    if (c) {
      tuneCall('setTrack', c.track);
      tuneCall('setOn', true);
      return;
    }
    tuneCall('setOn', false);
    tuneCall('stop');
  }
  // Starts the tune when a code-made track is the choice (no-op for the tune when its loop is already running).
  function startTune() { tuneCall('start'); }
  function applySfx(on) {
    const f = sfxApi();
    if (f) { try { f.setOn(!!on); } catch (e) { /* ignore */ } }
  }
  // The whole stored choice, without making or starting anything.
  function apply() {
    const c = readChoice();
    applyLevels();
    applySfx(c.sfx);
    applyTune(c.pack);
  }

  function attempt() {
    const el = P.el;
    const my = ++P.token;
    P.rejected = false;
    if (!el) { P.playing = false; return; }
    P.playing = true;
    try {
      const r = el.play();
      if (r && isFn(r.then)) {
        r.then(null, () => { if (my === P.token) { P.playing = false; P.rejected = true; } });
      }
    } catch (e) { P.playing = false; P.rejected = true; }
  }
  function load(i) {
    const pack = P.pack;
    if (!P.el || !pack) return;
    P.track = i;
    const src = pack.tracks[i].src;
    try {
      const same = P.el.src === src;
      P.el.src = src;
      if (same) P.el.currentTime = 0;
    } catch (e) { /* ignore */ }
    applyLevels();
    attempt();
  }
  // Stops the audio element (a composer pack). The tune is switched by applyTune.
  function stop() {
    P.live = false;
    P.playing = false;
    P.rejected = false;
    P.token++;
    if (P.el) { try { P.el.pause(); } catch (e) { /* ignore */ } }
  }
  function startPack(id) {
    const pack = packOf(id);
    if (!pack || !P.el) return;
    P.pack = pack;
    P.live = true;
    P.fails = 0;
    load(0);
  }
  function onEnded() {
    if (!P.live || !P.pack) return;
    P.fails = 0;
    load((P.track + 1) % P.pack.tracks.length);
  }
  function onError() {
    if (!P.live || !P.pack) return;
    P.fails++;
    if (P.fails >= P.pack.tracks.length) { stop(); return; }
    load((P.track + 1) % P.pack.tracks.length);
  }
  function onPlaying() { P.fails = 0; }
  function listen(el, type, fn) {
    if (isFn(el.addEventListener)) el.addEventListener(type, fn);
    else el['on' + type] = fn;
  }

  const api = {
    get packs() { return copyPacks(); },
    state() {
      const c = readChoice();
      const playing = trackOf(c.pack) ? tunePlaying() : P.playing;
      return { pack: c.pack, volume: c.volume, sfx: c.sfx, track: P.track, playing, unlocked: P.unlocked };
    },
    choose(id) {
      if (!goodPack(id)) return;
      const c = readChoice();
      writeChoice({ pack: id, volume: c.volume, sfx: c.sfx });
      if (trackOf(id)) {
        // a code-made track: the element is silenced first, then the tune is set to the track, switched on and started
        stop();
        applyTune(id);
        if (P.unlocked) startTune();
        return;
      }
      applyTune(id);                  // a pack or Off: the tune off and stopped (a match it was driven in may have left it wanted)
      if (!P.unlocked) return;
      if (id === 'off') { stop(); return; }
      if (P.live && P.pack && P.pack.id === id && P.playing) return;
      startPack(id);
    },
    volume(level) {
      if (!goodLevel(level)) return;
      const c = readChoice();
      writeChoice({ pack: c.pack, volume: level, sfx: c.sfx });
      applyLevels();
    },
    sfx(on) {
      const c = readChoice();
      writeChoice({ pack: c.pack, volume: c.volume, sfx: !!on });
      applySfx(!!on);
    },
    apply,
    unlock() {
      if (P.unlocked) {
        // later calls make no second element; under a code-made track they start the tune again when it is not running (the
        // element stays silent: it is not live), otherwise they only retry a play() the browser refused
        const now = readChoice();
        if (trackOf(now.pack)) {
          if (!tunePlaying()) { applyTune(now.pack); startTune(); }
          return;
        }
        if (P.el && P.live && P.rejected) attempt();
        return;
      }
      P.unlocked = true;
      try {
        const el = api.audioFactory();
        if (el && typeof el === 'object') {
          P.el = el;
          listen(el, 'ended', onEnded);
          listen(el, 'error', onError);
          listen(el, 'playing', onPlaying);
        }
      } catch (e) { P.el = null; }
      apply();
      const c = readChoice();
      if (trackOf(c.pack)) startTune();          // the tune only; the element is made but not played
      else if (c.pack !== 'off') startPack(c.pack);
    },
    audioFactory() { return new g.Audio(); },
  };
  TWC.slotsMusic = api;

  /* ------------------------------------------------------------------ the screen */

  function nowLine() {
    const c = readChoice();
    if (!P.unlocked) return c.pack === 'off' ? 'Music is off' : 'Tap anything to start the music';
    if (c.pack === 'off') return 'Music is off';
    const tc = trackOf(c.pack);
    if (tc) return tunePlaying() ? 'Now playing: ' + tc.name : 'The music could not start';
    if (!P.playing || !P.pack) return 'The music could not start';
    const t = P.pack.tracks[P.track];
    return 'Now playing: ' + (t ? t.title : '');
  }

  // One level button (Low, Mid or High) as a list-screen entry.
  function levelEntry(lv, c) {
    return {
      id: 'volume:' + lv[0], label: lv[1], colour: 'gold', size: 'small', h: ROW_H, w: LEVEL_W, selected: c.volume === lv[0],
      onTap: () => api.volume(lv[0]),
    };
  }
  // Low and High beside Mid on its row, from the layout of the list screen (which places Mid, centred): [low, high] entries with
  // their rects, or [] when Mid is not in the layout.
  function sideLevels(L) {
    const mid = L && Array.isArray(L.buttons) ? L.buttons.find((b) => b.id === 'volume:mid') : null;
    if (!mid || !mid.rect) return [];
    const c = readChoice(), r = mid.rect;
    const low = Object.assign(levelEntry(LEVEL_LABELS[0], c), { rect: { x: r.x - LEVEL_GAP_X - r.w, y: r.y, w: r.w, h: r.h } });
    const high = Object.assign(levelEntry(LEVEL_LABELS[2], c), { rect: { x: r.x + r.w + LEVEL_GAP_X, y: r.y, w: r.w, h: r.h } });
    return [low, high];
  }

  TWC.slotsScreens.music = {
    title: 'Music',
    back: 'menu',
    make() {
      const U = TWC.slotsUI;
      const inner = U.listScreen({
        id: 'slots-music', title: 'Music', gap: ROW_GAP,
        build() {
          const c = readChoice();
          const buttons = [
            { id: 'off', label: 'Off', colour: 'iron', size: 'mid', h: ROW_H, selected: c.pack === 'off', onTap: () => api.choose('off') },
          ];
          for (const t of tuneChoices()) {
            buttons.push({
              id: t.id, label: t.name + ' (made in code)', colour: 'crystal', size: 'mid', h: ROW_H, font: 16, selected: c.pack === t.id,
              onTap: () => api.choose(t.id),
            });
          }
          for (const p of PACKS) {
            buttons.push({
              id: 'pack:' + p.id, label: p.name, colour: 'crystal', size: 'mid', h: ROW_H, font: 16, selected: c.pack === p.id,
              onTap: () => api.choose(p.id),
            });
          }
          // the levels' row: Mid, centred; Low and High are added beside it by the wrapper below
          buttons.push(Object.assign(levelEntry(LEVEL_LABELS[1], c), { gapBefore: LEVELS_GAP }));
          buttons.push({
            id: 'sfx', label: c.sfx ? 'Sound effects: on' : 'Sound effects: off', colour: c.sfx ? 'you' : 'iron', size: 'small',
            h: ROW_H, w: 256, onTap: () => api.sfx(!readChoice().sfx),
          });
          return { lines: [{ text: nowLine(), size: 13 }], buttons };
        },
        // drawn last, over the panel: Low and High beside Mid, pressed like the list screen's own buttons
        draw(ctx, s, th, L) {
          for (const b of sideLevels(L)) {
            const pr = s.press && s.press.id === b.id ? U.pressK(s.t, s.press.t0, 0.15) : 0;
            U.button(ctx, th, Object.assign({}, b, { pressed: pr }), s.t);
          }
        },
      });
      // The list screen with Low and High added: in the layout and the targets (in the order Low, Mid, High) and in the taps.
      function layout(s) {
        const L = inner.layout(s);
        const side = sideLevels(L);
        if (side.length !== 2) return L;
        const list = [];
        for (const b of L.buttons) {
          if (b.id === 'volume:mid') list.push(side[0], b, side[1]);
          else list.push(b);
        }
        L.buttons = list;
        return L;
      }
      return Object.assign({}, inner, {
        layout,
        targets(s) {
          return layout(s).buttons.map((b) => ({ id: b.id, label: b.label, rect: { x: b.rect.x, y: b.rect.y, w: b.rect.w, h: b.rect.h }, dim: !!b.dim }));
        },
        onPointer(s, type, x, y) {
          if (s && type === 'down' && TWC.capture !== true) {
            const b = U.hit(sideLevels(inner.layout(s)), typeof x === 'number' ? x : -1, typeof y === 'number' ? y : -1);
            if (b) { s.press = { id: b.id, t0: s.t }; b.onTap(s, b); return; }
          }
          inner.onPointer(s, type, x, y);
        },
      });
    },
  };
})(globalThis);
