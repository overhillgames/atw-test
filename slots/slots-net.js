// slots-net.js: tower slots online, the net layer (plan .plans\ltw-tower-slots-pvp.md, step 4, 2026-11-26).
// Exposes TWC.slotsNet. Finds or hosts a room, agrees the seed and the start time, carries the lockstep engine's inputs, fronts
// and hashes between the two players, and ends the match on a left mark, a lost connection or a desync. It never steps the match
// for the app and never draws: the app (slots-app.js, step 5) calls session.lock.queue(action) for a tap and, every frame,
// session.lock.advance(session.targetTick()).
// A classic script on the global TWC like the others. Loading it defines TWC.slotsNet and NOTHING else: no database call, no
// channel, no timer, no listener. It needs rules-slots.js (TWC.slots) and slots-lockstep.js (TWC.slotsLock) when find() runs.
// The model is the game's online tug, www\game\tug\tug-net.js (header lines 13 to 72): the same room shape under rooms/, the same
// matchmaking steps (scan, claim with update then re-read, host a waiting room, yield to an older room) and the same timings.
// Private names start with no prefix; everything lives inside the closure below.
//
// ---------------------------------------------------------------------------------------------------------------------------
// THE PUBLIC MEMBERS (TWC.slotsNet)
//   backend         'firebase' | 'local' (a getter, resolved on first read, never at load: 'local' when the page address has
//                   ?net=local, else 'firebase'). With an adapter given through use(), it is that adapter's name ('test' when
//                   it has none).
//   available()     -> boolean: the backend's pieces are there (firebase: window.MP and the Firebase SDK are loaded; local:
//                   BroadcastChannel and localStorage work) and the last connect attempt did not fail. find() always tries
//                   again, whatever this says.
//   find({ onState(state, info), look })   starts connecting and searching. A search or match still running is ended first (a match
//                   as by leave('new-search'), a search as by cancel()). onState is called on a fresh timer task, never inside
//                   find or a database callback, in the order the states happened, and never after cancel(), leave() or reset().
//                   look (optional, plan .plans/ltw-slots-run-2-packs.md, step 8): my pick, the pack I wear, sent with the room.
//                   Cleaned first (cleanLook: a string of 1 to 24 characters from a-z, 0-9, '_' and '-'); anything else is not
//                   written at all (never undefined or null).
//   cancel()        while connecting / searching / found / starting: stops, cleans up (below) and goes quiet. During 'playing'
//                   it acts as leave('cancel'). Returns true when something was running.
//   leave(reason)   during found / starting / playing: writes my left mark (unless reason is 'over'), marks the room finished,
//                   ends my session and goes quiet. Before 'found' it acts as cancel(). Returns true when something was running.
//   reset()         cancel() or leave('reset') whatever runs, then back to the just-loaded state (the backend is read again,
//                   a local or firebase adapter this file made is closed; closing the firebase one also deletes the player's
//                   random ID, see THE TWO BACKENDS). The seams set through use() are kept.
//   use({ adapter, clock, timers, location })   THE TEST SEAMS (below). Each key given replaces that seam (null clears it);
//                   use(null) clears all four. Returns TWC.slotsNet.
//   status()        -> { backend, state ('idle' or the last state), phase (internal: 'idle' | 'connecting' | 'joining' |
//                   'hosting' | 'handshake' | 'found' | 'starting' | 'playing' | 'ended'), roomId, role }. For checks and logs.
//   C               the constants (frozen; below).
//
// THE STATES, in order, with the info each one gets
//   'connecting'    { backend }                              at once, inside find's first timer task.
//   'unavailable'   { backend, reason }                      instead of searching: reason 'no-backend' (the pieces are missing),
//                   'no-engine' (TWC.slotsLock or TWC.slots missing), 'sign-in' (connect failed or gave no uid), 'timeout'
//                   (connect took longer than CONNECT_TIMEOUT_MS), 'search-failed' (SEARCH_TRIES scans in a row failed). Final.
//   'searching'     { backend, name, reason }                connected, scanning or hosting. reason is null, or
//                   'opponent-left' when an opponent gave up before the start and the search began again (the session that
//                   came with 'found' is dead then: drop it).
//   'found'         session                                  an opponent and a start time are agreed; session.lock exists.
//   'starting'      session                                  FOUND_SHOW_MS after 'found' (the countdown to startAt).
//   'playing'       session                                  once the server clock reaches startAt (checked every HEARTBEAT_MS).
//   'left'          session (end 'left')                     the OPPONENT left during the match: I win. Final.
//   'gone'          session (end 'gone')                     the opponent's connection was lost for GONE_GRACE_MS, or nothing
//                   at all was heard from it by startAt + GONE_GRACE_MS: I win. A reconnect inside the grace does not end it. Final.
//   'desync'        session (end 'desync')                   the engine found a hash mismatch (L.onDesync, or L.state seen as
//                   'desync'); session.lock.desyncAt says where. Final.
//   A NORMAL END has no state: when session.lock.state turns 'over' (seen inside lock.advance or the heartbeat) the session winds
//   down quietly (session.state and session.end become 'over'); the app reads the result from session.lock.real.
//
// THE SESSION (the info of 'found' and every later state)
//   role ('host' | 'guest'), me (0 host | 1 guest: my side in the real match), seed (uint32, the host's), startAt (server ms),
//   opponentName, myName, roomId, backend,
//   opponentLook    the opponent's pick (a cleaned look string) or null: read from the room at the same moment and by the same
//                   path as opponentName (the host: slots/guestLook as it stood when the guest was accepted, else in the room
//                   at the start; the guest: slots/hostLook in the room at the start). A room without it (an older build, or a
//                   player who sent no look) and a value that fails cleanLook both give null.
//   lock           an L from TWC.slotsLock.create({ seed, mods: {}, me, delay: DELAY, hashEvery: HASH_EVERY, system: SYSTEM, out }).
//                   Two things are this file's: lock.advance is wrapped (it notes the time of the app's call, then checks for
//                   the end) and lock.onDesync is set; the app must not replace either.
//   targetTick()    the tick the match should be at now from the server clock: 0 before startAt, then whole ticks since startAt
//                   (a tick is the rules' R.dt, 0.1 s, so floor((serverNow - startAt) / 100)).
//   serverNow()     my clock plus the backend's server offset, in ms.
//   link()          the link readout (plan .plans/ltw-online-tap-feel.md, step 4): how old the opponent's fronts are when they arrive.
//                   A front n is published when the sender's clock reaches tick n - DELAY + 1, so on the server clock it is born at
//                   startAt + (n - DELAY + 1) * tick, and its age on arrival is serverNow - that, at least 0. Only a front higher than
//                   every front counted before counts, only when n >= DELAY and serverNow is at or past startAt. The ages go into a
//                   histogram of 201 bins of 10 ms (the last holds 2 s and more). link() is null under 20 samples, else
//                   { samples, typical, slow, worst } in whole ms: the 50th and 95th percentile (the upper edge of the bin, never above
//                   worst) and the largest. Nothing is written to the room and no message changes.
//   state           the latest state given to onState ('over' after a normal end, 'quit' after my own leave).
//   end             null while live; 'over' | 'left' | 'gone' | 'desync' | 'quit' once it ended.
//   opponentAway    true while the opponent's gone mark is set (inside the grace; for a "Waiting for opponent" note).
//
// WHAT THE APP DOES
//   Play Online: find({ onState }). On 'found' keep the session and start drawing session.lock.real (my side is session.me); on
//   'starting' show the count to session.startAt; from 'found' on, every frame: session.lock.advance(session.targetTick())
//   (it steps nothing before startAt), a tap: session.lock.queue(action). On 'searching' with a session in hand: drop it.
//   Leave button: leave('quit'). Cancel button (before the match): cancel(). The end: lock.state 'over' (draw the result), or
//   'left' / 'gone' / 'desync' from onState. Play again: find() again (or reset() then find()). Back to the menu: reset().
//   THE ONE TIMER THIS FILE OWNS FOR THE ENGINE: a heartbeat every HEARTBEAT_MS from 'found' to the end. When the app has not
//   called lock.advance for KEEPALIVE_MS (a background tab stops animation frames), the heartbeat calls the raw advance with
//   targetTick() itself, because that is the only way the engine publishes a front, and without fronts the opponent would stop
//   (tug's heartbeat exists for the same reason). In a visible tab the app's own calls make it do nothing but its checks.
//
// THE ROOM (rooms/<id>; ids 'slots-<server ms base 36>-<6 base-36 chars>')
//   { createdAt: server ms, status: 'slots-waiting' | 'slots-active' | 'slots-finished', mode: 'slots', build: TWC.slotsLock.build(),
//     host: uid, hostTabId, hostName, guest: null | uid, guestTabId, guestName, seed: uint32,
//     slots: { startAt: null | server ms,
//       with: the guest tab id the host accepted (written in one update with startAt; added to tug's shape, see MATCHMAKING)
//       in:{ host: { '000001': { t, a }, ... }, guest: { ... } }    every input, one child per seq (6 digits), never overwritten
//       front: { host: { n, s }, guest: { n, s } }                  the latest front, overwritten (each value supersedes the last)
//       hash: { host: { '0000020': h, ... }, guest: { ... } }       every hash, one child per tick (7 digits), never overwritten
//       left: { host: null | ts, guest: null | ts }                 a player left (leave, or a give-up before the start)
//       gone: { host: null | ts, guest: null | ts }                 the on-disconnect mark, cleared again on every connect
//       hostLook: look      the host's pick, written inside the slots node of the set that makes the room (only when find got a
//                           clean look); never written again
//       guestLook: look } } the guest's pick, written as slots/guestLook in the same update as its claim (only when clean)
//   Every later write under slots is a path write (slots/with, slots/startAt, slots/left/<role>, slots/in/..., slots/front/...,
//   slots/hash/..., slots/gone/...), never a whole-node set, so neither look is wiped. Both are optional: a build that sends no
//   look (before step 8) meets this one as before, and its player is shown in the other pack.
//   Names: 'Player-' + the first four characters of my uid (tug's rule; neither the game nor tug keeps a player name). In local
//   mode the uid is 8 random base-36 characters.
//
// MATCHMAKING (tug's steps). Scan the newest SCAN_LIMIT rooms with status 'slots-waiting'. Joinable: mode 'slots', the same build,
//   no guest, a host and a numeric seed, not mine (hostTabId, else host uid), createdAt within STALE_MS of the server clock. Oldest
//   first: claim = read, check, update { guest, guestName, guestTabId, status 'slots-active' } (plus 'slots/guestLook' when I
//   have a clean look; a room's look is never a reason to skip it), read again (the adapter's
//   exclusive(), when it has one, wraps those four steps); the room still there, active and not given to another tab: wait for
//   the host's answer (below), at most HANDSHAKE_MS. Nothing joinable: host my own waiting room
//   (an on-disconnect remove guards it) and scan again every POLL_MS, yielding to an older room (mine is removed first). A guest
//   in my room makes me the host: the on-disconnect remove is cancelled and I write, in one update, slots/with = that guest's tab
//   and slots/startAt = server now + START_DELAY_MS. The guest watches the room and starts only when slots/with is its own tab
//   (and goes back to searching if the room vanishes, is finished, is left by the host or slots/with names another tab; a
//   guestTabId overwritten by a late second claim alone does not send it back). Without an exclusive claim two guests can both
//   pass the verify read when their writes land in an unlucky order (tug has the same gap); slots/with makes sure that exactly
//   the guest the host plays starts. startAt known: 'found'.
//
// EVERY KIND OF END, AND THE ROOM AFTERWARDS
//   cancel() while connecting: nothing was written. While hosting: my waiting room is removed. After a claim (a guest only when
//     slots/with names it, or names nobody yet and guestTabId is its own) or with a guest in my room (before or after
//     'found'): the room is marked 'slots-finished' with my left mark; the other side, still before
//     startAt, goes back to searching on its own (tug's rule: a room given up before the start sends the other side back).
//   leave(): the room is marked 'slots-finished' with my left mark; the opponent gets 'left' (or, before startAt, searches again).
//   'left' / 'gone' / 'desync' / a normal end ('over'): the room is marked 'slots-finished' (no left mark of mine), my on-disconnect
//     mark is cancelled, every listener is detached and the heartbeat stops. The finished room stays in the database until a
//     later search removes it (OLD ROOMS).
//   After any end, messages the engine still hands to out are dropped (the opponent needs nothing more: the front published in
//   the advance that reached the end already covers the last tick, and every input was written when it was queued).
//
// OLD ROOMS (plan .plans/ltw-online-cleanup-and-rules.md, contract B). CLEAN_DELAY_MS after find() has connected, a page whose
//   adapter has oldRooms() reads the CLEAN_LIMIT lowest 'slots-' ids up to KEEP_ROOMS_MS ago (the time is in the id) and removes
//   every one that old, whoever made it and whatever its status. A room's age is its createdAt, else the time in its id, judged
//   by the server's clock as it is known after the read. Once per find(), beside the search and never in its way: a failed read
//   or remove is one warning. The old game's rooms ('tug-', 'room-') are left alone.
//
// THE TEST SEAMS: TWC.slotsNet.use({ adapter, clock, timers, location })
//   adapter   an object with the ADAPTER INTERFACE below. Given, it is used for everything and no backend is chosen (no Firebase,
//             no MP, no BroadcastChannel). Two vm contexts handed adapters on one shared in-memory database play each other.
//             reset() never closes an adapter given here.
//   clock     { now() -> ms }. Every time this file reads (and the local backend's stamps and presence) comes from it. Default
//             Date.now.
//   timers    { setTimeout(fn, ms), clearTimeout(id), setInterval(fn, ms), clearInterval(id) }. Every timer this file and its
//             local backend start goes through it, so a test advances fake time by hand. Default: the global ones.
//   location  { search } read for ?net=local instead of the global location.
//
// THE ADAPTER INTERFACE (every database touch goes through one of these; paths are 'a/b/c' strings without a leading slash)
//   name                         a string ('firebase', 'local', or the test's).
//   available() -> boolean       the backend's pieces are present (a quick check, no network).
//   connect() -> Promise<{ uid, tabId, name? }>   signs in; rejects (or gives no uid) when it cannot. Called on every find();
//                                must be safe to call again once connected.
//   offset() -> ms               server clock minus clock.now() (firebase: .info/serverTimeOffset; local: 0).
//   stamp() -> value             a server timestamp to write (firebase: ServerValue.TIMESTAMP; local: clock.now()).
//   get(path) -> Promise<value | null>                  one read (objects with no children read as null).
//   set(path, value) -> Promise                          replace the node (null or undefined removes it).
//   update(path, patch) -> Promise                       for every key of patch (a key may hold '/'), set(path/key, value).
//   remove(path) -> Promise
//     The promises of set / update / remove resolve once the write is done, so a get after them sees it.
//   listen(path, kind, cb) -> off()   kind 'value': cb(value) once at once and again whenever the value changed (coalescing
//                                     is allowed: only the latest value must arrive). kind 'child': cb(key, value) once for
//                                     every child, the present ones at once and each new one later (any order; a child is
//                                     written once and never changes). Late delivery and batches are fine. off() stops it and
//                                     may be called from inside cb.
//   waiting(status, limit) -> Promise<{ id: room }>   the rooms whose status equals status, the last `limit` by id.
//   oldRooms(from, to, limit) -> Promise<{ id: room }> (optional)   the first `limit` rooms whose id is between from and to (both
//                                included, compared as text), in id order. Without it no old room is removed (OLD ROOMS).
//   onDisconnect(path, op, value) -> Promise   op 'set' (value) or 'remove': a write the backend makes when this client is lost.
//   cancelDisconnect(path) -> Promise          drops the on-disconnect write registered for path.
//   onConnected(cb) -> off()     cb(true) on connect and on every reconnect (and cb(false) when lost, if known).
//   exclusive(name, fn) -> Promise (optional) runs fn() so that no other client runs a function of the same name meanwhile.
//   close() (optional)           stops what the adapter started (reset() calls it on adapters this file made).
//
// THE TWO BACKENDS IN THIS FILE
//   firebase  window.MP for sign-in and identity (MP.isAvailable, MP.getMyUid, MP.getMyTabId; MP.init() when nobody signed in yet)
//             and firebase.database() for the rest: the same paths and the same kinds of writes as tug. The database's rules are
//             firebase/database.rules.json (rooms readable by any signed-in user; a room written by its host, its guest or
//             whoever takes its empty seat; a room over 30 days old deletable by any signed-in user; .indexOn ["status",
//             "host"]); node tools/check-rules.mjs runs this file against them. The waiting scan is
//             orderByChild('status').equalTo('slots-waiting').limitToLast, the old rooms' orderByKey().limitToFirst.
//             close() lets the reads and writes still on their way, and the tidying up that host() and claim() do behind them,
//             finish on this database, and hands that promise to MP.forget, which then deletes the random ID (deleting signs
//             the page out, so a write behind it would be refused). The next find() signs in anew.
//   local     (?net=local) two tabs or pages of one origin. The store is localStorage under (ATW_BUILD.storagePrefix or '') +
//             'slots-net:', one key per written path holding that node's JSON (a read merges a key, its ancestors and its
//             descendants, deeper and newer winning), so the two players never write the same key except the room's shared
//             fields. Change notices go over a BroadcastChannel named (prefix) + 'slots-net', and every tab re-reads its
//             listened paths every LOCAL_POLL_MS as well. The claim runs inside navigator.locks when the browser has it.
//             Presence: each tab writes '~p/<tabId>' = now every LOCAL_BEAT_MS; its on-disconnect writes wait in '~d/<tabId>'.
//             pagehide applies them at once (a closed or reloaded tab); any tab applies another tab's when its presence is older
//             than LOCAL_STALE_MS; a tab that finds its own presence swept counts as reconnected. Rooms older than
//             LOCAL_ROOM_TTL_MS are deleted (so it has no oldRooms). The server clock is the PC's own clock. Local mode makes no Firebase or MP call.
//
// Randomness: room ids, seeds and local ids come from crypto.getRandomValues when there is one, else from TWC.slots.hash32 over
// the clocks and a counter. The match itself draws nothing here (the rules seed from the room's seed).

