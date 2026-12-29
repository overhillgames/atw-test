/* Tower slots: the Rival tuner (concept sheet 15): rival-brain.js, one Rival brain on dials (plan
   .plans/ltw-rival-tuner-sheet-15.md, step 1, "Contract B"; changed by .plans/ltw-rival-tuner-no-lock-warmup.md, step 1, "Contract B2":
   no lock on the skill curve, a slow start, a warm-up, the dead-hand rule, fast played through the brain, two more gauges; by
   .plans/ltw-tuner-levels-into-game.md, step 2, "Contract B3": bot(m, dials), the Rival for a match somebody else ticks; and by
   .plans/ltw-gauntlet-shields-and-climb.md, step 1, "Contract: the brain": the dial shield and the shield rule, FIGHTS and fightDials).
   A classic script on the one global TWC. It loads after sheet 7's rules-slots.js and reads everything about the rules through
   TWC.slots. Pure data and functions: no DOM, no timers, no wall clock, no random numbers of its own, no network. The decision itself is
   the real TWC.slots.botKit.chooser (never a copy); the ratings shown on the page are a small copy of rules-slots.js's scoreOf (it is
   not exported), copied term for term so the chooser's top card and the copy's top card are the same card.
   The game's Very hard Rival on round five, as dials, is gameDials() (skill 1 with the lock on, no slow start, no warm-up, no shield
   rule): params(gameDials()) deep-equals base(), and a run on gameDials() is the game's Rival tick for tick. The tuner's own Very hard
   (levelDials('veryHard')) no longer locks, waits before its first move, warms up and plays a Gate shield only under fire, so it is
   not the game's.

   ===== TWC.rivalBrain =====
   SYSTEM              'round5'
   rules()             TWC.slots.create({ system: SYSTEM, seed: 1 }).R, made once and kept (read only)
   base()              a fresh { ...TWC.slots.BOTS.adaptive.defaults, ...TWC.slots.BOTS.adaptive.bySystem[SYSTEM] }
   DIALS               frozen, page order, 15 entries: [{ id, name, group 'start' | 'speed' | 'choices', kind 'range' | 'toggle', min, max,
                       step, unit, about }] (a toggle has min, max and step null and unit ''); the three 'start' dials come first
   WARM                frozen: ['reaction', 'every', 'miss', 'lapse', 'wrong'], the dials the warm-up slides (a bigger number is weaker)
   CARDS               rules().pool, frozen, in pool order (thirteen cards on round five); read on first use
   LEVELS              frozen: [{ id, name, skill, open, warmFrom, warmTime }]: veryEasy 0.15 3 0.1 0, easy 0.35 3 0.2 30,
                       normal 0.55 3 0.4 30, hard 0.8 3 0.6 30, veryHard 1 3 0.85 30
   FIGHTS              frozen: [{ n, skill, sit, reroll }], the Gauntlet's fifteen fights, n 1 to 15 in order, one smooth climb: skill 0.1
                       0.1 0.14 0.14 0.16 0.19 0.22 0.25 0.3 0.33 0.37 0.42 0.44 0.47 0.48; sit on in fight 1 only; reroll on from
                       fight 4. The two switches are the row's own and do not follow skill, so they come in one at a time.
                       A reaction time counts in whole ticks of the match, so near skills can play alike: the check refuses that
   fromSkill(s)        the dials for skill s (clamped to 0.1..1); the card dials are base()'s; open 0, warmFrom 0.1, warmTime 0 and
                       shield off at every skill; keys in DIALS order, then cards (the order clean gives)
   clean(dials)        a fresh dials object: every value clamped to its range and snapped to its step, unknown keys dropped, missing keys
                       filled from fromSkill(1) (so an old text or log, with no start dials and no shield, reads as open 0, warmTime 0,
                       shield off: the old Rival)
   gameDials()         a fresh clean(fromSkill(1) with lock on), shield off: the game's Very hard Rival
   levelDials(id)      a fresh clean(fromSkill(L.skill) with L's open, warmFrom and warmTime, and shield on) for an id in LEVELS, else null
   fightDials(n)       a fresh clean(fromSkill(F.skill) with open 3, warmFrom 0.1, warmTime 30, F's sit and reroll, and shield on) for a
                       whole number n from 1 to 15 (F the row of FIGHTS), else null (0, 16, 1.5, '3', null, undefined); save stays the
                       curve's (on from fight 14)
   params(dials)       a full bot params object: base() with the dials applied (the three start dials and shield set no param)
   now(dials, t)       -> { reaction, every, miss, lapse, wrong, share, opening }: the five WARM numbers in force at match time t (THE
                       WARM-UP below), share (0..1, how far the warm-up has come) and opening (true before the first move is allowed)
   spec(dials, onLook) a makeBot spec: params(dials) plus act(v, me, send, R) (THE LOOK). It switches neither the slow start nor the shield
                       rule on: act reads the bot's own open and shield, which start, setDials and bot(m, dials) set on the bot
   rate(view, side, P, R) -> { options: [{ card, slot, cost, playable, needs, worth, k, b, score, net, why }], top, bar }
   why(card, L, R)     one plain line
   start({ seed, dials, onLook }) -> run = { m, bot, dials, pub, look, log, g, warm, now }
                       warm: { from, to, time, open }, the five "from" and five "to" numbers, warmTime and open of run.dials, worked
                       out in start and setDials; now: the last applied now(); run.bot.open and run.bot.shield: the cleaned open and
                       shield dials
   bot(m, dials) -> bot              the Rival of these dials, bound to side 1 of the live round five match m, for a page that ticks the
                       match itself (see IN THE GAME); throws an Error "rival-brain.js: bot needs ..." for any other m
   tap(run, action) -> boolean       setDials(run, dials)       tick(run)       replay(log) -> run       gauges(run) -> object
   logOf(run) -> object              fast(dials, seed) -> { won, how, time, hp: [a, b] }
   settingsText(levels) -> string    settingsFrom(text) -> levels | null

   The dials object: { open, warmFrom, warmTime, reaction, every, miss, lapse, wrong, bar, reroll, rerollBar, lock, save, sit, shield,
   cards: { <card>: number | 'never' | 'first' } }. In the params: reaction, every, miss, lapse, wrong and bar set the param of the same
   name; reroll off sets rerollBar -99, on sets it to the rerollBar dial; lock on keeps base()'s lockBar, off sets 99; save on keeps base()'s
   saveGap, off sets 99; sit on sets waste -1, off keeps base()'s; cards.<card> sets b_<card> (the number, -99 for 'never', 99 for
   'first'). A card dial of 0 on a card whose b_<card> base() does not have leaves the key out (absent reads 0, in scoreOf as here), so
   params(gameDials()) deep-equals base(). open, warmFrom, warmTime and shield set no param. Every other param stays at base()'s value.

   The skill curve, u = (s - 0.1) / 0.9, each value snapped to its step: reaction 1000 - 700 u, every 1.6 - 1.2 u, miss 0.4 - 0.3 u,
   lapse 0.5 (1 - u), wrong 0.6 (1 - u); bar and rerollBar base()'s; reroll on when u >= 0.25, save on when u >= 0.4, lock off at every
   skill, sit on when u < 0.2; open 0, warmFrom 0.1, warmTime 0 and shield off at every skill (the curve does not set the start dials or
   shield); cards base()'s.

   THE WARM-UP: with d = clean(dials), tt = t when it is a finite number above 0, else 0, share = d.warmTime > 0 ? min(1, tt / d.warmTime)
   : 1 and S = fromSkill(d.warmFrom), each X in WARM starts at from = max(S[X], d[X]) (never stronger than its own dial) and is d[X] when
   share >= 1, else +(from + (d[X] - from) share).toFixed(4); opening = tt < d.open - 1e-9. Switches, the bar and the card likes are the
   dials' own from the first second. A run applies it each tick (apply: tick calls it first, before the bot thinks; start and setDials
   call it too): the five numbers go to run.bot.p and the reaction to run.bot.reactNow, and run.now holds them. During a warm-up run.bot.p
   differs from params(run.dials) on the WARM keys only; from warmTime on it equals params(run.dials) on every key.

   THE SHIELD RULE (the dial shield, "Shields only under fire"): a Gate shield is played only while the other side's tower fires on its
   gate and no shield of its own is up. It bites when the bot's shield is on, the hand holds a gshield, and either its own shield in the
   view is above 0 or the other side's tower.rate in the view is not above 0. Then the decision is made on a copy of the view whose
   every gshield option has playable false and needs 'shieldUp' (its own shield is above 0) or 'fire' (nobody fires on its gate), with a
   copy of the params whose b_gshield is -99: without that a held shield rates above the Re-roll bar, and a hand full of cards it may not
   play would never be re-rolled. When it does not bite, or the dial is off, the very same view and params go on, so nothing else
   changes. The view is as old as the Rival's reaction time, so the rule holds for the field it saw, not for the tick the card lands on.
   The agreement count (tap) puts your side through the same rule, with your shield and the Rival's tower, before it rates your hand. It
   is on in levelDials and fightDials, so fast and measure.mjs see it through levelDials, and off in fromSkill and gameDials.

   THE LOOK, act(v, me, send, R), in this order: the shield rule (it gives the view and the params all the rest decides with); the
   rating (only with an onLook); the slow start (me.t below me.open: no decision, no random number, the look has opening true); the
   dead-hand rule (lock and Re-roll both off, a slots dock whose every option needs something, a refused shield too, and the Re-roll
   affordable: it re-rolls, the look has dead true); else the real chooser, through a tap that refuses a lock of a slot (slot >= 0) while
   me.p.lockBar >= 90 (a release, slot -1, goes through). The chooser gets me itself, or a copy of me with those params when the shield
   rule bites. Every look record is { view, me, R, P, rating, action, taken, fumbled, opening, dead }: view and P are the view and the
   params decided with, me is always the real bot. On gameDials() none of the four (shield, slow start, dead hand, refused lock) can fire.
   gauges(run): you and rival also carry firstPlay, the match time of that side's first play that landed (null before), counted on
   run.g so a replay gives the same.

   A run follows rules-slots.js's DRIVING A MATCH BY HAND: the Rival decides on the field as it stood before this tick's taps (run.pub,
   taken at the first tap of a tick), the taps land, then step(m). Same seed, same dials and the same taps and dial changes at the same
   ticks always give the same match, so replay(logOf(run)) gives the same m.events and the same gauges. fast(dials, seed) plays a run
   to its end with the lab's first-timer bot ('human') on side 0, in runMatch's order (publicView, side 0 thinks on it, run.pub = it,
   tick), so fast(gameDials(), seed) gives the result of TWC.slots.playMatch('round5', 'human', 'adaptive', { seed }).

   IN THE GAME: the game's Solo Match makes its Rival with bot(m, levelDials(id)) and a Gauntlet fight with bot(m, fightDials(n)), n the
   fight's number (the area's level gives the fight its name only), both through TWC.host.bot (slots-view.js, the hosted mode).
   bot makes TWC.slots.makeBot(m, spec(d), 1) with no onLook, sets its open to d.open and its shield to d.shield, keeps warm (what a run's
   warm is) on it, and applies the warm-up (the five WARM numbers to its p, the reaction to its reactNow, b.now the blend, the shape
   run.now has) once at once and at the start of every b.think(view) and b.tick(), from m.t, before the bot's own think. It shares
   applyNow with a run's apply, so the two cannot drift: B.bot on a match ticked in the session's order (publicView, side 0 thinks,
   side 1 thinks, step) plays the match B.start and B.tick play. The file is copied into the game by atw-dev\tools\sync-slots.mjs; a
   level changed in LEVELS or a fight changed in FIGHTS reaches the game with the next sync. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const SYSTEM = 'round5';
  const CARD_RANGE = Object.freeze({ min: -10, max: 10, step: 0.5 });
  const MAX_DISAGREE = 50;

  const DIALS = Object.freeze([
    Object.freeze({ id: 'open', name: 'First move after', group: 'start', kind: 'range', min: 0, max: 10, step: 0.5, unit: 's',
      about: 'It makes no decision before this many seconds of the match.' }),
    Object.freeze({ id: 'warmFrom', name: 'Warms up from skill', group: 'start', kind: 'range', min: 0.1, max: 1, step: 0.05, unit: '',
      about: 'At the first second its reaction time, thinking, fumbles, zoning out and wrong picks are this skill\'s, never better than its own dials.' }),
    Object.freeze({ id: 'warmTime', name: 'At full strength by', group: 'start', kind: 'range', min: 0, max: 90, step: 5, unit: 's',
      about: 'It slides to its own dials in a straight line and has them from this second on. 0: no warm-up.' }),
    Object.freeze({ id: 'reaction', name: 'Reaction time', group: 'speed', kind: 'range', min: 100, max: 1500, step: 50, unit: 'ms',
      about: 'How old the field it decides on is: it sees what stood this long ago.' }),
    Object.freeze({ id: 'every', name: 'Thinks every', group: 'speed', kind: 'range', min: 0.2, max: 2, step: 0.1, unit: 's',
      about: 'How often it makes a decision, give or take a fifth.' }),
    Object.freeze({ id: 'miss', name: 'Fumbles', group: 'speed', kind: 'range', min: 0, max: 0.6, step: 0.05, unit: '%',
      about: 'The share of its taps that miss. A miss also stalls it for 0.2 to 0.6 s.' }),
    Object.freeze({ id: 'lapse', name: 'Zones out', group: 'speed', kind: 'range', min: 0, max: 1, step: 0.05, unit: '/s',
      about: 'The chance each second that it stops looking for 0.3 to 0.8 s.' }),
    Object.freeze({ id: 'wrong', name: 'Wrong picks', group: 'choices', kind: 'range', min: 0, max: 0.8, step: 0.05, unit: '%',
      about: 'The share of its plays that are a random other playable card instead of its top one.' }),
    Object.freeze({ id: 'bar', name: 'Only plays a card rated at least', group: 'choices', kind: 'range', min: 0, max: 9, step: 0.5, unit: '',
      about: 'Below this rating it waits, unless its energy bar is about to overflow.' }),
    Object.freeze({ id: 'reroll', name: 'Pays to re-roll a weak hand', group: 'choices', kind: 'toggle', min: null, max: null, step: null, unit: '',
      about: 'Off: it never pays for a Re-roll.' }),
    Object.freeze({ id: 'rerollBar', name: 'Re-rolls when its best card rates under', group: 'choices', kind: 'range', min: -2, max: 8, step: 0.5, unit: '',
      about: 'Used only while re-rolling is on.' }),
    Object.freeze({ id: 'lock', name: 'Locks a card to keep it', group: 'choices', kind: 'toggle', min: null, max: null, step: null, unit: '',
      about: 'Before a Re-roll it locks the held card worth most to keep.' }),
    Object.freeze({ id: 'save', name: 'Saves energy for a better card', group: 'choices', kind: 'toggle', min: null, max: null, step: null, unit: '',
      about: 'It waits for a held card it cannot pay for yet when that card rates well above the best it can play.' }),
    Object.freeze({ id: 'sit', name: 'Lets a full bar sit', group: 'choices', kind: 'toggle', min: null, max: null, step: null, unit: '',
      about: 'Off: it plays anything rather than waste energy at a full bar. On: it lets the bar sit full.' }),
    Object.freeze({ id: 'shield', name: 'Shields only under fire', group: 'choices', kind: 'toggle', min: null, max: null, step: null, unit: '',
      about: 'On: it plays a Gate shield only while a tower fires on its gate and no shield is up. Off: whenever the card rates well.' }),
  ]);
  const DIAL = {};
  for (const D of DIALS) DIAL[D.id] = D;

  const WARM = Object.freeze(['reaction', 'every', 'miss', 'lapse', 'wrong']);   // the warm-up's five dials: a bigger number is weaker

  const LEVELS = Object.freeze([
    Object.freeze({ id: 'veryEasy', name: 'Very easy', skill: 0.15, open: 3, warmFrom: 0.1, warmTime: 0 }),
    Object.freeze({ id: 'easy', name: 'Easy', skill: 0.35, open: 3, warmFrom: 0.2, warmTime: 30 }),
    Object.freeze({ id: 'normal', name: 'Normal', skill: 0.55, open: 3, warmFrom: 0.4, warmTime: 30 }),
    Object.freeze({ id: 'hard', name: 'Hard', skill: 0.8, open: 3, warmFrom: 0.6, warmTime: 30 }),
    Object.freeze({ id: 'veryHard', name: 'Very hard', skill: 1, open: 3, warmFrom: 0.85, warmTime: 30 }),
  ]);

  // the Gauntlet's fifteen fights, one climb: sit and reroll are the row's own, not the curve's, so each switch flips on a fight of its own
  const FIGHTS = Object.freeze([
    Object.freeze({ n: 1, skill: 0.1, sit: true, reroll: false }),
    Object.freeze({ n: 2, skill: 0.1, sit: false, reroll: false }),
    Object.freeze({ n: 3, skill: 0.14, sit: false, reroll: false }),
    Object.freeze({ n: 4, skill: 0.14, sit: false, reroll: true }),
    Object.freeze({ n: 5, skill: 0.16, sit: false, reroll: true }),
    Object.freeze({ n: 6, skill: 0.19, sit: false, reroll: true }),
    Object.freeze({ n: 7, skill: 0.22, sit: false, reroll: true }),
    Object.freeze({ n: 8, skill: 0.25, sit: false, reroll: true }),
    Object.freeze({ n: 9, skill: 0.3, sit: false, reroll: true }),
    Object.freeze({ n: 10, skill: 0.33, sit: false, reroll: true }),
    Object.freeze({ n: 11, skill: 0.37, sit: false, reroll: true }),
    Object.freeze({ n: 12, skill: 0.42, sit: false, reroll: true }),
    Object.freeze({ n: 13, skill: 0.44, sit: false, reroll: true }),
    Object.freeze({ n: 14, skill: 0.47, sit: false, reroll: true }),
    Object.freeze({ n: 15, skill: 0.48, sit: false, reroll: true }),
  ]);

  /* ------------------------------------------------------------------ small helpers */
  function slots() {
    if (!TWC.slots || typeof TWC.slots.create !== 'function') throw new Error('rival-brain.js needs TWC.slots: load concepts/sheet-7/rules-slots.js first');
    return TWC.slots;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const z = (x) => (x === 0 ? 0 : x);                       // no negative zero in plain data
  function decimals(step) { const s = String(step), i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function snap(v, min, max, step) { const x = clamp(v, min, max); return z(+(Math.round(x / step) * step).toFixed(decimals(step))); }
  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v)) return +v;
    return null;
  }
  function n1(x) { const r = Math.round((Number.isFinite(x) ? x : 0) * 10) / 10; return String(r === 0 ? 0 : r); }
  function plain(x) { return x === undefined ? null : JSON.parse(JSON.stringify(x)); }
  function wholeSeed(s) { return typeof s === 'number' && Number.isFinite(s) ? s : 1; }
  function skillOf(s, def) { return typeof s === 'number' && Number.isFinite(s) ? clamp(s, 0.1, 1) : def; }

  /* ------------------------------------------------------------------ the rules, the base Rival, the cards */
  let R0 = null, CARDS0 = null;
  function rules() { if (!R0) R0 = slots().create({ system: SYSTEM, seed: 1 }).R; return R0; }
  function cards() { if (!CARDS0) CARDS0 = Object.freeze(rules().pool.slice()); return CARDS0; }
  function base() { const B = slots().BOTS.adaptive; return { ...B.defaults, ...(B.bySystem[SYSTEM] || {}) }; }

  function cardDialOf(b) {                                  // base()'s b_<card> read as a card dial
    if (b === undefined || b === null) return 0;
    if (b <= -99) return 'never';
    if (b >= 99) return 'first';
    return snap(b, CARD_RANGE.min, CARD_RANGE.max, CARD_RANGE.step);
  }
  const snapDial = (id, v) => { const D = DIAL[id]; return snap(v, D.min, D.max, D.step); };

  /* ------------------------------------------------------------------ the dials */
  function fromSkill(s) {
    let x = num(s);
    if (x === null) x = 1;
    x = clamp(x, 0.1, 1);
    const u = (x - 0.1) / 0.9, B = base(), cs = {};
    for (const c of cards()) cs[c] = cardDialOf(B['b_' + c]);
    return {                                                // DIALS order, then cards: the order clean gives
      open: 0,                                              // the curve does not set the three start dials
      warmFrom: 0.1,
      warmTime: 0,
      reaction: snapDial('reaction', 1000 - 700 * u),
      every: snapDial('every', 1.6 - 1.2 * u),
      miss: snapDial('miss', 0.4 - 0.3 * u),
      lapse: snapDial('lapse', 0.5 * (1 - u)),
      wrong: snapDial('wrong', 0.6 * (1 - u)),
      bar: snapDial('bar', B.bar),
      reroll: u >= 0.25,
      rerollBar: snapDial('rerollBar', B.rerollBar),
      lock: false,                                          // no level locks a card (2026-12-19); gameDials() turns it back on
      save: u >= 0.4,
      sit: u < 0.2,
      shield: false,                                        // off at every skill; levelDials and fightDials turn it on (2026-12-28)
      cards: cs,
    };
  }

  function clean(dials) {
    const d = dials && typeof dials === 'object' ? dials : {}, def = fromSkill(1), out = {};
    for (const D of DIALS) {
      const v = d[D.id];
      if (D.kind === 'toggle') out[D.id] = typeof v === 'boolean' ? v : def[D.id];
      else { const n = num(v); out[D.id] = n === null ? def[D.id] : snap(n, D.min, D.max, D.step); }
    }
    const src = d.cards && typeof d.cards === 'object' ? d.cards : {}, cs = {};
    for (const c of cards()) {
      const v = src[c];
      if (v === 'never' || v === 'first') cs[c] = v;
      else { const n = num(v); cs[c] = n === null ? def.cards[c] : snap(n, CARD_RANGE.min, CARD_RANGE.max, CARD_RANGE.step); }
    }
    out.cards = cs;
    return out;
  }

  function params(dials) {
    const d = clean(dials), B = base(), P = { ...B };
    P.reaction = d.reaction; P.every = d.every; P.miss = d.miss; P.lapse = d.lapse; P.wrong = d.wrong; P.bar = d.bar;
    P.rerollBar = d.reroll ? d.rerollBar : -99;
    P.lockBar = d.lock ? B.lockBar : 99;
    P.saveGap = d.save ? B.saveGap : 99;
    P.waste = d.sit ? -1 : B.waste;
    for (const c of cards()) {
      const v = d.cards[c], b = v === 'never' ? -99 : v === 'first' ? 99 : v, key = 'b_' + c;
      if (b === 0 && !Object.prototype.hasOwnProperty.call(B, key)) continue;   // absent reads 0: leave it absent, as base() has it
      P[key] = b;
    }
    return P;
  }

  function gameDials() { return clean(Object.assign(fromSkill(1), { lock: true })); }
  function levelDials(id) {
    const L = LEVELS.find((x) => x.id === id);
    if (!L) return null;
    return clean(Object.assign(fromSkill(L.skill), { open: L.open, warmFrom: L.warmFrom, warmTime: L.warmTime, shield: true }));
  }
  function fightDials(n) {
    const F = FIGHTS.find((x) => x.n === n);                // strict: 1.5, '3', null and undefined find no row
    if (!F) return null;
    return clean(Object.assign(fromSkill(F.skill), { open: 3, warmFrom: 0.1, warmTime: 30, sit: F.sit, reroll: F.reroll, shield: true }));
  }

  /* ------------------------------------------------------------------ THE WARM-UP */
  function warmOf(d) {                                      // d already clean: the numbers a run keeps, so a tick blends only
    const S = fromSkill(d.warmFrom), from = {}, to = {};
    for (const X of WARM) { to[X] = d[X]; from[X] = Math.max(S[X], d[X]); }   // never stronger than its own dial
    return { from, to, time: d.warmTime, open: d.open };
  }
  function blend(W, t) {                                    // the one blend: now() and apply() both read it
    const tt = typeof t === 'number' && Number.isFinite(t) && t > 0 ? t : 0;
    const share = W.time > 0 ? Math.min(1, tt / W.time) : 1, out = {};
    for (const X of WARM) out[X] = share >= 1 ? W.to[X] : +(W.from[X] + (W.to[X] - W.from[X]) * share).toFixed(4);
    out.share = share;
    out.opening = tt < W.open - 1e-9;
    return out;
  }
  function now(dials, t) { return blend(warmOf(clean(dials)), t); }
  function applyNow(bot, W, m) {                            // the one way a warm-up is applied: the tuner's run and the game's bot both call it
    const n = blend(W, m.t), p = bot.p;
    for (const X of WARM) p[X] = n[X];
    bot.reactNow = n.reaction;                              // the bot keeps its own copy of the reaction time
    return n;
  }
  function apply(run) { run.now = applyNow(run.bot, run.warm, run.m); }   // per tick: no clean, no fromSkill

  /* ------------------------------------------------------------------ THE RATING (scoreOf, rules-slots.js lines 2970 to 2979, big false) */
  function scoreOf(c, L, R, P, dk, worth) {
    let x = worth;                                          // cardWorth(c, L, R, false); big false, so no k_big
    if (c === 'chargers' && P.pinAware !== undefined && P.pinAware !== 1) {   // my pin still holds when they land: only the yank, no new pin
      const eta = Math.max(0, L.pos - 1) / R.cards.chargers.speed;
      if (L.myPin > eta) x *= P.pinAware;
    }
    return (P['k_' + c] ?? 1) * x + (P['b_' + c] ?? 0) + (P.keptBonus && dk && dk.kept && dk.kept.card === c ? P.keptBonus : 0) +
      (P['r_' + c] && dk && dk.options.some((o) => o.card !== c && R.cards[o.card].rarity === 'rare') ? P['r_' + c] : 0);
  }

  function rate(view, side, P, R) {
    const kit = slots().botKit, L = kit.look(view, side, R), dk = view.me, opts = (dk && dk.options) || [];
    const options = opts.map((o) => {
      const c = o.card, worth = kit.cardWorth(c, L, R, false), score = scoreOf(c, L, R, P, dk, worth), net = score - P.perE * o.cost;
      return { card: c, slot: o.slot, cost: o.cost, playable: !!o.playable, needs: o.needs ?? null, worth, k: P['k_' + c] ?? 1,
               b: P['b_' + c] ?? 0, score, net, why: why(c, L, R) };
    });
    let top = -1;
    for (let i = 0; i < options.length; i++) if (options[i].playable && (top < 0 || options[i].net > options[top].net)) top = i;
    return { options, top, bar: P.bar };
  }

  /* ------------------------------------------------------------------ THE WHY LINES (from the numbers each VALUE function reads) */
  function whyLine(c, L, R) {
    const S = slots(), kit = S.botKit, C = R.cards[c];
    if (!C) return 'Worth 0 now';
    switch (c) {
      case 'brute':
      case 'giant': {
        const U = R.units[C.unit], mult = L.my.buffs.march > 0 ? R.cards.march.walk : 1;
        const dist = C.from === 'tower' ? R.tower.follow : Math.max(0, L.pos - 1 - R.line.contact), walk = dist / (U.speed * mult);
        return 'Push +' + n1(U.push * C.count) + ', ' + n1(walk) + ' s walk to the line, their line hits ' + n1(L.eDps) + ' a second';
      }
      case 'chargers': {
        const inPin = L.myPin > 0 && C.inPin !== null && C.inPin !== undefined;
        const Y = C.count * (inPin ? C.inPin : C.yank), eta = Math.max(0, L.pos - 1) / C.speed, toEArr = L.toE - L.vel * eta;
        let v = 1 + Y * 0.3, line = 'A plain yank of ' + n1(Y) + ' lanes';
        if (toEArr > 0 && toEArr <= Y) { v = 9 + (L.late ? 3 : 0); line = 'The yank would carry the line into their zone'; }
        else if (L.toE <= 0 && L.vel < 0 && -L.toE < Y) { v = 7 + (L.late ? 2 : 0); line = 'It keeps my raid from slipping out'; }
        if (L.room < Y && L.vel <= 0) { const w = L.room < 0 ? 8 : 5; if (w > v) { v = w; line = L.room < 0 ? 'I am being raided' : 'The line is close to my zone'; } }
        if (L.theirPin > 0 && L.room < 6 && 7 > v) { v = 7; line = 'Their pin holds and the line is near my zone'; }
        return line;
      }
      case 'rally': {
        const N = L.myAtPush + (C.guards ? L.my.guards * (R.post && R.post.push != null ? R.post.push : R.line.guardPush) : 0);
        const B = C.mode === 'double' ? Math.min(C.cap ?? 99, N * ((C.mult ?? 2) - 1)) : Math.min(C.max, C.plus * L.myAt);
        return 'My push at the line is ' + n1(N) + ', guards included, so it adds +' + n1(B) + ' for ' + n1(C.time) + ' s';
      }
      case 'march': {
        const room = Math.max(0, R.grunt.cap + (C.cap || 0) - L.my.units.grunt);
        return n1(L.walkPush) + ' push is still walking, room for ' + n1(room) + ' more grunts';
      }
      case 'upgrade': {
        const top = C.darts.length - 1;
        if (L.my.level >= top) return 'The tower is at its top level';
        return 'Tower level ' + n1(L.my.level) + ' of ' + n1(top) + ', ' + n1(L.left) + ' s left';
      }
      case 'overclock':
        return 'Double energy for ' + n1(C.time) + ' s' + (L.left < 30 ? ', little time left' : '');
      case 'spark': {
        let hit;
        if (C.cloud) {
          const K = C.cloud, si = L.si;
          const a = clamp(si === 1 ? L.line - K.fwd : L.line - K.back, 0, R.lane), b = clamp(si === 1 ? L.line + K.back : L.line + K.fwd, 0, R.lane);
          hit = L.e.fighters.filter((u) => u.hp > 0 && !u.gone && u.x >= a - 1e-9 && u.x <= b + 1e-9);
        } else hit = S.sparkTargets(L.e.fighters, L.line, C);
        const dies = hit.filter((u) => u.hp <= C.dmg + 1e-9).length;
        return n1(hit.length) + ' enemies in the cloud\'s band, ' + n1(dies) + ' would die';
      }
      case 'garrison': {
        const G = L.my.garrison ?? 0, M = R.post.max;
        if (G >= M) return 'All my guards are out already';
        return n1(G) + ' of ' + n1(M) + ' guards, ' + n1(L.left) + ' s left' + (L.room < 0 ? ', I am being raided' : '');
      }
      case 'gshield':
        return '+' + n1(C.hp) + ' shield' + (L.e.tower.rate > 0 ? ', their tower is firing on my gate' : '');
      case 'barricade':
        if (!(kit.cardValue(c, L, R, false) > 0)) return 'Only while I am raided and the line is coming at my gate';
        return 'Raided: the line comes ' + n1(-L.vel) + ' lanes a second at my gate';
      case 'bombard': {
        if (!(kit.cardValue(c, L, R, false) > 0)) return 'My tower is not firing on their gate';
        const rate = L.my.tower.rate / (L.my.buffs.bombard > 0 ? C.mult : 1), stay = L.vel >= 0 ? C.time : Math.min(C.time, -L.toE / -L.vel);
        return 'My tower fires ' + n1(rate) + ' a second on their gate, x' + n1(C.mult) + ' for about ' + n1(stay) + ' s';
      }
      case 'meteor': {
        const v = kit.cardValue(c, L, R, false);
        if (v >= 99) return 'It would break their gate';
        if (!(v > 0)) return 'It would do nothing now';
        return n1(v) + ' of its ' + n1(C.dmg) + ' damage gets past their shield';
      }
      default:
        return 'Worth ' + n1(kit.cardWorth(c, L, R, false)) + ' now';
    }
  }
  function why(card, L, R) {
    const line = whyLine(card, L, R);
    return R.cards[card] && slots().addedShare(card, L, R) < 1 ? line + ', already running' : line;
  }

  /* ------------------------------------------------------------------ THE SHIELD RULE */
  // the view and the params to decide with: the very same two unless the rule bites, else copies in which a held Gate shield is refused
  function shieldRule(view, side, P, on) {
    const same = { v: view, P }, dk = view.me;
    if (!on || !dk || !dk.options || !dk.options.some((o) => o.card === 'gshield')) return same;
    const up = view.sides[side].shield > 0;
    if (!up && view.sides[1 - side].tower.rate > 0) return same;
    const needs = up ? 'shieldUp' : 'fire';
    const options = dk.options.map((o) => (o.card === 'gshield' ? { ...o, playable: false, needs } : o));
    return { v: { ...view, me: { ...dk, options } }, P: { ...P, b_gshield: -99 } };   // -99: a refused shield must not hold off a Re-roll
  }

  /* ------------------------------------------------------------------ THE LOOK (the makeBot spec) */
  function spec(dials, onLook) {
    const look = typeof onLook === 'function' ? onLook : null;
    const act = (seen, me, send, R) => {
      const { v, P } = shieldRule(seen, me.side, me.p, me.shield);   // seen and me.p themselves unless the shield rule bites
      const rating = look ? rate(v, me.side, P, R) : null;   // before the decision: the view the brain is about to decide on
      // the slow start: before `open` s of match time no decision at all (no chooser, no random number)
      if (me.t < (me.open || 0) - 1e-9) {
        if (look) look({ view: v, me, R, P, rating, action: null, taken: false, fumbled: false, opening: true, dead: false });
        return;
      }
      const missed0 = me.missed;
      let action = null, taken = false;
      // a lock of a slot is refused while the lock switch is off (lockBar 99); a release (slot -1) and every other action go through
      const tap = (a) => {
        if (a && a.type === 'lock' && a.slot >= 0 && me.p.lockBar >= 90) return false;
        action = a; taken = send(a); return taken;
      };
      // the dead-hand rule: with the lock and the Re-roll both off, a hand where every card needs something is re-rolled
      const dk = v.me;
      if (P.lockBar >= 90 && P.rerollBar <= -90 && dk && dk.kind === 'slots' && dk.options.length > 0 &&
          dk.options.every((o) => !!o.needs) && dk.canReroll) {
        tap({ type: 'reroll' });
        if (look) look({ view: v, me, R, P, rating, action, taken: action ? taken === true : false, fumbled: me.missed > missed0, opening: false, dead: true });
        return;
      }
      slots().botKit.chooser(v, P === me.p ? me : { ...me, p: P }, tap, R);
      if (look) look({ view: v, me, R, P, rating, action, taken: action ? taken === true : false, fumbled: me.missed > missed0, opening: false, dead: false });
    };
    return Object.assign(params(dials), { act });
  }

  /* ------------------------------------------------------------------ A RUN */
  function newG() {
    // sent: the Rival's plays that landed (send returned true); each is one cardPlayed event of side 1, so it equals gauges' rival.plays
    // firstPlay: [yours, the Rival's], the match time of each side's first play that landed (null before)
    return { looks: 0, sent: 0, topPlays: 0, wrongPicks: 0, agreed: 0, yourPlays: 0, fullBar: [0, 0], disagreements: [], firstPlay: [null, null] };
  }
  function countLook(run, rec) {
    const G = run.g, a = rec.action;
    G.looks += 1;
    if (a && a.type === 'play' && rec.taken) {
      const r = rec.rating, topCard = r && r.top >= 0 ? r.options[r.top].card : null;
      if (G.firstPlay[1] === null) G.firstPlay[1] = run.m.t;
      G.sent += 1;
      if (a.card === topCard) G.topPlays += 1; else G.wrongPicks += 1;
    }
  }
  function start(o) {
    const opt = o && typeof o === 'object' ? o : {}, S = slots(), seed = wholeSeed(opt.seed), user = typeof opt.onLook === 'function' ? opt.onLook : null;
    const dials = clean(opt.dials), m = S.create({ system: SYSTEM, seed });
    const run = { m, bot: null, dials, pub: null, look: null,
                  log: { v: 1, sheet: 15, system: SYSTEM, seed, dials0: clean(dials), changes: [], taps: [] }, g: newG(),
                  warm: warmOf(dials), now: null };
    const wrapped = (rec) => {
      run.look = { t: m.t, rec, rating: rec.rating };
      countLook(run, rec);
      if (user) user(run);
    };
    run.bot = S.makeBot(m, spec(dials, wrapped), 1);
    run.bot.open = dials.open;
    run.bot.shield = dials.shield;
    apply(run);
    return run;
  }
  function bot(m, dials) {                                  // the Rival of these dials on side 1 of a live match somebody else ticks (the game)
    const d = clean(dials);
    if (!m || typeof m !== 'object' || m.system !== SYSTEM || !m.R) throw new Error('rival-brain.js: bot needs a live match of the system ' + SYSTEM + ' (TWC.slots.create({ system: \'' + SYSTEM + '\', seed }))');
    const b = slots().makeBot(m, spec(d), 1), think = b.think;
    b.open = d.open;
    b.shield = d.shield;
    b.warm = warmOf(d);
    const warmUp = () => { b.now = applyNow(b, b.warm, m); };   // from m.t, before the bot reads its params: its think reads p and reactNow on every tick
    b.think = (view) => { warmUp(); think(view); };         // makeBot's tick looks me.think up when it runs, so tick goes through this too
    warmUp();
    return b;
  }
  function sample(run, action) {                            // the agreement sample: your play against the Rival's top card on your hand
    const m = run.m, G = run.g, { v, P } = shieldRule(slots().sideView(m, 0), 0, run.bot.p, run.bot.shield);   // your side under the same shield rule
    const r = rate(v, 0, P, m.R), top = r.top >= 0 ? r.options[r.top].card : null;
    const played = typeof action.card === 'string' ? action.card : null;
    G.yourPlays += 1;
    if (played !== null && played === top) { G.agreed += 1; return; }
    if (G.disagreements.length >= MAX_DISAGREE) return;
    const nets = {};
    for (const x of r.options) nets[x.card] = z(x.net);
    G.disagreements.push({ t: m.t, played, top, nets });
  }
  function tap(run, action) {
    const m = run.m;
    if (m.over) return false;
    if (run.pub === null) run.pub = slots().publicView(m);
    if (action && typeof action === 'object' && action.type === 'play') sample(run, action);
    run.log.taps.push({ tick: m.tick, a: plain(action) });
    const ok = slots().input(m, 0, action) === true;
    if (ok && action && typeof action === 'object' && action.type === 'play' && run.g.firstPlay[0] === null) run.g.firstPlay[0] = m.t;
    return ok;
  }
  function setDials(run, dials) {
    const m = run.m, p = run.bot.p;
    run.dials = clean(dials);
    const P = params(run.dials);
    for (const c of cards()) { const k = 'b_' + c; if (!(k in P)) delete p[k]; }   // a card dial back to an absent 0
    Object.assign(p, P);
    run.warm = warmOf(run.dials);
    run.bot.open = run.dials.open;
    run.bot.shield = run.dials.shield;
    apply(run);                                            // the warm-up's five numbers for now, and the bot's reactNow
    run.log.changes.push({ tick: m.tick, dials: run.dials });
  }
  function tick(run) {
    const m = run.m, S = slots();
    if (m.over) return;
    apply(run);                                             // the warm-up first, before the bot thinks
    const pub = run.pub || S.publicView(m);
    run.pub = null;
    run.bot.think(S.sideView(m, 1, pub));
    S.step(m);
    const cap = m.R.energy.cap;
    for (let i = 0; i < 2; i++) if (m.sides[i].energy >= cap - 1e-9) run.g.fullBar[i] += 1;   // ticks at a full bar
  }
  function byTick(list) {
    const map = new Map();
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || typeof x !== 'object' || typeof x.tick !== 'number') continue;
      if (!map.has(x.tick)) map.set(x.tick, []);
      map.get(x.tick).push(x);
    }
    return map;
  }
  function replay(log) {
    const Lg = log && typeof log === 'object' ? log : {}, run = start({ seed: Lg.seed, dials: Lg.dials0 }), m = run.m;
    const changes = byTick(Lg.changes), taps = byTick(Lg.taps);
    // the last tick the log covers: the tick its run stood at (logOf's gauges.time); a bare log runs through its last recorded tick
    let end;
    const tm = Lg.gauges && typeof Lg.gauges === 'object' ? num(Lg.gauges.time) : null;
    if (tm !== null) end = Math.round(tm / m.R.dt);
    else { end = -1; for (const k of changes.keys()) end = Math.max(end, k); for (const k of taps.keys()) end = Math.max(end, k); end += 1; }
    for (;;) {
      if (m.over) break;
      for (const c of changes.get(m.tick) || []) setDials(run, c.dials);
      for (const t of taps.get(m.tick) || []) tap(run, t.a);
      if (m.tick >= end) break;
      tick(run);
    }
    return run;
  }

  /* ------------------------------------------------------------------ THE GAUGES */
  function gauges(run) {
    const m = run.m, G = run.g, dt = m.R.dt;
    const side = (i) => {
      let plays = 0, rerolls = 0, locks = 0;
      for (const e of m.events) {
        if (e.side !== i) continue;
        if (e.type === 'cardPlayed') plays += 1;
        else if (e.type === 'reroll') rerolls += 1;
        else if (e.type === 'lock' && e.slot >= 0) locks += 1;
      }
      return { plays, perMinute: m.t >= 1 ? (plays * 60) / m.t : 0, byCard: { ...m.sides[i].played }, rerolls, locks,
               fullBar: +(G.fullBar[i] * dt).toFixed(4), raids: m.stats.raids[i], hp: z(m.sides[i].hp), firstPlay: G.firstPlay[i] };
    };
    const you = side(0), rival = side(1);
    Object.assign(rival, { looks: G.looks, topPlays: G.topPlays, wrongPicks: G.wrongPicks, fumbles: run.bot.missed,
                           topShare: G.sent ? G.topPlays / G.sent : null });
    Object.assign(you, { agreed: G.agreed, yourPlays: G.yourPlays, agreeShare: G.yourPlays ? G.agreed / G.yourPlays : null });
    return { you, rival, time: m.t, margin: z(Math.abs(you.hp - rival.hp)) };
  }
  function logOf(run) {
    const m = run.m, L = run.log;
    return { v: L.v, sheet: L.sheet, system: L.system, seed: L.seed, dials0: L.dials0, changes: L.changes.slice(), taps: L.taps.slice(),
             result: m.over ? { winner: m.over.winner, how: m.over.how, t: m.over.t, hp: [z(m.sides[0].hp), z(m.sides[1].hp)] } : null,
             gauges: gauges(run), disagreements: run.g.disagreements.slice() };
  }

  /* ------------------------------------------------------------------ FAST (the lab's first-timer bot against these dials, through the brain) */
  function fast(dials, seed) {
    const S = slots(), run = start({ seed: wholeSeed(seed), dials }), m = run.m, you = S.makeBot(m, 'human', 0);
    while (!m.over) {                                       // runMatch's order: one public view, side 0 thinks on it, then the Rival's tick
      const pub = S.publicView(m);
      you.think(S.sideView(m, 0, pub));
      run.pub = pub;
      tick(run);
    }
    const o = m.over || null, w = o ? o.winner : null;
    return { won: w === 0 ? true : w === 1 ? false : null, how: o ? o.how : null, time: o ? o.t : m.t, hp: [z(m.sides[0].hp), z(m.sides[1].hp)] };
  }

  /* ------------------------------------------------------------------ THE SETTINGS TEXT */
  function findLevel(levels, id) {
    if (Array.isArray(levels)) return levels.find((x) => x && typeof x === 'object' && x.id === id) || null;
    if (levels && typeof levels === 'object' && levels[id] && typeof levels[id] === 'object') return levels[id];
    return null;
  }
  function levelOut(L, src) {
    if (!src) return { id: L.id, name: L.name, skill: L.skill, dials: levelDials(L.id) };   // a level not given: its own defaults
    const skill = skillOf(src && src.skill, L.skill);
    return { id: L.id, name: L.name, skill, dials: clean(src && src.dials && typeof src.dials === 'object' ? src.dials : fromSkill(skill)) };
  }
  function settingsText(levels) {
    const out = LEVELS.map((L) => levelOut(L, findLevel(levels, L.id)));
    return JSON.stringify({ v: 1, sheet: 15, system: SYSTEM, levels: out }, null, 1);
  }
  function settingsFrom(text) {
    if (typeof text !== 'string') return null;
    let o;
    try { o = JSON.parse(text); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || o.v !== 1 || o.sheet !== 15 || !Array.isArray(o.levels)) return null;
    const out = [];
    for (const L of LEVELS) {
      const src = findLevel(o.levels, L.id);
      if (!src) return null;
      out.push(levelOut(L, src));
    }
    return out;
  }

  TWC.rivalBrain = {
    SYSTEM, rules, base, DIALS, WARM,
    get CARDS() { return cards(); },
    LEVELS, FIGHTS, fromSkill, clean, gameDials, levelDials, fightDials, params, now, spec, rate, why,
    start, bot, tap, setDials, tick, replay, gauges, logOf, fast, settingsText, settingsFrom,
  };
})(globalThis);
