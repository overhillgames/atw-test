/* Tower Wars concept sheet 9, second round: the story the guided-match versions share (plan .plans/ltw-slots-sheet-9-guided-match-
   three-ways.md, step 2). A classic script on the one global TWC. It loads after learn-core.js (and before learn-press.js,
   learn-flow.js and learn-rounds.js); nothing runs at load but these definitions: no match is made, no DOM is touched, no timer is set.
   No Math.random, no Date, no wall clock: the same cfg and the same waits give the same match.

   It adds six keys to TWC.learn and nothing else (no TWC.learnModes entry, no other global):

   ===== TWC.learn.IDEAS: the six ideas, frozen, in story order =====
     [{ id, kind: 'press' | 'watch', card: <card id> | null, say, sub, point }]
       'send'   press 'brute'     "Tap the Brute. It costs 2 energy."               point { card: 'brute' }
       'line'   watch             "Your fighters push the line toward their gate."  point 'line'
       'tower'  watch             "In their zone, your tower hits their gate."      point 'gate1'
       'raid'   watch             "In your zone, their tower hits your gate."       point 'gate0'
       'defend' press 'garrison'  "Tap Guard. Guards fight off the raid."           point { card: 'garrison' }
       'finish' press 'giant'     "Tap the Giant. Break their gate to win."         point { card: 'giant' }
     say and sub are a string or a function (R, ctx) -> string, the director's own shape (ctx may be null: names then come from
     sheet 7's kit.cardName, so 'garrison' reads "Guard"; the 2 is R.cards.brute.cost). sub is '' on all six: the whole tip is the
     bubble's sentence. point is a director point (THE BEATS in learn-core.js). Each tip is at most eight words, fits the coach bubble,
     has no em or en dash and no number that is not in the rules (tools/check-story.mjs proves it).

   ===== TWC.learn.QUIZ: the five questions, frozen =====
     [{ id, q, must: [string] }]   ids 'win', 'energy', 'raid', 'tower', 'guard'; must = every point a right answer holds (the plan's
     "must contain" cell, one string per point that has to be there).

   ===== TWC.learn.words(text) -> number =====
     A word is a run of characters between spaces that holds a letter or a digit ("2" is a word, a lone "." is not).

   ===== TWC.learn.tipText(idea, R?, ctx?) -> { say, sub, words } =====
     idea: an IDEAS entry or its id. R: the rules in force (default TWC.learn.rulesOf()). say and sub resolved and trimmed; words
     counts both together.

   ===== TWC.learn.story(opts?) -> { seed, mods, deck, rival, name, beats(style), notes } =====
     Everything a director cfg needs for the one-match story (opts is reserved; nothing in it is read today). A fresh object (and fresh
     copies of mods and deck) on every call.
       seed     1.
       mods     {}: Round four's own numbers, energy and both gates included (no lever on them was needed).
       deck     [['brute', 'garrison', 'giant'], ['brute', 'gshield', 'upgrade']]: your start hand, then the hand dealt after your
                third play (the Giant). The second hand matters only as the Rival's re-roll (see rival): both sides share the stacked
                weights, so a Re-roll by the Rival while the deck runs deals it those three cards.
       rival    the Rival script, a function (m, ctx) for cfg.rival. It reads the beats, not the clock:
                1. once the 'tower' tip is done: its Brute (its start hand is a shuffle of yours);
                2. once the 'raid' tip is done, while the 'defend' press has not been made and the line is out of your zone (the first
                   raid is over): a Re-roll and a second Brute, so the Guard tip comes during a raid. In the stop style the Guard is
                   pressed during the first raid, so this never happens there; in the flowing style the first raid is over before the
                   Guard tip can come (3.5 s of words plus 3 s of breather), so it always does.
                It never plays its Guard or its Giant and never locks.
       name     'Training' (the HUD's Rival name and the result card's).
       beats(style) -> [beat]  a fresh list, the six ideas in order, as director beats (id = the idea id, label below):
                'stop': an action beat ({ allow: { type: 'play', card } }) for each press idea and a continue beat for each watch idea.
                'flow': a flowing beat ({ allow, flow: true }: cue 1.5, freeze 6) for each press idea and a hold beat (HOLD 3.5 s) for
                        each watch idea; the 'line' hold also ends (until) once the line is in their zone and it has been up
                        LINE_MIN s, so the 'tower' tip still finds the line there.
                Any other style throws. Both carry the same triggers:
                  every beat after the first waits GAP (3.2; the flowing style's Guard tip waits GAP_FLOW_DEFEND, 5) director seconds after the one before ended (always at least 3.0 match
                  seconds of play between them; the match runs between beats);
                  'line'   when the line has moved toward their gate (m.line > start + LINE_MOVED);
                  'tower'  when the line is in their zone (ctx.zone === 1);
                  'raid'   when the line is in your zone (ctx.zone === 0);
                  'defend' when the line is in your zone (a raid is on);
                  'finish' when the line is out of your zone (the raid is beaten back).
                  A press beat also waits until its card can be paid (the director's own rule).
                Nothing else (cfg.locked, autoWait, buttons, onButton, id, title) is set: that is the version file's.
       notes    [string]: plain-language notes on the liberties the story takes with a real match (for a version's text.open).

   ===== TWC.learn.playWith(cfg, opts?) -> { won, how, endMt, beats, st, misses } =====
     Plays a director cfg (or a director runnable: its cfg is used) in memory as a person would: TWC.learn.run(cfg with auto false,
     { auto: false, onFrame }), with TWC.capture held false for the run (self-play never presses; it is put back after). After every
     frame, while a waiting beat (continue, action or flowing) is up and its wait is over, it taps TWC.learn.tapPoint(st) (onPointer
     'down' then 'up'); a hold beat needs no tap. The wait of each waiting beat, in seconds after it began (director time):
       opts.waits    [seconds], cycled, one per waiting beat in the order they come (0.3, 8, 0.3, 8, ... for a mixed player);
       opts.autoWait seconds, the same for every waiting beat (default TWC.learn.AUTO_WAIT, 1.4); used when waits is missing.
     opts.cap (director seconds, default 240), opts.dt (1/60) and opts.onFrame(st, r) (called after the tap) pass through.
     A tap lands after a frame, as a person's does, so a match played here can differ from self-play at the same wait by a frame.
       won     true when side 0 won.   how: m.over.how ('gate', 'time', 'draw') or null.   endMt: m.over.t or null.
       beats   pass 0's beat log: [{ id, index, label, kind, pass, t0, mt0, t1, mt1, how, shownT, heldT }] (learn-core.js).
       st      the director state at the stop.   misses: taps that did not end their beat (0 in a clean play).
     A version file builds its cfg from story() and calls this from its own play(opts):
       const S = TWC.learn.story();
       const cfg = { id, title, seed: S.seed, mods: S.mods, deck: S.deck, rival: S.rival, name: S.name, beats: S.beats('stop'),
                     locked: true, buttons, onButton };
       play(opts) { return TWC.learn.playWith(cfg, opts); }

   The story, in match seconds at a wait of 1.4 (tools/check-story.mjs prints every style and wait): stop: the Brute at 0:00, the line
   at about 0:10, their zone at about 0:13 (their gate loses about 10 HP), their Brute walks out, the raid on you at about 0:25, Guard
   at about 0:28 (the raid ends within a second), Giant at about 0:31, their gate breaks at about 0:55. The stop style holds the match
   at every tip, so every wait gives this same match. flow: the same order, later, because the match runs while you wait: the line at
   about 0:11, their zone 0:17, the raid 0:32, a second Brute walks out once the first raid is over, the Guard during that second raid
   at about 0:50, the Giant 0:54, the end at about 1:20 (guards push 1.5, 2026-12-09). Your gate never drops under 42 HP at any tested wait. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const L = TWC.learn;
  if (!L || typeof L.director !== 'function') return;          // learn-core.js must load first

  /* ------------------------------------------------------------------ the tuning (the story's levers) */
  const SEED = 1;
  const MODS = {};                                              // Round four as it is: energy start 4, +1 every 1.5 s, both gates 75
  const DECK = [['brute', 'garrison', 'giant'], ['brute', 'gshield', 'upgrade']];
  const NAME = 'Training';
  const GAP = 3.2;                 // director seconds between one beat's end and the next beat's trigger (the breather; >= 3.0 match s)
  const HOLD = 3.5;                // the flowing style's watch tips: seconds the words sit while the match runs
  const GAP_FLOW_DEFEND = 5;       // the flowing style's Guard tip waits this long (not GAP): with guards pushing 1.5 the first raid lasts longer, and at GAP the tip came as it ended (2026-12-09)
  const LINE_MIN = 2.5;            // the flowing 'line' tip ends early (once the line is in their zone) only after this long
  const LINE_MOVED = 1;            // lanes the line must have moved toward their gate before the 'line' tip

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function isFn(f) { return typeof f === 'function'; }
  function kit() { return TWC.slotsView && TWC.slotsView.kit; }
  function nameOf(id, ctx) {
    if (ctx && isFn(ctx.name)) return ctx.name(id);
    const K = kit();
    return K && isFn(K.cardName) ? K.cardName(id) : String(id);
  }
  function fmt(n, ctx) {
    if (ctx && isFn(ctx.fmt)) return ctx.fmt(n);
    const K = kit();
    return K && isFn(K.fmtN) ? K.fmtN(n) : String(Math.round(num(n, 0) * 10) / 10);
  }
  function freezeIdea(o) { return Object.freeze(Object.assign({}, o, { point: o.point && typeof o.point === 'object' ? Object.freeze(Object.assign({}, o.point)) : o.point })); }

  /* ------------------------------------------------------------------ the six ideas and the five questions */
  const IDEAS = Object.freeze([
    { id: 'send', kind: 'press', card: 'brute', point: { card: 'brute' }, sub: '',
      say: (R, c) => 'Tap the ' + nameOf('brute', c) + '. It costs ' + fmt(R.cards.brute.cost, c) + ' energy.' },
    { id: 'line', kind: 'watch', card: null, point: 'line', sub: '', say: 'Your fighters push the line toward their gate.' },
    { id: 'tower', kind: 'watch', card: null, point: 'gate1', sub: '', say: 'In their zone, your tower hits their gate.' },
    { id: 'raid', kind: 'watch', card: null, point: 'gate0', sub: '', say: 'In your zone, their tower hits your gate.' },
    { id: 'defend', kind: 'press', card: 'garrison', point: { card: 'garrison' }, sub: '',
      say: (R, c) => 'Tap ' + nameOf('garrison', c) + '. Guards fight off the raid.' },
    { id: 'finish', kind: 'press', card: 'giant', point: { card: 'giant' }, sub: '',
      say: (R, c) => 'Tap the ' + nameOf('giant', c) + '. Break their gate to win.' },
  ].map(freezeIdea));
  const LABEL = { send: 'Send a Brute', line: 'The line', tower: 'Their zone', raid: 'A raid on you', defend: 'Guard', finish: 'Giant' };

  const QUIZ = Object.freeze([
    { id: 'win', q: 'How do you win?', must: ['you break (destroy) the other side\'s gate'] },
    { id: 'energy', q: 'What is energy for?', must: ['it pays for cards (cards cost energy)'] },
    { id: 'raid', q: 'What is a raid?', must: ['the line is in your zone (pushed to your side)', 'their tower is hitting your gate'] },
    { id: 'tower', q: 'What does your tower do?', must: ['it hits (fires on) their gate', 'that happens when the line is in their zone'] },
    { id: 'guard', q: 'What does the Guard card do?', must: ['it adds guards (defenders) who fight off a raid, or protects your gate from a raid'] },
  ].map((o) => Object.freeze(Object.assign({}, o, { must: Object.freeze(o.must.slice()) }))));

  function words(text) { return String(text == null ? '' : text).split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length; }
  function ideaOf(idea) { return typeof idea === 'string' ? IDEAS.find((I) => I.id === idea) || null : idea; }
  function tipText(idea, R, ctx) {
    const I = ideaOf(idea);
    if (!I) throw new Error('learn-story.js: tipText: unknown idea ' + String(idea));
    R = R && R.cards ? R : L.rulesOf();
    const res = (v) => { const s = isFn(v) ? v(R, ctx || null) : v; return typeof s === 'string' ? s.trim() : ''; };
    const say = res(I.say), sub = res(I.sub);
    return { say, sub, words: words(say) + words(sub) };
  }

  /* ------------------------------------------------------------------ the triggers */
  const WHEN = {
    line: (c) => c.line > c.R.line.start + LINE_MOVED,
    tower: (c) => c.zone === 1,
    raid: (c) => c.zone === 0,
    defend: (c) => c.zone === 0,
    finish: (c) => c.zone !== 0,
  };
  // the flowing style's 'line' words also go once the line is in their zone (after LINE_MIN s), so the 'tower' tip still finds it there
  const UNTIL = { line: (c) => c.zone === 1 && !!c.beat && c.beat.active && c.t - c.beat.t0 >= LINE_MIN - 1e-9 };

  /* ------------------------------------------------------------------ the Rival: a script driven by the beats */
  function rival(m, ctx) {
    if (ctx.warm) return;
    const brutes = ctx.played('brute', 1);
    if (brutes === 0) {                                          // 1. after the 'tower' tip: its Brute
      if (ctx.done('tower')) ctx.input(1, { type: 'play', card: 'brute' });
      return;
    }
    // 2. the first raid is over and the Guard has not been pressed: a Re-roll (your second hand's cards) and a second Brute
    if (brutes === 1 && ctx.done('raid') && !ctx.done('defend') && ctx.zone !== 0) {
      const dk = ctx.dock(1);
      if ((dk.options || []).some((o) => o.card === 'brute' && o.playable)) ctx.input(1, { type: 'play', card: 'brute' });
      else if ((dk.slots || []).indexOf('brute') < 0 && dk.canReroll && dk.energy >= dk.rerollCost + m.R.cards.brute.cost - 1e-9) ctx.input(1, { type: 'reroll' });
    }
  }

  /* ------------------------------------------------------------------ the beats */
  function beats(style) {
    if (style !== 'stop' && style !== 'flow') throw new Error('learn-story.js: beats(style): style is \'stop\' or \'flow\', not ' + String(style));
    const flow = style === 'flow';
    return IDEAS.map((I, i) => {
      const b = { id: I.id, label: LABEL[I.id], say: I.say, point: I.point && typeof I.point === 'object' ? Object.assign({}, I.point) : I.point };
      if (I.sub) b.sub = I.sub;
      if (i > 0) b.delay = flow && I.id === 'defend' ? GAP_FLOW_DEFEND : GAP;
      if (WHEN[I.id]) b.when = WHEN[I.id];
      if (I.kind === 'press') {
        b.allow = { type: 'play', card: I.card };
        if (flow) b.flow = true;
      } else if (flow) {
        b.hold = HOLD;
        if (UNTIL[I.id]) b.until = UNTIL[I.id];
      } else b.allow = 'continue';
      return b;
    });
  }

  const NOTES = [
    'One match, the same every time: Round four\'s own cards, costs, energy and gates.',
    'The deck is stacked: you are dealt the Brute, the Guard and the Giant.',
    'The Rival follows a script and waits for you: it sends a Brute after the tip about their zone, and nothing else.',
    'When a raid is over before the Guard tip, the Rival re-rolls for a second Brute so the Guard tip comes during a raid.',
    'Tuned to today\'s Round four numbers: a rules change can break the story.',
  ];
  function story(opts) {
    return {
      seed: SEED, mods: JSON.parse(JSON.stringify(MODS)), deck: DECK.map((h) => h.slice()), rival, name: NAME, beats,
      notes: NOTES.slice(),
    };
  }

  /* ------------------------------------------------------------------ playing in memory as a person */
  function playWith(cfgIn, opts) {
    opts = opts && typeof opts === 'object' ? opts : {};
    const base = cfgIn && cfgIn.learn === true && cfgIn.cfg ? cfgIn.cfg : cfgIn;
    const cfg = Object.assign({}, base || {}, { auto: false });
    const waits = Array.isArray(opts.waits) && opts.waits.length ? opts.waits.map((w) => Math.max(0, num(w, L.AUTO_WAIT))) : [Math.max(0, num(opts.autoWait, L.AUTO_WAIT))];
    let k = 0, key = null, due = 0, tapped = null, misses = 0;
    const hadCap = TWC.capture;
    if (hadCap === true) TWC.capture = false;
    let S;
    try {
      S = L.run(cfg, {
        auto: false, cap: opts.cap, dt: opts.dt,
        onFrame(st, r) {
          const c = st.cur;
          if (tapped && (!c || c !== tapped)) tapped = null;
          if (c && !st.m.over && c.kind !== 'hold') {
            const kk = st.pass + ':' + c.index;
            if (kk !== key) { key = kk; due = waits[k % waits.length]; k += 1; }
            if (st.t - c.t0 >= due - 1e-9) {
              if (tapped === c) misses += 1;                    // the last tap did not end it
              const p = L.tapPoint(st);
              if (p) { tapped = c; r.onPointer(st, 'down', p.x, p.y); r.onPointer(st, 'up', p.x, p.y); }
            }
          }
          if (isFn(opts.onFrame)) opts.onFrame(st, r);
        },
      });
    } finally { if (hadCap === true) TWC.capture = hadCap; }
    const o = S.over;
    return { won: !!o && o.winner === 0, how: o ? o.how : null, endMt: o ? o.t : null, beats: S.beats, st: S.st, misses };
  }

  Object.assign(L, { IDEAS, QUIZ, words, tipText, story, playWith });
})(globalThis);
