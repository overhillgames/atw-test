// rules-slots.js: "Tower slots: round four" (concept sheet 7): the rules, the eleven systems (the six tabs, round four's two systems
// among them, round one's four other tabs kept as history, and the sheet 6 reference) and every bot, as a DOM-free,
// deterministic page script. Exposes TWC.slots.
// SOURCE OF TRUTH: the bot lab tools\slots-sim.mjs. This file is an exact port of the lab's range from `export const RULES` to the end of
// `playMatch`, copied code for code; the only edits are mechanical: `export ` dropped at the start of a line, and the classic-script
// wrapper below. tools\slots-parity.mjs proves it equal to the lab match for match (identical event streams with private events,
// input results, winners, end times, gate HP and shields; RULES and SYSTEMS deep-equal; the ported lines equal the lab's). Never edit
// a number or a rule here on its own: change the lab, re-measure, then re-port and re-run the parity.
// Left out on purpose (lab only): everything after playMatch: the measuring, the fit, the worker pool, the trace, the lab's parity
// against sheet 6, the determinism run, VARIANTS / withVariant and the command line.
// Deterministic. Two separate kinds of randomness, both seeded, neither from the system random generator nor a clock: (1) the DEALS:
// each side draws from its own counter-based stream, hash32(side's dealSeed, draw number), the seeds derived from the match seed
// (create: mods.dealSeed, or mods.swapDeals to swap the two streams); (2) the BOTS' noise: mulberry32 (`rng`) seeded from m.botSeed
// (mods.botSeed; default the match seed). No timer, no network, nothing touches the DOM; it loads in a page from file:// and in a bare
// Node vm context. Loading it runs nothing but the table definitions.
// The page offers only the seven systems in SHIP (base, round2, round3, round3b, round4, round4b, round5; the site shows them round4, round4b,
// round3, round3b, round2, base, round5; round4 and round4b, 2026-11-30, are round three without the big versions and its lighter wall;
// round5, 2026-12-14, is round4 with the Meteor dealt, the Spark cloud and buffs that restart: ROUND FIVE at the end of MEASURED). The
// other five stay in SYSTEMS, carried as data no page reaches, so the tables equal the lab's and the port stays exact: slots6 (sheet 6's
// Three slots as played, the reference) and round one's defence, charge, surge and overcharge (played by hand and taken off the page in
// round two). Every RULES.fix flag is
// on, as in the lab. A blank play (`blank: true`) is refused unless the match was created with mods.lab, exactly as in the lab: the
// page never sets it.
// Later builders (the renderer slots-view.js, the dock slots-dock.js) read this header as their brief for the rules: PAGE NOTES below
// is this port's own; the sections from THE FRAME to BOTS and the MEASURED block are copied unchanged from the lab header
// (tools\slots-sim.mjs), which stays authoritative. In the copied sections, function names (create, input, step, ...) are
// TWC.slots.<name> on the page, and text about round one's other tabs describes systems the page no longer offers.
//
// TWC.slots = { RULES, SYSTEMS, CARD_IDS, ARMY, BUFFS, NEW_CARDS, RANK, SHIP, rng, hash32, chargeBonus, weightOf, lineX, zoneOf, guardsOf,
//               fireRate, lateMult, behindOf, sparkTargets, whyNot, create, input, step, publicView, dockOf, sideView, cardValue, addedShare,
//               cardWorth, MIXP, PLANP, ADAPTP, ADAPT_SYS, MIX_SYS, BOTS, scriptOk, STYLES, ONE_RULE, SCRIPTS, RIVAL, botLabel, botKit,
//               makeBot, runMatch, playMatch }
//
// ===== PORT NOTES (re-ported 2026-11-26 from the lab as round three's build step 1 left it; round three's build step 3) =====
//   Ported: the lab's range from `export const RULES = {` to the closing brace of `export function playMatch(` (lab lines 1098 to
//   2348), in the lab's order, every line as it is but for a leading `export ` (1251 lines). Since the round three tweaks
//   (2026-11-26, .plans\ltw-sheet-7-round-3-tweaks.md step 1) the range is lab lines 1126 to 2377 (1252 lines): the round3 and round3b
//   entries of SYSTEMS were changed in the lab (round3 post.dps 2; gshield: { hp: 20 } in both; their rule strings and the comment
//   above round3b, now two lines) and the same lines copied here exactly; nothing else in the range moved. Since round four's step 1
//   (2026-11-30, .plans\ltw-slots-run-1-sound-no-big-pack-page.md) the range is lab lines 1188 to 2452 (1265 lines): the round4 and
//   round4b entries of SYSTEMS, ADAPT_SYS.round4 / round4b, MIX_SYS.round4 / round4b and both ids in six scripts' `only` lists (the
//   lab header's PORT NOTES, "ROUND FOUR"), re-ported whole by a script with no hand edit. Round four's step 5 (the same day, the
//   two tabs on the page) changed two lines in the lab's range and here alike: SHIP gained round4 and round4b (six ids), and the
//   comment above the round4 entry says "In SHIP since 2026-11-30."; the range is now lab lines 1193 to 2457 (still 1265 lines),
//   moved only by lab header lines. RALLY (2026-12-01, .plans\ltw-slots-rally-guards.md step 1): six lines of the range changed in the
//   lab and were copied here exactly (RULES.cards.rally's trailing comment, the round4 entry's rule string and cards line, the round4b
//   entry's cards line with cards.rally { guards: true, time: 6 }, sidePush's Rally line, VALUE.rally) and one comment line was added
//   above the round4 entry; the range was then lab lines 1270 to 2535 (1266 lines). QUICK MARCH (2026-12-01,
//   .plans\ltw-slots-march-6s-rally-face.md step 1): three lines of the range changed in the lab and were copied here exactly (the round4
//   entry's rule string and cards line, now with march { time: 6 }, and the round4b entry's cards line, the same) and one comment line was
//   added above the round4 entry; the range was then lab lines 1292 to 2558 (1267 lines). BARRICADE (2026-12-08,
//   .plans\ltw-board-flags-barricade.md step 1): the lines the lab header's PORT NOTES "BARRICADE" lists changed or were added in the
//   lab (RULES.cards.barricade.shove, the round4 and round4b barricade overrides, needOf, wallAt / shortOf / wallStop / walled, the two
//   yank paths and the line's move in step, VALUE.barricade, botView and makeBot's think) and the whole range was re-ported by a script
//   with no hand edit; the range was then lab lines 1367 to 2676 (1310 lines). NO TIME LIMIT (2026-12-08,
//   .plans\ltw-no-limit-hp-bars.md step 1): the lines the lab header's PORT NOTES "NO TIME LIMIT" lists changed or were added in the
//   lab (RULES.late's comment, the round4 and round4b entries and a comment above them, lateAt / lateMult / lateNow before fireRate,
//   fireRate, step's doubleDamage lines and gate shot, look's left, VALUE garrison / trap / upgrade) and the whole range was re-ported by
//   a script with no hand edit; the range was then lab lines 1413 to 2728 (1316 lines). lateMult is a NEW EXPORT: the TWC.slots list
//   above and below gained it after fireRate (45 names). GUARDS STOP AT THE MIDDLE (2026-12-08, .plans\ltw-guards-halfway.md step 1):
//   the lines the lab header's PORT NOTES "GUARDS STOP AT THE MIDDLE" lists changed or were added in the lab (two comment lines above
//   RULES.post, the round4 and round4b entries with post.half true and a comment above them, and in step the push line, the guards'
//   hits and the line's move) and the whole range was re-ported by a script with no hand edit (the script was first run on the lab and
//   this file as found and reproduced this file exactly but for the banner's line numbers); the range was then lab lines 1467 to 2799
//   (1333 lines; from `export const RULES = {` to playMatch's closing brace: the banner over the code now gives those two lines, where
//   earlier banners gave numbers three lines too low). No export changed (45 names). THE GATE STOP (2026-12-09,
//   .plans\ltw-gate-stop-board-cleanups.md step 1): the lines the lab header's PORT NOTES "THE GATE STOP" lists changed or were added in
//   the lab (RULES.tower's trailing comment, the round4 and round4b entries with tower { stop: 15 } and line { min: 27, max: 73 } and a
//   comment above them, mkSide's first line and the War Towers' follow line in step) and the whole range was re-ported by a script with
//   no hand edit (the script was first run on the lab and this file as found and reproduced this file byte for byte); the range is now
//   lab lines 1518 to 2851 (1334 lines). No export changed (45 names). THE GATE STOP AT 10 (2026-12-09, .plans\ltw-board-round-2.md step 1):
//   data only, no code line changed: the lines the lab header's PORT NOTES "THE GATE STOP AT 10" lists (RULES.tower's trailing comment, the
//   round4 and round4b entries with tower { stop: 10 } and line { min: 22, max: 78 } and their rule strings, and the comment above them)
//   and the whole range was re-ported by a script with no hand edit (the script was first run on the lab and this file as found and
//   reproduced this file byte for byte); the range was then lab lines 1562 to 2895 (1334 lines). BOMBARD (2026-12-09,
//   .plans\ltw-bombard-no-climbing-damage.md step 1): the lines the lab header's PORT NOTES "BOMBARD" lists changed or were added in
//   the lab and the whole range was re-ported by a script with no hand edit (the script was first run on the lab and this file as
//   found and reproduced this file byte for byte); the range was then lab lines 1634 to 2992 (1359 lines). GUARDS PUSH 1.5 (2026-12-09,
//   .plans\ltw-guards-push-1-5.md step 1): the round4 entry (post.push 1.5, its rule string), the round4b entry's rule string and one comment
//   line above them changed in the lab and the whole range was re-ported by a script with no hand edit (first run on the lab and this file as
//   found, it reproduced this file byte for byte); the range was then lab lines 1684 to 3043 (1360 lines). No export changed (45 names). SHIELD 15, GUARD 2, QUICK MARCH 2
//   (2026-12-10, .plans\ltw-shield-15-costs-panel-line.md step 2): the round4 entry (cards.gshield.hp 15, cards.garrison.cost 2, cards.march.cost 2, its rule
//   string), the round4b entry (the two costs) and one comment line above them changed in the lab and the whole range was re-ported by a script with no
//   hand edit (first run on the lab and this file as found, it reproduced this file byte for byte); the lab header gained a block above RUN, so the range was
//   then lab lines 1741 to 3101 (1361 lines). No export changed (45 names). METEOR (2026-12-12, .plans\ltw-fireball-sound-and-cost.md step 4): the lines
//   the lab header's PORT NOTES "METEOR" lists changed or were added in the lab (RULES.cards.meteor and a comma after RULES.cards.bombard, CARD_IDS,
//   EFFECT.meteor, castLand after EFFECT, mkSide's side.casts, step's landing pass, pubSide's casts, VALUE.meteor, ballIdle and botView) and the whole
//   range was re-ported by a script with no hand edit (first run on the committed lab and this file as found, it reproduced this file byte for byte); the
//   range was then lab lines 1874 to 3287 (1414 lines); the Meteor rename (2026-12-12, .plans\ltw-meteor-hit-looks-and-sounds.md step 6: Fireball became Meteor, cost 5 became 3, two header lines were added to the lab) made it lab lines 1876 to 3289 (1414 lines), re-ported by the same replacement. No export changed (45 names). New for a reader of this file: the state field side.casts, the view
//   field publicView sides[].casts (both on every system, [] where nothing is cast), the public event meteor and the gateHit field cast; no shipped
//   system reaches the last two, since no pool deals Meteor (it is dealt only through a match mod's pool). SPARK CLOUD (2026-12-12,
//   .plans\ltw-spark-cloud-lock-and-lab-rule.md step 3): the lines the lab header's PORT NOTES "SPARK CLOUD" lists changed or were added in the lab
//   (RULES.cards.spark's trailing comment, stormBand and stormVictims after sparkTargets, EFFECT.spark's cloud branch, stormStrike after castLand,
//   mkSide's side.storms, step's strike pass after the Meteors' landing pass, pubSide's storms, VALUE.spark) and the whole range was re-ported by a
//   script with no hand edit (the same replacement: the lab's lines from `export const RULES = {` to playMatch's closing brace, `export ` dropped);
//   the range was then lab lines 1937 to 3379 (1443 lines). No export changed (45 names). New for a reader of this file: the state field side.storms
//   and the view field publicView sides[].storms (both on every system, [] where nothing is cast), the public event storm { at, dmg, back, fwd } and
//   the spark event fields cloud, a and b; no shipped system reaches the last two, since no system sets cards.spark.cloud (only a match mod does:
//   {"R":{"cards":{"spark":{"cloud":{"back":3,"fwd":15,"delay":0.3}}}}}). ROUND FIVE (2026-12-14, .plans\ltw-flags-meteor-cloud-into-game.md
//   step 1): data only, no code line: the lines the lab header's PORT NOTES "ROUND FIVE" lists (the round5 entry of SYSTEMS and a comment line
//   above it, SHIP with seven ids, ADAPT_SYS.round5 with a comment line, MIX_SYS.round5) changed or were added in the lab and the whole range
//   was re-ported by a script with no hand edit (the same replacement); the range was then lab lines 1967 to 3416 (1450 lines). No export
//   changed (45 names). New for a reader of this file: round5 is the first system that reaches the Meteor's meteor event and gateHit cast,
//   and the cloud's storm event and spark fields cloud, a and b (its pool deals meteor and it sets cards.spark.cloud), and the first whose
//   buffs.mode is 'refresh' (a replayed Rally, Quick march or Overclock: buff { until: t + time, was }). THE LOCK COSTS A RE-ROLL
//   (2026-12-18, .plans\ltw-lock-rule-flag-music.md step 1): data and comments only, no code line: the lines the lab header's PORT NOTES
//   "THE LOCK COSTS A RE-ROLL" lists (RULES.slots' lockDeal comment, a comment line above the round5 entry, the round5 entry with its rule
//   string and slots { lockDeal: 'empty' }, one comment line added above lockSlot, ADAPT_SYS.round5 with lockSkip 0 and a comment line)
//   changed or were added in the lab and the whole range was re-ported by a script with no hand edit (the same replacement; first run on
//   the lab and this file as found, it reproduced this file byte for byte); the range is now lab lines 2001 to 3453 (1453 lines). No
//   export changed (45 names). New for a reader of this file: round5 is the first shipped system whose slots.lockDeal is 'empty' (PAGE
//   NOTES, ROUND FIVE).
//   Round two's port took lab lines 811 to
//   2008 (1198 lines) and round one's (sheet 7 build step 2) lab lines 585 to 1763 (1179 lines); this re-port replaced the block
//   whole, by a script, with no hand edit. What round three changed inside the range is listed in the lab header's PORT NOTES
//   ("ROUND THREE, what changed inside the range"): RULES.post.dps and RULES.cards.barricade.raid (both off by default); the round3 and
//   round3b entries of SYSTEMS (each with r3: true) and SHIP (four ids); needOf (new, internal); DEAL.slots.options (playable also
//   needs no `needs`; the option field `needs`) and DEAL.slots.play; whyNot ('raid'); input (the same refusal for every deal kind);
//   mkSide (side.guardAtk and lab counters); in step the lab's dead-hand counter, the guards-that-hit pass after the archers' blows
//   (event guardHit) and lab counters in the gate fire; in the bots VALUE.barricade's raid branch, the chooser, deadHand and its uses,
//   fishAct, three new scripts (noWaitGiant, barKeeper, barDrop), round3 / round3b in the `only` lists of seven scripts,
//   ADAPT_SYS.round3 / round3b and MIX_SYS.round3 / round3b. What round two changed (RULES.cards.barricade { reset, half }, the round2
//   entry, timed(..., reset), barOn, EFFECT.barricade, the yank event's big, ADAPT_SYS.round2, MIX_SYS.round2) stays as it was. The 45
//   names carried (44 until NO TIME LIMIT added lateMult, 2026-12-08) are the ones the lab header's PORT NOTES list (the TWC.slots list
//   above, in that order); they are exactly the range's exports.
//   Carried as is, though no shipped system reaches it (it came with sheet 6's lab so slots6 stays provably sheet 6's): DEAL.energy,
//   DEAL.clock and DEAL.belt with newOffer / endOffer / roll / beltNext, the chooser's clock and belt branches, the cut cards (squad,
//   shield, guards, archer) and their EFFECT / VALUE entries, RULES.clock / keep / ride / belt. Also carried and unreachable from the
//   page: round one's systems defence, charge, surge and overcharge with their bots and scripts, the Trap (EFFECT.trap, trapSet, trap),
//   RULES.charge and slots.surge. Nothing in the range was left out.
//   Two lab exports are `let` (SHIP, ADAPTP); nothing in the range reassigns them, so TWC.slots holds the same values. One module-level
//   variable, LAST_R (the rules of the match a one-rule bot is in), is set by every makeBot think, as in the lab. The lab is an ES
//   module and so strict; the wrapper says 'use strict' so the code runs under the same rules here.
//   How to re-port after a lab change in the range (mechanical; no hand edits): take the lab lines from `export const RULES = {` to the
//   first line that is exactly `}` after `export function playMatch(`; drop a leading `export ` on each; put them between the wrapper's
//   opening (the three lines after this header and the banner) and a blank line followed by the `TWC.slots = { ... }` block; then copy
//   the header sections named above from the lab header again, and update the line numbers in this block. Find the range by those two
//   anchors, never by number. Then run, from sheet-7\: node --check rules-slots.js, node tools/slots-parity.mjs (parity: OK) and
//   node check.mjs. If the lab gains or loses an export in the range, the TWC.slots list, slots-parity.mjs's NAMES and check.mjs's
//   NAMES_NEEDED change with it. The lab header's first lines name the system random generator by its API name, which the page's
//   banned-string check forbids; this header says it in words instead (above), and nothing else copied needed a change.
//
// ===== PAGE NOTES (round three; this port's own, for the page's builders) =====
//   The tabs: SHIP = ['base', 'round2', 'round3', 'round3b', 'round4', 'round4b', 'round5'] (the lab's order; round four's two since
//   2026-11-30, round5 since 2026-12-14); the site and check.mjs list them round4, round4b, round3, round3b, round2, base, round5, and
//   check.mjs compares the seven as a set. Read every number from the match's rules (m.R) and the views, never from the system's id.
//   ROUND FIVE (round5 "Round five", 2026-12-14; NOT MEASURED): round4's fields and cues exactly, plus: R.pool deals meteor (thirteen
//     cards, meteor last), so the meteor event, side.casts / publicView casts and gateHit's cast field happen here; R.cards.spark.cloud is
//     { back: 3, fwd: 15, delay: 0.3 }, so every Spark play is a storm event and its strike a spark { cloud: true, a, b } (never a plain
//     spark); R.buffs.mode is 'refresh', so a Rally, Quick march or Overclock played while it runs restarts at its time (buff { until:
//     t + time, was }) where round4 adds time up to 2 x. Read all three from m.R, never from the tab id. ROUND FIVE at the end of MEASURED.
//     Since 2026-12-18 (THE LOCK COSTS A RE-ROLL at the end of MEASURED; NOT MEASURED): R.slots.lockDeal is 'empty' on round5 ('unlocked'
//     everywhere else): while a card is locked no deal { why: 'auto' } comes, the empty slots fill only by a Re-roll (deal { why:
//     'reroll', kept }), a lock on your last held card deals nothing, and playing the locked card with the other slots empty deals three
//     free (deal { why: 'auto' }, no kept). Read it from m.R.slots.lockDeal, never from the tab id. No event, view or dock field is new.
//   ROUND FOUR (round4 "Round four", round4b "Lighter wall"): round3's fields and cues exactly, with R.over null: no option carries
//     big / bigAt, no event carries big, no unit is big. round4b also has post.max 3 (three guards at most), post.push 1.5 and
//     cards.gshield.hp 10. Everything said below for round3 and round3b about guardHit holds for round4 and round4b too; what is said
//     about needs and the raid-only Barricade held for them until 2026-12-08 and no longer does (BARRICADE below).
//   BARRICADE (2026-12-08; round4 and round4b only): R.cards.barricade is { cost: 2, time: 4, reset: true, raid: false, half: false,
//     shove: { speed: 100, inset: 1 } } (shove is null on every other tab). The card is playable any time for its cost: no option ever
//     carries `needs`, whyNot never returns 'raid', nothing is dimmed. While it runs (publicView buffs.barricade > 0) the owner's wall
//     stands at the lane T = R.zones[0] + shove.inset (side 0) or R.zones[1] - shove.inset (side 1), inside neutral and fixed (it does
//     not follow the tower): a line short of T slides to it at shove.speed lanes a second (at most 0.5 s from the deepest line), and
//     once there the line never ends a tick short of T. A yank the wall stopped is `yank { amount: 0, blocked: true }` as before; one it
//     cut part way carries its real amount and `line` after the wall. Both sides' walls can stand at once. No event type or field is
//     new: the wall's lane, speed and seconds are read from m.R, never from the tab id.
//   RALLY (2026-12-01; round4 and round4b only): R.cards.rally.time is 6 (8 on every other tab; a replay adds time up to buffs.capX
//     x time, so 12 s there) and R.cards.rally.guards is true: while Rally runs, the bonus is worked out from the units' push at the
//     line plus the guards' push (guards x post.push), still x2 and still at most R.cards.rally.cap (+6), so a raided side with its
//     guards out and no units at the line gains push from Rally. The guards' hits are not doubled. R.cards.rally.mult (the share, absent
//     = 2) is set by no tab. Read Rally's seconds and the guards rule from m.R, never from the tab id. No event, view or dock field is new.
//   QUICK MARCH (2026-12-01; round4 and round4b only): R.cards.march.time is 6 (10 on every other tab). Read Quick march's seconds from
//     m.R.cards.march.time, never from the tab id. No event, view or dock field is new.
//   NO TIME LIMIT (2026-12-08; round4 and round4b only; NOT MEASURED): R.timeCap is 600 (a 10:00 safety stop; 120 on every other tab)
//     and R.open is true (the cap is a safety stop, not part of the game: words say "no time limit"; absent elsewhere). R.late is
//     { at: 60, mult: 2, every: 60, add: 1 } (elsewhere { at: 60, mult: 2 }): gate fire is x2 from 1:00, x3 from 2:00, x4 from 3:00
//     and so on. The live multiplier is TWC.slots.lateMult(m) (a pure function of m.t and m.R: 1 before late.at; on every other tab
//     late.mult from then on), the way the page reaches every other rules helper; publicView has no new field. The event
//     doubleDamage { mult } fires at 1:00 with mult 2 on every tab and, on these two, again at every step with the new multiplier
//     (no new event name); m.late stays a boolean, true from 1:00. publicView timeLeft is still timeCap - t, so on these two it counts
//     from 10:00, and a countdown that follows timeCap appears only in the last seconds before 10:00. The ending is unchanged code: a gate
//     at 0 ends the match; at 10:00 capBy 'hp' decides and timeUp fires. R.botSpan 120 and R.botLeast 30 are the bots' planning horizon
//     only. Read the cap, open and the multiplier from m.R and lateMult, never from the tab id.
//   BOMBARD (2026-12-09; round4 and round4b only; .plans/ltw-bombard-no-climbing-damage.md step 1): this replaces NO TIME LIMIT's
//     late rule above: R.late is null there (elsewhere { at: 60, mult: 2 }), so there is no climbing gate damage, no doubleDamage
//     event ever, m.late stays false and TWC.slots.lateMult(m) is 1 at every t (a match mod that sets a whole late object, such as
//     the Gauntlet's Sudden death, brings a working late rule back). The cap (timeCap 600, open) and the ending are unchanged. R.pool
//     has a twelfth card, bombard: R.cards.bombard is { rarity: 'uncommon', cost: 3, time: 6, mult: 2, reset: true } (the same
//     numbers in RULES.cards on every tab; dealt only where the pool lists it). It is a timed buff made as the Barricade's: playing it
//     raises cardPlayed { card: 'bombard' } then buff { card: 'bombard', until, was? }; a replay restarts the 6 s. While it runs
//     (publicView buffs.bombard > 0, seconds left; 0 on every tab where it is never played) every shot of that side's towers at the
//     enemy gate is x mult (gateHit.amount, soaked and blocked carry the doubled shot; fireRate follows); darts at units are not
//     changed. No option carries needs for it (playable whenever it can be paid for). No event type or field is new. Read its
//     seconds and multiplier from m.R.cards.bombard, never from the tab id.
//   GUARDS STOP AT THE MIDDLE (2026-12-08; round4 and round4b only; NOT MEASURED): R.post.half is true (absent elsewhere; read it by
//     truthiness, a variant may set it null). The guards' state and cues are worked out exactly as before: publicView guards (the
//     whole garrison while out), guardOut and guardHome, the `guards` event, the 2 s walk home. What changes: guards that are out push
//     and hit only while the line is not past the middle (lane R.lane / 2) on the far side from their gate; so publicView push and
//     guardHit follow (no guardHit arrives while the line is past the middle; guardHit.guards is then the working count, equal to
//     publicView guards whenever it fires), and a lead that leans on them stops the line at exactly R.lane / 2, where it holds (line,
//     push, guards and events steady) until they walk home or the side's units alone carry it on. No event, view, dock or state field
//     is new: a view that draws the guards standing at the middle reads R.post.half, R.lane, the line and guardOut / guardHome.
//   THE GATE STOP (2026-12-09; round4 and round4b only; NOT MEASURED; first built at 15 and 27 / 73, moved the same day to 10 and 22 / 78):
//     R.tower.stop is 10 (absent elsewhere; absent, null or 0 reads as
//     1, the old stop) and R.line.min / R.line.max are 22 / 78 (2 / 98 elsewhere). A side's War Tower never stands nearer its own gate
//     than R.tower.stop lanes (side 0's tower x >= stop, side 1's x <= R.lane - stop), and the line never leaves [R.line.min,
//     R.line.max], so pushed all the way the line stands at 78 (22) and the raided side's tower at 90 (10), still R.tower.follow behind
//     it. The deepest gate-fire depth is then 21, not 35. No event, view, dock or state field is new: read the stop and the limits from
//     m.R, never from the tab id.
//   On ALL SIX tabs: dockOf().trap is always false (no Trap in any pool), dockOf().surge is always 0 (no slots.surge) and
//   dockOf().charge is always 0 (no RULES.charge), so the page has no armed mark, no Re-roll timer and no Charge mark. No tab has
//   a hidden card: no cardPlayed { hidden }, no trapSet, no trap event. The Re-roll is always slots.flat (1).
//   Base: sheet 6's depth guards (line.guardMode 'depth', publicView side.guardPush = line.guardPush 2, no garrison / posts fields),
//   the eight cards, R.over null (no option carries big / bigAt), the Giant R.units.giant 6 / 50 / 2.5.
//   round2: the post guards (line.guardMode 'post'; publicView side.garrison of side.posts filled, one at the start; guardPush =
//   post.push 2), eleven cards (the eight plus garrison, gshield, barricade), the Giant R.units.giant 7 / 100 / 3, and the big versions
//   in R.over.cards (options[].big, bigAt and the doubled cost; cardPlayed.big; spawn.big; fighter.big; unit.big on a big charger;
//   spark.big / dmg).
//   yank.big (new since round one's port): the yank event of a big charger carries big: true; on round2 a big Chargers play is
//   R.over.cards.chargers.count (2) chargers, each yanking R.over.cards.chargers.yank (8; 0 and blocked: true against a Barricade).
//   The event list is otherwise unchanged, and publicView and dockOf have no new field.
//   cards.barricade.reset (new): true on round2: a replay restarts the Barricade at cards.barricade.time (2 s), so publicView
//   buffs.barricade never exceeds `time` (the buff event's until = t + time, was = what was left); false on round one's Defence (a
//   replay adds time, at most buffs.capX x time). cards.barricade.half is false on round2 and every older system.
//   ROUND THREE (round3 "Round three", round3b "Softer wall"): round2's cues and fields, with these differences (lab header: GUARDS
//   THAT HIT under THE FRAME, the Barricade's ROUND THREE paragraph under THE CARDS, ROUND THREE under THE PAGE CUE CONTRACT):
//   guardHit (new public event) { target (the unit's id), x, guards (how many are out), dps (what they deal together a second:
//     guards x R.post.dps) }: once every R.line.atkBeat (0.6 s) a side while its guards count at the line and the other side has a unit
//     there. post.dps (new; 0 on every older system) is 2 on round3 and round3b (round3 was 1 until the 2026-11-26 tweaks; every
//     figure measured for it is from 1: CHANGES, ROUND THREE, TWEAKS BY HAND below): the guards that are out deal guards x post.dps a
//     second to the enemy's biggest-push unit at the line (ties: the first in the list). A unit they kill has death.by = their side.
//     m.sides[i].guardAtk is the time of that side's last guardHit. The status log needs no line for it (it fires every 0.6 s).
//   options[].needs (new option field): a held Barricade while cards.barricade.raid is true (round3, round3b) and the line is NOT
//     inside your zone (m.zone !== your side) carries needs: 'raid' and playable: false whatever your energy; the option has no
//     `needs` key at any other time. input() refuses that play (the match is unchanged; no event), and whyNot returns 'raid'
//     (reported before 'energy'). It can still be locked (the padlock stays live), and an unlocked dimmed Barricade that is the only
//     card held stops the free deal until it is locked or re-rolled or a raid comes.
//   cards.barricade.raid (new; false on every older system) and cards.barricade.half (true on round3 and round3b): cost 1,
//     time 4 s, reset true; it holds the line only while the line is on your own half, so it never holds it on the Rival's half.
//   post.push: 2 on round3 (four guards 8), 1.5 on round3b (four guards 6): publicView side.guardPush is then a fraction (1.5);
//     format it, never round it. The Giant R.units.giant 6 / 100 / 3 and the big Giant R.over.cards.giant.unit 12 / 130 / 5 on both;
//     the other big versions as round2.
//   On base and round2 there is never a guardHit and no option carries `needs` (post.dps 0, cards.barricade.raid false). publicView
//   has no new field.
//
// ===== THE FRAME (top level of RULES; the same on every tab; unchanged from sheet 6 unless marked "sheet 7") =====
//   One lane, x from 0 (side 0's gate; side 0 = "You" on the page) to lane 100 (side 1's gate, the Rival). dt 0.1 s; the time cap 120 s.
//   Gates gateHp 75 each. Zones: side 0's zone x < zones[0] 43, side 1's zone x > zones[1] 57, neutral between. Your RAID LINE is the edge
//   of your own zone (43 for side 0, 57 for side 1): 7 lanes on your side of the middle. The line starts at 50 and stays in [2, 98]
//   (line.min / line.max; [22, 78] on round4 and round4b since THE GATE STOP AT 10, 2026-12-09); it
//   is stored rounded to 6 decimals after every move and yank, so a zone or guard edge cannot hinge on float order.
//   Units: grunt push 1, hp 20, dps 1, speed 6; brute push 3, hp 45, dps 1.5, speed 5; giant push 6, hp 50, dps 2.5, speed 4 (ROUND2's
//   Giant: push 7, hp 100, dps 3, speed 4: the system's own R.units.giant; Base and the older tabs keep the old one); charger
//   speed 24 (never fights). Each gate sends a free grunt every grunt.every 2 s while that side has under grunt.cap 6 stream grunts and
//   under maxUnits 12 units alive (chargers not counted; card units sit outside the grunt cap). Units walk to the line and join it
//   (contact 1.5 behind it). Blows at the line: each side's first `frontage` 6 units hit the other side's biggest pusher at the line.
//   Push of a side = the push of its units at the line (Rally: see the cards) + its guards x what one guard pushes (guardPushOf).
//   The line moves moveK 1 lane a second per point of push lead, at most moveMax 6 lanes a second; never back toward a side whose
//   Chargers pin holds; (sheet 7) never toward a side whose Barricade holds.
//   GUARDS, sheet 6's rule (line.guardMode 'depth'; every tab but Defence): depth = how far the line is inside your half (from 50);
//   guards = floor(depth / guardEvery 4), at most guardMax 4, with one lane of hysteresis on the way back down; each pushes guardPush 2.
//   (Charge tab: + charge.plus while you hold charge.at energy or more: see THE SIX SYSTEMS.)
//   GUARDS, sheet 7's rule (line.guardMode 'post'; round2, and round one's Defence tab; RULES.post): each side has `garrison` guards
//   standing at its gate: post.start to begin with (round2: 1; Defence: 2), +1 per Garrison card, at most post.max 4 (the page draws four
//   posts, two each side of the gate, the empty ones as outlines). ALL of them count at the line from the first tick the line is inside
//   your zone (past your raid line), each pushing post.push (round2: 2, so 2 / 4 / 6 / 8 with one to four guards; Defence: 1), and they
//   keep counting until the line has been out of your zone for post.linger 2 s (a
//   re-entry inside those 2 s cancels the walk home). m.guards[side] = how many count now (0 or the whole garrison); the `guards` event
//   fires when that number changes. A Garrison played while they are out counts from the next tick.
//   GUARDS STOP AT THE MIDDLE (post.half; round4 and round4b since 2026-12-08): guards that are out push and hit only while the line is
//   not past the middle on the far side, and a lead that leans on them stops the line at exactly the middle (the block of that name at the end of MEASURED below).
//   ROUND THREE, GUARDS THAT HIT (post.dps > 0; round3: 2 since 2026-11-26, 1 when measured (CHANGES, ROUND THREE, TWEAKS BY HAND);
//   round3b: 2; 0 everywhere else): on every tick a side's guards count at
//   the line and the other side has a unit at the line, those guards together deal guards x post.dps damage a second to that
//   side's biggest-push unit at the line (ties: the first in the list, as for the units' own blows), after the units' blows and
//   before the line moves. A kill by guards has death.by = the guards' side. Event `guardHit` once every atkBeat 0.6 s a side while
//   that goes on. round3: guards push 2 each (2 / 4 / 6 / 8); round3b: 1.5 each (1.5 / 3 / 4.5 / 6).
//   War Towers: each follows 12 behind the line on its own side (speed 6), never nearer its own gate than tower.stop lanes (1 where it
//   is absent; 10 on round4 and round4b: THE GATE STOP AT 10 at the end of MEASURED below). While the line is outside the enemy zone it throws darts at
//   the nearest enemy unit within range 14, one volley a second: the first dart tower.dart 4, plus one extra dart of
//   cards.upgrade.extra 2 per Tower upgrade level, each at another unit in range (else into the first target). While the line is INSIDE
//   the enemy zone (a RAID) it fires on their gate every shotEvery 0.5 s: (gateDps 2 + perDepth 0.2 x depth) HP a second, depth = lanes
//   past their raid line (0..35), x1.1 / x1.2 at Tower level 1 / 2, x late.mult 2 from late.at 60 s on (BOMBARD, 2026-12-09: no late
//   multiplier at all on round4 and round4b, whose late is null; x cards.bombard.mult 2 while that side's Bombard runs).
//   (sheet 7) GATE SHIELD: gate fire takes a side's shield layer first; only what is left over reaches the gate's HP.
//   Ending: a gate at 0 HP loses at once (both on one tick: a draw). At the cap the gate with more (HP + shield) wins (sheet 7: a shield
//   still standing counts); equal: a draw.
//
// ===== THE CARDS (RULES.cards: data plus one small handler each in EFFECT; R.pool = what the system deals) =====
//   Rarity weights: common 10, uncommon 5, rare 2 (RULES.rarity). Costs below are Three slots' (SLOTS6 over the shared defaults).
//   The eight of sheet 6, unchanged: brute (common, 2: one Brute from your gate), chargers (common, 3: two sprinters; each arriving at
//   the line yanks it 4 toward their gate and pins it, 3.5 s if the line ends in their zone, 1.5 s otherwise; a yank inside your own
//   pin moves the line but does not restart it), rally (common, 3: 8 s of double push at the line, at most +6, and double hits; a
//   replay adds time, at most 16 s; since RALLY, 2026-12-01, on round4 and round4b: 6 s, at most 12 s, and the guards' push counts
//   toward the bonus too, still at most +6, the guards' hits not doubled: cards.rally.guards true, time 6), march (common, 3: 10 s
//   of double walking speed, a grunt every 1 s, stream cap 8; since QUICK MARCH, 2026-12-01, on round4 and round4b: 6 s, cards.march.time 6), upgrade (uncommon, 4: permanent, two levels, +1 dart a volley per
//   level, gate fire x1.1 then x1.2; not dealt at max), overclock (uncommon,
//   3: 10 s of double energy income), giant (rare, 4: one Giant), spark (rare, 5: up to 5 enemy fighters within 6 of the line, biggest
//   first, 25 damage each; SPARK CLOUD, 2026-12-12, opt-in and set by NO system: with cards.spark.cloud { back, fwd, delay } it is a
//   storm cloud that strikes every enemy unit, Chargers included, in a band around the line `delay` s after the play; the block
//   "SPARK CLOUD (2026-12-12)" in the lab header (copied at the end of MEASURED below) has the whole rule).
//   Sheet 7, the Defence tab's four (cards.garrison / gshield / barricade / trap):
//   garrison  common, 2. Permanent: one more guard at your gate (side.garrison + 1, at most post.max 4). Not dealt once every post is
//             filled. Event `garrison { count, was }`.
//   gshield   "Gate shield", cost 2. Adds cards.gshield.hp 10 to a layer over your gate (side.shield) that takes gate fire before your
//             HP; it stacks with no cap and lasts until it is shot away. Its DEAL WEIGHT follows how whole your gate is, f = (HP +
//             shield) / full HP (byHp): f >= 1: 2 (a rare's weight); 0.5 <= f < 1: 5 (an uncommon's); f < 0.5: 10 (a common's;
//             thresholds screened in build step 1 against 0.9, 0.8, 0.4 and 0.6 and kept: THE ANSWERS 3). For
//             rarity lists and rims it is `uncommon`. Event `shield { amount, shield }`; gateHit gains { soaked, shield } while a layer
//             takes fire.
//   barricade uncommon. Round one (Defence): cost 2, cards.barricade.time 4 s, a replay adds time (top-up, at most 8 s). ROUND2: cost 1,
//             time 2 s, and cards.barricade.reset true: a replay RESTARTS the timer at 2 s (never more than 2 s left; the `buff` event's
//             until = t + 2, with was = what was left). While it lasts the line cannot move toward your gate, wherever it is: push that
//             would move it that way moves it 0, and an enemy charger arriving in that time yanks 0 (it is spent; its side's pin still
//             starts). The line may still move away from your gate. Buff key `barricade`. cards.barricade.half (false; a measured
//             variant, not shipped): true = it holds only while the line is on your own half.
//             ROUND THREE (round3, round3b): cost 1, time 4 s, reset true, and DEFENCE ONLY: cards.barricade.raid true = it can be
//             played only while the line is inside your own zone (m.zone === your side: you are being raided). At any other moment
//             its option has playable false and needs: 'raid', input() refuses the play (the match is unchanged), and whyNot returns
//             'raid'. It is dealt exactly as before (an uncommon), so it can sit in a slot: lock it to keep it for the next raid.
//             cards.barricade.half is true as well: once up, it holds only while the line is on your own half (0 to 50 from your
//             gate), so it also stops a re-entry for what is left of its 4 s after the line has been pushed out, and it can never
//             hold the line on the Rival's half. A replay during the same raid restarts the 4 s.
//             BARRICADE (2026-12-08; round4 and round4b): cost 2, time 4 s, reset true, raid false, half false and
//             cards.barricade.shove { speed: 100, inset: 1 }: A WALL AT THE EDGE OF YOUR ZONE, playable any time. Your wall is the lane
//             zones[0] + 1 (side 0) or zones[1] - 1 (side 1). A raid is slid back to it at 10 lanes a tick, and while it stands nothing
//             moves the line past it toward your gate, enemy Chargers included (their yank is cut, blocked: true when cut to 0). The
//             block "BARRICADE (2026-12-08)" above has the whole rule.
//   trap      uncommon, 4, HIDDEN. Playing it arms your trap (side.trap; one armed at a time; not dealt while yours is armed). It goes
//             off on the first tick the line is inside your zone: the tick it crosses your raid line, or the tick after you set it
//             if the line was already inside. Their units at the line then die one at a time, smallest first (lowest push, then
//             lowest HP, then lowest id), until your push is HIGHER than theirs or none is left (cards.trap.max 99: no cap). Push
//             for this = units at the line with Rally, plus guards: yours as they will stand next tick (Defence: your whole
//             garrison, since the line is inside), theirs as now. Their tower may get a shot or two in before the line is pushed
//             back out. Event `trap { kills [{ id, kind, x }], push [yours, theirs before, theirs after], line }` (public: it is
//             seen when it goes off). The play itself is hidden: see PRIVACY.
//   bombard   (BOMBARD, 2026-12-09; dealt on round4 and round4b only) uncommon, 3, time 6 s, mult 2, reset true. Playable any time for its
//             cost (no needs). While it runs every shot of your towers at their gate is x2 (after the late and Tower level multipliers,
//             before the shields, so a shield soaks the doubled shot; fireRate follows it); darts at units are unchanged. A replay
//             restarts the 6 s (no stacking). Buff key `bombard`; event `buff { card: 'bombard', until, was? }`. Played with no raid
//             on, it runs out unused.
//   meteor  (METEOR, 2026-12-12; dealt by NO system: only where a match mod lists it in the pool) rare, 3, dmg 10, fly 1.4. Playable any
//             time for its cost (no needs). A cast that lands fly s later on the enemy gate for dmg as a tower shot at depth 0 does: a
//             running Shield card blocks it, a Gate shield soaks first, the rest reaches HP; flat (Bombard, Tower level and the late
//             rule leave it alone); it can break the gate and end the match. A cast in the air at the end does nothing. The block
//             "METEOR (2026-12-12)" in the lab header (copied at the end of MEASURED below) has the whole rule.
//   Sheet 7, the Overcharge tab's big versions (RULES.over.cards; played when you hold over.mult 2 x the card's cost; see THE SIX
//   SYSTEMS): brute (4 energy): ONE big Brute, push 5, hp 70, dps 2.5 (unit.big true). giant (8): one big Giant, push 13, hp 110,
//   dps 5.5. chargers (6): FOUR sprinters, each yanks 4; their pin lasts 5 s if the line ends in their zone, 2 s otherwise. spark
//   (10, a full bar): up to 8 targets, 50 damage each. Rally, March, Overclock and Tower upgrade have no big version.
//   ROUND2's big versions (its own R.over.cards; the same rule: big once you hold 2 x the cost, and then it costs double): brute (4
//   energy): ONE big Brute, push 6, hp 70, dps 3 (a Brute: 3 / 45 / 1.5). giant (8): one big Giant, push 14, hp 160, dps 6 (round2's
//   Giant: 7 / 100 / 3). chargers (6): TWO big sprinters (unit.big true, spawn.big, yank.big), each yanks 8 (a normal one 4); pin 5 s
//   if the line ends in their zone, 2 s otherwise. spark (10): up to 8 targets, 50 damage each (unchanged). Round2 has no Trap: its
//   pool is the eight plus garrison, gshield, barricade (eleven), and Garrison and Gate shield are as on the Defence tab.
//   ROUND THREE's units (round3 and round3b, the same): Giant push 6, hp 100, dps 3 (R.units.giant); big versions: brute (4 energy)
//   push 6, hp 70, dps 3 (unchanged); giant (8) push 12, hp 130, dps 5; chargers (6) two big sprinters yanking 8 each, pin 5 s / 2 s
//   (unchanged); spark (10) 8 targets for 50 (unchanged). The pool is round two's eleven cards.
//   CUT in sheet 6 and still data only (never dealt): squad, shield (the timed no-damage card; not the Gate shield), guards, archer.
//
// ===== THE PAGE CUE CONTRACT (what appears on the field the moment a card is played, and the number to pop) =====
//   The eight of sheet 6: as sheet 6's contract (rules-deal.js header), unchanged.
//   guards (every tab): the guards a side may still send stand at its gate from the start, so they can be counted: Defence: the
//              garrison on its posts (two posts each side of the gate; empty posts as outlines); the other tabs: four guards, two and
//              two, who step out one at a time. When the `guards` event raises the count, that many run to the line; pop "+N" (N =
//              what they add: count x publicView side.guardPush). When it falls, they walk back to their own posts. Defence: they
//              leave together at zoneEnter and walk home side.guardHome s after the line has left (publicView counts it down).
//   garrison   a new guard walks out of the gate onto the next empty post; pop "+1 guard". If the guards are out, he runs to the line.
//   gshield    a shield plate drops over the gate with its number; pop "+10 shield". The gate's HP bar grows a second, shield-coloured
//              segment (publicView side.shield); gate hits chip it first (gateHit.soaked), with its own crack when it reaches 0.
//   barricade  a wall across the lane at the line on the player's side of it, with a ring that empties over the seconds left
//              (publicView side.buffs.barricade); pop the card's seconds (R.cards.barricade.time: "2 s" on round2, "4 s" on Defence;
//              read it from the rules, the ring's full length too). A replay on round2 refills the ring to 2 s, never past it. A
//              blocked yank (yank.blocked) bounces off it with "0".
//   trap       NOTHING on the field and no name on the last-card chip when it is set. The player who set it sees a small armed mark
//              on their own dock (dockOf().trap). When it goes off (`trap` event): a blast at the line, each killed unit thrown
//              clear, pop "TRAP" and the number killed; the push tags flip.
//   lock       a lock icon on the locked card (dockOf().lock = the slot). A Re-roll or a deal flips only the other cards.
//   re-roll    the button shows the price now (dockOf().rerollCost). Surge tab: a small timer beside it empties over dockOf().surge
//              seconds while the price is 2.
//   charge     Charge tab: while a side holds 5 energy or more its guards (at the gate and at the line) glow and show "+2"; the
//              energy bar has a mark at 5 (dockOf().charge = the bonus now; publicView side.guardPush = what one guard pushes).
//   overcharge Overcharge tab: a card with a big version fills a second time in a second colour between its cost and double its cost
//              (option.bigAt); once full (option.big) the tap plays the big version: a big Brute or Giant is drawn larger (spawn.big,
//              fighter.big), big Chargers are four sprinters, a big Spark's bolts hit up to 8 units for 50 (spark.big, spark.dmg).
//              cardPlayed carries big: true and the doubled cost.
//   ROUND2 (the same cues, with these differences; every number comes from the match's own rules, m.R, never from the system's id):
//   guards     posts as Defence: publicView side.garrison of side.posts 4 filled (ONE at the start), the rest outlines; each guard is
//              worth publicView side.guardPush 2, so the pop when they rush out is "+2" to "+8" (count x guardPush).
//   garrison   pop "+1 guard"; the card's line may say what he adds: +guardPush (2) push at your raid line.
//   overcharge BIG CHARGERS ARE TWO, DRAWN BIG: each is a unit with big: true (m.sides[i].units; chargers are not in publicView's
//              fighters, as before), its spawn event has big: true and its yank event has big: true and amount 8. Draw them as the
//              big Brute and big Giant are drawn (larger; Baz asked for a purple flame on every big unit). A big Brute is fighter.big
//              with push 6 / maxHp 70, a big Giant push 14 / maxHp 160.
//   card text  what a unit card can print: the unit's push and hp from m.R.units[card] (Brute 3 / 45, Giant 7 / 100 on round2), and
//              for a charged card the big version beside it from m.R.over.cards[card] (Brute 6 / 70, Giant 14 / 160; Chargers count 2,
//              yank 8; Spark chain 8, dmg 50 against m.R.cards.spark's 5 and 25).
//   Not on round2: the Trap (no card, no armed mark: dockOf().trap is always false), the Surge timer (dockOf().surge 0), the Charge
//   mark (dockOf().charge 0).
//   ROUND THREE (round3, round3b: round two's cues, with these differences; read every number from m.R):
//   barricade  A HELD BARRICADE OUTSIDE A RAID IS DIMMED: its option has playable false and needs: 'raid' (dockOf().options[]); a
//              tap on it is refused and whyNot(m, 0, 'barricade') is 'raid' (say "Only when raided", not "Not enough energy": 'raid'
//              comes before 'energy'). It lights up the tick the line is inside your zone. It can be locked like any card, and a
//              dimmed Barricade that is the ONLY card you hold stops the free deal until you lock it or pay to re-roll: the moment
//              for a "lock it to keep it" hint. Played: the wall, ring and pop as on round two, with R.cards.barricade.time 4 s.
//              The Rival's dock is drawn from publicView as before (card backs): which card it holds dimmed is private.
//   guards     guards that are out strike: on each `guardHit { target, x, guards, dps }` event the guards of that side swing at the
//              unit with id `target` (at lane x); dps = what they deal together a second (guards x R.post.dps), a number the pop or
//              the card text may show. A unit they kill has death.by = their side. What one guard pushes is publicView
//              side.guardPush (2 on round3, 1.5 on round3b: the rush-out pop is "+1.5" to "+6" there); what one guard hits for is
//              m.R.post.dps (2 on both since 2026-11-26; 1 on round3 before: CHANGES, ROUND THREE, TWEAKS BY HAND). Garrison's line
//              can say both. Gate shield's pop is the shield event's amount, m.R.cards.gshield.hp (20 on round3 and round3b, 10 on
//              round2).
//   card text  Giant 6 / 100 and big Giant 12 / 130 (m.R.units.giant, m.R.over.cards.giant.unit); the Barricade's line: its seconds and
//              "only while raided" when m.R.cards.barricade.raid is true.
//   BARRICADE (2026-12-08; round4 and round4b, m.R.cards.barricade.shove set): the Barricade is never dimmed and no option carries
//              needs (whyNot never says 'raid'); played, the line slides to the owner's wall lane (zones[0] + inset or zones[1] - inset)
//              and stays at or past it for the card's time; a yank the wall stopped has blocked: true and amount 0, one it cut part way
//              its real amount and the line after the wall. Read the wall's lane, speed and seconds from m.R, never from the tab id.
//
// ===== PRIVACY (RULES.fix.private; sheet 6's rule, plus the lock and the Trap) =====
//   Public: the field; both sides' hp, shield, units, tower, buffs (seconds left; Barricade too), guards, garrison, last card and play
//   counts; energy; how many cards a side holds; cardPlayed { card, rarity, cost, big? }; reroll { cost, energy }; trap (when one goes
//   off); garrison; shield.
//   Private (dockOf, and events with private: true, shown only to their side): which cards are in the slots, which slot is locked, the
//   Re-roll's surge timer, that your own trap is armed; events deal, offerTaken, lock, trapSet.
//   THE TRAP IS HIDDEN: its public cardPlayed is { hidden: true, cost } with no card and no rarity; side.last.what is 'hidden'; the
//   public play counts (publicView side.played) leave it out; side.sprung counts the traps that have gone off. A sharp opponent can
//   still infer it: the energy drop and the cost are public, and Trap is the only hidden card (Tower upgrade and Giant also cost 4).
//   The page draws the Rival's dock from publicView only, never from dockOf(m, 1) or m.sides[1], and never plays a private event whose
//   side is not 0.
//
// ===== DEALING, THE RE-ROLL AND THE LOCK (DEAL.slots; RULES.slots) =====
//   A draw: each pool card weighted by its rarity (Gate shield: by your gate, above), cards already held excluded, and not dealable
//   left out (a Tower upgrade at max level, a Garrison with every post filled, a Trap while yours is armed); exactly one number from
//   the side's own stream per draw (hash32(dealSeed, draw number)).
//   Energy: start 4, +1 every 1.5 s, cap 10 (Overclock: double income for 10 s). Three slots hold three different cards from the
//   start. Play any held card you can afford; a played slot stays empty.
//   THE AUTO DEAL (slots.auto): the moment every UNLOCKED slot is empty, every unlocked slot gets a new card, free (a private `deal`
//   with why 'auto'; the locked card stays and the new cards differ from it). Without a lock that is sheet 6's rule: all three played.
//   THE RE-ROLL: { type: 'reroll' } swaps (and fills) every unlocked slot for new cards. Its price: sheet 6 (slots6): slots.each 1 per
//   held card; sheet 7 (slots.flat 1): a flat 1 whatever you hold; the Surge tab (slots.surge { high 2, cool 8 }): 1, but each
//   Re-roll starts a cool-down of 8 s during which the price is 2, and a Re-roll inside the cool-down restarts it.
//   THE LOCK (slots.lock; every sheet 7 tab): { type: 'lock', slot } on a slot that holds a card. The slot that holds the lock: it
//   unlocks. Another held slot: the lock moves there. slot -1: unlock. Free and instant; one lock at most. Playing the locked card
//   frees the lock. A Re-roll and the auto deal leave the locked card where it is.
//   Because the auto deal looks only at the unlocked slots, locking your LAST held card gets you two new cards at once, free (the
//   "lock-skip"; lab counter side.lab.skips). That is the rule as settled in chat and it is strong: see THE ANSWERS, question 2.
//   slots.lockDeal 'empty' (a measured variant; shipped on round5 since 2026-12-18, THE LOCK COSTS A RE-ROLL at the end of MEASURED; every other
//   system keeps 'unlocked'): the auto deal waits until no card is held at all, so with a locked card the other slots are refilled by a
//   paid Re-roll only, and locking your last card deals nothing.
//
// ===== THE ELEVEN SYSTEMS (SYSTEMS; all are Three slots; R = what each lays over RULES; "THE SIX", "SEVEN" and "NINE SYSTEMS" elsewhere = these) =====
//   SHIP (what the page offers) = base, round2, round3, round3b, round4, round4b, round5 (round5 since 2026-12-14; round four, 2026-11-30: the page shows round4 and
//   round4b first, then round3, round3b, round2, base, the four "before" tabs). Nothing in the rules is keyed on a system's id: m.system is only the key
//   that finds the system's entry (its `deal`, 'slots' for all eleven, and its R), and every rule reads m.R. Keyed on the id, outside the rules:
//   the bots' fitted numbers (ADAPT_SYS[id], MIX_SYS[id]), which scripts run where (BOTS[x].only), and in the lab part the T1 / T2
//   baseline (judge: not for base and slots6) and the default of --system (SHIP).
//   slots6     the reference: sheet 6's Three slots exactly as its page plays it today (Brute 2, March 3, the auto deal, the extra-dart
//              upgrade; Re-roll 1 per held card; no lock). `--parity` proves it against sheet 6's lab.
//   base       slots6 plus the two changes on every sheet 7 tab: Re-roll a flat 1, and the lock.
//   defence    base plus Garrison, Gate shield, Barricade and Trap in the pool (twelve cards) and the post guards (start 2, +1 a
//              Garrison, at most 4, push 1 each, out while the line is inside your zone and 2 s after).
//   charge     base plus: each of your guards pushes charge.plus 2 harder while you hold charge.at 5 energy or more (sheet 6's guards:
//              2 each becomes 4 each). RULES.charge { at: [5, 5], plus: [2, 2] }: two tiers are allowed (at[0] / plus[0], then at[1] /
//              plus[1]); the shipped rule uses one threshold, so both tiers are the same.
//   surge      base, but the Re-roll's price goes 1 -> 2 for 8 s after each Re-roll (above).
//   overcharge base plus: a card that has a big version (Brute, Giant, Chargers, Spark) plays BIG once you hold twice its cost, and
//              then costs double; there is no way to play it small while you hold that much. options[].cost is what a tap spends
//              now; options[].big says the tap would play big; options[].bigAt is the energy at which it turns big.
//   round2     ROUND TWO, the tab that replaced the four above on the page: base plus Garrison, Gate shield and Barricade in the pool
//              (eleven cards, no Trap); the post guards with post { start 1, max 4, push 2, linger 2 }; Barricade { cost 1, time 2,
//              reset true }; the Giant 7 / 100 / 3; over { mult 2, cards: brute 6 / 70 / 3, giant 14 / 160 / 6, chargers { count 2,
//              yank 8, pin 5, pinOut 2 }, spark { chain 8, dmg 50 } }. No Charge, no Surge.
//   round3     ROUND THREE (r3: true = the targets T8 to T11 are judged on it): round2 with post { start 1, max 4, push 2, linger 2,
//              dps 1 } (guards that hit); Barricade { cost 1, time 4, reset true, raid true, half true } (defence only); the Giant
//              6 / 100 / 3; the big Giant 12 / 130 / 5 (the other big versions as round2).
//              Since 2026-11-26: post.dps 2 and cards.gshield.hp 20, not measured (CHANGES, ROUND THREE, TWEAKS BY HAND).
//   round3b    "Softer wall" (r3: true): round3 with post { push 1.5, dps 2 }: four guards push 6, not 8, and hit twice as hard.
//              Since 2026-11-26: cards.gshield.hp 20, and round3 hits for 2 too, so only the push differs (TWEAKS BY HAND).
//   round4     ROUND FOUR "Round four" (r3: true; 2026-11-30): round3 exactly, with over: null (no big versions: every card plays at
//              its normal size and cost; no option carries big or bigAt, no event carries big). In SHIP since 2026-11-30.
//   round4b    "Lighter wall" (r3: true; 2026-11-30): round4 with post { start 1, max 3, push 1.5, dps 2 } and cards.gshield.hp 10: at
//              most three guards, each pushing 1.5 (4.5 in all), still hitting for 2; Gate shield +10. In SHIP since 2026-11-30.
//              Both are the same rules as round3 with --mods '{"R":{"over":null}}' and '{"R":{"over":null,"post":{"max":3,"push":1.5},
//              "cards":{"gshield":{"hp":10}}}}' (identical events on 20 seeds: ROUND FOUR at the end of MEASURED below), so those
//              runs' figures are theirs.
//              Since RALLY (2026-12-01) both also have cards.rally { guards: true, time: 6 } (Rally counts the guards' push toward its
//              bonus and lasts 6 s), so those --mods runs describe them as they were before that day (RALLY at the end of MEASURED). Since QUICK MARCH
//              (2026-12-01) both also have cards.march { time: 6 } (Quick march lasts 6 s; QUICK MARCH at the end of MEASURED).
//              Since NO TIME LIMIT (2026-12-08) both also have timeCap 600, open true, late { at 60, mult 2, every 60, add 1 },
//              botSpan 120 and botLeast 30 (a 10:00 safety stop, gate damage x2 at 1:00 and +1 every minute after; NO TIME LIMIT at the end of MEASURED).
//              Since GUARDS STOP AT THE MIDDLE (2026-12-08) both also have post.half true (guards work on your own half only and stop
//              the line at the middle; GUARDS STOP AT THE MIDDLE at the end of MEASURED).
//              Since THE GATE STOP (2026-12-09) both also have tower.stop 10 and line.min 22 / line.max 78 (a side's towers stop 10
//              lanes from their own gate and the line stops 12 short of them; THE GATE STOP AT 10 at the end of MEASURED; first built at 15 and 27 / 73).
//              Since BOMBARD (2026-12-09) both have late: null (no climbing gate damage, no doubleDamage) and Bombard in the pool, twelve
//              cards (BOMBARD at the end of MEASURED).
//   round5     "Round five" (r3: true; 2026-12-14; in SHIP since that day, the seventh tab): round4 with the Meteor in the pool (thirteen
//              cards), cards.spark.cloud { back 3, fwd 15, delay 0.3 } and buffs.mode 'refresh' (a replayed Rally, Quick march or
//              Overclock starts its time again). Not measured (ROUND FIVE at the end of MEASURED).
//              Since 2026-12-18 also slots.lockDeal 'empty' (while a card is locked new cards come only by a Re-roll) and the Best
//              bot's lockSkip 0. Not measured (THE LOCK COSTS A RE-ROLL at the end of MEASURED).
//
// ===== API =====
//   create({ system, seed, mods }) -> m          systems: slots6, base, defence, charge, surge, overcharge, round2, round3, round3b, round4, round4b, round5. mods = { R: partial RULES,
//                                                gateHp: [a, b], bots: { <bot>: params }, dealSeed, swapDeals, botSeed, lab }
//   input(m, side, action) -> true / false       the match is changed only when it returns true. Actions:
//       { type: 'play', card }                   a held card you can afford (and, for a unit card, with room under the unit cap; round
//                                                three: a raid-only Barricade only while the line is inside your zone)
//       { type: 'reroll' }                       pay dockOf().rerollCost; every unlocked slot gets a new card
//       { type: 'lock', slot }                   (sheet 7) lock / move / release the lock (slot -1 = release); refused on an empty slot,
//                                                a bad slot, a release with nothing locked, or a system without the lock (slots6)
//   step(m)                                      one tick of 0.1 s
//   publicView(m), dockOf(m, side), sideView(m, side, pub?)     see VIEWS
//   whyNot(m, side, card) -> null | 'over' | 'card' | 'notOffered' | 'full' | 'raid' | 'energy'      why a play would be refused
//       ('raid', round three: the card needs a raid on you that is not happening; it is reported before 'energy')
//   lineX(m), zoneOf(m) -> 0 | 1 | -1, guardsOf(m, side), fireRate(m, side), behindOf(m, side), sparkTargets(units, line, P),
//   weightOf(R, card, hp, shield) (a card's deal weight now), chargeBonus(R, energy) (the Charge tab's guard bonus at that energy),
//   lateMult(m) (NO TIME LIMIT, 2026-12-08: gate fire's late multiplier at m.t: 1 before late.at, then late.mult, stepping up by late.add
//   every late.every s where late.every is set; a pure function of m.t and m.R)
//   makeBot(m, spec, side) -> bot { think(view), tick() }, runMatch(m, bots, onTick), playMatch(system, a, b, { seed, mods,
//   beforeInput, onStart, onTick }) -> m; cardValue / addedShare / cardWorth (the house chooser's values); BOTS, STYLES, ONE_RULE,
//   SCRIPTS, RIVAL, ADAPT_SYS, MIX_SYS, MIXP, PLANP, scriptOk(system, name), botLabel, botKit.
//
// ===== DRIVING A MATCH BY HAND (a playable screen; the same information timing runMatch gives lab bots) =====
//   const m = create({ system: 'base', seed: 1 }), cpu = makeBot(m, 'mix', 1);   // or any style from STYLES ('adaptive' = the Best bot)
//   every 0.1 s of game time, in this order:
//     1. const pub = publicView(m); cpu.think(sideView(m, 1, pub));   // the Rival decides on the field as it stood before this tick's taps
//     2. each player tap since the last tick: input(m, 0, action); on false show a "nope" (a play: whyNot(m, 0, card))
//     3. step(m); draw from publicView(m) and dockOf(m, 0); play m.events from the index you reached last time, skipping events with
//        private: true whose side is not 0.
//   Same seed and the same inputs at the same ticks always give the same match.
//
// ===== STATE (m; plain data; a renderer may read all of it and must not write any of it) =====
//   m = { system, seed, botSeed, dealSeeds [a, b], R, mods, t, tick, line, push [p0, p1], guards [g0, g1] (guards counting at the line
//         now), zone (0|1|-1), late, over (null | { winner 0|1|-1, how 'gate'|'time'|'draw', t }), events [], nextId, sides [s0, s1],
//         pinned [until0, until1], stats { raids [by 0, by 1], maxMove, marks { 30|45: { hp (HP + shield), line } }, pinT, raidLog,
//         open (lab) }, bots (names; playMatch only) }
//   side s = { i, hp, units [], gruntT, tower { x, state 'shoot'|'fire', cd, gcd }, inputs, refused, dealt, yanks, towerTime, last ({ what
//         (the card, or 'hidden'), t } | null), played { card: n }, level (Tower upgrade), buff { rally, march, shield, guards, oc,
//         barricade, bombard (BOMBARD, 2026-12-09; on every system, 0 where it is never played) } (until), ocNext, ocEnergy, energy, slots [c|null x3], fillT, dealSeed, dealN, lab { ... },
//         sheet 7: lock (the locked slot, -1 = none), surgeUntil (the Re-roll costs surge.high until then), garrison (guards at the
//         gate; post mode), guardOut, guardHomeAt (post mode: they are out; when they go home, null while the line is inside), shield
//         (the Gate shield layer), trap (armed), sprung (traps gone off), guardAtk (round three: the time of the last guardHit),
//         casts (METEOR, 2026-12-12: the Meteors in the air, [{ t (cast), at (lands), dmg }] in cast order; on every system),
//         storms (SPARK CLOUD, 2026-12-12: the Spark clouds in the air, [{ t (cast), at (strikes), dmg }] in cast order; on every system) }
//   unit = { id, side, kind 'grunt'|'brute'|'giant'|'charger', x, hp, maxHp, push, dps, speed, atLine, card (card grunts), edge, lastAtk,
//         lastHit, born, yank (chargers), big (Overcharge units), pin / pinOut (big chargers) }. Dead units leave at the end of the tick.
//   Each step, in order: t += dt; x2 at 1:00; energy (and lab energy counters); the free grunt stream; chargers run, arrivals yank
//   (Barricade: 0) and pin; fighters walk and join; guards (events; post mode: out / linger / home); push; blows at the line (round
//   three: then the guards' hits); the line
//   moves (pins, Barricade); zone change events and the raid log; an armed trap inside its owner's zone goes off; towers (roll, state,
//   gate fire through the shield, or darts); Meteors whose landing time has come land (METEOR, 2026-12-12); Spark clouds whose time
//   has come strike (SPARK CLOUD, 2026-12-12); deaths; marks at 30 and 45 s; gate break or time up.
//
// ===== VIEWS =====
//   publicView(m) = { system, t, timeLeft, line, zone, late, over, push [p0, p1], pin [s0, s1] (seconds each side's pin still holds),
//     sides: [{ hp, push, guards, raids, yanks, units { total, atLine, pushAtLine, walking, grunt, brute, giant, archer, charger },
//               fighters [{ id, kind, x, hp, maxHp, push, dps, speed, atLine, card, big }], tower { x, state, firing, rate, level, dart,
//               shots }, last, played (hidden cards left out), level, buffs { rally, march, shield, guards, oc, barricade, bombard
//               (BOMBARD, 2026-12-09; on every system) } (seconds left), energy, cap, held (cards held),
//               sheet 7: shield, guardPush (what one guard pushes now), sprung, and in post mode garrison, posts (post.max), guardOut,
//               guardHome (seconds until guards that are out go home; 0 while the line is inside or they are home),
//               casts [{ t, at, dmg }] (METEOR, 2026-12-12: this side's Meteors in the air; on every system, [] where none),
//               storms [{ t, at, dmg }] (SPARK CLOUD, 2026-12-12: this side's Spark clouds in the air; on every system, [] where none) }] }
//   dockOf(m, side) (PRIVATE) = { kind 'slots', options [{ card, slot, cost (what a tap spends now), playable, running, big?, bigAt?
//     (Overcharge), locked? (lock systems), needs? (round three: 'raid' = this card cannot be played until you are raided; playable is
//     then false whatever your energy) }], ocNext, ocEnergy, energy, cap, wasteIn, slots [c|null x3], rerollCost, canReroll, fillT,
//     sheet 7: lockable, lock (slot or -1), surge (seconds the raised price still holds), trap (your trap is armed), charge (the guard
//     bonus your energy gives now) }
//   sideView(m, side) = { ...publicView(m), me: dockOf(m, side), side }: all a bot may read.
//
// ===== EVENTS (m.events; { t, type, side, ... }; t = m.t to 2 decimals; side -1 = nobody; private: true = only that side's player sees it) =====
//   Sheet 6's, unchanged for slots6 (the parity run compares every one): spawn { id, kind, x, edge, big? }  attack { id, target }
//   dart { from, target, x, dmg, extra? }  death { id, kind, x, by }  guards { count, was }  zoneEnter / zoneExit { zone, line }
//   gateShot { from, gate }  gateHit { gate, amount, hp, depth, blocked?, soaked?, shield? }  gateBroken { gate }  timeUp { hp, how,
//   shield? }  doubleDamage { mult }  spark { hits [{ id, x }], big?, dmg? }  yank { id, amount, from, line, x, blocked? }
//   cardPlayed (public) { card, rarity, cost, big? } or, for a hidden card, { hidden: true, cost }  offerTaken (private) { card, over,
//   energy }  buff { card, until, was? }  upgrade { level, was, dart, fire, shots }  deal (private) { cards, why 'start'|'reroll'|'auto',
//   kept? (the locked slot that stayed) }  reroll (public) { cost, energy }
//   Sheet 7's own: lock (private) { slot (-1 = released), card }  garrison { count, was }  shield { amount, shield }
//   trapSet (private) {}  trap { kills [{ id, kind, x }], push [owner, theirs before, theirs after], line }
//   gateHit.amount is what reached the gate's HP; soaked is what the shield took; shield is what is left of the layer.
//   yank.blocked: the yank met a Barricade and moved the line 0. spawn.big / spark.big: an Overcharge play. yank.big (round two): the
//   charger that arrived was a big one (amount 8 on round2).
//   Round three: guardHit (public) { target (the unit's id), x, guards (how many are out), dps (what they deal together a second) }:
//   one a side every 0.6 s while its guards are out and hitting (post.dps > 0). Nothing else is new; a refused Barricade emits nothing.
//   NO TIME LIMIT (2026-12-08; round4 and round4b, R.late.every set): doubleDamage { mult } also fires at every later step of gate
//   damage (2:00 mult 3, 3:00 mult 4, ...); at 1:00 it is mult 2 on every system, as before. No event type is new.
//   BOMBARD (2026-12-09): round4 and round4b have late null and so never raise doubleDamage (a match mod that sets a whole late object
//   brings it back); a Bombard play is cardPlayed { card: 'bombard' } then buff { card: 'bombard', until, was? }. No event type is new.
//   METEOR (2026-12-12; only where a pool deals it, which no system does): a play is cardPlayed { card: 'meteor' } then the new public
//   event meteor { at (the landing time), dmg }; the landing is gateHit { gate, amount, hp, depth: 0, soaked?, shield?, blocked?, cast:
//   true } (cast is the new field; a tower shot never carries it).
//   SPARK CLOUD (2026-12-12; only where cards.spark.cloud is set, which no system does): a Spark play is cardPlayed { card: 'spark' }
//   then the new public event storm { at (the strike time, 2 decimals), dmg, back, fwd } and nothing is hit; the strike is spark { hits
//   [{ id, x }], cloud: true, a, b } (a and b the band, 1 decimal; cloud, a and b are the new fields; a plain Spark never carries them).
//
// ===== BOTS (they read only sideView: the field, both sides' public state, their own dock) =====
//   Timing as sheet 6: every bot decides every `every` s (x 0.8..1.2) on a view `reaction` ms old (whole ticks), misses `miss` of its
//   inputs and may lapse; at most one input a decision; it waits until its delayed view shows its own last tap. mix and the styles
//   300 ms, 15% missed, every 0.5 s; adaptive and the scripts 300 ms, 10%, 0.4 s; human 450 +/- 150 ms, 20%, lapses, every 0.8 s.
//   VALUE[card](look, rules, big) = the card's worth now in push-seconds (1 gate HP ~ 1); sheet 6's eight as there; the four new ones
//   are first guesses the fit weighs: Garrison by time left (more while raided), Gate shield by its HP (more under fire), Barricade
//   by the lanes it would save (more when the line is about to cross or a charger is coming), Trap low until threatened, high inside.
//   chooser (mix, adaptive, human, planner), energy play: score = k_<card> x value + b_<card>, net = score - perE x cost; play the
//   best net unless below `bar`; save for a held card netting saveGap more; spend anything rather than waste (wasteIn <= waste).
//   Sheet 7's knobs (all off for mix, human and the styles, which never lock, hold or wait):
//     lockSkip 1: with ONE unwanted card left (net < rerollBar) and nothing locked, lock it: the two empty slots are dealt free.
//     lockBar: before a Re-roll, lock the held card worth most to keep (net + h_<card>) if that is lockBar or more, and re-roll only
//       the others; a lock no longer wanted is moved or released first (one input a decision, so that takes two decisions).
//     maxReroll: never pay more than this for a Re-roll (Surge).
//     holdE, holdBar (Charge): while the line is on its own half, do not spend below holdE energy unless the card nets holdBar.
//     bigGap, bigWait, k_big, w_<card> (Overcharge): wait for a card's big version when it would net bigGap more than the small one
//       and is at most bigWait s of income away (w_<card> 0: never for that card); k_big scales every big version's value.
//     While holding or waiting on purpose the bot does not Re-roll either.
//   STYLES (the Rival picker): mix (default), reactor, planner, rareHunter, coinFlip, armyOnly, buffsOnly, firstCard. adaptive = the
//   Best bot (ADAPT_SYS[system]). human = the first-timer. nothing.
//   SCRIPTS: sheet 6's takeAll, rareOnly, rerollForever, nobuff, cheap, favChargers, hoard; sheet 7's: neverPay (the Best bot that
//   never pays to re-roll; with rerollBar -99 it never lock-skips either), rareLock (locks any rare, re-rolls the other two), lockSkip,
//   noLock; Defence: shieldTurtle (every Gate shield at once, re-rolls for one whenever it holds none), trapSpam, garrisonRush,
//   barricadeFish; Charge: banker (never below 8 energy anywhere), bank5 (keeps 5 on its own half), neverBank; Overcharge: alwaysBig
//   (never plays a chargeable card small), neverWait; Surge: onlyOne (never pays 2), payTwo. Build step 1's hunt added two: ocFirst
//   (the five tabs: the Best bot with b_overclock 99, Overclock as soon as it can pay, saving for it) and noWaitBrute (Overcharge: never
//   waits for a big Brute, w_brute 0). Every script `like: 'adaptive'` inherits the system's Best bot numbers, so it changes with a fit.
//   On round2 run: the general ones, the lock ones, shieldTurtle, garrisonRush, barricadeFish, alwaysBig, neverWait, ocFirst and
//   noWaitBrute (the last two are the Best bot itself or nearly: round2's bot plays Overclock first and waits for a big Brute).
//   On round3 and round3b run: the same, plus noWaitGiant (never waits for a big Giant), barKeeper (always keeps a Barricade locked
//   for the next raid) and barDrop (never keeps one). ROUND THREE's bot rules for a card that needs a raid (option.needs): the
//   chooser never saves energy for it, values it at 0 until the raid is on (then by the lanes it will save), and keeps it locked
//   when h_barricade says so (the Best bot: 6, with lockBar 4); a bot that never locks re-rolls it away once it holds the Re-roll's
//   price plus keepE; the one-rule styles and scripts re-roll a hand that holds nothing else (deadHand); a bot that never re-rolls
//   (neverPay) locks it. The Best bot of both tabs is round two's with b_spark -99 (it never plays Spark: THE ANSWERS 7).
//   On round4 and round4b (2026-11-30) run round3's scripts minus the four about big versions (alwaysBig, neverWait, noWaitBrute,
//   noWaitGiant): the general ones, the lock ones, shieldTurtle, garrisonRush, barricadeFish, ocFirst, barKeeper and barDrop. Their
//   Best bot (ADAPT_SYS.round4 / round4b) is round3's copied, NOT re-fitted; its big-version knobs do nothing there.
//   BARRICADE (2026-12-08): on a wall system (cards.barricade.shove: round4, round4b) every bot gets its view through botView, which
//   marks a held Barricade outside a raid on it playable false with needs 'raid', so all of the above about a card that needs a raid
//   holds there unchanged (the rules themselves never refuse it); VALUE.barricade uses the raid branch. Not re-fitted.
//   BOMBARD (2026-12-09; round4, round4b): botView also marks a held Bombard playable false with needs 'raid' while the line is not
//   inside the enemy zone (the bot's towers are not firing on their gate), so every bot plays it only during its own raid and the
//   one-rule styles re-roll a hand of nothing else. VALUE.bombard = (fire rate without a running Bombard) x (mult - 1) x stay x 0.8,
//   stay = time (6 s) while the line holds or goes deeper (look's vel >= 0), else min(time, depth / -vel); 0 outside a raid.
//   addedShare: (time - seconds left) / time (a replay restarts it). No fit has k_ / b_ / h_bombard (none re-fitted): k reads 1, b
//   reads 0 and h reads 10 (H_DEF), so the Best bot of round4 (lockBar 4) locks a Bombard held outside a raid (net -4.5 + 10 = 5.5)
//   unless something nets more to keep, and plays it in a raid once V >= 8.5 (net V - 4.5 >= bar 4) or when about to waste energy.
//   METEOR (2026-12-12; only where a pool deals it): VALUE.meteor = the gate HP it would take after their Gate shield (my casts in the
//   air soak the shield first), 99 when that takes their gate to 0, 0 when it would do nothing. botView marks a held Meteor that would
//   do nothing (ballIdle: my casts in the air already break their gate, their Shield card outlasts the flight, or the match ends before
//   it lands) playable false with needs 'target'. No fit has k_ / b_ / h_meteor (none re-fitted): k reads 1, b 0, h 0 (no H_DEF entry).
//   So on round4 (perE 1.5, bar 4) the Best bot throws when V - 1.5 x cost >= 4 (at cost 5 V >= 11.5: with 10 damage only the throw
//   that ends the match; at cost 3 V >= 8.5) or when about to waste energy; mix and human (perE 0.6, bar 1; human also takes a wrong
//   card 25% of the time) throw when V - 0.6 x cost >= 1. 'adaptive:b_meteor=99' (levers.mjs' always:meteor) throws whenever it
//   can pay; b_meteor=-99 (never:meteor) never does.
//   SPARK CLOUD (2026-12-12; only where cards.spark.cloud is set): VALUE.spark sums the same worth a unit as a plain Spark over every
//   enemy fighter inside the cloud's band at the line now (no limit of five, no reach). Not re-fitted: the Best bot's b_spark -99 on
//   round3 to round4b still means it never plays Spark; mix, human and the styles value a cloud by this first guess.
//   THE FIT (--fit): random search from the system's ADAPT_SYS start (20-24 tries at 80 a row, against mix, reactor, planner,
//   rareHunter, human, the scripts and its previous self); objective = half the mean over all rows + half the worst row among the
//   bots that are not variants of itself; a candidate must hold its previous self; the start and the last three bests are re-checked
//   on 200-300 fresh seeds and the best there is kept. A technique a read shows to be strong goes into the START by hand (the lock-skip
//   did: the search did not find it by itself; so did build step 1's Overclock first, b_overclock 99, on Base, Charge, Surge and
//   Overcharge, and never waiting for a big Brute, w_brute 0, on Overcharge), never into ADAPT_SYS after the fit.
//
// ===== MEASURED (copied unchanged from the lab header on 2026-11-26, after round three's build step 1, for the page's FACTS; the lab
//   header is authoritative. Copied as they stand there: THE TARGETS (T8 to T11 are round three's own), WHERE IT ENDS (with WHERE ROUND
//   TWO ENDS and WHERE ROUND THREE ENDS inside it; the round one columns other than base are history), THE ANSWERS 2 (BASE), 6 (ROUND
//   TWO) and 7 (ROUND THREE), STILL FAILING (ROUND TWO and ROUND THREE at its end) and four entries of the lab header's CHANGES:
//   "ROUND TWO, BUILD STEP 1", "ROUND THREE", "ROUND THREE, BUILD STEP 1" (it re-read rareLock and rallyKeep on round3 on 4,000
//   fresh seeds: both OVER the 54% line, not at it) and "ROUND THREE, TWEAKS BY HAND (2026-11-26): NOT MEASURED" (added the same day:
//   round3's guards hit for 2 and Gate shield adds 20 on round3 and round3b, so every round3 / round3b figure here is from the older
//   rules). THE ANSWERS 1, 3, 4 and 5 are about slots6 and round one's other tabs: see the lab. Appended 2026-11-30 at the end: the
//   lab header's block "ROUND FOUR (2026-11-30): THE BIG VERSIONS OFF", copied unchanged but for its heading line; appended 2026-12-01
//   after it: the lab header's block "RALLY (2026-12-01): RALLY COUNTS THE GUARDS AND GETS SHORTER", copied the same way; appended
//   2026-12-01 after that: the lab header's block "QUICK MARCH (2026-12-01): QUICK MARCH LASTS 6 SECONDS ON ROUND FOUR AND LIGHTER
//   WALL", copied the same way; appended 2026-12-04 after that: the lab header's block "GUARD (2026-12-04): THE GARRISON CARD COSTS 3 ON
//   ROUND FOUR AND LIGHTER WALL, AND THE PAGE AND THE GAME CALL IT "GUARD"", copied the same way; appended 2026-12-04 after that: the lab
//   header's block "TIME UP (2026-12-04): A MATCH THAT REACHES THE TIME CAP IS DECIDED BY GATE HP ALONE ON ROUND FOUR AND LIGHTER WALL",
//   copied the same way; appended 2026-12-08 after that: the lab header's block "BARRICADE (2026-12-08): A WALL AT THE ZONE'S EDGE",
//   copied the same way; appended 2026-12-08 after that: the lab header's block "NO TIME LIMIT (2026-12-08): A FAR SAFETY STOP AND
//   GATE DAMAGE THAT KEEPS CLIMBING", copied the same way; appended 2026-12-08 after that: the lab header's block "GUARDS STOP AT THE
//   MIDDLE (2026-12-08): GUARDS WORK ON YOUR OWN HALF ONLY", copied the same way; appended 2026-12-09 after that: the lab header's block
//   "THE GATE STOP (2026-12-09): A SIDE'S TOWERS STOP IN FRONT OF THEIR OWN GATE, AND THE LINE STOPS WITH THEM" and, the same day, its block
//   "THE GATE STOP AT 10 (2026-12-09): THE STOP MOVES CLOSER TO THE GATE", copied the same way; appended 2026-12-09 after that: the lab header's block "BOMBARD (2026-12-09): NO CLIMBING
//   GATE DAMAGE, AND A CARD THAT DOUBLES THE TOWERS' FIRE FOR A RAID", copied the same way; appended 2026-12-09 after that: the lab header's block "GUARDS PUSH 1.5 (2026-12-09): EACH GUARD PUSHES 1.5 ON ROUND FOUR", copied the same way; appended 2026-12-10 after that: the lab header's block "SHIELD 15, GUARD 2, QUICK MARCH 2 (2026-12-10): GATE SHIELD +15 ON ROUND FOUR, THE GUARD CARD AND QUICK MARCH COST 2", copied the same way; appended 2026-12-12 after that: the lab header's block "METEOR (2026-12-12; built that day as Fireball, renamed and priced the same day): A RARE CARD THAT HITS THE ENEMY GATE FOR 10, 1.4 S AFTER IT IS CAST", copied the same way; appended 2026-12-12 after that: the lab header's block "SPARK CLOUD (2026-12-12): NOT MEASURED. SPARK AS A STORM CLOUD, AN OPT-IN RULE NO SYSTEM SETS", copied the same way; appended 2026-12-14 after that: the lab header's block "ROUND FIVE (2026-12-14): NOT MEASURED", copied the same way (the METEOR and SPARK CLOUD blocks gained their "SINCE 2026-12-14" line the same day); appended 2026-12-18 after that: the lab header's block "THE LOCK COSTS A RE-ROLL (2026-12-18): NOT MEASURED", copied the same way; "(RUN)" means the lab header's RUN section, and "above" in the copied blocks means the lab header) =====
// ===== THE TARGETS (Claude's picks; a draw is half a win; the Best bot = adaptive, re-fitted per system) =====
//   T1 raids a match within 15% of Base (Best bot mirrors; tabs 2 to 5).
//   T2 the share of matches ending before the 2:00 cap within 15% of Base.
//   T3 the Best bot plays every new card at least once a match (both sides together; the per-side figure is printed).
//   T4 no new card is must-take: the Best bot that always takes it scores under 58% against the Best bot (2 x n a row). DEAD is
//      printed, not judged: never-taking it scores above 50% with its 95% interval clear of 50%.
//   T5 the first-timer scores 40 to 55% against Mix (the page's default Rival).
//   T6 comeback: a side 30% of gate HP behind at 0:45 still wins 15 to 35% (sheet 6's C2).
//   T7 no style or script scores above 54% against the Best bot.
//   ROUND THREE's own (judged on the systems marked r3: round3, round3b; printed as the information row R3 on the others):
//   T8  at most 10% of raids reach 16 lanes or more past the raid line (Base 5%, round two 19%).
//   T9  the winner ends at most 45 HP ahead (the median margin; Base 39.7, round two 50.6).
//   T10 the side that played more rares wins at most 67% of the mirrors.
//   T11 the Giant is not essential: the Best bot that never takes it scores 42% or more (read in the cards part).
//   Also read for round three, not as numbered targets: no stall (T1 and T2 above), waiting for a big Brute or a big Giant about
//   even or better (the scripts noWaitBrute / noWaitGiant at 50% or under), nothing in the hunt above 54%.
//   New measures (summarize7; printed in every raid line): the gate HP one raid took (median, p75, p90), the share of matches with a
//   raid that took half the gate or more, the share of raids 8+ lanes deep that were pushed out before the gate had lost 30 HP, and
//   dead hands (times and seconds a side held only a card that needs a raid, with no raid on).
//   Printed as information, not judged: sheet 6's C1 (endings), C4 (pace), C5 (margin), C3 (seats), S3 (deal swing).
//
// ===== WHERE IT ENDS (2026-11-24, after build step 1; n 600: mirrors and first-timer rows 1,200 matches, script rows 600; x = miss) =====
//   Base, Charge, Surge and Overcharge re-measured in build step 1 with the re-fitted Best bots (Overclock first; Overcharge also never
//   waits for a big Brute): out-core-base-2.txt, out-core-charge-2.txt, out-core-tabs-2.txt. Defence's bot did not change: its numbers
//   are the plan stage's, with T1 / T2 / T7 re-read against the new Base (out-core-tabs-2.txt; its T4 card reads are the plan stage's).
//   slots6 is the plan stage's (sheet 6 as played; not re-run). The plan stage's figure follows in brackets where it moved.
//                     slots6      base        defence     charge      surge       overcharge
//   targets met       2 of 3      2 of 3      7 of 7      3 of 5 (4)  4 of 5      3 of 5 (4)
//   T1 raids a match  7.30        6.88 (7.28) 6.81 (-1%)  7.95 (+16%) x 6.87 (-0%) 5.22 (-24%) x
//   T2 end before 2:00 100%       100%        98%         100%        100%        100%
//   T5 first-timer v Mix 46.7%    46.3%       45.4%       45.8%       46.5%       43.3%
//      v the Best bot 27.4%       12.8% (14.3) 12.6%      12.5% (11.8) 13.2% (14.0) 12.6% (16.0)
//   T6 comeback       36% x       36% x (37)  33%         41% x (38)  37% x       35% x (33; just over the line)
//   T7 top script     nobuff 31.3 hoard 48.5  ocFirst 48.0 bank5 53.2 rareLock 47.2 hoard 52.5
//      (lockSkip is the Best bot itself on every sheet 7 tab, and so is ocFirst on all but Defence and noWaitBrute on Overcharge:
//      those rows read 46.7 on Defence and 50.5 to 52.8 elsewhere, the noise of a mirror at n 600)
//   Best bot v Mix    69.2%       86.4% (82.7) 81.3%      87.3% (87.0) 85.4% (82.3) 87.0% (81.8)
//   median length     70.6 s      67.6 s      65.2 s      69.3 s      67.5 s      58.4 s (61.3)
//   winner's margin   36.6        39.7        51.5        38.9        40.1        42.0       (of 75; sheet 6's limit 50)
//   raid depth median 3.6         3.8         2.1         2.6         3.7         5.3        lanes past the raid line
//      p75 / p90      6.9 / 10.7  7.5 / 11.8  8.4 / 17.7  6.3 / 10.5  7.5 / 11.8  11.2 / 22.5
//      8+ / 16+ lanes 21% / 4%    24% / 5%    26% / 12%   19% / 3%    23% / 5%    38% / 17%
//   raid length median 2.9 s      3.0 s       2.3 s       2.4 s       3.0 s       4.1 s
//   raids ended: out  86%         85%         85%         87%         85%         81%        (the rest: the gate broke; never time up)
//      out, no card   30%         25%         44%         44%         25%         28%        (pushed out with no card from the raided side)
//   energy held avg   2.4         2.2         2.3         2.9         2.2         2.6        (the Best bot)
//      peak / at 5+   5.6 / 2%    5.4 / 1%    5.3 / 1%    8.0 / 13%   5.4 / 1%    7.2 / 7%   (share of match time at 5 energy or more)
//   paid re-rolls     4.53        0.89 (1.25) 2.57        1.33 (1.56) 0.86 (1.19) 1.50 (0.86) a match, one side
//   locks a match     none        2.44 (3.06) 3.88        3.19 (3.43) 2.43 (3.04) 2.43 (2.35) (every one a lock-skip, but Overcharge's:
//                                                                                             2.02 lock-skips and the rest its new
//                                                                                             lockBar 2 keeping a card through a Re-roll)
//   deal swing (S3)   0.32        0.12        0.12        0.09        0.12        0.11       (lower on the tabs because the Best bot now
//                                                                                             beats the first-timer 84 to 88%, not
//                                                                                             because the deal matters less)
//   ---- WHERE ROUND TWO ENDS (2026-11-24; out-core-round2.txt, out-cards-round2.txt; n 600 as above; Base is build step 1's, re-run) ----
//                     base        round2
//   targets met       2 of 3      7 of 7
//   T1 raids a match  6.88        6.60 (-4%)
//   T2 end before 2:00 100%       99%
//   T3 new cards a side   -       garrison 2.31, gshield 0.68, barricade 1.65 (the fit's own pick, an equal bot: 2.3 / 0.0 / 0.0)
//   T4 always / never     -       garrison 49.3 / 51.2, gshield 47.7 / 51.8, barricade 51.7 / 52.6 (none must-take; none worth anything)
//   T5 first-timer v Mix 46.3%    44.8%
//      v the Best bot 12.8%       14.0%
//   T6 comeback       36% x       33%
//   T7 top script     lockSkip 50.8 rareLock 51.7 (alwaysBig 51.3; lockSkip, ocFirst 49.5: the bot itself)
//   Best bot v Mix    86.4%       85.5%
//   median length     67.6 s      54.1 s      (Mix mirrors: 63.8 and 60.5 s)
//   winner's margin   39.7        50.6        (of 75; sheet 6's limit 50)
//   more rares win    50%         65%         (the side that played more rares; the Giant: see THE ANSWERS 6)
//   raid depth median 3.8         1.4         lanes past the raid line
//      p75 / p90      7.5 / 11.8  11.5 / 26.7
//      8+ / 16+ lanes 24% / 5%    31% / 19%
//   raid length median 3.0 s      1.7 s
//   raids ended: out  85%         85%         (the rest: the gate broke)
//      out, no card   25%         55%         (pushed out with no card from the raided side: the guards did it)
//   energy held avg   2.2         2.7
//      peak / at 5+   5.4 / 1%    6.9 / 7%
//   paid re-rolls     0.89        3.18        a match, one side
//   locks a match     2.44        3.44        (2.78 of them lock-skips; the rest keep a card through a Re-roll: lockBar 4)
//   deal swing (S3)   0.12        0.12
//   seats (side 0)    50%         51%
//   Round2's raids by how many guards the raided side had when the raid began (Best bot mirrors; sides end with 1 / 2 / 3 / 4 guards
//   5% / 17% / 20% / 58% of the time): 1 guard: 0.60 raids a match, median 7.2 lanes deep, p90 30.7, 5.7 s, gate broken 12%; 2: 1.56,
//   3.5 lanes, p90 31.2, 4.7 s, 14%; 3: 1.63, 1.1 lanes, p90 28.2, 3.7 s, 14%; 4: 2.81 (43% of all raids), 0.5 lanes, p90 21.1,
//   2.6 s, 16%.
//   Round2's cards a match, one side: brute 3.15 (every one big), chargers 0.00, rally 2.59, march 2.31, upgrade 0.00, overclock 1.87,
//   giant 0.51 (0.50 big), spark 0.54 (none big), garrison 2.31, gshield 0.68, barricade 1.65. Base's are in the list below.
//   Round2's card reads, always / never (n 1,200 a row, +/- 2.8): brute 49.8 / 42.3, chargers 31.5 / 50.2, rally 41.1 / 33.3, march
//   48.0 / 43.1, upgrade 42.4 / 51.0, overclock 50.2 / 28.2, giant 52.3 / 34.3 (essential), spark 47.3 / 53.2 (DEAD by the rule),
//   garrison 49.3 / 51.2, gshield 47.7 / 51.8, barricade 51.7 / 52.6.
//   Round2's Rival picker (the first-timer against each style, n 600): reactor 45%, planner 53%, rareHunter 95%, coinFlip 57%, armyOnly
//   84%, buffsOnly 75%, firstCard 54%. Mix: the T5 row. Best bot: the row under it.
//   ---- WHERE ROUND THREE ENDS (2026-11-24; out-core-round3-3.txt, out-cards-round3.txt, out-cards-round3b.txt; n 600 as above) ----
//   (measured on round3 hitting for 1 and a +10 Gate shield; both changed 2026-11-26, not measured: CHANGES, ROUND THREE, TWEAKS BY HAND)
//                     base        round2      round3      round3b     round3, guards only push (a variant, not shipped)
//   targets met       2 of 3      7 of 7      9 of 11     10 of 11    -          (round three: T1 to T11; T4 and T11 from the cards part)
//   T1 raids a match  6.88        6.60 (-4%)  11.16 (+62%) x  9.60 (+40%) x  9.41 (+37%)
//   T2 end before 2:00 100%       99%         86%         93%         92%
//   T3 new cards a side   -       2.31 / 0.70 / 1.64      2.64 / 1.20 / 1.37      2.61 / 1.16 / 1.46      (garrison / gshield / barricade)
//   T5 first-timer v Mix 46.3%    44.8%       43.8%       43.2%       45.3%      (round3 on 4,800 matches: 45.3%)
//      v the Best bot 12.8%       14.0%       17.5%       16.2%       14.4%
//   T6 comeback       36% x       33%         33%         26%         34%
//   T7 top script     lockSkip 50.8  rareLock 51.7  rareLock 54.5 x (at the line)  neverWait 52.5  rareLock 58.3 (n 600)
//      (round3 and round3b: read on 2,400 matches a row, +/- 2.0; rareLock on round3 is at the line. At n 600 the tables print 55.7
//      and 56.2: noise. The hunt's best on 2,000 fresh seeds: rallyKeep 54.0 +/- 2.2 on round3, also at the line; 51.6 on round3b.)
//      (build step 1, 2026-11-26, round3 on 4,000 fresh seeds each: rareLock 56.8 +/- 1.5, rallyKeep 55.9 +/- 1.5: both OVER the line,
//      not at it; T7 on round3 is a clear miss, already counted in 9 of 11. Nothing changed: CHANGES, ROUND THREE, BUILD STEP 1.)
//   T8 raids 16+ lanes   5%       19%         8%          10%         10% x (10.4)
//   T9 winner's margin 39.7       50.6        39.8        37.8        46.4 x
//   T10 more rares win 50%        65%         66%         65%         66%        (the bots of round three play one rare, the Giant)
//   T11 never-Giant   51.7 (old Giant) 34.3   42.3        44.3        43.5 (n 1,600, 12 / 120 big Giant)
//   median length     67.6 s      54.1 s      77.6 s      73.3 s      67.7 s
//   raid depth median 3.8         1.4         0.6         1.5         0.6        lanes past the raid line
//      p75 / p90      7.5 / 11.8  11.5 / 26.7 4.0 / 13.1  6.3 / 15.9  5.1 / 16.4
//      8+ lanes       24%         31%         16%         21%         19%
//   gate HP a raid took: median 10.5  3.2     2.0         4.2         2.1
//      p90            39.5        56.0        31.0        35.1        38.2
//   matches with a raid that took half the gate 68%  92%  74%  74%  81%
//   raids 8+ deep pushed out under 30 HP 33%  28%  32%    37%         28%
//   raid length median 3.0 s      1.7 s       0.6 s       1.9 s       0.9 s
//   raids ended: out  85%         85%         92%         90%         90%        (the rest: the gate broke)
//      out, no card   25%         55%         58%         46%         56%
//   energy held avg / peak 2.2 / 5.4  2.7 / 6.9  2.7 / 7.1  2.7 / 7.0  2.7 / 6.9
//   paid re-rolls     0.89        3.18        6.60        6.07        5.94       a match, one side
//   locks a match     2.44        3.44        4.25        4.29        3.88       (round3: Barricade 1.30, Chargers 1.26, Tower upgrade 0.57)
//   Best bot v Mix    86.4%       85.5%       80.4%       82.1%       83.9%
//   deal swing (S3)   0.12        0.12        0.06        0.11        0.11
//   seats (side 0)    50%         51%         50%         49%         51%
//   Round3's cards a match, one side: brute 4.84 (every one big), chargers 0.00, rally 4.17, march 3.24, upgrade 0.00, overclock 2.65,
//   giant 0.71 (0.56 big), spark 0.00, garrison 2.66, gshield 1.19, barricade 1.36. Round3b's: brute 4.57, rally 3.84, march 3.18,
//   overclock 2.52, giant 0.66 (0.54 big), garrison 2.63, gshield 1.14, barricade 1.47, chargers / upgrade / spark 0.00.
//   Round3's raids by the raided side's guards when the raid began (sides end with 1 / 2 / 3 / 4 guards 3% / 8% / 12% / 77% of the
//   time): 1 guard: 0.70 raids a match, median 3.8 lanes, p90 23.7, gate broken 7%; 2: 1.82, 2.1 lanes, p90 19.9, 6%; 3: 2.16, 0.6
//   lanes, p90 14.5, 7%; 4: 6.47 (58% of all raids), 0.4 lanes, p90 8.7, 8%. Round3b's with four guards: 5.12 a match, 0.8 lanes,
//   p90 11.4, gate broken 11%.
//   Card reads, always / never (n 1,200 a row, +/- 2.8). round3: brute 49.3 / 39.0, chargers 31.2 / 51.3, rally 40.9 / 24.8, march
//   50.2 / 42.2, upgrade 44.0 / 50.7, overclock 51.4 / 17.4, giant 54.0 / 42.3, spark 44.7 / 51.4 (the bot never plays it), garrison
//   50.7 / 32.9 (ESSENTIAL: it was worth nothing on round two), gshield 49.3 / 46.8, barricade 52.8 / 51.1. round3b: brute 48.9 /
//   37.8, chargers 30.7 / 51.3, rally 39.6 / 28.9, march 52.0 / 38.8, upgrade 44.5 / 51.4, overclock 50.9 / 18.7, giant 50.8 / 44.3,
//   spark 41.7 / 50.9, garrison 49.8 / 29.3 (essential), gshield 49.2 / 48.6, barricade 48.8 / 47.3. No new card is must-take.
//   The waits and the Barricade, final (2,400 matches a row, +/- 2.0; a script's score against the Best bot). round3: never waiting
//   for a big Brute 50.5, for a big Giant 50.5, for anything 51.5, never playing small 52.3; never keeping a Barricade 53.6, always
//   keeping one 50.8; rareLock 54.5. round3b: 50.4, 51.2, 52.5, 50.5; 51.0, 49.6; rareLock 51.5.
//   Rival picker (the first-timer against each style, n 600). round3: reactor 45%, planner 55%, rareHunter 98%, coinFlip 53%, armyOnly
//   87%, buffsOnly 77%, firstCard 55%. round3b: 45, 54, 98, 51, 88, 77, 56.
//   ---- the five tabs of round one ----
//   Cards a match, one side (Best bot mirrors):
//   slots6     brute 4.70, chargers 0.37, rally 4.18, march 4.39, upgrade 1.42, overclock 2.11, giant 0.95, spark 0.86
//   base       brute 5.34, chargers 0.17, rally 4.60, march 4.82, upgrade 1.45, overclock 2.89, giant 0.98, spark 0.91
//   defence    brute 3.86, chargers 0.28, rally 3.31, march 3.38, upgrade 1.12, overclock 1.68, giant 0.69, spark 0.41,
//              garrison 1.70, gshield 0.88, barricade 1.20, trap 0.52
//   charge     brute 5.67, chargers 0.33, rally 4.96, march 4.67, upgrade 1.47, overclock 3.08, giant 1.07, spark 0.56
//   surge      brute 5.35, chargers 0.17, rally 4.59, march 4.79, upgrade 1.45, overclock 2.90, giant 0.99, spark 0.92
//   overcharge brute 4.03 (0.81 of them big), chargers 0.05, rally 3.43, march 3.41, upgrade 1.11, overclock 2.14, giant 0.75 (0.74
//              big), spark 0.47 (none big)
//   (the plan stage's, before Overclock first: base overclock 2.20, charge 2.61, surge 2.21, overcharge 1.51; overcharge brute 3.46
//   with 3.40 big, giant 0.52 all big)
//   Card reads, always / never (the Best bot that always or never takes the card, against the Best bot; n 1,200 a row, +/- 2.8):
//   slots6 (the tuned eight, never read before): brute 50.2 / 21.8, chargers 30.0 / 47.9, rally 39.8 / 13.2, march 49.4 / 8.3, upgrade
//     49.5 / 39.2, overclock 58.0 / 12.8 (MUST-TAKE, at the line), giant 48.6 / 48.0, spark 44.3 / 49.1. Brute, Rally, March and
//     Overclock carry the game (never-taking any of them loses 78 to 92%); Chargers and both rares are worth nothing to the Best bot
//     on the tuned costs (never-taking them costs 1 to 2 points). Build step 1's hunt found the same Overclock read on the sheet 7
//     tabs (always-Overclock 57 to 58% on Base, Surge and Overcharge, 53 on Charge, 50 on Defence), so the Best bot of the first four
//     now always takes it: there "always Overclock" is the Best bot itself (THE ANSWERS 2).
//   defence (the four new): garrison 49.1 / 48.8, gshield 44.8 / 49.7, barricade 42.0 / 51.0, trap 40.3 / 48.4. None is must-take and
//     none is dead by the rule, but none matters much either: never-taking any one of them costs 0 to 2 points at this n. On 1,000
//     more seeds (out-screen-defence-4.txt) never-trap read 46.4, never-gshield 48.6, never-garrison 47.4.
//   The Rival picker (the first-timer against each style, n 600): base reactor 49%, planner 66%, rareHunter 100%, coinFlip 50%,
//   armyOnly 88%, buffsOnly 78%, firstCard 51%; defence 45, 65, 100, 50, 88, 75, 54; charge 50, 53, 100, 51, 81, 69, 51; surge 49, 70,
//   100, 50, 88, 78, 51; overcharge 46, 56, 100, 50, 88, 78, 49 (same order). Mix: the T5 row. Best bot: the row under it.
//
// ===== THE ANSWERS (the five measuring questions) =====
//   2. BASE. The flat 1 by itself changes little: without the lock (out-screen-flatonly.txt) the Best bot pays 4.71 re-rolls a match
//      (4.53), matches run 71 s, 7.30 raids; it does gain on the first-timer (22.7% for him, from 27.4%) and on Mix (73.1%, from
//      69.2%). Fishing is not an exploit at 1: rareHunter 0.2% v Mix, rerollForever 0% (22 re-rolls a match), a Best bot that re-rolls
//      twice as often (10 a match) 3.7% against it, one that never pays 21%.
//      THE LOCK IS THE BIG CHANGE. Locking your last unwanted card gets you two new cards free (the auto deal looks only at unlocked
//      slots), so the lock doubles as a free partial re-roll: a Best bot that does it beats one that does not 69% (n 500), and 84% v
//      Mix (74%). With it in the Best bot (the plan stage's): 3.06 locks a match, all of them lock-skips (Chargers 1.64, Tower upgrade
//      0.46, Overclock 0.34, Rally 0.28, Giant 0.14, March 0.13, Spark 0.09: it parks the card it does not want), paid re-rolls fall to
//      1.25, and the first-timer, who never locks, drops to 14.3% against it. A first-timer who learns the lock-skip scores 50.0% v Mix
//      (46.3). Since build step 1 (Overclock first in the Best bot): 2.44 locks a match (Chargers 1.41), 0.89 paid re-rolls, 12.8%.
//      Locking a rare to keep it while re-rolling the rest (rareLock) scores 37% against the Best bot (44.2 since build step 1, the
//      script inheriting Overclock first too; the hunt's "keep the best card locked through every Re-roll" 36.8): keeping cards is not what the
//      lock is good for; skipping one is. The nearest fix, measured as a variant (slots.lockDeal 'empty': a locked card blocks the
//      free deal, so the other slots are refilled only by a paid Re-roll): there the lock costs the bot that uses it (40% against
//      one that never locks) and the Best bot leaves it alone.
//      OVERCLOCK FIRST (build step 1's hunt, tools/hunt/hunt.mjs; CHANGES has every candidate): the Best bot that plays Overclock as
//      soon as it can pay for it, and saves for it while it holds it, beat the plan stage's Best bot 58.0% on Base (n 2,400), 56.9 on
//      Surge (n 1,400), 57.1 on Overcharge (n 1,400) and 53.3 to 54.5 on Charge; 48 to 51 on Defence, whose fit already weighs it
//      x1.25. Overclock (10 s of double income for 3) pays back about 6.7 energy, so the sooner it runs the more it is worth. The fits
//      had kept sheet 6's penalty (b_overclock -2): the search scores a candidate against a pool of other bots and its previous self,
//      never head to head against an Overclock-first copy of itself, and it did not find this by itself. It is now in the Best bot
//      of Base, Charge, Surge and Overcharge (b_overclock 99; the re-fits kept it). With it the Best bot plays Overclock 2.9 times a
//      match on Base (2.2), Base's raids fall to 6.88 a match (7.28) and matches to 67.6 s (69.9), and Best bot v Mix rises to 86.4%
//      (82.7). Against the re-fitted Best bots no hunt candidate reads above 53.0 (n 400; the 53.0 is Charge's Rally kept for 6+ push,
//      53.0 again on 1,000 fresh seeds); no lock trick beyond the lock-skip was found on any tab.
//   6. ROUND TWO (system round2; every read against round2's Best bot unless said; +/- is the 95% interval).
//      GUARDS AT 2 / 4 / 6 / 8 (built as Baz said). At the raid line it IS a wall for an ordinary push: half of all raids get no
//      deeper than 1.4 lanes (Base 3.8), and against four guards half are turned back inside 0.5 lanes in 2.6 s. It is NOT a stall,
//      because the big versions go through it: matches END SOONER than on Base (median 54 s v 68 s; 99% over before 2:00), 31% of
//      raids reach 8 lanes and 19% reach 16 (Base 24% and 5%), and 16% of raids against four guards still break the gate. So a raid is
//      either stopped at the door or goes most of the way: the winner's margin is 50.6 of 75 (Base 39.7). The same guards WITHOUT
//      the big versions do stall: 9.85 raids a match at a median 0.4 lanes, median 73 s, 13% of matches at the 2:00 cap. Variants
//      (same bot, 1,000 mirrors each; raids a match / median depth / median length): as built 6.62 / 1.3 / 54 s; at most three guards
//      (2 / 4 / 6) 5.76 / 2.8 / 52 s; guards pushing 1.5 (1.5 / 3 / 4.5 / 6) 5.05 / 4.8 / 49 s; at most two 4.70 / 6.6 / 49 s; round
//      one's Defence guards (two at the start, push 1) 4.32 / 7.1 / 46 s. THE NEAREST VERSION THAT IS NOT A WALL: at most three
//      guards (a typical raid gets 2.8 lanes in; Base's guards give 3.8). GARRISON IS WORTH NOTHING TO THE BEST BOT: it plays 2.3 a
//      side, and never taking one scores 51.2 +/- 2.8 (49.9 on 1,500 other seeds); in round one's guards it was dead (never 57.1), and
//      with no big versions it is essential (never 42.5). The guards stop what would not have hurt much; what decides a match
//      (a big Giant, a big Brute behind a Rally) walks through 8.
//      BARRICADE at 2 s, a replay restarts it. COST: 1 (the lab's pick; it was 2). At 2 it is dead: never taking it scores 56.0, always
//      47.6, and every way of using it found loses 5 to 10 points against a bot that leaves it (held for a raid, held for the
//      offence, played at once). At 1: always 51.7 / never 52.6: neutral. ON OFFENCE (a Barricade played while raiding, as the line is
//      about to be pushed back): at 2 s it buys 2.7 gate shots, 6.2 HP of 75, a use (it holds the line 1.6 s of its 2); played 4+ lanes
//      inside, 3.0 shots, 8.0 HP. Round one's 4 s: 5.9 shots, 12.7 HP (deep: 6.0 shots, 15.6 HP). So 2 s halves the free hits; it is
//      still a real use, and no bot that saves the Barricade for it beats the Best bot (48 to 49). In the Best bot's own mirrors a side
//      plays 0.59 Barricades a match while raiding and lands 0.83 shots (1.7 HP) under one. "WORKS ONLY ON YOUR OWN HALF" (a
//      variant, cards.barricade.half, not shipped) costs nothing measurable: always 52.3 / never 53.1, the same matches otherwise
//      (6.82 raids, 56 s); at cost 2 it removed the only use that was not a loss.
//      THE GIANT, FIXED: push 7, hp 100, dps 3 (was 6 / 50 / 2.5; two Brutes are 6 / 90 / 3). Measured where nobody waits for the
//      big one (always / never, 1,000 matches a row, +/- 3.1): the old Giant 48.6 / 51.7 (worth nothing); 6 / 90 / 3 51.8 / 46.7; 7 / 90 / 3
//      52.2 / 44.5; 7 / 100 / 3 51.0 / 41.3 (KEPT); 7 / 110 / 3.5 50.7 / 39.1; 8 / 100 / 3 49.7 / 40.7; 8 / 110 / 3.5 51.1 / 37.1.
//      None is must-take (always under 58); from 7 / 110 up it is essential (never under 40).
//      THE BIG VERSIONS, each never worse than two normal plays on push. Each by itself (a bot that waits for that card only against
//      one that never waits, n 1,000, +/- 3.1): BIG BRUTE 6 / 70 / 3 (two Brutes: 6 / 90 / 3) 53.5: waiting pays a little; BIG GIANT
//      14 / 160 / 6 (two fixed Giants: 14 / 200 / 6) 58.6; BIG SPARK (8 x 50 at a full bar) 39.7: waiting for it loses, as before,
//      and nothing was found that makes it worth holding for (the Best bot plays 0.54 Sparks a side, none big); BIG CHARGERS (two
//      sprinters yanking 8 each) could not be read that way (the Best bot plays no Chargers at all: always-Chargers 31.5); kept for
//      their moment they lose (played only big and landing 2+ lanes inside: 42.0; 6+: 44.3). All together, the Best bot against
//      one that never waits: 60.1. Never playing small (alwaysBig) 51.3: the Best bot already plays every Brute big.
//      The sizes (read with the fit's own pick as the bot): big Brute hp 70 or 90 (whichever keeps the raid count closest to Base): 6 / 70: 6.62 raids a match (Base
//      6.88), 52 s, never waiting for it 47.4; 6 / 80: 6.44, 44.8; 6 / 90: 6.25, 50 s, 43.6. KEPT 6 / 70. Big Giant at push 14, dps
//      6 (never waiting for it / never-Giant / raids / median): hp 120: 53.4 (waiting does not pay) / 43.0 / 6.82 / 55 s; 140:
//      50.4 / 39.5 / 6.47 / 52 s; 160: 46.2 / 36.9 / 6.25 / 50 s (KEPT: the smallest at which waiting pays); 200: 42.2 / 34.0 /
//      6.05 / 49 s; 15 / 200 / 6.5: 41.6 / 32.6 / 5.90 / 48 s.
//      (build step 1, 2026-11-24: both grids re-read with the Best bot as kept, on 3,000 to 6,000 matches a read. The plan stage's
//      Giant rows above had the provisional big Brute 6 / 90 in force. 6 / 70 still keeps raids closest to Base: KEPT stands. But
//      waiting for a big Giant already pays at 14 / 140 (never waiting 45.6 +/- 1.3), so "the smallest at which waiting pays" is
//      14 / 140, not 14 / 160. Rules unchanged, Baz to decide: CHANGES, ROUND TWO, BUILD STEP 1.)
//      WHAT IT DOES TO THE DEAL: the Giant is a rare (weight 2) and with its big version it is the strongest card in the pool: never
//      taking it scores 34.3, and the side that plays more rares wins 65% of the mirrors (Base 50%). The first-timer's deal swing
//      is unchanged (0.12).
//   7. ROUND THREE (systems round3 and round3b; every read Best bot v Best bot unless said; +/- is the 95% interval).
//      WHERE THE SWING CAME FROM (re-read on round2): the four guards never hurt anything, so a unit that out-pushes them keeps
//      going for as long as it lives. A big Giant (14 push, 160 HP) leads four guards (8) by 6, the line's top speed, and lives about
//      20 s. Against a side that never takes a Giant 16% of raids still reach 16+ lanes (the big Brute); taking every big version away
//      leaves 9%, but then the winner's margin is 53.4 and 12% of matches reach the cap: the wall by itself makes matches lopsided,
//      because most raids bounce for 2 HP and only one side's raid ever lands.
//      NUMBERS ALONE (guards unchanged, the first thing tried): a milder Giant and big Giant with the raid-only Barricade bring deep
//      raids from 19% to 10 to 12% and the margin from 50.6 to 46 to 49. They reach both targets (10% / 44.9) only with Giant 6 / 80 / 3,
//      big Giant 12 / 100 / 5 and big Brute 6 / 55 / 2.5, which makes the Giant worse than two Brutes again and the big Brute flimsy:
//      both things Baz asked to have fixed in round two. As a variant of round3 (post.dps 0, everything else equal): 10.4% and 46.4,
//      two narrow misses, with fewer time-ups (8% against 14%).
//      GUARDS THAT HIT (post.dps; new): while your guards are out, each also deals damage to the biggest enemy unit at the line.
//      It is the cheapest lever on the margin (it lets the raided side kill what is leaning on its wall and push back, so both
//      sides land raids): on round2's rules 1 / 2 / 3 damage a guard gave margins 47.3 / 45.4 / 44.7; with the milder units 1 a
//      guard gives 8% deep raids and a 39.8 margin. More is a stall: 2 a guard on the 8-push wall sends 22 to 32% of matches to the
//      cap. KEPT: 1 a second a guard on round3 (the same as a grunt's hit); 2 on round3b, where the guards push less.
//      THE GIANT: 6 / 100 / 3 (round two: 7 / 100 / 3; two Brutes: 6 / 90 / 3; a big Brute, the same 4 energy: 6 / 70 / 3). Push 7
//      forces a big Giant of 14, and 14 against the wall is the round-two problem: with 7 / 100 and 14 / 140 never-Giant reads 36.3
//      and 13% of raids go deep. THE BIG GIANT: 12 / 130 / 5 (round two: 14 / 160 / 6). At 12 / 120 / 5 waiting for it loses (never
//      waiting 52.8 to 55.9); at 12 / 130 / 5 it is even (51.5, then 50.5 on 2,400) and never-Giant is 42.3; at 12 / 140 / 6 waiting
//      pays (49.0) but never-Giant falls to 39.3. So 130 is the one size at which waiting is about even AND the Giant is not
//      essential. THE BIG BRUTE stays 6 / 70 / 3: lowering it to 55 or 45 HP moved deep raids by a point.
//      THE BARRICADE, DEFENCE ONLY (cards.barricade.raid true, half true, 4 s, cost 1, a replay restarts it). LENGTH 4 s: on the
//      guards-that-hit rules, never taking it scores 55.3 at 2 s, 53.4 at 3 s and 50.9 at 4 s (the bot that plays it loses less
//      the longer it holds), and deep raids read 11% / 10% / 9%. COST 1: at 2 never taking it scores 57 (dead). With the wall it
//      cannot be used on offence at all (0.00 played while raiding; `half` also stops it holding once the line is past the
//      middle). DOES IT WORK AS THE RECOVERY TOOL? For the players who need one, yes: first-timer v Mix, 4,800 matches, as built
//      against the same Barricade playable at any time: raids 16+ lanes 8% against 10%, the gate HP a raid takes at p90 33.7
//      against 40.4, matches with a raid that took half the gate 75% against 81%. For the Best bot on the 8-push wall it is a wash:
//      always / never 52.8 / 51.1, and keeping it locked for the next raid costs a little (never keeping it 53.6 +/- 2.0), because
//      a locked slot is worth more than a card the wall mostly makes unnecessary. On the softer wall it is worth having (never
//      47.3) and keeping it is free (51.0 / 49.6).
//      AN UNPLAYABLE BARRICADE IN THE HAND (out-screen-round3-stuck.txt, out-screen-round3-firsttimer.txt). A side never holds two
//      (held cards are all different), so the question is one dimmed card. An unlocked one that is the only card left blocks the
//      free deal until it is locked or re-rolled or a raid comes. What each bot does with it: the Best bot and every script built on
//      it lock it (new cards come at once; dead for 0.1 s a match); Mix, the first-timer, reactor, planner and noLock never lock, so
//      they pay 1 to re-roll it away, but only once they hold 4 energy (they keep 3 back): 1.0 to 1.5 times a match, 3 to 5 s a
//      match in total, longest single wait 7.2 s; the one-rule styles and scripts (coinFlip, firstCard, armyOnly, buffsOnly,
//      takeAll, nobuff, cheap) re-roll it as soon as they can pay 1 (new rule for them: deadHand); the fishing scripts re-roll or
//      lock; neverPay, which never re-rolls, now locks it (it used to sit on it until the raid came: up to 16 s). No bot is stuck.
//      THE FIRST-TIMER'S COST: none that can be measured against Mix, who has the same problem: 45.3% as built, 45.0% with the
//      Barricade playable at any time, 44.1% with no Barricade in the pool (4,800 matches each, +/- 1.4). He pays 0.9 more
//      re-rolls a match (1.46 against 0.56). A first-timer who has learned to lock the dimmed card scores 49.6%.
//      THE SOFTER WALL (round3b: each guard pushes 1.5 and hits for 2; four guards 6, not 8). Against round3: fewer bounces (46% of
//      raids are pushed out with no card, 58% on round3; a typical raid gets 1.5 lanes in, not 0.6), fewer time-ups (7% against
//      14%), fewer raids (9.60 against 11.16), a slightly smaller margin (37.8), the Barricade worth holding; deep raids at the
//      line (10%, 11% in one read). It departs from the "up to 4 total, which would be 8" Baz asked for, which is why it is the
//      second tab and not the first. Other walls tried: at most three guards hitting for 2 (9 to 10% deep, margin 40, 7% at the cap:
//      close to round3b); guards pushing 1 and hitting for 3 (17% deep: too soft).
//      SPARK IS DEAD ON ROUND THREE, AND NO SMALL NUMBER FIXES IT: a Best bot that never takes it beats one that does 55.2% (round3)
//      and 55.0% (round3b), 3,200 matches each, so by the lab's own rule "never Spark" went into both bots. Tried: 40 or 50 damage
//      (never 53.2 / 52.3), cost 4 (51.2), 40 damage at cost 4 (49.8: no longer a loss, still not worth a slot). It is not the answer
//      to a big unit: 25 damage against 100 to 130 HP.
//
// ===== STILL FAILING, AND WHAT THE LAB SAYS ABOUT RULES SETTLED IN CHAT =====
//   - THE LOCK AS SETTLED IS A FREE RE-ROLL OF TWO SLOTS (answer 2). It was kept as settled and it is in the Best bot on every tab.
//     Its effect on the tabs: the Re-roll is nearly out of use (0.9 to 1.5 paid a match outside Defence), so the Surge tab has
//     almost nothing to act on and the flat-1 price question is moot for a player who has found the trick; the first-timer, who
//     never locks, scores 12.5 to 13.2% against the Best bot (27.4% on slots6). The measured alternative (lockDeal 'empty') makes
//     the lock a pure "keep this card through a Re-roll" at the cost of a slot, which the Best bot does not use.
//   - T6 misses on slots6, Base, Charge, Surge and Overcharge (35 to 41% against a 35% limit; Overcharge only just). Inherited from
//     the tuned Three slots; Overclock first in the Best bot (build step 1) pushed Charge's from 38 to 41% and Overcharge's from 33
//     to 35%.
//   - Overcharge misses T1 (raids -24% of Base since build step 1; -21% before) and, as built, gives a reason to hold 4 energy (a
//     big Brute, though the best play turned out to be not waiting for one) and sometimes 8 (a big Giant), never 10. The chat's hope
//     that a charged Spark would be the reason to fill the bar does not hold at double cost.
//   - Charge at +2 makes the Best bot bank but hardly rewards it; the size that rewards it (+3) makes the raid line a trampoline.
//     Since build step 1 Charge also misses T1 by a point (+16%), because Base's raids fell (7.28 -> 6.88), not because Charge's rose.
//   - Gate shield (+10 for 2, settled) is the weakest of the four new cards; the HP-scaled odds stop fishing for it completely.
//   - Garrison at 2 with ONE guard at the start (the chat's first picture) is a dead card and costs 20% of the raids; two guards at
//     the start is the lab's pick, which leaves two Garrisons a side, not three.
//   - Defence's matches are more lopsided (margin 51.5 of 75; sheet 6's C5 limit is 50) because deep raids meet weaker guards.
//   - The eight old cards on the tuned costs: Overclock sits on the must-take line (58.0% on slots6; on the sheet 7 tabs the hunt
//     found the same, and the Best bot of Base, Charge, Surge and Overcharge now plays it first), Chargers and both rares do nothing
//     for the Best bot. Not sheet 7's to fix; worth knowing before more cards are added on top. A player who learns "Overclock
//     first" gains 7 to 8 points against a bot that does not (3 to 4 on Charge, none on Defence).
//   - The Best bot is the house chooser with fitted weights; its fits moved little from sheet 6's numbers (20 to 24 random tries a
//     system) and the search found neither the lock-skip nor Overclock first by itself (both were put in by hand). Build step 1's
//     hand hunt (27 to 36 tricks a tab) found nothing else above 54%; against the re-fitted bots the best reads are 53.0 (Charge:
//     Rally kept locked until 6+ push) and 53.2 (Charge: bank5, in the core table). A person may still find more. Nobody has played
//     any of this by hand.
//   - Trap is hidden only against an opponent who does not watch energy: Trap is the only hidden card.
//   ROUND TWO (round2):
//   - No target is missed (7 of 7), but three things the targets do not catch:
//   - THE THREE DEFENCE CARDS ARE WORTH NOTHING TO THE BEST BOT. Garrison 49.3 / 51.2, Gate shield 47.7 / 51.8, Barricade 51.7 /
//     52.6 (always / never). The fit's own pick was a bot that plays no Gate shield and no Barricade at all; the Best bot kept is an
//     equal one that plays them (THE FIT, below), so the mirrors show a match in which they are used. A player will feel the guards
//     (most ordinary raids bounce) without their deciding the match.
//   - THE GIANT DECIDES TOO MUCH FOR A RARE: never taking it 34.3; more rares win 65%. The gentler sizes: Giant 7 / 90 / 3 (never
//     44.5 where nobody waits) and big Giant 14 / 140 / 6 (never 39.5, waiting for it neutral; build step 1, with the Best bot as
//     kept: never 35.3, and waiting for it pays, 45.6 +/- 1.3: CHANGES, ROUND TWO, BUILD STEP 1).
//   - RAIDS ARE ALL OR NOTHING: half stop within 1.4 lanes, a fifth go 16 lanes or more; the winner's margin is 50.6 of 75 (sheet
//     6's C5 limit: 50) and matches are 13 s shorter than Base's. Without the big versions the 2 / 4 / 6 / 8 guards stall the match.
//   - Dead or unused on round2: Chargers (0.00 a side; always 31.5), Tower upgrade (0.00; always 42.4), Spark (never 53.2), the big
//     Spark, the big Chargers. Tower upgrade was worth playing on Base (1.45 a side): matches are now too short for it.
//   - Barricade at Baz's 2 s is dead at round one's cost of 2; the lab moved it to 1. Its cost was the lab's pick in round one too.
//   - Nobody has played round2 by hand.
//   ROUND THREE (round3, round3b; Baz has played round2 by hand since the lines above were written; nobody has played these two):
//   - T1 MISSES ON BOTH, UPWARD: 11.16 raids a match on round3 (+62% of Base) and 9.60 on round3b (+40%). Not a stall in the old
//     sense (the target was written against too few raids): the line bounces on the raid line. On round3 half of all raids get no
//     deeper than 0.6 lanes and last 0.6 s. A player will see the guards run out and back a lot.
//   - TIME-UPS: 14% of round3's Best bot mirrors reach 2:00 (Base 0%, round two 1%), 7% of round3b's, 7% of Mix mirrors on round3.
//     T2 passes by a point on round3. Harder-hitting guards make it worse (2 a guard on the 8-push wall: 22 to 32%).
//   - MORE RARES WIN 66% / 65% (limit 67): the bots now play one rare, the Giant, so this reads "the side that plays more Giants
//     wins two matches in three". Never taking it is 42.3 / 44.3: no longer essential, still the card that decides most.
//   - WAITING FOR A BIG VERSION IS A COIN FLIP, NO MORE: never waiting for a big Brute 50.5, for a big Giant 50.5 (round3). The
//     big versions are what you get when you happen to be rich, not something worth sitting on energy for.
//   - THE BARRICADE IS A FIRST-TIMER'S CARD: it cuts deep raids for Mix and the first-timer and does nothing for the Best bot on
//     the 8-push wall, where keeping it locked costs about 3 points. rareLock (which drops the Barricade and locks Giants) reads
//     54.5 +/- 2.0 on round3, and the hunt's rallyKeep (Rally kept locked for 6+ push at the line) 54.0 +/- 2.2: both at the T7
//     line, neither put into the bot. Build step 1 (2026-11-26), 4,000 fresh seeds each: rareLock 56.8 +/- 1.5, rallyKeep 55.9 +/-
//     1.5: both OVER the line (CHANGES, ROUND THREE, BUILD STEP 1); still not in the bot, Baz to decide.
//   - GARRISON IS NOW ESSENTIAL (never 32.9 / 29.3; round two 51.2): guards that hit made it the strongest common. 77% of sides
//     end with four guards. Not must-take (always 50.7), but a player who skips it loses two matches in three.
//   - DEAD FOR THE BOTS: Spark (never played; see THE ANSWERS 7), Chargers (0.00 a side; always 31.2), Tower upgrade (0.00; always
//     44.0), the big Spark, the big Chargers. Gate shield is neutral (never 46.8 / 48.6).
//   - A DIMMED BARRICADE BLOCKS THE FREE DEAL when it is the only card left and is not locked: the first-timer bot meets that 1.4
//     times a match and waits up to 7 s for the energy to re-roll it. The page needs to say "lock it" at that moment.
//   - CONSEQUENCES A PLAYER WILL MEET: a Brute in the opening hand is still already big (4 energy at the start). A Barricade
//     cannot be played before the line is inside your zone, so it cannot stop the line reaching your raid line, only going deeper.
//     Played late in a raid it holds the line where it is: your gate is still under fire for those 4 s. Its 4 s also hold after
//     you have pushed the line out, as long as the line is on your half (it stops a quick re-entry). Guards hit only the single
//     biggest enemy unit at the line, so a lone Giant takes all of it and a crowd of grunts takes almost none.
//   - The fits did not move: 28 tries each found nothing better than round two's numbers on fresh seeds (0.737 against 0.736 on
//     round3, where the search's pick changed two knobs for nothing; none on round3b). The three tabs' bots differ only in never
//     playing Spark, so differences between round2, round3 and round3b are the rules, not the bots.
//
// ===== CHANGES (three entries of the lab header's CHANGES) =====
//   ROUND TWO, BUILD STEP 1 (2026-11-24, build step 1; the build run said "test it"). Baz changed none of the five decisions, so no rule
//   and no bot moved: RULES, SYSTEMS, ADAPT_SYS and SHIP are as the plan stage left them. The one job: re-read the big Brute and big
//   Giant size grids with the Best bot AS KEPT (ADAPT_SYS.round2: bar 4, b_gshield 4, b_barricade 4). The plan stage read them with the
//   fit's own pick (bar 6, b_gshield 0, b_barricade -4), and its Giant grid with the provisional big Brute 6 / 90 / 3 in force, not the
//   kept 6 / 70 (both set-ups reproduce out-screen-round2-big-1.txt exactly). Raw output: out-screen-round2-big-2.txt (levers.mjs, n
//   1,000: mirrors and never-Giant 2,000 matches, the waits 1,000) and out-screen-round2-big-2-seeds.txt (the same rows on more seed
//   blocks: mirrors seeds 1..6,000; the waits 1..1,000, 2,001..3,000 and 4,001..5,000, for big Giant 120 / 140 / 160 also 1,001..2,000,
//   3,001..4,000 and 5,001..6,000; Base's mirror on the same seeds; the method check). "Never waiting for it" = the Best bot with
//   w_<card> 0 against the Best bot; +/- = the 95% interval of the pooled read; (a to b) = the spread of its 1,000-match blocks (+/- 3.1
//   each, 2,000 for the mirrors); never-Giant is seeds 1..2,000 only (+/- 2.1).
//     BIG BRUTE (big Giant 14 / 160 / 6; raids a match / median length / never waiting for it / never-Giant): 6 / 70: 6.47 (6.36 to
//     6.60) / 54 s / 51.0 +/- 1.8 (49.4 to 53.6) / 33.7; 6 / 80: 6.27 (6.16 to 6.39) / 53 s / 45.4 +/- 1.8 (43.2 to 48.8) / 34.8;
//     6 / 90: 6.12 (6.01 to 6.23) / 53 s / 42.4 +/- 1.8 (41.1 to 44.2) / 36.0. Base on the same seeds: 6.81 (6.79 to 6.83), 67 s.
//     CONFIRMS 6 / 70 / 3: its raids stay closest to Base, and the order 6 / 70 > 6 / 80 > 6 / 90 holds in all three blocks. One reading
//     moves: against the kept bot, waiting for a 6 / 70 big Brute is neutral (never waiting 51.0; the plan stage's 47.4 was 500 matches
//     with the fit's pick); at 6 / 80 and 6 / 90 waiting pays.
//     BIG GIANT (big Brute 6 / 70 / 3; same columns): hp 120: 7.04 (6.95 to 7.14) / 59 s / 48.9 +/- 1.3 (47.7 to 51.1, n 6,000) / 38.2;
//     140: 6.70 (6.59 to 6.84) / 56 s / 45.6 +/- 1.3 (44.4 to 47.4, n 6,000) / 35.3; 160: 6.47 (6.36 to 6.60) / 54 s / 43.4 +/- 1.3
//     (41.8 to 45.5, n 6,000) / 33.7; 200: 6.19 (6.07 to 6.37) / 52 s / 40.3 +/- 1.8 (39.6 to 40.9) / 31.9.
//     CONTRADICTS the reason 14 / 160 / 6 was kept ("the smallest at which waiting pays"): with the kept bot, waiting already pays at
//     14 / 140 (never waiting 45.6 +/- 1.3, under 50 in all six blocks); 14 / 120 is at the edge (48.9 +/- 1.3, one block of six reads
//     51.1). By that rule the pick would be 14 / 140 / 6, which also keeps the raids nearer Base (6.70 against 6.81; 160: 6.47), runs
//     matches 2 s longer (56 s; 160: 54 s) and leaves the Giant a little less decisive (never-Giant 35.3 against 33.7; both still
//     essential). It is not the bot and not the big Brute: on the same 3,000 matches the plan stage's own set-up reads 46.2 +/- 1.8 at
//     140 and 43.2 at 160 (the kept bot with the 6 / 90 Brute 47.1 and 44.4; the fit's pick with 6 / 70 45.8 and 43.2; the kept bot
//     with 6 / 70 45.2 and 42.9), so the plan stage's 50.4 at 140 (seeds 1..500) was high by chance. NOT CHANGED: the size is Baz's
//     call, and SYSTEMS.round2 keeps 14 / 160 / 6 until he says otherwise. Measuring: about 6 minutes.
//   ROUND THREE (2026-11-24; out-screen-round3-*.txt; screens at n 400 to 800: mirrors 800 to 1,600 matches, +/- 3.5 to 2.4 on a share).
//     PROOF THAT NOTHING OLD MOVED: before the first edit, 882 seeded matches were hashed (every event including private ones, the
//     result, both gates, play counts, input counters, raids, the tick count) on slots6, base, defence, charge, surge, overcharge and
//     round2: seven bot pairs plus every script that runs on the system, seeds 1 to 6. The seven hashes are identical after every
//     edit of this round (re-run five times). --parity and --determinism pass.
//     New in the rules: cards.barricade.raid (false), post.dps (0), needOf(), the option field `needs`, whyNot's 'raid', the event
//     guardHit, side.guardAtk. New in the bots: a dimmed card is never a reason to save energy; the one-rule bots re-roll a dead
//     hand; fishAct does not sit on energy for a card that needs a raid; a bot that never re-rolls locks a dead hand; VALUE.barricade
//     in raid mode = the lanes it will save (0.6 x speed x seconds; 0 outside a raid or while the line is not moving your way).
//     Screen 1, round2's rules and bot, one change each (raids 16+ / margin / at the cap; round2 itself 19% / 50.6 / 1%): no big
//     versions 9% / 53.4 / 12%; Giant 6 / 90 with big 12 / 120 16% / 49.1 / 4%; Giant 6 / 80 with big 12 / 100 14% / 48.8 / 5%; the
//     same with big Brute 6 / 55 13% / 47.1 / 6%; guards hitting for 1 / 2 / 3: 17% / 47.3 / 4%, 15% / 45.4 / 5%, 14% / 44.7 / 8%;
//     at most three guards 24% / 50.4 / 0% (worse: fewer bounces, the same breakers); raid-only Barricade 2 / 3 / 4 s: 18 / 16 /
//     15%, margins 50.2 / 50.2 / 48.9; 4 s at cost 2: 16% / 50.7. REJECTED: any single change.
//     Screen 2, combinations: milder units + guards hitting for 2 + a 3 s Barricade on the 8-push wall: 5% / 34.8 but 32% at the
//     cap and 13.7 raids a match: REJECTED (a stall). The same without guard damage 10% / 44.9 / 10% (the numbers-only version, with
//     a Giant worse than two Brutes). With guards pushing 1.5: 9% / 38.6 / 10%. With at most three guards: 8% / 37.7 / 12%.
//     Screen 3 and 4 (Giant 6 / 100, big 12 / 120, big Brute 6 / 70): no guard damage 12% / 49.1 / 6%; 0.5 a guard 11% / 47.6 / 6%;
//     1 a guard 10% / 40.9 / 13% (KEPT); 1.5: 9% / 40.1 / 13%. Barricade 2 / 3 / 4 s with 1 a guard: 11 / 10 / 9%, never-Barricade
//     55.3 / 53.4 / 50.9 (KEPT 4 s); at cost 2: 57.6 (3 s), 57.1 (4 s): REJECTED. Big Giant 12 / 140: never-Giant 39.5; 12 / 160:
//     36.8; Giant 7 / 100 with big 14 / 140: 36.3; 7 / 90 with 14 / 120: 42.9 but 12% deep: REJECTED. Softer walls with 1.5 push:
//     hitting for 1 / 2 / 3: 15% / 42.5 / 2%, 12% / 40.0 / 6%, 10% / 35.9 / 9%; push 1 hitting for 3: 17%: KEPT 1.5 and 2 as round3b.
//     Screen 5, round3's rules and bot: big Giant 12 / 120 never-Giant 45.2, never waiting for it 55.9 (52.8 on 2,400); 12 / 130:
//     42.3 / 51.5 (KEPT); 12 / 140: 39.3 / 49.0; 13 / 130: 39.4 / 50.6. Barricade 3 s: 9% / 41.2 / 12% (4 s: 8% / 40.1 / 14%).
//     THE FITS: round3 from round two's numbers, 28 tries at 80 a row: the search's pick (bar 0, h_spark 6) read 0.737 on 300 fresh
//     seeds against 0.736 for the start: NOT ADOPTED (no better, and one bot across the three tabs is worth more). round3b: no try
//     beat the start. Then by hand, from a read: b_spark 6 -> -99 on both (never-Spark 55.2 / 55.0 on 3,200).
//     THE HUNT (tools/hunt/hunt.mjs, 50 candidates a tab at n 400): ten read 54 to 57 on round3 and ten on round3b; on 2,000 fresh
//     seeds none is above 54 (round3: rallyKeep 54.0 +/- 2.2, at the line and not put into the bot; fish_giant 52.5, barNoKeep 52.2,
//     giantKeep 51.5, rallyKeep4 50.9, always:giant 50.1, always:barricade 50.1, skipAll 49.6, barKeep 49.5, barFast 49.3;
//     round3b: rallyKeep 51.6, giantKeep 51.3, the rest 48.4 to 49.9). Never playing a
//     Garrison 35.5; stopping at two guards 38.8; at three 44.0; a Barricade kept only for 4+ lanes deep 50.2.
//   ROUND THREE, BUILD STEP 1 (2026-11-26, build step 1 of .plans\ltw-sheet-7-round-3.md; the build run said "test it"). Baz changed
//   none of the five decisions, so no rule and no bot moved: RULES, SYSTEMS, ADAPT_SYS and SHIP are as the plan stage left them. The
//   one job: confirm the two scripts that read at the T7 line on round3 on 4,000 fresh seeds each (seeds 10,001..14,000, used by no
//   earlier round3 read of either; the same seeds for both), each against the Best bot, a draw half a win, +/- the 95% interval:
//     node tools/hunt/hunt.mjs round3 4000 "rareLock,rallyKeep" --seed0 10000          (24.7 s; rareLock is the lab's script, as in
//                                                                                       the levers row vs:rareLock|adaptive)
//     rareLock   56.8 +/- 1.5 (55.3 to 58.3)   OVER the 54% line: the whole interval is above it.
//     rallyKeep  55.9 +/- 1.5 (54.4 to 57.4)   OVER the 54% line: the whole interval is above it.
//   Method check, the same command on the earlier seed blocks: rareLock on seeds 1..2,400 54.5 +/- 2.0, rallyKeep on 1,001..3,000
//   54.0 +/- 2.2, both exactly the plan stage's reads (7.7 s and 6.7 s). So the lab has not moved; the old reads were low by chance
//   (each fresh read is 1.4 to 1.8 standard errors of the difference above the old one), and the n 600 core tables' 55.7 / 56.2 for
//   rareLock were nearer the mark than the note "noise" under T7 says. Pooled over both blocks: rareLock 55.9 +/- 1.2 on 6,400
//   (54.7 to 57.2), rallyKeep 55.3 +/- 1.3 on 6,000 (54.0 to 56.5).
//   READING: on round3, T7 is a clear miss, not "at the line": two simple habits beat the Best bot 56 to 57% (rareLock: the Best bot
//   that locks any rare it holds and re-rolls only the other two, so it locks Giants and drops the Barricade; rallyKeep: Rally kept
//   locked and played only with 6+ push at the line).
//   Targets met stay 9 of 11 (T7 was already counted as a miss). NOTHING WAS CHANGED IN RESPONSE: neither script went into the Best
//   bot and no rule or number moved; that is Baz's call (round one's answer to such a find was to put the trick into the Best bot and
//   re-measure). round3b was not re-read (rareLock 51.5 on 2,400, rallyKeep 51.6 on 2,000). Measuring: about 40 s in all.
//   ROUND THREE, TWEAKS BY HAND (2026-11-26): NOT MEASURED (step 1 of .plans\ltw-sheet-7-round-3-tweaks.md; the run did not say "test
//   it", so nothing below was measured and no lab report, fit, screen or hunt ran). Baz played the round three page by hand on
//   2026-11-26 (he did not say which of the two new tabs) and said: "there's still moments where I can just dominate. And maybe it's
//   just because I need to test this in PvP."; "the tower shield, I think needs to be upped a little bit. It needs to be 15 or 20 in
//   my opinion. Because it's just sometimes it's just not that good to use." Then: "plus 20. Yeah, let's do that."; "The only card
//   that I ever really keep is the barricade or maybe the overcharge ... Which is fine."; "I was leaning towards round 3 as far as
//   numbers go." After hearing that round3's guards push harder but hit softer than round3b's: "then I want to try bringing their
//   hitting up to 2 as well. Yeah, let's try that."
//   TWO CHANGES, both Baz's numbers, to be tried by hand: (1) round3 post.dps 1 -> 2: each guard out hits for 2 a second and still
//   pushes 2, so four guards push 8 and deal 8 a second; (2) Gate shield +10 -> +20 on round3 and round3b only (gshield: { hp: 20 } in
//   each one's SYSTEMS cards; RULES.cards.gshield keeps hp 10, and merge is deep, so rarity, cost and byHp are unchanged). round3b
//   keeps push 1.5 and hit 2, so the two tabs now differ only in the guards' push. round2 keeps +10; base has no Gate shield. The
//   Best bot's fits (ADAPT_SYS, MIX_SYS) and every script are unchanged: they were fitted on the older numbers.
//   EVERY round3 AND round3b FIGURE IN THIS HEADER (WHERE ROUND THREE ENDS, THE ANSWERS 7, STILL FAILING, ROUND THREE and ROUND
//   THREE, BUILD STEP 1 above) WAS MEASURED WITH round3 AT post.dps 1 AND THE SHIELD AT +10; those rules are in commit f98f42c. They
//   stay as written. What the lab already knew: guards hitting for 2 on the 8-push wall was screened in round three's plan stage and
//   rejected as a stall, 22 to 32% of matches at the 2:00 cap (THE ANSWERS 7, GUARDS THAT HIT; Screen 2 above: 32% at the cap and
//   13.7 raids a match on that screen's rules); Gate shield +20 was screened only on round one's Defence tab: never-taking it 44.5 to
//   47.7 (worth taking), matches 73 s, 6% at the cap; +15 was neutral (51.0). At the cap the gate with more HP plus shield wins, so
//   both changes push toward longer matches decided by shields. Re-measuring them needs a run that says "test it".
//   ROUND FOUR (2026-11-30): THE BIG VERSIONS OFF (step 1 of .plans\ltw-slots-run-1-sound-no-big-pack-page.md)
//   The designer came back to tower slots after playing round three as tweaked on 2026-11-26, and said: "the double charge ups of the
//   brute and the king and stuff, I think they're too powerful. So we need to shut those off"; "Maybe we just get rid of it and see
//   what the balance does."; "If you get a lot of brute power-ups, and brute power-ups are very easy to get." He confirmed he means
//   the purple big versions (R.over, the old Overcharge tab) and that the Overclock card, which gives energy faster, stays: "I like
//   that one." Why purple wins: a Brute costs 2, its big version 4 and energy starts at 4, so nearly every Brute comes out big without
//   a choice; a big Brute is one card doing two cards' work.
//   TWO NEW SYSTEMS, in SYSTEMS and, since step 5 of the same plan (the same day), in SHIP: the page's two new tabs, shown first,
//   Round four opening by default (round3 and round3b stay exactly as they are, for comparison):
//     round4  "Round four" = round3 with over: null. Big off is the designer's ask and nothing else changes.
//     round4b "Lighter wall" = round4 with post { start 1, max 3, push 1.5, dps 2 } and cards.gshield.hp 10: the lab's pick, offered
//             because round4 stalls between strong bots. Its three numbers (three guards at most, each pushing 1.5, shield +10) are
//             the lab's, and they undo three of the designer's own (four guards, each pushing 2, shield +20), so it is a comparison,
//             not a replacement.
//   Bots: ADAPT_SYS.round4 and .round4b are round3's numbers copied; MIX_SYS gives both {}; the scripts are round3's minus the four
//   about big versions (alwaysBig, neverWait, noWaitBrute, noWaitGiant). THE BEST BOT WAS NOT RE-FITTED: it is round3's bot playing
//   rules it was not fitted on, it never plays Chargers, Tower upgrade or Spark, and a person may break a wall in ways it does not.
//   WHOSE FIGURES: the plan stage measured round3 with --mods, which are these two systems' rules exactly. Proof (step 1, a throwaway
//   script, not kept): create({ system: 'round4', seed }) and round3 with mods { R: { over: null } } have deep-equal R, and 20 seeds
//   x 4 bot pairs (adaptive mirror, human v mix, adaptive v mix, barKeeper v adaptive) gave identical events and results; the same for
//   round4b against '{"R":{"over":null,"post":{"max":3,"push":1.5},"cards":{"gshield":{"hp":10}}}}' (160 matches, no event with big).
//   Best bot v Best bot, 1,200 matches a row unless marked (2026-11-30):
//     rules                                                       reach the 2:00 cap   median   winner's margin   raids 16+ lanes
//     round3 as last measured (big on, guards hit 1, shield +10)          14%            78 s        39.8              8%
//     round3 as it is now (big on, guards hit 2, shield +20)              51%           120 s        35.0              6%
//     the same with big versions off (round4)                             80%           120 s        23.2              2%
//     big off, 3 guards at most, each pushing 1.5, shield +10 (round4b)   11%           79.7 s       40.2              7%
//   - The first row reproduces the old figures exactly, so the lab did not drift.
//   - The second row is new: the two numbers changed by hand on 2026-11-26 were never measured, and between strong equal players
//     they stall half the matches. The lab's warning from that day (CHANGES, ROUND THREE, TWEAKS BY HAND) was right.
//   - Big units were what broke a four-guard wall. Without them strong bots bounce off it: 17.3 raids a match, half of them 0.4
//     lanes deep, 96% of sides end with four guards.
//   - Against the default Rival it is much milder: a first-timer bot against Mix reaches the cap 19% of the time on round3 as it is
//     now and 25% with big off (median 87 s, wins 46.2%). Mix against Mix: 25% at the cap, median 85.8 s.
//   - Other fixes screened with big off (share of Best bot mirrors at the cap, 800 matches): guards push 1.5 only 59%; 3 guards only
//     60%; shield +10 only 56%; guards hit 1 only 69%; 2 guards only 24%; guards push 1 only 32%; 3 guards and shield +10 29%; 3
//     guards, shield +10, guards hit 1 18%; 2 guards and shield +10 3%; double damage from 0:45 alone 74%; a bigger Giant (push 7)
//     78%. The pick (3 guards, push 1.5, shield +10) is the one nearest to round three's measured pace.
//   - First-timer bot against each Rival style, big off: Army only 92%, Buffs only 77%, Planner 59%, Coin flip 53%, First card 52%,
//     Reactor 49%, Mix 46%, Best bot 18%. The game's five difficulty levels keep their order.
//   Raw output (beside the lab in tools\; listed in its RUN section): out-screen-round4-1.txt, -2.txt and -3.txt (the screens, tools/levers.mjs, no code edited), and
//   out-core-round4-plan.txt, out-picker-round4-plan.txt, out-core-round4b-plan.txt, out-picker-round4b-plan.txt (this lab's own
//   report on round3 with --mods). Not re-run on the new ids (step 1 did not say "test it"); `node tools/slots-sim.mjs --system
//   round4,round4b --part core --n 600` would confirm them. Nobody has played round4 or round4b by hand.
//   RALLY (2026-12-01): RALLY COUNTS THE GUARDS AND GETS SHORTER (step 1 of .plans\ltw-slots-rally-guards.md)
//   The designer played run 1's build (Round four, big versions off, with sound) and said: "One thing I think might be overpowered is
//   Rally. I think Rally might need to come down to 1.5 push. Instead of 2. times."; "maybe Rally should also count towards the guards
//   stuff too, because there's sometimes when Rally could be like a defensive play as well."; "Maybe 8 seconds is too long on it.
//   Maybe it needs to be shorter, like 6 seconds."; "Does we definitely need to give it to the guards, but then do we need to lower it
//   by 2 seconds, or do we need to lower the times by 0.5? You want to run some numbers maybe?"
//   Rally until now (cards.rally): cost 3, common, 8 s; your units at the line push double, the bonus at most +6; your units hit twice
//   as hard; a replay adds time. Guards were not doubled (sidePush worked the bonus out from the units' push only).
//   TWO NEW RULE FIELDS, both opt-in and off unless a system sets them, so every older system replays identically:
//     cards.rally.guards  true = the bonus is worked out from the units' push plus the guards' push (g x gp in sidePush).
//     cards.rally.mult    the push share under Rally (absent = 2); the bonus is (share - 1) x the push, still at most cap. Not used by
//                         any system; added so x1.5 is one number away.
//   THE PICK, version B, on round4 and round4b in place: cards.rally { guards: true, time: 6 }. x2 and the +6 cap stay; your units
//   still hit double, the guards' hits are not doubled. round3 and every older system keep Rally as it was (8 s, no guards).
//   Measured in the plan stage on a patched copy of this lab (the same two code lines as now here), the strong bot (adaptive) as both
//   sides. Columns: Best bot mirrors that reach the 2:00 cap; the winner's margin in those mirrors (of 75 HP); the Best bot that never
//   takes Rally against the Best bot (50 = the card does not matter, low = you cannot win without it); the "keep Rally locked until 6
//   push is at the line" trick (rallyKeep) against the Best bot (the lab's line is 54); the first-timer bot against Mix, the default
//   Rival, and that match's median length.
//   Round four (round4):
//     version                              at the cap   margin   never Rally   lock trick   first-timer v Mix   length
//     today (8 s, x2, no guards)               79%        23.4       37.1         59.4             45.9%           87 s
//     A: guards count                          87%        17.3       34.6         58.6             45.4%           93 s
//     B: guards count, 6 s                     89%        19.2       47.5         57.4             43.9%           96 s
//     C: guards count, x1.5                    91%        14.5       42.8         59.0             45.8%          102 s
//     D: guards count, 6 s, x1.5               93%        12.9       48.3         55.2             44.8%          105 s
//     E: 6 s, no guards                        84%        21.2       45.2         57.9             43.3%           91 s
//     F: x1.5, no guards                       84%        20.6       43.1         57.5             44.9%           94 s
//   Lighter wall (round4b):
//     version                              at the cap   margin   never Rally   lock trick   first-timer v Mix   length
//     today                                    11%        39.8       14.8         54.0             44.0%           66 s
//     A: guards count                          21%        40.3       12.0         55.1             43.8%           70 s
//     B: guards count, 6 s                     17%        38.3       25.4         53.4             43.5%           71 s
//     C: guards count, x1.5                    30%        39.3       20.5         54.5             43.5%           73 s
//     D: guards count, 6 s, x1.5               27%        37.9       32.2         52.2             42.6%           74 s
//     E: 6 s, no guards                        10%        37.2       26.7         55.4             43.1%           68 s
//     F: x1.5, no guards                       16%        40.6       24.8         55.5             42.8%           70 s
//   Raw output (beside the lab in tools\): out-screen-rally-round4-plan.txt and out-screen-rally-round4b-plan.txt (tools/levers.mjs,
//   1,000 seeds a row, both seats, so 2,000 matches a row: the cap share, the margin, never Rally and the first-timer rows) and
//   out-hunt-rally-plan.txt (tools/hunt/hunt.mjs, 2,000 matches a row, +/- 2.2: the lock trick).
//   - Rally was the card you could not do without: a Best bot that never takes it scores 37 on Round four and 15 on Lighter wall (on
//     round3, never taking the Giant scored 42 and never taking Garrison 33).
//   - The lock trick is stronger than it was on round3 (59.4 on Round four today against 56). No version brings it under the line on
//     Round four (D is closest, 55.2); on Lighter wall B and D do.
//   - Every change makes Round four stall more between strong bots (79% at the cap today, 84 to 93% after). Counting the guards is the
//     biggest single push that way: a raided side with four guards out gets the full +6 every time.
//   - Six seconds is what stops Rally being mandatory (never Rally 47.5 on Round four with B); x1.5 with the guards counted does less
//     for that (42.8) and stalls more, because on defence the bonus stays near the +6 cap.
//   - Against the default Rival a first-timer bot moves by at most 2.6 points in any version, and matches run 4 to 18 s longer.
//   WHY B: the designer said the guards part is definite. Of the versions that count the guards, B is the one that stops Rally being
//   mandatory on Round four (47.5), brings the lock trick under the line on Lighter wall (53.4) and adds the least stall on Lighter wall
//   (17%); six seconds was also the designer's own second idea. Rejected: C and D (x1.5, the designer's first idea): with the guards
//   counted the defensive Rally mostly stays at the cap, it does less to stop Rally being mandatory, and it stalls more (91 to 93% on
//   Round four, 27 to 30% on Lighter wall). E (6 s, no guards) stalls least, but the guards part is definite.
//   WHAT B COSTS: Round four between Best bots goes from 79% of matches at the 2:00 cap to 89%, and the winner's margin from 23 to 19.
//   Against the default Rival it is a 96 s match and a 44% first-timer score, close to before. Round four's stall is not fixed here;
//   the lab's answer to it is still the wall (Lighter wall: 17% at the cap with B).
//   THE BOTS WERE NOT RE-FITTED: ADAPT_SYS and MIX_SYS are unchanged. Only the one valuation line VALUE.rally learned the two new
//   fields (the same line the plan stage measured with); a fitted bot might use a defensive Rally better and stall more.
//   Nobody has played the new Rally by hand. The plan's figures are to be reproduced on round4 and round4b as they now stand (RUN).
//   QUICK MARCH (2026-12-01): QUICK MARCH LASTS 6 SECONDS ON ROUND FOUR AND LIGHTER WALL (step 1 of .plans\ltw-slots-march-6s-rally-face.md)
//   NOT MEASURED. The designer, playing the new Rally on Round four, asked: "Let's try also the speed up boost. To last for 6 seconds as
//   well. Would that be a big change?" "The speed up boost" is Quick march (cards.march: cost 3, common, 10 s; your army walks twice as
//   fast and your gate sends a grunt every second while it lasts). Overclock also lasts 10 s but speeds nothing up, so it is not the card.
//   THE CHANGE: round4 and round4b get cards.march { time: 6 }, one more field in the cards override that already carries
//   rally { guards: true, time: 6 }. No code line of the rules changed: timed(m, s, 'march', C.time, 'march'), the grunt stream, the
//   walk and the bots' VALUE.march valuation all read R.cards.march.time already. round3 and every older system keep 10 s and replay
//   identically. RULES.cards.march itself is not edited.
//   WHAT THE LAB KNEW BEFORE (all with a 10 s Quick march): the Best bot that always / never takes it scored 50.2 / 42.2 on round3
//   (52.0 / 38.8 on round3b); the bots played it 5.7 times a match in Round four mirrors. Nothing has read Quick march at 6 s. 10 to 6
//   is a 40% cut (Rally lost 25%), and it cuts the free grunts as well as the fast walking.
//   EVERY FIGURE PRINTED FOR round4 AND round4b ANYWHERE IN THIS HEADER, AND THE RAW FILES out-core-round4-rally.txt,
//   out-picker-round4-rally.txt, out-picker-round4b-rally.txt, out-screen-rally-*.txt AND out-hunt-rally-plan.txt, WERE READ WITH A
//   10 s QUICK MARCH. The bots were not re-fitted (VALUE.march reads the time from the rules). Nobody has played the change by hand.
//   For a later run that says "test it", the command that reads 6 against 8 and 10 (and the same with round4b):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix;never:march" "{\"six\":{},\"eight\":{\"R\":{\"cards\":{\"march\":{\"time\":8}}}},\"ten\":{\"R\":{\"cards\":{\"march\":{\"time\":10}}}}}"
//
//   GUARD (2026-12-04): THE GARRISON CARD COSTS 3 ON ROUND FOUR AND LIGHTER WALL, AND THE PAGE AND THE GAME CALL IT "GUARD" (step 1 of .plans\ltw-slots-guard-3-name-hints-off.md)
//   NOT MEASURED. WHAT CHANGED: on round4 and round4b the Garrison card (cards.garrison) costs 3, up from 2: one more field, garrison: { cost: 3 },
//   in the cards override that already carries rally { guards: true, time: 6 } and march { time: 6 }. The base card table is not edited (its
//   garrison stays at cost 2), so round3 and every older system replay identically. No code line of the rules changed. The page and the game
//   show the card as "Guard"; the id stays `garrison` everywhere in code, rules, events and this lab.
//   WHOSE NUMBER: the designer's, after playing Round four: "you fill up your garrisons pretty quick"; "Let's start with 3." A cost of 4 is a
//   maybe for later, not tried.
//   EVERY FIGURE PRINTED FOR round4 AND round4b ANYWHERE IN THIS HEADER, AND IN THE RAW out-* FILES (out-core-*, out-picker-*, out-screen-*,
//   out-hunt-*), WAS READ WITH THE GARRISON CARD AT 2. The bots were not re-fitted (ADAPT_SYS and MIX_SYS were fitted with the card at 2).
//   Nothing was launched to measure the change: no lab run, no hunt, no browser.
//
//   TIME UP (2026-12-04): A MATCH THAT REACHES THE TIME CAP IS DECIDED BY GATE HP ALONE ON ROUND FOUR AND LIGHTER WALL (step 1 of .plans\ltw-slots-timeup-hp-only-gauntlet-swap.md)
//   NOT MEASURED. WHAT CHANGED: one new rules field, capBy: 'total' in the base RULES (gate HP plus Gate shield decide a match that reaches the
//   time cap, as before) and capBy: 'hp' on round4 and round4b (gate HP alone). The time-cap winner line in step() reads it; every older system
//   keeps 'total' and replays identically. The Gate shield still takes gate fire before HP during the match; it only stops counting at the cap.
//   Equal HP at the cap is a draw (the same 1e-6 test as before).
//   WHY: Baz won a Gauntlet time-up at "Your gate 3 HP, theirs 4 HP" on his three Gate shields. His words: "the shield shouldn't be placeholder
//   HP. It should still be based off the HP of the tower that was left, not the HP plus shield."
//   EVERY FIGURE PRINTED FOR round4 AND round4b ANYWHERE IN THIS HEADER, ON THE PAGE AND IN THE RAW out-* FILES WAS READ WITH THE SHIELD
//   COUNTING AT THE CAP. The bots were not re-fitted and still value the Gate shield as before (they may over-buy it late). Nothing was
//   launched to measure the change: no lab run, no hunt, no browser.
//
//   BARRICADE (2026-12-08): A WALL AT THE ZONE'S EDGE (step 1 of .plans\ltw-board-flags-barricade.md)
//   NOT MEASURED at build; raw files tools\out-screen-barricade-*.txt (written by the measuring run that follows the build, if any).
//   WHAT CHANGED: one new opt-in rules field, cards.barricade.shove { speed, inset } (null in RULES, so round3 and every older system replay
//   identically: 1,110 seeded matches across slots6, base, defence, charge, surge, overcharge, round2, round3 and round3b gave identical
//   events against the lab as committed before the change). round4 and round4b set barricade: { cost: 2, time: 4, reset: true, raid: false,
//   half: false, shove: { speed: 100, inset: 1 } }. With shove set, side s's wall is the lane T = zones[0] + inset (side 0, 44) or
//   zones[1] - inset (side 1, 56), so the line on T is in neutral (zoneOf):
//   - the card is playable any time for its cost: needOf gives no 'raid' (also if raid were set), no option carries needs, whyNot never
//     says 'raid', and the lab's dead-hand counter stays at 0;
//   - while it stands, each tick: if the line is short of T (on s's side of it) it slides toward T by at most speed x dt lanes (10 a tick)
//     and never past T by that move, and nothing moves it toward s's gate (push, the end of a pin, a yank): the slide replaces the line's
//     own move on that tick; at or past T it moves as usual, but never ends the move short of T;
//   - in the yank pass a yank toward s's gate is cut to what the wall allows (from the start of the pass: the line where it is during the
//     slide, T once there); the cut falls on the other side's yanks of that tick, the later arrivals first; a yank cut to 0 carries
//     blocked: true with amount 0 as before (the charger is spent, its side's pin still starts); a yank cut part way carries its real
//     amount (to 2 decimals) and the yank event's `line` is the line after the wall. s's own yanks are not cut by s's wall.
//   - the old rule (no move toward s's gate anywhere, `half`) is not used. A replay restarts the 4 s (reset). Both walls can stand at once
//     (44 and 56 never cross). From the deepest line (lane 2 or 98) the slide reaches T in 0.5 s (5 ticks), a shallow raid sooner.
//   - zone events, the raid log, guards going home and gate fire follow the line as before. No new event type, no new public field, no
//     new export (the 44 names). The `buff` event on play is unchanged.
//   THE BOTS: not re-fitted (ADAPT_SYS and MIX_SYS unchanged). VALUE.barricade values a wall as the raid branch does (C.raid || C.shove),
//   and makeBot's think hands every bot a copy of its view in which a held Barricade outside a raid on it reads as on a raid-only system
//   (playable false, needs 'raid'; botView), so the chooser, the lock-keeping (h_barricade, lockBar, barKeeper, barDrop), the dead-hand
//   Re-roll and the scripts keep round three's habit: play it only while raided. A bot decides on a view `reaction` ms old, so some of its
//   Barricades land just after a raid has ended (where round three would refuse them, here they play): 20 of 157 in a 56-match scratch
//   check at build.
//   WHOSE NUMBERS: cost 2, 4 s, playable any time and the slide back to the zone's edge are the designer's ("I want barricade to push the
//   lane back up to where the line is just inside the neutral one, so all attacking stops"; "barricade can be played without being raided
//   now, and should cost more ... 2 we'd start with"; "Default 4 seconds"; "Maybe a slide as the barricade fades in"); speed 100 (fixed, so
//   nothing new is stored) and inset 1 and the bots' rule are Claude's.
//   EVERY FIGURE PRINTED FOR round4 AND round4b ANYWHERE IN THIS HEADER, ON THE PAGE AND IN THE OLDER RAW out-* FILES WAS READ WITH THE
//   RAID-ONLY, OWN-HALF BARRICADE AT COST 1. For a run that says "test it" (and the same with round4b):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix;never:barricade" "{\"new\":{},\"cost3\":{\"R\":{\"cards\":{\"barricade\":{\"cost\":3}}}},\"old\":{\"R\":{\"cards\":{\"barricade\":{\"cost\":1,\"raid\":true,\"half\":true,\"shove\":null}}}}}"
//   ("old" puts the Barricade back as it was on top of today's round4: proven at build to replay the committed round4 and round4b
//   identically, 264 matches; mods.R merges into the system's rules and a null replaces the wall).
//
//   NO TIME LIMIT (2026-12-08): A FAR SAFETY STOP AND GATE DAMAGE THAT KEEPS CLIMBING (step 1 of .plans\ltw-no-limit-hp-bars.md)
//   NOT MEASURED at build: nothing was run to measure it (no levers screen, no core table, no hunt). Every figure printed for round4 and
//   round4b anywhere in this header, on the page and in the raw out-* files was read with the 2:00 time cap and gate fire x2 from 1:00.
//   WHY (Baz, 2026-12-08): he does not want a time limit; two strong bots reached the 2:00 cap in about 88 of 100 Round four matches.
//   WHAT CHANGED: round4 and round4b only, five opt-in rules fields, all absent on every other system (whose rules, events and bots are
//   unchanged: see the proof below):
//   - timeCap 600: the cap is now a far safety stop at 10:00 (damage lands only in a raid, so two sides that never raid would otherwise
//     play for ever, and the lab's loops and an online room need a certain end). The ending code is unchanged: a gate at 0 ends the match;
//     at the cap capBy 'hp' decides and timeUp fires, as before.
//   - open true: the cap is a safety stop, not part of the game. No rule reads it; the page's words do.
//   - late { at: 60, mult: 2, every: 60, add: 1 }: gate fire is x2 from 1:00 and goes up by `add` every `every` s after that: x3 at 2:00,
//     x4 at 3:00 and so on (x11 at 10:00, if a match ever got there). lateMult(m) (a new export, the 45th name) is that multiplier now:
//     1 before late.at, then late.mult + (late.add ?? 0) x floor((m.t - late.at) / late.every + 1e-9) while late.every > 0, else
//     late.mult. It is a pure function of m.t and m.R: no field was added to the match state. Gate fire (fireRate and the shot in step)
//     multiplies by it through the internal lateNow(m), which on a system without late.every is exactly the old `m.late ? late.mult : 1`.
//     m.late stays a boolean, set at 1:00 as before.
//   - doubleDamage { mult } fires at 1:00 with mult late.mult (2) on every system, as before, and on round4 and round4b again at every
//     step with the new multiplier (2:00 mult 3, 3:00 mult 4, ...). A step is found with no stored state: the multiplier at this tick
//     against the one at the tick before (m.t - dt, rounded to 4 decimals like m.t). No event name is new.
//   - botSpan 120, botLeast 30: the bots keep planning on a two-minute horizon so their card values do not shift. Their look's `left` is
//     max(botLeast ?? 0, (botSpan ?? timeCap) - t) (without botSpan and botLeast it is the view's timeLeft, exactly as before), and every
//     left / timeCap in VALUE (garrison, trap, upgrade) divides by (botSpan ?? timeCap). So past 1:30 a bot plays as if 30 s remain. Not
//     re-fitted (ADAPT_SYS and MIX_SYS unchanged).
//   publicView is unchanged: timeLeft is still timeCap - t (10:00 - t on the two tabs). The rule strings of round4 (and so round4b's
//   "Round four, but ...") say there is no time limit and gate damage doubles at 1:00 and goes up by one more each minute.
//   WHOSE NUMBERS: no time limit is Baz's; 10:00, the climb of +1 a minute, the two-minute bot horizon and its 30 s floor are the plan's.
//   PROOF AT BUILD (scratch scripts, not kept): slots6, base, defence, charge, surge, overcharge, round2, round3 and round3b, 270 seeded
//   matches (five bot pairs, nothing v nothing among them, six seeds each; 359,606 events, 60 of the matches at the cap), replay with
//   identical events and final state against this file as committed (commit 8468f36) and, rules included, as found before the change
//   (with yesterday's uncommitted Barricade); a deliberately broken copy (the climb leaking onto every system) differed in all 60 capped
//   matches. round4 and round4b with the "old" variant below replay the file as found (no mods) identically, 60 matches, 98,785
//   events. `--parity` and `--determinism` pass. For a run that says "test it" (and the same with round4b):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix" "{\"new\":{},\"old\":{\"R\":{\"timeCap\":120,\"late\":{\"every\":null,\"add\":null},\"botSpan\":null,\"botLeast\":null,\"open\":null}},\"noclimb\":{\"R\":{\"late\":{\"every\":null,\"add\":null}}}}"
//   ("old" is the 2:00 cap, x2 only and the bots on the old horizon: proven at build to replay today's round4 and round4b before this
//   change identically; "noclimb" is the 10:00 stop with x2 only and the new bot horizon). levers.mjs prints the median length as
//   `med` and the share of matches that ended by a broken gate as `early`; 100% minus `early` is the share that reached the stop.
//
//   GUARDS STOP AT THE MIDDLE (2026-12-08): GUARDS WORK ON YOUR OWN HALF ONLY (step 1 of .plans\ltw-guards-halfway.md)
//   NOT MEASURED at build: nothing was run to measure it (no levers screen, no core table, no hunt). Every figure printed for round4 and
//   round4b anywhere in this header, on the page and in the raw out-* files was read with guards that push and hit wherever the line is.
//   WHY (Baz, 2026-12-08): "the guards basically, it feels like, push the line all the way to the other side sometimes. And I feel like
//   the guards should only push it back to neutral"; agreed in chat: "they'll stop at halfway through". Four guards pushing 2 drive the
//   line at moveMax 6 lanes a second, 12 lanes in the 2 s linger, and the neutral strip is 14 lanes wide.
//   WHAT CHANGED: one opt-in rules field, post.half (absent in RULES; true on round4 and round4b only; read by truthiness, so a variant
//   {"R":{"post":{"half":null}}} plays the old rule), and only with line.guardMode 'post':
//   - state and events are worked out exactly as before: guardOut, guardHomeAt, m.guards[side] (the whole garrison while out), the
//     `guards` event, publicView guards / guardOut / guardHome. No state field, event name, event field or export is new (45 names).
//   - side i's guards WORK on a tick when they are out and the line, as it stands when the push is worked out (after the yank pass), is
//     not past the middle on the far side: fromGate(i, line) <= lane / 2 + 1e-9 (at exactly the middle they work). Only working guards
//     go into sidePush (so m.push and Rally's guard share follow) and into the guards' hits (guardHit and its damage; its `guards` is
//     the working count, which equals m.guards whenever it fires).
//   - the line: after the move is worked out from the pushes and the pin rule, for each side i whose guards worked and whose way the
//     move goes (mv x dir(i) > 0), noG = the move with i's guards left out of i's push (same moveK, same moveMax clamp): from short of
//     the middle a move that would end past it ends at exactly lane / 2; from the middle the line moves by noG when noG still goes i's
//     way, else it stays at the middle. Then the Barricade and its walls act on that result and the 6-decimal rounding as before. So a
//     lead that leans on the guards holds the line at exactly 50 with m.push, m.guards and the events steady until the guards walk
//     home (post.linger after the line left the zone, as before), and a side that also leads on units alone passes the middle at the
//     units' speed. Chargers' yanks and the Barricade's shove are not limited by it; both sides can be out at once (a yank or a shove
//     can cross the strip inside 2 s) and the rule holds per side.
//   THE BOTS: not changed, not re-fitted (ADAPT_SYS and MIX_SYS unchanged). VALUE.rally counts L.my.guards x post.push toward the bonus
//   wherever the line is, so past the middle a bot over-values Rally by the guards' share; VALUE.garrison values a guard by post.push
//   and time left, with no idea of the middle. Both left as they are (the plan's R7). The Trap's own push sums (not in these pools)
//   still count every guard out.
//   WHOSE NUMBERS: the stop at the middle is Baz's; holding exactly at lane / 2 and the noG rule from the middle are the plan's.
//   PROOF AT BUILD (scratch scripts, not kept): slots6, base, defence, charge, surge, overcharge, round2, round3 and round3b, 270 seeded
//   matches (human v mix, adaptive v adaptive, mix v rareHunter, nothing v nothing, planner v coinFlip; seeds 1 to 6; 353,736 events, 61
//   of them not ended by a gate) replay with identical whole match state, rules included, against this file as found before the change
//   (with the uncommitted Barricade and NO TIME LIMIT); a deliberately broken copy (post.half ignored, so every post system stops at the
//   middle) differed in 80 of them (20 of the 30 on each of defence, round2, round3 and round3b). round4 and round4b with the
//   variant above replay the file as found identically, 60 matches, 186,048 events (the merge loads post.half as null); with today's
//   rule 40 of those 60 differ. Hand-driven (state edits each tick: every post filled, the line started half a lane inside side 0's
//   zone, only stand-ins at the line): on round4 four guards (8) against push 1 reach exactly 50 at 1.3 s (from 49.7, the move clamped)
//   and hold there 9 ticks with m.push [8, 1], m.guards [4, 0] and no guards event until they walk home at 2.2 s (2.1 s after the line
//   left the zone), then the line moves back; on round4b three guards (4.5) against nothing hold 6 ticks the same way. With a side-0
//   stand-in pushing 3 against 1, the line reaches exactly 50 at 1.3 s and then moves 0.2 a tick (the units' lead of 2), m.push 11 on
//   the tick at the middle and 3 after. 18 of 18 round4 / round4b whole matches identical on a second run; `--parity` and
//   `--determinism` pass. For a run that says "test it" (and the same with round4b):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix" "{\"new\":{},\"old\":{\"R\":{\"post\":{\"half\":null}}}}"
//   ("old" is the guards working wherever the line is: proven at build to replay today's round4 and round4b before this change).
//
//   THE GATE STOP (2026-12-09): A SIDE'S TOWERS STOP IN FRONT OF THEIR OWN GATE, AND THE LINE STOPS WITH THEM (step 1 of .plans\ltw-gate-stop-board-cleanups.md)
//   HISTORY: THIS BLOCK IS THE STOP AS FIRST BUILT, AT 15 LANES AND THE LINE AT 27 / 73. THE SAME DAY IT MOVED TO 10 AND 22 / 78: THE
//   NEXT BLOCK, THE GATE STOP AT 10, IS THE RULE IN FORCE. Every 15, 27, 73, 85, 16 and 5.2 below is the stop at 15, kept as it was
//   measured or proven then.
//   NOT MEASURED at build: nothing was run to measure it (no levers screen, no core table, no hunt). Every figure printed for round4 and
//   round4b anywhere in this header, on the page and in the raw out-* files was read with the line free to run from 2 to 98 and the
//   towers stopped only at lanes 1 and 99.
//   WHY (Baz, 2026-12-08, playing the board): "their turrets stopping right at their gate, which is about where the guards are ... And
//   that's the maximum you can push the line"; "I want it to be like a margin from the gate." He chose a rule over a look-only stop:
//   "if you push it to the tower that far, that tower is dying like instantly."
//   WHAT CHANGED: one opt-in rules field and data on round4 and round4b only; every other system replays identically (proof below):
//   - tower.stop (lanes; absent in RULES; read as `stop || 1`, so absent, null or 0 means 1, the old rule): the nearest a side's War
//     Tower stands to its own gate. Both places that place a tower clamp to [stop, lane - stop] where they clamped to [1, lane - 1]: its
//     first place when a side is made (mkSide) and the follow step in step's War Towers loop. Symmetric, so the online mirror's rule
//     "positions reverse" still holds.
//   - round4 and round4b: tower { stop: 15 } and line { min: 27, max: 73 } (min = stop + tower.follow 12; max = lane - min). The line
//     already clamps to line.min / line.max in its three places (the two yank paths and its move), so no line code changed. So pushed
//     all the way, the line stands at 73 (27 the other way) and the raided side's tower at 85 (15), 12 behind it as always.
//   - not changed: depthOf and maxDepth 35, the gate fire numbers, zones, units, guards, the Barricade (its slide from the deepest line
//     now starts at 27 or 73 and reaches the wall in 0.2 s), Chargers (a yank is cut at the limit as before), the bots (not re-fitted:
//     ADAPT_SYS and MIX_SYS unchanged; nothing in their valuation reads the line's limits). No new event, state field, event field or
//     export (45 names).
//   WHAT IT COSTS: gate fire is (gateDps 2 + perDepth 0.2 x depth) HP a second, depth counted from the raid line (57 for side 0's tower).
//   The deepest depth was 35 (9.0 HP a second); with the line stopping at 73 it is 16 (5.2 HP a second), about 42% lower at the very
//   deepest, before the late multiplier (a shot of 0.5 s: 2.6 HP at x1, 5.2 at x2, 7.8 at x3). In the last measuring only 1% of raids
//   between strong bots and 4% against the default Rival reached 16 lanes, so the bots may barely move; a person who pushes deep will
//   feel it.
//   WHOSE NUMBERS: the stop in front of the gate is Baz's; 15 lanes (the picture on the board: a level-0 Rival tower's head 7 px clear of
//   its gate, about where the guards stand) and the line's 27 / 73 are the plan's.
//   PROOF AT BUILD (scratch scripts, not kept): slots6, base, defence, charge, surge, overcharge, round2, round3 and round3b, 270 seeded
//   matches (human v mix, adaptive v adaptive, mix v rareHunter, nothing v nothing, planner v coinFlip; seeds 1 to 6; 353,736 events, 61
//   of them not ended by a gate, 139 with a raid deeper than 16 lanes) replay with identical whole match state, rules included, against
//   this file as found before the change (commit 0d96b92). Two deliberately broken copies were caught: the stop defaulting to 15 on every
//   system differed in 136 of the 270, and RULES.line at 27 / 73 in 139. round4 and round4b with mods
//   {"R":{"tower":{"stop":null},"line":{"min":2,"max":98}}} replay the file as found (no mods) identically, 60 matches, 195,466 events
//   (state and rules alike, once the loaded stop: null is set aside); with today's rule 33 of those 60 differ. Hand-driven (gates of
//   1,000,000 HP, each tick a 30-push stand-in for one side and nothing else on the field) on both tabs: side 0's push takes the line to
//   exactly 73 at 3.9 s and it never leaves it in 130 s; side 1's tower reaches exactly 85 at 3.9 s and never passes it; side 0's tower
//   stands at 61; every gate shot at the stop has depth 16 and 0.5 x (2 + 0.2 x 16) x lateMult (2.6, 5.2, 7.8 at x1, x2, x3; 252 shots);
//   the mirror run gives the line 27 and side 0's tower 15. With the stop off the same run reaches 98 and 99, depth 35. In 60 round4 /
//   round4b bot matches (116,435 ticks) the line stayed in 27 to 73 (1,526 ticks at a limit) and both towers in 15 to 85; 30 whole
//   matches identical on a second run; `--parity` and `--determinism` pass. For a run that says "test it" (and the same with round4b):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix" "{\"new\":{},\"old\":{\"R\":{\"tower\":{\"stop\":null},\"line\":{\"min\":2,\"max\":98}}}}"
//   ("old" is the line from 2 to 98 and the towers stopped at 1 and 99: proven at build to replay today's round4 and round4b before
//   this change).
//
//   THE GATE STOP AT 10 (2026-12-09): THE STOP MOVES CLOSER TO THE GATE (step 1 of .plans\ltw-board-round-2.md)
//   NOT MEASURED at build: nothing was run to measure it (no levers screen, no core table, no hunt). Every figure printed for round4 and
//   round4b anywhere in this header, on the page and in the raw out-* files was read with the line free to run from 2 to 98 (the older
//   figures) or with the stop at 15 and the line from 27 to 73 (the two raw files out-screen-gatestop-round4.txt and
//   out-screen-gatestop-round4b.txt, the block above).
//   WHY (Baz, 2026-12-09, playing the board): "it can go a little closer to the gate than it currently is." At stop 15 the Rival's tower
//   circles sat 16.7 px below their guard-post plates; at 10 they are on the guards' row to within about 1 px (the plan's reading at
//   lane 90).
//   WHAT CHANGED: three numbers, data only, on round4 and round4b; no rules code line changed and every other system replays identically
//   (proof below):
//   - tower.stop 15 becomes 10 (a side's towers stop 10 lanes from their own gate: side 0's tower x >= 10, side 1's x <= 90).
//   - line.min 27 becomes 22 and line.max 73 becomes 78 (min = stop + tower.follow 12 = 22; max = lane - min = 78). Pushed all the way
//     the line stands at 78 (22 the other way) and the raided side's tower at 90 (10), 12 behind it as always.
//   - the two rule strings say 10 lanes.
//   WHAT IT COSTS: gate fire is (gateDps 2 + perDepth 0.2 x depth) HP a second, depth counted from the raid line (57 for side 0's tower).
//   With the line stopping at 78 the deepest depth is 21: 6.2 HP a second (5.2 at stop 15, 9.0 before the gate stop, depth 35), before
//   the late multiplier (a shot of 0.5 s: 3.1 HP at x1, 6.2 at x2, 9.3 at x3). About 19% above stop 15's deepest fire and 31% below the
//   old one. Not re-measured: how often a raid gets that deep, or what the bots do with it (they were not re-fitted).
//   WHOSE NUMBERS: the closer stop is Baz's; 10 lanes and the line's 22 / 78 are the plan's (the stop 10 is where the board puts a
//   tower's circle on the guards' circles).
//   PROOF AT BUILD: (scratch scripts, not kept) slots6, base, defence, charge, surge, overcharge, round2, round3 and round3b, 270
//   seeded matches (human v mix, adaptive v adaptive, mix v rareHunter, nothing v nothing, planner v coinFlip; seeds 1 to 6; 353,736
//   events) replay with identical whole match state, rules included, against this file as found before the change (the stop at 15).
//   round4 with mods {"R":{"tower":{"stop":15},"line":{"min":27,"max":73}}} replays the file as found (no mods) identically, 30
//   matches, 107,067 events (state and rules alike, once the loaded mods are set aside), and round4b the same, 30 matches, 88,477
//   events: so the three numbers are the whole change (with the new numbers all 60 of those matches differ). Hand-driven (gates of
//   1,000,000 HP, each tick a 30-push stand-in for one side and nothing else on the field, 130 s) on both tabs: side 0's push takes
//   the line to exactly 78 at 4.7 s and it never leaves it; side 1's tower reaches exactly 90 at 4.7 s and never passes it; side 0's
//   tower stands at 66; every gate shot at the stop has depth 21 and 0.5 x (2 + 0.2 x 21) x lateMult (3.1, 6.2, 9.3 at x1, x2, x3; 251
//   of the 258 shots); the mirror run gives the line 22, side 0's tower 10 and side 1's tower 34. The same hand-driven run on the
//   page's port (round4) gives the same line, towers and 251 shots at depth 21. Determinism: all eleven systems, 110 seeded matches
//   played twice, identical events and state; `--parity` and `--determinism` pass.
//   For a run that says "test it" (raw files, if the measuring follows: tools\out-screen-gatestop10-round4.txt and
//   out-screen-gatestop10-round4b.txt; and the same with round4b):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix" "{\"new\":{},\"stop15\":{\"R\":{\"tower\":{\"stop\":15},\"line\":{\"min\":27,\"max\":73}}},\"old\":{\"R\":{\"tower\":{\"stop\":null},\"line\":{\"min\":2,\"max\":98}}}}"
//   ("stop15" is the stop as first built: proven at build to replay the file as found before this change; "old" is the line from 2 to 98
//   and the towers stopped at 1 and 99).
//
//   BOMBARD (2026-12-09): NO CLIMBING GATE DAMAGE, AND A CARD THAT DOUBLES THE TOWERS' FIRE FOR A RAID (step 1 of .plans\ltw-bombard-no-climbing-damage.md)
//   WHAT CHANGED, round4 and round4b only (every other system replays identically, proof below):
//   - late: null. The climbing gate damage of NO TIME LIMIT (x2 at 1:00, +1 a minute) is gone: no doubleDamage, m.late stays false,
//     lateMult and lateNow are 1 at every t. The cap is unchanged (timeCap 600, open, capBy 'hp', botSpan 120, botLeast 30). A match
//     mod that sets a whole late object over the null one (the Gauntlet's Sudden death) gives a working rule again (merge clones it).
//   - A twelfth card in the pool, bombard: RULES.cards.bombard { rarity 'uncommon', cost 3, time 6, mult 2, reset true }, in CARD_IDS
//     and BUFFS, dealt only where a pool lists it (round4, round4b). A timed buff made as the Barricade's (EFFECT.bombard = timed(...,
//     'bombard', C.time, 'bombard', !!C.reset)): cardPlayed then buff { card: 'bombard', until, was? }, a replay restarts the 6 s.
//     While it runs every shot of that side's towers at the enemy gate is x2 (after the late and Tower level multipliers, before the
//     shields: a shield soaks the doubled shot); fireRate follows it; darts at units are unchanged. Playable any time (no needs).
//     side.buff.bombard and publicView buffs.bombard on every system (0 where never played).
//   - The bots (BOTS above, BOMBARD): VALUE.bombard = (fire rate without a running Bombard) x (mult - 1) x stay x 0.8, stay = 6 s while
//     the line holds or deepens (look's vel >= 0) else min(6, depth / -vel); 0 outside a raid. addedShare = (6 - seconds left) / 6.
//     botView marks a held Bombard playable false with needs 'raid' outside the bot's own raid. Defaults where a fit has none: k 1,
//     b 0, h 10 (H_DEF). No fit was re-fitted.
//   - round4's rule string names Bombard and drops the climbing damage; round4b's ("Round four, but ...") is unchanged.
//   WHOSE: the card, its 6 s, x2, cost 3 and removing the climbing damage are the plan's (Baz's asks); the bots' formula and the
//   defaults are the builder's.
//   PROOF AT BUILD (scratch scripts under %TEMP%\bombard-step1\, not kept): slots6, base, defence, charge, surge, overcharge, round2,
//   round3 and round3b replayed against this file as committed (a0f0653): 4,060 matches, 5,215,817 events (human v mix, adaptive
//   mirror, mix v rareHunter, nothing v nothing, planner v coinFlip, reactor v armyOnly, buffsOnly v firstCard and every allowed
//   script against adaptive or mix, 20 seeds), identical events, winners, end times, HP and shields, and whole state but for the new
//   buff.bombard (348 of them not ended by a gate). round4 and round4b with mods {"R":{"pool":<the eleven cards>,"late":{"at":60,
//   "mult":2,"every":60,"add":1}}} replay the committed file identically: 100 matches, 338,311 events. `--parity`, `--determinism`
//   (round4 18 matches twice, 193,895 events; round4b 48,228), tools\slots-parity.mjs and check.mjs --only rules pass.
//   MEASURED (2026-12-09; tools\levers.mjs, 1,000 seeds a row, both seats, 2,000 matches a row; raw output
//   tools\out-screen-bombard-round4.txt and out-screen-bombard-round4b.txt). (a) as built; (b) as built without Bombard in the pool;
//   (c) as committed (eleven cards, late { at 60, mult 2, every 60, add 1 }). "At the stop" = the share of matches that reach 10:00.
//                                       round4: (a)       (b)       (c)        round4b: (a)      (b)      (c)
//     Best bot mirror: median length    600 s     600 s     253 s               133 s     180 s    104 s
//                      at the stop      90%       98%       0%                  0%        1%       0%
//                      winner's margin  18.5      13.3      51.5                38.6      35.4     42.3
//     first-timer v Mix: win share      44.1%     45.0%     45.4%               42.9%     42.8%    45.1%
//                      median length    216 s     323 s     110 s               87 s      102 s    78 s
//                      at the stop      18%       29%       0%                  0%        0%       0%
//     Best bot that never takes Bombard against one that does (a only): 55.4% on round4, 57.6% on round4b (the never side wins).
//     Bombard plays a match (both sides) and the share of all gate damage (amount + soaked + blocked) dealt while the shooter's
//     Bombard ran (seeds 1 to 2,000, the same matches): Best bot mirror 6.66 and 23.0% on round4, 3.28 and 32.9% on round4b;
//     first-timer v Mix 3.56 and 17.2% on round4, 1.38 and 17.4% on round4b.
//   WHAT IT SAYS: without the climbing damage round4's strong-bot mirror stalls to the 10:00 stop (98% without Bombard, 90% with it;
//   0% as committed), and the bots' Bombard is a losing take as valued (the side that never takes it wins 55 to 58%); round4b still
//   ends every match, a little longer than committed. Nothing was tuned in response.
//   Commands:
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix" "{\"asbuilt\":{},\"nobombard\":{\"R\":{\"pool\":[\"brute\",\"chargers\",\"rally\",\"march\",\"upgrade\",\"overclock\",\"giant\",\"spark\",\"garrison\",\"gshield\",\"barricade\"]}},\"committed\":{\"R\":{\"pool\":[...the same eleven...],\"late\":{\"at\":60,\"mult\":2,\"every\":60,\"add\":1}}}}"
//     node tools/levers.mjs round4 1000 "never:bombard" "{\"asbuilt\":{}}"
//   and the same with round4b.
//
//   GUARDS PUSH 1.5 (2026-12-09): EACH GUARD PUSHES 1.5 ON ROUND FOUR (step 1 of .plans\ltw-guards-push-1-5.md)
//   THE DESIGNER, 2026-12-09, after playing the Bombard build: "I really like how this turned out." "The guards are almost too strong now. So I
//   feel like we need to make the guards just a tad bit weaker, but I'm not sure what the numbers are." Shown four ways to weaken them and told that
//   a push of 1.5 shows as halves on the flag ("1.5", "4.5"): "Okay. Yeah, we'll set it to 1.5. That's fine." And: "We need to change the card
//   though too, right?" (the places that state what a guard pushes say 1.5: the page, the lessons and the game's How to Play, later steps).
//   WHAT CHANGED, round4 only: post.push 1.5 (was 2). One number in the round4 entry of SYSTEMS, plus its rule string ("each guard pushes 1.5") and
//   round4b's rule string, which no longer lists the push as a difference from Round four ("Round four, but at most three guards and Gate shield
//   adds 10; ..."); no code line of the rules changed (every push of a guard is read from R.post.push), no number on round4b changed. Four guards now
//   push 6 at the raid line (were 8), which is also Rally's +6 cap with no unit at the line. One start guard, four at most, each hitting for 2 a
//   second, own half only, the Guard card at 3, Gate shield +20 and Rally counting the guards: all as before. round4 and round4b now differ by their
//   three guards at most and Gate shield +10. The bots are not changed and not re-fitted (VALUE.garrison and VALUE.rally read post.push themselves).
//   WHOSE: the 1.5 is the designer's. Nothing was tuned in response to the table below.
//   PROOF AT BUILD (scratch scripts under %TEMP%\guards15-step1\, not kept): every system except round4, round4b included (slots6, base, defence,
//   charge, surge, overcharge, round2, round3, round3b, round4b), replayed against this file as it stood at the start of the run (the working tree
//   carrying BOMBARD, uncommitted): human v mix, adaptive mirror, mix v rareHunter, nothing v nothing, planner v coinFlip, reactor v armyOnly,
//   buffsOnly v firstCard and every script allowed on the system against adaptive and against mix, 40 seeds a pair: 15,360 matches, 21,944,626
//   events, identical events, winners, end times, HP, shields and whole sides state (0 differences). The same script on round4 differs in
//   40 of 41 matches (the control: it does see the change). `--parity`, `--determinism`, tools\slots-parity.mjs (new identity line: round4 has
//   post.max 4, post.push 1.5 and cards.gshield.hp 20) and check.mjs --only rules pass.
//   MEASURED (2026-12-09; tools\levers.mjs, 1,000 seeds a row, both seats, 2,000 matches a row; raw output tools\out-screen-guards15-round4.txt).
//   Four walls on round4, the three others through match mods only: (a) as built, push 1.5; (b) before, push 2; (c) three guards at most, each
//   pushing 2; (d) guards hit for 1, each pushing 2. "At the stop" = the share of matches that reach 10:00 (100% minus the share a gate broke in).
//                                          (a) 1.5    (b) 2     (c) max 3, 2    (d) dps 1, 2
//     Best bot mirror: at the stop          74%        90%       64%             77%
//                      median length        600 s      600 s     600 s           600 s
//                      winner's margin      29.3       18.5      32.9            29.8
//     first-timer v Mix: win share          43.5%      44.1%     45.1%           44.8%
//                      median length        132 s      216 s     142 s           149 s
//                      at the stop          3%         18%       3%              7%
//     Best bot that never takes Bombard vs one that does: 57.4 / 55.4 / 57.5 / 56.9 (the never side wins in every wall).
//     Best bot that never takes Guard (Garrison): 9.0 / 5.3 / 6.7 / 9.7 (a must-have take on every wall; 9.7 on (d) is the highest of the four).
//     Best bot that never takes Rally: 35.7 / 37.8 / 33.7 / 31.1 (a must-have on every wall).
//     Guard cards (Garrison) played a match by the Best bot in the mirror: 2.9 / 2.9 / 2.0 / 2.9; Rally cards: 31.4 / 36.0 / 30.6 / 33.8.
//     First-timer v Mix, the first-timer's Guard cards 2.5 / 2.6 / 1.8 / 2.6 and Rally cards 7.8 / 12.7 / 8.1 / 9.2 a match (the shorter matches).
//   Column (b) reproduces BOMBARD's version (a) for every row they share, character for character (mirror 10% early, 600 s, margin 18.5; first-timer
//   44.1% over 216 s; never Bombard 55.4, margin 15.6): the check the plan asked for.
//   WHAT IT SAYS: push 1.5 breaks about one strong-bot mirror match in four before the 10:00 stop (was one in ten), and against the default Rival a
//   first-timer's matches end 84 s sooner (132 s against 216 s); the winner's margin grows from 18.5 to 29.3 HP of 75. In the strong-bot mirror it sits
//   between "guards hit for 1, each pushing 2" (77% at the stop) and "three guards at most, each pushing 2" (64%), and no wall ends most strong-bot
//   mirror matches before the stop (the median is 600 s on all four). Guard stays a must-have take (the side that never takes it scores 9%); Rally too.
//   Bombard stays a losing take as valued. Nothing was tuned in response.
//   NOT MEASURED, NOT RE-FITTED: round4b (unchanged, its matches replay identically); the Best bot's and Mix's fits (round3's numbers carried);
//   the Gauntlet's stages (stage 4 "Thin walls" gets softer with everyone else); the lessons, the Cards book, the board page and the game, which are
//   later steps and play on the new rules. Every figure printed for round4 anywhere else in this header, on the page and in the older raw out-*
//   files was read with guards pushing 2.
//   Command (the same rows as BOMBARD, plus never:garrison and never:rally):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix;never:bombard;never:garrison;never:rally" "{\"asbuilt\":{},\"before\":{\"R\":{\"post\":{\"push\":2}}},\"max3push2\":{\"R\":{\"post\":{\"push\":2,\"max\":3}}},\"dps1push2\":{\"R\":{\"post\":{\"push\":2,\"dps\":1}}}}"
//
//   SHIELD 15, GUARD 2, QUICK MARCH 2 (2026-12-10): GATE SHIELD +15 ON ROUND FOUR, THE GUARD CARD AND QUICK MARCH COST 2 (step 2 of .plans\ltw-shield-15-costs-panel-line.md)
//   THE DESIGNER, 2026-12-10, after playing the guards-push-1.5 build ("the game looks and feels great now for a build"): "I want to reduce shield to
//   15 shield each one, and I want to reduce the guard to 2 points to build. I also want to reduce the points of the speed booster one to be 2 as
//   well." Read as: the Gate shield adds 15 (was 20), the Guard card (Garrison) costs 2 (was 3), Quick march (the "speed booster": your army walks
//   twice as fast for 6 s; not Overclock) costs 2 (was 3). Claude's reading of "speed booster", told to the designer in chat and not refused.
//   WHAT CHANGED: three numbers on round4 (cards.gshield.hp 15, cards.garrison.cost 2, cards.march.cost 2: the last one an addition to the cards
//   override, since the 3 was inherited from SLOTS6) and the two costs on round4b (cards.garrison.cost 2, cards.march.cost 2); round4b keeps its
//   Gate shield of 10, so it still differs from round4 by its three guards at most and its shield. round4's rule string follows ("Gate shield
//   adds 15; the Guard card and Quick march cost 2"); round4b's stays as written. One dated comment line above the two entries. No code line of
//   the rules changed (every cost and amount is read from R.cards), no bot changed, nothing re-fitted (VALUE.* read R.cards.*.cost and
//   R.cards.gshield.hp themselves).
//   WHOSE: the three numbers are the designer's. Nothing was tuned in response to the table below.
//   PROOF AT BUILD (scratch scripts under %TEMP%\shield15-step2\, not kept): every system except round4 and round4b (slots6, base, defence, charge,
//   surge, overcharge, round2, round3, round3b), replayed against this file as it stood at the start of the run (a copy of the working tree's
//   lab): human v mix, adaptive mirror, rareHunter v mix, coinFlip v mix, nothing v mix, mix v human and adaptive v mix, seeds 1 to 8 a pair: 504
//   matches, 578,566 events, identical events, winners, end times, gate HP and shields and bot names (0 differences). The same replay on round4 and
//   round4b differs in 54 of 56 matches each (the control: it does see the change), and round4 / round4b with the old three numbers put back
//   through match mods (round4b: hp 10, costs 3) on the new lab equal the old lab's round4 / round4b in all 56 matches each (274,715 and 97,627
//   events, 0 differences). `--parity`, `--determinism`, tools\slots-parity.mjs (identity lines: round4 has cards.gshield.hp 15, cards.garrison.cost 2
//   and cards.march.cost 2 with post.max 4 and post.push 1.5; round4b has cards.gshield.hp 10 and the same two costs; Quick march costs 3 on every
//   other shipped tab) and check.mjs --only rules pass.
//   MEASURED (2026-12-10; tools\levers.mjs, 1,000 seeds a row, both seats, 2,000 matches a row; raw output tools\out-screen-shield15-round4.txt,
//   550 s a run of five variants).
//   Five variants on round4, four of them through match mods only: (a) as built: shield 15, Guard 2, Quick march 2; (b) before: shield 20, Guard 3,
//   Quick march 3; (c) shield 15 only; (d) Guard 2 only; (e) Quick march 2 only. "At the stop" = the share of matches that reach 10:00.
//                                          (a) as built  (b) before  (c) shield 15  (d) Guard 2  (e) Quick march 2
//     Best bot mirror: at the stop          63%           74%         58%            73%          73%
//                      median length        600 s         600 s       600 s          600 s        600 s
//                      winner's margin      32.0          29.3        31.5           30.0         27.1
//     first-timer v Mix: win share          43.8%         43.5%       42.8%          44.0%        44.3%
//                      median length        112 s         132 s       116 s          132 s        129 s
//                      at the stop          1%            3%          1%             3%           3%
//     Best bot that never takes Guard:      7.7           9.0         11.3           6.0          10.1
//     Best bot that never takes Gate shield: 12.9        9.5         14.2           9.7          9.7
//     Best bot that never takes Quick march: 21.2        44.3        44.3           47.2         24.3
//     Best bot that never takes Rally:      33.4          35.7        34.3           38.5         34.1
//     Best bot that never takes Bombard:    57.6          57.4        57.0           54.7         58.4
//     Cards played a match by the Best bot in the mirror, as built / before: Guard 2.9 / 2.9, Gate shield 13.0 / 11.5, Quick march 27.6 / 24.6,
//     Rally 31.6 / 31.4 (the other three variants: Guard 2.9, Gate shield 11.7 / 11.4 / 11.8, Quick march 21.8 / 24.9 / 29.3, Rally 27.7 / 31.7 / 33.6).
//     First-timer v Mix, the first-timer's cards a match, as built / before: Guard 2.5 / 2.5, Gate shield 4.0 / 4.2, Quick march 6.8 / 7.4, Rally 6.9 / 7.8.
//   Column (b) reproduces the guards run's as-built column for every row they share, character for character (mirror 74% at the stop, 600 s, margin
//   29.3; first-timer 43.5% over 132 s; never Guard 9.0; never Rally 35.7; never Bombard 57.4): the check the plan asked for.
//   WHAT IT SAYS: the three changes together end more strong-bot mirror matches before the stop (37% against 26%) and a first-timer's matches 20 s
//   sooner (112 s against 132 s); the winner's margin goes from 29.3 to 32.0 HP of 75. The first-timer's win share against the default Rival
//   does not move beyond the noise (43.8% against 43.5%). By itself, the shield at 15 does most of the ending (58% at the stop, 42% broke a gate);
//   the Guard at 2 alone and Quick march at 2 alone leave the mirror where it was (73% at the stop each). Guard stays a must-have take (never
//   taking it scores 7.7, 6.0 to 11.3 in the other three); never taking Gate shield scores 12.9 (9.5 before): a must-have take too. The one
//   figure that moves a lot is never taking Quick march: 21.2 as built against 44.3 before, 24.3 with Quick march at 2 alone, so at cost 2 the
//   Best bot's Quick march is a must-have take where at cost 3 skipping it was nearly even; as valued, Quick march is now the third strongest
//   take after Guard and Gate shield (Rally 33.4). Bombard stays a losing take as valued (57.6 for the side that never takes it). Nothing was tuned.
//   NOT MEASURED, NOT RE-FITTED: round4b (its two costs changed and its shield did not; it is not in this run); the Best bot's and Mix's fits
//   (round3's numbers carried); the Gauntlet's stages and the five difficulty levels; the lessons, the Cards book, the board page and the game, which
//   are later steps and play on the new rules. Every figure printed for round4 anywhere else in this header, on the page and in the older raw out-*
//   files was read with the shield at 20, the Guard at 3 and Quick march at 3 (and, before 2026-12-09, guards pushing 2).
//   Command (the same rows as GUARDS PUSH 1.5, plus never:gshield and never:march):
//     node tools/levers.mjs round4 1000 "mirror:adaptive;vs:human|mix;never:bombard;never:garrison;never:rally;never:gshield;never:march" "{\"before\":{\"R\":{\"cards\":{\"gshield\":{\"hp\":20},\"garrison\":{\"cost\":3},\"march\":{\"cost\":3}}}},\"asbuilt\":{},\"shield15only\":{\"R\":{\"cards\":{\"garrison\":{\"cost\":3},\"march\":{\"cost\":3}}}},\"guard2only\":{\"R\":{\"cards\":{\"gshield\":{\"hp\":20},\"march\":{\"cost\":3}}}},\"march2only\":{\"R\":{\"cards\":{\"gshield\":{\"hp\":20},\"garrison\":{\"cost\":3}}}}}"
//
//   METEOR (2026-12-12; built that day as Fireball, renamed and priced the same day): A RARE CARD THAT HITS THE ENEMY GATE FOR 10, 1.4 S AFTER IT IS CAST (steps 4 and 5 of .plans\ltw-fireball-sound-and-cost.md)
//   DECIDED (2026-12-12, after the run that built it as Fireball at cost 5): the designer chose Meteor, cost 3, 10 damage, rare (.plans\ltw-meteor-hit-looks-and-sounds.md step 6). What this block says about the id fireball, the name Fireball and cost 5 as built is kept as written, now under the new name, and was not re-measured at cost 3.
//   The two raw files tools\out-screen-fireball-round4.txt and tools\out-hunt-fireball-round4.txt keep the old name on purpose: they record what was measured under it.
//   SINCE 2026-12-14: round5 ("Round five", ROUND FIVE below) deals the Meteor (its pool is round4's twelve and meteor); what follows was written while no system dealt it.
//   WHAT CHANGED: a new card that NO system deals, so every system plays exactly as before (proof below). It is dealt only where a match
//   mod lists it in the pool (mods {"R":{"pool":[...the system's pool..., "meteor"]}}); that is how the lab measures it.
//   - RULES.cards.meteor { rarity 'rare', cost 3, dmg 10, fly 1.4 }, in CARD_IDS (the 18th id), not in BUFFS, in no system's pool.
//   - Playing it starts a cast (EFFECT.meteor): side.casts gains { t (the cast), at (t + fly, to 4 decimals), dmg } and the public event
//     meteor { at (the landing time), dmg } follows cardPlayed. The cast lands on the first tick at or after `at`: with fly 1.4 that is
//     14 ticks after the tick it was played, and fly 0 lands it in the next step. A cast still in the air when the match ends does nothing.
//   - Landing (castLand, a pass in step after the War Towers and before deaths, marks and the ending, so a gate it breaks ends the match
//     on that tick through the rules' own end check): the enemy gate takes dmg as from a tower shot at depth 0. A running Shield card (the
//     cut timed one) blocks it: gateHit amount 0, blocked. Otherwise a Gate shield soaks first and the rest reaches HP. The caster's dealt
//     and the open raid's dmg (when the caster is the raider) are written as for a shot. It is flat: Bombard, the Tower level and the late
//     rule leave it alone. Several may be in the air at once; those due on one tick land in cast-time order, then side 0 before side 1,
//     then in cast order. The landing event is gateHit { gate, amount, hp, depth: 0, soaked?, shield? (when a Gate shield took some),
//     blocked? (a Shield card), cast: true }.
//   - side.casts and publicView sides[].casts [{ t, at, dmg }] exist on every system ([] where nothing is cast): the cast is public, both
//     players see it coming. `--determinism` also runs round4 with Meteor in the pool and compares the casts in the air on every tick.
//   - The bots: VALUE.meteor = the gate HP it would take after their Gate shield (my own casts still in the air soak that shield first),
//     99 when that takes their gate to 0 (the throw that ends the match), 0 when it would do nothing. botView marks a held Meteor that
//     would do nothing playable false with needs 'target': my casts in the air already break their gate, their Shield card would still be
//     up when it lands, or the match ends before it lands. So no bot throws one away on purpose. Where a fit has no k_, b_ or h_meteor
//     (no fit has: none was re-fitted) k reads 1 and b reads 0, as for Bombard; there is no H_DEF entry, so h reads 0. On round4 the Best
//     bot's b_overclock 99 still outranks a killing throw (99): with both held it plays Overclock first and throws once it can pay again.
//   - Lab only: record() gains ball (each side's cast damage, blocked and soaked included), gdmg (each side's gate damage of every kind)
//     and bend (1 when a gate broke and the hit that took it to 0 was a cast); summarize gives ballEnd (the share of matches a cast ended)
//     and ballDmg (the casts' share of all gate damage, amount + soaked + blocked, both sides pooled); both read 0 where no Meteor was
//     dealt. tools\levers.mjs prints them at the end of its line ("| ball-end x% ball-dmg y%", then "B-ball n", side B's Meteors a
//     match, on a row where any was played; side A's are in its cards list as "meteo"); tools\hunt\hunt.mjs has two candidates that run
//     only where the pool deals Meteor:
//     ballOnly (sits back: plays only Meteor and the three defence cards, re-rolls for Meteor) and ballKeep (the Best bot that keeps a
//     Meteor locked until it would end the match).
//   WHOSE: the designer's: the name (Meteor, decided 2026-12-12; built as Fireball with the id fireball), the cost 3, 10 damage, a Gate shield soaks it, it can
//   land the last hit, and the 1.4 s flight (a change from 1.7 s made mid-run: the look now favoured, the streak across the sky, lands
//   1.4 s after the cast). Claude's: rare, untouched by Bombard (and by the Tower level and the late rule), and the delay rule itself (the
//   hit lands when the ball does, on the first tick at or after the landing time, after the towers' pass), the bots' valuation and the
//   'target' dim. The cost of 5 was a starting point while the cost was open (the designer asked for numbers: the table below); he then picked 3
//   (the DECIDED line above).
//   PROOF AT BUILD (scratch scripts under %TEMP%\...\scratchpad\fireball-lab\, not kept): every system (slots6, base, defence, charge, surge,
//   overcharge, round2, round3, round3b, round4, round4b) replayed against this file as committed (37f10db, read with git show): 30 seeded
//   matches a system, the pair rotating by seed (human v mix, adaptive mirror, mix v rareHunter, planner v coinFlip, reactor v armyOnly,
//   buffsOnly v firstCard, nothing v mix, mix v human, adaptive v mix, takeAll v adaptive, then every script allowed on the system against
//   adaptive or mix): 330 matches, 550,338 events, identical events, winners, end times, gate HP, shields, whole side state but the new
//   side.casts and the lab counters, the match's line, push, guards, zone, pins, raids and clock, and bot names (0 differences), and not
//   one cast anywhere. The control: round4 with Meteor added to the pool differs from plain round4 in 20 of 20 matches (mix v human, 35
//   casts). `--parity`, `--determinism` (its new pass: round4 with Meteor in the pool, 12 matches twice, 36,168 events, 26 casts, 338
//   ticks with casts in the air compared), tools\slots-parity.mjs (identity lines: cards.meteor { rare, 5, 10, 1.4 } on every system as built (3 now),
//   no pool deals it, CARD_IDS lists it and BUFFS does not; one more round4 pair with Meteor in the pool, lab and page identical) and
//   check.mjs's new rules rule pass. The bots throw it (round4 with Meteor in the pool at cost 5, 40 seeds a pair, side 0's throws a
//   match): adaptive mirror 0.03, adaptive v mix 0.07 (3 of 40 matches ended by its throw), mix v mix 0.55, human v mix 0.63, mix v human
//   0.65; no cast landed for nothing.
//   MEASURED (2026-12-12; the run said "test it"; tools\levers.mjs, 1,000 seeds a row, both seats, 2,000 matches a row, 1,221 s for the
//   eleven variants; raw output tools\out-screen-fireball-round4.txt). round4 with Meteor added to the pool through match mods, at the
//   cost, damage and rarity of each cell; every cell flies 1.4 s (nothing had been measured when the flight changed from 1.7 s, so no figure
//   here was read with 1.7). "base" is round4 as it stands, with no Meteor. The Best bot is round4's, not re-fitted.
//   Columns: thrown = Meteors played a match by one Best bot in the mirror; early = the share of matches a gate broke before the 10:00
//   stop; median = median match length; margin = the winner's gate HP lead at the end; ended = the share of matches a Meteor ended (the
//   hit that took a gate to 0 was a cast); damage = the casts' share of all gate damage (amount + soaked + blocked, both sides); never /
//   always = the score of the Best bot that never takes Meteor (b_meteor -99) / throws every one it can pay for (b_meteor 99), each
//   against the Best bot, and the always side's Meteors a match; first-timer v Mix: the first-timer's score, the median length, the
//   Meteors a match (first-timer / Mix), ended and damage as above. A score read on 2,000 matches is good to about +/- 2.2 points.
//                      Best bot mirror                                never   always          first-timer v Mix
//     cell             thrown  early  median  margin  ended  damage   score   score   thrown  score   median  thrown       ended  damage
//     base             -       37%    600 s   32.0    0%     0%       51.7    51.7    -       43.8%   112 s   -            0%     0%
//     rare 3 / 10      0.94    47%    600 s   32.9    6%     5%       47.9    49.6    6.1     44.3%   99 s    0.9 / 0.76   8%     8%
//     rare 3 / 15      1.05    54%    502 s   32.4    11%    9%       45.8    57.6    5.5     44.9%   91 s    0.9 / 0.81   16%    13%
//     rare 4 / 10      0.83    48%    600 s   33.5    7%     4%       50.9    42.8    5.8     44.5%   99 s    0.8 / 0.68   8%     7%
//     rare 4 / 15      0.94    54%    494 s   32.6    11%    8%       48.3    51.0    5.2     44.5%   93 s    0.8 / 0.76   15%    12%
//     rare 5 / 10      0.02    40%    600 s   33.1    4%     0%       47.8    29.3    5.4     44.5%   99 s    0.7 / 0.62   8%     6%
//     rare 5 / 15      0.32    47%    600 s   33.1    10%    3%       50.4    40.4    4.8     46.0%   94 s    0.7 / 0.71   15%    11%
//     rare 6 / 10      0.02    40%    600 s   33.0    3%     0%       47.9    22.2    4.7     45.0%   98 s    0.6 / 0.58   8%     6%
//     rare 6 / 15      0.49    46%    600 s   31.2    8%     4%       49.9    31.4    4.4     45.8%   93 s    0.7 / 0.66   13%    10%
//     uncommon 3 / 10  1.84    58%    416 s   29.7    15%    11%      47.9    47.3    9.5     43.9%   87 s    1.7 / 1.49   20%    17%
//     uncommon 5 / 10  0.04    44%    600 s   34.0    7%     0%       50.4    17.9    7.5     44.6%   85 s    1.3 / 1.20   18%    14%
//     (cell = rarity, cost / damage. The first-timer's matches end before the stop in 99 to 100% of every cell. The first-timer's own
//     Meteors are printed to one decimal by levers.mjs, Mix's to two. With no Meteor dealt the never and always rows are the same
//     matches: 51.7 is what "no difference" reads on those rows.)
//   The base column reproduces SHIELD 15's as-built column for every row they share, character for character (mirror 63% at the stop,
//   600 s, margin 32.0; first-timer 43.8% over 112 s, 1% at the stop).
//   THE HUNTERS (tools\hunt\hunt.mjs, against the Best bot, seeds 1 to 2,000, 2,000 matches a candidate, 122 s for the three runs; raw
//   output tools\out-hunt-fireball-round4.txt): ballOnly (sits back on Meteor and the three defence cards, re-rolls for Meteor) and
//   ballKeep (the Best bot that keeps a Meteor locked and throws it only when it would end the match).
//     rare, 3, 10: ballOnly 0.0% +/- 0.0, ballKeep 31.0% +/- 2.0
//     rare, 5, 10: ballOnly 0.0% +/- 0.0, ballKeep 29.3% +/- 2.0
//     rare, 3, 15: ballOnly 0.3% +/- 0.2, ballKeep 31.2% +/- 2.0
//   ballOnly loses nearly every match in about 72 s (it fields no army, so the Best bot's raids break its gate); ballKeep throws 0.0 to 0.2
//   a match and keeps its one lock on the Meteor, so it lock-skips about 4.3 times a match where the Best bot does about 12.
//   WHAT IT SAYS: for the bots, Meteor is neither a card you must take nor a dead one in any of the eight rare cells. The side that never
//   takes it scores 45.8 to 50.9 against a Best bot that may (51.7 is "no difference"), so going without costs at most about 6 points (rare,
//   cost 3, 15 damage). Throwing every one at once only pays when it is cheap and strong: 57.6 at cost 3 with 15 damage, just under the
//   lab's 58% line for a card you must take; at cost 5 and 6 with 10 damage that habit loses badly (29.3 and 22.2). As valued (10 gate HP
//   is worth 10, and the Best bot plays a card when its worth less 1.5 a point of cost is 4 or more), the Best bot throws about one a match
//   at cost 3 and 4 and almost only the throw that ends the match at cost 5 and 6 with 10 damage (0.02 a match). Meteor makes strong-bot matches end sooner: 40 to
//   54% end before the 10:00 stop in the rare cells (37% without it), most at cost 3 and 4 and at 15 damage, and 58% as an uncommon at
//   cost 3; the winner's margin stays 29.7 to 34.0 (32.0 without it). The first-timer's score against Mix stays within the noise (43.8%
//   without, 43.9 to 46.0% with), and their matches end sooner (85 to 99 s against 112 s); there a Meteor ends 8 to 20% of the matches
//   and is 6 to 17% of the gate damage. Neither hunter finds a way to abuse it: sitting back on Meteors loses almost always (0 to 0.3%),
//   and holding one for the finishing throw scores 29 to 31%. Nothing was tuned in response, and nothing here picks the cost.
//   WHAT IT CANNOT SAY: the Best bot was not re-fitted, so its Meteor habit is the first-guess valuation above (k 1, b 0, no h); a fit
//   might throw more at cost 5, and the never and always rows only bracket that. How it feels is not measured: the 1.4 s wait, whether a
//   person sees it coming, and whether losing to a thrown finish feels fair. Not measured either: round4b, the Gauntlet's stages, the
//   difficulty levels, and a running Shield card (round4 does not deal it, so no measured match had a cast blocked).
//   Commands (each raw file's first line is the exact command, the variants' JSON in full):
//     node tools/levers.mjs round4 1000 'mirror:adaptive;vs:human|mix;never:meteor;always:meteor' '{"base":{},"rare3x10":{"R":{"pool":[...round4's twelve cards...,"meteor"],"cards":{"meteor":{"cost":3,"dmg":10}}}}, ... "unc5x10":{"R":{"pool":[...],"cards":{"meteor":{"rarity":"uncommon","cost":5,"dmg":10}}}}}'
//     node tools/hunt/hunt.mjs round4 2000 ballOnly,ballKeep --mods '{"R":{"pool":[...round4's twelve cards...,"meteor"],"cards":{"meteor":{"cost":3,"dmg":10}}}}'   and the same with cost 5 / dmg 10 and cost 3 / dmg 15
//   SPARK CLOUD (2026-12-12): NOT MEASURED. SPARK AS A STORM CLOUD, AN OPT-IN RULE NO SYSTEM SETS (step 3 of .plans\ltw-spark-cloud-lock-and-lab-rule.md)
//   SINCE 2026-12-14: round5 ("Round five", ROUND FIVE below) sets the cloud, cards.spark.cloud { back 3, fwd 15, delay 0.3 }; what follows was written while no system set it.
//   WHAT CHANGED: one opt-in field on the Spark card, RULES.cards.spark.cloud { back, fwd, delay }. It is absent in RULES and on every
//   system (no SYSTEMS entry, pool, cost or bot fit changed), so every system plays today's Spark exactly as before. Only a match mod
//   switches it on; the designer's picks are
//     {"R":{"cards":{"spark":{"cloud":{"back":3,"fwd":15,"delay":0.3}}}}}
//   (written here and in the notes, not into any system). Spark keeps its card: same id, cost (5 on round4 and round4b through SLOTS6),
//   damage 25, rarity rare and place in every pool. With the field set:
//   - Playing Spark starts a cast (EFFECT.spark's first branch): side.storms gains { t (the play), at (t + delay, to 4 decimals), dmg (the
//     damage the play would deal today, P.dmg, so a big version keeps its own) } and the public event storm { at (2 decimals), dmg, back,
//     fwd } follows cardPlayed. No unit is touched at the play.
//   - The strike (stormStrike, a pass in step directly after the Meteors' landing pass, after the War Towers and before deaths, marks and
//     the ending, so a unit it takes to 0 dies on that tick): every storm whose time has come (m.t >= at - 1e-9; with delay 0.3 that is
//     the third step after the play) strikes in cast-time order, then side 0 before side 1, then cast order. It reads the line as it is
//     now: the band is [line - back, line + fwd] for side 0 and [line - fwd, line + back] for side 1, clamped to [0, lane] (stormBand).
//     The victims are every unit of the other side with hp > 0, not gone, and a - 1e-9 <= x <= b + 1e-9, of every kind (Chargers still
//     running included), with no limit, nearest the line first, ties by id (stormVictims). This is band and victimsOf of
//     ..\sheet-12\spark-stage.js, the cloud the designer picked. Each victim: hp -= dmg, lastHit = the caster. Then the event spark { hits
//     [{ id, x }], cloud: true, a, b } (a and b to 1 decimal, as x is). chain, order, reach and chargers are not read. Never the caster's
//     own units and never a guard (guards are not units). A storm still in the air when the match ends does nothing.
//   - side.storms is [] at create on every system; publicView sides[].storms [{ t, at, dmg }] carries the storm in the air (the cast is
//     seen), as casts does for the Meteor.
//   - The bots: VALUE.spark with the field set sums the same worth a unit as today (a unit it would kill: (push x 4 + 1), else push x 4 x
//     0.6 x dmg / hp; half for a unit not at the line) over every enemy fighter inside the band at the line now, with no limit. No fit
//     changed: the Best bot's b_spark -99 on round3 to round4b still means it never plays Spark.
//   - Lab only: the trace logs storm ("SPARK CLOUD in the air") and a cloud's spark as "spark hits n (cloud, a to b)"; --determinism has
//     a pass on round4 with the mod.
//   WHOSE: the designer's (sheet 12, 2026-12-12): it drops in over their side, the band of three lanes on the caster's side of the line
//   and fifteen on theirs, the strike 0.3 s after the play, everything under the shadow struck at the same moment, every one of their
//   units and their Chargers with no limit of five, never their guards and never your own units, cost 5 and damage 25 as Spark is today.
//   Claude's: the field and event names (cloud, storms, storm, the spark fields cloud, a and b), the strike's place in step, and how the
//   bots value a cloud.
//   NOT MEASURED: no bot match was played to measure it and the bots were not re-fitted. At cost 5 it strikes everything in an 18-lane
//   band for the price of at most five targets within six lanes; nothing here says whether that is too strong. A strike lands inside step
//   before that tick's deaths, where sheet 12's stage strikes after the tick, so a unit dying on the strike tick can differ between the two.
//   PROOF AT BUILD: `--parity` and `--determinism` (its new pass: round4 with the cloud mod, 12 matches twice, 63,334 events, 35 storms,
//   35 strikes, 70 ticks with storms in the air compared); tools\slots-parity.mjs (identity lines: no cards.spark has cloud, storms [] on
//   a fresh match of every system, lab and page; one more round4 pair with the mod, adaptive:b_spark=99 v human, lab and page identical:
//   4 storms, 4 strikes, 22 units struck; cross rule: a storm or a cloud's spark only where the field is set); check.mjs's new rules rule
//   (a twin match: the play touches nothing for two ticks, the strike on the third hits exactly the units of theirs inside the band, more
//   than five and a charger among them, for exactly 25 each, and nothing else; without the mod today's spark at once with at most five
//   hits). No before-and-after replay of every system was run (that would be a bot run): "off is identical" rests on the field being
//   absent, the new code sitting behind it (and the strike pass behind "any storm exists"), and the checks above.
//   ROUND FIVE (2026-12-14): NOT MEASURED (step 1 of .plans\ltw-flags-meteor-cloud-into-game.md)
//   WHAT IT IS: a new system round5 "Round five" (r3: true, status candidate, in SHIP: the seventh tab), the one the game plays. It is round4
//   written out in full with three data changes and no new rules code: (1) the pool is round4's twelve cards followed by 'meteor' (thirteen;
//   the Meteor as METEOR above has it: rare, cost 3, 10 damage, 1.4 s); (2) cards.spark.cloud { back: 3, fwd: 15, delay: 0.3 } (Spark is the
//   storm cloud of SPARK CLOUD above: cost 5, 25 damage, Chargers included, guards untouched); (3) buffs { mode: 'refresh' } (capX stays 2
//   from RULES and is unread): timed() restarts a buff at its time whenever buffs.mode is not 'topup', so a Rally, a Quick march or an
//   Overclock played while it runs ends at t + time (the buff event carries `was`, what was left) and adds nothing. round4 and round4b are
//   unchanged, so every staged scene of sheets 8 to 13 and the guided first match still plays as before.
//   WHOSE: all four decisions are the designer's (2026-12-12 and 2026-12-14): the Meteor in the game as locked on sheet 11, the cloud as
//   locked on sheet 12, and "i think buffs should just reset the duraction". Claude's: the id and name, and putting the three on a new
//   system rather than on round4.
//   OVERCLOCK RESTARTS TOO: Overclock runs in 'time' mode on these systems (SLOTS6) through timed(), so on round5 it restarts at 10 s like
//   Rally (6 s) and Quick march (6 s). On round4 a replay of any of the three adds its time, at most 2 x time (Overclock up to 20 s, Rally
//   and Quick march up to 12 s). The Barricade and Bombard restart on every system as before (their reset).
//   THE BOTS WERE NOT RE-FITTED: ADAPT_SYS.round5 is round4's numbers copied and MIX_SYS.round5 is {}; no script's `only` list names round5.
//   The Best bot's b_spark -99 means it never plays Spark, so it never throws the cloud; it values and throws the Meteor as METEOR above says.
//   NOT MEASURED: no bot match was played to measure round5. Every figure in this header was read on other rules.
//   PROOF AT BUILD: `--parity`, `--determinism` (round5 is in SYSTEMS, so its matches run twice too), tools\slots-parity.mjs (identity lines:
//   pool 13 with meteor last, the cloud exactly { back 3, fwd 15, delay 0.3 } on round5 and absent elsewhere, buffs.mode 'refresh' on round5
//   and 'topup' elsewhere; a replayed Rally, Quick march and Overclock end at t + time on round5 and at t + min(left + time, 2 x time) on
//   round4; round5 plays round4's bot pairs, lab and page identical) and check.mjs --only rules.
//   THE LOCK COSTS A RE-ROLL (2026-12-18): NOT MEASURED (step 1 of .plans\ltw-lock-rule-flag-music.md)
//   WHAT CHANGED: round5 only, data only, no rules code. Its SYSTEMS entry gains slots { lockDeal: 'empty' }, merged over what it
//   inherits; RULES keeps lockDeal 'unlocked' and no other system changes. The auto deal then waits until no card is held at all
//   (DEALING, THE RE-ROLL AND THE LOCK below), so on round5: with a card locked, playing the other two deals nothing and leaves both
//   slots empty, energy unchanged; a Re-roll in that state costs slots.flat (1), fills the two empty slots and leaves the locked card
//   (a private deal { why: 'reroll', kept }); playing the locked card while the other two slots are empty frees the lock and deals
//   three cards free (deal { why: 'auto' }, no kept); locking your last held card deals nothing (there is no lock-skip); with nothing
//   locked, playing all three deals three free, as before. needDeal, autoDeal, lockSlot and refill are unchanged: they already read
//   R.slots.lockDeal. The round5 rule string names it as the fourth change.
//   WHOSE: the change is the designer's (2026-12-18, after playing the game: "when you lock a card and you use the other two, it also
//   gives you a free re-roll. In that sense, I think you should have to press re-roll, and you shouldn't get a free re-roll."). Claude's:
//   putting it on round5 through the switch the rules already had, rather than in RULES.
//   THE BOTS WERE NOT RE-FITTED. Only round5's Best bot changed: ADAPT_SYS.round5.lockSkip 1 -> 0 (lockBar stays 4; nothing else in
//   ADAPT_SYS, MIX_SYS, BOTS or any script). Why: with lockDeal 'empty' and lockSkip 1 the Best bot holding one unwanted card would
//   lock it, get no cards, release it on its next decision (want is -1) and lock it again; with lockSkip 0 and lockBar 4 a locked card
//   with empty slots beside it leads to a paid Re-roll (top is -99 when only the wanted card is held). The lockSkip script (fixed
//   lockSkip 1; scriptOk still allows it on round5) was not changed and keeps that lock and release pattern on round5.
//   THE OLDER MEASUREMENT (THE ANSWERS, question 2, and CHANGES, "Lock"; read on Base's rules on 2026-11-24, not on round5): under
//   lockDeal 'empty' the lock cost the bot that used it (a lockBar 2 bot 40.8%, lockBar 0 40.0% and rareLock 37.0% against a bot that
//   never locks) and the Best bot left it alone. Whether that holds on round5 is not known.
//   NOT MEASURED: no bot match was played to measure round5 with this rule. Every figure in this header was read on other rules, and
//   round5's Best bot loses the lock-skip its numbers were fitted with.
//   PROOF AT BUILD: `--parity`, `--determinism`, tools\slots-parity.mjs (identity rule: round5 has lockDeal 'empty' and ADAPT_SYS.round5
//   lockSkip 0, every other system 'unlocked'; on round5 no lock-skip deal and no auto deal that keeps a card, in the bot matches and the
//   hand-driven lists) and check.mjs --only rules (round5's deal rules above by inputs, and six seeded Best bot mirrors on round5 with
//   no lock and release repeated on one slot more than twice running and no wait over 15 s with an empty slot while a Re-roll is affordable).
//

(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

// ======================================================================================================================================
// RULES to playMatch: copied from tools\slots-sim.mjs (lab lines 2001 to 3453); only a leading `export ` dropped
// ======================================================================================================================================
const RULES = {
  dt: 0.1, lane: 100, gateHp: 75, timeCap: 120,                        // gateHp: first draft 30 (sheet 5); round 1 60; round 2 75 (pace after the short pin)
  capBy: 'total',                                                      // what decides a match that reaches the time cap: 'total' is gate HP plus Gate shield, 'hp' is gate HP alone
  late: { at: 60, mult: 2 },                                           // NO TIME LIMIT (2026-12-08): late.every / late.add (absent here) step gate fire up further (lateMult); BOMBARD (2026-12-09): late may be null (round4, round4b): no late rule at all
  zones: [43, 57],
  line: { start: 50, min: 2, max: 98, contact: 1.5, frontage: 6, moveK: 1, moveMax: 6, guardEvery: 4, guardMax: 4, guardPush: 2, atkBeat: 0.6,
          guardFrom: 'centre', guardMode: 'depth' },                     // guardMode (sheet 7): 'depth' = sheet 6's guards (one per guardEvery lanes into your half); 'post' = the Defence tab's (RULES.post)
  // sheet 7, the Defence tab's guards (line.guardMode 'post'): `start` guards stand at the gate, Garrison adds one up to `max`; all of them
  // count at the line (push `push` each) while the line is inside your zone and for `linger` s after it has left
  // round three: dps > 0 = guards that hit: while they are out, each guard also deals `dps` damage a second to the enemy's biggest-push unit
  // at the line (event guardHit at the attack beat); 0 = guards only push, as on every sheet so far
  // GUARDS STOP AT THE MIDDLE (2026-12-08): half (absent here; round4, round4b true; read by truthiness) = guards that are out push and
  // hit only while the line is not past the middle on the far side, and a lead that leans on them stops the line at the middle
  post: { start: 1, max: 4, push: 1, linger: 2, dps: 0 },
  charge: null,                                        // sheet 7, the Charge tab: { at: [e1, e2], plus: [p1, p2] } = each guard pushes +p1 while you hold e1 energy or more, +p2 at e2 or more
  over: null,                                          // sheet 7, the Overcharge tab: { mult, cards: { <card>: its big version } } = a card whose cost you hold `mult` times over plays big and spends mult x cost
  grunt: { every: 2, cap: 6 },
  maxUnits: 12,                                        // units alive a side (chargers not counted); card units sit outside the grunt cap
  units: {
    grunt:   { push: 1, hp: 20, dps: 1,   speed: 6 },
    brute:   { push: 3, hp: 45, dps: 1.5, speed: 5 },                    // round 3 (round 1-2: 30): the Best bot never played it                    // first draft hp 25 (critic 40)
    giant:   { push: 6, hp: 50, dps: 2.5, speed: 4 },                    // round 3 (round 1-2: push 5, hp 35, dps 2): a rare should swing                    // first draft push 6, hp 60, dps 3 (critic hp 40, dps 2)
    archer:  { push: 0, hp: 20, dps: 2,   speed: 6, behind: 2, life: 0 },   // (cut) behind: its post behind your line (first draft 4); life 0 = until killed
    charger: { push: 0, hp: 1,  dps: 0,   speed: 24 }
  },
  tower: { follow: 12, speed: 6, every: 1, dart: 4, range: 14, shotEvery: 0.5, gateDps: 2, perDepth: 0.2, maxDepth: 35, archerFirst: true },   // first draft 3 + 0.3 x depth; THE GATE STOP (2026-12-09): stop (absent here; round4, round4b 10) = the nearest a side's tower stands to its own gate, in lanes (absent, null or 0: 1)
  rarity: { common: 10, uncommon: 5, rare: 2 },
  pool: ['brute', 'chargers', 'rally', 'march', 'upgrade', 'overclock', 'giant', 'spark'],   // the eight shipped; squad, shield, guards, archer cut
  cards: {
    brute:     { rarity: 'common',   cost: 5, unit: 'brute', count: 1, from: 'gate' },
    chargers:  { rarity: 'common',   cost: 3, count: 2, speed: 24, yank: 4, pin: 3.5, pinOut: 1.5, renew: false, inPin: null, dartable: false },   // pinOut (round 2): the pin when the line is not in their zone after the yank   // first draft yank 3, pin 3; dartable: enemy darts may target a charger in range
    squad:     { rarity: 'common',   cost: 5, unit: 'grunt', count: 3, from: 'gate' },                                // cut
    rally:     { rarity: 'common',   cost: 3, time: 8, mode: 'double', cap: 6, plus: 1, max: 3, dps: 2 },             // first draft 5 s, no cap, dps 1; RALLY (2026-12-01), opt-in, off here: guards true = the guards' push counts toward the bonus, mult = the push share (absent = 2)
    march:     { rarity: 'common',   cost: 4, time: 10, walk: 2, every: 1, cap: 2 },                                  // first draft 8 s, cap 0
    shield:    { rarity: 'uncommon', cost: 4, time: 3 },                                                              // cut
    upgrade:   { rarity: 'uncommon', cost: 5, darts: [4, 4, 4], extra: 2, fire: 0.1, atMax: false },                // 2026-11-23 (not measured): +1 dart a level, `extra` HP each (was darts [4, 5, 6], no extra)   // first draft [4, 6, 8, 10], 0.2, dealt at max
    overclock: { rarity: 'uncommon', cost: 4, mode: 'next', time: 10, mult: 2, next: 3, sooner: 1.25, energy: 6, capX: 1 },   // capX 1 (round 3): a replay restarts it, no stacking    // first draft mode 'time'
    giant:     { rarity: 'rare',     cost: 6, unit: 'giant', count: 1, from: 'gate' },                                // first draft cost 8
    spark:     { rarity: 'rare',     cost: 6, chain: 5, dmg: 25, order: 'big', reach: 6, chargers: false },     // round 3 (round 1-2: 4 targets, 20 damage)          // first draft chain 99 (every unit), cost 7; chargers: also hits chargers in reach; SPARK CLOUD (2026-12-12): cloud { back, fwd, delay }, absent here and on every system (a match mod sets it): the play is a storm that strikes `delay` s later every enemy unit in [line - back, line + fwd] (side 0's view), chain, order, reach and chargers unread
    guards:    { rarity: 'uncommon', cost: 4, time: 8, plus: 2, min: 0 },                                             // cut
    archer:    { rarity: 'common',   cost: 3, unit: 'archer', count: 1, from: 'gate' },                               // cut
    // sheet 7, the Defence tab's four (dealt only where the system's pool lists them)
    garrison:  { rarity: 'common',   cost: 2 },                                                                       // +1 guard at the gate, permanent, up to post.max; not dealt at max
    gshield:   { rarity: 'uncommon', cost: 2, hp: 10, byHp: { full: 1, low: 0.5, w: [2, 5, 10] } },                   // Gate shield: +hp on a layer that takes gate fire first, stacks; deal weight by (gate HP + shield) / full HP: w[0] at `full` or above, w[2] under `low`, else w[1]
    barricade: { rarity: 'uncommon', cost: 2, time: 4, reset: false, half: false, raid: false, shove: null },         // for `time` s the line cannot move toward your gate (push or an enemy yank); reset (round two): a replay restarts the timer at `time` instead of adding to it; half (a measured variant; round three ships it): it holds only while the line is on your own half; raid (round three): it can be played only while you are being raided (the line inside your zone); otherwise the option is not playable and carries needs: 'raid' (whyNot 'raid'); shove { speed, inset } (BARRICADE, 2026-12-08): a wall at lane T = zones[0] + inset (side 0) or zones[1] - inset (side 1): a raid is slid back to T at `speed` lanes a second and the line never ends a tick on your side of T while it stands (replaces the rule above and `half`; never refused for a raid)
    trap:      { rarity: 'uncommon', cost: 4, hidden: true, max: 99 },                                                // armed until the line is in your zone; then their units at the line die, smallest first, until you out-push them (at most `max`)
    bombard:   { rarity: 'uncommon', cost: 3, time: 6, mult: 2, reset: true },                                        // BOMBARD (2026-12-09; dealt only where a pool lists it: round4, round4b): for `time` s every shot of your towers at their gate x mult (darts at units unchanged); reset: a replay restarts the time (no stacking)
    meteor:    { rarity: 'rare',     cost: 3, dmg: 10, fly: 1.4 }                                                     // METEOR (2026-12-12; dealt only where a pool lists it, and no system's pool does): a cast that lands `fly` s later on the enemy gate for `dmg`, as a tower shot does (a running Shield card blocks it, a Gate shield soaks it first, the rest reaches HP); flat: Bombard, Tower level and the late rule leave it alone
  },
  energy: { start: 4, every: 1.5, cap: 10 },
  // round 2 rule fixes (BASE5 turns each off): private = the other cards on offer leave cardPlayed (a private offerTaken carries them);
  // simulYank = both sides' charger arrivals on a tick are judged against the line at the start of the pass, then applied together;
  // capRefuse = a unit card at the unit cap is refused (whyNot 'full') instead of spent for nothing; round6 = the line is stored to 6
  // decimals (zone and guard edges cannot hinge on float order); labBlank = a blank play is accepted only from a match made with mods.lab
  fix: { private: true, simulYank: true, capRefuse: true, round6: true, labBlank: true },
  buffs: { mode: 'topup', capX: 2 },                                      // a replayed Rally / March / Overclock adds its time, at most 2 x (round 1: 'refresh')
  clock: { every: 2.5, stop: false, bank: 1 },                           // first draft: stop true (the offer waits, the clock stops), no bank
  keep: { passes: 2 },
  ride: { delay: 0, mult: 2, max: 1 },                                    // round 3: x2, 1 roll (round 2: x3, 2 rolls: the Best bot fished for rares); round 1: delay 1.5 s, x1.5 (rolling never paid)
  // slots (sheet 7): flat > 0 = Re-roll costs that much whatever you hold (0: sheet 6's `each` per held card); lock = one held card may be
  // locked (Re-roll and the auto deal leave it); surge { high, cool } = a paid Re-roll raises the price to `high` for `cool` s, and a
  // Re-roll inside that time restarts it
  // lockDeal: 'unlocked' = the auto deal comes when every UNLOCKED slot is empty (the rule settled in chat); 'empty' (a measured
  // variant; round5 sets it since 2026-12-18) = only when no card is held at all, so with a locked card the other slots are refilled by a paid Re-roll alone
  slots: { n: 3, each: 1, fill: 0, auto: true, flat: 0, lock: false, lockDeal: 'unlocked', surge: null },
  belt: { n: 3, every: 2, clock: 3.5, bank: 2 },                         // first draft bank 1 (a reflex race: 100 v 450 ms 19 points)
  marks: [30, 45]
};
const clone = (o) => JSON.parse(JSON.stringify(o));
// sheet 6's tuned Three slots exactly as its page plays it today (the 2026-11-23 costs; --parity proves it against sheet 6's lab)
const SLOTS6 = { cards: { overclock: { mode: 'time', cost: 3 }, brute: { cost: 2 }, march: { cost: 3 }, upgrade: { cost: 4 }, giant: { cost: 4 }, spark: { cost: 5 } } };
// the two changes on every sheet 7 tab: Re-roll costs a flat 1 whatever you hold, and one held card may be locked
const BASE7 = merge(clone(SLOTS6), { slots: { flat: 1, lock: true } });
const POOL8 = ['brute', 'chargers', 'rally', 'march', 'upgrade', 'overclock', 'giant', 'spark'];
const SYSTEMS = [
  { id: 'slots6', deal: 'slots', status: 'reference', name: 'Sheet 6 Three slots', rule: 'sheet 6 as played: Re-roll refills all three for 1 energy per held card; three new cards when all three are played', R: SLOTS6 },
  { id: 'base', deal: 'slots', status: 'candidate', name: 'Base', rule: 'Three slots; Re-roll costs a flat 1; one card can be locked (Re-roll and the deal leave it); new cards when every unlocked slot is empty', R: BASE7 },
  { id: 'defence', deal: 'slots', status: 'candidate', name: 'Defence', rule: 'Base plus Guard, Gate shield, Barricade and Trap in the pool; guards stand at the gate and all rush out when the line crosses your raid line',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade', 'trap'], line: { guardMode: 'post' }, post: { start: 2 } }) },   // start 2: the lab's pick between 1 and 2 (CHANGES)
  { id: 'charge', deal: 'slots', status: 'candidate', name: 'Charge', rule: 'Base plus: each of your guards pushes 2 harder while you hold 5 energy or more',
    R: merge(clone(BASE7), { charge: { at: [5, 5], plus: [2, 2] } }) },   // one threshold: +2 a guard at 5 energy or more (the lab's pick; CHANGES)
  { id: 'surge', deal: 'slots', status: 'candidate', name: 'Surge re-roll', rule: 'Base, but a Re-roll raises the price from 1 to 2 until a cool-down runs out; re-rolling inside it restarts it',
    R: merge(clone(BASE7), { slots: { surge: { high: 2, cool: 8 } } }) },   // cool 8: the lab's pick (CHANGES)
  { id: 'overcharge', deal: 'slots', status: 'candidate', name: 'Overcharge', rule: 'Base plus: a card whose cost you hold twice over plays its big version and spends double (Brute, Giant, Chargers, Spark)',
    R: merge(clone(BASE7), { over: { mult: 2, cards: { brute: { unit: { push: 5, hp: 70, dps: 2.5 } }, giant: { unit: { push: 13, hp: 110, dps: 5.5 } },
                                                          chargers: { count: 4, yank: 4, pin: 5, pinOut: 2 }, spark: { chain: 8, dmg: 50 } } } }) },
  // ROUND TWO (2026-11-24, after Baz played the five tabs): one tab with what he kept. Base plus Garrison, Gate shield and Barricade (no
  // Trap); post guards: one at the start, +1 a Garrison, at most four, each pushing 2; Barricade 2 s and a replay restarts it; the big
  // versions, each never worse on push than two normal plays; the Giant fixed (a rare that beats two Brutes). No Charge, no Surge.
  { id: 'round2', deal: 'slots', status: 'candidate', name: 'Round two', rule: 'Base plus Guard, Gate shield and Barricade; one guard at the gate, up to four, each pushing 2; a card whose cost you hold twice over plays its big version (Brute, Giant, Chargers, Spark)',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade'], line: { guardMode: 'post' }, post: { start: 1, max: 4, push: 2 },
                             cards: { barricade: { time: 2, reset: true, cost: 1 } }, units: { giant: { push: 7, hp: 100, dps: 3 } },
                             over: { mult: 2, cards: { brute: { unit: { push: 6, hp: 70, dps: 3 } }, giant: { unit: { push: 14, hp: 160, dps: 6 } },
                                                       chargers: { count: 2, yank: 8, pin: 5, pinOut: 2 }, spark: { chain: 8, dmg: 50 } } } }) },
  // ROUND THREE (2026-11-24, after Baz played round two): round two with the swing taken out. The Barricade is defence only (playable
  // only while you are raided; it holds while the line is on your half; 4 s); guards that are out also hit the biggest enemy unit at
  // the line; the Giant and the big Giant are milder. r3: true = the round-three targets (T8 to T11) are judged on this system.
  { id: 'round3', deal: 'slots', status: 'candidate', name: 'Round three', r3: true, rule: 'Round two, but the Barricade works only while you are raided, guards that are out also hit the biggest enemy unit (2 a second each), and the Giant and the big Giant are milder; Gate shield adds 20',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade'], line: { guardMode: 'post' }, post: { start: 1, max: 4, push: 2, dps: 2 },
                             cards: { barricade: { time: 4, reset: true, cost: 1, raid: true, half: true }, gshield: { hp: 20 } }, units: { giant: { push: 6, hp: 100, dps: 3 } },
                             over: { mult: 2, cards: { brute: { unit: { push: 6, hp: 70, dps: 3 } }, giant: { unit: { push: 12, hp: 130, dps: 5 } },
                                                       chargers: { count: 2, yank: 8, pin: 5, pinOut: 2 }, spark: { chain: 8, dmg: 50 } } } }) },
  // round three's second tab: the same, but a softer wall: each guard pushes 1.5 (four guards: 6, not 8); since the 2026-11-26 tweaks
  // (TWEAKS BY HAND in CHANGES, not measured) both tabs hit for 2 and add 20 with a Gate shield, so they differ only in the guards' push
  { id: 'round3b', deal: 'slots', status: 'candidate', name: 'Softer wall', r3: true, rule: 'Round three, but each guard pushes 1.5 (four guards push 6, not 8)',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade'], line: { guardMode: 'post' }, post: { start: 1, max: 4, push: 1.5, dps: 2 },
                             cards: { barricade: { time: 4, reset: true, cost: 1, raid: true, half: true }, gshield: { hp: 20 } }, units: { giant: { push: 6, hp: 100, dps: 3 } },
                             over: { mult: 2, cards: { brute: { unit: { push: 6, hp: 70, dps: 3 } }, giant: { unit: { push: 12, hp: 130, dps: 5 } },
                                                       chargers: { count: 2, yank: 8, pin: 5, pinOut: 2 }, spark: { chain: 8, dmg: 50 } } } }) },
  // ROUND FOUR (2026-11-30): round three with the big versions switched off (over: null), nothing else changed; and the lab's lighter
  // wall beside it: at most three guards, each pushing 1.5, and Gate shield back to +10 (ROUND FOUR in the header). In SHIP since 2026-11-30.
  // RALLY (2026-12-01): on both, Rally counts the guards' push toward its bonus (still x2, still at most +6) and lasts 6 s (RALLY in the header).
  // QUICK MARCH (2026-12-01): on both, Quick march lasts 6 s too (10 elsewhere); one more field in the same cards override (QUICK MARCH in the header).
  // GUARD (2026-12-04): on both, the Garrison card (shown to players as "Guard") costs 3 (2 elsewhere); not measured (GUARD in the header).
  // TIME UP (2026-12-04): on both, a match that reaches the time cap is decided by gate HP alone (capBy 'hp'); the Gate shield no longer counts there; not measured (TIME UP in the header).
  // BARRICADE (2026-12-08): on both, the Barricade is a wall at the edge of your zone: cost 2, any time, 4 s, a raid slid back to it (shove; not measured: BARRICADE in the header).
  // NO TIME LIMIT (2026-12-08): on both, the cap is a 10:00 safety stop (open), gate fire x2 at 1:00 and +1 every minute after, the bots plan on 2:00 (botSpan, botLeast; not measured: NO TIME LIMIT in the header).
  // GUARDS STOP AT THE MIDDLE (2026-12-08): on both, guards work on your own half only and a lead that leans on them stops at the middle (post.half; not measured: GUARDS STOP AT THE MIDDLE in the header).
  // THE GATE STOP (2026-12-09, moved from 15 to 10 the same day): on both, a side's towers stop 10 lanes from their own gate (tower.stop) and the line stops 12 short of them (line.min 22, line.max 78; not measured: THE GATE STOP AT 10 in the header).
  // BOMBARD (2026-12-09): on both, the climbing gate damage is gone (late: null) and the pool deals Bombard, twelve cards (cards.bombard: tower fire on their gate x2 for 6 s, cost 3; BOMBARD in the header).
  // GUARDS PUSH 1.5 (2026-12-09): round4 only: each guard pushes 1.5 (post.push, was 2; four guards push 6, not 8); round4b already did, so it now differs from round4 by its three guards and Gate shield +10 (GUARDS PUSH 1.5 in the header).
  // SHIELD 15, GUARD 2, QUICK MARCH 2 (2026-12-10): round4: Gate shield adds 15 (cards.gshield.hp, was 20); on both, the Guard card costs 2 (cards.garrison.cost, was 3) and Quick march costs 2 (cards.march.cost, was 3); round4b keeps its Gate shield of 10 (SHIELD 15, GUARD 2, QUICK MARCH 2 in the header).
  { id: 'round4', deal: 'slots', status: 'candidate', name: 'Round four', r3: true, rule: 'Round three with no big versions: every card plays at its normal size; Rally also doubles your guards\' push (still at most +6) and lasts 6 s; Quick march lasts 6 s; Gate shield adds 15; the Guard card and Quick march cost 2; the Barricade is a wall at the edge of your zone for 4 s that shoves a raid back to it, playable any time for 2; Bombard doubles your towers\' fire on their gate for 6 s, playable any time for 3; there is no time limit; each guard pushes 1.5 and works on your own half only and stops at the middle; a side\'s towers stop 10 lanes from their own gate and the line stops 12 short of them',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade', 'bombard'], line: { guardMode: 'post', min: 22, max: 78 }, post: { start: 1, max: 4, push: 1.5, dps: 2, half: true },
                             cards: { barricade: { cost: 2, time: 4, reset: true, raid: false, half: false, shove: { speed: 100, inset: 1 } }, gshield: { hp: 15 }, rally: { guards: true, time: 6 }, march: { time: 6, cost: 2 }, garrison: { cost: 2 } }, units: { giant: { push: 6, hp: 100, dps: 3 } },
                             over: null, capBy: 'hp', timeCap: 600, open: true, late: null, botSpan: 120, botLeast: 30, tower: { stop: 10 } }) },
  { id: 'round4b', deal: 'slots', status: 'candidate', name: 'Lighter wall', r3: true, rule: 'Round four, but at most three guards and Gate shield adds 10; a side\'s towers stop 10 lanes from their own gate and the line stops 12 short of them',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade', 'bombard'], line: { guardMode: 'post', min: 22, max: 78 }, post: { start: 1, max: 3, push: 1.5, dps: 2, half: true },
                             cards: { barricade: { cost: 2, time: 4, reset: true, raid: false, half: false, shove: { speed: 100, inset: 1 } }, gshield: { hp: 10 }, rally: { guards: true, time: 6 }, march: { time: 6, cost: 2 }, garrison: { cost: 2 } }, units: { giant: { push: 6, hp: 100, dps: 3 } },
                             over: null, capBy: 'hp', timeCap: 600, open: true, late: null, botSpan: 120, botLeast: 30, tower: { stop: 10 } }) },
  // ROUND FIVE (2026-12-14): round4 with three changes, all three the designer's: the pool deals the Meteor (thirteen cards, meteor last), Spark is a storm cloud (cards.spark.cloud { back 3, fwd 15, delay 0.3 }) and a buff played again starts its time again (buffs.mode 'refresh': Rally, Quick march and Overclock); not measured, the bots not re-fitted (ROUND FIVE in the header). In SHIP since 2026-12-14.
  // THE LOCK COSTS A RE-ROLL (2026-12-18): round5 only: slots.lockDeal 'empty', so while a card is locked new cards come only by a paid Re-roll (the designer's; not measured: THE LOCK COSTS A RE-ROLL in the header).
  { id: 'round5', deal: 'slots', status: 'candidate', name: 'Round five', r3: true, rule: 'Round four with four changes: the Meteor is dealt, Spark is a storm cloud, a buff played again starts its time again, and while a card is locked new cards come only by a Re-roll.',
    R: merge(clone(BASE7), { pool: [...POOL8, 'garrison', 'gshield', 'barricade', 'bombard', 'meteor'], line: { guardMode: 'post', min: 22, max: 78 }, post: { start: 1, max: 4, push: 1.5, dps: 2, half: true },
                             cards: { barricade: { cost: 2, time: 4, reset: true, raid: false, half: false, shove: { speed: 100, inset: 1 } }, gshield: { hp: 15 }, rally: { guards: true, time: 6 }, march: { time: 6, cost: 2 }, garrison: { cost: 2 }, spark: { cloud: { back: 3, fwd: 15, delay: 0.3 } } }, units: { giant: { push: 6, hp: 100, dps: 3 } },
                             over: null, capBy: 'hp', timeCap: 600, open: true, late: null, botSpan: 120, botLeast: 30, tower: { stop: 10 }, buffs: { mode: 'refresh' }, slots: { lockDeal: 'empty' } }) }
];
const CARD_IDS = ['brute', 'chargers', 'squad', 'rally', 'march', 'shield', 'upgrade', 'overclock', 'giant', 'spark', 'guards', 'archer', 'garrison', 'gshield', 'barricade', 'trap', 'bombard', 'meteor'];
const ARMY = ['brute', 'squad', 'giant', 'archer'];
const BUFFS = ['rally', 'march', 'shield', 'upgrade', 'overclock', 'guards', 'garrison', 'gshield', 'barricade', 'trap', 'bombard'];
const NEW_CARDS = ['garrison', 'gshield', 'barricade', 'trap'];
const RANK = { common: 1, uncommon: 2, rare: 3 };
const SYS = Object.fromEntries(SYSTEMS.map((x) => [x.id, x]));
let SHIP = ['base', 'round2', 'round3', 'round3b', 'round4', 'round4b', 'round5'];   // sheet 7's tabs since round four, 2026-11-30, and round5 since ROUND FIVE, 2026-12-14 (Base, round2, round3 and round3b = the "before" tabs; round4 and round4b = round four's two; slots6 is the reference: sheet 6 as played; defence, charge, surge and overcharge stay in SYSTEMS as history)

function rng(seed) {                     // mulberry32 (bots' noise)
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash32(a, b) {                  // a counter-based mixer: the deal streams are hash32(stream seed, draw number)
  let h = Math.imul((a >>> 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(((b >>> 0) + 0x7F4A7C15) >>> 0, 0xC2B2AE35);
  h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
  return h >>> 0;
}
function merge(dst, src) {
  for (const [k, v] of Object.entries(src || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) merge(dst[k], v); else dst[k] = clone(v);
  }
  return dst;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const dir = (si) => (si === 0 ? 1 : -1);
const gateX = (si, R) => (si === 0 ? 0 : R.lane);
const fromGate = (si, x, R) => (si === 0 ? x : R.lane - x);
const isFighter = (u) => u.kind === 'grunt' || u.kind === 'brute' || u.kind === 'giant';
const alive = (s) => { let n = 0; for (const u of s.units) if (u.kind !== 'charger') n += 1; return n; };
const streamGrunts = (s) => { let n = 0; for (const u of s.units) if (u.kind === 'grunt' && !u.card) n += 1; return n; };
const on = (m, s, b) => s.buff[b] > m.t + 1e-9;
function ev(m, type, side, extra) { const e = { t: +m.t.toFixed(2), type, side, ...extra }; m.events.push(e); return e; }

// ---- public helpers ----
const lineX = (m) => m.line;
const zoneOf = (m) => (m.line < m.R.zones[0] ? 0 : m.line > m.R.zones[1] ? 1 : -1);
const guardsOf = (m, side) => m.guards[side];
function depthOf(m, si) { const R = m.R; return clamp(si === 0 ? m.line - R.zones[1] : R.zones[0] - m.line, 0, R.tower.maxDepth); }
const fireMult = (m, s) => (s.level ? 1 + m.R.cards.upgrade.fire * s.level : 1);
// NO TIME LIMIT (2026-12-08): gate fire's late multiplier at time t: 1 before late.at, then late.mult, plus late.add every late.every s (only where late.every > 0)
// BOMBARD (2026-12-09): R.late null = no late rule: 1 at every t (m.late never becomes true, so lateNow is 1 too)
const lateAt = (R, t) => (!R.late || t < R.late.at - 1e-9 ? 1 : R.late.every > 0 ? R.late.mult + (R.late.add ?? 0) * Math.floor((t - R.late.at) / R.late.every + 1e-9) : R.late.mult);
const lateMult = (m) => lateAt(m.R, m.t);   // a pure function of m.t and m.R (no state of its own)
const lateNow = (m) => (m.late ? (m.R.late.every > 0 ? lateMult(m) : m.R.late.mult) : 1);   // what gate fire multiplies by; without late.every exactly the old `m.late ? late.mult : 1`
// BOMBARD (2026-12-09): side s's Bombard multiplies its towers' fire on the enemy gate (cards.bombard.mult) while it runs; 1 otherwise
const bombardMult = (m, s) => (on(m, s, 'bombard') ? m.R.cards.bombard.mult : 1);
function fireRate(m, side) {
  const T = m.R.tower, s = m.sides[side];
  return s.tower.state === 'fire' ? (T.gateDps + T.perDepth * depthOf(m, side)) * lateNow(m) * fireMult(m, s) * bombardMult(m, s) : 0;
}
const maxLevel = (R) => R.cards.upgrade.darts.length - 1;
const dartOf = (m, s) => (s.level ? m.R.cards.upgrade.darts[s.level] : m.R.tower.dart);
const shotsOf = (m, s) => 1 + (m.R.cards.upgrade.extra > 0 ? s.level : 0);   // darts a volley (2026-11-23): the first dart plus one extra a Tower upgrade level
// behind: lower gate HP, or equal HP and the line on your own half (the lab's ahead/behind split; S10 and the swing tables)
const behindOf = (m, si) => { const a = m.sides[si].hp, b = m.sides[1 - si].hp; return a < b - 1e-9 || (Math.abs(a - b) <= 1e-9 && fromGate(si, m.line, m.R) < 50); };

function spawn(m, s, kind, edge = 0, k = 0, speed, from, big) {     // from: lane x to spawn at (default the gate + 1); + 1.5 per extra unit; big (sheet 7): an Overcharge unit
  const R = m.R, U = R.units[kind], x = from === undefined ? gateX(s.i, R) + dir(s.i) * (1 + k * 1.5) : from + dir(s.i) * k * 1.5;
  const u = { id: m.nextId++, side: s.i, kind, x, hp: U.hp, maxHp: U.hp, push: U.push, dps: U.dps,
              speed: speed ?? U.speed, atLine: false, edge, lastAtk: -9, lastHit: null, born: m.t };
  if (kind === 'charger') u.yank = 0;
  if (big) u.big = true;
  s.units.push(u);
  ev(m, 'spawn', s.i, { id: u.id, kind, x: r1(u.x), edge: u.edge, ...(big ? { big: true } : {}) });
  return u;
}
// sheet 7: one side's push from its units at the line (Rally as sheet 6) plus `g` guards, each pushing gp
function sidePush(m, s, frontUnits, g, gp) {
  const R = m.R;
  let p = frontUnits.reduce((a, u) => a + u.push, 0);
  if (on(m, s, 'rally')) { const C = R.cards.rally; p = C.mode === 'double' ? p + Math.min(C.cap ?? 99, (C.guards ? p + g * gp : p) * ((C.mult ?? 2) - 1)) : p + Math.min(C.max, C.plus * frontUnits.filter((u) => u.push > 0).length); }   // double: at most +cap; guards (RALLY, 2026-12-01): the guards' push counts toward the bonus; mult: the share (absent = 2)
  return p + g * gp;
}
// what one guard pushes now: the Defence tab's post guards push post.push; sheet 6's guards push guardPush (+ the Charge tab's bonus for
// banked energy, + the cut Call the guards card)
function guardPushOf(m, s) {
  const R = m.R, L = R.line;
  if (L.guardMode === 'post') return R.post.push;
  let gp = L.guardPush + (on(m, s, 'guards') ? R.cards.guards.plus : 0);
  if (R.charge) gp += s.energy >= R.charge.at[1] - 1e-9 ? R.charge.plus[1] : s.energy >= R.charge.at[0] - 1e-9 ? R.charge.plus[0] : 0;
  return gp;
}
const chargeBonus = (R, energy) => (R.charge ? (energy >= R.charge.at[1] - 1e-9 ? R.charge.plus[1] : energy >= R.charge.at[0] - 1e-9 ? R.charge.plus[0] : 0) : 0);

// ---- the cards: data in RULES.cards, one small handler each ----
const sparkOrder = (line, order) => (order === 'big'
  ? (a, b) => (b.atLine - a.atLine) || (b.push - a.push) || (Math.abs(a.x - line) - Math.abs(b.x - line)) || (a.id - b.id)
  : (a, b) => Math.abs(a.x - line) - Math.abs(b.x - line) || a.id - b.id);
function sparkTargets(units, line, P) {
  return units.filter((u) => (isFighter(u) || (P.chargers && u.kind === 'charger')) && u.hp > 0 && Math.abs(u.x - line) <= P.reach + 1e-9).sort(sparkOrder(line, P.order)).slice(0, P.chain);
}
// SPARK CLOUD (2026-12-12; cards.spark.cloud { back, fwd, delay }, set by no system): the shadow of a cloud side si casts, read at the
// line `line`: `back` lanes on si's side of the line and `fwd` on the other, clamped to [0, lane]; its victims are every unit of the
// other side inside it (Chargers included, no limit), nearest the line first, ties by id (sheet 12's band and victimsOf)
const stormBand = (R, si, line, K) => ({ a: clamp(si === 1 ? line - K.fwd : line - K.back, 0, R.lane), b: clamp(si === 1 ? line + K.back : line + K.fwd, 0, R.lane) });
const stormVictims = (units, line, B) => units.filter((u) => u.hp > 0 && !u.gone && u.x >= B.a - 1e-9 && u.x <= B.b + 1e-9).sort((u, v) => Math.abs(u.x - line) - Math.abs(v.x - line) || u.id - v.id);
function unitCard(m, s, C, B) {                 // B (sheet 7, Overcharge): the card's big version { unit: { push, hp, dps } }, or nothing
  const R = m.R, U = B && B.unit ? { ...R.units[C.unit], ...B.unit } : R.units[C.unit], from = C.from === 'tower' ? s.tower.x : undefined, ids = [];
  for (let k = 0; k < C.count; k++) {
    if (alive(s) >= R.maxUnits) break;
    const u = spawn(m, s, C.unit, 0, k, U.speed, from, !!B);
    u.hp = u.maxHp = U.hp; u.push = U.push; u.dps = U.dps;
    if (C.unit === 'grunt') u.card = true;   // card grunts sit outside the stream's cap
    ids.push(u.id);
  }
  return ids;
}
function timed(m, s, b, secs, card, reset) {   // refresh: restart at secs; topup (round 2 option): add secs to what is left, at most capX x secs; reset (sheet 7 round two, Barricade): this card always restarts at secs
  const B = m.R.buffs || {}, left = Math.max(0, s.buff[b] - m.t);
  const until = B.mode === 'topup' && !reset ? m.t + Math.min(left + secs, (B.capX || 2) * secs) : m.t + secs;
  s.buff[b] = until; ev(m, 'buff', s.i, { card, until: r2(until), ...(left > 1e-9 ? { was: r2(left) } : {}) });
}
const bigOf = (m, c) => (m.R.over && m.R.over.cards[c]) || null;   // sheet 7: the card's big version on the Overcharge tab
// sheet 7: side s's Barricade holds the line now (cards.barricade.half, a measured variant: only while the line is on s's own half)
const barOn = (m, s) => on(m, s, 'barricade') && (!m.R.cards.barricade.half || fromGate(s.i, m.line, m.R) <= m.R.lane / 2 + 1e-9);
// round three: a held card that cannot be played now for a reason other than energy or the unit cap, or null. 'raid' = a raid-only
// Barricade (cards.barricade.raid) while the line is not inside your zone. The option then has playable false and needs: 'raid'.
const needOf = (m, s, c) => (c === 'barricade' && m.R.cards.barricade.raid && !m.R.cards.barricade.shove && m.zone !== s.i ? 'raid' : null);
// BARRICADE (2026-12-08, cards.barricade.shove): side si's wall, the lane T `inset` lanes outside si's zone, so the line on it is in
// neutral (side 0: zones[0] + inset; side 1: zones[1] - inset). The line short of T (toward si's gate) is on si's side of it.
const wallAt = (R, si) => (si === 0 ? R.zones[0] + R.cards.barricade.shove.inset : R.zones[1] - R.cards.barricade.shove.inset);
const shortOf = (R, si, x) => (si === 0 ? x < wallAt(R, si) - 1e-9 : x > wallAt(R, si) + 1e-9);
// how far toward si's gate a move from x may end while si's wall stands (side 0: the least lane, side 1: the most): T once the line is
// at or past it, else x itself (during the slide nothing moves it toward si's gate); none (-/+Infinity) without a wall up
const wallStop = (m, si, x) => (!on(m, m.sides[si], 'barricade') ? (si === 0 ? -Infinity : Infinity) : shortOf(m.R, si, x) ? x : wallAt(m.R, si));
const walled = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);   // x kept where both walls allow (lo: side 0's stop, hi: side 1's)
const EFFECT = {                                // (m, side, card data, big): big = true when the card was played charged (Overcharge)
  brute: (m, s, C, big) => unitCard(m, s, C, big ? bigOf(m, 'brute') : null),
  squad: (m, s, C) => unitCard(m, s, C),
  giant: (m, s, C, big) => unitCard(m, s, C, big ? bigOf(m, 'giant') : null),
  archer: (m, s, C) => unitCard(m, s, C),
  chargers(m, s, C, big) {
    const B = big ? bigOf(m, 'chargers') : null, n = B ? B.count : C.count;
    for (let k = 0; k < n; k++) {
      const u = spawn(m, s, 'charger', k % 2 ? 1 : -1, k, C.speed, undefined, !!B); u.yank = B ? B.yank : C.yank;
      if (B) { u.pin = B.pin; u.pinOut = B.pinOut; }
    }
  },
  spark(m, s, C, big) {
    const B = big ? bigOf(m, 'spark') : null, P = B ? { ...C, ...B } : C;
    if (P.cloud) {                              // SPARK CLOUD (2026-12-12; cards.spark.cloud, set by no system): a storm in the air until `at`; step strikes it (stormStrike) on the first tick at or after `at`
      const K = P.cloud, at = +(m.t + K.delay).toFixed(4);
      s.storms.push({ t: m.t, at, dmg: P.dmg });
      ev(m, 'storm', s.i, { at: +at.toFixed(2), dmg: P.dmg, back: K.back, fwd: K.fwd });
      return;
    }
    const f = m.sides[1 - s.i], hits = sparkTargets(f.units, m.line, P);
    for (const u of hits) { u.hp -= P.dmg; u.lastHit = s.i; }
    ev(m, 'spark', s.i, { hits: hits.map((u) => ({ id: u.id, x: r1(u.x) })), ...(B ? { big: true, dmg: P.dmg } : {}) });
  },
  // sheet 7, the Defence tab's four
  garrison(m, s) { const was = s.garrison; s.garrison = Math.min(m.R.post.max, was + 1); ev(m, 'garrison', s.i, { count: s.garrison, was }); },
  gshield(m, s, C) { s.shield = +(s.shield + C.hp).toFixed(6); ev(m, 'shield', s.i, { amount: C.hp, shield: r2(s.shield) }); },
  barricade(m, s, C) {
    if (m.zone === 1 - s.i) s.lab.barOff = (s.lab.barOff || 0) + 1;   // lab: a Barricade played while raiding (the line inside their zone)
    return timed(m, s, 'barricade', C.time, 'barricade', !!C.reset);
  },
  trap(m, s) { s.trap = true; ev(m, 'trapSet', s.i, { private: true }); },
  bombard: (m, s, C) => timed(m, s, 'bombard', C.time, 'bombard', !!C.reset),   // BOMBARD (2026-12-09): made as the Barricade's is (the public buff event; reset: a replay restarts the time)
  meteor(m, s, C) {                             // METEOR (2026-12-12): a cast in the air until `at`; step lands it (castLand) on the first tick at or after `at`
    const at = +(m.t + C.fly).toFixed(4);
    s.casts.push({ t: m.t, at, dmg: C.dmg });
    ev(m, 'meteor', s.i, { at: +at.toFixed(2), dmg: C.dmg });
  },
  rally: (m, s, C) => timed(m, s, 'rally', C.time, 'rally'),
  march: (m, s, C) => timed(m, s, 'march', C.time, 'march'),
  shield: (m, s, C) => timed(m, s, 'shield', C.time, 'shield'),
  guards: (m, s, C) => timed(m, s, 'guards', C.time, 'guards'),
  upgrade(m, s, C) {
    const was = s.level; s.level = Math.min(maxLevel(m.R), s.level + 1);
    ev(m, 'upgrade', s.i, { level: s.level, was, dart: dartOf(m, s), fire: r2(fireMult(m, s)), shots: shotsOf(m, s) });
  },
  overclock(m, s, C) {
    if (C.mode === 'time') return timed(m, s, 'oc', C.time, 'overclock');
    const Y = SYS[m.system];
    const B = m.R.buffs || {}, top = B.mode === 'topup', cx = C.capX ?? B.capX ?? 2;   // round 3: Overclock's own top-up cap (capX)
    if (Y.deal === 'slots' || Y.deal === 'energy') s.ocEnergy = top ? Math.min(s.ocEnergy + C.energy, cx * C.energy) : C.energy;
    else s.ocNext = top ? Math.min(s.ocNext + C.next, cx * C.next) : C.next;
    ev(m, 'buff', s.i, { card: 'overclock', next: Y.deal === 'slots' || Y.deal === 'energy' ? C.energy : C.next });
  }
};
// METEOR (2026-12-12): one cast of side s lands on gate f for amt, as a tower shot at depth 0 does: a running Shield card of f blocks
// it, a Gate shield soaks it first, the rest reaches HP; the caster's dealt and the open raid's dmg (when s is the raider) as for a
// shot; gateHit with cast: true. Lab: castDmg (all of it: blocked and soaked included) and castBroke (this cast took f from above 0 to 0)
function castLand(m, s, f, amt) {
  const was = f.hp, raid = m.stats.open && m.stats.open.a === s.i ? m.stats.open : null;
  s.lab.castDmg = (s.lab.castDmg || 0) + amt;
  if (on(m, f, 'shield')) { f.lab.blocked += amt; ev(m, 'gateHit', s.i, { gate: f.i, amount: 0, hp: r2(Math.max(0, f.hp)), depth: 0, blocked: r2(amt), cast: true }); return; }
  if (f.shield > 1e-9) {
    const soaked = Math.min(f.shield, amt), through = amt - soaked;
    f.shield = f.shield - soaked <= 1e-9 ? 0 : +(f.shield - soaked).toFixed(6); f.lab.soaked += soaked;
    f.hp -= through; s.dealt += amt;
    if (raid) raid.dmg += through;
    ev(m, 'gateHit', s.i, { gate: f.i, amount: r2(through), hp: r2(Math.max(0, f.hp)), depth: 0, soaked: r2(soaked), shield: r2(f.shield), cast: true });
  } else {
    f.hp -= amt; s.dealt += amt;
    if (raid) raid.dmg += amt;
    ev(m, 'gateHit', s.i, { gate: f.i, amount: r2(amt), hp: r2(Math.max(0, f.hp)), depth: 0, cast: true });
  }
  if (was > 0 && f.hp <= 0) f.lab.castBroke = true;
}
// SPARK CLOUD (2026-12-12): one storm of side s strikes now: the band read at the line as it stands (stormBand with the rules' cloud),
// every unit of side f inside it loses the storm's dmg (lastHit = s), then spark { hits, cloud: true, a, b } (a and b to 1 decimal, as x)
function stormStrike(m, s, f, c) {
  const B = stormBand(m.R, s.i, m.line, m.R.cards.spark.cloud), hits = stormVictims(f.units, m.line, B);
  for (const u of hits) { u.hp -= c.dmg; u.lastHit = s.i; }
  ev(m, 'spark', s.i, { hits: hits.map((u) => ({ id: u.id, x: r1(u.x) })), cloud: true, a: r1(B.a), b: r1(B.b) });
}

// ---- dealing: each side draws from its own counter-based stream (hash32(dealSeed, dealN)); `same` gives both sides one stream ----
function dealDraw(s) { const x = hash32(s.dealSeed, s.dealN); s.dealN += 1; return x / 4294967296; }
// not dealt: a Tower upgrade at max level; (sheet 7) a Garrison with every post filled; a Trap while yours is armed
const dealable = (m, s, c) => !(c === 'upgrade' && !m.R.cards.upgrade.atMax && s.level >= maxLevel(m.R)) && !(c === 'garrison' && s.garrison >= m.R.post.max) && !(c === 'trap' && s.trap);
// sheet 7: a card's deal weight. Gate shield's depends on how whole your gate is: (gate HP + shield) / full gate HP
function weightOf(R, c, hp, shield) {
  const C = R.cards[c];
  if (C.byHp) { const f = (hp + shield) / R.gateHp; return f >= C.byHp.full - 1e-9 ? C.byHp.w[0] : f < C.byHp.low - 1e-9 ? C.byHp.w[2] : C.byHp.w[1]; }
  return C.weight ?? R.rarity[C.rarity];
}
function drawCard(m, s, exclude, boost = 1) {   // one weighted draw (exactly one number from the stream); null when nothing is left
  const R = m.R, list = [], ws = [];
  let tot = 0;
  for (const c of R.pool) {
    if (exclude.includes(c) || !dealable(m, s, c)) continue;
    const C = R.cards[c];
    let w = weightOf(R, c, s.hp, s.shield);
    if (C.rarity !== 'common') w *= boost;
    if (w > 0) { list.push(c); ws.push(w); tot += w; }
  }
  const x = dealDraw(s) * tot;
  if (!list.length) return null;
  let acc = 0;
  for (let k = 0; k < list.length; k++) { acc += ws[k]; if (x < acc) return list[k]; }
  return list[list.length - 1];
}
// lab counters (plain data in the side; nothing reads them in play): seen = a card left your options (taken or not; [ahead, behind]),
// took = it was taken, pairs[a][b] = a was taken while b was also on offer
function labPass(m, s, cards) {
  const L = s.lab, b = behindOf(m, s.i) ? 1 : 0;
  for (const c of cards) if (c) (L.seen[c] ||= [0, 0])[b] += 1;
}
function labTake(m, s, c, over) {
  const L = s.lab, b = behindOf(m, s.i) ? 1 : 0;
  (L.seen[c] ||= [0, 0])[b] += 1; (L.took[c] ||= [0, 0])[b] += 1;
  const p = (L.pairs[c] ||= {});
  for (const o of over) if (o) p[o] = (p[o] || 0) + 1;
}
const ocRate = (m, s) => (on(m, s, 'oc') ? m.R.cards.overclock.mult : 1);
const cycleOf = (m, s, len) => len - (s.ocNext > 0 ? m.R.cards.overclock.sooner : 0);

// the energy resource (base5 and slots)
function energyPre(m, s) {
  const E = m.R.energy, before = s.energy;
  const k = on(m, s, 'oc') || s.ocEnergy > 1e-9 ? m.R.cards.overclock.mult : 1;
  s.energy = Math.min(E.cap, s.energy + m.R.dt / E.every * k);
  if (s.ocEnergy > 1e-9) s.ocEnergy = Math.max(0, s.ocEnergy - (s.energy - before));
}
const wasteIn = (m, s) => Math.max(0, (m.R.energy.cap - s.energy) * m.R.energy.every);

// a unit card with no room (capRefuse): refused, not spent. running = what a replay of a timed buff would cut short (s left, or charges)
const isFull = (m, s, c) => !!(m.R.fix && m.R.fix.capRefuse && m.R.cards[c].unit && alive(s) >= m.R.maxUnits);
function runningOf(m, s, c) {
  if (c === 'rally' || c === 'march' || c === 'barricade' || c === 'bombard') { const left = s.buff[c] - m.t; return left > 1e-9 ? +left.toFixed(2) : 0; }
  if (c === 'overclock') return m.R.cards.overclock.mode === 'time' ? Math.max(0, +(s.buff.oc - m.t).toFixed(2)) : (SYS[m.system].deal === 'slots' || SYS[m.system].deal === 'energy' ? +s.ocEnergy.toFixed(2) : s.ocNext);
  return 0;
}
const DEAL = {
  energy: {                                     // base5: every pool card face up, paid with energy
    init(m, s) { s.energy = m.R.energy.start; },
    pre: energyPre,
    options: (m, s) => m.R.pool.map((c, k) => ({ card: c, slot: k, cost: m.R.cards[c].cost, playable: s.energy >= m.R.cards[c].cost - 1e-9 })),
    play(m, s, c, how) {
      const cost = m.R.cards[c].cost;
      if (s.energy < cost - 1e-9) return false;
      s.energy -= cost;
      return fire(m, s, c, how, { cost, energy: r2(s.energy) });
    }
  },
  clock: {                                      // pick2, keep, ride, same, spin
    init(m, s) { s.clock = 0; s.offer = null; s.offerT = 0; s.kept = null; s.rolls = 0; s.banked = 0; s.rollAt = null; },
    pre(m, s) {
      const K = m.R.clock, Y = SYS[m.system];
      if (!s.offer && s.rollAt !== null && s.rollAt !== undefined && m.t >= s.rollAt - 1e-9) { s.rollAt = null; newOffer(m, s); }   // ride: the rolled offer
      if (s.offer) s.offerT = +(s.offerT + m.R.dt).toFixed(4);
      if (s.offer && K.stop && !Y.spin) return;                 // stop: the offer waits and the clock stops
      s.clock = +(s.clock + m.R.dt * ocRate(m, s)).toFixed(4);
      const cyc = cycleOf(m, s, K.every);
      if (s.clock >= cyc - 1e-9) {
        if (s.ocNext > 0) s.ocNext -= 1;
        s.clock = K.stop ? 0 : Math.max(0, +(s.clock - cyc).toFixed(4));
        // bank (never-stopping clock): while an offer waits, up to `bank` further deals wait behind it (drawn when they come up);
        // with the bank full, the waiting offer is replaced
        if (s.offer && !Y.spin && !K.stop && s.banked < (K.bank || 0)) { s.banked += 1; ev(m, 'banked', s.i, { n: s.banked, private: true }); }
        else { s.rollAt = null; newOffer(m, s); }
      }
    },
    options: (m, s) => (s.offer ? s.offer.map((c, k) => ({ card: c, slot: k, cost: 0, playable: !isFull(m, s, c), running: runningOf(m, s, c) })) : []),
    play(m, s, c, how) {
      if (!s.offer || !s.offer.includes(c)) return false;
      const over = s.offer.filter((x) => x !== c);
      endOffer(m, s, c, 'taken');
      s.offer = null; s.rolls = 0;
      if (m.R.clock.stop) s.clock = 0;
      fire(m, s, c, how, { over });
      if (s.banked > 0) { s.banked -= 1; s.rollAt = null; newOffer(m, s); }      // the banked deal comes up at once
      return true;
    }
  },
  slots: {
    init(m, s) { s.energy = m.R.energy.start; s.slots = new Array(m.R.slots.n).fill(null); s.fillT = new Array(m.R.slots.n).fill(0); s.lock = -1; s.surgeUntil = 0; refill(m, s, 'start'); },
    pre(m, s) {
      energyPre(m, s);
      const F = m.R.slots.fill;
      if (F > 0) for (let k = 0; k < s.slots.length; k++) {
        if (s.slots[k]) continue;
        s.fillT[k] = +(s.fillT[k] + m.R.dt).toFixed(4);
        if (s.fillT[k] >= F - 1e-9) { const c = drawCard(m, s, s.slots.filter(Boolean)); s.slots[k] = c; s.fillT[k] = 0; ev(m, 'slotFill', s.i, { slot: k, card: c, private: true }); }
      }
    },
    // cost = what a tap would spend now (Overcharge: double once you hold double, and then `big`); bigAt = the energy at which this card
    // turns big (cards with a big version only); locked = this slot holds the lock (lock systems)
    options: (m, s) => s.slots.map((c, k) => {
      if (!c) return null;
      const cost = costNow(m, s, c), B = bigOf(m, c), need = needOf(m, s, c);   // need (round three): 'raid' = a raid-only Barricade outside a raid
      return { card: c, slot: k, cost, playable: s.energy >= cost - 1e-9 && !isFull(m, s, c) && !need, running: runningOf(m, s, c),
               ...(B ? { big: isBig(m, s, c), bigAt: m.R.cards[c].cost * m.R.over.mult } : {}), ...(m.R.slots.lock ? { locked: s.lock === k } : {}), ...(need ? { needs: need } : {}) };
    }).filter(Boolean),
    play(m, s, c, how) {
      const k = s.slots.indexOf(c), big = k >= 0 && isBig(m, s, c), cost = k >= 0 ? costNow(m, s, c) : 0;
      if (k < 0 || s.energy < cost - 1e-9 || needOf(m, s, c)) return false;   // round three: a raid-only Barricade outside a raid is refused
      s.energy -= cost;
      const over = s.slots.filter((x) => x && x !== c);
      labTake(m, s, c, over);                   // the others stay in their slots (counted when they leave)
      s.slots[k] = null; s.fillT[k] = 0;
      if (s.lock === k) s.lock = -1;            // sheet 7: playing the locked card frees the lock
      if (big) (s.lab.bigs ||= {})[c] = (s.lab.bigs[c] || 0) + 1;
      fire(m, s, c, how, { cost, energy: r2(s.energy), over, ...(big ? { big: true } : {}) });
      autoDeal(m, s);                           // the auto deal (2026-11-23): after the card fired, so a Tower upgrade to max is not dealt again
      return true;
    }
  },
  belt: {
    init(m, s) {
      const B = m.R.belt; s.belt = []; s.beltT = 0; s.ready = 0; s.pclock = 0; s.readyAt = null;
      for (let k = 0; k < B.n; k++) s.belt.push({ card: drawCard(m, s, s.belt.map((x) => x.card)), born: -(B.n - 1 - k) * B.every });
      ev(m, 'belt', s.i, { cards: s.belt.map((x) => x.card), private: true });
    },
    pre(m, s) {
      const B = m.R.belt;
      s.beltT = +(s.beltT + m.R.dt).toFixed(4);
      if (s.beltT >= B.every - 1e-9) {
        s.beltT = Math.max(0, +(s.beltT - B.every).toFixed(4));
        const k = beltNext(s), out = s.belt[k].card;
        if (out) labPass(m, s, [out]);
        const c = drawCard(m, s, s.belt.filter((x, j) => j !== k).map((x) => x.card).filter(Boolean));
        s.belt[k] = { card: c, born: m.t };
        ev(m, 'belt', s.i, { slot: k, card: c, out, private: true });
      }
      if (s.ready < B.bank) {
        s.pclock = +(s.pclock + m.R.dt * ocRate(m, s)).toFixed(4);
        const cyc = cycleOf(m, s, B.clock);
        if (s.pclock >= cyc - 1e-9) { if (s.ocNext > 0) s.ocNext -= 1; s.pclock = 0; s.ready += 1; s.readyAt = m.t; }
      }
    },
    options: (m, s) => s.belt.map((x, k) => (x.card ? { card: x.card, slot: k, cost: 0, playable: s.ready >= 1 && !isFull(m, s, x.card), running: runningOf(m, s, x.card) } : null)).filter(Boolean),
    play(m, s, c, how) {
      const k = s.belt.findIndex((x) => x.card === c);
      if (k < 0 || s.ready < 1) return false;
      const over = s.belt.filter((x) => x.card && x.card !== c).map((x) => x.card);
      labTake(m, s, c, over);
      s.ready -= 1; s.readyAt = s.ready ? m.t : null;
      s.belt[k] = { card: null, born: m.t };
      return fire(m, s, c, how, { over });
    }
  }
};
const beltNext = (s) => { let k = s.belt.findIndex((x) => !x.card); if (k >= 0) return k; k = 0; for (let j = 1; j < s.belt.length; j++) if (s.belt[j].born < s.belt[k].born) k = j; return k; };
// sheet 7, Overcharge: a card with a big version turns big once you hold over.mult x its cost; a tap then plays big and spends that much
function isBig(m, s, c) { const B = bigOf(m, c); return !!B && s.energy >= m.R.cards[c].cost * m.R.over.mult - 1e-9; }
function costNow(m, s, c) { return isBig(m, s, c) ? m.R.cards[c].cost * m.R.over.mult : m.R.cards[c].cost; }
function refill(m, s, why) {                    // slots: every slot but the locked one gets a new card (all held cards different)
  const keep = s.lock >= 0 && s.slots[s.lock] ? s.lock : -1, got = keep >= 0 ? [s.slots[keep]] : [];
  for (let k = 0; k < s.slots.length; k++) { if (k === keep) continue; const c = drawCard(m, s, got); got.push(c); s.slots[k] = c; s.fillT[k] = 0; }
  ev(m, 'deal', s.i, { cards: [...s.slots], why, ...(keep >= 0 ? { kept: keep } : {}), private: true });
}
// the auto deal: new cards for every unlocked slot once none of them holds a card (sheet 6: all three played; sheet 7: the locked card stays)
const needDeal = (m, s) => m.R.slots.auto && !s.slots.some((c, k) => c && (m.R.slots.lockDeal === 'empty' || k !== s.lock));
function autoDeal(m, s) { if (needDeal(m, s)) refill(m, s, 'auto'); }
// sheet 7: lock / unlock one held card. { type: 'lock', slot }: the slot holding the lock = unlock; another held slot = the lock moves there;
// slot -1 = unlock. Free and instant. Locking your last other-than-empty card leaves every unlocked slot empty, so new cards are dealt
// (with slots.lockDeal 'empty', round5 since 2026-12-18, a card is still held, so nothing is dealt).
function lockSlot(m, s, k) {
  if (SYS[m.system].deal !== 'slots' || !m.R.slots.lock) return false;
  if (k === -1) { if (s.lock < 0) return false; s.lock = -1; ev(m, 'lock', s.i, { slot: -1, card: null, private: true }); return true; }
  if (!Number.isInteger(k) || k < 0 || k >= s.slots.length || !s.slots[k]) return false;
  s.lock = s.lock === k ? -1 : k;
  if (s.lock >= 0) { s.lab.locks = (s.lab.locks || 0) + 1; (s.lab.lockCard ||= {})[s.slots[k]] = (s.lab.lockCard[s.slots[k]] || 0) + 1; }
  ev(m, 'lock', s.i, { slot: s.lock, card: s.lock >= 0 ? s.slots[k] : null, private: true });
  if (s.lock >= 0 && needDeal(m, s)) { s.lab.skips = (s.lab.skips || 0) + 1; refill(m, s, 'auto'); }
  return true;
}
function newOffer(m, s) {
  const Y = SYS[m.system], boost = Y.ride ? m.R.ride.mult ** s.rolls : 1;
  if (s.offer) {                                // never-stopping clock: an untaken offer is replaced
    const old = s.offer;
    endOffer(m, s, null, 'replaced');
    if (Y.keep) s.kept = { card: old[old.length - 1], passes: 1 };   // the newest card stays, the older one leaves
  }
  if (Y.spin) {
    const c = drawCard(m, s, []);
    labTake(m, s, c, []);
    return fire(m, s, c, {}, { spin: true });
  }
  let offer;
  if (Y.keep && s.kept) offer = [s.kept.card, drawCard(m, s, [s.kept.card], boost)];
  else { const a = drawCard(m, s, [], boost); offer = [a, drawCard(m, s, [a], boost)]; }
  s.offer = offer; s.offerT = 0;
  ev(m, 'deal', s.i, { cards: [...offer], private: true, ...(Y.keep && s.kept ? { kept: s.kept.card } : {}) });
}
function endOffer(m, s, taken, why) {
  const Y = SYS[m.system], offer = s.offer;
  if (taken) { labTake(m, s, taken, offer.filter((x) => x !== taken)); labPass(m, s, offer.filter((x) => x !== taken)); } else labPass(m, s, offer);
  if (Y.keep && taken) {
    const other = offer.find((x) => x !== taken), passes = (s.kept && s.kept.card === other ? s.kept.passes : 0) + 1;
    s.kept = passes >= m.R.keep.passes ? null : { card: other, passes };
  }
  if (why !== 'taken') ev(m, 'offerGone', s.i, { cards: [...offer], why, private: true });
}
function roll(m, s) {                           // ride: discard the offer; a new one `delay` s later with rarer cards likelier
  const Y = SYS[m.system], RR = m.R.ride;
  if (!Y.ride || !s.offer || s.rolls >= RR.max) return false;
  endOffer(m, s, null, 'rolled');
  s.offer = null; s.rolls += 1; s.lab.rolls = (s.lab.rolls || 0) + 1;
  ev(m, 'roll', s.i, { n: s.rolls, boost: r2(RR.mult ** s.rolls), private: true });
  if (s.banked > 0) { s.banked -= 1; newOffer(m, s); return true; }   // a banked deal comes up at once (rarer)
  if (RR.delay <= 1e-9) { newOffer(m, s); return true; }
  s.rollAt = +(m.t + RR.delay).toFixed(4);     // round 2: the rolled offer comes delay s later (real time) or at the next clock fill,
  return true;                                 // whichever is first; the regular clock is untouched
}
// the Re-roll's price now: sheet 6 `each` per held card; sheet 7 a flat price; the Surge tab: `surge.high` while its cool-down runs
const surgeLeft = (m, s) => (m.R.slots.surge ? Math.max(0, +(s.surgeUntil - m.t).toFixed(4)) : 0);
const rerollCost = (m, s) => { const Sl = m.R.slots; return Sl.surge && s.surgeUntil > m.t + 1e-9 ? Sl.surge.high : Sl.flat > 0 ? Sl.flat : Sl.each * s.slots.filter(Boolean).length; };
function reroll(m, s) {
  if (SYS[m.system].deal !== 'slots') return false;
  const cost = rerollCost(m, s);
  if (s.energy < cost - 1e-9) return false;
  s.energy -= cost; s.lab.rerolls = (s.lab.rerolls || 0) + 1; if (cost > 0) s.lab.paid = (s.lab.paid || 0) + 1;
  s.lab.rerollE = (s.lab.rerollE || 0) + cost;
  labPass(m, s, s.slots.filter((c, k) => c && k !== s.lock));
  ev(m, 'reroll', s.i, { cost, energy: r2(s.energy) });
  if (m.R.slots.surge) s.surgeUntil = +(m.t + m.R.slots.surge.cool).toFixed(4);   // Surge: the price is high until the cool-down runs out; this Re-roll restarts it
  refill(m, s, 'reroll');
  return true;
}
function fire(m, s, c, how, extra) {            // the shared card engine: announce, then the card comes out (or a lab blank)
  const Y = SYS[m.system], C = m.R.cards[c];
  const hid = !!C.hidden;                       // sheet 7 (Trap): the public event and `last` carry no card name; the private offerTaken does
  s.last = { what: hid ? 'hidden' : c, t: m.t }; s.played[c] = (s.played[c] || 0) + 1;
  if (s.lab.first[c] === undefined) s.lab.first[c] = m.t;
  const raid = m.stats.open;                    // lab: cards a side plays while it is being raided
  if (raid && raid.a === 1 - s.i) raid.def[c] = (raid.def[c] || 0) + 1;
  if (Y.deal === 'energy') ev(m, 'cardPlayed', s.i, { card: c, ...extra });           // base5: sheet 5's event exactly
  else if (m.R.fix && m.R.fix.private) {        // round 2: public = card, rarity, cost (slots); what else was on offer is private
    const { over, energy, cost, ...rest } = extra;
    if (hid) ev(m, 'cardPlayed', s.i, { hidden: true, ...(cost !== undefined ? { cost } : {}), ...(how && how.blank ? { blank: true } : {}) });
    else ev(m, 'cardPlayed', s.i, { card: c, rarity: C.rarity, ...(cost !== undefined ? { cost } : {}), ...rest, ...(how && how.blank ? { blank: true } : {}) });
    if (over) ev(m, 'offerTaken', s.i, { card: c, over, ...(energy !== undefined ? { energy } : {}), private: true });
  } else ev(m, 'cardPlayed', s.i, { card: c, rarity: C.rarity, ...extra, ...(how && how.blank ? { blank: true } : {}) });
  if (!(how && how.blank)) EFFECT[c](m, s, C, !!(extra && extra.big));
  return true;
}
function whyNot(m, side, card) {
  if (m.over) return 'over';
  if (!m.R.pool.includes(card)) return 'card';
  const o = DEAL[SYS[m.system].deal].options(m, m.sides[side]).find((x) => x.card === card);
  return !o ? 'notOffered' : o.playable ? null : isFull(m, m.sides[side], card) ? 'full' : o.needs ? o.needs : SYS[m.system].deal === 'belt' ? 'clock' : 'energy';   // round three: 'raid' (o.needs) comes before 'energy'
}

// ---- setup, input ----
function mkSide(m, i) {
  const R = m.R, stop = R.tower.stop || 1, x0 = clamp(m.line - dir(i) * R.tower.follow, stop, R.lane - stop);   // THE GATE STOP (2026-12-09): tower.stop (absent, null or 0: 1)
  const s = { i, hp: m.mods.gateHp?.[i] ?? R.gateHp, units: [], gruntT: R.grunt.every, tower: { x: x0, state: 'shoot', cd: 0, gcd: 0 },
              inputs: 0, refused: 0, dealt: 0, yanks: 0, towerTime: { shoot: 0, fire: 0 }, last: null, played: {},
              level: 0, buff: { rally: 0, march: 0, shield: 0, guards: 0, oc: 0, barricade: 0, bombard: 0 }, ocNext: 0, ocEnergy: 0,   // bombard (BOMBARD, 2026-12-09): until when its Bombard runs
              // sheet 7: garrison = guards at the gate (post mode); guardOut / guardHomeAt = they are out, and when they go home;
              // shield = the Gate shield layer; trap = one is armed; sprung = traps that went off
              garrison: R.post.start, guardOut: false, guardHomeAt: null, shield: 0, trap: false, sprung: 0, guardAtk: -9,   // guardAtk (round three): the last guardHit beat
              casts: [],                                // METEOR (2026-12-12): this side's Meteors in the air, { t (cast), at (lands), dmg }, in cast order; on every system, empty where none is cast
              storms: [],                               // SPARK CLOUD (2026-12-12): this side's Spark clouds in the air, { t (cast), at (strikes), dmg }, in cast order; on every system, empty where none is cast
              dealSeed: m.dealSeeds[i], dealN: 0, lab: { seen: {}, took: {}, pairs: {}, first: {}, blocked: 0, eSum: 0, eMax: 0, e5: 0, e8: 0, soaked: 0, blockedYanks: 0, barT: 0, deadT: 0, deadN: 0, dead: false } };   // deadT / deadN (round three, lab): seconds and times every held card needed a raid that was not on
  for (const c of R.pool) s.played[c] = 0;
  DEAL[SYS[m.system].deal].init(m, s);
  return s;
}
function create({ system = 'base', seed = 1, mods = {} } = {}) {
  const sys = SYS[system];
  if (!sys) throw new Error('unknown system ' + system);
  const R = merge(merge(clone(RULES), sys.R), mods.R || {});
  const base = (mods.dealSeed ?? seed) >>> 0;
  let dealSeeds = sys.same ? [hash32(base, 3), hash32(base, 3)] : [hash32(base, 1), hash32(base, 2)];
  if (mods.swapDeals) dealSeeds = [dealSeeds[1], dealSeeds[0]];
  const m = { system, seed, botSeed: mods.botSeed ?? seed, dealSeeds, R, mods, t: 0, tick: 0, line: R.line.start, push: [0, 0], guards: [0, 0], zone: -1,
              late: false, over: null, events: [], nextId: 1, sides: [], pinned: [0, 0],
              stats: { raids: [0, 0], maxMove: 0, marks: {}, pinT: [0, 0], raidLog: [], open: null } };   // raidLog (lab): { a (the raider), t0, t1, deep, end 'out'|'gate'|'time', trap, def { card: n } }
  m.zone = zoneOf(m);
  m.sides = [mkSide(m, 0)]; m.sides.push(mkSide(m, 1));
  return m;
}
function input(m, side, action) {
  if (m.over || !action || typeof action !== 'object' || (side !== 0 && side !== 1)) return false;
  const s = m.sides[side], Y = SYS[m.system];
  let ok = false;
  const F = m.R.fix || {};
  if (action.type === 'play') ok = typeof action.card === 'string' && m.R.pool.includes(action.card) && !Y.spin && !isFull(m, s, action.card) && !needOf(m, s, action.card) &&
    !(action.blank && F.labBlank && !m.mods.lab) && DEAL[Y.deal].play(m, s, action.card, action.blank ? { blank: true } : null);
  else if (action.type === 'reroll') ok = reroll(m, s);
  else if (action.type === 'roll') ok = roll(m, s);
  else if (action.type === 'lock') ok = lockSlot(m, s, action.slot);
  if (ok) s.inputs += 1; else s.refused += 1;
  return ok;
}

// ---- one tick (sheet 5's order of operations, plus the new cards' hooks, each a no-op without its card) ----
function step(m) {
  if (m.over) return m;
  const R = m.R, dt = R.dt, S = m.sides, L = R.line, T = R.tower, Y = SYS[m.system], D = DEAL[Y.deal];
  m.t = +(m.t + dt).toFixed(4); m.tick += 1;
  if (!m.late && R.late && m.t >= R.late.at - 1e-9) { m.late = true; ev(m, 'doubleDamage', -1, { mult: R.late.mult }); }
  else if (m.late && R.late.every > 0 && lateMult(m) !== lateAt(R, +(m.t - dt).toFixed(4))) ev(m, 'doubleDamage', -1, { mult: lateMult(m) });   // NO TIME LIMIT: each further step (against the tick before; no stored state)
  for (const s of S) D.pre(m, s);
  for (const s of S) if (s.energy !== undefined) {                        // lab: energy held (time average, peak, time at 5+ and 8+)
    const Lb = s.lab; Lb.eSum += s.energy * dt; if (s.energy > Lb.eMax) Lb.eMax = s.energy; if (s.energy >= 5 - 1e-9) Lb.e5 += dt; if (s.energy >= 8 - 1e-9) Lb.e8 += dt;
  }
  if (R.cards.barricade.raid) for (const s of S) if (s.slots) {           // lab (round three): a dead hand = every held card needs something the moment does not give (a raid-only Barricade outside a raid)
    const held = s.slots.filter(Boolean), dead = held.length > 0 && held.every((c) => needOf(m, s, c));
    if (dead) { s.lab.deadT += dt; if (!s.lab.dead) s.lab.deadN += 1; }
    s.lab.dead = dead;
  }
  for (const s of S) {                                                    // the free grunt stream (march: every `march.every` s)
    s.gruntT += dt;
    const every = on(m, s, 'march') ? R.cards.march.every : R.grunt.every;
    const cap = R.grunt.cap + (on(m, s, 'march') ? R.cards.march.cap || 0 : 0);   // March (option): the stream's cap is higher while it lasts
    if (s.gruntT >= every - 1e-9) { s.gruntT -= every; if (s.gruntT > every) s.gruntT = every; if (streamGrunts(s) < cap && alive(s) < R.maxUnits) spawn(m, s, 'grunt'); }
  }
  for (const s of S) for (const u of s.units) if (u.kind === 'charger') u.x += dir(s.i) * u.speed * dt;   // chargers run
  if (R.fix && R.fix.simulYank) {                                        // round 2: arrivals judged against the line at the start, applied together
    const start = m.line, Ch = R.cards.chargers, arr = [];
    for (const s of S) for (const u of s.units) if (u.kind === 'charger' && u.hp > 0 && fromGate(s.i, u.x, R) >= fromGate(s.i, start, R)) arr.push([s, u]);
    if (arr.length) {
      // sheet 7 (Barricade): a charger arriving while the other side's Barricade holds yanks 0 (it is spent; its pin still starts)
      const SH = R.cards.barricade.shove, barred = [0, 1].map((i) => !SH && barOn(m, S[i]));   // BARRICADE (shove): the walls below instead
      const inPin = [0, 1].map((i) => m.pinned[i] > m.t + 1e-9), amts = arr.map(([s, u]) => (barred[1 - s.i] ? 0 : inPin[s.i] && Ch.inPin !== null && Ch.inPin !== undefined ? Ch.inPin : u.yank));
      let x = start;
      arr.forEach(([s], k) => { x += dir(s.i) * amts[k]; });
      const cut0 = arr.map(() => false);
      if (SH) {                                 // BARRICADE (2026-12-08): a standing wall cuts what would end the move past it toward its side's gate (from the start: nothing toward that gate while the line is short of the wall); the cut falls on the other side's yanks, the later arrivals first
        const y = walled(x, wallStop(m, 0, start), wallStop(m, 1, start));
        if (y !== x) {
          const i = y > x ? 0 : 1;
          let left = Math.max(0, arr.reduce((a, [s], k) => a + (s.i !== i ? amts[k] : 0), 0) - Math.abs(y - x));
          arr.forEach(([s], k) => { if (s.i === i) return; const a = Math.min(amts[k], left); left -= a; if (amts[k] > 0 && a <= 1e-9) cut0[k] = true; amts[k] = cut0[k] ? 0 : r2(a); });
        }
        x = y;
      }
      m.line = clamp(R.fix.round6 ? +x.toFixed(6) : x, L.min, L.max);
      arr.forEach(([s, u], k) => { s.yanks += 1; u.hp = 0; u.gone = true; if (barred[1 - s.i] || cut0[k]) S[1 - s.i].lab.blockedYanks += 1;
        ev(m, 'yank', s.i, { id: u.id, amount: amts[k], from: r2(start), line: r2(m.line), x: r1(u.x), ...(barred[1 - s.i] || cut0[k] ? { blocked: true } : {}), ...(u.big ? { big: true } : {}) }); });
      for (const i of [0, 1]) {               // pinOut (round 2): the pin when the yank leaves the line outside their zone (pinZone: none)
        if (!arr.some(([s]) => s.i === i) || !Ch.pin || (!Ch.renew && inPin[i])) continue;
        // sheet 7 (Overcharge): a big charger carries its own, longer pin (u.pin / u.pinOut); the longest among this tick's arrivals counts
        const mine = arr.filter(([s]) => s.i === i).map(([, u]) => u), pinIn = Math.max(...mine.map((u) => u.pin ?? Ch.pin)), pinOut = Math.max(...mine.map((u) => u.pinOut ?? Ch.pinOut ?? Ch.pin));
        const inZone = zoneOf(m) === 1 - i, len = inZone ? pinIn : Ch.pinZone ? 0 : pinOut;
        if (len > 0) m.pinned[i] = m.t + len;
      }
    }
  } else for (const s of S) for (const u of s.units) {                                                // arrivals at the line yank (sheet 5)
    if (u.kind !== 'charger' || u.hp <= 0) continue;
    if (fromGate(s.i, u.x, R) < fromGate(s.i, m.line, R)) continue;
    const from = m.line, Ch = R.cards.chargers, inPin = m.pinned[s.i] > m.t + 1e-9;
    const amt = inPin && Ch.inPin !== null && Ch.inPin !== undefined ? Ch.inPin : u.yank, SH = R.cards.barricade.shove;
    const to = m.line + dir(s.i) * amt, x = SH ? walled(to, wallStop(m, 0, from), wallStop(m, 1, from)) : to;   // BARRICADE (shove): the walls as in the pass above
    m.line = clamp(x, L.min, L.max);
    s.yanks += 1; u.hp = 0; u.gone = true;
    const cut0 = !!SH && amt > 0 && x !== to && Math.abs(m.line - from) <= 1e-9;
    if (cut0) S[1 - s.i].lab.blockedYanks += 1;
    ev(m, 'yank', s.i, { id: u.id, amount: r2(Math.abs(m.line - from)), from: r2(from), line: r2(m.line), x: r1(u.x), ...(cut0 ? { blocked: true } : {}) });
    if (Ch.pin && (Ch.renew || !inPin)) m.pinned[s.i] = m.t + Ch.pin;
  }
  for (const s of S) {                                                    // fighters walk to the line and join it; archers to their post
    const spot = m.line - dir(s.i) * L.contact, mult = on(m, s, 'march') ? R.cards.march.walk : 1;
    for (const u of s.units) {
      if (u.kind === 'charger') continue;
      const sp = mult === 1 ? u.speed * dt : u.speed * mult * dt;
      if (u.kind === 'archer') {
        const post = m.line - dir(s.i) * R.units.archer.behind;
        if (u.posted || (post - u.x) * dir(s.i) <= sp) { u.posted = true; u.x = post; } else u.x += dir(s.i) * sp;
        continue;
      }
      if (u.atLine) { u.x = spot; continue; }
      if ((spot - u.x) * dir(s.i) <= sp) { u.atLine = true; u.x = spot; } else u.x += dir(s.i) * sp;
    }
  }
  const front = S.map((s) => s.units.filter((u) => u.atLine && u.hp > 0));   // guards, push, blows
  const guards = S.map((s) => {
    if (L.guardMode === 'post') {             // sheet 7 (Defence): every guard at your gate is out while the line is inside your zone, and for post.linger s after
      if (zoneOf(m) === s.i) { s.guardOut = true; s.guardHomeAt = null; }
      else if (s.guardOut) {
        if (s.guardHomeAt === null) s.guardHomeAt = +(m.t + R.post.linger).toFixed(4);
        else if (m.t >= s.guardHomeAt - 1e-9) { s.guardOut = false; s.guardHomeAt = null; }
      }
      return s.guardOut ? s.garrison : 0;
    }
    const depth = Math.max(0, (L.guardFrom === 'zone' ? R.zones[0] : R.lane / 2) - fromGate(s.i, m.line, R)), was = m.guards[s.i];
    const gN = Math.floor(depth / L.guardEvery);
    const g = Math.min(L.guardMax, gN < was && depth > was * L.guardEvery - 1 ? was : gN);
    return on(m, s, 'guards') && R.cards.guards.min ? Math.max(g, R.cards.guards.min) : g;   // Call the guards: at least `min` guards while it lasts
  });
  for (const s of S) if (guards[s.i] !== m.guards[s.i]) ev(m, 'guards', s.i, { count: guards[s.i], was: m.guards[s.i] });
  m.guards = guards;
  // GUARDS STOP AT THE MIDDLE (2026-12-08, post.half, read by truthiness): guards that are out work (push and hit) only while the line,
  // as it stands now, is not past the middle on the far side; m.guards and the guards event stay as above. Without it: work = guards.
  const half = L.guardMode === 'post' && !!R.post.half;
  const work = half ? guards.map((g, i) => (g && fromGate(i, m.line, R) <= R.lane / 2 + 1e-9 ? g : 0)) : guards;
  m.push = S.map((s, i) => sidePush(m, s, front[i], work[i], guardPushOf(m, s)));
  if (front[0].length && front[1].length) for (const i of [0, 1]) {
    const tgt = front[1 - i].reduce((a, u) => (u.push > a.push ? u : a));
    const hit = on(m, S[i], 'rally') && R.cards.rally.dps ? R.cards.rally.dps : 1;   // Rally (option): your units at the line hit harder
    for (const u of front[i].slice(0, L.frontage)) {
      tgt.hp -= (hit === 1 ? u.dps * dt : u.dps * hit * dt); tgt.lastHit = i;
      if (m.t - u.lastAtk >= L.atkBeat - 1e-6) { u.lastAtk = m.t; ev(m, 'attack', i, { id: u.id, target: tgt.id }); }
    }
  }
  for (const i of [0, 1]) {                                               // archers hit their biggest unit at the line
    if (!front[1 - i].length) continue;
    let tgt = null;
    for (const u of S[i].units) {
      if (u.kind !== 'archer' || !u.posted || u.hp <= 0) continue;
      tgt ||= front[1 - i].reduce((a, x) => (x.push > a.push ? x : a));
      tgt.hp -= u.dps * dt; tgt.lastHit = i;
      if (m.t - u.lastAtk >= L.atkBeat - 1e-6) { u.lastAtk = m.t; ev(m, 'attack', i, { id: u.id, target: tgt.id }); }
    }
  }
  // round three (post.dps > 0): guards that are out hit the enemy's biggest-push unit at the line, guards x post.dps a second together;
  // one guardHit event a side at the attack beat (the page's cue: the guards strike)
  if (L.guardMode === 'post' && R.post.dps > 0) for (const i of [0, 1]) {   // (post.half: only guards that work, `work` above)
    if (!work[i] || !front[1 - i].length) continue;
    const tgt = front[1 - i].reduce((a, u) => (u.push > a.push ? u : a));
    tgt.hp -= work[i] * R.post.dps * dt; tgt.lastHit = i;
    if (m.t - S[i].guardAtk >= L.atkBeat - 1e-6) { S[i].guardAtk = m.t; ev(m, 'guardHit', i, { target: tgt.id, x: r1(tgt.x), guards: work[i], dps: r2(work[i] * R.post.dps) }); }
  }
  for (const i of [0, 1]) if (m.pinned[i] > m.t + 1e-9) m.stats.pinT[i] += dt;   // lab: seconds each side's pin held the line
  const was = m.line;                                                     // the line moves (not back toward a side whose pin holds)
  let mv = clamp(L.moveK * (m.push[0] - m.push[1]), -L.moveMax, L.moveMax);
  if ((mv < 0 && m.pinned[0] > m.t + 1e-9) || (mv > 0 && m.pinned[1] > m.t + 1e-9)) mv = 0;
  const barHeld = [false, false];                                         // lab: this tick a side's Barricade stopped the line moving its way
  const SH = R.cards.barricade.shove;
  let to = was + mv * dt;
  // GUARDS STOP AT THE MIDDLE (post.half): for a side whose guards worked and whose way the move goes, a lead that leans on them stops
  // at the middle: from short of it the line ends at exactly the middle; from the middle it moves only by the move without that side's
  // guards (noG, same moveK and moveMax) when noG still goes its way, else it stays. The Barricade and its walls then act on this.
  if (half) for (const i of [0, 1]) if (work[i] && mv * dir(i) > 0) {
    const mid = R.lane / 2;
    if (fromGate(i, was, R) < mid - 1e-9) { if (fromGate(i, to, R) > mid + 1e-9) to = mid; continue; }
    const pg = sidePush(m, S[i], front[i], 0, guardPushOf(m, S[i]));
    const noG = clamp(L.moveK * (i === 0 ? pg - m.push[1] : m.push[0] - pg), -L.moveMax, L.moveMax);
    to = noG * dir(i) > 0 ? was + noG * dt : mid;
  }
  for (const i of [0, 1]) if (on(m, S[i], 'barricade')) {                 // sheet 7 (Barricade): the line does not move toward that side's gate
    S[i].lab.barT += dt;
    if (SH) {                                                             // BARRICADE (2026-12-08, shove): short of the wall the line slides toward it, at most speed x dt and never past it (push and pins ignored); at or past it, it moves as usual but never ends short of it
      const w = wallAt(R, i);
      if (shortOf(R, i, was)) { const st = SH.speed * dt; to = Math.abs(w - was) <= st + 1e-9 ? w : was + dir(i) * st; }
      else if (shortOf(R, i, to)) to = w;
      else continue;
      barHeld[i] = true; S[i].lab.barHold = (S[i].lab.barHold || 0) + dt;
      continue;
    }
    if (!barOn(m, S[i])) continue;
    if ((i === 0 && mv < 0) || (i === 1 && mv > 0)) { mv = 0; to = was; barHeld[i] = true; S[i].lab.barHold = (S[i].lab.barHold || 0) + dt; }
  }
  m.line = clamp(R.fix && R.fix.round6 ? +to.toFixed(6) : to, L.min, L.max);
  m.stats.maxMove = Math.max(m.stats.maxMove, Math.abs(m.line - was));
  const z = zoneOf(m);                                                    // zone change events (raids)
  if (z !== m.zone) {
    if (m.zone !== -1) { ev(m, 'zoneExit', 1 - m.zone, { zone: m.zone, line: r2(m.line) }); if (m.stats.open) { m.stats.open.t1 = m.t; m.stats.open.end = 'out'; m.stats.open = null; } }
    if (z !== -1) {
      ev(m, 'zoneEnter', 1 - z, { zone: z, line: r2(m.line) }); m.stats.raids[1 - z] += 1;
      m.stats.open = { a: 1 - z, t0: m.t, t1: null, deep: 0, end: null, trap: false, def: {}, g: S[z].garrison, dmg: 0 }; m.stats.raidLog.push(m.stats.open);   // g (lab): the raided side's guards at its gate when the raid began; dmg (lab, round three): gate HP this raid took
    }
    m.zone = z;
  }
  if (m.stats.open) m.stats.open.deep = Math.max(m.stats.open.deep, depthOf(m, m.stats.open.a));   // lab: the deepest point of this raid, lanes past the raid line
  // sheet 7 (Trap): an armed trap goes off while the line is inside its owner's zone (the tick it crosses, or the tick after it was set
  // inside): their units at the line die, smallest first (push, then hp, then id), until the owner's push is higher than theirs, at most
  // cards.trap.max. Push here = units at the line with Rally, plus guards: the owner's guards count as they will stand next tick (post
  // mode: every guard at the gate, since the line is inside; depth mode: the guards out now).
  for (const s of S) if (s.trap && m.zone === s.i) {
    const f = S[1 - s.i], C = R.cards.trap, liveFront = (x) => x.units.filter((u) => u.atLine && u.hp > 0);
    const mine = sidePush(m, s, liveFront(s), L.guardMode === 'post' ? s.garrison : m.guards[s.i], guardPushOf(m, s));
    const theirs = () => sidePush(m, f, liveFront(f), m.guards[f.i], guardPushOf(m, f));
    const before = theirs(), order = liveFront(f).sort((a, b) => a.push - b.push || a.hp - b.hp || a.id - b.id), kills = [];
    for (const u of order) { if (theirs() < mine - 1e-9 || kills.length >= C.max) break; u.hp = 0; u.lastHit = s.i; kills.push({ id: u.id, kind: u.kind, x: r1(u.x) }); }
    s.trap = false; s.sprung += 1;
    if (m.stats.open) m.stats.open.trap = true;
    ev(m, 'trap', s.i, { kills, push: [r2(mine), r2(before), r2(theirs())], line: r2(m.line) });
  }
  for (const s of S) {                                                    // War Towers
    const tw = s.tower, f = S[1 - s.i];
    const stop = T.stop || 1, want = clamp(m.line - dir(s.i) * T.follow, stop, R.lane - stop);   // THE GATE STOP (2026-12-09): no nearer than tower.stop to its own gate (absent, null or 0: 1)
    tw.x += clamp(want - tw.x, -T.speed * dt, T.speed * dt);
    const st = m.zone === f.i ? 'fire' : 'shoot';
    tw.state = st; s.towerTime[st] += dt;
    tw.cd = Math.max(0, tw.cd - dt); tw.gcd = Math.max(0, tw.gcd - dt);
    if (st === 'fire') {
      if (tw.gcd > 1e-9) continue;
      tw.gcd = T.shotEvery;
      const depth = depthOf(m, s.i);
      let amt = T.shotEvery * (T.gateDps + T.perDepth * depth) * lateNow(m);
      if (s.level) amt *= fireMult(m, s);
      if (on(m, s, 'bombard')) amt *= R.cards.bombard.mult;   // BOMBARD (2026-12-09): after the late and level multipliers, before the shields (a shield soaks the doubled shot)
      if (barHeld[s.i]) { s.lab.barHits = (s.lab.barHits || 0) + 1; s.lab.barDmg = (s.lab.barDmg || 0) + amt; }   // lab: a shot while my own Barricade held the line in their zone
      ev(m, 'gateShot', s.i, { from: r1(tw.x), gate: f.i });
      if (on(m, f, 'shield')) { f.lab.blocked += amt; ev(m, 'gateHit', s.i, { gate: f.i, amount: 0, hp: r2(Math.max(0, f.hp)), depth: r2(depth), blocked: r2(amt) }); continue; }
      if (f.shield > 1e-9) {                   // sheet 7 (Gate shield): the layer takes the fire first; what is left over reaches the gate
        const soaked = Math.min(f.shield, amt), through = amt - soaked;
        f.shield = f.shield - soaked <= 1e-9 ? 0 : +(f.shield - soaked).toFixed(6); f.lab.soaked += soaked;
        f.hp -= through; s.dealt += amt;
        if (m.stats.open) m.stats.open.dmg += through;
        ev(m, 'gateHit', s.i, { gate: f.i, amount: r2(through), hp: r2(Math.max(0, f.hp)), depth: r2(depth), soaked: r2(soaked), shield: r2(f.shield) });
        continue;
      }
      f.hp -= amt; s.dealt += amt;
      if (m.stats.open) m.stats.open.dmg += amt;
      ev(m, 'gateHit', s.i, { gate: f.i, amount: r2(amt), hp: r2(Math.max(0, f.hp)), depth: r2(depth) });
    } else {
      if (tw.cd > 1e-9) continue;
      // darts: the nearest enemy unit in range (archerFirst: an archer in range first)
      const pickDart = (only, skip) => {
        let best = null, bd = 0;
        for (const u of f.units) {
          if ((u.kind === 'charger' && !R.cards.chargers.dartable) || u.hp <= 0 || (only && u.kind !== only) || (skip && skip.includes(u))) continue;
          const d = Math.abs(u.x - tw.x);
          if (d > T.range + 1e-9) continue;
          if (!best || d < bd - 1e-9 || (Math.abs(d - bd) <= 1e-9 && (u.push > best.push || (u.push === best.push && (u.hp < best.hp || (u.hp === best.hp && u.id < best.id)))))) { best = u; bd = d; }
        }
        return best;
      };
      const best = (T.archerFirst && pickDart('archer')) || pickDart(null);
      if (!best) continue;
      tw.cd = T.every;
      const dmg = dartOf(m, s);
      best.hp -= dmg; best.lastHit = s.i;
      ev(m, 'dart', s.i, { from: r1(tw.x), target: best.id, x: r1(best.x), dmg });
      // Tower upgrade (2026-11-23): one extra dart a level with the first, each at another living unit in range this volley has not hit
      // (pickDart's order); none left: into the first target while it lives; that gone too: the volley stops. Level 0: no extra dart.
      for (let k = 1, hit = [best], xd = R.cards.upgrade.extra; k < shotsOf(m, s); k++) {
        const u = (T.archerFirst && pickDart('archer', hit)) || pickDart(null, hit) || (best.hp > 0 ? best : null);
        if (!u) break;
        u.hp -= xd; u.lastHit = s.i; if (u !== best) hit.push(u);
        ev(m, 'dart', s.i, { from: r1(tw.x), target: u.id, x: r1(u.x), dmg: xd, extra: k });
      }
    }
  }
  // METEOR (2026-12-12): every cast whose landing time has come lands now, after the towers and before deaths, marks and the ending
  // (so a gate it breaks ends the match on this tick), in cast-time order, then side 0 before side 1, then cast order (a stable sort)
  if (S[0].casts.length || S[1].casts.length) {
    const due = [];
    for (const s of S) if (s.casts.length) { const keep = []; for (const c of s.casts) { if (m.t >= c.at - 1e-9) due.push([s, c]); else keep.push(c); } s.casts = keep; }
    due.sort((a, b) => a[1].t - b[1].t || a[0].i - b[0].i);
    for (const [s, c] of due) castLand(m, s, S[1 - s.i], c.dmg);
  }
  // SPARK CLOUD (2026-12-12): every storm whose time has come strikes now, after the Meteors and before deaths (a unit it takes to 0 dies
  // this tick), in cast-time order, then side 0 before side 1, then cast order (a stable sort); the band is read at the line as it is now
  if (S[0].storms.length || S[1].storms.length) {
    const due = [];
    for (const s of S) if (s.storms.length) { const keep = []; for (const c of s.storms) { if (m.t >= c.at - 1e-9) due.push([s, c]); else keep.push(c); } s.storms = keep; }
    due.sort((a, b) => a[1].t - b[1].t || a[0].i - b[0].i);
    for (const [s, c] of due) stormStrike(m, s, S[1 - s.i], c);
  }
  for (const s of S) {                                                    // deaths (an archer with a life leaves when it runs out)
    for (const u of s.units) if (u.kind === 'archer' && R.units.archer.life && m.t - u.born >= R.units.archer.life - 1e-9 && u.hp > 0) { u.hp = 0; u.lastHit = -1; }
    for (const u of s.units) if (u.hp <= 0 && !u.gone) ev(m, 'death', s.i, { id: u.id, kind: u.kind, x: r1(u.x), by: u.lastHit });
    s.units = s.units.filter((u) => u.hp > 0);
  }
  for (const k of R.marks) if (!m.stats.marks[k] && m.t >= k - 1e-9) m.stats.marks[k] = { hp: [S[0].hp + S[0].shield, S[1].hp + S[1].shield], line: m.line };
  const [A, B] = S;                                                       // ending
  if (A.hp <= 0 || B.hp <= 0) {
    const winner = A.hp <= 0 && B.hp <= 0 ? -1 : A.hp <= 0 ? 1 : 0;
    for (const s of S) if (s.hp <= 0) ev(m, 'gateBroken', 1 - s.i, { gate: s.i });
    m.over = { winner, how: winner === -1 ? 'draw' : 'gate', t: m.t };
  } else if (m.t >= R.timeCap - 1e-9) {
    // sheet 7: at the cap a Gate shield still standing counts with the gate's HP (the gate with more HP + shield wins)
    const d = R.capBy === 'hp' ? A.hp - B.hp : (A.hp + A.shield) - (B.hp + B.shield), winner = Math.abs(d) > 1e-6 ? (d > 0 ? 0 : 1) : -1;
    m.over = { winner, how: winner === -1 ? 'draw' : 'time', t: m.t };
    ev(m, 'timeUp', winner, { hp: [r2(A.hp), r2(B.hp)], how: m.over.how, ...(A.shield > 0 || B.shield > 0 ? { shield: [r2(A.shield), r2(B.shield)] } : {}) });
  }
  if (m.over && m.stats.open) { m.stats.open.t1 = m.t; m.stats.open.end = m.over.how === 'gate' || (m.over.how === 'draw' && (A.hp <= 0 || B.hp <= 0)) ? 'gate' : 'time'; m.stats.open = null; }
  return m;
}

// ---- views: publicView(m) is what both players see; sideView(m, side) adds that player's own dock (offers are private) ----
function unitSummary(s) {
  const o = { total: 0, atLine: 0, pushAtLine: 0, walking: 0, grunt: 0, brute: 0, giant: 0, archer: 0, charger: 0 };
  for (const u of s.units) {
    o[u.kind] += 1; if (u.kind !== 'charger') o.total += 1;
    if (u.atLine) { o.atLine += 1; o.pushAtLine += u.push; } else if (isFighter(u)) o.walking += 1;
  }
  return o;
}
function pubSide(m, s) {
  const t = m.t, fighters = [];
  for (const u of s.units) if (u.kind !== 'charger') fighters.push({ id: u.id, kind: u.kind, x: u.x, hp: u.hp, maxHp: u.maxHp, push: u.push, dps: u.dps, speed: u.speed, atLine: u.atLine, card: !!u.card, big: !!u.big });
  const b = s.buff, left = (k) => Math.max(0, +(b[k] - t).toFixed(4));
  const played = { ...s.played };
  for (const c of Object.keys(played)) if (m.R.cards[c].hidden) delete played[c];   // sheet 7: a hidden card's plays are not public (a sprung Trap is: `sprung`)
  const post = m.R.line.guardMode === 'post';
  return { hp: s.hp, push: m.push[s.i], guards: m.guards[s.i], raids: m.stats.raids[s.i], yanks: s.yanks, units: unitSummary(s), fighters,
           tower: { x: s.tower.x, state: s.tower.state, firing: s.tower.state === 'fire', rate: fireRate(m, s.i), level: s.level, dart: dartOf(m, s), shots: shotsOf(m, s) },
           last: s.last, played, level: s.level,
           // sheet 7: shield = the Gate shield layer; guardPush = what one guard pushes now (Charge: with the energy bonus); post mode:
           // garrison = guards at the gate (out or home), posts = how many there can be, guardHome = seconds until guards that are out
           // go home (0 = the line is still inside, or they are home); sprung = traps of this side that have gone off
           shield: s.shield, guardPush: guardPushOf(m, s), sprung: s.sprung,
           ...(post ? { garrison: s.garrison, posts: m.R.post.max, guardOut: s.guardOut, guardHome: s.guardHomeAt === null ? 0 : Math.max(0, +(s.guardHomeAt - t).toFixed(4)) } : {}),
           buffs: { rally: left('rally'), march: left('march'), shield: left('shield'), guards: left('guards'), oc: left('oc'), barricade: left('barricade'), bombard: left('bombard') },
           casts: s.casts.map((c) => ({ t: c.t, at: c.at, dmg: c.dmg })),   // METEOR (2026-12-12): this side's Meteors in the air (public: the cast is seen), in cast order; [] where none is
           storms: s.storms.map((c) => ({ t: c.t, at: c.at, dmg: c.dmg })),   // SPARK CLOUD (2026-12-12): this side's Spark clouds in the air (public: the cast is seen), in cast order; [] where none is
           energy: s.energy, cap: s.energy === undefined ? undefined : m.R.energy.cap,
           // round 2, public dock counts (the page draws card backs): clock: an offer is waiting and how many deals are banked; slots and
           // belt: how many cards are held; belt: plays ready. Which cards they are is private (dockOf).
           ...(s.slots ? { held: s.slots.filter(Boolean).length } : s.belt ? { held: s.belt.filter((x) => x.card).length, ready: s.ready } : s.clock !== undefined ? { waiting: !!s.offer, banked: s.banked } : {}) };
}
function publicView(m) {
  return { system: m.system, t: m.t, timeLeft: Math.max(0, m.R.timeCap - m.t), line: m.line, zone: m.zone, late: m.late, over: m.over,
           push: [m.push[0], m.push[1]], pin: m.pinned.map((u) => Math.max(0, +(u - m.t).toFixed(4))), sides: m.sides.map((s) => pubSide(m, s)) };
}
function dockOf(m, side) {               // the player's own dock (private)
  const s = m.sides[side], Y = SYS[m.system], R = m.R, o = { kind: Y.spin ? 'spin' : Y.deal, options: m.over ? [] : DEAL[Y.deal].options(m, s), ocNext: s.ocNext, ocEnergy: s.ocEnergy };
  if (Y.deal === 'energy' || Y.deal === 'slots') { o.energy = s.energy; o.cap = R.energy.cap; o.wasteIn = wasteIn(m, s); }
  if (Y.deal === 'clock') {
    const cyc = cycleOf(m, s, R.clock.every);
    o.stop = R.clock.stop; o.offer = s.offer ? [...s.offer] : null; o.clock = s.clock; o.cycle = cyc; o.waited = s.offer ? s.offerT : 0;
    o.nextIn = Math.max(0, (cyc - s.clock) / ocRate(m, s));   // no-stop: when this offer is replaced; stop: when the next comes (no offer)
    if (!s.offer && s.rollAt !== null && s.rollAt !== undefined) o.nextIn = Math.min(o.nextIn, Math.max(0, s.rollAt - m.t));   // ride: a rolled offer
    o.expiresIn = s.offer && !R.clock.stop ? o.nextIn + Math.max(0, (R.clock.bank || 0) - s.banked) * cyc / ocRate(m, s) : null;   // when this offer would be replaced
    o.banked = s.banked; o.rolls = s.rolls; o.canRoll = !!(Y.ride && s.offer && s.rolls < R.ride.max); o.kept = s.kept ? { ...s.kept } : null;
  }
  if (Y.deal === 'slots') {
    o.slots = [...s.slots]; o.rerollCost = rerollCost(m, s); o.canReroll = !m.over && s.energy >= o.rerollCost - 1e-9; o.fillT = [...s.fillT];
    // sheet 7: lockable / lock (the locked slot, -1 = none); surge (seconds the Re-roll's high price still holds; Surge tab); trap
    // (your own trap is armed; private); charge (the guard bonus your energy gives now; Charge tab)
    o.lockable = !!R.slots.lock; o.lock = s.lock; o.surge = surgeLeft(m, s); o.trap = s.trap; o.charge = chargeBonus(R, s.energy);
  }
  if (Y.deal === 'belt') {
    const cyc = cycleOf(m, s, R.belt.clock);
    o.belt = s.belt.map((x) => ({ ...x })); o.ready = s.ready; o.readyIn = s.ready ? 0 : (cyc - s.pclock) / ocRate(m, s); o.heldFor = s.ready ? m.t - s.readyAt : 0;
    o.nextIn = R.belt.every - s.beltT; o.nextOut = beltNext(s);
  }
  return o;
}
const sideView = (m, side, pub) => ({ ...(pub || publicView(m)), me: dockOf(m, side), side });

// ======================================================================================================================================
// BOTS (they read only sideView: the field, both sides' public state, and their own dock)
// ======================================================================================================================================
function look(v, si, R) {
  const my = v.sides[si], e = v.sides[1 - si], Ln = R.line;
  const pos = fromGate(si, v.line, R), toE = si === 0 ? R.zones[1] - v.line : v.line - R.zones[0], room = si === 0 ? v.line - R.zones[0] : R.zones[1] - v.line;
  const d = my.push - e.push, cap = Ln.moveMax / Ln.moveK, speed = clamp(Ln.moveK * d, -Ln.moveMax, Ln.moveMax);
  const myPin = v.pin[si], theirPin = v.pin[1 - si], vel = (speed < 0 && myPin > 0) || (speed > 0 && theirPin > 0) ? 0 : speed;
  let eDps = 0, eAt = 0, myAt = 0, myAtPush = 0, walkPush = 0, k = 0, eBig = 0;
  for (const u of e.fighters) if (u.atLine) { eAt += 1; if (u.push > eBig) eBig = u.push; if (k++ < Ln.frontage) eDps += u.dps; }
  for (const u of my.fighters) { if (u.atLine) { myAt += 1; myAtPush += u.push; } else if (u.push > 0) walkPush += u.push; }
  const ahead = my.hp > e.hp + 1e-9 || (Math.abs(my.hp - e.hp) <= 1e-9 && pos >= 50);
  return { si, line: v.line, my, e, dock: v.me, pos, toE, room, d, cap, speed, vel, myPin, theirPin, eDps, eAt, eBig, myAt, myAtPush, walkPush, ahead,
           t: v.t, left: R.botSpan == null && R.botLeast == null ? v.timeLeft : Math.max(R.botLeast ?? 0, (R.botSpan ?? R.timeCap) - v.t), late: v.late };   // NO TIME LIMIT (2026-12-08): the bots' horizon (botSpan, botLeast); without them the view's timeLeft as before
}
function pushGain(L, b, T) {                    // push-seconds a push of +b for T s is worth (part of it is lost above the line's speed cap)
  const c = L.cap, capped = clamp(L.d + b, -c, c) - clamp(L.d, -c, c);
  return (0.4 * b + 0.6 * capped) * T;
}
// the situational value of each card now, in push-seconds (1 gate HP ~ 1); mix takes the best; adaptive weighs these (k_<card>, b_<card>)
function unitValue(L, R, C, B) {                // B (sheet 7): the card's big version (Overcharge), or nothing
  const U = B && B.unit ? { ...R.units[C.unit], ...B.unit } : R.units[C.unit], mult = L.my.buffs.march > 0 ? R.cards.march.walk : 1;
  if (C.unit === 'archer') return U.dps * Math.min(L.left, U.life || 20, 20) * 0.22 * (L.eAt ? 1 : 0.6);
  const dist = C.from === 'tower' ? R.tower.follow : Math.max(0, L.pos - 1 - R.line.contact), walk = dist / (U.speed * mult);
  const n = C.count, life = (U.hp * (n > 1 ? 0.8 * n : 1)) / Math.max(1, L.eDps + 2), T = Math.min(life, 8);
  return (pushGain(L, U.push * n * (n > 1 ? 0.75 : 1), T) + U.dps * n * T * 0.15) * Math.max(0.35, 1 - walk / 20);
}
const VALUE = {                                 // (look, rules, big): big = the card's Overcharge version (sheet 7)
  brute: (L, R, big) => unitValue(L, R, R.cards.brute, big ? R.over.cards.brute : null),
  squad: (L, R) => unitValue(L, R, R.cards.squad),
  giant: (L, R, big) => 1.5 * unitValue(L, R, R.cards.giant, big ? R.over.cards.giant : null),   // round 1: x1.5, x0.6 (rally), x1.3 (upgrade), x1.6 (overclock), -1.5 (march):
                                                                    // the consensus of the per-system fits, folded in so mix judges better
  archer: (L, R) => unitValue(L, R, R.cards.archer),
  spark(L, R, big) {
    const P = big ? { ...R.cards.spark, ...R.over.cards.spark } : R.cards.spark;
    let v = 0;
    // SPARK CLOUD (2026-12-12): with cards.spark.cloud the same worth a unit, summed over every enemy fighter inside the band at the line now (no limit)
    for (const u of P.cloud ? stormVictims(L.e.fighters, L.line, stormBand(R, L.si, L.line, P.cloud)) : sparkTargets(L.e.fighters, L.line, P)) { const w = u.atLine ? 1 : 0.5; v += u.hp <= P.dmg + 1e-9 ? w * (u.push * 4 + 1) : w * u.push * 4 * 0.6 * P.dmg / u.hp; }
    return v;
  },
  // sheet 7, the Defence tab's four (first guesses in push-seconds; the fit weighs them with k_<card>, b_<card>)
  garrison(L, R) { if ((L.my.garrison ?? 0) >= R.post.max) return 0; return ((L.left / (R.botSpan ?? R.timeCap)) * 5 + 1) * R.post.push + (L.room < 0 ? 3 : L.room < 6 && L.vel < 0 ? 1.5 : 0); },
  gshield(L, R) { const C = R.cards.gshield; return C.hp * 0.3 + (L.e.tower.rate > 0 ? C.hp * 0.4 : 0) + (L.room < 6 && L.vel < 0 ? 1 : 0); },
  barricade(L, R) {
    const C = R.cards.barricade, coming = L.e.units.charger > 0 ? 3 : 0;
    if (C.raid || C.shove) {                    // round three (raid-only): nothing to play outside a raid (h_barricade is its worth kept); inside one, the lanes it will save; BARRICADE (2026-12-08): the bots value the wall (shove) the same way
      if (L.room >= 0 || L.vel >= 0) return 0;
      return -L.vel * C.time * 0.6 + (L.late ? 1.5 : 0) + coming;
    }
    if (L.vel < 0) { const lanes = -L.vel * C.time; return lanes * 0.4 + (L.room < lanes ? 4 + (L.late ? 2 : 0) : 0) + (L.room < 0 ? 2 : 0) + coming; }
    return (L.toE <= 0 ? 2 : 0.3) + coming;
  },
  // BOMBARD (2026-12-09): the gate HP the extra fire adds while my tower stays on their gate: (fire rate without a running Bombard) x
  // (mult - 1) x the seconds the raid looks like holding (all of `time` while the line holds or goes deeper, else depth / the line's speed
  // back, at most `time`) x 0.8; 0 while my tower is not firing on their gate (botView also marks it unplayable then)
  bombard(L, R) {
    const C = R.cards.bombard, rate = L.my.tower.rate / (L.my.buffs.bombard > 0 ? C.mult : 1);
    if (!(rate > 0) || L.toE > 0) return 0;
    const stay = L.vel >= 0 ? C.time : Math.min(C.time, -L.toE / -L.vel);
    return rate * (C.mult - 1) * stay * 0.8;
  },
  // METEOR (2026-12-12): the gate HP it would take after their Gate shield (my casts still in the air soak the shield first); 99 when
  // that takes their gate to 0 (the throw that ends the match); 0 when it would do nothing: my casts in the air already break their gate,
  // or their Shield card would still be up when it lands (botView also marks it unplayable then)
  meteor(L, R) {
    const C = R.cards.meteor, air = (L.my.casts || []).reduce((a, c) => a + c.dmg, 0), hpLeft = L.e.hp - Math.max(0, air - L.e.shield);
    if (hpLeft <= 1e-9 || L.e.buffs.shield > C.fly + 1e-9) return 0;
    const through = Math.max(0, C.dmg - Math.max(0, L.e.shield - air));
    return through >= hpLeft - 1e-9 ? 99 : through;
  },
  trap(L, R) { if (L.dock.trap) return 0; return L.room < 0 ? 5 + 3 * Math.max(0, L.e.push - L.my.push) : 3 + (L.room < 8 && L.vel < 0 ? 4 : 0) + (L.left / (R.botSpan ?? R.timeCap)) * 2; },
  chargers(L, R, big) {
    const C = big ? { ...R.cards.chargers, ...R.over.cards.chargers } : R.cards.chargers, inPin = L.myPin > 0 && C.inPin !== null && C.inPin !== undefined;
    const Y = C.count * (inPin ? C.inPin : C.yank), eta = Math.max(0, L.pos - 1) / C.speed, toEArr = L.toE - L.vel * eta;
    let v = 1 + Y * 0.3;
    if (toEArr > 0 && toEArr <= Y) v = 9 + (L.late ? 3 : 0);
    else if (L.toE <= 0 && L.vel < 0 && -L.toE < Y) v = 7 + (L.late ? 2 : 0);
    if (L.room < Y && L.vel <= 0) v = Math.max(v, L.room < 0 ? 8 : 5);
    if (L.theirPin > 0 && L.room < 6) v = Math.max(v, 7);
    return v;
  },
  rally(L, R) { const C = R.cards.rally, b = C.mode === 'double' ? Math.min(C.cap ?? 99, (L.myAtPush + (C.guards ? L.my.guards * (R.post && R.post.push != null ? R.post.push : R.line.guardPush) : 0)) * ((C.mult ?? 2) - 1)) : Math.min(C.max, C.plus * L.myAt); return 0.6 * pushGain(L, b, C.time * 0.8) + (C.dps > 1 ? (C.dps - 1) * Math.min(6, L.myAt) * C.time * 0.15 : 0); },
  guards(L, R) { const C = R.cards.guards, g = Math.max(L.my.guards, C.min || 0); return pushGain(L, g * C.plus + (g - L.my.guards) * R.line.guardPush, C.time * 0.8) + (g === 0 && L.room < 10 && L.vel < 0 ? 1 : 0); },
  shield(L, R) { const C = R.cards.shield; return L.e.tower.rate * C.time * 1.2 + (L.room < 3 && L.vel < 0 ? 3 : 0) + 0.3; },
  upgrade(L, R) { return L.my.level >= maxLevel(R) ? 0 : 1.3 * ((L.left / (R.botSpan ?? R.timeCap)) * 9 + 1); },
  overclock(L, R) {
    const C = R.cards.overclock, k = L.dock.kind;
    let cards;
    if (k === 'slots' || k === 'energy') cards = C.mode === 'time' ? (C.time * (C.mult - 1) / R.energy.every) / 5 : (C.energy / 2) / 5;
    else { const len = k === 'belt' ? R.belt.clock : R.clock.every; cards = C.mode === 'time' ? C.time * (C.mult - 1) / len : C.next * C.sooner / len; }
    return 1.6 * cards * 4 * Math.min(1, L.left / 30);
  },
  march(L, R) { const C = R.cards.march, room = Math.max(0, R.grunt.cap + (C.cap || 0) - L.my.units.grunt); return L.walkPush * 1.2 + Math.min(room, C.time * (1 / C.every - 1 / R.grunt.every)) * 1.5 - 1.5; }
};
function cardValue(c, L, R, big) { return VALUE[c](L, R, big); }          // round 1's value (blind to running buffs; the hunters' scripts use it)
// round 2: what a replay of a still-running Rally, March or Overclock adds (refresh: the time it restarts; topup: the time it adds)
function addedShare(c, L, R) {
  const B = R.buffs || {}, top = B.mode === 'topup', capX = (c === 'overclock' ? R.cards.overclock.capX : null) ?? B.capX ?? 2;
  const share = (left, full) => (top ? Math.max(0, Math.min(full, capX * full - left)) : Math.max(0, full - left)) / full;
  if (c === 'rally') return share(L.my.buffs.rally, R.cards.rally.time);
  if (c === 'march') return share(L.my.buffs.march, R.cards.march.time);
  if (c === 'barricade') { const C = R.cards.barricade, left = L.my.buffs.barricade || 0; return C.reset ? Math.max(0, C.time - left) / C.time : share(left, C.time); }   // reset: a replay only restarts the timer
  if (c === 'bombard') { const C = R.cards.bombard, left = L.my.buffs.bombard || 0; return C.reset ? Math.max(0, C.time - left) / C.time : share(left, C.time); }      // BOMBARD (2026-12-09): the same (a replay restarts it)
  if (c === 'overclock') {
    const C = R.cards.overclock, k = L.dock.kind;
    if (C.mode === 'time') return share(L.my.buffs.oc, C.time);
    if (k === 'slots' || k === 'energy') return share(L.dock.ocEnergy || 0, C.energy);
    return share(L.dock.ocNext || 0, C.next);
  }
  return 1;
}
function cardWorth(c, L, R, big) { return VALUE[c](L, R, big) * addedShare(c, L, R); }   // round 2: the house chooser's value
function scoreOf(c, L, R, P, dk, big) {
  let x = cardWorth(c, L, R, big);
  if (big) x *= P.k_big ?? 1;                   // sheet 7: the fit's weight on every big version
  if (c === 'chargers' && P.pinAware !== undefined && P.pinAware !== 1) {   // my pin still holds when they land: only the yank, no new pin
    const eta = Math.max(0, L.pos - 1) / R.cards.chargers.speed;
    if (L.myPin > eta) x *= P.pinAware;
  }
  return (P['k_' + c] ?? 1) * x + (P['b_' + c] ?? 0) + (P.keptBonus && dk && dk.kept && dk.kept.card === c ? P.keptBonus : 0) +
    (P['r_' + c] && dk && dk.options.some((o) => o.card !== c && R.cards[o.card].rarity === 'rare') ? P['r_' + c] : 0);   // round 3 (S5 for rares): r_<card> counts only while another rare is on offer
}
const play = (send, c) => send({ type: 'play', card: c });
// BOMBARD (2026-12-09): a card's "worth holding for later" (h_<card>) when the bot's numbers have none. No fit has h_bombard (none was
// re-fitted), so a bot that locks (lockBar < 90) reads 10 for it: on the Best bot of round4 and round4b a held Bombard outside a raid
// nets 0 + b_bombard 0 - perE 1.5 x cost 3 = -4.5, so 10 puts it at 5.5, over that bot's lockBar 4 (and under a held Barricade's 7)
const H_DEF = { bombard: 10 };

// the house policy: mix (the default Rival), adaptive (weighted and fitted), human (mix with wrong picks and slow hands), planner
function chooser(v, me, send, R) {
  const P = me.p, dk = v.me, kind = dk.kind;
  if (kind === 'spin') return;
  const L = look(v, me.side, R), opts = dk.options;
  if (!opts.length && !dk.canReroll) return;
  const sc = opts.map((o) => ({ c: o.card, ok: o.playable, cost: o.cost, slot: o.slot, big: !!o.big, bigAt: o.bigAt, needs: o.needs, s: scoreOf(o.card, L, R, P, dk, o.big) }));
  const live = sc.filter((x) => x.ok).sort((a, b) => b.s - a.s);
  const pick = () => (P.wrong && live.length > 1 && me.rng() < P.wrong ? live[1 + Math.floor(me.rng() * (live.length - 1))] : live[0]);
  if (kind === 'clock') {
    if (!dk.offer || !live.length) return;
    const best = live[0];
    if (dk.canRoll && best.s < P.rollBar) return send({ type: 'roll' });
    if (dk.canRoll && P.bankBar !== undefined && dk.banked > 0 && best.s < P.bankBar) return send({ type: 'roll' });   // (hunters) roll when the next comes at once
    if (P.waitBank && dk.banked === 0 && dk.expiresIn > 0.6 && best.s < P.waitBank) return;                            // (hunters) hold a weak offer for the bank
    const canWait = dk.stop ? dk.waited < P.maxWait : dk.expiresIn > P.hurry;
    if (best.s < P.bar && canWait) return;
    return play(send, pick().c);
  }
  if (kind === 'belt') {
    if (!dk.ready || !live.length) return;
    if (live[0].s < P.bar && dk.heldFor < P.maxWait) return;
    return play(send, pick().c);
  }
  // energy kinds (base5, slots): the best value for its cost; saves for a held card worth `saveGap` more; spends rather than waste energy
  const wasting = dk.wasteIn <= P.waste;
  const all = sc.map((x) => ({ ...x, n: x.s - P.perE * x.cost })).sort((a, b) => b.n - a.n);
  if (live.length) {
    const net = all.filter((x) => x.ok), best = net[0];
    const top0 = all.find((x) => !x.needs) || all[0];   // round three: energy is never saved for a card that needs a raid
    const saving = !wasting && !top0.ok && top0.n - best.n >= P.saveGap;
    let hold = false;
    // sheet 7 (Overcharge): wait for the big version when it nets bigGap more than the small one and is at most bigWait s of income away
    if (!wasting && R.over && best.bigAt !== undefined && !best.big && (P.bigGap ?? 99) < 90 && (P['w_' + best.c] ?? 1)) {   // w_<card> = 0: never wait for that card
      const nBig = scoreOf(best.c, L, R, P, dk, true) - P.perE * best.bigAt, wait = (best.bigAt - dk.energy) * R.energy.every;
      if (nBig - best.n >= P.bigGap && wait <= (P.bigWait ?? 6)) hold = true;
    }
    // sheet 7 (Charge): keep holdE energy for the guards while the line is on your half (holdAlways: anywhere), unless the card nets holdBar
    if (!wasting && R.charge && (P.holdE ?? 0) > 0 && (P.holdAlways || L.pos < 50) && dk.energy - best.cost < P.holdE - 1e-9 && best.n < (P.holdBar ?? 99)) hold = true;
    if (!saving && !hold && (best.n >= P.bar || wasting)) return play(send, (P.wrong && net.length > 1 && me.rng() < P.wrong ? net[1 + Math.floor(me.rng() * (net.length - 1))] : best).c);
    if (hold) return;                           // holding energy on purpose: no Re-roll either (it would spend what is being held)
  }
  // sheet 7 (lock): before a Re-roll the bot locks the held card worth most to keep, if that is lockBar or more (value now - perE x cost
  // + h_<card>, its "worth holding for later"), and re-rolls only for the others; a lock it no longer wants is moved or dropped first.
  // lockSkip: with one unwanted card left, lock it (new cards come for the two empty slots, free) instead of paying to re-roll.
  const held = all.length, cur = dk.lock ?? -1;
  let want = -1;
  if (dk.lockable && (P.lockBar ?? 99) < 90 && held >= 1) { const cand = all.map((x) => ({ ...x, ln: x.n + (P['h_' + x.c] ?? H_DEF[x.c] ?? 0) })).sort((a, b) => b.ln - a.ln)[0]; if (cand.ln >= P.lockBar) want = cand.slot; }
  if (dk.lockable && P.lockSkip && held === 1 && cur < 0 && all[0].n < P.rerollBar) return send({ type: 'lock', slot: all[0].slot });
  // round three: a bot that never re-rolls (rerollBar -99: neverPay) would sit on a lone card that needs a raid until the raid came; it locks it instead (new cards come)
  if (dk.lockable && held === 1 && cur < 0 && all[0].needs && P.rerollBar <= -90) return send({ type: 'lock', slot: all[0].slot });
  if (dk.canReroll) {
    const top = all.filter((x) => x.slot !== want).reduce((a, x) => Math.max(a, x.n), -99);
    if (held === 0 || (top < P.rerollBar && dk.rerollCost <= (P.maxReroll ?? 99) && dk.energy - dk.rerollCost >= P.keepE - 1e-9)) {
      if (dk.lockable && held > 0 && cur !== want) return send({ type: 'lock', slot: want });
      return send({ type: 'reroll' });
    }
  }
}
// reactor: answers the card you just played when its offer allows (else plays like mix)
const ANSWER = { brute: ['spark', 'archer', 'giant', 'brute'], giant: ['spark', 'archer', 'giant'], squad: ['spark', 'rally', 'giant'], archer: ['brute', 'giant', 'squad'],
                 chargers: ['chargers', 'shield', 'guards'], spark: ['squad', 'brute', 'giant'], rally: ['spark', 'rally', 'guards'], march: ['spark', 'archer'],
                 shield: ['rally', 'guards', 'chargers'], guards: ['spark', 'chargers'], upgrade: ['upgrade', 'overclock'], overclock: ['overclock', 'upgrade'] };
function reactorAct(v, me, send, R) {
  const M = me.mem, last = v.sides[1 - me.side].last, dk = v.me;
  if (last && last.t !== M.seen) { M.seen = last.t; M.ans = ANSWER[last.what] || null; M.until = v.t + 8; }
  if (M.ans && v.t > M.until) M.ans = null;
  if (M.ans) {
    const live = dk.options.filter((o) => o.playable), a = M.ans.find((c) => live.some((o) => o.card === c));
    if (a && (dk.kind !== 'clock' || dk.offer)) { if (dk.kind !== 'belt' || dk.ready) { M.ans = null; return play(send, a); } }
  }
  return chooser(v, me, send, R);
}
// one-rule styles and scripts: each reads its own dock only
const liveOpts = (dk) => dk.options.filter((o) => o.playable);
// round three: every held card needs something the moment does not give (a raid-only Barricade outside a raid): the one-rule bots re-roll it
const deadHand = (dk) => dk.kind === 'slots' && dk.options.length > 0 && dk.options.every((o) => o.needs);
function simpleAct(choose, opt = {}) {          // choose(live options, dock, me) -> card | null; plays it at once; re-rolls when free (slots)
  return (v, me, send, R) => {
    const dk = v.me;
    if (dk.kind === 'spin') return;
    if (dk.kind === 'slots' && dk.canReroll && (dk.options.length === 0 || deadHand(dk) || (opt.reroll && opt.reroll(dk, me)))) return send({ type: 'reroll' });
    if (dk.kind === 'clock' && dk.canRoll && opt.roll && opt.roll(dk, me)) return send({ type: 'roll' });
    const live = liveOpts(dk);
    if (!live.length) return;
    if ((dk.kind === 'slots' || dk.kind === 'energy') && opt.spendOnly && !opt.spendOnly(live, dk, me)) return;
    const c = choose(live, dk, me, v, R);
    if (c) return play(send, c);
  };
}
const rarityOf = (R, c) => RANK[R.cards[c].rarity];
let LAST_R = RULES;                             // the rules of the match a one-rule bot is in (set by makeBot; rarity is public)
const firstOf = (live) => live[0].card;
const rarest = (live) => live.slice().sort((a, b) => rarityOf(LAST_R, b.card) - rarityOf(LAST_R, a.card) || a.slot - b.slot)[0].card;
const STYLE_ACTS = {
  coinFlip: simpleAct((live, dk, me) => live[Math.floor(me.rng() * live.length)].card),
  firstCard: simpleAct((live) => firstOf(live)),
  rareHunter: simpleAct((live) => rarest(live), {
    roll: (dk) => !dk.offer.some((c) => LAST_R.cards[c].rarity === 'rare'),
    reroll: (dk) => !dk.slots.some((c) => c && LAST_R.cards[c].rarity === 'rare') && dk.energy - dk.rerollCost >= 0,
    spendOnly: (live, dk) => live.some((o) => LAST_R.cards[o.card].rarity === 'rare') || dk.wasteIn <= 0.3 }),
  armyOnly: simpleAct((live) => (live.find((o) => ARMY.includes(o.card)) || live[0]).card, {
    spendOnly: (live, dk) => live.some((o) => ARMY.includes(o.card)) || dk.wasteIn <= 0.3 }),
  buffsOnly: simpleAct((live) => (live.find((o) => BUFFS.includes(o.card)) || live[0]).card, {
    spendOnly: (live, dk) => live.some((o) => BUFFS.includes(o.card)) || dk.wasteIn <= 0.3 }),
  takeAll: simpleAct((live) => live.slice().sort((a, b) => a.cost - b.cost || a.slot - b.slot)[0].card, { reroll: (dk) => dk.options.every((o) => !o.playable) && dk.rerollCost === 0 }),
  rareOnly: simpleAct((live, dk) => { const r = live.find((o) => LAST_R.cards[o.card].rarity === 'rare'); return r ? r.card : dk.kind === 'clock' || dk.kind === 'belt' ? null : null; }, {
    roll: (dk) => !dk.offer.some((c) => LAST_R.cards[c].rarity === 'rare'),
    reroll: (dk) => !dk.slots.some((c) => c && LAST_R.cards[c].rarity === 'rare') }),
  rerollForever: simpleAct((live) => rarest(live), { roll: () => true, reroll: () => true, spendOnly: (live, dk) => live.some((o) => LAST_R.cards[o.card].rarity === 'rare') })
};
// the hunters' routines (round 2; lifted from tools/hunt/bots.mjs, unchanged in logic)
const runningCard = (v, dk, side, c) => { const b = v.sides[side].buffs; return (c === 'rally' && b.rally > 0) || (c === 'march' && b.march > 0) || (c === 'overclock' && (dk.ocNext > 0 || b.oc > 0 || dk.ocEnergy > 0)); };
function nobuffAct(v, me, send) {
  const dk = v.me, lv = dk.options.filter((o) => o.playable);
  if (dk.kind === 'slots' && dk.canReroll && dk.rerollCost === 0 && !dk.options.length) return send({ type: 'reroll' });
  if (deadHand(dk) && dk.canReroll) return send({ type: 'reroll' });
  if (!lv.length) return;
  return play(send, (lv.find((o) => !runningCard(v, dk, me.side, o.card)) || lv[0]).card);
}
function cheapAct(v, me, send) {
  const dk = v.me;
  if (dk.kind !== 'slots') return nobuffAct(v, me, send);
  const ok = dk.options.filter((o) => o.cost <= 4 && !o.needs);
  if (!ok.length) { if (dk.canReroll) return send({ type: 'reroll' }); return; }
  const pl = ok.find((o) => o.playable); if (pl) return play(send, pl.card);
}
const favAct = (X) => (v, me, send, R) => {
  const dk = v.me, held = dk.options.find((o) => o.card === X);
  if (dk.kind === 'slots') { if (held) { if (held.playable) return play(send, X); if (dk.wasteIn > 0.3) return; } return chooser(v, me, send, R); }
  if (held && held.playable) return play(send, X);
  return chooser(v, me, send, R);
};
function rollAllAct(v, me, send, R) {
  const dk = v.me;
  if (dk.kind === 'clock' && dk.offer && dk.canRoll) return send({ type: 'roll' });
  return chooser(v, { ...me, p: { ...me.p, rollBar: -99 } }, send, R);
}
// sheet 7 scripts: card X whenever it is held; re-rolls for it when it is not (and it could be dealt), keeping its cost; else the Best bot
const fishAct = (X) => (v, me, send, R) => {
  const dk = v.me, held = dk.options.find((o) => o.card === X);
  if (held) { if (held.playable) return play(send, X); if (dk.wasteIn > 0.3 && !held.needs) return; return chooser(v, me, send, R); }   // round three: it does not sit on energy for a card that needs a raid
  const can = X === 'trap' ? !dk.trap : X === 'garrison' ? (v.sides[me.side].garrison ?? 0) < R.post.max : true;
  if (can && dk.canReroll && dk.energy - dk.rerollCost >= R.cards[X].cost - 1e-9) return send({ type: 'reroll' });
  return chooser(v, me, send, R);
};
const RIVAL_T = { reaction: 300, spread: 0, miss: 0.15, lapse: 0, every: 0.5 };
const ADAPT_T = { reaction: 300, spread: 0, miss: 0.1, lapse: 0, every: 0.4 };   // round 2: 300 ms stated (250 played as 3 ticks = 300 in round 1)
const HUMAN_T = { reaction: 450, spread: 150, miss: 0.2, lapse: 0.3, every: 0.8 };
const MIXP = { bar: 1, perE: 0.6, saveGap: 3, waste: 0.6, rollBar: 3, rerollBar: 1, keepE: 3, hurry: 0.6, maxWait: 0, wrong: 0 };
const PLANP = { ...MIXP, bar: 7, maxWait: 2, hurry: 0.5, perE: 1, rollBar: 5, rerollBar: 3 };
let ADAPTP = { ...MIXP };               // per-system fitted numbers in ADAPT_SYS (--fit)
// sheet 7: every system starts from sheet 6's Three slots fit (round 3, measured on the costs before the 2026-11-23 tune); --fit re-finds
// each system's numbers on its own rules (THE FIT in the header); pasted as printed
const S6FIT = {bar: 0,perE: 1.5,waste: 0.3,rollBar: 5,rerollBar: 2,hurry: 99,b_overclock: -2,b_giant: -6,k_giant: 0.5,b_march: 4,b_spark: -4,b_chargers: -6,b_rally: -4,k_upgrade: 0.75,pinAware: 0.5,k_brute: 1.5,b_brute: 1};
// slots6: --fit from S6FIT on the tuned rules (24 tries at 80 a row, re-checked on 300 fresh seeds; out-fit-slots6.txt). It barely moved
// (objective 0.700 -> 0.709): sheet 6's fit holds on the 2026-11-23 costs.
const S6T = {"bar":0,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":-2,"b_giant":-6,"k_giant":0.5,"b_march":4,"b_spark":-4,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":1.5};
const ADAPT_SYS = {
  slots6: { ...S6T },
  // build step 1 (2026-11-24): Overclock first (b_overclock 99, was -2) put into the start of base, surge and overcharge after the hunt
  // (tools/hunt/hunt.mjs: 57 to 58% against the plan stage's Best bot), then charge (54.5 in its core table); base, surge and charge
  // kept their starts (out-fit-<system>-2.txt); overcharge (start + w_brute 0) moved b_giant -6 -> 0 and gained lockBar 2
  base: { ...S6T, lockSkip: 1, b_overclock: 99 },
  defence: {"bar":0,"perE":1.5,"saveGap":5,"waste":1.5,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":-2,"k_giant":0.5,"b_march":4,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"b_brute":4,"k_march":0.75,"lockSkip":1,"k_overclock":1.25,"k_spark":0.5,"b_garrison":-6,"k_garrison":2,"k_gshield":0.75,"b_barricade":-4,"b_trap":-1,"h_chargers":3,"h_barricade":3,"h_gshield":0},
  charge: {"bar":0,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"b_giant":-6,"k_giant":0.5,"b_march":4,"b_spark":-4,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":0.5,"lockSkip":1,"holdE":4,"holdBar":3,"k_overclock":1.25,"k_brute":1.5,"k_spark":0.5},
  surge: { ...S6T, lockSkip: 1, b_overclock: 99 },
  overcharge: {"bar":0,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":4,"b_spark":-4,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":1.5,"lockSkip":1,"bigGap":0,"bigWait":6,"w_brute":0,"lockBar":2},
  // round two (2026-11-24): the fit from overcharge's numbers plus defence's card weights (out-fit-round2-1.txt), then bar 6 -> 4,
  // b_barricade -4 -> 4 and b_gshield 0 -> 4: an equal bot (51.2 +/- 2.2 against the fit's pick) that plays every defence card (CHANGES, ROUND TWO)
  round2: {"bar":4,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":-1,"b_spark":6,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":2,"lockSkip":1,"bigGap":0,"bigWait":6,"lockBar":4,"b_garrison":2,"k_garrison":2,"k_gshield":0.75,"b_gshield":4,"b_barricade":4,"h_giant":3,"h_spark":0,"b_giant":-1,"w_spark":0,"h_barricade":6},
  // round three (2026-11-24): round two's numbers with b_spark 6 -> -99. The fits (out-fit-round3-1.txt, out-fit-round3b-1.txt; 28 tries
  // each) found nothing better on fresh seeds, so the start was kept; never-Spark then went in by hand from a read (55.2 / 55.0 on
  // 3,200 matches: CHANGES, ROUND THREE)
  round3: {"bar":4,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":-1,"b_spark":-99,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":2,"lockSkip":1,"bigGap":0,"bigWait":6,"lockBar":4,"b_garrison":2,"k_garrison":2,"k_gshield":0.75,"b_gshield":4,"b_barricade":4,"h_giant":3,"h_spark":0,"b_giant":-1,"w_spark":0,"h_barricade":6},
  round3b: {"bar":4,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":-1,"b_spark":-99,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":2,"lockSkip":1,"bigGap":0,"bigWait":6,"lockBar":4,"b_garrison":2,"k_garrison":2,"k_gshield":0.75,"b_gshield":4,"b_barricade":4,"h_giant":3,"h_spark":0,"b_giant":-1,"w_spark":0,"h_barricade":6},
  // round four (2026-11-30): round3's numbers copied as they are, not re-fitted (the big-version knobs do nothing with over: null)
  round4: {"bar":4,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":-1,"b_spark":-99,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":2,"lockSkip":1,"bigGap":0,"bigWait":6,"lockBar":4,"b_garrison":2,"k_garrison":2,"k_gshield":0.75,"b_gshield":4,"b_barricade":4,"h_giant":3,"h_spark":0,"b_giant":-1,"w_spark":0,"h_barricade":6},
  round4b: {"bar":4,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":-1,"b_spark":-99,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":2,"lockSkip":1,"bigGap":0,"bigWait":6,"lockBar":4,"b_garrison":2,"k_garrison":2,"k_gshield":0.75,"b_gshield":4,"b_barricade":4,"h_giant":3,"h_spark":0,"b_giant":-1,"w_spark":0,"h_barricade":6},
  // ROUND FIVE (2026-12-14): round4's numbers copied as they are, not re-fitted (b_spark -99: the Best bot never plays the cloud)
  // THE LOCK COSTS A RE-ROLL (2026-12-18): lockSkip 1 -> 0 (round5 has lockDeal 'empty', so a lock-skip deals nothing); lockBar stays 4; not re-fitted
  round5: {"bar":4,"perE":1.5,"saveGap":5,"waste":0.3,"rollBar":5,"rerollBar":4,"hurry":99,"b_overclock":99,"k_giant":0.5,"b_march":-1,"b_spark":-99,"b_chargers":-6,"b_rally":-4,"k_upgrade":0.75,"pinAware":0.5,"b_brute":1,"k_march":2,"lockSkip":0,"bigGap":0,"bigWait":6,"lockBar":4,"b_garrison":2,"k_garrison":2,"k_gshield":0.75,"b_gshield":4,"b_barricade":4,"h_giant":3,"h_spark":0,"b_giant":-1,"w_spark":0,"h_barricade":6}
};
// the default Rival's per-system numbers (a bot knob, not a rule): wrong = the share of its takes that are a random other option
const MIX_SYS = { slots6: {}, base: {}, defence: {}, charge: {}, surge: {}, overcharge: {}, round2: {}, round3: {}, round3b: {}, round4: {}, round4b: {}, round5: {} };
const BOTS = {
  mix: { style: true, about: 'the default Rival: the best value for its cost right now (cardWorth - perE x cost), never full; never locks', defaults: { ...RIVAL_T, ...MIXP }, bySystem: MIX_SYS, act: chooser },
  reactor: { style: true, about: 'answers your last card when its hand has the answer (ANSWER); otherwise mix', defaults: { ...RIVAL_T, ...MIXP }, act: reactorAct },
  planner: { style: true, about: 'waits for the moment: plays only a card worth 7+ for its cost unless energy is about to be wasted', defaults: { ...RIVAL_T, ...PLANP }, act: chooser },
  rareHunter: { style: true, oneRule: true, about: 'always the rarest card; re-rolls for rares', defaults: { ...RIVAL_T }, act: STYLE_ACTS.rareHunter },
  coinFlip: { style: true, oneRule: true, about: 'a random card, at once', defaults: { ...RIVAL_T }, act: STYLE_ACTS.coinFlip },
  armyOnly: { style: true, oneRule: true, about: 'a unit card (Brute, Giant) if held, else the first', defaults: { ...RIVAL_T }, act: STYLE_ACTS.armyOnly },
  buffsOnly: { style: true, oneRule: true, about: 'a non-unit card if held, else the first', defaults: { ...RIVAL_T }, act: STYLE_ACTS.buffsOnly },
  firstCard: { style: true, oneRule: true, about: 'always the first card held, at once', defaults: { ...RIVAL_T }, act: STYLE_ACTS.firstCard },
  adaptive: { about: 'the strongest found (the Best bot): the house chooser with fitted weights per card (k_<card> x value + b_<card>), timing, and the sheet 7 knobs (lock, hold, big), per system (--fit)', defaults: { ...ADAPT_T, ...ADAPTP }, bySystem: ADAPT_SYS, act: chooser },
  human: { about: 'the first-timer: mix with 25% wrong picks, 450 +/- 150 ms, 20% missed, lapses, deciding every 0.8 s; never locks', defaults: { ...HUMAN_T, ...MIXP, wrong: 0.25 }, act: chooser },
  nothing: { about: 'no input at all', defaults: {}, idle: true },
  takeAll: { script: true, about: 'plays the cheapest card at once, every time', defaults: { ...ADAPT_T }, act: STYLE_ACTS.takeAll },
  rareOnly: { script: true, about: 'plays only rares (re-rolls for them)', defaults: { ...ADAPT_T }, act: STYLE_ACTS.rareOnly },
  rerollForever: { script: true, noTapsBar: true, about: 're-rolls whenever it can; plays the rarest when it holds a rare', defaults: { ...ADAPT_T }, act: STYLE_ACTS.rerollForever },
  nobuff: { script: true, oneRule: true, about: '(sheet 6 hunters) one rule: the first card held unless it is a buff still running', defaults: { ...ADAPT_T }, act: nobuffAct },
  cheap: { script: true, oneRule: true, about: '(sheet 6 hunters) one rule: never play a card costing 5 or more; re-roll when no cheap card is held', defaults: { ...ADAPT_T }, act: cheapAct },
  favChargers: { script: true, about: '(sheet 6 hunters) Chargers whenever held, else the Best bot', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', act: favAct('chargers') },
  hoard: { script: true, about: 'holds energy until a card worth 9+ for its cost shows', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { bar: 9, maxWait: 6, hurry: 0.3, waste: 0 }, act: chooser },
  // sheet 7's own scripts (each tries to break one tab; only = the systems it runs on, lockOnly = every system with the lock)
  neverPay: { script: true, about: 'the Best bot that never pays to re-roll', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { rerollBar: -99 }, act: chooser },
  rareLock: { script: true, lockOnly: true, about: 'the Best bot that locks any rare it holds and re-rolls only the other two', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { lockBar: 50, h_giant: 99, h_spark: 99 }, act: chooser },
  lockSkip: { script: true, lockOnly: true, about: 'the Best bot that locks its last unwanted card (two new cards come free) instead of paying to re-roll', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { lockSkip: 1 }, act: chooser },
  noLock: { script: true, lockOnly: true, about: 'the Best bot that never locks', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { lockBar: 99, lockSkip: 0 }, act: chooser },
  shieldTurtle: { script: true, only: ['defence', 'round2', 'round3', 'round3b', 'round4', 'round4b'], about: 'every Gate shield at once; re-rolls for one whenever it holds none; else the Best bot', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', act: fishAct('gshield') },
  trapSpam: { script: true, only: ['defence'], about: 'a Trap whenever none is armed (re-rolls for one); else the Best bot', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', act: fishAct('trap') },
  garrisonRush: { script: true, only: ['defence', 'round2', 'round3', 'round3b', 'round4', 'round4b'], about: 'every Guard card first (re-rolls for them until the gate is full); else the Best bot', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', act: fishAct('garrison') },
  barricadeFish: { script: true, only: ['defence', 'round2', 'round3', 'round3b', 'round4', 'round4b'], about: 'a Barricade whenever held (re-rolls for one); else the Best bot', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', act: fishAct('barricade') },
  banker: { script: true, only: ['charge'], about: 'never drops below 8 energy anywhere on the lane: plays only what leaves 8 or more', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { holdE: 8, holdBar: 99, holdAlways: true, waste: -1 }, act: chooser },
  neverBank: { script: true, only: ['charge'], about: 'the Best bot that never holds energy for its guards', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { holdE: 0 }, act: chooser },
  bank5: { script: true, only: ['charge'], about: 'the Best bot that keeps 5 energy whenever the line is on its half', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { holdE: 5, holdBar: 99 }, act: chooser },
  alwaysBig: { script: true, only: ['overcharge', 'round2', 'round3', 'round3b'], about: 'never plays a chargeable card small: waits for double its cost', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { bigGap: -99, bigWait: 99 }, act: chooser },
  neverWait: { script: true, only: ['overcharge', 'round2', 'round3', 'round3b'], about: 'the Best bot that never waits for a big version (it still plays big when it happens to hold double)', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { bigGap: 99 }, act: chooser },
  onlyOne: { script: true, only: ['surge'], about: 'the Best bot that never pays the raised price', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { maxReroll: 1 }, act: chooser },
  payTwo: { script: true, only: ['surge'], about: 'the Best bot that pays either price', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { maxReroll: 99 }, act: chooser },
  // build step 1's hunt (2026-11-24; tools/hunt/hunt.mjs): the two techniques that beat the Best bot of the plan stage above 54%, kept as scripts
  ocFirst: { script: true, only: ['base', 'defence', 'charge', 'surge', 'overcharge', 'round2', 'round3', 'round3b', 'round4', 'round4b'], about: 'the Best bot that plays Overclock first: as soon as it can pay for it, saving for it while it is held (b_overclock 99)', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { b_overclock: 99 }, act: chooser },
  noWaitBrute: { script: true, only: ['overcharge', 'round2', 'round3', 'round3b'], about: 'the Best bot that never waits for a big Brute (it still waits for a big Giant)', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { w_brute: 0 }, act: chooser },
  // round three: the two ways to treat a Barricade that cannot be played yet, and the wait for a big Giant
  noWaitGiant: { script: true, only: ['round3', 'round3b'], about: 'the Best bot that never waits for a big Giant (it still plays big when it happens to hold double)', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { w_giant: 0 }, act: chooser },
  barKeeper: { script: true, only: ['round3', 'round3b', 'round4', 'round4b'], about: 'the Best bot that always keeps a Barricade locked for the next raid (h_barricade 99, lockBar 50)', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { h_barricade: 99, lockBar: 50 }, act: chooser },
  barDrop: { script: true, only: ['round3', 'round3b', 'round4', 'round4b'], about: 'the Best bot that never keeps a Barricade for later (h_barricade 0): it plays one only if a raid is on while it holds it', defaults: { ...ADAPT_T, ...ADAPTP }, like: 'adaptive', fixed: { h_barricade: 0 }, act: chooser }
};
const scriptOk = (system, name) => { const B = BOTS[name], Y = SYS[system], Sl = { ...RULES.slots, ...((Y.R || {}).slots || {}) }; return (!B.only || B.only.includes(system)) && (!B.lockOnly || !!Sl.lock); };
const STYLES = Object.keys(BOTS).filter((k) => BOTS[k].style);
const ONE_RULE = Object.keys(BOTS).filter((k) => BOTS[k].oneRule);
const SCRIPTS = Object.keys(BOTS).filter((k) => BOTS[k].script);
const RIVAL = { bot: 'mix' };

function parseSpec(x) {
  let o;
  if (x && typeof x === 'object') o = { ...x, bot: x.bot || x.name };
  else {
    const [name, rest] = String(x).split(':'); o = { bot: name };
    if (rest) for (const kv of rest.split(',')) {
      const [k, val] = kv.split('=');
      o[k] = val === 'true' ? true : val === 'false' ? false : val === 'null' ? null : isNaN(+val) ? val : +val;
    }
  }
  if (o.bot === 'rival') { const { bot, ...rest } = o; o = { ...RIVAL, ...rest }; }
  return o;
}
function botLabel(x) {
  const sp = parseSpec(x), extra = Object.entries(sp).filter(([k, v]) => k !== 'bot' && k !== 'name' && typeof v !== 'function').map(([k, v]) => `${k}=${v}`).join(',');
  return (sp.bot || (typeof sp.act === 'function' ? 'custom' : '?')) + (extra ? ':' + extra : '');
}
const botKit = { look: (v, si, R) => look(v, si, R), cardValue, cardWorth, addedShare, play, chooser };
// BARRICADE (2026-12-08): on a wall system (cards.barricade.shove) the card can be played any time, but every bot keeps round three's
// habit: it plays a Barricade only while it is raided. The bot's own copy of the view marks a held Barricade outside a raid on it as a
// raid-only system would (playable false, needs 'raid'), so the chooser, the lock-keeping (h_barricade, lockBar, barKeeper, barDrop),
// the dead-hand Re-roll and the scripts work as they do there. The match and the view it came from are not touched.
// BOMBARD (2026-12-09): the same for a held Bombard while the line is not inside the enemy zone (my towers are not firing on their gate):
// playable false, needs 'raid', so a bot plays it only while its tower fires on the gate and a bot that locks keeps it for that.
// METEOR (2026-12-12): and for a held Meteor that would do nothing (ballIdle): my casts in the air already take their gate to 0,
// their Shield card would still be up when it lands, or the match would end before it lands: playable false, needs 'target', so no
// bot throws one away (the rules themselves never refuse it).
const ballIdle = (v, R) => {
  const e = v.sides[1 - v.side], C = R.cards.meteor, air = (v.sides[v.side].casts || []).reduce((a, c) => a + c.dmg, 0);
  return e.hp - Math.max(0, air - e.shield) <= 1e-9 || e.buffs.shield > C.fly + 1e-9 || v.timeLeft < C.fly - 1e-9;
};
function botView(v, R) {
  if (!v.me) return v;
  const bar = !!R.cards.barricade.shove && v.zone !== v.side, bom = v.zone !== 1 - v.side, dim = (c) => (bar && c === 'barricade') || (bom && c === 'bombard');
  const ball = v.me.options.some((o) => o.card === 'meteor') && ballIdle(v, R);
  if (!ball && !v.me.options.some((o) => dim(o.card))) return v;
  return { ...v, me: { ...v.me, options: v.me.options.map((o) => (dim(o.card) ? { ...o, playable: false, needs: 'raid' } : ball && o.card === 'meteor' ? { ...o, playable: false, needs: 'target' } : o)) } };
}
// A bot bound to one side of a live match. Each tick BEFORE step(m): bot.think(sideView(m, side)). It decides on a view `reaction` ms old;
// its inputs land at once. Its noise comes from m.botSeed (not the deal streams).
function makeBot(m, spec, side, beforeInput) {
  const sp = parseSpec(spec), dt = m.R.dt, HN = 64;
  const def = typeof sp.act === 'function' ? { defaults: { ...ADAPT_T }, act: sp.act } : BOTS[sp.bot];
  if (!def) throw new Error('no bot ' + sp.bot);
  const bySys = ((def.like ? BOTS[def.like] : def).bySystem || {})[m.system] || {};
  const p = { ...def.defaults, ...bySys, ...((def.like && m.mods?.bots?.[def.like]) || {}), ...(m.mods?.bots?.[sp.bot] || {}), ...sp, ...(def.fixed || {}) };
  const me = { side, name: botLabel(spec), p, rng: rng((m.botSeed * 1009 + side * 7919 + 13) >>> 0), mem: {}, t: 0, age: 0, reactNow: p.reaction || 0,
               ring: new Array(HN), born: m.tick, sent: 0, missed: 0, stall: 0, next: 0, redraw: 0, lapseUntil: 0 };
  me.send = (action) => {
    if (p.miss && me.rng() < p.miss) { me.missed += 1; me.stall = me.t + 0.2 + 0.4 * me.rng(); return false; }
    me.sent += 1; me.lastIn = m.t;
    if (beforeInput) beforeInput(m, side, action);
    return input(m, side, action);
  };
  me.think = (view) => {
    const tick = m.tick;
    me.ring[tick % HN] = view; me.t = m.t;
    if (def.idle) return;
    if (p.spread && me.t >= me.redraw) { me.reactNow = Math.max(0, p.reaction + p.spread * (2 * me.rng() - 1)); me.redraw = me.t + 1; }
    if (p.lapse) {
      if (me.t < me.lapseUntil) return;
      if (me.rng() < p.lapse * dt) { me.lapseUntil = me.t + 0.3 + 0.5 * me.rng(); return; }
    }
    if (me.t < me.stall || me.t + 1e-9 < me.next) return;
    const k = Math.min(tick - me.born, Math.round(me.reactNow / 1000 / dt), HN - 1);
    if (me.lastIn !== undefined && me.ring[(tick - k) % HN].t <= me.lastIn + 1e-9) return;   // my own last tap is not in that view yet: wait
    me.next = me.t + p.every * (0.8 + 0.4 * me.rng());
    me.age = k * dt;
    LAST_R = m.R;
    def.act(botView(me.ring[(tick - k) % HN], m.R), me, me.send, m.R);
  };
  me.tick = () => me.think(sideView(m, side));
  return me;
}
function runMatch(m, bots, onTick) {     // drive a match (fresh or mid-way) to its end
  while (!m.over) {
    const pub = publicView(m);
    for (const bt of bots) bt.think(sideView(m, bt.side, pub));
    step(m);
    if (onTick) onTick(m);
  }
  return m;
}
function playMatch(system, a, b, opts = {}) {
  const m = create({ system, seed: opts.seed ?? 1, mods: opts.mods || {} }), bots = [makeBot(m, a, 0, opts.beforeInput), makeBot(m, b, 1, opts.beforeInput)];
  if (opts.onStart) opts.onStart(m, bots);
  runMatch(m, bots, opts.onTick);
  m.bots = bots.map((bt) => bt.name);
  return m;
}

  TWC.slots = {
    RULES, SYSTEMS, CARD_IDS, ARMY, BUFFS, NEW_CARDS, RANK, SHIP, rng, hash32, chargeBonus, weightOf, lineX, zoneOf, guardsOf, fireRate,
    lateMult, behindOf, sparkTargets, whyNot, create, input, step, publicView, dockOf, sideView, cardValue, addedShare, cardWorth, MIXP, PLANP,
    ADAPTP, ADAPT_SYS, MIX_SYS, BOTS, scriptOk, STYLES, ONE_RULE, SCRIPTS, RIVAL, botLabel, botKit, makeBot, runMatch, playMatch
  };
})(globalThis);
