/* dev-sound.js: the Sound tab of the dev page (plan .plans/ltw-dev-page.md, step 4; contracts B, D and E).

   What it shows. Left: every sound the game plays, in five groups (Contract E), then "Effects" (the Meteor and the Spark cloud,
   whole and cue by cue, with their other versions), and, only when the game has a slot no group files, "New, not filed yet".
   Right, kept in view: "Play a whole moment", a real round five match staged by stage(id), shown through the view's driven mode
   (slots-view.js header, "The driven mode"), with one card played into it and every sound listed as it fires.

   DEV.data.sound (set at load, no DOM, no audio; works in bare Node with only engine.js and rules-slots.js loaded):
     groups     [{ id, name, about, ids }], the five groups, every id of TWC.slotsSfx.SLOTS once
     variants   { <slot id>: [{ step, label }] }, the table SFX_VARIANTS of www/slots/pack-page.js
     effects    [{ id, name, lib, take, (delay), versions, cues, end }]: versions, cues and end are getters that read
                TWC.fxTakes / TWC.sparkTakes / the rules when asked, never at load ([] or null while a script is missing)
     moments()  [{ id, name, about, card? }]: 'start' and 'card:<id>' for every card of the round five pool
     stage(id)  { m, card, length, give(), play() }: a real match staged for that moment (plan step 4, "Staging a moment")
     mine       the reader's own sound files, the pure half (plan .plans/ltw-dev-sound-drop-in.md, Contract F1): sounds(),
                match(fileName), stepOf(id, step), keyFor(id, step), parts(effId, opts), spans(c0, c1, ats),
                fileName(key, original, mime), listText(rows, dateText), crc32(bytes), utf8(text), zip(entries, stamp), state().
                No DOM, no audio, no clock: the zip and its UTF-8 are written by hand, so they work in bare node:vm too.

   Side effects, all from ready() or a click, never at load: TWC.slotsSfx.play, TWC.fxTakes.sound and TWC.sparkTakes.sound are
   each wrapped once. With none of the reader's files set, the wrapper calls the original with the same arguments and returns
   its answer; its own logging sits in a try/catch. With a file set and switched on for that sound (Contract F2), the slot
   wrapper plays the file under the original's own gates instead, and a take wrapper hands the original the frame's span with
   the replaced moments cut out and plays the files itself; any throw on that path falls back to the original. The files are
   decoded from a drop or a file choice (never unlocking audio there) and played into TWC.slotsSfx.bus('sfx'). TWC.host is
   set only around the moment's mount or restart and set back to null straight after. */
