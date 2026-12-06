/* Tower Wars concept sheet 9, second round: version A, "Stop and press" (plan .plans/ltw-slots-sheet-9-guided-match-three-ways.md,
   step 4). A classic script on the one global TWC. It loads after learn-core.js and learn-story.js and registers TWC.learnModes.press;
   nothing else runs at load. No DOM, no Math.random, no Date, no timers.

   What it is: the finished one-match story (TWC.learn.story(), unchanged) with stops. beats('stop') gives an ACTION beat for each press
   idea (the match is held until its one lit card is tapped) and a CONTINUE beat for each watch idea (held, "Tap to continue"). The dock
   is locked between beats (cfg.locked), so the match runs by itself for at least 3 match seconds after every tap and the player sees
   what it did. One thing is overridden (round 2, see OVERRIDE below): the 'raid' beat's words ("Raid! Your zone: their tower hits your
   gate.") and its point (the lane's middle band, so the bubble stays clear of the RAID! banner and the "Your gate under fire!" tag).
   The other five beats, the triggers, deck, Rival and name are the story's own. This file adds the id and title, the result buttons ("Play again", "Cards"), autoWait 1.4 (the default, written out) and the side text.

   Layout of this file: the tuning (AUTO_WAIT, AFTER, buttons) -> the cfg and runnable -> tips() -> play() -> marks() -> the mode and
   its side text.

   ===== TWC.learnModes.press = { id, name, runnable, text, tips, play, marks, config } (the version contract) =====
     id 'press', name 'Stop and press'. runnable: the director over the story (runnable.cfg is the cfg).
     tips(R?) -> [{ id, kind: 'press' | 'watch', say, sub, words }]   the six, in story order (TWC.learn.IDEAS and tipText; R the rules in
                  force, default Round four's).
     play(opts?) -> { won, how, endMt, beats, misses, st }   TWC.learn.playWith on the cfg; opts.autoWait (seconds) or opts.waits
                  ([seconds], cycled per waiting beat). beats: [{ id, round: 1, kind, t0, t1, mt0, mt1, shownT, heldT, how, ... }] (the
                  director's log with round 1 added). misses and st are extra (taps that did not end their beat; the director state).
     config(over?) -> cfg   a fresh director cfg equal to the page's (its own beats array, the raid override included). over.id, over.title,
                  over.buttons, over.onButton and over.onEnd replace the page's when given; anything else in over is ignored. The game builds
                  its guided match with L.director(config({ ... })); the page's own cfg is config().
     marks(opts?) -> [{ id, t, label, kind, tip, expect }]   self-play at opts.autoWait (default AUTO_WAIT, 1.4: what the page shows in
                  capture mode; another wait gives marks for that play, not for the page's). In rising time order, for each idea:
                    { id: '<idea>-tip',   kind: 'tip',   tip: '<idea>', expect }   0.6 director seconds after the beat began (the words up);
                                          expect 'card:<card id>' for a press idea, 'continue' for a watch idea
                    { id: '<idea>-after', kind: 'after', tip: '<idea>', expect: null }   AFTER (2.5) director seconds after that beat
                                          ended: the dock is locked, the match runs and shows what the tap did (before the next tip,
                                          which comes at least 3.2 s after the beat ended)
                  then { id: 'result', kind: 'card', tip: null, expect: null } on the settled result card. t is seconds for seek().
     text: { what, tryThis, open }: plain words. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  if (!TWC.learnModes || typeof TWC.learnModes !== 'object') TWC.learnModes = {};
  const L = TWC.learn;
  if (!L || typeof L.director !== 'function' || typeof L.story !== 'function') return;   // learn-core.js and learn-story.js must load first

  /* ------------------------------------------------------------------ the tuning */
  const AUTO_WAIT = 1.4;           // self-play: a waiting beat presses itself after this long (the page's capture mode, marks())
  const AFTER = 2.5;               // an 'after' mark: director seconds after its beat ended (less than the story's 3.2 s breather)
  const TIP_LEAD = 0.6;            // a 'tip' mark: director seconds after its beat began (the words are fully up by 0.2)
  const BUTTONS = [{ id: 'again', label: 'Play again' }, { id: 'cards', label: 'Cards' }];

  /* ------------------------------------------------------------------ the cfg and the runnable */
  const S = L.story();
  // Round 2 override of the story's 'raid' beat (learn-story.js stays frozen): no tip ever named a raid, so the words now do ("Raid!"),
  // and the beat points at the lane's middle band, which holds the game's red RAID! banner (centre y 225, or 315 when the line is high;
  // 105 to 255 wide, 56 tall) and the "Your gate under fire!" tag (262 to 354, 342 to 378). The coach keeps the bubble out of a point's
  // ring, so the bubble goes to a row above it (y 124) and covers neither. The ring and the hand sit on that band, not on the gate.
  const OVERRIDE = { raid: { say: 'Raid! Your zone: their tower hits your gate.', point: () => ({ x: 96, y: 188, w: 262, h: 196 }) } };
  const ideaOf = (I) => (OVERRIDE[I.id] ? Object.assign({}, I, { say: OVERRIDE[I.id].say }) : I);
  // config(over?) -> a fresh cfg each call (its own beats array, the raid override included). over.id, over.title, over.buttons,
  // over.onButton and over.onEnd replace the page's when given; anything else in over is ignored. The page's own cfg is config().
  function config(over) {
    const o = over && typeof over === 'object' ? over : {};
    const c = {
      id: 'press', title: 'Stop and press', seed: S.seed, mods: S.mods, deck: S.deck, rival: S.rival, name: S.name,
      beats: S.beats('stop').map((b) => (OVERRIDE[b.id] ? Object.assign({}, b, OVERRIDE[b.id]) : b)), locked: true, autoWait: AUTO_WAIT, buttons: BUTTONS.map((b) => ({ id: b.id, label: b.label })),
      onButton(id, result, api) {
        if (id === 'again') api.restart();                       // the same match again (the story's own seed)
        else if (id === 'cards') api.nav('cards');
      },
    };
    if (o.id !== undefined) c.id = o.id;
    if (o.title !== undefined) c.title = o.title;
    if (o.buttons !== undefined) c.buttons = o.buttons;
    if (typeof o.onButton === 'function') c.onButton = o.onButton;
    if (typeof o.onEnd === 'function') c.onEnd = o.onEnd;
    return c;
  }
  const cfg = config();
  const runnable = L.director(cfg);

  /* ------------------------------------------------------------------ tips, play, marks */
  function tips(R) {
    return L.IDEAS.map((I) => {
      const T = L.tipText(ideaOf(I), R);
      return { id: I.id, kind: I.kind, say: T.say, sub: T.sub, words: T.words };
    });
  }

  function play(opts) {
    const P = L.playWith(cfg, opts);
    return {
      won: P.won, how: P.how, endMt: P.endMt, misses: P.misses, st: P.st,
      beats: P.beats.map((b) => Object.assign({ round: 1 }, b)),
    };
  }

  function marks(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const S0 = L.run(runnable, { autoWait: typeof o.autoWait === 'number' ? o.autoWait : AUTO_WAIT });
    const by = Object.fromEntries(S0.beats.map((b) => [b.id, b]));
    const out = [];
    for (const I of L.IDEAS) {
      const b = by[I.id];
      if (!b) continue;                                          // the match ended before this idea (never in the story)
      const press = I.kind === 'press';
      out.push({
        id: I.id + '-tip', t: b.t0 + TIP_LEAD, kind: 'tip', tip: I.id,
        label: (press ? 'Press tip: ' : 'Watch tip: ') + b.label,
        expect: press ? 'card:' + I.card : 'continue',
      });
      if (b.t1 != null) {
        out.push({ id: I.id + '-after', t: b.t1 + AFTER, kind: 'after', tip: I.id, label: 'After the tip: ' + b.label, expect: null });
      }
    }
    if (S0.endT != null) out.push({ id: 'result', t: S0.endT + L.RESULT_SETTLE, kind: 'card', tip: null, label: 'Result card', expect: null });
    return out;
  }

  /* ------------------------------------------------------------------ the mode */
  TWC.learnModes.press = {
    id: 'press',
    name: 'Stop and press',
    runnable,
    tips, play, marks, config,
    text: {
      what: 'A one-minute match that stops at each of six short tips: a press tip waits for the one lit card, a watch tip waits for a tap anywhere. ' +
        'After each tap the match runs for a few seconds so you can see what it did.',
      tryThis: [
        'Read each tip, then tap the lit card or tap anywhere to continue.',
        'Tap a card that is not lit: it shakes and nothing happens.',
        'After a tap, just watch: the match runs by itself for a few seconds before the next tip.',
        'At the end, "Play again" runs the same match and "Cards" opens the card list.',
      ],
      open: [
        'A draft: the six tips and their wording are Claude\'s, and nobody has played it yet.',
        'The deck is stacked so the Brute, the Guard and the Giant come in that order.',
        'The Rival is a script, not a bot: it sends one Brute and waits for you.',
        'It always ends in a win for you, so it shows a good match, not a fair one.',
        'It plays on Round four\'s numbers, so a rules change can break the story.',
      ],
    },
  };
})(globalThis);
