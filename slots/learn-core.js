/* Tower Wars concept sheet 9, "learning to play": the shared engine, TWC.learn (plan .plans/ltw-slots-sheet-9-learning-to-play.md,
   step 1; flowing press beats, cfg.autoWait and the beat log's shownT / heldT: plan .plans/ltw-slots-sheet-9-guided-match-three-
   ways.md, step 1). A classic script on the one global TWC. It loads after sheet 7's engine.js, rules-slots.js, slots-sfx.js, slots-view.js,
   slots-dock.js, pack-page.js and slots-packs.js (all read only, never changed) and before learn-lesson.js, learn-book.js,
   learn-guided.js and site.js. Nothing runs at load: no match is made, no DOM is touched, no timer is set. No Math.random, no Date,
   no wall clock anywhere: same seed and the same taps at the same director times give the same match.

   It adds exactly two keys to TWC: TWC.learn (below) and TWC.learnModes (an empty object the three mode files fill; see THE MODE
   CONTRACT). It never writes TWC.slotsDock.HINTS (the old hint bubbles stay off) and leaves TWC.host and TWC.capture as it found
   them.

   ===== TWC.learn =====
     SYSTEM        'round4': the rules every tab plays (Round four, sheet 7's default tab).
     TRIAL         { rally: 'Push harder', giant: 'King', overclock: 'Double energy', spark: 'Lightning' }: the trial card names,
                   shown only in the card book beside the names on the card faces. TRIAL_BY says whose each is (Rally and Giant are
                   Baz's, Overclock and Spark are Claude's picks).
     names         'current' (default) or 'trial': which name the card book shows first. The page's "Names" button sets it.
     trials        true (default). Exactly false: nameOf gives { main: <face name>, alt: null, trial: null } whatever names is (the game hides the trial names).
     backdrop      null (default). A function backdrop(ctx, th, t, layout) set by the game paints the Cards list's whole screen in place of
                   its flat fill (learn-cards.js says how it is called); this file only holds the field.
     nameOf(id, names?) -> { main, alt, trial }   the card book's two name lines for a card. names defaults to TWC.learn.names.
                   'current': main is the face name (kit.cardName), alt 'try: <trial>' (null for a card with no trial name).
                   'trial': main is the trial name (the face name when it has none), alt 'now: <face name>' (or null).
     BOOK          the twelve card ids in book order; GROUPS ['Army', 'Boosts', 'Defence'].
     cards(R?) -> [{ id, name, trial, group, cost, rarity, does, when }]   the twelve cards in book order: Army (brute, giant,
                   chargers), Boosts (rally, march, overclock, upgrade, spark, bombard), Defence (garrison "Guard", gshield "Gate shield",
                   barricade). R: a match's rules (m.R); default the Round four rules (rulesOf()). name is the face name, trial the
                   trial name or null, group one of GROUPS, cost and rarity from R.cards[id]. does and when are one or two short
                   plain sentences each, at most 115 characters, every number read from R.
     rulesOf(system?) -> R   a fresh copy of a system's rules (default SYSTEM), made on call.
     ruleNumbers(R) -> number[]  every finite number anywhere in R, sorted, no repeats.
     strayNumbers(text, R) -> number[]  the numbers written in text (digits, "3.5", "+6", "x2") that are NOT in ruleNumbers(R).
     AUTO_WAIT     1.4: director seconds a waiting beat waits before it presses itself in self-play (cfg.autoWait's default).
     AUTO_WAIT_MIN 0.3: the least cfg.autoWait may be (above the continue beat's 0.25 s tap guard, so a self-play press always lands).
     FLOW_CUE, FLOW_FREEZE   1.5 and 6: a flowing beat's default cue and freeze (THE BEATS, flow).
     RESULT_SETTLE 2.6: seconds from the match's end until the result card has settled (its buttons count from 2.4).
     director(cfg) -> runnable    see THE DIRECTOR. Validates cfg at once (throws on a bad beat or deck), makes nothing until create.
     run(cfgOrRunnable, opts?) -> summary   see PLAYING IN MEMORY.
     tapPoint(st) -> { x, y } | null   where a tap presses the waiting beat now: the allowed dock control's touch point for an action
                   or a flowing beat (before, at and after its cue and freeze alike), the "Tap to continue" pill for a continue beat; null
                   when no beat waits (a hold beat, none) or the match is over.
     coach         { layout(st), draw(ctx, st, th), fit, estW, pointRect(st, point), BUBBLE }: see THE COACH OVERLAY.
     fit(ctx, th, text, maxW, o?) -> { lines, size, w, fits }   see TEXT FIT (the same function as coach.fit).
     estW(text, px) -> number      the deterministic width estimate the coach lays its text out with (coach.estW).
     nav(id) -> boolean   asks the page to show another tab ('book', 'lesson', 'guided'): calls TWC.learn.onNav(id) when it is a
                   function (a throw is swallowed) and returns true; with no handler it does nothing and returns false.
     onNav         null, or the page's handler fn(id) (site.js sets it to its go).
     open          null, or { card: '<id>' }: set before the book's create to open the book on that card's page.

   ===== THE MODE CONTRACT (what learn-lesson.js, learn-book.js and learn-guided.js register) =====
     TWC.learnModes[id] = { id, name, runnable, marks(opts) -> [{ id, t, label }], text: { what, tryThis: [string], open: [string] } }
     ids 'book' "Card book", 'lesson' "Lesson", 'guided' "Guided first match". runnable is what TWC.mount takes ({ id, title, length: 0,
     create(seed), step(st, dt), draw(ctx, st, th), onPointer(st, type, x, y) }). marks() plays itself in memory (TWC.learn.run) and
     returns moments worth a still: t is seconds for seek().

   ===== THE DIRECTOR: TWC.learn.director(cfg) -> runnable =====
   A driver for the match screen's driven mode (slots-view.js, "The driven mode"). It wraps the Round four mode's own runnable
   (TWC.slotsModes[cfg.system].runnable, looked up at create): create, step, draw and onPointer call the wrapped runnable's and add the
   director's state and the coach overlay. The match is the director's: it creates it, steps it in whole rules ticks, holds it still
   while a beat waits, decides which of your taps reach it, plays the Rival and stacks the deck.

   cfg (every field optional unless said):
     id, title     the runnable's id ('learn') and title ('Learning to play').
     system        'round4' (TWC.learn.SYSTEM). The match is TWC.slots.create({ system, seed, mods }).
     seed          a finite number: the match seed, always (create's argument is then ignored). Else create(seed) uses its argument
                   (rounded, at least 1; TWC.mount passes its own seed, 1 by default).
     mods          passed to TWC.slots.create (mods.R is merged over the rules, mods.gateHp is [yours, theirs], ...). Copied at create.
     rival         a Rival style id (any TWC.slots.makeBot spec, e.g. 'armyOnly', 'mix', 'nothing'): side 1 is
                   TWC.slots.makeBot(m, rival, 1), thinking every tick on publicView as it stood before the tick's taps, as the
                   session does. Or a function rival(m, ctx) called every tick before the step (warm-up included): a script that
                   sends side 1's inputs with ctx.input(1, action) (or TWC.slots.input(m, 1, action)). Missing or null: the Rival
                   never acts (its free grunts still walk).
     name          TWC.host.name: shown for the Rival in the HUD and on the result card. Default: the style's own name when rival is
                   a style id, else 'Training'.
     script        a function script(m, ctx) called every tick after the Rival and before the step (warm-up included), for scripted
                   plays of either side. Side 0's inputs MUST go through ctx.input(0, action) (the stacked deck is prepared there).
     deck          [[c, c, c], ...]: your hands in order, by slot (the start deal first). Each hand is three different card ids of
                   the system's pool. The first hand's deal weights go in through mods.R at create; after each deal to you, and
                   again right before every input of yours, the weights of the next listed hand are set on the match's own rules
                   copy (m.R.cards[c].weight, and cards.gshield.byHp.w for the Gate shield), solved from your deal stream so the
                   deal comes out exactly as listed, slot by slot. A slot locked when the deal comes keeps its card: list that card
                   in its slot. After the last listed hand is dealt the rules' own weights are put back. The Rival draws with the
                   same weights (both sides share m.R), so it holds a shuffle of your first hand; a Rival that re-rolls or plays out
                   its hand while the deck runs is dealt from your hands too. st.deck records every listed hand as dealt.
     beats         an ordered list of beats (THE BEATS below). Default [].
     locked        true: between beats (and during a hold beat, unless the beat says otherwise) the dock refuses every tap (it
                   shakes, "Not now") and is masked. Default false: taps reach the match.
     auto          true: self-play always. Self-play is on when TWC.capture === true at create, or cfg.auto is true.
     autoWait      seconds, a finite number at least AUTO_WAIT_MIN (0.3; anything else throws at director(cfg)); default AUTO_WAIT
                   (1.4): how long every waiting beat (continue, action, flowing) waits before it presses itself in self-play. A person
                   is never affected. TWC.learn.run(cfg, { autoWait }) overrides it.
     autoBot       true: in self-play, side 0 is played by TWC.slots.makeBot(m, 'human', 0) (the lab's first-timer bot) whenever
                   the match runs (it ignores locked; it never thinks while a beat holds the match). Ignored when a person plays.
     loop          true or seconds (true = 3): once every beat is done (or the match is over), wait that long, fade (0.5 s) and play
                   the same seed again from the start (the same events every pass). st.pass counts the passes; st.t keeps counting.
     warm          seconds of match played at create, before the first frame and before any beat, by the Rival and cfg.script, so a
                   scene can open on a busy field. The clock then starts at that time.
     buttons       the result card's buttons, as TWC.host.buttons: [{ id, label }] (one or two) or a function (result) -> list.
                   Default the session's [{ id: 'again', label: 'Play again' }].
     card          false (exactly): the host carries card: false, so the session draws no result card and leaves it to the page. Any
                   other value, or none: the host has no card key and the session draws its own card. Default: not set.
     onButton(id, result, api)   a result button's tap (the card has settled). api = { restart(seed?), nav(id), st }: restart
                   starts a new match on the next step (default seed st.seed; the director's own create, in place); nav is
                   TWC.learn.nav. Without onButton the button 'again' restarts on the same seed and any other does nothing.
     onEnd(result, api)          called once on the frame the match ends (result as TWC.host's onEnd gets it).
     sound         false: the session's view stays silent. It is silent anyway when TWC.capture is true at create.

   THE BEATS (cfg.beats[i]):
     id        a non-empty string, unique in the list (required).
     label     the mark's label (default id).
     delay     seconds (director seconds) after the previous beat ended (the first beat: after the pass began) before the trigger
               is asked. Default 0.
     when(ctx) -> boolean    the trigger. Default: straight after the one before. It is asked at the start of every frame and
               after every rules tick, so a beat that holds the match holds it on the very tick its moment came. An action beat's
               trigger also waits until the action is possible (the card is held and payable, the card is held and not locked,
               the Re-roll is affordable).
     say       the sentence: a string, or a function say(R, ctx) -> string (R = m.R, the rules in force). '' or missing: no bubble.
               At most two lines in the bubble (see TEXT FIT); short plain sentences, numbers from R, card names from
               kit.cardName(id), no em or en dashes.
     sub       an optional short second line: a string or sub(R, ctx) -> string. One line.
     point     what the hand points at (a pulsing ring and the pointing hand): a dock control or a place on the field.
               Strings: 'reroll', 'energy' (your energy row), 'line' (the line marker), 'gate0' / 'gate1' (your / their gate),
               'tower0' / 'tower1', 'posts0' / 'posts1' (the guard posts), 'zone0' / 'zone1' (your / their zone), 'rival' (the
               Rival readout), 'clock', 'dock'. 'line', 'zone0' / 'zone1' and 'posts0' / 'posts1' follow the session's own board
               (the lane's edges and the post rects of st.s.view.board, so a wider lane is pointed at in full, and the bubble keeps
               clear of the same line band); a view with no board there reads TWC.slotsView.layout, today's lane and posts, and
               on today's board the numbers are the same. Objects: { card: id } (that card in your dock), { lock: id } (that card's padlock
               tab), { x, y } (a point) or { x, y, w, h } (a rect, top-left). Or a function point(ctx) -> any of those. Default:
               an action beat points at its control; any other beat at nothing. A point that cannot be found now (a card not
               held) draws no ring and no hand.
     and one of:
     allow: 'continue'   the match is held, the whole dock is masked, the bubble shows "Tap to continue"; any tap anywhere goes
               on (a tap in the first 0.25 s of the beat is ignored, so one tap never passes two beats).
     allow: { type: 'play', card } | { type: 'lock', card } | { type: 'reroll' }   the match is held; only that control works and
               it is lit (a hole in the dock mask with a gold ring); every other tap is refused (the dock shakes it, "Not now").
               The accepted tap goes to the match (TWC.slots.input) and the beat ends.
     allow: { type: ... } with flow: true | { cue, freeze }   a FLOWING press beat (st.cur.kind and the log say 'flow'). cue and
               freeze are director seconds since the beat began, defaults FLOW_CUE 1.5 and FLOW_FREEZE 6 (a missing one takes its
               default), each a finite number >= 0, cue <= freeze. flow on a continue, hold or allow-less beat, a flow that is not true
               or an object, a bad cue or freeze, or cue > freeze throws at director(cfg); flow: false (or missing) is no flow. From
               the beat's start the match keeps running (ticks, the clock, the Rival, the bots); only the allowed control works (any
               other dock tap is refused as in an action beat, why 'beat') and the dock mask with the lit hole and its gold ring
               shows. The pulsing ring on the point, the hand and the bubble show only from cue (they fade in from there as a
               beat's do at its start). From freeze the match is held exactly as an action beat holds it, until the tap. The accepted
               tap goes to the match and ends the beat (how 'tap' or 'auto'). The trigger waits until the action is possible, as an
               action beat's does. With cue = freeze = 0 it plays exactly as the action beat would.
     hold: seconds (and/or until(ctx) -> boolean)   nothing to press: the match runs; the sentence stays for that many director
               seconds, or until until(ctx) is true, whichever comes first (until alone: until it is true).
     locked    (hold beats only) true or false: overrides cfg.locked while this beat runs.
     A beat with none of allow, hold or until is a continue beat.
     While a beat waits (continue, action, or flowing from its freeze) the match is held: no ticks, the clock stops,
     the Rival and the bots do not think, and the screen keeps animating. When the match ends, an active beat ends ('end') and no
     later beat starts.

   ctx (handed to when, until, say, sub, point, rival and script; a fresh object each call, plain data plus helpers):
     m, R          the match and its rules (m.R). Read them; change the match only through ctx.input.
     t             pass seconds (director seconds since this pass began; pauses included). T: director seconds since create.
     mt            the rules' time m.t. zone: m.zone (0 the line is in your zone, you are raided; 1 in theirs; -1 neither).
                   line: m.line (0 your gate .. 100 theirs).
     beat          { id, index, active, t0 } for the active beat, or the next one waiting for its trigger (active false, t0 null),
                   or null when the list is done. t0 is in pass seconds.
     since         pass seconds since the previous beat ended (or since the pass began).
     done(id)      true once the beat with that id has ended in this pass.
     seed, pass, auto (self-play on), warm (true during the warm-up), st (the director state), s (the session, null in warm-up).
     pub()         TWC.slots.publicView(m).  dock(side = 0): TWC.slots.dockOf(m, side).
     held(card, side = 0) -> the slot holding it, or -1.   played(card, side = 0) -> how many that side has played.
     can(allow)    true when side 0 could do that action now (the same test an action beat's trigger uses).
     input(side, action) -> boolean   side 0: through the director (deck prepared, recorded in st.inputs as 'script', never
                   refused by a beat or by locked); side 1: TWC.slots.input(m, 1, action).
     name(id)      kit.cardName(id).  fmt(n): kit.fmtN(n) (one decimal at most).

   The state a runnable's create returns (st; read it, never write it):
     t             director seconds since create (pauses included; loop passes keep counting). Numeric, for TWC.setLook.
     t0, pass      when this pass began (st.t) and which pass it is (0 first).
     dir           the director runnable that made this state (TWC.learn.tapPoint and coach.layout find their way back by it).
     seed, auto    the match seed; self-play on.
     s             the session: the wrapped Round four runnable's state (slots-view.js's s; driven: s.host.driver is the director's
                   driver). s.view, s.ui, s.ptr, s.nopeI etc. are the session's and the dock's.
     m             the match (the same object as st.s.m). mt: the match clock the session draws (frozen while a beat waits).
     mode          TWC.slotsModes[system] (targets(st.s), parts(st.s)).
     cur           the active beat { id, index, kind 'continue' | 'action' | 'flow' | 'hold', t0, mt0, flow, frozen } or null (flow:
                   { cue, freeze } on a flowing beat, else null; frozen: true once a flowing beat has reached its freeze); bi: the
                   index of the next beat.
     beatLog       [{ id, index, label, kind, pass, t0, mt0, t1, mt1, how, shownT, heldT }] this pass's beats in the order they began;
                   t0 / t1 in director seconds (st.t), mt0 / mt1 the rules' time; how 'tap' | 'auto' | 'hold' | 'until' | 'end'; t1
                   null while active. shownT: the st.t of the first frame the beat's words were laid out (a bubble; a flowing beat's at
                   its cue, any other beat's at t0 when it says something), null if they never came up (no say, or a flowing beat
                   pressed before its cue). heldT: the st.t the beat first held the match (t0 for continue and action beats, a flowing
                   beat's freeze), null if it never did (hold beats; a flowing beat pressed before its freeze).
     inputs        [{ t, mt, src, action, ok, why }] every input of side 0 the director saw: src 'tap' (a person, through the dock),
                   'auto' (a self-play press), 'script' (ctx.input); why null when taken, else 'continue' (a continue beat waits),
                   'beat' (another control than the waiting beat's), 'locked', 'over' or 'rules' (TWC.slots.input refused it).
                   The autoBot's inputs go straight to the rules and are not listed.
     deals         [{ mt, why, cards, kept }] every deal to side 0 (the start deal included), from the match's events.
     deck          null, or { hands, next, dealt: [{ want, got, ok }], restored }.
     endT, result  the director time the match ended (null before) and the result the session handed the host.
     coach         the overlay as laid out on the last step (THE COACH OVERLAY).
     history       [{ pass, beats, m }] the passes before this one (loops).
     fade          null, or { t0, swapped } while a loop fades.
     error         internal (a throw inside the driver is kept here and re-thrown from step).

   The runnable: { id, title, length: 0, create(seed), step(st, dt), draw(ctx, st, th), onPointer(st, type, x, y), caption(st),
   events(st), cfg, learn: true } (cfg: the director's cfg as given).
     create(seed): builds the match (a probe match first when there is a deck, to read your deal stream), the driver { match,
       advance, clock, send, note } and the host { driver, name, rival, buttons, onButton, onEnd, and card: false only when cfg.card === false }, plays cfg.warm, sets TWC.host,
       and when TWC.capture is true sets it false, around the ONE call to the Round four runnable's create(seed); both globals are
       then put back exactly as found (a missing TWC.host is deleted again). The session is driven, never restarts the match, and
       ignores a host only in capture mode, which is why capture is lifted for that call. Then st.s.view.sound = false in capture
       mode (or with cfg.sound false), and the first beat is asked (so a first continue beat is up at t = 0).
     step(st, dt): dt clamped to 0..0.25; a pending restart; st.t += dt; the loop's fade; beats; a self-play press when its wait is
       over; the session's step (which calls the driver's advance: whole rules ticks while no beat holds, the beats asked after each
       tick); beats again; the coach laid out (and the active beat's shownT noted the first time it has a bubble; create does
       the same after its first beat is asked).
     draw(ctx, st, th): the session's frame, then the coach overlay, then a loop's fade.
     onPointer(st, type, x, y): over: to the session (the result buttons). A waiting continue beat takes the 'down' (and swallows
       that touch); anything else goes to the session, whose dock sends to the driver, which takes or refuses it as above.

   Self-play: a waiting beat (continue, action or flowing) presses itself cfg.autoWait (default AUTO_WAIT, 1.4) director seconds
   after it began, through the same path a tap takes (runnable.onPointer 'down' and 'up' at tapPoint(st)); the hand presses during
   the last 0.35 s of the wait (a flowing beat's hand shows only from its cue, so a flowing beat pressed before its cue shows no
   hand and no words, and one pressed before its freeze never holds the match). Should that tap not land, the beat is pressed
   directly (st.autoMiss counts it).

   ===== PLAYING IN MEMORY: TWC.learn.run(cfgOrRunnable, opts?) -> summary =====
   A director runnable (or its cfg) played with no canvas: a new director on the same cfg (auto forced true unless opts.auto is
   false; opts.autoWait, when given, replaces cfg.autoWait and is vetted the same way), create(opts.seed ?? 1), then step at
   opts.dt (1/60) until opts.cap director seconds (240), or RESULT_SETTLE after the
   match ended (opts.untilEnd, default true), or when a loop starts its second pass (opts.untilLoop, default true). opts.taps
   [{ t, x, y }] are tapped (onPointer 'down' then 'up') before the first frame whose start is at or after t. opts.onFrame(st, r)
   is called after every step (r the runnable).
   summary = { st, r (the runnable), marks [{ id, t, t0, label }], beats (pass 0's beatLog), inputs, deals, deck, events (pass 0's
   m.events), over (pass 0's m.over), endT, t (st.t at the stop), refused (side 0 inputs not taken) }.
   marks: one per beat of pass 0 in the order they began, t = t0 + 0.6 (a still with the bubble up; for a flowing beat
   (shownT ?? t0) + 0.6), but never later than one frame before the beat ended; then { id: 'result', t: endT + RESULT_SETTLE,
   t0: endT, label: 'Result card' } when the match ended in pass 0. t0 is when the beat began, in director seconds (pauses included). seek(t) on a mount of the same runnable and seed shows
   that moment (the director is deterministic at TWC.STEP).

   ===== THE COACH OVERLAY (drawn after the session's frame, in 360 x 640 logical units, with the engine's helpers) =====
     A dark mask over the dock (y 500 to 640) while a beat waits, during a flowing beat, or while the dock is locked: a hole with a
     gold ring round the one lit control during an action or flowing beat (a flowing beat's from its start), none during a continue
     beat. A pulsing gold ring round the beat's point and the pointing hand (TWC.draw.hand) on it (a flowing beat's, and its
     bubble, only from its cue; before the cue st.coach has the mask and beat and nothing else). A text bubble (x 12 to 348, text 314 wide; a sentence of at most two lines at 15 px, shrinking to
     11, so about 100 characters fit; an optional sub line at 12 px, shrinking to 10; a "Tap to continue" pill inside its bottom edge
     on continue beats; bubble.fits false when the text did not fit even at the smallest size) with a tail toward the
     point, only when the point's centre is within BUBBLE.tailReach (40) units of the bubble (below its bottom edge or above its top
     edge); a farther point has no tail (bubble.tail null: the gold ring and the hand mark it). The bubble sits in one of five rows (top y 44, 124, 204, 284, 364; it always ends above the dock) chosen to stay clear
     of the point, then of the line marker, the gates and the Rival readout, nearest the point; it keeps its row while that stays
     clear. Nothing is drawn while the match is over (the result card).
     coach.layout(st) -> st.coach = { mask: null | { hole: rect | null }, ring: rect | null, hand: null | { x, y, pressed, alpha },
       bubble: null | { x, y, w, h, alpha, size, lines: [{ text, y }], sub: null | { text, size, y }, tap: null | { x, y },
       tail: null | [x0, y0, x1, y1, x2, y2], fits, row }, beat: id | null }. Pure but for the row it keeps. Computed by step.
     coach.draw(ctx, st, th): draws st.coach (no state change).
     coach.pointRect(st, point) -> rect | null: a beat's point resolved now.
     coach.BUBBLE: the bubble's numbers (x, w, pad, r, size, min, subSize, subMin, rows, ...).

   ===== TEXT FIT: TWC.learn.fit(ctx, th, text, maxW, o?) -> { lines, size, w, fits } =====
     Wraps text by words into at most o.lines lines (default 2) no wider than maxW, trying o.size (15) and shrinking by 0.5 px down
     to o.min (default the smaller of size and 10). With a ctx it measures with ctx.measureText after TWC.font(ctx, px, o.weight
     (800), th, o.role) (ctx.font is put back); with ctx null it uses estW (no canvas). lines are the lines at the size returned, w
     the widest; fits false means it did not fit at o.min (lines then holds every line at o.min). The coach lays its text out with
     ctx null (estW) and draws each line with maxW so a real font never spills. estW(text, px) = sum of per-letter em widths (the
     same tables as sheet 7's dock) x px x 1.03; tools/check-lib.mjs's stub context measures text the same way. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  if (!TWC.learnModes || typeof TWC.learnModes !== 'object') TWC.learnModes = {};

  /* ------------------------------------------------------------------ the tables */
  const SYSTEM = 'round4';
  // The trial names (shown only in the card book; the names on the card faces live in sheet 7's slots-view.js).
  const TRIAL = Object.freeze({ rally: 'Push harder', giant: 'King', overclock: 'Double energy', spark: 'Lightning' });
  const TRIAL_BY = Object.freeze({ rally: 'Baz\'s words', giant: 'Baz\'s idea', overclock: 'Claude\'s pick', spark: 'Claude\'s pick' });
  const GROUPS = Object.freeze(['Army', 'Boosts', 'Defence']);
  // twelve cards since 2026-12-09 (plan ltw-bombard-no-climbing-damage, step 4): Bombard, the attack boost, joins Boosts after Spark
  const BOOK = Object.freeze(['brute', 'giant', 'chargers', 'rally', 'march', 'overclock', 'upgrade', 'spark', 'bombard', 'garrison', 'gshield', 'barricade']);
  const GROUP_OF = { brute: 'Army', giant: 'Army', chargers: 'Army', rally: 'Boosts', march: 'Boosts', overclock: 'Boosts', upgrade: 'Boosts', spark: 'Boosts',
    bombard: 'Boosts', garrison: 'Defence', gshield: 'Defence', barricade: 'Defence' };

  const AUTO_WAIT = 1.4;          // self-play: seconds a waiting beat waits before it presses itself (cfg.autoWait's default)
  const AUTO_WAIT_MIN = 0.3;      // cfg.autoWait's floor: above TAP_GUARD, so a self-play press on a continue beat always lands
  const FLOW_CUE = 1.5;           // a flowing beat: the ring on the point, the hand and the words come this long after it began
  const FLOW_FREEZE = 6;          // a flowing beat: the match is held from this long after it began, until the tap
  const PRESS = 0.35;             // the hand's press, at the end of the self-play wait
  const TAP_GUARD = 0.25;         // a continue beat ignores taps this soon after it began
  const RESULT_SETTLE = 2.6;      // the result card has settled (its buttons count from 2.4 s)
  const LOOP_WAIT = 3;            // cfg.loop true
  const LOOP_FADE = 0.5;
  const MARK_LEAD = 0.6;          // a beat's still: this long after it began
  const FADE_IN = 0.2;            // the bubble's fade-in
  const TAP_DX = 34;              // self-play taps "Tap to continue" this far right of the pill's centre (still on it), where the hand is

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function c01(v) { return clamp(v, 0, 1); }
  function isFn(f) { return typeof f === 'function'; }
  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function kit() { return TWC.slotsView && TWC.slotsView.kit; }
  function cardName(id) { const K = kit(); return K && isFn(K.cardName) ? K.cardName(id) : String(id); }
  function fmt(n) { const K = kit(); return K && isFn(K.fmtN) ? K.fmtN(n) : String(Math.round(num(n, 0) * 10) / 10); }
  function copyR(r) { return r ? { x: r.x, y: r.y, w: r.w, h: r.h } : null; }
  function union(a, b) {
    if (!a) return copyR(b);
    if (!b) return copyR(a);
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
  }
  function pad(r, p) { return r ? { x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p } : null; }
  function overlap(a, b) { return !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  function centre(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  function copyAction(a) {
    const out = { type: a && typeof a.type === 'string' ? a.type : '' };
    if (out.type === 'play') out.card = a.card;
    else if (out.type === 'lock') out.slot = a.slot;
    return out;
  }
  function rulesOf(system) {
    if (!TWC.slots || !isFn(TWC.slots.create)) throw new Error('learn-core.js: TWC.slots is missing (load sheet 7\'s rules-slots.js first)');
    return TWC.slots.create({ system: typeof system === 'string' ? system : SYSTEM, seed: 1 }).R;
  }
  function ruleNumbers(R) {
    const set = new Set();
    (function walk(v) {
      if (typeof v === 'number' && Number.isFinite(v)) set.add(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k]));
    })(R);
    return Array.from(set).sort((a, b) => a - b);
  }
  function strayNumbers(text, R) {
    const have = new Set(ruleNumbers(R)), out = [];
    for (const s of String(text == null ? '' : text).match(/\d+(?:\.\d+)?/g) || []) { const n = Number(s); if (!have.has(n)) out.push(n); }
    return out;
  }

  /* ------------------------------------------------------------------ text: the estimate and the fit */
  // Per-letter em widths (sheet 7's dock tables: lower case, upper case, the rest), x 1.03 for other fonts and rounding.
  const EM_LOWER = [0.56, 0.64, 0.5, 0.64, 0.56, 0.43, 0.64, 0.62, 0.31, 0.31, 0.59, 0.31, 0.95, 0.63, 0.63, 0.64, 0.64, 0.44, 0.48, 0.42, 0.63, 0.59, 0.85, 0.62, 0.57, 0.51];
  const EM_UPPER = [0.75, 0.69, 0.63, 0.76, 0.55, 0.54, 0.73, 0.8, 0.35, 0.51, 0.69, 0.54, 0.99, 0.81, 0.77, 0.66, 0.77, 0.68, 0.57, 0.64, 0.74, 0.7, 1.05, 0.7, 0.65, 0.64];
  const EM_OTHER = { ' ': 0.28, '1': 0.58, '4': 0.62, '+': 0.71, '.': 0.32, ',': 0.32, ':': 0.32, '→': 0.86, '×': 0.71 };
  function estW(text, px) {
    let em = 0;
    for (const ch of String(text == null ? '' : text)) {
      const c = ch.charCodeAt(0);
      if (c >= 97 && c <= 122) em += EM_LOWER[c - 97];
      else if (c >= 65 && c <= 90) em += EM_UPPER[c - 65];
      else em += num(EM_OTHER[ch], 0.6);
    }
    return em * num(px, 14) * 1.03;
  }
  function wrapBy(text, maxW, measure) {
    const words = String(text == null ? '' : text).split(/\s+/).filter(Boolean), lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (line && measure(test) > maxW) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function fit(ctx, th, text, maxW, o) {
    o = o && typeof o === 'object' ? o : {};
    const size = Math.max(4, num(o.size, 15)), min = Math.max(4, Math.min(size, num(o.min, Math.min(size, 10))));
    const most = Math.max(1, Math.round(num(o.lines, 2))), weight = o.weight || 800, role = o.role;
    maxW = Math.max(1, num(maxW, 100));
    const was = ctx ? ctx.font : null;
    const measure = (s, px) => {
      if (!ctx) return estW(s, px);
      if (isFn(TWC.font)) TWC.font(ctx, px, weight, th, role); else ctx.font = weight + ' ' + px + 'px sans-serif';
      return num(ctx.measureText(s).width, estW(s, px));
    };
    let last = null;
    try {
      for (let px = size; px >= min - 1e-9; px -= 0.5) {
        const lines = wrapBy(text, maxW, (s) => measure(s, px));
        const ws = lines.map((l) => measure(l, px)), w = ws.length ? Math.max(...ws) : 0;
        last = { lines, size: px, w, fits: lines.length <= most && w <= maxW + 1e-9 };
        if (last.fits) return last;
      }
      if (!last || last.size !== min) {
        const lines = wrapBy(text, maxW, (s) => measure(s, min));
        const ws = lines.map((l) => measure(l, min));
        last = { lines, size: min, w: ws.length ? Math.max(...ws) : 0, fits: false };
      }
      last.fits = false;
      return last;
    } finally { if (ctx && was != null) ctx.font = was; }
  }

  /* ------------------------------------------------------------------ the card table */
  const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
  function timesWord(k) { return k === 2 ? 'twice' : fmt(k) + ' times'; }
  function cards(R) {
    R = R && R.cards && R.units ? R : rulesOf(SYSTEM);
    const C = R.cards, U = R.units;
    const bp = num(U.brute.push, 0), gp = num(U.giant.push, 0);
    const line = {
      brute: ['A Brute walks out of your gate and pushes the line. Push ' + fmt(bp) + ', HP ' + fmt(U.brute.hp) + '.',
        'Any time. It is cheap, and it is your basic push.'],
      giant: ['A Giant walks out with push ' + fmt(gp) + ' and ' + fmt(U.giant.hp) + ' HP' + (gp === 2 * bp ? ': twice a Brute\'s push.' : gp > bp ? ': more push than a Brute.' : '.'),
        'To break through. It is rare, so lock it when you cannot pay yet.'],
      chargers: [(COUNT[C.chargers.count] || fmt(C.chargers.count)) + ' runners sprint up the sides. Each yanks the line ' + fmt(C.chargers.yank) + ' toward their gate and pins it.',
        'When the line is near their zone. A yank can start a raid, and the pin holds ' + fmt(C.chargers.pin) + ' s there.'],
      rally: ['For ' + fmt(C.rally.time) + ' s your fighters at the line' + (C.rally.guards ? ' and your guards' : '') + ' push ' +
        (num(C.rally.mult, 2) === 2 ? 'double' : 'x' + fmt(C.rally.mult)) + ', up to +' + fmt(C.rally.cap) + '.' +
        (num(C.rally.dps, 2) === 2 ? ' Fighters hit double too.' : ''),
        C.rally.guards ? 'When fighters are at the line, or in a raid on you while your guards are out.' : 'When you already have fighters at the line.'],
      march: ['For ' + fmt(C.march.time) + ' s your army walks ' + timesWord(num(C.march.walk, 2)) + ' as fast and your gate sends a grunt every ' + fmt(C.march.every) + ' s.',
        'When your fighters are still walking and the line needs them now.'],
      overclock: [C.overclock.mode === 'time' ? 'Your energy fills ' + timesWord(num(C.overclock.mult, 2)) + ' as fast for ' + fmt(C.overclock.time) + ' s.'
        : 'Your next ' + fmt(C.overclock.next) + ' cards come ' + fmt(C.overclock.sooner) + ' s sooner.',
        C.overclock.mode === 'time' ? 'Early, so the extra energy buys you more cards.' : 'Early, so more cards come sooner.'],
      upgrade: ['Your tower fires one more shot a volley, for the rest of the match. At most ' + fmt(C.upgrade.darts.length - 1) + ' levels.',
        'In a long match. It keeps paying until the end.'],
      spark: ['Lightning hits up to ' + fmt(C.spark.chain) + ' of the biggest enemies near the line for ' + fmt(C.spark.dmg) + ' damage each.',
        'When a Giant or Brutes are at the line.' + (num(C.spark.dmg, 0) >= num(U.grunt.hp, 1e9) ? ' It also kills a grunt in one hit.' : '')],
      // Bombard (2026-12-09): the multiplier and the seconds are read from the rules; "Save it for a raid." is the plan's own wording
      bombard: ['Your towers hit their gate ' + (num(C.bombard.mult, 2) === 2 ? 'twice' : fmt(C.bombard.mult) + ' times') + ' as hard for ' + fmt(C.bombard.time) + ' s.',
        'Save it for a raid.'],
      garrison: ['Adds a guard at your gate for good, up to ' + fmt(R.post.max) + '. Guards rush out ' + (num(R.post.dps, 0) > 0 ? 'and fight ' : '') + 'when you are raided.',
        'Early. More guards make every raid on you weaker.'],
      gshield: ['Adds ' + fmt(C.gshield.hp) + ' to a shield over your gate. It takes their tower\'s fire before your gate does. Shields stack.',
        // open (Round four, 2026-12-08): no time limit, so there is no "time up" to talk about
        R.open === true ? 'When your gate is under fire.'
          : 'When your gate is under fire. A shield ' + (R.capBy === 'hp' ? 'does not count' : 'still counts') + ' at time up.'],
      // shove (Round four, 2026-12-08): a wall at the zone's edge that shoves a raid back to it; raid: the older raid-only hold
      barricade: C.barricade.shove ? ['A wall stands at the edge of your zone for ' + fmt(C.barricade.time) + ' s. A raid on you is shoved back to it, and the line cannot pass it.',
        'When you are raided, or just before a big push reaches you.']
        : [(C.barricade.raid ? 'Only while you are raided: for ' : 'For ') + fmt(C.barricade.time) + ' s the line cannot move toward your gate.',
          C.barricade.raid ? 'In a raid on you. Lock it to keep it for the next raid.' : 'When the line is about to reach your zone.'],
    };
    return BOOK.map((id) => ({
      id, name: cardName(id), trial: TRIAL[id] || null, group: GROUP_OF[id], cost: num(C[id].cost, 0), rarity: C[id].rarity,
      does: line[id][0], when: line[id][1],
    }));
  }
  function nameOf(id, names) {
    const mode = names === 'trial' || names === 'current' ? names : TWC.learn && TWC.learn.names === 'trial' ? 'trial' : 'current';
    const face = cardName(id), trial = TRIAL[id] || null;
    if (TWC.learn && TWC.learn.trials === false) return { main: face, alt: null, trial: null };
    if (mode === 'trial') return { main: trial || face, alt: trial ? 'now: ' + face : null, trial };
    return { main: face, alt: trial ? 'try: ' + trial : null, trial };
  }

  /* ------------------------------------------------------------------ the stacked deck */
  // One weighted draw per non-kept slot, in slot order, each from its own number of the side's deal stream (hash32(dealSeed, dealN)).
  // solve(want, us) -> { card: weight }: weights for exactly the wanted cards (all others 0) under which draw j picks want[j], solved
  // from the last draw back: draw j sees want[j..] (the earlier ones are excluded), want[j] gets 1 and the later ones are scaled so
  // that their part before want[j] (in pool order) stays under u_j and their part after it does not push u_j x total past want[j].
  function solve(want, us) {
    const w = {};
    if (!want.length) return w;
    w[want[want.length - 1]] = 1;
    for (let j = want.length - 2; j >= 0; j--) {
      const rest = want.slice(j + 1), sigma = rest.reduce((a, c) => a + w[c], 0), u = us[j];
      let lam = Math.min(u, 1 - u) / (2 * sigma);
      if (!(lam > 0) || !Number.isFinite(lam)) lam = 1e-6 / sigma;     // a draw at exactly 0: a near-certain fallback (the check proves it)
      for (const c of rest) w[c] *= lam;
      w[want[j]] = 1;
    }
    return w;
  }
  function draws(seed, n0, k) {
    const out = [];
    for (let j = 0; j < k; j++) out.push(TWC.slots.hash32(seed, n0 + j) / 4294967296);
    return out;
  }
  function origWeights(R) {
    const o = {};
    for (const c of R.pool) {
      const C = R.cards[c];
      o[c] = C.byHp ? { byHp: C.byHp.w.slice() } : { weight: Object.prototype.hasOwnProperty.call(C, 'weight') ? C.weight : undefined };
    }
    return o;
  }
  function setWeight(C, w) { if (C.byHp) C.byHp.w = [w, w, w]; else C.weight = w; }
  function applyWeights(R, wmap) { for (const c of R.pool) setWeight(R.cards[c], num(wmap[c], 0)); }
  function restoreWeights(R, orig) {
    for (const c of R.pool) {
      const C = R.cards[c], o = orig[c];
      if (!o) continue;
      if (o.byHp) C.byHp.w = o.byHp.slice();
      else if (o.weight === undefined) delete C.weight;
      else C.weight = o.weight;
    }
  }
  // the deal weights the next listed hand needs now (your lock and your stream position as they stand)
  function handWeights(m, hand) {
    const s = m.sides[0], kept = s.lock >= 0 && s.slots[s.lock] ? s.lock : -1;
    const want = hand.filter((c, k) => k !== kept);
    return solve(want, draws(s.dealSeed, s.dealN, want.length));
  }
  function prepDeck(st) {
    const D = st.deck;
    if (!D || D.next >= D.hands.length) return;
    applyWeights(st.m.R, handWeights(st.m, D.hands[D.next]));
  }
  // every new deal to side 0 since the last look: recorded, checked against the listed hand, the next hand's weights set
  function scanDeals(st) {
    const ev = st.m.events, D = st.deck;
    while (st.dealCur < ev.length) {
      const e = ev[st.dealCur++];
      if (!e || e.type !== 'deal' || e.side !== 0 || !Array.isArray(e.cards)) continue;
      st.deals.push({ mt: e.t, why: e.why, cards: e.cards.slice(), kept: e.kept === undefined ? null : e.kept });
      if (!D || D.next >= D.hands.length) continue;
      const want = D.hands[D.next].slice(), got = e.cards.slice(0, 3);
      D.dealt.push({ want, got, ok: want.length === got.length && want.every((c, k) => c === got[k]) });
      D.next += 1;
      if (D.next >= D.hands.length) { restoreWeights(st.m.R, D.orig); D.restored = true; } else prepDeck(st);
    }
  }

  /* ------------------------------------------------------------------ cfg checks */
  function allowOf(b) {
    if (b.allow === undefined) return b.hold !== undefined || isFn(b.until) ? null : 'continue';
    return b.allow;
  }
  function kindOf(b) { const a = allowOf(b); return a === 'continue' ? 'continue' : a ? (flowOf(b) ? 'flow' : 'action') : 'hold'; }
  // a beat's flow: null (not flowing) or { cue, freeze } in director seconds since the beat began (checkCfg has vetted it)
  function flowOf(b) {
    const f = b.flow;
    if (f === undefined || f === false) return null;
    const o = f === true ? {} : f;
    return { cue: num(o.cue, FLOW_CUE), freeze: num(o.freeze, FLOW_FREEZE) };
  }
  function checkCfg(cfg) {
    const bad = (msg) => { throw new Error('learn-core.js: director(cfg): ' + msg); };
    if (cfg.beats !== undefined && !Array.isArray(cfg.beats)) bad('beats must be an array');
    const seen = new Set();
    (cfg.beats || []).forEach((b, i) => {
      if (!b || typeof b !== 'object') bad('beat ' + i + ' is not an object');
      if (typeof b.id !== 'string' || !b.id) bad('beat ' + i + ' has no id');
      if (seen.has(b.id)) bad('beat id ' + b.id + ' is used twice');
      seen.add(b.id);
      const a = b.allow;
      if (a !== undefined && a !== 'continue') {
        if (!a || typeof a !== 'object' || ['play', 'lock', 'reroll'].indexOf(a.type) < 0) bad('beat ' + b.id + ': allow must be \'continue\' or { type: play | lock | reroll }');
        if (a.type !== 'reroll' && (typeof a.card !== 'string' || !a.card)) bad('beat ' + b.id + ': allow ' + a.type + ' needs a card');
      }
      if (a !== undefined && (b.hold !== undefined || b.until !== undefined)) bad('beat ' + b.id + ': allow and hold / until do not mix');
      if (b.hold !== undefined && !(typeof b.hold === 'number' && b.hold >= 0)) bad('beat ' + b.id + ': hold must be seconds');
      for (const k of ['when', 'until']) if (b[k] !== undefined && !isFn(b[k])) bad('beat ' + b.id + ': ' + k + ' must be a function');
      for (const k of ['say', 'sub']) if (b[k] !== undefined && typeof b[k] !== 'string' && !isFn(b[k])) bad('beat ' + b.id + ': ' + k + ' must be a string or a function');
      if (b.delay !== undefined && !(typeof b.delay === 'number' && b.delay >= 0)) bad('beat ' + b.id + ': delay must be seconds');
      if (b.flow !== undefined && b.flow !== false) {
        if (!a || a === 'continue') bad('beat ' + b.id + ': flow needs allow { type: play | lock | reroll }');
        if (b.flow !== true && (!b.flow || typeof b.flow !== 'object' || Array.isArray(b.flow))) bad('beat ' + b.id + ': flow must be true or { cue, freeze }');
        if (b.flow !== true) {
          for (const k of ['cue', 'freeze']) if (b.flow[k] !== undefined && !(typeof b.flow[k] === 'number' && Number.isFinite(b.flow[k]) && b.flow[k] >= 0)) bad('beat ' + b.id + ': flow.' + k + ' must be seconds');
        }
        const f = flowOf(b);
        if (f.cue > f.freeze) bad('beat ' + b.id + ': flow.cue (' + f.cue + ') is after flow.freeze (' + f.freeze + ')');
      }
    });
    if (cfg.autoWait !== undefined && !(typeof cfg.autoWait === 'number' && Number.isFinite(cfg.autoWait) && cfg.autoWait >= AUTO_WAIT_MIN)) bad('autoWait must be seconds, at least ' + AUTO_WAIT_MIN);
    if (cfg.deck !== undefined && cfg.deck !== null) {
      if (!Array.isArray(cfg.deck)) bad('deck must be an array of hands');
      cfg.deck.forEach((h, i) => {
        if (!Array.isArray(h) || h.length !== 3 || !h.every((c) => typeof c === 'string' && c) || new Set(h).size !== 3) bad('deck hand ' + i + ' must be three different card ids');
      });
    }
    if (cfg.rival != null && typeof cfg.rival !== 'string' && !isFn(cfg.rival)) bad('rival must be a style id, a function or null');
    if (cfg.script !== undefined && !isFn(cfg.script)) bad('script must be a function');
  }

  /* ------------------------------------------------------------------ the director */
  function director(cfgIn) {
    const cfg = cfgIn && typeof cfgIn === 'object' ? cfgIn : {};
    checkCfg(cfg);
    const system = typeof cfg.system === 'string' ? cfg.system : SYSTEM;
    const beats = (cfg.beats || []).map((b, index) => ({ b, index, kind: kindOf(b), allow: allowOf(b), flow: flowOf(b) }));
    const autoWait = cfg.autoWait === undefined ? AUTO_WAIT : cfg.autoWait;
    const hands = Array.isArray(cfg.deck) && cfg.deck.length ? cfg.deck.map((h) => h.slice()) : null;
    const loopSec = cfg.loop === true ? LOOP_WAIT : typeof cfg.loop === 'number' && cfg.loop >= 0 ? cfg.loop : null;
    let runnable = null;

    function inner() {
      const mode = TWC.slotsModes && TWC.slotsModes[system];
      if (!mode || !mode.runnable) throw new Error('learn-core.js: TWC.slotsModes.' + system + ' is missing (load sheet 7\'s slots-dock.js first)');
      return mode;
    }
    function seedOf(seed) { return Math.max(1, Math.round(num(cfg.seed, num(seed, 1)))); }
    function api(st) {
      return { st, nav: (id) => learn.nav(id), restart(seed) { st.pending = { seed: Math.max(1, Math.round(num(seed, st.seed))) }; } };
    }

    // ---- building a match, a driver and a session into st (in place: the driver closes over st)
    function build(st, seed, keep) {
      const P = TWC.slots, V = TWC.slotsView;
      if (!P || !V) throw new Error('learn-core.js: load sheet 7\'s rules-slots.js and slots-view.js first');
      const mode = inner();
      for (const k of Object.keys(st)) delete st[k];
      const auto = cfg.auto === true || TWC.capture === true;
      const baseMods = clone(cfg.mods && typeof cfg.mods === 'object' ? cfg.mods : {}) || {};
      let mods = baseMods, deck = null;
      if (hands) {
        const probe = P.create({ system, seed, mods: clone(baseMods) });
        for (const h of hands) for (const c of h) if (probe.R.pool.indexOf(c) < 0) throw new Error('learn-core.js: deck card ' + c + ' is not in ' + system + '\'s pool');
        deck = { hands, next: 0, dealt: [], restored: false, orig: origWeights(probe.R) };
        const w = solve(hands[0], draws(probe.dealSeeds[0], 0, 3));
        mods = clone(baseMods);
        mods.R = mods.R && typeof mods.R === 'object' ? mods.R : {};
        mods.R.cards = mods.R.cards && typeof mods.R.cards === 'object' ? mods.R.cards : {};
        for (const c of probe.R.pool) {
          const v = num(w[c], 0), was = mods.R.cards[c] && typeof mods.R.cards[c] === 'object' ? mods.R.cards[c] : {};
          mods.R.cards[c] = probe.R.cards[c].byHp ? Object.assign({}, was, { byHp: Object.assign({}, was.byHp, { w: [v, v, v] }) }) : Object.assign({}, was, { weight: v });
        }
      }
      for (const b of beats) {
        const a = b.allow;
        if (a && a !== 'continue' && a.card !== undefined && !P.CARD_IDS.includes(a.card)) throw new Error('learn-core.js: beat ' + b.b.id + ': unknown card ' + a.card);
      }
      const m = P.create({ system, seed, mods });
      Object.assign(st, {
        dir: runnable, t: keep ? keep.t : 0, t0: keep ? keep.t : 0, pass: keep ? keep.pass : 0, seed, auto, mode, s: null, m, mt: 0,
        cur: null, bi: 0, lastEnd: null, beatLog: [], inputs: [], deals: [], dealCur: 0, deck, endT: null, result: null,
        coach: null, history: keep ? keep.history : [], fade: keep ? keep.fade : null, pending: null, pub: null, swallow: false,
        pressing: false, autoMiss: 0, warm: false, doneT: null, error: null, cpu: null, autoBot: null,
      });
      scanDeals(st);                                   // the start deal (hand 0) is checked; the next hand's weights are set
      st.cpu = typeof cfg.rival === 'string' ? P.makeBot(m, cfg.rival, 1) : null;
      st.autoBot = auto && cfg.autoBot === true ? P.makeBot(m, 'human', 0, (mm, side) => { if (side === 0) prepDeck(st); }) : null;
      // the warm-up: the Rival and the script play, no beat, no bot of yours
      const warm = Math.max(0, num(cfg.warm, 0));
      if (warm > 0) {
        st.warm = true;
        let n = 0;
        while (!m.over && m.t + m.R.dt <= warm + 1e-9 && n < 100000) { tick(st); n++; }
        st.warm = false;
      }
      st.mt = m.t;
      // the session: driven by this director, created with TWC.host set (and capture lifted) for this one call
      const driver = makeDriver(st);
      const host = {
        driver, rival: typeof cfg.rival === 'string' ? cfg.rival : undefined,
        name: typeof cfg.name === 'string' && cfg.name.trim() ? cfg.name : typeof cfg.rival === 'string' ? undefined : 'Training',
        buttons: cfg.buttons,
        onEnd(result) {
          st.endT = st.t; st.result = result;
          if (isFn(cfg.onEnd)) cfg.onEnd(result, api(st));
        },
        onButton(id, result) {
          if (isFn(cfg.onButton)) cfg.onButton(id, result, api(st));
          else if (id === 'again') api(st).restart(st.seed);
        },
      };
      if (host.name === undefined) delete host.name;
      if (host.rival === undefined) delete host.rival;
      if (host.buttons === undefined) delete host.buttons;
      if (cfg.card === false) host.card = false;
      const hadHost = Object.prototype.hasOwnProperty.call(TWC, 'host'), wasHost = TWC.host, wasCap = TWC.capture;
      TWC.host = host;
      if (wasCap === true) TWC.capture = false;
      let s;
      try { s = mode.runnable.create(seed); } finally {
        if (hadHost) TWC.host = wasHost; else delete TWC.host;
        TWC.capture = wasCap;
      }
      if (!s || !s.host || s.host.driver !== driver) throw new Error('learn-core.js: the match screen did not take the director as its driver');
      if (wasCap === true || cfg.sound === false) s.view.sound = false;
      st.s = s;
      pump(st);
      layout(st);
      noteShown(st);
      return st;
    }

    function makeDriver(st) {
      return {
        match() { return st.m; },
        advance(dt) { try { advance(st, dt); } catch (e) { st.error = e; } },
        clock() { return st.m.over ? st.m.t : st.mt; },
        send(a) { try { return send(st, a); } catch (e) { st.error = e; return false; } },
        note() { return ''; },
      };
    }

    // ---- the clock: whole rules ticks while no beat holds the match; the beats are asked after every tick
    function held(st) { const c = st.cur; return !!(c && (c.kind === 'continue' || c.kind === 'action' || (c.kind === 'flow' && c.frozen))); }
    function presses(c) { return !!c && (c.kind === 'action' || c.kind === 'flow'); }      // a beat that waits for one dock control
    function advance(st, dt) {
      const m = st.m;
      if (m.over) { st.mt = m.t; return; }
      if (held(st)) return;
      st.mt += clamp(num(dt, 0), 0, 0.25);
      const td = m.R.dt;
      let n = 0;
      while (!m.over && m.t + td <= st.mt + 1e-9 && n < 20) {
        tick(st); n++;
        pump(st);
        if (held(st)) { st.mt = m.t; break; }
      }
      if (n >= 20 || m.over) st.mt = m.t;
    }
    function tick(st) {
      const P = TWC.slots, m = st.m;
      const pub = st.pub || P.publicView(m);
      st.pub = null;
      if (st.autoBot && !st.warm) st.autoBot.think(P.sideView(m, 0, pub));
      if (st.cpu) st.cpu.think(P.sideView(m, 1, pub));
      if (isFn(cfg.rival)) cfg.rival(m, ctxOf(st));
      if (isFn(cfg.script)) cfg.script(m, ctxOf(st));
      P.step(m);
      scanDeals(st);
    }

    // ---- side 0's inputs
    function inputSide0(st, a, src) {
      const P = TWC.slots, m = st.m, act = copyAction(a);
      if (m.over) { st.inputs.push({ t: st.t, mt: m.t, src, action: act, ok: false, why: 'over' }); return false; }
      prepDeck(st);
      if (!st.pub) st.pub = P.publicView(m);         // the Rival thinks on the field as it stood before this tick's taps
      const ok = P.input(m, 0, act) === true;
      scanDeals(st);
      st.inputs.push({ t: st.t, mt: m.t, src, action: act, ok, why: ok ? null : 'rules' });
      return ok;
    }
    function refuse(st, a, src, why) { st.inputs.push({ t: st.t, mt: st.m.t, src, action: copyAction(a), ok: false, why }); return false; }
    function lockedNow(st) {
      const c = st.cur;
      if (c && c.kind === 'hold' && typeof c.beat.locked === 'boolean') return c.beat.locked;
      return cfg.locked === true;
    }
    function matches(st, allow, a) {
      if (!a || allow.type !== a.type) return false;
      if (a.type === 'play') return a.card === allow.card;
      if (a.type === 'reroll') return true;
      const dk = TWC.slots.dockOf(st.m, 0);
      return a.type === 'lock' && Number.isInteger(a.slot) && dk.slots[a.slot] === allow.card && dk.lock !== a.slot;
    }
    function send(st, a) {
      const c = st.cur, src = st.pressing ? 'auto' : 'tap';
      if (st.m.over) return refuse(st, a, src, 'over');
      if (c && c.kind === 'continue') return refuse(st, a, src, 'continue');
      if (presses(c)) {
        if (!matches(st, c.allow, a)) return refuse(st, a, src, 'beat');
        const ok = inputSide0(st, a, src);
        if (ok) end(st, src);
        return ok;
      }
      if (lockedNow(st)) return refuse(st, a, src, 'locked');
      return inputSide0(st, a, src);
    }

    // ---- the beats
    function possible(st, allow) {
      if (!allow || allow === 'continue') return true;
      const dk = TWC.slots.dockOf(st.m, 0);
      if (allow.type === 'play') return (dk.options || []).some((o) => o.card === allow.card && o.playable);
      if (allow.type === 'reroll') return !!dk.canReroll;
      if (allow.type === 'lock') { const k = (dk.slots || []).indexOf(allow.card); return !!dk.lockable && k >= 0 && dk.lock !== k; }
      return false;
    }
    function ctxOf(st) {
      const P = TWC.slots, m = st.m, c = st.cur, nb = !c && beats[st.bi] ? beats[st.bi] : null;
      return {
        m, R: m.R, t: st.t - st.t0, T: st.t, mt: m.t, zone: m.zone, line: m.line,
        beat: c ? { id: c.id, index: c.index, active: true, t0: c.t0 - st.t0 } : nb ? { id: nb.b.id, index: nb.index, active: false, t0: null } : null,
        since: st.t - (st.lastEnd == null ? st.t0 : st.lastEnd),
        done: (id) => st.beatLog.some((r) => r.id === id && r.t1 != null),
        seed: st.seed, pass: st.pass, auto: st.auto, warm: !!st.warm, st, s: st.s || null,
        pub: () => P.publicView(m),
        dock: (side) => P.dockOf(m, side === 1 ? 1 : 0),
        held: (card, side) => m.sides[side === 1 ? 1 : 0].slots.indexOf(card),
        played: (card, side) => num(m.sides[side === 1 ? 1 : 0].played[card], 0),
        can: (allow) => possible(st, allow),
        input: (side, action) => (side === 1 ? P.input(m, 1, copyAction(action)) === true : inputSide0(st, action, 'script')),
        name: cardName, fmt,
      };
    }
    function start(st, B) {
      st.cur = { id: B.b.id, index: B.index, kind: B.kind, allow: B.allow, beat: B.b, t0: st.t, mt0: st.m.t, pressed: false, row: null, flow: B.flow, frozen: false };
      const holds = B.kind === 'continue' || B.kind === 'action';
      st.beatLog.push({ id: B.b.id, index: B.index, label: typeof B.b.label === 'string' ? B.b.label : B.b.id, kind: B.kind, pass: st.pass, t0: st.t, mt0: st.m.t, t1: null, mt1: null, how: null,
        shownT: null, heldT: holds ? st.t : null });
    }
    // a flowing beat reaches its freeze: from now the match is held exactly as an action beat holds it (held() is true; the clock
    // is left where it stands, as for an action beat that begins at a frame's start)
    function freeze(st) {
      const c = st.cur, r = st.beatLog[st.beatLog.length - 1];
      c.frozen = true;
      if (r && r.t1 == null && r.heldT == null) r.heldT = st.t;
    }
    // the first frame a beat's words are laid out: its log entry's shownT
    function noteShown(st) {
      const c = st.cur, r = st.beatLog[st.beatLog.length - 1];
      if (c && r && r.t1 == null && r.shownT == null && st.coach && st.coach.bubble && st.coach.beat === c.id) r.shownT = st.t;
    }
    function end(st, how) {
      const r = st.beatLog[st.beatLog.length - 1];
      if (r && r.t1 == null) { r.t1 = st.t; r.mt1 = st.m.t; r.how = how; }
      st.cur = null; st.bi += 1; st.lastEnd = st.t;
    }
    function pump(st) {
      for (let guard = 0; guard < 200; guard++) {
        const m = st.m, c = st.cur;
        if (c) {
          if (m.over) { end(st, 'end'); return; }
          if (c.kind === 'flow') { if (!c.frozen && st.t - c.t0 >= c.flow.freeze - 1e-9) freeze(st); return; }
          if (c.kind !== 'hold') return;
          const b = c.beat;
          if (isFn(b.until) && b.until(ctxOf(st))) { end(st, 'until'); continue; }
          if (typeof b.hold === 'number' && st.t - c.t0 >= b.hold - 1e-9) { end(st, 'hold'); continue; }
          return;
        }
        if (m.over || st.warm) return;
        const B = beats[st.bi];
        if (!B) return;
        const since = st.t - (st.lastEnd == null ? st.t0 : st.lastEnd);
        if (since < num(B.b.delay, 0) - 1e-9) return;
        if (isFn(B.b.when) && !B.b.when(ctxOf(st))) return;
        if (presses(B) && !possible(st, B.allow)) return;
        start(st, B);
      }
    }
    function tapPointOf(st) {
      const c = st.cur;
      if (!c || !st.s || st.m.over) return null;
      if (c.kind === 'continue') {
        const L = st.coach && st.coach.bubble && st.coach.beat === c.id ? st.coach.bubble.tap : null;
        return L ? { x: L.x + TAP_DX, y: L.y + 2 } : { x: 180, y: 300 };
      }
      if (!presses(c)) return null;
      const T = st.mode.targets(st.s), a = c.allow;
      if (a.type === 'play') return T.card(a.card);
      if (a.type === 'reroll') return T.reroll ? { x: T.reroll.x, y: T.reroll.y } : null;
      const k = TWC.slots.dockOf(st.m, 0).slots.indexOf(a.card);
      return k >= 0 ? T.lock(k) : null;
    }
    function autoPress(st) {
      const c = st.cur;
      if (!st.auto || !c || c.pressed || !st.s || st.m.over || (c.kind !== 'continue' && !presses(c))) return;
      if (st.t - c.t0 < autoWait - 1e-9) return;
      c.pressed = true;
      const p = tapPointOf(st);
      if (p) {
        st.pressing = true;
        try { onPointer(st, 'down', p.x, p.y); onPointer(st, 'up', p.x, p.y); } finally { st.pressing = false; }
      }
      if (st.cur === c) {
        // the tap did not land: press it directly
        st.autoMiss += 1;
        if (c.kind === 'continue') end(st, 'auto');
        else {
          const a = c.allow, dk = TWC.slots.dockOf(st.m, 0);
          const act = a.type === 'lock' ? { type: 'lock', slot: dk.slots.indexOf(a.card) } : a.type === 'play' ? { type: 'play', card: a.card } : { type: 'reroll' };
          st.pressing = true;
          try { send(st, act); } finally { st.pressing = false; }
        }
      }
    }

    // ---- the runnable
    function step(st, dt) {
      if (!st || !st.m) return;
      dt = clamp(num(dt, 0), 0, 0.25);
      if (st.pending) { const p = st.pending; build(st, p.seed); }
      st.t += dt;
      if (st.fade) {
        const k = st.t - st.fade.t0;
        if (!st.fade.swapped && k >= LOOP_FADE / 2) {
          st.history.push({ pass: st.pass, beats: st.beatLog, m: st.m });
          build(st, st.seed, { t: st.t, pass: st.pass + 1, history: st.history, fade: { t0: st.fade.t0, swapped: true } });
        }
        if (st.fade && st.t - st.fade.t0 >= LOOP_FADE) st.fade = null;
      } else if (loopSec != null) {
        if (st.doneT == null && (st.m.over || (!st.cur && st.bi >= beats.length))) st.doneT = st.t;
        if (st.doneT != null && st.t - st.doneT >= loopSec - 1e-9) st.fade = { t0: st.t, swapped: false };
      }
      pump(st);
      autoPress(st);
      st.mode.runnable.step(st.s, dt);
      if (st.error) { const e = st.error; st.error = null; throw e; }
      pump(st);
      layout(st);
      noteShown(st);
    }
    function onPointer(st, type, x, y) {
      if (!st || !st.s || st.fade) return;
      const run = st.mode.runnable, c = st.cur;
      if (st.m.over) { run.onPointer(st.s, type, x, y); return; }
      if (c && c.kind === 'continue') {
        if (type === 'down') {
          st.swallow = true;
          if (st.t - c.t0 >= TAP_GUARD - 1e-9) end(st, st.pressing ? 'auto' : 'tap');
        } else if (type === 'up') st.swallow = false;
        return;
      }
      if (st.swallow) { if (type === 'up') st.swallow = false; return; }
      run.onPointer(st.s, type, x, y);
      if (st.error) { const e = st.error; st.error = null; throw e; }
    }
    function draw(ctx, st, th) {
      if (!st || !st.s) return;
      st.mode.runnable.draw(ctx, st.s, th);
      ctx.save();
      try { drawCoach(ctx, st, th); } finally { ctx.restore(); }
      if (st.fade) {
        const k = st.t - st.fade.t0, a = c01(1 - Math.abs(k - LOOP_FADE / 2) / (LOOP_FADE / 2));
        if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 360, 640); ctx.restore(); }
      }
    }

    // ---- the coach's layout (computed in step; draw only reads it)
    function layout(st) {
      const prev = st.coach;
      const out = { mask: null, ring: null, hand: null, bubble: null, beat: null };
      st.coach = out;
      const m = st.m, c = st.cur;
      if (!st.s || m.over) return out;
      if (presses(c)) out.mask = { hole: pad(litRect(st, c.allow), 3) };
      else if (c && c.kind === 'continue') out.mask = { hole: null };
      else if (lockedNow(st)) out.mask = { hole: null };
      if (!c) return out;
      out.beat = c.id;
      // a flowing beat shows only the lit hole until its cue; then the ring, the hand and the words come in as a beat's do at its start
      const cue = c.kind === 'flow' ? c.flow.cue : 0;
      if (st.t - c.t0 < cue - 1e-9) return out;
      const b = c.beat, ctx = ctxOf(st), R = m.R;
      const say = textOf(b.say, R, ctx), sub = textOf(b.sub, R, ctx);
      const pt = b.point !== undefined ? b.point : presses(c) ? allowPoint(c.allow) : null;
      const ring = pointRect(st, pt, ctx);
      out.ring = ring;
      const age = st.t - c.t0, alpha = c01((age - cue) / FADE_IN);
      const pressK = st.auto && (c.kind === 'continue' || presses(c)) ? c01((age - (autoWait - PRESS)) / PRESS) : 0;
      if (say) {
        const BB = BUBBLE, inW = BB.w - 2 * BB.pad;
        const f = fit(null, null, say, inW, { size: BB.size, min: BB.min, lines: 2 });
        const fs = sub ? fit(null, null, sub, inW, { size: BB.subSize, min: BB.subMin, lines: 1 }) : null;
        const lh = f.size * BB.lh, slh = fs ? fs.size * BB.lh : 0, tap = c.kind === 'continue';
        const h = BB.pad + Math.min(2, f.lines.length) * lh + (fs ? BB.subGap + slh : 0) + (tap ? BB.tapGap + BB.tapH : 0) + BB.pad;
        const row = pickRow(st, prev && prev.beat === c.id && prev.bubble ? prev.bubble.row : null, h, ring);
        const y = BB.rows[row];
        const lines = f.lines.slice(0, 2).map((text, i) => ({ text, y: y + BB.pad + lh * (i + 0.5) }));
        const yAfter = y + BB.pad + Math.min(2, f.lines.length) * lh;
        const bub = {
          x: BB.x, y, w: BB.w, h, alpha, size: f.size, lines, row, fits: f.fits && (!fs || fs.fits),
          sub: fs ? { text: fs.lines[0] || '', size: fs.size, y: yAfter + BB.subGap + slh / 2 } : null,
          tap: tap ? { x: BB.x + BB.w / 2, y: y + h - BB.pad - BB.tapH / 2 } : null,
          tail: null,
        };
        if (ring) {
          const pc = centre(ring), tx = clamp(pc.x, BB.x + 26, BB.x + BB.w - 26);
          // a tail only when the point is near: at most BB.tailReach below or above the bubble (a far point is marked by the ring and the hand)
          if (pc.y > y + h && pc.y - (y + h) <= BB.tailReach) bub.tail = [tx - 9, y + h - 1, tx + 9, y + h - 1, tx + clamp(pc.x - tx, -14, 14), y + h + 11];
          else if (pc.y < y && y - pc.y <= BB.tailReach) bub.tail = [tx - 9, y + 1, tx + 9, y + 1, tx + clamp(pc.x - tx, -14, 14), y - 11];
        }
        out.bubble = bub;
      }
      // the hand: on the point; in self-play it presses the control (or the "Tap to continue" pill) at the end of the wait
      if (c.kind === 'continue' && st.auto && out.bubble && out.bubble.tap) out.hand = { x: out.bubble.tap.x + TAP_DX, y: out.bubble.tap.y + 2, pressed: pressK, alpha: alpha * c01((age - 0.5) / 0.3) };
      else if (ring) { const pc = centre(ring); out.hand = { x: pc.x, y: pc.y, pressed: presses(c) ? pressK : 0, alpha }; }
      return out;
    }
    function textOf(v, R, ctx) { const s = isFn(v) ? v(R, ctx) : v; return typeof s === 'string' ? s.trim() : ''; }
    function allowPoint(a) { return !a || a === 'continue' ? null : a.type === 'reroll' ? 'reroll' : a.type === 'lock' ? { lock: a.card } : { card: a.card }; }
    function litRect(st, a) {
      const P = st.mode.parts(st.s);
      if (a.type === 'reroll') return copyR(P.reroll.rect);
      const c = P.cards.find((x) => x.card === a.card);
      if (!c) return null;
      return copyR(a.type === 'lock' ? c.tab || c.lockHit : c.rect);
    }
    function pickRow(st, keepRow, h, ring) {
      const BB = BUBBLE, L = TWC.slotsView.layout;
      const lane = boardGeom(st).lane, ky = L.knot(st.s.view), knot = { x: lane.x0, y: ky - 16, w: lane.w, h: 32 };
      const soft = [[knot, 40], [L.gateRect(0), 8], [L.gateRect(1), 8], [L.rivalBox, 4]];
      const cost = (i) => {
        const r = { x: BB.x, y: BB.rows[i], w: BB.w, h };
        let p = ring && overlap(pad(r, 6), ring) ? 1000 : 0;
        for (const [q, v] of soft) if (overlap(r, q)) p += v;
        if (r.y + r.h > 498) p += 5000;
        return p;
      };
      if (keepRow != null && BB.rows[keepRow] !== undefined && cost(keepRow) < 40) return keepRow;
      const pc = ring ? centre(ring) : { x: 180, y: 260 };
      let best = 0, bc = Infinity, bd = Infinity;
      for (let i = 0; i < BB.rows.length; i++) {
        const p = cost(i), d = Math.abs(BB.rows[i] + h / 2 - pc.y);
        if (p < bc - 1e-9 || (Math.abs(p - bc) <= 1e-9 && d < bd)) { best = i; bc = p; bd = d; }
      }
      return best;
    }
    function tapPoint(st) { return tapPointOf(st); }

    runnable = {
      id: typeof cfg.id === 'string' ? cfg.id : 'learn',
      title: typeof cfg.title === 'string' ? cfg.title : 'Learning to play',
      length: 0,
      create(seed) { const st = {}; build(st, seedOf(seed)); return st; },
      step, draw, onPointer,
      caption(st) { const run = st && st.mode ? st.mode.runnable : null; return run && isFn(run.caption) && st.s ? run.caption(st.s) : ''; },
      events(st) { const run = st && st.mode ? st.mode.runnable : null; return run && isFn(run.events) && st.s ? run.events(st.s) : []; },
      cfg: cfgIn, learn: true,
    };
    DIRECTORS.set(runnable, { tapPoint, layout });
    return runnable;
  }
  const DIRECTORS = new WeakMap();      // runnable -> its internals (tapPoint, layout), for TWC.learn.tapPoint and coach.layout
  function internalsOf(st) { return st && st.dir && DIRECTORS.has(st.dir) ? DIRECTORS.get(st.dir) : null; }

  /* ------------------------------------------------------------------ the coach: points and drawing */
  const BUBBLE = Object.freeze({ x: 12, w: 336, pad: 11, r: 14, size: 15, min: 11, lh: 1.22, subSize: 12, subMin: 10, subGap: 2,
    tapGap: 5, tapH: 22, tapSize: 11, tailReach: 40, rows: Object.freeze([44, 124, 204, 284, 364]) });
  // The lane and the guard posts the coach points at, read from the session's own view (st.s.view.board: x0, x1, postRects), so a
  // board other than today's (a view made with a board, or under TWC.slotsView.boardLive.base) is followed. A view with no such board
  // falls back to TWC.slotsView.layout, today's. On today's board both sources give the same numbers.
  function boardGeom(st) {
    const L = TWC.slotsView.layout, v = st && st.s ? st.s.view : null, b = v && v.board;
    const lane = b && Number.isFinite(b.x0) && Number.isFinite(b.x1) ? { x0: b.x0, w: b.x1 - b.x0 } : { x0: L.lane.x0, w: L.lane.w };
    const posts = (side) => {
      const rs = b && b.postRects ? b.postRects[side] : null;
      return Array.isArray(rs) ? rs.map(copyR) : L.postsRect(side);
    };
    return { lane, posts };
  }
  function pointRect(st, p, ctx) {
    if (isFn(p)) p = p(ctx);
    if (p == null || p === false || !st || !st.s) return null;
    const L = TWC.slotsView.layout, s = st.s, mode = st.mode;
    if (typeof p === 'string') {
      const G = boardGeom(st), lane = G.lane;
      switch (p) {
        case 'reroll': return copyR(mode.parts(s).reroll.rect);
        case 'energy': { const e = mode.parts(s).energy; return union(e.number, e.pips); }
        case 'line': { const y = L.knot(s.view); return { x: lane.x0, y: y - 14, w: lane.w, h: 28 }; }
        case 'gate0': return L.gateRect(0);
        case 'gate1': return L.gateRect(1);
        case 'tower0': case 'tower1': { const tw = L.tower(s.view, st.m, p === 'tower1' ? 1 : 0); return { x: tw.x - 22, y: Math.min(tw.top, tw.y) - 4, w: 44, h: Math.abs(tw.y - tw.top) + 10 }; }
        case 'posts0': case 'posts1': { const rs = G.posts(p === 'posts1' ? 1 : 0); return rs.reduce((a, r) => union(a, r), null); }
        case 'zone0': return { x: lane.x0, y: L.zones.you.y0, w: lane.w, h: L.zones.you.y1 - L.zones.you.y0 };
        case 'zone1': return { x: lane.x0, y: L.zones.them.y0, w: lane.w, h: L.zones.them.y1 - L.zones.them.y0 };
        case 'rival': return copyR(L.rivalBox);
        case 'clock': return copyR(L.clock);
        case 'dock': return copyR(L.dock);
        default: return null;
      }
    }
    if (typeof p === 'object') {
      if (typeof p.card === 'string' || typeof p.lock === 'string') {
        const id = typeof p.card === 'string' ? p.card : p.lock, c = mode.parts(s).cards.find((x) => x.card === id);
        if (!c) return null;
        return copyR(typeof p.card === 'string' ? c.rect : c.tab || c.lockHit);
      }
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
        if (Number.isFinite(p.w) && Number.isFinite(p.h)) return { x: p.x, y: p.y, w: Math.max(1, p.w), h: Math.max(1, p.h) };
        return { x: p.x - 12, y: p.y - 12, w: 24, h: 24 };
      }
    }
    return null;
  }
  function rrPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawCoach(ctx, st, th) {
    const C = st.coach;
    if (!C || st.m.over) return;
    const D = TWC.draw, t = num(st.t, 0), pulse = 0.5 + 0.5 * Math.sin(t * 5);
    const gold = TWC.col(th, 'gold'), dark = TWC.col(th, 'dark');
    // the dock mask, with a hole round the lit control
    if (C.mask) {
      ctx.save();
      ctx.fillStyle = TWC.rgba(dark, 0.58);
      ctx.beginPath();
      ctx.rect(0, 500, 360, 140);
      const H = C.mask.hole;
      if (H) { ctx.rect(H.x, H.y, H.w, H.h); ctx.fill('evenodd'); } else ctx.fill();
      if (H) {
        ctx.strokeStyle = TWC.rgba(gold, 0.75 + 0.25 * pulse);
        ctx.lineWidth = 3;
        rrPath(ctx, H.x - 1, H.y - 1, H.w + 2, H.h + 2, 10);
        ctx.stroke();
      }
      ctx.restore();
    }
    // the ring round the point
    if (C.ring) {
      const R = C.ring, e = 3 + 3 * pulse;
      ctx.save();
      ctx.strokeStyle = TWC.rgba(gold, 0.55 + 0.4 * (1 - pulse));
      ctx.lineWidth = 2.5;
      rrPath(ctx, R.x - e, R.y - e, R.w + 2 * e, R.h + 2 * e, 10 + e);
      ctx.stroke();
      ctx.restore();
    }
    // the bubble
    const B = C.bubble;
    if (B && B.alpha > 0) {
      ctx.save();
      ctx.globalAlpha *= B.alpha;
      if (B.tail) TWC.shape.poly(ctx, th, B.tail, 'panel', { stroke: 'ink', lw: 1 });
      TWC.shape.rrect(ctx, th, B.x, B.y, B.w, B.h, BUBBLE.r, 'panel', { stroke: 'ink', lw: 1 });
      if (B.tail) {
        // cover the tail's seam with the bubble's own colour so the tail reads as part of it
        const T = B.tail;
        ctx.fillStyle = TWC.col(th, 'panel');
        ctx.fillRect(Math.min(T[0], T[2]) + 1.5, T[5] > B.y ? B.y + B.h - 3 : B.y + 0.5, Math.abs(T[2] - T[0]) - 3, 2.5);
      }
      const inW = B.w - 2 * BUBBLE.pad, cx = B.x + B.w / 2;
      for (const ln of B.lines) D.text(ctx, th, ln.text, cx, ln.y, { size: B.size, weight: 800, colourKey: 'ink', maxW: inW, glow: false });
      if (B.sub && B.sub.text) D.text(ctx, th, B.sub.text, cx, B.sub.y, { size: B.sub.size, weight: 700, colourKey: 'ink', alpha: 0.72, maxW: inW, glow: false });
      if (B.tap) D.pill(ctx, th, B.tap.x, B.tap.y, 'Tap to continue', { size: BUBBLE.tapSize, colourKey: 'gold', alpha: 0.8 + 0.2 * pulse });
      ctx.restore();
    }
    // the hand (fingertip on the point), bobbing while it waits
    const Hd = C.hand;
    if (Hd && Hd.alpha > 0) {
      const bob = Hd.pressed > 0 ? 0 : 3 * Math.sin(t * 4);
      D.hand(ctx, th, Hd.x + 2, Hd.y + 4 + bob, Hd.pressed, { alpha: 0.95 * Hd.alpha });
    }
  }

  /* ------------------------------------------------------------------ playing in memory */
  function run(cfgOrRunnable, opts) {
    opts = opts && typeof opts === 'object' ? opts : {};
    const base = cfgOrRunnable && cfgOrRunnable.learn === true && cfgOrRunnable.cfg ? cfgOrRunnable.cfg : cfgOrRunnable;
    const cfg = Object.assign({}, base || {}, { auto: opts.auto === false ? !!(base && base.auto) : true });
    if (opts.autoWait !== undefined) cfg.autoWait = opts.autoWait;       // director() vets it (a number, at least AUTO_WAIT_MIN)
    const r = director(cfg);
    const st = r.create(num(opts.seed, 1));
    const dt = num(opts.dt, TWC.STEP || 1 / 60), cap = num(opts.cap, 240);
    const taps = (Array.isArray(opts.taps) ? opts.taps : []).slice().sort((a, b) => num(a.t, 0) - num(b.t, 0));
    let ti = 0;
    for (let n = 0; n < 1e6 && st.t < cap - 1e-9; n++) {
      while (ti < taps.length && num(taps[ti].t, 0) <= st.t + 1e-9) { const p = taps[ti++]; r.onPointer(st, 'down', p.x, p.y); r.onPointer(st, 'up', p.x, p.y); }
      r.step(st, dt);
      if (isFn(opts.onFrame)) opts.onFrame(st, r);
      if (opts.untilLoop !== false && st.pass > 0) break;
      if (opts.untilEnd !== false && st.pass === 0 && st.endT != null && st.t >= st.endT + RESULT_SETTLE - 1e-9) break;
    }
    const first = st.history.length ? st.history[0] : { beats: st.beatLog, m: st.m };
    const endT = st.history.length ? null : st.endT;
    const marks = first.beats.map((b) => {
      // a flowing beat's still: MARK_LEAD after its words came up (or after it began, when they never did)
      let t = (b.kind === 'flow' && b.shownT != null ? b.shownT : b.t0) + MARK_LEAD;
      if (b.t1 != null) t = Math.min(t, Math.max(b.t0, b.t1 - dt));
      return { id: b.id, t, t0: b.t0, label: b.label };
    });
    if (endT != null) marks.push({ id: 'result', t: endT + RESULT_SETTLE, t0: endT, label: 'Result card' });
    return {
      st, r, marks, beats: first.beats, inputs: st.inputs, deals: st.deals, deck: st.deck, events: first.m.events, over: first.m.over,
      endT, t: st.t, refused: st.inputs.filter((x) => !x.ok).length,
    };
  }

  /* ------------------------------------------------------------------ the export */
  const learn = {
    SYSTEM, TRIAL, TRIAL_BY, GROUPS, BOOK, AUTO_WAIT, AUTO_WAIT_MIN, FLOW_CUE, FLOW_FREEZE, RESULT_SETTLE,
    names: 'current', trials: true, onNav: null, open: null, backdrop: null,
    nameOf, cards, rulesOf, ruleNumbers, strayNumbers, director, run, fit, estW,
    tapPoint(st) { const I = internalsOf(st); return I ? I.tapPoint(st) : null; },
    coach: {
      BUBBLE, fit, estW,
      layout(st) { const I = internalsOf(st); return I ? I.layout(st) : null; },
      draw(ctx, st, th) { if (st && st.coach) { ctx.save(); try { drawCoach(ctx, st, th); } finally { ctx.restore(); } } },
      pointRect(st, point) { return pointRect(st, point, null); },
    },
    nav(id) {
      const f = learn.onNav;
      if (!isFn(f)) return false;
      try { f(id); } catch (e) { /* the page's handler never stops the mode */ }
      return true;
    },
  };
  TWC.learn = learn;
})(globalThis);