(function () {
  'use strict';
  const G = globalThis;
  const DEV = G.DEV;
  if (!DEV || typeof DEV !== 'object' || typeof DEV.tab !== 'function') return;

  const isFn = (f) => typeof f === 'function';
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);   // as slots-sfx.js clamps
  const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const msgOf = (e) => (e && e.message ? e.message : String(e));
  function twc() { return G.TWC && typeof G.TWC === 'object' ? G.TWC : null; }
  function part(name) { const T = twc(); const X = T && T[name]; return X && typeof X === 'object' ? X : null; }

  /* ------------------------------------------------------------------ the data (Contract E) */

  const GROUPS = [
    { id: 'menus', name: 'Menus and your hand', about: 'Taps on buttons and on the cards in your hand.',
      ids: ['tap', 'play', 'nope', 'lock', 'reroll', 'deal', 'rare'] },
    { id: 'cards', name: 'Cards', about: 'What each card sounds like as it goes into play.',
      ids: ['spawn', 'giant', 'yank', 'rally', 'march', 'overclock', 'upgrade', 'spark', 'garrison', 'shield', 'shieldBreak', 'wall', 'bombard'] },
    { id: 'fight', name: 'The fight', about: 'Blows at the line, units falling, the towers\' darts.',
      ids: ['hit', 'death', 'dart'] },
    { id: 'gates', name: 'The gates', about: 'A gate being hit, cracking and falling.',
      ids: ['gateHit', 'gateCrack', 'gateFall'] },
    { id: 'match', name: 'The match', about: 'The start, raids, double damage and the last ten seconds.',
      ids: ['start', 'raid', 'late', 'tick'] },
  ];

  // the same table as SFX_VARIANTS in www/slots/pack-page.js (1702-1709)
  const VARIANTS = {
    play: [{ step: 1, label: 'Cost 1' }, { step: 2, label: 'Cost 2' }, { step: 3, label: 'Cost 3' }, { step: 4, label: 'Cost 4' }, { step: 5, label: 'Cost 5' }],
    lock: [{ step: 1, label: 'Lock' }, { step: 0, label: 'Release' }],
    death: [{ step: 0, label: 'Grunt' }, { step: 1, label: 'Brute' }, { step: 2, label: 'Giant' }],
    gateHit: [{ step: 0, label: 'Their gate' }, { step: 1, label: 'Your gate' }],
    gateCrack: [{ step: 0, label: 'Their gate' }, { step: 1, label: 'Your gate' }],
    raid: [{ step: 0, label: 'You raid' }, { step: 1, label: 'You are raided' }],
  };

  // the Spark cloud's delay as the rules set it (cards.spark.cloud.delay of DEV.SYSTEM), read once when first asked
  let cloudDelay = null;
  function readCloudDelay() {
    if (cloudDelay != null) return cloudDelay;
    let d = null;
    try {
      const P = part('slots');
      const m = P && isFn(P.create) ? P.create({ system: DEV.SYSTEM, seed: 1 }) : null;
      const K = m && m.R && m.R.cards && m.R.cards.spark && m.R.cards.spark.cloud;
      if (K && Number.isFinite(K.delay)) d = K.delay;
    } catch (e) { d = null; }
    if (d == null) return 0.3;   // the plan's value while the rules cannot be read (not cached, so a later read can still find them)
    cloudDelay = d;
    return d;
  }
  function soundIds(lib) {
    const X = part(lib);
    return X && Array.isArray(X.SOUNDS) ? X.SOUNDS.map((s) => s.id) : [];
  }
  // the Meteor's cues, from the take's own timings (fx-takes.js noiseCues: SPEC pre and fly); part is the sound a reader can
  // replace (Launch and Flight rush fire together, so one file stands for both)
  function meteorCues() {
    const X = part('fxTakes'), S = X && X.SPEC && X.SPEC['mt-streak'];
    if (!S || !Array.isArray(S.pre) || !Array.isArray(S.fly)) return [];
    return [
      { at: S.pre[0], name: 'Rising breath', part: 'breath' },
      { at: S.fly[0], name: 'Launch', part: 'launch' },
      { at: S.fly[0], name: 'Flight rush', part: 'launch' },
      { at: S.fly[1], name: 'Crash', part: 'crash' },
    ];
  }
  // the cloud's cues at a delay (spark-takes.js cuesOf with spread 0: a swell at 0 when the delay is 0.3 or more, the strike at it)
  function cloudCuesAt(delay) {
    const D = Math.max(0, num(delay, 0));
    const out = [];
    if (D >= 0.3 - 1e-9) out.push({ at: 0, name: 'Swell', part: 'swell' });
    out.push({ at: D, name: 'Thunder', part: 'thunder' });
    return out;
  }

  const EFFECTS = [
    {
      id: 'meteor', name: 'Meteor', lib: 'fxTakes', take: 'mt-streak',
      get versions() { return soundIds('fxTakes'); },
      get cues() { return meteorCues(); },
      get end() { const X = part('fxTakes'), T = X && isFn(X.get) ? X.get('mt-streak') : null; return T && Number.isFinite(T.end) ? T.end : null; },
    },
    {
      id: 'cloud', name: 'Spark cloud', lib: 'sparkTakes', take: 'drop',
      get delay() { return readCloudDelay(); },
      get versions() { return soundIds('sparkTakes'); },
      get cues() { return cloudCuesAt(readCloudDelay()); },
      get end() {
        const X = part('sparkTakes');
        if (!X || !isFn(X.timeOf)) return null;
        try { const T = X.timeOf('drop', { delay: readCloudDelay(), spread: 0 }); return T && Number.isFinite(T.end) ? T.end : null; } catch (e) { return null; }
      },
    },
  ];
  // the opts the game hands a take's sound (slots-view.js takeStep)
  function effectOpts(eff) { return eff.id === 'cloud' ? { delay: readCloudDelay(), spread: 0, speed: 1 } : { speed: 1 }; }

  function cardName(id) {
    const V = part('slotsView'), K = V && V.kit;
    if (K && isFn(K.cardName)) { try { const n = K.cardName(id); if (typeof n === 'string' && n) return n; } catch (e) { /* the id below */ } }
    return String(id);
  }
  function poolOf() {
    const P = part('slots');
    if (!P || !isFn(P.create)) return [];
    const m = P.create({ system: DEV.SYSTEM, seed: 1 });
    return m && m.R && Array.isArray(m.R.pool) ? m.R.pool.slice() : [];
  }
  function moments() {
    const out = [{ id: 'start', name: 'Match start', about: 'The first seconds of a match: the start, the first deal, the first grunts.' }];
    for (const c of poolOf()) {
      const n = cardName(c);
      out.push({ id: 'card:' + c, name: n + ' is played', about: '12 s into a match you play ' + n + '. Every sound it sets off is listed.', card: c });
    }
    return out;
  }

  // stage(id): a real match for that moment, with no DOM (plan step 4, "Staging a moment")
  function stage(id) {
    const P = part('slots');
    if (!P || !isFn(P.create)) throw new Error('TWC.slots is missing (rules-slots.js)');
    const m = P.create({ system: DEV.SYSTEM, seed: 7 });
    if (id === 'start') return { m, card: null, length: 4, give() {}, play() { return true; } };
    const card = typeof id === 'string' && id.indexOf('card:') === 0 ? id.slice(5) : null;
    if (!card || !m.R.pool.includes(card) || !m.R.cards[card]) throw new Error('no such moment: ' + String(id));
    for (let i = 0; i < 120; i++) P.step(m);
    const give = (side, c) => {
      const sd = m.sides[side];
      if (!sd.slots.includes(c)) sd.slots[0] = c;
      sd.energy = Math.max(sd.energy, m.R.cards[c].cost);
    };
    give(0, card);
    if (P.whyNot(m, 0, card) && m.R.cards.giant) {
      // make it a raid first: the Rival's Giant walks out and pushes the line into your zone
      give(1, 'giant');
      P.input(m, 1, { type: 'play', card: 'giant' });
      for (let i = 0; i < 400; i++) {
        P.step(m);
        give(0, card);
        if (!P.whyNot(m, 0, card)) break;
      }
    }
    return {
      m, card, length: 7,
      give() { give(0, card); },
      play() { give(0, card); return P.input(m, 0, { type: 'play', card }) === true; },
    };
  }

  /* ------------------------------------------------------------------ "mine": the reader's own sound files, the pure half (Contract F1)
     No DOM, no audio, no clock, no TextEncoder, no Blob: tools/check-dev.mjs calls all of it in a bare node:vm context. The one
     name table (sounds) drives the drop, the download and the drop-back, so an unzipped pack lands on the same rows. */

  function slug(text) {
    return String(text == null ? '' : text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function norm(text) { return String(text == null ? '' : text).toLowerCase().trim().replace(/[\s_]+/g, '-'); }
  function baseName(path) {
    const s = String(path == null ? '' : path);
    return s.slice(Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\')) + 1);
  }
  // the slot ids in the order the page shows them: the groups, then any slot no group files
  function slotIds() {
    const out = [];
    for (const g of GROUPS) for (const id of g.ids) if (out.indexOf(id) < 0) out.push(id);
    for (const s of slotsList()) if (s && typeof s.id === 'string' && out.indexOf(s.id) < 0) out.push(s.id);
    return out;
  }
  // the parts of one effect in order of first appearance, each with its cues' names
  function effectParts(eff) {
    const out = [];
    for (const q of eff.cues) {
      if (!q || typeof q.part !== 'string') continue;
      let p = out.find((x) => x.part === q.part);
      if (!p) { p = { part: q.part, at: q.at, names: [] }; out.push(p); }
      p.names.push(q.name);
    }
    return out;
  }
  function sounds() {
    const out = [];
    for (const id of slotIds()) {
      const sl = slotOf(id), max = sl && Number.isFinite(sl.max) ? sl.max : null;
      if (hasOwn(VARIANTS, id)) {
        for (const v of VARIANTS[id]) {
          out.push({ key: 'slot:' + id + '#' + v.step, name: id + '-' + slug(v.label), label: sfxLabel(id, v.step), kind: 'slot', id, step: v.step, eff: null, part: null, max });
        }
      } else {
        out.push({ key: 'slot:' + id, name: id, label: sl ? sl.name : id, kind: 'slot', id, step: null, eff: null, part: null, max });
      }
    }
    for (const eff of EFFECTS) {
      for (const p of effectParts(eff)) {
        const j = joinNames(p.names);
        out.push({ key: 'fx:' + eff.id + ':' + p.part, name: eff.id + '-' + p.part, label: eff.name + ': ' + j.charAt(0).toLowerCase() + j.slice(1),
          kind: 'fx', id: null, step: null, eff: eff.id, part: p.part, max: null });
      }
    }
    return out;
  }
  function soundOf(key) { return typeof key === 'string' ? sounds().find((s) => s.key === key) || null : null; }

  // the sound keys a dropped file's name lands on: its own name, or a variant slot's id for all its variants
  function match(fileName) {
    if (typeof fileName !== 'string') return [];
    let b = baseName(fileName);
    const dot = b.lastIndexOf('.');
    if (dot > 0) b = b.slice(0, dot);
    const n = norm(b);
    if (!n) return [];
    const all = sounds();
    const hit = all.find((s) => norm(s.name) === n);
    if (hit) return [hit.key];
    for (const id of Object.keys(VARIANTS)) {
      if (norm(id) === n) return all.filter((s) => s.kind === 'slot' && s.id === id).map((s) => s.key);
    }
    return [];
  }

  // the step the game would play: play() in www/slots/slots-sfx.js clamps it to its recipe's top step (topStep)
  function stepOf(id, step) {
    const S = part('slotsSfx'), P = S && S.PACK, book = P && P.sounds;
    const r = typeof id === 'string' && hasOwn(book, id) ? book[id] : null;
    if (!r || !Array.isArray(r.voices)) return 0;
    let top = Array.isArray(r.ladder) && r.ladder.length > 0 ? r.ladder.length - 1 : 0;
    for (const v of r.voices) {
      const s = v && v.steps;
      if (Array.isArray(s)) for (const k of s) top = Math.max(top, num(k, 0));
    }
    return clamp(Math.floor(num(step, 0)), 0, top);
  }
  // the sound key a call play(id, { step }) lands on, or null
  function keyFor(id, step) {
    if (typeof id !== 'string' || slotIds().indexOf(id) < 0) return null;
    if (!hasOwn(VARIANTS, id)) return 'slot:' + id;
    const s = stepOf(id, step);
    return VARIANTS[id].some((v) => v.step === s) ? 'slot:' + id + '#' + s : null;
  }

  // the moments of an effect a file can replace, at these opts (the cloud's delay by spark-takes.js cuesOf's own rule)
  function parts(effId, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    let cues;
    if (effId === 'meteor') cues = meteorCues();
    else if (effId === 'cloud') cues = cloudCuesAt(Math.max(0, num(o.delay, num(o.timing && o.timing.delay, 0))));
    else return [];
    const out = [];
    for (const q of cues) {
      if (!out.some((p) => p.part === q.part)) out.push({ at: q.at, part: q.part, key: 'fx:' + effId + ':' + q.part });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  // the spans to hand a take's sound so the moments in ats are skipped (a take fires a cue when c0 <= at < c1)
  function spans(c0, c1, ats) {
    const EPS = 1e-6, out = [];
    let a = c0;
    for (const at of Array.isArray(ats) ? ats : []) {
      if (at - EPS > a) out.push([a, at - EPS]);
      a = at + EPS;
    }
    if (c1 > a) out.push([a, c1]);
    return out;
  }

  const MIME_EXT = {
    'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a',
    'audio/aac': 'm4a', 'audio/ogg': 'ogg', 'audio/flac': 'flac', 'audio/webm': 'webm',
  };
  // the name a file is saved under: the sound's name and the file's own extension (its format is never changed)
  function fileName(key, original, mime) {
    const s = soundOf(key);
    if (!s) return null;
    const b = baseName(original), dot = b.lastIndexOf('.');
    let ext = dot > 0 ? b.slice(dot + 1).toLowerCase() : '';
    if (!/^[a-z0-9]{1,5}$/.test(ext)) {
      const m = typeof mime === 'string' ? mime.toLowerCase().split(';')[0].trim() : '';
      ext = hasOwn(MIME_EXT, m) ? MIME_EXT[m] : 'audio';
    }
    return s.name + '.' + ext;
  }
  // the reader's own file name, made safe for one line of sounds.txt (no line breaks, no long dashes)
  function plainLine(text) { return String(text == null ? '' : text).replace(/[\r\n\t]+/g, ' ').replace(/[\u2013\u2014]/g, '-'); }
  // the text of sounds.txt: what each file replaces, then what is left as the game's
  function listText(rows, dateText) {
    const all = sounds();
    const byKey = new Map();
    for (const r of Array.isArray(rows) ? rows : []) if (r && typeof r.key === 'string' && !byKey.has(r.key)) byKey.set(r.key, r);
    const done = all.filter((s) => byKey.has(s.key));
    const left = all.filter((s) => !byKey.has(s.key));
    const fileOf = (s) => plainLine(byKey.get(s.key).file || s.name);
    let w = 0;
    for (const s of done) w = Math.max(w, fileOf(s).length);
    for (const s of left) w = Math.max(w, s.name.length);
    w += 2;
    const pad = (t) => t + ' '.repeat(Math.max(0, w - t.length));
    const out = ['Tower Wars: your sounds', 'Saved ' + plainLine(dateText) + ' from the dev page, Sound tab.', '', 'Replaced (' + done.length + '):'];
    for (const s of done) {
      const r = byKey.get(s.key);
      const sec = typeof r.seconds === 'number' && Number.isFinite(r.seconds) ? r.seconds : null;
      let was = 'was: ' + plainLine(r.was);
      if (sec != null) {
        was += ', ' + secs(sec);
        if (s.max != null && sec > s.max + 0.005) was += ', longer than the ' + secs(s.max) + ' this sound has';
      }
      out.push('  ' + pad(fileOf(s)) + s.label + '  (' + was + ')');
    }
    out.push('', 'Left as the game\'s (' + left.length + '):');
    for (const s of left) out.push('  ' + pad(s.name) + s.label);
    out.push('', 'To hear them again: unzip, open the dev page\'s Sound tab and drop these files on "Your sounds".');
    return out.join('\r\n');
  }

  // CRC-32 (IEEE, the zip one) of a byte array, unsigned; the table is made on the first call
  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[n] = c >>> 0;
      }
    }
    let c = 0xffffffff;
    const n = bytes ? bytes.length : 0;
    for (let i = 0; i < n; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  // text as UTF-8 bytes, by hand (bare node:vm has no TextEncoder); a lone surrogate becomes U+FFFD as TextEncoder would
  function utf8(text) {
    const s = String(text == null ? '' : text), out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const d = s.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
      }
      if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }
  function bytesOf(b) {
    if (b && ArrayBuffer.isView(b)) return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    return new Uint8Array(b || 0);
  }
  // a zip archive of entries [{ name, bytes }] in the order given, stored (no compression), names in UTF-8 (flag 0x0800)
  function zip(entries, stamp) {
    const list = Array.isArray(entries) ? entries : [];
    if (list.length > 0xffff) throw new Error('too many files for one zip: ' + list.length);
    const st = stamp && typeof stamp === 'object' ? stamp : {};
    const whole = (v, d, lo, hi) => clamp(Math.floor(num(v, d)), lo, hi);
    const y = whole(st.y, 2026, 1980, 2107), mo = whole(st.mo, 1, 1, 12), d = whole(st.d, 1, 1, 31);
    const h = whole(st.h, 0, 0, 23), mi = whole(st.mi, 0, 0, 59), s = whole(st.s, 0, 0, 59);
    const time = (h << 11) | (mi << 5) | (s >> 1), date = ((y - 1980) << 9) | (mo << 5) | d;
    const items = list.map((e) => {
      const name = utf8(e && e.name), data = bytesOf(e && e.bytes);
      if (name.length > 0xffff) throw new Error('a file name is too long for a zip');
      return { name, data, crc: crc32(data) };
    });
    let size = 22;
    for (const it of items) size += 30 + it.name.length + it.data.length + 46 + it.name.length;
    if (size > 0xffffffff) throw new Error('too big for one zip (over 4 GB)');
    const out = new Uint8Array(size);
    let at = 0;
    const w16 = (v) => { out[at++] = v & 0xff; out[at++] = (v >>> 8) & 0xff; };
    const w32 = (v) => { w16(v & 0xffff); w16((v >>> 16) & 0xffff); };
    const put = (b) => { out.set(b, at); at += b.length; };
    for (const it of items) {
      it.offset = at;
      w32(0x04034b50); w16(20); w16(0x0800); w16(0); w16(time); w16(date);
      w32(it.crc); w32(it.data.length); w32(it.data.length); w16(it.name.length); w16(0);
      put(it.name); put(it.data);
    }
    const dirAt = at;
    for (const it of items) {
      w32(0x02014b50); w16(20); w16(20); w16(0x0800); w16(0); w16(time); w16(date);
      w32(it.crc); w32(it.data.length); w32(it.data.length); w16(it.name.length); w16(0); w16(0); w16(0); w16(0); w32(0);
      w32(it.offset);
      put(it.name);
    }
    const dirSize = at - dirAt;
    w32(0x06054b50); w16(0); w16(0); w16(items.length); w16(items.length); w32(dirSize); w32(dirAt); w16(0);
    return out;
  }

  // what the page holds now (MINE and minePlays are declared with the page part below and only read here at call time)
  function state() {
    const keys = sounds().map((s) => s.key).filter((k) => MINE.has(k));
    return { count: keys.length, keys, plays: minePlays };
  }

  DEV.data.sound = {
    groups: GROUPS, variants: VARIANTS, effects: EFFECTS, moments, stage,
    mine: { sounds, match, stepOf, keyFor, parts, spans, fileName, listText, crc32, utf8, zip, state },
  };

  /* ------------------------------------------------------------------ the page (everything below runs from build, ready, show, hide or a click) */

  const PLAY_AT = 0.5;            // the card is played this long after the moment's match is shown
  const UI = {
    root: null, warn: null, rows: new Map(), versionChips: new Map(),
    pick: 'start', chips: [], title: null, about: null, status: null, box: null, holder: null, strip: null, count: null, btn: null,
    // "Your sounds" (Contract F2): the card's result line, count and buttons, and one entry per row item
    mineResult: null, mineCount: null, mineShow: null, mineSave: null, mineClear: null, mineItems: [],
  };
  let handle = null;              // the moment's mount (TWC.mount), made on the first press
  let RUN = null;                 // the moment running or last run
  let WHOLE = null;               // a whole effect playing
  let own = 0;                    // > 0 while this tab plays a sound itself (the wrappers do not log it)
  let wrapped = false;
  // the reader's own files (Contract F2). A Map and a Set are plain data, so making them at load touches no DOM and no audio.
  const MINE = new Map();         // sound key -> { key, was, type, bytes, buffer, seconds, on }
  const LIVE = new Set();         // { src, gn } for every one of the reader's files playing now
  const MINE_LAST = new Map();    // sound key -> audio clock time of its last start (the recipe's minGap rule)
  const MINE_ERR = new Map();     // sound key -> the problem its row item shows
  const MINE_MAX = 20 * 1024 * 1024;   // 20 MB: anything bigger is not a sound effect
  let minePlays = 0;              // how many times one of the reader's files has been started since load
  // the takes' sound picks as the game has them at load (the "In the game" badge), before this page can change them
  const gamePick = (() => {
    const fx = part('fxTakes'), sp = part('sparkTakes');
    return { meteor: fx ? fx.soundPicked : null, cloud: sp ? sp.soundPicked : null };
  })();

  function el(tag, cls, text) { return DEV.el(tag, cls, text); }
  function secs(v) { return Number.isFinite(v) ? (Math.round(v * 100) / 100) + ' s' : ''; }
  function plainWhen(s) {
    const t = String(s || '').replace(/\s*\((?:step|`step`)[^)]*\)/g, '').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : '';
  }
  function slotsList() { const S = part('slotsSfx'); return S && Array.isArray(S.SLOTS) ? S.SLOTS : []; }
  function slotOf(id) { return slotsList().find((s) => s && s.id === id) || null; }
  function noSoundCheck() {
    const S = part('slotsSfx');
    let none = true;
    try { none = !S || !isFn(S.context) || !S.context(); } catch (e) { none = true; }
    if (UI.warn) UI.warn.hidden = !none;
    return !none;
  }
  // one slot's sound, played by this tab (never logged as part of a moment)
  function playSlot(id, step) {
    DEV.sound(() => {
      const S = part('slotsSfx');
      if (!S || !isFn(S.play)) return;
      own++;
      try { S.play(id, { step }); } finally { own--; }
    });
    noSoundCheck();
  }
  // the cues of one effect whose time lies within 0.01 s of `at`, played at once
  function playCue(eff, at) {
    DEV.sound(() => {
      const X = part(eff.lib);
      if (!X || !isFn(X.sound)) return;
      own++;
      try { X.sound(eff.take, 'cast', at - 0.01, at + 0.01, effectOpts(eff)); } finally { own--; }
    });
    noSoundCheck();
  }
  function stopWhole() {
    const w = WHOLE;
    WHOLE = null;
    if (!w) return;
    w.stop = true;
    try { if (w.raf && isFn(G.cancelAnimationFrame)) G.cancelAnimationFrame(w.raf); } catch (e) { /* ignore */ }
  }
  // the whole effect: the take's sound called every animation frame with a growing c, from -1 to the take's end
  function playWhole(eff) {
    stopWhole();
    const X = part(eff.lib);
    if (!X || !isFn(X.sound)) return;
    const end = num(eff.end, 4), opts = effectOpts(eff);
    const w = { t0: null, prev: -1, raf: 0, stop: false };
    WHOLE = w;
    const now = () => (G.performance && isFn(G.performance.now) ? G.performance.now() : Date.now());
    const tick = (stamp) => {
      if (w.stop) return;
      const t = num(stamp, now());
      if (w.t0 == null) w.t0 = t - 1;
      const c = (t - w.t0) / 1000;
      if (c > w.prev) {
        own++;
        try { X.sound(eff.take, 'cast', w.prev, c, opts); } catch (e) { /* a sound never stops the page */ } finally { own--; }
        w.prev = c;
      }
      if (c >= end || !isFn(G.requestAnimationFrame)) { if (WHOLE === w) WHOLE = null; return; }
      w.raf = G.requestAnimationFrame(tick);
    };
    DEV.sound(() => tick(now()));
    noSoundCheck();
  }

  /* ---- the list */
  function playBtn(label, fn) {
    const b = el('button', 'dev-play', label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function row(key, name, when, len) {
    const li = el('li', 'dev-row');
    const main = el('div', 'dev-row-main');
    main.appendChild(el('strong', 'dev-row-name', name));
    if (when) main.appendChild(el('span', 'dev-row-when', when));
    li.appendChild(main);
    if (len) li.appendChild(el('span', 'dev-row-len', len));
    const play = el('div', 'dev-row-play');
    li.appendChild(play);
    if (key) { UI.rows.set(key, li); li.dataset.row = key; }
    return { li, play };
  }
  function slotRow(ul, id) {
    const sl = slotOf(id);
    const r = row('slot:' + id, sl ? sl.name : id, sl ? plainWhen(sl.when) : '', sl ? secs(sl.max) : '');
    const vs = VARIANTS[id];
    if (vs) for (const v of vs) r.play.appendChild(playBtn(v.label, () => playSlot(id, v.step)));
    else r.play.appendChild(playBtn('Play', () => playSlot(id, 0)));
    const mine = vs ? vs.map((v) => ({ key: 'slot:' + id + '#' + v.step, tag: v.label })) : [{ key: 'slot:' + id, tag: null }];
    mineLine(r.li, mine);
    ul.appendChild(r.li);
  }
  function groupCard(name, about, ids) {
    const card = el('div', 'dev-card dev-sound-group');
    card.appendChild(el('h2', null, name));
    card.appendChild(el('p', 'dev-note', about));
    const ul = el('ul', 'dev-rows');
    for (const id of ids) slotRow(ul, id);
    card.appendChild(ul);
    return card;
  }
  // the cue rows of an effect: one row per moment in the take (cues at the same moment share a row)
  function cueTimes(eff) {
    const by = [];
    for (const q of eff.cues) {
      const g = by.find((x) => Math.abs(x.at - q.at) < 1e-6);
      if (g) g.names.push(q.name); else by.push({ at: q.at, names: [q.name], part: q.part });
    }
    return by;
  }
  function joinNames(list) {
    if (list.length < 2) return list[0] || '';
    const low = list.map((n, i) => (i ? n.charAt(0).toLowerCase() + n.slice(1) : n));
    return low.slice(0, -1).join(', ') + ' and ' + low[low.length - 1];
  }
  function cueKey(eff, at) { return 'fx:' + eff.id + ':' + (Math.round(at * 1000) / 1000); }
  function markVersions(eff) {
    const X = part(eff.lib), cur = X ? X.soundPicked : null;
    const list = UI.versionChips.get(eff.id) || [];
    for (const c of list) c.btn.setAttribute('aria-pressed', c.id === cur ? 'true' : 'false');
  }
  function effectBlock(eff) {
    const box = el('div', 'dev-card is-flat dev-sound-effect');
    const head = el('div', 'dev-card-head');
    head.appendChild(el('h3', null, eff.name));
    box.appendChild(head);
    const X = part(eff.lib);
    if (!X) {
      box.appendChild(el('p', 'dev-note is-warn', 'This effect\'s script did not load, so it cannot play here.'));
      return box;
    }
    // the versions: chips, the game's own pick badged
    const vs = Array.isArray(X.SOUNDS) ? X.SOUNDS : [];
    if (vs.length) {
      const bar = el('div', 'dev-switch dev-sound-versions');
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', eff.name + ' sound versions');
      const list = [];
      for (const v of vs) {
        const wrap = el('span', 'dev-sound-version');
        const b = el('button', 'dev-chip', v.name || v.id);
        b.type = 'button';
        if (v.about) b.title = v.about;
        b.addEventListener('click', () => {
          try { if (isFn(X.soundPick)) X.soundPick(v.id); } catch (e) { /* the pick stays */ }
          markVersions(eff);
        });
        wrap.appendChild(b);
        if (gamePick[eff.id] === v.id) wrap.appendChild(el('span', 'dev-badge in-game'));
        bar.appendChild(wrap);
        list.push({ id: v.id, btn: b });
      }
      UI.versionChips.set(eff.id, list);
      box.appendChild(bar);
      markVersions(eff);
    }
    const ul = el('ul', 'dev-rows');
    const end = eff.end;
    const whole = row('fx:' + eff.id + ':whole', 'Whole ' + eff.name, 'Every part in time, as in a match.', secs(end));
    whole.play.appendChild(playBtn('Play', () => playWhole(eff)));
    ul.appendChild(whole.li);
    for (const g of cueTimes(eff)) {
      const r = row(cueKey(eff, g.at), joinNames(g.names), 'At ' + secs(g.at) + ' into the ' + (eff.id === 'cloud' ? 'cloud' : eff.name) + '.', '');
      r.play.appendChild(playBtn('Play', () => playCue(eff, g.at)));
      // the row's sound is the part of its first cue (Launch and Flight rush share one)
      if (typeof g.part === 'string') mineLine(r.li, [{ key: 'fx:' + eff.id + ':' + g.part, tag: null }]);
      ul.appendChild(r.li);
    }
    box.appendChild(ul);
    return box;
  }
  function effectsCard() {
    const card = el('div', 'dev-card dev-sound-group');
    card.appendChild(el('h2', null, 'Effects'));
    card.appendChild(el('p', 'dev-note', 'The Meteor and the Spark cloud: the whole effect, or one part at a time.'));
    card.appendChild(el('p', 'dev-note', 'Picking a version changes what the rows and the moments play until you reload the page.'));
    for (const eff of EFFECTS) card.appendChild(effectBlock(eff));
    return card;
  }
  function topCard() {
    const card = el('div', 'dev-card dev-sound-top');
    card.appendChild(el('h2', null, 'Every sound in the game'));
    card.appendChild(el('p', 'dev-note', 'Press a button to hear it. Every sound is made live in code: there are no sound files yet.'));
    const bar = el('div', 'dev-bar');
    const lab = el('label', 'dev-slider');
    lab.appendChild(el('span', null, 'Effects volume'));
    const r = el('input');
    r.type = 'range'; r.min = '0'; r.max = '1'; r.step = '0.05';
    let lv = 0.5;
    try { const S = part('slotsSfx'); if (S && isFn(S.level)) lv = num(S.level(), 0.5); } catch (e) { lv = 0.5; }
    r.value = String(lv);
    r.addEventListener('input', () => {
      try { const S = part('slotsSfx'); if (S && isFn(S.level)) S.level(Number(r.value)); } catch (e) { /* the bus keeps its level */ }
    });
    lab.appendChild(r);
    bar.appendChild(lab);
    card.appendChild(bar);
    const warn = el('p', 'dev-note is-warn', 'No sound in this browser.');
    warn.hidden = true;
    card.appendChild(warn);
    UI.warn = warn;
    return card;
  }

  /* ---- "Your sounds": setting files, the card, the row controls, the download (Contract F2) */
  function fileBytes(file) {
    if (isFn(file.arrayBuffer)) return file.arrayBuffer();
    return new Promise((resolve, reject) => {
      const r = new G.FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error || new Error('the file could not be read'));
      r.readAsArrayBuffer(file);
    });
  }
  // decodes a copy of the bytes: with the game's context when it has one, else an offline one (never unlocking audio here:
  // a drop is not a click, so the context is made by the first Play press); both forms of decodeAudioData are accepted
  function decodeMine(bytes) {
    return new Promise((resolve, reject) => {
      let c = null;
      try { const S = part('slotsSfx'); c = S && isFn(S.context) ? S.context() : null; } catch (e) { c = null; }
      if (!c) {
        const O = G.OfflineAudioContext || G.webkitOfflineAudioContext;
        if (!isFn(O)) { reject(new Error('no audio in this browser')); return; }
        c = new O(2, 2, 48000);
      }
      let settled = false;
      const ok = (b) => { if (settled) return; settled = true; if (b) resolve(b); else reject(new Error('nothing decoded')); };
      const no = (e) => { if (settled) return; settled = true; reject(e || new Error('not sound')); };
      try {
        const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        const p = c.decodeAudioData(copy, ok, no);
        if (p && isFn(p.then)) p.then(ok, no);
      } catch (e) { no(e); }
    });
  }
  // reads and decodes one file: { ok: true, bytes, buffer } or { ok: false, why: 'big' | 'read' }
  async function readMine(file) {
    if (!file || num(file.size, 0) > MINE_MAX) return { ok: false, why: 'big' };
    try {
      const bytes = new Uint8Array(await fileBytes(file));
      const buffer = await decodeMine(bytes);
      return { ok: true, bytes, buffer };
    } catch (e) { return { ok: false, why: 'read' }; }
  }
  function storeMine(key, file, got) {
    const sec = got.buffer && Number.isFinite(got.buffer.duration) ? got.buffer.duration : null;
    MINE.set(key, { key, was: String(file.name || ''), type: String(file.type || ''), bytes: got.bytes, buffer: got.buffer, seconds: sec, on: true });
    MINE_ERR.delete(key);
    MINE_LAST.delete(key);
  }
  const MINE_WHY = { big: 'Over 20 MB, too big for a sound effect.', read: 'That file could not be read as sound.' };
  // setMine(key, file): one file on one sound; on failure nothing is stored and that sound's item says why
  async function setMine(key, file) {
    if (!soundOf(key) || !file) return { ok: false, why: 'read' };
    const got = await readMine(file);
    if (got.ok) {
      storeMine(key, file, got);
      if (UI.root) UI.root.classList.add('is-mine');
    } else MINE_ERR.set(key, MINE_WHY[got.why]);
    paintMine();
    return got;
  }
  function setResult(text) {
    if (!UI.mineResult) return;
    UI.mineResult.textContent = text;
    UI.mineResult.hidden = !text;
  }
  // many files on the card: each lands on the sounds its name matches (play.wav fills every cost), read once
  async function placeMany(files) {
    let placed = 0;
    const loose = [], unread = [], big = [];
    let zipped = false;
    for (const f of files) {
      const name = String((f && f.name) || '');
      if (/\.zip$/i.test(name)) { zipped = true; continue; }
      const keys = match(name);
      if (!keys.length) { loose.push(name); continue; }
      const got = await readMine(f);
      if (got.ok) {
        for (const k of keys) storeMine(k, f, got);
        placed++;
        if (UI.root) UI.root.classList.add('is-mine');
      } else {
        (got.why === 'big' ? big : unread).push(name);
        for (const k of keys) MINE_ERR.set(k, MINE_WHY[got.why]);
      }
    }
    let text = '';
    if (placed) text += placed + ' placed.';
    if (loose.length) text += ' Not matched: ' + loose.join(', ') + '. Drop those on their rows.';
    if (unread.length) text += ' Could not be read as sound: ' + unread.join(', ') + '.';
    if (big.length) text += ' Over 20 MB, too big for a sound effect: ' + big.join(', ') + '.';
    if (zipped) text += ' Unzip it first, then drop the files.';
    setResult(text.trim());
    paintMine();
  }
  function clearMine(key) {
    MINE.delete(key);
    MINE_ERR.delete(key);
    MINE_LAST.delete(key);
    paintMine();
  }
  // a row's line of items; the drop zone is the whole row with one sound, each item on a row of variants
  function mineLine(li, list) {
    const line = el('div', 'dev-mine');
    li.classList.add('has-mine');
    for (const m of list) {
      const s = soundOf(m.key);
      if (!s) continue;
      const box = el('div', 'dev-mine-item');
      box.dataset.sound = m.key;
      const input = el('input');
      input.type = 'file';
      input.accept = 'audio/*';
      input.hidden = true;
      input.setAttribute('aria-label', 'Your file for ' + s.label);
      input.addEventListener('change', () => {
        const f = input.files && input.files[0];   // only the first dropped file is used
        try { input.value = ''; } catch (e) { /* the same file can still be picked again on most browsers */ }
        if (f) setMine(m.key, f);
      });
      box.appendChild(input);
      line.appendChild(box);
      UI.mineItems.push({ key: m.key, tag: m.tag, box, input });
      if (list.length > 1) DEV.drop(box, input);
    }
    if (!line.firstChild) return;
    if (list.length === 1 && UI.mineItems.length) DEV.drop(li, UI.mineItems[UI.mineItems.length - 1].input);
    li.appendChild(line);
  }
  function paintItem(it) {
    const box = it.box, input = it.input, s = soundOf(it.key), m = MINE.get(it.key);
    for (const ch of Array.from(box.childNodes)) if (ch !== input) box.removeChild(ch);
    const add = (n) => { box.insertBefore(n, input); return n; };
    if (it.tag) add(el('span', 'dev-mine-tag', it.tag));
    if (!m) {
      const code = add(el('code', 'dev-mine-name', s ? s.name : it.key));
      if (s) code.title = 'Name a file ' + s.name + ' and it lands here';
      const b = add(el('button', 'dev-btn is-small is-plain', 'Use your file'));
      b.type = 'button';
      b.addEventListener('click', () => { try { input.click(); } catch (e) { /* no file picker here */ } });
    } else {
      add(el('span', 'dev-mine-file', m.was + (Number.isFinite(m.seconds) ? ', ' + secs(m.seconds) : '')));
      if (s && s.max != null && Number.isFinite(m.seconds) && m.seconds > s.max + 0.005) {
        add(el('span', 'dev-note is-warn', 'Longer than the ' + secs(s.max) + ' this sound has.'));
      }
      const t = add(el('button', 'dev-btn is-small is-plain', m.on ? 'Playing yours' : 'Playing the game\'s'));
      t.type = 'button';
      t.setAttribute('aria-pressed', m.on ? 'true' : 'false');
      t.addEventListener('click', () => { m.on = !m.on; paintMine(); });
      const c = add(el('button', 'dev-btn is-small is-plain', 'Clear'));
      c.type = 'button';
      c.addEventListener('click', () => clearMine(it.key));
    }
    if (MINE_ERR.has(it.key)) add(el('span', 'dev-note is-warn', MINE_ERR.get(it.key)));
  }
  function paintMine() {
    const st = state(), total = sounds().length, n = st.count;
    if (UI.mineCount) {
      UI.mineCount.textContent = n === 0 ? 'None of the ' + total + ' sounds are yours yet.'
        : n === 1 ? '1 of ' + total + ' sounds is yours.' : n + ' of ' + total + ' sounds are yours.';
    }
    if (UI.mineSave) UI.mineSave.disabled = n === 0;
    if (UI.mineClear) UI.mineClear.disabled = n === 0;
    const on = !!(UI.root && UI.root.classList.contains('is-mine'));
    if (UI.mineShow) UI.mineShow.setAttribute('aria-pressed', on ? 'true' : 'false');
    for (const it of UI.mineItems) paintItem(it);
  }
  // "Download my sounds": one stored zip, each file under the game's name with its bytes untouched, then sounds.txt
  function saveMine() {
    if (typeof document === 'undefined') return;
    try {
      const rows = [], entries = [];
      for (const s of sounds()) {
        const m = MINE.get(s.key);
        if (!m) continue;   // a file switched off is still saved
        const file = fileName(s.key, m.was, m.type);
        rows.push({ key: s.key, file, was: m.was, seconds: m.seconds });
        entries.push({ name: file, bytes: m.bytes });
      }
      if (!entries.length) return;
      const now = new Date();
      const two = (v) => (v < 10 ? '0' : '') + v;
      const dateText = now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());
      entries.push({ name: 'sounds.txt', bytes: utf8(listText(rows, dateText)) });
      const data = zip(entries, { y: now.getFullYear(), mo: now.getMonth() + 1, d: now.getDate(), h: now.getHours(), mi: now.getMinutes(), s: now.getSeconds() });
      const url = G.URL.createObjectURL(new G.Blob([data], { type: 'application/zip' }));
      const a = el('a');
      a.href = url; a.download = 'tower-wars-sounds.zip'; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { a.remove(); try { G.URL.revokeObjectURL(url); } catch (e) { /* ignore */ } }, 2000);
    } catch (e) { setResult('The download could not be made: ' + msgOf(e)); }
  }
  function mineCard() {
    const card = el('div', 'dev-card dev-mine-card');
    card.appendChild(el('h2', null, 'Your sounds'));
    card.appendChild(el('p', 'dev-note', 'Hear your own sound files in place of the game\'s: in each row, in a whole effect and in a whole moment.'));
    const zone = el('label', 'dev-drop');
    zone.appendChild(el('strong', null, 'Drop your sound files here'));
    const input = el('input', 'dev-mine-all');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'audio/*';
    zone.appendChild(input);
    zone.appendChild(el('p', 'dev-note', 'A file named like its row lands on that row, for example gateFall.wav. Any other file: drop it on the row itself.'));
    zone.appendChild(el('p', 'dev-note', 'Nothing is uploaded: it stays in your browser. Happy with them? Download your sounds and send the zip to Baz.'));
    card.appendChild(zone);
    DEV.drop(zone, input);
    input.addEventListener('change', () => {
      const files = input.files ? Array.from(input.files) : [];
      try { input.value = ''; } catch (e) { /* ignore */ }
      if (files.length) placeMany(files);
    });
    const result = el('p', 'dev-note dev-mine-result', '');
    result.hidden = true;
    UI.mineResult = result;
    card.appendChild(result);
    const bar = el('div', 'dev-bar');
    UI.mineCount = bar.appendChild(el('span', 'dev-mine-count', ''));
    const show = el('button', 'dev-btn is-small is-plain dev-mine-show', 'Replace one by one');
    show.type = 'button';
    show.title = 'Shows the file name and a Use your file button on every row.';
    show.setAttribute('aria-pressed', 'false');
    show.addEventListener('click', () => {
      const sec = UI.root;
      if (!sec) return;
      // pressed again it hides the row lines, but never while a sound has a file
      if (sec.classList.contains('is-mine')) { if (state().count === 0) sec.classList.remove('is-mine'); } else sec.classList.add('is-mine');
      paintMine();
    });
    UI.mineShow = bar.appendChild(show);
    const save = el('button', 'dev-btn is-main dev-mine-save', 'Download my sounds');
    save.type = 'button';
    save.addEventListener('click', saveMine);
    UI.mineSave = bar.appendChild(save);
    const clear = el('button', 'dev-btn is-small is-plain dev-mine-clear', 'Clear all');
    clear.type = 'button';
    clear.addEventListener('click', () => {
      stopMine();
      MINE.clear(); MINE_ERR.clear(); MINE_LAST.clear();
      setResult('');
      paintMine();
    });
    UI.mineClear = bar.appendChild(clear);
    card.appendChild(bar);
    card.appendChild(el('p', 'dev-note', 'The download is one zip: your files under the game\'s names, with a list of what each one replaces.'));
    return card;
  }
  // a file dropped inside the tab but on no zone must not make the browser open it
  function hasFiles(ev) {
    const dt = ev && ev.dataTransfer;
    if (!dt || !dt.types) return false;
    for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === 'Files') return true;
    return false;
  }
  function catchStrayDrops(sec) {
    sec.addEventListener('dragover', (ev) => { if (hasFiles(ev)) ev.preventDefault(); });
    sec.addEventListener('drop', (ev) => {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      setResult('That landed between rows. Drop it on a row, or on Your sounds.');
    });
  }

  /* ---- the moment player */
  function setStatus(text) { if (UI.status) UI.status.textContent = text; }
  function markPick() {
    for (const c of UI.chips) c.btn.setAttribute('aria-pressed', c.id === UI.pick ? 'true' : 'false');
    const mo = moments().find((x) => x.id === UI.pick);
    if (UI.title) UI.title.textContent = mo ? mo.name : '';
    if (UI.about) UI.about.textContent = mo ? mo.about : '';
  }
  function clearMarks() { for (const li of UI.rows.values()) li.classList.remove('is-fired'); }
  function mark(key) { const li = UI.rows.get(key); if (li) li.classList.add('is-fired'); }
  function fmtAt(t) {
    const r = Math.round(t * 100) / 100;
    return (r < 0 ? '-' : '+') + Math.abs(r).toFixed(2) + ' s';
  }
  function renderStrip() {
    const ul = UI.strip;
    if (!ul) return;
    while (ul.firstChild) ul.removeChild(ul.firstChild);
    const lines = RUN ? RUN.lines : [];
    for (const ln of lines) {
      const li = el('li');
      const b = el('button', 'dev-sound-fired-line');
      b.type = 'button';
      b.title = 'Play this sound alone';
      b.appendChild(el('span', 'dev-sound-at', fmtAt(ln.t)));
      b.appendChild(el('span', 'dev-sound-what', ln.label));
      if (ln.mine) b.appendChild(el('span', 'dev-badge dev-mine-badge', 'yours'));
      b.addEventListener('click', () => { if (ln.kind === 'sfx') playSlot(ln.id, ln.step); else playCue(ln.eff, ln.at); });
      li.appendChild(b);
      ul.appendChild(li);
    }
    if (UI.count) {
      const n = lines.length;
      UI.count.textContent = !RUN ? 'Nothing yet. Pick a moment and press Play this moment.' : n === 1 ? '1 sound' : n + ' sounds';
    }
    if (RUN && !RUN.done) { try { ul.scrollTop = ul.scrollHeight; } catch (e) { /* ignore */ } }
  }
  // a sound heard while a moment records: kept in time order
  function hear(rec) {
    const R = RUN;
    if (!R || R.done || own > 0) return;
    rec.t = R.el - R.zero + num(rec.delay, 0);
    let i = R.lines.length;
    while (i > 0 && R.lines[i - 1].t > rec.t) i--;
    R.lines.splice(i, 0, rec);
    mark(rec.key);
    if (rec.whole) mark(rec.whole);
    renderStrip();
  }
  function sfxLabel(id, step) {
    const sl = slotOf(id), name = sl ? sl.name : id;
    const vs = VARIANTS[id];
    const v = vs ? vs.find((x) => x.step === step) : null;
    if (!v) return name;
    if (v.label.toLowerCase() === name.toLowerCase()) return name;
    return name + ', ' + v.label.charAt(0).toLowerCase() + v.label.slice(1);
  }
  // mine: true when the sound played from the reader's file (its line gets the "yours" badge)
  function heardSfx(id, opts, mine) {
    if (!RUN || RUN.done || own > 0 || typeof id !== 'string') return;
    const o = opts && typeof opts === 'object' ? opts : {};
    const step = Math.max(0, Math.floor(num(o.step, 0)));
    hear({ kind: 'sfx', id, step, delay: Math.max(0, num(o.delay, 0)), label: sfxLabel(id, step), key: 'slot:' + id, mine: mine === true });
  }
  // mineKeys: the sound keys of the parts this call played from the reader's files (null when none)
  function heardTake(lib, take, phone, c0, c1, o, mineKeys) {
    if (!RUN || RUN.done || own > 0 || phone !== 'cast') return;
    if (!(typeof c0 === 'number' && typeof c1 === 'number' && c1 > c0)) return;
    const eff = EFFECTS.find((e) => e.lib === lib && e.take === take);
    if (!eff) return;
    const cues = eff.id === 'cloud' ? cloudCuesAt(num(o && o.delay, readCloudDelay())) : eff.cues;
    for (const q of cues) {
      if (!(q.at >= c0 && q.at < c1)) continue;
      const mine = !!(mineKeys && mineKeys.indexOf('fx:' + eff.id + ':' + q.part) >= 0);
      hear({ kind: 'fx', eff, at: q.at, label: eff.name + ': ' + q.name.charAt(0).toLowerCase() + q.name.slice(1), key: cueKey(eff, q.at), whole: 'fx:' + eff.id + ':whole', mine });
    }
  }

  /* ---- the reader's own files, playing (Contract F2) */
  // starts one stored buffer at audio time `at`: a buffer source into a gain into the game's effects bus
  function startMine(m, c, bus, at, level) {
    const src = c.createBufferSource();
    src.buffer = m.buffer;
    const gn = c.createGain();
    gn.gain.value = level;
    src.connect(gn);
    gn.connect(bus);
    const rec = { src, gn };
    src.onended = () => {
      LIVE.delete(rec);
      try { src.disconnect(); } catch (e) { /* already apart */ }
      try { gn.disconnect(); } catch (e) { /* already apart */ }
    };
    src.start(Math.max(0, at));
    LIVE.add(rec);
    MINE_LAST.set(m.key, at);
    minePlays++;
  }
  function stopMine() {
    for (const rec of Array.from(LIVE)) {
      try { rec.src.onended = null; rec.src.stop(); } catch (e) { /* not started or already over */ }
      try { rec.src.disconnect(); } catch (e) { /* already apart */ }
      try { rec.gn.disconnect(); } catch (e) { /* already apart */ }
    }
    LIVE.clear();
  }
  // a slot play on the reader's file: null when the game's own sound is wanted; else true or false as the original would
  // answer, under the original's gates in its order (slots-sfx.js play): on, a context and a bus, not capture, running, level
  // above 0, and the recipe's minGap between two starts of the same sound key
  function playMineSlot(id, opts) {
    if (typeof id !== 'string') return null;
    const key = keyFor(id, opts && opts.step);
    const m = key ? MINE.get(key) : null;
    if (!m || m.on !== true || !m.buffer) return null;
    const S = part('slotsSfx');
    if (!S || S.on !== true) return false;
    const c = isFn(S.context) ? S.context() : null;
    const bus = c && isFn(S.bus) ? S.bus('sfx') : null;
    if (!c || !bus) return false;
    const T = twc();
    if (T && T.capture === true) return false;
    if (c.state !== 'running') return false;
    const o = opts && typeof opts === 'object' ? opts : {};
    const level = clamp(num(o.gain, 1), 0, 2) * num(S.GAIN, 1);
    if (!(level > 0)) return false;
    const start = num(c.currentTime, 0) + clamp(num(o.delay, 0), 0, 10);
    const book = S.PACK && S.PACK.sounds, r = hasOwn(book, id) ? book[id] : null;
    const gap = Math.max(0, num(r && r.minGap, 0.03));
    if (MINE_LAST.has(key) && Math.abs(start - MINE_LAST.get(key)) < gap) return false;
    startMine(m, c, bus, start, level);
    return true;
  }
  // a take's frame on the reader's files: null when nothing is cut (the original plays as it always did), else the cut moments
  function takeCuts(lib, take, phone, c0, c1, o) {
    if (phone !== 'cast' || !(typeof c0 === 'number' && typeof c1 === 'number' && c1 > c0)) return null;
    const eff = EFFECTS.find((e) => e.lib === lib && e.take === take);
    if (!eff) return null;
    const cut = [];
    for (const p of parts(eff.id, o)) {
      if (!(p.at >= c0 && p.at < c1)) continue;
      const m = MINE.get(p.key);
      if (m && m.on === true && m.buffer) cut.push({ p, m });
    }
    if (!cut.length) return null;
    // the takes' own audio gate (fx-takes.js and spark-takes.js audio()): when it fails the original is silent anyway
    const S = part('slotsSfx'), T = twc();
    if (!S || !S.on || (T && T.capture === true) || !isFn(S.context) || !isFn(S.bus)) return null;
    const c = S.context();
    if (!c || c.state !== 'running') return null;
    const bus = S.bus('sfx');
    if (!bus) return null;
    return { c, bus, ats: cut.map((x) => x.p.at), keys: cut.map((x) => x.p.key), list: cut.map((x) => x.m) };
  }
  // the three wrappers, once (the objects are plain and their callers read them at call time). With no file of the reader's
  // set (MINE empty) each is exactly the old wrapper: the original with the same arguments, its answer, the same logging.
  function wrapAll() {
    if (wrapped) return;
    wrapped = true;
    const S = part('slotsSfx');
    if (S && isFn(S.play) && !S.play.devSound) {
      const orig = S.play;
      const w = function () {
        let r, mine = false;
        if (MINE.size > 0) {
          try {
            const got = playMineSlot(arguments[0], arguments[1]);
            if (got !== null) { r = got; mine = true; }
          } catch (e) { mine = false; }   // the reader's file failed: the game's own sound instead
        }
        if (!mine) r = orig.apply(this, arguments);
        try { if (r === true) heardSfx(arguments[0], arguments[1], mine); } catch (e) { /* logging never breaks a sound */ }
        return r;
      };
      w.devSound = true;
      S.play = w;
    }
    for (const lib of ['fxTakes', 'sparkTakes']) {
      const X = part(lib);
      if (!X || !isFn(X.sound) || X.sound.devSound) continue;
      const orig = X.sound;
      const w = function () {
        const a = arguments;
        let r, cut = null;
        if (MINE.size > 0) { try { cut = takeCuts(lib, a[0], a[1], a[2], a[3], a[4]); } catch (e) { cut = null; } }
        if (cut) {
          // the replaced moments are cut out of the frame's span (the take fires a cue only when c0 <= at < c1), and their
          // files start now at level 1; a throw anywhere here falls back to one plain call of the original
          try {
            for (const m of cut.list) startMine(m, cut.c, cut.bus, num(cut.c.currentTime, 0), 1);
            for (const sp of spans(a[2], a[3], cut.ats)) r = orig.call(this, a[0], a[1], sp[0], sp[1], a[4]);
          } catch (e) {
            cut = null;
            r = orig.apply(this, a);
          }
        } else r = orig.apply(this, a);
        try { heardTake(lib, a[0], a[1], a[2], a[3], a[4], cut ? cut.keys : null); } catch (e) { /* logging never breaks a sound */ }
        return r;
      };
      w.devSound = true;
      X.sound = w;
    }
  }

  // the driver the session shows the moment through (slots-view.js, "The driven mode"); its clock as slots-app.js makeDriver's
  function makeDriver(run) {
    const P = part('slots');
    return {
      match() { return run.m; },
      advance(dt) {
        const m = run.m, step = m.R && num(m.R.dt, 0) > 0 ? m.R.dt : 0.1;
        if (run.done) { run.clock = num(m.t, 0); return; }
        run.el += Math.max(0, num(dt, 0));
        if (run.card && !run.played && run.el >= PLAY_AT) { run.played = true; playCard(run); }
        // one rules tick per 0.1 s owed while the moment runs (none once the match is over)
        const want = run.t0 + run.el;
        let n = 0;
        while (!m.over && m.t + step <= want + 1e-9 && n < 20) { P.step(m); n++; }
        // the clock: the moment's seconds, never ahead of the rules' time by more than a tick; the rules' time once over
        const t = num(m.t, 0);
        if (m.over) run.clock = t;
        else run.clock = Math.max(Math.min(run.clock, t + step), Math.min(Math.max(want, t), t + step));
        if (run.el >= run.stopAt) finish(run, 'done');
      },
      clock() { return run.clock; },
      send(a) { return !run.done && P.input(run.m, 0, a) === true; },
    };
  }
  // the card, played as a tap: given, then sent through the session (so it flies from the hand and makes its tap sound)
  function playCard(run) {
    const V = part('slotsView');
    try {
      run.st.give();
      const s = handle && isFn(handle.state) ? handle.state() : null;
      const ok = s && V && isFn(V.send) ? V.send(s, { type: 'play', card: run.card }) === true : false;
      if (!ok) setStatus('The rules did not take the card this time.');
    } catch (e) { setStatus('The card could not be played: ' + msgOf(e)); }
  }
  function finish(run, why) {
    if (run.done) return;
    run.done = true;
    if (handle && RUN === run) { try { handle.pause(); } catch (e) { /* ignore */ } }
    try { const M = part('slotsTune'); if (M && isFn(M.stop)) M.stop(); } catch (e) { /* ignore */ }
    if (RUN === run) {
      const n = run.lines.length;
      setStatus(why === 'done' ? 'Done: ' + (n === 1 ? '1 sound' : n + ' sounds') + '. Press again to hear it again.' : 'Stopped.');
      if (UI.btn) UI.btn.textContent = 'Play this moment';
    }
  }
  function stopMoment() { if (RUN && !RUN.done) finish(RUN, 'stopped'); }
  function startMoment() {
    const T = twc();
    stopWhole();
    if (RUN && !RUN.done) finish(RUN, 'stopped');
    const modes = T && T.slotsModes, mode = modes && modes[DEV.SYSTEM];
    if (!T || !isFn(T.mount) || !mode || !mode.runnable) { setStatus('The match could not start: the game\'s scripts are missing.'); return; }
    let st;
    try { st = stage(UI.pick); } catch (e) { setStatus('The moment could not be staged: ' + msgOf(e)); return; }
    const t0 = num(st.m.t, 0);
    const run = { id: UI.pick, st, m: st.m, card: st.card, t0, el: 0, clock: t0, played: !st.card, zero: st.card ? PLAY_AT : 0,
      stopAt: (st.card ? PLAY_AT : 0) + st.length, done: false, lines: [] };
    RUN = run;
    clearMarks();
    renderStrip();
    setStatus('Playing...');
    T.host = { rival: 'mix', name: 'Moment', onEnd() {}, driver: makeDriver(run) };
    try {
      if (!handle) {
        if (UI.holder && UI.holder.parentNode) UI.holder.parentNode.removeChild(UI.holder);
        handle = T.mount(UI.box, mode.runnable, { look: 'toy', seed: 7, loop: false, controls: false, caption: false, frame: false, label: 'A moment from a match' });
        const cv = handle && handle.root && isFn(handle.root.querySelector) ? handle.root.querySelector('canvas') : null;
        if (cv) cv.addEventListener('pointerdown', (ev) => { try { if (isFn(cv.setPointerCapture)) cv.setPointerCapture(ev.pointerId); } catch (e) { /* no capture here */ } });
      } else handle.restart();
    } finally {
      T.host = null;   // the session keeps its own copy; the Art pack tab's match must never see this host
    }
    if (!handle || !isFn(handle.state) || !handle.state()) { finish(run, 'stopped'); setStatus('The match could not start here.'); return; }
    if (UI.btn) UI.btn.textContent = 'Play it again';
    noSoundCheck();
  }
  function momentCard() {
    const card = el('div', 'dev-card dev-sound-moment');
    card.appendChild(el('h2', null, 'Play a whole moment'));
    card.appendChild(el('p', 'dev-note', 'A real match: one card goes into play and every sound is listed as it fires.'));
    const pick = el('div', 'dev-switch dev-sound-picks');
    pick.setAttribute('role', 'group');
    pick.setAttribute('aria-label', 'Moments');
    UI.chips = [];
    for (const mo of moments()) {
      const b = el('button', 'dev-chip', mo.card ? cardName(mo.card) : mo.name);
      b.type = 'button';
      b.title = mo.name;
      b.addEventListener('click', () => { UI.pick = mo.id; markPick(); });
      pick.appendChild(b);
      UI.chips.push({ id: mo.id, btn: b });
    }
    card.appendChild(pick);
    const bar = el('div', 'dev-bar');
    const go = el('button', 'dev-btn is-main', 'Play this moment');
    go.type = 'button';
    go.addEventListener('click', () => DEV.sound(startMoment));
    UI.btn = go;
    bar.appendChild(go);
    const status = el('span', 'dev-note dev-sound-status', '');
    UI.status = status;
    bar.appendChild(status);
    card.appendChild(bar);
    const name = el('p', 'dev-sound-title', '');
    const about = el('p', 'dev-note', '');
    UI.title = name; UI.about = about;
    card.appendChild(name);
    card.appendChild(about);
    const stage = el('div', 'dev-sound-stage');
    const box = el('div', 'dev-sound-screen');
    const holder = el('div', 'dev-sound-holder', 'The match shows here.');
    box.appendChild(holder);
    UI.box = box; UI.holder = holder;
    stage.appendChild(box);
    const log = el('div', 'dev-sound-log');
    log.appendChild(el('h4', null, 'What fired'));
    const count = el('p', 'dev-note dev-sound-count', '');
    UI.count = count;
    log.appendChild(count);
    const ul = el('ol', 'dev-sound-fired');
    UI.strip = ul;
    log.appendChild(ul);
    const legend = el('p', 'dev-note dev-sound-legend');
    legend.appendChild(el('span', 'dev-sound-dot'));
    legend.appendChild(el('span', null, 'Rows that fired in the last moment. Click a line to hear it alone.'));
    log.appendChild(legend);
    stage.appendChild(log);
    card.appendChild(stage);
    markPick();
    renderStrip();
    return card;
  }

  /* ---- the tab */
  function build(sec) {
    UI.root = sec;
    UI.rows.clear();
    UI.versionChips.clear();
    UI.mineItems = [];
    sec.classList.add('dev-sound');
    const split = el('div', 'dev-split dev-sound-split');
    const left = el('div', 'dev-stack dev-sound-list');
    const right = el('div', 'dev-sound-side');
    left.appendChild(topCard());
    left.appendChild(mineCard());
    const filed = new Set();
    for (const g of GROUPS) {
      for (const id of g.ids) filed.add(id);
      left.appendChild(groupCard(g.name, g.about, g.ids));
    }
    left.appendChild(effectsCard());
    const loose = slotsList().map((s) => s.id).filter((id) => !filed.has(id));
    if (loose.length) left.appendChild(groupCard('New, not filed yet', 'Sounds the game has that this page has not put in a group yet.', loose));
    right.appendChild(momentCard());
    split.appendChild(left);
    split.appendChild(right);
    sec.appendChild(split);
    catchStrayDrops(sec);
    if (MINE.size) sec.classList.add('is-mine');
    paintMine();
    DEV.onHush(() => { stopMoment(); stopWhole(); stopMine(); });
  }
  function ready() { wrapAll(); }
  function show() { for (const eff of EFFECTS) markVersions(eff); }
  function hide() { stopMoment(); stopWhole(); stopMine(); }

  DEV.tab('sound', { title: 'Sound', build, ready, show, hide });
})();
