/* Tower slots inside the game: slots-app.js, the app core of www/slots/index.html (plan .plans/ltw-tower-slots-full-ui.md,
   step 2, "The app core"; run 1's shell, plan .plans/ltw-tower-slots-in-game-ui.md, grown into a small app; online play, plan
   .plans/ltw-tower-slots-pvp.md, step 5). A screen router, the store, the hosted match flow, the online flow (THE ONLINE FLOW
   below), the strip above the canvas, the "Paused" card and the online "Leave the match?" card, plus three screens: menu, play,
   online. The match screen is built in. Every other screen comes from its own file through TWC.slotsScreens.

   THE COPIED SCRIPTS. engine.js, rules-slots.js, slots-sfx.js, slots-tune.js, slots-view.js, slots-dock.js, pack-page.js and
   slots-packs.js in this folder are byte-identical copies of ../../../concepts/sheet-7/ (the Overhill repo; gauntlet-kit.js comes
   from sheet 2), written only by tools/sync-slots.mjs and proved by its --check against SYNC.json. They are never edited here.
   This file uses them only through TWC.mount, TWC.setCurrentLook, TWC.themes.toy, TWC.slots.create, TWC.slotsView (styles,
   picker), TWC.slotsModes.round4.runnable (the system is the one constant SYSTEM below), TWC.slotsSfx.unlock (the first tap) and
   TWC.slotsPacks (wear, worn, clear, other; THE LOOKS below), and draws through TWC.slotsUI (slots-ui.js). It never reads the
   Rival's dock.

   RULES FOR EVERY FILE IN THIS FOLDER (the screen files included). A classic script on the one global TWC; nothing touches the
   DOM or draws at load (all DOM work starts in TWC.slotsApp.boot(doc), all drawing in a mounted runnable's draw). Deterministic:
   no system random, no wall clock, no network; every animation clock advances in a runnable's step, never in its draw, so a
   frame drawn straight after seek equals a played frame. Never the Rival's dock (TWC.slots.dockOf(m, 1)). Canvas buttons at
   least 44 logical px tall. Document-relative paths only. The one exception is the online flow in this file: it reaches the
   network only through TWC.slotsNet (slots-net.js, which owns the clock, the timers and the database) and reads time only
   through session.serverNow(), from a step or a net state, never from a draw. It never calls firebase or MP itself.

   LOAD ORDER (index.html): ../build-info.js, engine.js, rules-slots.js, slots-sfx.js, slots-tune.js, slots-view.js,
   slots-dock.js, pack-page.js, slots-packs.js, slots-ui.js, then the
   three Firebase compat SDK files and ../multiplayer.js (all four deferred: they run after parsing, after boot), slots-mirror.js,
   slots-lockstep.js, slots-net.js, slots-app.js, slots-screens.js, gauntlet-kit.js, slots-gauntlet.js, slots-howto.js,
   slots-music.js, slots-look.js, then TWC.slotsApp.boot(document). A screen file that is missing simply leaves its screens
   unregistered; a missing slots-net.js makes Play Online show the "not available" screen; a missing slots-packs.js wears nothing
   (every match in the toy look, as before run 2).

   ============================================================================================================
   REGISTERING A SCREEN (what a screen file does)
   ============================================================================================================
     TWC.slotsScreens = TWC.slotsScreens || {};          // at load, in every file that registers
     TWC.slotsScreens[id] = {
       title,        // string: the document title ("<title> | Tower slots") and the canvas label
       back,         // the screen the strip's Back (and app.back()) goes to: a screen id, a function (app) -> id, or null (no
                     // Back on the strip). Most sub-screens: 'menu'
       make(app)     // -> a runnable, called every time the screen is shown (app.params is already set). One mount at a time:
                     // the old mount is destroyed before make is called for the next
     };
     runnable = { id, title, length: 0, create(seed), step(s, dt), draw(ctx, s, th), onPointer(s, type, x, y),
                  targets(s) -> [{ id, label, rect: { x, y, w, h } }] }
       It is mounted with TWC.mount(slot, runnable, { look: 'toy', seed: 1, loop: false, controls: false, caption: false,
       frame: false, label }). length 0 keeps it stepping. onPointer gets 'down' | 'move' | 'up' in logical 360 x 640 units;
       act on 'down', and ignore touches in capture mode (TWC.capture true). targets(s) lists every button for the check and
       the capture tool (rects inside the canvas, h >= 44). TWC.slotsUI.listScreen(spec) builds all of this for a panel with a
       title, lines and buttons (see slots-ui.js).
     Ids in use: 'menu', 'play', 'online' (this file), 'match' (built in; registering it does nothing), and for the other files
     'difficulty', 'records' (slots-screens.js), 'gauntlet' (slots-gauntlet.js), 'howto' (slots-howto.js), 'music'
     (slots-music.js), 'look' (slots-look.js). The menu's buttons for those draw dimmed and do nothing until their file has registered the id.
     A screen file must not: touch the DOM, mount anything itself, set TWC.host (use app.play), write TWC.rival or TWC.capture,
     keep a reference to a mount, change screens from a runnable's step or draw or from a match's onEnd (only from a pointer
     handler or a match result button), or write a store key it does not own (see THE STORE).

   ============================================================================================================
   THE APP (app = TWC.slotsApp; the same object is passed to make(app))
   ============================================================================================================
     boot(doc)       reads the query, sets TWC.capture and TWC.rival, puts a UI in force (?ui=), the toy look and the strip's colours, resolves the store,
                     applies the stored music choice (TWC.slotsMusic.apply(), which only sets the code-made music's track and
                     switches it on or off, the effects on or off and the levels; it starts nothing), wires the strip, the
                     Paused card and the audio unlock, and shows
                     the first screen. A second call does nothing.
     go(id, params)  shows screen id (a registered id or 'match'; anything else means 'menu') with params (any object; default
                     {}), which app.params holds while it is shown. go('match') without app.play plays a solo match. Going to the
                     screen already shown with no params does nothing; with params it shows it afresh. Leaving 'match' always
                     clears TWC.host and closes the Paused card. Before boot it only records the screen boot starts on.
     back()          goes to the current screen's back (a screen id, or a function (app) -> id); nothing when it is null. On
                     'match' it quits the match like "Quit match" (records nothing; to 'gauntlet' for a gauntlet match, else
                     'menu'); on an online match it shows the leave card instead (leaveAsk).
     screen          (getter) the screen shown (before boot the one recorded; 'menu' by default)
     params          (getter) a copy of the current screen's params
     play(opts)      starts a hosted match on the 'match' screen (see THE HOSTED MATCH)
     last            (getter) a copy of the latest match started by play: { kind, stage, rival, seed, level, result } (result
                     null until it ends), or null
     store           the store (see THE STORE); works before boot (memory only until boot)
     storage         the backing storage, an object with getItem and setItem (removeItem optional). Set it before boot to inject
                     one (a test's memory object); left null, boot uses the window's localStorage, and memory when that is
                     missing or throws
     rules()         the Round four rules object (TWC.slots.create({ system: 'round4', seed: 1 }).R, made once and cached).
                     Read it; never write it
     styles()        the nine Rival styles, copies of TWC.slotsView.styles: [{ id, name, group, how }] in the picker's order
                     (mix, reactor, planner, rareHunter, coinFlip, armyOnly, buffsOnly, firstCard, adaptive)
     levels          the five difficulty levels' Rival style ids, easiest first: ['armyOnly', 'buffsOnly', 'planner', 'mix',
                     'adaptive'] (store key difficulty is an index into it; the names are the difficulty screen's)
     level()         the stored difficulty index, 0 to 4 (default 2)
     music           (getter) TWC.slotsMusic when that global is an object, else null
     nav(url)        the ONE way out of the page; "Back to the game" calls it with '../index.html'. Replace it to stub
                     navigation (TWC.slotsApp.nav = function (url) { ... }). Default: location.href = url
     seek(seconds)   seek(seconds) on the current mount (capture mode: recreate and step to that time, draw once)
     targets()       the current screen's buttons [{ id, label, rect }] in logical units: the runnable's targets(state); on
                     'match' the hosted result buttons, TWC.slotsView.picker(state).buttons ([] while the match runs). [] before
                     boot or when nothing is mounted. The menu's ids: play, online, difficulty, records, music, look, howto, back;
                     play's: solo, gauntlet, back; a solo result card's: again, menu; online's by phase (THE ONLINE FLOW):
                     connecting and searching: cancel; found: none; end (left, gone, desync): again, menu; unavailable:
                     back; the online result card's: again, menu. The leave card is DOM, not a target (see the strip)
     pause()         'match' only: pauses the mount and shows the Paused card (what the strip's Menu does). Nothing on an
                     online match (there is no pause online)
     resume()        hides the card and resumes the mount (the card's Resume)
     quit()          the card's "Quit match": clears TWC.host, records nothing, goes to 'gauntlet' for a gauntlet match (or
                     'menu' if that screen is not registered), else 'menu'. On an online match it is leaveMatch()
     paused          (getter) true while the Paused card is up
     leaveAsk()      online match only: shows the leave card (what the strip's Leave does); the match keeps running under it.
                     Once the match is over it goes straight to the menu (as the result card's Menu)
     leaveKeep()     hides the leave card (its "Keep playing")
     leaveMatch()    the leave card's "Leave": counts a loss (once, when the match is under way and not yet counted), calls
                     TWC.slotsNet.leave('quit') (the opponent gets 'left') and goes to 'menu'
     leaving         (getter) true while the leave card is up
     online()        the status reader for tools: null when no online flow is shown, else a fresh plain object { state (the
                     last net state, 'over' after a normal end), phase (the online screen's: connecting | searching | found |
                     starting | playing | over | end | unavailable), end (null | 'left' | 'gone' | 'desync'), backend, role,
                     me, opponentName, opponentLook (the session's, a string or null), tick, target, waiting, lockState, late, hashes, lastHashTick (from session.lock and its
                     stats), away (session.opponentAway), note (the pill the match shows now, '' for none) }; the session
                     fields are null before 'found' and after an 'opponent-left' search. It stays readable on the end screens
                     (the last session's figures) until the flow is left
     ready           false until the first screen has been shown
   Query (location.search): ?screen=<a registered id or match> picks the first screen (unknown: menu); ?screen=match plays a
   solo match (in capture mode the sheet's capture match: TWC.host is ignored there); ?capture=1 (or true, or a global
   TWC_CAPTURE = true) sets TWC.capture = true before anything mounts and adds the class "capture" to <html>; ?rival=<id> (one
   of the nine style ids; anything else is ignored) is set as TWC.rival before every mount and is the Rival of every solo match
   started without opts.rival (overriding the difficulty); ?ui=<id> (an id of TWC.slotsPacks.uiList(): clean, deck, plain) puts
   that UI in force, ?ui=look puts none (the UI follows the look you wear, as run 2), ?ui=pack puts 'pack' (the UI of the pack you
   wear, else the base UI), anything else (an unknown or empty value) reads as the first of uiList(); with no ?ui= at all the UI
   follows the stored switch "Match my pack" (TWC.slotsLook.match(): on gives 'pack', off the first of uiList(); THE LOOKS). An
   explicit ?ui= always wins over the switch. <html data-screen="<id>"> follows the screen shown and
   <html data-paused="1"> is set while the card is up.

   ============================================================================================================
   THE HOSTED MATCH (app.play)
   ============================================================================================================
     app.play({ kind, rival, seed, mods, stage, buttons, onButton, onEnd })
       kind      'solo' (default) | 'gauntlet' | 'online'. An online match is started only by the online flow (from the net
                 layer's 'playing'; THE ONLINE FLOW); play({ kind: 'online' }) does go('online'), which starts a search
       rival     a Rival style id. Solo default: ?rival when given, else app.levels[app.level()]. Gauntlet default 'mix'
       seed      the match seed (a finite number, rounded, at least 1). Default: the store's seedNext, which is then raised by
                 one (so each new match is a new seed without any system random)
       mods      optional rules override, passed to TWC.slots.create({ system: 'round4', seed, mods }) (mods.R overrides rules)
       stage     optional (a gauntlet stage number); kept in app.last and app.params
       buttons   the result card's buttons: an array, or a function (result) -> array resolved when the match ends. The
                 array is [{ id, label }] (strings), its first two valid entries kept. The function is called once on the
                 end frame, after the app has recorded the result and called opts.onEnd, with a copy of the result; a throw,
                 a non-array or no valid entry gives the kind's default. Default solo [{ id: 'again', label: 'Play again' },
                 { id: 'menu', label: 'Menu' }]; gauntlet [{ id: 'map', label: 'Map' }]. (The session resolves a function
                 only once the synced slots-view.js supports it; an older copy shows its own default, "Play again")
       onButton(id, result)  optional: called when a result button is tapped (after the card has settled), instead of the
                 default handling. Default handling: 'again' plays the same opts again on the next seed (seedNext, or the
                 given seed + 1 when opts.seed was given); 'menu' goes to 'menu'; 'map' goes to 'gauntlet'; others nothing.
                 A gauntlet file passes its own buttons and onButton and routes from there (app.play again, or app.go)
       onEnd(result)         optional: called once when the match ends, after the app has recorded it. Use it to save
                 progress (a gauntlet unlock) so a quit from the result card keeps it. Never change screens from it
     It sets TWC.host = { rival, seed, mods, buttons (the array, or a function (result) -> array wrapping the caller's), onEnd,
     onButton } (slots-view.js, "The hosted mode") and shows 'match'
     (params { kind, stage, rival, seed }), mounting TWC.slotsModes.round4.runnable unchanged. The match starts at once.
     result = { won: true | false | null (a draw), hp: [yours, theirs], time (seconds), rival, seed, system: 'round4' }.
     On the end the app records the result in the store (records; see below) once per match, remembers it in app.last, then
     calls opts.onEnd. A match quit from the Paused card before its end records nothing.

   ============================================================================================================
   THE STORE (app.store; one JSON object in storage under (ATW_BUILD.storagePrefix or "") + "slots:v1")
   ============================================================================================================
     store.get(key, fallback)  a deep copy of the value; when the key is missing: fallback if given, else the key's default
                               below (a copy), else undefined
     store.set(key, value)     stores a deep copy (JSON values only) and writes the whole object; undefined deletes the key
     store.reset()             clears every key (Records' "Reset records" clears everything: the level, the music choice, the
                               look and the Gauntlet too)
     Storage that is missing or throws falls back to memory for the rest of the page. Before boot the store is memory only;
     boot loads the stored object and keeps any key set before it.
     Keys (owner: who writes it; anyone may read):
       difficulty  0..4, an index into app.levels; default 2. Owner: the difficulty screen
       seedNext    integer >= 1, the next default match seed; default 1. Owner: the app
       records     { played, won, lost, drawn, byLevel: [{ played, won }] x 5 (by difficulty index), fastestWin: seconds |
                   null, online: { played, won } }; default all 0 and null. A stored object without online (written before
                   online play) reads as online 0 of 0. Owner: the app (every hosted match's end adds to played and won /
                   lost / drawn; a solo match also adds to byLevel[the level when it started] and, on a win, lowers fastestWin
                   to its time; an online result adds to played and won / lost / drawn and to online.played and, on a win,
                   online.won, never to byLevel or fastestWin; see THE ONLINE FLOW for what counts). Records' reset uses
                   store.reset()
       gauntlet    { unlocked: 1..8 (the highest stage open), cleared: [stage numbers won, ascending] }; default { unlocked: 1,
                   cleared: [] }. Owner: the gauntlet file (the app only counts a gauntlet match in records)
       music       { pack: a pack id | 'tune:<code-made track id>' | 'off', volume: 'low' | 'mid' | 'high', sfx: boolean };
                   no default here (the music file has its own, and reads any other stored pack as that default).
                   Owner: the music file
       look        a pack id of TWC.slotsPacks.list() ('toy' Toybox, 'neon' Neon): the look you wear in a match; no default here
                   (a missing or unknown value reads as the first pack, Toybox). Owner: the look file (slots-look.js, read through
                   TWC.slotsLook.get())

   ============================================================================================================
   THE STRIP, THE PAUSED CARD AND MUSIC
   ============================================================================================================
     The strip above the canvas (DOM, never over the canvas, fixed height so the canvas never moves): "Back" ([data-back]) on
     every screen but menu and match whose back is not null (it calls app.back()); "Menu" ([data-menu]) on a solo or Gauntlet
     match (app.pause()); "Leave" ([data-leave]) on an online match instead of Menu (app.leaveAsk()); nothing on menu. The canvas
     is centred both ways in the space under the strip.
     The Paused card ([data-pause] in index.html): a small DOM card over the canvas with "Paused", "Resume" ([data-resume],
     app.resume()) and "Quit match" ([data-quit], app.quit()). The strip and the cards take their colours from the --toy-*
     variables on <html>: the toy theme's, and while a match is shown the theme of the UI in force (THE LOOKS), else of the look you wear.
     The leave card ([data-leave-card]): the same kind of card, less dimmed, with "Leave the match?", "It counts as a loss.",
     "Leave" ([data-leave-go], app.leaveMatch()) and "Keep playing" ([data-leave-keep], app.leaveKeep()). The match keeps running
     under it. <html data-leaving="1"> is set while it is up. Any screen change hides it.
     Music: the app calls TWC.slotsSfx.unlock() (the audio context of the effects and the code-made music) and then
     TWC.slotsMusic.unlock() (each when that function exists) on the page's first pointerdown and again on its first pointerup
     (touch browsers allow audio only from the up), so both must be safe to call more than once. One pointerdown and one
     pointerup listener on the document, no more.

   SCREENS OF THIS FILE (listScreen panels over the dimmed field)
     menu     "Tower slots"; "Play Match" (play, pulsing), "Play Online" (online); a second block of two rows of halves,
              "Difficulty" and "Records", "Music" and "Look", then "How to Play" on one full-width row; small "Back to the game"
              (nav('../index.html')). back null. (Run 2 put "Look" beside "Music" and gave "How to Play" its own row: the panel
              is 494 tall instead of 434, its last button 24 px above its bottom, inside 360 x 640.)
     play     "Play Match"; "Solo Match" (app.play solo, pulsing), "Gauntlet" (gauntlet), small "Back" (menu). back 'menu'.
     online   "Play online" and, by the flow's phase: "Connecting" or "Looking for an opponent" over a moving row of dots with
              "Cancel" (cancel(), menu); "Opponent found", the opponent's name and a big 3, 2, 1 (no button); the end screens
              "You win. Your opponent left.", "You win. Your opponent lost their connection.", "The match fell out of step.
              Nothing was counted." with "Play again" and "Menu"; "Online play is not available right now. Check your
              connection." with "Back" (menu). Reaching it from any other screen starts a search. back 'menu'.
     match    TWC.slotsModes.round4.runnable exactly as the sheet runs it, hosted (solo, gauntlet) or driven (online). back:
              the quit target (online: the leave card).

   ============================================================================================================
   THE LOOKS (TWC.slotsPacks, slots-packs.js; TWC.slotsLook, slots-look.js; plan .plans/ltw-slots-run-2-packs.md, step 7)
   ============================================================================================================
     One place decides who wears what: show(). Showing 'match' calls wearFor(run) before it mounts: TWC.slotsPacks.wear(mine,
     theirs) with mine = TWC.slotsLook.get() (the stored pick; the first pack when the look file is missing) and theirs =
     TWC.slotsPacks.other(mine) for solo and gauntlet. Online (step 8): find() is given look: mine, which travels with the room,
     and theirs is the session's opponentLook (kept on the run as run.opponentLook) when it is an id of TWC.slotsPacks.list(),
     else (null: an older build or no pick; an unknown id) other(mine); the guest's flipped copy already puts it at the bottom,
     so nothing else changes. Showing any other screen calls TWC.slotsPacks.clear() first, so the menus and their dimmed field are drawn as before
     run 2 (Toybox). A rematch ("Play again", "Try again"), the next Gauntlet stage and a new online match all show 'match' again,
     so they wear afresh (and read a pick changed in between); the Paused card, the leave card and the result card are part of the
     match and keep the look. The view and the session follow the worn looks by themselves (mounts keep passing look: 'toy'): the
     ground and the figures are drawn in each side's look. Everything else (the dock, the cards, the HUD, the effects, the result
     card) is drawn in the UI in force (plan .plans/ltw-slots-neutral-ui.md, step 4), one style for the whole screen that no pack
     changes (plan .plans/ltw-slots-ui-pack.md, step 5: unless the player turns on "Match my pack"): boot() puts a UI in force
     from ?ui= (see Query), else the first of TWC.slotsPacks.uiList(), and show() decides it again every time a match is about to
     be shown, before the looks are worn and before stripTheme reads it: an explicit ?ui= wins exactly as at boot ('look' puts
     none, a known id that one, 'pack' puts 'pack', an unknown value the first UI); with no ?ui=, 'pack' when
     TWC.slotsLook.match() is true, else the first of uiList(). With 'pack' the UI is the worn pack's own when that pack has a
     ready UI (ui().from 'pack'), else the base UI (ui().from 'base'); the other player still sees your art pack as before.
     The raw ?ui= is kept on S.uiQuery. The UI is memory only: never written to the store (the switch's own key uiMatch is
     slots-look.js's), never handed to slots-net.js (the room and claim writes carry only the look). Missing TWC.slotsLook, a
     missing match() or a throw read as the switch off (the first UI). With ui()
     null (?ui=look, or no setUi) the dock and cards follow the look you wear, as run 2. The strip and the DOM cards follow too:
     applyTheme sets the --toy-* variables from ui().th while a match is shown and a UI is in force, else from worn().you.th, and
     from the toy theme on every other screen (the menus are still Toybox; nothing worn, a UI is ignored). Without TWC.slotsPacks
     nothing is worn and every match is Toybox.

   ============================================================================================================
   THE ONLINE FLOW (TWC.slotsNet, slots-net.js; TWC.slotsMirror, slots-mirror.js; plan .plans/ltw-tower-slots-pvp.md, step 5)
   ============================================================================================================
     Showing 'online' from any other screen (the menu's Play Online, go('online'), ?screen=online, play({ kind: 'online' }))
     calls TWC.slotsNet.find({ look: TWC.slotsLook.get(), onState }) (while the document is still loading, on DOMContentLoaded, so the deferred Firebase
     files are in). Without TWC.slotsNet the screen shows "not available" at once. The net layer's states move the flow:
       connecting, searching   the online screen ('searching' after 'found', reason 'opponent-left': the session is dropped and
                               the searching screen shows again, the match unmounted should it be up)
       found, starting         "Opponent found": every frame the screen's step calls session.lock.advance(session.targetTick())
                               and takes the count, min(3, max(1, ceil((startAt - serverNow()) / 1000)))
       playing                 the match: show('match', { kind: 'online', role, opponent, seed }) with TWC.host = { name:
                               session.opponentName, driver, buttons [Play again, Menu], onEnd, onButton }. The driver: match()
                               is session.lock.real for the host (me 0) and one mirror's update(session.lock.real) for the guest
                               (me 1), the same object for the match's life; advance(dt) calls session.lock.advance(session.
                               targetTick()); clock() is the server's seconds since startAt held between the rules' time t and
                               t + one tick, still while the engine waits and t once over; send(a) is session.lock.queue(
                               TWC.slotsMirror.flipAction(a)); note() is "Waiting for opponent" once the engine has been
                               waiting, or session.opponentAway has been true, for NOTE_AFTER_MS (1000 ms) without a break,
                               else ''. No bot is made.
       a normal end            (no net state) the result card: the result is recorded, "Play again" searches again (back to
                               the online screen, a new find), "Menu" calls reset() and goes to 'menu'
       left, gone, desync      the end screen (the match unmounted when it is up; it works before the match too)
       unavailable             the "not available" screen with Back
     Records: a normal end counts as any match (won / lost / drawn) plus online.played and online.won; 'left' and 'gone' count
     as a win; my own Leave (or any other way out of a match under way: Back, go(...), a new search) counts as a loss; 'desync'
     and 'unavailable' count nothing; nothing counts before the match reached startAt. Each match counts at most once.
     Leaving the online screens or the online match by any route (Cancel, Back, Menu, Leave, any go) cancels or resets the net
     layer: no search and no session runs behind another screen. TWC.capture: the view ignores TWC.host in capture mode, so an
     online match cannot be shown there; drive the online flow with capture mode off. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const LOOK = 'toy';
  // The rules system the game plays: Round four (Round three with no big versions; plan
  // .plans/ltw-slots-run-1-sound-no-big-pack-page.md, step 8). slots-ui.js, slots-net.js and slots-lockstep.js name it too.
  const SYSTEM = 'round4';
  const BACK_URL = '../index.html';
  const STORE_NAME = 'slots:v1';
  const LEVELS = ['armyOnly', 'buffsOnly', 'planner', 'mix', 'adaptive'];
  const DEFAULT_LEVEL = 2;
  const RIVAL_IDS = ['mix', 'reactor', 'planner', 'rareHunter', 'coinFlip', 'armyOnly', 'buffsOnly', 'firstCard', 'adaptive'];
  const SOLO_BUTTONS = [{ id: 'again', label: 'Play again' }, { id: 'menu', label: 'Menu' }];
  const GAUNTLET_BUTTONS = [{ id: 'map', label: 'Map' }];
  const ONLINE_BUTTONS = [{ id: 'again', label: 'Play again' }, { id: 'menu', label: 'Menu' }];
  const MATCH_TITLE = 'Match';
  // The online flow's words (plan .plans/ltw-tower-slots-pvp.md, "The app's online screens").
  const ON_WORDS = {
    connecting: 'Connecting',
    searching: 'Looking for an opponent',
    found: 'Opponent found',
    left: 'You win. Your opponent left.',
    gone: 'You win. Your opponent lost their connection.',
    desync: 'The match fell out of step. Nothing was counted.',
    unavailable: 'Online play is not available right now. Check your connection.',
    waiting: 'Waiting for opponent',
  };
  // "Waiting for opponent" shows once the engine has waited, or the opponent has been away, this long without a break (ms of
  // the session's server clock). A tap already applies 0.6 s late and a front covers 0.5 s ahead, so the engine waits only when
  // the other side's messages are more than about half a second late; one more second keeps an ordinary hiccup from flashing it.
  const NOTE_AFTER_MS = 1000;

  function blankRecords() {
    const byLevel = [];
    for (let i = 0; i < LEVELS.length; i++) byLevel.push({ played: 0, won: 0 });
    return { played: 0, won: 0, lost: 0, drawn: 0, byLevel, fastestWin: null, online: { played: 0, won: 0 } };
  }
  const DEFAULTS = {
    difficulty: DEFAULT_LEVEL,
    seedNext: 1,
    records: blankRecords(),
    gauntlet: { unlocked: 1, cleared: [] },
  };

  // The app's state. handle = the live mount (or null); run = the hosted match on screen (or null).
  const S = {
    doc: null, win: null, booted: false, screen: 'menu', params: {}, handle: null, runnable: null, rival: undefined,
    slot: null, backBtn: null, menuBtn: null, pauseEl: null, paused: false, run: null, last: null, pending: null,
    data: {}, key: STORE_NAME, backend: null, live: false, rules: null, unlocked: { down: false, up: false },
    // the online flow: leaveBtn / leaveEl = the strip's Leave and the leave card; on = the running flow (or null); onInternal
    // = true while the flow itself shows its own screen (so show() does not start a new search)
    leaveBtn: null, leaveEl: null, leaving: false, on: null, onInternal: false,
    // the raw ?ui= value read at boot (a string), or undefined when the page had none (THE LOOKS)
    uiQuery: undefined,
  };

  /* ------------------------------------------------------------------ small helpers (no DOM) */

  function log(what, e) {
    try { if (g.console) g.console.error('[tower slots] ' + what + ':', e); } catch (x) { /* ignore */ }
  }
  function isFn(v) { return typeof v === 'function'; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function int(v, d, lo, hi) { v = Math.round(num(v, d)); return v < lo ? lo : v > hi ? hi : v; }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function copyRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function parseQuery(str0) {
    const out = {};
    const s = String(str0 || '').replace(/^[?#]/, '');
    for (const part of s.split('&')) {
      if (!part) continue;
      const i = part.indexOf('=');
      const k = i < 0 ? part : part.slice(0, i);
      let v = i < 0 ? '' : part.slice(i + 1);
      try { v = decodeURIComponent(v); } catch (e) { /* keep the raw text */ }
      if (k) out[k] = v;
    }
    return out;
  }
  function styleIds() {
    const st = TWC.slotsView && Array.isArray(TWC.slotsView.styles) ? TWC.slotsView.styles : null;
    return st && st.length ? st.map((x) => x.id) : RIVAL_IDS;
  }
  function rivalOf(v) { return typeof v === 'string' && styleIds().indexOf(v) >= 0 ? v : undefined; }
  function entry(id) {
    if (id === 'match') return null;
    const e = TWC.slotsScreens && TWC.slotsScreens[id];
    return isObj(e) && isFn(e.make) ? e : null;
  }
  function known(id) { return id === 'match' || !!entry(id); }
  function idOf(v) {
    const s = String(v == null ? '' : v).replace(/^[?#]/, '').trim();
    return known(s) ? s : 'menu';
  }
  // The sheet's playable screen, or null when slots-dock.js did not register it.
  function matchRunnable() {
    const all = TWC.slotsModes;
    const m = all && typeof all === 'object' ? all[SYSTEM] : null;
    const r = m && typeof m === 'object' ? m.runnable : null;
    return r && typeof r === 'object' && isFn(r.create) && isFn(r.step) && isFn(r.draw) ? r : null;
  }
  function quitTarget() {
    return S.run && S.run.kind === 'gauntlet' && known('gauntlet') ? 'gauntlet' : 'menu';
  }

  /* ------------------------------------------------------------------ the store */

  function storageKey() {
    const w = S.win || g;
    const b = w && w.ATW_BUILD;
    const p = b && typeof b.storagePrefix === 'string' ? b.storagePrefix : '';
    return p + STORE_NAME;
  }
  function usable(st) { return !!st && (typeof st === 'object' || typeof st === 'function') && isFn(st.getItem) && isFn(st.setItem); }
  // Called by boot: find the storage, load the stored object and keep any key set before boot.
  function openStore() {
    S.key = storageKey();
    let st = usable(app.storage) ? app.storage : null;
    if (!st) {
      try { const w = S.win || g; st = w && usable(w.localStorage) ? w.localStorage : null; } catch (e) { st = null; }
      if (st) app.storage = st;
    }
    S.backend = st;
    S.live = !!st;
    let loaded = {};
    if (st) {
      try {
        const raw = st.getItem(S.key);
        const v = raw ? JSON.parse(raw) : null;
        if (isObj(v)) loaded = v;
      } catch (e) { log('store read', e); if (!(e instanceof SyntaxError)) S.live = false; }
    }
    const early = S.data;
    S.data = Object.assign(loaded, early);
    if (Object.keys(early).length) persist();
  }
  function persist() {
    if (!S.live || !S.backend) return;
    try { S.backend.setItem(S.key, JSON.stringify(S.data)); } catch (e) { log('store write', e); S.live = false; }
  }
  const store = {
    get(key, fallback) {
      const k = String(key);
      if (Object.prototype.hasOwnProperty.call(S.data, k)) return clone(S.data[k]);
      if (fallback !== undefined) return fallback;
      return Object.prototype.hasOwnProperty.call(DEFAULTS, k) ? clone(DEFAULTS[k]) : undefined;
    },
    set(key, value) {
      const k = String(key);
      if (value === undefined) delete S.data[k];
      else S.data[k] = clone(value);
      persist();
    },
    reset() {
      S.data = {};
      if (!S.live || !S.backend) return;
      try {
        if (isFn(S.backend.removeItem)) S.backend.removeItem(S.key);
        else S.backend.setItem(S.key, '{}');
      } catch (e) { log('store reset', e); S.live = false; }
    },
  };

  function level() { return int(store.get('difficulty', DEFAULT_LEVEL), DEFAULT_LEVEL, 0, LEVELS.length - 1); }
  function nextSeed() {
    const n = int(store.get('seedNext', 1), 1, 1, 1e9);
    store.set('seedNext', n + 1);
    return n;
  }
  function recordsOf(v) {
    const r = blankRecords();
    if (!isObj(v)) return r;
    for (const k of ['played', 'won', 'lost', 'drawn']) r[k] = int(v[k], 0, 0, 1e9);
    if (Array.isArray(v.byLevel)) {
      for (let i = 0; i < r.byLevel.length; i++) {
        const b = v.byLevel[i];
        if (isObj(b)) r.byLevel[i] = { played: int(b.played, 0, 0, 1e9), won: int(b.won, 0, 0, 1e9) };
      }
    }
    r.fastestWin = typeof v.fastestWin === 'number' && Number.isFinite(v.fastestWin) && v.fastestWin >= 0 ? v.fastestWin : null;
    // an object stored before online play has no online key: it reads as 0 of 0
    if (isObj(v.online)) r.online = { played: int(v.online.played, 0, 0, 1e9), won: int(v.online.won, 0, 0, 1e9) };
    return r;
  }
  function record(run, res) {
    const r = recordsOf(store.get('records'));
    r.played++;
    if (res.won === true) r.won++; else if (res.won === false) r.lost++; else r.drawn++;
    if (run.kind === 'online') {
      r.online.played++;
      if (res.won === true) r.online.won++;
    }
    if (run.kind === 'solo') {
      const b = r.byLevel[run.level];
      if (b) { b.played++; if (res.won === true) b.won++; }
      const t = num(res.time, null);
      if (res.won === true && t != null && (r.fastestWin == null || t < r.fastestWin)) r.fastestWin = Math.round(t * 10) / 10;
    }
    store.set('records', r);
  }

  /* ------------------------------------------------------------------ the hosted match */

  // buttonsOf(list, kind): an array gives the first two valid { id, label } (none valid: the kind's default); a function gives
  // a function (result) -> that array made from the caller's function's return (a throw gives the kind's default).
  function buttonsOf(list, kind) {
    if (isFn(list)) {
      return function (result) {
        let out;
        try { out = list(clone(result)); } catch (e) { log('buttons', e); out = null; }
        return buttonsOf(Array.isArray(out) ? out : null, kind);
      };
    }
    const ok = Array.isArray(list) ? list.filter((b) => isObj(b) && typeof b.id === 'string' && b.id && typeof b.label === 'string' && b.label).slice(0, 2) : [];
    return (ok.length ? ok : kind === 'gauntlet' ? GAUNTLET_BUTTONS : SOLO_BUTTONS).map((b) => ({ id: b.id, label: b.label }));
  }
  function play(opts) {
    opts = isObj(opts) ? opts : {};
    // an online match is started only by the online flow (playOnline); asked for here, it opens the search
    if (opts.kind === 'online') { go('online'); return; }
    const kind = opts.kind === 'gauntlet' ? 'gauntlet' : 'solo';
    if (!S.booted) { S.screen = 'match'; S.params = {}; S.pending = Object.assign({}, opts); return; }
    const lv = level();
    const rival = rivalOf(opts.rival) || (kind === 'solo' ? S.rival || LEVELS[lv] : 'mix');
    const given = typeof opts.seed === 'number' && Number.isFinite(opts.seed);
    const seed = given ? Math.max(1, Math.round(opts.seed)) : nextSeed();
    const run = {
      kind, rival, seed, level: kind === 'solo' ? lv : null,
      stage: opts.stage === undefined ? null : opts.stage,
      mods: isObj(opts.mods) ? opts.mods : null,
      buttons: buttonsOf(opts.buttons, kind),
      onButton: isFn(opts.onButton) ? opts.onButton : null,
      onEnd: isFn(opts.onEnd) ? opts.onEnd : null,
      opts: Object.assign({}, opts), given, result: null, recorded: false,
    };
    S.last = run;
    const host = {
      rival, seed, buttons: isFn(run.buttons) ? run.buttons : run.buttons.map((b) => ({ id: b.id, label: b.label })),
      onEnd(result) { ended(run, result); },
      onButton(id, result) { pressed(run, id, result); },
    };
    if (run.mods) host.mods = run.mods;
    show('match', { kind, stage: run.stage, rival, seed }, run, host);
  }
  // From the session's step on the frame the match ends: record once, remember, tell the caller. Never changes screens.
  function ended(run, result) {
    if (run.recorded) return;
    run.recorded = true;
    run.result = isObj(result) ? clone(result) : { won: null, hp: [0, 0], time: 0, rival: run.rival, seed: run.seed, system: SYSTEM };
    // an online match counts once: not again when its flow already counted it (it cannot, today: an end state unmounts the match)
    const counted = run.kind === 'online' && run.on && run.on.counted;
    if (run.kind === 'online' && run.on) run.on.counted = true;
    if (!counted) { try { record(run, run.result); } catch (e) { log('record', e); } }
    if (run.onEnd) { try { run.onEnd(clone(run.result)); } catch (e) { log('onEnd', e); } }
  }
  // From the session's onPointer: a result button.
  function pressed(run, id, result) {
    if (run !== S.run) return;
    const res = clone(run.result || result);
    if (run.onButton) { run.onButton(id, res); return; }
    if (id === 'again') {
      const o = Object.assign({}, run.opts);
      if (run.given) o.seed = run.seed + 1; else delete o.seed;
      play(o);
    } else if (id === 'menu') go('menu');
    else if (id === 'map') go('gauntlet');
  }

  /* ------------------------------------------------------------------ the three screens of this file */

  const UI = () => TWC.slotsUI;
  // A button that opens a screen: dimmed (and doing nothing) while that screen's file has not registered it.
  function opener(id, label, colour, size, extra) {
    const on = known(id);
    return Object.assign({ id, label, colour, size, dim: !on, onTap: on ? () => go(id) : null }, extra || {});
  }

  TWC.slotsScreens.menu = {
    title: 'Tower slots',
    back: null,
    make() {
      return UI().listScreen({
        id: 'slots-menu', title: 'Tower slots',
        build() {
          return {
            buttons: [
              opener('play', 'Play Match', 'you', 'big', { pulse: true }),
              opener('online', 'Play Online', 'gold', 'big'),
              opener('difficulty', 'Difficulty', 'crystal', 'mid', { half: true, gapBefore: 12 }),
              opener('records', 'Records', 'crystal', 'mid', { half: true }),
              opener('music', 'Music', 'crystal', 'mid', { half: true }),
              opener('look', 'Look', 'crystal', 'mid', { half: true }),
              opener('howto', 'How to Play', 'crystal', 'mid'),
              { id: 'back', label: 'Back to the game', colour: 'iron', size: 'small', gapBefore: 12, onTap: () => leave(BACK_URL) },
            ],
          };
        },
      });
    },
  };

  TWC.slotsScreens.play = {
    title: 'Play Match',
    back: 'menu',
    make(app) {
      return UI().listScreen({
        id: 'slots-play', title: 'Play Match',
        build() {
          return {
            buttons: [
              { id: 'solo', label: 'Solo Match', colour: 'you', size: 'big', pulse: true, onTap: () => app.play({ kind: 'solo' }) },
              opener('gauntlet', 'Gauntlet', 'gold', 'big'),
              { id: 'back', label: 'Back', colour: 'iron', size: 'small', gapBefore: 12, onTap: () => go('menu') },
            ],
          };
        },
      });
    },
  };

  // The online screen: one runnable for every step of the flow before and after the match. It reads the flow (S.on) on every
  // draw, pointer and targets call, so a new net state changes what it shows without a new mount.
  const ONLINE = { dots: 5, dotGap: 22, dotsH: 40, countH: 96, countSize: 72 };
  function onPhase() { return S.on ? S.on.phase : 'unavailable'; }
  function onlineContent(s) {
    const on = S.on, ph = onPhase();
    const head = (text) => ({ text, size: 18, weight: 900, role: 'head' });
    if (ph === 'connecting' || ph === 'searching') {
      return {
        lines: [head(ph === 'connecting' ? ON_WORDS.connecting : ON_WORDS.searching)],
        space: ONLINE.dotsH,
        buttons: [{ id: 'cancel', label: 'Cancel', colour: 'foe', size: 'mid', w: 180, onTap: () => onlineCancel() }],
      };
    }
    if (ph === 'found' || ph === 'starting' || ph === 'playing') {
      const name = on && on.sess && typeof on.sess.opponentName === 'string' ? on.sess.opponentName : '';
      return {
        lines: [head(ON_WORDS.found), { text: name, size: 22, weight: 900, colour: 'foe', gap: 10 }],
        space: ONLINE.countH,
        buttons: [],
      };
    }
    if (ph === 'unavailable') {
      return {
        lines: [{ text: ON_WORDS.unavailable, size: 17, weight: 900 }],
        buttons: [{ id: 'back', label: 'Back', colour: 'iron', size: 'mid', w: 180, gapBefore: 6, onTap: () => go('menu') }],
      };
    }
    // 'end' (left, gone, desync) and, should the screen ever show it, 'over'
    const words = on && ON_WORDS[on.end] ? ON_WORDS[on.end] : '';
    return {
      lines: words ? [{ text: words, size: 17, weight: 900 }] : [],
      buttons: [
        { id: 'again', label: 'Play again', colour: 'you', size: 'mid', pulse: true, gapBefore: 6, onTap: () => onlineAgain() },
        { id: 'menu', label: 'Menu', colour: 'iron', size: 'mid', onTap: () => onlineMenu() },
      ],
    };
  }
  // From the screen's step (never from draw): the engine keeps stepping from 'found' on (it steps nothing before startAt) and
  // the count, 3, 2, 1, is read from the server clock.
  function onlineStep(s) {
    const on = S.on;
    if (!on || S.screen !== 'online') return;
    const sess = on.sess;
    if (!sess || !sess.lock || !(on.phase === 'found' || on.phase === 'starting' || on.phase === 'playing')) return;
    try {
      sess.lock.advance(sess.targetTick());
      const ms = num(sess.startAt, 0) - num(sess.serverNow(), 0);
      s.ui.count = Math.min(3, Math.max(1, Math.ceil(ms / 1000)));
    } catch (e) { log('online step', e); }
  }
  function onlineDraw(ctx, s, th, L) {
    const sp = L.space, ph = onPhase();
    if (!sp) return;
    const cx = sp.x + sp.w / 2;
    if (ph === 'connecting' || ph === 'searching') {
      // the moving row of dots: each rises and fills in turn, then a short rest (the clock is s.t, advanced in step)
      const dy = sp.y + 22, p = (s.t * 4) % (ONLINE.dots + 1);
      for (let i = 0; i < ONLINE.dots; i++) {
        const k = Math.max(0, 1 - Math.abs(p - i - 0.5));
        const x = cx + (i - (ONLINE.dots - 1) / 2) * ONLINE.dotGap;
        TWC.shape.circle(ctx, th, x, dy - 6 * k, 5 + 2 * k, k > 0.3 ? 'you' : 'panelDark', { stroke: 'ink', lw: 0.8 });
      }
    } else if (ph === 'found' || ph === 'starting' || ph === 'playing') {
      const n = typeof s.ui.count === 'number' ? s.ui.count : 3;
      UI().title(ctx, th, String(n), sp.y + sp.h / 2, { x: cx, size: ONLINE.countSize, colour: 'gold' });
    }
  }
  TWC.slotsScreens.online = {
    title: 'Play online',
    back: 'menu',
    make() {
      return UI().listScreen({
        id: 'slots-online', title: 'Play online',
        init(s) { s.ui.count = 3; },
        build(s) { return onlineContent(s); },
        step(s) { onlineStep(s); },
        draw(ctx, s, th, L) { onlineDraw(ctx, s, th, L); },
      });
    },
  };

  /* ------------------------------------------------------------------ the online flow (TWC.slotsNet) */

  function net() { const n = TWC.slotsNet; return n && typeof n === 'object' && isFn(n.find) ? n : null; }
  function netCall(name, arg) {
    const n = net();
    if (!n || !isFn(n[name])) return undefined;
    try { return n[name](arg); } catch (e) { log('net ' + name, e); return undefined; }
  }
  function onlineRun() { return S.run && S.run.kind === 'online' ? S.run : null; }
  // A match under way that this page gives up (its Leave, or any other route out) counts once as my loss.
  function abandon(on) {
    if (!on || on.counted || on.phase !== 'playing') return;
    on.counted = true;
    try { record({ kind: 'online' }, { won: false }); } catch (e) { log('record', e); }
  }
  // Starts a new flow: 'connecting' at once, then the net layer's states. Ends whatever flow ran before.
  function onlineFind() {
    abandon(S.on);
    const on = {
      phase: 'connecting', state: null, backend: null, reason: null, sess: null, end: null, playing: false, counted: false,
    };
    S.on = on;
    const n = net();
    if (!n) { on.phase = 'unavailable'; on.state = 'unavailable'; on.reason = 'no-net'; return; }
    try { on.backend = n.backend; } catch (e) { on.backend = null; }
    const start = () => {
      if (S.on !== on) return;
      // my stored pick travels with the room (slots-net.js cleans it and writes nothing when it is not a clean id)
      try { n.find({ look: myLook(), onState: (st, info) => onlineState(on, st, info) }); } catch (e) {
        log('online find', e);
        on.phase = 'unavailable'; on.state = 'unavailable'; on.reason = 'error';
      }
    };
    // the Firebase scripts are deferred (index.html): a search asked for while the page is still loading waits for them
    const doc = S.doc;
    if (doc && doc.readyState === 'loading' && isFn(doc.addEventListener)) doc.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }
  // Every route away from the online screens and the online match: the net layer is reset (a search, a waiting room or a
  // session is ended; a match under way counts as my loss and the opponent gets 'left').
  function onlineStop() {
    const on = S.on;
    S.on = null;
    abandon(on);
    setLeaving(false);
    netCall('reset');
  }
  // The net layer's states, on their own timer tasks (never inside a step or a draw).
  function onlineState(on, st, info) {
    if (S.on !== on) return;
    on.state = st;
    if (st === 'connecting') {
      on.phase = 'connecting';
      if (isObj(info) && typeof info.backend === 'string') on.backend = info.backend;
    } else if (st === 'searching') {
      // also the opponent giving up before the start ('opponent-left'): the session that came with 'found' is dead
      on.sess = null; on.playing = false; on.end = null; on.phase = 'searching';
      if (isObj(info) && typeof info.backend === 'string') on.backend = info.backend;
      if (onlineRun()) showOnline();
    } else if (st === 'found' || st === 'starting') {
      if (isObj(info) && info.lock) on.sess = info;
      on.phase = st;
    } else if (st === 'playing') {
      if (isObj(info) && info.lock) on.sess = info;
      on.phase = 'playing';
      on.playing = true;
      playOnline(on);
    } else if (st === 'left' || st === 'gone' || st === 'desync') {
      onlineEnd(on, st, info);
    } else if (st === 'unavailable') {
      on.sess = null; on.phase = 'unavailable';
      on.reason = isObj(info) && typeof info.reason === 'string' ? info.reason : null;
      if (onlineRun()) showOnline();
    }
  }
  // 'left' / 'gone' (I win) and 'desync' (nothing counts), before or during the match: the end screen replaces the match.
  function onlineEnd(on, st, info) {
    if (on.phase === 'over') return;                         // a normal end came first (the net layer sends nothing then)
    const sess = isObj(info) && info.lock ? info : on.sess;
    let reached = on.playing;
    if (!reached && sess) { try { reached = num(sess.serverNow(), 0) >= num(sess.startAt, Infinity); } catch (e) { reached = false; } }
    on.phase = 'end';
    on.end = st;
    if (sess) on.sess = sess;
    if (!on.counted) {
      if (st === 'desync') on.counted = true;                // nothing is counted, now or later
      else if (reached) { on.counted = true; try { record({ kind: 'online' }, { won: true }); } catch (e) { log('record', e); } }
    }
    setLeaving(false);
    if (S.screen !== 'online') showOnline();
  }
  // The flow's own move to the online screen (unmounting the match when it is up); show() then starts no new search.
  function showOnline() {
    S.onInternal = true;
    try { show('online', {}); } finally { S.onInternal = false; }
  }
  // Buttons of the online screens and of the online result card.
  function onlineCancel() { netCall('cancel'); go('menu'); }
  function onlineAgain() { onlineFind(); showOnline(); }
  function onlineMenu() { netCall('reset'); go('menu'); }

  // The driver the session shows an online match through (slots-view.js, "The driven mode"). The host is shown the real match,
  // the guest the mirror of it (one shown object for the match's life); both see themselves at the bottom as side 0.
  function makeDriver(on, sess) {
    const L = sess.lock;
    const M = TWC.slotsMirror;
    const mir = sess.me === 1 && M && isFn(M.make) ? M.make() : null;
    const d = { clock: 0, note: '', waitSince: null, awaySince: null };
    const shown = () => (mir ? mir.update(L.real) : L.real);
    return {
      match: shown,
      advance() {
        if (S.on !== on) return;
        L.advance(sess.targetTick());
        const real = L.real, now = num(sess.serverNow(), 0);
        const t = num(real.t, 0), dt = real.R && num(real.R.dt, 0) > 0 ? real.R.dt : 0.1;
        // the clock: the server's seconds since the start, never ahead of the rules' time by more than a tick, and still while
        // the engine waits (or once the match is over)
        if (real.over || L.state !== 'run') d.clock = t;
        else if (L.waiting) d.clock = Math.max(Math.min(d.clock, t + dt), t);
        else {
          const el = (now - num(sess.startAt, now)) / 1000;
          d.clock = Math.max(Math.min(d.clock, t + dt), Math.min(Math.max(el, t), t + dt));
        }
        const live = !real.over && L.state === 'run';
        d.waitSince = live && L.waiting ? (d.waitSince == null ? now : d.waitSince) : null;
        d.awaySince = live && sess.opponentAway ? (d.awaySince == null ? now : d.awaySince) : null;
        const long = (since) => since != null && now - since >= NOTE_AFTER_MS;
        d.note = live && (long(d.waitSince) || long(d.awaySince)) ? ON_WORDS.waiting : '';
      },
      clock() { return d.clock; },
      send(a) {
        const f = M && isFn(M.flipAction) ? M.flipAction(a) : a;
        return L.queue(f) === true;
      },
      note() { return d.note; },
    };
  }
  // 'playing': the match screen, driven by the session. Its result card has "Play again" (search again) and "Menu".
  function playOnline(on) {
    const sess = on.sess;
    if (!sess || !sess.lock) return;
    const run = {
      kind: 'online', rival: null, seed: sess.seed, level: null, stage: null, mods: null,
      buttons: ONLINE_BUTTONS.map((b) => ({ id: b.id, label: b.label })), onButton: null, onEnd: null,
      opts: {}, given: true, result: null, recorded: false, on,
      opponentLook: typeof sess.opponentLook === 'string' ? sess.opponentLook : null,   // the opponent's pick (wearFor)
    };
    run.onEnd = () => { if (S.on === on) { on.phase = 'over'; on.state = 'over'; } setLeaving(false); };
    S.last = run;
    const host = {
      name: typeof sess.opponentName === 'string' ? sess.opponentName : '',
      driver: makeDriver(on, sess),
      buttons: run.buttons.map((b) => ({ id: b.id, label: b.label })),
      onEnd(result) { ended(run, result); },
      onButton(id) {
        if (run !== S.run) return;
        if (id === 'again') onlineAgain();
        else if (id === 'menu') onlineMenu();
      },
    };
    show('match', { kind: 'online', role: sess.role, opponent: host.name, seed: sess.seed }, run, host);
  }

  /* ------------------------------------------------------------------ Leave (an online match has no pause) */

  function setLeaving(on) {
    S.leaving = !!on;
    if (S.leaveEl) S.leaveEl.hidden = !S.leaving;
    const de = S.doc && S.doc.documentElement;
    if (de) {
      if (S.leaving && isFn(de.setAttribute)) de.setAttribute('data-leaving', '1');
      else if (!S.leaving && isFn(de.removeAttribute)) de.removeAttribute('data-leaving');
    }
  }
  // The strip's Leave: the card "Leave the match? It counts as a loss." over the match, which keeps running. Once the match is
  // over there is nothing to lose: straight to the menu.
  function leaveAsk() {
    const run = onlineRun();
    if (!S.booted || S.screen !== 'match' || !run) return;
    if (run.recorded) { onlineMenu(); return; }
    setLeaving(true);
  }
  function leaveKeep() { setLeaving(false); }
  // The card's Leave: my loss counted, the net layer told (my left mark: the opponent wins), back to the main menu.
  function leaveMatch() {
    const run = onlineRun();
    if (!S.booted || S.screen !== 'match' || !run) { setLeaving(false); return; }
    setLeaving(false);
    abandon(S.on);
    netCall('leave', 'quit');
    go('menu');
  }

  // The status reader for tools: a plain copy, or null when no online flow is shown.
  function onlineStatus() {
    const on = S.on;
    if (!on) return null;
    const sess = on.sess, L = sess && sess.lock ? sess.lock : null, st = L && L.stats ? L.stats : null;
    let target = null;
    if (sess) { try { target = sess.targetTick(); } catch (e) { target = null; } }
    let note = '';
    if (S.screen === 'match' && onlineRun() && S.handle && isFn(S.handle.state)) {
      try { const s = S.handle.state(); note = s && s.host && typeof s.host.note === 'string' ? s.host.note : ''; } catch (e) { note = ''; }
    }
    return {
      state: on.state, phase: on.phase, end: on.end, backend: on.backend,
      role: sess ? sess.role : null, me: sess ? sess.me : null, opponentName: sess ? sess.opponentName : null,
      opponentLook: sess && typeof sess.opponentLook === 'string' ? sess.opponentLook : null,
      tick: L ? L.tick : null, target, waiting: L ? !!L.waiting : null, lockState: L ? L.state : null,
      late: st ? st.late : null, hashes: st ? st.hashes : null, lastHashTick: st ? st.lastHashTick : null,
      away: sess ? !!sess.opponentAway : null, note,
    };
  }

  /* ------------------------------------------------------------------ navigation */

  // The one way out of the page: whatever TWC.slotsApp.nav is now (a test may have replaced it).
  function leave(url) {
    try {
      const fn = isFn(app.nav) ? app.nav : defaultNav;
      fn(url);
    } catch (e) { log('leave', e); }
  }
  function defaultNav(url) {
    const w = S.win || g;
    if (w && w.location) w.location.href = String(url);
  }

  function backOf(id) {
    if (id === 'match') return quitTarget();
    const e = entry(id);
    if (!e) return null;
    let b = e.back;
    if (isFn(b)) { try { b = b(app); } catch (x) { log('back', x); b = null; } }
    return typeof b === 'string' && b ? b : null;
  }

  function go(id, params) {
    const want = idOf(id);
    if (!S.booted) { S.screen = want; S.params = isObj(params) ? Object.assign({}, params) : {}; S.pending = null; return; }
    if (want === 'match') { play({ kind: 'solo' }); return; }
    if (want === S.screen && S.handle && params === undefined) return;
    show(want, isObj(params) ? params : {});
  }

  function back() {
    if (!S.booted) return;
    if (S.screen === 'match' && onlineRun()) { leaveAsk(); return; }
    if (S.screen === 'match') { quit(); return; }
    const b = backOf(S.screen);
    if (b) go(b);
  }

  /* ------------------------------------------------------------------ pause */

  function setPaused(on) {
    S.paused = !!on;
    if (S.pauseEl) S.pauseEl.hidden = !S.paused;
    const de = S.doc && S.doc.documentElement;
    if (de) {
      if (S.paused && isFn(de.setAttribute)) de.setAttribute('data-paused', '1');
      else if (!S.paused && isFn(de.removeAttribute)) de.removeAttribute('data-paused');
    }
  }
  function pause() {
    if (!S.booted || S.screen !== 'match' || S.paused || onlineRun()) return;
    const h = S.handle;
    if (h && isFn(h.pause)) { try { h.pause(); } catch (e) { log('pause', e); } }
    setPaused(true);
  }
  function resume() {
    if (!S.paused) return;
    const h = S.handle;
    if (h && isFn(h.resume)) { try { h.resume(); } catch (e) { log('resume', e); } }
    setPaused(false);
  }
  function quit() {
    if (!S.booted || S.screen !== 'match') return;
    if (onlineRun()) { leaveMatch(); return; }
    const target = quitTarget();
    TWC.host = null;
    setPaused(false);
    show(target, {});
  }

  /* ------------------------------------------------------------------ mounting (from boot onward) */

  function teardown() {
    const h = S.handle;
    S.handle = null;
    S.runnable = null;
    if (h && isFn(h.destroy)) { try { h.destroy(); } catch (e) { log('mount destroy', e); } }
  }
  function syncStrip(id) {
    const online = id === 'match' && !!onlineRun();
    if (S.backBtn) S.backBtn.hidden = id === 'menu' || id === 'match' || backOf(id) == null;
    if (S.menuBtn) S.menuBtn.hidden = id !== 'match' || online;
    if (S.leaveBtn) S.leaveBtn.hidden = !online;
  }
  function note(text) {
    if (!S.slot || !S.doc) return;
    const p = S.doc.createElement('p');
    p.className = 'slots-note';
    p.textContent = text;
    S.slot.appendChild(p);
  }
  // THE LOOKS: TWC.slotsPacks when it is there with what this file uses, else null (nothing is worn).
  function packsApi() {
    const P = TWC.slotsPacks;
    return P && typeof P === 'object' && isFn(P.wear) && isFn(P.worn) && isFn(P.clear) && isFn(P.other) ? P : null;
  }
  // The stored pick (TWC.slotsLook.get()), or undefined when the look file is missing (wear then reads the first pack).
  function myLook() {
    const L = TWC.slotsLook;
    if (!L || !isFn(L.get)) return undefined;
    try { const id = L.get(); return typeof id === 'string' ? id : undefined; } catch (e) { log('look get', e); return undefined; }
  }
  // The match about to be shown wears (mine, theirs): solo and Gauntlet the Rival's pack, the other one; online the opponent's
  // pick as the room carried it (run.opponentLook), read as the other one when it is not an id of P.list().
  function wearFor(run) {
    const P = packsApi();
    if (!P) return null;
    try {
      const mine = myLook();
      P.wear(mine, run && run.kind === 'online' ? theirLook(P, mine, run.opponentLook) : P.other(mine));
      return P.worn();
    } catch (e) { log('look wear', e); return null; }
  }
  // The opponent's pick when it is a pack id of P.list(); null, missing, not a string or unknown: P.other(mine). An unknown id
  // never reaches wear.
  function theirLook(P, mine, id) {
    if (typeof id === 'string' && isFn(P.list)) {
      let ids = [];
      try { const l = P.list(); ids = Array.isArray(l) ? l.map((p) => p && p.id) : []; } catch (e) { log('look list', e); ids = []; }
      if (ids.includes(id)) return id;
    }
    return P.other(mine);
  }
  function wearNothing() {
    const P = packsApi();
    if (P) { try { P.clear(); } catch (e) { log('look clear', e); } }
  }
  // THE UI: TWC.slotsPacks when it has the three UI functions, else null (no UI can be put in force).
  function uiApi() {
    const P = TWC.slotsPacks;
    return P && typeof P === 'object' && isFn(P.setUi) && isFn(P.uiList) && isFn(P.ui) ? P : null;
  }
  // The switch "Match my pack" (TWC.slotsLook.match()): false when the look file or the function is missing or throws.
  function matchOn() {
    const L = TWC.slotsLook;
    if (!L || !isFn(L.match)) return false;
    try { return L.match() === true; } catch (e) { log('look match', e); return false; }
  }
  // Puts the UI in force from ?ui= (raw, the query's value, undefined when the page has none): an explicit value wins: an id of
  // uiList() sets it, 'look' sets none, 'pack' sets 'pack', anything else (an unknown or empty value) the first of uiList(). With
  // no ?ui= at all: 'pack' when the stored switch is on, else the first of uiList(). Called at boot and again every time a match is
  // about to be shown (show()); memory only.
  function putUi(raw) {
    const P = uiApi();
    if (!P) return;
    try {
      const l = P.uiList();
      const ids = Array.isArray(l) ? l.map((u) => u && u.id).filter((x) => typeof x === 'string') : [];
      let id = ids.length ? ids[0] : null;
      if (typeof raw === 'string') {
        if (raw === 'look') id = null;
        else if (raw === 'pack') id = 'pack';
        else if (ids.includes(raw)) id = raw;
      } else if (matchOn()) id = 'pack';
      P.setUi(id);
    } catch (e) { log('ui set', e); }
  }
  // The theme the strip and the DOM cards are coloured from, in a match: the UI in force (it wins while a look is worn), else the
  // look you wear while it has a theme, else the toy theme (null).
  function stripTheme(worn) {
    if (worn) {
      const P = uiApi();
      if (P) {
        try { const u = P.ui(); if (u && u.th && u.th.c) return u.th; } catch (e) { log('ui read', e); }
      }
    }
    const th = worn && worn.you && worn.you.th;
    return th && th.c ? th : null;
  }

  // show(id, params, run?, host?): always mounts afresh. run and host only for 'match' (from play).
  function show(id, params, run, host) {
    // leaving the online screens and the online match by any route resets the net layer; reaching the online screen from
    // anywhere else starts a new search
    const online = id === 'online' || (id === 'match' && !!run && run.kind === 'online');
    if (!online && S.on) onlineStop();
    teardown();
    setPaused(false);
    setLeaving(false);
    TWC.host = null;
    S.run = id === 'match' ? run || null : null;
    // THE LOOKS: the match wears the stored pick against the other pack before it mounts; every other screen wears nothing. The
    // strip's and the cards' colours follow (the worn look's theme in a match, the toy theme elsewhere).
    const doc = S.doc;
    if (id === 'match') {
      // the UI in force is decided here, every time, before the looks are worn and before stripTheme reads it (THE LOOKS)
      putUi(S.uiQuery);
      applyTheme(doc, stripTheme(wearFor(S.run)));
    } else { wearNothing(); applyTheme(doc); }
    if (id === 'online' && !S.onInternal) onlineFind();
    S.screen = id;
    S.params = isObj(params) ? Object.assign({}, params) : {};
    const e = entry(id);
    const ttl = id === 'match' ? MATCH_TITLE : e && typeof e.title === 'string' && e.title ? e.title : 'Tower slots';
    if (doc.documentElement && isFn(doc.documentElement.setAttribute)) doc.documentElement.setAttribute('data-screen', id);
    syncStrip(id);
    doc.title = id === 'menu' ? 'Tower slots' : ttl + ' | Tower slots';
    const slot = S.slot;
    if (!slot) return;
    slot.textContent = '';
    let runnable = null;
    if (id === 'match') {
      runnable = matchRunnable();
      TWC.host = host || null;
    } else if (e) {
      try { runnable = e.make(app); } catch (x) { log('make ' + id, x); runnable = null; }
    }
    if (!runnable || !isFn(runnable.create) || !isFn(runnable.step) || !isFn(runnable.draw)) {
      note(id === 'match' ? 'Tower slots did not load. Press Menu and try again.' : 'This screen did not load. Press Back and try again.');
      return;
    }
    let h = null;
    try {
      TWC.rival = S.rival;
      h = TWC.mount(slot, runnable, {
        look: LOOK, seed: 1, loop: false, controls: false, caption: false, frame: false,
        label: 'Tower slots: ' + ttl, rival: S.rival,
      });
    } catch (x) {
      log('mount ' + id, x);
      note('This screen stopped with an error. Press Back to go back.');
      return;
    }
    S.handle = h || null;
    S.runnable = runnable;
    // the match screen: keep the pointer on the canvas while a thumb is down, so a drag that leaves it still ends there
    if (id === 'match' && h && h.root && isFn(h.root.querySelector)) {
      const cv = h.root.querySelector('canvas');
      if (cv && isFn(cv.addEventListener)) {
        cv.addEventListener('pointerdown', (ev) => { try { if (isFn(cv.setPointerCapture)) cv.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ } });
      }
    }
  }

  function seek(seconds) {
    const h = S.handle;
    if (!h || !isFn(h.seek)) return;
    try { h.seek(seconds); } catch (e) { log('seek', e); }
  }

  function targets() {
    const h = S.handle, r = S.runnable;
    if (!h || !r || !isFn(h.state)) return [];
    const st = h.state();
    if (!st) return [];
    try {
      if (S.screen === 'match') {
        const p = TWC.slotsView && isFn(TWC.slotsView.picker) ? TWC.slotsView.picker(st) : null;
        return (p && Array.isArray(p.buttons) ? p.buttons : []).map((b) => ({ id: b.id, label: b.label, rect: copyRect(b.rect) }));
      }
      if (!isFn(r.targets)) return [];
      const list = r.targets(st);
      return (Array.isArray(list) ? list : []).filter((b) => b && b.rect).map((b) => ({ id: b.id, label: b.label, rect: copyRect(b.rect) }));
    } catch (e) { log('targets', e); return []; }
  }

  /* ------------------------------------------------------------------ boot */

  // The strip's and the cards' colours, as CSS variables on <html>: from th (the UI's theme, else the worn look's, in a match) or,
  // left out, from the toy theme.
  function applyTheme(doc, th0) {
    const th = th0 && th0.c ? th0 : TWC.themes && TWC.themes.toy;
    const st = doc && doc.documentElement && doc.documentElement.style;
    if (!th || !th.c || !st || !isFn(st.setProperty)) return;
    const c = th.c;
    st.setProperty('--toy-bg', c.bg);
    st.setProperty('--toy-ink', c.ink);
    st.setProperty('--toy-panel', c.panel);
    st.setProperty('--toy-panel-dark', c.panelDark);
    st.setProperty('--toy-shade', c.shade);
    st.setProperty('--toy-you', c.you);
    st.setProperty('--toy-you-dark', c.youDark);
    st.setProperty('--toy-iron', c.iron);
    st.setProperty('--toy-iron-dark', c.ironDark);
    st.setProperty('--toy-foe', c.foe);
    st.setProperty('--toy-foe-dark', c.foeDark);
  }
  function unlockMusic(kind) {
    if (S.unlocked[kind]) return;
    S.unlocked[kind] = true;
    // the effects' audio context first (the code-made music plays through it), then the music player
    const fx = TWC.slotsSfx;
    if (fx && typeof fx === 'object' && isFn(fx.unlock)) { try { fx.unlock(); } catch (e) { log('sfx unlock', e); } }
    const mu = TWC.slotsMusic;
    if (mu && typeof mu === 'object' && isFn(mu.unlock)) { try { mu.unlock(); } catch (e) { log('music unlock', e); } }
  }
  function wire(el, fn) {
    if (el && isFn(el.addEventListener)) el.addEventListener('click', (ev) => { if (ev && isFn(ev.preventDefault)) ev.preventDefault(); fn(); });
  }

  function boot(doc) {
    if (!doc || S.booted) return;
    S.booted = true;
    S.doc = doc;
    S.win = doc.defaultView || g;
    const query = parseQuery(S.win.location ? S.win.location.search : '');

    // capture mode first: before anything mounts
    if (query.capture === '1' || query.capture === 'true' || S.win.TWC_CAPTURE === true) {
      TWC.capture = true;
      if (doc.documentElement && doc.documentElement.classList) doc.documentElement.classList.add('capture');
    }
    S.rival = rivalOf(query.rival);
    // the raw ?ui= value (undefined when the page has none) is kept: show() decides the UI again for every match
    S.uiQuery = Object.prototype.hasOwnProperty.call(query, 'ui') ? query.ui : undefined;
    putUi(S.uiQuery);
    if (isFn(TWC.setCurrentLook)) TWC.setCurrentLook(LOOK);
    applyTheme(doc);
    openStore();
    // the stored music choice reaches the code-made music and the effects before any match can begin (it makes no sound and
    // creates no audio: the tune is set to its track and switched on under a code-made choice, and switched off under a composer
    // pack or Off, so a match start cannot play it over them)
    const mu0 = TWC.slotsMusic;
    if (mu0 && typeof mu0 === 'object' && isFn(mu0.apply)) { try { mu0.apply(); } catch (e) { log('music apply', e); } }

    const q = isFn(doc.querySelector) ? (sel) => doc.querySelector(sel) : () => null;
    S.slot = q('[data-slot="screen"]');
    S.backBtn = q('[data-back]');
    S.menuBtn = q('[data-menu]');
    S.pauseEl = q('[data-pause]');
    S.leaveBtn = q('[data-leave]');
    S.leaveEl = q('[data-leave-card]');
    wire(S.backBtn, back);
    wire(S.menuBtn, pause);
    wire(q('[data-resume]'), resume);
    wire(q('[data-quit]'), quit);
    wire(S.leaveBtn, leaveAsk);
    wire(q('[data-leave-go]'), leaveMatch);
    wire(q('[data-leave-keep]'), leaveKeep);
    if (isFn(doc.addEventListener)) {
      doc.addEventListener('pointerdown', () => unlockMusic('down'), true);
      doc.addEventListener('pointerup', () => unlockMusic('up'), true);
    }

    const first = Object.prototype.hasOwnProperty.call(query, 'screen') ? idOf(query.screen) : S.screen;
    const pend = S.pending;
    S.pending = null;
    if (first === 'match') play(pend || { kind: 'solo' });
    else show(first, S.params);
    app.ready = true;
  }

  const app = {
    boot, go, back, seek, targets, play, pause, resume, quit, store,
    leaveAsk, leaveKeep, leaveMatch, online: onlineStatus,
    nav: defaultNav, ready: false, storage: null,
    levels: LEVELS.slice(),
    level,
    rules() {
      if (!S.rules && TWC.slots && isFn(TWC.slots.create)) S.rules = TWC.slots.create({ system: SYSTEM, seed: 1 }).R;
      return S.rules;
    },
    styles() {
      const st = TWC.slotsView && Array.isArray(TWC.slotsView.styles) ? TWC.slotsView.styles : [];
      return st.map((x) => ({ id: x.id, name: x.name, group: x.group, how: x.how }));
    },
    get screen() { return S.screen; },
    get params() { return Object.assign({}, S.params); },
    get paused() { return S.paused; },
    get leaving() { return S.leaving; },
    get music() { const m = TWC.slotsMusic; return m && typeof m === 'object' ? m : null; },
    get last() {
      const r = S.last;
      return r ? { kind: r.kind, stage: r.stage, rival: r.rival, seed: r.seed, level: r.level, result: clone(r.result) } : null;
    },
  };
  TWC.slotsApp = app;
})(globalThis);