(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const C = Object.freeze({
    SYSTEM: 'round5',             // the rules system played online (Round five: Round four with the Meteor, the Spark cloud and restarting buffs)
    DELAY: 6,                     // a tap applies this many ticks later on both clients (0.6 s)
    HASH_EVERY: 20,               // the engine hashes every 20 ticks (2 s)
    HEARTBEAT_MS: 100,            // the session's heartbeat (tug's): the playing switch, the end checks, the keep-alive
    KEEPALIVE_MS: 500,            // no app advance for this long: the heartbeat advances (fronts keep flowing from a hidden tab)
    STALE_MS: 90000,              // a waiting room older than this is skipped (tug's, classic's)
    POLL_MS: 2500,                // matchmaking re-scan (tug's)
    START_DELAY_MS: 3000,         // startAt = the host's server clock + this, once the guest is in (tug's)
    FOUND_SHOW_MS: 600,           // 'found' to 'starting' (tug's "Starting..." beat)
    HANDSHAKE_MS: 10000,          // a guest waits this long for the host's slots/with and startAt, then searches again
    GONE_GRACE_MS: 10000,         // a disconnected opponent forfeits after this (tug's)
    SCAN_LIMIT: 20,               // waiting rooms read per scan (tug's)
    SEARCH_TRIES: 3,              // failed scans in a row before 'unavailable' (tug's)
    CONNECT_TIMEOUT_MS: 10000,    // sign-in longer than this: 'unavailable'
    KEEP_ROOMS_MS: 2595600000,    // a room older than this is removed: 30 days and 1 hour, so it is past the database rule's 30 days
    CLEAN_LIMIT: 10,              // old rooms read, and at most removed, per find()
    CLEAN_DELAY_MS: 1500,         // the old rooms are looked for this long after the search began
    SEQ_DIGITS: 6,                // input keys: '000001'
    HASH_DIGITS: 7,               // hash keys: '0000020'
    LOCAL_BEAT_MS: 1000,          // local: presence written this often
    LOCAL_STALE_MS: 5000,         // local: a tab silent this long is lost (its on-disconnect writes are applied)
    LOCAL_POLL_MS: 250,           // local: listened paths re-read this often (besides the channel's notices)
    LOCAL_ROOM_TTL_MS: 600000     // local: rooms older than this are deleted
  });

  // The link readout's histogram (makeSession): bins of LAG_BIN_MS, the last one open-ended, and the samples needed before it speaks.
  const LAG_BINS = 201, LAG_BIN_MS = 10, LAG_MIN_SAMPLES = 20;

  const isFn = (f) => typeof f === 'function';
  const str = (v) => (typeof v === 'string' ? v : '');
  const pad = (n, d) => String(n).padStart(d, '0');
  // A look (a pack id) as it may travel with the room: 1 to 24 characters from a-z, 0-9, '_' and '-', else null (not written,
  // and read as no look).
  const LOOK_RE = /^[a-z0-9_-]+$/;
  const cleanLook = (v) => (typeof v === 'string' && v.length <= 24 && LOOK_RE.test(v) ? v : null);

  // ---------------------------------------------------------------------------------------------- seams and helpers
  const seams = { adapter: null, clock: null, timers: null, location: null };
  const DEFAULT_CLOCK = { now: () => Date.now() };
  let defaultTimers = null;
  function clock() { return seams.clock || DEFAULT_CLOCK; }
  function T() {
    if (seams.timers) return seams.timers;
    if (!defaultTimers) {
      defaultTimers = {
        setTimeout: (f, ms) => g.setTimeout(f, ms), clearTimeout: (id) => g.clearTimeout(id),
        setInterval: (f, ms) => g.setInterval(f, ms), clearInterval: (id) => g.clearInterval(id)
      };
    }
    return defaultTimers;
  }
  function warn(what, detail) {
    const c = g.console;
    if (c && isFn(c.warn)) c.warn('[slots-net] ' + what, detail === undefined ? '' : detail);
  }
  // A fire-and-forget write: a throw and a rejection both end as one warning.
  function write(what, run) {
    try {
      const p = run();
      if (p && isFn(p.then)) p.then(null, (e) => warn(what + ' failed', e && e.message));
    } catch (e) {
      warn(what + ' failed', e && e.message);
    }
  }
  function offAll(offs) {
    while (offs.length) {
      const off = offs.pop();
      try { if (isFn(off)) off(); } catch (e) { warn('detach failed', e && e.message); }
    }
  }
  function storagePrefix() {
    const b = g.ATW_BUILD;
    return b && typeof b.storagePrefix === 'string' ? b.storagePrefix : '';
  }

  let entropyN = 0;
  function mix32(a, b) {
    const S = TWC.slots;
    if (S && isFn(S.hash32)) return S.hash32(a >>> 0, b >>> 0) >>> 0;
    let h = (Math.imul((a >>> 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ (b >>> 0)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function strHash(s) {
    let h = 0x2545F491;
    for (let i = 0; i < s.length; i++) h = mix32(h, s.charCodeAt(i));
    return h;
  }
  // 32 random bits: crypto when there is one, else the clocks and a counter mixed (never the system's random numbers).
  function random32(salt) {
    const cr = g.crypto;
    if (cr && isFn(cr.getRandomValues)) {
      try { const a = new Uint32Array(1); cr.getRandomValues(a); return a[0] >>> 0; } catch (e) { /* fall through */ }
    }
    entropyN += 1;
    const pf = g.performance && isFn(g.performance.now) ? g.performance.now() : 0;
    let x = mix32(Date.now() % 4294967296, entropyN);
    x = mix32(x, Math.floor(clock().now() * 7) % 4294967296);
    x = mix32(x, Math.floor(pf * 1000) % 4294967296);
    return mix32(x, strHash(str(salt)));
  }
  function base36(n, len) { return (n >>> 0).toString(36).padStart(len, '0').slice(-len); }

  // ---------------------------------------------------------------------------------------------- module state
  function blank() { return { backend: null, adapter: null, connectFailed: false, run: null }; }
  let M = blank();

  function wantsLocal() {
    try {
      const loc = seams.location || g.location;
      const q = loc && typeof loc.search === 'string' ? loc.search : '';
      return /(?:^|[?&])net=local(?:&|$)/.test(q);
    } catch (e) {
      return false;
    }
  }
  function backendName() {
    if (seams.adapter) return typeof seams.adapter.name === 'string' && seams.adapter.name ? seams.adapter.name : 'test';
    if (!M.backend) M.backend = wantsLocal() ? 'local' : 'firebase';
    return M.backend;
  }
  function adapter() {
    if (seams.adapter) return seams.adapter;
    if (!M.adapter) M.adapter = backendName() === 'local' ? makeLocal() : makeFirebase();
    return M.adapter;
  }
  function adapterOk(ad) {
    try { return !!ad && (!isFn(ad.available) || !!ad.available()); } catch (e) { return false; }
  }
  function serverNow(ad) {
    let off = 0;
    try { off = ad && isFn(ad.offset) ? Number(ad.offset()) || 0 : 0; } catch (e) { off = 0; }
    return clock().now() + off;
  }

  // onState on a fresh task, in order, dropped once the run is no longer this module's run.
  function emit(run, state, info) {
    run.state = state;
    if (run.sess && info === run.sess.pub) run.sess.pub.state = state;
    if (!run.onState) return;
    T().setTimeout(() => {
      if (M.run !== run) return;
      try { run.onState(state, info); } catch (e) { warn('onState threw', e && e.message); }
    }, 0);
  }
  function clearWait(run) {
    if (run.waitTimer !== null) { T().clearTimeout(run.waitTimer); run.waitTimer = null; }
  }
  function clearRunTimers(run) {
    clearWait(run);
    if (run.connTimer !== null) { T().clearTimeout(run.connTimer); run.connTimer = null; }
    if (run.pollTimer !== null) { T().clearInterval(run.pollTimer); run.pollTimer = null; }
    if (run.goTimer !== null) { T().clearTimeout(run.goTimer); run.goTimer = null; }
    if (run.cleanTimer !== null) { T().clearTimeout(run.cleanTimer); run.cleanTimer = null; }
  }
  const searching = (run) => run.phase === 'joining' || run.phase === 'hosting';

  // ---------------------------------------------------------------------------------------------- find, connect
  function find(opts) {
    const o = opts || {};
    const old = M.run;
    if (old && old.phase !== 'ended') stopRun(old);
    const run = {
      onState: isFn(o.onState) ? o.onState : null, phase: 'connecting', state: null, ad: null, me: null, build: null,
      roomId: null, room: null, role: null, accepted: null, offs: [], connTimer: null, pollTimer: null, goTimer: null,
      waitTimer: null, cleanTimer: null, busy: false, failures: 0, sess: null, look: cleanLook(o.look)
    };
    M.run = run;
    const mod = M;                                   // reset() replaces it
    const backend = backendName();
    emit(run, 'connecting', { backend });
    let ad = null;
    try { ad = adapter(); } catch (e) { ad = null; }
    if (!adapterOk(ad)) { M.connectFailed = true; fail(run, 'no-backend'); return; }
    try {
      if (!TWC.slotsLock || !isFn(TWC.slotsLock.create) || !TWC.slots) throw new Error('engine missing');
      run.build = TWC.slotsLock.build();
    } catch (e) {
      fail(run, 'no-engine');
      return;
    }
    run.ad = ad;
    let settled = false;
    run.connTimer = T().setTimeout(() => {
      run.connTimer = null;
      if (settled) return;
      settled = true;
      M.connectFailed = true;
      if (M.run === run && run.phase === 'connecting') fail(run, 'timeout');
    }, C.CONNECT_TIMEOUT_MS);
    let p;
    try { p = Promise.resolve(ad.connect()); } catch (e) { p = Promise.reject(e); }
    p.then((me) => {
      if (settled) return;
      settled = true;
      if (run.connTimer !== null) { T().clearTimeout(run.connTimer); run.connTimer = null; }
      if (M.run !== run || run.phase !== 'connecting') return;
      if (!me || typeof me.uid !== 'string' || !me.uid) { M.connectFailed = true; fail(run, 'sign-in'); return; }
      M.connectFailed = false;
      const tabId = typeof me.tabId === 'string' && me.tabId ? me.tabId : me.uid;
      run.me = { uid: me.uid, tabId, name: typeof me.name === 'string' && me.name ? me.name : 'Player-' + me.uid.slice(0, 4) };
      startSearch(run, null);
      if (isFn(ad.oldRooms)) run.cleanTimer = T().setTimeout(() => { run.cleanTimer = null; cleanOld(run); }, C.CLEAN_DELAY_MS);
    }, (err) => {
      if (settled) return;
      settled = true;
      if (run.connTimer !== null) { T().clearTimeout(run.connTimer); run.connTimer = null; }
      if (M !== mod) return;                         // reset() closed the adapter under this connect: no news about the backend
      M.connectFailed = true;
      warn('connect failed', err && err.message);
      if (M.run === run && run.phase === 'connecting') fail(run, 'sign-in');
    });
  }

  function fail(run, reason) {
    clearRunTimers(run);
    offAll(run.offs);
    run.phase = 'ended';
    emit(run, 'unavailable', { backend: backendName(), reason });
  }

  // OLD ROOMS (header): beside the search and the match, never in their way.
  async function cleanOld(run) {
    const ad = run.ad;
    const live = () => M.run === run && run.phase !== 'ended';
    const cutoff = () => serverNow(ad) - C.KEEP_ROOMS_MS;
    if (!live()) return;
    let rooms = null;
    try {
      rooms = (await ad.oldRooms('slots-', 'slots-' + Math.floor(cutoff()).toString(36), C.CLEAN_LIMIT)) || {};
    } catch (e) {
      warn('old rooms read failed', e && e.message);
      return;
    }
    if (!live()) return;
    const limit = cutoff();                          // again: the server's clock may only be known by now
    for (const id of Object.keys(rooms)) {
      if (id === run.roomId) continue;
      const room = rooms[id];
      const at = room && Number.isFinite(room.createdAt) ? room.createdAt : parseInt(id.split('-')[1], 36);
      if (Number.isFinite(at) && at < limit) write('old room remove', () => ad.remove('rooms/' + id));
    }
  }

  // ---------------------------------------------------------------------------------------------- matchmaking (tug's)
  function startSearch(run, reason) {
    run.phase = 'joining';
    run.roomId = null; run.room = null; run.role = null; run.accepted = null; run.failures = 0;
    emit(run, 'searching', { backend: backendName(), name: run.me.name, reason: reason || null });
    run.pollTimer = T().setInterval(() => { poll(run); }, C.POLL_MS);
    poll(run);
  }

  async function poll(run) {
    if (M.run !== run || run.busy || !searching(run)) return;
    run.busy = true;
    try {
      const joined = await tryJoin(run);
      if (!joined && M.run === run && run.phase === 'joining') await host(run);
      run.failures = 0;
    } catch (err) {
      run.failures += 1;
      warn('matchmaking scan failed (' + run.failures + '/' + C.SEARCH_TRIES + ')', err && err.message);
      if (run.failures >= C.SEARCH_TRIES && M.run === run && searching(run)) {
        dropRun(run);
        fail(run, 'search-failed');
      }
    } finally {
      run.busy = false;
    }
  }

  // multiplayer.js's _isRoomOlder: the earlier createdAt; the smaller id on a tie or a missing createdAt.
  function isOlder(idA, a, idB, b) {
    const x = a && Number.isFinite(a.createdAt) ? a.createdAt : null;
    const y = b && Number.isFinite(b.createdAt) ? b.createdAt : null;
    if (x !== null && y !== null && x !== y) return x < y;
    return idA < idB;
  }

  function joinable(run, id, room, now) {
    if (!room || typeof room !== 'object' || id === run.roomId) return false;
    if (room.status !== 'slots-waiting' || room.guest || room.mode !== 'slots' || room.build !== run.build) return false;
    if (!room.host || !Number.isFinite(room.seed)) return false;
    if (room.hostTabId ? room.hostTabId === run.me.tabId : room.host === run.me.uid) return false;
    return Number.isFinite(room.createdAt) && room.createdAt >= now - C.STALE_MS;
  }

  async function tryJoin(run) {
    const rooms = (await run.ad.waiting('slots-waiting', C.SCAN_LIMIT)) || {};
    if (M.run !== run || !searching(run)) return false;
    const now = serverNow(run.ad);
    const hosting = run.phase === 'hosting';
    const own = hosting ? run.room : null;
    const ownFresh = !!own && Number.isFinite(own.createdAt) && own.createdAt >= now - C.STALE_MS;
    const list = Object.keys(rooms).map((id) => [id, rooms[id]]).filter(([id, room]) => {
      if (!joinable(run, id, room, now)) return false;
      if (!hosting) return true;
      if (!own) return false;                        // my room's createdAt is not known yet: stay host
      return !ownFresh || isOlder(id, room, run.roomId, own);
    }).sort(([ia, ra], [ib, rb]) => (isOlder(ia, ra, ib, rb) ? -1 : isOlder(ib, rb, ia, ra) ? 1 : 0));
    if (!list.length) return false;
    if (hosting) backToJoining(run, 'an older waiting room');
    for (const [id] of list) {
      if (await claim(run, id)) return true;
      if (M.run !== run || run.phase !== 'joining') return false;
    }
    return false;
  }

  // Claim and verify (tug's): read, check, update, read again; mine only when the room is whole and its guest is me.
  async function claim(run, id) {
    const ad = run.ad, path = 'rooms/' + id;
    const work = async () => {
      let latest = null;
      try { latest = await ad.get(path); } catch (e) { warn('candidate ' + id + ' read failed', e && e.message); return null; }
      if (M.run !== run || run.phase !== 'joining') return null;
      if (!joinable(run, id, latest, serverNow(ad))) return null;
      const patch = { guest: run.me.uid, guestName: run.me.name, guestTabId: run.me.tabId, status: 'slots-active' };
      if (run.look) patch['slots/guestLook'] = run.look;   // my pick, in the claim's one update (only when clean)
      try {
        await ad.update(path, patch);
      } catch (e) {
        warn('claim on ' + id + ' failed', e && e.message);
        return null;
      }
      let verify = null;
      try { verify = await ad.get(path); } catch (e) { warn('verify read on ' + id + ' failed', e && e.message); }
      return { verify };
    };
    let r = null;
    try { r = isFn(ad.exclusive) ? await ad.exclusive('claim:' + id, work) : await work(); } catch (e) { warn('claim failed', e && e.message); r = null; }
    if (!r) return false;
    const v = r.verify;
    const mine = !!v && v.guest === run.me.uid && v.guestTabId === run.me.tabId;
    if (mine && !v.host) { write('stub remove', () => ad.remove(path)); return false; }   // removed under the claim: drop the stub
    // The verify read decides only that the room is still there and active. Whether I am the guest is the host's call
    // (slots/with): a second guest's late claim can overwrite guestTabId after the host already accepted me, so a guest whose
    // claim went through waits for slots/with even when its verify read shows the other guest.
    const w = v && v.slots && typeof v.slots.with === 'string' ? v.slots.with : null;
    if (!v || !v.host || v.status !== 'slots-active' || (w && w !== run.me.tabId)) return false;
    if (M.run !== run || run.phase !== 'joining') {
      // cancelled while claiming: the host must not start a match against nobody
      if (w === run.me.tabId || (!w && mine)) {
        write('claim give-up', () => ad.update(path, { 'slots/left/guest': ad.stamp(), status: 'slots-finished' }));
      }
      return false;
    }
    handshake(run, id, 'guest', v);
    return true;
  }

  // Hosting: my waiting room, removed by the backend if I am lost while it waits, watched for a guest.
  async function host(run) {
    const ad = run.ad;
    const id = 'slots-' + Math.floor(serverNow(ad)).toString(36) + '-' + base36(random32(run.me.tabId), 6);
    const path = 'rooms/' + id;
    await ad.onDisconnect(path, 'remove');
    if (M.run !== run || run.phase !== 'joining') { write('waiting room cancel', () => ad.cancelDisconnect(path)); return; }
    try {
      await ad.set(path, {
        createdAt: ad.stamp(), status: 'slots-waiting', mode: 'slots', build: run.build,
        host: run.me.uid, hostTabId: run.me.tabId, hostName: run.me.name, guest: null, guestTabId: null, guestName: null,
        seed: random32(run.me.uid + id), slots: run.look ? { startAt: null, hostLook: run.look } : { startAt: null }
      });
    } catch (e) {
      write('waiting room cancel', () => ad.cancelDisconnect(path));
      throw e;
    }
    if (M.run !== run || run.phase !== 'joining') {
      write('waiting room cancel', () => ad.cancelDisconnect(path));
      write('waiting room remove', () => ad.remove(path));
      return;
    }
    run.phase = 'hosting';
    run.roomId = id;
    run.room = null;
    watchRoom(run, id);
  }

  function watchRoom(run, id) {
    let off = null;
    const cb = (room) => { if (M.run === run && run.roomId === id) onSearchRoom(run, id, room); };
    try { off = run.ad.listen('rooms/' + id, 'value', cb); } catch (e) { warn('room watch failed', e && e.message); }
    if (off) run.offs.push(off);
  }

  function onSearchRoom(run, id, room) {
    if (run.phase === 'hosting') {
      if (!room) { backToJoining(run, 'my waiting room vanished'); return; }
      run.room = room;
      if (room.status === 'slots-active' && room.guest) handshake(run, id, 'host', room);
      return;
    }
    if (run.phase !== 'handshake' || run.roomId !== id) return;
    const other = run.role === 'host' ? 'guest' : 'host';
    const sl = room && room.slots;
    const otherLeft = !!(sl && sl.left && sl.left[other]);
    // the guest tab the host accepted. Only the host's choice decides: guestTabId can be overwritten by a second guest whose
    // claim landed late, so a guest waits for slots/with rather than give up on guestTabId alone.
    const w = sl && typeof sl.with === 'string' ? sl.with : null;
    const taken = !!room && run.role === 'guest' && !!w && w !== run.me.tabId;
    if (!room || room.status === 'slots-finished' || otherLeft || taken) {
      backToJoining(run, !room ? 'the room vanished' : taken ? 'another tab took the room' : 'the opponent left');
      return;
    }
    run.room = room;
    const startAt = sl ? sl.startAt : null;
    if (typeof startAt === 'number' && Number.isFinite(startAt) && (run.role === 'host' || w === run.me.tabId)) go(run, room);
  }

  // An opponent is in. The host keeps its room and writes, in one update, the guest tab it accepts (slots/with) and startAt
  // (its own watch then sees them); the guest watches the room and starts only when slots/with names its own tab. So two
  // guests whose claims both passed the verify read (possible without an exclusive claim) can never both start.
  function handshake(run, id, role, room) {
    run.phase = 'handshake';
    run.role = role;
    run.roomId = id;
    run.room = room;
    const ad = run.ad, path = 'rooms/' + id;
    if (role === 'host') {
      const startAt = Math.round(serverNow(ad)) + C.START_DELAY_MS;
      run.accepted = {
        tabId: str(room.guestTabId) || str(room.guest), name: str(room.guestName), look: cleanLook(room.slots && room.slots.guestLook)
      };
      write('waiting room keep', () => ad.cancelDisconnect(path));
      write('startAt', () => ad.update(path, { 'slots/with': run.accepted.tabId, 'slots/startAt': startAt }));
      return;
    }
    // a host that never answers (lost between keeping its room and writing slots/with): search again
    run.waitTimer = T().setTimeout(() => {
      run.waitTimer = null;
      if (M.run === run && run.phase === 'handshake' && run.roomId === id) backToJoining(run, 'the host did not answer');
    }, C.HANDSHAKE_MS);
    watchRoom(run, id);
  }

  // Back to the joining scan: the room watch detached, my own room (hosting, or hosted in a handshake) removed.
  function backToJoining(run, why) {
    const id = run.roomId;
    const mine = run.phase === 'hosting' || run.role === 'host';
    clearWait(run);
    offAll(run.offs);
    if (mine && id) {
      const ad = run.ad, path = 'rooms/' + id;
      write('waiting room cancel', () => ad.cancelDisconnect(path));
      write('waiting room remove', () => ad.remove(path));
    }
    run.phase = 'joining';
    run.roomId = null; run.room = null; run.role = null; run.accepted = null;
    if (why && run.state !== 'searching') emit(run, 'searching', { backend: backendName(), name: run.me.name, reason: null });
  }

  // startAt is in: the search stops, the session starts, 'found'; 'starting' FOUND_SHOW_MS later.
  function go(run, room) {
    const role = run.role;
    const seed = Number(room.seed);
    const startAt = Number(room.slots && room.slots.startAt);
    if (!Number.isFinite(seed) || !Number.isFinite(startAt)) { backToJoining(run, 'a broken room'); return; }
    if (run.pollTimer !== null) { T().clearInterval(run.pollTimer); run.pollTimer = null; }
    clearWait(run);
    offAll(run.offs);
    let sess = null;
    try {
      sess = makeSession(run, {
        role, me: role === 'host' ? 0 : 1, seed: seed >>> 0, startAt,
        opponentName: (role === 'host' ? (run.accepted && run.accepted.name) || str(room.guestName) : str(room.hostName)) || 'Opponent',
        opponentLook: (role === 'host'
          ? (run.accepted && run.accepted.look) || cleanLook(room.slots && room.slots.guestLook)
          : cleanLook(room.slots && room.slots.hostLook)) || null
      });
    } catch (e) {
      warn('the session did not start', e && e.message);
      const ad = run.ad, path = 'rooms/' + run.roomId;
      write('room give-up', () => ad.update(path, { ['slots/left/' + role]: ad.stamp(), status: 'slots-finished' }));
      fail(run, 'no-engine');
      return;
    }
    run.sess = sess;
    run.phase = 'found';
    emit(run, 'found', sess.pub);
    run.goTimer = T().setTimeout(() => {
      run.goTimer = null;
      if (M.run !== run || run.phase !== 'found' || run.sess !== sess) return;
      run.phase = 'starting';
      emit(run, 'starting', sess.pub);
      beat(sess);
    }, C.FOUND_SHOW_MS);
  }

  // ---------------------------------------------------------------------------------------------- the session
  function makeSession(run, o) {
    const ad = run.ad;
    const roomPath = 'rooms/' + run.roomId, base = roomPath + '/slots';
    const role = o.role, opp = role === 'host' ? 'guest' : 'host';
    const sess = {
      run, ad, roomPath, base, role, opp, offs: [], beatTimer: null, goneTimer: null, goneNow: false, oppLeft: false,
      finished: false, closed: false, heard: false, lastAdvanceAt: -Infinity, rawAdvance: null, lock: null, pub: null, tickMs: 100
    };
    const out = {
      input(msg) {
        if (sess.closed || !msg) return;
        write('input', () => ad.update(base, { ['in/' + role + '/' + pad(msg.seq, C.SEQ_DIGITS)]: { t: msg.t, a: msg.a } }));
      },
      front(n, s) {
        if (sess.closed) return;
        write('front', () => ad.set(base + '/front/' + role, { n, s }));
      },
      hash(t, h) {
        if (sess.closed) return;
        write('hash', () => ad.set(base + '/hash/' + role + '/' + pad(t, C.HASH_DIGITS), String(h)));
      }
    };
    const lock = TWC.slotsLock.create({ seed: o.seed, mods: {}, me: o.me, delay: C.DELAY, hashEvery: C.HASH_EVERY, system: C.SYSTEM, out });
    sess.lock = lock;
    const dt = lock.real && lock.real.R ? Number(lock.real.R.dt) : NaN;
    sess.tickMs = dt > 0 ? Math.round(dt * 1000) : 100;
    // The link readout (header, THE SESSION, link()): the age of each new opponent front on arrival, binned.
    const lag = { bins: new Array(LAG_BINS).fill(0), count: 0, worst: 0, top: -1 };
    function noteFront(n, nowMs) {
      const ms = Math.max(0, nowMs - (sess.pub.startAt + (n - C.DELAY + 1) * sess.tickMs));
      if (!Number.isFinite(ms)) return;
      lag.top = n;
      lag.bins[Math.min(LAG_BINS - 1, Math.floor(ms / LAG_BIN_MS))] += 1;
      lag.count += 1;
      if (ms > lag.worst) lag.worst = ms;
    }
    function linkOf() {
      if (lag.count < LAG_MIN_SAMPLES) return null;
      const worst = Math.round(lag.worst);
      const at = (q) => {
        const need = Math.ceil(lag.count * q);
        let sum = 0;
        for (let i = 0; i < LAG_BINS; i++) {
          sum += lag.bins[i];
          if (sum >= need) return Math.min((i + 1) * LAG_BIN_MS, worst);
        }
        return worst;
      };
      return { samples: lag.count, typical: at(0.5), slow: at(0.95), worst };
    }
    sess.rawAdvance = lock.advance;
    lock.advance = function (targetTick) {
      sess.lastAdvanceAt = clock().now();
      const n = sess.rawAdvance(targetTick);
      afterStep(sess);
      return n;
    };
    lock.onDesync = () => { if (!sess.closed) endSession(sess, 'desync'); };
    sess.pub = {
      role, me: o.me, seed: o.seed, startAt: o.startAt, opponentName: o.opponentName, opponentLook: o.opponentLook, myName: run.me.name,
      roomId: run.roomId, backend: backendName(), lock, state: 'found', end: null, opponentAway: false,
      targetTick: () => targetTick(sess), serverNow: () => serverNow(ad), link: () => linkOf()
    };
    const on = (path, kind, cb) => {
      let off = null;
      const wrapped = kind === 'child'
        ? (k, v) => { if (!sess.closed) cb(k, v); }
        : (v) => { if (!sess.closed) cb(v); };
      try { off = ad.listen(path, kind, wrapped); } catch (e) { warn('listen ' + path + ' failed', e && e.message); }
      if (off) sess.offs.push(off);
    };
    on(base + '/in/' + opp, 'child', (key, v) => {
      sess.heard = true;
      const ok = v && typeof v === 'object';
      lock.remoteInput({ seq: parseInt(key, 10), t: ok ? v.t : undefined, a: ok ? v.a : undefined });
    });
    on(base + '/front/' + opp, 'value', (v) => {
      if (!v || typeof v !== 'object') return;
      sess.heard = true;
      try {
        const n = Number(v.n), now = serverNow(ad);
        if (n > lag.top && n >= C.DELAY && now >= sess.pub.startAt) noteFront(n, now);
      } catch (e) { warn('link readout failed', e && e.message); }
      lock.remoteFront(Number(v.n), Number(v.s));
    });
    on(base + '/hash/' + opp, 'child', (key, h) => { sess.heard = true; lock.remoteHash(parseInt(key, 10), h); });
    on(base + '/left/' + opp, 'value', (v) => onOppLeft(sess, v));
    on(base + '/gone/' + opp, 'value', (v) => onOppGone(sess, v));
    if (isFn(ad.onConnected)) {
      let off = null;
      try { off = ad.onConnected((up) => { if (up && !sess.closed) armPresence(sess); }); } catch (e) { warn('presence watch failed', e && e.message); }
      if (off) sess.offs.push(off);
    } else {
      armPresence(sess);
    }
    sess.beatTimer = T().setInterval(() => beat(sess), C.HEARTBEAT_MS);
    return sess;
  }

  function targetTick(sess) {
    const d = serverNow(sess.ad) - sess.pub.startAt;
    return d <= 0 ? 0 : Math.floor(d / sess.tickMs);
  }

  // On every connect: my on-disconnect gone mark armed again, then my gone mark cleared (tug's order).
  function armPresence(sess) {
    const ad = sess.ad, p = sess.base + '/gone/' + sess.role;
    write('presence', () => Promise.resolve(ad.onDisconnect(p, 'set', ad.stamp())).then(() => (sess.closed ? null : ad.set(p, null))));
  }

  // The heartbeat: 'playing' at startAt, the keep-alive advance, the end checks, the silent opponent.
  function beat(sess) {
    if (sess.closed) return;
    const run = sess.run;
    const now = serverNow(sess.ad);
    if (run.phase === 'starting' && now >= sess.pub.startAt) {
      run.phase = 'playing';
      emit(run, 'playing', sess.pub);
    }
    if (clock().now() - sess.lastAdvanceAt >= C.KEEPALIVE_MS) sess.rawAdvance(targetTick(sess));
    afterStep(sess);
    if (!sess.closed && !sess.heard && now >= sess.pub.startAt + C.GONE_GRACE_MS && !sess.oppLeft) {
      sess.oppLeft = true;
      endSession(sess, 'gone');                      // nothing at all from the opponent since the start
    }
  }

  function afterStep(sess) {
    if (sess.closed) return;
    const st = sess.lock.state;
    if (st === 'desync') endSession(sess, 'desync');
    else if (st === 'over') finishOver(sess);
  }

  function finishOver(sess) {
    if (sess.closed) return;
    closeSession(sess, false);
    sess.run.phase = 'ended';
    sess.run.state = 'over';
    sess.pub.state = 'over';
    sess.pub.end = 'over';
  }

  function endSession(sess, state) {
    if (sess.closed) return;
    closeSession(sess, false);
    sess.run.phase = 'ended';
    sess.pub.end = state;
    emit(sess.run, state, sess.pub);
  }

  // Listeners off, timers stopped, my on-disconnect mark cancelled, the room marked finished (with my left mark when asked).
  function closeSession(sess, left) {
    if (sess.closed) return;
    sess.closed = true;
    const run = sess.run;
    if (sess.beatTimer !== null) { T().clearInterval(sess.beatTimer); sess.beatTimer = null; }
    if (sess.goneTimer !== null) { T().clearTimeout(sess.goneTimer); sess.goneTimer = null; }
    if (run.goTimer !== null) { T().clearTimeout(run.goTimer); run.goTimer = null; }
    offAll(sess.offs);
    const ad = sess.ad;
    write('presence cancel', () => ad.cancelDisconnect(sess.base + '/gone/' + sess.role));
    if (!sess.finished) {
      sess.finished = true;
      const patch = {};
      if (left) patch['slots/left/' + sess.role] = ad.stamp();
      patch.status = 'slots-finished';
      write('finish', () => ad.update(sess.roomPath, patch));
    }
  }

  // left/<opp>: before startAt the search starts again (tug's rule for a room given up before the start); after it, 'left'.
  function onOppLeft(sess, v) {
    if (v === null || v === undefined || sess.oppLeft || sess.closed) return;
    sess.oppLeft = true;
    sess.finished = true;                            // the opponent marked the room finished
    const run = sess.run;
    if (sess.lock.state === 'over') { finishOver(sess); return; }
    if (sess.lock.state === 'desync') { endSession(sess, 'desync'); return; }
    if (run.phase === 'found' || (run.phase === 'starting' && serverNow(sess.ad) < sess.pub.startAt)) {
      closeSession(sess, false);
      sess.pub.end = 'left';
      run.sess = null;
      startSearch(run, 'opponent-left');
      return;
    }
    endSession(sess, 'left');
  }

  // gone/<opp> (the opponent's on-disconnect mark): away at once, 'gone' when still set after the grace, back when it clears.
  function onOppGone(sess, v) {
    const gone = v !== null && v !== undefined;
    sess.goneNow = gone;
    sess.pub.opponentAway = gone;
    if (gone) {
      if (sess.goneTimer !== null || sess.oppLeft) return;
      sess.goneTimer = T().setTimeout(() => {
        sess.goneTimer = null;
        if (sess.closed || !sess.goneNow || sess.oppLeft) return;
        sess.oppLeft = true;
        if (sess.lock.state === 'over') finishOver(sess);
        else endSession(sess, 'gone');
      }, C.GONE_GRACE_MS);
      return;
    }
    if (sess.goneTimer !== null) { T().clearTimeout(sess.goneTimer); sess.goneTimer = null; }
  }

  // ---------------------------------------------------------------------------------------------- cancel, leave, reset
  // Tug's cancel: my waiting room removed; a room I claimed or got a guest in (before or after 'found') finished with my left.
  function dropRun(run) {
    clearRunTimers(run);
    offAll(run.offs);
    const ad = run.ad;
    if (run.sess) {
      closeSession(run.sess, true);
      run.sess.pub.end = 'quit';
      run.sess.pub.state = 'quit';
    } else if (run.roomId && ad) {
      const path = 'rooms/' + run.roomId;
      if (run.phase === 'hosting') {
        write('waiting room cancel', () => ad.cancelDisconnect(path));
        write('waiting room remove', () => ad.remove(path));
      } else if (run.phase === 'handshake' && run.role) {
        // a guest gives the room up only when it is (or may be) the one: slots/with names it, or names nobody yet and
        // guestTabId is still its own; a guest whose claim was overwritten leaves the room to the other guest
        const room = run.room || {};
        const w = room.slots && typeof room.slots.with === 'string' ? room.slots.with : null;
        const mine = run.role === 'host' || w === run.me.tabId || (!w && room.guestTabId === run.me.tabId);
        if (mine) write('room give-up', () => ad.update(path, { ['slots/left/' + run.role]: ad.stamp(), status: 'slots-finished' }));
      }
    }
    run.phase = 'ended';
  }
  function stopRun(run) { dropRun(run); }

  function cancel() {
    const run = M.run;
    if (!run || run.phase === 'ended') return false;
    if (run.phase === 'playing') return leave('cancel');
    dropRun(run);
    M.run = null;
    return true;
  }

  function leave(reason) {
    const run = M.run;
    if (!run || run.phase === 'ended') return false;
    if (!run.sess) return cancel();
    const sess = run.sess;
    clearRunTimers(run);
    closeSession(sess, String(reason || 'leave') !== 'over');
    sess.pub.end = 'quit';
    sess.pub.state = 'quit';
    run.phase = 'ended';
    M.run = null;
    return true;
  }

  function reset() {
    const run = M.run;
    if (run && run.phase !== 'ended') {
      if (run.sess) leave('reset'); else cancel();
    }
    const made = M.adapter;
    M = blank();
    if (made && isFn(made.close)) { try { made.close(); } catch (e) { warn('adapter close failed', e && e.message); } }
  }

  function available() {
    if (M.connectFailed) return false;
    let ad = null;
    try { ad = adapter(); } catch (e) { return false; }
    return adapterOk(ad);
  }

  function use(o) {
    if (o === null) {
      seams.adapter = null; seams.clock = null; seams.timers = null; seams.location = null;
    } else if (o && typeof o === 'object') {
      for (const k of ['adapter', 'clock', 'timers', 'location']) if (k in o) seams[k] = o[k] || null;
    }
    M.backend = null;
    return api;
  }

  function status() {
    const run = M.run;
    return {
      backend: backendName(), state: run ? run.state || 'idle' : 'idle', phase: run ? run.phase : 'idle',
      roomId: run ? run.roomId : null, role: run ? run.role : null
    };
  }

  // ---------------------------------------------------------------------------------------------- backend: firebase
  function makeFirebase() {
    let db = null, offset = 0, offsetOff = null, initP = null, asked = false, closed = false;
    const fb = () => g.firebase;
    const mp = () => g.MP;
    // The reads and writes still on their way (close() waits for them).
    const under = new Set();
    function keep(p) {
      const done = () => { under.delete(p); };
      under.add(p);
      p.then(done, done);
      return p;
    }
    // Resolves when nothing is on its way any more. After each round one timer task: the code behind those calls (host() and
    // claim() tidying up after a cancel) may start writes of its own, which are waited for as well. Only then does db go.
    async function drain() {
      while (under.size) {
        await Promise.all(Array.from(under, (p) => p.then(null, () => null)));
        await new Promise((r) => { T().setTimeout(r, 0); });
      }
      db = null; offset = 0;
    }
    const ad = {
      name: 'firebase',
      available() {
        const MP = mp(), F = fb();
        return !!(MP && isFn(MP.isAvailable) && isFn(MP.getMyUid) && F && isFn(F.database));
      },
      async connect() {
        asked = true;
        if (!ad.available()) throw new Error('the Firebase SDK or multiplayer.js is not loaded');
        const MP = mp();
        if (!MP.isAvailable()) {
          if (!isFn(MP.init)) throw new Error('multiplayer is not available');
          if (!initP) initP = Promise.resolve(MP.init()).then((ok) => { initP = null; return ok; }, (e) => { initP = null; throw e; });
          await initP;
        }
        if (closed) throw new Error('closed while connecting');
        if (!MP.isAvailable()) throw new Error('sign-in failed');
        if (!db) {
          db = fb().database();
          const ref = db.ref('.info/serverTimeOffset');
          const h = (snap) => { const v = Number(snap.val()); if (Number.isFinite(v)) offset = v; };
          ref.on('value', h);
          offsetOff = () => ref.off('value', h);
        }
        return { uid: MP.getMyUid(), tabId: isFn(MP.getMyTabId) ? MP.getMyTabId() : null };
      },
      offset: () => offset,
      stamp: () => fb().database.ServerValue.TIMESTAMP,
      get: (p) => keep(db.ref(p).once('value').then((s) => s.val())),
      set: (p, v) => keep(db.ref(p).set(v === undefined ? null : v)),
      update: (p, patch) => keep(db.ref(p).update(patch)),
      remove: (p) => keep(db.ref(p).remove()),
      listen(p, kind, cb) {
        const ref = db.ref(p);
        const ev = kind === 'child' ? 'child_added' : 'value';
        const h = kind === 'child' ? (s) => cb(s.key, s.val()) : (s) => cb(s.val());
        ref.on(ev, h, (err) => warn('listener cancelled (' + ev + ' ' + p + ')', err && err.message));
        return () => ref.off(ev, h);
      },
      waiting: (status, limit) => db.ref('rooms').orderByChild('status').equalTo(status).limitToLast(limit).once('value')
        .then((s) => s.val() || {}),
      oldRooms: (from, to, limit) => db.ref('rooms').orderByKey().startAt(from).endAt(to).limitToFirst(limit).once('value')
        .then((s) => s.val() || {}),
      onDisconnect(p, op, v) {
        const od = db.ref(p).onDisconnect();
        return keep(op === 'remove' ? od.remove() : od.set(v));
      },
      cancelDisconnect: (p) => keep(db.ref(p).onDisconnect().cancel()),
      onConnected: (cb) => ad.listen('.info/connected', 'value', (v) => cb(v === true)),
      close() {
        if (offsetOff) { try { offsetOff(); } catch (e) { /* ignore */ } }
        offsetOff = null;
        closed = true;
        const drained = drain();
        const MP = mp();
        if (asked && MP && isFn(MP.forget)) MP.forget(drained);
      }
    };
    return ad;
  }

  // ---------------------------------------------------------------------------------------------- backend: local
  function makeLocal() {
    const KEY = storagePrefix() + 'slots-net:';
    const CHANNEL = storagePrefix() + 'slots-net';
    const PRES = '~p/', OPS = '~d/';
    let me = null, chan = null, beatT = null, pollT = null, passT = null, hidden = false, wasPresent = false;
    let hideH = null, showH = null;
    const listeners = new Set(), conns = new Set();
    const st = () => g.localStorage;

    function storageOk() {
      try {
        const s = st();
        if (!s || !isFn(s.getItem) || !isFn(s.setItem) || !isFn(s.removeItem) || !isFn(s.key)) return false;
        s.getItem(KEY + '~probe');
        return true;
      } catch (e) {
        return false;
      }
    }
    // Every key of this store, without KEY.
    function allKeys() {
      const s = st(), out = [], n = s.length;
      for (let i = 0; i < n; i++) {
        const k = s.key(i);
        if (typeof k === 'string' && k.startsWith(KEY)) out.push(k.slice(KEY.length));
      }
      return out;
    }
    function readKey(k) {
      const raw = st().getItem(KEY + k);
      if (raw === null || raw === undefined) return undefined;
      try { return JSON.parse(raw); } catch (e) { return undefined; }
    }
    function clean(v) {
      if (v === null || v === undefined) return null;
      if (typeof v === 'number') return Number.isFinite(v) ? v : null;
      if (typeof v !== 'object') return v;
      const out = {};
      let any = false;
      for (const k of Object.keys(v)) {
        const c = clean(v[k]);
        if (c !== null) { out[k] = c; any = true; }
      }
      return any ? out : null;
    }
    function putAt(root, segs, v) {
      let o = root;
      for (let i = 0; i < segs.length - 1; i++) {
        const s = segs[i];
        if (!o[s] || typeof o[s] !== 'object') o[s] = {};
        o = o[s];
      }
      const last = segs[segs.length - 1];
      if (v === null) delete o[last]; else o[last] = v;
    }
    // A node: its ancestors' keys, its own and its descendants', shallow first (a deeper key is always the newer one).
    function readPath(path, keys) {
      const segs = path.split('/');
      const root = {};
      let any = false;
      for (let i = 1; i <= segs.length; i++) {
        const v = readKey(segs.slice(0, i).join('/'));
        if (v !== undefined) { putAt(root, segs.slice(0, i), v); any = true; }
      }
      const pre = path + '/';
      const deeper = (keys || allKeys()).filter((k) => k.startsWith(pre));
      deeper.sort((a, b) => a.split('/').length - b.split('/').length);
      for (const k of deeper) {
        const v = readKey(k);
        if (v !== undefined) { putAt(root, k.split('/'), v); any = true; }
      }
      if (!any) return null;
      let o = root;
      for (const s of segs) { if (!o || typeof o !== 'object') return null; o = o[s]; }
      return clean(o);
    }
    function hasAncestor(path) {
      const segs = path.split('/');
      for (let i = 1; i < segs.length; i++) if (st().getItem(KEY + segs.slice(0, i).join('/')) !== null) return true;
      return false;
    }
    function writeKey(path, v, keys) {
      const s = st(), pre = path + '/';
      for (const k of keys || allKeys()) if (k.startsWith(pre)) s.removeItem(KEY + k);
      const c = clean(v);
      if (c === null) {
        if (hasAncestor(path)) s.setItem(KEY + path, 'null'); else s.removeItem(KEY + path);
      } else {
        s.setItem(KEY + path, JSON.stringify(c));
      }
    }
    function changed() {
      if (chan) { try { chan.postMessage({ w: 1 }); } catch (e) { /* ignore */ } }
      schedulePass();
    }
    function schedulePass() {
      if (passT !== null) return;
      passT = T().setTimeout(() => { passT = null; pass(); }, 0);
    }
    function pass() {
      if (!listeners.size) return;
      const keys = allKeys();
      for (const L of Array.from(listeners)) {
        if (L.dead) continue;
        const v = readPath(L.path, keys);
        if (L.kind === 'child') {
          if (!v || typeof v !== 'object') continue;
          for (const k of Object.keys(v).sort()) {
            if (L.dead) break;
            if (L.seen.has(k)) continue;
            L.seen.add(k);
            try { L.cb(k, v[k]); } catch (e) { warn('listener threw', e && e.message); }
          }
        } else {
          const j = JSON.stringify(v);
          if (j === L.last) continue;
          L.last = j;
          try { L.cb(v); } catch (e) { warn('listener threw', e && e.message); }
        }
      }
    }
    function readOps(id) {
      const raw = st().getItem(KEY + OPS + id);
      if (raw === null) return [];
      try { const a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    }
    function writeOps(id, ops) {
      if (ops.length) st().setItem(KEY + OPS + id, JSON.stringify(ops)); else st().removeItem(KEY + OPS + id);
    }
    function applyOps(id) {
      const ops = readOps(id);
      st().removeItem(KEY + OPS + id);
      for (const op of ops) {
        if (!op || typeof op.path !== 'string') continue;
        writeKey(op.path, op.op === 'remove' ? null : op.value);
      }
    }
    function fireConnected(up) {
      for (const cb of Array.from(conns)) T().setTimeout(() => { if (conns.has(cb)) cb(up); }, 0);
    }
    function sweep(now) {
      const s = st();
      let any = false;
      const keys = allKeys();
      for (const k of keys) {
        if (k.startsWith(PRES)) {
          const id = k.slice(PRES.length);
          if (id === me.tabId) continue;
          const at = Number(s.getItem(KEY + k));
          if (!Number.isFinite(at) || at < now - C.LOCAL_STALE_MS) { applyOps(id); s.removeItem(KEY + k); any = true; }
        } else if (k.startsWith(OPS)) {
          const id = k.slice(OPS.length);
          if (id !== me.tabId && s.getItem(KEY + PRES + id) === null) { applyOps(id); any = true; }
        }
      }
      const ids = new Set();
      for (const k of allKeys()) { const m = /^rooms\/([^/]+)/.exec(k); if (m) ids.add(m[1]); }
      for (const id of ids) {
        const r = readPath('rooms/' + id);
        const old = !r || (Number.isFinite(r.createdAt) ? r.createdAt < now - C.LOCAL_ROOM_TTL_MS : !r.host);
        if (old) { writeKey('rooms/' + id, null); any = true; }
      }
      if (any) changed();
    }
    function beatNow() {
      if (!me || hidden) return;
      const s = st(), now = clock().now();
      const swept = wasPresent && s.getItem(KEY + PRES + me.tabId) === null;
      s.setItem(KEY + PRES + me.tabId, String(now));
      wasPresent = true;
      sweep(now);
      if (swept) fireConnected(true);   // my presence was swept while this tab was frozen: my on-disconnect writes ran
    }
    function hide() {
      if (!me || hidden) return;
      hidden = true;
      applyOps(me.tabId);
      st().removeItem(KEY + PRES + me.tabId);
      wasPresent = false;
      changed();
      fireConnected(false);
    }
    function show() {
      if (!me || !hidden) return;
      hidden = false;
      beatNow();
      fireConnected(true);
    }

    const ad = {
      name: 'local',
      available: () => isFn(g.BroadcastChannel) && storageOk(),
      connect() {
        if (me) return Promise.resolve(me);
        if (!ad.available()) return Promise.reject(new Error('local backend: no BroadcastChannel or no storage'));
        const uid = base36(random32('uid'), 4) + base36(random32('uid2'), 4);
        me = { uid, tabId: 'tab-' + Math.floor(clock().now()).toString(36) + '-' + base36(random32(uid), 6) };
        try {
          chan = new g.BroadcastChannel(CHANNEL);
          chan.onmessage = () => schedulePass();
        } catch (e) {
          me = null;
          return Promise.reject(new Error('local backend: the channel did not open'));
        }
        hidden = false;
        wasPresent = false;
        beatNow();
        beatT = T().setInterval(beatNow, C.LOCAL_BEAT_MS);
        pollT = T().setInterval(schedulePass, C.LOCAL_POLL_MS);
        if (isFn(g.addEventListener)) {
          hideH = () => hide();
          showH = () => show();
          g.addEventListener('pagehide', hideH);
          g.addEventListener('pageshow', showH);
        }
        return Promise.resolve(me);
      },
      offset: () => 0,
      stamp: () => clock().now(),
      get: (p) => Promise.resolve(readPath(p)),
      set(p, v) { writeKey(p, v); changed(); return Promise.resolve(); },
      update(p, patch) {
        const ks = Object.keys(patch || {}).sort((a, b) => (a === 'status' ? 1 : 0) - (b === 'status' ? 1 : 0));   // status last
        for (const k of ks) writeKey(p + '/' + k, patch[k]);
        changed();
        return Promise.resolve();
      },
      remove(p) { writeKey(p, null); changed(); return Promise.resolve(); },
      listen(p, kind, cb) {
        const L = { path: p, kind, cb, last: undefined, seen: new Set(), dead: false };
        listeners.add(L);
        schedulePass();
        return () => { L.dead = true; listeners.delete(L); };
      },
      waiting(status, limit) {
        const keys = allKeys(), ids = new Set();
        for (const k of keys) { const m = /^rooms\/([^/]+)/.exec(k); if (m) ids.add(m[1]); }
        const hit = [];
        for (const id of ids) { const r = readPath('rooms/' + id, keys); if (r && r.status === status) hit.push([id, r]); }
        hit.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
        const out = {};
        for (const [id, r] of hit.slice(-limit)) out[id] = r;
        return Promise.resolve(out);
      },
      onDisconnect(p, op, v) {
        if (!me) return Promise.reject(new Error('local backend: not connected'));
        const ops = readOps(me.tabId).filter((x) => x && x.path !== p);
        ops.push({ path: p, op: op === 'remove' ? 'remove' : 'set', value: op === 'remove' ? null : v });
        writeOps(me.tabId, ops);
        return Promise.resolve();
      },
      cancelDisconnect(p) {
        if (me) writeOps(me.tabId, readOps(me.tabId).filter((x) => x && x.path !== p));
        return Promise.resolve();
      },
      onConnected(cb) {
        conns.add(cb);
        if (me && !hidden) T().setTimeout(() => { if (conns.has(cb)) cb(true); }, 0);
        return () => conns.delete(cb);
      },
      exclusive(name, fn) {
        const nav = g.navigator;
        const locks = nav && nav.locks;
        if (locks && isFn(locks.request)) return locks.request(KEY + name, () => fn());
        return Promise.resolve().then(fn);
      },
      close() {
        if (beatT !== null) T().clearInterval(beatT);
        if (pollT !== null) T().clearInterval(pollT);
        if (passT !== null) T().clearTimeout(passT);
        beatT = pollT = passT = null;
        if (chan) { try { chan.close(); } catch (e) { /* ignore */ } }
        chan = null;
        if (isFn(g.removeEventListener)) {
          if (hideH) g.removeEventListener('pagehide', hideH);
          if (showH) g.removeEventListener('pageshow', showH);
        }
        hideH = showH = null;
        if (me) {
          try { st().removeItem(KEY + PRES + me.tabId); st().removeItem(KEY + OPS + me.tabId); } catch (e) { /* ignore */ }
        }
        me = null; hidden = false; wasPresent = false;
        listeners.clear(); conns.clear();
      }
    };
    return ad;
  }

  // ---------------------------------------------------------------------------------------------- export
  const api = { available, find, cancel, leave, reset, use, status, C };
  Object.defineProperty(api, 'backend', { get: backendName, enumerable: true });
  TWC.slotsNet = api;
})(globalThis);
