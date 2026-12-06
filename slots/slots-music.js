/* Tower slots inside the game: slots-music.js, the music player (TWC.slotsMusic) and the 'music' screen, titled "Sound". History:
   .plans/ltw-tower-slots-full-ui.md, step 6 (the player and the screen); the sound effects row, .plans/ltw-slots-run-1-sound-no-big-
   pack-page.md, step 8; the two code-made battle tracks, .plans/ltw-slots-battle-tracks.md, step 5, and the first of them the
   default, .plans/ltw-slots-siege-default.md, step 2 (2026-12-01); the menu's look, .plans/ltw-slots-menu-into-game.md, step 6; two
   slide bars in place of Off, Low, Mid, High and the effects button, .plans/ltw-slots-sound-screen.md, step 2 (2026-12-05). Loaded
   after slots-app.js and slots-ui.js (see the header of slots-app.js), and after the two synced sound scripts slots-sfx.js
   (TWC.slotsSfx) and slots-tune.js (TWC.slotsTune); the screen reads the sheet 8 copies TWC.menuList and TWC.menuKit when it is made
   and drawn, never at load.

   A classic script on the one global TWC. Nothing here runs at load: no audio element is made, no DOM is touched, nothing is
   drawn, and neither sound script is called. Deterministic: no system random, no wall clock, no network. Every use of
   TWC.slotsSfx and TWC.slotsTune is behind a typeof guard, so a page without them still plays the composer packs.

   TWO KINDS OF MUSIC, NEVER BOTH AT ONCE. The composer packs play on one audio element. The code-made tracks are made live with
   WebAudio by slots-tune.js (TWC.slotsTune), which plays one track at a time and reacts to the match (the session in
   slots-view.js, also synced, drives it by itself: match('begin') at every match start, set(...) every step, match('end', won)).
   The choice decides which of the two may sound: under a code-made track the element is paused and the tune is set to that
   track and switched on; under a composer pack the tune is switched off and stopped (setOn(false) and stop()), and while it is
   off it schedules no note, so a match start cannot play it under a composer's track. MUSIC AT 0 IS SILENCE: the tune is
   switched off and stopped and the element paused with nothing live, whatever the choice (what the old choice 'off' did), while
   the stored pack keeps the song for when the bar comes back up.

   THE DATA. PACKS is a copy, as data, of MUSIC_PACK_OPTIONS in ../game/03-config.js (the unlocked packs only, in the game's
   order, with the game's display names), with every src made relative to this folder (../assets/music/...). The game's file is
   neither loaded nor edited here; tools/check-slots.mjs proves the two lists match. The game's default volume is 50 of 100, the
   default of both bars here.

   THE CODE-MADE CHOICES. Read at call time from TWC.slotsTune.TRACKS ({ id, name, ... }, in the tune's order: today Siege,
   then War drums), and only when the tune script is there with setTrack, setOn, start and stop; otherwise there are none. A
   choice id is 'tune:' + the track's id (for example 'tune:siege'); it is a good choice only while that track exists.

   THE DEFAULT (defaultPack(), read at call time): the first code-made track, today Siege ('tune:siege'); when the tune script is
   missing or offers no track, the composer pack christopherJosephUehlein. History: 'synth' ("Toy battle (made in code)") was the
   one code-made choice from 2026-11-30 to 2026-12-01 and 'off' a choice until 2026-12-05; a stored one of either reads as the
   default song.

   TWC.slotsMusic = {
     packs                  (getter) a fresh copy of PACKS: [{ id, name, tracks: [{ title, src }] }]
     state()                { pack: a pack id | 'tune:<track id>', music: 0..100, effects: 0..100, track: index, playing,
                            unlocked }; track is the element's track index; playing is false while music is 0, else the tune's (on
                            and running) under a code-made choice and the audio element's otherwise
     choose(id)             a pack id switches the tune off and stops it, then starts that pack from track 0 (or keeps playing when
                            it is already the pack in play); a code-made choice pauses the element, sets the tune to that track,
                            switches it on and, once unlocked, starts it (a switch between tracks restarts the loop on the new one).
                            'off' and unknown ids are ignored. Before unlock it only stores the choice and applies it to the tune (on
                            or off, the track), starting nothing. While music is 0 it stores the choice and starts nothing (the tune
                            off and stopped, the element paused)
     setMusic(n)            n a finite number (anything else is ignored), stored rounded and clamped to 0..100; the level n / 100 goes
                            to the element's volume and slotsTune.volume. To 0: the tune switched off and stopped, the element paused,
                            nothing live. From 0 to above 0: the stored choice starts as choose(id) starts it (the tune set and on, or
                            the tune off and the pack started; started only once unlocked). Above 0 to above 0: the level only
     setEffects(n)          n a finite number (anything else is ignored), stored rounded and clamped to 0..100, then
                            slotsSfx.setOn(n > 0) and slotsSfx.level(n / 100)
     apply()                applies the stored choice without making or starting anything: the two levels, slotsSfx.setOn, and the
                            tune (its track and on under a code-made choice with music above 0; off and stopped otherwise). Called by
                            the app in boot, and by unlock
     unlock()               the first call (a user gesture, from the app, after slotsSfx.unlock()) creates the one audio element
                            through audioFactory (exactly one call), applies the choice and, with music above 0, starts it: the tune
                            for a code-made choice (the element is not played), the pack for a pack; nothing at 0. Later calls make no
                            second element; with music above 0 they start the tune again when a code-made track is the choice and the
                            tune is not running, and otherwise only retry a play() that the browser rejected
     audioFactory()         returns an audio element; replaceable (a test passes a fake). Default: new Audio(), looked up only when
                            called
   }
   Levels are linear (the old Low, Mid and High were 0.2, 0.5 and 0.8, so 20, 50 and 80 sound exactly as before). Tracks of a pack
   play in order and loop back to the first: 'ended' advances, 'error' skips to the next track, and when every track of the pack has
   failed in a row the player stops quietly. A rejected play() leaves playing false and never throws. The music keeps playing across
   the app's screens (the page never reloads between them); leaving the Sound screen does not stop it.

   THE STORE KEY (owner: this file): music { pack: a pack id | 'tune:<track id>', music: 0..100, effects: 0..100 }, read and written
   through TWC.slotsApp.store. Every write writes this shape only; a read never rewrites the stored value (it changes when the player
   changes something). Reading, first rule that applies:
     pack     a stored good choice (a composer pack, a code-made track that exists); else the default (a stored 'off', 'synth', a
              missing track, anything else)
     music    a stored finite number music (rounded, clamped 0..100); else 0 when the stored pack is 'off'; else 20 / 50 / 80 for a
              stored volume 'low' / 'mid' / 'high'; else 50
     effects  a stored finite number effects (rounded, clamped); else 0 when the stored sfx is false; else 20 / 50 / 80 for a
              stored volume; else 50
   So an old { pack: 'martinBiesecke', volume: 'low', sfx: true } reads as Martin Biesecke at 20 and 20, and an old 'off' as the
   default song with the Music bar at 0.

   THE SCREEN 'music' (back 'settings', title "Sound"): a plain TWC.menuList.listScreen spec (menu-list.js: a cream panel over the
   menu's scene, the title in the logo's lettering, gap 6), rows top to bottom: the slide bar music ("Music", purple, 56 tall, value
   music / 100, onChange setMusic(round(v * 100))); the slide bar effects ("Sound effects", blue, 56 tall, value effects / 100,
   onChange setEffects(round(v * 100))); a text row (size 13, gapBefore 6): "Music is off" at 0, else "Tap anything to start the
   music" before unlock, "Now playing: " and the track's title or the code-made track's name, or "The music could not start"; one
   button per code-made track (id tune:<track id>, the track's name, crystal, mid, 44 tall, font 16, selected when it is the choice);
   one button per pack (id pack:<pack id>, the pack's name, the same look). The list screen plays the tap sound when a bar is let go,
   so the Sound effects bar previews its level. The only wrapping: the screen ignores every touch in capture mode. The way back is the
   app's default round Back corner (the entry has no corner field), so targets() are music, effects, the tracks, the packs, then back.
   With a two-line status the panel is 528 of the 608 the canvas allows. */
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
  // both bars' default, and the old stored levels as numbers (a stored volume of an older build)
  const DEFAULT_LEVEL = 50;
  const OLD_LEVELS = { low: 20, mid: 50, high: 80 };
  // the screen's rows: the two bars 56 tall, the song buttons 44 tall, 6 px between rows, 6 more above the status line
  const ROW_H = 44, BAR_H = 56, ROW_GAP = 6, STATUS_GAP = 6, STATUS_SIZE = 13;
  const TUNE_PREFIX = 'tune:';

  function isFn(v) { return typeof v === 'function'; }
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  // a level: rounded, clamped to 0..100 (callers pass a finite number)
  function levelOf(n) { const r = Math.round(n); return r < 0 ? 0 : r > 100 ? 100 : r; }
  function oldLevel(v) { return typeof v === 'string' && has(OLD_LEVELS, v) ? OLD_LEVELS[v] : null; }
  function copyPacks() { return PACKS.map((p) => ({ id: p.id, name: p.name, tracks: p.tracks.map((t) => ({ title: t.title, src: t.src })) })); }
  function packOf(id) { for (const p of PACKS) if (p.id === id) return p; return null; }
  function goodPack(id) { return !!packOf(id) || !!trackOf(id); }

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
  // The code-made choice an id names, or null (a pack id, or a track that does not exist).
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
  // The stored choice read by the table in the header (old shapes included); never writes.
  function readChoice() {
    let v = null;
    const st = storeOf();
    if (st) { try { v = st.get('music', null); } catch (e) { v = null; } } else v = memChoice;
    const o = v && typeof v === 'object' ? v : null;
    const pack = o && goodPack(o.pack) ? o.pack : defaultPack();
    const old = o ? oldLevel(o.volume) : null;
    let music = DEFAULT_LEVEL;
    if (o && isNum(o.music)) music = levelOf(o.music);
    else if (o && o.pack === 'off') music = 0;
    else if (old !== null) music = old;
    let effects = DEFAULT_LEVEL;
    if (o && isNum(o.effects)) effects = levelOf(o.effects);
    else if (o && o.sfx === false) effects = 0;
    else if (old !== null) effects = old;
    return { pack, music, effects };
  }
  // Every write writes the new shape only.
  function writeChoice(c) {
    const v = { pack: c.pack, music: c.music, effects: c.effects };
    const st = storeOf();
    if (st) { try { st.set('music', v); } catch (e) { /* ignore */ } } else memChoice = v;
  }

  /* ------------------------------------------------------------------ the player */

  // P: el the one audio element (null until unlock), unlocked, live (a pack is meant to be playing), pack (the pack in play),
  // track, playing, fails (errors in a row), token (which load a play() result belongs to), rejected (the last play() was refused).
  const P = { el: null, unlocked: false, live: false, pack: null, track: 0, playing: false, fails: 0, token: 0, rejected: false };

  // The music's level on the element and the tune's music bus, n / 100 of the stored number.
  function applyLevels() {
    const v = readChoice().music / 100;
    if (P.el) { try { P.el.volume = v; } catch (e) { /* ignore */ } }
    tuneCall('volume', v);
  }
  // The effects: on above 0, at effects / 100.
  function applySfx(effects) {
    const f = sfxApi();
    if (!f) return;
    try { f.setOn(effects > 0); f.level(effects / 100); } catch (e) { /* ignore */ }
  }
  // The tune for a choice. A code-made choice with on true: set its track, then switch the tune on (it starts nothing; start() is
  // called by choose, setMusic and unlock once unlocked). Anything else (a composer pack, or music at 0): switched off and stopped,
  // so the session's match('begin') at the next match schedules nothing under the composer's track or at 0.
  function applyTune(pack, on) {
    const c = on ? trackOf(pack) : null;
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
  // The whole stored choice, without making or starting anything.
  function apply() {
    const c = readChoice();
    applyLevels();
    applySfx(c.effects);
    applyTune(c.pack, c.music > 0);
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
  // Starts a choice with music above 0, as choose does: a code-made track silences the element first, then sets the tune to the
  // track, switches it on and (once unlocked) starts it; a pack switches the tune off and stopped (a match it was driven in may have
  // left it wanted), then (once unlocked) starts the pack unless it is already the pack in play.
  function play(id) {
    if (trackOf(id)) {
      stop();
      applyTune(id, true);
      if (P.unlocked) startTune();
      return;
    }
    applyTune(id, false);
    if (!P.unlocked) return;
    if (P.live && P.pack && P.pack.id === id && P.playing) return;
    startPack(id);
  }
  // Music at 0: what the old choice 'off' did. The tune off and stopped, the element paused, nothing live.
  function silence() {
    applyTune(null, false);
    stop();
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
      const playing = c.music > 0 && (trackOf(c.pack) ? tunePlaying() : P.playing);
      return { pack: c.pack, music: c.music, effects: c.effects, track: P.track, playing, unlocked: P.unlocked };
    },
    choose(id) {
      if (!goodPack(id)) return;
      const c = readChoice();
      writeChoice({ pack: id, music: c.music, effects: c.effects });
      if (c.music <= 0) { silence(); return; }       // stored for when the bar comes back up; nothing starts
      play(id);
    },
    setMusic(n) {
      if (!isNum(n)) return;
      const c = readChoice(), lv = levelOf(n);
      writeChoice({ pack: c.pack, music: lv, effects: c.effects });
      applyLevels();
      if (lv <= 0) { silence(); return; }
      if (c.music <= 0) play(c.pack);                // from 0 to above 0: the stored choice starts as choose starts it
    },
    setEffects(n) {
      if (!isNum(n)) return;
      const c = readChoice(), lv = levelOf(n);
      writeChoice({ pack: c.pack, music: c.music, effects: lv });
      applySfx(lv);
    },
    apply,
    unlock() {
      if (P.unlocked) {
        // later calls make no second element; at 0 nothing is live and nothing starts; under a code-made track they start the
        // tune again when it is not running (the element stays silent: it is not live), otherwise they only retry a play() the
        // browser refused
        const now = readChoice();
        if (now.music <= 0) return;
        if (trackOf(now.pack)) {
          if (!tunePlaying()) { applyTune(now.pack, true); startTune(); }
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
      if (c.music <= 0) return;                      // at 0: the element is made, nothing plays
      if (trackOf(c.pack)) startTune();              // the tune only; the element is made but not played
      else startPack(c.pack);
    },
    audioFactory() { return new g.Audio(); },
  };
  TWC.slotsMusic = api;

  /* ------------------------------------------------------------------ the screen */

  function nowLine() {
    const c = readChoice();
    if (c.music <= 0) return 'Music is off';
    if (!P.unlocked) return 'Tap anything to start the music';
    const tc = trackOf(c.pack);
    if (tc) return tunePlaying() ? 'Now playing: ' + tc.name : 'The music could not start';
    if (!P.playing || !P.pack) return 'The music could not start';
    const t = P.pack.tracks[P.track];
    return 'Now playing: ' + (t ? t.title : '');
  }

  TWC.slotsScreens.music = {
    title: 'Sound',
    back: 'settings',
    make() {
      const inner = TWC.menuList.listScreen({
        id: 'slots-music', title: 'Sound', gap: ROW_GAP,
        build() {
          const c = readChoice();
          const buttons = [
            {
              kind: 'slider', id: 'music', label: 'Music', colour: 'purple', h: BAR_H, value: c.music / 100,
              onChange: (v) => api.setMusic(Math.round(v * 100)),
            },
            {
              kind: 'slider', id: 'effects', label: 'Sound effects', colour: 'blue', h: BAR_H, value: c.effects / 100,
              onChange: (v) => api.setEffects(Math.round(v * 100)),
            },
            { kind: 'label', text: nowLine(), size: STATUS_SIZE, gapBefore: STATUS_GAP },
          ];
          for (const t of tuneChoices()) {
            buttons.push({
              id: t.id, label: t.name, colour: 'crystal', size: 'mid', h: ROW_H, font: 16, selected: c.pack === t.id,
              onTap: () => api.choose(t.id),
            });
          }
          for (const p of PACKS) {
            buttons.push({
              id: 'pack:' + p.id, label: p.name, colour: 'crystal', size: 'mid', h: ROW_H, font: 16, selected: c.pack === p.id,
              onTap: () => api.choose(p.id),
            });
          }
          return { buttons };
        },
      });
      // the list screen as it is, but deaf in capture mode
      return Object.assign({}, inner, {
        onPointer(s, type, x, y) {
          if (!s || TWC.capture === true) return;
          inner.onPointer(s, type, x, y);
        },
      });
    },
  };
})(globalThis);
