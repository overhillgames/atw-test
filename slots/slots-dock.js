/* Tower slots: round four (concept sheet 7): slots-dock.js, the one dock (Three slots) and the six tabs as playable modes
   (round four, 2026-11-30, step 5 of .plans/ltw-slots-run-1-sound-no-big-pack-page.md, added round4 "Round four" and round4b
   "Lighter wall" in front of the four below, with their FACTS, and the "no big versions" and "at most N guards" changes in the rule
   text; nothing else here changed for them: with R.over null no card turns big, as on Base)
   (Rally, 2026-12-01, step 2 of .plans/ltw-slots-rally-guards.md: on round4 and round4b Rally counts the guards' push and lasts 6 s
   (cards.rally.guards, cards.rally.time); FACTS.round4 and FACTS.round4b were refilled from the lab's reports on those rules, and
   Rally's card face ("Push x2 + guards, 6 s"), "The cards" and the rule text read the change from the rules in force, so the
   other four tabs still say "Push x2 for 8 s")
   (GUARDS STOP AT THE MIDDLE, 2026-12-08, step 2 of .plans/ltw-guards-halfway.md, V4 and V6: on rules with post.half, round4 and
   round4b, the rule text's guards change gains "and they work on your own half only and stop at the middle" (HALF_WORDS; the
   post-guard sentence says it too, for any post-guard tab with post.half); the Rival readout's shield "+N" rounds up as a gate's
   number does, kit.gateNum)
   (round three's plan .plans/ltw-sheet-7-round-3.md, step 5, "The dock and the modes (slots-dock.js)"; round two's plan was
   .plans/ltw-sheet-7-round-2.md and round one's .plans/ltw-concept-sheet-7.md). Adapted from sheet 6's deal-dock.js, keeping only its
   slots dock. A classic script: nothing runs at load except reading the rules and building the four mode objects; it needs
   engine.js, rules-slots.js and slots-view.js loaded first (if TWC.slotsView or TWC.slots is missing it registers nothing). Nothing
   here touches the DOM.

   The four tabs, in the page's order: round3 "Round three" (shown first), round3b "Softer wall", round2 "Round two" and base "Base"
   (the two versions before round three). Round one's other four tabs (Defence, Charge, Surge re-roll, Overcharge) are gone from this
   file with everything only they drew: the Surge timer ring, the Charge mark with its glow and "Guards +2" tag, the Trap's armed mark
   and "Trap armed" tag, and the hidden-play handling (a hidden card in your hand, the "hidden" count on the result card). On every
   tab dockOf().trap is false, surge 0 and charge 0, and no play is hidden (rules-slots.js, PAGE NOTES).
   Round three's two tabs differ from Round two only in their rules (rules-slots.js, PAGE NOTES, ROUND THREE): guards that hit
   (R.post.dps > 0; the guards' strike on the field is the view's, and nothing here reacts to guardHit), a fractional guard push on
   Softer wall (R.post.push 1.5), the smaller Giant, and the Barricade that works only when you are raided
   (R.cards.barricade.raid): outside a raid its option carries needs: 'raid' and playable: false, and whyNot says 'raid'.
   Round four's two tabs (2026-12-08, .plans\ltw-board-flags-barricade.md Contract W; R.cards.barricade.shove): the Barricade is a
   wall at the edge of your zone, cost 2, playable any time. No option carries needs, so nothing dims it and no "When raided" tag or
   "Only when raided" refusal exists there (all three key on needs). Its card face reads "Wall holds 4 s" (the seconds from the rules;
   "Line holds N s" elsewhere), and "The cards" and the rule text say the wall's rule (wallText).

   BOMBARD (2026-12-09, step 2 of .plans/ltw-bombard-no-climbing-damage.md, V1, V4 and V6; step 1 made the rules): round four's two tabs
   deal a twelfth card, Bombard (cost 3; R.cards.bombard: tower fire on the enemy gate x2 for 6 s, uncommon, a replay restarts it, playable
   any time, so nothing dims it). Its card face reads "Tower fire x2 for 6 s" (the multiplier and seconds from the rules, at 9.65 px on the
   band), its picture is the view's cannonball (kit.cardIcon), its tag "On N s" while it runs, and "The cards" and the rule text say it.
   Those tabs also have no climbing gate damage (R.late is null): the "You win by" line says there is no time limit and that gate damage
   does not climb, no text reads R.late unless the rules have it, and wasOf says the older figures were read with the 2:00 cap, damage x2
   from 1:00 and no Bombard. FACTS for the two tabs: the first-timer against Mix, how long two Best bots play, the share at the 10:00 stop,
   the winner's margin and the Bombard rows were measured again on 2026-12-09 (the lab header's BOMBARD block); the rest is from the
   older rules, and the first line says so.

   SHIELD 15, GUARD 2, QUICK MARCH 2 (2026-12-10, step 3 of .plans/ltw-shield-15-costs-panel-line.md, V1 and V2; step 2 made the rules):
   round4 only: a Gate shield adds 15 (was 20), the Guard card (garrison) costs 2 (was 3) and Quick march costs 2 (was 3); round4b keeps
   its shield of 10 and takes the two costs. Every number said about them is read from the rules (cost(), C.gshield.hp, the Rival
   readout); nothing here types them. FACTS.round4 takes the as-built figures of the lab header's block "SHIELD 15, GUARD 2, QUICK MARCH 2
   (2026-12-10)" (raw file tools\out-screen-shield15-round4.txt) for every figure it measured; what it did not measure again is marked
   through `was` (round4 shield 20 and Quick march 3, round4b Quick march 3), and wasOf names Quick march's cost as it names the shield's.

   ROUND FIVE (2026-12-14, step 3 of .plans/ltw-flags-meteor-cloud-into-game.md; step 1 made the rules): a seventh tab, round5 "Round
   five", last, with round4's verb and start line. Its rules are round4's with the Meteor dealt (thirteen cards), Spark a storm cloud
   (cards.spark.cloud) and buffs that start their time again (buffs.mode 'refresh'). Every word below is read from the rules in force, so
   only round5 says any of it: the Meteor's face "10 to their gate", its "The cards" sentence (the damage and the flight time), Spark's face
   "<dmg> to all under the cloud" (or "Cloud: <dmg> to all" where that would go under 9 px) and its storm cloud sentence (the delay and the
   damage), and the tail's "starts its time again". The Meteor joins POOL, SHORT and TINT (Spark's), and the Rival's last-card chip falls
   back to kit.cardName for a card with no short name. FACTS.round5 is FACTS.round4, figure for figure (nothing was measured on round5), with
   a was naming the three changes and one more wasNote sentence: the figures were measured on Round four and not again on Round five.
   This page does not draw the Meteor's streak, the cloud or the flags: the view's stand-ins show (a plain gate hit, the old Spark bolts).

   ONE PADLOCK, THE LOCK'S JUICE AND THE RE-ROLL GUARD (2026-12-18, step 4 of .plans/ltw-lock-rule-flag-music.md, Contract D; step 1 made
   round5's rule: R.slots.lockDeal 'empty'). On every tab with the lock, read from the dock as shown (dockOf, so a tap on its way counts):
     D1  a held card's padlock tab is offered (drawn and touchable) only while no card is locked, or on the locked card itself
         (offerOf); parts() gives tab null for a hidden one, keeps its lockHit (the corner stays out of the card's play area) and
         says lockOn true or false.
     D2  a touch on a hidden tab's place sends nothing and plays no card: the locked card's tab shakes with "One lock at a time"
         (U.nopeLock is the locked slot). The rules still take a lock on any held card; only the dock no longer offers the move.
     D3  targets().lock(i) is null for a hidden tab, and no hint points at one.
     D4  the juice (DOCK_FEEL.lock and its numbers): a card that becomes locked squashes and pops its tab (lockPop, lockPopTime) and
         its gold frame sweeps on (lockSweep); the other held cards' tabs shrink away (lockOut), lockStagger apart in slot order; when
         the lock goes they pop back with a small overshoot (lockIn). A card dealt while a lock is on arrives with no tab. The clocks
         (U.tabHid, U.tabT, U.popT / popSlot, U.sweepT / sweepSlot, U.lockPrev) are set in step whatever the switch says; with
         lock false the tabs come and go at once and nothing pops.
     D5  the Re-roll guard (DOCK_FEEL.guard, guardTime): for guardTime seconds after a free deal lands for you (U.autoT) a touch on
         Re-roll sends nothing and says nothing, and the button is drawn dimmed, easing back to full by the end; not after a paid
         Re-roll or the opening deal. With guard false the button behaves as before.
     D6  the rule sentence follows R.slots.lockDeal: 'unlocked' keeps its words; 'empty' (round5) says new cards come free only when
         all three slots are empty, so with a card locked the empty slots fill only by a Re-roll.
     D7  FACTS.round5.was.lockDeal 'unlocked': the first "What the bots found" line says the figures were read before the lock change
         of 2026-12-18, and the lock line among the weak lines says the free swap was measured before it.

   The match, the Rival, the start screen with the Rival picker, the hint bubble, the refusal ring, the result card and capture
   auto-play belong to the shared session (TWC.slotsView.session). This file supplies, once for all four tabs:
     FACTS        the measured lines each tab shows (top of the file; source: the lab header, tools\slots-sim.mjs, as round three's
                  build step 1 left it)
     the dock     three card buttons (picture, name, a words line read from the rules, the rarity rim, a cost badge, the gold wipe
                  rising while you cannot afford the card, an "On 6 s" tag while its buff still runs), each held card with a
                  padlock tab on its top-left corner (open; closed and gold on the locked card, which also gets a gold frame), the
                  energy row as pips, the Re-roll button with its price. On a deal or a Re-roll only the unlocked cards flip in.
                  Unit cards (both tabs) show their numbers: Brute and Giant "Push 3" in the left half of the words line and
                  "HP 45" in the right half (R.units); Chargers "2 x yank 4"; Spark keeps its words. Round two (R.over): a card
                  with a big version fills a second time, in crystal, between its cost and option.bigAt; once option.big its
                  picture sits on the purple flame (kit.flame, the field's own), it shows a "BIG" tag and the doubled cost on a
                  crystal badge, and every number that changes reads "normal->big" in crystal ("Push 3->6", "HP 45->70",
                  "2 x yank 4->8", "Zap 5->8 for 25->50"; the page draws a real arrow and times sign).
                  The dimmed Barricade (rules with cards.barricade.raid, round three): while its option has needs: 'raid' (the line
                  is not past your raid line) the card is dimmed as any card you cannot play (no gold fill: it is not waiting for
                  energy) and a "When raided" tag pill sits under its middle (wider than "BIG", 10 px). Its padlock stays live, so
                  it can be locked while dimmed. The tick the line is past your raid line it is drawn as any playable card.
     the Rival    in layout.rivalBox, from TWC.slots.publicView(s.m) only: card backs for what it holds, its energy, its Gate shield
                  if any, its last card as a chip (from the public cardPlayed events; a big play gets "Big" and a small flame). It
                  never calls dockOf(s.m, 1) and never reads s.m.sides[1]: its lock is never shown.
     input        acts on 'down' only. A touch on a padlock tab sends one { type: 'lock', slot } and never plays the card; a touch on
                  the rest of a card sends one play (refused: a shake and the reason "Need 4", "Army full", and on round three a
                  dimmed Barricade "Only when raided"); a Re-roll tap is always sent and the rules decide (refused: "Need 1"); a
                  touch on the field, an empty frame or the gaps sends nothing. One tap is one action and nothing rewards a faster tap.
     hints        OFF BY DEFAULT since 2026-12-04: hints(s) returns null unless DOCK_HINTS.on is true (TWC.slotsDock.HINTS; the one switch
                  is that line in this file, no menu or URL parameter sets it). When on: at most three per tab, each at most twice: "Tap a card to play it"; the rule hint (rules whose Barricade works
                  only when raided, round three: "Lock it for the next raid" on the padlock of a dimmed, unlocked Barricade, shown
                  only while one is held; else rules without big versions, Base and round four's two tabs (whose wall is never
                  dimmed): "Lock a card to keep it" on a padlock; else rules
                  with them, round two: "Wait and it turns big" on a held card that has a big version and is not big yet); "Get the
                  line into the red zone".
     stats        on the result card: the cards you played by kind (rares and big plays marked), and the Rival's.
   Juice item 8 (run 1, step 6, plan .plans/ltw-slots-run-1-sound-no-big-pack-page.md): DOCK_FEEL (exported as TWC.slotsDock.FEEL)
   holds two switches and their numbers: pip (the energy pip that has just filled swells and eases back) and hop (a card whose energy
   has just reached its cost lifts a few px and comes back once). Their clocks are set in step, never in draw; with both off the dock
   draws exactly what it drew before.
   Every animation clock is set in cfg.step from s.fresh and the state; drawDock only reads them against s.t and draws nothing
   random. Every number on a card or in the page text is read from the rules in force (s.m.R, the dock, or the tab's rules at
   load), never typed in; numbers may be fractions (a guard pushes 1.5) and go through fmt (kit.fmtN), never rounded. Only FACTS
   holds measured numbers. Nothing in the drawing or the text is keyed on a tab id: what differs between the tabs comes from their
   rules (R.over, R.line.guardMode, R.pool, R.post.push / dps, R.cards.barricade.reset / raid / half / shove). The rule text of a tab whose
   Barricade works only when raided, or is the wall (shove), says what differs from the post-guard tab with neither (Round two), read from both tabs'
   rules at load (a different Gate shield amount included). The first "What the bots found" line of a tab whose rules in force differ
   from the rules its figures were measured with (FACTS was) says the figures are from the older rules and names each difference.

   TWC.slotsModes[id] = { id, name, verb, runnable, make(opts) -> runnable, status, targets(state) -> { card(id), option(i), lock(i),
                          reroll, again, play, style(id) }, text: { rule, thumb, win, found, weak }, parts(state) } for round4,
                          round4b, round3, round3b, round2, base and round5.
   make(opts) (THE BOARD, slots-view.js): a new session runnable identical to runnable except board: opts.board and seed: opts.seed
   (default 1); runnable itself is untouched. THE GATE STOP (2026-12-09, .plans\ltw-gate-stop-board-cleanups.md V4): the card faces
   read the session's board (s.view.board): on a board with towers 'row' (BOARD_NEW) the Tower upgrade's face reads "Add a tower",
   elsewhere "+1 tower shot" as before; parts(state) gives the face as drawn. "The cards" text is the same on every board.
   targets: card(id) is the play point of the card button that card sits on now (null when it is not one of your dock's options);
   option(i) the same point for slot i (an empty slot is still a frame); lock(i) the centre of slot i's padlock touch area (null
   while the slot is empty: an empty slot has no tab); reroll the Re-roll button; again null until the match is over; play the
   start screen's Play button; style(id) the picker chip.
   parts(state) (an extra beside the contract, for check.mjs): the dock's geometry and each card's face as drawDock draws them now,
   computed by the same functions drawDock uses, so a check can read what is on screen without seeing it: { cards [3], reroll,
   energy, ocTag }. A held card's part carries face { nameDy, words [{ id, text, x, dy, maxW, size }] } (id 'push', 'hp', 'yank',
   'zap' or 'words'; size the font size it is drawn at), flame (the big picture's flame, or null), needs (the option's needs, 'raid'
   on a dimmed Barricade, else null), dim (how dimmed drawDock draws it while the match runs, 0 = playable) and tag ({ text, key,
   rect, size } or null: "BIG", "When raided" or the running seconds).

   THE DOCK'S LAYOUT (logical 360 x 640; dock { 0, 500, 360, 140 }, the session's panel { 6, 506, 348, 128 })
     cards        x 12, 126, 240; y 510; 108 x 76 (a 4 px lip: the face is 72 tall). Face: the padlock tab top-left, the cost badge
                  top-right (centre x + 97, y 521, r 11; big r 12), the picture on a tinted disc at (x + 63, 530) r 13 (big: no disc,
                  the picture at 26 px on kit.flame sized 0.6 x 26: the flame spans about x + 47 to x + 79 and y 505 to 544, clear of
                  the tab (to x + 41), the badge (from x + 85) and the name), the name at y 554 (12 px), the words line at y 568 (10 px).
                  A card's tag (the running buff "On 6 s", "BIG", or "When raided") is a pill under its middle, y 576 to 588, its
                  text at 10 px ("BIG" 34 wide, "On 6 s" 46, "When raided" its estimated width plus 12, about 77).
     words line   the band x + 4 to x + 104 (inside the rim). One string: centred, at most 100 wide. Two stats (Brute, Giant): each
                  centred in its half (48 wide, 4 apart) when both fit at 10 px; else the band is split in proportion to their
                  widths and both are drawn at the same size (at least 9 px); if even that would go under 9 px (round two's big
                  Giant, "Push 7->14" and "HP 100->160"), the two stats stack on two rows at y 561 and 571, each centred and at most
                  100 wide, and the name moves up to y 550. Widths come from an estimate of the page font's advances (Segoe UI
                  Bold and Black, Windows' system-ui at weight 800, plus 3%; the table below); TWC.draw.text's maxW still shrinks
                  the real text if a font runs wider.
     padlock tab  drawn x + 3 to x + 41, y 503 to 538; its touch area x - 2 to x + 44, y 500 to 541 (46 x 41). A card's play area
                  is its rect padded 2 px, minus its tab's touch area; the play point is the card's centre (x + 54, 548).
     energy row   the bolt at x 21 and the number at x 31 (y 612); pips x 52 to 234 on both tabs, y 604 to 620; the Overclock tag
                  under the pips, left at x 52, y 628 (at most 70 wide)
     Re-roll      x 242, y 590, 106 x 44 (touch area padded 2 px: y 588 to 636; the cards' play areas end at y 588)
     The Rival    rivalBox { 4, 38, 96, 64 }: three card backs at y 42, its energy beside them, its energy bar at y 62 (shorter, with
                  a shield pill beside it, while it has a Gate shield), its last card chip y 71 to 98 (a big play: a flame 0.45 x the
                  icon behind its icon, y 70 to 94)

   THE SKIN (plan .plans/ltw-slots-plain-design.md, step 2). The theme handed to drawDock may carry th.skin (slots-packs.js: the
   designed UI styles); this file reads th.skin from that theme only, never a theme id. With no skin every draw is as before. Each
   flag here, and nothing else (no layout number moves):
     cardShadow   under each card, before anything else of it: rrect(x + 1, y + lip + 3, w - 2, face height, 11) in th.c.shade
     plate        a normal card's picture sits on a 28 x 28 plate (r 8, centred on the picture) in 'plate', rimmed 2 px in the card's
                  TINT colour, in place of the tinted disc (a big card keeps its flame); the Rival's last-card chip puts a normal
                  card's icon on an icon-sized plate (r 6) in 'plate' (no plate for a big play or with no last card)
     well         an empty slot is a solid well: the frame's path filled in 'well', a 1.5 px line in 'trayEdge' at 0.6, no dash
     tray         the energy number is drawn in 'trayInk' in place of 'ink'
     calm         (sheet 8's base UI plan, .plans/ltw-slots-sheet-8-base-ui.md, step 4; only the Tower style has it, th.skin.calm ===
                  true) the Rival readout is not drawn: nothing at all in layout.rivalBox (4, 38, 96, 64). Your dock is unchanged.
   (tray and sheet also change the dock base and the result card, and calm the top of the field, in slots-view.js.)

   THE PIECES (plan .plans/ltw-slots-ui-pack.md, step 3). The theme handed to drawDock may also carry th.pieces (slots-packs.js: a UI
   drawn from a UI sheet), { has(name), draw(ctx, name, x, y, w, h, o) }; draw answers true when it drew the piece into the rectangle
   (where the piece's box goes; its shadow bleeds outside) and false when it did not, leaving the context as it was. Read from that
   theme only, never an id. Each site asks before anything else of that shape is drawn, and a false answer draws exactly what was
   drawn before, so a theme with no pieces, or pieces that always say no, draws the same calls as before:
     card     drawCardBtn: the shadow, the lip and the face in (x, face top, w, h - lip x press: the top moves down with the press, the
              bottom stays), asked where the skin's shadow is drawn today, so the gold frame and the halo (both outside the card's
              box) are drawn after it; everything on the face stays in code: the plate or disc, the picture, the words, the dim, the
              gold wipe, the rim, the flash, the cost badge and the tag
     well     drawFrame: the empty slot in the frame's own rectangle (x + 1, y + 1, w - 2, h - 2 - lip)
     button   the Re-roll button, through kit.button (the view's: the label, the pulse ring and the dim drawn on top)
     bar      every energy pip (the popping one too, inside its swell) and both shapes of the Rival's energy bar, through kit.bar (the
              fill drawn on top in its key colour)
   The padlock tab, the badges, the Rival box and every icon stay in code. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  /* ------------------------------------------------------------------ FACTS: what the bots measured, per tab
     Source: the lab header (tools\slots-sim.mjs), which stays authoritative, as round three's build step 1 (2026-11-26) left it; the
     MEASURED block of rules-slots.js's header is a copy of it. base from "WHERE IT ENDS (2026-11-24, after build step 1)", THE
     ANSWERS 2 and STILL FAILING (unchanged since round one); round2 from "WHERE ROUND TWO ENDS", THE ANSWERS 6 (ROUND TWO), STILL
     FAILING (ROUND TWO) and CHANGES's "ROUND TWO, BUILD STEP 1"; round3 and round3b from "WHERE ROUND THREE ENDS" (with the rows
     under it: cards, card reads, the waits, the Rival picker), THE ANSWERS 7 (ROUND THREE), STILL FAILING (ROUND THREE) and CHANGES's
     "ROUND THREE" and "ROUND THREE, BUILD STEP 1" (which re-read rareLock 56.8 and rallyKeep 55.9 on Round three on 4,000 fresh seeds
     each: both over the 54% line; nothing was changed in response). Bot matches only (600 a row; the mirrors and the first-timer
     rows 1,200); none of it is final. Every round3 and round3b figure was measured with round3's guards hitting for 1 a second and a
     Gate shield of +10 (the rules in commit f98f42c); CHANGES's "ROUND THREE, TWEAKS BY HAND (2026-11-26): NOT MEASURED"
     raised them to 2 and +20 and measured nothing (round3b's shield too). The round three page was played by hand on 2026-11-26 with
     its first numbers (which tab was not said); nobody has played the new numbers by hand.
       byHand      true where the tab has been played by hand (Base in round one, Round two after round two); not a measurement
       was         the rules the figures were measured with, where they may differ from the rules in force: { dps, shield, garrison, march, capBy } =
                   R.post.dps, R.cards.gshield.hp, R.cards.garrison.cost, R.cards.march.cost (2026-12-10) and R.capBy ('total' or 'hp', what decides a match that reaches
                   the time cap) at the time, and barricade { cost, raid, shove } (the Barricade's cost, raid-only, wall; 2026-12-08)
                   and time { cap, at, mult, every, open? } (R.timeCap, R.late.at, .mult, .every and R.open; NO TIME LIMIT, 2026-12-08)
                   and bombard (false: the figures were read with no Bombard in the pool; 2026-12-09)
                   and meteor (false: no Meteor in the pool), cloud (false: a Spark without cards.spark.cloud) and buffs (R.buffs.mode
                   at the time; round5, 2026-12-14)
                   and lockDeal (R.slots.lockDeal at the time; round5, 2026-12-18: 'unlocked', before the lock change)
                   (any key may be left out). foundOf compares them with the tab's rules at load and, where any
                   differs, its first line says the figures are from the older rules and names each change (only the ones that
                   differ, numbers through fmt); with no was, or no difference, the line is as before. Update was (or drop it)
                   when the tab is measured again.
       again       one more sentence for that first line (before wasNote): which figures were measured again after the change (round four's
                   two tabs, 2026-12-09); said only while a was differs
       stop        the share of the Best bot mirrors that reach the lab's 10:00 stop (the third line says it beside the length)
       wasNote     one more sentence for that first line, said only while a was differs (round3: the lab's earlier stall
                   warning for guards hitting for 2 on this wall)
       met / of    the lab's targets met on this tab (T1 to T7 as they apply; round three's tabs T1 to T11)
       vsMix       the first-timer bot against Mix, the default Rival (T5; equal to styles.mix)
       vsBest      the first-timer bot against Best bot (equal to styles.adaptive)
       length      median match length, seconds (Best bot mirrors)       raids   raids a match (T1)
       depth       median raid depth, lanes past the raid line             energy  Best bot's energy held: [average, peak]
       skips       lock-skips a match, one side (Base: every lock is one; round two: 2.78 of its 3.44 locks). Round three's tabs
                   have none: the lab header gives only their locks a match (4.25 and 4.29, the dimmed Barricade among them), not
                   how many are lock-skips, so their weak lines carry no lock line
       found4      the tab's own fourth "What the bots found" line
       weak        the tab's own "What is still weak" lines (with skips, the lock line is built from skips and vsBest and comes
                   first; at most three lines in all)
       styles      the first-timer's score against each Rival style (the Rival picker row; mix = T5, adaptive = vsBest) */
  const FACTS = {
    lab: { rows: 600, mirrors: 1200 },
    // ROUND FOUR WITH THE NEW RALLY (2026-12-01, .plans\ltw-slots-rally-guards.md step 2): every field but found4 and the figures in
    // weak from the lab's own reports on the built rules (Rally counts the guards and lasts 6 s), three raw outputs in tools\:
    // out-core-round4-rally.txt (the core report on round4 and round4b, n 600), out-picker-round4-rally.txt and
    // out-picker-round4b-rally.txt; taken field for field as run 1 took them from out-core-round4-plan.txt, out-picker-round4-plan.txt,
    // out-core-round4b-plan.txt and out-picker-round4b-plan.txt (2026-11-30, the old Rally). found4's Rally figures (at the cap, the
    // winner's margin, never taking Rally, the lock trick) are the plan's two tables instead, from out-screen-rally-round4-plan.txt,
    // out-screen-rally-round4b-plan.txt (tools\levers.mjs, 2,000 matches a row) and out-hunt-rally-plan.txt (tools\hunt\hunt.mjs,
    // 2,000 a row), so each figure keeps its own source: the core report's share at the cap (89% and 18%) and margin (18.8 and 38.5)
    // differ a little from the tables' (89% and 17%, 19.2 and 38.3). Measured on the rules in force, so no was. 600 a row; the mirrors
    // and the first-timer rows 1,200. The Best bot is round3's, taught only how the new Rally adds up, not fitted again.
    // QUICK MARCH (2026-12-01, .plans\ltw-slots-march-6s-rally-face.md): Quick march lasts 6 s on both tabs since that day (the designer's
    // call; cards.march.time, 10 on every other tab). NOT MEASURED: every figure here was read with a 10 s Quick march, and nobody has
    // measured or played the change; each tab's last weak line says so. No figure was changed.
    // GUARD CARD (2026-12-04, .plans\ltw-slots-guard-3-name-hints-off.md): on these two tabs the card (id garrison) costs 3, Baz's number.
    // NOT MEASURED: every figure here was read with the card at 2; `was` makes the first "What the bots found" line say so.
    // TIME UP (2026-12-04): on these two tabs a match that reaches the time cap is decided by gate HP alone (capBy 'hp'); every figure here was
    // read with gate HP plus Gate shield deciding it. NOT MEASURED; `was` makes the first "What the bots found" line say so.
    // BARRICADE (2026-12-08, .plans\ltw-board-flags-barricade.md): on these two tabs the Barricade is a wall at the edge of your zone,
    // cost 2, playable any time (cards.barricade.shove). NOT MEASURED when built: every figure here, the two lines naming a Barricade
    // script included, was read with the raid-only Barricade at cost 1; `was.barricade` makes the first "What the bots found" line say
    // so, and the weak line naming the Barricade script says it was read with the old Barricade.
    // NO TIME LIMIT (2026-12-08, .plans\ltw-no-limit-hp-bars.md): on these two tabs there is no time limit (timeCap 600, a far
    // safety stop, open true) and gate damage goes up again every minute (late.every 60, add 1). NOT MEASURED when built: every figure
    // here, the shares of matches reaching "the 2:00 time cap" included, was read with the 2:00 cap and damage x2 from 1:00;
    // `was.time` makes the first "What the bots found" line say so.
    // BOMBARD (2026-12-09, .plans\ltw-bombard-no-climbing-damage.md step 2; the lab header's block "BOMBARD (2026-12-09)", raw files
    // tools\out-screen-bombard-round4.txt and out-screen-bombard-round4b.txt, 1,000 seeds a row, both seats): on these two tabs the
    // climbing gate damage is gone (R.late null) and the pool deals Bombard. MEASURED again: vsMix, length (Best bot mirrors, the
    // median, 600 s being the lab's 10:00 stop), stop (the share of those mirrors that reach the stop), styles.mix, and found4's
    // Bombard figures. NOT measured again, so from the older rules (each tab's was.bombard false and its first line say so): met, of,
    // vsBest, raids, depth, energy, skips, the other styles and the old found4 text, which follows the new one.
    // GUARDS PUSH 1.5 (2026-12-09, .plans\ltw-guards-push-1-5.md step 2; the lab header's block "GUARDS PUSH 1.5 (2026-12-09)", raw file
    // tools\out-screen-guards15-round4.txt, 1,000 seeds a row, both seats): round4 only; each guard pushes 1.5 (was 2). MEASURED again, as built:
    // vsMix and styles.mix (43.5), length (600) and stop (74), found4's figures (the winner's margin, the first-timer's median and share at
    // the stop, never taking Bombard, Guard or Rally, each Best bot's Bombard plays) and the first weak line's share at the stop. NOT measured
    // again, so from guards pushing 2 (round4's was.push 2, which makes the first line say so): met, of, vsBest, raids, depth, energy, skips,
    // the other styles, the share of gate damage that lands inside a Bombard, and the Rally figures at the end of found4. round4b is not touched
    // by that run (its guards already pushed 1.5) except for one sentence that listed the push as a difference from Round four.
    // SHIELD 15, GUARD 2, QUICK MARCH 2 (2026-12-10, .plans\ltw-shield-15-costs-panel-line.md step 3; the lab header's block "SHIELD 15, GUARD 2,
    // QUICK MARCH 2 (2026-12-10)", raw file tools\out-screen-shield15-round4.txt, 1,000 seeds a row, both seats): round4 only; a Gate shield adds
    // 15 (was 20), the Guard card and Quick march cost 2 (were 3). MEASURED again, as built, column (a): vsMix and styles.mix (43.8), length (600)
    // and stop (63), found4's figures (the winner's margin 32.0, the first-timer's median 112 s and 1% at the stop, never taking Bombard 57.6, Guard
    // 7.7 and Rally 33.4, and the two new rows, never taking Gate shield 12.9 and Quick march 21.2; each Best bot's Bombard plays 4.2 and the first-timer's 1.0)
    // and the first weak line's share at the stop. NOT measured again, so older (round4's was.shield 20 and was.march 3 make the first line say so):
    // met, of, vsBest, raids, depth, energy, skips, the other styles, the share of gate damage inside a Bombard and the Rally figures at the end of
    // found4. The Guard card's cost needs no was here: the older figures were read with it at 2, as it is again. round4b is not measured in
    // that run: its figures are unchanged, its was gains Quick march's old cost, and its `again` sentence says its 2026-12-09 figures were read
    // with the Guard card at 3.
    round4: {
      was: { push: 2, shield: 20, march: 3, garrison: 2, capBy: 'total', barricade: { cost: 1, raid: true, shove: false }, time: { cap: 120, at: 60, mult: 2, every: 0 }, bombard: false },
      wasNote: 'The Rally figures below were read with the new Rally; Quick march (6 s), the time-up rule (gate HP alone), the Barricade\'s wall and the end of the time limit were not measured.',
      again: 'The ones measured again on 2026-12-10, with a Gate shield of 15, the Guard card and Quick march at 2, Bombard in the pool, no climbing gate damage and each guard pushing 1.5, are the first-timer against Mix, how long two Best bots play and how many reach the stop, the winner\'s margin, the Bombard, Guard, Gate shield, Quick march and Rally figures named in the fourth line below, and the share at the stop in the first weak line; the raids, depth, energy, the lock figures, the other Rival styles and the first-timer against Best bot are from the older rules.',
      met: 6, of: 9, vsMix: 43.8, vsBest: 18.0, length: 600, stop: 63, raids: 18.47, depth: 0.4, energy: [2.5, 5.6], skips: 4.37,
      found4: 'Round four still stalls between strong bots, less than before, and nothing was tuned in response. Each guard now pushes 1.5 (it was 2 when the figures after this line were read). Since 2026-12-10 a Gate shield adds 15, not 20, and the Guard card and Quick march cost 2, not 3. Without the climbing gate damage, 63% of matches between two Best bots reach the lab\'s 10:00 stop (74% before those three changes, 90% with guards pushing 2, 98% with Bombard left out of the pool and guards pushing 2, 0% under the old climbing damage), the median lasts 600 s and the winner ends 32.0 HP ahead of 75 (29.3 before, 18.5 with guards pushing 2, 13.3 without Bombard, 51.5 under the old damage). A Best bot that never takes Bombard beats one that does 57.6% of the time (57.4% before, 55.4% with guards pushing 2), so the bots\' Bombard is a losing take as they value it. Each Best bot plays it 4.2 times a match (3.3 with guards pushing 2); the share of gate damage that lands while a Bombard runs was not read again (23.0% with guards pushing 2). A first-timer bot wins 43.8% against Mix (43.5% before, 44.1% with guards pushing 2, 45.4% under the old damage) over a median 112 s (132 s before, 216 s with guards pushing 2), 1% of those matches reach the stop (3%, 18%), and it plays Bombard 1.0 times a match there (1.1, 1.6). A Best bot that never takes the Guard card scores 7.7 (9.0 before, 5.3 with guards pushing 2) and one that never takes Rally scores 33.4 (35.7, 37.8), so both are still must-have takes. One that never takes the Gate shield scores 12.9 (9.5 before) and one that never takes Quick march scores 21.2 (44.3 before), so both are must-have takes now too, Quick march most of all since it costs 2. The Rally lines that follow were read with the old climbing damage, no Bombard, guards pushing 2, a Gate shield of 20 and Quick march at 3. ' + 'Rally was the card you could not do without: a Best bot that never took it scored 37.1 against one that did. Rally now counts your guards\' push as well as your units\' and lasts 6 s instead of 8, and never taking it scores 47.5. The cost is more stalling: 89% of matches between two Best bots reach the 2:00 time cap (79% before the change), and the winner ends only 19.2 HP ahead of 75. Keeping Rally locked until 6 push is at the line still beats Best bot 57.4 times in 100, over the lab\'s line of 54. These figures are from 2,000 matches a row. An earlier read of 1,200 matches put the share at the cap at 51% on Round three as it stands, big versions on. Nobody has played the new Rally by hand.',
      weak: [
        'The strong bots still stall, though less: with no climbing gate damage, each guard pushing 1.5, a Gate shield of 15 and the Guard card and Quick march at 2, 63% of matches between two Best bots reach the 10:00 stop (74% before the shield and the two costs, 90% with guards pushing 2; the lab ends them there). The softer wall eases the stall and does not end it, and Bombard does not break it either. The lab did not tune this. The line bounces off the guards: there are 18.47 raids a match and half of them get no deeper than 0.4 lanes, and 98% of sides end a match with all four guards (both read with guards pushing 2), so most matches between strong players end on gate HP at the time cap. Rally counting the guards adds to this: a raided side with four guards out gets the full +6.',
        'Best bot was not fitted again for these rules: it is Round three\'s Best bot, taught only how the new Rally adds up, and it never plays Chargers, Tower upgrade or Spark. Two simple scripts beat it about 61 to 62 times in 100 (one locks any rare it holds, the other never keeps a Barricade for later; both read with the old Barricade, playable only when raided and costing 1, before it became the wall), and a person may break the wall in ways it does not. Quick march lasts 6 s here since 2026-12-01 (the designer\'s call); every figure above was read with a 10 s Quick march, and nobody has measured or played the change.',
      ],
      styles: { mix: 43.8, reactor: 47, planner: 56, rareHunter: 99, coinFlip: 54, armyOnly: 90, buffsOnly: 75, firstCard: 52, adaptive: 18.0 },
    },
    round4b: {
      was: { march: 3, garrison: 2, capBy: 'total', barricade: { cost: 1, raid: true, shove: false }, time: { cap: 120, at: 60, mult: 2, every: 0 }, bombard: false },
      wasNote: 'The Rally figures below were read with the new Rally; Quick march (6 s), the time-up rule (gate HP alone), the Barricade\'s wall and the end of the time limit were not measured.',
      again: 'The ones measured again on 2026-12-09, with Bombard in the pool, no climbing gate damage and the Guard card at 3, are the first-timer against Mix, how long two Best bots play and how many reach the stop, the winner\'s margin and the Bombard figures; the raids, depth, energy, the lock figures and the other Rival styles are from the older rules.',
      met: 6, of: 9, vsMix: 42.9, vsBest: 18.3, length: 133, stop: 0, raids: 11.68, depth: 0.9, energy: [2.6, 5.5], skips: 4.26,
      found4: 'With the lighter wall the matches still end, and nothing was tuned in response: without the climbing gate damage, no match between two Best bots reaches the lab\'s 10:00 stop (1% with Bombard left out, 0% under the old damage), the median lasts 133 s (180 s without Bombard, 104 s under the old damage) and the winner ends 38.6 HP ahead of 75 (35.4 without Bombard, 42.3 under the old damage). A Best bot that never takes Bombard beats one that does 57.6% of the time, so the bots\' Bombard is a losing take here too. Between two Best bots it is played 3.28 times a match, and 32.9% of all gate damage lands while the shooter\'s Bombard runs. A first-timer bot wins 42.9% against Mix (45.1% under the old damage) over a median 87 s, no match reaches the stop, and Bombard is played 1.38 times a match there, with 17.4% of the gate damage inside one. The Rally lines that follow were read with the old climbing damage and no Bombard. Rally was even more the card you could not do without here: a Best bot that never took it scored 14.8. Rally now counts your guards\' push as well as your units\' and lasts 6 s instead of 8, and never taking it scores 25.4, so it is still close to a must-take. With the lighter wall only 17% of matches between two Best bots reach the time cap (11% before the change, Round four 89%) and the winner ends 38.3 HP ahead of 75. Keeping Rally locked until 6 push is at the line scores 53.4, now under the lab\'s line of 54. These figures are from 2,000 matches a row. The wall\'s two differences from Round four (at most three guards and a Gate shield of 10) are the lab\'s pick; since 2026-12-09 each guard pushes 1.5 on Round four too. Nobody has played the new Rally by hand.',
      weak: [
        'Raids go deeper: half of them get no deeper than 0.9 lanes, but 5% reach 16 lanes or more, and the side that plays more rares wins 68% of matches, just over the lab\'s limit of 67%.',
        'Best bot was not fitted again for these rules: it is Round three\'s Best bot, taught only how the new Rally adds up, and it never plays Chargers, Tower upgrade or Spark. The two simple scripts that beat it on Round four read 53.7 here (one locks any rare it holds, the other never keeps a Barricade for later; both read with the old Barricade, playable only when raided and costing 1, before it became the wall), just under the lab\'s line of 54, and a person may break the wall in ways it does not. Quick march lasts 6 s here since 2026-12-01 (the designer\'s call); every figure above was read with a 10 s Quick march, and nobody has measured or played the change.',
      ],
      styles: { mix: 42.9, reactor: 46, planner: 64, rareHunter: 97, coinFlip: 53, armyOnly: 88, buffsOnly: 77, firstCard: 52, adaptive: 18.3 },
    },
    round3: {
      was: { dps: 1, shield: 10 },
      wasNote: 'When the lab tried guards hitting for 2 on this wall before, 22 to 32% of matches reached the time cap.',
      met: 9, of: 11, vsMix: 43.8, vsBest: 17.5, length: 77.6, raids: 11.16, depth: 0.6, energy: [2.7, 7.1],
      found4: 'The Barricade is best at 4 s: a Best bot that never takes it scores 50.9 (55.3 at 2 s, 53.4 at 3 s), and at cost 2 a bot that never takes it scores 57. For Mix and the first-timer it cuts raids that reach 16 lanes or more from 10% to 8%. Guards that hit bring the winner\'s margin down to 39.8 HP of 75 (Round two 50.6); with guards that only push it is 46.4, and 10.4% of raids go 16 lanes or more (8% here).',
      weak: [
        'The line bounces on the raid line: half of all raids get no deeper than 0.6 lanes and last 0.6 s, so the guards run out and back a lot. There are 11.16 raids a match (Base 6.88), and 14% of matches between two Best bots reach the time cap.',
        'The Guard card is now essential: a Best bot that never takes it scores 32.9%, and 77% of sides end a match with all four guards. The side that plays more Giants wins about two matches in three (66%). Waiting for a big Brute or a big Giant is a coin flip (50.5% either way).',
        'Spark, Chargers and Tower upgrade do nothing for the bots: Best bot never plays any of them (it scores better never taking Spark). Two simple scripts beat Best bot about 56 to 57 times in 100: one locks any rare it holds and drops the Barricade, the other keeps Rally locked until 6 or more push is at the line. Best bot uses neither.',
      ],
      styles: { mix: 43.8, reactor: 45, planner: 55, rareHunter: 98, coinFlip: 53, armyOnly: 87, buffsOnly: 77, firstCard: 55, adaptive: 17.5 },
    },
    round3b: {
      was: { dps: 2, shield: 10 },
      met: 10, of: 11, vsMix: 43.2, vsBest: 16.2, length: 73.3, raids: 9.60, depth: 1.5, energy: [2.7, 7.0],
      found4: 'The Barricade is worth holding here: a Best bot that never takes it scores 47.3, and keeping one locked for the next raid is about free (a bot that never keeps one scores 51.0, one that always does 49.6). This wall gives the smallest winner\'s margin of the four tabs, 37.8 HP of 75 (Round two 50.6), with 10% of raids reaching 16 lanes or more.',
      weak: [
        'The line still bounces on the raid line, a little less than on Round three: a typical raid gets 1.5 lanes in (0.6 there). There are 9.60 raids a match (Base 6.88), and 7% of matches between two Best bots reach the time cap.',
        'The Guard card is essential here too: a Best bot that never takes it scores 29.3%. The side that plays more Giants wins about two matches in three (65%). Waiting for a big Brute or a big Giant is about a coin flip (50.4% and 51.2%).',
        'Spark, Chargers and Tower upgrade do nothing for the bots: Best bot never plays any of them (it scores better never taking Spark), so the big Spark and the big Chargers never show up either.',
      ],
      styles: { mix: 43.2, reactor: 45, planner: 54, rareHunter: 98, coinFlip: 51, armyOnly: 88, buffsOnly: 77, firstCard: 56, adaptive: 16.2 },
    },
    round2: {
      byHand: true,
      met: 7, of: 7, vsMix: 44.8, vsBest: 14.0, length: 54.1, raids: 6.60, depth: 1.4, energy: [2.7, 6.9], skips: 2.78,
      found4: 'Best bot plays every Brute big and almost every Giant big (0.50 of 0.51 a match), but none of its Sparks. Barricade costs 1 here: at 2, every way the bots used it lost 5 to 10 points; at 1 it is neutral. A larger re-read found that a big Giant with 140 HP is already worth waiting for (a bot that never waits for it scores 45.6%); 160 HP was kept for now.',
      weak: [
        'Four guards are a wall for an ordinary raid: against all four, half of all raids are turned back within 0.5 lanes, and 58% of sides end a match with four. So a raid either bounces or goes very deep behind a big unit: 19% reach 16 lanes or more (5% on Base). Matches are shorter and more lopsided than on Base: 54.1 s against 67.6 s, and the winner ends 50.6 HP ahead (of 75) against 39.7.',
        'The Guard card, Gate shield and Barricade are worth nothing to the bots: never taking any one of them scores 51 to 53% against Best bot. The Giant decides too much: a bot that never takes it scores 34%, and the side that plays more rares wins 65% of matches, about two in three. Best bot never plays Chargers or Tower upgrade, and nobody waits for a big Spark.',
      ],
      styles: { mix: 44.8, reactor: 45, planner: 53, rareHunter: 95, coinFlip: 57, armyOnly: 84, buffsOnly: 75, firstCard: 54, adaptive: 14.0 },
    },
    base: {
      byHand: true,
      met: 2, of: 3, vsMix: 46.3, vsBest: 12.8, length: 67.6, raids: 6.88, depth: 3.8, energy: [2.2, 5.4], skips: 2.44,
      found4: 'Best bot now plays Overclock as soon as it can pay for it: the hunt found that this beats the old Best bot 58% of the time, and with it Base\'s raids fell from 7.28 to 6.88 a match. Best bot pays to re-roll only 0.89 times a match.',
      weak: [
        'Comebacks come a little too easily: a side 30% of its gate behind at 0:45 still wins 36% of matches, just over the lab\'s 15 to 35% band (36% on sheet 6 as played, too).',
        'Overclock is close to a must-take card, and Chargers, Giant and Spark do almost nothing for Best bot on these costs.',
      ],
      styles: { mix: 46.3, reactor: 49, planner: 66, rareHunter: 100, coinFlip: 50, armyOnly: 88, buffsOnly: 78, firstCard: 51, adaptive: 12.8 },
    },
  };
  // ROUND FIVE (2026-12-14, step 3 of .plans\ltw-flags-meteor-cloud-into-game.md; the lab header's block "ROUND FIVE (2026-12-14): NOT
  // MEASURED"): round5 is round4 with the Meteor dealt, Spark a storm cloud and buffs that start their time again. Nothing was measured on
  // it, so its figures are round4's, every one, taken from FACTS.round4 as they stand. Its was is round4's plus the three changes (no Meteor
  // in the pool, no cloud, buffs that added their time), so wasOf names them in the first "What the bots found" line, and its wasNote adds
  // one sentence saying the figures were measured on Round four and not again on this tab.
  // THE LOCK COSTS A RE-ROLL (2026-12-18, step 4 of .plans\ltw-lock-rule-flag-music.md, D7): round5 has slots.lockDeal 'empty' since that
  // day and nothing was measured on it, so its was gains lockDeal 'unlocked' and wasOf says every figure was read before the lock change.
  FACTS.round5 = Object.assign({}, FACTS.round4, {
    was: Object.assign({}, FACTS.round4.was, { meteor: false, cloud: false, buffs: 'topup', lockDeal: 'unlocked' }),
    wasNote: FACTS.round4.wasNote + ' Every figure on this tab, the ones measured again included, was measured on Round four and not again on Round five: the Meteor, the Spark cloud and buffs that start their time again were never measured.',
  });

  if (!TWC.slotsView || !TWC.slots) return;
  const V = TWC.slotsView, K = V.kit, L = V.layout, SL = TWC.slots;

  /* ------------------------------------------------------------------ the seven tabs, in the page's order */
  // ROUND FIVE (2026-12-14, step 3 of .plans\ltw-flags-meteor-cloud-into-game.md): round5 "Round five" is the seventh tab, last; its verb
  // and start line are round4's. The Meteor joins POOL, SHORT and TINT (Spark's tint).
  const SYSTEM_IDS = ['round4', 'round4b', 'round3', 'round3b', 'round2', 'base', 'round5'];
  const TAB = { round4: 'Round four', round4b: 'Lighter wall', round3: 'Round three', round3b: 'Softer wall', round2: 'Round two', base: 'Base', round5: 'Round five' };
  const VERB = {
    round4: 'Hold a Barricade for the next raid', round4b: 'Hold a Barricade for the next raid',
    round3: 'Hold a Barricade for the next raid', round3b: 'Hold a Barricade for the next raid',
    round2: 'Wait for a card to turn big', base: 'Lock a card and re-roll the rest',
    round5: 'Hold a Barricade for the next raid',
  };
  const START_SUB = {
    round4: 'No big versions: every card plays at its size', round4b: 'A lighter wall, and no big versions',
    round3: 'Barricade only works when you are raided', round3b: 'Barricade only works when you are raided',
    round2: 'Wait, and a card turns big', base: 'Tap a padlock to keep that card',
    round5: 'No big versions: every card plays at its size',
  };
  const STYLE_IDS = ['mix', 'reactor', 'planner', 'rareHunter', 'coinFlip', 'armyOnly', 'buffsOnly', 'firstCard', 'adaptive'];
  const POOL = ['brute', 'chargers', 'rally', 'march', 'upgrade', 'overclock', 'giant', 'spark', 'garrison', 'gshield', 'barricade', 'bombard', 'meteor'];
  const SHORT = {
    brute: 'Brute', chargers: 'Chargers', rally: 'Rally', march: 'March', upgrade: 'Upgrade', overclock: 'Overclock', giant: 'Giant', spark: 'Spark',
    garrison: 'Guard', gshield: 'Shield', barricade: 'Barricade', bombard: 'Bombard', meteor: 'Meteor',
  };
  const TINT = {
    brute: 'bone', giant: 'bone', chargers: 'youLight', rally: 'cardArt', march: 'cardArt', upgrade: 'stone', overclock: 'ice', spark: 'youDark',
    garrison: 'youLight', gshield: 'frost', barricade: 'cardArt', bombard: 'cardArt', meteor: 'youDark',
  };
  const ARROW = '→', TIMES = '×';

  /* ------------------------------------------------------------------ layout (see the header) */
  const SLOT_R = [{ x: 12, y: 510, w: 108, h: 76 }, { x: 126, y: 510, w: 108, h: 76 }, { x: 240, y: 510, w: 108, h: 76 }];
  const TAB_R = SLOT_R.map((r) => ({ x: r.x + 3, y: 503, w: 38, h: 35 }));        // the padlock tab as drawn
  const LOCK_HIT = SLOT_R.map((r) => ({ x: r.x - 2, y: 500, w: 46, h: 41 }));      // its touch area (at least 44 x 40)
  const CARD_PAD = 2;                                                              // a card's touch area: its rect padded this much
  const PIC_DX = 63, PIC_Y = 20, NAME_Y = 44, WORDS_Y = 58;                         // the face, from the card's x and face top
  const ICON = 21, BIG_ICON = 26, FLAME_K = 0.6;                                   // picture sizes; the big picture's flame = 0.6 x its size
  const BAND = { x0: 4, x1: 104, gap: 4 };                                         // the words line's band, from the card's x
  const WORDS_PX = 10, MIN_PX = 9;                                                 // the words line's size, and the least a stat may shrink to
  const STACK = { name: 40, rows: [51, 61] };                                      // two stats on two rows (from the face top)
  const CARD_TAG = { y: 576, h: 12, px: 10 };                                      // a card's tag pill ("On 6 s", "BIG", "When raided"), under its middle
  const RAID_TAG = 'When raided';                                                  // the dimmed Barricade's tag (round three)
  const LOCK_NOPE = 'One lock at a time';                                          // ONE PADLOCK (D2): a touch on a hidden tab's place
  const REROLL = { x: 242, y: 590, w: 106, h: 44 };
  const RR_PAD = 2;
  const EROW = { iconX: 21, numX: 31, pipX: 52, pipEnd: 234, pipY: 604, pipH: 16, gap: 2, tagY: 628 };
  const OC_TAG_W = 70;
  const RB = L.rivalBox;                                                           // { 4, 38, 96, 64 }
  const LIP = 4;
  const FLIP_GAP = 0.08;                                                           // seconds between the cards of one deal flipping in
  const FLIP_DUR = 0.28;
  const AUTO_RING = 0.7;                                                           // the gold ring across the row after a free deal
  const RIVAL_FADE = 3.4;
  // Juice item 8 (run 1, step 6): the dock's own two effects, each a boolean switch and its numbers in this one table, read live at step
  // and draw time (the view's FEEL table is the view's; this one is exported as TWC.slotsDock.FEEL, so a page or a check can flip a switch).
  // pip: the energy pip that has just filled swells by pipScale (a fraction) and eases back over pipTime seconds. hop: a card that has just
  // become payable (your energy first reaches its cost) lifts hopLift px and comes back once over hopTime seconds, ease-out. Both are small
  // transforms on the existing drawings, with no layout number touched; with both off the dock draws exactly what it drew before.
  // ONE PADLOCK (2026-12-18, Contract D4 and D5 of .plans\ltw-lock-rule-flag-music.md): lock, the lock's juice: a card that becomes locked
  // squashes and pops its tab (1 to 1 + lockPop and back over lockPopTime s) and its gold frame sweeps on over lockSweep s; the other held
  // tabs shrink away over lockOut s, each lockStagger s after the one before it in slot order, and pop back over lockIn s with a small
  // overshoot when the lock goes. guard, the Re-roll guard: for guardTime s after a free deal lands for you a Re-roll touch sends nothing
  // and the button is dimmed, easing back. With lock false the tabs come and go at once; with guard false the button is as before.
  const DOCK_FEEL = { pip: true, pipTime: 0.26, pipScale: 0.45, hop: true, hopTime: 0.26, hopLift: 5,
    lock: true, lockOut: 0.15, lockIn: 0.22, lockStagger: 0.04, lockPop: 0.25, lockPopTime: 0.2, lockSweep: 0.25,
    guard: true, guardTime: 0.5 };
  // The in-match hint bubbles (the pointing hand and the short line over a card or a padlock). Off by default since 2026-12-04 (Baz: the
  // hints "look like it wants me to click those" and confused the owner, who could not tell whether he was meant to buy what they point
  // at). The only switch is the `on` field below: no menu, no URL parameter sets it. `on: true` gives exactly the earlier behaviour.
  // Exported as TWC.slotsDock.HINTS and read live, at the moment hints(s) is called.
  const DOCK_HINTS = { on: false };
  // Advance widths in em of the page font at weight 800 (the larger of Segoe UI Bold and Black, read from the font files), for
  // laying out the words line; any other character counts 0.6 em. Lower case a..z, then upper case A..Z.
  const EM_LOWER = [0.56, 0.64, 0.5, 0.64, 0.56, 0.43, 0.64, 0.62, 0.31, 0.31, 0.59, 0.31, 0.95, 0.63, 0.63, 0.64, 0.64, 0.44, 0.48, 0.42, 0.63, 0.59, 0.85, 0.62, 0.57, 0.51];
  const EM_UPPER = [0.75, 0.69, 0.63, 0.76, 0.55, 0.54, 0.73, 0.8, 0.35, 0.51, 0.69, 0.54, 0.99, 0.81, 0.77, 0.66, 0.77, 0.68, 0.57, 0.64, 0.74, 0.7, 1.05, 0.7, 0.65, 0.64];
  const EM_OTHER = { ' ': 0.28, '1': 0.58, '4': 0.62, '+': 0.71, '.': 0.32, ',': 0.32, ':': 0.32, [ARROW]: 0.86, [TIMES]: 0.71 };

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function fmt(v) { return K.fmtN(v); }
  function fmt2(v) { return String(Math.round(num(v, 0) * 100) / 100); }
  function pub(s) { return SL.publicView(s.m); }
  // your dock as shown (SHOWN AHEAD, 2026-12-16, slots-view.js's header): the taps on their way applied (V.ahead gives the rules'
  // dock itself when nothing is on its way or the session has no s.ahead)
  function dockOf(s) { return typeof V.ahead === 'function' ? V.ahead(s, SL.dockOf(s.m, 0)) : SL.dockOf(s.m, 0); }
  function padR(r, px, py) { return { x: r.x - px, y: r.y - py, w: r.w + 2 * px, h: r.h + 2 * py }; }
  function clockOf(secs) { const n = Math.round(num(secs, 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); }
  function ease(k) { return TWC.ease.outCubic(K.c01(k)); }
  function shown(dk) { return (dk.slots || [null, null, null]).slice(0, 3); }
  function optAt(dk, slot) { return (dk.options || []).find((o) => o.slot === slot) || null; }
  function playPt(i) { return SLOT_R[i] ? K.centre(SLOT_R[i]) : null; }
  // ONE PADLOCK (D1): slot i's padlock tab is offered (drawn and touchable) while it holds a card, the dock has the lock, and no card is
  // locked or this is the locked card; hidden while another card is locked. dk: the dock as shown (dockOf).
  function lockOf(dk) { return dk && dk.lockable ? num(dk.lock, -1) : -1; }
  function offerOf(dk, i) { const l = lockOf(dk); return !!dk && !!dk.lockable && !!(dk.slots || [])[i] && (l < 0 || l === i); }
  function hiddenOf(dk, i) { const l = lockOf(dk); return !!dk && !!dk.lockable && !!(dk.slots || [])[i] && l >= 0 && l !== i; }
  // ONE PADLOCK (D5): how much of the Re-roll guard is left now, 1 when a free deal has just landed for you down to 0 at guardTime
  // (0 outside it, or with DOCK_FEEL.guard off). Reads U.autoT, which step sets; never sets a clock.
  function guardLeft(s) {
    const U = s.ui;
    if (!U || DOCK_FEEL.guard !== true) return 0;
    const T = num(DOCK_FEEL.guardTime, 0), a = num(s.t, 0) - num(U.autoT, -9);
    return T > 0 && a >= 0 && a < T ? 1 - a / T : 0;
  }
  const FLY_TO = { x: (EROW.pipX + EROW.pipEnd) / 2, y: EROW.pipY + EROW.pipH / 2 };
  // The estimated width of a string at px (see EM_*), plus 3% for other fonts and rounding.
  function estW(str, px) {
    let em = 0;
    for (const ch of String(str)) {
      const c = ch.charCodeAt(0);
      if (c >= 97 && c <= 122) em += EM_LOWER[c - 97];
      else if (c >= 65 && c <= 90) em += EM_UPPER[c - 65];
      else em += num(EM_OTHER[ch], 0.6);
    }
    return em * px * 1.03;
  }
  // "3" when the normal and big numbers are the same, else "3->6"
  function arrow(a, b) { return b === undefined || b === a ? fmt(a) : fmt(a) + ARROW + fmt(b); }
  // Rally's push multiplier from its rule: x(cards.rally.mult, 2 when absent) in 'double' mode, else its dps.
  function rallyX(C) { return C.mode === 'double' ? num(C.mult, 2) : num(C.dps, 2); }
  // The big version of a card under these rules, or null (R.over is null on Base).
  function bigOf(R, c) { return R.over && R.over.cards && R.over.cards[c] ? R.over.cards[c] : null; }

  // What a card's words line says, read from the match's rules: [{ id, text }] (two stats for Brute and Giant, else one). big: the
  // card is big now, so each number that changes reads "normal->big".
  // board (THE GATE STOP, V4; optional): the session's board (s.view.board, or any spec with towers); on a 'row' board the Tower
  // upgrade's face reads "Add a tower", without one (or on any other board) "+1 tower shot" as before.
  function statsOf(R, c, big, board) {
    const C = R.cards[c] || {}, U = R.units || {}, B = big ? bigOf(R, c) : null;
    switch (c) {
      case 'brute': case 'giant': {
        const u = U[c] || {}, bu = B && B.unit ? B.unit : null;
        return [{ id: 'push', text: 'Push ' + arrow(u.push, bu ? num(bu.push, u.push) : undefined) },
          { id: 'hp', text: 'HP ' + arrow(u.hp, bu ? num(bu.hp, u.hp) : undefined) }];
      }
      case 'chargers':
        return [{ id: 'yank', text: arrow(C.count, B ? num(B.count, C.count) : undefined) + ' ' + TIMES + ' yank ' + arrow(C.yank, B ? num(B.yank, C.yank) : undefined) }];
      case 'spark': {
        // SPARK CLOUD (2026-12-14, round5: cards.spark.cloud): "<dmg> to all under the cloud", or "Cloud: <dmg> to all" where that would
        // be laid out under 9 px on the band; without the cloud as before
        if (C.cloud) {
          const long = fmt(C.dmg) + ' to all under the cloud';
          return [{ id: 'zap', text: WORDS_PX * (BAND.x1 - BAND.x0) / Math.max(1, estW(long, WORDS_PX)) >= MIN_PX ? long : 'Cloud: ' + fmt(C.dmg) + ' to all' }];
        }
        if (!B) return [{ id: 'zap', text: 'Zap ' + fmt(C.chain) + ' biggest' }];
        const dmg = num(B.dmg, C.dmg);
        return [{ id: 'zap', text: 'Zap ' + arrow(C.chain, num(B.chain, C.chain)) + (dmg !== C.dmg ? ' for ' + arrow(C.dmg, dmg) : ' biggest') }];
      }
      // one form on every tab, the seconds read from the rules: "Push x2 for 6 s" on round four's tabs, "Push x2 for 8 s" elsewhere. The
      // face does not name the guards, even where Rally counts them (cards.rally.guards): the designer's call of 2026-12-01, "guards are
      // just implied"; "The cards" text and the rule line still say it
      case 'rally': return [{ id: 'words', text: 'Push x' + fmt(rallyX(C)) + ' for ' + fmt(C.time) + ' s' }];
      case 'march': return [{ id: 'words', text: 'Army x' + fmt(C.walk) + ' speed' }];
      case 'upgrade': return [{ id: 'words', text: rowBoard(board) ? 'Add a tower' : '+1 tower shot' }];
      case 'overclock': return [{ id: 'words', text: C.mode === 'time' ? 'x' + fmt(C.mult) + ' energy ' + fmt(C.time) + ' s' : 'Next ' + fmt(C.next) + ' sooner' }];
      case 'garrison': return [{ id: 'words', text: '+1 guard' }];
      case 'gshield': return [{ id: 'words', text: '+' + fmt(C.hp) + ' gate shield' }];
      // BARRICADE, THE WALL (2026-12-08; cards.barricade.shove, round four's two tabs): "Wall holds 4 s"; elsewhere "Line holds N s"
      case 'barricade': return [{ id: 'words', text: (C.shove ? 'Wall holds ' : 'Line holds ') + fmt(C.time) + ' s' }];
      // BOMBARD (2026-12-09, V1; round four's two tabs): "Tower fire x2 for 6 s", the multiplier and seconds from the rules
      case 'bombard': return [{ id: 'words', text: 'Tower fire x' + fmt(C.mult) + ' for ' + fmt(C.time) + ' s' }];
      // METEOR (2026-12-14, round5): "10 to their gate", the damage from the rules
      case 'meteor': return [{ id: 'words', text: fmt(C.dmg) + ' to their gate' }];
      default: return [{ id: 'words', text: '' }];
    }
  }
  // The face's text layout (see the header, "words line"): { nameDy, words [{ id, text, x (from the card's x), dy (from the face
  // top), maxW, size }] }. Pure. board: optional, as statsOf (THE GATE STOP, V4); callers hand it the session's board (boardOf(s)).
  function rowBoard(board) { return !!board && typeof board === 'object' && board.towers === 'row'; }
  function boardOf(s) { return s && s.view && s.view.board ? s.view.board : null; }
  function faceOf(R, c, big, board) {
    const st = statsOf(R, c, big, board), band = BAND.x1 - BAND.x0, mid = (BAND.x0 + BAND.x1) / 2;
    const item = (s, x, dy, maxW) => ({ id: s.id, text: s.text, x, dy, maxW, size: Math.min(WORDS_PX, WORDS_PX * maxW / Math.max(1, estW(s.text, WORDS_PX))) });
    if (st.length === 1) return { nameDy: NAME_Y, words: [item(st[0], mid, WORDS_Y, band)] };
    const [a, b] = st, wa = estW(a.text, WORDS_PX), wb = estW(b.text, WORDS_PX), room = band - BAND.gap;
    if (wa <= room / 2 && wb <= room / 2) {
      return { nameDy: NAME_Y, words: [item(a, BAND.x0 + room / 4, WORDS_Y, room / 2), item(b, BAND.x1 - room / 4, WORDS_Y, room / 2)] };
    }
    if (WORDS_PX * room / (wa + wb) >= MIN_PX) {
      const la = room * wa / (wa + wb), lb = room - la;
      return { nameDy: NAME_Y, words: [item(a, BAND.x0 + la / 2, WORDS_Y, la), item(b, BAND.x1 - lb / 2, WORDS_Y, lb)] };
    }
    return { nameDy: STACK.name, words: [item(a, mid, STACK.rows[0], band), item(b, mid, STACK.rows[1], band)] };
  }
  // The running tag: seconds left of a timed buff (Rally, Quick march, Barricade, Overclock).
  function runWord(o) {
    const v = num(o && o.running, 0);
    return v > 0 ? 'On ' + Math.ceil(v - 1e-6) + ' s' : '';
  }
  // Why a card cannot be played now: SL.whyNot, and (SHOWN AHEAD, 2026-12-16) for a card the rules would take now but the shown dock
  // cannot pay for (energy held by a tap on its way) 'energy', or 'notOffered' when the shown dock no longer holds it. With no s.ahead
  // exactly SL.whyNot. dk: the shown dock when the caller has it (else read here).
  function whyOf(s, c, dk) {
    const why = SL.whyNot(s.m, 0, c);
    if (why !== null || !s.ahead) return why;
    const o = ((dk || dockOf(s)).options || []).find((x) => x && x.card === c);
    return !o ? 'notOffered' : o.playable ? null : 'energy';
  }
  function reasonOf(s, c) {
    const why = whyOf(s, c);
    if (why === 'energy') { const o = (dockOf(s).options || []).find((x) => x.card === c); return 'Need ' + fmt(o ? o.cost : s.m.R.cards[c].cost); }
    if (why === 'full') return 'Army full';
    if (why === 'raid') return 'Only when raided';      // round three: a Barricade outside a raid (reported before 'energy')
    if (why === 'notOffered' || why === 'card') return 'Not held';
    return 'Not now';
  }

  /* ------------------------------------------------------------------ parts: the dock's geometry and faces now (drawDock draws these) */
  // One source for what is on screen: drawDock draws from it and check.mjs reads it. Pure: reads s.m (dockOf for side 0, publicView
  // and the match's rules) and nothing else.
  function parts(s) {
    const m = s.m, R = m.R, dk = dockOf(s), energy = num(dk.energy, 0);
    const cap = Math.max(1, Math.round(num(dk.cap, R.energy.cap)));
    const span = EROW.pipEnd - EROW.pipX, pw = (span - EROW.gap * (cap - 1)) / cap;
    const lock = num(dk.lock, -1), slots = shown(dk);
    const cards = [];
    for (let i = 0; i < 3; i++) {
      const c = slots[i], r = SLOT_R[i];
      if (!c) { cards.push({ slot: i, card: null, rect: r, play: null, lockHit: null, tab: null, lockOn: false, locked: false, big: false, fill: 0, fill2: 0, tag: null, face: null, flame: null, needs: null, dim: 0 }); continue; }
      const o = optAt(dk, i), cost = o ? num(o.cost, 0) : num(R.cards[c].cost, 0);
      const short = !!o && !o.playable && whyOf(s, c, dk) === 'energy';
      const hasBig = !!o && o.bigAt !== undefined, big = hasBig && !!o.big;
      // round three: a Barricade outside a raid (needs: 'raid') is dimmed with no gold fill and tagged "When raided"
      const needs = o && typeof o.needs === 'string' ? o.needs : null, raid = needs === 'raid';
      let fill2 = 0;
      if (hasBig) fill2 = big ? 1 : energy >= cost - 1e-9 ? K.c01((energy - cost) / Math.max(1e-9, num(o.bigAt, cost * 2) - cost)) : 0;
      const fill = short ? K.c01(energy / Math.max(1, cost)) : 0;
      const run = o ? runWord(o) : '';
      const tagText = big ? 'BIG' : raid ? RAID_TAG : run;
      const tw = big ? 34 : raid ? Math.ceil(estW(RAID_TAG, CARD_TAG.px)) + 12 : 46;
      // ONE PADLOCK (D1): tab is the drawn tab while it is offered (null while another card is locked); lockHit stays the corner's
      // touch area on every held card (a hidden tab's place answers "One lock at a time" and is never part of the card's play area)
      const on = offerOf(dk, i);
      cards.push({
        slot: i, card: c, rect: r, play: padR(r, CARD_PAD, CARD_PAD), lockHit: dk.lockable ? LOCK_HIT[i] : null, tab: on ? TAB_R[i] : null, lockOn: on,
        locked: lock === i, big, bigAt: hasBig ? o.bigAt : null, cost, fill, fill2, needs,
        dim: !o ? 0.6 : o.playable ? 0 : fill > 0 ? 0.55 : 0.75,
        tag: tagText ? { text: tagText, key: big ? 'crystal' : raid ? 'stoneDark' : 'hp', size: CARD_TAG.px, rect: { x: r.x + r.w / 2 - tw / 2, y: CARD_TAG.y, w: tw, h: CARD_TAG.h } } : null,
        face: faceOf(R, c, big, boardOf(s)),
        flame: big ? { x: r.x + PIC_DX, dy: PIC_Y, size: FLAME_K * BIG_ICON } : null,
      });
    }
    const out = {
      cards,
      reroll: { rect: REROLL, touch: padR(REROLL, RR_PAD, RR_PAD), cost: num(dk.rerollCost, 0), label: 'Re-roll ' + fmt(num(dk.rerollCost, 0)), can: !!dk.canReroll && !m.over },
      energy: { number: { x: EROW.iconX - 8, y: EROW.pipY, w: EROW.pipX - 2 - (EROW.iconX - 8), h: EROW.pipH }, pips: { x: EROW.pipX, y: EROW.pipY, w: span, h: EROW.pipH }, cap, pw },
      ocTag: null,
    };
    const oc = num(pub(s).sides[0].buffs.oc, 0);
    if (oc > 0) out.ocTag = { rect: { x: EROW.pipX, y: EROW.tagY - 5, w: OC_TAG_W, h: 10 }, text: 'x' + fmt(R.cards.overclock.mult) + ' ' + Math.ceil(oc - 1e-6) + ' s' };
    return out;
  }

  /* ------------------------------------------------------------------ per-match state (s.ui only) */
  function init(s) {
    const dk = dockOf(s);
    s.ui = {
      ok: true,
      prev: shown(dk),          // the cards shown per slot on the last step (where a played card was)
      gone: null,               // { card, slot, t, big }: the card you just played, leaving as a ghost
      fillT: [-9, -9, -9],      // when each slot last got a new card (a pop, or the start of its flip)
      flip: [false, false, false],   // that slot's card came from a Re-roll or a free deal: it flips in (a locked card never does)
      autoT: -9,                // when the free deal last came (the gold ring across the row)
      rareT: [-9, -9, -9],      // when a rare last arrived in each slot (the flourish)
      lockT: -9, lockSlot: -1,  // your last lock tap (the tab pops)
      rerollT: -9, ocT: -9,
      pipT: -9, pipIdx: -1,     // DOCK_FEEL.pip: when the energy last filled another whole pip, and which pip it was
      pipPrev: Math.floor(num(dk.energy, 0) + 1e-6),   // whole energy on the last step
      hopT: [-9, -9, -9],       // DOCK_FEEL.hop: when each slot's card last became payable
      shortPrev: [null, null, null],   // per slot on the last step: { card, short } (short: held and only energy stands in the way)
      plays: 0,                // cards you have played this match
      rivalT: -99, rivalRerollT: -99, rivalLast: null, rivalBig: false,
      nopeSlot: -1, nopeBtn: null, nopeLock: -1,
      ruleT: 0,                 // seconds the rule hint's condition has held (it stops after a while)
      // ONE PADLOCK (D4): the tabs' clocks, set in step whatever DOCK_FEEL.lock says
      lockPrev: lockOf(dk),     // the locked slot as shown on the last step (-1 none)
      tabHid: [0, 1, 2].map((i) => hiddenOf(dk, i)),   // each slot's tab hidden (D1) as of the last step
      tabT: [-9, -9, -9],       // when each tab's last shrink (hidden) or pop back (shown) starts; -99 hidden at once (dealt under a lock)
      popT: -9, popSlot: -1,    // when a card last became locked, and which (its tab squashes and pops)
      sweepT: -9, sweepSlot: -1,   // the same moment and slot, for the gold frame's sweep
    };
  }

  /* ------------------------------------------------------------------ step: every clock advances here */
  function flourish(s, slot, card) {
    if (K.rarity(card, s.m) !== 'rare') return;
    const r = SLOT_R[slot];
    if (!r) return;
    s.ui.rareT[slot] = s.t;
    TWC.fx.ring(s.fx, r.x + r.w / 2, r.y + r.h / 2, 58, 'gold');
    TWC.fx.burst(s.fx, r.x + r.w / 2, r.y + r.h / 2, 'star', 9);
    // "Rare!" rises out of the dock; kept left of x 280 so it never crosses the "You" pill (x 301 to 343, y 472 to 496)
    TWC.fx.text(s.fx, Math.min(r.x + r.w / 2, 280), r.y + 12, 'Rare!', 'gold', { size: 14, life: 0.9 });
  }
  function step(s, dt) {
    const U = s.ui;
    if (!U || !U.ok) return;
    const dk = dockOf(s);
    for (const e of s.fresh) {
      if (!e) continue;
      if (e.side === 0) {
        if (e.type === 'cardPlayed') {
          // SHOWN AHEAD: a play whose look came on the tap (V.aheadShown) is not played again; it still counts
          if (!(V.aheadShown && V.aheadShown(s, e))) {
            const card = typeof e.card === 'string' ? e.card : null;
            lookPlay(s, card, card ? U.prev.indexOf(card) : -1, !!e.big);
          }
          U.plays += 1;
        } else if (e.type === 'deal' && Array.isArray(e.cards)) {
          // a Re-roll or a free deal: only the unlocked cards flip in, one after another; the locked card (kept) stays still. The start
          // deal pops. Purely a look: the cards are in your hand (and playable) on this tick.
          const flip = e.why === 'auto' || e.why === 'reroll';
          if (e.why === 'auto') U.autoT = s.t;
          let n = 0;
          e.cards.forEach((c, i) => {
            if (i > 2 || e.kept === i || !c) return;
            U.fillT[i] = s.t + (flip ? FLIP_GAP * n++ : 0); U.flip[i] = flip;
            flourish(s, i, c);
          });
        } else if (e.type === 'reroll') {
          if (!(V.aheadShown && V.aheadShown(s, e))) lookReroll(s);
        } else if (e.type === 'lock') {
          if (!(V.aheadShown && V.aheadShown(s, e))) lookLock(s, num(e.slot, -1));
        } else if (e.type === 'buff' && e.card === 'overclock') {
          U.ocT = s.t;
          TWC.fx.ring(s.fx, FLY_TO.x, FLY_TO.y, 60, 'gold');
        }
      } else if (e.side === 1) {
        // public events only (the session never hands this file the Rival's private ones)
        if (e.type === 'cardPlayed' && typeof e.card === 'string') {
          U.rivalLast = e.card; U.rivalBig = !!e.big; U.rivalT = s.t;
          TWC.fx.ring(s.fx, RB.x + RB.w / 2, RB.y + RB.h - 18, 40, 'foe');
        } else if (e.type === 'reroll') U.rivalRerollT = s.t;
      }
    }
    // juice item 8: both clocks are set here (never in draw) whatever the switches say, so a switch only decides what is drawn
    const en = Math.floor(num(dk.energy, 0) + 1e-6);
    if (en > U.pipPrev) { U.pipT = s.t; U.pipIdx = en - 1; }          // a point of energy has arrived: the pip it filled pops
    U.pipPrev = en;
    const now = shown(dk);
    for (let i = 0; i < 3; i++) {
      const c = now[i], o = c ? optAt(dk, i) : null, was = U.shortPrev[i];
      const short = !!o && !o.playable && whyOf(s, c, dk) === 'energy';
      // short before, the same card and payable now, and not a card that arrived this step: its energy has just reached its cost
      if (!s.m.over && was && was.short && was.card === c && o && o.playable && U.fillT[i] < s.t) U.hopT[i] = s.t;
      U.shortPrev[i] = { card: c || null, short };
    }
    // ONE PADLOCK (D4): the lock's clocks, from the dock as shown, set here whatever DOCK_FEEL.lock says (a switch only decides what is
    // drawn). A card that has just become locked: its tab pops and its frame sweeps on. A held tab that turns hidden with the same card
    // in its slot shrinks away; one that turns hidden because its card was just dealt under the lock is hidden at once (no tab, no
    // animation); one that comes back with the same card pops back. Each kind of change is staggered in slot order.
    const lockNow = lockOf(dk), stg = Math.max(0, num(DOCK_FEEL.lockStagger, 0));
    if (lockNow !== U.lockPrev && lockNow >= 0) { U.popT = s.t; U.popSlot = lockNow; U.sweepT = s.t; U.sweepSlot = lockNow; }
    U.lockPrev = lockNow;
    let nOut = 0, nIn = 0;
    for (let i = 0; i < 3; i++) {
      const hid = hiddenOf(dk, i);
      if (hid === U.tabHid[i]) continue;
      const same = !!now[i] && U.prev[i] === now[i];
      U.tabT[i] = hid ? (same ? s.t + stg * nOut++ : -99) : (same ? s.t + stg * nIn++ : -9);
      U.tabHid[i] = hid;
    }
    U.prev = shown(dk);
    // SHOWN AHEAD (B4): a tap the rules refused after its look was shown comes back with the shake and the reason
    if (V.aheadDone) for (const d of V.aheadDone(s)) {
      if (!d || d.ok !== false) continue;
      if (d.type === 'play' && SLOT_R[d.slot]) { U.nopeSlot = d.slot; V.nope(s, SLOT_R[d.slot], reasonOf(s, d.card)); }
      else if (d.type === 'reroll') { U.nopeBtn = 'reroll'; V.nope(s, REROLL, 'Not now'); }
      else if (d.type === 'lock' && TAB_R[d.slot]) { U.nopeLock = d.slot; V.nope(s, TAB_R[d.slot], 'Not now'); }
    }
    if (s.started && !s.m.over && ruleWanted(s, dk)) U.ruleT += dt;
  }
  // The looks of your own play, Re-roll and lock (the cardPlayed, reroll and lock events above; SHOWN AHEAD: onPointer plays them on
  // the tap instead, and the event then plays nothing). Each call is the old handler's lines, in the same order with the same arguments.
  function lookPlay(s, card, slot, big) {
    const r = SLOT_R[slot];
    s.ui.gone = card ? { card, slot, t: s.t, big } : null;
    if (r) { TWC.fx.ring(s.fx, r.x + r.w / 2, r.y + r.h / 2, 50, big ? 'crystal' : 'gold'); TWC.fx.burst(s.fx, r.x + r.w / 2, r.y + r.h / 2 - 6, 'star', 6); }
  }
  function lookReroll(s) {
    s.ui.rerollT = s.t; TWC.fx.ring(s.fx, REROLL.x + REROLL.w / 2, REROLL.y + REROLL.h / 2, 40, 'gold');
  }
  function lookLock(s, slot) {
    const U = s.ui;
    U.lockT = s.t; U.lockSlot = slot;
    const t = TAB_R[U.lockSlot];
    if (t) TWC.fx.ring(s.fx, t.x + t.w / 2, t.y + t.h / 2, 28, 'gold');
  }
  // SHOWN AHEAD (B2): after a send that returned true, the tap's look now when the view kept it as a tap on its way (V.aheadTap); a
  // session with no s.ahead has no item, so nothing happens here
  function lookAhead(s) {
    const it = V.aheadTap ? V.aheadTap(s) : null;
    if (!it) return;
    if (it.type === 'play') lookPlay(s, it.card, it.slot, !!it.big);
    else if (it.type === 'reroll') lookReroll(s);
    else if (it.type === 'lock') lookLock(s, num(dockOf(s).lock, -1));   // the slot locked now as shown (-1 on a release)
  }

  /* ------------------------------------------------------------------ input (on 'down' only: one tap, one input) */
  // What a point touches: the Re-roll button, a held card's padlock tab, the rest of a card that is one of your options, or null.
  // ONE PADLOCK (D1, D2): a held card's tab is touchable only while it is offered (offerOf); the place of a hidden one gives
  // { id: 'lockNo<k>', refuse: <the locked slot> }, which sends nothing. The card's play area still leaves out that corner.
  function hitAt(s, x, y) {
    const dk = dockOf(s);
    if (K.inRect(x, y, padR(REROLL, RR_PAD, RR_PAD))) return { id: 'reroll' };
    if (dk.lockable) {
      for (let k = 0; k < 3; k++) {
        if (!dk.slots[k] || !K.inRect(x, y, LOCK_HIT[k])) continue;
        return offerOf(dk, k) ? { id: 'lock' + k, lock: k, rect: TAB_R[k] } : { id: 'lockNo' + k, refuse: lockOf(dk) };
      }
    }
    for (const o of dk.options || []) {
      const r = SLOT_R[o.slot];
      if (r && K.inRect(x, y, padR(r, CARD_PAD, CARD_PAD)) && !(dk.lockable && K.inRect(x, y, LOCK_HIT[o.slot]))) return { id: o.card, card: o.card, slot: o.slot, rect: r };
    }
    return null;
  }
  function onPointer(s, type, x, y) {
    const U = s.ui;
    if (!U || !U.ok) return;
    if (type === 'down') {
      const h = hitAt(s, x, y);
      s.ptr.id = h && h.id ? h.id : null;
      if (!h) return;
      // ONE PADLOCK (D5): inside the Re-roll guard a touch on Re-roll sends nothing, shows no words and no press
      if (h.id === 'reroll' && guardLeft(s) > 0) { s.ptr.id = null; return; }
      U.nopeSlot = -1; U.nopeBtn = null; U.nopeLock = -1;
      // ONE PADLOCK (D2): a hidden tab's place sends nothing; the locked card's tab shakes and says why
      if (h.refuse !== undefined) {
        if (TAB_R[h.refuse]) { U.nopeLock = h.refuse; V.nope(s, TAB_R[h.refuse], LOCK_NOPE); }
        return;
      }
      if (h.id === 'reroll') {
        const dk = dockOf(s);
        if (!V.send(s, { type: 'reroll' })) { U.nopeBtn = 'reroll'; V.nope(s, REROLL, 'Need ' + fmt(dk.rerollCost)); }
        else lookAhead(s);
        return;
      }
      if (h.lock !== undefined) {
        if (!V.send(s, { type: 'lock', slot: h.lock })) { U.nopeLock = h.lock; V.nope(s, h.rect, 'Not now'); }
        else lookAhead(s);
        return;
      }
      if (!V.send(s, { type: 'play', card: h.card })) { U.nopeSlot = h.slot; V.nope(s, h.rect, reasonOf(s, h.card)); }
      else lookAhead(s);
    } else if (type === 'move') {
      if (s.ptr.down && s.ptr.id) { const h = hitAt(s, x, y); if (!h || h.id !== s.ptr.id) s.ptr.id = null; }   // slid off: let go
    } else if (type === 'up') {
      s.ptr.id = null;
    }
  }

  /* ------------------------------------------------------------------ hints (at most three per tab, each at most twice) */
  const RULE_HINT_FOR = 30;                         // seconds the rule hint may be offered (room for two showings), then it stops
  // The rule hint follows the rules in force: with a Barricade that works only when raided (round three) it is about locking a
  // dimmed one for the next raid; else with big versions (round two) about waiting for one; else (Base) about the lock.
  function raidOnly(R) { return !!(R.cards.barricade && R.cards.barricade.raid); }
  // ONE PADLOCK (D3): only a dimmed Barricade whose padlock is offered (no card locked), so no hint points at a hidden tab
  function dimmedOpt(dk) { return (dk.options || []).find((o) => o.needs === 'raid' && o.slot !== num(dk.lock, -1) && offerOf(dk, o.slot)) || null; }
  function waitOpt(dk) { return (dk.options || []).find((o) => o.bigAt !== undefined && !o.big) || null; }
  function ruleWanted(s, dk) {
    if (num(s.ui.plays, 0) < 1) return false;
    if (raidOnly(s.m.R)) return !!dk.lockable && !!dimmedOpt(dk);
    if (s.m.R.over) return !!waitOpt(dk);
    return num(dk.lock, -1) < 0 && shown(dk).filter(Boolean).length >= 2 && s.mt >= 6;
  }
  function ruleHint(s, dk) {
    if (!ruleWanted(s, dk) || num(s.ui.ruleT, 0) > RULE_HINT_FOR) return null;
    if (raidOnly(s.m.R)) {
      const o = dimmedOpt(dk);
      return o ? { id: 'rule', text: 'Lock it for the next raid', sub: 'Barricade only works when raided', target: K.centre(LOCK_HIT[o.slot]) } : null;
    }
    if (s.m.R.over) {
      const o = waitOpt(dk);
      return o ? { id: 'rule', text: 'Wait and it turns big', sub: 'Big ' + K.cardName(o.card) + ' at ' + fmt(o.bigAt) + ' energy', target: playPt(o.slot) } : null;
    }
    const k = shown(dk).findIndex(Boolean);
    return k < 0 ? null : { id: 'rule', text: 'Lock a card to keep it', sub: 'Tap its padlock: a Re-roll leaves it', target: K.centre(LOCK_HIT[k]) };
  }
  function hints(s) {
    if (DOCK_HINTS.on !== true) return null;     // the switch is read live, at call time
    const dk = dockOf(s), P = pub(s), me = P.sides[0];
    const can = (dk.options || []).filter((o) => o.playable);
    if (num(s.ui.plays, 0) === 0 && can.length) {
      return { id: 'play', text: 'Tap a card to play it', sub: 'Energy pays for it', target: playPt(can[0].slot), hand: true };
    }
    const rh = ruleHint(s, dk);
    if (rh) return rh;
    if (P.zone !== 1 && num(me.raids, 0) === 0 && num(s.ui.plays, 0) >= 2 && s.mt >= 15 && can.length) {
      const pick = ['chargers', 'giant', 'brute', 'rally', 'spark'].map((c) => can.find((o) => o.card === c)).find(Boolean) || can[0];
      return { id: 'zone', text: 'Get the line into the red zone', sub: 'Then your tower fires on their gate', target: playPt(pick.slot) };
    }
    return null;
  }

  /* ------------------------------------------------------------------ stats (the result card) */
  function stats(s) {
    const list = (side) => {
      const n = {}, big = {};
      for (const e of s.m.events) {
        if (!e || e.type !== 'cardPlayed' || e.side !== side || e.blank || typeof e.card !== 'string') continue;
        n[e.card] = (n[e.card] || 0) + 1;
        if (e.big) big[e.card] = (big[e.card] || 0) + 1;
      }
      const out = [];
      for (const c of POOL) {
        if (!n[c]) continue;
        const marks = [];
        if (side === 0 && K.rarity(c, s.m) === 'rare') marks.push('rare');
        if (big[c]) marks.push(big[c] + ' big');
        out.push(SHORT[c] + ' ' + n[c] + (marks.length ? ' (' + marks.join(', ') + ')' : ''));
      }
      return out.length ? out.join(', ') : 'nothing';
    };
    return ['You played: ' + list(0), 'Rival played: ' + list(1)];
  }

  /* ------------------------------------------------------------------ drawing: one card button */
  // part: one of parts(s).cards (or the ghost of a played card); o: { press 0..1, dim 0..1, alpha, scale, dx, rareK, popK }
  function drawCardBtn(ctx, th, s, part, o) {
    const DR = TWC.draw, r = part.rect, card = part.card, lip = th.flat ? 0 : LIP, press = K.c01(num(o.press, 0));
    const top = r.y + lip * press, fh = r.h - lip, cx = r.x + r.w / 2, big = !!part.big;
    const face = { x: r.x, y: top, w: r.w, h: fh };
    const rar = K.rarity(card, s.m), sc = num(o.scale, 1);
    const F = part.face || faceOf(s.m.R, card, big, boardOf(s));
    const SK = (th && th.skin) || {}, PC = th && th.pieces;
    ctx.save();
    ctx.globalAlpha *= K.c01(num(o.alpha, 1));
    ctx.translate(cx + num(o.dx, 0), r.y + r.h / 2); ctx.scale(sc, sc); ctx.translate(-cx, -(r.y + r.h / 2));
    // the pieces: 'card' is the shadow, the lip and the face (see THE PIECES); a no leaves the skin's shadow, the lip and the face
    const cardPc = !!(PC && PC.draw(ctx, 'card', r.x, top, r.w, r.h - lip * press));
    if (SK.cardShadow && !cardPc) {                   // the skin: a soft drop shadow under the card (under the gold frame too)
      TWC.path.begin(ctx); TWC.path.rrect(ctx, r.x + 1, r.y + lip + 3, r.w - 2, fh, 11);
      ctx.fillStyle = th.c.shade; ctx.fill();
    }
    // the locked card: a gold frame round the whole button. ONE PADLOCK (D4): o.sweep (0 to 1, only just after the card became locked
    // with DOCK_FEEL.lock on) draws that share of it, starting at the path's start and running round; otherwise the whole frame as before
    const sweep = typeof o.sweep === 'number' ? K.c01(o.sweep) : 1;
    if (part.locked && sweep > 0) {
      const fw = r.w + 6, fh2 = r.h + 6, per = 2 * (fw + fh2) - (8 - 2 * Math.PI) * 14;   // the frame's length round its rounded corners
      if (sweep < 1) { ctx.save(); ctx.setLineDash([per * sweep, per + 1]); }
      TWC.path.begin(ctx); TWC.path.rrect(ctx, r.x - 3, r.y - 3, fw, fh2, 14);
      ctx.strokeStyle = TWC.rgba(th.c.ink, 0.8); ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 3.5; ctx.stroke();
      if (sweep < 1) ctx.restore();
    }
    if (o.rareK > 0) {                                // a rare just arrived: a gold halo that fades
      TWC.path.begin(ctx); TWC.path.rrect(ctx, r.x - 5, top - 5, r.w + 10, fh + 10, 15);
      ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), K.c01(o.rareK)); ctx.lineWidth = 6; ctx.stroke();
    }
    if (!cardPc) {
      if (lip) TWC.shape.rrect(ctx, th, r.x, r.y + lip, r.w, fh, 11, 'panelDark', { lw: 0.8 });
      TWC.shape.rrect(ctx, th, face.x, face.y, face.w, face.h, 11, 'panel', { lw: 0.8 });
    }
    // the picture: on a tinted disc, or (big) bigger and on the purple flame, the field's own; then the name and the words line
    const px = r.x + PIC_DX, py = top + PIC_Y;
    if (big) {
      K.flame(ctx, px, py, FLAME_K * BIG_ICON, s.t, th, 1, part.slot);
      K.cardIcon(ctx, card, px, py, BIG_ICON, th, 'you', true);
    } else {
      if (SK.plate) {                                 // the skin: a dark plate rimmed in the card's tint, in place of the disc
        TWC.path.begin(ctx); TWC.path.rrect(ctx, px - 14, py - 14, 28, 28, 8);
        ctx.fillStyle = TWC.col(th, 'plate'); ctx.fill();
        ctx.strokeStyle = TWC.col(th, TINT[card] || 'panelDark'); ctx.lineWidth = 2; ctx.stroke();
      } else TWC.shape.circle(ctx, th, px, py, 13, TINT[card] || 'panelDark', { lw: 0.6 });
      K.cardIcon(ctx, card, px, py, ICON, th, 'you', false);
    }
    DR.text(ctx, th, K.cardName(card), cx, top + F.nameDy, { size: 12, weight: 900, colourKey: 'ink', role: 'head', maxW: r.w - 12, glow: false });
    for (const w of F.words) {
      DR.text(ctx, th, w.text, r.x + w.x, top + w.dy, { size: w.size, weight: 800, colourKey: big ? 'crystal' : 'ink', outline: big ? 'ink' : false, alpha: big ? 1 : 0.82, maxW: w.maxW, glow: false });
    }
    // not playable now: dim (a running buff is never a reason: a replay adds time)
    const dim = K.c01(num(o.dim, 0));
    if (dim > 0) {
      TWC.path.begin(ctx); TWC.path.rrect(ctx, face.x, face.y, face.w, face.h, 11);
      ctx.fillStyle = TWC.rgba(th.c.dark, 0.42 * dim); ctx.fill();
    }
    // the gold wipe rises as your energy nears the cost; with big versions a second fill in crystal rises from the cost to bigAt
    const fill = K.c01(part.fill), fill2 = K.c01(part.fill2);
    if (fill > 0.002 || fill2 > 0.002) {
      ctx.save();
      TWC.path.begin(ctx); TWC.path.rrect(ctx, face.x, face.y, face.w, face.h, 11); ctx.clip();
      for (const [f, key] of [[fill, 'gold'], [fill2, 'crystal']]) {
        if (f <= 0.002) continue;
        const h = fh * f;
        ctx.fillStyle = TWC.rgba(TWC.col(th, key), 0.4); ctx.fillRect(face.x, face.y + fh - h, face.w, h);
        ctx.fillStyle = TWC.col(th, key); ctx.fillRect(face.x, face.y + fh - h, face.w, 2);
      }
      ctx.restore();
    }
    K.rim(ctx, face, rar, s.t, th, 11);
    if (o.popK > 0) {                                 // a fresh card: a white flash
      TWC.path.begin(ctx); TWC.path.rrect(ctx, face.x, face.y, face.w, face.h, 11);
      ctx.fillStyle = TWC.rgba(TWC.col(th, 'white'), 0.5 * K.c01(o.popK)); ctx.fill();
    }
    // the cost badge (big: the doubled cost on a crystal badge)
    const bx = r.x + r.w - 11, by = top + 11;
    TWC.shape.circle(ctx, th, bx, by, big ? 12 : 11, big ? 'crystal' : 'spark', { lw: 0.8 });
    DR.text(ctx, th, fmt(part.cost), bx, by + 0.5, { size: 13, weight: 900, colourKey: 'ink', maxW: big ? 18 : 16, glow: false });
    // the tag under the card's middle: "BIG", "When raided" (a dimmed Barricade; drawn after the dim, so it reads at full
    // strength), or the seconds its buff still runs
    if (part.tag) {
      const t = part.tag.rect, ty = t.y + (top - r.y);
      TWC.shape.rrect(ctx, th, t.x, ty, t.w, t.h, t.h / 2, part.tag.key, { lw: 0.7 });
      DR.text(ctx, th, part.tag.text, t.x + t.w / 2, ty + t.h / 2 + 0.5, { size: num(part.tag.size, CARD_TAG.px), weight: 900, colourKey: 'white', outline: true, maxW: t.w - 6 });
    }
    ctx.restore();
  }
  // The padlock tab on a held card's top-left corner: open on an unlocked card, closed and gold on the locked one.
  // ONE PADLOCK (D4): look { k, a } is the tab's size and alpha from tabLook (1, 1 at rest, so the calls are as before); with
  // DOCK_FEEL.lock on, the tab of a card that has just become locked squashes and pops on top of the press effect (popOf).
  function drawTab(ctx, th, s, k, locked, look) {
    const U = s.ui, t = TAB_R[k], held = s.ptr.down && s.ptr.id === 'lock' + k;
    const pk = U.lockSlot === k ? K.pressK(s, U.lockT, 0.3) : 0;
    const dx = U.nopeLock === k ? K.shakeX(s) : 0, dy = held ? 1.5 : 0, sc = 1 + 0.12 * pk;
    const lk = look ? num(look.k, 1) : 1, la = look ? K.c01(num(look.a, 1)) : 1, pop = popOf(s, k);
    const sx = sc * lk * pop.x, sy = sc * lk * pop.y;
    const cx = t.x + t.w / 2 + dx, cy = t.y + t.h / 2 + dy;
    ctx.save();
    if (la < 1) ctx.globalAlpha *= la;
    ctx.translate(cx, cy); ctx.scale(sx, sy); ctx.translate(-cx, -cy);
    TWC.shape.rrect(ctx, th, t.x + dx, t.y + dy, t.w, t.h, 9, locked ? 'gold' : 'panelDark', { stroke: 'ink', lw: 0.9 });
    K.padlock(ctx, cx, cy, 21, locked, th);
    ctx.restore();
  }
  // ONE PADLOCK (D4): the squash and pop of slot k's tab, { x, y } scales (1, 1 outside it or with DOCK_FEEL.lock off). Over lockPopTime
  // s it grows to 1 + lockPop and back; for the first 40% it is also squashed (wider and flatter). Reads the clock step set.
  function popOf(s, k) {
    const U = s.ui, none = { x: 1, y: 1 };
    if (DOCK_FEEL.lock !== true || U.popSlot !== k) return none;
    const T = num(DOCK_FEEL.lockPopTime, 0), u = T > 0 ? (num(s.t, 0) - num(U.popT, -9)) / T : 1;
    if (!(u >= 0 && u < 1)) return none;
    const p = num(DOCK_FEEL.lockPop, 0), g = p * Math.sin(Math.PI * u), q = u < 0.4 ? 0.5 * p * Math.sin(Math.PI * u / 0.4) : 0;
    return { x: 1 + g + q, y: 1 + g - q };
  }
  // ONE PADLOCK (D4): the share of slot i's gold frame drawn now while it sweeps on (0 to 1), or undefined for the whole frame (not
  // locked, DOCK_FEEL.lock off, or past lockSweep). A card locked since the last step (step has not seen it yet) starts at 0.
  function sweepOf(s, i, part) {
    const U = s.ui;
    if (DOCK_FEEL.lock !== true || !part || !part.locked) return undefined;
    if (U.lockPrev !== i) return 0;
    if (U.sweepSlot !== i) return undefined;
    const T = num(DOCK_FEEL.lockSweep, 0), u = T > 0 ? (num(s.t, 0) - num(U.sweepT, -9)) / T : 1;
    return u >= 0 && u < 1 ? ease(u) : undefined;
  }
  // ONE PADLOCK (D4): how slot i's tab is drawn now, { k: size, a: alpha }, or null when it is not drawn. With DOCK_FEEL.lock off it
  // follows D1 at once (offered: full size; hidden: nothing). With it on it eases from the clocks step set: a tab going hidden shrinks
  // and fades over lockOut s from U.tabT, one coming back pops from nothing with a small overshoot over lockIn s.
  function tabLook(s, dk, i) {
    const U = s.ui, full = { k: 1, a: 1 };
    if (DOCK_FEEL.lock !== true) return hiddenOf(dk, i) ? null : full;
    // a card dealt under the lock since the last step (step has not seen it yet): no tab, as step will decide
    if (!U.tabHid[i] && hiddenOf(dk, i) && U.prev[i] !== shown(dk)[i]) return null;
    if (U.tabHid[i]) {
      const k = (num(s.t, 0) - num(U.tabT[i], -99)) / Math.max(0.01, num(DOCK_FEEL.lockOut, 0.15));
      if (k >= 1) return null;
      return k <= 0 ? full : { k: 1 - ease(k), a: 1 - k };
    }
    const k = (num(s.t, 0) - num(U.tabT[i], -9)) / Math.max(0.01, num(DOCK_FEEL.lockIn, 0.22));
    if (k >= 1) return full;
    return k <= 0 ? null : { k: TWC.ease.outBack(k), a: K.c01(3 * k) };
  }
  function drawFrame(ctx, th, r) {
    const SK = (th && th.skin) || {}, PC = th && th.pieces;
    if (PC && PC.draw(ctx, 'well', r.x + 1, r.y + 1, r.w - 2, r.h - 2 - (th.flat ? 0 : LIP))) return;   // the pieces: 'well'
    ctx.save();
    TWC.path.begin(ctx); TWC.path.rrect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2 - (th.flat ? 0 : LIP), 11);
    if (SK.well) {                                    // the skin: a solid inset well, no dash
      ctx.fillStyle = TWC.col(th, 'well'); ctx.fill();
      ctx.strokeStyle = TWC.rgba(TWC.col(th, 'trayEdge'), 0.6); ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.fillStyle = TWC.rgba(TWC.col(th, 'panelDark'), 0.55); ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = TWC.rgba(th.c.ink, 0.35); ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }
  // The card you just played, leaving: it grows and fades where it was (only over a slot that shows nothing now).
  function drawGone(ctx, th, s, cards) {
    const G = s.ui.gone;
    if (!G || G.slot < 0 || !SLOT_R[G.slot] || cards[G.slot]) return;
    const k = (s.t - G.t) / 0.35;
    if (k < 0 || k >= 1) return;
    const R = s.m.R, part = { slot: G.slot, card: G.card, rect: SLOT_R[G.slot], locked: false, big: G.big, fill: 0, fill2: 0, tag: null,
      cost: num(R.cards[G.card] && R.cards[G.card].cost, 0) * (G.big && R.over ? num(R.over.mult, 1) : 1) };
    drawCardBtn(ctx, th, s, part, { press: 1 - k, alpha: 1 - k, scale: 1 + 0.12 * ease(k) });
  }

  /* ------------------------------------------------------------------ drawing: the dock */
  function drawSlots(ctx, th, s, dk, P) {
    const U = s.ui, over = !!s.m.over;
    // a card of a Re-roll or a free deal waits (drawn as nothing) until its turn to flip in; your played card shows as its ghost meanwhile
    const waits = (i) => U.flip[i] && s.t < U.fillT[i];
    const cards = shown(dk).map((c, i) => (waits(i) ? null : c));
    for (const r of SLOT_R) drawFrame(ctx, th, r);
    drawGone(ctx, th, s, cards);
    for (let i = 0; i < 3; i++) {
      const part = P.cards[i];
      if (!cards[i] || !part.card) continue;
      const o = optAt(dk, i), held = s.ptr.down && s.ptr.id === part.card && !!o;
      const opts = {
        press: held ? 1 : 0,
        dim: over || !o ? 0.6 : num(part.dim, 0),       // parts(): 0 playable, 0.55 short of energy, 0.75 otherwise (a dimmed Barricade)
        dx: U.nopeSlot === i ? K.shakeX(s) : 0,
        rareK: 1 - K.c01((s.t - U.rareT[i]) / 1.1),
      };
      const sw = sweepOf(s, i, part);                  // ONE PADLOCK (D4): the locked frame sweeping on (undefined: the whole frame)
      if (sw !== undefined) opts.sweep = sw;
      const fk = (s.t - U.fillT[i]) / (U.flip[i] ? FLIP_DUR : 0.3);
      if (fk >= 0 && fk < 1 && !U.flip[i]) { opts.scale = 0.86 + 0.14 * TWC.ease.outBack(K.c01(fk)); opts.popK = 1 - fk; }
      const hop = hopOf(s, i);                         // juice item 8: a card that has just become payable hops once (0 outside it)
      if (hop) { ctx.save(); ctx.translate(0, -hop); }
      if (U.flip[i] && fk >= 0 && fk < 1) {            // a flip: the card widens from a thin edge about its own middle
        const mid = SLOT_R[i].x + SLOT_R[i].w / 2;
        opts.popK = 1 - fk;
        ctx.save();
        ctx.translate(mid, 0); ctx.scale(0.12 + 0.88 * ease(fk), 1); ctx.translate(-mid, 0);
        drawCardBtn(ctx, th, s, part, opts);
        ctx.restore();
      } else drawCardBtn(ctx, th, s, part, opts);
      if (hop) ctx.restore();
    }
    // the padlock tabs, over their own cards only (a held card that is showing; an empty slot has none); a hopping card's tab hops with it.
    // ONE PADLOCK (D1, D4): only an offered tab, or (DOCK_FEEL.lock on) one still shrinking away or popping back (tabLook)
    for (let i = 0; i < 3; i++) {
      if (!(cards[i] && P.cards[i].lockHit)) continue;
      const look = tabLook(s, dk, i);
      if (!look) continue;
      const hop = hopOf(s, i);
      if (hop) { ctx.save(); ctx.translate(0, -hop); }
      drawTab(ctx, th, s, i, P.cards[i].locked, look);
      if (hop) ctx.restore();
    }
    const rk = (s.t - U.autoT) / AUTO_RING;              // after a free deal: a gold ring across the row
    if (rk >= 0 && rk < 1) {
      const e = ease(rk), x0 = SLOT_R[0].x, x1 = SLOT_R[2].x + SLOT_R[2].w, y0 = SLOT_R[0].y, y1 = SLOT_R[0].y + SLOT_R[0].h, grow = 3 + 3 * e;
      ctx.save();
      TWC.path.begin(ctx); TWC.path.rrect(ctx, x0 - grow, y0 - grow, x1 - x0 + 2 * grow, y1 - y0 + 2 * grow, 14 + grow);
      ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), 1 - rk); ctx.lineWidth = 5 * (1 - 0.5 * rk); ctx.stroke();
      ctx.restore();
    }
    drawEnergy(ctx, th, s, dk, P);
    drawReroll(ctx, th, s, P);
  }
  function drawEnergy(ctx, th, s, dk, P) {
    const DR = TWC.draw, E = P.energy, energy = num(dk.energy, 0), cap = E.cap, pw = E.pw, cy = EROW.pipY + EROW.pipH / 2;
    const span = E.pips.w, oc = P.ocTag !== null, pulse = 0.55 + 0.25 * Math.sin(s.t * 6);
    if (oc) {                                          // Overclock: the bar glows gold with the seconds left under it
      TWC.path.begin(ctx); TWC.path.rrect(ctx, EROW.pipX - 5, EROW.pipY - 4, span + 10, EROW.pipH + 8, 9);
      ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), K.c01(pulse + 0.4 * K.pressK(s, s.ui.ocT, 0.8))); ctx.lineWidth = 4; ctx.stroke();
      DR.text(ctx, th, P.ocTag.text, P.ocTag.rect.x, EROW.tagY + 0.5, { size: 10, weight: 900, colourKey: 'gold', outline: true, align: 'left', maxW: OC_TAG_W });
    }
    DR.icon(ctx, th, 'bolt', EROW.iconX, cy, 8);
    const numKey = th && th.skin && th.skin.tray ? 'trayInk' : 'ink';   // the skin: the number in the tray's ink
    DR.text(ctx, th, String(Math.floor(energy + 1e-6)), EROW.numX, cy + 0.5, { size: 18, weight: 900, colourKey: numKey, align: 'left', maxW: 20, glow: false });
    // juice item 8: the pip that has just filled swells and eases back (drawn last, so it sits over its neighbours); no other pip changes
    const popI = pipPop(s, energy, cap);
    for (let i = 0; i < cap; i++) {
      if (i === popI.i) continue;
      K.bar(ctx, th, EROW.pipX + i * (pw + EROW.gap), EROW.pipY, pw, EROW.pipH, K.c01(energy - i), oc ? 'gold' : 'spark');
    }
    if (popI.i >= 0) {
      const px = EROW.pipX + popI.i * (pw + EROW.gap), mx = px + pw / 2;
      ctx.save();
      ctx.translate(mx, cy); ctx.scale(popI.k, popI.k); ctx.translate(-mx, -cy);
      K.bar(ctx, th, px, EROW.pipY, pw, EROW.pipH, K.c01(energy - popI.i), oc ? 'gold' : 'spark');
      ctx.restore();
    }
  }
  // DOCK_FEEL.pip: { i: the pip index popping now or -1, k: its scale }. Reads the clock step set; draws nothing itself.
  function pipPop(s, energy, cap) {
    const U = s.ui, none = { i: -1, k: 1 };
    if (DOCK_FEEL.pip !== true) return none;
    const pk = K.pressK(s, U.pipT, DOCK_FEEL.pipTime);
    if (!(pk > 0) || U.pipIdx < 0 || U.pipIdx >= cap || K.c01(energy - U.pipIdx) < 1) return none;
    return { i: U.pipIdx, k: 1 + num(DOCK_FEEL.pipScale, 0) * (1 - ease(1 - pk)) };
  }
  // DOCK_FEEL.hop: how many px slot i's card (and its padlock tab) is lifted now, 0 outside its hop. Up and back once, ease-out.
  function hopOf(s, i) {
    const U = s.ui;
    if (DOCK_FEEL.hop !== true) return 0;
    const pk = K.pressK(s, U.hopT[i], DOCK_FEEL.hopTime);
    if (!(pk > 0)) return 0;
    return num(DOCK_FEEL.hopLift, 0) * Math.sin(Math.PI * ease(1 - pk));
  }
  function drawReroll(ctx, th, s, P) {
    const U = s.ui, DR = TWC.draw, b = REROLL, rr = P.reroll;
    const held = s.ptr.down && s.ptr.id === 'reroll', pk = K.pressK(s, U.rerollT, 0.3);
    // ONE PADLOCK (D5): inside the Re-roll guard the button is dimmed, easing back to full by the end of guardTime
    const gl = guardLeft(s), gdim = gl > 0 ? 0.55 * (1 - (1 - gl) * (1 - gl)) : 0;
    ctx.save();
    ctx.translate(U.nopeBtn === 'reroll' ? K.shakeX(s) : 0, 0);
    K.button(ctx, th, b.x, b.y, b.w, b.h, rr.label, { colourKey: 'you', pressed: Math.max(held ? 1 : 0, pk), dim: Math.max(rr.can ? 0 : 0.55, gdim), size: 15 });
    ctx.restore();
  }

  /* ------------------------------------------------------------------ drawing: the Rival readout (publicView only) */
  function cardBack(ctx, th, x, y, w, h, on) {
    if (!on) {
      ctx.save();
      TWC.path.begin(ctx); TWC.path.rrect(ctx, x, y, w, h, 3);
      ctx.setLineDash([3, 3]); ctx.strokeStyle = TWC.rgba(th.c.ink, 0.3); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      return;
    }
    TWC.shape.rrect(ctx, th, x, y, w, h, 3, 'foe', { lw: 0.6 });
    TWC.shape.poly(ctx, th, [x + w / 2, y + 3, x + w - 3, y + h / 2, x + w / 2, y + h - 3, x + 3, y + h / 2], 'foeLight', { noStroke: true });
  }
  function drawRival(ctx, th, s) {
    const U = s.ui, DR = TWC.draw, foe = pub(s).sides[1], x = RB.x, y = RB.y;
    TWC.shape.rrect(ctx, th, x, y, RB.w, RB.h, 10, 'panel', { stroke: 'foe', lw: 0.8 });
    const rk = K.pressK(s, U.rivalRerollT, 0.4);    // a re-roll is public: its backs flip
    const by = y + 4, bw = 13, bh = 17;
    const held = Math.max(0, Math.min(3, num(foe.held, 0)));
    for (let i = 0; i < 3; i++) {
      ctx.save();
      if (rk > 0) { const cx = x + 6 + i * 15 + bw / 2; ctx.translate(cx, 0); ctx.scale(Math.max(0.15, Math.abs(Math.cos(rk * Math.PI))), 1); ctx.translate(-cx, 0); }
      cardBack(ctx, th, x + 6 + i * 15, by, bw, bh, i < held);
      ctx.restore();
    }
    DR.icon(ctx, th, 'bolt', x + 59, by + bh / 2, 5);
    DR.text(ctx, th, String(Math.floor(num(foe.energy, 0) + 1e-6)), x + 66, by + bh / 2 + 0.5, { size: 13, weight: 900, colourKey: 'ink', align: 'left', maxW: 22, glow: false });
    // its energy bar, shorter with a shield pill beside it while it has a Gate shield (public)
    const sh = num(foe.shield, 0), barY = by + bh + 3, frac = K.c01(num(foe.energy, 0) / Math.max(1, num(foe.cap, 10)));
    if (sh > 0) {
      K.bar(ctx, th, x + 6, barY, 46, 6, frac, 'spark');
      const p = { x: x + 55, y: barY - 3, w: 37, h: 12 };
      TWC.shape.rrect(ctx, th, p.x, p.y, p.w, p.h, 6, K.SHIELD_KEY, { lw: 0.6 });
      DR.icon(ctx, th, 'shield', p.x + 8, p.y + p.h / 2, 2.6);
      // GUARDS STOP AT THE MIDDLE (2026-12-08, V4): the shield's whole number rounds up as the gate's does (K.gateNum: never "+0")
      DR.text(ctx, th, '+' + fmt(K.gateNum(sh)), p.x + 15, p.y + p.h / 2 + 0.5, { size: 10, weight: 900, colourKey: 'white', outline: true, align: 'left', maxW: p.w - 17 });
    } else K.bar(ctx, th, x + 6, barY, RB.w - 12, 6, frac, 'spark');
    // its last card: a chip with the rarity rim that pops when it plays, then stays dimmer (a big play: "Big" and a small flame)
    const chY = y + 33, chH = RB.y + RB.h - 4 - chY, chip = { x: x + 4, y: chY, w: RB.w - 8, h: chH };
    const fromPub = foe.last && POOL.includes(foe.last.what) ? foe.last.what : null;
    const last = U.rivalLast || fromPub;
    if (!last) {
      TWC.shape.rrect(ctx, th, chip.x, chip.y, chip.w, chip.h, 8, 'panelDark', { lw: 0.6 });
      DR.text(ctx, th, 'last card', chip.x + chip.w / 2, chip.y + chip.h / 2 + 0.5, { size: 10, weight: 800, colourKey: 'ink', alpha: 0.45, maxW: chip.w - 10, glow: false });
      return;
    }
    const big = !!U.rivalLast && U.rivalBig;
    const pk = K.pressK(s, U.rivalT, 0.35), age = s.t - U.rivalT, bright = U.rivalT > -50 && age < RIVAL_FADE;
    const ccx = chip.x + chip.w / 2, ccy = chip.y + chip.h / 2, isz = Math.min(22, chip.h - 4);
    ctx.save();
    ctx.translate(ccx, ccy); ctx.scale(1 + 0.1 * pk, 1 + 0.1 * pk); ctx.translate(-ccx, -ccy);
    TWC.shape.rrect(ctx, th, chip.x, chip.y, chip.w, chip.h, 8, bright ? 'panel' : 'panelDark', { lw: 0.6 });
    if (big) K.flame(ctx, chip.x + 13, ccy, 0.45 * isz, s.t, th, bright ? 1 : 0.6, 7);
    else if (th && th.skin && th.skin.plate) {        // the skin: a normal card's icon on a dark plate (chip.x + 2 to + 24, clear of the name at + 25)
      TWC.path.begin(ctx); TWC.path.rrect(ctx, chip.x + 13 - isz / 2, ccy - isz / 2, isz, isz, 6);
      ctx.fillStyle = TWC.col(th, 'plate'); ctx.fill();
    }
    K.cardIcon(ctx, last, chip.x + 13, ccy, isz, th, 'foe', big);
    // the name from x + 25 to 3 px inside the rim (60 wide), so the longest, "Big Chargers", keeps at least 9 px; a card with no short
    // name falls back to its page name (kit.cardName), so the chip never reads "undefined" (2026-12-14)
    DR.text(ctx, th, (big ? 'Big ' : '') + (SHORT[last] || K.cardName(last) || String(last)), chip.x + 25, ccy + 0.5, { size: 11, weight: 900, colourKey: 'ink', role: 'head', align: 'left', maxW: chip.w - 28, glow: false });
    K.rim(ctx, chip, K.rarity(last, s.m), s.t, th, 8);
    if (pk > 0) {
      TWC.path.begin(ctx); TWC.path.rrect(ctx, chip.x, chip.y, chip.w, chip.h, 8);
      ctx.fillStyle = TWC.rgba(TWC.col(th, 'white'), 0.55 * pk); ctx.fill();
    }
    ctx.restore();
  }

  function drawDock(ctx, s, th) {
    if (!s.ui || !s.ui.ok) return;
    const dk = dockOf(s);
    drawSlots(ctx, th, s, dk, parts(s));
    if (!(th && th.skin && th.skin.calm === true)) drawRival(ctx, th, s);   // the skin's calm: no Rival readout (see THE SKIN)
  }

  /* ------------------------------------------------------------------ targets (the check's tap scripts; the capture tool) */
  function targets(s) {
    const dk = s && s.m ? dockOf(s) : null;
    const pk = s && s.m ? V.picker(s) : null;
    return {
      card(id) {
        const o = dk ? (dk.options || []).find((x) => x.card === id) : null;
        return o ? playPt(o.slot) : null;
      },
      option: playPt,
      // ONE PADLOCK (D3): null for an empty slot and for a hidden tab (another card is locked)
      lock(i) { return dk && LOCK_HIT[i] && offerOf(dk, i) ? K.centre(LOCK_HIT[i]) : null; },
      reroll: K.centre(REROLL),
      again: s && s.m && s.m.over ? K.centre(L.again) : null,
      play: K.centre(L.play),
      style(id) {
        const c = pk && Array.isArray(pk.chips) ? pk.chips.find((x) => x.id === id) : null;
        return c ? K.centre(c.rect) : null;
      },
    };
  }

  /* ------------------------------------------------------------------ the page text, read from each tab's rules at load */
  function sec(v) { const n = num(v, 0); return fmt(n) + (n === 1 ? ' second' : ' seconds'); }
  function times(n) { return n === 2 ? 'twice' : fmt(n) + ' times'; }
  function thousands(n) { return String(Math.round(num(n, 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function andList(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || ''; }
  // ONE PADLOCK (D6, 2026-12-18): the lock's words follow R.slots.lockDeal; 'unlocked' keeps the words as they were, 'empty' (round5)
  // says new cards come free only when all three slots are empty, so with a card locked the empty slots fill only by a Re-roll
  function sharedRule(R) {
    const head = 'On every tab, Re-roll costs a flat ' + fmt(R.slots.flat) + ' energy and swaps every card you have not locked. Tap a card\'s padlock to lock it (one card at a time, free; tap again to free it): ';
    if (R.slots.lockDeal === 'empty') {
      return head + 'a Re-roll leaves it where it is. On this tab new cards come free only when all three slots are empty, so with a card locked the empty slots fill only by a Re-roll.';
    }
    return head + 'a Re-roll and the new deal leave it where it is, and new cards come the moment every unlocked slot is empty.';
  }
  const COUNT_WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  // GUARDS STOP AT THE MIDDLE (2026-12-08, V6): what the rule text says of guards on rules with post.half (truthy)
  const HALF_WORDS = 'work on your own half only and stop at the middle';
  // A tab whose Barricade works only when raided (round three): what differs from ref, the post-guard tab without that rule (Round
  // two), every number read from the two tabs' rules. Each change is said only when the rules differ (the most guards, the guards, the
  // Barricade, the Gate shield's amount, the Giant, the big versions, in that order). Round four (2026-11-30): a tab with no big versions
  // (R.over null) against a reference that has them says so as its last change; a different post.max (Lighter wall's three) is said
  // first. Rally (2026-12-01): a Rally that counts the guards or lasts another time than the reference's is said just before the big
  // versions (round four's two tabs: "counts your guards' push ... and lasts 6 seconds instead of 8"). Quick march (2026-12-01): a
  // Quick march that lasts another time than the reference's is said after Rally and before the big versions (round four's two tabs:
  // "Quick march lasts 6 seconds instead of 10"). The wall (2026-12-08, cards.barricade.shove: round four's two tabs): the Barricade's
  // change is the wall's rule (wallText) with its cost and its time against the reference's, in place of the raid-only line.
  function raidRuleOf(R, ref, refName) {
    const P = R.post, RP = ref.post, B = R.cards.barricade, RB = ref.cards.barricade, ch = [];
    if (num(P.max, 0) !== num(RP.max, 0)) ch.push('you can have at most ' + fmt(P.max) + ' guards at your gate instead of ' + fmt(RP.max));
    const pushDiff = num(P.push, 0) !== num(RP.push, 0), dps = num(P.dps, 0);
    // GUARDS STOP AT THE MIDDLE (2026-12-08, .plans\ltw-guards-halfway.md V6; post.half, round4 and round4b): the guards' change gains
    // HALF_WORDS, or is that alone where nothing else about the guards differs
    const half = !!P.half;
    if (dps > 0 || pushDiff) {
      ch.push('your guards ' + (pushDiff ? 'push ' + fmt(P.push) + ' each instead of ' + fmt(RP.push) + (dps > 0 ? ' and also hit' : '') : 'also hit') +
        (dps > 0 ? ' while they are out, each one dealing ' + fmt(dps) + ' damage a second to the Rival\'s biggest unit at the line' : '') +
        (half ? ', and they ' + HALF_WORDS : ''));
    } else if (half) ch.push('your guards ' + HALF_WORDS);
    // BARRICADE, THE WALL (2026-12-08; cards.barricade.shove): the wall's own rule in place of the raid-only line, its cost and time
    // against the reference's where they differ
    if (B.shove) {
      ch.push('Barricade (cost ' + fmt(B.cost) + (num(RB.cost, 0) !== num(B.cost, 0) ? ', ' + fmt(RB.cost) + ' on ' + refName : '') + '): ' +
        wallText(B, num(RB.time, 0) !== num(B.time, 0) ? ' (' + refName + '\'s Barricade held the line ' + fmt(RB.time) + ' s)' : ''));
    } else {
      ch.push('Barricade can be played only when you are raided (while the line is past your raid line) and holds the line for ' + sec(B.time) +
        (num(RB.time, 0) !== num(B.time, 0) ? ' (' + fmt(RB.time) + ' on ' + refName + ')' : '') + (B.half ? ', on your own half only' : ''));
    }
    const GS = R.cards.gshield, RGS = ref.cards.gshield;
    if (GS && RGS && num(GS.hp, 0) !== num(RGS.hp, 0)) ch.push('Gate shield adds ' + fmt(GS.hp) + ' instead of ' + fmt(RGS.hp));
    const G = R.units.giant, RG = ref.units.giant, BG = bigOf(R, 'giant'), RBG = bigOf(ref, 'giant');
    const bu = BG && BG.unit ? BG.unit : null, rbu = RBG && RBG.unit ? RBG.unit : null;
    const same = (a, b) => (!a && !b) || (!!a && !!b && a.push === b.push && a.hp === b.hp);
    if (!same(G, RG) || !same(bu, rbu)) {
      const smaller = G.push <= RG.push && G.hp <= RG.hp && (!bu || !rbu || (bu.push <= rbu.push && bu.hp <= rbu.hp));
      ch.push('the Giant is ' + (smaller ? 'smaller' : 'changed') + ' (push ' + fmt(G.push) + ', HP ' + fmt(G.hp) + (bu ? '; a big Giant push ' + fmt(bu.push) + ', HP ' + fmt(bu.hp) : '') + ')');
    }
    // Rally (2026-12-01): counting the guards (cards.rally.guards) and its length, each said only when it differs from the reference
    const RC = R.cards.rally, RRC = ref.cards.rally;
    if (RC && RRC) {
      const rg = !!RC.guards !== !!RRC.guards, rt = num(RC.time, 0) !== num(RRC.time, 0);
      if (rg || rt) {
        ch.push('Rally ' + (rg ? (RC.guards ? 'counts your guards\' push as well as your units\' (still at most +' + fmt(RC.cap) + ' in all, and only your units hit double)'
          : 'counts only your units\' push') + (rt ? ' and ' : '') : '') +
          (rt ? 'lasts ' + sec(RC.time) + ' instead of ' + fmt(RRC.time) : ''));
      }
    }
    // Quick march (2026-12-01): its length, said only when it differs from the reference's
    const MC = R.cards.march, RMC = ref.cards.march;
    if (MC && RMC && num(MC.time, 0) !== num(RMC.time, 0)) ch.push('Quick march lasts ' + sec(MC.time) + ' instead of ' + fmt(RMC.time));
    if (!R.over && ref.over) ch.push('there are no big versions: every card plays at its normal size and cost, however much energy you hold');
    // BOMBARD, NO CLIMBING DAMAGE (2026-12-09): a card the reference's pool lacks, and the rule that gate damage climbs (R.late) where the
    // reference has it and this tab has not
    if (R.pool.includes('bombard') && !ref.pool.includes('bombard') && R.cards.bombard) {
      const BC = R.cards.bombard;
      ch.push('Bombard (cost ' + fmt(BC.cost) + ') joins the deal: your towers\' fire on their gate is x' + fmt(BC.mult) + ' for ' + fmt(BC.time) + ' s' + (BC.reset ? ' and a replay starts it again' : ''));
    }
    if (!R.late && ref.late) ch.push('gate damage does not climb as a match goes on: there is no double damage at ' + clockOf(ref.late.at) + ' and no step up after it');
    const list = ch.length > 1 ? ch.slice(0, -1).join('; ') + '; and ' + ch[ch.length - 1] : ch[0];
    return refName + ' with ' + (COUNT_WORD[ch.length] || fmt(ch.length)) + ' change' + (ch.length === 1 ? '' : 's') + ': ' + list + '.';
  }
  // The Barricade's wall in words (cards.barricade.shove; "The cards" and the rule text): Contract W of .plans\ltw-board-flags-barricade.md,
  // the seconds from the rules; note (optional) follows the seconds
  function wallText(B, note) {
    return 'a wall stands at the edge of your zone for ' + fmt(B.time) + ' s' + (note || '') + '. A raid on you is shoved back to it, and nothing moves the line past it, Chargers included. Play it any time';
  }
  function ruleOf(R, ref, refName) {
    const Ln = R.line, P = R.post;
    let own;
    if (R.cards.barricade && (R.cards.barricade.raid || R.cards.barricade.shove) && ref) {   // a raid-only Barricade, or the wall (shove)
      own = raidRuleOf(R, ref, refName);
    } else if (Ln.guardMode === 'post') {
      const added = R.pool.filter((c) => SL.NEW_CARDS.includes(c)).map((c) => K.cardName(c));
      const bigs = R.over ? Object.keys(R.over.cards).map((c) => K.cardName(c)) : [];
      own = 'Your guards stand at your gate: ' + fmt(P.start) + ' to start and one more for each Guard card, up to ' + fmt(P.max) + '. All of them rush to the line the moment it crosses your raid line, pushing ' +
        fmt(P.push) + ' each, and walk home ' + sec(P.linger) + ' after it leaves. ' + (P.half ? 'They ' + HALF_WORDS + '. ' : '') + andList(added) + ' join the deal (' + fmt(R.pool.length) + ' cards in all)' +
        (bigs.length ? ', and a ' + andList(bigs).replace(/ and /, ' or ') + ' you can pay for ' + times(R.over.mult) + ' over plays its big version and spends ' + times(R.over.mult) + ' the cost.'
          : ref && ref.over && ref !== R ? ', and there are no big versions: every card plays at its normal size.' : '.');
    } else {
      own = 'Three slots as on sheet 6, with only the two changes every tab shares. Energy fills over time and pays for your cards; your guards step out one per ' +
        fmt(Ln.guardEvery) + ' lanes the line is inside your half, up to ' + fmt(Ln.guardMax) + ', each pushing ' + fmt(Ln.guardPush) + '.';
    }
    return own + ' ' + sharedRule(R);
  }
  function thumbOf(R) {
    const C = R.cards, U = R.units;
    const w = (c) => num(C[c].weight, num(R.rarity[C[c].rarity], 0));
    const total = R.pool.reduce((a, c) => a + w(c), 0);
    const cost = (c) => ' (cost ' + fmt(C[c].cost) + ')';
    const B = C.barricade;
    const say = {
      brute: 'Brute' + cost('brute') + ' sends a Brute that pushes ' + fmt(U.brute.push) + ' with ' + fmt(U.brute.hp) + ' HP',
      chargers: 'Chargers' + cost('chargers') + ' send ' + fmt(C.chargers.count) + ' sprinters up the sides; each yanks the line ' + fmt(C.chargers.yank) +
        ' toward their gate and pins it ' + fmt(C.chargers.pin) + ' s if it lands in their zone, ' + fmt(C.chargers.pinOut) + ' s anywhere else',
      // a Rally that counts the guards (cards.rally.guards): the guards' push counts toward the bonus, their hits are not doubled
      rally: 'Rally' + cost('rally') + ' makes your front line' + (C.rally.guards ? ' and your guards' : '') + ' push ' +
        (C.rally.mode === 'double' ? (rallyX(C.rally) === 2 ? 'double' : 'x' + fmt(rallyX(C.rally))) : 'harder') + ' (at most +' + fmt(C.rally.cap) + (C.rally.guards ? ' in all' : '') + ') and ' +
        (C.rally.guards ? 'your units ' : '') + 'hit ' + (num(C.rally.dps, 2) === 2 ? 'double' : 'x' + fmt(C.rally.dps)) + ' for ' + fmt(C.rally.time) + ' s' +
        (C.rally.guards ? ' (the guards\' hits are not doubled)' : ''),
      march: 'Quick march' + cost('march') + ' makes your army walk ' + fmt(C.march.walk) + ' times as fast and your gate send a grunt every ' + sec(C.march.every) +
        ' for ' + fmt(C.march.time) + ' s',
      upgrade: 'Tower upgrade' + cost('upgrade') + ' adds a shot to every volley your tower fires, once a level: ' +
        C.upgrade.darts.slice(1).map((d, i) => fmt(i + 2) + ' shots').join(', then ') + ' a volley, each extra shot on another enemy if there is one (the first shot hits for ' + fmt(C.upgrade.darts[0]) +
        ', each extra shot for ' + fmt(num(C.upgrade.extra, 0)) + '), and its fire on their gate x' + fmt(1 + C.upgrade.fire) + ', then x' + fmt(1 + 2 * C.upgrade.fire) + '; ' +
        fmt(C.upgrade.darts.length - 1) + ' levels',
      overclock: 'Overclock' + cost('overclock') + (C.overclock.mode === 'time'
        ? ' doubles your energy for ' + fmt(C.overclock.time) + ' s'
        : ' brings your next ' + fmt(C.overclock.next) + ' cards ' + fmt2(C.overclock.sooner) + ' s sooner'),
      giant: 'Giant' + cost('giant') + ' sends a slow Giant that pushes ' + fmt(U.giant.push) + ' with ' + fmt(U.giant.hp) + ' HP',
      // SPARK CLOUD (2026-12-14, round5: cards.spark.cloud): the storm cloud's sentence, its delay and damage from the rules; without it as before
      spark: C.spark.cloud ? 'Spark' + cost('spark') + ': a storm cloud strikes ' + fmt(C.spark.cloud.delay) + ' s after you play it and hits every enemy fighter under its shadow for ' +
        fmt(C.spark.dmg) + ', Chargers included. Guards are not hit'
        : 'Spark' + cost('spark') + ' hits up to ' + fmt(C.spark.chain) + ' of the biggest enemies within ' + fmt(C.spark.reach) + ' of the line for ' + fmt(C.spark.dmg) +
        ' each (a grunt has ' + fmt(U.grunt.hp) + ' HP)',
      // METEOR (2026-12-14, round5): the damage and the flight time from the rules
      meteor: C.meteor ? 'Meteor' + cost('meteor') + ': a rock from the sky hits their gate for ' + fmt(C.meteor.dmg) + ', ' + fmt(C.meteor.fly) + ' s after you play it. A Gate shield soaks it' : '',
      garrison: 'Guard' + cost('garrison') + ' puts one more guard at your gate, up to ' + fmt(R.post.max) + '; each guard pushes ' + fmt(R.post.push) + ' at the line' +
        (num(R.post.dps, 0) > 0 ? ' and, while out, hits the Rival\'s biggest unit there for ' + fmt(R.post.dps) + ' damage a second' : '') + ', and the Guard card is not dealt once every post is filled',
      gshield: 'Gate shield' + cost('gshield') + ' adds ' + fmt(C.gshield.hp) + ' to a shield over your gate that takes fire before its HP; shields stack, and the more your gate is hurt the more often it is dealt (weight ' +
        fmt(C.gshield.byHp.w[0]) + ' while your gate is whole, ' + fmt(C.gshield.byHp.w[1]) + ' from ' + fmt(C.gshield.byHp.low * 100) + '% of it, ' + fmt(C.gshield.byHp.w[2]) + ' under that; a common card weighs ' + fmt(R.rarity.common) + ')',
      // BOMBARD (2026-12-09; round four's two tabs): your towers' fire on their gate, x2 for 6 s, played any time
      bombard: C.bombard ? 'Bombard' + cost('bombard') + ' makes every shot your towers fire at their gate x' + fmt(C.bombard.mult) + ' for ' + fmt(C.bombard.time) +
        ' s (a Gate shield soaks the doubled shot; shots at units are the same); ' + (C.bombard.reset ? 'a replay starts the ' + fmt(C.bombard.time) + ' s again' : 'a replay adds time') +
        '. Play it any time, but it only helps while the line is in their zone and your towers are firing on their gate' : '',
      // BARRICADE, THE WALL (2026-12-08; cards.barricade.shove): a wall at the edge of your zone, played any time
      barricade: B.shove ? 'Barricade' + cost('barricade') + ': ' + wallText(B) + '; ' +
        (B.reset ? 'a replay starts the ' + fmt(B.time) + ' s again' : 'a replay adds time, up to ' + fmt(B.time * num(R.buffs.capX, 1)) + ' s')
        : 'Barricade' + cost('barricade') + (B.raid ? ' can be played only while the line is past your raid line; it' : '') + ' holds the line for ' + fmt(B.time) + ' s' +
        (B.half ? ' while the line is on your half' : '') + ': it cannot move toward your gate and a charger\'s yank does nothing; ' +
        (B.reset ? 'a replay starts the ' + fmt(B.time) + ' s again' : 'a replay adds time, up to ' + fmt(B.time * num(R.buffs.capX, 1)) + ' s'),
    };
    const groups = [['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare']].map(([r, word]) => {
      const cs = R.pool.filter((c) => C[c].rarity === r && say[c]);
      if (!cs.length) return '';
      const n = Math.round(total / Math.max(1e-9, w(cs[0])));
      return word + ', each about 1 card in ' + n + ' dealt: ' + cs.map((c) => say[c]).join('; ') + '.';
    }).filter(Boolean);
    const tail = ['Energy starts at ' + fmt(R.energy.start) + ', gains 1 every ' + sec(R.energy.every) + ' and holds ' + fmt(R.energy.cap) + '.'];
    if (R.over) {
      const O = R.over.cards, k = num(R.over.mult, 2), big = [];
      const bc = (c) => fmt(C[c].cost * k);
      if (O.brute) big.push('Brute (' + bc('brute') + ' energy): one big Brute that pushes ' + fmt(O.brute.unit.push) + ' with ' + fmt(O.brute.unit.hp) + ' HP');
      if (O.giant) big.push('Giant (' + bc('giant') + '): one big Giant that pushes ' + fmt(O.giant.unit.push) + ' with ' + fmt(O.giant.unit.hp) + ' HP');
      if (O.chargers) big.push('Chargers (' + bc('chargers') + '): ' + fmt(O.chargers.count) + ' big sprinters, each yanking ' + fmt(O.chargers.yank) + ' and pinning ' + fmt(O.chargers.pin) + ' s in their zone, ' + fmt(O.chargers.pinOut) + ' s elsewhere');
      if (O.spark) big.push('Spark (' + bc('spark') + '): up to ' + fmt(O.spark.chain) + ' targets for ' + fmt(O.spark.dmg) + ' each');
      const none = R.pool.filter((c) => !O[c]).map((c) => K.cardName(c));
      tail.push('The big versions, played once you hold ' + times(k) + ' the cost and spending that much: ' + big.join('; ') + '. ' + andList(none) + ' have none.');
    }
    tail.push((R.buffs.mode === 'topup' ? 'A Rally, Quick march or Overclock played while it runs adds its time, up to ' + fmt(R.buffs.capX) + ' times.'
      : 'A Rally, Quick march or Overclock played while it runs starts its time again.') + ' The Rival is dealt from the same ' + fmt(R.pool.length) + ' cards; you see only how many it holds.');
    return groups.concat(tail).join(' ');
  }
  function winOf(R) {
    // the Gate shield at the cap follows R.capBy (2026-12-04): 'hp' means gate HP alone, anything else HP plus shield
    const shield = R.pool.includes('gshield') ? (R.capBy === 'hp' ? ' (a Gate shield does not count)' : ' (a Gate shield still standing counts)') : '';
    const head = 'Get the line into their zone so your tower fires on their gate (harder the deeper). Break their ' + fmt(R.gateHp) + ' HP gate';
    // NO TIME LIMIT (2026-12-08; R.open, round4 and round4b): no time limit, damage doubles and then goes up again each step
    // (R.late.every; the far safety stop at R.timeCap is not part of the game, so it is not said here)
    // BOMBARD (2026-12-09, V6): R.late is null on round four's two tabs: gate damage does not climb, and nothing here reads R.late
    const late = !R.late ? ' Gate damage does not climb as a match goes on.' : null;
    if (R.open) return head + ' to win. There is no time limit' + (late ? '.' + late : ': damage doubles from ' + clockOf(R.late.at) + ' and goes up again ' + everyOf(R.late.every) + '.');
    return head + ', or have more HP at ' + clockOf(R.timeCap) + shield + '.' + (late || ' Damage doubles from ' + clockOf(R.late.at) + '.');
  }
  // How often the open tabs' damage steps up again, in words: 'every minute' (60 s), 'every 2 minutes', else 'every N s'
  function everyOf(s) {
    const n = num(s, 60);
    return n === 60 ? 'every minute' : n > 60 && n % 60 === 0 ? 'every ' + fmt(n / 60) + ' minutes' : 'every ' + fmt(n) + ' s';
  }
  // The first line. Where FACTS has the rules a tab's figures were measured with (F.was) and the tab's rules in force (R) differ from
  // them, it says so, naming only what differs, every number through fmt; else it is the line as before.
  function wasOf(F, R) {
    const W = F.was, ch = [];
    if (!W || !R) return ch;
    const dps = num(R.post && R.post.dps, 0), hp = R.cards && R.cards.gshield ? num(R.cards.gshield.hp, 0) : 0;
    if (typeof W.dps === 'number' && W.dps !== dps) ch.push('guards now hit for ' + fmt(dps) + ' a second each (' + fmt(W.dps) + ' when this was measured)');
    // what each guard pushes (GUARDS PUSH 1.5, 2026-12-09): round four's FACTS were mostly read with guards pushing 2
    const gp = num(R.post && R.post.push, 0);
    if (typeof W.push === 'number' && W.push !== gp) ch.push('each guard now pushes ' + fmt(gp) + ' (' + fmt(W.push) + ' when this was measured)');
    if (typeof W.shield === 'number' && W.shield !== hp) ch.push('Gate shield now adds ' + fmt(hp) + ' (' + fmt(W.shield) + ' when this was measured)');
    // the Guard card's cost (2026-12-04): round four's two tabs were read with it at 2 (it cost 3 from 2026-12-04 to 2026-12-10, and 2 again now)
    const gc = R.cards && R.cards.garrison ? num(R.cards.garrison.cost, 0) : 0;
    if (typeof W.garrison === 'number' && W.garrison !== gc) ch.push('the Guard card now costs ' + fmt(gc) + ' (' + fmt(W.garrison) + ' when this was measured)');
    // Quick march's cost (SHIELD 15, GUARD 2, QUICK MARCH 2, 2026-12-10): the figures not measured again were read with it at 3 (round four's two tabs)
    const mc = R.cards && R.cards.march ? num(R.cards.march.cost, 0) : 0;
    if (typeof W.march === 'number' && W.march !== mc) ch.push('Quick march now costs ' + fmt(mc) + ' (' + fmt(W.march) + ' when this was measured)');
    // what decides a match that reaches the time cap (2026-12-04): round four's two tabs were read with gate HP plus Gate shield ('total'), gate HP alone now
    if (typeof W.capBy === 'string' && W.capBy !== R.capBy) {
      ch.push(R.capBy === 'hp' ? 'a match that reaches the time cap is now won on gate HP alone (' + (W.capBy === 'total' ? 'HP plus Gate shield' : 'a different rule') + ' when this was measured)'
        : 'a match that reaches the time cap is now won on gate HP plus Gate shield (' + (W.capBy === 'hp' ? 'HP alone' : 'a different rule') + ' when this was measured)');
    }
    // the Barricade (2026-12-08): round four's two tabs were read with the raid-only Barricade ({ cost 1, raid true, shove false }); it is the wall now
    const B = R.cards && R.cards.barricade, WB = W.barricade;
    if (B && WB && typeof WB === 'object' && (!!WB.shove !== !!B.shove || !!WB.raid !== !!B.raid || num(WB.cost, 0) !== num(B.cost, 0))) {
      ch.push(B.shove ? 'the Barricade is now a wall at the edge of your zone that costs ' + fmt(B.cost) + ' and can be played any time (' +
        (WB.raid ? 'a Barricade playable only when raided' : 'a Barricade') + ' costing ' + fmt(WB.cost) + ' when this was measured)'
        : 'the Barricade now costs ' + fmt(B.cost) + (B.raid ? ' and works only when raided' : '') + ' (' + (WB.shove ? 'the wall' : 'a different Barricade') + ' when this was measured)');
    }
    // the time rule (NO TIME LIMIT, 2026-12-08): round four's two tabs were read with a time cap at 2:00 and damage x2 from 1:00
    // ({ cap 120, at 60, mult 2, every 0 }); there is no time limit now and damage goes up again every minute
    // BOMBARD (2026-12-09): with R.late null (round four's two tabs) there is no climbing damage at all, and the time clause says so
    const WT = W.time, L = R.late || {};
    if (WT && typeof WT === 'object' && (num(WT.cap, 0) !== num(R.timeCap, 0) || !!WT.open !== !!R.open || num(WT.every, 0) !== num(L.every, 0) || !R.late !== !WT.at)) {
      const old = 'a ' + clockOf(WT.cap) + ' time cap and damage x' + fmt(num(WT.mult, 2)) + ' from ' + clockOf(WT.at) + (num(WT.every, 0) > 0 ? ', going up again ' + everyOf(WT.every) : '') + ' when this was measured';
      ch.push(!R.late ? (R.open ? 'there is now no time limit and gate damage does not climb' : 'the time cap is now ' + clockOf(R.timeCap) + ' and gate damage does not climb') + ' (' + old + ')'
        : R.open ? 'there is now no time limit and damage doubles from ' + clockOf(L.at) + ' and goes up again ' + everyOf(L.every) + ' (' + old + ')'
        : 'the time cap is now ' + clockOf(R.timeCap) + ' (' + old + ')');
    }
    // BOMBARD (2026-12-09): round four's two tabs were read with no Bombard in the pool (was.bombard false)
    if (W.bombard === false && R.pool && R.pool.includes('bombard')) ch.push('Bombard is now in the deal (the older figures were read with no Bombard)');
    // ROUND FIVE (2026-12-14): round5's figures are round4's, read with no Meteor in the pool (was.meteor false), a Spark that zapped the
    // biggest enemies (was.cloud false) and buffs that added their time (was.buffs 'topup')
    if (W.meteor === false && R.pool && R.pool.includes('meteor')) ch.push('the Meteor is now in the deal (the older figures were read with no Meteor)');
    if (W.cloud === false && R.cards && R.cards.spark && R.cards.spark.cloud) ch.push('Spark is now a storm cloud (a Spark that zapped the biggest enemies when this was measured)');
    if (typeof W.buffs === 'string' && R.buffs && W.buffs !== R.buffs.mode) {
      ch.push(R.buffs.mode === 'topup' ? 'a Rally, Quick march or Overclock played while it runs now adds its time (it started its time again when this was measured)'
        : 'a Rally, Quick march or Overclock played while it runs now starts its time again (it added its time when this was measured)');
    }
    // THE LOCK COSTS A RE-ROLL (2026-12-18, D7): round5's figures were read with lockDeal 'unlocked' (was.lockDeal); 'empty' since that day
    const LD = R.slots && R.slots.lockDeal;
    if (typeof W.lockDeal === 'string' && typeof LD === 'string' && W.lockDeal !== LD) {
      ch.push(LD === 'empty' ? 'new cards now come free only when all three slots are empty, so with a card locked the empty slots fill only by a Re-roll (the lock change of 2026-12-18: every figure here was read before it, when free cards came once every unlocked slot was empty)'
        : 'new cards now come the moment every unlocked slot is empty (every figure here was read with a different lock rule)');
    }
    return ch;
  }
  function foundOf(F, LAB, R) {
    const bots = 'Bot matches only (' + thousands(LAB.rows) + ' a row; ' + thousands(LAB.mirrors) + ' for the mirrors and the first-timer rows)';
    const was = wasOf(F, R);
    const first = was.length
      ? bots + ', and none of it is final. Not measured again since the last change: ' + was.join(' and ') + ', so ' + (F.again ? 'every figure here but the ones named next' : 'every figure here') + ' is from the older rules, and ' +
        (F.byHand ? 'this tab has not been played by hand with the new numbers.' : 'nobody has played this tab by hand with the new numbers.') +
        (F.again ? ' ' + F.again : '') + (F.wasNote ? ' ' + F.wasNote : '') + ' This tab met ' + F.met + ' of the lab\'s ' + F.of + ' targets on the older rules.'
      : bots + '; ' + (F.byHand ? 'this tab has been played by hand, but every figure here is from the bots,' : 'nobody has played this tab by hand,') + ' and none of it is final. This tab meets ' +
        F.met + ' of the lab\'s ' + F.of + ' targets.';
    return [
      first,
      'A first-timer bot wins ' + F.vsMix + '% against Mix, the default Rival, and ' + F.vsBest.toFixed(1) + '% against Best bot, which uses the lock (the first-timer bot never does).',
      'Between two Best bots a match lasts about ' + F.length + ' s' + (typeof F.stop === 'number' ? ' (the median; ' + F.stop + '% of them reach the lab\'s 10:00 stop)' : '') + ' with ' + F.raids.toFixed(2) + ' raids, half of them no deeper than ' + F.depth + ' lanes past the raid line. Best bot holds ' +
        F.energy[0].toFixed(1) + ' energy on average and peaks at ' + F.energy[1].toFixed(1) + '.',
      F.found4,
    ];
  }
  // The lock line comes first where FACTS has the tab's lock-skips (Base, Round two); round three's tabs have none in the lab header.
  // THE LOCK COSTS A RE-ROLL (2026-12-18, D7): on rules with slots.lockDeal 'empty' (round5) the lock line says the free swap was
  // measured before the lock change and no longer works; its figures are the same, nothing was measured again
  function weakOf(F, R) {
    const empty = !!(R && R.slots && R.slots.lockDeal === 'empty');
    const lockLine = typeof F.skips !== 'number' ? []
      : empty
        ? ['Before the lock change of 2026-12-18 the lock worked as a free swap of two cards: lock your last unwanted card and two new cards were dealt at once, for nothing. Best bot did it about ' + fmt(F.skips) +
          ' times a match, and a first-timer bot that never locks won only ' + F.vsBest.toFixed(1) + '% against it. Locking your last card now deals nothing; this was not measured again.']
        : ['The lock works as a free swap of two cards: lock your last unwanted card and two new cards are dealt at once, for nothing. Best bot does it about ' + fmt(F.skips) +
          ' times a match, and a first-timer bot that never locks wins only ' + F.vsBest.toFixed(1) + '% against it.'];
    return lockLine.concat(F.weak).slice(0, 3);
  }
  function stylesOf(F) { return STYLE_IDS.filter((id) => typeof F.styles[id] === 'number').map((id) => ({ id, score: F.styles[id] })); }

  /* ------------------------------------------------------------------ the seven modes */
  TWC.slotsModes = TWC.slotsModes || {};
  const RULES_OF = {};
  for (const id of SYSTEM_IDS) RULES_OF[id] = SL.create({ system: id, seed: 1 }).R;    // each tab's rules merged over RULES (SYSTEMS), read once at load
  // the reference for a raid-only Barricade tab's rule text (and, since 2026-12-08, a wall tab's: cards.barricade.shove): the post-guard
  // tab whose Barricade is neither (Round two), found by its rules
  const REF_ID = SYSTEM_IDS.find((id) => {
    const B = RULES_OF[id].cards.barricade;
    return RULES_OF[id].line.guardMode === 'post' && !(B && (B.raid || B.shove));
  }) || null;
  TWC.slotsDock = { FEEL: DOCK_FEEL, HINTS: DOCK_HINTS };     // the dock's own feel table (the view's is TWC.slotsView.FEEL); read live, so a switch can be flipped at run time
  for (const id of SYSTEM_IDS) {
    const R = RULES_OF[id];
    const F = FACTS[id];
    const cfgOf = (board, seed) => {
      const cfg = {
        system: id, seed, id: 'slots-' + id, title: TAB[id], startSub: START_SUB[id],
        styles: stylesOf(F), rival: 'mix',
        flyTo: FLY_TO,                               // your Overclock badge lands on the energy row
        init, step, drawDock, onPointer, hints, stats,
      };
      if (board !== undefined) cfg.board = board;    // THE BOARD (slots-view.js): handed to every create
      return cfg;
    };
    const runnable = V.session(cfgOf(undefined, 1));
    // make(opts): a new runnable of this mode on opts.board, its seed opts.seed (default 1); the runnable above is untouched
    const make = (opts) => {
      const o = opts && typeof opts === 'object' ? opts : {};
      return V.session(cfgOf(o.board, typeof o.seed === 'number' && isFinite(o.seed) ? o.seed : 1));
    };
    TWC.slotsModes[id] = {
      id, name: TAB[id], verb: VERB[id], runnable, make, status: V.status, targets, parts,
      text: { rule: ruleOf(R, REF_ID ? RULES_OF[REF_ID] : null, REF_ID ? TAB[REF_ID] : ''), thumb: thumbOf(R), win: winOf(R), found: foundOf(F, FACTS.lab, R), weak: weakOf(F, R) },
    };
  }
})(globalThis);
