/* Tower slots: round three (concept sheet 7): slots-view.js, the one renderer for a TWC.slots match (TWC.slotsView), the shared
   play session every mode is built on, and the Rival picker (round one's plan .plans/ltw-concept-sheet-7.md, step 4; round two's
   plan .plans/ltw-sheet-7-round-2.md, step 4; round three's plan .plans/ltw-sheet-7-round-3.md, step 4, "The renderer
   (slots-view.js)"). Adapted from sheet 6's deal-view.js: the surface is the same under the new names, everything sheet 6 drew for
   the eight old cards is drawn as it was, and the cues of the rules header's PAGE CUE CONTRACT (rules-slots.js) are added. Four
   tabs, in the site's order: round3 "Round three", round3b "Softer wall", round2 "Round two" and base "Base". Round two
   (2026-11-24): the purple flame on every big unit, big Chargers drawn as two big sprinters with a flame trail, the Barricade's ring
   by the rules' reset; the cues of the cut rules (the Trap, the Charge glow) are gone. Round three (2026-11-26): the guards' strike
   (guardHit, see THE GUARDS); nothing else is new (the guard push pop already reads publicView guardPush and formats a fraction, the
   Barricade ring already reads its length from the rules). A classic script: nothing runs at load; it needs engine.js and
   rules-slots.js loaded first.
   Deterministic: no system random and no wall clock anywhere. Effects use TWC.fx (its own seeded TWC.rng) and TWC.hash. Every
   animation clock and every drawn position advances in update / step, never in draw, so a frame drawn straight after a seek
   shows exactly what a played frame shows (hint bubbles included). Draws in the Toybox look through the engine's kit (TWC.draw,
   TWC.path + TWC.paint, TWC.shape); it never reads a look id. It never writes match state: only TWC.slots.input (through send),
   TWC.slots.step and the bots change a match (in the driven mode, see below, only the driver does).
   Privacy: it reads the field and both sides' public state only: publicView(m) (cached once a rules tick in view.pub) or the
   same public fields on m.sides[i] (hp, units, tower, level, buff, last, played; m.pinned, m.push, m.guards, m.zone). The sheet 7
   public fields (shield, guardPush, garrison, posts, guardOut, guardHome) are read from publicView only. It never calls
   dockOf(m, 1) and never reads side 1's slots or lock. Events with private: true whose side is not 0 are skipped everywhere:
   never drawn, never put in s.fresh, never logged in runnable.events (visible()). No tab has a hidden card; a cardPlayed
   without a card name would give no event line.

   ============================================================================================================
   THE DOCK BUILDER'S SURFACE (read this, the plan and the rules header in rules-slots.js; nothing else needed)
   ============================================================================================================
   TWC.slotsView = { create, update, draw, layout, hitTest, session(cfg), preview, status, send, nope, kit, styles,
                     picker, FEEL, board(spec), BOARD_NEW, boardLive, boardFlag, wallAt(match, side), ahead(s, dk), aheadTap(s),
                     aheadShown(s, e), aheadDone(s) }   (board, BOARD_NEW, boardLive and boardFlag: THE BOARD below; wallAt: the
                     Barricade's wall on shove rules, see Barricade under WHAT THE VIEW ALREADY DRAWS; the four ahead names: SHOWN
                     AHEAD under "The tick" below)
   A mode builds its runnable with TWC.slotsView.session(cfg) and registers
       TWC.slotsModes = TWC.slotsModes || {};
       TWC.slotsModes[id] = { id, name, verb, runnable, status: TWC.slotsView.status, targets(state), text }
   The session does everything except the dock and the input: the start screen with the Rival picker, real-time ticking
   (0.1 s rules ticks), the Rival bot, the events to the view, one hint bubble at a time, the refusal ring, the result card
   (with the picker again and Play again) and capture auto-play (a host page can drop the start screen and the picker and
   take the result: see "The hosted mode" under cfg). A mode supplies its dock (y 500 to 640), its Rival readout (in
   layout.rivalBox, from publicView only), its pointer handling, its hints and its two stat lines.

   TWC.slotsView.session(cfg) -> runnable { id, title, length: 0, create(seed), step(s, dt), draw(ctx, s, th),
                                            onPointer(s, type, x, y), caption(s), events(s), status, send }
     length is 0 on purpose: TWC.mount then never stops stepping the session (a positive length would end it).
   cfg (all optional):
     system      'round3' | 'round3b' | 'round2' | 'base' | 'round4' | 'round4b' (the tab ids, SYSTEM_IDS; cfg.variant is
                 accepted as an alias; anything else means 'round3', the first id). The match is TWC.slots.create({ system, seed })
     slotAt(i)   optional (run 1 step 4): the centre { x, y } of your dock's slot i (0 to 2), where a card you play starts its flight
                 to your gate (FEEL.fly); default the dock's three slots, x 66, 180 and 294 at y 548
     styles      the Rival styles offered, each a style id string or { id, score } where score is the first-timer's percentage
                 against that style on this tab (the dock's FACTS). A dot shows on a chip only when its score is given: easy
                 (70 or more, green), even (40 to 69, gold), hard (below 40, red), with a one-line legend. Unknown ids are
                 dropped; missing or empty = all nine without dots. The chips always appear in the table's order and groups
                 (see "Rival styles"). The plan offers all nine on every tab
     rival       the default selection (a style id; default 'mix'). The URL's ?rival=<id> reaches the session as the global
                 TWC.rival (see site.js); create(seed) reads it: in play TWC.rival is the starting chip when this tab offers
                 it, else cfg.rival, else 'mix'; in capture mode it is the Rival (any of the nine ids; default 'mix')
     seed        the match seed when create(seed) gets no number (the site calls create(1))
     id, title   runnable id (default 'slots-<system>') and title; title is also the name pill on the start screen
     startSub    one short line at the bottom of the start panel (for example 'Tap a card to play it')
     init(s)     called on every new match (create and Play again): put your per-mode state in s.ui (only there)
     step(s, dt) called every frame after the ticks, the events, the view update and the hints: advance YOUR animation
                 clocks here (never in drawDock); read s.fresh for this frame's new events
     drawDock(ctx, s, th)   draw your dock in y 500 to 640 and your Rival readout in layout.rivalBox; pure: read s, s.m, s.ui,
                 TWC.slots.dockOf(s.m, 0) and TWC.slots.publicView(s.m); never dockOf(s.m, 1); never change state here. The
                 session has already painted a plain dock panel (layout.dockInner) unless cfg.dockBase === false. It is called
                 on the start screen and on the result card too (the start panel stops at y 494, so the dock stays visible
                 under it; the result card covers it)
     onPointer(s, type, x, y)   'down' | 'move' | 'up' in logical 360 x 640 units, only while the match is running (see
                 "Pointer routing")
     viewOpts(s) -> null | { highlight, hand, pressed }   extra options for the field this frame (pure; called from draw).
                 Other keys are ignored
     hints(s) -> { id?, text, sub?, target?, max?, again?, dur?, hand? } | null   asked every frame while running
     stats(s) -> [line1, line2]   the two lines on the result card; asked once, on the frame the match ends
     flyTo       { x, y }: where your Overclock badge lands (the dock's own Overclock widget); default flyTo[0]
     autoStart   true: no start screen (and no picker), the match runs from create against s.rival
     dockBase    false: the session does not paint the dock panel
     board       THE BOARD (below): handed to every create of the session's view (Play again and restarts too); absent is
                 the house board (boardLive.base, today's board while it is null); an explicit null or {} is today's

   The hosted mode (opt in, for a page that runs the match inside its own app; plan .plans/ltw-tower-slots-full-ui.md, step 1).
   A global TWC.host, read where TWC.rival and TWC.capture are read: every time a match is created (create(seed) and every
   restart). It counts only when it is a non-null object; in capture mode (TWC.capture true) it is ignored entirely. Unset,
   nothing in the session changes: the same frames, the same routing, the same state fields, the same picker(s).
       TWC.host = {
         rival,      // a Rival style id (any of the nine, offered by cfg.styles or not); unknown or missing means 'mix'
         seed,       // optional: the match seed when a finite number (rounded, at least 1, as create(seed) does); else the
                     // seed create was given. A restart is always on the old seed + 1
         mods,       // optional object, passed to TWC.slots.create({ system, seed, mods }) (mods.R overrides rules)
         bot,        // optional function (m) -> the Rival's bot for the match m just created (TWC.host.bot below); else the
                     // style's bot, as before
         buttons,    // optional [{ id, label }] (strings, non-empty): one or two; entries without both are dropped, more than
                     // two keeps the first two, none left gives the default [{ id: 'again', label: 'Play again' }]. An array
                     // is copied at create and never read again. Or a function (result) -> [{ id, label }] for buttons that
                     // depend on the outcome: the session holds no buttons while the match runs, and on the end frame,
                     // right after onEnd, calls it once with the result (the host as this) and passes what it returns
                     // through the same filter and layout; a throw gives the default. A restart resolves again at its end
         onEnd(result),          // optional: called once from step (never from draw) on the frame the match ends
         onButton(id, result)    // optional: called on a 'down' on a result button once the card has settled
       }
       result = { won: true | false | null (a draw), hp: [yours, theirs] (gate HP, never below 0), time (the match's end
                  time, seconds), rival (the style played), seed (the match seed), system (the tab id) }
       On the end frame, in this order: s.host.result is set, onEnd(result) is called, then a buttons function is resolved.
     Hosted: no start screen and no picker; the match runs from create against host.rival. The result card keeps everything
     above the picker (the banner, the pills, the lines, the stats) and draws the host's buttons where the picker and Play again
     were: one button where Play again is (layout.again), or two stacked, the first on top in the primary colour and pulsing
     like Play again, the second under it in a quieter colour (iron), at layout.again's place; every button 180 x 50, its label
     fitted to the width. A throwing onEnd or onButton is caught (its message kept in s.host.error) and the session goes on.
     TWC.host.name (optional, a non-empty string; trimmed) is shown wherever the Rival style's name is shown: the HUD beside the
     "Rival" pill (view opts.rivalName), the result card's "Rival: <name>" pill (shortened with "..." to fit) and the caption.
     result.rival stays the style id. Without it, the style's name as before.
     TWC.host.card (optional; sheet 8's result card plan, .plans/ltw-slots-sheet-8-result-card.md, step 1): the host page draws the
     result card itself. Only the value false counts (anything else, or no key, is today's session), for any hosted session, driven
     ones included; it is kept as s.host.card false, a key added only when given. With it: the session draws nothing of the result
     card (no wash, panel, banner, pills, lines, stats or buttons); the end effects (confetti, dust), the line's sweep and onEnd are
     as before. Once the match is over every touch is ignored (no tap sound, no onButton, no restart). picker(s) once over gives
     where 'result' and buttons []. The result (handed to onEnd and kept in s.host.result) gains lines { how, hp }: how is the
     sentence of how the match ended ("They broke your gate.", "Time up: your gate had more HP."), hp the sentence today's card
     draws for the two gates ("Your gate 70 HP, theirs 0 HP", with the card's decimals and shield rules; one function draws both).
     A page times its own card from s.overT (s.t when the end was shown: see THE END ON SCREEN; on a gate break that is when the gate
     falls on screen, not the rules' end) and s.t, as the session's card does (CARD_DELAY 2.0 s, then CARD_IN 0.4 s to scale in; kit
     CARD_DELAY, CARD_IN). Without card false the result has no lines key and nothing above changes.
     TWC.host.bot (optional; plan .plans/ltw-tuner-levels-into-game.md, step 1, 2026-12-19): the host makes the Rival's bot. It counts
     only when it is a function and the host is not driven (a driven session makes no Rival); it is kept as s.host.bot, a key added
     only when given. The session calls it exactly once per match it creates (at create and at every restart), right after creating
     the match, as bot.call(TWC.host, m). A return that is an object with a think function is the Rival (s.cpu): it thinks on
     TWC.slots.sideView(m, 1, pub) every rules tick, as the style's bot does, and the restart keeps it. A throw (its message kept in
     s.host.error) or any other return gives the style's bot, TWC.slots.makeBot(m, host.rival, 1), as without the key. s.rival,
     s.played and result.rival stay host.rival (the style id). Any other value, or no key: no bot key, and nothing changes.

   The driven mode (opt in, an addition to the hosted mode, for a page whose match runs somewhere else, such as online play;
   plan .plans/ltw-tower-slots-pvp.md, step 1). It counts only when TWC.host is a hosted object (above; never in capture mode)
   and TWC.host.driver is an object with the functions match, advance, clock and send (note optional); anything else is an
   ordinary hosted session. Without a driver nothing changes: hosted and unhosted sessions draw, route and keep state as before.
       TWC.host.driver = {
         match(),      // the match to show now (a TWC.slots match: side 0 is drawn at the bottom as "you")
         advance(dt),  // called once a frame from step, first thing, with the frame's dt (screen seconds, clamped to 0..0.25)
         clock(),      // the match seconds to draw with (s.mt); it may stop while the driver waits
         send(action), // your tap ({ type: 'play', card } | { type: 'reroll' } | { type: 'lock', slot }) -> true if taken
         note()        // optional: a short line to show ('' for none), for example 'Waiting for opponent'
       }
     What the session calls, and when: at create, match() once (the session's match; it must give an object with two sides
     and an event list, else create throws), then clock() and note(). Every frame in step, before anything else reads the
     match: advance(dt) once, match() (s.m becomes what it returns), clock() and note(); then the usual frame on that match
     (its new events from the session's cursor into s.fresh and the log, the view update, the end, the hints, cfg.step).
     send(action) only from TWC.slotsView.send while the shown match runs, with a fresh copy of the action holding only its
     known fields. Never from draw. A throw from any of them is caught, its message kept in s.host.error, and the frame goes on
     with the last good match, clock and note ('' after a throw); a match() that is not a match keeps the last one, a clock that
     is not a finite number keeps the last s.mt, a note that is not a string is ''.
     What the session does not do when driven: create a match (host.seed and host.mods are not read), make or ask a Rival bot
     (s.cpu is null), call TWC.slots.step, input, sideView or makeBot, advance its own tick clock, or restart: the default
     "again" button does nothing unless host.onButton is a function (then it gets the tap, as any button does). The match runs
     from create (no start screen, no picker); onEnd, the result card and the buttons work as in the hosted mode, on the shown
     match, side 0 being you: result.seed is the shown match's seed (m.seed at create), result.rival the host's style id
     (host.rival, else 'mix'; a driven host may leave it out).
     What a shown match must provide: whatever the rules' own match has that the view, the dock and publicView read (sides
     with hp, units, tower, slots; line, push, guards, zone, pinned, late, over, t, R, events; TWC.slots.publicView and
     dockOf(m, 0) must work on it). It may be the same object refreshed in place, or a new object every frame or tick with new
     side, unit and event objects: the view keeps its figures by unit id (u.id) and the session reads every match field
     afresh each frame, so only the ids, the event order and the rules' time m.t (a new tick is a change of m.t) must carry
     over. The event list only grows (the event at index i stays that event); a shorter list starts the view over. One match
     for the session's life; once over it stays over (the end frame runs once). A match handed over already under way
     (m.t > 0) has its past events skipped by the session and the view alike.
     The note: when note() gives a non-empty string, it is drawn as one small gold pill centred under the clock (centre y 45,
     at most 160 wide, shortened with "..." to fit), over the field and the dock, under the hint bubble, the refusal ring and
     the result card; '' or no note function draws nothing. Under the calm look (THE CALM BATTLE below) the pill is drawn lower,
     centre y 67 (CALM_NOTE_Y), so its rect clears the Rival gate's lifted HP bar and the clock pill; without calm it is as above.
     A driven host with card: false is a hosted one with card: false (above): no result card, no touch once over, result.lines.

   The state s (one object per mount; Play again rebuilds it in place, so never keep a reference to an old s.m):
     s.m        the match (TWC.slots.create). Read it, TWC.slots.publicView(s.m) or your own TWC.slots.dockOf(s.m, 0). Change
                it ONLY through send(s, a). Driven: what driver.match() gave this frame (it may be a new object every frame, so
                read it afresh; never keep a unit or event object across frames, keep ids)
     s.system   the tab id (s.variant is the same string)        s.seed   the match seed
     s.rival    the selected Rival style id ('mix', 'rareHunter', ...). A chip touch changes it on the start screen and on the
                result card. Read it; never write it
     s.played   the style the current match is played against (s.rival as it was when the match started)
     s.styles   the offered styles: [{ id, name, group, how, score (number or null) }] in table order
     s.view     the renderer's view (TWC.slotsView.create); s.view.pub is publicView(s.m) as of the last rules tick
     s.cpu      the Rival: TWC.slots.makeBot(s.m, s.rival, 1), rebuilt whenever a match starts (Play, Play again, capture).
                Before Play it is built on the default chip and never thinks. Driven: null (no bot is made). Hosted with a
                host.bot function: the bot it returned for this match (else the style's bot), never rebuilt by the restart
     s.auto     capture mode only: TWC.slots.makeBot(s.m, 'human', 0), the auto player for side 0 (else null)
     s.capture  TWC.capture as read at create
     s.t        screen seconds since create (always runs; use it for pulses, press animations and kit.rim's shine)
     s.mt       the smooth match clock: real seconds since the start, frozen at the end. s.m.t (the rules' time) trails it by
                less than one 0.1 s tick. Driven: driver.clock() as read this frame (it may stop while the driver waits)
     s.started  false on the start screen        s.overT  s.t when the end was shown (the first step with s.m.over set and
                s.view.overAt set; null before, so null for up to END_WAIT s after s.m.over: see THE END ON SCREEN)
     s.fresh    the rules' events that arrived this frame (an array, oldest first), the Rival's private events left out: your
                own private events (deal, offerTaken, lock) are in it, side 1's never. s.m.events holds them all; if
                you scan it yourself, skip private events of side 1
     s.fx       an effects layer drawn over your dock (TWC.fx.burst / text / ring / fly on it); the view has its own for the
                field
     s.ui       your scratch object (fill it in cfg.init)
     s.ptr      { down, x, y, id, t0 }: the session's record of the thumb. Set s.ptr.id in your onPointer to name the control
                held (a card id, 'reroll', 'lock0', ...) and clear it (null) when the thumb slides off; the session resets it on
                every 'down'. The field echoes it (view option pressed: your gate glows gold); a touch on no control (s.ptr.id
                null) shows nothing
     s.stats    the card lines from cfg.stats, once over        s.log  recent event lines (runnable.events)
     s.host     hosted only (the key is absent otherwise): the host as read at create { src (the TWC.host object), rival, seed,
                mods, buttons [{ id, label, rect }] (empty until the end frame when the host's buttons is a function), buttonsFn
                (that function, else null), onEnd, onButton, ended, result, error }, plus name (only when TWC.host.name is a
                non-empty string), card (false, only when TWC.host.card is false), bot (only when TWC.host.bot is a function
                and the host is not driven) and, driven only, driver (the TWC.host.driver
                object) and note (the driver's note as read this frame, '' for none); seed and mods are null when driven. Read it;
                never write it
   Everything else on s belongs to the session (s.pub, s.pick, s.hint, s.nopeI, s.evCur, ...).

   Sending an input: TWC.slotsView.send(s, action) -> boolean (also runnable.send). Three actions, passed straight to
   TWC.slots.input for side 0: { type: 'play', card } (a card in your dock's options), { type: 'reroll' } (pays
   dockOf().rerollCost; every unlocked slot gets a new card) and { type: 'lock', slot } (slot 0, 1 or 2 holding a card: lock it,
   move the lock there, or release it when it is the locked slot; slot -1 releases). It applies the action at once (so it counts
   on the next 0.1 s tick) and returns what input returned (false = refused, nothing changed; the rules count every refusal in
   s.m.sides[0].refused, an unknown type included). It returns false, and reaches nothing, before the start, after the end and
   in capture mode (the auto player owns side 0 there). Driven: it returns driver.send(a) === true (a being that fresh copy of
   the action with only its known fields) and does nothing else (no input, no publicView kept); a throw is false (a session with
   s.ahead, whose driver offers lead(), first checks the tap against the shown dock: SHOWN AHEAD under "The tick"). The reason for a refused play is TWC.slots.whyNot(s.m, 0, card): null |
   'over' | 'card' | 'notOffered' | 'full' | 'raid' | 'energy' (the page's words: 'energy' "Need <cost>" with the cost from
   dockOf(s.m, 0).options, which on round two and three is what a tap spends now, doubled for a big play, 'full' "Army full";
   'raid', round three's tabs only, a held Barricade outside a raid, its option carrying needs: 'raid', is the dock's "Only when
   raided" and comes before 'energy'). Re-roll and lock have no
   whyNot: read dockOf(s.m, 0).canReroll / rerollCost, and .slots / .lock (a lock on an empty slot is refused).
   One tap is one send; nothing in the session rewards a faster tap.
   Showing a refusal: TWC.slotsView.nope(s, rectOrPoint, reason) draws a shaking red ring round the rect (a point becomes a
   48 x 48 rect) with the reason in a pill above it for 1.1 s (a rect in the dock gets its pill just above the dock, x kept left
   of 240 so it clears the "You" pill); TWC.slotsView.kit.shakeX(s) gives the matching sideways offset for 0.5 s so you can shake
   your own control too.
       if (!TWC.slotsView.send(s, { type: 'play', card: 'giant' })) TWC.slotsView.nope(s, giantRect, 'Army full');
   Reading events: s.fresh in cfg.step (every visible event exactly once, oldest first). In capture mode the auto player's inputs
   go straight to the rules, so draw press feedback from the state and from s.fresh (cardPlayed events with side 0, your own
   lock and deal events), not only from your onPointer.

   The tick (DRIVING A MATCH BY HAND in rules-slots.js): every 0.1 s of match time the session takes pub = publicView(s.m) as it
   stood before this tick's taps (send keeps that view at the first tap after a tick; else it is taken at the tick), the Rival
   thinks on sideView(s.m, 1, pub) (every tick: a bot keeps a ring of views), your taps have already been applied by send, then
   TWC.slots.step(s.m). In capture mode the auto player thinks first on sideView(s.m, 0, pub), then the Rival on sideView(s.m, 1,
   pub), then the step: exactly runMatch, so a capture match equals TWC.slots.playMatch(system, 'human', rival, { seed }) event
   for event. Driven: none of this. The session keeps no tick clock of its own and never ticks; each frame it calls
   driver.advance(dt) once (the driver steps what it may), then shows driver.match() and takes s.mt from driver.clock(). A new
   rules tick, for the view, is a change of the shown match's m.t.

   SHOWN AHEAD (2026-12-16, plan .plans/ltw-online-tap-feel.md, Contract A): online a tap applies about 0.6 to 0.7 s after the
   finger; a driven session can draw it at once. Opt-in three times over: a host, a driver, and a driver with lead().
     lead()       optional driver function (driverOf does not require it, like note): the seconds from now until a tap sent now
                  shows its effect
     s.ahead      set by create only when driven and typeof driver.lead === 'function' (never in capture mode, never without a
                  driver): { list, n, inputs, refused, done, shown, tap, at(slot) }, inputs and refused read from m.sides[0]. Every
                  other session has no s.ahead key and runs exactly the code it ran before
     send         with s.ahead, driven: tap = null; lead = driver.lead(). Not a finite number above 0 (a throw included): today's
                  path, straight to driver.send (any type passed on as before); a tap the driver took pushes a hidden item { id,
                  type, card, slot, hidden: true } (no tile, no look, tap stays null). Else a pre-check against ahead(s, dockOf(s.m,
                  0)): play needs an option for that card with playable true; reroll needs canReroll; lock needs slot -1, or 0 to 2
                  holding a card, and while a Re-roll that is not hidden is in the list only the locked slot or -1; any other type
                  fails. A failed pre-check returns false
                  and calls nothing on the driver. Then driver.send(a) === true, else false. Then the item { id, type, card, slot,
                  big, cost, t0: s.t, lead } is pushed (play: the option's slot, big and cost; reroll: cost dockOf's rerollCost,
                  slot -1; lock: cost 0) and kept as tap; a play (FEEL.fly on) puts its fly tile in view.flies now, the same tile
                  the cardPlayed event makes, with dur max(FEEL.fly.dur, lead) and ahead: id. The tap's sound plays as before
     step         right after driveFrame and before the new events are read: how far m.sides[0].inputs and .refused rose since the
                  last frame (a fall: the match was replaced, the list is emptied) resolves that many items from the front, in
                  order: accepted when nothing was refused, refused when nothing was accepted, else accepted only when an unclaimed
                  new event of side 0 fits it (cardPlayed with that card, reroll, lock; each event claimed once). Accepted: its
                  event goes into this frame's shown, done gets { id, type, card, slot, ok: true }, the tile stays. Refused: its
                  tile is taken away, ok: false. A shown item older than lead + 2 s stops being shown: its tile is taken away, done
                  gets ok: null (no shake: the real state simply shows again), and it stays in the list as hidden: true until its
                  count arrives. Hidden items (A4b) keep the counts matched to the taps: taken off by count, a hidden item claims no
                  event and makes no done entry, so that play, Re-roll or lock shows the ordinary way (the event's own tile and the
                  dock's look). Once the match is over the list is emptied
     feelEvent    your cardPlayed that is in shown starts no second tile
     ahead(s, dk)       dk itself with no s.ahead or no item that is not hidden; else a new object: for each item that is not
                        hidden, in order, play empties
                        slots[slot], removes that slot's option, lowers energy by cost and frees the lock if it was there; reroll
                        lowers energy by cost and removes every option outside the locked slot; lock sets lock to -1 (slot -1 or
                        the locked slot) or to slot. Then energy is at least 0, an option costing more than the energy left is a
                        copy with playable false, canReroll = energy >= rerollCost. Changed arrays and options are copies; the
                        rules' own objects are never written; nothing is cached
     aheadTap(s)        the item the last send pushed, or null      aheadShown(s, e)  true when e is in this frame's shown
     aheadDone(s)       this frame's done ([] with no s.ahead)
   The dock (slots-dock.js) reads its dock through ahead, plays a tap's look on the tap (aheadTap) and not again on the event
   (aheadShown), and shakes a late refusal (aheadDone, ok false).

   Pointer routing (the session's onPointer):
     start screen   a 'down' on a style chip selects it (s.rival; nothing starts); a 'down' on Play (layout.play) starts the
                    match against s.rival (the 'move' and 'up' of that touch are swallowed, never passed to the mode). Any other
                    touch does nothing. The mode gets nothing.
     while running  every 'down', 'move', 'up' goes to cfg.onPointer
     result card    once the card has settled (1.8 s after the end): a 'down' on a chip selects that style and keeps the result
                    up; a 'down' on Play again (layout.again) starts a new match at once with seed + 1 against s.rival (no start
                    screen; its 'up' is swallowed). Other touches are ignored.
     hosted         (TWC.host) there is no start screen. While running, as above. On the result card, once it has settled (the
                    same 1.8 s): a 'down' on a host button (s.host.buttons: the array's, or what a buttons function returned
                    on the end frame) calls host.onButton(id, result) once if it is a function; with no
                    onButton, the button 'again' restarts at once on seed + 1 against host.rival, still hosted (its 'up' is
                    swallowed, as Play again's); any other button does nothing. Before the card has settled, and anywhere off
                    the buttons, nothing happens. With TWC.host.card false, once the match is over every touch is ignored
     driven         (TWC.host.driver) as hosted, except that with no onButton the button 'again' does nothing either (the
                    driver owns the match; the session never restarts it). While running every touch goes to cfg.onPointer,
                    whose sends reach the driver
     capture mode   nothing is routed (the match plays itself)

   The picker's geometry for targets(state): TWC.slotsView.picker(s) -> { where, chips, play, again } where
     where   'start' (the start screen), 'result' (the result card, once the match is over) or null (running)
     chips   [{ id, name, group, how, score, rect { x, y, w, h }, selected, live }] for every offered style. rect is the chip
             as drawn (32 px tall, 102 wide, 6 apart; a touch counts 3 px around it). The nine chips sit in four rows: Natural
             (3), Simple (3 then 2), Hard (1); start screen y 110 to 311, result card y 248 to 449. On the start screen and on
             the result card the rects are where the chips are; while running the start screen's rects are given with live
             false. live is true when a touch there selects it now (start screen; result card once it is up)
     play    the Play rect on the start screen (layout.play), else null
     again   the Play again rect once the result card is up (layout.again), else null
   So targets(s).style(id) = the centre of the chip with that id (kit.centre(rect)), or null when the tab does not offer it;
   targets(s).play = kit.centre(layout.play); targets(s).again = s.m.over ? kit.centre(layout.again) : null.
   Hosted (TWC.host): while running { where: null, chips: [], play: null, again: null, buttons: [] }; once over { where:
   'result', chips: [], play: null, again: null, buttons: [{ id, label, rect }] } (the rects as drawn; they count once the
   card has settled; with a buttons function, the ones it returned on the end frame, resolved before the card shows; with
   TWC.host.card false, buttons [] once over). Not
   hosted, the shape above is unchanged (no buttons key).

   Hints: return one hint object or null from cfg.hints(s), every frame. The session shows one bubble at a time:
     id      the hint's identity (default its text); counts and repeats are per id
     text    the main line (short: it must fit 204 px at 14 px)      sub  a second, smaller line (optional)
     target  { x, y } a point to ring (a pulsing gold ring is drawn there over your dock, shrunk so it stays on the canvas), or
             { x, y, w, h } (x, y the centre) for a pulsing rounded ring round that rect; the bubble's tail points toward x, y.
             hand: true also draws a tapping hand at the target
     max     how many times this id may show in a match (default 2)    again  seconds before the same id may show again
             (default 12)    dur  seconds one showing lasts (default 5)
     A bubble stays at least 2.5 s, then gives way when you return a different hint or null. 0.8 s gap between bubbles. The
     bubble (x 64 to 296, 32 px tall, 48 with sub) sits in one of three slots (centres y 140, 235, 330), the one farthest from
     the line; when the line comes within 95 px it fades out and back in at the farthest slot. So it never covers the line
     marker, a gate, your guard posts or the dock (in the top slot it can pass over the Rival's posts, y 102 to 138). In capture mode hints show as usual. A hint about the guards can point the
     field at them with viewOpts' highlight { part: 'posts' } (side 0's four posts) or { part: 'guards' } (side 0's guards at
     the line).

   Helpers: TWC.slotsView.kit = {
     inRect(x, y, r), centre(r), fmtClock(seconds), fmtN(n) (one decimal at most: 3, 1.5), clamp, c01,
     pressK(s, t0, dur) (1 at t0 falling to 0 after dur: a press squash), shakeX(s),
     rarity(cardId, match?) -> 'common' | 'uncommon' | 'rare' (from the match's rules, else the rules file's),
     rarityKey(rarity) -> the rim's palette key: 'ink' (common), 'crystal' (uncommon, purple), 'gold' (rare),
     rim(ctx, rect, rarity, t, th?, radius = 10) draws a card's rarity rim ON the rect's edge, after the card's face: common a
       plain thin ink edge; uncommon a thick crystal rim; rare a thick gold rim, a glint riding its top edge and a pale shine
       sweeping across the card every 2.6 s of t (pass s.t: a clock that advances in step). th defaults to the current look
       (TWC.look()). Use it on every card you draw, the Rival's last-card chip too,
     cardIcon(ctx, cardId, x, y, size, th?, side?, big?) the card's small picture centred on x, y in a box about size px square
       (the same pictures the view's buff timers use): brute the brute; giant a bigger brute with a gold crown; chargers two
       runners; rally a gold banner with "x2" (the rules' multiplier); march the boot gem; upgrade a War Tower with a gold up
       arrow; overclock a gold clock with a bolt; spark a lightning bolt; (sheet 7) garrison a guard behind his big shield with a
       "+" badge; gshield a blue shield plate; barricade a timber palisade; bombard (2026-12-09) an iron cannonball with a lit fuse and a gold burst. Any other id draws a plain grey disc. side 'you'
       (default) or 'foe' (or 1) colours the figures. big true (round two's big version): brute, giant and spark drawn a size
       bigger, chargers as two bigger runners; draw kit.flame behind it first. Sizes 24 to 48 read well. With looks worn and a
       UI in force the five figure pictures come from the look of the side asked for (see THE UI),
     flame(ctx, x, y, size, t, th?, alpha?, seed?) (round two) the purple flame the field draws behind every big unit, the same
       function: x, y the centre of the body it wraps, size that body's width in px (it spans about 1.8 x size across, rises
       about 1.3 x size above y, embers to 1.5 x, and closes 0.6 x size below y), t a clock that advances in step (s.t), alpha
       0..1, seed any number (a slot index) so two flames flicker apart. In the theme's crystal colour. For a big card's
       picture: kit.flame(ctx, px, py, 0.6 * iconSize, s.t, th, 1, slot), then kit.cardIcon(..., iconSize, th, 'you', true),
     padlock(ctx, x, y, size, locked, th?) (sheet 7) a padlock centred on x, y about size px tall: locked = closed, gold body
       and shackle down; open = iron body, the shackle lifted and swung aside. For the dock's lock tab,
     cardName(cardId) -> 'Brute', 'Chargers', 'Rally', 'Quick march', 'Tower upgrade', 'Overclock', 'Giant', 'Spark',
       'Guard' (the id stays garrison), 'Gate shield', 'Barricade' (any other id: the id itself); CARD_NAMES the same as a table,
     SHIELD_KEY 'shield': the palette key the view draws the Gate shield in (bar, plate, chips),
     guard(ctx, th, x, y, o?) (run 1) the field's guard, the same drawing: x, y the centre of his body; o { side 'you' (default) or
       'foe' (or 1), scale (1), alpha (1), phase (0: his bob, as on the field) },
     crown(ctx, th, x, y, scale?, phase?) (run 1) the Giant's gold crown as the field draws it over the engine's brute: x, y the
       centre of that brute's body, scale the brute's scale (default 1; the field's Giant is 1.55), phase its walk phase (the bob),
     FEEL the feel pass's table (see THE FEEL PASS; the same object as TWC.slotsView.FEEL),
     GATE_STAGES, gateStage(hp, max, broken), gateDamage(ctx, th, x, y, stage, o) (pack sheet v2) the gate stages: see THE GATE
       STAGES,
     gateNum(hp) (NO TIME LIMIT, 2026-12-08) the whole number a gate reads: ceil(hp) while hp is above 0 (never 0), 0 at 0 (the
       field's gate bar and the result card's HP line); gateShown(hp) the HP the view hands engine.js draw.gate for that number;
       GATE_BAR the bar fill's rectangle in the gate's frame and its least width while the gate lives ({ x -42, dy -4, w 84, h 12,
       min 3 }),
     lateX(m) (the same day) the live gate damage multiplier the HUD shows: 1 before m.late, then TWC.slots.lateMult(m) (2, and on
       the open tabs 3 from 2:00, 4 from 3:00 ...), never below the rules' late.mult once late; lateBanner(mult) the step's banner:
       'DOUBLE DAMAGE' (2), 'TRIPLE DAMAGE' (3), 'DAMAGE x4' and up,
     button(ctx, th, x, y, w, h, label, o), bar(ctx, th, x, y, w, h, frac, key, o), pill(ctx, th, x, y, label, o) (the UI pack)
       TWC.draw's button, bar and pill that ask th.pieces first: see "The pieces" under THE UI,
     UP_POP (GUARDS STOP AT THE MIDDLE, 2026-12-08) the "Tower up!" pop's numbers, frozen,
     END_WAIT, CARD_DELAY, CARD_IN (THE END ON SCREEN, 2026-12-08) the end's timings in seconds: the most the shown end waits on a
       gate's break (0.6), the shown end to the result card (2.0), the card's scale-in (0.4) }
   TWC.slotsView.status(s) -> { started, over, result: 'win' | 'lose' | 'draw' | null, t: s.m.t }.

   Rival styles: TWC.slotsView.styles = [{ id, name, group, how }] in this order (groups Natural, Simple, Hard):
     mix "Mix", reactor "Reactor", planner "Planner" (Natural); rareHunter "Rare hunter", coinFlip "Coin flip", armyOnly "Army
     only", buffsOnly "Buffs only", firstCard "First card" (Simple); adaptive "Best bot" (Hard). how is the one-line "how it
     plays" the picker shows for the selected chip. The ids are TWC.slots.STYLES plus 'adaptive'; each is a TWC.slots.makeBot
     spec.

   LAYOUT (TWC.slotsView.layout; logical 360 x 640, rects are top-left { x, y, w, h })
     dock { 0, 500, 360, 140 }            the mode's; the view draws nothing in it (except opts.hand, if asked, and Overclock's
                                          clock badge landing at flyTo[0])
     dockInner { 6, 506, 348, 128 }       the panel the session paints there
     rivalBox { 4, 38, 96, 64 }           left free for the mode's Rival readout (card backs for what it holds, its energy, its
                                          shield if any, its last card chip, its Tower level); the Rival's Overclock badge lands
                                          on its centre (flyTo[1]). The Rival's guard posts sit just under it (x 43 to 99 from
                                          y 102): keep the readout inside its box
     hud { 0, 0, 360, 36 }: clock pill centred (180, 18) (clock { 140, 5, 80, 26 }), counting up to the rules' cap (m.R.timeCap,
                          2:00; 10:00 on the open tabs, round4 and round4b); a "Rival" pill at (31, 18) with the Rival's style
                          name beside it (x 62 to 136); "Damage x" + the live multiplier (lateX: "Damage x2", and on the open
                          tabs "Damage x3" from 2:00 and so on) at (304, 18) once the rules' late time is reached (m.late, 1:00),
                          never wider than LATE_PILL.maxW (90; sheet 8's keep-out is 90 x 26): its type steps down from 12 px
                          until it fits. A "You" pill sits at (322, 484) (bottom right; hidden on the start screen)
     lane { x0: 112, x1: 248, cx: 180, w: 136, y0: 440 (lane 0, your gate), y1: 102 (lane 100, their gate) }
                          3.38 px per lane unit
     laneXY(x) -> { x: 180, y }   yOf(laneUnits) -> y   laneOf(y) -> lane units (not clamped; clamp it yourself)
     zones: from the rules' zones (43 / 57): their zone y 102 to 247, neutral 247 to 295, your zone 295 to 440 (edges { you,
            them }); labels in the right gutter (centre x 304, about x 256 to 352) at y 180, 271 and 360
     gate [ { x: 180, y: 462 } (yours), { x: 180, y: 78 } (theirs) ]   wall centres; gateRect(side) is the whole drawn gate with
            its flags and HP bar ({ 100, 418, 160, 70 } yours, { 100, 34, 160, 70 } theirs); the HP bar's maximum is the rules'
            gate HP (m.R.gateHp, 75); the HP bar itself is x 136 to 224, y gate - 6 to gate + 10 (yours 456 to 472)
     shieldBar(side) (sheet 7) the Gate shield's bar, drawn only while that side has a shield: { 136, gate - 21, 88, 12 } (yours
            { 136, 441, 88, 12 }, theirs { 136, 57, 88, 12 }), on the same scale as the HP bar, its number in the middle
     posts [side] (sheet 7) the four guard posts of each side, in the order they fill: [inner left, inner right, outer left, outer
            right] = x 84, 276, 58, 302, feet y 420 (yours) and 132 (theirs), out in the gutters clear of the lane (x 112 to
            248), the gate rects, the buff timers, the "You" pill and the Rival readout. A guard on a post stands about 30 px
            tall above his feet and 28 wide; postsRect(side) -> the two rects round each pair ({ 46, 390, 52, 38 } and { 262,
            390, 52, 38 } for yours; theirs at y 102). Nothing of the dock's may draw there. When the line is deep in your
            zone the push tag (left gutter) can pass over your left pair
     barricade (sheet 7) a side's Barricade wall runs across the lane, x 126 to 234, back (12) px behind that side's War Tower
            (from the tower's shown base toward its own gate; it follows the tower), kept 2 px clear of that side's gate rect
            (centre line y at most 409.5 for yours, at least 113 for theirs), with its timer ring in the right gutter at x 258
            (radius 9) at the wall's height; dy (9) is only where a blocked charger bounces: 9 px on the wall owner's side of
            the line. On rules with cards.barricade.shove (round four's two tabs, 2026-12-08) the wall stands instead at
            TWC.slotsView.wallAt(match, side) = yOf(zones[0] + inset) for yours, yOf(zones[1] - inset) for theirs (y about 291
            and 250 with zones 43 / 57 and inset 1), fixed, its ring at that height, and a blocked charger bounces from dy px on
            its own side of the wall
     buffTimers [ { x: 280, y: 442, r: 11, step: 27 } (yours), { x: 280, y: 66, ... } (theirs) ]: the view's buff timer icons
            right of each gate (keep your own drawing out of x 266 to 322 at those heights)
     flyTo [ { x: 180, y: 518 } (your dock), { x: 52, y: 70 } (the Rival readout) ]: where an Overclock badge lands (a mode may
            move yours with the session's cfg.flyTo; the dock lands it on its own Overclock widget)
     edgeX(edge, big?) -> 123 (edge -1, left lane edge) or 237 (edge +1, right lane edge): where chargers run; a big charger
            (big true) 128 or 232, so its 1.5 x body stays in the lane and its flame (about 22 px each side) clears the flag post
            (x 96 to 100) and the right gutter's tags (from x 256)
     pushTag { x: 44, yMin: 120, yMax: 420 }   the "7 vs 5" tag in the left gutter, following the line (the Rally bars sit under
            it, x 14 to 80)
     pinBolts [113, 247]   x of the pin's two clamp bolts, on the line at the lane's edges (radius 8, or 11 on a long pin)
     start (the start panel) { 12, 42, 336, 452 }   play { 100, 400, 160, 52 } (the Play button)
     card (the result card) { 12, 34, 336, 566 }, again { 90, 534, 180, 50 } = card.btn (Play again)
                The card's time-up lines follow m.R.capBy (2026-12-04): 'hp' says "your gate had more HP" and the HP line shows HP only;
                'total' (the older tabs) says "your gate and shield had more" and the HP line adds "+ N shield" for a side that has one.
                A time-up win whose compared numbers would read equal as whole numbers prints one decimal for both gates (and shields).
     bubble { x: 64, w: 232, slots: [140, 235, 330] }
     knot(view) -> y of the line as drawn now
     tower(view, match, side) -> { x, y, mid, top }: that War Tower as drawn now: base point x, y on the ground, mid = y of its
            body, top = y of its head (both grow with its Tower upgrade level)
     front(view, match, side) -> { x, y }: the middle of that side's front row (feet) now

   WHAT THE VIEW ALREADY DRAWS (so a dock never repeats it)
     The three fixed bands with their labels ("Their zone" / "Neutral" / "Your zone"; the zone the line is in glows and its label
     becomes "Your tower / is firing!" or "Your gate / under fire!"); both armies: free grunts walking out of each gate, strung
     along the lane, then standing in a formation at the line (front row of six, rows of five behind; on any board but today's
     filled in hit order with the next one hit in the front row's middle: THE MIDDLE OF THE LINE under THE BOARD), swinging, hit
     flashes, small HP bars, deaths in a puff; the line: a band across the lane in the pusher's colour, a flag at its left end, the "7 vs
     5" push tag with an arrow for the way it moves; each War Tower rolling behind its army, darts at units (one a volley, plus a
     smaller extra dart per Tower upgrade level, with one gold level pip per level beside an upgraded tower), lobbed shots on the
     gate while the line is in the enemy zone; gate HP bars and numbers (of 75), hit flashes, shake, the damage number, flames
     under 30% HP, the break; the HUD (clock, "Rival" pill and the Rival's style name, "Damage x2", "You"); banners RAID!,
     DOUBLE DAMAGE, THEIR GATE FALLS / YOUR GATE FALLS, TIME UP; each side's buff timers right of its gate (one icon per running
     Rally / Quick march, with a ring that empties and the whole seconds left).
     THE GUARDS (sheet 7, every tab, both sides): each side's guards stand on four posts beside its gate, two each side of it,
     out in the gutters clear of the lane the units and chargers walk out on (layout.posts). Every post has a small plate on the
     ground; an empty post is drawn as a dashed outline of the plate and of a shield, so you can count how many guards there can
     be. A guard is drawn as a shield bearer that reads apart from a grunt at a glance: an iron-armoured body and helmet with a
     plume in his side's colour behind a big kite shield in his side's colour (a grunt carries a small wooden shield). Guards
     out at the line stand in the rows behind the front row.
       Base (sheet 6's guard rule, line.guardMode 'depth'): four guards stand on the posts from the start. When the `guards`
       event raises the count, that many leave their posts (in the posts' order: inner left, inner right, outer left, outer
       right) and run to the line; the moment the first of them reaches it, "+N push" pops there in their side's colour (N =
       the guards that left x publicView side.guardPush) and the push tag jumps. When the count falls, the extra guards walk
       back to their own posts.
       Round two, Round three and Softer wall (the post guards, line.guardMode 'post'): the posts filled are publicView
       side.garrison of side.posts (one of four at the start); the rest are outlines. All of them rush to the line together when
       the count goes up (the line crossed that side's raid line), "+N push" popping as above (count x guardPush, formatted by
       fmtN, which keeps one decimal, so a half stays a half: "+2" to "+8" where a guard pushes 2, "+1.5", "+3", "+4.5" and
       "+6" on Softer wall, where publicView guardPush is the rules' post.push 1.5), and walk home together when guardHome runs out.
       THE GUARDS' STRIKE (Round three and Softer wall, where the rules' post.dps > 0; the guardHit event { target, x, guards, dps },
       public, one a side every 0.6 s while that side's guards are out and hitting; both sides): kept small. On each event every
       guard of that side who is out at the line makes one short jab toward the target, GS_JAB px (4) along the line from his body
       to the target's and back, over GS_JAB_DUR s (0.22, a half sine, so the reach is at 0.11 s); GS_LAND s (0.1) after the event,
       at about the jab's reach, the target unit flashes white for GS_FLASH s (0.2, the unit drawing's own hit flash) and GS_SPARKS
       (3) small spark streaks in the guards' side colour fly off its body, GS_SPARK_DY px (5) toward the guards' side. No number
       pops, no banner, no status-log line (it fires every 0.6 s); the target's HP bar already falls by the rules. Nothing at all
       is drawn when the target is no longer on the field (unknown, dead or gone when the event arrives; dead past its fade or gone
       when the flash is due). Base and Round two never have the event. The tuning values are the GS_* constants under LAYOUT.
     Garrison: a new guard walks out of the gate onto the next empty post and "+1 guard" pops there (the event's count minus
       was); if the guards are out, he runs on to the line.
     Gate shield: a shield plate drops onto the gate and "+<amount> shield" pops (the shield event's amount). While the side has a
       shield (publicView side.shield) a second bar in the shield colour sits on top of the gate's HP bar (layout.shieldBar),
       on the HP bar's scale, its number in the middle. A gate hit that the layer soaks (gateHit.soaked) flashes that bar and
       pops "-N" in the shield colour; only HP that got through pops on the HP bar. When it reaches 0 the bar cracks and
       shatters ("Shield gone").
     Barricade: a timber wall across the lane behind the player's War Tower (layout.barricade: back px from the tower's base
       toward its gate, following the tower, kept clear of the gate), sorted by depth with the figures (after its owner's tower
       on your side, before it on the Rival's, also in the calm battle), with a ring in the right gutter at the wall's height
       that empties over the seconds left (publicView side.buffs.barricade) and the whole seconds in it. The ring's
       full length is the rules' (barFull): cards.barricade.time when cards.barricade.reset is true (round two: 2 s; Round three
       and Softer wall: 4 s), else time x buffs.capX. The seconds it holds pop when it is played (the buff event's until - t: "2 s",
       "4 s"); a replay restarts it and pops the time again (with reset false a replay would pop "+N s", the time it added). On
       Round three and Softer wall it can only be played while raided (the dock's dimmed card); the field draws it the same. A yank it blocks
       (yank.blocked) pops "0" where the charger hit, the charger bounces back at the line (layout.barricade.dy) and fades,
       and the wall jolts where it stands.
       BARRICADE, THE WALL (2026-12-08, .plans/ltw-board-flags-barricade.md Contract W; rules with cards.barricade.shove: Round
       four and Lighter wall): the wall stands at the edge of its owner's zone, yOf(zones[0] + shove.inset) for yours and
       yOf(zones[1] - shove.inset) for theirs (wallAt), across the lane as the board's wall span says (BAR_X), and never moves;
       it is one depth-sorted item keyed at its own foot (y + BAR_FOOT, no clamp to its tower), fades in (alpha 0 to 1) over the
       same 0.3 s as its grow, its ring at that height, the play pop and its ring there too; a blocked charger bounces from
       layout.barricade.dy px on its own side of the wall, where the debris and the ring burst. The line's slide back to the
       wall is the line's own drawn motion (the rules move it). On rules without shove the wall is drawn exactly as above.
     BOMBARD (2026-12-09, .plans/ltw-bombard-no-climbing-damage.md V2 and V3; cards.bombard, round four's two tabs): while a side's Bombard
       runs (publicView buffs.bombard) two things show, on every board and for both sides. (a) A timer badge in the buff row by its gate
       (drawBuffTimers, after Rally's and Quick march's, in the next free slot of the row; its ring is gold and runs down over the card's time,
       the whole seconds under it). (b) A gold bar (the Rally bar's size, BOARD_FLAG.barW x 8) and a gold "x2" (BOARD_FLAG.x2.size) behind
       that side's towers, the bar nearer the towers and "x2" beyond it toward its own gate, centred on the tower group, 3 px clear of the tower
       pictures and plates; drawn only while the whole box is also 3 px clear of that side's gate picture and Gate shield bar, otherwise not
       drawn at all (a side raided deep has its towers at its gate); never at the line, so never with the Rally bar. TWC.slotsView.bombardBox(
       view, match, side) gives the box it would draw now (or null). The buff event plays the sound slot `bombard`. With rules whose late is
       null no "Damage x" pill, banner, flash or clock pulse shows (m.late never becomes true); the view reads R.late only behind m.late.
     BIG UNITS (the big versions of Round two, Round three and Softer wall: spawn.big, the unit's big; both sides; the sizes
       are drawing constants, every number popped is the rules'): every big unit, a big Brute (1.35 x a Brute),
       a big Giant (2 x a Brute, 1.3 x a Giant) and a big charger (1.5 x, against 0.95 for a charger), keeps its larger size
       and burns in a purple flame (kit.flame, in the theme's crystal colour, the dock's second fill; the same purple on both
       sides, the body keeps its side's colour). The flame wraps the body: a pale purple aura, seven tongues in crystal with a
       darker purple edge, the two tallest over the shoulders rising about 1.3 body widths above the body's centre, a shorter
       one between them, two more at the shoulders' sides and a low lick out of each side, a pale core of the same shape
       inside, and three embers drifting up off the tips. Each tongue stretches and sways on two out-of-step sine waves of
       v.time and the unit's id (no two flames move together). It is drawn in one pass before the line and everything standing
       on the field (drawFlames), so it sits behind its unit and never covers a unit, an HP bar or the Giant's crown; it follows
       the unit's birth pop, death fade and fade once gone. A big Brute or Giant takes a wider place in the formation and its
       own push ("+6 push", "+14 push": the unit's) pops bigger when it joins the line. Big Chargers are two sprinters (the
       rules' count), each with its flame and, in place of the three puffs, three purple tongues streaming behind it; they run
       a little further in from the lane edges (layout.edgeX(edge, true)); a spawn rings purple at the gate; each yank (yank.big)
       pops its amount (the event's: "+8") larger and in purple, with a purple ring. A big Spark's bolts are thicker (a wide
       glow under two bolts each) and pop the event's damage ("-50") on up to eight units.
     The eight old cards, exactly as on sheet 6 (every number read from the match: m.R, the events, the unit):
       Brute       a big horned unit walks out of the gate; when it joins the line its own push ("+3 push") pops at the line in
                   its side's colour and the push tag jumps with a ring.
       Giant       a much bigger horned unit with a gold crown (1.55 x a Brute), out of the gate with a shake, walking slowly with
                   a ground shake and a puff of dust on every step; "+6 push" pops bigger when it joins. A Brute or Giant
                   struck by Spark and still standing keeps its HP bar; nothing else is drawn on it (the cracks were removed
                   2026-12-18, .plans/ltw-no-spark-cracks.md).
       Chargers    each charger sprinting up its lane edge with a trail; each yank is a jerk of the line with "+4" (the amount
                   moved) popping where it landed. A new pin pops "Pinned 3.5 s" or "Pinned 1.5 s" (the length is
                   publicView(m).pin[side] read right after the step that holds the yank) and, while it holds, a clamp on the
                   line in the pinner's colour: two bolts at the lane's edges with a ring that empties over that length (bigger
                   bolts on the long pin), a row of teeth on the line's back side. A yank inside a pin that still holds does not
                   restart the ring.
       Rally       every unit of that side at the line flashes, then stays tinted gold while it runs; "x2" pops over the front;
                   under the push tag a bar in that side's colour empties with "x2" beside it; replayed while running it pops
                   the seconds it added ("+8 s": the buff event's until - t - was). On a 'flags' board (RALLY ON THE FLAG under
                   THE BOARD) no gold tint and no fire: a gold bar and "x2" sit across the line from that side's flag instead; the
                   flash and the pop as before.
       Quick march "x2 speed" pops at the gate; while it runs that side's walking units trail speed lines and step quicker,
                   and the gate's doors pump open and shut with chevrons pointing out (the stream itself comes from the rules).
                   A replay pops "+N s".
       Tower upgrade the War Tower pops and grows a size and a stage (Timber, Iron, Crystal) per level; "Tower up!" pops gold
                   beside it, and one small gold pip per level sits beside it (no words). On every volley after it each extra
                   dart is its own, smaller dart that leaves a moment after the first.
       Overclock   no field effect by rule: a gold clock badge flies from that side's gate to its dock (yours: the bottom
                   dock, flyTo[0]; the Rival's: the readout box, flyTo[1]) and pops there; "x2 energy 10 s" pops at the gate (a
                   replay "+N s"). The dock does the rest (the ring turning gold, the energy glow).
       Spark       a lightning bolt from the caster's War Tower to each unit hit (up to five), "-25" (the rules' damage) on each.
     NOT drawn: the cards, the slots, the lock, the Re-roll, energy and the second fill, card backs, the Rival's last card,
     rarity flourishes in the dock (all the dock's, from dockOf(s.m, 0) for yours and publicView(s.m) for the Rival's).
     REMOVED in round two (they belonged to the cut rules, which no tab reaches): the Trap's cues (the blast, the thrown
     units, "TRAP" and "N killed", the trap card picture and name, kit.hiddenIcon, the event lines "Rival played a hidden card"
     and "You set a trap") and the Charge tab's gold glow and "+2" on the guards. The private-event filter stays.

   THE FEEL PASS (run 1, plan .plans/ltw-slots-run-1-sound-no-big-pack-page.md, step 4). Seven effects, each with its switch `on`
   and its numbers in one table, FEEL (beside the LAYOUT constants; exported as TWC.slotsView.FEEL, the same object as kit.FEEL, so
   the dock and a page can read it or flip a switch at run time). With a switch off that effect makes no draw call at all and
   nothing else changes: with every switch off the view draws exactly what it drew before the pass. None of them uses the effects
   layer's random numbers (rings only, and drawings computed from the view's clocks and TWC.hash), so an effect never moves
   another effect's particles. Every clock advances in update; draw only reads.
     fly     a card you play flies from its dock slot (the session's cfg.slotAt, else the dock's slots) to your gate as a small card
             tile with its picture, the Rival's from its last-card chip to their gate; a ring pops where it lands. Made by the
             session (it knows your hand), drawn with the Overclock badges (drawFlies: over the dock)
     edge    a pulsing glow down both screen edges of the field: your colour while you raid (the line in their zone), the Rival's
             while you are raided, and a slow red pulse while your gate is under FEEL.edge.low of its HP
     streak  white streaks on both lane edges trailing the line while it moves faster than FEEL.streak.slow lanes a second (full
             at .fast): yanks and big pushes
     late    when double damage starts, a red flash over the field and the clock (and its "Damage x2" pill) pulses; on the open
             tabs (round4, round4b; 2026-12-08) again at every later step (x3 at 2:00 ...), with that step's banner and the late sound
     count   the last FEEL.count.from seconds counted down large and faint in the lane, under everything on the field, each new
             number popping in (red from .warn down)
     fight   on the match's first rules tick: a "FIGHT!" banner, a ring at each gate and both gates popping
     end     on the frame the match ends, before the result card: confetti in your colours on a win, falling dust on a loss
   The screen overlays (edge, late's flash, count, end) are drawn only with the HUD (opts.hud !== false), so a backdrop drawn
   without the HUD (the game's menu field) stays calm; fight's banner follows opts.banner like every banner.
   An eighth switch, gate, came with the pack sheet's second version: see THE GATE STAGES.

   THE GATE STAGES (pack sheet v2, plan .plans/ltw-slots-pack-sheet-v2.md, step 2). Each gate shows its damage in stages, from the HP
   the view is showing (so a stage changes when the cannonball lands): kit.gateStage(hp, max, broken) gives 0 whole, 1 under 75%, 2
   under 50%, 3 under 25%, 4 destroyed (broken, or no HP left); a fraction exactly on a threshold (kit.GATE_STAGES, frozen
   [0.75, 0.5, 0.25]) is not under it. kit.gateDamage(ctx, th, x, y, stage, o) paints stage 1, 2 or 3 over a gate whose wall centre
   is x, y (the x, y given to TWC.draw.gate), o { side 'you' or 'foe' (or 1; the Rival's gate is the same picture mirrored), scale
   (1) }, and nothing for any other stage (the engine draws the rubble). Stage 1: two cracks (down a merlon, down the right corner
   tower) and one chipped merlon. Stage 2 adds: the cracks run on and three more (the left tower, both ends of the wall), a second
   chipped merlon, a dark breach split down through a merlon into the wall's top edge, three loose stones at the foot. Stage 3
   adds: soot, a merlon's top and the right tower's cap broken off, three heavy cracks (through the right tower, across the wall's
   top and its foot), a wide breach over two merlons with rubble on its lip, a fallen block and four more stones. Bold ink, the
   theme's stone colours and the field's crack look (a pale line under an ink line); paint only (no composite operation, nothing
   cut out, no random numbers), a handful of paths. The pack page draws its sheet's gate pictures with the same function.
   The field paints it right after each gate's 'back' part, inside the same popGate call and at the same shake offset, so the units
   in front cover it and the HP bar (the 'front' part) stays on top; nothing when the gate is broken. The drop: update keeps each
   gate's stage (v.gates[gi].stage); a rise to 1, 2 or 3 seen there plays gateCrack (step 0 their gate, 1 yours) and starts the drop
   (dropT): stone chips thrown from the new damage, a dust puff, and a short pop and shake of that gate, all computed in draw from
   the drop's clock and TWC.hash. A rise to 4 is the break (breakNow keeps its own effect and gateFall, and since THE END ON SCREEN
   pushes the GATE FALLS banner; the end is shown from it). A view made on a match,
   a match that starts with a damaged gate, a restart, Play again and a driven session mounted mid-match set the stage without a
   drop (reset).
   FEEL.gate.on false removes the stage drawing and the drop's drawing, pop and shake: every frame is then what it was before. The
   gateCrack sound follows the view's sound flag, not the switch (as start does with FEEL.fight). Stages show everywhere the view
   draws (previews, the menu backdrop, hosted and driven sessions); the sound only from a session's own view.

   THE LOOKS (run 2, plan .plans/ltw-slots-run-2-packs.md, step 3). draw(ctx, v, m, th, opts) reads the looks once a frame
   (looksNow): opts.looks when given ({ you, them } as TWC.slotsPacks.worn() gives them; null forces none), else
   TWC.slotsPacks.worn() behind a typeof guard (slots-packs.js loads after this script). With no looks every line draws exactly
   what it drew before run 2. With looks, A (you, side 0, at the bottom) and B (side 1): each side's units and chargers
   (drawRec), guards (drawGuard), gate back part with its damage stage (the gate item), tower (drawTowerItem) and darts (drawProj)
   go through TWC.slotsPacks.draw.unit, guard, gate, tower and dart with that side's look (o.top true for side 1); a helper that
   returns false (no ready sheet, ART 'code') leaves today's call, drawn in that look's theme (look.th): the engine's unit and the
   Giant's crown, the guard's figure, the gate's back part and stage, the tower, the shot. The helpers draw the figure's ground
   shadow, so a figure has one shadow either way. Today's offsets stay: the birth pop, death fade and fade once gone (recLook),
   the guard's jab (added to his x and feet; his bob is in the frames), the gate's pop and shake (popGate and gateShakeX around
   the helper), the tower's size by level, the dart's size (big) about its tip. A helper that draws is given A's theme for the hit flash,
   the health bar and the tower's pop ring. FEEL.ring: before each unit, charger and guard of both sides, an oval under its feet
   (TWC.slotsPacks.draw.ring, RING_HW x its scale) in A's theme, 'you' for side 0 and 'foe' for side 1, at the figure's alpha;
   none under gates, towers or a charger bouncing off a Barricade; FEEL.ring.on false draws none. Everything else (the ground and
   zones, rally glow, speed lines, flames, trails, cracks, posts, the tower's level pips, bounces, every bar, the HUD) is drawn as
   before in the theme draw is given. Step 4 adds the ground, territory, the sweep and the session's theme (below).
   The ground with looks worn (step 4): the one field and drawZones are replaced by two passes split at a y (the split), both under
   the screen shake: below it A (TWC.slotsPacks.draw.ground with A's look over the 360 x 640 board, clipped to x -14 to 374 and the
   split to the field's foot, bottom + 14; with no picture the helper draws the engine's field in A's theme itself, the lane and
   the -14 / bottom + 14 extent of today's field; with no helper at all the view draws that field in A's theme), then drawZones in
   A's theme in the same clip; above it B the same way from -14 to the split. A half with no height is not drawn. Then a 2 px seam
   in A's ink at 0.5 across the full width at the split, under the line band (none once the split has left the field). The split
   is the line's y as the line band draws it (layout.knot); FEEL.sweep: once the view has shown the end with a winner (v.endT,
   v.endWin: set when the gate falls on screen, THE END ON SCREEN), it moves from the line to -14 (you won: A covers the board) or to
   bottom + 14 (they won) over FEEL.sweep.dur s with an ease out (TWC.ease.outCubic), under the result card (CARD_DELAY 2.0 s after
   it); a draw, or FEEL.sweep.on false, leaves it at the line.
   FEEL.ground (the wall-and-ground plan, .plans/ltw-slots-wall-and-ground.md): with home true (the default) both halves use the
   home look in place of A and B above, for the ground helper, the fallback field's theme, the zone tints' theme (when no UI
   style is in force) and the field hook: homeLook, the look of the first pack of TWC.slotsPacks.list() (get, else prepare),
   read behind typeof guards, else A (no packs script, an empty list, a throw). The split, the clips, the sweep and the seam are
   unchanged; only the gates, towers and figures differ by pack (Baz's rule). home false gives each half its own side's look.
   FEEL.ground.whole (THE GROUND DRAWN ONCE, 2026-12-09, .plans/ltw-board-round-2.md, G1; true by default): when home is in force and
   there is no wash, both halves would draw the same ground, so the two passes are one over the whole field (clip x -14 to 374, y
   -14 to the field's foot + 14): the ground (one helper call, or the fallback field), drawZones, then one field hook call with that
   clip and top false. Nothing is cut at the line, so the scenery no longer comes and goes as the line moves. The seam at the split
   and the win sweep's split are as before. whole false, home false, or a wash: the two halves above, call for call as before.
   FEEL.territory (on false by default since that plan): when on and both sides wear the same pack (LK.same: the two looks' ids
   are equal, as TWC.slotsPacks.worn().same says), each half is washed after its zones in A's theme, 'you' below and 'foe'
   above, at FEEL.territory.tint over its clip rect; off, or with different packs, no wash. The session (sdraw) with looks worn draws everything in A's theme (the look you wear, read
   through TWC.slotsPacks.worn() behind a typeof guard; a session passes no looks option): the view, the dock base, cfg.drawDock,
   the badges, the driver's note, the hints, the result card, the start screen and the effects layer. It sets the engine's look to
   A's theme with TWC.setLook at the start of the frame and again after the view (whose figures adopt each side's theme), and puts
   back the look it found (the mount's) when the frame is done, even on a throw. Mounts keep passing their theme; with nothing
   worn the session draws exactly as before and never calls TWC.setLook.

   THE UI (plan .plans/ltw-slots-neutral-ui.md, step 2). A pack changes the characters and the ground; the UI has its own style,
   one engine theme for the whole screen, the same whatever either side wears. What a pack changes and what it does not:
     drawn from the pack (each side's own look): units, Chargers, guards, gates, towers, darts (the sheet's pictures, or the
       engine's figures in the look's theme while a sheet is not ready or ART is 'code'); the ground (the background picture, or
       the engine's field in the look's theme); each figure's ground shadow (it follows the look's theme); the figure pictures on
       cards (Brute, Giant, Chargers, Garrison's guard, Tower upgrade's tower).
     drawn in the UI style (one for the whole screen): the dock, cards, energy row, Re-roll, padlocks, the Rival readout; the HUD,
       zone tints and zone labels, the line band, flag and "n vs n" pill, banners, the countdown, buff timers; every effect
       (sparks, puffs, confetti, flames, streaks, edge glows, flashes, the swoosh and the ground crack of an attack, hit flashes,
       health bars, pop rings, shields, walls, posts); the rings under units, the same-pack wash, the seam at the split, hints,
       the start screen, the result card.
   The UI style in force (U): looksNow also returns U, read only while looks are worn: opts.ui when it is not undefined (a theme
   with .c, or null for none), else TWC.slotsPacks.ui().th behind typeof guards (null when ui() is null or missing). With U, draw
   swaps its th for U right after the looks are read, so a direct draw no longer depends on the theme the caller passed; the ring,
   the th option handed to the unit and tower helpers, the wash, the seam and both halves' zone tints use U (uiTh(LK, th) =
   U || A's theme). The ground, the engine field fallback, the gate fallback, the guard's and the tower's and the dart's fallback
   themes and every figure helper's look stay each side's. The session (sdraw) uses U when looks are worn and a UI is in force,
   else A's theme as above, else the mount's theme, with the same TWC.setLook handling. kit.cardIcon, while looks are worn and a
   UI is in force (TWC.slotsPacks.worn() and ui(), behind typeof guards; side 'you' reads worn().you, 'foe' worn().them), draws
   the figure pictures from that look: brute and giant through TWC.slotsPacks.draw.unit, chargers as two 'charger' calls,
   garrison's guard through draw.guard, upgrade's tower through draw.tower, always top false, shadow false, phase 0, at the
   scale and place of today's engine picture (feet = the engine's body centre + BODY x scale; the guard's body centre 3 x k
   above the old drawing's origin, where its shield sat; the tower on the same base point and scale). A helper that returns
   false leaves today's engine drawing in that look's theme (the Giant's crown only there: the sheet's Giant already wears one,
   pack-page.js drawFigure). The symbol parts stay in th: Garrison's "+" badge, the upgrade's gold arrow and every other card's
   picture. With no UI in force the card pictures stay as in run 2 (the engine's, in the theme given), so the second rule holds.
   Rules that hold: with nothing worn every draw call equals the trace before run 2 (a UI set while nothing is worn is ignored);
   with looks worn and no UI in force (ui() null, or opts.ui null) every draw call equals run 2's, cardIcon included; page
   scripts still load in a bare node:vm context.
   The skin (plan .plans/ltw-slots-plain-design.md, step 3). The theme handed in may carry th.skin (slots-packs.js: the designed UI
   styles Clean and Deck); this file reads th.skin from that theme only, never a theme id and never TWC.slotsPacks. A theme with no
   skin is drawn as before: no skin, no change. Two flags are read here, and nothing else (no layout number moves):
     tray    drawDockBase: the tray's shadow onto the field (fillRect(0, DOCK.y - 5, W, 5) in 'dark' at 0.10, then fillRect(0, DOCK.y
             - 2, W, 2) at 0.14), then fillRect(DOCK) in 'tray', then fillRect(0, DOCK.y, W, 2) in 'trayEdge'; in place of the panelDark
             fill, the boxed inner panel and the 3 px ink line (so no outlined panel is drawn)
     sheet   drawCard (the result card): a drop shadow first (rrect(CARD.x + 2, CARD.y + 6, CARD.w, CARD.h, 18) in 'dark' at 0.28), the
             panel as before, then in place of the boxed band a full-width cap clipped to the card's outline (fillRect from CARD.y to
             CARD_Y.band + 52, the outcome's colour, with a 2 px ink line at 0.25 along its foot), and the card's outline stroked again
             in ink at th.lw over the cap's corners; the word, pills, texts, picker and button as before
   The pieces (plan .plans/ltw-slots-ui-pack.md, step 3). A UI theme may also carry th.pieces (slots-packs.js: a UI drawn from a UI
   sheet), an object { has(name), draw(ctx, name, x, y, w, h, o) } whose draw answers true when it drew the named piece into the
   rectangle (where the piece's box goes; its shadow bleeds outside) and false when it did not, leaving the context as it was. This
   file reads th.pieces from the theme handed in only, never an id and never TWC.slotsPacks. Every site asks for its piece before
   anything else of that shape touches the context, and on a false answer draws exactly what it drew before, so a theme with no
   pieces, or pieces that always say no, draws the same calls as before. The sites here:
     tray    drawDockBase: the whole base in DOCK (0, 500, 360, 140), in place of the skin's tray and shadow bands or today's base
     panel   drawCard: the card's shadow and body in CARD; when it drew, the outcome band is the boxed band (the no-skin shape) and the
             skin's cap and second outline are not drawn; everything written on the card as before
     button  Play, Play again and a hosted card's first button (colourKey 'you'), through kit.button (below)
     pill    the four plain pills (the clock, "Neutral", the result card's "Match m:ss" in both forms), through kit.pill
   kit.button, kit.bar and kit.pill take TWC.draw.button's, bar's and pill's own arguments. button: a plain 'you' button (no icon,
   picture, padlock or cost) asks for 'button' in the rectangle its face and lip cover (x, y + press travel, w, h - press travel,
   grown about its middle with the pulse as the engine grows it), then draws the pulse ring, the label (white, outlined, 'head', the
   engine's size and place) and the dim on top. bar: a meter with no notches or flash asks for 'bar' in (x, y, w, h), then draws the
   fill in its key colour on top (the engine's inset rounded rectangle). pill: a pill with no colourKey asks for 'pill' in the
   engine's pill rectangle (height round(size + 12), its padding, icon radius, minW and align), then draws the icon and the text in
   ink on top, and returns the width. Any other button, bar or pill, and every false answer, is the engine call with the same
   arguments. The pill measures its label on a canvas of its own (none in node, where it reads the drawing context's measureText
   without setting a font), so nothing touches the drawing context before the piece is asked. The side-coloured timer bar, every
   coloured pill and every other shape stay in code.
   THE CALM BATTLE (sheet 8's base UI plan, .plans/ltw-slots-sheet-8-base-ui.md, step 4). A third skin flag, calm (th.skin.calm ===
   true; only the hidden Tower style of slots-packs.js has it), read from the theme a function is handed only, as tray and sheet are.
   With it the top of the field goes quiet; without it every draw call is as before:
     drawHud         no "Rival" pill, no Rival name (opts.rival / opts.rivalName), no "You" pill; the clock as before; "Damage x2" as
                     before while the match runs and not drawn once it is over (m.over; sheet 8's result card plan, step 1)
     drawZoneLabels  no resting pills ("Their zone", "Neutral", "Your zone"); the two alerts ("Your tower / is firing!", "Your gate /
                     under fire!") as before
     drawLineFlag    the post and the flag as before; no "n vs n" push tag, no ring round it, no Rally rows under it
     drawBuffTimers  the badge and its ring as before; no whole seconds under it
     drawPost        an empty post (no guard standing at home on it) is drawn at CALM_POST_ALPHA (0.55) of its alpha
     the gates       the Rival's gate (index 1) gets its front part with barDy CALM_BAR_DY (-35; engine.js draw.gate): its HP bar and
                     number sit at y 37 to 53 (number centre 45.5) in place of 72 to 88, above the battlements (y 58) and the corner
                     towers' caps (from y 54, x to 132 and from 228), between the clock pill (to y 31, about 34 at the double damage
                     pulse's peak) and the shield bar (layout.shieldBar(1), y 57 to 69, which stays), clear of the flags (x 103 to 117
                     and 243 to 257); so the fighters walking out of that gate are no longer covered by it. Your gate is unchanged
     flies           (drawFlies, drawCardFly) a fly that starts or ends inside RIVAL_BOX (the Rival's Overclock badge landing on
                     flyTo[1], the Rival's card tile leaving its last-card chip) starts or ends at CALM_FLY (180, 34), the Rival
                     gate's top centre (GATE_RECT[1]'s top edge), worked out when drawn (calmFly); nothing else moves
     the dock        slots-dock.js draws no Rival readout, so nothing at all is drawn in RIVAL_BOX (4, 38, 96, 64)
     the note        (drawNote; the menu into the game plan, .plans/ltw-slots-menu-into-game.md, step 2) the driven mode's note pill
                     centred at y CALM_NOTE_Y (67: y 55 to 79, its shadow to 82) in place of NOTE_PILL.y (45), the nearest place under
                     the lifted bar (y 37 to 53, its outline to 54) whose rect meets neither the bar nor the clock pill; it lies over the
                     battlements and the Rival's shield bar (y 57 to 69) while it is shown
   The meeting point (rounds 2 and 3 of piece B: the fight at the line reads as two coloured armies, two towers and one marker).
   Drawing only: nobody stands anywhere else and nothing happens at another time:
     drawTerritory   no seam across the field at the split (the halves' grounds still change there)
     drawZones       the two zone edges are CALM_EDGE.lw (2) px of ink at CALM_EDGE.alpha (0.22), the lane's width only (x 112
                     to 248), in place of 3 px of solid ink from x 106 to 254; the zone tints and glows as before
     drawCalmPads    (round 3) before the stripe, the flames and every figure, a pad in each side's colour under its fighters at
                     the line (unit records at the line, not fading) and its guards out: one ellipse a figure at its feet (half
                     width RING_HW x its scale + CALM_PAD.grow (4), height CALM_PAD.ry (0.45) of that), all of a side in one path,
                     first in ink at CALM_PAD.rimA (0.55) CALM_PAD.edge (2) px wider, then in 'foe' or 'you' at CALM_PAD.a (0.8);
                     the Rival's first. So each army stands on one patch of its colour
     drawLineBand    one solid stripe in neither side's colour ('panel', round 3) with a 2 px ink outline, CALM_LINE.h (8) px
                     tall, from CALM_LINE.over (6) px left of the lane to as far right of it (x 106 to 254), round ends; no tinted
                     band, no dashed edges, no centre stroke; a pin's teeth as before. Still under the armies; the flag keeps the
                     pusher's colour
     drawRec         (round 3) a unit's hit flash at CALM_HIT (0.35) of its strength, so a struck figure keeps its side's colour;
                     no HP bar (hp not passed) on a small soldier or a Charger; (GUARDS STOP AT THE MIDDLE, 2026-12-08, V1) every
                     living Brute or Giant (BIG, not dead or gone) gets its bar, full or not, and a dying or fading one keeps the
                     older rule (a bar only if it was hurt; unitBar); a guard's figure as before. On any board but today's (THE HURT
                     SOLDIER'S BAR under THE BOARD) a living small soldier gets its bar once hurt, until it dies
     the towers      in the depth-sorted pass each War Tower's item is sorted at calmTowerY: past the lowest feet of its own
                     side's fighters at the line and guards out (never past your gate's wall), so it is drawn whole over its own
                     crowd; it stands where it stood
     fx              engine.js fx.draw reads the same flag (FX_CALM there): pop texts at 0.8 of their size, at full alpha to 0.85
                     of their life; debris chips fade out early; spark streaks half as thick (round 3). And (round 3) the view
                     passes fx.draw's place option, calmPlace: a pop text that starts in the lane (x 112 to 248) within
                     CALM_POP.near (60) px of the line (as it stands when the text is first drawn; kept for its life) is drawn
                     from x CALM_POP.x (44, the left gutter) at its own height. Its words and when it pops and fades are unchanged
   layout and every exported number stay as they were (layout.rivalBox and layout.flyTo[1] keep their values; the calm numbers are
   CALM_* constants under LAYOUT; calmPlace, calmPadSpots, drawCalmPads and calmTowerY sit beside gateShakeX). The session draws
   its frame in the UI style while looks are worn (THE UI), so a page gets the calm battle by wearing looks and putting the Tower
   style in force.
   THE FIELD HOOK (the same plan, step 4). Only while looks are worn, calm or not: in drawTerritory, after each half's ground, zone
   tints and same-pack wash, inside that half's clip, the view calls TWC.slotsField.half(ctx, look, { clip, top, t }) when
   TWC.slotsField is an object whose on is not false and whose half is a function (the page's scenery, sheet 8's slots-field.js; sheet
   7 and the game do not load it). look is that half's look: the home look on both halves with FEEL.ground.home (the default),
   else side 1's above the split and side 0's below. clip a copy of the half's
   clip rect ({ x -14, y, w 388, h }: the Rival's half from -14 to the split, yours from the split to the field's foot + 14), top
   true for the Rival's half, t the view's time (v.time). A half with no height is not drawn and gets no call. What it returns is
   not read. With no TWC.slotsField, or on false, every draw call is as before. With FEEL.ground.whole in force (the ground drawn
   once, above) there is one call a frame: the home look, the whole field's clip ({ x -14, y -14, w 388, h the field's foot + 28 },
   the same whatever the line's place) and top false.

   SOUND (run 1, step 4). The view plays sound effects through TWC.slotsSfx and the session drives the music through
   TWC.slotsTune, both behind typeof guards: with neither script loaded nothing changes, and no sound call ever feeds back into
   anything drawn or kept. A view plays sounds only while its own flag view.sound is true. create leaves it false; only the play
   session sets it, on its own view, at every create and restart (false in capture mode). So previews, the menu backdrop and any
   direct TWC.slotsView.update stay silent, and a hosted or driven session (the game's solo, Gauntlet and online matches) sounds
   for the local player. "Yours" is always side 0, the side drawn at the bottom. Sounds the Rival causes (its plays, its units'
   blows and darts, your units falling) play at gain 0.6; what happens to a gate (gateHit, shieldBreak, gateFall) and the raid
   sound carry their side in their step instead and play at full gain. Where each sound plays: spawn (a Brute or Chargers walking
   out) and giant in the spawn case; hit when an attack lands and when the guards' strike lands; death as the fade starts (step 0
   grunt or charger, 1 Brute, 2 Giant); dart as each dart leaves; gateHit as a ball lands (step 0 their gate, 1 yours);
   shieldBreak when the shield bar cracks; gateCrack (pack sheet v2) when a gate drops a damage stage, 1 to 3 (step 0 their gate, 1
   yours; see THE GATE STAGES); gateFall when a gate breaks; yank on an unblocked yank, wall on a blocked one and when a
   Barricade rises; rally, march, overclock; upgrade, spark, garrison; shield as the plate lands; raid with the RAID! banner (step 0
   you raid, 1 you are raided), so at most once in 3 s; late on double damage; tick once per whole second of the last ten; start
   on the first rules tick (the moment of FEEL.fight). The session: play (step = the card's cost now), reroll and lock (step 1 lock, 0
   release) when send is accepted (driven: when the driver takes it); nope in nope; tap on a chip, Play, Play again or a host
   button; deal (and rare for a rare card) once per new card of your deal, DEAL_GAP s apart (the dock's flip gap); every 'down' calls
   TWC.slotsSfx.unlock(). The music: TWC.slotsTune.match('begin') on the first step of every started match (Play, Play again, a
   hosted or driven create), set({ raid, late }) on every step while it runs (raid: the line inside either end zone; late:
   double damage), match('end', won) once on the frame it ends (true a win, false a loss, null a draw).

   Capture mode (TWC.capture true when create runs): no start screen, the match starts at once, side 0 is played by
   makeBot(m, 'human', 0) from the first tick (see "The tick": the match equals playMatch(system, 'human', s.rival, { seed })),
   the Rival style comes from TWC.rival (default 'mix'), hints show, and the result card stays up at the end (no auto Play
   again). TWC.site.seek(t) therefore shows the mode in use. The session starts no timers at all: everything runs from step.
   TWC.host is ignored in capture mode.

   ============================================================================================================
   THE RENDERER
   ============================================================================================================
   TWC.slotsView.create(match, opts) -> view     a view made on a match with t > 0 skips the events so far
   TWC.slotsView.update(view, match, dt)   consumes match.events from the view's cursor (skipping the Rival's private ones),
                                           interpolates units, towers and the line between ticks (a yank eases in with an
                                           overshoot so it reads as a jerk), moves every drawn figure toward its place and
                                           advances every animation clock. dt = SCREEN seconds (call it every frame). A
                                           different match object, or a shorter event list, resets it (a driven session
                                           sets view.match to the shown match before each update, so a new object with
                                           the same history is followed, by unit id, not reset).
   TWC.slotsView.draw(ctx, view, match, th, opts)
   TWC.slotsView.hitTest(view, match, x, y) -> null | { part: 'again' | 'dock' | 'gate' | 'line' | 'tower' | 'posts' |
                                           'zone', side?, zone? }
   TWC.slotsView.preview   a runnable (30 s loop): two bots (the first-timer and Mix) play Base at three times real speed,
                           deterministic
   opts (create and draw; draw's win):
     dock: false      the field runs to the bottom (by default nothing is drawn in y 500 to 640)
     hud: false       no clock and no name pills        banner: false   no RAID!, DOUBLE DAMAGE or end banners (banners sit at
                      centre y 225 or 315, whichever is farther from the line)
     you: false       no "You" pill (the start screen)
     flies: false     Overclock's badges are not drawn here (the session draws them itself, after the dock)
     rival            the Rival's style id: its name is drawn beside the "Rival" pill (the session passes s.rival)
     rivalName        a name drawn there instead of the style's (and on the again card's "Rival:" pill); the session passes
                      TWC.host.name when a host gives one, else leaves it out
     highlight { part, label, side }   a pulsing ring and a label pill. parts: 'line', 'gate' (side 1 by default), 'zone'
                      (side 1 by default: their zone), 'tower' (side 0), 'army' (side 0's front rows), 'guards' (side 0's
                      guards at the line), 'posts' (sheet 7: side 0's four guard posts, both pairs ringed; side 1 with side: 1),
                      'clock', 'rival' (the rivalBox)
     hand { x, y, down }   the tapping hand, drawn last (wherever asked, the dock included)
     pressed          the control your thumb holds (the session passes s.ptr.id, or null): your gate glows gold
     again: true      once the match is over, the result card as the session draws it (chips of opts.styles, default all nine,
                      with opts.rival selected; not touchable here)
     stats [2 lines]  the card's two stat lines (with again)
     seed (create only) the effects seed
     flyTo (create only) { x, y }: where your Overclock badge lands instead of layout.flyTo[0]
     board (create only) THE BOARD below; view.board is the resolved board of that view

   ============================================================================================================
   THE BOARD (plan .plans/ltw-build-number-and-board-sheet.md, Contract V; the towers and flags: .plans/ltw-board-sheet-towers-flags.md)
   ============================================================================================================
   opts.board on create(match, opts), cfg.board on session(cfg) (handed to every create). Explicit null or {} is today's board:
   with it (isDefault) every draw call, figure place and hit rect is as before this option existed. Absent (undefined) takes the
   house board, boardLive.base (below), which is null, today's board, on every sheet page.
     laneW   136 to 300 (clamped), default 136. The lane runs x0 = 180 - laneW / 2 to x1 = 180 + laneW / 2.
     guards  'gutter' (default) | 'edge'. Forced to 'edge' when laneW > 150 (BOARD_EDGE_W).
     towers  'grow' (default) | 'row'
     tag     'post' (default) | 'flags'
     foeFlag 'down' (default) | 'up': which way their flag points from the line. 'down' whenever tag is not 'flags'.
     count   'faint' (default) | 'pop'
     alerts  true (default) | false   (false: no zone labels or alerts, and no "RAID!" banner)
   isDefault reads laneW, guards, towers, tag, count and alerts only (foeFlag is always 'down' off a 'flags' board).
   TWC.slotsView.board(spec) -> the frozen resolved board: { laneW, guards, towers, tag, foeFlag, count, alerts, x0, x1, isDefault,
             pinBolts [2], barX [2], barRing { x, r }, popX, fan, wings, postX [4], postFeet [2], postRects [side][2] { x, y, w, h },
             spots [3] (the towers' x: middle, right, left), gap, flagX [2] (your flag's centre x, theirs) }
   TWC.slotsView.BOARD_NEW -> frozen { guards: 'edge', towers: 'row', tag: 'flags', foeFlag: 'up', count: 'pop', alerts: false }
   TWC.slotsView.boardLive -> { foeFlag: null, base: null }, a plain object a page may write: while its foeFlag is 'up' or 'down',
             drawFlags draws their flag that way in place of the board's foeFlag (read at draw time, on a 'flags' board only; null:
             the board's). base (2026-12-09, .plans/ltw-board-into-game.md, Contract B) is the house board: a board spec (for
             example { laneW: 240, ...BOARD_NEW }) or null. create(match, opts) resolves opts.board when it is not undefined, else
             base, so a view made with no board follows the house board; an explicit null or {} is still today's board and an
             explicit spec wins. Read at create only (a session's Play again and restart make new views, so they re-read it); nothing
             else in the view reads base. null on every sheet page, so nothing changes anywhere until a host (the game) sets it.
   view.board   the resolved board of that view.
   How it works: the lane numbers (LANE_X0, LANE_X1, LANE_W, PIN_BOLT, BAR_X, BAR_RING, CALM_POP_X, POST_X, POST_FEET, POST_RECTS)
   are module variables put in force from view.board by useBoard on entry to create, update, draw and hitTest and put back in a
   finally, so outside those calls (layout, every exported number, a page reading them) everything keeps today's values.
   What follows the lane: its ground (on a lane other than 136 the engine field in the look's theme, not the pack's ground picture),
   the zone tints and edges, the line stripe, pin bolts, streaks and chargers' edge columns; the Barricade (wall ends BOARD_BAR.in in
   from each edge; its ring BOARD_BAR.ring outside the right edge while BOARD_BAR.grass px of field is left, else ringIn inside);
   every clamp and hit rect naming a lane edge; the calm pops' column (BOARD_POP); the scenery (TWC.slotsField.half gets o.lane =
   { x0, x1 } when the board is not today's). Rows at the line are spread (packSpread: each slot widened by one factor up to
   BOARD_SPREAD to fill its room); walkers fan out by laneW / 136 (fan). Gate pictures keep their size (160 wide); when the lane is
   wider than that (wings) a wall wing joins each end of each gate to the lane's edge (drawWings: the Orcs' timber when that side
   wears 'orcs', the Aliens' low metal hull with its lime lamps when it wears 'aliens', else the engine gate's stone wall in that
   side's theme), sorted just before the gate's back part.
   guards 'edge': posts at postX (x0 + 44, x1 - 44, x0 + 16, x1 - 16: inner left, inner right, outer left, outer right), feet y 416
     (yours) and 136 (theirs). A guard out takes no row place: he stands in the front row at his own end of the line, the first out
     on a side 15 in from that edge, the next 28 further in; the rows pack between them.
   towers 'row': spots x 180, then right, then left, gap apart (54, less on a narrow lane). A side shows 1 + level towers (3 at
     most), each at level-0 size with the first stage's picture, no pips; an empty spot shows a faint marker (drawTowerMarker: a
     dashed plate at CALM_POST_ALPHA) at the spot's ground, rolling with it. Your towers stand rowBack px further from the line
     (BOARD_TOWER.back, the level-0 tower's height, so both sides stand as far from the line; never closer to it than their own
     place, their ground never lower than BOARD_TOWER.clear px above your guards' feet: clear 0, so at most on your guards' row);
     theirs stand at their place. TOWERS ON THEIR CIRCLES (2026-12-09, .plans/ltw-board-round-2.md, C1 and C2): a spot has two
     points, its ground (spotGround: yOf(tower) + rowBack, the circle's middle) and its picture base (spotBase: the ground +
     BOARD_TOWER.sink 5.5, the circle's half height), so a tower's lowest edge (the pack sheet's feet line) sits on its circle's front
     edge and its body over the circle. The marker and the plate are drawn at the ground (their ellipse at ground + 1); the picture,
     the muzzle, the upgrade's ring, stars and "Tower up!", the Spark's bolts, the hit rect, the highlight, the Barricade's wall
     (off shove rules) and the sort key take the picture base (towerBase is the middle spot's picture base on a 'row' board). Under
     every standing tower a solid plate (drawTowerPlate: the marker's ellipse rx x ry at ground + 1, the side's light colour at 0.85,
     an ink edge 1.6 wide, as drawPost's post with its guard at home). At the deepest line on BOARD_NEW the Rival's circles sit on
     their guard posts' row (yOf(90) + 1 = 136.8 against the plates' 137) and yours on your posts' row (416 + 1). Today's board has
     no ground or sink: rowSink is 0 off a 'row' board. towerBase and spotBase
     carry it, so the muzzles, darts, balls, the upgrade pop, the Barricade's wall, the hit rect and the highlight follow. An upgrade
     pops the new tower in on its spot with the ring there (past three towers the middle one pops); "Tower up!" pops above the new
     tower for your upgrade only (upPopAt), the Rival's has no word (THE GATE STOP, V2). Dart k leaves from tower k's
     muzzle (rowDart); a ball at a gate is shown from every tower standing, only the first lands with sound and effects (the others
     carry echo: true). Depth: the standing towers are one item keyed at their picture base + 0.5 (in every style: calmTowerY is not
     used on a row), the empty spots' markers and the standing towers' plates another keyed at their ground - 0.5 (drawTowerMarkers,
     drawn left to right). The ground order (THE GATE STOP, V3,
     groundFirst): every guard-post plate (drawPost) and every row's markers and plates of a frame are drawn before every unit, guard,
     tower, wall and bounce of that frame, whatever their feet's y; against the gates' pictures and wings each keeps its place in
     the sort by y, except one that would come after a figure drawn before a gate (then it moves to just before the first figure).
     The Barricade, the hit rect and the 'tower' highlight take the whole row (rowSpan).
   tag 'flags': no post; the line is the calm stripe in any style from flagX[0] to flagX[1]; two flags fly from its ends
     (drawFlags: "PUSH" and the side's push; THE FLAGS' WORDS below). Yours hangs down; theirs hangs down with foeFlag 'down' and
     stands up from the line with 'up' (boardLive.foeFlag overrides), its text upright in the same order. The harder pusher waves
     hard and stands bigger (BOARD_FLAG.big 1.25), the other flag (and both on equal pushes) barely moves (BOARD_FLAG.idle); no flag is
     ever drawn at a lowered alpha; the push tag's jump (v.bigT) is made by that side's flag; a running Rally's gold bar and "x2"
     sit across the line from its cloth (above the line for a down flag, below it for an up one). The "+N push" pops of a Brute or
     Giant joining the line and of the guards arriving are placed clear of both flags (popClear: BOARD_FLAG.popGap px from either
     flag's box at its largest, inside the lane, and never moved to the calm battle's gutter column); on today's board they are
     placed as before.
     TWC.slotsView.boardFlag -> a frozen copy of BOARD_FLAG (the numbers above; idle frozen too), for a page's checks.
     THE FLAGS' WORDS (2026-12-09, .plans/ltw-board-round-2.md, Contract F; sizes and places moved by .plans/ltw-board-into-game.md,
     F5 and F6): each flag reads two lines, "PUSH" (caps, BOARD_FLAG.word size 11, where "YOU" / "THEM" was) and the side's push (num,
     size 20) centred in the room the third line left: hanging down at y 10 and 31 under the root (PUSH 4.5 to 15.5, the number 21 to
     41, the notch at 47); standing up the exact mirror about the line, "PUSH" next to the line at local y -10 and the number at -31
     (6 px clear of the notch at -47). No "YOU", no "THEM", no lower-case "push"; white with the ink outline, inside maxW (w - 4);
     each line moves sideways with the cloth under it (wave x its distance from the root / h). Who is who is told by colour and
     place (flagX[0] yours, flagX[1] theirs).
     RALLY ON THE FLAG (the same plans, Contracts Y and F): no fire. While a side's Rally runs a gold bar (BOARD_FLAG.barW 24 x 8,
     filled gold, not the side's colour) is drawn centred on its flag's x, its middle BOARD_FLAG.barDy 11 from the line's middle ky
     on the side away from the cloth: above the line for a cloth that hangs down (yours always; theirs when foeFlag is 'down'), below
     it for one standing up; the stripe's edge is 4 from ky, the bar's 7. It does not scale with the flag. "x2" (BOARD_FLAG.x2: size
     15, gold, outlined, weight 900) is centred on the bar's x, x2.dy 14 px further from the line than the bar's middle. No gold
     circle behind the units at the line (drawRallyGlow is not called on a 'flags' board); the flash when Rally starts and the "x2"
     pop as before.
   THE MIDDLE OF THE LINE (2026-12-09, .plans/ltw-board-round-2.md, Contract M; any board but today's, !isDefault): a side's units
     at the line are taken in hit order (push descending, then the rules' own order: the rules hit the first of the biggest), and
     the rows are filled in that order: the first six in the front row, the rest in rows of five, left to right. In the front row
     the first in hit order stands in the middle, so the one the other side hits now is always there (even when it is not one of
     the six that strike); every other front-row unit has a wing, left or right, kept while it stays in the front row (the unit
     record's wing and wingAt); a unit new to the row (arrived, moved up from a back row, or pushed out of the middle by a bigger
     arrival) joins the wing with fewer units (a tie: the right); within a wing the units stand in hit order, the soonest next to
     the middle; when the middle one dies the next in hit order steps in from its wing. When the wings differ by two or more the
     outermost unit of the larger wing changes wings, to the outer end, at most one a side a frame (v.wingSwap[side] keeps the
     last: { tick, id, from: [left, right] }); that is the only way a unit crosses the middle. The row is then packed left to right
     as before (packSpread, the guards out at the ends). Positions only: no rule, event or animation changes; no random source.
     Today's board fills the rows in the rules' order, as it always has.
   THE HURT SOLDIER'S BAR (the same plan, Contract H; any board but today's): under the calm battle a living small soldier (a
     fighter that is not a Brute or a Giant) shows its health bar once hurt (hpF under 0.999) until it dies; none whole, none dead
     or gone. Chargers and guards as before; Brutes and Giants as before (always, while living). Without calm every hurt unit has
     one already.
   count 'pop': drawCountPop, over the field and under the result card, at the banner height farther from the line (the other one
     while a banner is up); the faint numeral (drawCountdown) is not drawn.
   alerts false: drawZoneLabels draws nothing, and a zoneEnter pushes no "RAID!" banner (THE GATE STOP, V1; the zone flash,
     raidBannerT and the raid sound with its 3 s spacing are as with alerts on; "FIGHT!" and every other banner unchanged).
   All the numbers are the BOARD_* block beside FEEL.

   ============================================================================================================
   GUARDS STOP AT THE MIDDLE (2026-12-08, .plans/ltw-guards-halfway.md step 2, Contract V; NOT MEASURED)
   ============================================================================================================
   The rules' post.half (round4 and round4b only; read from the match's rules by truthiness, with the post guards: halfOn) makes
   guards that are out push and hit only on their own half and stop the line at the middle (rules-slots.js, GUARDS STOP AT THE
   MIDDLE). No event, state field or public field is new; the view reads R.post.half, R.lane, the line and publicView guardHome.
     V1  the calm battle: every living Brute or Giant has its HP bar, full or not (unitBar); since THE END ON SCREEN (B1) a dying or
         fading one has none, hurt or not; a small soldier and a Charger none (a hurt small soldier has one on any board but today's
         since THE HURT SOLDIER'S BAR, under THE BOARD). Without calm nothing changes (every hurt unit).
     V2  halfOn: a guard out never stands past the middle on the far side. While the line as shown is past the middle from his side
         (guardLine), his place is where it would be with the line at the middle: the same sideways place, the rows worked out from
         the middle (gBase, gSp in place), in both board modes (the rows, and BD.guards 'edge'); the units' rows stay at the line.
         When the line comes back onto his half he follows it as before. He strikes only on a guardHit, which the rules send only
         while he works; the "+N push" pop fires once when he first reaches his place (arrivals, as before).
     V3  (removed 2026-12-08 by THE END ON SCREEN, G1: there is no walk-home timer under the guards; they still stand at the middle
         and walk home when the rules send them)
     V4  every whole number printed for the Gate shield rounds up as a gate's does (gateNum: the shield bar, the result card's
         "+ N shield"; slots-dock.js the Rival readout's "+N"). The "+N shield" pop and the log line print the rules' own numbers.
     V5  a 'row' board's "Tower up!" (upPopAt, UP_POP): its whole box (popW across, upH up and down, its 30 px rise) inside the
         canvas with a 6 px margin and 4 px clear of both flags at their largest; above the new tower first, else beside it (either
         side) (order since THE GATE STOP, V2, which also drops the Rival's word); where no place clears both flags (a narrow lane with the line near the middle), the first of those clear of your flag.
     V8  without post.half every guard and every draw call is as before (guardLine null); V4 and V5 apply to every tab (V5 on a 'row'
         board only, which today's board is not).

   ============================================================================================================
   THE END ON SCREEN (2026-12-08, .plans/ltw-end-timing-cleanup.md step 1, Contracts E, B, G, P; look only, NOT MEASURED)
   ============================================================================================================
   No rule, event, state field or public field changes; only when the view shows the end, and what the session hangs off it.
     E1  the end is shown at the first view step (update) where m.over is set and no gate has a break pending (v.gates[gi].pend false
         on both). A match that ends with no gate breaking (time up) shows it on the step that first sees m.over, as before. A gate
         break shows it on the step its last ball lands and breakNow runs (stepGates), up to a ball's flight (0.42 s) after the rules'
         end. Never later than END_WAIT (0.6) s of view time after the view first saw m.over (v.overSeen): a break still pending then
         is made at once (breakNow). Every clock advances in update, never in draw.
     E2  v.overAt, v.endT and v.endWin are set at that moment and not before; the confetti or dust (drawEnd), the sweep (splitY), the
         view's own card (draw with opts.again) and its hit test read them.
     E3  the "THEIR GATE FALLS" / "YOUR GATE FALLS" banner is pushed by breakNow (when the gate breaks on screen), life 2.0 s, same
         text, colour ('you' for theirs, 'foe' for yours) and size 26; the gateBroken event only marks the break pending. A view made
         on a match already over sets v.overAt at create (v.overSeen too) and shows no banner, confetti or sweep, as before.
     E4  the session sets s.overT (with s.stats, hostEnd and the music's end) on the first step where m.over is set and
         s.view.overAt is set, after update. Between the rules' end and the shown end: send refuses (the rules are over), picker(s) gives
         where null and no again, a hosted one buttons []; touches do nothing; nothing reads a null s.overT as a number; the result
         card, onEnd and the end music wait; status(s) already reports the rules' end.
     E5  CARD_DELAY is 2.0 s (CARD_IN 0.4, CARD_READY 2.4) from the shown end, for every end: a time-up's TIME UP banner (2 s) is not
         covered either.
     B1  unitBar: under the calm battle a Brute or Giant record that is dead or gone has no bar, hurt or not (it drops the moment the
         view gets its death, or it leaves); a living one always has its bar. Without calm nothing changes.
     G1  the guards' walk-home timer bars are gone (GUARD_TIMER, guardTimer, drawGuardTimers, the kit's GUARD_TIMER); with post.half on
         or off no other draw call differs.
     P1  pinStarts: on a 'flags' board the "Pinned n s" pop is made through flagPop (same text, colour, size, life and y), so it sits
         between the flags (popClear) and the calm battle's column (calmPlace) leaves it there; on any other board as before.

   ============================================================================================================
   FLAGS, METEOR AND CLOUD (2026-12-14, .plans/ltw-flags-meteor-cloud-into-game.md step 4; look only, NOT MEASURED)
   ============================================================================================================
   Three effects picked on concept sheets 11, 12 and 13, drawn by those sheets' own takes scripts (TWC.fxTakes, TWC.sparkTakes,
   TWC.rallyTakes), which this file never loads: every call goes through a guard (takesOf: an object with a draw function), a take
   that throws is caught, the frame goes on and the first error's text is kept on the view as v.takeErr (null while clean). New view
   state, made in reset: v.flagRun [side 0, side 1] (null or { plays, endC }), v.casts, v.storms, v.tkT (the takes' clock), v.tkShake
   and v.takeErr. Nothing new touches the effects' seeded stream (v.fx) on an event older tabs have: new code runs only on meteor,
   storm, a gateHit with cast, a spark with cloud, or behind FEEL.flags.on. Every clock advances in update (takeStep), never in draw.
     Flags   FEEL.flags { on: false }. Drawn only with FEEL.flags.on, a 'flags' board and TWC.rallyTakes loaded, in drawIn right after
             the ground (under the push flags, the units and the bars), by TWC.rallyTakes.draw(ctx, th, 'you' | 'them', shownT, { view,
             match, caster, lane, pick: FLAG_PICK, rally: { on, left, full, until, plays, endC } }) at the shown match time (shownT),
             inside a save and restore. One run per side, kept whether drawn or not: a Rally (buff, card rally) starts { plays: [e.t],
             endC: null } when the side has none; a Rally while endC is null changes nothing (no second entrance); once that side's
             Rally has run out endC is set once (the rules' end); the run is dropped at endC + TWC.rallyTakes.after(FLAG_PICK)
             (FLAG_AFTER 0.65 without it); a Rally after endC is set starts a fresh run at once. No sound call (Rally's own sound).
             With looks worn, a side whose look offers a flag picture (TWC.slotsPacks.flagOf(look), the pack sheet's Rally flag cell,
             plan .plans/ltw-pack-flag-and-check-cleanup.md) has it passed to the take as opts.picture, so the pack's own flag is
             planted, rocked and rippled; a side whose look gives no picture and has a theme of its own (L.th with colours) has that
             theme passed as opts.wear (plan .plans/ltw-lock-rule-flag-music.md, Contract F), so the take's own flag flies in the
             look's own colour (its 'you' colours) from either seat, not the seat's; never both keys. Without looks worn the opts
             carry neither key and the flag takes the seat's colour, as before.
     Meteor  a meteor event starts a cast { side, t0, at, dmg, landed, shield }; its landing (gateHit with cast: true) never takes a
             tower ball: it lands at once through landBall at the gate (the gate's flash, shake, "-n" and gateHit sound) and marks the
             side's oldest cast not yet landed, shield true only when amount is 0. Until then shield reads true when the target's Gate
             shield is at least the damage. Drawn by TWC.fxTakes.draw(ctx, th, 'mt-streak', 'cast' | 'hit', c, { view, caster, shield })
             with c = v.tkT - t0, until the take's end (3.8).
     Cloud   a storm event starts a storm { side, t0, delay (at - t), back, fwd, dmg, hits: null, band: null }. With TWC.sparkTakes
             loaded and a storm of that side without hits, a spark with cloud: true fills it (band { a: min, b: max }, the victims, each
             hit { t, c, id, kind, x, hp0, hp1, killed } read from the match and the view's records: killed when the unit is gone or at
             0, hp1 0 when gone, hp0 = hp1 + the storm's damage) and none of the old Spark runs (no bolts, number, sound, burst, shake or
             flash; the per-unit hit marks stay). Without the take, or with no storm to fill, the old Spark runs as before. Drawn by
             TWC.sparkTakes.draw(ctx, th, 'drop', 'cast' | 'hit', c, { view, match, caster, shadow, delay, spread: 0, band, victims,
             hits }) until TWC.sparkTakes.timeOf('drop', opts).end.
     Where   the Meteors and the clouds are drawn at the end of the session's own frame (sframe, after its effects layer), over the
             whole match screen, the dock included, translated by the field's shake; none once the result card shows (from the moment
             drawCard starts drawing it, CARD_DELAY after s.overT). A view drawn alone (draw) never draws them.
     Clock   v.tkT is shownT while the match runs; once it is over it runs on in screen time from there, so an impact under way plays
             out. The flags use shownT.
     Shake   each frame update sums TWC.fxTakes.shake('mt-streak', c) and TWC.sparkTakes.shake('drop', c, opts) over the casts and
             storms on screen into v.tkShake; drawIn adds it to the effects' shake (only when it is not zero) and the takes are drawn
             with the same sum.
     Sound   in update only, on a view whose sound is on: per cast TWC.fxTakes.sound('mt-streak', 'cast', c0, c1, { speed: 1 }) and per
             storm TWC.sparkTakes.sound('drop', 'cast', c0, c1, { delay, spread: 0, speed: 1 }) over the frame's span (the first span
             from -1), so both players hear both sides' casts. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2, W = 360, H = 640;

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function c01(v) { return clamp(v, 0, 1); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function seg(t, a, b) { return b <= a ? (t >= b ? 1 : 0) : c01((t - a) / (b - a)); }
  function fmtClock(secs) {
    const s = Math.max(0, Math.floor(num(secs, 0) + 1e-6));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function fmtN(n) { return String(Math.round(num(n, 0) * 10) / 10); }
  function inRect(x, y, r) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function centre(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  function copy(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function sideKey(s) { return s === 1 ? 'foe' : 'you'; }
  // Move cur toward tgt: exponential at `rate` a second, never faster than maxV a second.
  function approach(cur, tgt, dt, rate, maxV) {
    const d = tgt - cur;
    let st = d * (1 - Math.exp(-rate * dt));
    const lim = maxV * dt;
    if (st > lim) st = lim; else if (st < -lim) st = -lim;
    return cur + st;
  }

  /* ------------------------------------------------------------------ the Rival styles (the picker) */
  // Names, groups and one-line descriptions from the plan's "Rival styles" table (the ids are TWC.slots.STYLES plus
  // adaptive, the Best bot).
  const STYLES = [
    { id: 'mix', name: 'Mix', group: 'Natural', how: 'Takes whatever card is worth most right now.' },
    { id: 'reactor', name: 'Reactor', group: 'Natural', how: 'Answers the card you just played if it can, else plays like Mix.' },
    { id: 'planner', name: 'Planner', group: 'Natural', how: 'Plays only a strong card, unless its energy is about to be wasted.' },
    { id: 'rareHunter', name: 'Rare hunter', group: 'Simple', how: 'Always the rarest card. Re-rolls for rares.' },
    { id: 'coinFlip', name: 'Coin flip', group: 'Simple', how: 'A random card, at once.' },
    { id: 'armyOnly', name: 'Army only', group: 'Simple', how: 'A Brute or a Giant if offered, else the first card.' },
    { id: 'buffsOnly', name: 'Buffs only', group: 'Simple', how: 'Rally, March, Upgrade or Overclock if offered, else the first card.' },
    { id: 'firstCard', name: 'First card', group: 'Simple', how: 'Always the first card offered.' },
    { id: 'adaptive', name: 'Best bot', group: 'Hard', how: 'The strongest fitted player the lab found for this tab.' },
  ];
  const GROUPS = ['Natural', 'Simple', 'Hard'];
  const STYLE_BY = {};
  for (const st of STYLES) STYLE_BY[st.id] = st;
  const DEFAULT_STYLE = 'mix';
  function styleName(id) { return STYLE_BY[id] ? STYLE_BY[id].name : ''; }
  // cfg.styles -> [{ id, name, group, how, score }] in table order (unknown ids dropped; none = all nine, no scores)
  function offerOf(list) {
    const want = {};
    let any = false;
    if (Array.isArray(list)) {
      for (const e of list) {
        const id = typeof e === 'string' ? e : e && typeof e === 'object' ? e.id : null;
        if (typeof id !== 'string' || !STYLE_BY[id] || want[id]) continue;
        const sc = e && typeof e === 'object' ? e.score : null;
        want[id] = { score: typeof sc === 'number' && Number.isFinite(sc) ? sc : null };
        any = true;
      }
    }
    return STYLES.filter((st) => !any || want[st.id]).map((st) => ({ id: st.id, name: st.name, group: st.group, how: st.how, score: any ? want[st.id].score : null }));
  }
  function dotKey(score) { return score >= 70 ? 'hp' : score >= 40 ? 'gold' : 'hpLow'; }

  /* ------------------------------------------------------------------ layout */
  const RULES0 = (TWC.slots && TWC.slots.RULES) || null;
  const ZONES = RULES0 && Array.isArray(RULES0.zones) ? RULES0.zones.slice() : [43, 57];
  const DOCK = { x: 0, y: 500, w: 360, h: 140 };
  const DOCK_IN = { x: 6, y: 506, w: 348, h: 128 };
  // THE BOARD (the header): the lane's edges and width are module variables that useBoard sets from a view's board on entry to
  // create, update, draw and hitTest and puts back to these values (today's lane) on the way out; everything else sees these.
  let LANE_X0 = 112, LANE_X1 = 248, LANE_W = LANE_X1 - LANE_X0;
  const CX = 180;
  const Y0 = 440, Y100 = 102, PXL = (Y0 - Y100) / 100;
  function yOf(u) { return Y0 - num(u, 50) * PXL; }
  function laneOf(y) { return (Y0 - num(y, yOf(50))) / PXL; }
  const EDGE_YOU = yOf(ZONES[0]), EDGE_THEM = yOf(ZONES[1]);
  const LABEL_Y = { them: 180, mid: Math.round((EDGE_THEM + EDGE_YOU) / 2), you: 360 };
  const GATE = [{ x: CX, y: 462 }, { x: CX, y: 78 }];
  const GATE_RECT = [{ x: 100, y: 418, w: 160, h: 70 }, { x: 100, y: 34, w: 160, h: 70 }];
  const GATE_OUT = [446, 100];                     // feet y where units and guards leave and enter each gate
  // Where chargers run: EDGE_IN px inside the lane's edge; a big charger (drawn 1.5 x, with its flame) EDGE_IN_BIG px in, so its
  // body stays inside the lane and its flame (about 22 px each side) stays clear of the flag post (x 96 to 100) and the right
  // gutter's tags (from x 256).
  const EDGE_IN = 11, EDGE_IN_BIG = 16;
  function edgeX(e, big) { const d = big ? EDGE_IN_BIG : EDGE_IN; return num(e, 1) < 0 ? LANE_X0 + d : LANE_X1 - d; }
  const HUD = { x: 0, y: 0, w: 360, h: 36 };
  const CLOCK = { x: 140, y: 5, w: 80, h: 26 };
  const RIVAL_TAG = { x: 31, y: 18 }, RIVAL_NAME = { x: 62, w: 74 }, YOU_TAG = { x: 322, y: 484 }, LATE_TAG = { x: 304, y: 18 };
  // NO TIME LIMIT (2026-12-08): the "Damage x<n>" pill at LATE_TAG is never wider than maxW (sheet 8's slots-field.js keeps 90 x 26
  // clear for it); at size 12 if it fits, else the type steps down by 0.5 to at least min
  const LATE_PILL = Object.freeze({ size: 12, min: 9, maxW: 90 });
  // The live gate damage multiplier (kit.lateX): 1 before m.late; then the rules' TWC.slots.lateMult(m) (pure in m.t and m.R), never
  // below late.mult (2 where nothing says otherwise). A match from rules without lateMult reads late.mult, as before.
  function lateX(m) {
    if (!m || !m.late) return 1;
    const R = rulesOf(m), base = Math.max(1, num(R && R.late ? R.late.mult : 2, 2));
    const f = TWC.slots && typeof TWC.slots.lateMult === 'function' ? TWC.slots.lateMult : null;
    let x = base;
    if (f && R) { try { x = num(f(m), base); } catch (err) { x = base; } }
    return Math.max(base, x);
  }
  // The banner a damage step raises (kit.lateBanner): 'DOUBLE DAMAGE' at 2, 'TRIPLE DAMAGE' at 3, 'DAMAGE x4' and up after
  function lateBanner(mult) {
    const n = num(mult, 2);
    return n === 2 ? 'DOUBLE DAMAGE' : n === 3 ? 'TRIPLE DAMAGE' : 'DAMAGE x' + fmtN(n);
  }
  const RIVAL_BOX = { x: 4, y: 38, w: 96, h: 64 };
  // THE CALM BATTLE (the header): the Rival gate's HP bar and number lifted this far (px) above the battlements, and where a Rival
  // fly that would start or end in RIVAL_BOX starts or ends instead (the Rival gate's top centre, GATE_RECT[1]'s top edge)
  const CALM_BAR_DY = -35, CALM_POST_ALPHA = 0.55, CALM_FLY = { x: 180, y: 34 };
  // THE CALM BATTLE, the meeting point (the header): the line's stripe reaches CALM_LINE.over px past each lane edge and is
  // CALM_LINE.h px tall; the zone edges are CALM_EDGE.lw px of ink at CALM_EDGE.alpha, the lane's width only
  const CALM_LINE = { over: 6, h: 8 }, CALM_EDGE = { lw: 2, alpha: 0.22 };
  function calmOf(th) { return !!(th && th.skin && th.skin.calm === true); }
  // A fly (v.flies) as drawn in th: with calm, a copy whose start or end inside RIVAL_BOX is CALM_FLY; else the fly itself.
  function calmFly(th, f) {
    if (!calmOf(th)) return f;
    const a = inRect(f.x0, f.y0, RIVAL_BOX), b = inRect(f.x1, f.y1, RIVAL_BOX);
    if (!a && !b) return f;
    const c = Object.assign({}, f);
    if (a) { c.x0 = CALM_FLY.x; c.y0 = CALM_FLY.y; }
    if (b) { c.x1 = CALM_FLY.x; c.y1 = CALM_FLY.y; }
    return c;
  }
  // the driven mode's note pill: centre y 45 (24 tall: y 33 to 57, under the clock pill and above the Rival's shield bar), at most
  // the Rival's gate wide (x 100 to 260)
  const NOTE_PILL = { y: CLOCK.y + CLOCK.h + 14, size: 12, maxW: 160 };
  // THE CALM BATTLE (the header; the menu into the game plan, .plans/ltw-slots-menu-into-game.md, step 2): the note pill's centre y
  // under calm, the nearest place clear of the Rival gate's lifted HP bar and of the clock pill. The lifted bar (engine.js draw.gate,
  // barDy CALM_BAR_DY) runs from GATE[1].y - 6 + CALM_BAR_DY to GATE[1].y + 10 + CALM_BAR_DY (y 37 to 53), its ink outline 1 px past
  // that (to 54); the pill (24 tall) starts 1 px under the outline: y 55 to 79, centre 67 (its shadow to 82)
  const CALM_NOTE_Y = GATE[1].y + 10 + CALM_BAR_DY + 1 + 1 + Math.round(NOTE_PILL.size + 12) / 2;
  const GUTTER_R = 304, TAG2_DX = 4, TAG_X = 44, TAG_Y = [120, 420];
  // THE CALM BATTLE, whose is whose (the header): the pad in a side's colour under its fighters at the line (one ellipse a figure:
  // its ring's half width x its scale + grow wide, ry of that tall; an ink rim edge px wider at rimA, then the colour at a); a
  // figure's hit flash at CALM_HIT of its strength; a pop text that starts in the lane within CALM_POP.near px of the line is drawn
  // at x CALM_POP.x (the left gutter, where the push tag stands without calm) at its own height
  const CALM_PAD = { grow: 4, ry: 0.45, edge: 2, a: 0.8, rimA: 0.55 }, CALM_HIT = 0.35, CALM_POP = { near: 60, x: TAG_X };
  // THE BOARD: the calm pops' column (CALM_POP.x on today's board) and the pin's bolts follow the lane (useBoard)
  let CALM_POP_X = CALM_POP.x;
  const PIN_R = 9;
  let PIN_BOLT = [LANE_X0 + 1, LANE_X1 - 1];
  const BUBBLE = { x: 64, w: 232, slots: [140, 235, 330] };
  const BUBBLE_CLEAR = 95;                         // the bubble moves when the line comes closer than this (px)
  const BANNER_Y = [225, 315];
  const TS = 0.8;                                  // War Tower scale at level 0
  const TS_STEP = 0.16;                            // the War Tower is this much bigger per Tower upgrade level
  const TIP_R = 4.5;                               // a Tower level pip's radius (gold, beside an upgraded tower)
  const TIP_STEP = 12;                             // the gap from one level pip's centre to the next
  // An upgraded tower's extra darts (dart events with `extra` k): the k-th leaves EXTRA_GAP x k s after the volley's first
  // dart, from EXTRA_SIDE px to one side of the muzzle (right for odd k, left for even, across its line of flight), drawn
  // at EXTRA_SCALE of a dart. Drawing only: no number shown on screen comes from these.
  const EXTRA_GAP = 0.07, EXTRA_SIDE = 6, EXTRA_SCALE = 0.7;
  const FEET_OFF = [9, -1];                        // a unit's feet below its lane point (px), per side
  const FRONT_FEET = [14, -6];                     // the front row's feet from the drawn line (px), per side
  const ROW_MAX = 12, ROW_MIN = 3;                 // row spacing (px) and the tightest it gets near a gate
  const FEET_LIMIT = [484, 94];                    // rows never go past these feet y (behind each gate wall)
  const FIGHTER = { grunt: true, brute: true, giant: true };
  const BIG = { brute: true, giant: true };        // the card units (drawn as the engine's brute; the Giant much bigger)
  // formation slot widths and drawn half widths (centres kept this far in); bigbrute / biggiant / bigcharger are round two's big
  // versions (spawn.big, the unit's big), guard the sheet 7 shield bearer with his big shield
  const SLOT = { grunt: 22, brute: 34, giant: 50, guard: 28, bigbrute: 44, biggiant: 64 };
  const HALF = { grunt: 14, brute: 22, giant: 33, guard: 15, bigbrute: 29, biggiant: 42 };
  const SCALE = { grunt: 0.9, brute: 1, giant: 1.55, charger: 0.95, guard: 1, bigbrute: 1.35, biggiant: 2.0, bigcharger: 1.5 };
  const BODY = { grunt: 11, brute: 15, giant: 15, charger: 9, guard: 11 };   // body centre above the feet (x scale)
  // The purple flame behind a big unit (flame()): the width of the body it wraps at scale 1 (a Brute or Giant is drawn as the
  // engine's brute, 30 wide; a charger as its runner, whose flame is sized a little over its 16 px body).
  const FLAME_BODY = { brute: 30, giant: 30, charger: 16.5 };
  // Sheet 7, the guard posts: four a side, in the order they fill (inner left, inner right, outer left, outer right), out in the
  // gutters beside each gate so the units and the chargers walking out of the gate never cross them; feet y per side. A guard on
  // a post stands about 30 px tall above his feet and 26 px wide.
  // THE BOARD: with guards 'edge' the posts, their feet and their rects come from the board (useBoard); these are today's.
  let POST_X = [84, 276, 58, 302];
  let POST_FEET = [420, 132];
  let POST_RECTS = [0, 1].map((s) => [{ x: 46, y: POST_FEET[s] - 30, w: 52, h: 38 }, { x: 262, y: POST_FEET[s] - 30, w: 52, h: 38 }]);
  const POST_X0 = POST_X, POST_FEET0 = POST_FEET, POST_RECTS0 = POST_RECTS;
  const POSTS_MAX = 4;
  // Sheet 7, the Gate shield: a second bar on top of the gate's HP bar (the engine's HP bar is x 136 to 224, y gate - 6 to gate + 10),
  // on the HP bar's scale (shield / gate HP), its number in the middle. SHIELD_KEY is its palette colour.
  const SHIELD_KEY = 'shield';
  const SHIELD_BAR = [0, 1].map((s) => ({ x: 136, y: GATE[s].y - 21, w: 88, h: 12 }));
  const PLATE_DROP = 0.3, PLATE_LIFE = 0.9, CRACK_LIFE = 0.7;   // the plate's fall and its whole life; the shatter (seconds)
  // Sheet 7, the Barricade: a timber wall across the lane (x BAR_X), inside the pin bolts, BAR_BACK px behind its owner's War Tower
  // (from the tower's shown base toward its owner's gate), so it follows the tower; kept BAR_GATE_GAP px clear of its owner's gate
  // rect (GATE_RECT's field-facing edge; the wall is drawn from y - BAR_TOP to y + BAR_FOOT). BAR_DY is only where a blocked
  // charger bounces: BAR_DY px on the wall owner's side of the line. Its timer ring in the right gutter at the wall's height.
  // THE BOARD: the wall's ends and its ring's x follow the lane (useBoard); these are today's.
  let BAR_X = [126, 234], BAR_RING = { x: 258, r: 9 };
  const BAR_DY = 9;
  const BAR_BACK = 12, BAR_TOP = 7, BAR_FOOT = 6.5, BAR_GATE_GAP = 2;
  // Round three, the guards' strike (guardHit, both sides; see THE GUARDS' STRIKE in the header): every guard out at the line jabs
  // GS_JAB px toward the target and back over GS_JAB_DUR s (a half sine); GS_LAND s after the event the target flashes white for
  // GS_FLASH s and GS_SPARKS spark streaks in the guards' side colour fly off it, GS_SPARK_DY px toward the guards. Drawing only:
  // no number shown on screen comes from these.
  const GS_JAB = 4, GS_JAB_DUR = 0.22, GS_LAND = 0.1, GS_FLASH = 0.2, GS_SPARKS = 3, GS_SPARK_DY = 5;
  const BUFF_ICON = [{ x: 280, y: 442 }, { x: 280, y: 66 }];   // the first buff timer beside each gate (the next 27 px right)
  const BUFF_R = 11;                               // a buff timer's radius
  const FLY_DUR = 0.85, FLY_POP = 0.4;             // Overclock's clock badge: flight and the pop where it lands (seconds)
  const FLY_TO = [{ x: CX, y: DOCK.y + 18 }, { x: RIVAL_BOX.x + RIVAL_BOX.w / 2, y: RIVAL_BOX.y + RIVAL_BOX.h / 2 }];   // your dock; the Rival readout
  // THE END ON SCREEN (2026-12-08, E1, E5): the most the shown end waits on a pending gate break after the view first saw m.over, and
  // the shown end to the result card (it was 1.4 s from the rules' end)
  const END_WAIT = 0.6;
  const CARD_DELAY = 2.0;                          // screen seconds from the shown end to the result card
  const CARD_IN = 0.4;                             // seconds the result card takes to scale in (with an overshoot)
  const CARD_READY = CARD_DELAY + CARD_IN;         // touches count once the card has settled, so chips sit on their touch rects
  const JERK = 0.3;                                // seconds a yank takes to settle on screen

  // Run 1, the feel pass (see THE FEEL PASS in the header): one switch and the numbers of each effect. Times in seconds, sizes in px,
  // alphas 0 to 1. A switch is read where its effect is made or drawn, so it may be flipped while a match runs.
  const FEEL = {
    // a played card's tile: flight time, the landing ring's time, tile w x h, arc height, scale at launch and at landing, tilt
    fly: { on: true, dur: 0.42, pop: 0.3, w: 24, h: 30, arc: 46, from: 1.2, to: 0.7, tilt: 0.3, ring: 34 },
    // the edge glow: width, peak alpha and pulse rate (radians a second) while raiding or raided, how fast it fades in and out; the
    // low-HP pulse below `low` of your gate's HP, its alpha and its slower rate
    edge: { on: true, w: 14, alpha: 0.5, rate: 6, fade: 5, low: 0.3, lowAlpha: 0.36, lowRate: 2.4 },
    // the line's streaks: lanes a second where they start and where they are full, fade rate, streaks per edge, their length, how far
    // behind the line they reach, how fast they flow, their alpha
    streak: { on: true, slow: 5, fast: 16, fade: 9, n: 4, len: 24, reach: 70, flow: 2.6, alpha: 0.8 },
    // double damage: the flash's time and alpha; the clock's pulse time, beats and growth
    late: { on: true, flash: 0.55, alpha: 0.32, pulse: 2.4, beats: 4, scale: 0.24 },
    // the countdown: from how many seconds, the numeral's size and alpha, its pop-in time and growth, red from `warn` down
    count: { on: true, from: 10, size: 112, alpha: 0.22, pop: 0.3, grow: 0.4, warn: 3 },
    // the start: the banner's life and size, the gates' pop time and growth, the gate rings' radius
    fight: { on: true, life: 1.3, size: 40, pop: 0.5, scale: 0.12, ring: 64 },
    // the end: how long it falls, confetti pieces (a win), dust specks (a loss), their fall speeds (px a second)
    end: { on: true, life: 2.4, confetti: 40, dust: 30, fall: 170, dustFall: 40 },
    // the gate stages (pack sheet v2, see THE GATE STAGES in the header): the switch for the damage drawn over each gate AND the drop
    // moment. The drop: how long the chips fly, how many (two more per stage), their launch height and sideways spread (px a second),
    // their fall (px a second squared), size and spin (radians a second); the dust puff's life, radius and alpha; the gate's pop time
    // and growth; its shake (px) and how long it lasts
    gate: { on: true, life: 0.75, chips: 8, up: 95, spread: 60, fall: 420, size: 3.4, spin: 9, puff: 0.6, puffR: 17, puffAlpha: 0.8, pop: 0.32, scale: 0.08, shake: 3.5, shakeTime: 0.35 },
    // run 2 (THE LOOKS in the header): the ring under every unit, charger and guard of both sides while looks are worn
    ring: { on: true },
    // run 2, step 4 (THE LOOKS in the header): the wash on each half of the ground when both sides wear the same pack (its alpha;
    // off since the wall-and-ground plan: Baz's rule is one ground for every pack), and the win sweep of the split from the line to
    // the loser's far edge (its time in seconds)
    territory: { on: false, tint: 0.1 },
    // the wall-and-ground plan (THE LOOKS in the header): home true draws both halves' ground and scenery in the home look (the
    // first listed pack, Blobbins: homeLook); false gives each half its own side's look, as before. whole (THE GROUND DRAWN ONCE,
    // 2026-12-09): with home and no wash the ground, the zone tints and the scenery are one pass over the whole field (drawTerritory);
    // false draws the two halves as before
    ground: { home: true, whole: true },
    sweep: { on: true, dur: 0.9 },
    // FLAGS, METEOR AND CLOUD (2026-12-14, see that block in the header): the Rally flags of sheet 13, drawn through TWC.rallyTakes on a
    // 'flags' board only; off by default (the game turns it on for its wide board)
    flags: { on: false },
  };
  // run 2: the ring's half width under each figure at scale 1 (about half the engine's ground shadow under it), times the figure's scale
  const RING_HW = { grunt: 12, brute: 18, giant: 18, charger: 9, guard: 14 };

  // THE BOARD (the header): every number of the board option. Sizes in px, times in seconds, alphas 0 to 1. Drawing and placement
  // only: no number shown on screen comes from these, and with today's board none of them is read.
  const BOARD_W = { min: 136, max: 300, def: 136 };   // the lane's width: clamped to min..max; def is today's
  const BOARD_EDGE_W = 150;                            // guards stand 'edge' whatever was asked once the lane is wider than this
  const BOARD_SPREAD = 1.6;                            // a row at the line: each slot widened by one factor up to this to fill its room
  const BOARD_ROW_PAD = 8;                             // a row fills its room less this (as today's packRow: LANE_W - 8)
  const BOARD_BAR = { in: 14, ring: 10, ringIn: 12, grass: 60 };   // the Barricade: its wall ends this far in from each lane edge;
                                                       // its ring this far outside the right edge while at least `grass` px of field is left
                                                       // right of the lane, else ringIn inside it
  const BOARD_POP = { max: 44, min: 16, back: 24 };    // the calm pops' column: min(max, max(min, x0 - back))
  const BOARD_GATE_W = 160;                            // the gate picture's width (GATE_RECT): wider lanes get a wall wing each side
  // the wall wings (in px from the gate's centre y): the engine gate's stone wall (engine.js draw.gate: wall y -12 to 20, merlons
  // 11 wide 8 apart from y -20, the side band y 13 to 20, the corner towers centred 63 out); the Orcs' palisade (slots-orcs-works.js
  // PAL: logs 36 wide, 140 tall with 40 tall points, on the feet line 20 below the centre, at 2.85 sheet px a game px; end towers
  // centred 226 sheet px = 79 out); the Aliens' hull, for their saucer gate (slots-aliens-works.js): a low metal wall on the same
  // feet line, with a light rim, a dark foot, lime lamps and a lamp post at the lane's edge (numbers fitted in a sketch beside the
  // saucer's picture). A wing runs from the lane's edge to under that gate's end (`join` px from its centre).
  const BOARD_WING = {
    stone: { top: -12, foot: 20, mTop: -20, mW: 11, mH: 12, mGap: 8, band: 7, join: 63 },
    timber: { foot: 20, w: 12.6, h: 49, tip: 14, join: 79, lw: 2.2 },
    hull: { top: -8, foot: 20, join: 58, r: 4, rim: 4.5, under: 9, lamp: { w: 11, h: 7, r: 2.2, dy: 8.5, step: 18 }, post: { w: 10, up: 7, r: 3, ball: 4.6 }, lw: 2.2 },
  };
  // the Orcs' palette for their timber wing when TWC.orcsPack.C is not loaded (slots-orcs.js THE PALETTE)
  const BOARD_TIMBER = { wood: '#734f40', woodLight: '#a07558', woodDark: '#4c3229', ink: '#2c1c30', iron: '#a79c9b' };
  // the Aliens' palette for their hull wing when TWC.aliensPack.C is not loaded (slots-aliens.js THE PALETTE)
  const BOARD_HULL = { metal: '#665a7e', metalLight: '#8f8aa6', metalDark: '#453a59', lime: '#96e02c', limeLight: '#d2f67e', ink: '#271734' };
  // guards 'edge': the four posts in from the lane's corners (inner left, inner right, outer left, outer right: x0 + in, x1 - in,
  // x0 + out, x1 - out) with their feet at feet[side]; a post's touch rect reaches `rect` px past its pair; a guard out stands in
  // the front row first px in from his own lane edge, the next one `next` px further in
  const BOARD_POSTS = { in: 44, out: 16, feet: [416, 136], rect: 12, first: 15, next: 28 };
  // towers 'row': three spots (the middle, then the right, then the left) gap px apart, less when the lane leaves under half px
  // either side of the outer ones; an empty spot's marker (a dashed plate rx x ry at the foot) at the alpha of an empty post in the
  // calm battle (CALM_POST_ALPHA); a ball at a gate from tower k aims spread px x its offset. Your towers stand back px further from
  // the line (the level-0 tower's height, 52 x TS, rounded; 0 puts them at their place), but their ground no lower than clear px above
  // your guards' feet (POST_FEET[0]) and never closer to the line than their place (rowBack). TOWERS ON THEIR CIRCLES (2026-12-09,
  // .plans/ltw-board-round-2.md, C1): clear 0 (was 26: the row may reach your guards' row), and a spot has two points, its ground (the
  // circle's middle, where the marker and the plate are drawn: spotGround) and its picture base sink px lower (the circle's half
  // height, ry), where the tower's picture stands, so its lowest edge sits on the circle's front edge (spotBase, towerBase)
  const BOARD_TOWER = { gap: 54, half: 24, max: 3, rx: 15, ry: 5.5, spread: 0.5, back: 42, clear: 0, sink: 5.5 };
  // tag 'flags': your flag at x max(min, x0 - out), theirs at min(max, x1 + out), each w x h with a swallow tail tail px deep. A
  // flag hanging down has its top dy px under the line's middle; one standing up (their flag with foeFlag 'up') has its foot dy px
  // over it and its tail at the top. Two lines of white text with an ink outline at these sizes, at these heights from the cloth's
  // root (word, num: px from the line's side of the cloth, down the cloth: the cloth hangs down, so the text is at y +word.y and
  // +num.y, and a cloth standing up is its mirror about the line, the text at -word.y and -num.y), upright and in the same order
  // either way; the side pushing harder waves hard (its free end swings wave px at rate radians a
  // second) and stands big times bigger; the other flag, and both on equal pushes, swing idle (idle.wave px at idle.rate). No flag
  // is ever drawn at a lowered alpha (2026-12-08: the dim is gone). The jump (a Brute, a Giant or guards join, a Rally starts) grows
  // it by jump, with a ring round the cloth; a running Rally's bar (barW x 8) sits across the line from the cloth, barDy px from the
  // line's middle, and "x2" x2.dy px beyond the bar. h 54 (2026-12-08, .plans/ltw-board-flags-barricade.md Contract F): the swallow
  // tail's notch sits at y 47.
  // THE FLAGS' WORDS (2026-12-09, .plans/ltw-board-round-2.md, F1; .plans/ltw-board-into-game.md, F5 and F6): "PUSH" (word, size 11)
  // where "YOU" / "THEM" was, and the side's push (num, size 20) centred in the room below it: hanging down "PUSH" at y 10 (4.5 to
  // 15.5) and the number at y 31 (21 to 41, the room from 15.5 to the notch at 47 has its middle at 31.25); standing up the exact
  // mirror: "PUSH" at local y -10, next to the line, and the number at y -31 (-41 to -21, 6 px clear of the notch at -47; "PUSH" was
  // 2.5 px from it). Each line moves sideways with the cloth under it (wave x its distance from the root / h), so it stays centred.
  // RALLY ON THE FLAG (.plans/ltw-board-into-game.md, F1 to F4): no fire. A running Rally's bar is barW 24 x 8, centred on the flag's
  // x, its middle barDy 11 from the line's middle ky on the side away from the cloth (above the line for a cloth hanging down, below
  // it for one standing up; the stripe is CALM_LINE.h 8 tall, so its edge is 4 from ky and the bar's is 7: a 3 px gap), not
  // scaled with the flag; its fill is gold. "x2": size x2.size 15, gold, outlined, weight 900, x2.dy 14 px further from the line
  // than the bar's middle.
  // Pops (popClear): on a 'flags' board a "+N push" pop (bigJoins, arrivals) is kept popGap px clear of either flag's box at its
  // largest (scale big x (1 + jump), its free end swung wave px, whether a Rally runs or not), inside the lane,
  // its width read as popEm of its size a character (popSpace for a space) plus the outline, popRise px of rise; a pop wider than the
  // room left is drawn smaller to fit.
  const BOARD_FLAG = {
    out: 26, min: 22, max: 338, w: 40, h: 54, dy: 2, tail: 7, big: 1.25, wave: 4, rate: 7, idle: { wave: 0.8, rate: 2.5 }, jump: 0.32,
    word: { size: 11, y: 10 }, num: { size: 20, y: 31 }, x2: { size: 15, dy: 14 }, barW: 24, barDy: 11,
    popGap: 4, popEm: 0.66, popSpace: 0.3, popRise: 30, popOver: 1.05,
  };
  // BOMBARD (2026-12-09, .plans/ltw-bombard-no-climbing-damage.md V2): while a side's Bombard runs (publicView buffs.bombard) its gold
  // bar and "x2" sit BEHIND that side's towers, on every board, stacked as the Rally bar is: the bar (the Rally bar's size, barW x
  // bar.h) nearer the towers and "x2" (BOARD_FLAG.x2.size, x2.dy from the bar's middle) beyond it toward that side's own gate,
  // centred on the tower group (today's board: its one tower; a 'row' board: the middle of its standing towers' spots). The box (the
  // bar and the text's room, text.half px either side of its middle) is `clear` px from every tower picture and plate of that side
  // (the rest picture: stage, scale and the upgrade's pop as drawn, wheels included; a plate's ellipse and its edge). It is drawn ONLY
  // while the whole box is also `clear` px from that side's gate picture (the central merlons, gate - 20 for yours, and the Gate
  // shield bar above them; the wall's base shade, gate + 25, for theirs); when there is no room (that side is raided deep and its
  // towers stand at its gate) it is not drawn at all and never moves elsewhere. The timer badge in the buff row still counts down.
  // The faint ground shadow under a tower is not counted as its picture.
  const BOMBARD_BAR = { h: 8, clear: 3, text: { half: 9 }, gate: { top: -20, bottom: 25 }, towerTall: [0, 46, 52, 58], wheel: 3.5, headRoom: 8 };
  // count 'pop': each second's numeral pops in over pop s (from `from` of its size, with the ease's small overshoot), holds, fades
  // from fade s and is gone at gone s into the second
  const BOARD_COUNT = { pop: 0.12, from: 0.5, fade: 0.45, gone: 0.7 };
  // the new looks, as one set (the page's three wide phones wear them with a laneW)
  const BOARD_NEW = Object.freeze({ guards: 'edge', towers: 'row', tag: 'flags', foeFlag: 'up', count: 'pop', alerts: false });
  // the page's live switches (TWC.slotsView.boardLive): foeFlag 'up' or 'down' draws their flag that way on every 'flags' board in
  // place of the board's foeFlag; anything else leaves the board's. A plain object: a page writes it, drawFlags reads it.
  // base (.plans/ltw-board-into-game.md, Contract B): the house board, a board spec (or null); create reads it only when its opts
  // have no board at all (opts.board undefined), once, at create. null on every sheet page.
  const boardLive = { foeFlag: null, base: null };
  // TWC.slotsView.board(spec) -> the frozen resolved board: the seven values, x0, x1, isDefault and the derived numbers (see THE BOARD
  // in the header). Absent, null, {} or anything not an object is today's board.
  function resolveBoard(spec) {
    const o = spec && typeof spec === 'object' ? spec : {};
    const laneW = clamp(num(o.laneW, BOARD_W.def), BOARD_W.min, BOARD_W.max);
    const guards = o.guards === 'edge' || laneW > BOARD_EDGE_W ? 'edge' : 'gutter';
    const towers = o.towers === 'row' ? 'row' : 'grow';
    const tag = o.tag === 'flags' ? 'flags' : 'post';
    const foeFlag = tag === 'flags' && o.foeFlag === 'up' ? 'up' : 'down';
    const count = o.count === 'pop' ? 'pop' : 'faint';
    const alerts = o.alerts !== false;
    const x0 = CX - laneW / 2, x1 = CX + laneW / 2;
    const isDefault = laneW === BOARD_W.def && guards === 'gutter' && towers === 'grow' && tag === 'post' && count === 'faint' && alerts;
    const B = BOARD_BAR, PS = BOARD_POSTS, TW = BOARD_TOWER, FG = BOARD_FLAG;
    let postX = POST_X0, postFeet = POST_FEET0, postRects = POST_RECTS0;
    if (guards === 'edge') {
      postX = Object.freeze([x0 + PS.in, x1 - PS.in, x0 + PS.out, x1 - PS.out]);
      postFeet = Object.freeze(PS.feet.slice());
      const span = PS.in - PS.out + 2 * PS.rect;
      postRects = Object.freeze([0, 1].map((s) => Object.freeze([
        Object.freeze({ x: x0 + PS.out - PS.rect, y: postFeet[s] - 30, w: span, h: 38 }),
        Object.freeze({ x: x1 - PS.in - PS.rect, y: postFeet[s] - 30, w: span, h: 38 }),
      ])));
    }
    const gap = Math.max(0, Math.min(TW.gap, laneW / 2 - TW.half));
    return Object.freeze({
      laneW, guards, towers, tag, foeFlag, count, alerts, x0, x1, isDefault,
      pinBolts: Object.freeze([x0 + 1, x1 - 1]),
      barX: Object.freeze([x0 + B.in, x1 - B.in]),
      barRing: Object.freeze({ x: W - x1 >= B.grass ? x1 + B.ring : x1 - B.ringIn, r: 9 }),
      popX: Math.min(BOARD_POP.max, Math.max(BOARD_POP.min, x0 - BOARD_POP.back)),
      fan: laneW / BOARD_W.def,
      wings: laneW > BOARD_GATE_W,
      postX, postFeet, postRects,
      spots: Object.freeze([CX, CX + gap, CX - gap]), gap,
      flagX: Object.freeze([Math.max(FG.min, x0 - FG.out), Math.min(FG.max, x1 + FG.out)]),
    });
  }
  const BOARD0 = resolveBoard(null);
  let BD = BOARD0;                                     // the board in force (useBoard); today's outside every view call
  // useBoard(b): puts board b in force (today's for anything that is not a resolved board) and returns the one it replaced, which
  // the caller hands back to useBoard when it is done (create, update, draw and hitTest do, in a finally).
  function useBoard(b) {
    const prev = BD, nb = b && typeof b === 'object' && typeof b.isDefault === 'boolean' ? b : BOARD0;
    if (nb === BD) return prev;
    BD = nb;
    LANE_X0 = nb.x0; LANE_X1 = nb.x1; LANE_W = nb.laneW;
    PIN_BOLT = nb.pinBolts; BAR_X = nb.barX; BAR_RING = nb.barRing; CALM_POP_X = nb.popX;
    POST_X = nb.postX; POST_FEET = nb.postFeet; POST_RECTS = nb.postRects;
    return prev;
  }
  // Run 1, sound (see SOUND in the header): the Rival's sounds play at this gain; the deal's cards sound this far apart (the dock's
  // flip gap, slots-dock.js FLIP_GAP, above the deal sound's 0.04 s minGap); the tick sounds over the last TICK_FROM seconds.
  const RIVAL_GAIN = 0.6, DEAL_GAP = 0.08, TICK_FROM = 10;
  // Where a card you play starts its flight when the session's cfg has no slotAt: the dock's three slots (slots-dock.js SLOT_R
  // centres); the Rival's cards start at its last-card chip in the readout.
  const SLOT_AT = [{ x: 66, y: 548 }, { x: 180, y: 548 }, { x: 294, y: 548 }];
  const RIVAL_CHIP = { x: RIVAL_BOX.x + RIVAL_BOX.w / 2, y: RIVAL_BOX.y + RIVAL_BOX.h - 18 };
  const EDGE_KEYS = ['you', 'foe', 'hpLow'];       // the edge glow's colours: you raid, you are raided, your gate is low
  const CONFETTI_KEYS = ['you', 'gold', 'youLight', 'white'];

  // The start screen (a panel over the field, the dock stays visible below it) and the result card.
  const START = { x: 12, y: 42, w: 336, h: 452 };
  const PLAY_BTN = { x: 100, y: 400, w: 160, h: 52 };
  const START_Y = { title: 66, head: 97, pick: 110, legend: 324, how: 336, sub: 472 };
  const CARD = { x: 12, y: 34, w: 336, h: 566, btn: { x: 90, y: 534, w: 180, h: 50 } };
  const CARD_Y = { band: 46, word: 70, pills: 113, how: 139, hp: 174, stats: 194, head: 236, pick: 248, legend: 461, how2: 471 };
  // The hosted result card's buttons (TWC.host; see "The hosted mode" in the header), by how many there are: one sits where Play
  // again is; two stack 12 px apart, the first on top, the second where Play again is.
  const HOST_BTNS = [[copy(CARD.btn)], [{ x: CARD.btn.x, y: CARD.btn.y - CARD.btn.h - 12, w: CARD.btn.w, h: CARD.btn.h }, copy(CARD.btn)]];
  const HOST_DEFAULT = [{ id: 'again', label: 'Play again' }];
  // The chip block: group label, then rows of up to three chips (102 x 32, 6 apart, so "Buffs only" keeps room beside
  // its dot; rows 6 apart; groups 8 apart). Nine chips in four rows (Natural 3; Simple 3 + 2; Hard 1): start screen
  // y 110 to 311, result card y 248 to 449.
  const CHIP = { w: 102, h: 32, gap: 6, rowGap: 6, groupGap: 8, label: 17, x0: 21, x1: 339, pad: 3 };
  const HOW_BOX = { x: 24, w: 312, h: 54 };

  // chipLayout(offer, top) -> { chips: [{ ..style, rect }], labels: [{ text, y }], bottom }
  function chipLayout(offer, top) {
    const chips = [], labels = [];
    let y = top;
    for (const gname of GROUPS) {
      const list = offer.filter((st) => st.group === gname);
      if (!list.length) continue;
      labels.push({ text: gname, y: y + 7 });
      let ry = y + CHIP.label;
      for (let i = 0; i < list.length; i += 3) {
        const row = list.slice(i, i + 3), rw = row.length * CHIP.w + (row.length - 1) * CHIP.gap;
        let x = CX - rw / 2;
        for (const st of row) { chips.push(Object.assign({}, st, { rect: { x, y: ry, w: CHIP.w, h: CHIP.h } })); x += CHIP.w + CHIP.gap; }
        ry += CHIP.h + CHIP.rowGap;
      }
      y = ry - CHIP.rowGap + CHIP.groupGap;
    }
    return { chips, labels, bottom: y - CHIP.groupGap };
  }
  function chipAt(lay, x, y) {
    for (const c of lay.chips) {
      const r = c.rect, p = CHIP.pad;
      if (x >= r.x - p && x <= r.x + r.w + p && y >= r.y - p && y <= r.y + r.h + p) return c;
    }
    return null;
  }

  /* ------------------------------------------------------------------ rules read-outs (guarded) */
  // Every number the view shows comes from here: the match's merged rules (m.R), else the rules file's RULES.
  function rulesOf(m) { return (m && m.R) || (TWC.slots && TWC.slots.RULES) || null; }
  function cardRule(m, id) { const R = rulesOf(m); return (R && R.cards && R.cards[id]) || {}; }
  function tickDt(m) { const R = rulesOf(m); return R ? num(R.dt, 0.1) : 0.1; }
  function capOf(m) { const R = rulesOf(m); return R ? num(R.timeCap, 120) : 120; }
  function pinDur(m) { return Math.max(0.1, num(cardRule(m, 'chargers').pin, 3.5)); }
  function sparkDmg(m) { return num(cardRule(m, 'spark').dmg, 25); }
  function baseDart(m) { const R = rulesOf(m); return Math.max(1, R && R.tower ? num(R.tower.dart, 4) : 4); }
  // Rally's and March's multipliers as the pops say them ("x2", "x2 speed")
  function rallyX(m) { const C = cardRule(m, 'rally'); return C.mode === 'double' ? 2 : num(C.dps, 2); }
  function marchX(m) { return num(cardRule(m, 'march').walk, 2); }
  function gateMax(m, i) {
    const R = rulesOf(m), mods = (m && m.mods) || {};
    return Math.max(1, num(mods.gateHp && mods.gateHp[i], R ? num(R.gateHp, 75) : 75));
  }
  // NO TIME LIMIT (2026-12-08), the gate's number and bar, on every tab and look. A living gate (HP above 0) reads ceil(HP), never 0
  // (gateNum; 1e-6 forgives a float's last bit, never below 1); it reads 0 only at 0. engine.js draw.gate (read only) prints
  // Math.round of the HP it is given and fills (bw - 4) x HP / max, so the view hands it gateShown(HP): the HP itself, raised to
  // gateNum(HP) - 0.5 where that is higher (Math.round of that is gateNum), so the bar is never more than half an HP fuller than
  // the truth. GATE_BAR: the fill's inner rectangle in the gate's own frame (engine.js draw.gate at the default w 150 and h 40: the
  // bar 88 wide from y -6 + barDy, the fill from x -42, y bar + 2, 84 x 12, round ends); while the gate lives and that fill would be
  // thinner than GATE_BAR.min (3) px, gateMinFill overdraws it GATE_BAR.min wide in the engine's colour, inside the same transform.
  // The result card's HP line (hpText) reads whole HP through gateNum too. Since GUARDS STOP AT THE MIDDLE (V4, the same day) so does
  // every whole number printed for the Gate shield (the shield bar's number, the card's "+ N shield", the dock's Rival readout); the
  // "+N shield" pop and the log line print the rules' own numbers.
  const GATE_BAR = Object.freeze({ x: -42, dy: -4, w: 84, h: 12, min: 3 });
  function gateNum(h) { h = num(h, 0); return h > 0 ? Math.max(1, Math.ceil(h - 1e-6)) : 0; }
  function gateShown(h) { h = Math.max(0, num(h, 0)); return h > 0 ? Math.max(h, gateNum(h) - 0.5) : 0; }
  function gateMinFill(ctx, th, x, y, hv, mx, barDy) {
    const f = c01(hv / Math.max(1e-9, mx));
    if (!(hv > 0) || GATE_BAR.w * f >= GATE_BAR.min) return;
    const fc = TWC.col(th, f > 0.35 ? 'hp' : 'hpLow');
    ctx.save();
    if (th && th.flat) { ctx.shadowColor = fc; ctx.shadowBlur = 8; }
    ctx.beginPath(); TWC.path.rrect(ctx, x + GATE_BAR.x, y + GATE_BAR.dy + num(barDy, 0), GATE_BAR.min, GATE_BAR.h, GATE_BAR.min / 2);
    ctx.fillStyle = fc; ctx.fill();
    ctx.restore();
  }
  // Seconds a side's timed buff (rally, march; slots' oc) still runs at the rules' time `now` (publicView's buffs, read
  // from the public side.buff so a draw between ticks can run the ring down smoothly).
  function buffLeft(m, s, k, now) {
    const sd = m && m.sides && m.sides[s], b = sd && sd.buff;
    return b ? Math.max(0, num(b[k], 0) - num(now, num(m.t, 0))) : 0;
  }
  function levelOf(m, s) { const sd = m && m.sides && m.sides[s]; return sd ? clamp(Math.round(num(sd.level, 0)), 0, 9) : 0; }
  // Darts a side's War Tower throws a volley (2026-11-23): publicView's tower.shots, else 1 + its level.
  function shotsOf(m, s) {
    if (m && Array.isArray(m.sides) && TWC.slots && typeof TWC.slots.publicView === 'function') {
      const pv = TWC.slots.publicView(m), tw = pv && pv.sides && pv.sides[s] && pv.sides[s].tower;
      if (tw && Number.isFinite(tw.shots)) return tw.shots;
    }
    return 1 + levelOf(m, s);
  }
  // Sheet 7. postMode: round two's post guards (the rules' line.guardMode 'post'; Base is 'depth'); guardBase: what one guard pushes
  // by the rules (line.guardPush; post mode post.push), used only when publicView carries no guardPush.
  function postMode(m) { const R = rulesOf(m); return !!(R && R.line && R.line.guardMode === 'post'); }
  function guardBase(m) { const R = rulesOf(m); return R ? (postMode(m) ? num(R.post && R.post.push, 1) : num(R.line && R.line.guardPush, 2)) : 2; }
  // GUARDS STOP AT THE MIDDLE (2026-12-08, .plans/ltw-guards-halfway.md Contract V; the rules' post.half, round4 and round4b): halfOn(m)
  // is true when the match's rules have post.half (read by truthiness, as the rules read it) with the post guards; laneMid(m) the
  // middle of the lane in lane units (R.lane / 2). guardLine(v, m, s) -> the lane units side s's guards out stand by when that is not
  // the line as shown: the middle, while halfOn and the line as shown is past the middle on the far side from side s (side 0: above
  // it, side 1: below it); else null (they follow the line, as before). Without post.half it is always null, so nothing moves (V8).
  function halfOn(m) { const R = rulesOf(m); return postMode(m) && !!(R && R.post && R.post.half); }
  function laneMid(m) { const R = rulesOf(m); return num(R && R.lane, 100) / 2; }
  function guardLine(v, m, s) {
    if (!halfOn(m)) return null;
    const mid = laneMid(m), L = num(v.lineShown, mid);
    return (s === 1 ? L < mid : L > mid) ? mid : null;
  }
  // A side's public view as of the last rules tick (view.pub, cached by update); null before a match.
  function pubSide(v, s) { return v && v.pub && v.pub.sides && v.pub.sides[s] ? v.pub.sides[s] : null; }
  // How many guard posts a side has (publicView posts in post mode, else the rules' guardMax), and how many are filled (post mode:
  // publicView garrison, else the rules' post.start; Base: all of them).
  function postsOf(v, m, s) {
    const ps = pubSide(v, s), R = rulesOf(m);
    const n = ps && Number.isFinite(ps.posts) ? ps.posts : R && R.line ? num(R.line.guardMax, POSTS_MAX) : POSTS_MAX;
    return clamp(Math.round(n), 0, POSTS_MAX);
  }
  function dutyOf(v, m, s) {
    const n = postsOf(v, m, s), ps = pubSide(v, s), R = rulesOf(m);
    if (!postMode(m)) return n;
    return clamp(Math.round(ps && Number.isFinite(ps.garrison) ? ps.garrison : num(R && R.post && R.post.start, n)), 0, n);
  }
  // The Barricade's full length (what its ring empties over), from the rules exactly as the rules' timed() sets it: when a replay
  // restarts it (cards.barricade.reset, round two) or replays refresh (buffs.mode not 'topup'), cards.barricade.time (2 s on round
  // two); when a replay adds time, time x buffs.capX (the rules' own default for a missing capX, 2, included). Never less than what
  // is left. Without a time in the rules: what is left (a full ring).
  function barFull(m, left) {
    const R = rulesOf(m), C = cardRule(m, 'barricade'), B = (R && R.buffs) || {}, time = num(C.time, 0);
    const full = time <= 0 ? 0 : C.reset === true || B.mode !== 'topup' ? time : (B.capX || 2) * time;
    return Math.max(full, num(left, 0), 1e-6);
  }
  function moverKey(m) {
    const p = Array.isArray(m.push) ? m.push : [0, 0], a = num(p[0], 0), b = num(p[1], 0);
    return a > b + 1e-6 ? 'you' : b > a + 1e-6 ? 'foe' : 'gold';
  }

  /* ------------------------------------------------------------------ the view */
  function create(match, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    // sound: false until a play session sets it on its own view (see SOUND in the header); reset never touches it
    const v = { opts: o, seed: Math.round(num(o.seed, 1)), time: 0, sound: false };
    // THE BOARD: the view's resolved board (opts.board; null or {} is today's; undefined takes the house board, boardLive.base,
    // which is null, today's, unless a page set it), in force for this view's calls only
    v.board = resolveBoard(o.board !== undefined ? o.board : boardLive.base);
    const prev = useBoard(v.board);
    try { reset(v, match); } finally { useBoard(prev); }
    return v;
  }
  // sfx(v, id, opts): one sound effect when this view's sound flag is on and TWC.slotsSfx is loaded; a side effect only (its answer
  // is never kept or drawn). Never throws.
  function sfx(v, id, o) {
    if (!v || v.sound !== true) return;
    const X = TWC.slotsSfx;
    if (!X || typeof X.play !== 'function') return;
    try { X.play(id, o); } catch (e) { /* a sound never stops the game */ }
  }
  // the opts of a sound side s caused: the Rival's at RIVAL_GAIN
  function by(s, o) {
    if (s !== 1) return o;
    const out = { gain: RIVAL_GAIN };
    if (o) for (const k of Object.keys(o)) out[k] = o[k];
    return out;
  }
  function newTower(m, s) {
    const x = m && m.sides ? num(m.sides[s].tower.x, 50) : 50, lv = levelOf(m, s);
    return { px: x, cx: x, x, rec: 0, aim: s === 0 ? -PI / 2 : PI / 2, aimT: s === 0 ? -PI / 2 : PI / 2, level: lv, shown: lv, shots: shotsOf(m, s), popT: -9 };
  }
  // An event the view may play: public, or side 0's own (the Rival's private events are never drawn or logged).
  function visible(e) { return !!e && typeof e.type === 'string' && !(e.private && e.side !== 0); }
  function reset(v, m) {
    const ok = !!(m && Array.isArray(m.sides));
    v.match = m || null;
    v.fx = TWC.fx.create(v.seed);
    v.cursor = ok && Array.isArray(m.events) ? (num(m.t, 0) > 0 ? m.events.length : 0) : 0;
    v.simT = ok ? num(m.t, 0) : 0; v.since = 0;
    const L = ok ? num(m.line, 50) : 50;
    v.linePrev = L; v.lineCur = L; v.lineShown = L; v.jerk = null;
    v.units = new Map();
    v.pub = ok && TWC.slots && typeof TWC.slots.publicView === 'function' ? TWC.slots.publicView(m) : null;
    v.tw = [0, 1].map((s) => newTower(ok ? m : null, s));
    v.gates = [0, 1].map((gi) => {
      const ps = pubSide(v, gi);
      return {
        hp: ok ? Math.max(0, num(m.sides[gi].hp, 75)) : 75, hit: 0, shake: 0, flip: 0, pend: false,
        broken: !!(ok && m.over && num(m.sides[gi].hp, 1) <= 0),
        // sheet 7, the Gate shield: what the bar shows (it follows the lobbed shots, as hp does), its hit flash, the plate's drop
        // and the shatter when it reaches 0
        shield: ps ? Math.max(0, num(ps.shield, 0)) : 0, sHit: 0, plateT: -9, plateN: 0, crackT: -9,
        // pack sheet v2, the gate stages: the stage shown (set here without a drop: a match that starts damaged, a restart, Play
        // again, a view made mid-match), the last drop's start, the stage it dropped to, and how many drops this view has seen
        stage: 0, dropT: -9, dropS: 0, dropN: 0,
      };
    });
    if (ok) for (const gi of [0, 1]) { const G = v.gates[gi]; G.stage = gateStage(G.hp, gateMax(m, gi), G.broken); }
    // sheet 7: the guard figures on each side's posts (one per post), the Barricades' wall state (when it went up, when a yank
    // hit it; its ring's length is the rules', barFull), charger bounces off a wall
    v.posts = [0, 1].map((s) => (ok ? makePosts(v, m, s) : []));
    v.bar = [0, 1].map(() => ({ t0: -9, hitT: -9 }));
    v.bounces = [];
    v.proj = []; v.banners = []; v.todo = []; v.flies = [];
    v.zoneFlash = [-9, -9]; v.raidBannerT = -9; v.flashT = -9; v.gateGlow = [-9, -9];
    v.pushKey = ''; v.pushT = -9; v.bigT = -9; v.bigSide = 0;
    v.pinUntil = ok && Array.isArray(m.pinned) ? [num(m.pinned[0], 0), num(m.pinned[1], 0)] : [0, 0];
    v.pinLen = ok ? [0, 1].map((s) => Math.max(pinDur(m), num(m.pinned && m.pinned[s], 0) - num(m.t, 0))) : [3.5, 3.5];
    // the full length of each side's Rally and March as last started or topped up (the rings empty over it)
    v.buffLen = [0, 1].map((s) => ({ rally: Math.max(num(cardRule(m, 'rally').time, 8), ok ? buffLeft(m, s, 'rally') : 0), march: Math.max(num(cardRule(m, 'march').time, 10), ok ? buffLeft(m, s, 'march') : 0),
      bombard: Math.max(num(cardRule(m, 'bombard').time, 6), ok ? buffLeft(m, s, 'bombard') : 0) }));   // BOMBARD (2026-12-09): the badge and the bar run down over the card's time
    v.buffT = [0, 1].map(() => ({ rally: -9, march: -9, bombard: -9 }));
    v.overAt = ok && m.over ? v.time : null;
    // THE END ON SCREEN (E1): when this view first saw m.over (a view made on a match already over: at create, as overAt)
    v.overSeen = v.overAt;
    // run 1, the feel pass's clocks (FEEL): the first tick, double damage and the end as seen here (-9: not yet; a view made on a
    // match already under way or over never plays them), the edge glows (you raid, you are raided, your gate is low) and the line's
    // streaks as they fade in and out, the line's speed (lanes a second) and way (+1 up the field), the streaks' flow, the last whole
    // second ticked
    v.fightT = -9; v.lateT = -9; v.endT = -9; v.endWin = 0;
    v.edgeK = [0, 0, 0]; v.streakK = 0; v.lineSpd = 0; v.lineDir = 0; v.streakPh = 0;
    v.tickN = ok ? Math.ceil(capOf(m) - num(m.t, 0) - 1e-6) : 0;
    // FLAGS, METEOR AND CLOUD (2026-12-14): each side's Rally flags run (null: none), the Meteors and the Spark clouds on screen, the
    // takes' own clock (tkT), their shake now and the first error a take threw (null while clean). A view made on a match under way
    // starts with none of them.
    v.flagRun = [null, null]; v.casts = []; v.storms = []; v.tkT = ok ? num(m.t, 0) : 0; v.tkShake = { x: 0, y: 0 }; v.takeErr = null;
    if (ok) {
      for (const s of m.sides) s.units.forEach((u, i) => { const r = newRec(v, u, v.time - 1); r.ord = i; v.units.set(u.id, r); });
      stepPosts(v, m);
      place(v, m, 0, true);
    }
  }
  // Sheet 7: one guard figure per post. on = a guard stands on duty there (every post on Base; in post mode, round two, the garrison
  // fills them in the posts' order); out = he is at the line (the first m.guards[s] figures on duty, in the posts' order).
  function makePosts(v, m, s) {
    const n = postsOf(v, m, s), duty = dutyOf(v, m, s), out = clamp(Math.round(num(m.guards && m.guards[s], 0)), 0, duty), list = [];
    for (let k = 0; k < n; k++) {
      const p = postXY(s, k);
      list.push({ side: s, key: k, on: k < duty, out: k < out, sx: p.x, sf: p.y, tx: p.x, tf: p.y, phase: k * 0.9, born: v.time - 5, group: null, arrived: true,
                  jabT: -9, jx: 0, jy: 0 });   // round three: the last strike's jab (when, and its direction as a unit vector)
    }
    return list;
  }
  function postXY(s, k) { return { x: POST_X[clamp(k, 0, POSTS_MAX - 1)], y: POST_FEET[s === 1 ? 1 : 0] }; }
  function newRec(v, u, born) {
    const id = num(u.id, 0), h1 = TWC.hash(id * 1.37 + 0.5), h2 = TWC.hash(id * 2.71 + 3.1);
    const kind = typeof u.kind === 'string' ? u.kind : 'grunt', x = num(u.x, 50);
    const mh = Math.max(1, num(u.maxHp, 20));
    return {
      id, kind, side: u.side === 1 ? 1 : 0, edge: num(u.edge, 0), px: x, cx: x, ord: 0, big: !!u.big,
      base: kind === 'giant' ? (h1 - 0.5) * 12 : kind === 'brute' ? (h1 - 0.5) * 24 : (h1 - 0.5) * 40,
      sx: CX, sf: yOf(x) + FEET_OFF[u.side === 1 ? 1 : 0], fresh: true, phase: h2 * 3, atk0: -9, hitAt: -9, flashAt: -9, gHitAt: -9, atLine: !!u.atLine,
      maxHp: mh, hpF: c01(num(u.hp, mh) / mh), steps: 0,
      born: num(born, v.time), dead: false, dieAt: 0, gone: false, goneAt: 0, seen: true,
    };
  }
  // The key a unit record is sized by: its kind, or round two's big version of it (bigbrute, biggiant, bigcharger).
  function sizeKey(r) { return r.big && (r.kind === 'brute' || r.kind === 'giant' || r.kind === 'charger') ? 'big' + r.kind : r.kind; }
  function interpK(v, m) { return c01(v.since / tickDt(m)); }
  // THE BOARD: on a 'row' board side 0's base is rowBack px further from the line (0 on today's board and for side 1); TOWERS ON
  // THEIR CIRCLES (C1): on a 'row' board the base is the middle tower's picture base, rowSink px under its ground (0 elsewhere)
  function towerBase(v, s) { return { x: CX, y: yOf(v.tw[s].x) + rowBack(v, s) + rowSink() }; }
  // The War Tower's look by Tower upgrade level: a size bigger and a stage up (Timber, Iron, Crystal) per level.
  function towerScale(level) { return TS * (1 + TS_STEP * clamp(num(level, 0), 0, 4)); }
  function towerOpts(v, s) {
    const T = v.tw[s];
    return { side: sideKey(s), stage: 1 + clamp(T.shown, 0, 2), aim: T.aim, wheels: true, scale: towerScale(T.shown) };
  }
  function towerMuzzle(v, s) {
    const b = towerBase(v, s);
    return TWC.towerMuzzle('cannon', b.x, b.y, towerOpts(v, s));
  }
  // THE BOARD, towers 'row' (the board in force says so: rowOn): a side shows 1 + level War Towers (BOARD_TOWER.max at most), all
  // at level-0 size with the first stage's picture, on the spots BD.spots (the middle, then the right, then the left). Each spot
  // aims and kicks on its own (T.row, made the first time a row view asks: aim, aimT, rec and popT per spot; today's board never
  // makes it).
  function rowOn() { return BD.towers === 'row'; }
  function rowCount(v, s) { return Math.min(BOARD_TOWER.max, 1 + clamp(Math.round(num(v.tw[s].shown, 0)), 0, 4)); }
  function rowT(v, s) {
    const T = v.tw[s];
    if (!T.row) { const a = s === 0 ? -PI / 2 : PI / 2; T.row = { aim: [a, a, a], aimT: [a, a, a], rec: [0, 0, 0], popT: [-9, -9, -9] }; }
    return T.row;
  }
  // How far side s's row stands back from its shown place, in px toward its own gate: 0 unless a 'row' board and side 0; there
  // BOARD_TOWER.back, less where that would bring the ground within BOARD_TOWER.clear px of your guards' feet (POST_FEET[0]), and
  // never below 0 (a row near your gate stays where it is; it never moves toward the line).
  function rowBack(v, s) {
    if (s !== 0 || !rowOn()) return 0;
    const TW = BOARD_TOWER, y0 = yOf(v.tw[0].x), limit = POST_FEET[0] - TW.clear;
    return Math.max(0, Math.min(TW.back, limit - y0));
  }
  // TOWERS ON THEIR CIRCLES (C1): px from a spot's ground (its circle's middle) down to its picture base: BOARD_TOWER.sink on a 'row'
  // board, 0 elsewhere (so today's board is as before)
  function rowSink() { return rowOn() ? BOARD_TOWER.sink : 0; }
  // spotGround: spot k's ground, the middle of its circle (the dashed marker of an empty spot, the plate under a standing tower);
  // spotBase: its picture base, rowSink px lower (the tower's picture, its muzzle, the upgrade's ring, stars and "Tower up!")
  function spotGround(v, s, k) { return { x: BD.spots[k], y: yOf(v.tw[s].x) + rowBack(v, s) }; }
  function spotBase(v, s, k) { const g = spotGround(v, s, k); return { x: g.x, y: g.y + rowSink() }; }
  function spotOpts(v, s, k) { return { side: sideKey(s), stage: 1, aim: rowT(v, s).aim[k], wheels: true, scale: towerScale(0) }; }
  function spotMuzzle(v, s, k) { const b = spotBase(v, s, k); return TWC.towerMuzzle('cannon', b.x, b.y, spotOpts(v, s, k)); }
  // the x range the shown row covers (its outer towers' bodies), for the hit rect and the highlight
  function rowSpan(v, s) {
    const n = rowCount(v, s), xs = BD.spots.slice(0, n), hw = BOARD_TOWER.half;
    return { x0: Math.min(...xs) - hw, x1: Math.max(...xs) + hw };
  }
  function later(v, d, fn) { v.todo.push({ at: v.time + Math.max(0, d), fn }); }
  function pendingFor(v, id) {
    let d = 0;
    for (const p of v.proj) if (p.target === id || (p.ids && p.ids.indexOf(id) >= 0)) d = Math.max(d, p.t0 + p.dur - v.time);
    return d;
  }
  function unitScale(r) { return SCALE[sizeKey(r)] || SCALE[r.kind] || 1; }
  function recBody(r) { return { x: r.sx, y: r.sf - (BODY[r.kind] || 11) * unitScale(r) }; }
  // The rules' time as drawn now (between ticks), for timers such as the pin and the buffs.
  function shownT(v, m) { return v.simT + Math.min(v.since, tickDt(m)); }

  /* ------------------------------------------------------------------ update */
  function update(v, m, dt) {
    if (!v) return;
    const prev = useBoard(v.board);   // THE BOARD: this view's board while it updates
    try { updateIn(v, m, dt); } finally { useBoard(prev); }
  }
  function updateIn(v, m, dt) {
    dt = clamp(num(dt, 0), 0, 0.25);
    if (m !== v.match || (m && Array.isArray(m.events) && m.events.length < v.cursor)) reset(v, m);
    v.time += dt;
    if (!m || !Array.isArray(m.sides)) { TWC.fx.step(v.fx, dt); return; }
    const ticked = num(m.t, 0) !== v.simT;
    // run 1: the match's first rules tick seen by this view (it was made on the match at 0:00)
    const kick = ticked && v.simT <= 1e-9 && num(m.t, 0) > 0 && v.fightT < -8;
    if (ticked) snapshot(v, m); else v.since += dt;
    const ev = Array.isArray(m.events) ? m.events : [];
    while (v.cursor < ev.length) { const e = ev[v.cursor++]; if (visible(e)) onEvent(v, m, e); }
    if (kick) fightStarts(v);
    if (ticked) countTick(v, m);
    const shown0 = v.lineShown;
    // anything that left the match without an event (after deaths and yanks had their say) fades out
    if (ticked) for (const r of v.units.values()) if (!r.seen && !r.dead && !r.gone) { r.gone = true; r.goneAt = v.time; }
    if (v.todo.length) {
      const due = v.todo.filter((d) => v.time >= d.at);
      if (due.length) { v.todo = v.todo.filter((d) => v.time < d.at); for (const d of due) d.fn(); }
    }
    // the line: eased between ticks; a yank settles with an overshoot (a jerk, not a cut)
    const k = interpK(v, m);
    if (v.jerk) {
      const jk = c01((v.time - v.jerk.t0) / JERK);
      v.lineShown = lerp(v.jerk.from, v.lineCur, TWC.ease.outBack(jk));
      if (jk >= 1) v.jerk = null;
    } else v.lineShown = lerp(v.linePrev, v.lineCur, k);
    v.lineShown = clamp(v.lineShown, 0, 100);
    feelStep(v, m, dt, v.lineShown - shown0);
    if (ticked) pinStarts(v, m);
    stepPosts(v, m);
    stepTowers(v, m, dt, k);
    place(v, m, dt, false);
    arrivals(v, m);
    stepProj(v);
    stepGates(v, m, dt);
    stepStages(v, m);   // pack sheet v2: the gate stages, after the shown HP has moved
    stepBars(v);
    // Overclock's badges, and (run 1, FEEL.fly) played cards' tiles, each with its own flight and landing times
    v.flies = v.flies.filter((f) => v.time - f.t0 < (f.card ? f.dur + f.pop : FLY_DUR + FLY_POP));
    const pk = fmtN(m.push && m.push[0]) + '|' + fmtN(m.push && m.push[1]);
    if (pk !== v.pushKey) { v.pushKey = pk; v.pushT = v.time; }
    v.banners = v.banners.filter((b) => v.time - b.t0 < b.life);
    if (m.over && v.overAt == null) endShown(v, m);
    takeStep(v, m, dt);   // FLAGS, METEOR AND CLOUD: their clocks, sounds and shake (nothing on a match without them)
    TWC.fx.step(v.fx, dt);
  }
  // THE END ON SCREEN (E1, E2; see the header): called from update while m.over is set and the end is not yet shown. The first call
  // records v.overSeen. While a gate's break is pending (its last ball still flying) the end waits, at most END_WAIT s from
  // v.overSeen, then the break is made at once. Once no break is pending: v.overAt, and the end as seen here for FEEL.end and the
  // sweep (v.endT; v.endWin: a win or a loss for side 0).
  function endShown(v, m) {
    if (v.overSeen == null) v.overSeen = v.time;
    const G = v.gates;
    if ((G[0].pend || G[1].pend) && v.time - v.overSeen >= END_WAIT - 1e-9) for (const gi of [0, 1]) if (G[gi].pend) breakNow(v, gi);
    if (G[0].pend || G[1].pend) return;
    v.overAt = v.time;
    v.endT = v.time; v.endWin = m.over.winner === 0 ? 1 : m.over.winner === 1 ? -1 : 0;
  }
  // Run 1, the feel pass's clocks (every one advances here, never in draw). dl: how far the line as drawn moved this frame (lanes).
  function feelStep(v, m, dt, dl) {
    if (!(dt > 0)) return;
    const live = !m.over, F = FEEL;
    v.lineSpd += (Math.abs(dl) / dt - v.lineSpd) * (1 - Math.exp(-dt * 12));
    if (Math.abs(dl) > 1e-9) v.lineDir = dl > 0 ? 1 : -1;
    v.streakPh = (v.streakPh + dt * num(F.streak.flow, 2)) % 1;
    const sk = live ? c01((v.lineSpd - F.streak.slow) / Math.max(1e-6, F.streak.fast - F.streak.slow)) : 0;
    v.streakK += (sk - v.streakK) * (1 - Math.exp(-dt * num(F.streak.fade, 8)));
    const G = v.gates[0], low = live && !G.broken && G.hp / gateMax(m, 0) < num(F.edge.low, 0.3);
    const want = [live && m.zone === 1 ? 1 : 0, live && m.zone === 0 ? 1 : 0, low ? 1 : 0];
    const ek = 1 - Math.exp(-dt * num(F.edge.fade, 5));
    for (let i = 0; i < 3; i++) v.edgeK[i] += (want[i] - v.edgeK[i]) * ek;
  }
  // Run 1: the match's first rules tick. The start sound; with FEEL.fight on, the "FIGHT!" banner, a ring at each gate in its side's
  // colour and both gates pop (gatePop, from fightT).
  function fightStarts(v) {
    v.fightT = v.time;
    sfx(v, 'start');
    const F = FEEL.fight;
    if (!F.on) return;
    banner(v, 'FIGHT!', 'gold', F.life, F.size);
    for (const gi of [0, 1]) TWC.fx.ring(v.fx, GATE[gi].x, GATE[gi].y, F.ring, sideKey(gi));
  }
  // Run 1: one tick sound for each whole second of the last TICK_FROM (read on the rules' ticks).
  function countTick(v, m) {
    const n = Math.ceil(capOf(m) - num(m.t, 0) - 1e-6);
    if (n === v.tickN) return;
    v.tickN = n;
    if (!m.over && n >= 1 && n <= TICK_FROM) sfx(v, 'tick');
  }

  // A new rules tick: what is on screen becomes the start, the new state the end.
  function snapshot(v, m) {
    const k = interpK(v, m);
    if (TWC.slots && typeof TWC.slots.publicView === 'function') v.pub = TWC.slots.publicView(m);
    for (const r of v.units.values()) { if (!r.dead && !r.gone) r.px = lerp(r.px, r.cx, k); r.seen = false; }
    for (const s of m.sides) {
      s.units.forEach((u, i) => {
        let r = v.units.get(u.id);
        if (!r) { r = newRec(v, u, v.time); v.units.set(u.id, r); }
        if (r.dead || r.gone) return;
        const was = r.atLine;
        r.cx = num(u.x, r.cx); r.ord = i; r.atLine = !!u.atLine; r.edge = num(u.edge, r.edge); r.big = !!u.big;
        r.maxHp = Math.max(1, num(u.maxHp, r.maxHp));
        r.hpF = c01(num(u.hp, 0) / r.maxHp);
        r.seen = true;
        if (!was && r.atLine && BIG[r.kind]) bigJoins(v, m, r, u);
      });
    }
    for (const s of [0, 1]) {
      const T = v.tw[s];
      T.px = T.x; T.cx = num(m.sides[s].tower.x, T.cx);
      const lv = levelOf(m, s);
      if (lv !== T.level) T.shots = shotsOf(m, s);
      T.level = lv; T.shown = lv;
    }
    v.linePrev = v.lineShown; v.lineCur = num(m.line, v.lineCur);
    v.since = 0; v.simT = num(m.t, 0);
  }
  // A Brute or a Giant joins the line: its own push ("+3 push", "+6 push", read from the unit) pops at the line in its
  // side's colour and the push tag jumps with a ring. The Giant's pop is bigger and shakes the ground. Round two's big
  // versions (the unit's big) pop bigger still (the unit's push: "+6 push", "+14 push") with a wider ring.
  function bigJoins(v, m, r, u) {
    const F = TWC.fx, s = r.side, ky = yOf(num(m.line, v.lineShown)), key = sideKey(s), giant = r.kind === 'giant', big = !!r.big;
    const x = clamp(CX + r.base * BD.fan, LANE_X0 + 34, LANE_X1 - 34);
    const str = '+' + fmtN(num(u.push, 3)) + ' push', po = { size: (giant ? 20 : 16) + (big ? 5 : 0), life: giant || big ? 1.6 : 1.3 };
    if (BD.tag === 'flags') flagPop(v, x, ky + (s === 0 ? 14 : -14), str, key, po);   // THE BOARD: clear of both flags (popClear)
    else F.text(v.fx, x, ky + (s === 0 ? 14 : -14), str, key, po);
    F.ring(v.fx, x, ky + FRONT_FEET[s] - 14, (giant ? 46 : 30) * (big ? 1.35 : 1), key);
    F.burst(v.fx, x, ky + FRONT_FEET[s] - 6, 'smoke', giant || big ? 8 : 4);
    if (giant || big) F.burst(v.fx, x, ky + FRONT_FEET[s], 'debris', big ? 9 : 6);
    F.shake(v.fx, (giant ? 3 : 1.4) + (big ? 1.5 : 0));
    v.bigT = v.time; v.bigSide = s;
  }
  // A pin that has just started (the rules' pinned moved on, which only a charger's yank does): its full length is
  // publicView(m).pin[side] read now, right after the step that holds the yank (3.5 s when the yank left the line in
  // their zone, 1.5 s elsewhere). "Pinned 3.5 s" pops over the line and the clamp's ring empties over that length. A
  // yank inside a pin that still holds does not move pinned, so the ring runs on.
  function pinStarts(v, m) {
    if (!Array.isArray(m.pinned)) return;
    let pub = null;
    for (const s of [0, 1]) {
      const u = num(m.pinned[s], 0);
      if (u !== v.pinUntil[s]) {
        v.pinUntil[s] = u;
        if (!pub && TWC.slots) pub = TWC.slots.publicView(m);
        const len = pub && pub.pin ? num(pub.pin[s], 0) : Math.max(0, u - num(m.t, 0));
        if (len > 1e-6 && !m.over) {
          v.pinLen[s] = len;
          const ky = yOf(v.lineCur), key = sideKey(s), long = len >= pinDur(m) - 1e-6;
          const str = 'Pinned ' + fmtN(len) + ' s', po = { size: long ? 16 : 13, life: 1.2 };
          // THE END ON SCREEN (P1): on a 'flags' board between the flags and left there by the calm battle's column (flagPop)
          if (BD.tag === 'flags') flagPop(v, CX, ky + (s === 0 ? -34 : 34), str, key, po);
          else TWC.fx.text(v.fx, CX, ky + (s === 0 ? -34 : 34), str, key, po);
          for (const bx of PIN_BOLT) TWC.fx.ring(v.fx, bx, ky, long ? 28 : 18, key);
        }
      }
    }
  }
  // A banner sits at centre y 225 or 315, whichever is farther from the line.
  function banner(v, text, key, life, size) {
    const ky = yOf(v.lineShown);
    v.banners.push({ text, key, t0: v.time, life, size: size || 30, y: Math.abs(ky - BANNER_Y[0]) >= Math.abs(ky - BANNER_Y[1]) ? BANNER_Y[0] : BANNER_Y[1] });
  }

  function onEvent(v, m, e) {
    const F = TWC.fx, t = v.time, s = e.side === 1 ? 1 : 0, key = sideKey(s);
    switch (e.type) {
      case 'spawn': {
        const giant = e.kind === 'giant', big = !!e.big;
        const x = e.kind === 'charger' ? edgeX(e.edge, big) : CX;
        const y = GATE_OUT[s] + (s === 0 ? -8 : 6);
        F.burst(v.fx, x, y, 'smoke', giant ? 12 : e.kind === 'brute' ? 7 : e.kind === 'charger' ? (big ? 4 : 2) : 3);
        if (BIG[e.kind]) F.ring(v.fx, x, y, (giant ? 44 : 28) * (big ? 1.4 : 1), key);
        if (giant) { F.burst(v.fx, x, y, 'debris', 8); F.shake(v.fx, 3.5); }
        if (big && BIG[e.kind]) { F.burst(v.fx, x, y, 'star', 6); F.shake(v.fx, giant ? 4.5 : 2.5); }
        // a big charger leaves the gate with a purple ring (its flame is drawn with it: drawFlames)
        if (big && e.kind === 'charger') F.ring(v.fx, x, y, 24, 'crystal');
        if (e.kind !== 'grunt') v.gateGlow[s] = t;
        // run 1: a Giant walks out to its own sound; a Brute or Chargers to spawn's (the free grunts make none)
        if (giant) sfx(v, 'giant', by(s));
        else if (e.kind === 'brute' || e.kind === 'charger') sfx(v, 'spawn', by(s));
        break;
      }
      case 'attack': {
        const r = v.units.get(e.id);
        if (!r || r.dead) break;
        r.atk0 = t;
        const tr = v.units.get(e.target);
        if (tr) {
          tr.hitAt = t + 0.12;
          later(v, 0.12, () => { if (tr.dead && v.time > tr.dieAt + 0.1) return; const q = recBody(tr); F.burst(v.fx, q.x, q.y, 'spark', 2); sfx(v, 'hit', by(s)); });
        }
        break;
      }
      case 'dart': onDart(v, m, e, s); break;
      case 'death': {
        const r = v.units.get(e.id);
        if (!r || r.dead || r.gone) break;
        r.dead = true; r.seen = false;
        const d = Math.max(pendingFor(v, e.id), r.atLine ? 0.12 : 0);
        r.dieAt = t + d;
        const big = !!BIG[r.kind], giant = r.kind === 'giant';
        later(v, d, () => {
          const q = recBody(r);
          F.burst(v.fx, q.x, q.y, 'star', giant ? 14 : big ? 9 : 5);
          F.burst(v.fx, q.x, q.y, big ? 'debris' : 'smoke', giant ? 16 : big ? 10 : 3);
          if (big) F.shake(v.fx, giant ? 4 : 2.5);
          // run 1: as the fade starts; your unit falling is the Rival's doing
          sfx(v, 'death', by(r.side === 0 ? 1 : 0, { step: giant ? 2 : big ? 1 : 0 }));
        });
        break;
      }
      case 'guards': onGuards(v, m, e, s); break;
      case 'guardHit': onGuardHit(v, m, e, s); break;
      case 'garrison': onGarrison(v, m, e, s); break;
      case 'shield': {
        // the Gate shield: a plate drops onto that side's gate; "+<amount> shield" (the event's amount) pops on the field side of it
        const G = v.gates[s], b = SHIELD_BAR[s];
        G.plateT = t; G.plateN = num(e.amount, 0);
        F.text(v.fx, CX, GATE[s].y + (s === 0 ? -44 : 44), '+' + fmtN(e.amount) + ' shield', SHIELD_KEY, { size: 17, life: 1.4 });
        later(v, PLATE_DROP, () => {
          F.ring(v.fx, CX, b.y + b.h / 2, 46, SHIELD_KEY);
          F.burst(v.fx, CX, b.y + b.h / 2, 'star', 5);
          F.shake(v.fx, 1.2);
          sfx(v, 'shield', by(s));   // run 1: as the plate lands
        });
        break;
      }
      case 'zoneEnter':
        v.zoneFlash[e.zone === 1 ? 1 : 0] = t;
        if (t - v.raidBannerT > 3) {
          // THE GATE STOP (V1): a board with alerts false pushes no "RAID!" banner; the flash, raidBannerT and the sound stay
          v.raidBannerT = t; if (BD.alerts) banner(v, 'RAID!', key, 1.6, 34);
          sfx(v, 'raid', { step: e.zone === 1 ? 0 : 1 });   // run 1: step 0 you raid (the line in their zone), 1 you are raided
        }
        break;
      case 'gateShot': {
        const gi = e.gate === 0 ? 0 : 1, T = v.tw[s];
        const h = TWC.hash(v.cursor * 1.37 + s * 7.1);
        const tx = CX + (h - 0.5) * 70, ty = GATE[gi].y + (gi === 1 ? 4 : -2);
        if (rowOn()) {
          // THE BOARD, towers 'row': the ball is shown once from every tower standing; the first (the middle's) is the real one and
          // carries the landing (gateHit finds it); the others are echoes that land with no sound and no effects
          const R = rowT(v, s), n = rowCount(v, s);
          for (let k = 0; k < n; k++) {
            const q = spotMuzzle(v, s, k), ex = clamp(tx + (BD.spots[k] - CX) * BOARD_TOWER.spread, LANE_X0 + 8, LANE_X1 - 8);
            R.aimT[k] = TWC.aimAt(q.x, q.y, ex, ty); R.rec[k] = 1;
            const p = { kind: 'ball', side: s, gate: gi, t0: t, dur: 0.42, x0: q.x, y0: q.y, tx: ex, ty, h: 40, amount: null, hp: null, depth: 0, late: !!m.late, big: 1 };
            if (k > 0) p.echo = true;
            v.proj.push(p);
            F.burst(v.fx, q.x, q.y, 'smoke', 2);
          }
          T.rec = 1;
          break;
        }
        const mz = towerMuzzle(v, s);
        T.aimT = TWC.aimAt(mz.x, mz.y, tx, ty); T.rec = 1;
        v.proj.push({ kind: 'ball', side: s, gate: gi, t0: t, dur: 0.42, x0: mz.x, y0: mz.y, tx, ty, h: 40, amount: null, hp: null, depth: 0, late: !!m.late, big: 1 + 0.15 * T.shown });
        F.burst(v.fx, mz.x, mz.y, 'smoke', 2);
        break;
      }
      case 'meteor': castStart(v, m, e, s); break;   // FLAGS, METEOR AND CLOUD: a Meteor cast (round5)
      case 'storm': stormStart(v, m, e, s); break;   // FLAGS, METEOR AND CLOUD: a Spark cloud played (round5)
      case 'gateHit': {
        // FLAGS, METEOR AND CLOUD: a Meteor's landing never takes a tower ball (castLands)
        if (e.cast === true) { castLands(v, m, e, s); break; }
        let p = null;
        for (let i = v.proj.length - 1; i >= 0; i--) if (v.proj[i].kind === 'ball' && v.proj[i].side === s && v.proj[i].amount == null && !v.proj[i].echo) { p = v.proj[i]; break; }
        // sheet 7: soaked is what the Gate shield layer took, shield what is left of it (the ball carries both to its landing)
        const soak = Number.isFinite(e.soaked) ? { soaked: e.soaked, shield: num(e.shield, 0) } : { soaked: null, shield: null };
        if (p) { p.amount = num(e.amount, 1); p.depth = num(e.depth, 0); p.hp = num(e.hp, null); p.h = 40 + p.depth * 0.8; p.soaked = soak.soaked; p.shield = soak.shield; }
        else landBall(v, { side: s, gate: e.gate === 0 ? 0 : 1, tx: CX, ty: GATE[e.gate === 0 ? 0 : 1].y, amount: num(e.amount, 1), depth: num(e.depth, 0), hp: num(e.hp, null), late: !!m.late, soaked: soak.soaked, shield: soak.shield });
        break;
      }
      case 'gateBroken': {
        // the break is pending until its last ball lands (stepGates, breakNow); THE END ON SCREEN (E3): the banner comes with it
        v.gates[e.gate === 0 ? 0 : 1].pend = true;
        break;
      }
      case 'timeUp': banner(v, 'TIME UP', 'gold', 2, 32); break;
      case 'doubleDamage':
        // NO TIME LIMIT (2026-12-08): each step's banner names its multiplier (lateBanner: DOUBLE, TRIPLE, then DAMAGE x4 ...), except
        // on the tick the match ends at the cap (10:00 on the open tabs), so no step banner stands over TIME UP; the flash, the
        // clock's pulse and the sound replay at every step
        if (!(num(e.t, 0) >= capOf(m) - 1e-6)) banner(v, lateBanner(num(e.mult, 2)), 'hpLow', 2.2, 28);
        v.lateT = t;   // run 1: FEEL.late's flash and the clock's pulse run from here
        sfx(v, 'late');
        break;
      // FLAGS, METEOR AND CLOUD: a cloud's strike goes to its storm when the cloud's take is loaded (stormStrikes), else as before
      case 'spark': if (!(e.cloud === true && stormStrikes(v, m, e, s))) onSpark(v, m, e, s); break;
      case 'yank': {
        const r = v.units.get(e.id), ky = yOf(num(e.from, v.lineShown));
        const x = r ? r.sx : edgeX(1);
        if (r) { r.gone = true; r.goneAt = t; }
        if (e.blocked) { yankBlocked(v, m, e, s, r, x, ky); sfx(v, 'wall', by(1 - s)); break; }   // run 1: the wall's owner's sound
        sfx(v, 'yank', by(s));
        // a big charger's yank (yank.big, round two) pops its amount (the event's) larger and in the flame's purple
        const amt = num(e.amount, 0), big = !!e.big;
        v.jerk = { t0: t, from: v.lineShown };
        F.burst(v.fx, x, ky, 'star', big ? 10 : 6);
        F.ring(v.fx, x, ky, 26 + amt * 2, big ? 'crystal' : key);
        F.shake(v.fx, 1.2 + amt * 0.3);
        if (amt > 0.05) F.text(v.fx, clamp(x, LANE_X0 + 18, LANE_X1 - 18), ky + (s === 0 ? -16 : 16), '+' + fmtN(amt), big ? 'crystal' : key, { size: big ? 24 : 17, life: big ? 1.3 : 1 });
        break;
      }
      case 'buff': onBuff(v, m, e, s); if (e.card === 'rally') flagPlay(v, m, e, s); break;   // FLAGS: a Rally starts the flags' run
      case 'upgrade': {
        // the War Tower grows a level (a size bigger, a stage up) and fires one more shot a volley: "Tower up!" pops gold
        // beside it (upgradeWords) and one more gold level pip then shows beside it (drawTowerItem, from T.shown)
        const T = v.tw[s], lv = clamp(Math.round(num(e.level, T.level)), 0, 4);
        T.shown = lv; T.level = Math.max(T.level, lv); T.popT = t;
        if (Number.isFinite(e.shots)) T.shots = e.shots;
        if (rowOn()) {
          // THE BOARD, towers 'row': the new tower pops in on its spot (level lv adds spot lv; past the last spot the middle one pops),
          // "Tower up!" above it (yours only), the ring and the stars there
          const R = rowT(v, s), k = lv < BOARD_TOWER.max ? lv : 0, b = spotBase(v, s, k), top = b.y - 52 * towerScale(0);
          R.popT[k] = t;
          const dx = BD.spots[k] > CX ? 1 : BD.spots[k] < CX ? -1 : s === 0 ? 1 : -1;
          // THE GATE STOP (V2): the word for your upgrade only (side 0), first above the new tower (upPopAt); the Rival's has none.
          // GUARDS STOP AT THE MIDDLE (V5): the whole word inside the canvas with a margin and clear of both flags (upPopAt)
          if (s === 0) {
            const str = upgradeWords(m, e, lv), at = upPopAt(v, b, top, str, dx);
            F.text(v.fx, at.x, at.y, str, 'gold', { size: UP_POP.size, life: 1.8 });
            if (Array.isArray(v.fx.texts) && v.fx.texts.length) PLACED_POPS.add(v.fx.texts[v.fx.texts.length - 1]);
          }
          F.ring(v.fx, b.x, b.y - 20 * towerScale(0), 30, 'gold');
          F.burst(v.fx, b.x, top, 'star', 8);
          F.shake(v.fx, 1.5);
          sfx(v, 'upgrade', by(s));
          break;
        }
        const b = towerBase(v, s), top = b.y - 52 * towerScale(lv);
        F.text(v.fx, CX + (s === 0 ? 52 : -52), top + 6, upgradeWords(m, e, lv), 'gold', { size: 22, life: 1.8 });
        F.ring(v.fx, b.x, b.y - 20 * towerScale(lv), 46, 'gold');
        F.burst(v.fx, b.x, top, 'star', 8);
        F.shake(v.fx, 1.5);
        sfx(v, 'upgrade', by(s));
        break;
      }
      default: break;
    }
  }
  // Rally, Quick march and Overclock (the rules' buff event: { card, until, was? } or, for the clock and belt systems'
  // Overclock, { card: 'overclock', next }). Every number popped is read from the event and m.R.
  function onBuff(v, m, e, s) {
    const F = TWC.fx, t = v.time, key = sideKey(s), et = num(e.t, num(m.t, 0)), until = num(e.until, et);
    const len = Math.max(0, until - et), was = num(e.was, 0);
    const added = e.was != null ? Math.max(0, until - et - was) : 0;   // a replay while running: what it added
    const plus = '+' + fmtN(added) + ' s';
    const gy = GATE_OUT[s] + (s === 0 ? -30 : 30);
    if (e.card === 'rally') {
      v.buffLen[s].rally = Math.max(0.1, len); v.buffT[s].rally = t;
      const f = frontOf(v, s), fy = f.y + (s === 0 ? 4 : -14);   // just behind your front row; over the Rival's
      for (const r of v.units.values()) {
        if (r.side !== s || !r.atLine || r.dead || r.gone || !FIGHTER[r.kind]) continue;
        r.flashAt = t;
        const q = recBody(r);
        F.burst(v.fx, q.x, q.y, 'star', 2);
      }
      F.text(v.fx, CX, fy, e.was != null ? plus : 'x' + fmtN(rallyX(m)), 'gold', { size: e.was != null ? 18 : 24, life: 1.4 });
      F.ring(v.fx, CX, fy, 48, 'gold');
      F.shake(v.fx, 1.2);
      v.bigT = v.time; v.bigSide = s;
      sfx(v, 'rally', by(s));
    } else if (e.card === 'march') {
      sfx(v, 'march', by(s));
      v.buffLen[s].march = Math.max(0.1, len); v.buffT[s].march = t;
      F.text(v.fx, CX, gy, e.was != null ? plus : 'x' + fmtN(marchX(m)) + ' speed', key, { size: e.was != null ? 17 : 18, life: 1.4 });
      F.ring(v.fx, CX, GATE_OUT[s] + (s === 0 ? -8 : 6), 40, key);
      F.burst(v.fx, CX, GATE_OUT[s] + (s === 0 ? -8 : 6), 'smoke', 5);
      v.gateGlow[s] = t;
    } else if (e.card === 'bombard') {
      // BOMBARD (2026-12-09, V2 and V3): the badge in the buff row and the gold bar behind the towers run down over the card's time (a
      // replay restarts it: cards.bombard.reset); the sound is the only cue on the field
      v.buffLen[s].bombard = Math.max(0.1, len); v.buffT[s].bombard = t;
      sfx(v, 'bombard', by(s));
    } else if (e.card === 'barricade') {
      // sheet 7: the wall goes up across the lane behind that side's War Tower (barY); the seconds it now holds pop there (the
      // event's until - t: "2 s" on round two). A replay pops the same when it restarts the timer (cards.barricade.reset: "2 s"
      // again), "+N s" when it adds time (a replay with reset false)
      v.bar[s].t0 = t;
      const wy = barY(v, s, m);   // on shove rules: the edge of that side's zone (BARRICADE, THE WALL)
      const adds = e.was != null && cardRule(m, 'barricade').reset !== true;
      F.text(v.fx, CX, wy + (s === 0 ? 22 : -22), adds ? plus : fmtN(len) + ' s', key, { size: 18, life: 1.4 });
      F.burst(v.fx, CX, wy, 'debris', 8, 'wood');
      F.ring(v.fx, BAR_RING.x, wy, 22, key);
      F.shake(v.fx, 1.4);
      sfx(v, 'wall', by(s));
    } else if (e.card === 'overclock') {
      sfx(v, 'overclock', by(s));
      // no field effect by rule: a clock badge flies from that side's gate toward its dock (you: the bottom dock; the
      // Rival: its readout box), with what it gives
      const C = cardRule(m, 'overclock');
      let label;
      if (e.next != null) label = fmtN(e.next) + ' cards sooner';
      else label = e.was != null ? plus : 'x' + fmtN(num(C.mult, 2)) + ' energy ' + fmtN(len) + ' s';
      const from = { x: CX + (s === 0 ? 34 : -34), y: GATE_OUT[s] + (s === 0 ? -14 : 12) };
      // your badge lands where the view's opts.flyTo says (the dock's own Overclock widget, passed by the mode through
      // the session's cfg.flyTo), else on flyTo[0]
      const ft = s === 0 && v.opts.flyTo && Number.isFinite(v.opts.flyTo.x) && Number.isFinite(v.opts.flyTo.y) ? v.opts.flyTo : FLY_TO[s];
      v.flies.push({ side: s, t0: t, x0: from.x, y0: from.y, x1: ft.x, y1: ft.y, label });
      F.text(v.fx, CX, gy, label, 'gold', { size: 15, life: 1.5 });
      F.ring(v.fx, from.x, from.y, 26, 'gold');
    }
  }
  // What pops over a War Tower when it is upgraded: always "Tower up!" (the level shows as pips beside the tower, so the
  // pop carries no number; the signature stays as it was).
  function upgradeWords(m, e, lv) {
    return 'Tower up!';
  }
  // A War Tower's dart (the rules' dart event). The volley's first dart turns the barrel and kicks it back, drawn as
  // before (scaled by its dmg against the rules' base dart; since 2026-11-23 it is the base dart at every level). An
  // upgraded tower's extra darts (events with `extra` k) are separate, smaller darts: the k-th leaves EXTRA_GAP x k s
  // after the first from EXTRA_SIDE px to one side of the muzzle (right for odd k, left for even), and kicks the barrel
  // again as it leaves, so two darts into one unit still read as two. Until its launch time a dart is not drawn.
  function onDart(v, m, e, s) {
    const T = v.tw[s], tr = v.units.get(e.target);
    const tp = tr ? recBody(tr) : { x: CX, y: yOf(num(e.x, 50)) - 10 };
    const k = Math.max(0, Math.round(num(e.extra, 0)));
    if (rowOn()) { rowDart(v, m, e, s, tp, k); return; }
    const mz = towerMuzzle(v, s);
    if (!k) {
      T.aimT = TWC.aimAt(mz.x, mz.y, tp.x, tp.y); T.rec = 1;
      v.proj.push({ kind: 'dart', side: s, t0: v.time, dur: 0.18, x0: mz.x, y0: mz.y, tx: tp.x, ty: tp.y, target: e.target, big: clamp(num(e.dmg, baseDart(m)) / baseDart(m), 1, 2) });
      sfx(v, 'dart', by(s));
      return;
    }
    sfx(v, 'dart', by(s, { delay: EXTRA_GAP * k }));   // run 1: an extra dart sounds as it leaves
    // across the line of flight, EXTRA_SIDE px to the right (odd k) or left (even k)
    const dx = tp.x - mz.x, dy = tp.y - mz.y, len = Math.hypot(dx, dy) || 1, sd = k % 2 ? EXTRA_SIDE : -EXTRA_SIDE;
    const ox = (-dy / len) * sd, oy = (dx / len) * sd, wait = EXTRA_GAP * k;
    const p = { kind: 'dart', side: s, t0: v.time + wait, dur: 0.18, x0: mz.x + ox, y0: mz.y + oy, tx: tp.x, ty: tp.y, target: e.target, big: EXTRA_SCALE, extra: k };
    v.proj.push(p);
    // at launch: leave from where the muzzle is then (the tower rolls), with a kick of the barrel
    later(v, wait, () => { const q = towerMuzzle(v, s); p.x0 = q.x + ox; p.y0 = q.y + oy; T.rec = 1; });
  }
  // THE BOARD, towers 'row': dart k (the volley's first is 0, an extra one its `extra` k) leaves from tower k's muzzle, turning and
  // kicking that tower; an extra dart keeps its smaller size (EXTRA_SCALE) and its wait (EXTRA_GAP x k). A dart past the towers
  // standing leaves from tower k mod their count, EXTRA_SIDE px to one side as today.
  function rowDart(v, m, e, s, tp, k) {
    const R = rowT(v, s), n = rowCount(v, s), j = k % n, wrap = k >= n;
    const mz = spotMuzzle(v, s, j);
    if (!k) {
      R.aimT[0] = TWC.aimAt(mz.x, mz.y, tp.x, tp.y); R.rec[0] = 1;
      v.proj.push({ kind: 'dart', side: s, t0: v.time, dur: 0.18, x0: mz.x, y0: mz.y, tx: tp.x, ty: tp.y, target: e.target, big: clamp(num(e.dmg, baseDart(m)) / baseDart(m), 1, 2) });
      sfx(v, 'dart', by(s));
      return;
    }
    sfx(v, 'dart', by(s, { delay: EXTRA_GAP * k }));
    const dx = tp.x - mz.x, dy = tp.y - mz.y, len = Math.hypot(dx, dy) || 1, sd = !wrap ? 0 : k % 2 ? EXTRA_SIDE : -EXTRA_SIDE;
    const ox = (-dy / len) * sd, oy = (dx / len) * sd, wait = EXTRA_GAP * k;
    const p = { kind: 'dart', side: s, t0: v.time + wait, dur: 0.18, x0: mz.x + ox, y0: mz.y + oy, tx: tp.x, ty: tp.y, target: e.target, big: EXTRA_SCALE, extra: k };
    v.proj.push(p);
    later(v, wait, () => {
      const q = spotMuzzle(v, s, j);
      R.aimT[j] = TWC.aimAt(q.x, q.y, p.tx, p.ty);
      p.x0 = q.x + ox; p.y0 = q.y + oy; R.rec[j] = 1;
    });
  }
  // Spark: one bolt from the caster's War Tower to each unit hit (up to the rules' chain), the rules' damage on each,
  // a struck Brute or Giant still standing shows it on its HP bar only (no cracks since 2026-12-18).
  function onSpark(v, m, e, s) {
    // THE BOARD, towers 'row': from the middle tower's top at level-0 size
    const F = TWC.fx, b = towerBase(v, s), top = { x: b.x, y: b.y - 55 * towerScale(rowOn() ? 0 : v.tw[s].shown) };
    const hits = Array.isArray(e.hits) ? e.hits : [];
    // round two's big Spark carries its own damage (e.dmg) and is drawn with thicker bolts
    const big = !!e.big, ids = [], pts = [], dmg = Number.isFinite(e.dmg) ? e.dmg : sparkDmg(m);
    sfx(v, 'spark', by(s));
    for (const h of hits) {
      const r = v.units.get(h.id);
      ids.push(h.id);
      if (r) {
        const q = recBody(r);
        pts.push({ x: q.x, y: q.y });
        r.hitAt = v.time;
        F.burst(v.fx, q.x, q.y, 'zap', big ? 5 : 3);
        F.text(v.fx, q.x, q.y - 16, '-' + fmtN(dmg), 'spark', { size: big ? 16 : 13, life: big ? 1.1 : 0.9 });
      } else pts.push({ x: CX, y: yOf(num(h.x, 50)) - 10 });
    }
    if (!pts.length) { F.burst(v.fx, top.x, top.y, 'zap', 5); return; }
    v.proj.push({ kind: 'spark', side: s, t0: v.time, dur: big ? 0.6 : 0.45, x0: top.x, y0: top.y, ids, pts, big, seed: (v.proj.length * 13 + Math.round(v.time * 60)) % 997 });
    F.shake(v.fx, big ? 4 : 2);
    v.flashT = Math.max(v.flashT, v.time - 0.2);
  }
  function landBall(v, p) {
    const gi = p.gate, G = v.gates[gi], F = TWC.fx, amt = num(p.amount, 1), depth = num(p.depth, 0);
    const soaked = Number.isFinite(p.soaked) ? p.soaked : 0, all = amt + soaked;
    sfx(v, 'gateHit', { step: gi === 1 ? 0 : 1 });   // run 1: as the ball lands; step 0 their gate, 1 yours
    G.hit = 1;
    G.shake = Math.max(G.shake, clamp(1 + all * 0.9, 0, 9));
    if (p.hp != null) G.hp = Math.max(0, p.hp);
    const x = num(p.tx, CX), y = num(p.ty, GATE[gi].y);
    F.burst(v.fx, x, y, 'debris', 4 + Math.round(depth / 6) + (p.late ? 3 : 0));
    F.burst(v.fx, x, y, 'spark', 3 + Math.round(depth / 8));
    F.ring(v.fx, x, y, 16 + depth * 0.7, 'white');
    F.shake(v.fx, clamp(0.8 + all * 0.9, 0, 10));
    G.flip = 1 - G.flip;   // the damage number rises beside the HP bar, left and right in turn
    // sheet 7: what the Gate shield soaked chips its bar ("-N" in the shield colour beside it); only HP that got through pops on
    // the HP bar. The layer at 0: the bar cracks and shatters.
    if (soaked > 1e-6) {
      const b = SHIELD_BAR[gi], left = Math.max(0, num(p.shield, 0));
      G.sHit = 1; G.shield = left;
      F.text(v.fx, CX + (G.flip ? -66 : 66), b.y + b.h / 2 - 4, '-' + fmtN(soaked), SHIELD_KEY, { size: 13, life: 0.75 });
      F.burst(v.fx, CX + (G.flip ? -20 : 20), b.y + b.h / 2, 'ice', 3, SHIELD_KEY);
      if (left <= 1e-6) shieldCracks(v, gi);
    }
    if (amt > 1e-6 || soaked <= 1e-6) {
      F.text(v.fx, CX + (G.flip ? -66 : 66), GATE[gi].y + (soaked > 1e-6 ? 10 : -4), '-' + fmtN(amt), gi === 1 ? 'gold' : 'hpLow', { size: 13 + Math.min(5, depth / 7), life: 0.75 });
    }
  }
  // The Gate shield is shot away: the bar cracks and shatters into shield-coloured shards, "Shield gone" pops.
  function shieldCracks(v, gi) {
    const F = TWC.fx, G = v.gates[gi], b = SHIELD_BAR[gi], cy = b.y + b.h / 2;
    G.crackT = v.time;
    sfx(v, 'shieldBreak');
    for (const dx of [-30, 0, 30]) F.burst(v.fx, CX + dx, cy, 'ice', 5, SHIELD_KEY);
    F.ring(v.fx, CX, cy, 50, SHIELD_KEY);
    F.text(v.fx, CX, GATE[gi].y + (gi === 0 ? -42 : 42), 'Shield gone', SHIELD_KEY, { size: 14, life: 1.2 });
    F.shake(v.fx, 2);
  }
  function breakNow(v, gi) {
    const G = v.gates[gi];
    G.pend = false;
    if (G.broken) return;
    G.broken = true; G.hit = 1; v.flashT = v.time;
    sfx(v, 'gateFall');
    // THE END ON SCREEN (E3): the banner names the fall as it happens on screen (it was pushed on the rules' gateBroken, 2.2 s)
    banner(v, gi === 1 ? 'THEIR GATE FALLS' : 'YOUR GATE FALLS', gi === 1 ? 'you' : 'foe', 2.0, 26);
    const F = TWC.fx, gp = GATE[gi];
    for (const dx of [-45, 0, 45]) F.burst(v.fx, gp.x + dx, gp.y, 'debris', 12);
    F.burst(v.fx, gp.x, gp.y - 10, 'smoke', 10);
    F.ring(v.fx, gp.x, gp.y, 100, 'white');
    F.shake(v.fx, 14);
    if (gi === 1) F.burst(v.fx, gp.x, gp.y + 30, 'star', 14);
  }

  /* ------------------------------------------------------------------ FLAGS, METEOR AND CLOUD (2026-12-14; see that block in the header) */
  // The flags as picked on sheet 13 (2026-12-12): Rush in, Come on let's go, Medium, Spread wide, Stay up, Run off
  const FLAG_PICK = Object.freeze({ entry: 'rush', cheer: 'beat', size: 'medium', place: 'wide', clock: 'stay', exit: 'run' });
  const FLAG_AFTER = 0.65;                      // a run is dropped this long after Rally's end when TWC.rallyTakes.after is missing
  const MT_TAKE = 'mt-streak', MT_END = 3.8;    // the Meteor's take (sheet 11) and its end when TWC.fxTakes.get is missing
  const CLOUD_TAKE = 'drop', CLOUD_AFTER = 2;   // the cloud's take (sheet 12); without TWC.sparkTakes.timeOf a cloud is kept delay + this
  function r4(x) { return Math.round(x * 1e4) / 1e4; }
  // TWC[name] when it is an object with a draw function (every call into a take goes through this guard), else null
  function takesOf(name) { const X = TWC[name]; return X && typeof X === 'object' && typeof X.draw === 'function' ? X : null; }
  // a take that throws: the first error's text is kept on the view (v.takeErr) and the frame goes on
  function takeErr(v, e) { if (v.takeErr == null) v.takeErr = String(e && e.message ? e.message : e) || 'error'; }
  function takeTry(v, fn, d) { try { return fn(); } catch (e) { takeErr(v, e); return d; } }
  function takeDraw(v, ctx, fn) { ctx.save(); try { fn(); } catch (e) { takeErr(v, e); } finally { ctx.restore(); } }
  // A Rally of side s (its buff event): a run starts when that side has none, or when its last one has ended (a fresh entrance at
  // once); a Rally while the flags are up changes nothing in the run (no second entrance)
  function flagPlay(v, m, e, s) {
    const run = v.flagRun[s];
    if (run && run.endC === null) return;
    v.flagRun[s] = { plays: [num(e.t, num(m.t, 0))], endC: null };
  }
  function flagAfter(v) {
    const X = TWC.rallyTakes, a = X && typeof X === 'object' && typeof X.after === 'function' ? takeTry(v, () => X.after(Object.assign({}, FLAG_PICK)), FLAG_AFTER) : FLAG_AFTER;
    return Number.isFinite(a) && a >= 0 ? a : FLAG_AFTER;
  }
  function castEnd(v) {
    const X = TWC.fxTakes, T = X && typeof X === 'object' && typeof X.get === 'function' ? takeTry(v, () => X.get(MT_TAKE), null) : null;
    return T && Number.isFinite(T.end) ? T.end : MT_END;
  }
  // A Meteor cast (its meteor event) and its landing (gateHit with cast: true): the landing never takes a tower ball; it lands at once
  // as a ball does at the gate (landBall: the gate's flash and shake, its "-n", its sound) and marks the side's oldest cast not yet
  // landed, with the dome (shield) only when nothing got through (amount 0)
  function castStart(v, m, e, s) {
    const t0 = num(e.t, num(m.t, 0));
    v.casts.push({ side: s, t0, at: num(e.at, t0), dmg: Math.max(0, num(e.dmg, 0)), landed: false, shield: false, cPrev: -1 });
  }
  function castLands(v, m, e, s) {
    const gi = e.gate === 0 ? 0 : 1, amt = num(e.amount, 1);
    const soak = Number.isFinite(e.soaked) ? { soaked: e.soaked, shield: num(e.shield, 0) } : { soaked: null, shield: null };
    landBall(v, { side: s, gate: gi, tx: CX, ty: GATE[gi].y, amount: amt, depth: num(e.depth, 0), hp: num(e.hp, null), late: !!m.late, soaked: soak.soaked, shield: soak.shield });
    const k = v.casts.find((c) => c.side === s && !c.landed);
    if (k) { k.landed = true; k.shield = amt <= 1e-9; }
  }
  // the dome: as landed; until then when the target's Gate shield (publicView, else the bar) is at least the cast's damage
  function castShield(v, k) {
    if (k.landed) return k.shield;
    const gi = 1 - k.side, ps = pubSide(v, gi), sh = ps ? num(ps.shield, 0) : num(v.gates[gi] && v.gates[gi].shield, 0);
    return k.dmg > 0 && sh >= k.dmg - 1e-9;
  }
  // A Spark cloud played (its storm event), and its strike (spark with cloud: true): with the cloud's take loaded and a storm of that
  // side still waiting, the strike fills it (the band low to high, the victims, each hit read from the match and the view's records)
  // and nothing of the old Spark runs but the per-unit hit marks; else false (the old handler runs as before)
  function stormStart(v, m, e, s) {
    const t0 = num(e.t, num(m.t, 0)), K = cardRule(m, 'spark').cloud || {};
    v.storms.push({ side: s, t0, delay: r4(Math.max(0, num(e.at, t0) - t0)), back: num(e.back, num(K.back, 0)), fwd: num(e.fwd, num(K.fwd, 0)),
      dmg: Math.max(0, num(e.dmg, sparkDmg(m))), hits: null, band: null, victims: null, cPrev: -1 });
  }
  function stormStrikes(v, m, e, s) {
    if (!takesOf('sparkTakes')) return false;
    const st = v.storms.find((k) => k.side === s && k.hits === null);
    if (!st) return false;
    const et = num(e.t, num(m.t, 0)), list = Array.isArray(e.hits) ? e.hits.filter((h) => h && typeof h === 'object') : [];
    const foe = m.sides[1 - s], units = foe && Array.isArray(foe.units) ? foe.units : [];
    const a = num(e.a, NaN), b = num(e.b, NaN);
    st.band = Number.isFinite(a) && Number.isFinite(b) ? { a: Math.min(a, b), b: Math.max(a, b) } : null;
    st.victims = list.map((h) => h.id);
    st.hits = list.map((h) => {
      const u = units.find((x) => x.id === h.id) || null, r = v.units.get(h.id);
      const hp1 = u ? Math.max(0, num(u.hp, 0)) : 0;
      return { t: et, c: r4(et - st.t0), id: h.id, kind: u && typeof u.kind === 'string' ? u.kind : r ? r.kind : 'grunt', x: num(h.x, u ? num(u.x, 50) : 50),
        hp0: hp1 + st.dmg, hp1, killed: !u || hp1 <= 0 };
    });
    for (const h of list) { const r = v.units.get(h.id); if (r) { r.hitAt = v.time; } }
    return true;
  }
  // the cloud's take opts (Contract G of sheet 12), fresh each call
  function stormOpts(v, m, k) {
    return { view: v, match: m, caster: k.side, shadow: { back: k.back, fwd: k.fwd }, delay: k.delay, spread: 0, band: k.band ? { a: k.band.a, b: k.band.b } : null,
      victims: k.victims ? k.victims.slice() : null, hits: k.hits ? k.hits.map((h) => Object.assign({}, h)) : null };
  }
  function stormEnd(v, m, k) {
    const X = takesOf('sparkTakes');
    if (!X || typeof X.timeOf !== 'function') return k.delay + CLOUD_AFTER;
    const T = takeTry(v, () => X.timeOf(CLOUD_TAKE, stormOpts(v, m, k)), null);
    return T && Number.isFinite(T.end) ? T.end : k.delay + CLOUD_AFTER;
  }
  // Every frame, from update (never from draw): the takes' clock, the flags' end and drop, each cast's and storm's sound over the
  // frame's span (only on a view whose sound is on; the first span starts below 0) and its drop at its end, and the takes' shake
  function takeStep(v, m, dt) {
    const now = shownT(v, m);
    // the Meteors' and the clouds' clock: the shown match time; once the match is over it runs on in screen time, so an impact under
    // way plays out instead of standing still until the result card
    v.tkT = m.over ? Math.max(now, v.tkT + dt) : now;
    for (const s of [0, 1]) {
      const run = v.flagRun[s];
      if (!run) continue;
      if (run.endC === null && buffLeft(m, s, 'rally', now) <= 1e-9) {
        const sd = m.sides[s], until = num(sd && sd.buff && sd.buff.rally, now);
        run.endC = Math.max(run.plays[0], Math.min(until, now));
      }
      if (run.endC !== null && now >= run.endC + flagAfter(v) - 1e-9) v.flagRun[s] = null;
    }
    if (!v.casts.length && !v.storms.length) { if (v.tkShake.x || v.tkShake.y) v.tkShake = { x: 0, y: 0 }; return; }
    const FX = takesOf('fxTakes'), SX = takesOf('sparkTakes'), T = v.tkT, snd = v.sound === true;
    let sx = 0, sy = 0;
    const kick = (q) => { if (q && Number.isFinite(q.x) && Number.isFinite(q.y)) { sx += q.x; sy += q.y; } };
    const end = castEnd(v);
    v.casts = v.casts.filter((k) => {
      const c = T - k.t0;
      if (c > k.cPrev) {
        const c0 = k.cPrev;
        if (snd && FX && typeof FX.sound === 'function') takeTry(v, () => FX.sound(MT_TAKE, 'cast', c0, c, { speed: 1 }));
        k.cPrev = c;
      }
      if (c >= end) return false;
      if (FX && typeof FX.shake === 'function' && c >= 0) kick(takeTry(v, () => FX.shake(MT_TAKE, c), null));
      return true;
    });
    v.storms = v.storms.filter((k) => {
      const c = T - k.t0;
      if (c > k.cPrev) {
        const c0 = k.cPrev;
        if (snd && SX && typeof SX.sound === 'function') takeTry(v, () => SX.sound(CLOUD_TAKE, 'cast', c0, c, { delay: k.delay, spread: 0, speed: 1 }));
        k.cPrev = c;
      }
      if (c >= stormEnd(v, m, k)) return false;
      if (SX && typeof SX.shake === 'function' && c >= 0) kick(takeTry(v, () => SX.shake(CLOUD_TAKE, c, stormOpts(v, m, k)), null));
      return true;
    });
    v.tkShake = { x: sx, y: sy };
  }
  // The Rally flags (FEEL.flags on, a 'flags' board, TWC.rallyTakes loaded): each side's run drawn by the take at the shown match time,
  // in drawIn right after the ground (so the push flags, the units and the bars draw over them); no sound call (Rally's own sound)
  // LK (looksNow, or null): the looks worn. A side whose look offers a flag picture (TWC.slotsPacks.flagOf, plan
  // .plans/ltw-pack-flag-and-check-cleanup.md Contract F4) has it handed to the take as opts.picture; a side whose look gives no
  // picture and has a theme of its own (L.th with colours, as lookTh tests it) has that theme handed over as opts.wear, so the take
  // paints the code flag's cloth in the look's own colour from either seat (plan .plans/ltw-lock-rule-flag-music.md Contract F3);
  // never both. With no looks worn, or a look with no theme of its own, the opts are exactly as before, with neither key.
  function drawRallyFlags(ctx, th, v, m, LK) {
    if (!FEEL.flags.on || BD.tag !== 'flags' || (!v.flagRun[0] && !v.flagRun[1])) return;
    const X = takesOf('rallyTakes');
    if (!X) return;
    const flagOf = LK && TWC.slotsPacks && typeof TWC.slotsPacks.flagOf === 'function' ? TWC.slotsPacks.flagOf : null;
    const now = shownT(v, m), R = rulesOf(m), lane = num(R && R.lane, 100);
    for (const s of [0, 1]) {
      const run = v.flagRun[s];
      if (!run) continue;
      const sd = m.sides[s], until = num(sd && sd.buff && sd.buff.rally, 0), left = buffLeft(m, s, 'rally', now);
      const opts = { view: v, match: m, caster: s, lane, pick: Object.assign({}, FLAG_PICK),
        rally: { on: left > 1e-9, left, full: num(v.buffLen[s].rally, 0), until, plays: run.plays.slice(), endC: run.endC } };
      if (LK) {
        const L = LK.side ? LK.side[s] : null, pic = flagOf ? flagOf(L) : null;
        if (pic) opts.picture = pic;
        else if (L && L.th && L.th.c) opts.wear = L.th;   // lookTh's test: the look has a theme of its own
      }
      takeDraw(v, ctx, () => X.draw(ctx, th, s === 0 ? 'you' : 'them', now, opts));
    }
  }
  // The Meteors and the clouds on screen, drawn by their takes over the whole match screen (the dock included) at the end of the
  // session's frame, shifted by the frame's shake (the effects' and the takes' own); nothing when there is none or no take is loaded
  function drawCastTakes(ctx, th, v, m) {
    if (!v || !m || !v.casts || (!v.casts.length && !v.storms.length)) return;
    const FX = takesOf('fxTakes'), SX = takesOf('sparkTakes'), T = v.tkT, jobs = [];
    if (FX) for (const k of v.casts) {
      const c = T - k.t0, o = { view: v, caster: k.side, shield: castShield(v, k) };
      if (c >= 0) jobs.push(() => FX.draw(ctx, th, MT_TAKE, k.side === 0 ? 'cast' : 'hit', c, o));
    }
    if (SX) for (const k of v.storms) {
      const c = T - k.t0, o = stormOpts(v, m, k);
      if (c >= 0) jobs.push(() => SX.draw(ctx, th, CLOUD_TAKE, k.side === 0 ? 'cast' : 'hit', c, o));
    }
    if (!jobs.length) return;
    ctx.save();
    try {
      ctx.translate(v.fx.shakeX + v.tkShake.x, v.fx.shakeY + v.tkShake.y);
      for (const j of jobs) takeDraw(v, ctx, j);
    } finally { ctx.restore(); }
  }

  function stepProj(v) {
    if (!v.proj.length) return;
    const keep = [];
    for (const p of v.proj) {
      if (p.target != null) { const r = v.units.get(p.target); if (r) { const q = recBody(r); p.tx = q.x; p.ty = q.y; } }
      if (p.ids) p.ids.forEach((id, n) => { const r = v.units.get(id); if (r && n < p.pts.length) { const q = recBody(r); p.pts[n].x = q.x; p.pts[n].y = q.y; } });
      if (v.time - p.t0 >= p.dur) {
        if (p.kind === 'dart') { const r = v.units.get(p.target); if (r) r.hitAt = v.time; TWC.fx.burst(v.fx, p.tx, p.ty, 'spark', 3); }
        else if (p.kind === 'ball' && !p.echo) landBall(v, p);   // THE BOARD: an echo ball lands silently
        continue;
      }
      keep.push(p);
    }
    v.proj = keep;
  }
  function stepGates(v, m, dt) {
    for (const gi of [0, 1]) {
      const G = v.gates[gi];
      const flying = v.proj.some((p) => p.kind === 'ball' && p.gate === gi && !p.echo);
      if (!flying) {
        G.hp = Math.max(0, num(m.sides[gi].hp, 0));
        const ps = pubSide(v, gi);
        if (ps) G.shield = Math.max(0, num(ps.shield, 0));
        if (G.pend) breakNow(v, gi);
      }
      G.hit = Math.max(0, G.hit - dt * 3);
      G.sHit = Math.max(0, G.sHit - dt * 3);
      G.shake = G.shake > 0.05 ? G.shake * Math.exp(-dt * 9) : 0;
    }
  }
  // Pack sheet v2, the gate stages (see THE GATE STAGES in the header): each gate's stage from the HP it shows. A rise seen here, to
  // stage 1, 2 or 3, is a drop: the gateCrack sound (step 0 their gate, 1 yours) and the drop's clock (FEEL.gate draws from it). A
  // fall (the stage going down) or a rise to 4 (the gate breaks: breakNow has its own effect and sound) is only kept.
  function stepStages(v, m) {
    for (const gi of [0, 1]) {
      const G = v.gates[gi], st = gateStage(G.hp, gateMax(m, gi), G.broken);
      if (st > G.stage && st <= 3) {
        sfx(v, 'gateCrack', { step: gi === 1 ? 0 : 1 });
        G.dropT = v.time; G.dropS = st; G.dropN++;
      }
      G.stage = st;
    }
  }
  // Sheet 7, the guards on their posts. The match keeps how many count at the line (m.guards) and, on round two, how many stand at
  // the gate (publicView garrison); the view keeps one figure per post: on duty or not (an outline), at the line or at home.
  // The first m.guards[s] figures on duty, in the posts' order, are out at the line; the rest stand on (or walk back to) their
  // own posts.
  function stepPosts(v, m) {
    for (const s of [0, 1]) {
      const n = postsOf(v, m, s);
      if (!Array.isArray(v.posts[s]) || v.posts[s].length !== n) v.posts[s] = makePosts(v, m, s);
      const duty = dutyOf(v, m, s), want = clamp(Math.round(num(m.guards && m.guards[s], 0)), 0, duty);
      for (const f of v.posts[s]) {
        if (f.key < duty && !f.on) { const p = postXY(s, f.key); f.on = true; f.sx = p.x; f.sf = p.y; f.born = v.time; }
        if (f.key >= duty) f.on = false;
        f.out = f.on && f.key < want;
        if (!f.out && f.group) f.group = null;   // sent home before he reached the line: no pop
      }
    }
  }
  // The `guards` event: when the count rises, the guards that leave share one pop, "+N push" (N = how many left x what one guard
  // pushes now, publicView guardPush), shown the moment the first of them reaches the line (arrivals). A small ring marks each
  // post they leave. When it falls, nothing pops: they walk home.
  function onGuards(v, m, e, s) {
    const count = Math.round(num(e.count, 0)), was = Math.round(num(e.was, 0));
    if (count <= was) return;
    const ps = pubSide(v, s), gp = ps && Number.isFinite(ps.guardPush) ? ps.guardPush : guardBase(m);
    const group = { n: count - was, push: (count - was) * gp, popped: false };
    for (let k = was; k < count; k++) {
      const f = v.posts[s] && v.posts[s][k];
      if (!f) continue;
      f.group = group;
      if (f.on) TWC.fx.ring(v.fx, f.sx, f.sf - 12, 20, sideKey(s));
    }
  }
  function arrivals(v, m) {
    for (const s of [0, 1]) {
      for (const f of v.posts[s] || []) {
        const g = f.group;
        if (!g || g.popped || !f.out || Math.abs(f.sx - f.tx) + Math.abs(f.sf - f.tf) > 8) continue;
        g.popped = true;
        const key = sideKey(s), x = clamp(f.sx, LANE_X0 + 34, LANE_X1 - 34), y = f.sf + (s === 0 ? -16 : -30);
        if (BD.tag === 'flags') flagPop(v, x, y, '+' + fmtN(g.push) + ' push', key, { size: 16, life: 1.3 });   // THE BOARD: clear of both flags
        else TWC.fx.text(v.fx, x, y, '+' + fmtN(g.push) + ' push', key, { size: 16, life: 1.3 });
        TWC.fx.ring(v.fx, f.sx, f.sf - 12, 26, key);
        v.bigT = v.time; v.bigSide = s;
      }
    }
  }
  // Round three, the guards' strike (the guardHit event { target, x, guards, dps }, side = the guards'): every guard of that side who is
  // out at the line jabs toward the target (the direction is fixed now, drawGuard plays the jab from f.jabT); at the jab's reach the
  // target flashes white and a few sparks in the guards' colour fly off it. No number, no banner. Nothing at all when the target is not
  // on the field (no record, dead, gone, or one of the guards' own side), and no flash or sparks if it has faded or left by then.
  // "Out" is read from the match as stepPosts reads it (the first m.guards[s] posts on duty), because the event can arrive in the same
  // update as the guards event that sends them out, before stepPosts has marked the figures; drawGuard shows a jab only on a figure out.
  function onGuardHit(v, m, e, s) {
    const r = v.units.get(e.target);
    if (!r || r.dead || r.gone || r.side === s) return;
    const q = recBody(r), want = clamp(Math.round(num(m.guards && m.guards[s], 0)), 0, dutyOf(v, m, s));
    for (const f of v.posts[s] || []) {
      if (f.key >= want) continue;
      const dx = q.x - f.sx, dy = q.y - (f.sf - BODY.guard * SCALE.guard), len = Math.hypot(dx, dy);
      if (!(len > 1e-6)) continue;
      f.jabT = v.time; f.jx = dx / len; f.jy = dy / len;
    }
    later(v, GS_LAND, () => {
      if (v.units.get(r.id) !== r || r.gone || (r.dead && v.time >= r.dieAt)) return;
      r.gHitAt = v.time;
      const p = recBody(r);
      TWC.fx.burst(v.fx, p.x, p.y + (s === 0 ? GS_SPARK_DY : -GS_SPARK_DY), 'spark', GS_SPARKS, sideKey(s));
      sfx(v, 'hit', by(s));   // run 1: the strike lands
    });
  }
  // Garrison: a new guard walks out of the gate onto the next empty post ("+1 guard" pops there: the event's count minus was);
  // if the guards are out he runs on to the line (stepPosts makes him one of the guards out on the next count).
  function onGarrison(v, m, e, s) {
    const count = Math.round(num(e.count, 0)), was = Math.round(num(e.was, 0)), key = sideKey(s);
    if (count <= was) return;
    sfx(v, 'garrison', by(s));
    for (let k = was; k < count; k++) {
      const f = v.posts[s] && v.posts[s][k];
      if (!f) continue;
      f.on = true; f.born = v.time;
      f.sx = CX + (k % 2 ? 26 : -26); f.sf = GATE_OUT[s] + (s === 0 ? -4 : 4);
      const p = postXY(s, k);
      TWC.fx.ring(v.fx, p.x, p.y - 12, 24, key);
      TWC.fx.text(v.fx, clamp(p.x, 52, W - 52), p.y + (s === 0 ? -40 : 12), '+' + fmtN(count - was) + (count - was === 1 ? ' guard' : ' guards'), key, { size: 14, life: 1.4 });
    }
    TWC.fx.burst(v.fx, CX, GATE_OUT[s] + (s === 0 ? -8 : 6), 'smoke', 4);
    v.gateGlow[s] = v.time;
  }
  // A yank a Barricade blocked (yank.blocked, side = the charger's): "0" pops where it hit, the charger bounces back at the line
  // (BAR_DY px on the wall owner's side of it, not at the wall, which stands behind the tower) and fades, the wall jolts. The
  // line does not jerk (it did not move). BARRICADE, THE WALL (shove rules): the wall stands at the edge of its owner's zone, so the
  // debris and the ring burst at the wall (barY) and the charger bounces from BAR_DY px on its own side of it.
  function yankBlocked(v, m, e, s, r, x, ky) {
    const F = TWC.fx, o = 1 - s, fixed = wallLane(m, o) !== null, cx = clamp(x, LANE_X0 + 16, LANE_X1 - 16);
    const wy = fixed ? barY(v, o, m) : yOf(v.lineShown) + (o === 0 ? BAR_DY : -BAR_DY);
    const f = fixed ? wy + (o === 0 ? -BAR_DY : BAR_DY) : r ? r.sf : ky + FEET_OFF[s];
    v.bounces.push({ side: s, x: cx, f, t0: v.time, phase: r ? r.phase : 0, big: !!(r && r.big) || !!e.big, id: r ? r.id : num(e.id, 0) });
    v.bar[o].hitT = v.time;
    F.text(v.fx, cx, ky + (s === 0 ? 18 : -18), '0', sideKey(s), { size: 18, life: 1 });
    F.burst(v.fx, cx, wy, 'debris', 6, 'wood');
    F.ring(v.fx, cx, wy, 22, 'white');
    F.shake(v.fx, 1.2);
  }
  // The bounces off a Barricade fade out.
  function stepBars(v) {
    if (v.bounces.length) v.bounces = v.bounces.filter((b) => v.time - b.t0 < 0.55);
  }
  // Is that side's Rally / Quick march running at the time drawn now? (the public side.buff, as publicView's buffs)
  function rallyOn(v, m, s) { return buffLeft(m, s, 'rally', shownT(v, m)) > 1e-6 && !m.over; }
  function marchOn(v, m, s) { return buffLeft(m, s, 'march', shownT(v, m)) > 1e-6 && !m.over; }
  function stepTowers(v, m, dt, k) {
    for (const s of [0, 1]) {
      const T = v.tw[s], tw = m.sides[s].tower;
      T.x = clamp(lerp(T.px, T.cx, k), 0, 100);
      T.rec = Math.max(0, T.rec - dt * 4);
      // between darts (and when not firing on the gate) the barrel drifts back to face the enemy
      const idle = tw.state !== 'fire' && !v.proj.some((p) => p.side === s && p.kind !== 'spark' && v.time - p.t0 < 0.8);
      if (idle) T.aimT = s === 0 ? -PI / 2 : PI / 2;
      let da = T.aimT - T.aim;
      while (da > PI) da -= TAU;
      while (da < -PI) da += TAU;
      T.aim += da * Math.min(1, dt * 14);
      if (rowOn()) {
        // THE BOARD, towers 'row': each spot's barrel the same way
        const R = rowT(v, s), rest = s === 0 ? -PI / 2 : PI / 2;
        for (let j = 0; j < 3; j++) {
          R.rec[j] = Math.max(0, R.rec[j] - dt * 4);
          if (idle) R.aimT[j] = rest;
          let dj = R.aimT[j] - R.aim[j];
          while (dj > PI) dj -= TAU;
          while (dj < -PI) dj += TAU;
          R.aim[j] += dj * Math.min(1, dt * 14);
        }
      }
    }
  }

  // Lay out a row of formation items across the lane: packed in the middle when they fit, spread edge to edge
  // when they do not; every centre stays far enough in that the figure is inside the lane.
  function slotW(it) { return SLOT[it.kind] || 22; }
  function halfW(it) { return HALF[it.kind] || 14; }
  function packRow(items, shift) {
    const n = items.length, xs = [];
    if (!n) return xs;
    let total = 0;
    for (const it of items) total += slotW(it);
    if (total <= LANE_W - 8) {
      let x = CX - total / 2 + shift;
      for (const it of items) { const w = slotW(it); xs.push(x + w / 2); x += w; }
    } else if (n === 1) xs.push(CX);
    else {
      const a = LANE_X0 + halfW(items[0]), b = LANE_X1 - halfW(items[n - 1]);
      for (let i = 0; i < n; i++) xs.push(lerp(a, b, i / (n - 1)));
    }
    return xs.map((x, i) => { const h = halfW(items[i]); return clamp(x, LANE_X0 + h, LANE_X1 - h); });
  }
  // THE BOARD: a row on any board but today's, in the room lo to hi (the lane, or between the guards out). When it fits, every slot is
  // widened by one factor (at most BOARD_SPREAD) so the row fills the room less BOARD_ROW_PAD, centred in it; else as packRow, edge
  // to edge. Every centre stays far enough in that the figure is inside the room (in its middle when the room is narrower than it).
  function packSpread(items, shift, lo, hi) {
    const n = items.length, xs = [];
    if (!n) return xs;
    const mid = (lo + hi) / 2, fit = hi - lo - BOARD_ROW_PAD;
    let total = 0;
    for (const it of items) total += slotW(it);
    if (total <= fit) {
      const f = Math.max(1, Math.min(BOARD_SPREAD, fit / total));
      let x = mid - (total * f) / 2 + shift;
      for (const it of items) { const w = slotW(it) * f; xs.push(x + w / 2); x += w; }
    } else if (n === 1) xs.push(mid);
    else {
      const a = lo + halfW(items[0]), b = hi - halfW(items[n - 1]);
      for (let i = 0; i < n; i++) xs.push(lerp(a, b, i / (n - 1)));
    }
    return xs.map((x, i) => { const h = halfW(items[i]); return lo + h > hi - h ? mid : clamp(x, lo + h, hi - h); });
  }
  // THE MIDDLE OF THE LINE (2026-12-09, .plans/ltw-board-round-2.md, Contract M; any board but today's): a side's units at the line
  // in hit order (M1: push descending, then the rules' own order, the order the rules' reduce picks its target in: the first of the
  // biggest), so the first is the one the other side hits now. middleRows(v, s, order) -> { front, back }: the front row is the
  // first six in hit order, laid out left to right as [left wing outer to inner, the middle, right wing inner to outer] (M2): the
  // first in hit order stands in the middle; every other front-row unit keeps its wing (r.wing -1 left, 1 right; 0 the middle) while
  // it stays in the front row (r.wingAt, the place call it was last laid out in: v.wingTick); a unit new to the row (arrived, moved
  // up from a back row, or out of the middle) joins the wing with fewer units (a tie: the right), the new ones taken in hit order;
  // within a wing the units stand in hit order, the soonest next to the middle (so a newcomer that is last in hit order is at the
  // outer end). M3: then, when the wings differ by two or more, the outermost unit of the larger wing changes wings (it is the last
  // in hit order there, and it is again the last on its new wing: the outer end), at most one unit a side a place call; v.wingSwap[s]
  // keeps the last { tick, id, from: [left, right] (the counts before) } for a page's checks. The back rows: the rest in hit order,
  // left to right (M4). View state only (the unit records and v.wingTick, v.wingSwap); no random source; no rule, event or match
  // field is read but each unit's public push and its place in the side's array.
  function middleRows(v, s, order) {
    const tick = v.wingTick, first = order.slice(0, 6), back = order.slice(6);
    const rank = new Map(order.map((it, i) => [it, i])), byRank = (a, b) => rank.get(a) - rank.get(b);
    const mid = first[0], wings = { '-1': [], 1: [] }, fresh = [];
    for (const it of first.slice(1)) {
      const r = it.ref;
      if (r.wingAt === tick - 1 && (r.wing === -1 || r.wing === 1)) wings[r.wing].push(it);
      else fresh.push(it);
    }
    for (const it of fresh) {
      const w = wings[-1].length < wings[1].length ? -1 : 1;
      wings[w].push(it); it.ref.wing = w;
    }
    wings[-1].sort(byRank); wings[1].sort(byRank);
    const nL = wings[-1].length, nR = wings[1].length;
    if (Math.abs(nL - nR) >= 2) {
      const from = nL > nR ? -1 : 1, it = wings[from].pop();
      it.ref.wing = -from; wings[-from].push(it); wings[-from].sort(byRank);
      v.wingSwap[s] = { tick, id: it.ref.id, from: [nL, nR] };
    }
    if (mid) mid.ref.wing = 0;
    for (const it of first) it.ref.wingAt = tick;
    for (const it of back) it.ref.wing = undefined;
    return { front: wings[-1].slice().reverse().concat(mid ? [mid] : [], wings[1]), back };
  }
  // Where every figure goes this frame, and moving it there (snap: put it there at once).
  function place(v, m, dt, snap) {
    const k = interpK(v, m), ky = yOf(v.lineShown);
    if (!BD.isDefault) { v.wingTick = num(v.wingTick, 0) + 1; if (!Array.isArray(v.wingSwap)) v.wingSwap = [null, null]; }   // THE MIDDLE OF THE LINE
    for (const s of [0, 1]) {
      const dir = s === 0 ? 1 : -1;
      // the formation at the line: front row of six (they strike), then guards and the rest in rows of five
      const atLine = [];
      for (const u of m.sides[s].units) {
        if (!FIGHTER[u.kind] || !u.atLine) continue;
        const r = v.units.get(u.id);
        if (r && !r.dead && !r.gone) atLine.push({ kind: r.kind, ref: r, push: num(u.push, 0) });
      }
      for (const it of atLine) it.kind = sizeKey(it.ref);   // a big unit takes a wider place
      // THE MIDDLE OF THE LINE (M1 to M4): on any board but today's the rows are filled in hit order, the first in the front row's
      // middle (middleRows); today's board in the rules' order as it always has been
      let front = atLine.slice(0, 6), back = atLine.slice(6);
      if (!BD.isDefault) {
        const order = atLine.map((it, i) => ({ it, i })).sort((a, b) => b.it.push - a.it.push || a.i - b.i).map((x) => x.it);
        ({ front, back } = middleRows(v, s, order));
      }
      const rows = [front];
      const out = (v.posts[s] || []).filter((f) => f.out);
      // THE BOARD, guards 'edge': a guard out takes no place in the rows; he stands in the front row at his own end of the line
      // (posts 0 and 2 the left, 1 and 3 the right), the first out on an end BOARD_POSTS.first in from that edge, the next .next
      // further in, and the rows pack in the room between them
      const edge = BD.guards === 'edge';
      const rest = (edge ? [] : out.map((f) => ({ kind: 'guard', ref: f }))).concat(back);
      for (let i = 0; i < rest.length; i += 5) rows.push(rest.slice(i, i + 5));
      const base = ky + FRONT_FEET[s];
      const room = s === 0 ? FEET_LIMIT[0] - base : base - FEET_LIMIT[1];
      const sp = rows.length > 1 ? clamp(room / (rows.length - 1), ROW_MIN, ROW_MAX) : ROW_MAX;
      // GUARDS STOP AT THE MIDDLE (V2): with post.half and the line past the middle on the far side, the guards out stand where they
      // would stand with the line at the middle (gBase, gSp: the same rows worked out from the middle); the units' rows stay put.
      // Without it (gl null) both are today's base and sp
      const gl = guardLine(v, m, s);
      const gBase = gl === null ? base : yOf(gl) + FRONT_FEET[s];
      const gSp = gl === null ? sp : rows.length > 1 ? clamp((s === 0 ? FEET_LIMIT[0] - gBase : gBase - FEET_LIMIT[1]) / (rows.length - 1), ROW_MIN, ROW_MAX) : ROW_MAX;
      let lo = LANE_X0, hi = LANE_X1;
      if (edge) {
        const PS = BOARD_POSTS, n = [0, 0];
        for (const f of out) {
          const end = f.key % 2 === 0 ? 0 : 1, k = n[end]++;
          f.tx = end === 0 ? LANE_X0 + PS.first + PS.next * k : LANE_X1 - PS.first - PS.next * k;
          f.tf = gBase; f.inRow = 0;
        }
        if (n[0]) lo = LANE_X0 + PS.first + PS.next * (n[0] - 1) + HALF.guard;
        if (n[1]) hi = LANE_X1 - PS.first - PS.next * (n[1] - 1) - HALF.guard;
      }
      rows.forEach((row, ri) => {
        // THE BOARD: today's board packs as it always has; any other spreads each row to fill its room (packSpread)
        const xs = BD.isDefault ? packRow(row, ri % 2 ? 7 : 0) : packSpread(row, ri % 2 ? 7 : 0, lo, hi), feet = base + dir * ri * sp;
        row.forEach((it, j) => { it.ref.tx = xs[j]; it.ref.tf = gl !== null && it.kind === 'guard' ? gBase + dir * ri * gSp : feet; it.ref.inRow = ri; });
      });
      // guards not out stand on (or walk back to) their own posts; out, they rush to the line faster than they walk home
      for (const f of v.posts[s] || []) {
        if (!f.on) continue;
        if (!f.out) { const p = postXY(s, f.key); f.tx = p.x; f.tf = p.y; }
        const ox = f.sx, of = f.sf;
        if (snap) { f.sx = f.tx; f.sf = f.tf; }
        else if (f.out) { f.sx = approach(f.sx, f.tx, dt, 9, 190); f.sf = approach(f.sf, f.tf, dt, 9, 260); }
        else { f.sx = approach(f.sx, f.tx, dt, 7, 110); f.sf = approach(f.sf, f.tf, dt, 7, 150); }
        f.phase += Math.abs(f.sx - ox) + Math.abs(f.sf - of) > 0.15 ? dt * (f.out ? 1.6 : 1.2) : dt * 0.3;
      }
    }
    // everybody else: walkers along the lane, chargers on the edges (a big charger a little further in: edgeX)
    for (const r of v.units.values()) {
      if (r.dead || r.gone) continue;
      const s = r.side, lx = lerp(r.px, r.cx, k);
      let tx, tf, rateX = 7, rateF = 18;
      const maxV = 600;
      // THE BOARD: walkers fan out in proportion to the lane's width (BD.fan; exactly 1 on today's board)
      if (r.kind === 'charger') { tx = edgeX(r.edge, r.big); tf = yOf(lx) + FEET_OFF[s]; rateX = 12; rateF = 30; }
      else if (r.atLine && FIGHTER[r.kind]) { tx = num(r.tx, CX + r.base * BD.fan); tf = num(r.tf, ky + FRONT_FEET[s]); }
      else { tx = CX + r.base * BD.fan; tf = yOf(lx) + FEET_OFF[s]; }
      const ox = r.sx, of = r.sf;
      if (snap || r.fresh) { r.sx = tx; r.sf = tf; r.fresh = false; }
      else { r.sx = approach(r.sx, tx, dt, rateX, maxV); r.sf = approach(r.sf, tf, dt, rateF, maxV); }
      const moved = Math.abs(r.sx - ox) + Math.abs(r.sf - of);
      if (r.kind === 'charger') r.phase += dt * 1.6;
      else if (moved > 0.15) r.phase += dt * (r.kind === 'giant' ? 0.75 : 1) * (marchOn(v, m, s) ? 1.6 : 1);   // March: quicker steps
      else r.phase += dt * 0.35;   // at the line they shuffle: pushing in place
      // the Giant shakes the ground on each step while it walks (one step per half swing of its stride)
      if (r.kind === 'giant') {
        const n = Math.floor(r.phase * 5 / PI);
        if (n !== r.steps) {
          if (!snap && !r.atLine && moved > 0.15) {
            TWC.fx.shake(v.fx, 1.1);
            TWC.fx.burst(v.fx, r.sx + (n % 2 ? 12 : -12), r.sf - 2, 'smoke', 2);
          }
          r.steps = n;
        }
      }
    }
    for (const [id, r] of v.units) {
      if (r.dead && v.time > r.dieAt + 0.4) v.units.delete(id);
      else if (r.gone && v.time > r.goneAt + 0.35) v.units.delete(id);
    }
  }

  /* ------------------------------------------------------------------ draw */
  function draw(ctx, v, m, th, opts) {
    if (!ctx || !v) return;
    const prev = useBoard(v.board);   // THE BOARD: this view's board while it draws
    try { drawIn(ctx, v, m, th, opts); } finally { useBoard(prev); }
  }
  function drawIn(ctx, v, m, th, opts) {
    th = th && th.c ? th : TWC.themes.toy;
    const O = Object.assign({}, v.opts, opts && typeof opts === 'object' ? opts : {});
    const D = TWC.draw, t = v.time, bottom = O.dock !== false ? DOCK.y : H, hud = O.hud !== false;
    // run 2 (THE LOOKS in the header): the looks worn, read once a frame; null draws every line below as before run 2
    const LK = looksNow(O);
    if (LK && LK.U) th = LK.U;   // THE UI: with looks worn and a UI in force, everything that is not a figure or a ground in it
    ctx.save();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, bottom); ctx.clip();
    ctx.fillStyle = th.c.bg; ctx.fillRect(0, 0, W, bottom);
    if (!m || !Array.isArray(m.sides)) {
      D.field(ctx, th, { lanes: [{ x: CX, w: LANE_W }], top: 0, bottom });
      ctx.restore(); ctx.restore();
      return;
    }
    // FLAGS, METEOR AND CLOUD: the takes' shake (v.tkShake, set in update) is added to the effects' while a Meteor or a cloud shakes
    const tks = v.tkShake;
    if (tks && (tks.x || tks.y)) ctx.translate(v.fx.shakeX + tks.x, v.fx.shakeY + tks.y);
    else ctx.translate(v.fx.shakeX, v.fx.shakeY);
    // run 2, step 4 (THE LOOKS in the header): with looks worn, two halves split at the line (territory, the wash, the sweep), both
    // drawn in the home look with FEEL.ground.home
    if (LK) drawTerritory(ctx, th, v, m, LK, bottom);
    else {
      D.field(ctx, th, { lanes: [{ x: CX, w: LANE_W }], top: -14, bottom: bottom + 14 });
      drawZones(ctx, th, v, m);
    }
    drawRallyFlags(ctx, th, v, m, LK);   // FLAGS, METEOR AND CLOUD: the Rally flags, right after the ground and under every other layer
    const ky = yOf(v.lineShown);
    // run 1 (FEEL.count): the last seconds, faint in the lane under everything standing on the field
    if (hud) drawCountdown(ctx, th, v, m, ky);
    // THE CALM BATTLE: each side's pad under its fighters at the line, under the line's stripe, the flames and every figure
    if (calmOf(th)) drawCalmPads(ctx, th, v);
    // the purple flames of the big units under the line and everything standing on the field
    drawFlames(ctx, th, v);
    const pins = pinsNow(v, m);
    drawLineBand(ctx, th, v, m, ky, pins);
    drawStreaks(ctx, th, v, ky);   // run 1 (FEEL.streak)
    if (O.pressed) drawGateGlow(ctx, th, 0, 0.6 + 0.4 * Math.sin(t * 8));

    const items = [];
    for (const gi of [0, 1]) {
      const G = v.gates[gi];
      // the gate's back part, then (pack sheet v2, FEEL.gate) its damage stage over it: the same pop and shake, under the units in
      // front and under the HP bar
      // THE BOARD: on a lane wider than the gate a wall wing joins each end of the gate to the lane's edge, under the gate's picture
      if (BD.wings) items.push({ y: TWC.gateDepth(GATE[gi].y), draw: () => drawWings(ctx, th, gi, LK) });
      items.push({ y: TWC.gateDepth(GATE[gi].y), draw: () => popGate(ctx, v, gi, () => {
        const gx = GATE[gi].x + gateShakeX(v, gi);
        // run 2: with looks worn, the gate's picture for its stage from that side's look (else today's two calls in its theme)
        if (LK && drawGateLook(ctx, v, gi, gx, LK)) return;
        const gth = LK ? lookTh(LK.side[gi], th) : th;
        D.gate(ctx, gth, gx, GATE[gi].y, sideKey(gi), G.hp, gateMax(m, gi), { part: 'back', broken: G.broken, phase: t + gi });
        drawGateStage(ctx, gth, v, gi, gx);
      }) });
      // GATE FIRE SORTED (ltw-gate-fire-sort-tuner-30s, 2026-12-19): a gate under 30% burns, its fire pushed right after its back
      // part at the gate's depth; the sort is stable, so the fire covers its gate and what is behind it and stays under every figure
      // in front (a Giant out of the Rival's gate). It used to be drawn after the sorted pass, over every unit.
      if (!G.broken && G.hp / gateMax(m, gi) < 0.3) items.push({ y: TWC.gateDepth(GATE[gi].y), draw: () => drawGateFire(ctx, th, v, m, gi) });
    }
    const calm = calmOf(th), row = rowOn();
    for (const s of [0, 1]) {
      const b = towerBase(v, s);
      // THE CALM BATTLE: each War Tower sorted past its own crowd at the line, so it is drawn whole over it (calmTowerY); THE
      // BOARD, towers 'row': never, the row is sorted at its foot like every figure
      const ty = calm && !row ? calmTowerY(v, s) : b.y + 0.5;
      // a Barricade's wall behind its owner's tower, sorted at its foot with everything else; on side 0 never before its tower
      // (pushed after it, key at least the tower's), on side 1 never after it (pushed before it, key at most the tower's); the
      // sort is stable, so an equal key keeps that order, also in the calm battle (ty is calmTowerY there)
      // (BARRICADE, THE WALL: on shove rules the wall stands at the edge of its owner's zone, keyed at its own foot, no tower clamp)
      const wall = barNow(v, m, s);
      // THE GATE STOP (V3): fig marks a figure (unit, guard, tower, wall, bounce) and ground a plate or marker, for groundFirst
      if (wall && s === 1) items.push({ y: wall.fixed ? wall.y + BAR_FOOT : Math.min(wall.y + BAR_FOOT, ty), fig: true, draw: () => drawWall(ctx, th, v, s, wall) });
      items.push({ y: ty, fig: true, draw: () => drawTowerItem(ctx, th, v, s, LK) });
      if (wall && s === 0) items.push({ y: wall.fixed ? wall.y + BAR_FOOT : Math.max(wall.y + BAR_FOOT, ty), fig: true, draw: () => drawWall(ctx, th, v, s, wall) });
      // THE BOARD, towers 'row': the empty spots' markers and (TOWERS ON THEIR CIRCLES, C2) the standing towers' plates, ground under
      // the figures (as drawPost's plates), keyed at the row's ground - 0.5
      if (row) items.push({ y: spotGround(v, s, 0).y - 0.5, ground: true, draw: () => drawTowerMarkers(ctx, th, v, s) });
    }
    for (const r of v.units.values()) items.push({ y: r.sf, fig: true, draw: () => drawRec(ctx, th, v, r, m, LK) });
    // sheet 7: the guard posts (plates and outlines) under their guards, the guards, chargers bouncing off a Barricade
    for (const s of [0, 1]) {
      for (const f of v.posts[s] || []) {
        const p = postXY(s, f.key);
        items.push({ y: p.y - 0.5, ground: true, draw: () => drawPost(ctx, th, v, s, f) });
        if (f.on) items.push({ y: f.sf, fig: true, draw: () => drawGuard(ctx, th, v, s, f, LK) });
      }
    }
    for (const b of v.bounces) items.push({ y: b.f, fig: true, draw: () => drawBounce(ctx, th, v, b) });
    // THE GATE STOP (V3): on a 'row' board the ground comes before every figure (groundFirst); elsewhere the sort by y alone
    TWC.sorted(row ? groundFirst(items) : items);

    for (const gi of [0, 1]) {
      const G = v.gates[gi];
      const fo = { part: 'front', broken: G.broken, hit: G.hit, phase: t + gi };
      if (gi === 1 && calmOf(th)) fo.barDy = CALM_BAR_DY;   // THE CALM BATTLE: the Rival's bar above its battlements, clear of its fighters
      // NO TIME LIMIT (2026-12-08): a living gate reads ceil(HP) and its fill is never under GATE_BAR.min px (gateShown, gateMinFill)
      popGate(ctx, v, gi, () => {
        const gx = GATE[gi].x + gateShakeX(v, gi), hv = gateShown(G.hp), mx = gateMax(m, gi);
        D.gate(ctx, th, gx, GATE[gi].y, sideKey(gi), hv, mx, fo);
        if (!G.broken) gateMinFill(ctx, th, gx, GATE[gi].y, hv, mx, fo.barDy);
      });
      if (!G.broken && marchOn(v, m, gi)) drawMarchGate(ctx, th, v, gi);
      drawShield(ctx, th, v, m, gi);
      drawGateDrop(ctx, th, v, gi);   // pack sheet v2 (FEEL.gate): the chips and the dust of a stage drop, over the bars
    }
    drawBombard(ctx, th, v, m);   // BOMBARD (2026-12-09): the gold bar and "x2" behind the towers of a side whose Bombard runs
    drawLineFlag(ctx, th, v, m, ky);
    drawPinBolts(ctx, th, ky, pins);
    for (const s of [0, 1]) { const wall = barNow(v, m, s); if (wall) drawBarRing(ctx, th, v, s, wall); }
    drawProj(ctx, th, v, LK);
    // THE CALM BATTLE: a pop that starts in the lane near the line is drawn in the left gutter at its own height (calmPlace)
    if (calmOf(th)) TWC.fx.draw(ctx, v.fx, th, { place: (q) => calmPlace(q, ky) });
    else TWC.fx.draw(ctx, v.fx, th);
    ctx.restore();   // shake and clip

    if (hud) drawEdges(ctx, th, v, bottom);   // run 1 (FEEL.edge), under the labels
    drawZoneLabels(ctx, th, v, m);
    drawBuffTimers(ctx, th, v, m);
    if (O.hud !== false) drawHud(ctx, th, m, O, v);
    if (O.banner !== false) drawBanner(ctx, th, v);
    if (hud) { drawEnd(ctx, th, v, bottom); drawLateFlash(ctx, th, v, bottom); }   // run 1 (FEEL.end, FEEL.late)
    const fl = c01(1 - (t - v.flashT) / 0.35);
    if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.round(fl * 50) / 100 + ')'; ctx.fillRect(0, 0, W, bottom); }
    if (hud && BD.count === 'pop') drawCountPop(ctx, th, v, m, ky);   // THE BOARD, count 'pop': over the field, under the card
    if (O.again && m.over && v.overAt != null) {
      const offer = offerOf(O.styles);
      drawCard(ctx, th, m, (t - v.overAt - CARD_DELAY) / CARD_IN, { stats: O.stats, rival: typeof O.rival === 'string' ? O.rival : null, name: typeof O.rivalName === 'string' ? O.rivalName : null, offer, lay: chipLayout(offer, CARD_Y.pick) }, t);
    }
    if (O.highlight && typeof O.highlight === 'object') drawHighlight(ctx, th, v, O.highlight);
    if (O.flies !== false) drawFlies(ctx, th, v);
    if (O.hand && typeof O.hand === 'object') D.hand(ctx, th, num(O.hand.x, 180), num(O.hand.y, 320), O.hand.down ? 1 : 0);
    ctx.restore();
  }
  // THE GATE STOP (V3), a 'row' board's ground order: items (each { y, draw, fig?, ground? }, made fresh each frame) in the order TWC.sorted
  // gives them (by y, stable), except that every ground item (a post's plate, an empty spot's markers) that would come after the first
  // figure (fig: a unit, guard, tower, wall or bounce) is moved, in its own order, to just before that figure. So the ground is drawn
  // before every figure, and each ground item keeps its place against the gates' pictures and wings unless a figure is drawn before a
  // gate it was after (the only case where both cannot hold). Returns the same items with y set to their place, for TWC.sorted.
  function groundFirst(items) {
    const order = items.slice().sort((p, q) => num(p && p.y, 0) - num(q && q.y, 0));
    const first = order.findIndex((it) => it && it.fig);
    if (first >= 0) {
      const late = order.filter((it, i) => i > first && it && it.ground);
      if (late.length) {
        const rest = order.filter((it, i) => !(i > first && it && it.ground));
        rest.splice(rest.indexOf(order[first]), 0, ...late);
        order.length = 0; order.push(...rest);
      }
    }
    order.forEach((it, i) => { it.y = i; });
    return order;
  }
  // GATE FIRE SORTED (ltw-gate-fire-sort-tuner-30s): the fire of burning gate gi, an item of the sorted pass (the call the draw made
  // after that pass before 2026-12-19, with the same values)
  function drawGateFire(ctx, th, v, m, gi) {
    const fr = v.gates[gi].hp / gateMax(m, gi);
    TWC.draw.ember(ctx, th, CX + gateShakeX(v, gi), GATE[gi].y - 12, 0.3 + (0.3 - fr) * 8, { w: 110, t: v.time });
  }
  function gateShakeX(v, gi) {
    const G = v.gates[gi], x = G.shake > 0.05 ? Math.sin(v.time * 70 + gi * 2) * G.shake : 0, d = dropShakeX(v, gi);
    return d ? x + d : x;
  }
  // THE CALM BATTLE: where a floating text q (TWC.fx's own record; q.x, q.y: where it starts) is drawn from: x CALM_POP.x at its
  // own y when it starts inside the lane (x 112 to 248) within CALM_POP.near px of the line's y ky, else null (where it was made).
  // Decided the first time the text is drawn and kept for its life (CALM_PLACED, read and written only here), so a pop never jumps
  // as the line moves under it. Draw-only: nothing kept here is read by anything else.
  const CALM_PLACED = new WeakMap();
  function calmPlace(q, ky) {
    if (!q || typeof q !== 'object') return null;
    if (BD.tag === 'flags' && FLAG_POPS.has(q)) return null;   // THE BOARD: a "+N push" pop placed clear of the flags (flagPop) stays there
    if (PLACED_POPS.has(q)) return null;   // GUARDS STOP AT THE MIDDLE (V5): a "Tower up!" pop placed by upPopAt stays there
    if (!CALM_PLACED.has(q)) CALM_PLACED.set(q, num(q.x, -1) >= LANE_X0 && num(q.x, -1) <= LANE_X1 && Math.abs(num(q.y, 0) - ky) <= CALM_POP.near);
    return CALM_PLACED.get(q) ? { x: CALM_POP_X, y: q.y } : null;   // THE BOARD: the column follows the lane (useBoard)
  }
  // THE CALM BATTLE: the figures a side's pad lies under: { x, y (feet), hw } for each of its fighters at the line that is not
  // fading (unit records at the line) and each guard out, as drawn now (hw: the ring's half width x the figure's scale + grow).
  function calmPadSpots(v, s) {
    const out = [];
    for (const r of v.units.values()) {
      if (r.side !== s || !r.atLine || !FIGHTER[r.kind] || r.dead || r.gone) continue;
      out.push({ x: r.sx, y: r.sf, hw: (RING_HW[r.kind] || RING_HW.grunt) * unitScale(r) + CALM_PAD.grow });
    }
    for (const f of v.posts[s] || []) if (f.on && f.out) out.push({ x: f.sx, y: f.sf, hw: RING_HW.guard * SCALE.guard + CALM_PAD.grow });
    return out;
  }
  // The pads: per side (the Rival's first), one path of the spots' ellipses filled in ink at CALM_PAD.rimA (each CALM_PAD.edge px
  // wider), then one path of them in the side's colour at CALM_PAD.a, so overlapping spots make one even patch with one rim.
  function drawCalmPads(ctx, th, v) {
    const P = TWC.path;
    for (const s of [1, 0]) {
      const spots = calmPadSpots(v, s);
      if (!spots.length) continue;
      ctx.save();
      for (const [grow, fill] of [[CALM_PAD.edge, TWC.rgba(th.c.ink, CALM_PAD.rimA)], [0, TWC.rgba(TWC.col(th, sideKey(s)), CALM_PAD.a)]]) {
        P.begin(ctx);
        for (const p of spots) { const rx = p.hw + grow; P.ellipse(ctx, p.x, p.y, rx, p.hw * CALM_PAD.ry + grow, 0); }
        ctx.fillStyle = fill; ctx.fill();
      }
      ctx.restore();
    }
  }
  // THE CALM BATTLE: the depth side s's War Tower is sorted at: its base or, if further down, the lowest feet of that side's fighters
  // at the line (fading ones too, while they are drawn) and guards out (as drawn now), never past your gate's wall (TWC.gateDepth of
  // GATE[0], so the wall still covers it), plus 0.5. Only the order changes: the tower stands where it stood.
  function calmTowerY(v, s) {
    let y = towerBase(v, s).y;
    for (const r of v.units.values()) if (r.side === s && r.atLine && FIGHTER[r.kind] && r.sf > y) y = r.sf;
    for (const f of v.posts[s] || []) if (f.on && f.out && f.sf > y) y = f.sf;
    return Math.min(y, TWC.gateDepth(GATE[0].y) - 1) + 0.5;
  }

  /* ------------------------------------------------------------------ run 2: the looks (THE LOOKS in the header) */
  // The looks worn this frame: O.looks when the caller gave it (null forces none), else TWC.slotsPacks.worn() when that script is
  // loaded. null, or { A (side 0's look, at the bottom), B (side 1's), side: [A, B], PD (TWC.slotsPacks.draw, or null) }.
  function looksNow(O) {
    let w = null;
    if (O.looks !== undefined) w = O.looks;
    else if (TWC.slotsPacks && typeof TWC.slotsPacks.worn === 'function') w = TWC.slotsPacks.worn();
    if (!w || typeof w !== 'object' || !w.you || typeof w.you !== 'object' || !w.them || typeof w.them !== 'object') return null;
    const PD = TWC.slotsPacks && TWC.slotsPacks.draw && typeof TWC.slotsPacks.draw === 'object' ? TWC.slotsPacks.draw : null;
    // same: both sides wear one pack (the looks' ids equal, which is what worn().same says; also for looks given as opts.looks)
    const same = w.you === w.them || (w.you.id != null && w.you.id === w.them.id);
    // THE UI: U, the UI style in force while looks are worn: opts.ui when given (a theme, or null for none), else
    // TWC.slotsPacks.ui().th; null when there is none
    let U = null;
    if (O.ui !== undefined) U = O.ui && typeof O.ui === 'object' && O.ui.c ? O.ui : null;
    else U = uiNow();
    return { A: w.you, B: w.them, side: [w.you, w.them], PD, same, U };
  }
  // THE UI: the theme of the UI style in force (TWC.slotsPacks.ui().th behind typeof guards), else null. Read only while looks are worn.
  function uiNow() {
    const SP = TWC.slotsPacks;
    if (!SP || typeof SP.ui !== 'function') return null;
    const u = SP.ui();
    return u && typeof u === 'object' && u.th && typeof u.th === 'object' && u.th.c ? u.th : null;
  }
  // THE UI: the theme of everything the view draws for a side that is not a figure or a ground: the UI style, else A's theme, else th.
  function uiTh(LK, th) { return LK && LK.U ? LK.U : lookTh(LK && LK.A, th); }
  // Run 2, step 4: the ground with looks worn (THE LOOKS in the header). FIELD_PAD: how far today's field reaches past the board's
  // top and the field's foot (so the screen shake never shows an edge); the halves, the split's sweep targets and the seam use it.
  const FIELD_PAD = 14;
  // The split's y this frame: the line's y (ky) during the match; once the view has seen a win or a loss (FEEL.sweep), eased out from
  // the line to past the top (you won) or past the field's foot (they won) over FEEL.sweep.dur s from v.endT. A draw stays at ky.
  function splitY(v, ky, bottom) {
    const F = FEEL.sweep;
    if (!F.on || v.endT < -8 || !v.endWin) return ky;
    const k = c01((v.time - v.endT) / Math.max(0.05, num(F.dur, 0.9)));
    const to = v.endWin > 0 ? -FIELD_PAD : bottom + FIELD_PAD;
    return k >= 1 ? to : lerp(ky, to, TWC.ease.outCubic(k));
  }
  // The two grounds: A's half below the split, B's above it, each its ground (TWC.slotsPacks.draw.ground, which draws the engine's
  // field in the look's theme itself when the look has no picture; with no helper the view draws that field) then its zone tints
  // in its theme, both in the half's clip; the same-pack wash (FEEL.territory, off by default) over each half; the seam at the
  // split. With FEEL.ground.home (the default) both halves' ground, fallback field, zone tints (when no UI style is in force) and
  // scenery hook use the home look G (homeLook) instead of their side's look: one ground for every pack.
  // THE GROUND DRAWN ONCE (2026-12-09, .plans/ltw-board-round-2.md, G1): with FEEL.ground.whole (the default), a home look in force
  // and no wash, the two halves are one pass over the whole field (clip from top to bot): the ground, the zone tints, then one
  // field hook call with that whole clip and top false, so no scenery is cut at the line. The seam and the sweep's split stay.
  // With whole off, or home off, or a wash: the two halves as before.
  function drawTerritory(ctx, th, v, m, LK, bottom) {
    const top = -FIELD_PAD, bot = bottom + FIELD_PAD, sy = splitY(v, yOf(v.lineShown), bottom);
    const fn = packDraw(LK, 'ground'), T = FEEL.territory, tint = num(T.tint, 0), wash = T.on && LK.same && tint > 0;
    const thA = uiTh(LK, th);   // THE UI: the wash and the seam in the UI style when one is in force, else A's theme
    const G = FEEL.ground && FEEL.ground.home ? homeLook(LK) : null;
    const whole = !!(FEEL.ground && FEEL.ground.whole) && !!G && !wash;
    const halves = whole ? [{ L: G, y0: top, y1: bot, key: 'you' }]
      : [{ L: G || LK.A, y0: sy, y1: bot, key: 'you' }, { L: G || LK.B, y0: top, y1: sy, key: 'foe' }];
    for (const h of halves) {
      if (!(h.y1 - h.y0 > 0)) continue;
      const clip = { x: -FIELD_PAD, y: h.y0, w: W + 2 * FIELD_PAD, h: h.y1 - h.y0 }, lth = lookTh(h.L, th);
      const clipTo = () => { ctx.beginPath(); ctx.rect(clip.x, clip.y, clip.w, clip.h); ctx.clip(); };
      // THE BOARD: on a lane wider than today's the look's ground picture (drawn with today's lane in it) gives way to the engine's
      // field in the look's theme with this board's lane (what a code pack's picture is, at its width)
      if (fn && BD.laneW === BOARD_W.def) fn(ctx, h.L, { x: 0, y: 0, w: W, h: H }, { clip, top, bottom: bot });
      else {
        ctx.save(); clipTo();
        TWC.draw.field(ctx, lth, { lanes: [{ x: CX, w: LANE_W }], top, bottom: bot });
        ctx.restore();
      }
      ctx.save(); clipTo();
      drawZones(ctx, LK.U || lth, v, m);   // THE UI: both halves' zone tints in the UI style when one is in force
      if (wash) { ctx.fillStyle = TWC.rgba(TWC.col(thA, h.key), tint); ctx.fillRect(clip.x, clip.y, clip.w, clip.h); }
      // THE FIELD HOOK (the header): the page's scenery for this half, inside its clip, over the ground, zones and wash
      const SF = TWC.slotsField;
      if (SF && typeof SF === 'object' && SF.on !== false && typeof SF.half === 'function') {
        const so = { clip: copy(clip), top: h.key === 'foe', t: v.time };
        if (!BD.isDefault) so.lane = { x0: LANE_X0, x1: LANE_X1 };   // THE BOARD: the scenery keeps clear of a board's lane
        SF.half(ctx, h.L, so);
      }
      ctx.restore();
    }
    if (sy > top && sy < bot && !calmOf(th)) {   // THE CALM BATTLE: no seam (the grounds' own change and the line's stripe mark it)
      ctx.save();
      ctx.fillStyle = TWC.rgba(thA.c.ink, 0.5);
      ctx.fillRect(-FIELD_PAD, sy - 1, W + 2 * FIELD_PAD, 2);
      ctx.restore();
    }
  }
  // The session's theme while looks are worn (step 4): the theme of the look you wear (TWC.slotsPacks.worn().you), else null.
  function wornTheme() {
    const SP = TWC.slotsPacks;
    if (!SP || typeof SP.worn !== 'function') return null;
    const w = SP.worn();
    return w && typeof w === 'object' && w.you && typeof w.you === 'object' && w.them && w.you.th && w.you.th.c ? w.you.th : null;
  }
  // The home look (the wall-and-ground plan, Contract B): the look of the first pack of TWC.slotsPacks.list() (get(id), else
  // prepare(id)), read behind typeof guards; LK.A when that is not available (no packs script, an empty list, no look, a throw).
  function homeLook(LK) {
    const A = LK ? LK.A : null;
    try {
      const SP = TWC.slotsPacks;
      if (!SP || typeof SP !== 'object' || typeof SP.list !== 'function') return A;
      const ls = SP.list(), p = Array.isArray(ls) && ls.length ? ls[0] : null;
      if (!p || typeof p !== 'object' || typeof p.id !== 'string') return A;
      let L = typeof SP.get === 'function' ? SP.get(p.id) : null;
      if (!L && typeof SP.prepare === 'function') L = SP.prepare(p.id);
      return L && typeof L === 'object' ? L : A;
    } catch (e) {
      return A;
    }
  }
  // A look's theme (the engine draws that side's figures in it when its pictures are not ready), else th.
  function lookTh(L, th) { return L && L.th && L.th.c ? L.th : th; }
  // One of TWC.slotsPacks.draw's helpers, or null.
  function packDraw(LK, name) { return LK && LK.PD && typeof LK.PD[name] === 'function' ? LK.PD[name] : null; }
  // Gate gi's back part from its side's look: the gate picture for its stage (broken 4, else its stage up to 3; 0 with FEEL.gate off,
  // which draws no stage). True when the helper drew it; false leaves today's calls to the caller.
  function drawGateLook(ctx, v, gi, gx, LK) {
    const fn = packDraw(LK, 'gate'), G = v.gates[gi];
    if (!fn) return false;
    const stage = G.broken ? 4 : FEEL.gate.on ? Math.min(3, G.stage) : 0;
    return fn(ctx, LK.side[gi], gx, GATE[gi].y, stage, { top: gi === 1 }) === true;
  }
  // THE BOARD: gate gi's two wall wings (BOARD_WING), from each lane edge in to under that end of the gate, in that side's look:
  // the Orcs' timber (sharpened logs in TWC.orcsPack.C, else BOARD_TIMBER) when it wears 'orcs', the Aliens' hull (drawHullWings)
  // when it wears 'aliens', else the engine gate's stone wall (merlons, the body, the side band) in that side's theme. Drawn in the
  // sorted pass just before the gate's back part, so the gate's picture covers the joins. A broken gate keeps its wings.
  function drawWings(ctx, th, gi, LK) {
    const L = LK ? LK.side[gi] : null, gx = GATE[gi].x, gy = GATE[gi].y, P = TWC.path;
    if (L && L.id === 'aliens') { drawHullWings(ctx, gx, gy); return; }
    if (L && L.id === 'orcs') {
      const T = BOARD_WING.timber, op = TWC.orcsPack, C = op && op.C && typeof op.C === 'object' ? op.C : BOARD_TIMBER;
      const foot = gy + T.foot, top = foot - T.h, hw = T.w / 2;
      for (const [a, b] of [[LANE_X0, gx - T.join], [gx + T.join, LANE_X1]]) {
        if (!(b - a > 1)) continue;
        const n = Math.max(1, Math.ceil((b - a) / T.w)), step = (b - a) / n;
        for (let i = 0; i < n; i++) {
          const x = a + step * (i + 0.5), h = i % 2 ? 0 : 4, t = top + h;
          P.begin(ctx); P.poly(ctx, [x - hw, foot, x - hw, t + T.tip, x, t, x + hw, t + T.tip, x + hw, foot]);
          ctx.fillStyle = C.wood || BOARD_TIMBER.wood; ctx.fill();
          P.begin(ctx); P.poly(ctx, [x - hw, t + T.tip, x, t, x + hw, t + T.tip, x, t + T.tip + 4]);
          ctx.fillStyle = C.woodLight || BOARD_TIMBER.woodLight; ctx.fill();
          P.begin(ctx); P.seg(ctx, x + hw * 0.35, t + T.tip + 8, x + hw * 0.35, foot - 6);
          ctx.strokeStyle = C.woodDark || BOARD_TIMBER.woodDark; ctx.lineWidth = 1.2; ctx.stroke();
          P.begin(ctx); P.poly(ctx, [x - hw, foot, x - hw, t + T.tip, x, t, x + hw, t + T.tip, x + hw, foot]);
          ctx.strokeStyle = C.ink || BOARD_TIMBER.ink; ctx.lineWidth = T.lw; ctx.lineJoin = 'round'; ctx.stroke();
        }
      }
      return;
    }
    const S = BOARD_WING.stone, gth = L ? lookTh(L, th) : th, key = sideKey(gi);
    for (const [a, b] of [[LANE_X0, gx - S.join], [gx + S.join, LANE_X1]]) {
      if (!(b - a > 1)) continue;
      const w = b - a;
      if (!gth.flat) { P.begin(ctx); P.rrect(ctx, a + 4, gy + S.foot - 5, w, 10, 5); ctx.fillStyle = gth.c.shade; ctx.fill(); }
      const n = Math.max(1, Math.floor((w + S.mGap) / (S.mW + S.mGap))), used = n * S.mW + (n - 1) * S.mGap, m0 = a + (w - used) / 2;
      P.begin(ctx);
      for (let i = 0; i < n; i++) P.rrect(ctx, m0 + i * (S.mW + S.mGap), gy + S.mTop, S.mW, S.mH, 2.5);
      TWC.paint(ctx, gth, 'stone');
      P.begin(ctx); P.rrect(ctx, a, gy + S.top, w, S.foot - S.top, 3); TWC.paint(ctx, gth, 'stone');
      P.begin(ctx); P.rrect(ctx, a, gy + S.foot - S.band, w, S.band, 2); TWC.paint(ctx, gth, key, { lw: 0.8 });
    }
  }
  // THE BOARD: the Aliens' two wings (BOARD_WING.hull) beside the gate centred at gx, gy, in TWC.aliensPack.C (else BOARD_HULL):
  // the wall with its dark foot and light rim, a row of lime lamps, then the lamp post at the lane's edge with its ball.
  function drawHullWings(ctx, gx, gy) {
    const H = BOARD_WING.hull, ap = TWC.aliensPack, C = ap && ap.C && typeof ap.C === 'object' ? ap.C : BOARD_HULL, P = TWC.path;
    const metal = C.metal || BOARD_HULL.metal, metalLight = C.metalLight || BOARD_HULL.metalLight, metalDark = C.metalDark || BOARD_HULL.metalDark;
    const lime = C.lime || BOARD_HULL.lime, limeLight = C.limeLight || BOARD_HULL.limeLight, ink = C.ink || BOARD_HULL.ink;
    const top = gy + H.top, foot = gy + H.foot, lamp = H.lamp, post = H.post;
    const fill = (colour) => { ctx.fillStyle = colour; ctx.fill(); };
    const edge = (width) => { ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke(); };
    for (const [a, b, left] of [[LANE_X0, gx - H.join, true], [gx + H.join, LANE_X1, false]]) {
      if (!(b - a > 1)) continue;
      const w = b - a;
      P.begin(ctx); P.rrect(ctx, a, top, w, foot - top, H.r); fill(metal);
      P.begin(ctx); P.rrect(ctx, a + 1, foot - H.under, w - 2, H.under - 1, 2); fill(metalDark);
      P.begin(ctx); P.rrect(ctx, a + 1, top + 1, w - 2, H.rim, 2); fill(metalLight);
      P.begin(ctx); P.rrect(ctx, a, top, w, foot - top, H.r); edge(H.lw);
      const n = Math.max(1, Math.round(w / lamp.step)), step = w / n;
      for (let i = 0; i < n; i++) {
        const x = a + step * (i + 0.5);
        P.begin(ctx); P.rrect(ctx, x - lamp.w / 2, top + lamp.dy, lamp.w, lamp.h, lamp.r); fill(lime); edge(1.6);
        P.begin(ctx); P.rrect(ctx, x - 3.5, top + 9.8, 5, 1.8, 0.9); fill(limeLight);
      }
      const px = left ? a + post.w / 2 : b - post.w / 2;
      P.begin(ctx); P.rrect(ctx, px - post.w / 2, top - post.up, post.w, foot - top + post.up, post.r); fill(metal); edge(H.lw);
      P.begin(ctx); P.rrect(ctx, px - 3, top - 3, 2, foot - top - 2, 1); fill(metalLight);
      P.begin(ctx); P.circle(ctx, px, top - 10, post.ball); fill(lime); edge(H.lw);
      P.begin(ctx); P.circle(ctx, px - 1, top - 11.2, 1.4); fill(limeLight);
    }
  }
  // The ring under a unit, charger or guard of side s (FEEL.ring), in A's theme: 'you' for side 0, 'foe' for side 1.
  function drawLookRing(ctx, th, LK, x, feetY, halfW, s, alpha) {
    const fn = packDraw(LK, 'ring');
    if (!FEEL.ring.on || !fn || !(alpha > 0.01)) return;
    fn(ctx, uiTh(LK, th), x, feetY, halfW, sideKey(s), alpha);
  }

  /* ------------------------------------------------------------------ run 1, the feel pass (FEEL; see THE FEEL PASS in the header) */
  // Every helper below draws nothing at all when its switch is off or its moment has passed. Pure: they read the view's clocks.
  // fight: both gates pop at the start (a quick swell with a small dip past 1, back to 1 by FEEL.fight.pop s); 1 when not popping.
  function gateScale(v) {
    const F = FEEL.fight;
    if (!F.on || v.fightT < -8) return 1;
    const k = (v.time - v.fightT) / Math.max(0.05, F.pop);
    return k >= 0 && k < 1 ? 1 + F.scale * Math.sin(TAU * k * 0.75) * (1 - k) : 1;
  }
  // Draws one gate part (fn) scaled by gateScale (and, pack sheet v2, that gate's drop pop) about the gate's centre; with no pop,
  // exactly fn().
  function popGate(ctx, v, gi, fn) {
    const dp = dropScale(v, gi), sc = dp === 1 ? gateScale(v) : gateScale(v) * dp;
    if (sc === 1) { fn(); return; }
    const gx = GATE[gi].x, gy = GATE[gi].y;
    ctx.save();
    ctx.translate(gx, gy); ctx.scale(sc, sc); ctx.translate(-gx, -gy);
    fn();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ pack sheet v2: the gate stages (THE GATE STAGES in the header) */
  // A gate's stage from its HP: 0 whole, 1 under 75%, 2 under 50%, 3 under 25%, 4 destroyed (broken, or no HP left). A fraction
  // exactly on a threshold does not count as under it.
  const GATE_STAGES = Object.freeze([0.75, 0.5, 0.25]);
  function gateStage(hp, max, broken) {
    if (broken) return 4;
    const mx = num(max, 0) > 0 ? max : 75, h = num(hp, mx);
    if (h <= 0) return 4;
    let st = 0;
    for (const k of GATE_STAGES) if (h / mx < k) st++;
    return st;
  }
  // The damage, in the engine gate's own units around its wall centre (TWC.draw.gate: 150 wide; five merlons 11 wide at x -43.5,
  // -24.5, -5.5, 13.5 and 32.5, y -20 to -8; the wall x -55 to 55, its top y -12, its base y 20, the side band y 13 to 20; corner
  // towers 24 wide centred on x -63 and 63, y -18 to 20, their caps x +-15, y -24 to -16). Drawn for side 'you'; the Rival's gate
  // is the same picture mirrored, so the two gates break differently. In a match the HP bar covers x -44 to 44, y -6 to 10 (and a
  // Gate shield bar y -21 to -9), so every stage puts some of its damage on the corner towers, the top and bottom edges and the
  // ground: on the sheet the whole wall shows. Each list holds what its stage adds; a stage draws its own and every earlier one,
  // except the breach, where stage 3's wide hole covers stage 2's.
  const GD = {
    // broken stone faces (a darker break with an ink edge, painted over the stone)
    faces: [null,
      [[15.4, -20.6, 25, -20.6, 25, -12.8, 22.2, -14.6, 20.6, -17, 17.6, -17.6]],                         // merlon 4's top right corner
      [[-44, -20.6, -35.6, -20.6, -37.2, -17.2, -40, -16.4, -41.2, -13, -44, -12.6]],                     // merlon 1's top left corner
      [[32, -20.6, 44, -20.6, 44, -15.2, 41.2, -17, 38.6, -14.6, 36, -16.8, 33.6, -14.8, 32, -16.4],     // merlon 5's top broken off
        [-6, -20.6, 6, -20.6, 6, -16.4, 3, -18, 0.5, -15.4, -2.5, -17.6, -6, -15.6],                       // merlon 3's top
        [69.5, -24.6, 78.6, -24.6, 78.6, -16.4, 75.6, -18.2, 73.4, -21.2]]],                              // the right tower's cap
    // the breach in the wall's top edge: its broken rim (the merlon's stumps and the cracked stone round the hole), then the dark
    // hole, split down through the merlon from its top (stage 2: merlon 2; stage 3: merlons 2 and 3 and the gap between them)
    breach: [null, null,
      { rim: [-25.2, -21.2, -23, -21.2, -22, -16, -16, -16, -15, -21.2, -12.8, -21.2, -12.4, -14.4, -9.2, -11.6, -8.8, -7.6, -11.6, -3.8, -15, -2.2, -19, -3.6, -23, -2.4, -26.2, -6, -28.8, -10, -25.6, -13.8],
        hole: [-22.6, -21.6, -20.4, -18.8, -18.6, -21.8, -16.2, -19.2, -14.6, -21.6, -13.6, -14.6, -11.6, -10, -12.8, -6.4, -15.6, -5, -19, -6.6, -22.4, -5.4, -24.4, -8.6, -24.8, -13.4] },
      { rim: [-25.6, -21.2, -23, -21.2, -23, -14, 4, -14, 4, -21.2, 6.6, -21.2, 6.8, -13.2, 10, -10.8, 9.6, -6.2, 6.4, -2.2, 1.6, -0.6, -3, -2.4, -7.4, 0.6, -12, -1.4, -16.6, 0.2, -20.8, -3.6, -25, -2.6, -27.8, -7.4, -30.4, -10.2, -26, -13.6],
        hole: [-22.8, -22, -20.6, -18.4, -18.2, -21.4, -15.6, -17.6, -13, -19.6, -10.2, -16.4, -7.4, -20.6, -4.6, -18, -1.4, -21.6, 1.2, -17.8, 3.8, -21.8, 4.8, -13.4, 7, -9.6, 5.8, -5.6, 2.2, -4, -2.4, -5.6, -6.6, -2.6, -10.8, -4.8, -15.2, -2.2, -19, -5.8, -22.8, -5.2, -24.8, -9.2, -24, -14.6] }],
    // cracks: a pale line under an ink line (the field's crack look); the heavy ones are wider
    cracks: [null,
      [[66, -16, 62.5, -10.5, 66, -5.5, 63, 0],                                                           // down the right tower
        [-19, -20.4, -17, -15.6, -20.4, -10.6, -17.6, -5, -20.6, 1, -18, 7]],                              // down merlon 2 (stage 2 opens it)
      [[63, 0, 66.5, 6, 63, 12, 65, 18], [62.5, -10.5, 57.6, -8.2],                                        // the tower crack runs on
        [36, 20, 33, 15.5, 36.5, 11.5, 33.5, 6],                                                           // up from the base, right
        [-60, -16, -64, -11, -61, -6, -64.5, -1],                                                          // the left tower
        [-18, 7, -21, 12, -18.6, 16.5, -20.6, 20],                                                         // the merlon crack to the base
        [-48, -12, -46, -6, -49, 0, -46.6, 6]],                                                            // the wall's left end
      []],
    heavy: [null, [], [],
      [[57.6, -23, 60.4, -17, 57, -11, 60.8, -4, 57.4, 3, 60.2, 10, 57.8, 19.4],                           // the right tower, through
        [-51, 9, -44, 12, -36, 10, -27, 13, -18, 11, -9, 14, 0, 12, 8, 14.5, 16, 12.5],                    // across the wall's foot
        [9, -11.4, 15, -8, 24, -10, 32, -7, 40, -9.5, 47, -6.4, 51, -8.4]]],                               // across the wall's top
    // scorch: soot clouds of overlapping blots under everything else (stage 3), x, y, r: round the breach, on the left tower, on the
    // band, on the right tower's top
    scorch: [[-29, -10, 7], [-21, -5, 8], [7, -8, 7], [12, -12, 5], [-63, -9, 7], [-60, -1, 8], [-65, 7, 6],
      [16, 15, 6], [24, 14, 7.5], [31, 16, 5], [62, -13, 6], [67, -5, 5]],
    // loose stones at the foot (stage 2 on), and in stage 3 more, a fallen merlon block and rubble on the breach's lip
    stones: [null, [],
      [[-38, 24, -35, 19.5, -30, 19, -28, 23.5, -31, 25.5], [-24, 25, -22.5, 21.5, -19, 21.5, -18, 25], [22, 25, 23.5, 20.5, 28, 20, 29.5, 24, 26, 26]],
      [[-13, 26.5, -14, 19.6, -6.6, 18.6, -4.6, 25], [5, 25.5, 6, 22, 9.5, 22, 10, 25.5], [42, 24.5, 44, 20, 49, 20.5, 49.5, 24.5, 46, 26],
        [-49, 25, -47.4, 22.2, -44, 22.8, -44.6, 25.6], [-4, -12.2, -2.2, -16, 2.6, -16.4, 4.8, -12.4], [-16, -12.2, -14.4, -15.2, -10.6, -15.4, -9.6, -12.2]]],
  };
  // gateDamage(ctx, th, x, y, stage, o): paints stage 1, 2 or 3's damage over a gate whose wall centre is x, y (the x, y given to
  // TWC.draw.gate); nothing for any other stage. o { side 'you' (default) or 'foe' (or 1): the Rival's is the mirror picture; scale
  // (default 1): the gate's scale about x, y }. Paint only, on top of the gate (no composite operation, nothing cut out), the same
  // calls for the same arguments.
  function gateDamage(ctx, th, x, y, stage, o) {
    const st = num(stage, 0);
    if (!ctx || !(st === 1 || st === 2 || st === 3)) return;
    th = th && th.c ? th : TWC.themes.toy;
    o = o && typeof o === 'object' ? o : {};
    const P = TWC.path, sc = num(o.scale, 1) > 0 ? num(o.scale, 1) : 1, mir = o.side === 'foe' || o.side === 1 ? -1 : 1;
    const ink = th.c.ink, pale = TWC.rgba(TWC.col(th, 'white'), 0.75);
    ctx.save();
    ctx.translate(num(x, GATE[0].x), num(y, GATE[0].y)); ctx.scale(sc * mir, sc);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const polys = (lists) => { for (const l of lists) for (const pts of l) P.poly(ctx, pts); };
    const upTo = (key) => GD[key].slice(1, st + 1).filter(Boolean);
    const lines = (list, wPale, wInk) => {
      P.begin(ctx);
      for (const pts of list) { P.moveTo(ctx, pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(ctx, pts[i], pts[i + 1]); }
      ctx.strokeStyle = pale; ctx.lineWidth = wPale; ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = wInk; ctx.stroke();
    };
    // scorch (stage 3), under the rest
    if (st === 3) {
      P.begin(ctx);
      for (const e of GD.scorch) P.circle(ctx, e[0], e[1], e[2]);
      ctx.fillStyle = TWC.rgba(ink, 0.2); ctx.fill();
    }
    // the broken faces
    P.begin(ctx); polys(upTo('faces'));
    TWC.paint(ctx, th, 'stoneDark', { lw: 0.6 });
    // the cracks, then the heavy ones (the breach opens over them)
    const cr = [].concat(...upTo('cracks'));
    if (cr.length) lines(cr, 3.8, 1.9);
    if (st === 3) lines(GD.heavy[3], 5.2, 2.7);
    // the breach: its rim, then the dark hole with an ink edge
    const br = GD.breach[st];
    if (br) {
      P.begin(ctx); P.poly(ctx, br.rim); TWC.paint(ctx, th, 'stoneDark', { lw: 0.7 });
      P.begin(ctx); P.poly(ctx, br.hole);
      ctx.fillStyle = TWC.mix(TWC.col(th, 'dark'), TWC.col(th, 'stoneDark'), 0.18); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
    }
    // the stones
    const stn = upTo('stones');
    if (stn.some((l) => l.length)) { P.begin(ctx); polys(stn); TWC.paint(ctx, th, 'stone', { lw: 0.7 }); }
    ctx.restore();
  }
  // The field's stage drawing: over gate gi's back part at its drawn x (shake included), inside its popGate. Nothing with FEEL.gate
  // off, when the gate is whole or broken. A gate at 0 HP not yet broken (its last ball still landing) shows stage 3.
  function drawGateStage(ctx, th, v, gi, gx) {
    const G = v.gates[gi];
    if (!FEEL.gate.on || G.broken || !(G.stage >= 1)) return;
    gateDamage(ctx, th, gx, GATE[gi].y, Math.min(3, G.stage), { side: sideKey(gi) });
  }
  // The drop's age 0..1 for gate gi over `dur` seconds of FEEL.gate, or -1 when there is no drop on (switch off, none yet, or past).
  function dropK(v, gi, dur) {
    const G = v.gates[gi];
    if (!FEEL.gate.on || G.dropT < -8) return -1;
    const k = (v.time - G.dropT) / Math.max(0.05, num(dur, 0.3));
    return k >= 0 && k < 1 ? k : -1;
  }
  // The drop's pop (a quick swell and back, scale about the gate's centre; 1 when not popping) and shake (px, sideways; 0 when not).
  function dropScale(v, gi) {
    const k = dropK(v, gi, FEEL.gate.pop);
    return k < 0 ? 1 : 1 + FEEL.gate.scale * Math.sin(PI * k) * (1 - k * 0.5);
  }
  function dropShakeX(v, gi) {
    const k = dropK(v, gi, FEEL.gate.shakeTime);
    return k < 0 ? 0 : Math.sin(v.time * 80 + gi * 3) * FEEL.gate.shake * (1 - k) * (1 - k);
  }
  // Where a drop's chips and dust start, by the stage dropped to (gate units, side 'you'): the damage that stage adds.
  const DROP_AT = [null, [[20, -17], [-18, -15], [64, -10]], [[-19, -14], [-39, -17], [-61, -10]], [[-8, -14], [59, -14], [38, -17], [72, -21]]];
  // The drop moment over gate gi (FEEL.gate): stone chips thrown up and out of the new damage, falling, spinning and fading, and a dust
  // puff swelling and fading where they break off. Every chip from the drop's clock and TWC.hash of its index, the drop's count and the
  // view's seed: nothing random, nothing kept. Over the gate's bars, under the effects layer.
  function drawGateDrop(ctx, th, v, gi) {
    const F = FEEL.gate, G = v.gates[gi];
    if (!F.on || G.broken || G.dropT < -8) return;
    const age = v.time - G.dropT, life = Math.max(0.1, F.life);
    if (age < 0 || age >= life) return;
    const st = clamp(G.dropS, 1, 3), at = DROP_AT[st], mir = gi === 1 ? -1 : 1, gx = GATE[gi].x, gy = GATE[gi].y;
    const P = TWC.path, H1 = TWC.hash, sd = G.dropN * 7.31 + gi * 3.17 + v.seed * 0.618;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the dust puff: three soft balls at each source, rising a little as they swell
    const pk = age / Math.max(0.05, F.puff);
    if (pk < 1) {
      P.begin(ctx);
      const grow = TWC.ease.outCubic(pk);
      at.forEach((p, j) => {
        for (let b = 0; b < 3; b++) {
          const h = H1(j * 4.3 + b * 1.9 + sd);
          P.circle(ctx, gx + mir * (p[0] + (b - 1) * 7 + (h - 0.5) * 4), gy + p[1] - 3 - grow * (5 + 7 * h), F.puffR * (0.3 + 0.7 * grow) * (0.6 + 0.4 * h));
        }
      });
      // one fill for the whole cloud (the balls merge), stone dust over smoke
      ctx.fillStyle = TWC.rgba(TWC.mix(TWC.col(th, 'smoke'), TWC.col(th, 'stoneDark'), 0.3), F.puffAlpha * (1 - pk) * (1 - pk)); ctx.fill();
    }
    // the chips: small stone pieces in one path, fading over the last third of their flight
    const n = Math.max(0, Math.round(F.chips)) + 2 * (st - 1), big = 1 + 0.15 * (st - 1);
    P.begin(ctx);
    for (let i = 0; i < n; i++) {
      const h1 = H1(i * 1.37 + sd), h2 = H1(i * 2.11 + sd + 3.3), h3 = H1(i * 3.07 + sd + 7.7), p = at[i % at.length];
      const vx = (h1 * 2 - 1) * F.spread, vy = -F.up * (0.55 + 0.45 * h2);
      const x = gx + mir * p[0] + vx * age, y = gy + p[1] + vy * age + 0.5 * F.fall * age * age;
      const r = F.size * (0.7 + 0.6 * h3) * big, a = h3 * 6 + age * F.spin * (h1 > 0.5 ? 1 : -1);
      const ca = Math.cos(a), sa = Math.sin(a);
      P.moveTo(ctx, x + ca * r, y + sa * r);
      P.lineTo(ctx, x - sa * r * 0.8, y + ca * r * 0.8);
      P.lineTo(ctx, x - ca * r * 0.9, y - sa * r * 0.9);
      P.lineTo(ctx, x + sa * r * 0.6, y - ca * r * 0.6);
      P.close(ctx);
    }
    ctx.globalAlpha *= c01((life - age) / (life / 3));
    TWC.paint(ctx, th, 'stone', { lw: 0.6 });
    ctx.restore();
  }
  // count: the whole seconds left (the last FEEL.count.from) as one big faint numeral in the lane, centred in the half away from the
  // line, popping in with a small overshoot as each second starts and fading a little through it; red from FEEL.count.warn down.
  function drawCountdown(ctx, th, v, m, ky) {
    const F = FEEL.count;
    if (!F.on || m.over || BD.count === 'pop') return;   // THE BOARD, count 'pop': drawCountPop instead
    const left = capOf(m) - shownT(v, m);
    if (!(left > 1e-6) || left > num(F.from, 10)) return;
    const n = Math.ceil(left - 1e-6), into = c01(n - left);
    const pk = c01(into / Math.max(0.05, F.pop)), sc = 1 + F.grow * (1 - TWC.ease.outBack(pk));
    const y = Math.abs(ky - LABEL_Y.them) >= Math.abs(ky - LABEL_Y.you) ? LABEL_Y.them : LABEL_Y.you;
    ctx.save();
    ctx.translate(CX, y); ctx.scale(sc, sc);
    TWC.draw.text(ctx, th, String(n), 0, 0, { size: F.size, weight: 900, colourKey: n <= F.warn ? 'hpLow' : 'white', outline: true, alpha: F.alpha * (1 - 0.45 * into), glow: false, role: 'head' });
    ctx.restore();
  }
  // THE BOARD, count 'pop': each of the last FEEL.count.from whole seconds is one numeral on top of the field (drawn after the fx,
  // the edge glow and the banner, before the result card), at FEEL.fight.size, white with an ink outline, red from FEEL.count.warn
  // down. It pops in over BOARD_COUNT.pop s from BOARD_COUNT.from of its size with the ease's small overshoot, holds, fades from
  // BOARD_COUNT.fade s and is gone at BOARD_COUNT.gone s into its second. It stands at the banner height (BANNER_Y) farther from the
  // line; while a banner is up, at the other one.
  function drawCountPop(ctx, th, v, m, ky) {
    const F = FEEL.count, C = BOARD_COUNT;
    if (!F.on || m.over) return;
    const left = capOf(m) - shownT(v, m);
    if (!(left > 1e-6) || left > num(F.from, 10)) return;
    const n = Math.ceil(left - 1e-6), into = c01(n - left);
    if (into >= C.gone) return;
    const sc = C.from + (1 - C.from) * TWC.ease.outBack(c01(into / C.pop));
    const a = into <= C.fade ? 1 : c01((C.gone - into) / (C.gone - C.fade));
    const b = v.banners.length ? v.banners[v.banners.length - 1] : null;
    const far = Math.abs(ky - BANNER_Y[0]) >= Math.abs(ky - BANNER_Y[1]) ? BANNER_Y[0] : BANNER_Y[1];
    const y = b && v.time - b.t0 < b.life ? (b.y === BANNER_Y[0] ? BANNER_Y[1] : BANNER_Y[0]) : far;
    ctx.save();
    ctx.translate(CX, y); ctx.scale(sc, sc);
    TWC.draw.text(ctx, th, String(n), 0, 0, { size: FEEL.fight.size, weight: 900, colourKey: n <= F.warn ? 'hpLow' : 'white', outline: true, alpha: a, glow: false, role: 'head' });
    ctx.restore();
  }
  // streak: while the line moves fast, short white streaks on both lane edges trail behind it (the way it came), flowing away from it.
  function drawStreaks(ctx, th, v, ky) {
    const F = FEEL.streak, k = v.streakK;
    if (!F.on || !(k > 0.01) || !v.lineDir) return;
    const P = TWC.path, back = v.lineDir > 0 ? 1 : -1, n = Math.max(1, Math.round(num(F.n, 4)));
    ctx.save();
    ctx.lineCap = 'round';
    P.begin(ctx);
    for (let i = 0; i < n; i++) {
      const u = (i / n + v.streakPh) % 1, y0 = ky + back * (8 + u * F.reach), len = F.len * (1 - u) * k, dx = (i % 2) * 7;
      if (len < 1) continue;
      P.seg(ctx, LANE_X0 + 5 + dx, y0, LANE_X0 + 5 + dx, y0 + back * len);
      P.seg(ctx, LANE_X1 - 5 - dx, y0, LANE_X1 - 5 - dx, y0 + back * len);
    }
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.35 * k); ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = TWC.rgba(TWC.col(th, 'white'), F.alpha * k); ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  }
  // edge: a glow down both screen edges of the field (three stacked strips, densest at the edge; no blur), pulsing: your colour while
  // you raid, the Rival's while you are raided, a slower red pulse while your gate is low.
  function drawEdges(ctx, th, v, bottom) {
    const F = FEEL.edge;
    if (!F.on) return;
    for (let i = 0; i < 3; i++) {
      const k = v.edgeK[i];
      if (!(k > 0.01)) continue;
      const low = i === 2, a = k * (low ? F.lowAlpha : F.alpha) * (0.6 + 0.4 * Math.sin(v.time * (low ? F.lowRate : F.rate)));
      ctx.save();
      ctx.fillStyle = TWC.rgba(TWC.col(th, EDGE_KEYS[i]), a / 3);
      for (let j = 1; j <= 3; j++) { const w = F.w * j / 3; ctx.fillRect(0, 0, w, bottom); ctx.fillRect(W - w, 0, w, bottom); }
      ctx.restore();
    }
  }
  // late: double damage's red flash over the field, fading fast (FEEL.late.flash s).
  function drawLateFlash(ctx, th, v, bottom) {
    const F = FEEL.late;
    if (!F.on || v.lateT < -8) return;
    const k = (v.time - v.lateT) / Math.max(0.05, F.flash);
    if (k < 0 || k >= 1) return;
    ctx.save();
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'hpLow'), F.alpha * (1 - k) * (1 - k));
    ctx.fillRect(0, 0, W, bottom);
    ctx.restore();
  }
  // late: the clock's pulse after double damage starts, 0 to 1 (FEEL.late.beats beats over FEEL.late.pulse s, dying away); 0 after.
  function latePulse(v) {
    const F = FEEL.late;
    if (!F.on || v.lateT < -8) return 0;
    const k = (v.time - v.lateT) / Math.max(0.05, F.pulse);
    return k >= 0 && k < 1 ? Math.abs(Math.sin(PI * F.beats * k)) * (1 - k) : 0;
  }
  // end: on a win, confetti in your colours falls over the field (tumbling strips, one path per colour); on a loss, grey dust drifts
  // down. Each piece is placed from the time since the end and TWC.hash of its index and the view's seed: nothing random, nothing kept.
  function drawEnd(ctx, th, v, bottom) {
    const F = FEEL.end;
    if (!F.on || v.endT < -8 || !v.endWin) return;
    const age = v.time - v.endT, life = Math.max(0.1, F.life);
    if (age < 0 || age >= life) return;
    const P = TWC.path, H1 = TWC.hash, sd = v.seed * 0.618, fade = c01((life - age) / 0.5);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, bottom); ctx.clip();
    if (v.endWin > 0) {
      const n = Math.max(0, Math.round(num(F.confetti, 40)));
      for (let c = 0; c < CONFETTI_KEYS.length; c++) {
        P.begin(ctx);
        for (let i = c; i < n; i += CONFETTI_KEYS.length) {
          const h1 = H1(i * 1.37 + sd), h2 = H1(i * 2.11 + sd + 3.3), h3 = H1(i * 3.07 + sd + 7.7), h4 = H1(i * 5.19 + sd + 1.9);
          const p = age - h4 * 0.35;
          if (p < 0) continue;
          // a quick pop upward out of the top band, then a fall with a sway
          const x = 16 + h1 * (W - 32) + Math.sin(p * (2.5 + 3 * h3) + h2 * 6) * (8 + 10 * h4);
          const y = 30 + h2 * 90 - 70 * TWC.ease.outCubic(c01(p / 0.3)) + Math.max(0, p - 0.3) * F.fall * (0.7 + 0.6 * h3);
          const a = h2 * 6 + p * (3 + 5 * h3), hw = 1 + 3.5 * Math.abs(Math.cos(p * (7 + 6 * h1) + h4 * 5)), hh = 2.6;
          const ca = Math.cos(a), sa = Math.sin(a);
          P.moveTo(ctx, x + ca * hw - sa * hh, y + sa * hw + ca * hh);
          P.lineTo(ctx, x - ca * hw - sa * hh, y - sa * hw + ca * hh);
          P.lineTo(ctx, x - ca * hw + sa * hh, y - sa * hw - ca * hh);
          P.lineTo(ctx, x + ca * hw + sa * hh, y + sa * hw - ca * hh);
          P.close(ctx);
        }
        ctx.fillStyle = TWC.rgba(TWC.col(th, CONFETTI_KEYS[c]), 0.95 * fade); ctx.fill();
      }
    } else {
      const n = Math.max(0, Math.round(num(F.dust, 30)));
      P.begin(ctx);
      for (let i = 0; i < n; i++) {
        const h1 = H1(i * 1.37 + sd + 11), h2 = H1(i * 2.11 + sd + 13), h3 = H1(i * 3.07 + sd + 17);
        const x = 12 + h1 * (W - 24) + Math.sin(age * (1 + h3) + h2 * 6) * 6;
        const y = 40 + h2 * 380 + age * F.dustFall * (0.6 + 0.8 * h3);
        P.circle(ctx, x, y, 1.2 + 2.2 * h3);
      }
      ctx.fillStyle = TWC.rgba(TWC.col(th, 'stoneDark'), 0.5 * fade * c01(age / 0.25)); ctx.fill();
    }
    ctx.restore();
  }
  // fly: a card's tile in flight (FEEL.fly; the session makes them): it leaves big and settles smaller on an arc with a little tilt,
  // then a ring pops where it lands.
  function drawCardFly(ctx, th, v, f0) {
    const F = FEEL.fly, age = v.time - f0.t0;
    if (!F.on || age < 0) return;
    const f = calmFly(th, f0);   // THE CALM BATTLE: an end in the Rival's box moves to its gate's top centre
    const P = TWC.path, key = sideKey(f.side);
    ctx.save();
    if (age < f.dur) {
      const k = age / f.dur, e = TWC.ease.outCubic(k), q = TWC.lob(f.x0, f.y0, f.x1, f.y1, e, f.arc);
      const sc = k < 0.18 ? F.from * (0.7 + 0.3 * TWC.ease.outBack(k / 0.18)) : lerp(F.from, F.to, (k - 0.18) / 0.82);
      ctx.translate(q.x, q.y - q.z); ctx.rotate(F.tilt * Math.sin(PI * k) * (f.side === 0 ? -1 : 1)); ctx.scale(sc, sc);
      TWC.shape.rrect(ctx, th, -F.w / 2, -F.h / 2, F.w, F.h, 5, 'panel', { stroke: 'ink', lw: 0.8 });
      TWC.shape.rrect(ctx, th, -F.w / 2 + 2, F.h / 2 - 6, F.w - 4, 4, 2, key, { lw: 0.5 });
      cardIcon(ctx, f.card, 0, -2, F.w * 0.8, th, key, f.big);
    } else {
      const k = c01((age - f.dur) / Math.max(0.05, f.pop));
      P.begin(ctx); P.circle(ctx, f.x1, f.y1, 8 + F.ring * TWC.ease.outCubic(k));
      ctx.strokeStyle = TWC.rgba(TWC.col(th, key), 1 - k); ctx.lineWidth = 5 * (1 - k) + 1; ctx.stroke();
    }
    ctx.restore();
  }
  // The pins holding now: [{ side, frac (of the pin left, 1 to 0), long }] (the rules' pinned, public as publicView's
  // pin; the ring empties over the length read when that pin started, so a 3.5 s pin runs down slower than a 1.5 s one
  // and its clamp is drawn bigger; pure).
  function pinsNow(v, m) {
    const out = [];
    if (m.over || !Array.isArray(m.pinned)) return out;
    const now = shownT(v, m);
    for (const s of [0, 1]) {
      const left = num(m.pinned[s], 0) - now, len = Math.max(0.1, num(v.pinLen[s], pinDur(m)));
      if (left > 1e-6) out.push({ side: s, frac: c01(left / len), long: len >= pinDur(m) - 1e-6 });
    }
    return out;
  }

  // The three bands: their zone warm, neutral plain, yours cool; hard edges; the zone with the line in it glows.
  function drawZones(ctx, th, v, m) {
    const P = TWC.path, t = v.time, pulse = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.save();
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'foeLight'), 0.6);
    ctx.fillRect(LANE_X0, Y100 - 8, LANE_W, EDGE_THEM - Y100 + 8);
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'youLight'), 0.6);
    ctx.fillRect(LANE_X0, EDGE_YOU, LANE_W, Y0 - EDGE_YOU + 8);
    const glow = (y0, y1, key, a) => {
      ctx.fillStyle = TWC.rgba(TWC.col(th, key), a);
      ctx.fillRect(LANE_X0, y0, LANE_W, y1 - y0);
      P.begin(ctx); P.rrect(ctx, LANE_X0 + 2, y0 + 2, LANE_W - 4, y1 - y0 - 4, 6);
      ctx.strokeStyle = TWC.col(th, key); ctx.lineWidth = 3; ctx.stroke();
    };
    if (m.zone === 1) glow(Y100, EDGE_THEM, 'spark', 0.16 + 0.16 * pulse);
    if (m.zone === 0) glow(EDGE_YOU, Y0, 'hpLow', 0.12 + 0.14 * pulse);
    for (const z of [0, 1]) {
      const k = c01(1 - (t - v.zoneFlash[z]) / 0.45);
      if (k > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + Math.round(k * 45) / 100 + ')';
        if (z === 1) ctx.fillRect(LANE_X0, Y100, LANE_W, EDGE_THEM - Y100); else ctx.fillRect(LANE_X0, EDGE_YOU, LANE_W, Y0 - EDGE_YOU);
      }
    }
    if (calmOf(th)) {
      // THE CALM BATTLE: the two zone edges faint and only the lane's width, so they do not cut through the fight as bars
      ctx.strokeStyle = TWC.rgba(th.c.ink, CALM_EDGE.alpha); ctx.lineWidth = CALM_EDGE.lw; ctx.lineCap = 'butt';
      P.begin(ctx); P.seg(ctx, LANE_X0, EDGE_THEM, LANE_X1, EDGE_THEM); P.seg(ctx, LANE_X0, EDGE_YOU, LANE_X1, EDGE_YOU);
    } else {
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
      P.begin(ctx); P.seg(ctx, LANE_X0 - 6, EDGE_THEM, LANE_X1 + 6, EDGE_THEM); P.seg(ctx, LANE_X0 - 6, EDGE_YOU, LANE_X1 + 6, EDGE_YOU);
    }
    ctx.stroke();
    ctx.restore();
  }
  function drawZoneLabels(ctx, th, v, m) {
    if (!BD.alerts) return;   // THE BOARD, alerts false: no zone label and no alert
    const D = TWC.draw, pulse = 0.5 + 0.5 * Math.sin(v.time * 5), calm = calmOf(th);   // calm: the two alerts only
    if (m.zone === 1) tag2(ctx, th, GUTTER_R + TAG2_DX, LABEL_Y.them, ['Your tower', 'is firing!'], 'gold', pulse);
    else if (!calm) D.pill(ctx, th, GUTTER_R, LABEL_Y.them, 'Their zone', { size: 11, colourKey: 'foe' });
    if (!calm) piecePill(ctx, th, GUTTER_R, LABEL_Y.mid, 'Neutral', { size: 11 });   // a plain pill: th.pieces' 'pill' first
    if (m.zone === 0) tag2(ctx, th, GUTTER_R + TAG2_DX, LABEL_Y.you, ['Your gate', 'under fire!'], 'hpLow', pulse);
    else if (!calm) D.pill(ctx, th, GUTTER_R, LABEL_Y.you, 'Your zone', { size: 11, colourKey: 'you' });
  }
  // A two-line tag (92 x 36) centred on x, y. The zone labels draw it 4 px right of the gutter's centre (TAG2_DX), so
  // even at its pulse it stays clear of the pin's right bolt (x up to 256) and inside the canvas (x up to 358).
  function tag2(ctx, th, x, y, lines, key, pulse) {
    const s = 1 + 0.04 * num(pulse, 0);
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    TWC.shape.rrect(ctx, th, -46, -18, 92, 36, 10, key, { lw: 0.9 });
    TWC.draw.text(ctx, th, lines[0], 0, -7, { size: 11, weight: 900, colourKey: 'white', outline: true, maxW: 82 });
    TWC.draw.text(ctx, th, lines[1], 0, 8, { size: 11, weight: 900, colourKey: 'white', outline: true, maxW: 82 });
    ctx.restore();
  }

  // The line: a band across the lane in the colour of whoever is pushing harder (under the armies). While a pin
  // holds, the band takes the pinner's colour and a row of teeth on its back side shows it cannot come back.
  function drawLineBand(ctx, th, v, m, ky, pins) {
    // THE BOARD, tag 'flags': the solid calm stripe in any style, reaching from flag to flag (BD.flagX)
    const flags = BD.tag === 'flags';
    const key = pins.length === 1 ? sideKey(pins[0].side) : moverKey(m), c = TWC.col(th, key), P = TWC.path, calm = calmOf(th) || flags;
    ctx.save();
    if (!calm) {
      ctx.fillStyle = TWC.rgba(c, pins.length ? 0.45 : 0.3);
      ctx.fillRect(LANE_X0, ky - 5, LANE_W, 10);
    }
    for (const p of pins) {
      const back = p.side === 0 ? 1 : -1, pc = TWC.col(th, sideKey(p.side));
      ctx.fillStyle = TWC.rgba(pc, 0.28);
      ctx.fillRect(LANE_X0, back > 0 ? ky + 5 : ky - 15, LANE_W, 10);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const yb = ky + back * 10;
      P.begin(ctx);
      for (let x = LANE_X0 + 10; x <= LANE_X1 - 10; x += 16) P.poly(ctx, [x - 5, yb + back * 3, x, yb - back * 3, x + 5, yb + back * 3]);
      ctx.strokeStyle = TWC.rgba(th.c.ink, 0.7); ctx.lineWidth = 4.5; ctx.stroke();
      ctx.strokeStyle = pc; ctx.lineWidth = 2.5; ctx.stroke();
    }
    if (calm) {
      // THE CALM BATTLE: one solid stripe in neither side's colour ('panel'), outlined in ink, CALM_LINE.over px past each lane edge
      // so its ends show beside the armies standing on it; no tinted band, no dashed edges (the flag still shows who pushes)
      const h = CALM_LINE.h;
      if (flags) { P.begin(ctx); P.rrect(ctx, BD.flagX[0], ky - h / 2, BD.flagX[1] - BD.flagX[0], h, h / 2); }
      else { P.begin(ctx); P.rrect(ctx, LANE_X0 - CALM_LINE.over, ky - h / 2, LANE_W + 2 * CALM_LINE.over, h, h / 2); }
      ctx.fillStyle = TWC.col(th, 'panel'); ctx.fill();
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -(v.time * 14) % 13;
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.6); ctx.lineWidth = 2;
    P.begin(ctx); P.seg(ctx, LANE_X0, ky - 5, LANE_X1, ky - 5); P.seg(ctx, LANE_X0, ky + 5, LANE_X1, ky + 5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = c; ctx.lineWidth = pins.length ? 4 : 3; ctx.lineCap = 'round';
    P.begin(ctx); P.seg(ctx, LANE_X0 + 2, ky, LANE_X1 - 2, ky); ctx.stroke();
    ctx.restore();
  }
  // The pin's clamp: a bolt at each end of the line in the pinner's colour, with a ring that empties as the pin
  // runs out (over the armies). A long pin (the line left in their zone) has bigger bolts than a short one. Two pins at
  // once: the Rival's bolts sit a little above, yours below.
  function drawPinBolts(ctx, th, ky, pins) {
    if (!pins.length) return;
    const P = TWC.path;
    for (const p of pins) {
      const key = sideKey(p.side), dy = pins.length > 1 ? (p.side === 0 ? 7 : -7) : 0, R = p.long ? PIN_R + 2 : PIN_R - 1;
      for (const bx of PIN_BOLT) {
        const y = ky + dy;
        ctx.save();
        // the jaw across the band
        TWC.shape.rrect(ctx, th, bx - 4, y - R - 4, 8, 2 * R + 8, 3, key + 'Dark', { lw: 0.7 });
        TWC.shape.circle(ctx, th, bx, y, R, 'panel', { stroke: 'ink', lw: 0.9 });
        // the ring: what is left of the pin, clockwise from the top
        if (p.frac > 0.01) {
          P.begin(ctx); P.arc(ctx, bx, y, R - 3.5, -PI / 2, -PI / 2 + TAU * p.frac, false, false);
          ctx.strokeStyle = TWC.col(th, key); ctx.lineWidth = p.long ? 5 : 4; ctx.lineCap = 'butt'; ctx.stroke();
        }
        P.begin(ctx); P.circle(ctx, bx, y, 1.8); ctx.fillStyle = th.c.ink; ctx.fill();
        ctx.restore();
      }
    }
  }
  // The flag post at the lane's left edge (the flag points into the gutter) and the push tag (over the armies).
  // The tag jumps (with a ring in that side's colour) when a Brute or Giant joins the line or a Rally starts. Under it,
  // while a side's Rally runs, a bar in that side's colour empties with "x2" beside it (yours first, then the Rival's).
  function drawLineFlag(ctx, th, v, m, ky) {
    if (BD.tag === 'flags') { drawFlags(ctx, th, v, m, ky); return; }   // THE BOARD, tag 'flags'
    // the post stands 16 px out from the lane so the pin's left bolt (x 104 to 122; a long pin's 102 to 124, outline
    // to 100.6) never touches its outline (x 92 to 100)
    const P = TWC.path, key = moverKey(m), wave = Math.sin(v.time * 5) * 2, px = LANE_X0 - 16;
    P.begin(ctx); P.seg(ctx, px, ky + 6, px, ky - 24); TWC.chunk(ctx, th, 'woodDark', 2);
    P.begin(ctx); P.poly(ctx, [px, ky - 24, px - 14, ky - 20 + wave, px, ky - 15]); TWC.paint(ctx, th, key, { lw: 0.8 });
    P.begin(ctx); P.circle(ctx, px, ky - 25, 2.5); TWC.paint(ctx, th, 'gold', { lw: 0.6 });
    if (calmOf(th)) return;   // THE CALM BATTLE: the post and the flag only (no push tag, no ring round it, no Rally rows)
    const p = Array.isArray(m.push) ? m.push : [0, 0];
    const x = TAG_X, y = clamp(ky, TAG_Y[0], TAG_Y[1]);
    const pk = TWC.ease.pulse(seg(v.time, v.pushT, v.pushT + 0.3)), bk = TWC.ease.pulse(seg(v.time, v.bigT, v.bigT + 0.55));
    const sc = 1 + 0.18 * pk + 0.32 * bk;
    if (bk > 0.01) {
      ctx.save();
      P.begin(ctx); P.circle(ctx, x, y, 22 + 14 * (1 - bk));
      ctx.strokeStyle = TWC.rgba(TWC.col(th, sideKey(v.bigSide)), bk); ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
    TWC.draw.pushTag(ctx, th, x, y, num(p[0], 0), num(p[1], 0), { size: 11 });
    ctx.restore();
    // the Rally bars
    const now = shownT(v, m);
    let row = 0;
    for (const s of [0, 1]) {
      const left = m.over ? 0 : buffLeft(m, s, 'rally', now);
      if (left <= 1e-6) continue;
      const by = y + 17 + row * 13, len = Math.max(left, num(v.buffLen[s].rally, 8));
      TWC.draw.bar(ctx, th, x - 30, by - 4, 46, 8, left / len, sideKey(s));
      TWC.draw.text(ctx, th, 'x' + fmtN(rallyX(m)), x + 27, by, { size: 11, weight: 900, colourKey: 'gold', outline: true });
      row++;
    }
  }
  // THE BOARD, tag 'flags': two flags fly from the line's ends, yours at BD.flagX[0] in 'you', theirs at BD.flagX[1] in 'foe'
  // (BOARD_FLAG: w x h with a swallow tail). Yours hangs down, its top dy px under the line's middle. Theirs hangs down the same way
  // with foeFlag 'down' and stands up with 'up' (boardLive.foeFlag, when 'up' or 'down', in place of BD.foeFlag): the down flag
  // mirrored about the line, its foot dy px over the line's middle, its swallow tail at the top. Each reads "PUSH" and that side's
  // push (match.push), upright, top to bottom, white with an ink outline (BOARD_FLAG.word and num from the root of a down flag;
  // the same numbers mirrored for an up one, at -word.y and -num.y; THE FLAGS' WORDS, F5 and F6). The side pushing harder waves
  // hard (the flag's free end swings BOARD_FLAG.wave px at
  // BOARD_FLAG.rate, and each line of text with the cloth under it) and stands BOARD_FLAG.big times bigger; the other
  // flag, and both on equal pushes, swing BOARD_FLAG.idle. Every flag is drawn at full alpha. The push tag's jump (v.bigT: a Brute, a
  // Giant or guards join, a Rally starts) is made by v.bigSide's flag, with a ring
  // in its colour round the cloth. A running Rally shows a gold bar across the line from its cloth (barDy from the line's middle:
  // above the line for a down flag, below it for an up one) and "x2" beyond the bar (F2 to F4); no fire.
  function drawFlags(ctx, th, v, m, ky) {
    const P = TWC.path, FG = BOARD_FLAG, p = Array.isArray(m.push) ? m.push : [0, 0];
    const push = [num(p[0], 0), num(p[1], 0)], lead = push[0] > push[1] ? 0 : push[1] > push[0] ? 1 : -1;
    const bk = TWC.ease.pulse(seg(v.time, v.bigT, v.bigT + 0.55)), now = shownT(v, m), top = ky + FG.dy;
    const live = boardLive.foeFlag, foeUp = (live === 'up' || live === 'down' ? live : BD.foeFlag) === 'up';
    for (const s of [0, 1]) {
      const x = BD.flagX[s], key = sideKey(s), hw = FG.w / 2, up = s === 1 && foeUp;
      const sc = (lead === s ? FG.big : 1) * (v.bigSide === s ? 1 + FG.jump * bk : 1);
      const wv = lead === s ? FG : FG.idle, wave = Math.sin(v.time * wv.rate + s * 1.3) * wv.wave;
      // the flag's root on the line: its top (down) or its foot (up)
      const root = up ? ky - FG.dy : top;
      if (v.bigSide === s && bk > 0.01) {
        ctx.save();
        P.begin(ctx); P.circle(ctx, x, up ? root - FG.h / 2 : top + FG.h / 2, FG.h / 2 + 4 + 12 * (1 - bk));
        ctx.strokeStyle = TWC.rgba(TWC.col(th, key), bk); ctx.lineWidth = 4; ctx.stroke();
        ctx.restore();
      }
      const left = m.over ? 0 : buffLeft(m, s, 'rally', now);
      ctx.save();
      ctx.translate(x, root); ctx.scale(sc, sc);
      ctx.lineJoin = 'round';
      const tx = { weight: 900, colourKey: 'white', outline: true, glow: false, maxW: FG.w - 4 };
      // THE FLAGS' WORDS (F1): "PUSH" over the side's push, each line moved sideways with the cloth under it (wave x |y| / h)
      if (up) {
        // the cloth standing up: straight along the line, its top swinging by `wave` px, a swallow tail cut into its top; the text
        // upright, the mirror of the hanging one about the line: "PUSH" next to the line (local y -word.y), the number at -num.y
        const yt = -FG.h, yw = -FG.word.y, yn = -FG.num.y;
        P.begin(ctx);
        P.poly(ctx, [-hw, 0, hw, 0, hw + wave, yt, wave, yt + FG.tail, -hw + wave, yt]);
        TWC.paint(ctx, th, key, { lw: 1 });
        TWC.draw.text(ctx, th, 'PUSH', wave * -yw / FG.h, yw, Object.assign({ size: FG.word.size }, tx));
        TWC.draw.text(ctx, th, fmtN(push[s]), wave * -yn / FG.h, yn, Object.assign({ size: FG.num.size }, tx));
      } else {
        // the cloth: straight along the line, its foot swinging by `wave` px, a swallow tail cut into its foot
        P.begin(ctx);
        P.poly(ctx, [-hw, 0, hw, 0, hw + wave, FG.h, wave, FG.h - FG.tail, -hw + wave, FG.h]);
        TWC.paint(ctx, th, key, { lw: 1 });
        TWC.draw.text(ctx, th, 'PUSH', wave * FG.word.y / FG.h, FG.word.y, Object.assign({ size: FG.word.size }, tx));
        TWC.draw.text(ctx, th, fmtN(push[s]), wave * FG.num.y / FG.h, FG.num.y, Object.assign({ size: FG.num.size }, tx));
      }
      ctx.restore();
      // a running Rally: its gold bar across the line from the cloth, barDy px from the line's middle (above the line for a cloth
      // hanging down, below it for one standing up), whatever the flag's scale, and "x2" x2.dy px beyond the bar's middle
      if (left > 1e-6) {
        const far = up ? 1 : -1, by = ky + far * FG.barDy, len = Math.max(left, num(v.buffLen[s].rally, 8));
        TWC.draw.bar(ctx, th, x - FG.barW / 2, by - 4, FG.barW, 8, left / len, 'gold');
        TWC.draw.text(ctx, th, 'x' + fmtN(rallyX(m)), x, by + far * FG.x2.dy, { size: FG.x2.size, weight: 900, colourKey: 'gold', outline: true });
      }
    }
  }
  // THE BOARD, tag 'flags': where a "+N push" pop goes (BOARD_FLAG.pop*). flagSpan(s) -> { x0, x1 }: side s's flag across at its
  // largest (the cloth's half width plus its free end's swing, at scale big x (1 + jump), plus 1 px of outline); a flag never moves
  // across, only up and down with the line, so a pop kept clear of both spans stays clear for its whole rise. popW(str, size) -> the
  // pop's text width with its outline at the pop-in's overshoot (BOARD_FLAG.popOver), each character popEm of its size (popSpace for a
  // space) at the look's font scale (never less than 1). popClear(x, str, size) -> { x, size }: x clamped so the text box sits inside
  // the lane and popGap px clear of both spans; a pop wider than that room is drawn at the size that fits. flagPop makes the pop
  // there and marks it (FLAG_POPS) so the calm battle's gutter column (calmPlace) leaves it where it was made. Only on a 'flags' board.
  const FLAG_POPS = new WeakSet();
  // no fire (.plans/ltw-board-into-game.md, F1): the span is the cloth and its swing only; the Rally bar and "x2" are narrower
  function flagSpan(s) {
    const FG = BOARD_FLAG, half = (FG.w / 2 + FG.wave) * FG.big * (1 + FG.jump) + 1;
    return { x0: BD.flagX[s] - half, x1: BD.flagX[s] + half };
  }
  // GUARDS STOP AT THE MIDDLE (V3, V5): side s's flag as a box at its largest with the line drawn at y ky: flagSpan across; down the
  // cloth's length (h x big x (1 + jump)) plus 1 px of outline from its root, dy px under the line (a down flag), or up to its root dy
  // px over the line (their flag standing up: boardLive.foeFlag when 'up' or 'down', else the board's foeFlag, as drawFlags reads it).
  function flagBox(s, ky) {
    const FG = BOARD_FLAG, sp = flagSpan(s), len = FG.h * FG.big * (1 + FG.jump) + 1, live = boardLive.foeFlag;
    const up = s === 1 && (live === 'up' || live === 'down' ? live : BD.foeFlag) === 'up';
    return { x: sp.x0, y: up ? ky - FG.dy - len : ky + FG.dy - 1, w: sp.x1 - sp.x0, h: len + 1 };
  }
  function popW(str, size) {
    const FG = BOARD_FLAG, th = typeof TWC.look === 'function' ? TWC.look() : null, fs = Math.max(1, num(th && th.fontScale, 1));
    let em = 0;
    for (const ch of String(str)) em += ch === ' ' ? FG.popSpace : FG.popEm;
    return (em * size * fs + Math.max(2, size * 0.24)) * FG.popOver;
  }
  function popClear(x, str, size) {
    const FG = BOARD_FLAG, a = flagSpan(0), b = flagSpan(1);
    const lo = Math.max(LANE_X0, a.x1 + FG.popGap), hi = Math.min(LANE_X1, b.x0 - FG.popGap), room = Math.max(1, hi - lo);
    let sz = size;
    for (let i = 0; i < 4 && popW(str, sz) > room; i++) sz = Math.max(6, sz * room / popW(str, sz) - 0.01);
    const hw = popW(str, sz) / 2;
    return { x: hi - lo >= 2 * hw ? clamp(x, lo + hw, hi - hw) : (lo + hi) / 2, size: sz };
  }
  // GUARDS STOP AT THE MIDDLE (V5): the "Tower up!" pop of a 'row' board (the board's tower row). UP_POP: its size; the margin (px) its
  // whole box keeps from the canvas's edges (the field: y 0 to the dock's top, or the canvas's foot with opts.dock false); beside: px
  // between the tower's half width (BOARD_TOWER.half) and the word; above: px between the tower's head and the word's box; rise: px the
  // pop rises over its life (engine.js fx.draw, 30). The box: popW across (the outline and the pop-in's overshoot included) and
  // upH(size) up and down from its centre. upPopAt(v, b, top, str, dx) -> { x, y }: the first of above the tower (centred on its
  // spot; first since THE GATE STOP, V2), beside it on the side dx, beside it on the other side, whose box (moved inside the canvas: x within margin, y within margin with its rise) meets
  // neither flag's box at its largest (flagBox, popGap px of room) with the line where it is now; when none does, the first of them
  // clear of your flag (side 0's) alone; when none is, above the tower, moved sideways off the flags. On a board without flags the first (above the tower) inside the canvas. PLACED_POPS marks the
  // pop so the calm battle's gutter column (calmPlace) leaves it where it was placed.
  const UP_POP = Object.freeze({ size: 22, margin: 6, beside: 4, above: 6, rise: 30 });
  const PLACED_POPS = new WeakSet();
  function upH(size) {
    const FG = BOARD_FLAG, th = typeof TWC.look === 'function' ? TWC.look() : null, fs = Math.max(1, num(th && th.fontScale, 1));
    return (0.6 * size * fs + Math.max(2, size * 0.24) / 2) * FG.popOver;
  }
  function upBox(x, y, hw, hh) { return { x: x - hw, y: y - UP_POP.rise - hh, w: 2 * hw, h: 2 * hh + UP_POP.rise }; }
  function upPopAt(v, b, top, str, dx) {
    const U = UP_POP, FG = BOARD_FLAG, hw = popW(str, U.size) / 2, hh = upH(U.size);
    const bottom = v.opts && v.opts.dock === false ? H : DOCK.y, ky = yOf(v.lineShown);
    const flags = BD.tag === 'flags' ? [flagBox(0, ky), flagBox(1, ky)] : [];
    const inside = (p) => ({ x: clamp(p.x, U.margin + hw, W - U.margin - hw), y: clamp(p.y, U.margin + U.rise + hh, bottom - U.margin - hh) });
    const meets = (p, list) => {
      const a = upBox(p.x, p.y, hw, hh);
      return (list || flags).some((f) => a.x < f.x + f.w + FG.popGap && f.x - FG.popGap < a.x + a.w && a.y < f.y + f.h + FG.popGap && f.y - FG.popGap < a.y + a.h);
    };
    const side = BOARD_TOWER.half + U.beside + hw, besideY = top + 6, aboveY = top - U.above - hh;
    // THE GATE STOP (V2): above the new tower first (centred on its spot, UP_POP.above px over its head), then beside it as before
    const tries = [{ x: b.x, y: aboveY }, { x: b.x + dx * side, y: besideY }, { x: b.x - dx * side, y: besideY }].map(inside);
    for (const p of tries) if (!meets(p)) return p;
    // none clear of both: the first clear of your flag (side 0's, the one the pop must never cover), their flag allowed
    const yours = flags.slice(0, 1);
    for (const p of tries) if (!meets(p, yours)) return p;
    // none clear: above the tower, moved sideways off whichever flag it meets (then inside the canvas again)
    let p = tries[0];
    for (let pass = 0; pass < 2 && meets(p); pass++) {
      for (const f of flags) {
        const a = upBox(p.x, p.y, hw, hh);
        if (!(a.x < f.x + f.w + FG.popGap && f.x - FG.popGap < a.x + a.w && a.y < f.y + f.h + FG.popGap && f.y - FG.popGap < a.y + a.h)) continue;
        p = inside({ x: f.x + f.w / 2 <= p.x ? f.x + f.w + FG.popGap + hw + 0.5 : f.x - FG.popGap - hw - 0.5, y: p.y });
      }
    }
    return p;
  }
  function flagPop(v, x, y, str, key, o) {
    const at = popClear(x, str, o.size);
    TWC.fx.text(v.fx, at.x, y, str, key, Object.assign({}, o, { size: at.size }));
    const list = v.fx && v.fx.texts;
    if (Array.isArray(list) && list.length) FLAG_POPS.add(list[list.length - 1]);
  }
  // Your gate glows gold while your thumb is on a control (the "sending" echo).
  function drawGateGlow(ctx, th, s, k) {
    const P = TWC.path, y = GATE_OUT[s] + (s === 0 ? -16 : 12);
    ctx.save();
    P.begin(ctx); P.ellipse(ctx, CX, y, 46 + 6 * k, 12 + 2 * k, 0);
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'gold'), 0.22 + 0.18 * k); ctx.fill();
    ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  // Quick march running: the gate's doors pump open and shut and chevrons point out onto the field, in that side's colour.
  function drawMarchGate(ctx, th, v, s) {
    const P = TWC.path, key = sideKey(s), fwd = s === 0 ? -1 : 1, y = GATE_OUT[s] + (s === 0 ? -6 : 4);
    const open = 0.5 + 0.5 * Math.sin(v.time * 12);
    ctx.save();
    for (const sgn of [-1, 1]) {
      const dx = sgn * (9 + 9 * open);
      TWC.shape.rrect(ctx, th, CX + dx - 5, y - 9, 10, 18, 3, 'wood', { lw: 0.7 });
      P.begin(ctx); P.seg(ctx, CX + dx, y - 6, CX + dx, y + 6); TWC.detail(ctx, th, 'woodDark');
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const cy = y + fwd * (16 + i * 9 + 4 * open);
      P.begin(ctx); P.poly(ctx, [CX - 8, cy - fwd * 4, CX, cy + fwd * 2, CX + 8, cy - fwd * 4]);
      ctx.strokeStyle = TWC.rgba(th.c.ink, 0.5); ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = TWC.col(th, key + 'Light'); ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }

  // How a unit record is drawn now: { alpha, sc } from its birth pop (scale), its death fade and shrink and its fade once gone (a
  // charger after its yank), or null once it has faded out. Shared by drawRec and the flame behind a big unit (drawFlames), so the
  // flame follows the unit exactly. Pure.
  function recLook(v, r) {
    const t = v.time;
    let alpha = 1, sc = unitScale(r);
    if (r.dead) { if (t >= r.dieAt) { const f = c01(1 - (t - r.dieAt) / 0.35); if (f <= 0) return null; alpha = f; sc *= 0.6 + 0.4 * f; } }
    if (r.gone) { const f = c01(1 - (t - r.goneAt) / 0.3); if (f <= 0) return null; alpha = f; sc *= 1 + 0.4 * (1 - f); }
    const b = seg(t, r.born, r.born + (r.kind === 'giant' ? 0.45 : 0.25));
    if (b < 1) sc *= 0.55 + 0.45 * TWC.ease.outBack(b);
    return { alpha, sc };
  }
  // One unit record: grunts, Brutes, Giants (much bigger, with a crown) and
  // chargers (a big charger trails purple tongues instead of puffs). Rally: that side's units at the line flash when it
  // starts and stay tinted gold while it runs (not on a 'flags' board: its gold bar and "x2" by the flag say it instead). Quick march: that side's walking units trail speed lines. A big unit's flame is
  // drawn under everything by drawFlames, so nothing here covers it and it covers nothing.
  // Run 2 (THE LOOKS in the header): with looks worn (LK) the ring goes down first, then the figure comes from its side's look through
  // TWC.slotsPacks.draw.unit (the Giant's crown is in its cells), else today's engine call (and crown) in that look's theme.
  // The HP fraction a unit record's bar shows, or undefined for no bar: only once hurt (hpF under 0.999); under the calm battle only
  // on a Brute or a Giant (BIG). Without calm every hurt unit, as before.
  // GUARDS STOP AT THE MIDDLE (2026-12-08, .plans/ltw-guards-halfway.md V1): under the calm battle a LIVING Brute or Giant (not dead,
  // not gone) always has its bar, full or not. THE END ON SCREEN (B1, the same day): a dead or gone one (dying, fading) has none, hurt
  // or not, from the moment the view marks it.
  // THE HURT SOLDIER'S BAR (2026-12-09, .plans/ltw-board-round-2.md, H1): on any board but today's (!BD.isDefault), under the calm
  // battle a living small soldier (a fighter that is not a Brute or a Giant: FIGHTER and not BIG) has its bar once hurt (hpF under
  // 0.999) until it dies; none whole, none dead or gone. Chargers (no bar drawn) and guards (drawGuard): unchanged. Today's board: as
  // above.
  function unitBar(r, calm) {
    if (calm) {
      if (BIG[r.kind]) return !r.dead && !r.gone ? r.hpF : undefined;
      return !BD.isDefault && FIGHTER[r.kind] && !r.dead && !r.gone && r.hpF < 0.999 ? r.hpF : undefined;
    }
    return r.hpF < 0.999 ? r.hpF : undefined;
  }
  function drawRec(ctx, th, v, r, m, LK) {
    const look = recLook(v, r);
    if (!look) return;
    const t = v.time, alpha = look.alpha, sc = look.sc;
    const flash = c01(1 - (t - r.flashAt) / 0.45);
    // round three: the guards' strike flashes the target white for GS_FLASH s (onGuardHit sets gHitAt)
    const struck = t >= r.gHitAt ? c01(1 - (t - r.gHitAt) / GS_FLASH) : 0;
    // THE CALM BATTLE: the hit flash at CALM_HIT of its strength, so a figure keeps its colour; no HP bar on small soldiers and
    // Chargers, and (GUARDS STOP AT THE MIDDLE, 2026-12-08) every living Brute or Giant (BIG) has its bar, full or not (unitBar)
    const calm = calmOf(th);
    const hit = Math.max(t >= r.hitAt ? c01(1 - (t - r.hitAt) / 0.2) : 0, flash, struck) * (calm ? CALM_HIT : 1);
    const ak = (t - r.atk0) / 0.3, attack = ak > 0 && ak < 1 ? ak : 0;
    const sk = sideKey(r.side), hp = unitBar(r, calm);
    const L = LK ? LK.side[r.side === 1 ? 1 : 0] : null, fth = L ? lookTh(L, th) : th, unitFn = L ? packDraw(LK, 'unit') : null;
    if (L) drawLookRing(ctx, th, LK, r.sx, r.sf, (RING_HW[r.kind] || RING_HW.grunt) * sc, r.side, alpha);
    if (r.kind === 'charger') {
      if (r.big) drawFlameTrail(ctx, th, r, sc, alpha, t); else drawTrail(ctx, th, r, alpha);
      if (unitFn && unitFn(ctx, L, 'charger', r.sx, r.sf, { top: r.side === 1, scale: sc, phase: r.phase, hit, alpha, th: uiTh(LK, th) }) === true) return;
      TWC.draw.unit(ctx, fth, 'runner', r.sx, r.sf - BODY.charger * sc, { side: sk, phase: r.phase, scale: sc, alpha, hit });
      return;
    }
    const big = !!BIG[r.kind], kind = big ? 'brute' : 'grunt';
    const y = r.sf - (BODY[r.kind] || 11) * sc;
    const live = m && !r.dead && !r.gone;
    // RALLY ON THE FLAG (2026-12-09, .plans/ltw-board-round-2.md, Y1; no fire since .plans/ltw-board-into-game.md): on a 'flags'
    // board no gold circle (the flag's gold bar and "x2" say it, drawFlags); the flash when Rally starts stays
    if (live && r.atLine && BD.tag !== 'flags' && rallyOn(v, m, r.side)) drawRallyGlow(ctx, th, r, y, sc, alpha, t);
    if (live && !r.atLine && FIGHTER[r.kind] && marchOn(v, m, r.side)) drawSpeedLines(ctx, th, r, y, sc, alpha, t);
    const drew = !!unitFn && unitFn(ctx, L, r.kind, r.sx, r.sf, { top: r.side === 1, scale: sc, phase: r.phase, attack, hit, hp, alpha, th: uiTh(LK, th) }) === true;
    if (!drew) {
      TWC.draw.unit(ctx, fth, kind, r.sx, y, { side: sk, phase: r.phase, hp, hit, attack, scale: sc, alpha });
      if (r.kind === 'giant') drawCrown(ctx, fth, r, y, sc, alpha, attack);
    }
  }
  // Every big unit's purple flame (unit.big: a big Brute, a big Giant, a big charger; both sides, the same purple), in one pass
  // drawn after the zones and before the line and everything standing on the field, so the flame is behind its unit and never
  // covers a unit, an HP bar or the Giant's crown. Each flame wraps its unit's body as drawn now (recLook: the same birth pop,
  // death fade and fade once gone), flickering from v.time and the unit's id only.
  function drawFlames(ctx, th, v) {
    for (const r of v.units.values()) {
      if (!r.big || !FLAME_BODY[r.kind]) continue;
      const look = recLook(v, r);
      if (!look) continue;
      flame(ctx, r.sx, r.sf - (BODY[r.kind] || 11) * look.sc, FLAME_BODY[r.kind] * look.sc, v.time, th, look.alpha, r.id);
    }
  }
  // flame(ctx, x, y, size, t, th?, alpha?, seed?): the purple flame of a big unit (also kit.flame, for the dock's big card
  // pictures). x, y: the centre of the body it wraps; size: that body's width in px (a Brute at scale 1 is 30). It spans about
  // 1.8 x size across, its tongues rise to about 1.3 x size above y (embers to 1.5 x) and it closes 0.6 x size below y. t: a clock
  // that advances in step (v.time, s.t); seed: a number per unit (its id) so two flames never flicker together. In the theme's
  // crystal colour (the dock's second fill), the same on both sides: a pale aura, seven tongues in crystal with a darker purple
  // edge (the tallest over the shoulders, a shorter one in the middle, a low lick out of each side), a pale core of the same
  // shape, and three embers drifting up from the tips. The tongues stretch and sway (two sine waves each, out of step); nothing
  // random and nothing written. Every fill goes through TWC.rgba(crystal, ...), and alpha multiplies the whole flame. Pure.
  const FLAME_PEAKS = [[-27, -6], [-22, -27], [-9, -38], [2, -31], [11, -39], [23, -27], [27, -6]];
  const FLAME_VALLEYS = [[-20, 16], [-21, -8], [-14, -20], [-3, -23], [6, -23], [15, -20], [21, -8], [20, 16]];
  function flamePath(P, ctx, t, seed, shrink) {
    const sh = num(shrink, 1), oy = (1 - sh) * 6;
    const V = (i) => [FLAME_VALLEYS[i][0] * sh, FLAME_VALLEYS[i][1] * sh + oy];
    P.begin(ctx);
    let a = V(0);
    P.moveTo(ctx, a[0], a[1]);
    for (let i = 0; i < FLAME_PEAKS.length; i++) {
      const p = FLAME_PEAKS[i], b = V(i + 1);
      const w = 0.6 * Math.sin(t * 7.1 + i * 1.7 + seed * 0.9) + 0.4 * Math.sin(t * 12.3 + i * 2.9 + seed * 1.7);
      const lean = p[0] * 0.04 * Math.sin(t * 2.3 + seed);
      const px = (p[0] + 2.2 * Math.sin(t * 4.3 + i * 1.1 + seed) + lean) * sh, py = p[1] * (1 + 0.13 * w) * sh + oy;
      P.quad(ctx, a[0] + (px - a[0]) * 0.15, (a[1] + py) / 2, px, py);
      P.quad(ctx, b[0] + (px - b[0]) * 0.15, (b[1] + py) / 2, b[0], b[1]);
      a = b;
    }
    const s0 = V(0);
    P.quad(ctx, 0, 26 * sh + oy, s0[0], s0[1]);
    P.close(ctx);
  }
  function flame(ctx, x, y, size, t, th, alpha, seed) {
    if (!ctx) return;
    th = th && th.c ? th : TWC.look();
    const k = Math.max(0.05, num(size, 30)) / 30, a = c01(num(alpha, 1));
    if (a <= 0.01) return;
    const P = TWC.path, c = TWC.col(th, 'crystal'), edge = TWC.mix(c, th.c.ink, 0.45), pale = TWC.mix(c, '#ffffff', 0.6);
    t = num(t, 0); seed = num(seed, 0);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(num(x, 0), num(y, 0)); ctx.scale(k, k);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // the aura
    P.begin(ctx); P.ellipse(ctx, 0, -8, 31, 33, 0);
    ctx.fillStyle = TWC.rgba(c, 0.2 + 0.05 * Math.sin(t * 3.1 + seed)); ctx.fill();
    // the tongues, then the core
    flamePath(P, ctx, t, seed, 1);
    ctx.fillStyle = TWC.rgba(c, 0.92); ctx.fill();
    ctx.strokeStyle = TWC.rgba(edge, 0.9); ctx.lineWidth = 2; ctx.stroke();
    flamePath(P, ctx, t + 0.37, seed + 5, 0.62);
    ctx.fillStyle = TWC.rgba(pale, 0.9); ctx.fill();
    // three embers drifting up from the tips and fading
    for (let j = 0; j < 3; j++) {
      const u = t * 0.8 + j / 3 + seed * 0.37, ph = u - Math.floor(u);
      const ex = Math.sin(seed * 2.3 + j * 2.1) * 15 + Math.sin(t * 3 + j * 1.7) * 2.5, ey = -30 - ph * 16;
      P.begin(ctx); P.circle(ctx, ex, ey, 0.6 + 2.2 * (1 - ph));
      ctx.fillStyle = TWC.rgba(c, 0.9 * (1 - ph)); ctx.fill();
    }
    ctx.restore();
  }
  // A big charger's trail: three purple tongues streaming behind it (toward its own gate), stretching and swaying (in place of
  // the three puffs a charger trails).
  function drawFlameTrail(ctx, th, r, sc, alpha, t) {
    const P = TWC.path, back = r.side === 0 ? 1 : -1, c = TWC.col(th, 'crystal'), edge = TWC.mix(c, th.c.ink, 0.45);
    const y0 = r.sf - BODY.charger * sc + back * 6 * sc;
    ctx.save();
    ctx.globalAlpha *= c01(alpha);
    ctx.lineJoin = 'round';
    for (const [dx, len, w, ph] of [[-5, 18, 3.5, 0], [0, 27, 5, 1.3], [5, 18, 3.5, 2.6]]) {
      const x0 = r.sx + dx * sc, f = 1 + 0.2 * Math.sin(t * 13 + ph + r.id * 0.7);
      const tipY = y0 + back * len * f * sc, sway = Math.sin(t * 9 + ph + r.id) * 2.5 * sc, hw = w * sc;
      P.begin(ctx);
      P.moveTo(ctx, x0 - hw, y0);
      P.quad(ctx, x0 - hw * 0.6, (y0 + tipY) / 2, x0 + sway, tipY);
      P.quad(ctx, x0 + hw * 0.6, (y0 + tipY) / 2, x0 + hw, y0);
      P.close(ctx);
      ctx.fillStyle = TWC.rgba(c, 0.8); ctx.fill();
      ctx.strokeStyle = TWC.rgba(edge, 0.85); ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();
  }
  // Rally's tint: a gold glow behind the unit, breathing.
  function drawRallyGlow(ctx, th, r, y, sc, alpha, t) {
    const P = TWC.path, k = 0.5 + 0.5 * Math.sin(t * 6 + r.id);
    ctx.save();
    P.begin(ctx); P.circle(ctx, r.sx, y, (13 + 2 * k) * sc);
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'gold'), (0.35 + 0.15 * k) * alpha); ctx.fill();
    ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), 0.9 * alpha); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
  // Quick march's speed lines: three streaks trailing behind a walking unit (toward its own gate).
  function drawSpeedLines(ctx, th, r, y, sc, alpha, t) {
    const P = TWC.path, back = r.side === 0 ? 1 : -1, run = (t * 60 + r.id * 7) % 8;
    ctx.save();
    ctx.lineCap = 'round';
    P.begin(ctx);
    for (const [dx, len] of [[-7, 9], [0, 14], [7, 9]]) {
      const y0 = y + back * (10 * sc + run * 0.5);
      P.seg(ctx, r.sx + dx * sc, y0, r.sx + dx * sc, y0 + back * len * sc);
    }
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.45 * alpha); ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = TWC.rgba(TWC.col(th, sideKey(r.side) + 'Light'), 0.95 * alpha); ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  }
  // The Giant's crown: three gold points over its horns (it is drawn as the engine's brute at SCALE.giant).
  function drawCrown(ctx, th, r, y, sc, alpha, attack) {
    const P = TWC.path, face = r.side === 1 ? 1 : -1, bob = -Math.abs(Math.sin(r.phase * 5)) * 2.5;
    const lunge = attack > 0 ? face * 5 * Math.sin(PI * attack) : 0;
    crownAt(ctx, th, r.sx, y + lunge, sc, alpha, bob);
  }
  // The crown itself (drawCrown on the field, kit.crown for a page): at x, y (the brute's body centre), scale sc, bob <= 0 its walk.
  function crownAt(ctx, th, x, y, sc, alpha, bob) {
    const P = TWC.path;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y); ctx.scale(sc, sc);
    P.begin(ctx); P.poly(ctx, [-8, bob - 12, -8, bob - 19, -4, bob - 15, 0, bob - 21, 4, bob - 15, 8, bob - 19, 8, bob - 12]);
    TWC.paint(ctx, th, 'gold', { lw: 0.6 });
    ctx.restore();
  }
  // A charger's trail: three fading puffs behind it (toward its own gate).
  function drawTrail(ctx, th, r, alpha) {
    const P = TWC.path, back = r.side === 0 ? 1 : -1, c = TWC.col(th, sideKey(r.side) + 'Light');
    ctx.save();
    for (let i = 1; i <= 3; i++) {
      P.begin(ctx); P.ellipse(ctx, r.sx, r.sf - 8 + back * (6 + i * 7), 6 - i, 4 - i * 0.8, 0);
      ctx.fillStyle = TWC.rgba(c, (0.55 - i * 0.14) * alpha); ctx.fill();
    }
    ctx.restore();
  }
  // The kite shield a guard carries (and the outline an empty post shows), in the guard's own units: 26 wide, from y -2 to 19.
  function kitePath(P, ctx) { P.poly(ctx, [-13, -2, 13, -2, 13, 8, 0, 19, -13, 8]); }
  // A guard post (sheet 7): a small plate on the ground. With its guard standing on it the plate is solid in the side's light
  // colour; empty (no guard on duty there, or he is out at the line) it is a dashed outline with the dashed outline of a shield
  // above it, so the posts can be counted at a glance.
  function drawPost(ctx, th, v, s, f) {
    const P = TWC.path, p = postXY(s, f.key), key = sideKey(s);
    const home = f.on && !f.out && Math.abs(f.sx - p.x) + Math.abs(f.sf - p.y) < 3;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    P.begin(ctx); P.ellipse(ctx, p.x, p.y + 1, 14, 5, 0);
    if (home) {
      ctx.fillStyle = TWC.rgba(TWC.col(th, key + 'Light'), 0.85); ctx.fill();
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = 1.6; ctx.stroke();
    } else {
      if (calmOf(th)) ctx.globalAlpha *= CALM_POST_ALPHA;   // THE CALM BATTLE: an empty post is fainter
      ctx.fillStyle = TWC.rgba(TWC.col(th, key + 'Light'), 0.3); ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = TWC.col(th, key + 'Dark'); ctx.lineWidth = 1.8; ctx.stroke();
      ctx.translate(p.x, p.y - 17);
      P.begin(ctx); kitePath(P, ctx);
      ctx.strokeStyle = TWC.rgba(TWC.col(th, key + 'Dark'), 0.75); ctx.lineWidth = 1.8; ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
  // A guard (sheet 7): reads apart from a grunt at a glance. An iron-armoured body and helmet with a plume in his side's colour,
  // behind a big kite shield in his side's colour with a light cross (a grunt is a round body in the side's colour with a small
  // wooden shield).
  // Run 2 (THE LOOKS in the header): with looks worn (LK) the ring under his feet (the jab moves both), then the figure from his side's
  // look through TWC.slotsPacks.draw.guard (the bob is in its frames), else today's figure in that look's theme.
  function drawGuard(ctx, th, v, s, f, LK) {
    const P = TWC.path, t = v.time, sk = sideKey(s);
    const alpha = c01((t - f.born) / 0.25);
    if (alpha <= 0.01) return;
    const sc = SCALE.guard, bob = Math.abs(Math.sin(f.phase * 8)) * 1.6, face = s === 0 ? -1 : 1;
    // round three's strike: a jab of GS_JAB px toward the target and back over GS_JAB_DUR s (read from the clock set by onGuardHit)
    const jk = (t - f.jabT) / GS_JAB_DUR, jab = f.out && jk > 0 && jk < 1 ? GS_JAB * Math.sin(PI * jk) : 0;
    const x = f.sx + jab * f.jx, y = f.sf - BODY.guard * sc - bob + jab * f.jy;
    if (LK) {
      const L = LK.side[s === 1 ? 1 : 0], fn = packDraw(LK, 'guard'), feet = f.sf + jab * f.jy;
      drawLookRing(ctx, th, LK, x, feet, RING_HW.guard * sc, s, alpha);
      if (fn && fn(ctx, L, x, feet, { top: s === 1, scale: sc, phase: f.phase, alpha }) === true) return;
      guardFigure(ctx, lookTh(L, th), x, y, sc, bob, sk, face, alpha);
      return;
    }
    guardFigure(ctx, th, x, y, sc, bob, sk, face, alpha);
  }
  // The guard's figure (drawGuard on the field, kit.guard for a page): translated to x, y (his body's centre, bob already taken off),
  // at scale sc; bob lowers his shadow by as much; sk his side's palette key; face -1 looking up the field (yours), +1 down.
  function guardFigure(ctx, th, x, y, sc, bob, sk, face, alpha) {
    const P = TWC.path;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    TWC.draw.shadow(ctx, th, 0, 11 + bob, 28);
    P.begin(ctx); P.circle(ctx, -4.5, 8.5, 3.5); P.circle(ctx, 4.5, 8.5, 3.5); TWC.paint(ctx, th, 'ironDark', { lw: 0.7 });
    P.begin(ctx); P.circle(ctx, 0, -1, 9.5); TWC.paint(ctx, th, 'iron');
    P.begin(ctx); P.arc(ctx, 0, -1, 9.5, PI + 0.35, -0.35, false, false); P.close(ctx); TWC.paint(ctx, th, 'ironDark', { lw: 0.8 });
    P.begin(ctx); P.poly(ctx, [-3.5, -10, -1, -19, 3, -18, 3.5, -10]); TWC.paint(ctx, th, sk, { lw: 0.7 });
    P.begin(ctx); P.circle(ctx, -3, face > 0 ? 1.5 : -1, 1.6); P.circle(ctx, 3, face > 0 ? 1.5 : -1, 1.6); ctx.fillStyle = th.c.ink; ctx.fill();
    // the big kite shield across the front, in the side's colour
    P.begin(ctx); kitePath(P, ctx); TWC.paint(ctx, th, sk, { lw: 1 });
    P.begin(ctx); P.seg(ctx, 0, 0, 0, 15); P.seg(ctx, -9, 5, 9, 5);
    ctx.strokeStyle = TWC.col(th, sk + 'Light'); ctx.lineWidth = 3; ctx.stroke();
    TWC.hilite(ctx, th, -8, 2, 2, 1.6);
    ctx.restore();
  }
  // The y of side s's wall centre line now: BAR_BACK px from its War Tower's shown base (towerBase) toward its own gate, clamped so
  // the wall (y - BAR_TOP to y + BAR_FOOT) stays BAR_GATE_GAP px clear of its own gate rect's field-facing edge (GATE_RECT: y 418
  // for yours, so y <= 409.5; y 104 for theirs, so y >= 113). Near the gate the clamp can bring the wall up to, or past, the tower.
  // BARRICADE, THE WALL (2026-12-08, .plans/ltw-board-flags-barricade.md Contract W; the rules' cards.barricade.shove, round four's two
  // tabs): on rules with shove the wall stands at the lane wallLane(m, s) = zones[0] + inset (side 0) or zones[1] - inset (side 1),
  // the edge of its owner's zone, and never moves: barY gives yOf of that lane (no tower, no gate clamp). On rules without shove
  // (wallShove null) barY is as before.
  function wallShove(m) { const C = cardRule(m, 'barricade'); return C.shove && typeof C.shove === 'object' ? C.shove : null; }
  function wallLane(m, s) {
    const R = rulesOf(m), SH = wallShove(m);
    if (!SH || !R || !Array.isArray(R.zones)) return null;
    return s === 0 ? num(R.zones[0], 43) + num(SH.inset, 1) : num(R.zones[1], 57) - num(SH.inset, 1);
  }
  // TWC.slotsView.wallAt(match, side) -> the y of that side's wall centre line on shove rules (yOf(wallLane)), else null
  function wallAt(m, s) { const T = m ? wallLane(m, s === 1 ? 1 : 0) : null; return T === null ? null : yOf(T); }
  function barY(v, s, m) {
    const T = m ? wallLane(m, s) : null;
    if (T !== null) return yOf(T);
    const b = towerBase(v, s);
    if (s === 0) return Math.min(b.y + BAR_BACK, GATE_RECT[0].y - BAR_GATE_GAP - BAR_FOOT);
    return Math.max(b.y - BAR_BACK, GATE_RECT[1].y + GATE_RECT[1].h + BAR_GATE_GAP + BAR_TOP);
  }
  // A Barricade standing now: { y (the wall's centre line, barY: behind its owner's tower; on shove rules at the edge of its owner's
  // zone), left (seconds), frac (of its full length by the rules, barFull: 1 to 0), grow (0 to 1 as it goes up), jolt (a blocked
  // yank) } or null; on shove rules also fixed: true and alpha (0 to 1 over the same 0.3 s as the grow: the wall fades in). Read from
  // the public side.buff (publicView buffs.barricade) at the time drawn now.
  function barNow(v, m, s) {
    if (m.over) return null;
    const left = buffLeft(m, s, 'barricade', shownT(v, m));
    if (left <= 1e-6) return null;
    const B = v.bar[s], hit = c01(1 - (v.time - B.hitT) / 0.3);
    const w = {
      y: barY(v, s, m), left, frac: c01(left / barFull(m, left)),
      grow: B.t0 > -9 ? TWC.ease.outBack(c01((v.time - B.t0) / 0.3)) : 1, jolt: hit > 0 ? Math.sin(hit * 20) * 2.5 * hit : 0,
    };
    if (wallShove(m)) { w.fixed = true; w.alpha = B.t0 > -9 ? c01((v.time - B.t0) / 0.3) : 1; }
    return w;
  }
  // The wall: a row of sharpened timber stakes across the lane (x 126 to 234) with a cross plank and a strip in its owner's
  // colour at the foot (y - 7 to y + 6.5: BAR_TOP, BAR_FOOT), BAR_BACK px behind its owner's War Tower (barY). It is one item of
  // the frame's depth-sorted pass, keyed at its foot, after its owner's tower on side 0 and before it on side 1. On shove rules
  // (w.fixed) it stands at the edge of its owner's zone, keyed at its own foot with no tower clamp, and fades in (w.alpha).
  function drawWall(ctx, th, v, s, w) {
    const P = TWC.path, key = sideKey(s), y = w.y + w.jolt, g = clamp(w.grow, 0, 1.3);
    if (g <= 0.01) return;
    ctx.save();
    if (w.fixed && w.alpha < 1) ctx.globalAlpha *= w.alpha;
    ctx.translate(CX, y + 5); ctx.scale(1, g); ctx.translate(-CX, -(y + 5));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    TWC.shape.rrect(ctx, th, BAR_X[0] - 2, y + 3, BAR_X[1] - BAR_X[0] + 4, 3.5, 1.5, key, { lw: 0.6 });
    P.begin(ctx);
    for (let x = BAR_X[0] + 4; x <= BAR_X[1] - 3; x += 9) P.poly(ctx, [x - 3.5, y + 4, x - 3.5, y - 3, x, y - 7, x + 3.5, y - 3, x + 3.5, y + 4]);
    TWC.paint(ctx, th, 'wood', { lw: 0.6 });
    TWC.shape.rrect(ctx, th, BAR_X[0], y - 1, BAR_X[1] - BAR_X[0], 3.5, 1.5, 'woodDark', { lw: 0.6 });
    ctx.restore();
  }
  // The Barricade's timer: a ring in the right gutter at the wall's height (w.y, so it moves with the wall) that empties over the
  // seconds left, the whole seconds in it.
  function drawBarRing(ctx, th, v, s, w) {
    const P = TWC.path, x = BAR_RING.x, y = w.y, R = BAR_RING.r, key = sideKey(s);
    ctx.save();
    TWC.shape.circle(ctx, th, x, y, R, 'panel', { stroke: 'ink', lw: 0.8 });
    P.begin(ctx); P.arc(ctx, x, y, R + 2.5, -PI / 2, -PI / 2 + TAU * w.frac, false, false);
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.6); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = TWC.col(th, key); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    TWC.draw.text(ctx, th, String(Math.ceil(w.left - 1e-6)), x, y + 0.5, { size: 10, weight: 900, colourKey: key + 'Dark', glow: false });
  }
  // A charger that hit a Barricade: it bounces back toward its own gate with a hop and fades (0.55 s); a big one keeps its flame.
  function drawBounce(ctx, th, v, b) {
    const k = c01((v.time - b.t0) / 0.55), back = b.side === 0 ? 1 : -1, sc = SCALE[b.big ? 'bigcharger' : 'charger'];
    if (k >= 1) return;
    const y = b.f + back * 24 * TWC.ease.outCubic(k) - 9 * Math.sin(PI * k);
    if (b.big) flame(ctx, b.x, y - BODY.charger * sc, FLAME_BODY.charger * sc, v.time, th, 1 - k, b.id);
    ctx.save();
    ctx.translate(b.x, y); ctx.rotate(back * 1.2 * k); ctx.translate(-b.x, -y);
    TWC.draw.unit(ctx, th, 'runner', b.x, y - BODY.charger * sc, { side: sideKey(b.side), phase: b.phase, scale: sc, alpha: 1 - k, hit: 1 - k });
    ctx.restore();
  }
  // The Gate shield on a gate (sheet 7): the plate dropping onto it, then the shield bar on top of the HP bar (SHIELD_BAR), on the
  // HP bar's scale with its number, flashing when a hit is soaked; when the layer reaches 0 the bar splits and falls away.
  function drawShield(ctx, th, v, m, gi) {
    const G = v.gates[gi];
    if (G.broken) return;
    const D = TWC.draw, P = TWC.path, t = v.time, dx = gateShakeX(v, gi), b = SHIELD_BAR[gi], cy = b.y + b.h / 2;
    const val = Math.max(0, num(G.shield, 0)), mx = gateMax(m, gi);
    ctx.save();
    ctx.translate(dx, 0);
    if (val > 1e-6) {
      ctx.save();
      P.begin(ctx); P.rrect(ctx, b.x, b.y, b.w, b.h, b.h / 2);
      ctx.fillStyle = th.c.track; ctx.fill();
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = 2; ctx.stroke();
      const fw = Math.max(b.h - 4, (b.w - 4) * c01(val / mx));
      P.begin(ctx); P.rrect(ctx, b.x + 2, b.y + 2, fw, b.h - 4, (b.h - 4) / 2);
      ctx.fillStyle = TWC.col(th, SHIELD_KEY); ctx.fill();
      if (G.sHit > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.round(G.sHit * 70) / 100 + ')'; ctx.fill(); }
      ctx.restore();
      D.icon(ctx, th, 'shield', b.x + 8, cy, 5.5);
      // V4 (2026-12-08): the shield's number reads as the gate's does, rounded up (gateNum; val is above 0 here, so never 0)
      D.text(ctx, th, String(gateNum(val)), CX, cy + 0.5, { size: 10, weight: 900, colourKey: 'white', outline: true, glow: false });
    }
    // the shatter: two halves of the bar fall apart and fade, a zigzag crack between them
    const ck = (t - G.crackT) / CRACK_LIFE;
    if (ck >= 0 && ck < 1 && val <= 1e-6) {
      ctx.save();
      ctx.globalAlpha *= 1 - ck;
      for (const sgn of [-1, 1]) {
        ctx.save();
        ctx.translate(CX + sgn * 12 * ck, cy + 10 * ck * ck);
        ctx.rotate(sgn * 0.35 * ck);
        TWC.shape.rrect(ctx, th, sgn < 0 ? -b.w / 2 : 0, -b.h / 2, b.w / 2, b.h, 4, SHIELD_KEY, { lw: 0.7 });
        ctx.restore();
      }
      P.begin(ctx); P.poly(ctx, [CX - 2, b.y - 3, CX + 3, cy - 2, CX - 3, cy + 2, CX + 2, b.y + b.h + 3]);
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    // the plate: falls onto the gate (PLATE_DROP s), bounces, then shrinks into the bar and fades (to PLATE_LIFE s)
    const pk = t - G.plateT;
    if (pk >= 0 && pk < PLATE_LIFE) {
      const k1 = c01(pk / PLATE_DROP), k2 = c01((pk - PLATE_DROP) / (PLATE_LIFE - PLATE_DROP));
      // it lands with its point on the shield bar's foot, clear of the HP bar and its number
      const land = b.y + b.h - 24, y = lerp(land - 56, land, k1 * k1) - (k1 >= 1 ? 4 * Math.sin(PI * c01(k2 * 3)) : 0);
      const sc = (1 - 0.55 * TWC.ease.inOutSine(k2)) * 1.25;
      ctx.save();
      ctx.globalAlpha *= 1 - k2 * k2;
      ctx.translate(CX, y); ctx.scale(sc, sc);
      P.begin(ctx); kitePath(P, ctx); TWC.paint(ctx, th, SHIELD_KEY, { lw: 1 });
      P.begin(ctx); P.seg(ctx, 0, 0, 0, 15); P.seg(ctx, -9, 5, 9, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      if (G.plateN > 0) D.text(ctx, th, '+' + fmtN(G.plateN), CX, y + 6 * sc, { size: 11, weight: 900, colourKey: 'white', outline: true, alpha: 1 - k2 * k2, glow: false });
    }
    ctx.restore();
  }
  // A War Tower on wheels: aim and recoil; a size bigger and a stage up per Tower upgrade level (it pops as it grows),
  // with small gold level pips beside it once upgraded: one pip per level (T.shown, 1 to 4 at most), no words. The first
  // pip's inner edge sits just clear of the body (right of yours, left of theirs) and the row grows away from the tower.
  // Run 2 (THE LOOKS in the header): with looks worn (LK) the tower from its side's look through TWC.slotsPacks.draw.tower, else
  // today's engine call in that look's theme; the pips are the same either way.
  function drawTowerItem(ctx, th, v, s, LK) {
    if (rowOn()) { drawTowerRow(ctx, th, v, s, LK); return; }
    const T = v.tw[s], b = towerBase(v, s), o = towerOpts(v, s);
    const pop = T.popT > -9 ? c01((v.time - T.popT) / 0.6) : 1;
    const L = LK ? LK.side[s === 1 ? 1 : 0] : null, fn = L ? packDraw(LK, 'tower') : null;
    const drew = !!fn && fn(ctx, L, b.x, b.y, { top: s === 1, scale: o.scale, recoil: T.rec, pop: pop < 1 ? pop : 0, stage: o.stage, th: uiTh(LK, th) }) === true;
    if (!drew) TWC.draw.tower(ctx, L ? lookTh(L, th) : th, 'cannon', b.x, b.y, Object.assign(o, { recoil: T.rec, phase: v.time + s * 0.7, pop: pop < 1 ? pop : 0 }));
    const n = clamp(Math.round(T.shown), 0, 4);   // one gold pip per level; nothing at level 0
    if (n > 0) {
      const P = TWC.path, dir = s === 0 ? 1 : -1;
      const tx = b.x + dir * 20 * o.scale / TS, ty = b.y - 34 * o.scale;
      for (let i = 0; i < n; i++) {
        P.begin(ctx); P.circle(ctx, tx + dir * (TIP_R + i * TIP_STEP), ty, TIP_R);
        TWC.paint(ctx, th, 'gold', { lw: 1 });
      }
    }
  }
  // THE BOARD, towers 'row': the standing towers left to right, each drawn as drawTowerItem does at level 0 (the first stage, its
  // own aim, kick and pop, no pips). The empty spots are not drawn here: their markers are an item of their own (drawTowerMarkers).
  function drawTowerRow(ctx, th, v, s, LK) {
    const R = rowT(v, s), n = rowCount(v, s);
    const L = LK ? LK.side[s === 1 ? 1 : 0] : null, fn = L ? packDraw(LK, 'tower') : null;
    const order = [0, 1, 2].sort((a, b) => BD.spots[a] - BD.spots[b]);
    for (const k of order) {
      if (k >= n) continue;
      const b = spotBase(v, s, k);
      const o = spotOpts(v, s, k), pop = R.popT[k] > -9 ? c01((v.time - R.popT[k]) / 0.6) : 1;
      const drew = !!fn && fn(ctx, L, b.x, b.y, { top: s === 1, scale: o.scale, recoil: R.rec[k], pop: pop < 1 ? pop : 0, stage: o.stage, th: uiTh(LK, th) }) === true;
      if (!drew) TWC.draw.tower(ctx, L ? lookTh(L, th) : th, 'cannon', b.x, b.y, Object.assign(o, { recoil: R.rec[k], phase: v.time + s * 0.7 + k * 0.3, pop: pop < 1 ? pop : 0 }));
    }
  }
  // THE BOARD, towers 'row': side s's spots left to right, each at its ground (spotGround, so it rolls with the row): an empty spot
  // its marker; a standing tower (TOWERS ON THEIR CIRCLES, C2) its solid plate (drawTowerPlate). One ground item of the depth sort,
  // keyed at the row's ground - 0.5, so the markers and plates lie on the ground under every figure (groundFirst).
  function drawTowerMarkers(ctx, th, v, s) {
    const n = rowCount(v, s), order = [0, 1, 2].sort((a, b) => BD.spots[a] - BD.spots[b]);
    for (const k of order) {
      const g = spotGround(v, s, k);
      if (k < n) drawTowerPlate(ctx, th, s, g.x, g.y);
      else drawTowerMarker(ctx, th, s, g.x, g.y);
    }
  }
  // TOWERS ON THEIR CIRCLES (C2): the plate under a standing tower: the marker's ellipse (BOARD_TOWER.rx x ry at its ground + 1)
  // filled in the side's light colour at 0.85 with an ink edge 1.6 wide, as drawPost draws a post with its guard at home.
  function drawTowerPlate(ctx, th, s, x, y) {
    const P = TWC.path, key = sideKey(s), TW = BOARD_TOWER;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    P.begin(ctx); P.ellipse(ctx, x, y + 1, TW.rx, TW.ry, 0);
    ctx.fillStyle = TWC.rgba(TWC.col(th, key + 'Light'), 0.85); ctx.fill();
    ctx.strokeStyle = th.c.ink; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  // An empty spot: a dashed plate at the spot's ground (where it rolls), in the side's dark colour at the calm battle's empty-post
  // alpha (CALM_POST_ALPHA), as drawPost draws an empty post's plate.
  function drawTowerMarker(ctx, th, s, x, y) {
    const P = TWC.path, key = sideKey(s), TW = BOARD_TOWER;
    ctx.save();
    ctx.globalAlpha *= CALM_POST_ALPHA;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    P.begin(ctx); P.ellipse(ctx, x, y + 1, TW.rx, TW.ry, 0);
    ctx.fillStyle = TWC.rgba(TWC.col(th, key + 'Light'), 0.3); ctx.fill();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = TWC.col(th, key + 'Dark'); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // BOMBARD (2026-12-09, V2; BOMBARD_BAR above): where side s's gold bar and "x2" go as the towers stand now, or null when the box has
  // no room (it is then not drawn at all). Pure: reads the view's towers, the board in force and the geometry of the gate. The box is
  // `clear` px from every picture and plate of that side's towers, on the side of them toward its own gate (below yours, above the
  // Rival's), and `clear` px from that side's gate picture; the bar is nearer the towers and "x2" beyond it, as the Rally bar's.
  // Returns { x, bar { x, y, w, h }, tx, ty (the text's middle), box { x0, y0, x1, y1 } }.
  function bombardGeom(v, m, s) {
    if (!v || !v.tw || !v.tw[s]) return null;
    const B = BOMBARD_BAR, FG = BOARD_FLAG, T = v.tw[s], dir = s === 0 ? 1 : -1;
    let top = Infinity, bot = -Infinity, cx = CX;
    const pic = (x, y, sc, stage, pop) => {
      const sp = pop < 1 ? Math.sin(PI * pop) : 0, yk = 1 + 0.28 * sp;     // the engine's pop: the picture grows about its base
      top = Math.min(top, y - (B.towerTall[stage] + B.headRoom) * sc * yk);
      bot = Math.max(bot, y + B.wheel * sc * yk);
    };
    if (rowOn()) {
      const R = rowT(v, s), n = rowCount(v, s), TW = BOARD_TOWER;
      let xa = Infinity, xb = -Infinity;
      for (let k = 0; k < n; k++) {
        const g = spotGround(v, s, k), b = spotBase(v, s, k);
        pic(b.x, b.y, towerScale(0), 1, R.popT[k] > -9 ? c01((v.time - R.popT[k]) / 0.6) : 1);
        top = Math.min(top, g.y + 1 - TW.ry - 0.8); bot = Math.max(bot, g.y + 1 + TW.ry + 0.8);   // the plate under it and its ink edge
        xa = Math.min(xa, b.x); xb = Math.max(xb, b.x);
      }
      if (!(xa <= xb)) return null;
      cx = (xa + xb) / 2;
    } else {
      const b = towerBase(v, s), st = clamp(Math.round(1 + clamp(T.shown, 0, 2)), 1, 3);
      pic(b.x, b.y, towerScale(T.shown), st, T.popT > -9 ? c01((v.time - T.popT) / 0.6) : 1);
      cx = b.x;
    }
    const near = s === 0 ? bot + B.clear : top - B.clear;
    const bc = near + dir * B.h / 2, tc = bc + dir * FG.x2.dy, far = tc + dir * B.text.half;
    const gate = s === 0 ? Math.min(GATE[0].y + B.gate.top, SHIELD_BAR[0].y) : GATE[1].y + B.gate.bottom;
    if (s === 0 ? far > gate - B.clear : far < gate + B.clear) return null;
    const hw = FG.barW / 2;
    return { x: cx, bar: { x: cx - hw, y: bc - B.h / 2, w: FG.barW, h: B.h }, tx: cx, ty: tc, box: { x0: cx - hw, y0: Math.min(near, far), x1: cx + hw, y1: Math.max(near, far) } };
  }
  // BOMBARD (2026-12-09, V2): the gold bar (running down over the card's time) and "x2" behind that side's towers, only while that side's
  // Bombard runs and only where bombardGeom finds room; nowhere else, ever.
  function drawBombard(ctx, th, v, m) {
    if (m.over) return;
    const now = shownT(v, m), FG = BOARD_FLAG;
    for (const s of [0, 1]) {
      const left = buffLeft(m, s, 'bombard', now);
      if (left <= 1e-6) continue;
      const g = bombardGeom(v, m, s);
      if (!g) continue;
      const len = Math.max(left, num(v.buffLen[s].bombard, 6)), frac = left / len;
      TWC.draw.bar(ctx, th, g.bar.x, g.bar.y, g.bar.w, g.bar.h, frac, 'gold');
      const xs = FG.x2.size;
      TWC.draw.text(ctx, th, 'x' + fmtN(num(cardRule(m, 'bombard').mult, 2)), g.tx, g.ty, { size: xs, weight: 900, colourKey: 'gold', outline: true });
    }
  }
  // TWC.slotsView.bombardBox(view, match, side) -> the box bombardGeom gives now (a copy), or null where there is no room
  function bombardBox(view, match, side) {
    if (!view || !match || !Array.isArray(match.sides)) return null;
    const prev = useBoard(view.board);
    try { const g = bombardGeom(view, match, side === 1 ? 1 : 0); return g ? JSON.parse(JSON.stringify(g)) : null; } finally { useBoard(prev); }
  }
  // Run 2 (THE LOOKS in the header): with looks worn (LK) a dart comes from its side's look through TWC.slotsPacks.draw.dart (tip
  // leading, at the dart's size), else today's engine shot in that look's theme; balls and sparks stay as they were.
  function drawProj(ctx, th, v, LK) {
    const D = TWC.draw, P = TWC.path, t = v.time;
    for (const p of v.proj) {
      if (t < p.t0) continue;   // an extra dart waiting for its launch (onDart) is not drawn yet
      const k = c01((t - p.t0) / p.dur);
      if (p.kind === 'dart') {
        // scaled about its tip: by the hit against the rules' base dart, an extra dart smaller (EXTRA_SCALE)
        const x = lerp(p.x0, p.tx, k), y = lerp(p.y0, p.ty, k), big = num(p.big, 1);
        const L = LK ? LK.side[p.side === 1 ? 1 : 0] : null, fn = L ? packDraw(LK, 'dart') : null;
        if (fn) {
          const ang = x === p.x0 && y === p.y0 ? Math.atan2(p.ty - p.y0, p.tx - p.x0) : Math.atan2(y - p.y0, x - p.x0);
          if (fn(ctx, L, x, y, ang, big) === true) continue;
        }
        ctx.save();
        if (Math.abs(big - 1) > 0.001) { ctx.translate(x, y); ctx.scale(big, big); ctx.translate(-x, -y); }
        D.shot(ctx, L ? lookTh(L, th) : th, 'bolt', { x, y, x0: p.x0, y0: p.y0, side: sideKey(p.side) });
        ctx.restore();
      } else if (p.kind === 'ball') {
        const q = TWC.lob(p.x0, p.y0, p.tx, p.ty, k, p.h), r = (4 + num(p.depth, 0) * 0.1 + (p.late ? 1.5 : 0)) * num(p.big, 1);
        ctx.save();
        P.begin(ctx); P.circle(ctx, q.x, q.y - q.z, r + 4);
        ctx.fillStyle = TWC.rgba(TWC.col(th, p.late ? 'hpLow' : 'copper'), 0.4); ctx.fill();
        ctx.fillStyle = th.c.shade;
        P.begin(ctx); P.ellipse(ctx, q.x, q.y, r, r * 0.4, 0); ctx.fill();
        P.begin(ctx); P.circle(ctx, q.x, q.y - q.z, r); TWC.paint(ctx, th, 'ironDark', { lw: 0.8 });
        TWC.hilite(ctx, th, q.x - r * 0.35, q.y - q.z - r * 0.35, r * 0.3, r * 0.2);
        ctx.restore();
      } else if (p.kind === 'spark') {
        // one bolt to each unit hit; round two's big Spark (p.big true): a wide glow under two bolts each, so it reads thicker
        const kk = c01((1 - k) * 1.4);
        p.pts.forEach((pt, n) => {
          if (p.big === true) {
            ctx.save();
            ctx.lineCap = 'round';
            P.begin(ctx); P.seg(ctx, p.x0, p.y0, pt.x, pt.y);
            ctx.strokeStyle = TWC.rgba(TWC.col(th, 'spark'), 0.35 * kk); ctx.lineWidth = 16; ctx.stroke();
            ctx.restore();
            D.shot(ctx, th, 'spark', { points: [{ x: p.x0 + 3, y: p.y0 }, { x: pt.x + 3, y: pt.y }], t, seed: (p.seed + n * 31 + 7) % 997, k: kk });
          }
          D.shot(ctx, th, 'spark', { points: [{ x: p.x0, y: p.y0 }, { x: pt.x, y: pt.y }], t, seed: (p.seed + n * 31) % 997, k: kk });
        });
      }
    }
  }
  // Buff timers beside each gate (right of the wall): one small icon per running Rally / Quick march / Bombard of that side, with
  // a ring that empties over the buff's length and the whole seconds left under it (publicView's buffs).
  function drawBuffTimers(ctx, th, v, m) {
    if (m.over) return;
    const now = shownT(v, m), P = TWC.path;
    for (const s of [0, 1]) {
      let i = 0;
      for (const k of ['rally', 'march', 'bombard']) {   // BOMBARD (2026-12-09): after Rally and Quick march, in the next free slot of the row
        const left = buffLeft(m, s, k, now);
        if (left <= 1e-6) continue;
        const len = Math.max(left, num(v.buffLen[s][k], 1)), x = BUFF_ICON[s].x + i * 27, y = BUFF_ICON[s].y;
        const pop = TWC.ease.pulse(seg(v.time, v.buffT[s][k], v.buffT[s][k] + 0.4));
        ctx.save();
        ctx.translate(x, y); ctx.scale(1 + 0.3 * pop, 1 + 0.3 * pop); ctx.translate(-x, -y);
        TWC.shape.circle(ctx, th, x, y, BUFF_R, 'panel', { stroke: 'ink', lw: 0.8 });
        cardIcon(ctx, k, x, y, 15, th, sideKey(s));
        P.begin(ctx); P.arc(ctx, x, y, BUFF_R + 2.5, -PI / 2, -PI / 2 + TAU * c01(left / len), false, false);
        ctx.strokeStyle = TWC.rgba(th.c.ink, 0.6); ctx.lineWidth = 5.5; ctx.lineCap = 'round'; ctx.stroke();
        ctx.strokeStyle = TWC.col(th, k === 'rally' || k === 'bombard' ? 'gold' : sideKey(s)); ctx.lineWidth = 3.5; ctx.stroke();
        ctx.restore();
        if (!calmOf(th)) TWC.draw.text(ctx, th, String(Math.ceil(left - 1e-6)), x, y + BUFF_R + 9, { size: 10, weight: 900, colourKey: 'white', outline: true });   // calm: no number
        i++;
      }
    }
  }
  // Overclock's clock badges: each flies on an arc from its gate to its dock (you) or the Rival readout, then pops
  // there with a ring. Drawn over the dock when the session asks (it passes flies: false to draw and calls this after
  // the dock).
  function drawFlies(ctx, th, v) {
    if (!v || !v.flies || !v.flies.length) return;
    const P = TWC.path;
    for (const f0 of v.flies) {
      if (f0.card) { drawCardFly(ctx, th, v, f0); continue; }   // run 1 (FEEL.fly): a played card's tile
      const age = v.time - f0.t0;
      if (age < 0) continue;
      const f = calmFly(th, f0);   // THE CALM BATTLE: an end in the Rival's box moves to its gate's top centre
      ctx.save();
      if (age < FLY_DUR) {
        const q = TWC.lob(f.x0, f.y0, f.x1, f.y1, TWC.ease.inOutSine(age / FLY_DUR), 60);
        const x = q.x, y = q.y - q.z, spin = age * 9;
        TWC.shape.circle(ctx, th, x, y, 12, 'gold', { lw: 0.8 });
        TWC.draw.icon(ctx, th, 'clock', x, y, 8);
        P.begin(ctx); P.arc(ctx, x, y, 15, spin, spin + 2, false, false);
        ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
      } else {
        const k = c01((age - FLY_DUR) / FLY_POP);
        P.begin(ctx); P.circle(ctx, f.x1, f.y1, 10 + 26 * TWC.ease.outCubic(k));
        ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), 1 - k); ctx.lineWidth = 5 * (1 - k) + 1; ctx.stroke();
        ctx.globalAlpha *= 1 - k;
        TWC.draw.icon(ctx, th, 'clock', f.x1, f.y1, 9 * (1 + 0.4 * k));
      }
      ctx.restore();
    }
  }
  function drawHud(ctx, th, m, O, v) {
    const D = TWC.draw, calm = calmOf(th);   // THE CALM BATTLE: no "Rival" pill, no Rival name, no "You" pill
    if (!calm) D.pill(ctx, th, RIVAL_TAG.x, RIVAL_TAG.y, 'Rival', { size: 12, colourKey: 'foe' });
    // opts.rivalName (a hosted session's TWC.host.name) stands in for the style's name
    const nm = calm ? '' : typeof O.rivalName === 'string' && O.rivalName ? O.rivalName : styleName(O.rival);
    if (nm) D.text(ctx, th, nm, RIVAL_NAME.x, RIVAL_TAG.y + 0.5, { size: 12, weight: 900, colourKey: 'white', outline: true, align: 'left', maxW: RIVAL_NAME.w });
    // run 1 (FEEL.late): after double damage starts the clock and its "Damage x2" pill pulse; with no pulse, drawn as before
    const lp = v ? latePulse(v) : 0, grow = 1 + FEEL.late.scale * lp;
    const pulsed = (x, y, fn) => {
      if (!(lp > 0)) { fn(); return; }
      ctx.save(); ctx.translate(x, y); ctx.scale(grow, grow); ctx.translate(-x, -y); fn(); ctx.restore();
    };
    pulsed(CLOCK.x + CLOCK.w / 2, CLOCK.y + CLOCK.h / 2, () => piecePill(ctx, th, CLOCK.x + CLOCK.w / 2, CLOCK.y + CLOCK.h / 2, fmtClock(Math.min(num(m.t, 0), capOf(m))), { size: 14, icon: 'clock', minW: CLOCK.w }));
    // calm: "Damage x2" goes once the match is over (the clock stays). NO TIME LIMIT (2026-12-08): "Damage x" + the live multiplier,
    // never wider than LATE_PILL.maxW (latePillSize)
    if (m.late && !(calm && m.over)) {
      const str = 'Damage x' + fmtN(lateX(m)), size = latePillSize(ctx, th, str);
      pulsed(LATE_TAG.x, LATE_TAG.y, () => D.pill(ctx, th, LATE_TAG.x, LATE_TAG.y, str, { size, colourKey: 'hpLow' }));
    }
    if (O.you !== false && !calm) D.pill(ctx, th, YOU_TAG.x, YOU_TAG.y, 'You', { size: 12, colourKey: 'you' });
  }
  function drawBanner(ctx, th, v) {
    const b = v.banners.length ? v.banners[v.banners.length - 1] : null;
    if (!b) return;
    TWC.draw.banner(ctx, th, b.text, null, (v.time - b.t0) / b.life, { colourKey: b.key, y: b.y, size: b.size });
  }
  // A pill's label shortened (with "...") until the pill, drawn at that size, is no wider than maxW (draw.pill's own font and
  // padding).
  // The "Damage x<n>" pill's type size (NO TIME LIMIT, 2026-12-08): LATE_PILL.size if the pill (draw.pill's font, weight 800, and
  // padding) is no wider than LATE_PILL.maxW, else 0.5 smaller at a time down to LATE_PILL.min. Measured on the view's own measuring
  // canvas where there is one, else on ctx inside save and restore.
  function latePillSize(ctx, th, str) {
    const mc = measureCtx(), c = mc || ctx;
    if (!c || typeof c.measureText !== 'function') return LATE_PILL.size;
    if (!mc) ctx.save();
    let size = LATE_PILL.size;
    for (; size > LATE_PILL.min; size -= 0.5) {
      TWC.font(c, size, 800, th);
      if (c.measureText(str).width + Math.round(size + 12) * 0.42 * 2 <= LATE_PILL.maxW) break;
    }
    if (!mc) ctx.restore();
    return size;
  }
  function fitPill(ctx, th, str, size, maxW) {
    TWC.font(ctx, size, 800, th);
    const pad = Math.round(size + 12) * 0.42 * 2;
    if (ctx.measureText(str).width + pad <= maxW) return str;
    let cut = str;
    while (cut.length > 1 && ctx.measureText(cut + '...').width + pad > maxW) cut = cut.slice(0, -1);
    return cut.trimEnd() + '...';
  }
  // The driven mode's note (driver.note(), read in step and kept in s.host.note): one gold pill centred under the clock pill,
  // over the top of the Rival's gate and no wider than the gate (NOTE_PILL), so it clears the Rival readout and the HUD. THE CALM
  // BATTLE: under calm the pill is drawn at CALM_NOTE_Y, under the Rival gate's lifted bar; without calm exactly as before.
  function drawNote(ctx, th, text) {
    if (typeof text !== 'string' || !text) return;
    TWC.draw.pill(ctx, th, CX, calmOf(th) ? CALM_NOTE_Y : NOTE_PILL.y, fitPill(ctx, th, text, NOTE_PILL.size, NOTE_PILL.maxW), { size: NOTE_PILL.size, colourKey: 'gold' });
  }

  /* ------------------------------------------------------------------ the picker (chips) and the result card */
  // The chip block: group labels and chips; sel = the selected style id (or null).
  function drawChips(ctx, th, lay, sel) {
    const D = TWC.draw;
    for (const l of lay.labels) D.text(ctx, th, l.text, CHIP.x0 + 2, l.y, { size: 11, weight: 900, colourKey: 'ink', align: 'left', alpha: 0.7, glow: false });
    for (const c of lay.chips) {
      const r = c.rect, on = c.id === sel, dot = c.score != null;
      if (on) {
        ctx.save();
        TWC.path.begin(ctx); TWC.path.rrect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 13);
        ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      }
      TWC.shape.rrect(ctx, th, r.x, r.y, r.w, r.h, 10, on ? 'you' : 'panel', { stroke: 'ink', lw: on ? 1 : 0.75 });
      const cy = r.y + r.h / 2;
      if (dot) TWC.shape.circle(ctx, th, r.x + 11, cy, 4.5, dotKey(c.score), { stroke: 'ink', lw: 0.6 });
      // with a dot, the name is centred in the room right of it (x + 19 to the chip's edge less 4)
      const tx = dot ? r.x + 19 + (r.w - 23) / 2 : r.x + r.w / 2, mw = dot ? r.w - 24 : r.w - 12;
      D.text(ctx, th, c.name, tx, cy + 0.5, { size: 12, weight: 900, colourKey: on ? 'white' : 'ink', outline: on, maxW: mw, glow: false });
    }
  }
  // The dot legend (only when a chip carries a score), centred on y.
  function drawLegend(ctx, th, lay, y) {
    if (!lay.chips.some((c) => c.score != null)) return;
    const D = TWC.draw, items = [['hp', 'easy'], ['gold', 'even'], ['hpLow', 'hard']];
    TWC.font(ctx, 11, 800, th);
    const lead = 'How a first-timer does:', lw = ctx.measureText(lead).width;
    const ws = items.map((it) => ctx.measureText(it[1]).width);
    const total = lw + ws.reduce((a, w) => a + 8 + 9 + 3 + w, 0);
    let x = CX - total / 2;
    D.text(ctx, th, lead, x, y, { size: 11, weight: 800, colourKey: 'ink', align: 'left', alpha: 0.75, glow: false });
    x += lw + 8;
    items.forEach((it, i) => {
      TWC.shape.circle(ctx, th, x + 4.5, y, 4.5, it[0], { stroke: 'ink', lw: 0.6 });
      D.text(ctx, th, it[1], x + 12, y, { size: 11, weight: 800, colourKey: 'ink', align: 'left', alpha: 0.75, glow: false });
      x += 12 + ws[i] + 8;
    });
  }
  // The selected style's name and how it plays, in a box (two lines of how at most).
  function drawHow(ctx, th, id, y) {
    const st = STYLE_BY[id];
    TWC.shape.rrect(ctx, th, HOW_BOX.x, y, HOW_BOX.w, HOW_BOX.h, 10, 'panelDark', { stroke: 'ink', lw: 0.6 });
    if (!st) return;
    const D = TWC.draw, mw = HOW_BOX.w - 20;
    D.text(ctx, th, 'Rival: ' + st.name, CX, y + 14, { size: 13, weight: 900, colourKey: 'foeDark', maxW: mw, role: 'head', glow: false });
    let size = 12;
    TWC.font(ctx, size, 700, th);
    let lines = TWC.wrap(ctx, st.how, mw);
    if (lines.length > 2) { size = 11; TWC.font(ctx, size, 700, th); lines = TWC.wrap(ctx, st.how, mw); }
    lines.slice(0, 2).forEach((ln, j) => D.text(ctx, th, ln, CX, y + (lines.length > 1 ? 31 + j * 14 : 37), { size, weight: 700, colourKey: 'ink', maxW: mw, glow: false }));
  }

  // A whole number for the card: since 2026-12-08 the Gate shield's only; a gate's HP reads through gateNum (ceil while it stands).
  // GUARDS STOP AT THE MIDDLE (2026-12-08, .plans/ltw-guards-halfway.md V4): the shield reads as the gate does, gateNum (rounded up:
  // above 0 never 0, 10.2 reads 11, 0 at 0); it was rounded to the nearest (never 0 above 0).
  function shownHp(h) { return gateNum(h); }
  // How the match ended, one sentence.
  function howText(m) {
    const o = m && m.over;
    if (!o) return '';
    if (o.how === 'gate') return o.winner === 0 ? 'You broke their gate.' : 'They broke your gate.';
    const byHp = capByHp(m);
    if (o.how === 'time') {
      if (byHp) return o.winner === 0 ? 'Time up: your gate had more HP.' : 'Time up: their gate had more HP.';
      return o.winner === 0 ? 'Time up: your gate and shield had more.' : 'Time up: their gate and shield had more.';
    }
    const hp = m.sides.map((s) => num(s.hp, 0));
    if (hp[0] <= 0 && hp[1] <= 0) return 'Both gates broke at once.';
    return byHp ? 'Time up: both gates had the same HP.' : 'Time up: both gates and shields came out equal.';
  }
  // True where a match that reaches the time cap is decided by gate HP alone (rules field capBy 'hp'); false where the Gate shield counts too.
  function capByHp(m) { const R = rulesOf(m); return !!(R && R.capBy === 'hp'); }
  // The two gates, one sentence ("Your gate 70 HP, theirs 0 HP"): the result card's HP line and a card-free host's result.lines.hp
  // ('' before the end). Whole HP, or decimals when the whole numbers would read equal for a match won on HP (56.8 to 56.7). Where the
  // shield counts at the cap (capBy not 'hp') and the match ended by time, a side that has a shield shows it after its HP ("3 HP + 12
  // shield"), and the number compared for a time-up win is HP plus shield, so that is what must not read equal.
  function hpText(m) {
    const o = m && m.over;
    if (!o) return '';
    const raw = [0, 1].map((i) => num(m.sides[i].hp, 0));
    const shd = [0, 1].map((i) => Math.max(0, num(m.sides[i].shield, 0)));
    const timeEnd = o.how === 'time' || (o.how === 'draw' && raw[0] > 0 && raw[1] > 0);
    const showSh = !capByHp(m) && timeEnd && (shd[0] > 0 || shd[1] > 0);
    const cmp = o.how === 'time' && showSh ? [raw[0] + shd[0], raw[1] + shd[1]] : raw;
    // NO TIME LIMIT (2026-12-08): whole HP reads as the gate does (gateNum: a gate still standing reads ceil(HP), 0 only at 0), so
    // "read equal" at whole numbers compares those readings (plus the shield's where it counts); the decimals rule is as before
    const whole = (i) => gateNum(raw[i]) + (cmp === raw ? 0 : shownHp(shd[i]));
    const same = (dp) => (dp ? Math.max(0, cmp[0]).toFixed(dp) === Math.max(0, cmp[1]).toFixed(dp) : whole(0) === whole(1));
    let dp = 0;
    while (dp < 2 && cmp[0] !== cmp[1] && same(dp)) dp++;
    const hp = (i) => (dp ? Math.max(0, raw[i]).toFixed(dp) : gateNum(raw[i]));
    const sh = (i) => (showSh && shd[i] > 0 ? ' + ' + (dp ? shd[i].toFixed(dp) : shownHp(shd[i])) + ' shield' : '');
    return 'Your gate ' + hp(0) + ' HP' + sh(0) + ', theirs ' + hp(1) + ' HP' + sh(1);
  }
  // The result card: VICTORY / DEFEAT / DRAW, who you played, how it ended, the HP, two stat lines, the chips to
  // pick the next Rival with the selected one's description, and Play again. k: 0..1 entrance.
  // info { stats, rival (the Rival you played and the selected chip), offer, lay }
  function drawCard(ctx, th, m, k, info, t) {
    if (!m || !m.over || !(k > 0)) return;
    const D = TWC.draw, E = TWC.ease, o = m.over, win = o.winner === 0, lose = o.winner === 1;
    const key = win ? 'gold' : lose ? 'foe' : 'panelDark';
    const a = c01(k * 2), sc = 0.6 + 0.4 * E.outBack(c01(k));
    const cx = CARD.x + CARD.w / 2, cy = CARD.y + CARD.h / 2;
    ctx.save();
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'dark'), 0.5 * a);
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha *= a;
    ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    const SK = (th && th.skin) || {}, PC = th && th.pieces;
    // the pieces: 'panel' is the card's shadow and body (asked where the shadow is drawn today, so a no leaves today's calls); when it
    // drew, the outcome band is the boxed band and the outline is not stroked again
    const panelPc = !!(PC && PC.draw(ctx, 'panel', CARD.x, CARD.y, CARD.w, CARD.h));
    if (!panelPc) {
      if (SK.sheet) {                                 // the skin: a drop shadow under the card
        TWC.path.begin(ctx); TWC.path.rrect(ctx, CARD.x + 2, CARD.y + 6, CARD.w, CARD.h, 18);
        ctx.fillStyle = TWC.rgba(TWC.col(th, 'dark'), 0.28); ctx.fill();
      }
      TWC.shape.rrect(ctx, th, CARD.x, CARD.y, CARD.w, CARD.h, 18, 'panel', { stroke: 'ink', lw: 1 });
    }
    if (SK.sheet && !panelPc) {                       // the skin: a full-width cap (CARD.y to CARD_Y.band + 52) in place of the boxed band
      const capB = CARD_Y.band + 52;
      ctx.save();
      TWC.path.begin(ctx); TWC.path.rrect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 18); ctx.clip();
      ctx.fillStyle = TWC.col(th, key); ctx.fillRect(CARD.x, CARD.y, CARD.w, capB - CARD.y);
      ctx.fillStyle = TWC.rgba(th.c.ink, 0.25); ctx.fillRect(CARD.x, capB - 2, CARD.w, 2);
      ctx.restore();
      TWC.path.begin(ctx); TWC.path.rrect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 18);
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = th.lw; ctx.stroke();
    } else TWC.shape.rrect(ctx, th, CARD.x + 14, CARD_Y.band, CARD.w - 28, 48, 12, key, { lw: 0.9 });
    D.text(ctx, th, win ? 'VICTORY' : lose ? 'DEFEAT' : 'DRAW', cx, CARD_Y.word, { size: 32, weight: 900, colourKey: 'white', outline: true, role: 'head' });
    const played = info && info.played ? info.played : info && info.rival;
    // info.name (a host's TWC.host.name) stands in for the style's name, shortened to fit the card's left half
    const named = info && typeof info.name === 'string' && info.name ? info.name : null;
    const nm = named || styleName(played);
    if (nm) {
      const pl = named ? fitPill(ctx, th, 'Rival: ' + nm, 12, cx - 6 - (CARD.x + 12)) : 'Rival: ' + nm;
      D.pill(ctx, th, cx - 6, CARD_Y.pills, pl, { size: 12, colourKey: 'foe', align: 'right' });
      piecePill(ctx, th, cx + 6, CARD_Y.pills, 'Match ' + fmtClock(o.t), { size: 12, icon: 'clock', align: 'left' });
    } else piecePill(ctx, th, cx, CARD_Y.pills, 'Match ' + fmtClock(o.t), { size: 12, icon: 'clock' });
    TWC.font(ctx, 14, 700, th);
    TWC.wrap(ctx, howText(m), CARD.w - 44).slice(0, 2).forEach((ln, j) => {
      D.text(ctx, th, ln, cx, CARD_Y.how + j * 16, { size: 14, weight: 700, colourKey: 'ink', glow: false, maxW: CARD.w - 30 });
    });
    D.text(ctx, th, hpText(m), cx, CARD_Y.hp, { size: 12, weight: 700, colourKey: 'ink', alpha: 0.75, glow: false, maxW: CARD.w - 30 });
    const stats = info && info.stats;
    if (Array.isArray(stats)) {
      stats.slice(0, 2).forEach((ln, j) => {
        if (typeof ln === 'string' && ln) D.text(ctx, th, ln, cx, CARD_Y.stats + j * 18, { size: 13, weight: 800, colourKey: 'ink', glow: false, maxW: CARD.w - 36 });
      });
    }
    if (info && info.host) {
      // hosted (TWC.host): no picker; the host's buttons in its place, the first in the primary colour pulsing like Play again,
      // a second one under it in a quieter colour; the label is fitted to the button by draw.button (maxW)
      const pulse = k > 1 ? 0.35 + 0.35 * Math.sin(num(t, 0) * 4) : 0;
      info.host.buttons.forEach((hb, i) => {
        const r = hb.rect;
        pieceButton(ctx, th, r.x, r.y, r.w, r.h, hb.label, { colourKey: i === 0 ? 'you' : 'iron', pulse: i === 0 ? pulse : 0, size: 18 });
      });
      ctx.restore();
      return;
    }
    // the picker: the next Rival
    ctx.save();
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.25); ctx.lineWidth = 2;
    TWC.path.begin(ctx); TWC.path.seg(ctx, CARD.x + 24, CARD_Y.head - 14, CARD.x + CARD.w - 24, CARD_Y.head - 14); ctx.stroke();
    ctx.restore();
    D.text(ctx, th, 'Pick the next Rival', cx, CARD_Y.head, { size: 14, weight: 900, colourKey: 'ink', role: 'head', glow: false });
    if (info && info.lay) {
      drawChips(ctx, th, info.lay, info.rival);
      drawLegend(ctx, th, info.lay, CARD_Y.legend);
    }
    drawHow(ctx, th, info && info.rival, CARD_Y.how2);
    const b = CARD.btn, pulse = k > 1 ? 0.35 + 0.35 * Math.sin(num(t, 0) * 4) : 0;
    pieceButton(ctx, th, b.x, b.y, b.w, b.h, 'Play again', { colourKey: 'you', pulse, size: 18 });
    ctx.restore();
  }

  // What a highlight part points at: { x, y, r } (a ring) or { rect }.
  function frontOf(v, s) { return { x: CX, y: yOf(v.lineShown) + FRONT_FEET[s] }; }
  function partSpot(v, h) {
    const part = h.part, sd = h.side === 0 ? 0 : h.side === 1 ? 1 : null;
    switch (part) {
      case 'line': return { x: CX, y: yOf(v.lineShown), r: 30 };
      case 'gate': case 'castle': return { rect: copy(GATE_RECT[sd == null ? 1 : sd]) };
      case 'zone': {
        const z = sd == null ? 1 : sd;
        return { rect: z === 1 ? { x: LANE_X0, y: Y100, w: LANE_W, h: EDGE_THEM - Y100 } : { x: LANE_X0, y: EDGE_YOU, w: LANE_W, h: Y0 - EDGE_YOU } };
      }
      case 'tower': {
        const s = sd == null ? 0 : sd, b = towerBase(v, s);
        // THE BOARD, towers 'row': a rect round the whole row standing
        if (rowOn()) { const sp = rowSpan(v, s); return { rect: { x: sp.x0 - 2, y: b.y - 48, w: sp.x1 - sp.x0 + 4, h: 56 } }; }
        return { x: b.x, y: b.y - 20, r: 30 };
      }
      case 'army': case 'crew': { const s = sd == null ? 0 : sd, f = frontOf(v, s); return { x: f.x, y: f.y + (s === 0 ? 4 : -16), r: 40 }; }
      case 'guards': { const s = sd == null ? 0 : sd, f = frontOf(v, s); return { x: f.x, y: f.y + (s === 0 ? 14 : -26), r: 44 }; }
      // sheet 7: a side's four guard posts, both pairs ringed (side 0 by default)
      case 'posts': return { rects: POST_RECTS[sd == null ? 0 : sd].map(copy) };
      case 'clock': return { rect: CLOCK };
      case 'rival': return { rect: RIVAL_BOX };
      default: return null;
    }
  }
  function drawHighlight(ctx, th, v, h) {
    const sp = partSpot(v, h);
    if (!sp) return;
    const P = TWC.path, pulse = 0.5 + 0.5 * Math.sin(v.time * 6);
    ctx.save();
    ctx.lineJoin = 'round';
    P.begin(ctx);
    let cy, half;
    if (sp.rects) {
      for (const r of sp.rects) P.rrect(ctx, r.x - 4 - pulse * 2, r.y - 4 - pulse * 2, r.w + 8 + pulse * 4, r.h + 8 + pulse * 4, 10);
      const r0 = sp.rects[0];
      cy = r0.y + r0.h / 2; half = r0.h / 2 + 8;
    } else if (sp.rect) {
      const r = sp.rect;
      P.rrect(ctx, r.x - 4 - pulse * 2, r.y - 4 - pulse * 2, r.w + 8 + pulse * 4, r.h + 8 + pulse * 4, 10);
      cy = r.y + r.h / 2; half = r.h / 2 + 8;
    } else {
      P.circle(ctx, sp.x, sp.y, sp.r + pulse * 4);
      cy = sp.y; half = sp.r + 6;
    }
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.6); ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    if (typeof h.label === 'string' && h.label) {
      const x = sp.rects ? CX : clamp(sp.rect ? sp.rect.x + sp.rect.w / 2 : sp.x, 70, W - 70);
      const y = cy < 320 ? Math.min(DOCK.y - 16, cy + half + 16) : Math.max(16, cy - half - 16);
      TWC.draw.pill(ctx, th, x, y, h.label, { size: 13, colourKey: 'gold' });
    }
  }

  /* ------------------------------------------------------------------ hit test */
  function hitTest(v, m, x, y) {
    if (!v) return null;
    const prev = useBoard(v.board);   // THE BOARD: this view's board while it hit-tests
    try { return hitTestIn(v, m, x, y); } finally { useBoard(prev); }
  }
  function hitTestIn(v, m, x, y) {
    x = num(x, NaN); y = num(y, NaN);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !v) return null;
    const O = v.opts || {};
    if (m && m.over && v.overAt != null && v.time - v.overAt >= CARD_READY && inRect(x, y, CARD.btn)) return { part: 'again' };
    if (O.dock !== false && y >= DOCK.y) return { part: 'dock' };
    if (!m || !Array.isArray(m.sides)) return null;
    for (const c of [0, 1]) if (Math.abs(x - CX) <= 78 && Math.abs(y - GATE[c].y) <= 30) return { part: 'gate', side: c };
    for (const c of [0, 1]) for (const r of POST_RECTS[c]) if (inRect(x, y, r)) return { part: 'posts', side: c };
    const ky = yOf(v.lineShown);
    if (x >= LANE_X0 - 20 && x <= LANE_X1 && Math.abs(y - ky) <= 12) return { part: 'line' };
    for (const s of [0, 1]) {
      const b = towerBase(v, s);
      if (rowOn()) {
        // THE BOARD, towers 'row': the whole row standing, at level-0 size
        const sp = rowSpan(v, s);
        if (x >= sp.x0 && x <= sp.x1 && y >= b.y - 46 && y <= b.y + 6) return { part: 'tower', side: s };
        continue;
      }
      const k = towerScale(v.tw[s].shown) / TS;
      if (Math.abs(x - CX) <= 24 * k && y >= b.y - 46 * k && y <= b.y + 6) return { part: 'tower', side: s };
    }
    if (x >= LANE_X0 && x <= LANE_X1 && y >= Y100 && y <= Y0) {
      const u = laneOf(y);
      return { part: 'zone', zone: u < ZONES[0] ? 0 : u > ZONES[1] ? 1 : -1 };
    }
    return null;
  }

  /* ------------------------------------------------------------------ the play session */
  const HINT_MIN = 2.5, HINT_GAP = 0.8, HINT_FADE = 0.3, HINT_MOVE = 0.15;
  // the tab ids a session accepts; the first is the default for an unknown id. Run 1 (step 4) added round4 "Round four" and round4b
  // "Lighter wall" at the end, so the default and the four older tabs are unchanged (the site's order and default are site.js's).
  // ROUND FIVE (2026-12-14, step 3 of .plans\ltw-flags-meteor-cloud-into-game.md): round5 "Round five" appended last, so nothing else moves
  const SYSTEM_IDS = ['round3', 'round3b', 'round2', 'base', 'round4', 'round4b', 'round5'];
  function status(s) {
    const m = s && s.m;
    if (!m) return { started: false, over: false, result: null, t: 0 };
    const o = m.over;
    return { started: !!s.started, over: !!o, result: o ? (o.winner === 0 ? 'win' : o.winner === 1 ? 'lose' : 'draw') : null, t: num(m.t, 0) };
  }
  // send(s, action): side 0's input, straight to TWC.slots.input ({ type: 'play', card }, { type: 'reroll' }, { type: 'lock',
  // slot }; anything else is refused there and counted). Before the first tap since the last tick it keeps publicView(s.m) as
  // it stood, so the Rival thinks on the field from before this tick's taps (the rules header's DRIVING A MATCH BY HAND).
  function send(s, action) {
    if (!s || !s.m || !action || typeof action !== 'object') return false;
    const P = TWC.slots;
    if (!P || !s.started || s.m.over || s.auto) return false;
    const a = { type: typeof action.type === 'string' ? action.type : '' };
    if (a.type === 'play') a.card = action.card;
    else if (a.type === 'lock') a.slot = action.slot;
    // run 1: the tap's sound, worked out from your dock before the tap changes it (only when this session's view sounds)
    const snd = s.view && s.view.sound === true ? inputSound(s, a) : null;
    let ok;
    // SHOWN AHEAD (2026-12-16, see the header): a driven session whose driver offers lead() shows the tap at once
    if (s.ahead && s.host && s.host.driver) ok = sendAhead(s, a);
    // driven: the tap goes to the driver (this copy of it) and nothing else happens here
    else if (s.host && s.host.driver) ok = driverCall(s.host, 'send', [a]) === true;
    else {
      if (!s.pub) s.pub = P.publicView(s.m);
      ok = P.input(s.m, 0, a) === true;
    }
    if (ok && snd) sfx(s.view, snd.id, snd.o);
    return ok;
  }
  // SHOWN AHEAD (2026-12-16, plan .plans/ltw-online-tap-feel.md, Contract A; see the header). Everything below runs only for a
  // session that has s.ahead (driven, and the driver has a lead function); every other session never reaches it.
  // sendAhead(s, a): send's driven branch then. lead() not a finite number above 0: today's path (straight to driver.send; a tap
  // the driver took leaves a hidden item, A4b, so the counts stay matched to the taps). Else a pre-check against the shown dock (a
  // refusal here calls nothing on the driver), driver.send, the item, and for a play (FEEL.fly on) the card's flight now, timed to
  // land when the tap applies.
  function sendAhead(s, a) {
    const A = s.ahead, H = s.host;
    A.tap = null;
    const lead = driverCall(H, 'lead');
    if (typeof lead !== 'number' || !Number.isFinite(lead) || lead <= 0) return sendPlain(s, a);
    let dk = null;
    try { dk = ahead(s, TWC.slots.dockOf(s.m, 0)); } catch (e) { dk = null; }
    if (!dk || typeof dk !== 'object') return sendPlain(s, a);
    const opts = Array.isArray(dk.options) ? dk.options : [], held = Array.isArray(dk.slots) ? dk.slots : [];
    const lock = num(dk.lock, -1);
    let opt = null;
    if (a.type === 'play') {
      opt = opts.find((x) => x && x.card === a.card) || null;
      if (!opt || opt.playable !== true) return false;
    } else if (a.type === 'reroll') {
      if (!dk.canReroll) return false;
    } else if (a.type === 'lock') {
      const k = a.slot;
      if (k !== -1 && !(Number.isInteger(k) && k >= 0 && k <= 2 && held[k])) return false;
      // while a Re-roll is on its way only the locked slot (a release) or -1 passes
      if (k !== -1 && k !== lock && A.list.some((x) => !x.hidden && x.type === 'reroll')) return false;
    } else return false;
    if (driverCall(H, 'send', [a]) !== true) return false;
    const it = a.type === 'play' ? { id: ++A.n, type: 'play', card: a.card, slot: num(opt.slot, -1), big: !!opt.big, cost: num(opt.cost, 0), t0: s.t, lead }
      : a.type === 'reroll' ? { id: ++A.n, type: 'reroll', card: null, slot: -1, big: false, cost: num(dk.rerollCost, 0), t0: s.t, lead }
        : { id: ++A.n, type: 'lock', card: null, slot: a.slot, big: false, cost: 0, t0: s.t, lead };
    A.list.push(it);
    A.tap = it;
    if (it.type === 'play' && FEEL.fly.on) {
      // the same tile the cardPlayed handler (the session's feelEvent) makes, flying for the lead so it lands when the tap applies
      const F = FEEL.fly, from = A.at(it.slot), to = GATE[0];
      s.view.flies.push({ card: it.card, big: it.big, side: 0, t0: s.view.time, dur: Math.max(F.dur, lead), pop: F.pop, arc: F.arc, x0: from.x, y0: from.y, x1: to.x, y1: to.y - 10, ahead: it.id });
    }
    return true;
  }
  // sendPlain(s, a): today's driven path with s.ahead (A4b): driver.send, and a tap the driver took pushes a hidden item { id, type,
  // card, slot, hidden: true } (no tile, no look, tap stays null) that only holds its place in the count
  function sendPlain(s, a) {
    const A = s.ahead;
    if (driverCall(s.host, 'send', [a]) !== true) return false;
    A.list.push({ id: ++A.n, type: a.type, card: a.type === 'play' ? a.card : null, slot: a.type === 'lock' ? a.slot : -1, hidden: true });
    return true;
  }
  // resolveAhead(s): once a frame, after driveFrame and before the new events are read. Matches the taps on their way against
  // what the rules did (the rise of side 0's inputs and refused counts, then the new events of side 0), fills this frame's done
  // and shown, takes a refused tap's flight away, and stops showing a tap older than its lead + 2 s (ok null; it stays in the list,
  // hidden, until its count arrives). A hidden item taken off by count claims no event and makes no done entry (A4b), so that tap
  // shows the ordinary way.
  function resolveAhead(s) {
    const A = s.ahead, m = s.m;
    if (!A || !m) return;
    A.done = []; A.shown = [];
    const sd = Array.isArray(m.sides) && m.sides[0] ? m.sides[0] : {};
    const inN = num(sd.inputs, 0), refN = num(sd.refused, 0), dIn = inN - A.inputs, dRef = refN - A.refused;
    A.inputs = inN; A.refused = refN;
    // a count that fell: the match was replaced
    if (dIn < 0 || dRef < 0) { A.list = []; return; }
    const ev = Array.isArray(m.events) ? m.events : [], claimed = [];
    const claim = (it) => {
      for (let i = Math.max(0, s.evCur); i < ev.length; i++) {
        const e = ev[i];
        if (!e || e.side !== 0 || claimed.indexOf(i) >= 0) continue;
        if (it.type === 'play' ? e.type === 'cardPlayed' && e.card === it.card : e.type === it.type) { claimed.push(i); return e; }
      }
      return null;
    };
    const tell = (it, ok) => { A.done.push({ id: it.id, type: it.type, card: it.card, slot: it.slot, ok }); };
    for (let n = Math.min(dIn + dRef, A.list.length); n > 0; n--) {
      const it = A.list.shift();
      if (it.hidden) continue;
      const e = dIn > 0 ? claim(it) : null;
      const ok = dRef === 0 ? true : dIn === 0 ? false : !!e;
      if (ok) { if (e) A.shown.push(e); tell(it, true); } else { dropFly(s, it.id); tell(it, false); }
    }
    for (const it of A.list) {
      if (it.hidden || !(s.t - it.t0 > it.lead + 2)) continue;
      dropFly(s, it.id); tell(it, null);
      it.hidden = true;
    }
    if (m.over) A.list = [];
  }
  // the flight of the tap with this id, taken away (a refused or dropped tap)
  function dropFly(s, id) {
    const f = s.view && s.view.flies;
    if (!Array.isArray(f)) return;
    for (let i = f.length - 1; i >= 0; i--) if (f[i] && f[i].ahead === id) f.splice(i, 1);
  }
  // ahead(s, dk): your dock as shown, the taps on their way applied in order to dk (TWC.slots.dockOf(s.m, 0)). dk itself when the
  // session has no s.ahead or nothing shown is on its way (hidden items are skipped); else a new object (changed arrays and options
  // are copies; nothing cached).
  function ahead(s, dk) {
    const A = s && s.ahead;
    if (!A || !Array.isArray(A.list) || !A.list.some((x) => x && !x.hidden) || !dk || typeof dk !== 'object') return dk;
    const out = Object.assign({}, dk);
    const slots = Array.isArray(dk.slots) ? dk.slots.slice() : [];
    let opts = Array.isArray(dk.options) ? dk.options.slice() : [], energy = num(dk.energy, 0), lock = num(dk.lock, -1);
    for (const it of A.list) {
      if (!it || it.hidden) continue;
      if (it.type === 'play') {
        if (it.slot >= 0 && it.slot < slots.length) slots[it.slot] = null;
        opts = opts.filter((o) => !o || o.slot !== it.slot);
        energy -= num(it.cost, 0);
        if (lock === it.slot) lock = -1;
      } else if (it.type === 'reroll') {
        energy -= num(it.cost, 0);
        opts = opts.filter((o) => o && o.slot === lock);
      } else if (it.type === 'lock') lock = it.slot === -1 || it.slot === lock ? -1 : it.slot;
    }
    energy = Math.max(0, energy);
    opts = opts.map((o) => (o && o.playable && num(o.cost, 0) > energy + 1e-9 ? Object.assign({}, o, { playable: false }) : o));
    if (Array.isArray(dk.slots)) out.slots = slots;
    out.options = opts; out.energy = energy; out.lock = lock;
    out.canReroll = energy >= num(dk.rerollCost, 0) - 1e-9;
    return out;
  }
  // aheadTap(s): the item the last send pushed (null after a refused or plain send, and with no s.ahead)
  function aheadTap(s) { return s && s.ahead ? s.ahead.tap : null; }
  // aheadShown(s, e): true when event e is one of this frame's taps that was already shown (its look is not played again)
  function aheadShown(s, e) { return !!(s && s.ahead && e && s.ahead.shown.indexOf(e) >= 0); }
  // aheadDone(s): this frame's resolved taps [{ id, type, card, slot, ok }] (ok true, false refused, null let go); [] with no s.ahead
  function aheadDone(s) { return s && s.ahead ? s.ahead.done : []; }
  // Run 1: what an accepted tap sounds like: play (step: what it costs now, a big play's double cost included), reroll, lock (step 1
  // locking, 0 releasing). Reads dockOf(s.m, 0) only (your own dock).
  function inputSound(s, a) {
    let dk = null;
    try { dk = TWC.slots.dockOf(s.m, 0); } catch (e) { dk = null; }
    if (a.type === 'play') {
      const o = dk && Array.isArray(dk.options) ? dk.options.find((x) => x && x.card === a.card) : null;
      return { id: 'play', o: { step: Math.max(0, Math.round(num(o && o.cost, 0))) } };
    }
    if (a.type === 'reroll') return { id: 'reroll', o: null };
    if (a.type === 'lock') return { id: 'lock', o: { step: a.slot === -1 || (dk && dk.lock === a.slot) ? 0 : 1 } };
    return null;
  }
  function nope(s, where, text) {
    if (!s || !where) return;
    const r = Number.isFinite(where.w) && Number.isFinite(where.h) ? copy(where) : { x: num(where.x, 180) - 24, y: num(where.y, 320) - 24, w: 48, h: 48 };
    s.nopeI = { rect: r, text: String(text == null ? 'Not now' : text), t0: s.t };
    sfx(s.view, 'nope');   // run 1
  }
  function shakeX(s) {
    const n = s && s.nopeI;
    if (!n) return 0;
    const k = (s.t - n.t0) / 0.5;
    return k < 0 || k >= 1 ? 0 : Math.sin(k * 48) * 6 * (1 - k);
  }
  function pressK(s, t0, dur) { return 1 - c01((num(s && s.t, 0) - num(t0, -99)) / Math.max(0.01, num(dur, 0.15))); }
  function slotFor(ky) {
    let best = BUBBLE.slots[0], d = -1;
    for (const y of BUBBLE.slots) if (Math.abs(ky - y) > d) { d = Math.abs(ky - y); best = y; }
    return best;
  }
  // The hosted mode (see the header): readHost(capture) -> null (TWC.host unset, not an object, or capture mode) or the host as
  // this match uses it. Called by the session's fresh, so on every create and every restart.
  function readHost(capture) {
    const h = TWC.host;
    if (capture || !h || typeof h !== 'object') return null;
    const fn = typeof h.buttons === 'function' ? h.buttons : null;
    const drv = driverOf(h.driver);
    const H = {
      src: h,
      rival: typeof h.rival === 'string' && STYLE_BY[h.rival] ? h.rival : DEFAULT_STYLE,
      // the driven mode: the driver owns the match, so the host's seed and mods are not read
      seed: !drv && typeof h.seed === 'number' && Number.isFinite(h.seed) ? Math.max(1, Math.round(h.seed)) : null,
      mods: !drv && h.mods && typeof h.mods === 'object' ? h.mods : null,
      // a buttons function is resolved on the end frame (hostEnd); until then there are none
      buttons: fn ? [] : hostButtons(h.buttons),
      buttonsFn: fn,
      onEnd: typeof h.onEnd === 'function' ? h.onEnd : null,
      onButton: typeof h.onButton === 'function' ? h.onButton : null,
      ended: false, result: null, error: null,
    };
    // keys added only when given, so a host without them keeps exactly the state it had before the driven mode
    if (drv) { H.driver = drv; H.note = ''; }
    if (typeof h.name === 'string' && h.name.trim()) H.name = h.name.trim();
    // the host draws the result card (only the value false counts): no card, no touches once over, result.lines
    if (h.card === false) H.card = false;
    // the host makes the Rival's bot (TWC.host.bot in the header): a function only, never on a driven host (no Rival is made then)
    if (!drv && typeof h.bot === 'function') H.bot = h.bot;
    return H;
  }
  // TWC.host.bot (plan .plans/ltw-tuner-levels-into-game.md, step 1, 2026-12-19): the Rival of a hosted match that is not driven, from
  // the host's function, called once with the match just created and the host as this. A return that is an object with a think
  // function is the bot; a throw (its message kept in H.error) or any other return gives the style's bot, as without the key.
  function hostBot(H, m, rival) {
    let b = null;
    try { b = H.bot.call(H.src, m); } catch (e) { H.error = String(e && e.message ? e.message : e); b = null; }
    return b && typeof b === 'object' && typeof b.think === 'function' ? b : TWC.slots.makeBot(m, rival, 1);
  }
  // The driven mode (see the header): driverOf(d) -> d when it is an object with the functions match, advance, clock and send
  // (note is optional; so is lead, SHOWN AHEAD in the header), else null (and the host is an ordinary hosted one).
  function driverOf(d) {
    return d && typeof d === 'object' && ['match', 'advance', 'clock', 'send'].every((k) => typeof d[k] === 'function') ? d : null;
  }
  // A match the session can show: an object with two sides and an event list.
  function isMatch(m) { return !!m && typeof m === 'object' && Array.isArray(m.sides) && m.sides.length === 2 && Array.isArray(m.events); }
  // A driver call: its return value, or undefined when it throws (the message kept in H.error). The driver is this.
  function driverCall(H, name, args) {
    try { return H.driver[name].apply(H.driver, args || []); } catch (e) { H.error = String(e && e.message ? e.message : e); return undefined; }
  }
  // The driver's clock and note as the session keeps them (s.mt, s.host.note): a clock that is not a finite number keeps the
  // last one; a note that is not a string, or no note function, is ''.
  function driverClock(s) {
    const c = driverCall(s.host, 'clock');
    if (typeof c === 'number' && Number.isFinite(c)) s.mt = c;
  }
  function driverNote(s) {
    const H = s.host;
    const n = typeof H.driver.note === 'function' ? driverCall(H, 'note') : '';
    H.note = typeof n === 'string' ? n.trim() : '';
  }
  // One driven frame (from step, before anything else reads the match): advance(dt) once, then the match to show, the clock
  // and the note. A throw is kept in s.host.error and the frame goes on (with the last good match and clock).
  function driveFrame(s, dt) {
    const H = s.host;
    driverCall(H, 'advance', [dt]);
    const m = driverCall(H, 'match');
    if (isMatch(m)) s.m = m;
    driverClock(s);
    driverNote(s);
  }
  // hostButtons(list) -> [{ id, label, rect }]: the valid entries of a host's buttons list (non-empty string id and label), the
  // first two kept, laid out on the card (HOST_BTNS); anything else, or none valid, gives the default Play again.
  function hostButtons(list) {
    const ok = Array.isArray(list) ? list.filter((b) => b && typeof b === 'object' && typeof b.id === 'string' && b.id && typeof b.label === 'string' && b.label).slice(0, 2) : [];
    const want = ok.length ? ok : HOST_DEFAULT, rects = HOST_BTNS[want.length - 1];
    return want.map((b, i) => ({ id: b.id, label: b.label, rect: copy(rects[i]) }));
  }
  // The end frame of a hosted match (called once from step): the result, host.onEnd(result), then a buttons function resolved
  // with the same result (a throw gives the default).
  function hostEnd(s) {
    const H = s.host;
    H.ended = true;
    H.result = hostResult(s);
    if (H.onEnd) hostCall(s, H.onEnd, [H.result]);
    if (H.buttonsFn) {
      let list = null;
      try { list = H.buttonsFn.call(H.src, H.result); } catch (e) { H.error = String(e && e.message ? e.message : e); list = null; }
      H.buttons = hostButtons(list);
    }
  }
  // The result a host is handed (public state only: the gates' HP, the end time, the style played, the seed, the tab). A host that
  // draws its own card (card: false) also gets lines { how, hp }, the two sentences today's card draws; any other host no lines key.
  function hostResult(s) {
    const m = s.m, o = m.over;
    const r = {
      won: !o ? null : o.winner === 0 ? true : o.winner === 1 ? false : null,
      hp: [0, 1].map((i) => Math.max(0, num(m.sides[i].hp, 0))),
      time: o ? num(o.t, num(m.t, 0)) : num(m.t, 0),
      rival: s.played, seed: s.seed, system: s.system,
    };
    if (s.host && s.host.card === false) r.lines = { how: howText(m), hp: hpText(m) };
    return r;
  }
  // True for a hosted session whose host draws the result card itself (TWC.host.card === false).
  function hostCard(s) { return !!(s && s.host && s.host.card === false); }
  // A host callback: called with the host object as this; a throw is caught and kept in s.host.error.
  function hostCall(s, fn, args) {
    try { fn.apply(s.host.src, args); } catch (e) { s.host.error = String(e && e.message ? e.message : e); }
  }

  // The picker's chips on the screen a state is showing (see the header: TWC.slotsView.picker).
  function picker(s) {
    if (!s || !s.m || !s.pick) return { where: null, chips: [], play: null, again: null };
    const over = !!(s.started && s.m.over && s.overT != null);
    if (s.host) {
      // a host that draws its own card (card: false): no buttons once over
      return over ? { where: 'result', chips: [], play: null, again: null, buttons: hostCard(s) ? [] : s.host.buttons.map((b) => ({ id: b.id, label: b.label, rect: copy(b.rect) })) }
        : { where: null, chips: [], play: null, again: null, buttons: [] };
    }
    const where = !s.started ? 'start' : over ? 'result' : null;
    const lay = where === 'result' ? s.pick.card : s.pick.start;
    const live = where === 'start' || (where === 'result' && s.t - s.overT >= CARD_READY);
    return {
      where,
      chips: lay.chips.map((c) => ({ id: c.id, name: c.name, group: c.group, how: c.how, score: c.score, rect: copy(c.rect), selected: c.id === s.rival, live })),
      play: where === 'start' ? copy(PLAY_BTN) : null,
      again: where === 'result' && live ? copy(CARD.btn) : null,
    };
  }

  function session(cfg) {
    cfg = cfg && typeof cfg === 'object' ? cfg : {};
    const want = typeof cfg.system === 'string' ? cfg.system : cfg.variant;
    const system = SYSTEM_IDS.indexOf(want) >= 0 ? want : SYSTEM_IDS[0];
    const call = (k, ...a) => (typeof cfg[k] === 'function' ? cfg[k](...a) : undefined);
    const OFFER = offerOf(cfg.styles);
    const offered = (id) => typeof id === 'string' && OFFER.some((st) => st.id === id);
    const PICK = { start: chipLayout(OFFER, START_Y.pick), card: chipLayout(OFFER, CARD_Y.pick) };
    // the starting chip: TWC.rival when offered, else cfg.rival, else mix, else the first offered style
    function firstRival(capture) {
      const url = typeof TWC.rival === 'string' && STYLE_BY[TWC.rival] ? TWC.rival : null;
      if (capture) return url || DEFAULT_STYLE;
      if (offered(url)) return url;
      if (offered(cfg.rival)) return cfg.rival;
      return offered(DEFAULT_STYLE) ? DEFAULT_STYLE : OFFER[0].id;
    }

    // restart: true for Play again (and a hosted 'again'), whose seed (the old one + 1) a host's seed never replaces
    function fresh(seed, started, rival, restart) {
      const P = TWC.slots;
      if (!P) throw new Error('slots-view.js: TWC.slots is missing (load rules-slots.js first)');
      // the hosted mode (TWC.host, read on every create and restart; never in capture mode); host is null when it is unset
      const host = readHost(TWC.capture === true);
      const driven = !!(host && host.driver);
      if (host && host.seed != null && restart !== true) seed = host.seed;
      let m;
      if (driven) {
        // the driven mode: the driver's match is shown (never created or stepped here); its seed is the session's
        m = driverCall(host, 'match');
        if (!isMatch(m)) throw new Error('slots-view.js: TWC.host.driver.match() gave no match' + (host.error ? ' (' + host.error + ')' : ''));
        if (typeof m.seed === 'number' && Number.isFinite(m.seed)) seed = m.seed;
      } else m = host && host.mods ? P.create({ system, seed, mods: host.mods }) : P.create({ system, seed });
      const capture = TWC.capture === true;
      const rv = host ? host.rival : typeof rival === 'string' && STYLE_BY[rival] ? rival : firstRival(capture);
      // THE BOARD: cfg.board is handed to every create (Play again and a restart too); with none, the opts have no board and create
      // takes the house board (boardLive.base, read again at each create, null: today's)
      const vo = { seed, flyTo: cfg.flyTo };
      if (cfg.board !== undefined) vo.board = cfg.board;
      const s = {
        t: 0, mt: 0, seed, system, variant: system, m, rival: rv, styles: OFFER.map((st) => Object.assign({}, st)), pick: PICK,
        // the Rival: none when driven; the host's own bot when it gave a bot function (hostBot), else the style's bot
        view: create(m, vo), cpu: driven ? null : host && host.bot ? hostBot(host, m, rv) : P.makeBot(m, rv, 1), auto: capture ? P.makeBot(m, 'human', 0) : null, capture,
        started: capture || host != null || cfg.autoStart === true || started === true, played: rv,
        fx: TWC.fx.create(seed + 41), ui: {}, ptr: { down: false, x: 0, y: 0, id: null, t0: -9 },
        evCur: 0, fresh: [], log: [], swallow: false, overT: null, stats: null, nopeI: null, pickT: -9, pub: null,
        hint: { cur: null, cool: HINT_GAP, counts: {}, ended: {} },
        // run 1: your hand as of the last step (where a card you play flies from: FEEL.fly) and the music's part in this match
        // (0 not begun, 1 running, 2 ended)
        hand: null, music: 0,
      };
      // run 1: this session's own view plays sound (see SOUND in the header); never in capture mode
      s.view.sound = !capture;
      if (host) s.host = host;
      if (driven) {
        // a match already under way: its past events are not news (the view skips them too)
        if (num(m.t, 0) > 0) s.evCur = m.events.length;
        driverClock(s);
        driverNote(s);
        // SHOWN AHEAD (2026-12-16): only when the driver offers lead(); every other session has no s.ahead key. at(slot) is where a
        // tap's flight starts (cfg.slotAt, else the dock's slots: the same as the cardPlayed handler's)
        if (typeof host.driver.lead === 'function') {
          const s0 = m.sides[0] || {};
          s.ahead = { list: [], n: 0, inputs: num(s0.inputs, 0), refused: num(s0.refused, 0), done: [], shown: [], tap: null,
            at(k) {
              const p = k >= 0 && typeof cfg.slotAt === 'function' ? cfg.slotAt(k) : null;
              return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : SLOT_AT[k >= 0 && k <= 2 ? k : 1];
            } };
        }
      }
      call('init', s);
      return s;
    }
    // The match starts against the selected style: the Rival's bot is rebuilt on it.
    function begin(s) {
      s.started = true;
      s.played = s.rival;
      // a hosted restart with a host.bot function (playAgain): fresh already made this match's Rival, the function called once per match
      if (!(s.host && s.host.bot)) s.cpu = TWC.slots.makeBot(s.m, s.rival, 1);
      s.pub = null;
    }
    // One rules tick, as rules-slots.js's DRIVING A MATCH BY HAND says: the bots think on publicView as it stood before
    // this tick's taps (s.pub, kept by send at the first tap; else taken now), then the step. The player's taps were
    // applied by send as they came. Capture mode: the auto player (side 0) thinks first on the same view, so the match
    // equals runMatch, i.e. TWC.slots.playMatch(system, 'human', s.rival, { seed }).
    function tickOnce(s) {
      const m = s.m, P = TWC.slots, pub = s.pub || P.publicView(m);
      s.pub = null;
      if (s.auto) s.auto.think(P.sideView(m, 0, pub));
      s.cpu.think(P.sideView(m, 1, pub));
      P.step(m);
    }
    function step(s, dt) {
      if (!s || !s.m) return;
      dt = clamp(num(dt, 0), 0, 0.25);
      s.t += dt;
      s.fresh = [];
      // driven: the driver advances its match and the session shows the one it hands back (no tick, no bot, no input here)
      const driven = !!(s.host && s.host.driver);
      if (driven) driveFrame(s, dt);
      // SHOWN AHEAD: the taps on their way matched against what the rules did, before the new events are read
      if (s.ahead) resolveAhead(s);
      const m = s.m, td = tickDt(m);
      if (!driven && s.started && !m.over) {
        s.mt += dt;
        let n = 0;
        while (!m.over && m.t + td <= s.mt + 1e-9 && n < 20) { tickOnce(s); n++; }
        if (n >= 20) s.mt = m.t;
        if (m.over) s.mt = m.t;
      }
      const ev = m.events;
      // the Rival's private events (its offers, slots, belt) never reach s.fresh, the log or the view
      while (s.evCur < ev.length) { const e = ev[s.evCur++]; if (!visible(e)) continue; s.fresh.push(e); logEvent(s, e); feelEvent(s, e); }
      // driven: the shown match may be a new object every frame with the same history; the view follows it (by unit id) instead
      // of starting over, as it would for a different match (a shorter event list still starts it over)
      if (driven) s.view.match = m;
      update(s.view, m, dt);
      // run 1, the music: begin on the first step of a started match, the layers every step while it runs
      if (s.started && s.music === 0) { s.music = 1; tune(s, 'match', ['begin']); }
      if (s.music === 1 && !m.over) tune(s, 'set', [{ raid: m.zone === 0 || m.zone === 1, late: !!m.late }]);
      // THE END ON SCREEN (E4): the session's end follows the view's (the gate falls on screen first, END_WAIT s at most)
      if (m.over && s.overT == null && s.view.overAt != null) {
        s.overT = s.t;
        const st = call('stats', s);
        s.stats = Array.isArray(st) ? st.slice(0, 2).map((x) => (x == null ? '' : String(x))) : null;
        // hosted: the result, host.onEnd once and a buttons function, on this frame (never from draw)
        if (s.host && !s.host.ended) hostEnd(s);
        // run 1: the music's end (a win, a loss, or a draw's fade)
        if (s.music === 1) { s.music = 2; tune(s, 'match', ['end', m.over.winner === 0 ? true : m.over.winner === 1 ? false : null]); }
      }
      // run 1: your hand now, so a card played by the next step is found in the slot it left (FEEL.fly)
      if (FEEL.fly.on) s.hand = handOf(s.m);
      hintStep(s, dt);
      call('step', s, dt);
      TWC.fx.step(s.fx, dt);
    }
    // Run 1, the session's part of one fresh event: your deal's sounds (deal per new card, DEAL_GAP s apart as the dock flips them,
    // and rare for a rare one) and a played card's flight (FEEL.fly: yours from its slot, the Rival's from its chip, to that gate).
    function feelEvent(s, e) {
      if (e.type === 'deal' && e.side === 0 && Array.isArray(e.cards)) {
        if (s.view.sound !== true) return;
        let n = 0;
        for (let i = 0; i < e.cards.length && i < 3; i++) {
          const c = e.cards[i];
          if (!c || e.kept === i) continue;
          const o = { delay: DEAL_GAP * n++ };
          sfx(s.view, 'deal', o);
          if (rarity(c, s.m) === 'rare') sfx(s.view, 'rare', o);
        }
      } else if (e.type === 'cardPlayed' && typeof e.card === 'string' && FEEL.fly.on) {
        // SHOWN AHEAD: your play that already flies (sent with s.ahead) starts no second tile
        if (s.ahead && e.side !== 1 && aheadShown(s, e)) return;
        const side = e.side === 1 ? 1 : 0, F = FEEL.fly;
        let from = RIVAL_CHIP;
        if (side === 0) {
          const slot = Array.isArray(s.hand) ? s.hand.indexOf(e.card) : -1, at = slot >= 0 && typeof cfg.slotAt === 'function' ? cfg.slotAt(slot) : null;
          from = at && Number.isFinite(at.x) && Number.isFinite(at.y) ? at : SLOT_AT[slot >= 0 ? slot : 1];
        }
        const to = GATE[side];
        s.view.flies.push({ card: e.card, big: !!e.big, side, t0: s.view.time, dur: F.dur, pop: F.pop, arc: F.arc, x0: from.x, y0: from.y, x1: to.x, y1: to.y + (side === 0 ? -10 : 10) });
      }
    }
    // your three slots now (null for an empty one), or null when the match has no dock for you
    function handOf(m) {
      try { const dk = TWC.slots.dockOf(m, 0); return dk && Array.isArray(dk.slots) ? dk.slots.slice(0, 3) : null; } catch (e) { return null; }
    }
    // a music call (TWC.slotsTune[name](...args)) when this session's view sounds and the script is loaded; a side effect only
    function tune(s, name, args) {
      const T = TWC.slotsTune;
      if (s.view.sound !== true || !T || typeof T[name] !== 'function') return;
      try { T[name].apply(T, args); } catch (e) { /* music never stops the game */ }
    }
    function hintStep(s, dt) {
      const Hs = s.hint, live = s.started && !s.m.over;
      Hs.cool = Math.max(0, Hs.cool - dt);
      let w = live ? call('hints', s) : null;
      if (!w || typeof w !== 'object' || typeof w.text !== 'string' || !w.text) w = null;
      const key = w ? String(w.id != null ? w.id : w.text) : null;
      const ky = yOf(s.view.lineShown);
      let c = Hs.cur;
      if (c) {
        c.age += dt;
        const same = key === c.key;
        if (same) c.h = w;
        if (c.out == null && (!live || c.age >= c.dur || (!same && c.age >= HINT_MIN))) c.out = c.age;
        if (c.out != null && c.age - c.out >= HINT_FADE) { Hs.ended[c.key] = s.t; Hs.cur = c = null; Hs.cool = HINT_GAP; }
      }
      if (!c && w && Hs.cool <= 0) {
        const cnt = Hs.counts[key] || 0, max = typeof w.max === 'number' ? w.max : 2;
        const again = typeof w.again === 'number' ? w.again : 12, last = Hs.ended[key];
        if (cnt < max && (last == null || s.t - last >= again)) {
          Hs.counts[key] = cnt + 1;
          Hs.cur = c = { key, h: w, age: 0, out: null, dur: typeof w.dur === 'number' ? w.dur : 5, y: slotFor(ky), to: null, moveAt: 0, inAt: -9 };
        }
      }
      if (c) {
        // the line came near: fade out here and back in at the farthest slot (never slide across the line)
        if (c.to == null && Math.abs(ky - c.y) < BUBBLE_CLEAR) {
          const ny = slotFor(ky);
          if (Math.abs(ky - ny) > Math.abs(ky - c.y) + 4) { c.to = ny; c.moveAt = c.age; }
        }
        if (c.to != null && c.age - c.moveAt >= HINT_MOVE) { c.y = c.to; c.to = null; c.inAt = c.age; }
      }
    }
    function playAgain(s) {
      const n = fresh(s.seed + 1, true, s.rival, true);
      for (const k of Object.keys(s)) delete s[k];
      Object.assign(s, n);
      begin(s);
      s.swallow = true; s.ptr.down = true;
    }
    function pickChip(s, c) {
      if (c.id !== s.rival) s.pickT = s.t;
      s.rival = c.id;
      const r = c.rect;
      TWC.fx.ring(s.fx, r.x + r.w / 2, r.y + r.h / 2, 34, 'gold');
    }
    function onPointer(s, type, x, y) {
      if (!s || !s.m) return;
      x = num(x, -1); y = num(y, -1);
      if (type === 'down') { s.ptr.down = true; s.ptr.x = x; s.ptr.y = y; s.ptr.id = null; s.ptr.t0 = s.t; }
      else if (type === 'move') { s.ptr.x = x; s.ptr.y = y; }
      else if (type === 'up') s.ptr.down = false;
      if (s.capture) return;
      // run 1: a touch may open the page's audio (safe to repeat; it resumes a suspended context)
      if (type === 'down' && s.view.sound === true && TWC.slotsSfx && typeof TWC.slotsSfx.unlock === 'function') {
        try { TWC.slotsSfx.unlock(); } catch (e) { /* no audio */ }
      }
      if (!s.started) {
        if (type !== 'down') return;
        const c = chipAt(PICK.start, x, y);
        if (c) { pickChip(s, c); sfx(s.view, 'tap'); return; }
        if (inRect(x, y, PLAY_BTN)) { begin(s); s.swallow = true; TWC.fx.ring(s.fx, x, y, 26, 'white'); sfx(s.view, 'tap'); }
        return;
      }
      if (s.swallow) { if (type === 'up') s.swallow = false; return; }
      if (s.m.over) {
        // a host that draws its own card (card: false): every touch is ignored once over (no tap, no onButton, no restart)
        if (hostCard(s)) return;
        if (type !== 'down' || s.overT == null || s.t - s.overT < CARD_READY) return;
        if (s.host) {
          // hosted: a host button calls host.onButton; with none, 'again' restarts (seed + 1, still hosted), except when driven
          // (the driver owns the match: no restart here); nothing else
          const hb = s.host.buttons.find((b) => inRect(x, y, b.rect));
          if (!hb) return;
          sfx(s.view, 'tap');
          if (s.host.onButton) hostCall(s, s.host.onButton, [hb.id, s.host.result || hostResult(s)]);
          else if (hb.id === 'again' && !s.host.driver) playAgain(s);
          return;
        }
        const c = chipAt(PICK.card, x, y);
        if (c) { pickChip(s, c); sfx(s.view, 'tap'); return; }
        if (inRect(x, y, CARD.btn)) { sfx(s.view, 'tap'); playAgain(s); }
        return;
      }
      call('onPointer', s, type, x, y);
    }
    // Run 2, step 4 (THE LOOKS in the header): with looks worn the whole frame is drawn in A's (your look's) theme, the engine's look
    // set to it for the frame (again after the view, whose figures adopt each side's theme) and the look found put back after it.
    // With nothing worn: sframe exactly as before, no TWC.setLook. THE UI: with looks worn and a UI style in force, the frame is drawn
    // in the UI style's theme instead of A's, with the same TWC.setLook handling.
    function sdraw(ctx, s, th) {
      th = th && th.c ? th : TWC.themes.toy;
      const wt = wornTheme(), lt = wt ? uiNow() || wt : null;
      if (!lt) { sframe(ctx, s, th, null); return; }
      const was = TWC.look(), t = num(s && s.t, 0), relook = () => TWC.setLook(lt, t);
      relook();
      try { sframe(ctx, s, lt, relook); } finally { TWC.setLook(was, t); }
    }
    function sframe(ctx, s, th, relook) {
      const m = s.m, running = s.started && !m.over;
      // pressed only names a control the mode claimed for this touch (s.ptr.id); a touch on nothing shows nothing
      const o = { pressed: running && s.ptr.down && !s.swallow && s.ptr.id ? s.ptr.id : null, rival: m.over ? s.played : s.rival, you: !!s.started };
      const name = s.host && s.host.name ? s.host.name : null;   // TWC.host.name: shown instead of the style's name
      if (name) o.rivalName = name;
      const extra = call('viewOpts', s);
      if (extra && typeof extra === 'object') for (const k of ['highlight', 'hand', 'pressed']) if (extra[k] !== undefined) o[k] = extra[k];
      o.again = false; o.flies = false;
      draw(ctx, s.view, m, th, o);
      if (relook) relook();   // run 2: the look back to A's theme for everything over the view
      if (cfg.dockBase !== false) drawDockBase(ctx, th);
      if (typeof cfg.drawDock === 'function') { ctx.save(); cfg.drawDock(ctx, s, th); ctx.restore(); }
      drawFlies(ctx, th, s.view);   // Overclock's clock badges land on the dock and the Rival readout, so over them
      // driven: the driver's note (read in step) as one pill under the clock, over the field and under the result card
      if (s.host && s.host.driver && s.host.note) drawNote(ctx, th, s.host.note);
      if (running) { drawTarget(ctx, th, s); drawNope(ctx, th, s); drawBubble(ctx, th, s); }
      // a host that draws its own card (card: false) gets nothing of the card here
      if (m.over && s.overT != null && !hostCard(s)) drawCard(ctx, th, m, (s.t - s.overT - CARD_DELAY) / CARD_IN, { stats: s.stats, rival: s.rival, played: s.played, name, lay: PICK.card, host: s.host || null }, s.t);
      if (!s.started) drawStart(ctx, th, s);
      TWC.fx.draw(ctx, s.fx, th);
      // FLAGS, METEOR AND CLOUD: the Meteors and the clouds over the whole match screen, the dock included, last; none once the
      // result card shows (from the moment drawCard starts drawing it, CARD_DELAY s after s.overT; the same moment with a host's card)
      if (!(m.over && s.overT != null && (s.t - s.overT - CARD_DELAY) / CARD_IN > 0)) drawCastTakes(ctx, th, s.view, m);
    }
    function caption(s) {
      if (!s || !s.m) return '';
      // a host's name (TWC.host.name) stands in for the style's name
      const named = s.host && s.host.name ? s.host.name : null;
      const m = s.m, R = rulesOf(m), nm = named || styleName(s.rival);
      if (!s.started) return (cfg.title ? cfg.title + '. ' : '') + 'Pick a Rival style (now ' + nm + ') and press Play.';
      if (m.over) {
        const o = m.over, word = o.winner === 0 ? 'Victory' : o.winner === 1 ? 'Defeat' : 'Draw';
        return word + ' at ' + fmtClock(o.t) + ' against ' + (named || styleName(s.played)) + '. ' + howText(m) + (s.host ? '' : ' Pick a Rival and Play again.');
      }
      const where = m.zone === 1 ? 'The line is in their zone: your tower is firing on their gate.'
        : m.zone === 0 ? 'The line is in your zone: your gate is under fire.' : 'The line is in the neutral middle.';
      // NO TIME LIMIT (2026-12-08): the live multiplier (lateX)
      const late = m.late ? ' Damage x' + fmtN(lateX(m)) + '.' : R && R.late ? ' Damage x' + fmtN(num(R.late.mult, 2)) + ' from ' + fmtClock(R.late.at) + '.' : '';
      return fmtClock(m.t) + ' against ' + nm + '. ' + where + late;
    }
    function drawStart(ctx, th, s) {
      const D = TWC.draw, pulse = 0.5 + 0.5 * Math.sin(s.t * 4);
      ctx.save();
      ctx.fillStyle = TWC.rgba(TWC.col(th, 'dark'), 0.3);
      ctx.fillRect(0, HUD.h, W, DOCK.y - HUD.h);
      TWC.shape.rrect(ctx, th, START.x, START.y, START.w, START.h, 18, 'panel', { stroke: 'ink', lw: 1 });
      if (cfg.title) D.pill(ctx, th, CX, START_Y.title, String(cfg.title), { size: 15, colourKey: 'gold' });
      D.text(ctx, th, 'Choose your Rival', CX, START_Y.head, { size: 17, weight: 900, colourKey: 'ink', role: 'head', glow: false });
      drawChips(ctx, th, PICK.start, s.rival);
      drawLegend(ctx, th, PICK.start, START_Y.legend);
      drawHow(ctx, th, s.rival, START_Y.how);
      pieceButton(ctx, th, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 'Play', { colourKey: 'you', pulse: 0.25 + 0.45 * pulse, size: 22 });
      if (cfg.startSub) D.text(ctx, th, String(cfg.startSub), CX, START_Y.sub, { size: 12, weight: 800, colourKey: 'ink', alpha: 0.8, maxW: START.w - 36, glow: false });
      ctx.restore();
    }
    return {
      id: typeof cfg.id === 'string' ? cfg.id : 'slots-' + system,
      title: typeof cfg.title === 'string' ? cfg.title : 'Tower slots',
      length: 0,
      create(seed) { return fresh(Math.max(1, Math.round(num(seed, num(cfg.seed, 1)))), false); },
      step, draw: sdraw, onPointer, caption,
      events(s) { return s && Array.isArray(s.log) ? s.log.slice(-4) : []; },
      status, send,
    };
  }

  function drawDockBase(ctx, th) {
    const SK = (th && th.skin) || {}, PC = th && th.pieces;
    if (PC && PC.draw(ctx, 'tray', DOCK.x, DOCK.y, DOCK.w, DOCK.h)) return;   // the pieces: 'tray' is the whole base, shadow and edge
    ctx.save();
    if (SK.tray) {                                    // the skin: a flat tray edge to edge with a soft shadow onto the field
      const dk = TWC.col(th, 'dark');
      ctx.fillStyle = TWC.rgba(dk, 0.10); ctx.fillRect(0, DOCK.y - 5, W, 5);
      ctx.fillStyle = TWC.rgba(dk, 0.14); ctx.fillRect(0, DOCK.y - 2, W, 2);
      ctx.fillStyle = TWC.col(th, 'tray'); ctx.fillRect(DOCK.x, DOCK.y, DOCK.w, DOCK.h);
      ctx.fillStyle = TWC.col(th, 'trayEdge'); ctx.fillRect(0, DOCK.y, W, 2);
      ctx.restore();
      return;
    }
    ctx.fillStyle = th.c.panelDark;
    ctx.fillRect(DOCK.x, DOCK.y, DOCK.w, DOCK.h);
    TWC.shape.rrect(ctx, th, DOCK_IN.x, DOCK_IN.y, DOCK_IN.w, DOCK_IN.h, 14, 'panel', { stroke: 'ink', lw: 0.8 });
    ctx.fillStyle = th.c.ink;
    ctx.fillRect(0, DOCK.y, W, 3);
    ctx.restore();
  }
  function hintAlpha(c) {
    let a = c01(c.age / 0.25);
    if (c.out != null) a *= 1 - c01((c.age - c.out) / HINT_FADE);
    if (c.to != null) a *= 1 - c01((c.age - c.moveAt) / HINT_MOVE);
    else if (c.age - c.inAt < HINT_MOVE) a *= c01((c.age - c.inAt) / HINT_MOVE);
    return a;
  }
  function drawBubble(ctx, th, s) {
    const c = s.hint && s.hint.cur;
    if (!c) return;
    const h = c.h, D = TWC.draw, E = TWC.ease;
    const sub = typeof h.sub === 'string' && h.sub ? h.sub : '';
    const bh = sub ? 48 : 32, bx = BUBBLE.x, bw = BUBBLE.w, by = c.y - bh / 2;
    const pop = c.age < 0.3 ? 0.85 + 0.15 * E.outBack(c.age / 0.3) : 1;
    ctx.save();
    ctx.globalAlpha *= hintAlpha(c);
    ctx.translate(CX, c.y); ctx.scale(pop, pop); ctx.translate(-CX, -c.y);
    const tg = h.target && Number.isFinite(h.target.x) && Number.isFinite(h.target.y) ? h.target : null;
    if (tg) {
      const below = tg.y > c.y, tx = clamp(tg.x, bx + 20, bx + bw - 20), baseY = below ? by + bh - 2 : by + 2;
      const tipY = baseY + (below ? 13 : -13), tipX = tx + clamp((tg.x - tx) * 0.3, -10, 10);
      TWC.shape.poly(ctx, th, [tx - 8, baseY, tx + 8, baseY, tipX, tipY], 'panel', { stroke: 'ink', lw: 0.8 });
    }
    TWC.shape.rrect(ctx, th, bx, by, bw, bh, 12, 'panel', { stroke: 'ink', lw: 0.9 });
    if (sub) {
      D.text(ctx, th, h.text, bx + 14, by + 16, { size: 14, weight: 900, colourKey: 'ink', align: 'left', maxW: bw - 28, role: 'head', glow: false });
      D.text(ctx, th, sub, bx + 14, by + 34, { size: 11, weight: 700, colourKey: 'ink', align: 'left', maxW: bw - 28, alpha: 0.82, glow: false });
    } else {
      D.text(ctx, th, h.text, CX, c.y + 0.5, { size: 14, weight: 900, colourKey: 'ink', maxW: bw - 24, role: 'head', glow: false });
    }
    ctx.restore();
  }
  function drawTarget(ctx, th, s) {
    const c = s.hint && s.hint.cur, tg = c && c.h && c.h.target;
    if (!tg || !Number.isFinite(tg.x) || !Number.isFinite(tg.y)) return;
    const a = hintAlpha(c), P = TWC.path, pulse = Math.sin(s.t * 6);
    ctx.save();
    ctx.globalAlpha *= a;
    P.begin(ctx);
    if (Number.isFinite(tg.w) && Number.isFinite(tg.h) && tg.w > 0 && tg.h > 0) {
      // a wide target (the energy row): a rounded ring round its rect, kept on the canvas
      const pad = 3 + 2 * pulse, x0 = Math.max(5, tg.x - tg.w / 2 - pad), y0 = Math.max(5, tg.y - tg.h / 2 - pad);
      const x1 = Math.min(W - 5, tg.x + tg.w / 2 + pad), y1 = Math.min(H - 5, tg.y + tg.h / 2 + pad);
      P.rrect(ctx, x0, y0, x1 - x0, y1 - y0, Math.min(12, (y1 - y0) / 2));
    } else {
      // a ring that never runs off the canvas (its 7 px stroke included)
      const r = Math.max(10, Math.min(24 + 4 * pulse, tg.x - 4, W - 4 - tg.x, tg.y - 4, H - 4 - tg.y));
      P.circle(ctx, tg.x, tg.y, r);
    }
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.55); ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    if (c.h.hand) {
      const ph = (s.t % 1.1) / 1.1, lift = 9 * (0.5 + 0.5 * Math.cos(ph * TAU)), press = c01(1 - Math.abs(ph - 0.5) / 0.12);
      TWC.draw.hand(ctx, th, tg.x + lift * 0.5, tg.y + lift, press, { alpha: 0.95 * a });
    }
  }
  // A refused input: a shaking red ring round the control and the reason above it (1.1 s).
  function drawNope(ctx, th, s) {
    const n = s.nopeI;
    if (!n) return;
    const k = (s.t - n.t0) / 1.1;
    if (k < 0 || k >= 1) return;
    const P = TWC.path, r = n.rect, dx = Math.sin(k * 48) * 6 * (1 - k);
    ctx.save();
    ctx.globalAlpha *= 1 - k * k;
    ctx.lineJoin = 'round';
    P.begin(ctx); P.rrect(ctx, r.x - 3 + dx, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.strokeStyle = TWC.rgba(th.c.ink, 0.6); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = TWC.col(th, 'hpLow'); ctx.lineWidth = 3; ctx.stroke();
    const rise = 6 * TWC.ease.outCubic(c01(k * 4));
    // a control in the dock gets its pill just above the dock's top edge, clear of the dock's own text and of the
    // "You" pill at the field's bottom right
    TWC.draw.pill(ctx, th, clamp(r.x + r.w / 2 + dx, 70, r.y >= DOCK.y ? W - 120 : W - 70), r.y >= DOCK.y ? DOCK.y - 8 - rise : clamp(r.y - 16 - rise, 16, H - 16), n.text, { size: 12, colourKey: 'hpLow' });
    ctx.restore();
  }
  // The thirteen dealt cards' names as the page says them (the rules carry ids, not names): sheet 6's eight, round two's three, Bombard (2026-12-09)
  // and the Meteor (2026-12-14, dealt on round5).
  const CARD_NAMES = { brute: 'Brute', chargers: 'Chargers', rally: 'Rally', march: 'Quick march', upgrade: 'Tower upgrade', overclock: 'Overclock', giant: 'Giant', spark: 'Spark',
    garrison: 'Guard', gshield: 'Gate shield', barricade: 'Barricade', bombard: 'Bombard', meteor: 'Meteor' };
  function cardName(id) { return CARD_NAMES[id] || (typeof id === 'string' ? id : ''); }
  function logEvent(s, e) {
    if (!e) return;
    const me = e.side === 0, who = me ? 'You' : 'The Rival';
    let str = null;
    switch (e.type) {
      case 'zoneEnter': str = me ? 'Raid: your tower fires on their gate' : 'Raid: the Rival fires on your gate'; break;
      case 'zoneExit': str = me ? 'Your raid ends' : 'Their raid ends'; break;
      case 'gateBroken': str = e.gate === 1 ? 'Their gate breaks' : 'Your gate breaks'; break;
      case 'timeUp': str = 'Time up'; break;
      // NO TIME LIMIT (2026-12-08): the step's own multiplier ('Double damage from now on' at 2, as before)
      case 'doubleDamage': { const n = num(e.mult, 2); str = n === 2 ? 'Double damage from now on' : n === 3 ? 'Triple damage from now on' : 'Damage x' + fmtN(n) + ' from now on'; break; }
      // a play that names no card (neither tab has one) gives no line
      case 'cardPlayed':
        if (typeof e.card !== 'string') break;
        str = who + ' played ' + (e.big ? 'a big ' : '') + cardName(e.card) + (e.rarity && e.rarity !== 'common' ? ' (' + e.rarity + ')' : '');
        break;
      case 'garrison': str = (me ? 'Your guards at the gate: ' : 'Rival guards at the gate: ') + fmtN(e.count); break;
      case 'shield': str = (me ? 'Your gate shield: ' : 'Their gate shield: ') + fmtN(e.shield); break;
      case 'lock': if (me) str = num(e.slot, -1) >= 0 && typeof e.card === 'string' ? 'You locked ' + cardName(e.card) : 'Lock released'; break;
      case 'guards':
        if (num(e.count, 0) < num(e.was, 0) && num(e.count, 0) === 0) str = me ? 'Your guards go home' : 'Rival guards go home';
        else if (num(e.count, 0) > num(e.was, 0)) str = (me ? 'Your guards out: ' : 'Rival guards out: ') + e.count;
        break;
      case 'reroll': str = who + (num(e.cost, 0) > 0 ? ' re-rolled for ' + fmtN(e.cost) : ' re-rolled for free'); break;
      case 'yank':
        str = e.blocked ? (me ? 'A Barricade stopped your charger' : 'Your Barricade stopped their charger')
          : (me ? 'Your charger yanked the line ' : 'Their charger yanked the line ') + fmtN(e.amount);
        break;
      case 'spark': str = (me ? 'Your Spark hit ' : 'Their Spark hit ') + (Array.isArray(e.hits) ? e.hits.length : 0); break;
      case 'upgrade':
        str = Number.isFinite(e.shots) && e.shots > 1 ? (me ? 'Your tower now fires ' : 'Their tower now fires ') + fmtN(e.shots) + ' shots'
          : (me ? 'Your tower is now level ' : 'Their tower is now level ') + fmtN(e.level);
        break;
      // guardHit (round three's guards striking) gives no line on purpose: it fires every 0.6 s a side
      default: break;
    }
    if (!str) return;
    s.log.push(fmtClock(e.t) + ' ' + str);
    if (s.log.length > 8) s.log.shift();
  }

  /* ------------------------------------------------------------------ the preview: two bots, three times real speed */
  const PREVIEW_SPEED = 3;
  const preview = {
    id: 'slots-view-preview', title: 'Tower slots: two bots', length: 30,
    create(seed) {
      seed = Math.max(1, Math.round(num(seed, 1)));
      const P = TWC.slots, m = P ? P.create({ system: 'base', seed }) : null;
      return { t: 0, seed, m, view: create(m, { seed, dock: false }), bots: m ? [P.makeBot(m, 'human', 0), P.makeBot(m, DEFAULT_STYLE, 1)] : [], acc: 0 };
    },
    step(s, dt) {
      dt = clamp(num(dt, 0), 0, 0.25);
      s.t += dt;
      const m = s.m, P = TWC.slots;
      if (m && P && !m.over) {
        s.acc += dt * PREVIEW_SPEED;
        const td = tickDt(m);
        let n = 0;
        while (s.acc >= td - 1e-9 && !m.over && n < 20) {
          const pv = P.publicView(m);   // as runMatch: one view per tick for both bots, each with its own dock
          for (const b of s.bots) b.think(P.sideView(m, b.side, pv));
          P.step(m);
          s.acc -= td; n++;
        }
      }
      update(s.view, m, dt);
    },
    draw(ctx, s, th) { draw(ctx, s.view, s.m, th, { dock: false, again: true, rival: DEFAULT_STYLE, stats: ['Two bots: a first-timer model and Mix'] }); },
    caption(s) {
      const m = s.m;
      if (!m) return 'Tower slots: the rules are not loaded.';
      if (m.over) return (m.over.winner === 0 ? 'The bottom bot wins' : m.over.winner === 1 ? 'The top bot wins' : 'A draw') + ' at ' + fmtClock(m.over.t) + '.';
      return 'Two bots play Base at three times speed, ' + fmtClock(m.t) + '.';
    },
    events(s) { return s && s.m ? [fmtClock(s.m.t), String(s.m.events.length)] : []; },
  };

  /* ------------------------------------------------------------------ the pieces: a button, a bar and a pill that try th.pieces first */
  // Each takes TWC.draw's own arguments. With th.pieces it asks for its piece before touching the context; when the piece drew it
  // lays the parts that stay in code on top, and when the answer is no (or there are no pieces) it makes exactly the engine call it
  // stands for, with the same arguments, so a theme without pieces draws as before. The geometry is the engine's (engine.js,
  // draw.button, draw.bar and draw.pill).
  function k01(v) { return v === true ? 1 : c01(v); }
  // pieceButton: only a plain 'you' button (no icon, picture, padlock or cost) asks for 'button'. The piece is the body: the face over
  // its lip and the shadow, in the rectangle the engine's face and lip cover (x, y + press travel, w, h - press travel), grown about
  // the button's middle as the engine grows it with the pulse. On top, in code: the pulse ring, the label (white, outlined, 'head', at
  // the engine's size and place) and the dim.
  function pieceButton(ctx, th, x, y, w, h, label, o) {
    const PC = th && th.c ? th.pieces : null, oo = o || {};
    const plain = (oo.colourKey || 'you') === 'you' && !oo.icon && !oo.art && !oo.locked && (oo.cost == null || oo.cost === '');
    if (PC && plain) {
      const bx = num(x, 0), by = num(y, 0), bw = Math.max(12, num(w, 100)), bh = Math.max(12, num(h, 44));
      const pulse = c01(oo.pulse), pr = k01(oo.pressed), dimK = k01(oo.dim), g = 1 + 0.05 * pulse;
      const lip = th.flat ? 0 : 5, pp = lip * pr, cx = bx + bw / 2, cy = by + bh / 2;
      if (PC.draw(ctx, 'button', cx - g * bw / 2, cy + g * (pp - bh / 2), g * bw, g * (bh - pp))) {
        const R = Math.min(num(th.r, 10) + 2, bh / 2.5), P = TWC.path;
        ctx.save();
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.translate(cx, cy); ctx.scale(g, g);
        if (pulse > 0) {
          const rk = TWC.col(th, th.flat ? 'you' : 'gold');
          ctx.save();
          P.begin(ctx); P.rrect(ctx, -bw / 2 - 5, -bh / 2 - 5, bw + 10, bh + 10, R + 5);
          ctx.strokeStyle = TWC.rgba(rk, pulse); ctx.lineWidth = 4;
          ctx.shadowColor = rk; ctx.shadowBlur = 12 * pulse * (th.flat ? 1 : num(th.aura, 1));
          ctx.stroke();
          ctx.restore();
        }
        const str = label == null ? '' : String(label), fs = clamp(num(oo.size, Math.min(16, bh * 0.4)), 6, 40);
        if (str) TWC.draw.text(ctx, th, str, 0, -lip / 2 + pp + 0.5, { size: fs, weight: 900, colourKey: 'white', outline: true, maxW: bw - 10, role: 'head' });
        if (dimK > 0) {
          P.begin(ctx); P.rrect(ctx, -bw / 2, -bh / 2 + pp, bw, bh - lip, R);
          ctx.fillStyle = TWC.rgba(th.c.dark, 0.5 * dimK); ctx.fill();
        }
        ctx.restore();
        return;
      }
    }
    TWC.draw.button(ctx, th, x, y, w, h, label, o);
  }
  // pieceBar: a meter with no notches and no flash asks for 'bar', the track and its outline in (x, y, w, h). On top, in code: the
  // fill in its key colour, the engine's inset rounded rectangle (and its highlight where the theme has one).
  function pieceBar(ctx, th, x, y, w, h, frac, key, o) {
    const PC = th && th.c ? th.pieces : null;
    if (PC && !(o && (Array.isArray(o.notches) || c01(o.flash) > 0))) {
      const bx = num(x, 0), by = num(y, 0), bw = Math.max(0, num(w, 0)), bh = Math.max(2, num(h, 8));
      if (PC.draw(ctx, 'bar', bx, by, bw, bh)) {
        const f = c01(frac), R = bh / 2, ins = Math.min(2, bh * 0.2), P = TWC.path;
        if (f > 0 && bw > 2 * ins) {
          const c = TWC.col(th, key || 'hp'), fw = (bw - 2 * ins) * f;
          ctx.save();
          ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          if (th.flat && th.glow) { ctx.shadowColor = c; ctx.shadowBlur = th.glow * 0.7; }
          P.begin(ctx); P.rrect(ctx, bx + ins, by + ins, fw, bh - 2 * ins, R - ins); ctx.fillStyle = c; ctx.fill();
          ctx.restore();
          if (th.hilite && bh >= 8 && fw > 6) {
            ctx.save();
            P.begin(ctx); P.rrect(ctx, bx + ins + 2, by + ins + 1, fw - 4, (bh - 2 * ins) * 0.35, (bh - 2 * ins) * 0.17);
            ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
            ctx.restore();
          }
        }
        return;
      }
    }
    TWC.draw.bar(ctx, th, x, y, w, h, frac, key, o);
  }
  // A 2D context for measuring a pill's label before the drawing context is touched (asking for the piece must come first). Made once;
  // null where no canvas can be made (node), and then the drawing context's own measureText is read with the font it has.
  let measurer;
  function measureCtx() {
    if (measurer !== undefined) return measurer;
    measurer = null;
    try {
      const G = globalThis;
      const cv = typeof G.OffscreenCanvas === 'function' ? new G.OffscreenCanvas(4, 4) : null;
      const mc = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
      if (mc && typeof mc.measureText === 'function') measurer = mc;
    } catch (e) { measurer = null; }
    return measurer;
  }
  // piecePill: only a plain pill (no colourKey) asks for 'pill'. The piece is the body in the engine's pill rectangle (height
  // round(size + 12), the engine's padding, icon radius, minW and align). On top, in code: the icon and the text in ink (or
  // textKey). Returns the pill's width, as draw.pill does.
  function piecePill(ctx, th, x, y, label, o) {
    const PC = th && th.c ? th.pieces : null, oo = o || {};
    if (PC && !oo.colourKey) {
      const str = label == null ? '' : String(label), size = clamp(num(oo.size, 14), 6, 64);
      const mc = measureCtx();
      if (mc) TWC.font(mc, size, 800, th);
      const tw = str ? (mc || ctx).measureText(str).width : 0;
      const hgt = Math.round(size + 12), pad = hgt * 0.42, ir = size * 0.6;
      const hasIcon = typeof oo.icon === 'string' && oo.icon.length > 0;
      const pw = Math.max(num(oo.minW, 0), tw + pad * 2 + (hasIcon ? ir * 2 + (str ? 5 : 0) : 0));
      const px = num(x, 0), py = num(y, 0);
      const cx = oo.align === 'left' ? px + pw / 2 : oo.align === 'right' ? px - pw / 2 : px;
      const a = c01(num(oo.alpha, 1));
      if (PC.draw(ctx, 'pill', cx - pw / 2, py - hgt / 2, pw, hgt, typeof oo.alpha === 'number' ? { alpha: a } : undefined)) {
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.lineJoin = 'round';
        let tx = cx - (pw - pad * 2) / 2;
        if (hasIcon) { TWC.draw.icon(ctx, th, oo.icon, tx + ir, py, ir, oo.iconKey); tx += ir * 2 + 5; }
        if (str) TWC.draw.text(ctx, th, str, tx + tw / 2, py + 0.5, { size, weight: 800, colourKey: oo.textKey || 'ink', outline: false });
        ctx.restore();
        return pw;
      }
    }
    return TWC.draw.pill(ctx, th, x, y, label, o);
  }

  /* ------------------------------------------------------------------ kit: card pictures and rarity, shared with the dock */
  // rarity(cardId, match?) -> 'common' | 'uncommon' | 'rare', from the match's rules (else the rules file's)
  function rarity(id, m) { const r = cardRule(m, id).rarity; return r === 'uncommon' || r === 'rare' ? r : 'common'; }
  // The palette key of a rarity's rim: common plain ink, uncommon crystal (purple), rare gold.
  function rarityKey(r) { return r === 'rare' ? 'gold' : r === 'uncommon' ? 'crystal' : 'ink'; }
  // rim(ctx, rect, rarity, t, th?, radius?): a card's rarity rim drawn ON the rect's edge (draw the card first). common: a
  // plain thin ink edge; uncommon: a thick crystal rim; rare: a thick gold rim and a slow shine that sweeps across the
  // card every 2.6 s of t (pass a clock that advances in step, e.g. s.t). Pure.
  function rim(ctx, rect, r, t, th, radius) {
    if (!ctx || !rect) return;
    th = th && th.c ? th : TWC.look();
    const x = num(rect.x, 0), y = num(rect.y, 0), w = Math.max(4, num(rect.w, 40)), h = Math.max(4, num(rect.h, 40));
    const rad = clamp(num(radius, 10), 0, Math.min(w, h) / 2), P = TWC.path, key = rarityKey(r);
    ctx.save();
    ctx.lineJoin = 'round';
    if (r === 'rare') {
      // the shine: a pale diagonal band crossing the card, clipped to it
      const u = (((num(t, 0) % 2.6) + 2.6) % 2.6) / 2.6, bx = x - 30 + u * (w + 60);
      ctx.save();
      P.begin(ctx); P.rrect(ctx, x, y, w, h, rad); ctx.clip();
      P.begin(ctx); P.poly(ctx, [bx - 8, y + h + 4, bx + 6, y + h + 4, bx + 26, y - 4, bx + 12, y - 4]);
      ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.fill();
      ctx.restore();
    }
    P.begin(ctx); P.rrect(ctx, x, y, w, h, rad);
    if (r === 'rare' || r === 'uncommon') {
      ctx.strokeStyle = TWC.rgba(th.c.ink, 0.85); ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = TWC.col(th, key); ctx.lineWidth = r === 'rare' ? 4.5 : 4; ctx.stroke();
      if (r === 'rare') {
        // a bright glint riding the rim with the shine
        const u = (((num(t, 0) % 2.6) + 2.6) % 2.6) / 2.6, gx = clamp(x + u * w, x + rad, x + w - rad);
        P.begin(ctx); P.circle(ctx, gx, y, 2.6); ctx.fillStyle = TWC.col(th, 'white'); ctx.fill();
      }
    } else {
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }
  // THE UI: the cards whose picture is a figure, and the look a card picture of side sk ('you' or 'foe') is drawn from: worn().you or
  // worn().them while looks are worn and a UI style is in force (TWC.slotsPacks.worn and ui behind typeof guards), else null.
  const CARD_FIGURES = { brute: true, giant: true, chargers: true, garrison: true, upgrade: true };
  function cardLook(sk) {
    const SP = TWC.slotsPacks;
    if (!SP || typeof SP.worn !== 'function' || !uiNow()) return null;
    const w = SP.worn();
    if (!w || typeof w !== 'object' || !w.you || typeof w.you !== 'object' || !w.them || typeof w.them !== 'object') return null;
    return sk === 'foe' ? w.them : w.you;
  }
  // One of TWC.slotsPacks.draw's helpers for a card picture, or null.
  function cardDraw(name) {
    const SP = TWC.slotsPacks, PD = SP && SP.draw && typeof SP.draw === 'object' ? SP.draw : null;
    return PD && typeof PD[name] === 'function' ? PD[name] : null;
  }
  // cardIcon(ctx, cardId, x, y, size, th?, side?): the card's small picture centred on x, y in a box about size px
  // square. Brute: the brute; Giant: a bigger brute with a crown; Chargers: two runners; Rally: a gold banner with "x2"
  // (the rules' multiplier); Quick march: the boot gem; Tower upgrade: a War Tower with a gold up arrow; Overclock: a
  // gold clock with a bolt; Spark: a lightning bolt; Garrison, Gate shield, Barricade (round two's three). side 'you' (default) or
  // 'foe' colours the figures. big true: the big version's picture (brute, giant and spark a size bigger, chargers as two bigger
  // runners); the purple flame behind it is the caller's (kit.flame, drawn first).
  // THE UI (in the header): while looks are worn and a UI style is in force, the figure pictures (brute, giant, chargers, garrison's
  // guard, upgrade's tower) come from the look of the side asked for (cardLook) through TWC.slotsPacks.draw, top false, shadow false,
  // phase 0, at the engine picture's scale and place; a helper that returns false leaves the engine's picture in that look's theme
  // (fth). The symbol parts and every other card stay in th. Otherwise (nothing worn, or no UI in force) exactly as before.
  function cardIcon(ctx, id, x, y, size, th, side, big) {
    if (!ctx) return;
    th = th && th.c ? th : TWC.look();
    x = num(x, 0); y = num(y, 0);
    let z = Math.max(6, num(size, 32));
    const sk = side === 'foe' || side === 1 ? 'foe' : 'you', D = TWC.draw, P = TWC.path;
    if (big === true && (id === 'brute' || id === 'giant' || id === 'spark')) z *= 1.2;
    const L = CARD_FIGURES[id] ? cardLook(sk) : null, fth = L ? lookTh(L, th) : th;
    // fig(name, ...args): the pack helper with L, true when it drew (never called without a look)
    const fig = (name, ...a) => { if (!L) return false; const fn = cardDraw(name); return !!fn && fn(ctx, L, ...a) === true; };
    const plain = { top: false, phase: 0, shadow: false };
    ctx.save();
    switch (id) {
      case 'brute': {
        const sc = z / 40, by = y - z * 0.04;
        if (fig('unit', 'brute', x, by + BODY.brute * sc, Object.assign({ scale: sc }, plain))) break;
        D.unit(ctx, fth, 'brute', x, by, { side: sk, scale: sc, phase: 0 });
        break;
      }
      case 'giant': {
        const sc = z / 31, by = y + z * 0.04;
        // the sheet's Giant wears its crown in its cells (pack-page.js drawFigure), so the crown is drawn only on the engine's path
        if (fig('unit', 'giant', x, by + BODY.giant * sc, Object.assign({ scale: sc }, plain))) break;
        D.unit(ctx, fth, 'brute', x, by, { side: sk, scale: sc, phase: 0 });
        ctx.translate(x, by); ctx.scale(sc, sc);
        P.begin(ctx); P.poly(ctx, [-8, -12, -8, -19, -4, -15, 0, -21, 4, -15, 8, -19, 8, -12]);
        TWC.paint(ctx, fth, 'gold', { lw: 0.6 });
        break;
      }
      case 'chargers': {
        // two runners; big: the same two, a size bigger (round two's big Chargers are two big sprinters)
        const k = big === true ? 1.3 : 1, sc = (z / 34) * k;
        for (const dx of [-0.2, 0.2]) {
          const cx = x + dx * k * z, cy = y + (dx < 0 ? 0.06 : -0.06) * z;
          if (fig('unit', 'charger', cx, cy + BODY.charger * sc, Object.assign({ scale: sc }, plain))) continue;
          D.unit(ctx, fth, 'runner', cx, cy, { side: sk, scale: sc, phase: 0 });
        }
        break;
      }
      // sheet 7, round two's three
      case 'garrison': {
        // a guard behind his big shield, a gold "+" badge at his shoulder; from a look: its guard with his body's centre 3 x k above
        // the old drawing's origin (the old helmet sits 5 and the shield 3 above the field figure's places), feet BODY.guard x k below
        const k = z / 34;
        if (fig('guard', x - 2 * k, y - 2 * k + BODY.guard * k, Object.assign({ scale: k }, plain))) {
          ctx.translate(x - 2 * k, y + 1 * k); ctx.scale(k, k); ctx.translate(0, -3);
        } else {
          ctx.translate(x - 2 * k, y + 1 * k); ctx.scale(k, k);
          P.begin(ctx); P.circle(ctx, 0, -6, 9.5); TWC.paint(ctx, fth, 'iron');
          P.begin(ctx); P.arc(ctx, 0, -6, 9.5, PI + 0.35, -0.35, false, false); P.close(ctx); TWC.paint(ctx, fth, 'ironDark', { lw: 0.8 });
          P.begin(ctx); P.poly(ctx, [-3.5, -15, -1, -24, 3, -23, 3.5, -15]); TWC.paint(ctx, fth, sk, { lw: 0.7 });
          ctx.translate(0, -3);
          P.begin(ctx); kitePath(P, ctx); TWC.paint(ctx, fth, sk, { lw: 1 });
          P.begin(ctx); P.seg(ctx, 0, 0, 0, 15); P.seg(ctx, -9, 5, 9, 5);
          ctx.strokeStyle = TWC.col(fth, sk + 'Light'); ctx.lineWidth = 3; ctx.stroke();
        }
        TWC.shape.circle(ctx, th, 13, -14, 6, 'gold', { lw: 0.7 });
        D.text(ctx, th, '+', 13, -14, { size: 11, weight: 900, colourKey: 'white', outline: true, glow: false });
        break;
      }
      case 'gshield': {
        // the blue shield plate with a light cross
        const k = z / 30;
        ctx.translate(x, y - 10 * k); ctx.scale(k, k);
        P.begin(ctx); kitePath(P, ctx); TWC.paint(ctx, th, SHIELD_KEY, { lw: 1 });
        P.begin(ctx); P.seg(ctx, 0, 0, 0, 15); P.seg(ctx, -9, 5, 9, 5);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.stroke();
        TWC.hilite(ctx, th, -8, 2, 2, 1.6);
        break;
      }
      case 'barricade': {
        // a timber palisade: five sharpened stakes and a cross plank
        const k = z / 32;
        ctx.translate(x, y); ctx.scale(k, k);
        P.begin(ctx);
        for (let i = -2; i <= 2; i++) P.poly(ctx, [i * 6.5 - 3, 11, i * 6.5 - 3, -5, i * 6.5, -11, i * 6.5 + 3, -5, i * 6.5 + 3, 11]);
        TWC.paint(ctx, th, 'wood', { lw: 0.7 });
        TWC.shape.rrect(ctx, th, -16, 1, 32, 5, 2, 'woodDark', { lw: 0.7 });
        TWC.shape.rrect(ctx, th, -15, 10, 30, 3.5, 1.5, sk, { lw: 0.6 });
        break;
      }
      case 'rally': {
        const k = z / 32;
        P.begin(ctx); P.seg(ctx, x - 9 * k, y + 13 * k, x - 9 * k, y - 13 * k); TWC.chunk(ctx, th, 'woodDark', Math.max(1.5, 2.2 * k));
        P.begin(ctx); P.poly(ctx, [x - 9 * k, y - 13 * k, x + 13 * k, y - 8 * k, x - 9 * k, y + 2 * k]); TWC.paint(ctx, th, 'gold', { lw: 0.7 });
        D.text(ctx, th, 'x' + fmtN(rallyX(null)), x + 4 * k, y + 8 * k, { size: Math.max(6, 11 * k), weight: 900, colourKey: 'white', outline: true });
        break;
      }
      case 'march': D.gem(ctx, th, 'boot', x, y, z * 0.95); break;
      case 'upgrade': {
        const k = z / 32;
        if (!fig('tower', x - 3 * k, y + 13 * k, Object.assign({ scale: 0.42 * k, stage: 2 }, plain))) D.tower(ctx, fth, 'cannon', x - 3 * k, y + 13 * k, { side: sk, stage: 2, scale: 0.42 * k, phase: 0 });
        P.begin(ctx); P.poly(ctx, [x + 9 * k, y - 13 * k, x + 15 * k, y - 5 * k, x + 11.5 * k, y - 5 * k, x + 11.5 * k, y + 3 * k, x + 6.5 * k, y + 3 * k, x + 6.5 * k, y - 5 * k, x + 3 * k, y - 5 * k]);
        TWC.paint(ctx, th, 'gold', { lw: 0.6 });
        break;
      }
      case 'overclock':
        D.icon(ctx, th, 'clock', x - z * 0.06, y + z * 0.04, z * 0.34, 'gold');
        D.icon(ctx, th, 'bolt', x + z * 0.26, y - z * 0.22, z * 0.2);
        break;
      case 'spark': D.icon(ctx, th, 'bolt', x, y, z * 0.44); break;
      case 'bombard': {
        // BOMBARD (2026-12-09): an iron cannonball with a lit fuse and a gold burst of eight rays behind it, up and to the right
        const k = z / 32;
        ctx.translate(x, y); ctx.scale(k, k);
        P.begin(ctx);
        for (let i = 0; i < 8; i++) {
          const a = i * PI / 4, r0 = 7, r1 = i % 2 ? 13 : 16, bx = 5, by = -5;
          P.poly(ctx, [bx + Math.cos(a - 0.2) * r0, by + Math.sin(a - 0.2) * r0, bx + Math.cos(a) * r1, by + Math.sin(a) * r1, bx + Math.cos(a + 0.2) * r0, by + Math.sin(a + 0.2) * r0]);
        }
        TWC.paint(ctx, th, 'gold', { lw: 0.7 });
        P.begin(ctx); P.circle(ctx, -3, 3, 9.5); TWC.paint(ctx, th, 'ironDark', { lw: 1 });
        P.begin(ctx); P.circle(ctx, -6, 0, 2.6); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
        P.begin(ctx); P.seg(ctx, 2, -4, 5, -7); TWC.chunk(ctx, th, 'woodDark', 2);
        break;
      }
      case 'meteor': {
        // METEOR (2026-12-14, dealt on round5): a rock falling down and to the right, a red flame tail with a gold core streaming up and to
        // the left behind it, and a pale highlight on the rock
        const k = z / 32;
        ctx.translate(x, y); ctx.scale(k, k);
        P.begin(ctx); P.poly(ctx, [10, -2, 3, -8, -2, -7, -15, -15, -7, -2, -8, 3, -2, 10]); TWC.paint(ctx, th, 'hpLow', { lw: 0.7 });
        P.begin(ctx); P.poly(ctx, [7, 0, 1, -5, -10, -10, -5, 1, 0, 7]); TWC.paint(ctx, th, 'gold', { lw: 0.6 });
        P.begin(ctx); P.poly(ctx, [4, -4, 10, -1.5, 12, 4, 9.5, 10, 4, 12, -1.5, 9.5, -3.5, 3.5, -1, -1.5]); TWC.paint(ctx, th, 'stoneDark', { lw: 1 });
        P.begin(ctx); P.circle(ctx, 7, 7, 1.8); TWC.paint(ctx, th, 'stone');
        P.begin(ctx); P.circle(ctx, 2, 2, 2.2); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
        break;
      }
      default: P.begin(ctx); P.circle(ctx, x, y, z * 0.25); TWC.paint(ctx, th, 'panelDark', { lw: 0.6 });
    }
    ctx.restore();
  }

  // padlock(ctx, x, y, size, locked, th?) (sheet 7, for the dock's lock tab): a padlock centred on x, y about size px tall.
  // locked: closed, a gold body with the shackle down; open: an iron body, the shackle lifted and swung to the left.
  function padlock(ctx, x, y, size, locked, th) {
    if (!ctx) return;
    th = th && th.c ? th : TWC.look();
    const k = Math.max(6, num(size, 20)) / 22, P = TWC.path;
    ctx.save();
    ctx.translate(num(x, 0), num(y, 0)); ctx.scale(k, k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    P.begin(ctx);
    if (locked) P.arc(ctx, 0, -3, 5.5, PI, TAU, false, false);
    else { P.moveTo(ctx, -5.5, -7); P.arc(ctx, 0, -7, 5.5, PI, TAU, false, false); P.lineTo(ctx, 5.5, -4); }
    ctx.strokeStyle = th.c.ink; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = TWC.col(th, locked ? 'goldDark' : 'iron'); ctx.lineWidth = 2.6; ctx.stroke();
    TWC.shape.rrect(ctx, th, -8, -3, 16, 13, 3, locked ? 'gold' : 'iron', { lw: 0.8 });
    P.begin(ctx); P.circle(ctx, 0, 2.5, 1.8); P.rrect(ctx, -0.9, 2.5, 1.8, 4, 0.8); ctx.fillStyle = th.c.ink; ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ exports */
  function viewTowerX(view, match, side) {
    if (view && view.match === match && view.tw) return view.tw[side].x;
    return match && match.sides ? num(match.sides[side].tower.x, 50) : 50;
  }
  const layout = {
    W, H,
    dock: copy(DOCK), dockInner: copy(DOCK_IN), hud: copy(HUD), clock: copy(CLOCK), rivalBox: copy(RIVAL_BOX),
    lane: { x0: LANE_X0, x1: LANE_X1, cx: CX, w: LANE_W, y0: Y0, y1: Y100 },
    laneXY(x) { return { x: CX, y: yOf(clamp(num(x, 50), 0, 100)) }; },
    yOf, laneOf, edgeX,
    zones: { them: { y0: Y100, y1: EDGE_THEM }, neutral: { y0: EDGE_THEM, y1: EDGE_YOU }, you: { y0: EDGE_YOU, y1: Y0 }, edges: { you: EDGE_YOU, them: EDGE_THEM } },
    labels: { x: GUTTER_R, them: LABEL_Y.them, neutral: LABEL_Y.mid, you: LABEL_Y.you },
    gate: GATE.map((p) => ({ x: p.x, y: p.y })),
    gateRect(side) { return copy(GATE_RECT[side === 1 ? 1 : 0]); },
    gateOut: GATE_OUT.slice(),
    // sheet 7: the Gate shield's bar, the guard posts (per side, in the order they fill) and the rects round each pair, the
    // Barricade's wall span and ring
    shieldBar(side) { return copy(SHIELD_BAR[side === 1 ? 1 : 0]); },
    posts: [0, 1].map((s) => POST_X.map((x) => ({ x, y: POST_FEET[s] }))),
    postsRect(side) { return POST_RECTS[side === 1 ? 1 : 0].map(copy); },
    // dy: only where a blocked charger bounces (px on the wall owner's side of the line); back: the wall's px behind its tower
    barricade: { x0: BAR_X[0], x1: BAR_X[1], dy: BAR_DY, back: BAR_BACK, ring: { x: BAR_RING.x, r: BAR_RING.r } },
    buffTimers: [0, 1].map((s) => ({ x: BUFF_ICON[s].x, y: BUFF_ICON[s].y, r: BUFF_R, step: 27 })),
    flyTo: FLY_TO.map((p) => ({ x: p.x, y: p.y })),
    pushTag: { x: TAG_X, yMin: TAG_Y[0], yMax: TAG_Y[1] },
    pinBolts: PIN_BOLT.slice(),
    start: copy(START), play: copy(PLAY_BTN),
    card: Object.assign(copy(CARD), { btn: copy(CARD.btn) }), again: copy(CARD.btn),
    bubble: { x: BUBBLE.x, w: BUBBLE.w, slots: BUBBLE.slots.slice() },
    knot(view) { return yOf(view && Number.isFinite(view.lineShown) ? view.lineShown : 50); },
    tower(view, match, side) {
      const s = side === 1 ? 1 : 0, y = yOf(viewTowerX(view, match, s));
      const k = (view && view.match === match && view.tw ? towerScale(view.tw[s].shown) : towerScale(levelOf(match, s))) / TS;
      return { x: CX, y, mid: y - 18 * k, top: y - 40 * k };
    },
    front(view, match, side) {
      const s = side === 1 ? 1 : 0, line = view && Number.isFinite(view.lineShown) ? view.lineShown : match && Number.isFinite(match.line) ? match.line : 50;
      return { x: CX, y: yOf(line) + FRONT_FEET[s] };
    },
  };
  // Run 1: the field's two private figures for a page (the pack page's sheet), the same drawings (guardFigure, crownAt).
  // guard(ctx, th, x, y, o): x, y his body's centre; o { side 'you' | 'foe' (or 1), scale 1, alpha 1, phase 0 (his bob) }.
  function guard(ctx, th, x, y, o) {
    if (!ctx) return;
    th = th && th.c ? th : TWC.look();
    o = o && typeof o === 'object' ? o : {};
    const sk = o.side === 'foe' || o.side === 1 ? 'foe' : 'you', sc = Math.max(0.05, num(o.scale, 1));
    const bob = Math.abs(Math.sin(num(o.phase, 0) * 8)) * 1.6;
    guardFigure(ctx, th, num(x, 0), num(y, 0) - bob, sc, bob, sk, sk === 'you' ? -1 : 1, c01(num(o.alpha, 1)));
  }
  // crown(ctx, th, x, y, scale, phase): x, y the centre of the brute's body it sits over (the engine's brute at that scale, default 1;
  // the field's Giant is 1.55), phase that brute's walk phase (the bob, default 0).
  function crown(ctx, th, x, y, scale, phase) {
    if (!ctx) return;
    th = th && th.c ? th : TWC.look();
    crownAt(ctx, th, num(x, 0), num(y, 0), Math.max(0.05, num(scale, 1)), 1, -Math.abs(Math.sin(num(phase, 0) * 5)) * 2.5);
  }
  // kit.FEEL and TWC.slotsView.FEEL are the one FEEL table (not a copy): a switch flipped through either is the view's switch.
  // GATE_STAGES, gateStage and gateDamage (pack sheet v2): the field's gate stages, the same drawing the pack page puts on its sheet.
  const kit = { inRect, centre, fmtClock, fmtN, clamp, c01, pressK, shakeX, rarity, rarityKey, rim, cardIcon, flame, padlock, cardName, CARD_NAMES: Object.assign({}, CARD_NAMES), SHIELD_KEY, guard, crown, FEEL,
    GATE_STAGES, gateStage, gateDamage, gateNum, gateShown, GATE_BAR, lateX, lateBanner, button: pieceButton, bar: pieceBar, pill: piecePill,
    // GUARDS STOP AT THE MIDDLE (2026-12-08): the "Tower up!" pop's numbers (frozen; for a page's checks)
    UP_POP,
    // THE END ON SCREEN (2026-12-08, E6): the end's timings in seconds, for other pages' checks and cards
    END_WAIT, CARD_DELAY, CARD_IN };
  const styles = STYLES.map((st) => Object.assign({}, st));

  TWC.slotsView = { create, update, draw, layout, hitTest, session, preview, status, send, nope, kit, styles, picker, FEEL, board: resolveBoard, BOARD_NEW, boardLive,
    boardFlag: Object.freeze(Object.assign({}, BOARD_FLAG, { idle: Object.freeze(Object.assign({}, BOARD_FLAG.idle)) })), wallAt, bombardBox,
    // SHOWN AHEAD (2026-12-16): see the header
    ahead, aheadTap, aheadShown, aheadDone };
})(globalThis);
