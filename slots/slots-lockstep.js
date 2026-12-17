// slots-lockstep.js: tower slots online, the lockstep engine (plan .plans\ltw-tower-slots-pvp.md, step 3, 2026-11-26).
// Exposes TWC.slotsLock = { create, digest, build }. Pure: no clock, no timers, no network, no DOM and no randomness of its own.
// The net layer (slots-net.js) carries its messages and hands it the target tick; this file only decides what to step and when.
// A classic script on the global TWC like the others: loading it defines TWC.slotsLock and nothing else. It needs rules-slots.js
// (TWC.slots) when a function is called, not at load, and never edits the rules or the match beyond input / step.
// The model is the game's online tug (www\game\tug\tug-net.js, header lines 1 to 75: the input log, the front, the hash, "within one
// tick the host's inputs apply before the guest's, each role's by seq", tugNetSend, tugNetAllowedTick, tugNetInputsFor,
// tugNetReportHash); this is the pure core of that, with the same words.
//
// WHO IS WHO. Both players run the same real match, TWC.slots.create({ system, seed, mods }) with equal arguments: the host is side 0
//   and the guest side 1 on both devices. L.me is my side. The guest's flipped picture is the mirror's job (slots-mirror.js), never
//   this file's. The rules are seeded and use plain arithmetic, so the same inputs at the same ticks give the same match everywhere.
//
// TICKS (one meaning, used by queue, the safe tick, advance, the hashes and the proof's reference run).
//   real.tick counts the steps taken (0 at the start). "Stepping tick k" is the one TWC.slots.step call made while real.tick === k;
//   it takes real.tick from k to k + 1. An input stamped t BELONGS TO TICK t: it is applied while real.tick === t, just before
//   stepping tick t, so after that step real.tick === t + 1 and the input's effect is in the state. Tick k has been stepped once
//   real.tick > k; an input that arrives with t < real.tick is LATE (its tick is gone).
//   One tick: every pending input with t === real.tick, the host's (side 0) by seq, then the guest's (side 1) by seq, each applied
//   with TWC.slots.input(real, side, a) and its boolean ignored (both devices get the same answer; whether the rules accept a tap is
//   decided here, identically, never when it is queued); then TWC.slots.step(real). A reference match fed the same stamped inputs
//   through create / input / step in that order is the same match.
//
// TWC.slotsLock.create({ seed, mods, me, delay = 6, hashEvery = 20, out, system = 'round5' }) -> L
//   me is 0 (host) or 1 (guest); delay and hashEvery are whole numbers >= 1; anything else throws. seed and mods go to
//   TWC.slots.create unchanged (mods default {}). out is optional and so is each of its three functions (a missing one is skipped).
//   L.real        the real match. Read it and draw it; never write it, input to it or step it from outside.
//   L.me, L.delay, L.hashEvery   as given.
//   L.tick        (a getter) L.real.tick.
//   L.state       'run' | 'over' (real.over is set) | 'desync' (final; it can follow 'over' when a late hash disagrees).
//   L.desyncAt    null, or the tick of the first mismatch (see HASHES).
//   L.waiting     true when the last advance wanted to step but the next tick was not safe.
//   L.onDesync    null, or a function(tick) the caller sets; called once, right after L.state turns 'desync'.
//   L.stats       { stepped (ticks stepped), waits (advance calls that ended waiting), late (late remote inputs), sent (messages handed
//                 to out), received (remote calls, duplicates and malformed ones included), hashes (comparisons of my hash with theirs
//                 for one tick), lastHashTick (the tick of the last comparison, -1 before any) }.
//   L.queue(action) -> boolean        my tap (QUEUE).
//   L.advance(targetTick) -> n        steps up to the target as far as is safe; returns the ticks stepped (ADVANCE).
//   L.remoteInput({ seq, t, a }), L.remoteFront(n, seq), L.remoteHash(t, h)    what the other side sent (MESSAGES).
//   L.safeTick() -> the last tick it is safe to step now (THE SAFE TICK); advance uses it; a status line or a check may read it.
//
// THE MESSAGES. The engine sends through out.input({ seq, t, a }), out.front(n, seq) and out.hash(t, h); the net layer hands the other
//   side's to L.remoteInput, L.remoteFront and L.remoteHash. Each kind may arrive in any order, late, or more than once. The net layer
//   must deliver every input and front eventually: a lost input is never skipped, so the other side waits for it for good.
//   input { seq, t, a }: my seq-th tap (seq 1, 2, 3, ...), stamped t; a is a fresh canonical action, exactly { type: 'play', card } |
//     { type: 'reroll' } | { type: 'lock', slot } (any other key is dropped). Sent once, when queued.
//   front (n, seq): "no input of mine with t <= n will ever be added, and my last seq when I said so was seq" (seq 0: none sent yet).
//   hash (t, h): digest(real) when real.tick === t (HASHES).
//
// QUEUE. queue(action) stamps t = max(target + delay, t of my last tap, my published front + 1), where target is the latest
//   targetTick given to advance (0 before the first). So stamps never go down from seq to seq (the safe tick relies on it), never
//   land at or under a front I published, and are always above real.tick (real.tick <= the highest target <= my front + 1 - delay),
//   so my own tap is never late on my own device. The tap takes my next seq, goes to out.input and into my own pending list, so both
//   sides' taps reach the match through one path. Returns false and queues nothing when L.state is not 'run' or the action is not one
//   of the three shapes (a 'play' needs a non-empty string card, a 'lock' a whole-number slot; -1 releases).
//
// ADVANCE. advance(targetTick): L.waiting = false; a target that is not a finite number changes nothing and returns 0; otherwise
//   target = floor(targetTick) and, while L.state is 'run' and real.tick < target: if real.tick > safeTick(), L.waiting = true and
//   stop; else step one tick (TICKS). Then my front: n = target + delay - 1, published through out.front(n, my last seq) only when it
//   is above the last one published (the front never goes back, also when the target does). The front follows the target, not my
//   tick, so a device that waits or lags never holds the other side back by more than the message delay; it is published in every
//   state, so the other side can always reach the end.
//
// THE SAFE TICK. A tick S is safe when every input of theirs with t <= S is here; advance steps tick k only when k <= safeTick().
//   Let c be their contiguous prefix: every seq 1..c of theirs has arrived (c = 0 before any), and t(c) the stamp of their input c.
//   safeTick() = the largest of: (1) n of every front (n, s) of theirs received with s <= c; (2) t(c) - 1 when c > 0; (3) every
//   answer it gave before; -1 when none applies.
//   Why it is sound. Two facts hold for any peer running this file (build() makes sure only equal builds meet):
//     F1. A front (n, s) is a true promise: when it was published the sender's last seq was s, and every later tap of the sender is
//         stamped at least n + 1 (QUEUE's third term). So every input of theirs with t <= n has seq <= s.
//     F2. Stamps never go down with seq: t(seq + 1) >= t(seq) (QUEUE's second term).
//     (1) s <= c, so by F1 every input with t <= n has seq <= s <= c, and all of those are here.
//     (2) An input that is not here has seq > c, so by F2 its t >= t(c + 1) >= t(c). Every input with t <= t(c) - 1 is here. (Not
//         t(c) itself: a later seq may share that tick.)
//     (3) What is here only grows and a promise once made holds, so a tick once safe stays safe.
//   Out of order. A duplicate seq is dropped (the first copy counts) and changes nothing. An input past a gap is held and moves c
//     only when the gap closes. A front that arrives before the inputs it covers (s > c) is kept and counts only once c reaches s;
//     until then (2) gives t(c) - 1, which is below the missing input c + 1's stamp: by F2 t(c + 1) >= t(c), and that input was
//     queued after every front with s <= c, so t(c + 1) > their n. A stale front that arrives after a newer one is still a true
//     promise, only a weaker one. So whatever the order, no tick that holds a missing input is ever stepped, and an input can only
//     be late if the peer broke F1 or F2 (a different build or a tampered message), which then ends in a desync (LATE).
//   Liveness: once every message has arrived, c is their last seq and their latest front counts, so safeTick() is their latest front;
//     fronts follow the target clock, so neither side waits on the other's stepping, only on its messages.
//   Compared with tug's tugNetAllowedTick as its header states it ("front.n when every seq up to front.s has arrived, else the last
//     contiguous input's t - 1; -1 before any front; never lower than before"): sound as it stands (it reads its latest front, and
//     one Firebase path delivers its values in order). This file generalises it in two ways, both sound by the proof above and both
//     only letting a device step sooner: every front received is kept (so a reordered older front still counts), and (2) applies also
//     when the front is complete or not yet received (it rests on F2 alone).
//
// LATE AND KNOWN WRONG. A remote input with t < real.tick is never applied in the past: it is counted in stats.late, still counts
//   for the contiguous prefix, and marks my state as known wrong. A remote input whose action is not one of the three shapes is
//   treated alike (counted for the prefix, never applied, marks the state wrong) but not counted as late; the same build never sends
//   one. At my next hash tick the hash I send is digest + '~late', so the other side's comparison fails at the same tick, and
//   L.state turns 'desync' there. When the match is already over (no next hash), it turns 'desync' at once, at the final tick.
//
// HASHES. After a step that leaves real.tick === t with t % hashEvery === 0, or real.over set, or a hash of theirs waiting at t:
//   h = digest(real) (or the marked one, LATE); I keep my last 64 (a whole 120 s match at hashEvery 20 makes 61) and send
//   out.hash(t, h). Their hash for t is compared with mine as soon as both are known, in either arrival order; a duplicate is
//   ignored. The first mismatch sets L.state = 'desync' and L.desyncAt = t, once, calls L.onDesync(t), and stepping stops (queue
//   returns false from then on). The end: the final tick need not be a multiple of hashEvery, so a final hash can be off the grid;
//   an off-grid hash of theirs at a tick I passed without ending there means we did not end together: 'desync' at that tick; any
//   hash of theirs past my own final tick means the same: 'desync' at my final tick.
//
// digest(m) -> 'tick:' + 16 hex digits, a stable fingerprint of a match state. It covers every own field of m except events (only
//   their count), R and mods (fixed by the system, the seed and build()), stats (lab counters; only stats.raids, which the views
//   show) and bots; and every own field of each side except lab (the lab's counters, which no rule reads back). So: the tick and
//   time, the line, zone, late, over, push, guards, pinned, nextId, system, seed, botSeed and dealSeeds; per side hp, shield,
//   energy, slots, fillT, lock, surgeUntil, garrison, guardOut, guardHomeAt, guardAtk, buff (every buff's until), level, ocNext,
//   ocEnergy, gruntT, tower, yanks, inputs, refused, played, last, trap, sprung and dealN (each deal stream is hash32(dealSeed,
//   dealN), so dealN is the only random-generator state a match carries; the bots' generators live in the bots, outside it); and
//   every unit with every field (id, kind, side, x, hp, maxHp, push, dps, speed, atLine, ...). New fields the rules may gain are
//   covered without a change here. Keys are taken in sorted order at every level. Numbers are written with String(n), the language's
//   own shortest round-trip form, which no locale touches, and -0 as '-0': two devices running the same code compute bit-identical
//   doubles, so the exact value is hashed, never rounded (a difference in the last bit is a difference). Strings are JSON-quoted;
//   null, undefined, true and false are n, u, t, f. The text is mixed by TWC.slots.hash32 in two chained lanes (64 bits).
//
// build() -> 12 hex digits, equal on two clients exactly when they run the same rules and this protocol. It hashes VERSION below,
//   the defaults (delay, hashEvery, system), JSON.stringify(TWC.slots.RULES) and JSON.stringify(TWC.slots.SYSTEMS), then every
//   value on TWC.slots in key order, writing the source text (Function.prototype.toString) of every function found there: the
//   exported functions (create, input, step, ...) and those held in exported tables (BOTS, botKit, ...). Carriage returns are
//   removed first, so a CRLF checkout (an Android build from Windows) and an LF one (the test site) give the same key. Limit: a
//   helper the rules file does not export (spawn, the card handlers, the deal table) is out of reach, so a change confined to one of
//   them does not move the key by itself; bump VERSION with such a change.
//
// Nothing here reads a clock, starts a timer, touches the DOM or the network, or draws a random number.

