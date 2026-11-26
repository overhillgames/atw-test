/* Tower slots inside the game: slots-music.js, the music player (TWC.slotsMusic) and the 'music' screen. Plan
   .plans/ltw-tower-slots-full-ui.md, step 6. Loaded after slots-app.js and slots-ui.js (see the header of slots-app.js).

   A classic script on the one global TWC. Nothing here runs at load: no audio element is made, no DOM is touched, nothing is
   drawn. Deterministic: no system random, no wall clock, no network.

   THE DATA. PACKS is a copy, as data, of MUSIC_PACK_OPTIONS in ../game/03-config.js (the unlocked packs only, in the game's
   order, with the game's display names), with every src made relative to this folder (../assets/music/...). The game's file is
   neither loaded nor edited here; tools/check-slots.mjs proves the two lists match. The game's default pack is
   christopherJosephUehlein and its default volume 50 of 100, which is 'mid' here.

   TWC.slotsMusic = {
     packs                  (getter) a fresh copy of PACKS: [{ id, name, tracks: [{ title, src }] }]
     state()                { pack: id | 'off', volume: 'low' | 'mid' | 'high', track: index, playing, unlocked }
     choose(id)             'off' stops and remembers; a pack id starts that pack from track 0 (or keeps playing when it is already
                            the pack in play); unknown ids are ignored. Before unlock it only stores the choice
     volume(level)          'low' | 'mid' | 'high' (element volume 0.2, 0.5, 0.8); unknown levels are ignored
     unlock()               the first call (a user gesture, from the app) creates the one audio element through audioFactory and
                            starts the chosen pack unless it is 'off'. Later calls make no second element; they only retry a play()
                            that the browser rejected
     audioFactory()         returns an audio element; replaceable (a test passes a fake). Default: new Audio(), looked up only when
                            called
   }
   Tracks play in order and loop back to the first: 'ended' advances, 'error' skips to the next track, and when every track of the
   pack has failed in a row the player stops quietly. A rejected play() leaves playing false and never throws. The music keeps
   playing across the app's screens (the page never reloads between them); leaving the Music screen does not stop it.

   THE STORE KEY (owner: this file): music { pack: a pack id | 'off', volume: 'low' | 'mid' | 'high' }, read and written through
   TWC.slotsApp.store. With no stored value the choice is { pack: the default pack, volume: 'mid' }.

   THE SCREEN 'music' (back 'menu'): a list screen with the title "Music", one small line (what is playing), "Off" and one button
   per pack (the current choice selected), then Low, Mid, High stacked (the kit's half layout holds two, so three are stacked
   compactly, each 44 tall). The panel is 562 tall for the three packs, inside the 640 canvas. */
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
  const DEFAULT_PACK = 'christopherJosephUehlein';
  const DEFAULT_VOLUME = 'mid';
  const LEVELS = { low: 0.2, mid: 0.5, high: 0.8 };
  const LEVEL_LABELS = [['low', 'Low'], ['mid', 'Mid'], ['high', 'High']];

  function isFn(v) { return typeof v === 'function'; }
  function copyPacks() { return PACKS.map((p) => ({ id: p.id, name: p.name, tracks: p.tracks.map((t) => ({ title: t.title, src: t.src })) })); }
  function packOf(id) { for (const p of PACKS) if (p.id === id) return p; return null; }
  function goodPack(id) { return id === 'off' || !!packOf(id); }
  function goodLevel(l) { return typeof l === 'string' && Object.prototype.hasOwnProperty.call(LEVELS, l); }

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
    const pack = v && typeof v === 'object' && goodPack(v.pack) ? v.pack : DEFAULT_PACK;
    const volume = v && typeof v === 'object' && goodLevel(v.volume) ? v.volume : DEFAULT_VOLUME;
    return { pack, volume };
  }
  function writeChoice(c) {
    const v = { pack: c.pack, volume: c.volume };
    const st = storeOf();
    if (st) { try { st.set('music', v); } catch (e) { /* ignore */ } } else memChoice = v;
  }

  /* ------------------------------------------------------------------ the player */

  // P: el the one audio element (null until unlock), unlocked, live (a pack is meant to be playing), pack (the pack in play),
  // track, playing, fails (errors in a row), token (which load a play() result belongs to), rejected (the last play() was refused).
  const P = { el: null, unlocked: false, live: false, pack: null, track: 0, playing: false, fails: 0, token: 0, rejected: false };

  function apply() {
    if (P.el) { try { P.el.volume = LEVELS[readChoice().volume]; } catch (e) { /* ignore */ } }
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
    apply();
    attempt();
  }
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
      return { pack: c.pack, volume: c.volume, track: P.track, playing: P.playing, unlocked: P.unlocked };
    },
    choose(id) {
      if (!goodPack(id)) return;
      const c = readChoice();
      writeChoice({ pack: id, volume: c.volume });
      if (!P.unlocked) return;
      if (id === 'off') { stop(); return; }
      if (P.live && P.pack && P.pack.id === id && P.playing) return;
      startPack(id);
    },
    volume(level) {
      if (!goodLevel(level)) return;
      const c = readChoice();
      writeChoice({ pack: c.pack, volume: level });
      apply();
    },
    unlock() {
      if (P.unlocked) {
        // later calls make no second element; they only retry a play() the browser refused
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
      const c = readChoice();
      if (c.pack !== 'off') startPack(c.pack);
    },
    audioFactory() { return new g.Audio(); },
  };
  TWC.slotsMusic = api;

  /* ------------------------------------------------------------------ the screen */

  function nowLine() {
    const c = readChoice();
    if (!P.unlocked) return c.pack === 'off' ? 'Music is off' : 'Tap anything to start the music';
    if (c.pack === 'off') return 'Music is off';
    if (!P.playing || !P.pack) return 'The music could not start';
    const t = P.pack.tracks[P.track];
    return 'Now playing: ' + (t ? t.title : '');
  }

  TWC.slotsScreens.music = {
    title: 'Music',
    back: 'menu',
    make() {
      const U = TWC.slotsUI;
      return U.listScreen({
        id: 'slots-music', title: 'Music',
        build() {
          const c = readChoice();
          const buttons = [
            { id: 'off', label: 'Off', colour: 'iron', size: 'mid', selected: c.pack === 'off', onTap: () => api.choose('off') },
          ];
          for (const p of PACKS) {
            buttons.push({
              id: 'pack:' + p.id, label: p.name, colour: 'crystal', size: 'mid', font: 16, selected: c.pack === p.id,
              onTap: () => api.choose(p.id),
            });
          }
          LEVEL_LABELS.forEach((lv, i) => {
            buttons.push({
              id: 'volume:' + lv[0], label: lv[1], colour: 'gold', size: 'small', h: 44, w: 256, selected: c.volume === lv[0],
              gapBefore: i === 0 ? 8 : 0, onTap: () => api.volume(lv[0]),
            });
          });
          return { lines: [{ text: nowLine(), size: 13 }], buttons };
        },
      });
    },
  };
})(globalThis);
