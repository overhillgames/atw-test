/* Tower slots online: slots-mirror.js, the guest's flipped picture of the real match (TWC.slotsMirror).
   Plan: .plans/ltw-tower-slots-pvp.md, step 2 ("The mirror"). A classic script on the global TWC; loading it defines
   TWC.slotsMirror and nothing else. No DOM, no clock, no network, no randomness: the same real match always gives the same picture.

   WHY. In an online match both players run the same real match (host = side 0, guest = side 1), kept in step by the lockstep
   engine. The view (slots-view.js) and the dock (slots-dock.js) always draw side 0 at the bottom as "you". The guest is therefore
   shown a flipped copy of the real match, in which the guest is side 0, so the unchanged view and dock draw the guest at the bottom.
   The real match is only ever read here, never written. A mistake in this file can only make the guest's picture look wrong; it
   cannot change the real match, so it cannot put the two players out of step.

   CONTRACT.
     TWC.slotsMirror = { make, flipAction, classes }
     make() -> mir
     mir.update(real) -> shown
       shown is one object for the whole match (the same identity on every call for the same real match), refreshed in place:
       - the two sides exchanged: shown.sides[0] is the real side 1 (its private fields too: slots, lock, energy, so the guest's dock
         reads TWC.slots.dockOf(shown, 0)); every per-side pair exchanged (push, guards, pinned, dealSeeds, stats.raids, ...);
       - every position along the lane reversed (see THE REVERSAL);
       - every side reference (a unit's side, an event's side, gate, by, zone, a raider, the winner, a side's own index i, ...)
         exchanged 0 <-> 1, with "no side" values (-1, null) kept;
       - everything else passed through as a copy (objects and arrays deep-copied), except shown.R, which IS the real rules object
         (shared, never written).
       Events: real.events is append-only and the view reads it by index, so shown.events keeps the same length and order; each
       real event is mirrored once, cached, and only the new ones are mirrored on each update. When update is given a different real
       match, or the real events array is replaced or has shrunk (a new match), the mirror starts afresh with a NEW shown object (the
       view resets on a different match object anyway, and a new match must not inherit the old one's events).
       What this gives (proven by the step's throwaway run, every tick of whole bot matches): dockOf(shown, 0) deep-equals
       dockOf(real, 1) and dockOf(shown, 1) dockOf(real, 0); whyNot(shown, 0, card) === whyNot(real, 1, card) for every card and the
       other way round; guardsOf and fireRate exchanged; zoneOf(shown) is the flipped zoneOf(real); publicView(shown) is
       publicView(real) with the sides exchanged, positions reversed and side references exchanged; a second mirror of the shown
       match gives back the real one.
     TWC.slotsMirror.flipAction(a) -> a
       A tap needs no change: cards and slot numbers are side-relative, and the net layer sends the guest's taps as side 1's inputs.
       It exists so the call site reads clearly.
     TWC.slotsMirror.classes
       The explicit table of every field the mirror knows, per object kind. NO SILENT PASSES: update throws an Error naming the
       object kind and the field when the real match carries a field (or an event type) that is not in the table, so a rules change
       that adds a field fails here until someone classes it. The classes:
         'side-pair'  a two-element per-side array: the two elements exchanged (each deep-copied)
         'pos'        a position along the lane: reversed, x' = R.lane - x
         'dir'        a signed amount along the lane: negated (the rules carry none today: every yank amount, move and depth they
                      store is a size, with the direction given by the side; the class is kept for a later field that needs it)
         'side'       a side reference: 0 and 1 exchanged; anything else (-1, null, undefined) kept
         'copy'       passed through (deep-copied when it is an object or an array)
         'shared'     the very same object (m.R only)
         'kind:<k>'   a nested object of kind k (null kept); 'list:<k>' an array of kind k; 'pair:<k>' a two-element per-side array
                      of kind k, exchanged; 'map:<k>' an object whose every value is of kind k (its keys kept); 'events' the event list
       Event kinds: classes.event holds the fields every event has (t, type, side, private); classes.events[type] the fields of
       that type. An event of a type not in classes.events throws.

   THE REVERSAL, x' = R.lane - x (R.lane is 100 on every system), from rules-slots.js:
     - the lane runs from side 0's gate at x 0 to side 1's gate at x R.lane: gateX(si) = si === 0 ? 0 : R.lane, dir(si) = +1 / -1,
       and fromGate(si, x) = si === 0 ? x : R.lane - x (the distance from a side's own gate), so exchanging the sides maps x to
       R.lane - x;
     - the zones are symmetric about the middle: zoneOf(m) is 0 while line < zones[0] (43) and 1 while line > zones[1] (57), and
       zones[0] + zones[1] = R.lane; the line starts at line.start 50 = R.lane / 2 and stays in [line.min, line.max] (22 and 78 on round4,
       2 and 98 on older systems), with min + max = R.lane; a War Tower follows line - dir(si) x tower.follow, clamped to
       [tower.stop, R.lane - tower.stop] (tower.stop 10 on round4, absent = 1 on older systems; the gate stop, 2026-12-09, symmetric
       like the limits, so no code here changes); units walk by
       dir(si) x speed and join at line - dir(si) x contact; depthOf(m, si) is line - zones[1] for side 0 and zones[0] - line for
       side 1. Every one of these maps onto itself under x -> R.lane - x with the sides exchanged.
     update checks the symmetry it relies on (zones[0] + zones[1], line.min + line.max and 2 x line.start all equal to R.lane) and
     throws if a rule set breaks it: such a match cannot be drawn flipped.
     Reversed positions are not bit-identical to what the rules would compute for a flipped match (100 - x rounds), so a reversed
     position equals the expected one within 1e-9, and a second reversal gives the real number back within 1e-9.
*/
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const C = 'copy', POS = 'pos', SIDE = 'side', SP = 'side-pair';

  // ---- the table (every field the real match carries on the systems rules-slots.js offers; all of them deal 'slots') ----
  const classes = {
    // m (rules-slots.js create): every field of the match object
    match: {
      system: C, seed: C, botSeed: C, dealSeeds: SP, R: 'shared', mods: 'kind:mods', t: C, tick: C, line: POS, push: SP, guards: SP,
      zone: SIDE, late: C, over: 'kind:over', events: 'events', nextId: C, sides: 'pair:side', pinned: SP, stats: 'kind:stats',
      bots: SP                                     // the two bots' names (playMatch sets it at the end)
    },
    // create's mods: gateHp is per side; the rest is passed through (mods.R is a partial rules object, never positions)
    mods: { R: C, gateHp: SP, dealSeed: C, swapDeals: C, botSeed: C, bots: C, lab: C },
    // m.over
    over: { winner: SIDE, how: C, t: C },
    // a side (mkSide plus DEAL.slots.init); i is the side's own index, so it is a side reference
    side: {
      i: SIDE, hp: C, units: 'list:unit', gruntT: C, tower: 'kind:tower', inputs: C, refused: C, dealt: C, yanks: C, towerTime: C,
      last: C, played: C, level: C, buff: C, ocNext: C, ocEnergy: C, garrison: C, guardOut: C, guardHomeAt: C, shield: C, trap: C,
      sprung: C, guardAtk: C, dealSeed: C, dealN: C,
      casts: C, storms: C,                         // the Meteors and the Spark clouds in flight (round5: copied, never drawn from the mirror)
      lab: C,                                      // the lab's counters about this side only (seen, took, pairs, counts); no positions
      energy: C, slots: C, fillT: C, lock: C, surgeUntil: C
    },
    tower: { x: POS, state: C, cd: C, gcd: C },
    // a unit (spawn, plus what the cards and the step add). yank is the size of a charger's yank (always toward the enemy gate);
    // edge is which lane edge a charger runs up (across the lane, not along it); lastHit names the side that hit it last (-1, null)
    unit: {
      id: C, side: SIDE, kind: C, x: POS, hp: C, maxHp: C, push: C, dps: C, speed: C, atLine: C, edge: C, lastAtk: C, lastHit: SIDE,
      born: C, yank: C, big: C, pin: C, pinOut: C, card: C, gone: C
    },
    // m.stats
    stats: { raids: SP, maxMove: C, marks: 'map:mark', pinT: SP, raidLog: 'list:raid', open: 'kind:raid' },
    mark: { hp: SP, line: POS },                   // stats.marks[30 | 45]: hp = HP + shield per side
    // a raid in stats.raidLog (and stats.open): a = the raider; deep = lanes past the raid line (a size); g = the raided side's guards
    raid: { a: SIDE, t0: C, t1: C, deep: C, end: C, trap: C, def: C, g: C, dmg: C },
    // every event: t, type, side (-1 = nobody), private (shown only to its side)
    event: { t: C, type: C, side: SIDE, private: C },
    // each event type the rules emit on a 'slots' system (DEAL.clock and DEAL.belt events cannot happen on them and are not listed)
    events: {
      doubleDamage: { mult: C },
      spawn: { id: C, kind: C, x: POS, edge: C, big: C },
      yank: { id: C, amount: C, from: POS, line: POS, x: POS, blocked: C, big: C },   // amount: the size of the yank (0 when blocked)
      guards: { count: C, was: C },
      attack: { id: C, target: C },
      guardHit: { target: C, x: POS, guards: C, dps: C },
      zoneEnter: { zone: SIDE, line: POS },
      zoneExit: { zone: SIDE, line: POS },
      gateShot: { from: POS, gate: SIDE },
      gateHit: { gate: SIDE, amount: C, hp: C, depth: C, blocked: C, soaked: C, shield: C, cast: C },   // cast: a Meteor landing
      dart: { from: POS, target: C, x: POS, dmg: C, extra: C },
      death: { id: C, kind: C, x: POS, by: SIDE },
      gateBroken: { gate: SIDE },
      timeUp: { hp: SP, how: C, shield: SP },
      cardPlayed: { card: C, rarity: C, cost: C, big: C, blank: C, hidden: C },
      offerTaken: { card: C, over: C, energy: C },
      buff: { card: C, until: C, was: C, next: C },
      upgrade: { level: C, was: C, dart: C, fire: C, shots: C },
      deal: { cards: C, why: C, kept: C },         // kept: the locked slot that stayed (a slot of the same side)
      reroll: { cost: C, energy: C },
      lock: { slot: C, card: C },
      garrison: { count: C, was: C },
      shield: { amount: C, shield: C },
      trapSet: {},
      trap: { kills: 'list:kill', push: C, line: POS },   // push = [owner, theirs before, theirs after]: owner-relative, not a pair
      spark: { hits: 'list:hit', big: C, dmg: C, cloud: C, a: POS, b: POS },   // cloud: the storm cloud strike; a and b: the band (the view takes the smaller as its start)
      meteor: { at: C, dmg: C },                    // a Meteor cast: at = the time it lands, dmg = its damage
      storm: { at: C, dmg: C, back: C, fwd: C }     // a Spark cloud played: at = the strike time, back and fwd = lanes behind and ahead of the line
    },
    kill: { id: C, kind: C, x: POS },              // trap.kills[]
    hit: { id: C, x: POS }                         // spark.hits[]
  };
  (function freeze(o) { Object.freeze(o); for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') freeze(o[k]); })(classes);

  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // a deep copy of plain data (objects and arrays); anything else as it is
  function copy(v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = copy(v[i]); return a; }
    const o = {};
    for (const k of Object.keys(v)) o[k] = copy(v[k]);
    return o;
  }
  function fail(where, msg) { throw new Error('slotsMirror: ' + where + ': ' + msg); }
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  // one value of class cls; prev = the shown value it replaces (nested objects of kind and pair are refreshed in place)
  function conv(cls, v, L, where, prev) {
    switch (cls) {
      case 'copy': return copy(v);
      case 'shared': return v;
      case 'pos':
        if (typeof v === 'number') return L - v;
        if (v === null || v === undefined) return v;
        return fail(where, 'a lane position that is not a number (' + typeof v + ')');
      case 'dir':
        if (typeof v === 'number') return v === 0 ? 0 : -v;
        if (v === null || v === undefined) return v;
        return fail(where, 'a signed lane amount that is not a number (' + typeof v + ')');
      case 'side': return v === 0 ? 1 : v === 1 ? 0 : v;
      case 'side-pair':
        if (v === null || v === undefined) return v;
        if (!Array.isArray(v) || v.length !== 2) return fail(where, 'a per-side pair that is not a two-element array');
        return [copy(v[1]), copy(v[0])];
      default: break;
    }
    const cut = cls.indexOf(':'), how = cut > 0 ? cls.slice(0, cut) : cls, kind = cls.slice(cut + 1);
    if (v === null || v === undefined) return v;
    if (how === 'kind') {
      if (!isObj(v)) return fail(where, 'expected an object of kind ' + kind);
      return mirrorObj(kind, v, L, where, isObj(prev) ? prev : null);
    }
    if (how === 'list') {
      if (!Array.isArray(v)) return fail(where, 'expected a list of ' + kind);
      const a = new Array(v.length);
      for (let i = 0; i < v.length; i++) a[i] = mirrorObj(kind, v[i], L, where + '[' + i + ']', null);
      return a;
    }
    if (how === 'pair') {
      if (!Array.isArray(v) || v.length !== 2) return fail(where, 'a per-side pair of ' + kind + ' that is not a two-element array');
      const p = Array.isArray(prev) && prev.length === 2 ? prev : [null, null];
      p[0] = mirrorObj(kind, v[1], L, where + '[1]', isObj(p[0]) ? p[0] : null);
      p[1] = mirrorObj(kind, v[0], L, where + '[0]', isObj(p[1]) ? p[1] : null);
      return p;
    }
    if (how === 'map') {
      if (!isObj(v)) return fail(where, 'expected a map of ' + kind);
      const o = {};
      for (const k of Object.keys(v)) o[k] = mirrorObj(kind, v[k], L, where + '.' + k, null);
      return o;
    }
    return fail(where, 'the table names an unknown class "' + cls + '"');
  }
  // an object of a kind; dst (optional) is refreshed in place: every field written, fields the source no longer has removed
  function mirrorObj(kind, src, L, where, dst) {
    const T = classes[kind];
    if (!T) fail(where, 'the table has no kind "' + kind + '"');
    if (!isObj(src)) fail(where, 'expected an object of kind ' + kind);
    const out = dst || {};
    for (const k of Object.keys(src)) {
      if (!own(T, k)) fail(kind + '.' + k, 'unknown field (at ' + where + '): class it in TWC.slotsMirror.classes.' + kind);
      out[k] = conv(T[k], src[k], L, where + '.' + k, dst ? dst[k] : undefined);
    }
    if (dst) for (const k of Object.keys(dst)) if (!own(src, k)) delete dst[k];
    return out;
  }
  function mirrorEvent(e, L, i) {
    const where = 'events[' + i + ']';
    if (!isObj(e)) fail(where, 'an event that is not an object');
    const type = e.type;
    if (typeof type !== 'string' || !own(classes.events, type)) fail('event.' + String(type), 'unknown event type (at ' + where + '): class it in TWC.slotsMirror.classes.events');
    const T = classes.events[type], E = classes.event, out = {};
    for (const k of Object.keys(e)) {
      const cls = own(E, k) ? E[k] : own(T, k) ? T[k] : null;
      if (cls === null) fail('event.' + type + '.' + k, 'unknown field (at ' + where + '): class it in TWC.slotsMirror.classes.events.' + type);
      out[k] = conv(cls, e[k], L, where + '.' + k, undefined);
    }
    return out;
  }
  // the lane length, after checking that the rules are symmetric about the lane's middle (THE REVERSAL)
  function laneOf(R) {
    if (!R || typeof R.lane !== 'number' || !Array.isArray(R.zones) || !R.line) fail('match.R', 'the match has no rules with a lane, zones and a line');
    const L = R.lane, ok = (v) => Math.abs(v - L) <= 1e-9;
    if (!ok(R.zones[0] + R.zones[1]) || !ok(R.line.min + R.line.max) || !ok(2 * R.line.start)) {
      fail('match.R', 'the lane is not symmetric about its middle (zones ' + R.zones.join(' / ') + ', line ' + R.line.min + ' to ' + R.line.max +
        ', start ' + R.line.start + ', lane ' + L + '): this match cannot be drawn flipped');
    }
    return L;
  }

  function make() {
    let real0 = null, evRef = null, evN = 0, shown = null;
    function update(real) {
      if (!isObj(real) || !Array.isArray(real.sides) || !Array.isArray(real.events)) fail('update', 'expected a TWC.slots match');
      const L = laneOf(real.R), ev = real.events;
      if (real !== real0 || ev !== evRef || ev.length < evN) {   // a new match: start afresh
        real0 = real; evRef = ev; evN = 0; shown = { events: [] };
      }
      const T = classes.match;
      for (const k of Object.keys(real)) {
        if (!own(T, k)) fail('match.' + k, 'unknown field: class it in TWC.slotsMirror.classes.match');
        if (T[k] === 'events') continue;
        shown[k] = conv(T[k], real[k], L, 'match.' + k, shown[k]);
      }
      for (const k of Object.keys(shown)) if (k !== 'events' && !own(real, k)) delete shown[k];
      const out = shown.events;
      for (; evN < ev.length; evN++) out.push(mirrorEvent(ev[evN], L, evN));
      return shown;
    }
    return { update };
  }

  const flipAction = (a) => a;

  TWC.slotsMirror = { make, flipAction, classes };
})(globalThis);