(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const VERSION = 'slots-lock-1';                                       // this protocol; part of build()
  // system: Round five, the game's rules (2026-12-14; Round four from 2026-11-30); part of build(), so this build never meets a Round four build online
  const DEFAULTS = Object.freeze({ delay: 6, hashEvery: 20, system: 'round5' });
  const HASH_KEEP = 64;                                                 // my last hashes kept for a late hash of theirs
  const M_SKIP = new Set(['events', 'R', 'mods', 'stats', 'bots']);     // digest: match fields left out (events and stats.raids added back)
  const SIDE_SKIP = new Set(['lab']);                                   // digest: side fields left out
  const MAX_DEPTH = 24;
  const LATE_MARK = '~late';

  function rules() {
    const S = TWC.slots;
    if (!S || typeof S.create !== 'function' || typeof S.hash32 !== 'function') throw new Error('slotsLock: TWC.slots is not loaded (rules-slots.js first)');
    return S;
  }
  const isInt = Number.isInteger;

  // The three tap shapes, as fresh objects with only their own keys; null for anything else.
  function canon(a) {
    if (!a || typeof a !== 'object') return null;
    if (a.type === 'play') return typeof a.card === 'string' && a.card ? { type: 'play', card: a.card } : null;
    if (a.type === 'reroll') return { type: 'reroll' };
    if (a.type === 'lock') return isInt(a.slot) ? { type: 'lock', slot: a.slot } : null;
    return null;
  }

  // ---- canonical text (digest and build) ----
  const srcOf = (f) => Function.prototype.toString.call(f).replace(/\r/g, '');
  function put(v, p, depth, src) {
    if (depth > MAX_DEPTH) throw new Error('slotsLock: a value is nested too deep');
    if (v === null) { p.push('n'); return; }
    switch (typeof v) {
      case 'undefined': p.push('u'); return;
      case 'number': p.push(Object.is(v, -0) ? '-0' : String(v)); return;
      case 'boolean': p.push(v ? 't' : 'f'); return;
      case 'string': p.push(JSON.stringify(v)); return;
      case 'function': p.push(src ? 'F' + JSON.stringify(srcOf(v)) : 'F'); return;
      case 'object':
        if (Array.isArray(v)) {
          p.push('[');
          for (let i = 0; i < v.length; i++) { put(v[i], p, depth + 1, src); p.push(','); }
          p.push(']');
        } else putObj(v, p, depth, null, src);
        return;
      default: p.push('?' + typeof v);
    }
  }
  function putObj(o, p, depth, skip, src) {
    p.push('{');
    for (const k of Object.keys(o).sort()) {
      if (skip && skip.has(k)) continue;
      p.push(JSON.stringify(k), ':');
      put(o[k], p, depth + 1, src);
      p.push(',');
    }
    p.push('}');
  }
  function mix(text) {                                                  // two chained lanes of the rules' own mixer
    const h32 = rules().hash32;
    let a = 0x811C9DC5, b = 0x2545F491;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = h32(a, c);
      b = h32(c ^ 0x5BD1E995, b);
    }
    return [h32(a, text.length), h32(text.length, b)];
  }
  const hex8 = (x) => (x >>> 0).toString(16).padStart(8, '0');

  function digest(m) {
    if (!m || typeof m !== 'object' || !Array.isArray(m.sides)) throw new Error('slotsLock.digest: not a match');
    const p = [];
    for (const k of Object.keys(m).sort()) {
      if (M_SKIP.has(k)) continue;
      p.push(k, '=');
      if (k === 'sides') {
        p.push('[');
        for (const s of m.sides) { if (s && typeof s === 'object') putObj(s, p, 1, SIDE_SKIP, false); else put(s, p, 1, false); p.push(','); }
        p.push(']');
      } else put(m[k], p, 1, false);
      p.push(';');
    }
    p.push('events=', String(Array.isArray(m.events) ? m.events.length : -1), ';raids=');
    put(m.stats ? m.stats.raids : undefined, p, 1, false);
    const [a, b] = mix(p.join(''));
    return String(m.tick) + ':' + hex8(a) + hex8(b);
  }

  let built = null;                                                     // { of: TWC.slots, key }
  function build() {
    const S = rules();
    if (built && built.of === S) return built.key;
    const p = [VERSION, ';delay=', String(DEFAULTS.delay), ';hashEvery=', String(DEFAULTS.hashEvery), ';system=', DEFAULTS.system, ';'];
    p.push('RULES=', JSON.stringify(S.RULES), ';SYSTEMS=', JSON.stringify(S.SYSTEMS), ';');
    for (const k of Object.keys(S)) { p.push(k, '='); put(S[k], p, 1, true); p.push(';'); }
    const [a, b] = mix(p.join('').replace(/\r/g, ''));
    built = { of: S, key: hex8(a) + hex8(b).slice(0, 4) };
    return built.key;
  }

  function create(opts) {
    const o = opts || {};
    const S = rules();
    const me = o.me;
    if (me !== 0 && me !== 1) throw new Error('slotsLock.create: me must be 0 (host) or 1 (guest)');
    const delay = o.delay === undefined ? DEFAULTS.delay : o.delay;
    const hashEvery = o.hashEvery === undefined ? DEFAULTS.hashEvery : o.hashEvery;
    if (!isInt(delay) || delay < 1) throw new Error('slotsLock.create: delay must be a whole number of ticks, at least 1');
    if (!isInt(hashEvery) || hashEvery < 1) throw new Error('slotsLock.create: hashEvery must be a whole number of ticks, at least 1');
    const out = o.out && typeof o.out === 'object' ? o.out : {};
    const real = S.create({ system: o.system || DEFAULTS.system, seed: o.seed, mods: o.mods || {} });
    const them = 1 - me;

    const pending = [[], []];             // per side (0 host, 1 guest): { seq, t, a } not yet applied
    let mySeq = 0, myLastT = -1;          // my last seq and its stamp
    let target = 0;                       // the latest targetTick given to advance
    let published = -1;                   // my last published front n (-1: none yet)
    let contig = 0, contigT = -1;         // their contiguous prefix and the stamp of its last input
    const early = new Map();              // their seqs past a gap: seq -> t
    const fronts = new Map();             // their fronts not yet usable (s > contig): s -> highest n
    let safeHigh = -1;                    // the highest safe tick answered
    const mine = new Map();               // my hashes: t -> h (insertion order = tick order)
    const theirs = new Map();             // their hashes: t -> { h, done }
    let wrong = false;                    // a late or malformed input of theirs: my state is known wrong (LATE)
    const stats = { stepped: 0, waits: 0, late: 0, sent: 0, received: 0, hashes: 0, lastHashTick: -1 };

    const L = { real, me, delay, hashEvery, state: 'run', waiting: false, desyncAt: null, onDesync: null, stats,
                queue, advance, remoteInput, remoteFront, remoteHash, safeTick };
    Object.defineProperty(L, 'tick', { get: () => real.tick, enumerable: true });

    function emit(name, a, b) {
      const f = out[name];
      if (typeof f !== 'function') return;
      stats.sent += 1;
      if (name === 'input') f.call(out, a); else f.call(out, a, b);
    }
    function desync(t) {
      if (L.state === 'desync') return;
      L.state = 'desync'; L.desyncAt = t; L.waiting = false;
      if (typeof L.onDesync === 'function') L.onDesync(t);
    }

    function queue(action) {
      if (L.state !== 'run') return false;
      const a = canon(action);
      if (!a) return false;
      const t = Math.max(target + delay, myLastT, published + 1);
      mySeq += 1; myLastT = t;
      pending[me].push({ seq: mySeq, t, a });
      emit('input', { seq: mySeq, t, a: { ...a } });
      return true;
    }

    function safeTick() {
      let s = safeHigh;
      if (contig > 0 && contigT - 1 > s) s = contigT - 1;
      for (const [fs, fn] of fronts) if (fs <= contig) { if (fn > s) s = fn; fronts.delete(fs); }
      safeHigh = s;
      return s;
    }

    function stepOne() {
      const k = real.tick;
      for (let side = 0; side < 2; side++) {
        const list = pending[side];
        if (!list.length) continue;
        let due = null, keep = null;
        for (const x of list) {
          if (x.t === k) (due || (due = [])).push(x);
          else if (x.t < k) { stats.late += 1; wrong = true; }    // cannot happen (queue and remoteInput keep them out); never applied
          else (keep || (keep = [])).push(x);
        }
        pending[side] = keep || [];
        if (due) {
          if (due.length > 1) due.sort((x, y) => x.seq - y.seq);
          for (const x of due) S.input(real, side, x.a);
        }
      }
      S.step(real);
      stats.stepped += 1;
      const t = real.tick;
      if (real.over && L.state === 'run') L.state = 'over';
      if (t % hashEvery === 0 || real.over || theirs.has(t)) hashAt(t);
      if (real.over) for (const tt of theirs.keys()) if (tt > t) { desync(t); break; }   // they hashed past my end
    }

    function hashAt(t) {
      let h = digest(real);
      const marked = wrong;
      if (marked) { h += LATE_MARK; wrong = false; }
      mine.set(t, h);
      if (mine.size > HASH_KEEP) {
        mine.delete(mine.keys().next().value);
        const oldest = mine.keys().next().value;
        for (const [tt, th] of theirs) if (tt < oldest && th.done) theirs.delete(tt);
      }
      emit('hash', t, h);
      if (marked) desync(t);
      const th = theirs.get(t);
      if (th && !th.done) compare(t, th);
    }

    function compare(t, th) {
      th.done = true;
      stats.hashes += 1; stats.lastHashTick = t;
      if (mine.get(t) !== th.h) desync(t);
    }

    function advance(targetTick) {
      L.waiting = false;
      if (typeof targetTick !== 'number' || !Number.isFinite(targetTick)) return 0;
      target = Math.floor(targetTick);
      let n = 0;
      while (L.state === 'run' && real.tick < target) {
        if (real.tick > safeTick()) { L.waiting = true; break; }
        stepOne();
        n += 1;
      }
      if (L.waiting) stats.waits += 1;
      const f = target + delay - 1;
      if (f > published) { published = f; emit('front', f, mySeq); }
      return n;
    }

    function remoteInput(msg) {
      stats.received += 1;
      if (!msg || typeof msg !== 'object') return;
      const seq = msg.seq, t = msg.t;
      if (!isInt(seq) || seq < 1 || !isInt(t)) return;                // cannot be placed: ignored
      if (seq <= contig || early.has(seq)) return;                     // a duplicate: the first copy counts
      early.set(seq, t);
      while (early.has(contig + 1)) { contig += 1; contigT = early.get(contig); early.delete(contig); }
      const a = canon(msg.a);
      if (t < real.tick) {                                             // its tick is gone: never applied in the past
        stats.late += 1; wrong = true;
        if (L.state === 'over') desync(real.tick);
        return;
      }
      if (!a) { wrong = true; if (L.state === 'over') desync(real.tick); return; }
      pending[them].push({ seq, t, a });
    }

    function remoteFront(n, seq) {
      stats.received += 1;
      if (!isInt(n) || !isInt(seq) || seq < 0) return;
      const had = fronts.get(seq);
      if (had === undefined || n > had) fronts.set(seq, n);
    }

    function remoteHash(t, h) {
      stats.received += 1;
      if (!isInt(t) || (typeof h !== 'string' && typeof h !== 'number')) return;
      if (theirs.has(t)) return;                                       // a duplicate: the first copy counts
      if (mine.has(t)) { const th = { h: String(h), done: false }; theirs.set(t, th); compare(t, th); return; }
      if (real.over && t > real.tick) { desync(real.tick); return; }   // they hashed past my end
      if (t < real.tick) {                                             // a tick I passed without hashing
        if (t % hashEvery !== 0) desync(t);                            // their off-grid final hash where I did not end
        return;                                                        // an on-grid hash older than my last HASH_KEEP: nothing to compare
      }
      theirs.set(t, { h: String(h), done: false });                    // ahead of me: compared when I get there
    }

    return L;
  }

  TWC.slotsLock = { create, digest, build };
})(globalThis);
