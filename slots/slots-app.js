/* Tower slots inside the game: slots-app.js, the app core of www/slots/index.html (plan .plans/ltw-tower-slots-full-ui.md,
   step 2, "The app core"; online play, plan .plans/ltw-tower-slots-pvp.md, step 5; the sheet 8 menu, the doors and the wrapped
   match, plan .plans/ltw-slots-menu-into-game.md, step 5, "The contract", part D; the short doors on every hop, the default
   corner, the closed menu buttons, Looks closed and the phone's back, plan .plans/ltw-slots-monday-fixes.md, step 3, "The
   contract", D; the title screen with Learn and Cards, Play always a solo match and the version text, plan
   .plans/ltw-slots-title-learn-cards.md, step 3, contract B). A screen router with one change of screen at a
   time behind a cover (TWC.menuTrans), the store, the hosted match flow round TWC.menuBattle (the pause button, the paused card,
   the online leave card and the result card, all drawn on the canvas), the online flow (THE ONLINE FLOW below) and two screens:
   menu (sheet 8's TWC.menuScreen) and online (a TWC.menuList screen). The match screen is built in. Every other screen comes from
   its own file through TWC.slotsScreens. The page has no strip and no DOM card: everything a player touches is on the canvas.

   THE COPIED SCRIPTS. engine.js, rules-slots.js, slots-sfx.js, slots-tune.js, slots-view.js, slots-dock.js, pack-page.js,
   slots-packs.js, the four Orcs scripts (slots-orcs.js, slots-orcs-fighters.js, slots-orcs-riders.js, slots-orcs-works.js), the
   four Aliens scripts (slots-aliens.js, slots-aliens-fighters.js, slots-aliens-riders.js, slots-aliens-works.js) and
   slots-roster.js in this folder are byte-identical copies of ../../../concepts/sheet-7/ (the Overhill repo);
   learn-core.js, learn-story.js, learn-press.js and learn-cards.js from sheet 9 (the tutorial match and the Cards, used only by
   slots-learn.js); menu-art.js, menu-kit.js, menu-screen.js, menu-list.js, menu-trans.js, slots-field.js and menu-battle.js from
   sheet 8 (the menu, the list screen in the menu's look, the transitions, the field's scenery switch and the wrapper round a match). All are written only by tools/sync-slots.mjs and proved by its --check against SYNC.json. They are
   never edited here.
   This file uses them only through TWC.mount, TWC.setCurrentLook, TWC.slots.create, TWC.slotsView (styles, picker), TWC.slotsModes
   .round5.runnable (the system is the one constant SYSTEM below), TWC.slotsSfx.unlock (the first tap, and at boot inside the app: unlockAtBoot), TWC.slotsPacks (THE LOOKS
   below), TWC.slotsRoster.apply (once, at boot), TWC.menuScreen.make, TWC.menuList.listScreen, TWC.menuKit.title, TWC.menuTrans.wrap and off, TWC.slotsField.on and
   TWC.menuBattle (wrap, pause, resume, paused, ask, asking). It never reads the Rival's dock.

   RULES FOR EVERY FILE IN THIS FOLDER (the screen files included). A classic script on the one global TWC; nothing touches the
   DOM or draws at load (all DOM work starts in TWC.slotsApp.boot(doc), all drawing in a mounted runnable's draw). Deterministic:
   no system random, no wall clock, no network, no timer; every animation clock advances in a runnable's step, never in its draw,
   so a frame drawn straight after seek equals a played frame. The one queued call is the swap of screens (queueMicrotask, see
   CHANGING SCREENS). Never the Rival's dock (TWC.slots.dockOf(m, 1)). Canvas buttons at least 44 logical px tall. Document-relative
   paths only. Never change screens from a draw. The one exception to "no network" is the online flow in this file: it reaches
   the network only through TWC.slotsNet (slots-net.js, which owns the clock, the timers and the database) and reads time only
   through session.serverNow(), from a step or a net state, never from a draw. It never calls firebase or MP itself.

   LOAD ORDER (index.html): ../build-info.js, engine.js, rules-slots.js, slots-sfx.js, slots-tune.js, slots-view.js,
   slots-dock.js, pack-page.js, slots-packs.js, slots-orcs.js, slots-orcs-fighters.js, slots-orcs-riders.js, slots-orcs-works.js,
   slots-aliens.js, slots-aliens-fighters.js, slots-aliens-riders.js, slots-aliens-works.js,
   slots-roster.js, learn-core.js, learn-story.js, learn-press.js, learn-cards.js, menu-art.js,
   menu-kit.js, menu-screen.js, menu-list.js, menu-trans.js, slots-field.js, menu-battle.js, slots-ui.js, then the three Firebase
   compat SDK files and ../multiplayer.js (all four deferred: they run after parsing, after boot), slots-mirror.js,
   slots-lockstep.js, slots-net.js, slots-app.js, slots-screens.js, slots-road.js, slots-gauntlet.js, slots-howto.js,
   slots-learn.js, slots-music.js, slots-look.js, then TWC.slotsApp.boot(document). A screen file that is missing simply leaves
   its screens unregistered (the menu's button for it does nothing); a missing slots-net.js makes Play Online show the "not
   available" screen; a missing slots-packs.js wears nothing; a missing slots-roster.js leaves Neon listed and Orcs and Aliens out;
   missing Orcs or Aliens scripts leave that pack out (a page that cannot make a canvas leaves Blobbins alone); missing learn scripts leave the menu's Learn falling through
   to the slides ('howto') and its Cards doing nothing (SCREENS OF THIS FILE, menu); a missing slots-road.js (the Gauntlet map's
   drawing, TWC.slotsRoad) leaves the Gauntlet screen a plain list with a Back; a missing
   menu-trans.js changes screens at once with no cover; a missing menu-battle.js gives the match the session's own result card
   (the host then carries buttons and onButton, as before contract D) and no pause button.

   ============================================================================================================
   REGISTERING A SCREEN (what a screen file does)
   ============================================================================================================
     TWC.slotsScreens = TWC.slotsScreens || {};          // at load, in every file that registers
     TWC.slotsScreens[id] = {
       title,        // string: the document title ("<title> | Tower slots") and the canvas label
       back,         // where app.back() goes: a screen id, a function (app) -> id, or null (nothing). Most sub-screens: 'menu'
       make(app)     // -> a runnable, called every time the screen is shown (app.params is already set). One mount at a time:
                     // the old mount is destroyed before make is called for the next
       match,        // optional: true dresses the screen like a solo match before it mounts (THE LOOKS: the Tower UI, your
                     // stored pick against the enemy pack, as a solo match, the field's scenery on) and keeps the pointer on the canvas
                     // while a thumb is down. TWC.host stays null, there is no hosted run and nothing is recorded
                     // (slots-learn.js: 'guided' and 'cards')
       corner,       // optional: the control in the top left corner, drawn and touched by TWC.menuBattle (its opts.top): an
                     // object { id, icon, label, onTap(), shown(st) } (menu-battle.js), or a function (app) -> such an object
                     // or null, asked every time the screen is shown. THE DEFAULT (plan .plans/ltw-slots-monday-fixes.md,
                     // contract D): an entry with no corner field (undefined) whose back, asked when the screen is shown, is a
                     // screen id gets the round Back button { id: 'back', icon: 'back', onTap: () => app.back() } (target
                     // { id 'back', label 'back', rect 4, 4, 44 x 44 }, listed after the screen's own targets). It is the one
                     // way back on every screen: a screen draws no Back row of its own. corner: null means no corner; a
                     // function that returns null gives none; an entry whose back is null (the menu, the first-time tutorial)
                     // gets none. The tutorial's Skip is its own corner. The wrapper hides the corner once a hosted session's
                     // match is over
       doors,        // optional: true enters the screen through the doors ('gate', card "Get ready!") instead of the short
                     // doors ('again')
       result        // optional, read only with match: true: { buttons, onResult(id, app), session(st) } (or a function (app)
                     // -> that object, asked every time the screen is shown), handed to TWC.menuBattle.wrap as its buttons,
                     // onResult and session, so a director whose session has host.card false gets the wrapper's result card
     };
     A made runnable is wrapped, from the inside out: TWC.menuBattle.wrap(r, { top: corner or 'none', buttons, onResult,
     session }) for an entry with a corner (its own or the default) or with match: true (only top when result is missing); then
     always TWC.menuTrans.wrap(x, enter). Without TWC.menuBattle the made runnable is mounted bare (no corner). The old field skip
     is gone and ignored (a corner replaces it).
     runnable = { id, title, length: 0, create(seed), step(s, dt), draw(ctx, s, th), onPointer(s, type, x, y),
                  targets(s) -> [{ id, label, rect: { x, y, w, h }, dim }] }
       It is mounted with TWC.mount(slot, wrapped, { look: 'toy', seed: 1, loop: false, controls: false, caption: false,
       frame: false, label }). length 0 keeps it stepping. onPointer gets 'down' | 'move' | 'up' in logical 360 x 640 units;
       a touch counts when it goes down and comes up on the same control (TWC.menuList.listScreen builds a whole screen that
       way: a panel with a title, lines and buttons in the menu's look; the old kit, TWC.slotsUI.listScreen, still acts on
       'down'). Ignore touches in capture mode (TWC.capture true). targets(s) lists every button for the check and the capture
       tool (rects inside the canvas, h >= 44).
     Ids in use: 'menu', 'online' (this file), 'match' (built in; registering it does nothing), and for the other files
     'settings', 'difficulty', 'records' (slots-screens.js), 'gauntlet' (slots-gauntlet.js), 'howto' (slots-howto.js), 'learn',
     'cards', 'guided' (slots-learn.js), 'music' (slots-music.js), 'look' (slots-look.js). 'play' is no longer a screen.
     A screen file must not: touch the DOM, mount anything itself, set TWC.host (use app.play), write TWC.rival, TWC.capture or
     TWC.menuTrans.off, keep a reference to a mount, change screens from a runnable's step or draw, from make or from a match's
     onEnd (only from a pointer handler, a corner's onTap or a result button), or write a store key it does not own (THE STORE).

   ============================================================================================================
   THE APP (app = TWC.slotsApp; the same object is passed to make(app))
   ============================================================================================================
     boot(doc)       first applies the roster, once: TWC.slotsRoster.apply() when it is a function, inside try/catch (a throw is
                     logged and boot goes on; THE LOOKS), then reads the query, puts the house board in force (TWC.slotsView.boardLive.base:
                     the board of concept sheet 10, phone 3, lane BOARD_LANE over TWC.slotsView.BOARD_NEW, unless the query says ?board=old
                     or BOARD_LANE is null, then null, today's board; read by every match view when it is made, so solo, Gauntlet, online and
                     the guided first match all follow it, on Play again too; it never touches the rules, so an old-board page and a
                     new-board page still play the same online match), sets TWC.capture, TWC.rival and (capture mode or ?trans=off) TWC.menuTrans.off = true, puts a
                     UI in force, the toy look, resolves the store, applies the stored music choice (TWC.slotsMusic.apply(), which
                     sets the music and the effects and starts nothing), listens for the first pointer (MUSIC below) and shows the
                     first screen with no entrance. A second call does nothing.
     go(id, params, kind)  asks for screen id (a registered id or 'match'; anything else means 'menu') with params (any object;
                     default {}), which app.params holds while it is shown. kind is the cover: 'again' (the default: the short
                     doors, shut and open, no card), 'gate' (the doors and the card "Get ready!"; the default for an entry with
                     doors: true) or 'fade'. go('match') is
                     play({ kind: 'solo' }). Asking for the screen already shown (or already asked for) with no params does
                     nothing; with params it is shown afresh. Leaving 'match' always clears TWC.host. Before boot it only records
                     the screen boot starts on.
     back()          goes to the current screen's back (a screen id, or a function (app) -> id); nothing when it is null. On
                     'match' it quits the match like the paused card's Quit (records nothing; to 'gauntlet' for a Gauntlet match,
                     else 'menu'); on an online match it opens the leave card instead (leaveAsk). The default corner calls it.
     backKey()       the phone's back (Android). Nothing during a change (busy) or before boot. On 'menu': the App plugin's
                     minimizeApp() (the app goes to the background), else its exitApp(), each only when it is a function, behind
                     try/catch (a returned promise's rejection is logged); without the plugin nothing. On 'match': nothing once
                     the match is over (its result card); online, the leave card closed when it is up (leaveKeep) and opened when
                     it is not (leaveAsk); solo and Gauntlet, resume() when paused, else pause(). Any other screen: back() (so the
                     first-time tutorial, whose back is null, does nothing). boot adds one listener, once:
                     window.Capacitor.Plugins.App.addListener('backButton', () => app.backKey()), only when addListener is a
                     function there (inside try/catch); with no Capacitor nothing is added
     soon            (getter) a copy of the menu's closed controls, [] today: none is closed (SCREENS OF THIS FILE, menu)
     busy            (getter) true from a change's request to its swap (CHANGING SCREENS)
     screen          (getter) the screen shown (before boot the one recorded; 'menu' by default). It changes at the swap
     params          (getter) a copy of the current screen's params. It changes at the swap
     board           (getter) the house board in force, TWC.slotsView.boardLive.base (frozen { laneW, ...BOARD_NEW }), or null for
                     today's board (also null before boot sets it, with ?board=old, or when TWC.slotsView has no boardLive)
     play(opts)      asks for a hosted match on the 'match' screen (see THE HOSTED MATCH)
     last            (getter) a copy of the latest match shown by play: { kind, stage, rival, seed, level, result } (result
                     null until it ends), or null
     store           the store (see THE STORE); works before boot (memory only until boot)
     storage         the backing storage, an object with getItem and setItem (removeItem optional). Set it before boot to inject
                     one (a test's memory object); left null, boot uses the window's localStorage, and memory when that is
                     missing or throws
     rules()         the Round five rules object (TWC.slots.create({ system: 'round5', seed: 1 }).R, made once and cached).
                     Read it; never write it
     styles()        the nine Rival styles, copies of TWC.slotsView.styles: [{ id, name, group, how }] in the picker's order
     levels          the style ladder without the brain: the five difficulty levels' Rival style ids, easiest first,
                     ['armyOnly', 'buffsOnly', 'planner', 'mix', 'adaptive'] (store key difficulty is an index into it). A Solo
                     Match plays them only when rival-brain.js is not loaded (tuned() false)
     levelIds        the brain's five level ids by difficulty index, a copy: ['veryEasy', 'easy', 'normal', 'hard', 'veryHard']
                     (TWC.rivalBrain.LEVELS; plan .plans/ltw-tuner-levels-into-game.md, contract G3)
     tuned()         true when the brain gives dials for all five levels (TWC.rivalBrain is an object with the functions bot and
                     levelDials, and levelDials(levelIds[i]) is an object for every i); then a Solo Match at the stored difficulty
                     plays the tuner's Rival for that level (THE HOSTED MATCH)
     level()         the stored difficulty index, 0 to 4 (default 2)
     music           (getter) TWC.slotsMusic when that global is an object, else null
     seek(seconds)   seek(seconds) on the current mount (capture mode: recreate and step to that time, draw once)
     targets()       the mounted wrapper's targets(state) on every screen, the match included: [{ id, label, rect, dim }] in
                     logical units, and a slide bar (the Sound screen's music and effects) also { kind: 'slider', value } with
                     value 0..1 (a finite number, else 0), no other entry has kind or value; [] before boot, when nothing is mounted and during a transition. The menu's ids: play,
                     gauntlet, online, learn, cards, settings, looks (a control with dim: true while it is in soon; the version
                     bar is not a target); a
                     running solo or Gauntlet match's: pause; paused: resume, quit; an online match's: leave, and with its card
                     up keep, go; a settled result card's: its buttons (solo again, menu; Gauntlet the Gauntlet file's; online
                     again, menu); a screen with a corner: its own targets, then the corner's (the default corner: back); the
                     online screen's by phase (THE ONLINE FLOW): connecting and searching: cancel, back (the corner); found:
                     none; end (left, gone, desync): again, menu; unavailable: back (the corner) alone
     pause()         a solo or Gauntlet match only: pauses it through TWC.menuBattle.pause on the mounted state (what the pause
                     button does: the paused card with Resume and Quit). Nothing on an online match, once it is over or during
                     a change
     resume()        TWC.menuBattle.resume on the mounted state (the card's Resume)
     quit()          the card's Quit: records nothing and goes to 'gauntlet' for a Gauntlet match (or 'menu' if that screen is
                     not registered), else 'menu'. On an online match it is leaveMatch()
     paused          (getter) TWC.menuBattle.paused of the mounted match's state
     leaveAsk()      online match only: opens the wrapper's leave card ("Leave the match?", "It counts as a loss.", "Keep
                     playing", "Leave"; TWC.menuBattle.ask); the match keeps running under it. Once the match is over it goes
                     straight to the menu (as the result card's Menu)
     leaveKeep()     closes the leave card (its "Keep playing")
     leaveMatch()    the leave card's "Leave" (its onLeave): counts a loss (once, when the match is under way and not yet
                     counted), calls TWC.slotsNet.leave('quit') (the opponent gets 'left') and goes to 'menu'
     leaving         (getter) TWC.menuBattle.asking of the mounted online match's state
     online()        the status reader for tools: null when no online flow is shown, else a fresh plain object { state (the
                     last net state, 'over' after a normal end), phase (the online screen's: connecting | searching | found |
                     starting | playing | over | end | unavailable), end (null | 'left' | 'gone' | 'desync'), backend, role,
                     me, opponentName, opponentLook, tick, target, waiting, lockState, late, hashes, lastHashTick, away, note
                     (the pill the match shows now, '' for none), lead (the match driver's lead() now, in seconds: the time
                     from now until a tap sent now shows its effect; null when no online match is shown or the driver has none),
                     ahead (the number of taps the shown match is showing ahead, the length of its s.ahead.list; 0 when the view
                     has no s.ahead), link (the session's link() readout, { samples, typical, slow, worst } in ms, or null under
                     20 samples), waitedMs (whole ms the engine has waited for the opponent in this flow's match, 0 before one) };
                     the session fields are null before 'found' and after an 'opponent-left' search. It stays readable on the end
                     screens until the flow is left
     ready           false until the first screen has been shown
     version()       the build's version text { short, full }, read from the page's window.ATW_BUILD (the booted page's window,
                     else the global) on every call, with no clock object (the date is read from the string). full:
                     ATW_BUILD.label when it is a non-empty string, else "Dev build". short: "<stage> <dot> <Mon D>" when
                     ATW_BUILD.stage is a non-empty string and ATW_BUILD.date starts YYYY-MM-DD with a month 01 to 12 and a day
                     01 to 31 (the months Jan to Dec, the day without a leading zero, <dot> a middle dot U+00B7 with a space each
                     side); else the label when there is one; else "Dev build". The test site's { stage 'Alpha', date
                     '2026-12-05', label } gives short "Alpha <dot> Dec 5" and the label as full; the local { channel 'dev' }
                     gives "Dev build" for both. The title screen's version bar shows short (SCREENS OF THIS FILE, menu) and
                     Settings' last row shows full (slots-screens.js). Plan .plans/ltw-slots-title-learn-cards.md, contract B
   Gone with contract D: nav, skip, "Back to the game", the 'play' screen, the strip, the DOM cards and the data-paused and
   data-leaving attributes.
   Query (location.search): ?screen=<a registered id or match> picks the first screen (unknown: menu); ?screen=match plays a
   solo match (in capture mode the sheet's capture match: TWC.host is ignored there); ?capture=1 (or true, or a global
   TWC_CAPTURE = true) sets TWC.capture = true before anything mounts, adds the class "capture" to <html> and switches the
   transitions off; ?trans=off switches the transitions off (TWC.menuTrans.off = true; without either the app leaves off as it
   found it); ?rival=<id> (one of the nine style ids; anything else is ignored) is set as TWC.rival before every mount and is
   the Rival of every solo match started without opts.rival (overriding the difficulty): it still gives that style's bot, never
   the tuned brain's; a Gauntlet match never reads it; ?ui=<id> (an id of
   TWC.slotsPacks.uiList()) puts that UI in force, ?ui=look puts none (the UI follows the look you wear), ?ui=pack puts 'pack',
   anything else (an unknown or empty value) the first of uiList(); with no ?ui= at all the UI is always 'tower' (THE LOOKS);
   ?board=old gives today's narrow board for that page load (see boot under THE APP; any other value, or none, gives the house board).
   <html data-screen="<id>"> follows the screen shown.

   ============================================================================================================
   CHANGING SCREENS (TWC.menuTrans, menu-trans.js)
   ============================================================================================================
     Every mount is TWC.menuTrans.wrap(x, enter), x being the made runnable (wrapped by TWC.menuBattle where REGISTERING A
     SCREEN says) or the match. enter is null for the first screen at boot (and a fall back to the menu), else { kind, info }.
     The kinds (plan .plans/ltw-slots-monday-fixes.md, contract D): into a solo or Gauntlet match and into an entry with doors:
     true 'gate', its card's title (info.title) the run's title (app.play's opts.title) or "Get ready!"; the online flow's own
     moves 'fade' (the online screen to the online match, the match or a change on its way to it back to the online screen for
     an end screen or a new search, the searching screen shown again after 'opponent-left', "Play again" from an online result
     or end screen); every other change 'again', the short doors (shut, open, no card): a menu hop, back(), a result button
     that plays the same match again (the Gauntlet file's retry passes enter: 'again'), leaving a match to the menu or the map (the
     result card's Menu or Map, the paused card's Quit, the leave card's Leave) and leaving the online screens to the menu
     (Cancel, Menu, the corner). go's kind and play's opts.enter choose another (an explicit kind always wins).
     One change at a time. A request (go, back, play, quit, a result button, a menu tap, a net state, a tool) asks the mounted
     wrapper to leave(state, kind, done) with the target's kind and sets busy. When done is called inside that same leave call
     (TWC.menuTrans.off) the swap happens at once, in that call; otherwise done comes from the old screen's step once its cover
     is shut, and the swap runs on a microtask after that step (window.queueMicrotask, else globalThis.queueMicrotask), or at once
     where there is neither. While a change is on its way out a new request starts no second leave: it replaces where the change
     goes (the latest wins), so a net state that arrives during a fade is never lost. Nothing is made for a target until the
     swap: the swap stops the net layer when the target is not an online screen, destroys the old mount, makes the match's run
     (its seed, app.last) or the screen, dresses it (THE LOOKS), sets app.screen and app.params and mounts. A hosted match that
     is left before its end (any request while it runs) is dropped there and then: its end, should it come during the way out,
     records nothing.
     A screen that fails to make or mount is logged; anything but the menu falls back to the menu (no entrance); a menu that fails
     leaves the note "Tower slots did not load. Reload the page to try again." in the slot.

   ============================================================================================================
   THE HOSTED MATCH (app.play)
   ============================================================================================================
     app.play({ kind, rival, seed, mods, stage, level, enemy, title, enter, buttons, onButton, onEnd })
       kind      'solo' (default) | 'gauntlet' | 'online'. An online match is started only by the online flow (from the net
                 layer's 'playing'; THE ONLINE FLOW); play({ kind: 'online' }) does go('online'), which starts a search
       rival     a Rival style id. Solo default: ?rival when given, else the tuned level (below) when app.tuned(), else
                 app.levels[app.level()]. Gauntlet: not read when level is valid (below); else the given style, default 'mix'
       seed      the match seed (a finite number, rounded, at least 1). Default: the store's seedNext, taken at the swap and
                 then raised by one (so each new match is a new seed without any system random)
       mods      optional rules override, passed to TWC.slots.create({ system: 'round5', seed, mods }) (mods.R overrides rules)
       stage     optional (a Gauntlet fight's number, 1 to 15); kept in app.last and app.params. With a valid level it also picks
                 the fight's own dials, its strength (below)
       level     Gauntlet only: the fight's level, a whole number 0 to 4 (an index into app.levelIds; anything else counts as
                 missing). The match plays the tuner's Rival under that level's name, whatever the stored difficulty and ?rival
                 say, at the strength of the fight's stage, else of this level (below)
       enemy     Gauntlet only: the pack id of the race fought (THE LOOKS, theirs); missing or not listed: a pick as in a solo match
       title     optional, a non-empty string: the doors card's title (default "Get ready!"); a Gauntlet fight passes "Fight n"
       enter     optional: 'gate' (the default: the doors, the card and 3, 2, 1), 'again' (the doors shut and open, no card) or
                 'fade'
       buttons   the result card's buttons: an array, or a function (result) -> array called once when the card first needs
                 it. The array is [{ id, label }] (strings), its first two valid entries kept. A throw, a non-array or no valid
                 entry gives the kind's default: solo [{ id: 'again', label: 'Play again' }, { id: 'menu', label: 'Menu' }];
                 gauntlet [{ id: 'map', label: 'Map' }]
       onButton(id, result)  optional: called when a result button is tapped (after the card has settled), instead of the
                 default handling. Default: 'again' plays the same opts again on the next seed (seedNext, or the given seed + 1
                 when opts.seed was given) with enter 'again'; 'menu' goes to 'menu'; 'map' goes to 'gauntlet'; others nothing
       onEnd(result)         optional: called once when the match ends, after the app has recorded it. Never change screens
                 from it
     At the swap it sets TWC.host = { rival, seed, mods (when given), card: false, onEnd } (a tuned match adds bot and
     name, below) (slots-view.js, "The hosted mode";
     card false: the session draws no result card and the result carries lines { how, hp }) and shows 'match' (params { kind,
     stage, rival, seed }), mounting TWC.menuTrans.wrap(TWC.menuBattle.wrap(TWC.slotsModes.round5.runnable, { top: 'pause',
     buttons, onResult(id) (the default handling or onButton), onQuit() (app.quit()) }), enter). The wrapper draws the pause
     button, the paused card and the result card ("VICTORY", "DEFEAT" or "DRAW", the result's lines and the buttons). result =
     { won: true | false | null (a draw), hp: [yours, theirs], time (seconds), rival, seed, system: 'round5', lines }. On the end
     the app records the result in the store (records) once per match, remembers it in app.last, then calls opts.onEnd. A match
     quit before its end records nothing.
     A tuned solo match (kind 'solo', no valid opts.rival, no ?rival, and the brain gives dials for the stored level; plan
     .plans/ltw-tuner-levels-into-game.md, contract G3) has rival 'adaptive' (TUNED_STYLE) and TWC.host also gets bot, a function
     (m) -> TWC.rivalBrain.bot(m, the level's dials) that the session calls once per match it creates, and name, the brain's
     level name ("Very easy" to "Very hard"). Its run's tuned is the level id; every other match's is null and its host has no
     bot and no name. It is still counted under its difficulty level, and Play again goes through play, so it is tuned again.
     A Gauntlet match with a valid level (plan .plans/ltw-gauntlet-road-map.md, contract C2) is tuned in the same way at that
     level: rival 'adaptive', bot, name and tuned as above; without the brain's dials its rival is the style app.levels[level],
     with no bot and no name. Its run's level stays null, so the records by level and the fastest solo win never count it.
     Its bot plays TWC.rivalBrain.fightDials(stage), the fight's own dials, in place of the level's when that returns an object
     (plan .plans/ltw-gauntlet-shields-and-climb.md, "Contract: the game"); otherwise (no such function, a throw, null, or a
     stage that is not a whole number 1 to 15) it plays the level's dials. The name and tuned stay the level's either way.

   ============================================================================================================
   THE STORE (app.store; one JSON object in storage under (ATW_BUILD.storagePrefix or "") + "slots:v1")
   ============================================================================================================
     store.get(key, fallback)  a deep copy of the value; when the key is missing: fallback if given, else the key's default
                               below (a copy), else undefined
     store.set(key, value)     stores a deep copy (JSON values only) and writes the whole object; undefined deletes the key
     store.reset()             clears every key (Records' "Reset records" clears everything)
     Storage that is missing or throws falls back to memory for the rest of the page. Before boot the store is memory only;
     boot loads the stored object and keeps any key set before it.
     Keys (owner: who writes it; anyone may read):
       difficulty  0..4, an index into app.levels; default 2. Owner: the difficulty screen
       seedNext    integer >= 1, the next default match seed; default 1. Owner: the app
       records     { played, won, lost, drawn, byLevel: [{ played, won }] x 5 (by difficulty index), fastestWin: seconds |
                   null, online: { played, won, link? } }; default all 0 and null. A stored object without online reads as
                   online 0 of 0. online.link is the last online match's link readout, { typical, slow, worst, samples, waited
                   (ms the engine waited for the opponent), delay (ms a tap waits: the lockstep delay times the tick) }, stored
                   when the match is counted and its session's link() gave an object; the reader keeps it only when all six are
                   finite numbers of 0 or more, else drops it (a stored object without it reads as today). Owner: the app (every hosted match's end adds to played and won / lost / drawn; a solo match also adds
                   to byLevel[the level when it started] and, on a win, lowers fastestWin to its time; an online result adds to
                   played and won / lost / drawn and to online.played and, on a win, online.won, never to byLevel or
                   fastestWin; see THE ONLINE FLOW for what counts)
       gauntlet    { v: 2, unlocked: 1..15, cleared: [fight numbers won, ascending] }; default { v: 2, unlocked: 1, cleared: [] }.
                   A stored value without v: 2 (the older eight fights) reads as the default (TWC.slotsGauntlet.read). Owner: the
                   Gauntlet file
       music       { pack, music: 0..100, effects: 0..100 } (older builds wrote { pack, volume, sfx }, which the music file still
                   reads); no default here. Owner: the music file
       look        a pack id of TWC.slotsPacks.list(): the look you wear in a match; no default here. Owner: the look file
       learn       { done: true } once the tutorial match was finished or skipped. Owner: slots-learn.js. This file no longer
                   reads it: the menu never starts the tutorial (plan .plans/ltw-slots-title-learn-cards.md, contract B)

   ============================================================================================================
   MUSIC
   ============================================================================================================
     The app calls TWC.slotsSfx.unlock() (the audio context of the effects and the code-made music) and then
     TWC.slotsMusic.unlock() (each when that function exists) on the page's first pointerdown and again on its first pointerup
     (touch browsers allow audio only from the up), so both must be safe to call more than once. INSIDE THE ANDROID APP the same
     two calls also run once at the end of boot, with no touch (the wrapper allows sound without one; plan
     .plans/ltw-lock-rule-flag-music.md, contract M): when window.Capacitor reports a native platform (isNativePlatform() true, or
     getPlatform() other than 'web' where the first is missing; any error reads as false) and capture mode is off. If the effects'
     audio context then exists and is not 'running', the app listens once for its statechange and calls TWC.slotsMusic.unlock()
     again when it turns 'running' (no timer). On a website nothing is made before the first touch, as before. One pointerdown and
     one pointerup listener on the document, no more. The same pointerdown listener, on every pointerdown, captures the pointer on
     the canvas (when the event's target is a canvas with setPointerCapture, it is called with the event's pointerId inside a
     try): the engine listens for pointerup on the canvas only, so without it a mouse let go outside the picture would leave a
     slide bar following the mouse (touch already behaves this way). Plan .plans/ltw-slots-sound-screen.md, step 2.

   SCREENS OF THIS FILE
     menu     sheet 8's title screen, TWC.menuScreen.make({ onTap, soon: SOON, version, look, far }) (no stage): Play, then
              Gauntlet and Play Online, then Learn and Cards, the two round icon buttons (Settings, Looks) and the version bar
              (plan .plans/ltw-slots-title-learn-cards.md, contract B). version is () => app.version().short, which the menu
              calls on every draw. back null, so no corner. SOON (a frozen list of control ids, app.soon) names the controls that
              are closed for now; it is empty: Looks was reopened by plan .plans/ltw-slots-humans-orcs.md and the Gauntlet by
              .plans/ltw-gauntlet-road-map.md. A control put in it is drawn dim (Gauntlet with "Coming soon" as its second line),
              listed with dim: true, and a whole touch on it shows sheet 8's "Coming soon" pill and does nothing else (onTap is
              not called; menuTap also returns at once for a soon id), while its screen stays registered, so ?screen= and app.go()
              still open it for tools. The taps: play: play({ kind: 'solo' }), always (the tutorial is never started from the
              menu; TWC.slotsLearn.due and start are not called); gauntlet: 'gauntlet' (never the tutorial
              either); online: 'online'; settings: 'settings'; learn: 'learn' when registered, else 'guided', else
              'howto'; cards: 'cards' (whose back is the menu); looks: 'look'. A button whose screen is not registered does
              nothing. A touch counts on down and up on the same button. The title screen's looks (THE LOOKS): every make
              reads my pick, makes its own pick for the far gate among the other packs (not the kept enemy), prepares both looks
              (TWC.slotsPacks.prepare, guarded; preparing is not wearing: the menu still wears nothing) and hands the menu look:
              () => TWC.slotsPacks.get(mine) and far: () => (the far pick ? TWC.slotsPacks.get(it) : null), so with no other pack
              far gives null and the menu draws today's red far gate. Without TWC.slotsPacks (or its get), and were Looks closed
              again, neither option is given (the menu as before).
     online   a TWC.menuList screen "Play online" and, by the flow's phase: "Connecting" or "Looking for an opponent" over a
              moving row of dots with "Cancel" (grey: cancel(), menu); "Opponent found", the opponent's name and a big 3, 2, 1
              (no button); the end screens "You win. Your opponent left.", "You win. Your opponent lost their connection.",
              "The match fell out of step. Nothing was counted." with "Play again" (gold) and "Menu" (grey); "Online play is
              not available right now. Check your connection." with no button of its own. Its corner is the round Back button
              { id 'back', icon 'back', onTap app.back() (to the menu, the net layer reset at the swap as Cancel does) },
              shown while the phase is connecting, searching or unavailable, hidden from "Opponent found" on and on the end
              screens. Reaching it from any other screen starts a search. back 'menu'.
     match    TWC.slotsModes.round5.runnable exactly as the sheet runs it, on the house board (see boot), hosted (solo, Gauntlet) or driven (online), inside
              TWC.menuBattle. back: the quit target (online: the leave card).

   ============================================================================================================
   THE LOOKS (TWC.slotsPacks, slots-packs.js; TWC.slotsLook, slots-look.js; TWC.slotsField, slots-field.js)
   ============================================================================================================
     THE ROSTER (plan .plans/ltw-slots-humans-orcs.md, contract E, "Roster at boot"): boot first calls TWC.slotsRoster.apply()
     (slots-roster.js) once, when it is a function, inside try/catch (a throw is logged, boot goes on). It retires Neon and installs
     Orcs and then Aliens (each drawn into a canvas from TWC.makeCanvas), so TWC.slotsPacks.list() is Blobbins ('toy'), D'Orks
     ('orcs') and Inkvaders ('aliens') from then on (a pack whose scripts are missing is left out; Blobbins alone when no canvas can
     be made). Nothing else here calls it.
     LOOKS OPEN (plan .plans/ltw-slots-humans-orcs.md, contract E): SOON no longer holds 'looks', so the menu's brush opens the
     Looks screen and a match wears your stored pick. Solo always fights a pack that is not yours; a Gauntlet fight names its own
     enemy, yours included; online you fight the other player's own pick.
     One place decides who wears what: the swap. A solo or Gauntlet match, an online match and an entry with match: true are
     dressed before they mount: the UI put in force (?ui= when the page has one, by the rules under Query; else 'tower'),
     TWC.slotsPacks.wear(mine, theirs) and TWC.slotsField.on = true. Who wears what (wearFor):
       mine     TWC.slotsLook.get(): the stored pick, an id of TWC.slotsPacks.list(), else the first pack (the first pack too when
                the look file is missing)
       others   the ids of TWC.slotsPacks.list() but mine, in list order
       theirs   online, when the opponent's pick as the room carried it (run.opponentLook) is any pack of the list: that pick, also
                when it equals mine (Blobbins against Blobbins, Orcs against Orcs; S.enemy is not read or written; plan
                .plans/ltw-slots-online-mirror.md). A Gauntlet match whose enemy (app.play's enemy, run.enemy) is any pack of the
                list: that enemy, also when it equals mine, S.enemy neither read nor written (plan
                .plans/ltw-gauntlet-road-map.md, contract C2). Else (solo, an unknown or missing pick or enemy): the
                kept enemy S.enemy when it is one of others; else a new pick from others, kept in S.enemy. With others empty (no second pack: the Orcs
                and Aliens scripts missing, or no canvas): TWC.slotsPacks.RIVAL, the Rival's red copy of the first pack
                (TWC.slotsPacks.other(mine) where RIVAL is missing), as before; online with one pack only and a known pick: that
                pack against itself
       the pick others[mix(n) % others.length], n = the store's seedNext as read at that moment (an integer, at least 1; the
                store is not written) plus a memory counter (S.picks) that starts at 0 and goes up by one per pick; mix(n):
                h = Math.imul(n, 2654435761), h ^= h >>> 15, h = Math.imul(h, 2246822507), h ^= h >>> 13, then h >>> 0.
                No system random and no clock. With one other pack it is always that one
       S.enemy  memory only (never stored, never sent), cleared at every swap to the menu: a rematch ("Play again") and a
                dressed screen keep the enemy; a fresh match from the menu rolls again
     find() is given look: mine, which travels with the room; each device decides its own enemy, so online each
     player sees the other's own pick at the top, the same pack on both sides when both picked it (the view washes each half of
     the ground then), and so does a Gauntlet fight against my own pack; solo shows a pack picked from the others.
     The title screen (the menu; SCREENS OF THIS FILE, menu) makes its own pick among others for its far gate, separately from
     the match's (it neither reads nor writes S.enemy; it does move the counter).
     Every other screen: TWC.slotsPacks.clear() (nothing worn) and TWC.slotsField.on = false. TWC.slotsLook.match() is no longer
     read. A rematch, the next Gauntlet fight and a new online match each swap to 'match' again, so they wear afresh. The UI is
     memory only: never written to the store, never handed to slots-net.js. Without TWC.slotsPacks nothing is worn.
     LOOKS CLOSED (plan .plans/ltw-slots-monday-fixes.md, contract D; kept in the code, looksClosed()): were 'looks' put back in
     SOON, mine would be the first pack of TWC.slotsPacks.list() whatever is stored (the store's look key never read or written
     for it), every enemy, online too, TWC.slotsPacks.RIVAL (other(mine) where RIVAL is missing), find() given that first pack,
     the menu given no looks and the brush dim, exactly as before Looks opened.

   ============================================================================================================
   THE ONLINE FLOW (TWC.slotsNet, slots-net.js; TWC.slotsMirror, slots-mirror.js; plan .plans/ltw-tower-slots-pvp.md, step 5)
   ============================================================================================================
     Swapping to 'online' from any other screen (the menu's Play Online, go('online'), ?screen=online, play({ kind: 'online' }))
     calls TWC.slotsNet.find({ look: mine (THE LOOKS), onState }) (while the document is still loading, on DOMContentLoaded,
     so the deferred Firebase files are in). Without TWC.slotsNet the screen shows "not available" at once. The net layer's
     states move the flow:
       connecting, searching   the online screen ('searching' after 'found', reason 'opponent-left': the session is dropped and
                               the searching screen shows again, the match unmounted should it be up or on its way)
       found, starting         "Opponent found": every frame the screen's step calls session.lock.advance(session.targetTick())
                               and takes the count, min(3, max(1, ceil((startAt - serverNow()) / 1000)))
       playing                 a change to the match with kind 'fade' (its engine keeps advancing through the fade), params
                               { kind: 'online', role, opponent, seed }, TWC.host = { name: session.opponentName, driver, card:
                               false, onEnd } and TWC.menuBattle.wrap(match, { top: 'leave', onLeave: leaveMatch, buttons
                               [Play again, Menu], onResult }). The driver: match() is session.lock.real for the host (me 0) and
                               one mirror's update(session.lock.real) for the guest (me 1), the same object for the match's life;
                               advance(dt) calls session.lock.advance(session.targetTick()); clock() is the server's seconds since
                               startAt held between the rules' time t and t + one tick, still while the engine waits and t once
                               over; send(a) is session.lock.queue(TWC.slotsMirror.flipAction(a)); note() is "Waiting for
                               opponent" once the engine has been waiting, or session.opponentAway has been true, for NOTE_AFTER_MS
                               (1000 ms) without a break, else ''. lead() is 0 when the flow moved on, the lock's state is not
                               'run' or the match is over, else the seconds from now to the end of the tick a tap sent now would
                               apply on, (targetTick + delay + 1) ticks after the start minus the server's seconds since the start,
                               held between one tick and (delay + 2) ticks (the view reads it to show a tap ahead; a view without
                               that never calls it). advance() also adds, while the match is live and the engine is waiting, the
                               server time since its last call (at most 250 ms a call) to the flow's waitedMs. No bot is made.
       a normal end            (no net state) the wrapper's result card: the result is recorded, "Play again" searches again
                               (back to the online screen, a new find), "Menu" calls reset() and goes to 'menu'
       left, gone, desync      the end screen (the match unmounted when it is up or on its way; it works before the match too)
       unavailable             the "not available" screen with the corner's round Back button (no Back row)
     A net state that arrives while a change is taking the page away from the online screens and the online match is dropped.
     Records: a normal end counts as any match (won / lost / drawn) plus online.played and online.won; 'left' and 'gone' count
     as a win; my own Leave (or any other way out of a match under way: Back, go(...), a new search) counts as a loss; 'desync'
     and 'unavailable' count nothing; nothing counts before the match reached startAt. Each match counts at most once.
     Leaving the online screens or the online match by any route (Cancel, the corner, Menu, Leave, any go) cancels or resets the net
     layer at the swap: no search and no session runs behind another screen. TWC.capture: the view ignores TWC.host in capture
     mode, so an online match cannot be shown there; drive the online flow with capture mode off. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const LOOK = 'toy';
  // The rules system the game plays: Round five (Round four with the Meteor dealt, Spark as a storm cloud and buffs that start their
  // time again; plan .plans/ltw-flags-meteor-cloud-into-game.md, step 2; Round four was the game's system from plan
  // .plans/ltw-slots-run-1-sound-no-big-pack-page.md, step 8, and the guided first match in learn-core.js still plays it). slots-ui.js, slots-net.js and slots-lockstep.js name it too.
  const SYSTEM = 'round5';
  // The lane width of the board the game plays on: the new board of concept sheet 10 (phone 3), lane 240 over
  // TWC.slotsView.BOARD_NEW. null means the old board. boot sets it as TWC.slotsView.boardLive.base (THE APP, boot).
  const BOARD_LANE = 240;
  const STORE_NAME = 'slots:v1';
  const LEVELS = ['armyOnly', 'buffsOnly', 'planner', 'mix', 'adaptive'];
  // The tuner's one Rival at five strengths (rival-brain.js, TWC.rivalBrain, copied from concepts/sheet-15 by tools/sync-slots.mjs;
  // plan .plans/ltw-tuner-levels-into-game.md, contract G3): the brain's level ids by difficulty index, and the style id a tuned
  // match carries in host.rival, run.rival, result.rival and the match screen's params (the brain decides with that style's
  // chooser). LEVELS above is the ladder a Solo Match or a Gauntlet fight plays when the brain is not loaded.
  const LEVEL_IDS = ['veryEasy', 'easy', 'normal', 'hard', 'veryHard'];
  const TUNED_STYLE = 'adaptive';
  const DEFAULT_LEVEL = 2;
  const RIVAL_IDS = ['mix', 'reactor', 'planner', 'rareHunter', 'coinFlip', 'armyOnly', 'buffsOnly', 'firstCard', 'adaptive'];
  const SOLO_BUTTONS = [{ id: 'again', label: 'Play again' }, { id: 'menu', label: 'Menu' }];
  const GAUNTLET_BUTTONS = [{ id: 'map', label: 'Map' }];
  const ONLINE_BUTTONS = [{ id: 'again', label: 'Play again' }, { id: 'menu', label: 'Menu' }];
  const MATCH_TITLE = 'Match';
  // the covers (TWC.menuTrans.KINDS) and the doors card's default title. HOP is the cover of an ordinary change of screen (the
  // short doors: shut, open, no card; plan .plans/ltw-slots-monday-fixes.md, contract D); the online flow's own moves keep 'fade'
  const KINDS = ['fade', 'gate', 'again'];
  const HOP = 'again';
  const READY = 'Get ready!';
  // The menu's controls that are closed for now (TWC.menuScreen's opts.soon): drawn dim, a touch shows "Coming soon" and does
  // nothing else. Their screens stay registered for tools (?screen=, app.go). Plan .plans/ltw-slots-monday-fixes.md, contract D.
  // None is closed: Looks was reopened by .plans/ltw-slots-humans-orcs.md, contract E ("Looks open"), and the Gauntlet by
  // .plans/ltw-gauntlet-road-map.md, contract C2. Were 'looks' put back, everyone would wear the first pack against the Rival and
  // the menu would get no looks, as before (THE LOOKS, looksClosed()).
  const SOON = Object.freeze([]);
  // The enemy pick (THE LOOKS, "Who wears what"): a fixed 32-bit integer mix of n, the store's seedNext as read now (not written)
  // plus a memory counter that goes up by one per pick. No system random, no clock. Two multiplies with xor-shifts between and
  // after: one multiply by an odd number keeps the lowest bit of n, so with two others the pick was n's parity, and someone who
  // plays one rematch a match met the same enemy for ever.
  const PICK_MIX = 2654435761;
  const PICK_MIX_2 = 2246822507;
  // the round Back button every screen with a way back gets unless its entry says otherwise (REGISTERING A SCREEN, corner)
  const BACK_ICON = 'back';
  // the UI every match is drawn in when the page has no ?ui= (TWC.slotsPacks.setUi('tower'): the menu's family)
  const UI_TOWER = 'tower';
  const NOTE_MENU = 'Tower slots did not load. Reload the page to try again.';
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
    gauntlet: { v: 2, unlocked: 1, cleared: [] },
  };

  // The app's state. handle = the live mount (or null); runnable = the wrapped runnable it was given; run = the hosted match on
  // screen (or null); change = the pending change of screen { target, inLeave, done } from its request to its swap (or null).
  const S = {
    doc: null, win: null, booted: false, screen: 'menu', params: {}, handle: null, runnable: null, rival: undefined,
    slot: null, run: null, last: null, pending: null, change: null,
    data: {}, key: STORE_NAME, backend: null, live: false, rules: null, unlocked: { down: false, up: false, boot: false },
    // the online flow (or null)
    on: null,
    // the raw ?ui= value read at boot (a string), or undefined when the page had none (THE LOOKS)
    uiQuery: undefined,
    // THE LOOKS, "Who wears what": the kept enemy pack id (memory only; cleared at every swap to the menu) and the pick counter
    enemy: null, picks: 0,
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
  function titleOf(v) { return typeof v === 'string' && v.trim() ? v : READY; }
  function kindOf(k, d) { return KINDS.indexOf(k) >= 0 ? k : d; }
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
  // The brain's dials of difficulty index lv (contract G3), or null: null unless TWC.rivalBrain is an object with the functions
  // bot and levelDials and levelDials(LEVEL_IDS[lv]) returns an object; a throw reads as null.
  function tunedDials(lv) {
    const B = TWC.rivalBrain;
    if (!isObj(B) || !isFn(B.bot) || !isFn(B.levelDials)) return null;
    const id = LEVEL_IDS[lv];
    if (id === undefined) return null;
    try { const d = B.levelDials(id); return isObj(d) ? d : null; } catch (e) { return null; }
  }
  // The brain's own dials of Gauntlet fight n (plan .plans/ltw-gauntlet-shields-and-climb.md, "Contract: the game"), or null: null
  // unless TWC.rivalBrain is an object with the function fightDials and fightDials(n) returns an object (the brain gives null for
  // an n that is not a whole number 1 to 15); a throw reads as null.
  function fightDials(n) {
    const B = TWC.rivalBrain;
    if (!isObj(B) || !isFn(B.fightDials)) return null;
    try { const d = B.fightDials(n); return isObj(d) ? d : null; } catch (e) { return null; }
  }
  // The name of the brain's LEVELS entry with this id, when it is a non-empty string, else null.
  function tunedName(id) {
    const B = TWC.rivalBrain;
    const L = isObj(B) && Array.isArray(B.LEVELS) ? B.LEVELS.find((x) => isObj(x) && x.id === id) : null;
    return L && typeof L.name === 'string' && L.name ? L.name : null;
  }
  function entry(id) {
    if (id === 'match') return null;
    const e = TWC.slotsScreens && TWC.slotsScreens[id];
    return isObj(e) && isFn(e.make) ? e : null;
  }
  function known(id) { return id === 'match' || !!entry(id); }
  // A screen dressed like a solo match (entry field match: true; never 'match' itself, which is dressed by its own run).
  function dressed(id) { const e = entry(id); return !!e && e.match === true; }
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
  // Sheet 8's two wrappers, read at call time: TWC.menuBattle (the corner, the paused and leave cards, the result card) when it
  // has what this file uses, and TWC.menuTrans (the covers).
  function battleApi() {
    const B = TWC.menuBattle;
    return B && typeof B === 'object' && ['wrap', 'pause', 'resume', 'paused', 'ask', 'asking'].every((k) => isFn(B[k])) ? B : null;
  }
  function transApi() {
    const T = TWC.menuTrans;
    return T && typeof T === 'object' && isFn(T.wrap) ? T : null;
  }
  // The mounted state (the wrappers return the inner runnable's own state object), or null.
  function stateNow() {
    const h = S.handle;
    if (!h || !isFn(h.state)) return null;
    try { const st = h.state(); return st && typeof st === 'object' ? st : null; } catch (e) { log('state', e); return null; }
  }

  /* ------------------------------------------------------------------ the store */

  function storageKey() {
    const w = S.win || g;
    const b = w && w.ATW_BUILD;
    const p = b && typeof b.storagePrefix === 'string' ? b.storagePrefix : '';
    return p + STORE_NAME;
  }

  /* ------------------------------------------------------------------ the version text (THE APP, version) */

  // The build's version text, read from ATW_BUILD on every call (../build-info.js; the test site's copy and the Android stamp carry
  // stage, build and label, the local one only the channel). With a stage and a build number (a positive whole number) both texts are
  // "<stage> <build>", for example "Alpha 14" (plan .plans/ltw-build-number-and-board-sheet.md, contract A). Without them the older
  // rules stand: the date is read from its YYYY-MM-DD text, no clock object is made.
  const DEV_BUILD = 'Dev build';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOT = ' \u00B7 ';
  function filled(v) { return typeof v === 'string' && v.length > 0; }
  function version() {
    let b = null;
    try { const w = S.win || g; b = w && w.ATW_BUILD; } catch (e) { b = null; }
    if (!b || typeof b !== 'object') b = {};
    if (filled(b.stage) && typeof b.build === 'number' && Number.isInteger(b.build) && b.build > 0) {
      const numbered = b.stage + ' ' + b.build;
      return { short: numbered, full: numbered };
    }
    const label = filled(b.label) ? b.label : '';
    const full = label || DEV_BUILD;
    let short = full;
    const m = filled(b.stage) && typeof b.date === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(b.date) : null;
    if (m) {
      const month = Number(m[2]), day = Number(m[3]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) short = b.stage + DOT + MONTHS[month - 1] + ' ' + day;
    }
    return { short, full };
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
  // A stored link readout: all six fields finite numbers of 0 or more, else null (the reader drops it).
  const LINK_KEYS = ['typical', 'slow', 'worst', 'samples', 'waited', 'delay'];
  function linkRead(v) {
    if (!isObj(v)) return null;
    const out = {};
    for (const k of LINK_KEYS) {
      if (typeof v[k] !== 'number' || !Number.isFinite(v[k]) || v[k] < 0) return null;
      out[k] = v[k];
    }
    return out;
  }
  // The readout of an online flow's session, as the store keeps it, or null (no session, no link() or under 20 samples).
  function linkOfFlow(on) {
    const sess = on && on.sess;
    if (!sess || !isFn(sess.link)) return null;
    let l = null;
    try { l = sess.link(); } catch (e) { log('link', e); }
    if (!isObj(l)) return null;
    const real = sess.lock && sess.lock.real;
    const dt = real && real.R ? num(real.R.dt, 0) : 0;
    const delay = sess.lock ? num(sess.lock.delay, 0) : 0;
    return linkRead({
      typical: l.typical, slow: l.slow, worst: l.worst, samples: l.samples,
      waited: Math.round(num(on.waitedMs, 0)), delay: Math.round(delay * (dt > 0 ? dt * 1000 : 100)),
    });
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
    if (isObj(v.online)) {
      r.online = { played: int(v.online.played, 0, 0, 1e9), won: int(v.online.won, 0, 0, 1e9) };
      const lk = linkRead(v.online.link);
      if (lk) r.online.link = lk;
    }
    return r;
  }
  // on: the online flow (its session's link readout is stored with the count; a match with no readout keeps the last one)
  function record(run, res, on) {
    const r = recordsOf(store.get('records'));
    r.played++;
    if (res.won === true) r.won++; else if (res.won === false) r.lost++; else r.drawn++;
    if (run.kind === 'online') {
      r.online.played++;
      if (res.won === true) r.online.won++;
      const lk = linkOfFlow(on);
      if (lk) r.online.link = lk;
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
  function copyButtons(list) { return isFn(list) ? list : list.map((b) => ({ id: b.id, label: b.label })); }
  // app.play: asks for the match; its run (the seed, app.last) is made at the swap (hostedMatch).
  function play(opts) {
    opts = isObj(opts) ? opts : {};
    // an online match is started only by the online flow (playOnline); asked for here, it opens the search
    if (opts.kind === 'online') { go('online'); return; }
    if (!S.booted) { S.screen = 'match'; S.params = {}; S.pending = Object.assign({}, opts); return; }
    request({ id: 'match', opts: Object.assign({}, opts), kind: kindOf(opts.enter, 'gate'), info: { title: titleOf(opts.title) } });
  }
  // At the swap: the run and the host of a solo or Gauntlet match.
  function hostedMatch(opts) {
    const kind = opts.kind === 'gauntlet' ? 'gauntlet' : 'solo';
    const lv = level();
    // a Gauntlet fight carries its own level (plan .plans/ltw-gauntlet-road-map.md, contract C2); null when missing or invalid
    const own = kind === 'gauntlet' && Number.isInteger(opts.level) && opts.level >= 0 && opts.level < LEVEL_IDS.length ? opts.level : null;
    // the level the tuner's Rival plays when the brain is loaded: a Solo Match's stored difficulty (contract G3), a Gauntlet
    // fight's own level; null (a style bot) for an explicit opts.rival or ?rival=<style> on a solo match and a Gauntlet match
    // with no level
    const at = kind === 'solo' ? (rivalOf(opts.rival) === undefined && !S.rival ? lv : null) : own;
    const dials = at === null ? null : tunedDials(at);
    // what the tuned bot plays: a Gauntlet fight's own dials when the brain has them for its stage, else the level's
    const played = dials && kind === 'gauntlet' ? fightDials(opts.stage) || dials : dials;
    const rival = dials ? TUNED_STYLE
      : own !== null ? LEVELS[own]
        : rivalOf(opts.rival) || (kind === 'solo' ? S.rival || LEVELS[lv] : 'mix');
    const given = typeof opts.seed === 'number' && Number.isFinite(opts.seed);
    const seed = given ? Math.max(1, Math.round(opts.seed)) : nextSeed();
    const run = {
      kind, rival, seed, level: kind === 'solo' ? lv : null, tuned: dials ? LEVEL_IDS[at] : null,
      stage: opts.stage === undefined ? null : opts.stage,
      enemy: typeof opts.enemy === 'string' && opts.enemy ? opts.enemy : null,   // a Gauntlet fight's race (enemyFor)
      mods: isObj(opts.mods) ? opts.mods : null,
      buttons: buttonsOf(opts.buttons, kind),
      onButton: isFn(opts.onButton) ? opts.onButton : null,
      onEnd: isFn(opts.onEnd) ? opts.onEnd : null,
      opts: Object.assign({}, opts), given, result: null, recorded: false, dropped: false,
    };
    S.last = run;
    const host = { rival, seed, card: false, onEnd(result) { ended(run, result); } };
    if (run.mods) host.mods = run.mods;
    if (dials) {
      // the session calls it once per match it creates (the first and every restart), each time with the new match
      host.bot = (m) => TWC.rivalBrain.bot(m, played);
      const name = tunedName(run.tuned);
      if (name) host.name = name;
    }
    if (!battleApi()) {
      // no wrapper to draw the card: the session draws its own, with the run's buttons (as before contract D)
      delete host.card;
      host.buttons = copyButtons(run.buttons);
      host.onButton = (id, result) => pressed(run, id, result);
    }
    return { run, host, params: { kind, stage: run.stage, rival, seed } };
  }
  // From the session's step on the frame the match ends: record once, remember, tell the caller. Never changes screens. A run
  // that was left before its end (dropped) records nothing.
  function ended(run, result) {
    if (run.recorded || run.dropped) return;
    run.recorded = true;
    run.result = isObj(result) ? clone(result) : { won: null, hp: [0, 0], time: 0, rival: run.rival, seed: run.seed, system: SYSTEM };
    // an online match counts once: not again when its flow already counted it
    const counted = run.kind === 'online' && run.on && run.on.counted;
    if (run.kind === 'online' && run.on) run.on.counted = true;
    if (!counted) { try { record(run, run.result, run.on); } catch (e) { log('record', e); } }
    if (run.onEnd) { try { run.onEnd(clone(run.result)); } catch (e) { log('onEnd', e); } }
  }
  // A result button (the wrapper's onResult, or the session's onButton without the wrapper).
  function pressed(run, id, result) {
    if (run !== S.run) return;
    const res = clone(run.result || result);
    if (run.onButton) { try { run.onButton(id, res); } catch (e) { log('onButton', e); } return; }
    if (id === 'again') {
      const o = Object.assign({}, run.opts);
      if (run.given) o.seed = run.seed + 1; else delete o.seed;
      o.enter = 'again';
      play(o);
    } else if (id === 'menu') go('menu');
    else if (id === 'map') go('gauntlet');
  }
  // The match's runnable at the swap: the round5 runnable inside TWC.menuBattle (pause or leave in the corner, the result card).
  function matchMount(run) {
    const m = matchRunnable();
    if (!m || !run) return null;
    const B = battleApi();
    if (!B) return m;
    if (run.kind === 'online') {
      return B.wrap(m, { top: 'leave', onLeave: () => leaveMatch(), buttons: run.buttons, onResult: (id) => onlineResult(run, id) });
    }
    return B.wrap(m, { top: 'pause', buttons: run.buttons, onResult: (id) => pressed(run, id, run.result), onQuit: () => quit() });
  }

  /* ------------------------------------------------------------------ the screens of this file */

  // The menu's seven controls (TWC.menuScreen IDS). Play is always a solo match: the menu never starts the tutorial (plan
  // .plans/ltw-slots-title-learn-cards.md, contract B). A button whose screen is not registered does nothing.
  function menuTap(id) {
    // a closed control does nothing (TWC.menuScreen never calls onTap for one; this holds even if it did)
    if (SOON.indexOf(id) >= 0) return;
    if (id === 'play') play({ kind: 'solo' });
    else if (id === 'gauntlet') { if (known('gauntlet')) go('gauntlet'); }
    else if (id === 'online') go('online');
    else if (id === 'settings') { if (known('settings')) go('settings'); }
    else if (id === 'learn') {
      if (known('learn')) go('learn');
      else if (known('guided')) go('guided');
      else if (known('howto')) go('howto');
    } else if (id === 'cards') { if (known('cards')) go('cards'); }
    else if (id === 'looks') { if (known('look')) go('look'); }
  }

  TWC.slotsScreens.menu = {
    title: 'Tower slots',
    back: null,
    make() {
      const M = TWC.menuScreen;
      if (!M || !isFn(M.make)) return null;
      const o = { onTap: (id) => menuTap(id), soon: SOON.slice(), version: () => app.version().short };
      const t = titleLooks();
      if (t) { o.look = t.look; o.far = t.far; }
      return M.make(o);
    },
  };

  // The online screen: one runnable for every step of the flow before and after the match. It reads the flow (S.on) on every
  // draw, pointer and targets call, so a new net state changes what it shows without a new mount.
  const ONLINE = { dots: 5, dotGap: 22, dotsH: 40, countH: 96, countSize: 72 };
  function onPhase() { return S.on ? S.on.phase : 'unavailable'; }
  function onlineContent() {
    const on = S.on, ph = onPhase();
    const head = (text) => ({ text, size: 18, weight: 900, role: 'head' });
    if (ph === 'connecting' || ph === 'searching') {
      return {
        lines: [head(ph === 'connecting' ? ON_WORDS.connecting : ON_WORDS.searching)],
        space: ONLINE.dotsH,
        buttons: [{ id: 'cancel', label: 'Cancel', colour: 'grey', size: 'mid', w: 180, onTap: () => onlineCancel() }],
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
      // no Back row: the entry's corner (the round Back button) is the way out
      return { lines: [{ text: ON_WORDS.unavailable, size: 17, weight: 900 }], buttons: [] };
    }
    // 'end' (left, gone, desync) and, should the screen ever show it, 'over'
    const words = on && ON_WORDS[on.end] ? ON_WORDS[on.end] : '';
    return {
      lines: words ? [{ text: words, size: 17, weight: 900 }] : [],
      buttons: [
        { id: 'again', label: 'Play again', colour: 'gold', size: 'mid', pulse: true, gapBefore: 6, onTap: () => onlineAgain() },
        { id: 'menu', label: 'Menu', colour: 'grey', size: 'mid', onTap: () => onlineMenu() },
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
    const sp = L && L.space, ph = onPhase();
    if (!sp) return;
    const cx = sp.x + sp.w / 2;
    if (ph === 'connecting' || ph === 'searching') {
      // the moving row of dots: each rises and fills in turn, then a short rest (the clock is s.t, advanced in step)
      if (!TWC.shape || !isFn(TWC.shape.circle)) return;
      const dy = sp.y + 22, p = (s.t * 4) % (ONLINE.dots + 1);
      for (let i = 0; i < ONLINE.dots; i++) {
        const k = Math.max(0, 1 - Math.abs(p - i - 0.5));
        const x = cx + (i - (ONLINE.dots - 1) / 2) * ONLINE.dotGap;
        TWC.shape.circle(ctx, th, x, dy - 6 * k, 5 + 2 * k, k > 0.3 ? 'you' : 'panelDark', { stroke: 'ink', lw: 0.8 });
      }
    } else if (ph === 'found' || ph === 'starting' || ph === 'playing') {
      const n = typeof s.ui.count === 'number' ? s.ui.count : 3;
      const K = TWC.menuKit;
      // the count in the logo's gold lettering, centred in the space (title takes its top; 0.53 of the size centres it)
      if (K && isFn(K.title)) K.title(ctx, th, String(n), cx, sp.y + sp.h / 2 - ONLINE.countSize * 0.53, { size: ONLINE.countSize, colour: 'gold' });
    }
  }
  // The online screen's corner: the round Back button while there is nothing to lose (connecting, searching, not available); it is
  // hidden from "Opponent found" on and on the end screens (their Menu is the way out). Its tap is app.back(): to the menu, the
  // net layer reset at the swap like Cancel (nothing counts before the match)
  const ONLINE_CORNER_PHASES = ['connecting', 'searching', 'unavailable'];
  TWC.slotsScreens.online = {
    title: 'Play online',
    back: 'menu',
    corner: { id: 'back', icon: BACK_ICON, onTap: () => back(), shown: () => ONLINE_CORNER_PHASES.indexOf(onPhase()) >= 0 },
    make() {
      const L = TWC.menuList;
      if (!L || !isFn(L.listScreen)) return null;
      return L.listScreen({
        id: 'slots-online', title: 'Play online',
        init(s) { s.ui.count = 3; },
        build() { return onlineContent(); },
        step(s) { onlineStep(s); },
        draw(ctx, s, th, Lay) { onlineDraw(ctx, s, th, Lay); },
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
  // Where the page is going: the pending change's target, or null when no change is pending.
  function headed() { return S.change ? S.change.target : null; }
  function isOnlineTarget(t) { return !!t && (t.id === 'online' || (t.id === 'match' && !!t.on)); }
  // A change is taking the page away from the online screens and the online match: the flow's states are dropped.
  function leavingFlow() { const t = headed(); return !!t && !isOnlineTarget(t); }
  // The online match is shown, or a change is on its way to it.
  function onlineMatchAhead() {
    const t = headed();
    if (t) return t.id === 'match' && !!t.on;
    return !!onlineRun();
  }
  // A match under way that this page gives up (its Leave, or any other route out) counts once as my loss.
  function abandon(on) {
    if (!on || on.counted || on.phase !== 'playing') return;
    on.counted = true;
    try { record({ kind: 'online' }, { won: false }, on); } catch (e) { log('record', e); }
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
      // my look (THE LOOKS: the first pack while Looks is closed, else my stored pick) travels with the room (slots-net.js cleans
      // it and writes nothing when it is not a clean id)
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
  // At the swap away from the online screens and the online match: the net layer is reset (a search, a waiting room or a
  // session is ended; a match under way counts as my loss and the opponent gets 'left').
  function onlineStop() {
    const on = S.on;
    S.on = null;
    abandon(on);
    netCall('reset');
  }
  // The net layer's states, on their own timer tasks (never inside a step or a draw).
  function onlineState(on, st, info) {
    if (S.on !== on || leavingFlow()) return;
    on.state = st;
    if (st === 'connecting') {
      on.phase = 'connecting';
      if (isObj(info) && typeof info.backend === 'string') on.backend = info.backend;
    } else if (st === 'searching') {
      // also the opponent giving up before the start ('opponent-left'): the session that came with 'found' is dead
      on.sess = null; on.playing = false; on.end = null; on.phase = 'searching';
      if (isObj(info) && typeof info.backend === 'string') on.backend = info.backend;
      if (onlineMatchAhead()) showOnline();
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
      if (onlineMatchAhead()) showOnline();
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
      else if (reached) { on.counted = true; try { record({ kind: 'online' }, { won: true }, on); } catch (e) { log('record', e); } }
    }
    const t = headed();
    if ((t ? t.id : S.screen) !== 'online') showOnline();
  }
  // The flow's own move to the online screen (from the match, or retargeting a change on its way to it); the swap then starts
  // no new search.
  function showOnline() { request({ id: 'online', params: {}, kind: 'fade', internal: true }); }
  // Buttons of the online screens and of the online result card.
  function onlineCancel() { netCall('cancel'); go('menu'); }
  function onlineAgain() { onlineFind(); showOnline(); }
  function onlineMenu() { netCall('reset'); go('menu'); }
  function onlineResult(run, id) {
    if (run !== S.run) return;
    if (id === 'again') onlineAgain();
    else if (id === 'menu') onlineMenu();
  }

  // The driver the session shows an online match through (slots-view.js, "The driven mode"). The host is shown the real match,
  // the guest the mirror of it (one shown object for the match's life); both see themselves at the bottom as side 0.
  function makeDriver(on, sess) {
    const L = sess.lock;
    const M = TWC.slotsMirror;
    const mir = sess.me === 1 && M && isFn(M.make) ? M.make() : null;
    const d = { clock: 0, note: '', waitSince: null, awaySince: null, lastNow: null };
    const shown = () => (mir ? mir.update(L.real) : L.real);
    if (typeof on.waitedMs !== 'number') on.waitedMs = 0;       // the time the engine waited for the opponent (ms), kept on the flow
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
        // the time the engine waited, from the server clock: since the last call, at most 250 ms a call
        if (live && L.waiting && d.lastNow != null) on.waitedMs += Math.min(250, Math.max(0, now - d.lastNow));
        d.lastNow = now;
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
      // the seconds from now until a tap sent now shows its effect (the end of the tick it applies on); 0 when there is no such time
      lead() {
        try {
          if (S.on !== on) return 0;
          const real = L.real;
          if (!real || real.over || L.state !== 'run') return 0;
          const dt = real.R && num(real.R.dt, 0) > 0 ? real.R.dt : 0.1;
          const delay = num(L.delay, NaN);
          const elapsed = (Number(sess.serverNow()) - Number(sess.startAt)) / 1000;
          const due = (Number(sess.targetTick()) + delay + 1) * dt;
          const v = due - elapsed;
          if (!Number.isFinite(v)) return 0;
          return Math.min(Math.max(v, dt), (delay + 2) * dt);
        } catch (e) { return 0; }
      },
    };
  }
  // 'playing': a change to the match screen, driven by the session (made at the swap, onlineMatch). It enters with the fade, which
  // steps the match, so the lockstep engine never stops.
  function playOnline(on) {
    const sess = on.sess;
    if (!sess || !sess.lock) return;
    request({ id: 'match', on, kind: 'fade', info: null });
  }
  // At the swap: the run and the host of the online match, or null when the flow moved on (the swap then shows the online
  // screen instead).
  function onlineMatch(on) {
    const sess = on && S.on === on ? on.sess : null;
    if (!sess || !sess.lock) return null;
    const run = {
      kind: 'online', rival: null, seed: sess.seed, level: null, stage: null, mods: null,
      buttons: ONLINE_BUTTONS.map((b) => ({ id: b.id, label: b.label })), onButton: null, onEnd: null,
      opts: {}, given: true, result: null, recorded: false, dropped: false, on,
      opponentLook: typeof sess.opponentLook === 'string' ? sess.opponentLook : null,   // the opponent's pick (wearFor)
    };
    run.onEnd = () => { if (S.on === on) { on.phase = 'over'; on.state = 'over'; } };
    S.last = run;
    const name = typeof sess.opponentName === 'string' ? sess.opponentName : '';
    const host = { name, driver: makeDriver(on, sess), card: false, onEnd(result) { ended(run, result); } };
    if (!battleApi()) {
      delete host.card;
      host.buttons = copyButtons(run.buttons);
      host.onButton = (id) => onlineResult(run, id);
    }
    return { run, host, params: { kind: 'online', role: sess.role, opponent: name, seed: sess.seed } };
  }

  /* ------------------------------------------------------------------ Leave (an online match has no pause) */

  // The corner's leave button and app.leaveAsk(): the wrapper's card over the match, which keeps running. Once the match is
  // over there is nothing to lose: straight to the menu.
  function leaveAsk() {
    const run = onlineRun(), B = battleApi(), st = stateNow();
    if (!S.booted || S.screen !== 'match' || !run || S.change) return;
    if (run.recorded) { onlineMenu(); return; }
    if (B && st) { try { B.ask(st, true); } catch (e) { log('leave ask', e); } }
  }
  function leaveKeep() {
    const B = battleApi(), st = stateNow();
    if (S.screen === 'match' && onlineRun() && B && st) { try { B.ask(st, false); } catch (e) { log('leave keep', e); } }
  }
  // The card's Leave (its onLeave): my loss counted, the net layer told (my left mark: the opponent wins), back to the main menu.
  function leaveMatch() {
    const run = onlineRun();
    leaveKeep();
    if (!S.booted || S.screen !== 'match' || !run) return;
    abandon(S.on);
    netCall('leave', 'quit');
    go('menu');
  }
  function leavingNow() {
    const B = battleApi(), st = stateNow();
    if (S.screen !== 'match' || !onlineRun() || !B || !st) return false;
    try { return B.asking(st) === true; } catch (e) { return false; }
  }

  // The status reader for tools: a plain copy, or null when no online flow is shown.
  function onlineStatus() {
    const on = S.on;
    if (!on) return null;
    const sess = on.sess, L = sess && sess.lock ? sess.lock : null, st = L && L.stats ? L.stats : null;
    let target = null;
    if (sess) { try { target = sess.targetTick(); } catch (e) { target = null; } }
    let note = '', lead = null, ahead = 0, link = null;
    if (S.screen === 'match' && onlineRun()) {
      const s = stateNow();
      note = s && s.host && typeof s.host.note === 'string' ? s.host.note : '';
      const drv = s && s.host ? s.host.driver : null;
      if (drv && isFn(drv.lead)) { try { const v = drv.lead(); lead = typeof v === 'number' && Number.isFinite(v) ? v : null; } catch (e) { lead = null; } }
      // the view's list of taps shown ahead (the sheet's s.ahead); a copy of the view without it reads 0
      ahead = s && isObj(s.ahead) && Array.isArray(s.ahead.list) ? s.ahead.list.length : 0;
    }
    if (sess && isFn(sess.link)) { try { link = sess.link() || null; } catch (e) { link = null; } }
    return {
      state: on.state, phase: on.phase, end: on.end, backend: on.backend,
      role: sess ? sess.role : null, me: sess ? sess.me : null, opponentName: sess ? sess.opponentName : null,
      opponentLook: sess && typeof sess.opponentLook === 'string' ? sess.opponentLook : null,
      tick: L ? L.tick : null, target, waiting: L ? !!L.waiting : null, lockState: L ? L.state : null,
      late: st ? st.late : null, hashes: st ? st.hashes : null, lastHashTick: st ? st.lastHashTick : null,
      away: sess ? !!sess.opponentAway : null, note,
      lead, ahead, link, waitedMs: Math.round(num(on.waitedMs, 0)),
    };
  }

  /* ------------------------------------------------------------------ changing screens: one change at a time */

  // The screen in force for "already there" questions: the pending change's target, else the screen shown.
  function at() { return S.change ? S.change.target : { id: S.screen }; }

  function go(id, params, kind) {
    const want = idOf(id);
    if (!S.booted) { S.screen = want; S.params = isObj(params) ? Object.assign({}, params) : {}; S.pending = null; return; }
    if (want === 'match') { play({ kind: 'solo' }); return; }
    if (want === at().id && params === undefined && (S.handle || S.change)) return;
    const e = entry(want);
    const k = kindOf(kind, e && e.doors === true ? 'gate' : HOP);
    request({ id: want, params: isObj(params) ? Object.assign({}, params) : {}, kind: k, info: { title: READY } });
  }

  function backOf(id) {
    if (id === 'match') return quitTarget();
    const e = entry(id);
    if (!e) return null;
    let b = e.back;
    if (isFn(b)) { try { b = b(app); } catch (x) { log('back', x); b = null; } }
    return typeof b === 'string' && b ? b : null;
  }
  function back() {
    if (!S.booted) return;
    if (S.screen === 'match' && onlineRun()) { leaveAsk(); return; }
    if (S.screen === 'match') { quit(); return; }
    const b = backOf(S.screen);
    if (b) go(b);
  }

  // A request: the mounted wrapper leaves with the target's kind and the swap follows (at once when done comes inside the leave
  // call or there is nothing to leave; else on a microtask after the step that shut the cover). A request while a change is on its
  // way out only retargets it.
  function request(t) {
    if (S.change) { S.change.target = t; return; }
    // a hosted match left before its end records nothing from here on
    if (S.run && !S.run.recorded) S.run.dropped = true;
    const ch = { target: t, inLeave: true, done: false };
    S.change = ch;
    const r = S.runnable, st = stateNow();
    let started = false;
    if (r && isFn(r.leave) && st) {
      try { started = r.leave(st, t.kind, () => finish(ch)) === true; } catch (e) { log('leave', e); started = false; }
    }
    ch.inLeave = false;
    if (!started || ch.done) swapNow(ch);
  }
  function finish(ch) {
    if (S.change !== ch || ch.done) return;
    ch.done = true;
    if (ch.inLeave) return;                                  // the request swaps as soon as leave returns
    defer(() => swapNow(ch));
  }
  function swapNow(ch) {
    if (S.change !== ch) return;
    S.change = null;
    try { swap(ch.target); } catch (e) { log('swap', e); }
  }
  // After the step that called done: the window's queueMicrotask, else the global one, else at once.
  function defer(fn) {
    const w = S.win;
    try {
      if (w && isFn(w.queueMicrotask)) { w.queueMicrotask(fn); return; }
      if (isFn(g.queueMicrotask)) { g.queueMicrotask(fn); return; }
    } catch (e) { log('queueMicrotask', e); }
    fn();
  }

  function teardown() {
    const h = S.handle;
    S.handle = null;
    S.runnable = null;
    if (h && isFn(h.destroy)) { try { h.destroy(); } catch (e) { log('mount destroy', e); } }
  }
  function note(text) {
    if (!S.slot || !S.doc) return;
    const p = S.doc.createElement('p');
    p.className = 'slots-note';
    p.textContent = text;
    S.slot.appendChild(p);
  }
  // A screen entry's corner: an object, or a function (app) -> object or null, asked now. An entry with no corner field (undefined)
  // whose back, asked now, is a screen gets the round Back button; corner: null means none.
  function cornerOf(id, e) {
    if (e.corner === undefined) return backOf(id) ? { id: 'back', icon: BACK_ICON, onTap: () => back() } : null;
    let c = e.corner;
    if (isFn(c)) { try { c = c(app); } catch (x) { log('corner ' + id, x); c = null; } }
    return isObj(c) ? c : null;
  }
  // A screen entry's made runnable, wrapped in TWC.menuBattle when it has a corner or match: true (REGISTERING A SCREEN).
  function entryRunnable(id, e) {
    if (!e) return null;
    const r = e.make(app);
    if (!r || typeof r !== 'object') return null;
    const B = battleApi();
    if (!B) return r;
    const corner = cornerOf(id, e), asMatch = e.match === true;
    if (!corner && !asMatch) return r;
    const o = { top: corner || 'none' };
    if (asMatch) {
      let res = e.result;
      if (isFn(res)) { try { res = res(app); } catch (x) { log('result ' + id, x); res = null; } }
      if (isObj(res)) {
        if (Array.isArray(res.buttons) || isFn(res.buttons)) o.buttons = res.buttons;
        if (isFn(res.onResult)) {
          const f = res.onResult;
          o.onResult = (bid) => { try { f(bid, app); } catch (x) { log('result ' + id, x); } };
        }
        if (isFn(res.session)) o.session = res.session;
      }
    }
    return B.wrap(r, o);
  }
  function fieldOn(on) {
    const F = TWC.slotsField;
    if (F && typeof F === 'object') { try { F.on = on; } catch (e) { log('field', e); } }
  }

  // The swap: always mounts afresh. t { id, params, kind, info, opts (a hosted match's play opts), on (the online match's
  // flow), internal (the flow's own move to 'online': no new search), first (no entrance) }.
  function swap(t) {
    const id = known(t.id) ? t.id : 'menu';
    // leaving the online screens and the online match by any route resets the net layer; reaching the online screen from
    // anywhere else starts a new search
    const toOnline = id === 'online' || (id === 'match' && !!t.on);
    if (!toOnline && S.on) onlineStop();
    teardown();
    TWC.host = null;
    S.run = null;
    // THE LOOKS: the kept enemy lasts until the menu (a rematch keeps it, a fresh match from the menu rolls again)
    if (id === 'menu') S.enemy = null;
    let made = null;
    if (id === 'match') {
      made = t.on ? onlineMatch(t.on) : hostedMatch(isObj(t.opts) ? t.opts : { kind: 'solo' });
      if (!made) { swap({ id: 'online', params: {}, kind: 'fade', info: null, internal: true, first: t.first }); return; }
      S.run = made.run;
    }
    // THE LOOKS: a match (and a screen with match: true) is dressed before it mounts; every other screen wears nothing
    if (id === 'match' || dressed(id)) {
      putUi(S.uiQuery);
      wearFor(S.run);
      fieldOn(true);
    } else { wearNothing(); fieldOn(false); }
    if (id === 'online' && !t.internal) onlineFind();
    S.screen = id;
    S.params = made ? made.params : isObj(t.params) ? Object.assign({}, t.params) : {};
    const doc = S.doc, e = entry(id);
    const ttl = id === 'match' ? MATCH_TITLE : e && typeof e.title === 'string' && e.title ? e.title : 'Tower slots';
    if (doc.documentElement && isFn(doc.documentElement.setAttribute)) doc.documentElement.setAttribute('data-screen', id);
    doc.title = id === 'menu' ? 'Tower slots' : ttl + ' | Tower slots';
    const slot = S.slot;
    if (!slot) return;
    slot.textContent = '';
    let inner = null;
    try { inner = id === 'match' ? matchMount(S.run) : entryRunnable(id, e); } catch (x) { broke(id, 'make', x); return; }
    if (!inner || !isFn(inner.create) || !isFn(inner.step) || !isFn(inner.draw)) { broke(id, 'make', 'no runnable'); return; }
    let runnable = inner;
    const T = transApi();
    const enter = t.first ? null : { kind: kindOf(t.kind, HOP), info: { title: titleOf(t.info && t.info.title) } };
    try { if (T) runnable = T.wrap(inner, enter); } catch (x) { broke(id, 'wrap', x); return; }
    let h = null;
    try {
      if (made) TWC.host = made.host;
      TWC.rival = S.rival;
      h = TWC.mount(slot, runnable, {
        look: LOOK, seed: 1, loop: false, controls: false, caption: false, frame: false,
        label: 'Tower slots: ' + ttl, rival: S.rival,
      });
    } catch (x) { broke(id, 'mount', x); return; }
    S.handle = h || null;
    S.runnable = runnable;
    // the match screen (and a screen dressed like it): keep the pointer on the canvas while a thumb is down, so a drag that
    // leaves it still ends there
    if ((id === 'match' || dressed(id)) && h && h.root && isFn(h.root.querySelector)) {
      const cv = h.root.querySelector('canvas');
      if (cv && isFn(cv.addEventListener)) {
        cv.addEventListener('pointerdown', (ev) => { try { if (isFn(cv.setPointerCapture)) cv.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ } });
      }
    }
  }
  // A screen that did not make or mount: logged; anything but the menu falls back to the menu, the menu leaves the note.
  function broke(id, what, e) {
    log(what + ' ' + id, e);
    TWC.host = null;
    S.handle = null;
    S.runnable = null;
    if (id !== 'menu') { swap({ id: 'menu', params: {}, kind: 'fade', info: null, first: true }); return; }
    S.run = null;
    note(NOTE_MENU);
  }

  /* ------------------------------------------------------------------ pause (solo and Gauntlet; an online match has none) */

  function pause() {
    const B = battleApi(), st = stateNow();
    if (!S.booted || S.screen !== 'match' || S.change || onlineRun() || !B || !st) return;
    try { B.pause(st); } catch (e) { log('pause', e); }
  }
  function resume() {
    const B = battleApi(), st = stateNow();
    if (!S.booted || S.screen !== 'match' || !B || !st) return;
    try { B.resume(st); } catch (e) { log('resume', e); }
  }
  function pausedNow() {
    const B = battleApi(), st = stateNow();
    if (S.screen !== 'match' || !B || !st) return false;
    try { return B.paused(st) === true; } catch (e) { return false; }
  }
  // The paused card's Quit (and app.back() on a match): nothing recorded, to the map for a Gauntlet match, else the menu.
  function quit() {
    if (!S.booted || S.screen !== 'match') return;
    if (onlineRun()) { leaveMatch(); return; }
    request({ id: quitTarget(), params: {}, kind: HOP, info: null });
  }

  /* ------------------------------------------------------------------ the phone's back (Android, through Capacitor's App plugin) */

  // The App plugin (window.Capacitor.Plugins.App), or null (a browser, or the plugin missing).
  function appPlugin() {
    try {
      const w = S.win || g;
      const C = w && w.Capacitor, P = C && C.Plugins, A = P && P.App;
      return A && (typeof A === 'object' || typeof A === 'function') ? A : null;
    } catch (e) { log('app plugin', e); return null; }
  }
  // A plugin call that may return a promise: a throw or a rejection is logged, never thrown.
  function pluginCall(A, name, args) {
    try {
      const r = A[name].apply(A, args || []);
      if (r && isFn(r.then)) r.then(null, (e) => log('app plugin ' + name, e));
    } catch (e) { log('app plugin ' + name, e); }
  }
  // The menu's back: send the app to the background (minimizeApp), else close it (exitApp); nothing without the plugin.
  function leaveApp() {
    const A = appPlugin();
    if (!A) return;
    let fn = null;
    try { fn = isFn(A.minimizeApp) ? 'minimizeApp' : isFn(A.exitApp) ? 'exitApp' : null; } catch (e) { fn = null; }
    if (fn) pluginCall(A, fn);
  }
  // app.backKey(): what the phone's back does. Nothing during a change or before boot. The menu: leaveApp(). A match: nothing
  // once it is over (its result card, run.recorded); online the leave card (open it, or close it when it is up); solo and
  // Gauntlet pause, or resume when paused. Any other screen: back() (so the first-time tutorial, back null, does nothing).
  function backKey() {
    if (!S.booted || S.change) return;
    if (S.screen === 'menu') { leaveApp(); return; }
    if (S.screen === 'match') {
      const run = S.run;
      if (!run || run.recorded) return;
      if (run.kind === 'online') { if (leavingNow()) leaveKeep(); else leaveAsk(); return; }
      if (pausedNow()) resume(); else pause();
      return;
    }
    back();
  }
  // At boot, once: one 'backButton' listener on the App plugin when it has addListener.
  function listenBackKey() {
    const A = appPlugin();
    if (!A) return;
    try { if (!isFn(A.addListener)) return; } catch (e) { return; }
    pluginCall(A, 'addListener', ['backButton', () => backKey()]);
  }

  /* ------------------------------------------------------------------ the looks */

  // THE LOOKS: TWC.slotsPacks when it is there with what this file uses, else null (nothing is worn).
  function packsApi() {
    const P = TWC.slotsPacks;
    return P && typeof P === 'object' && isFn(P.wear) && isFn(P.worn) && isFn(P.clear) && isFn(P.other) ? P : null;
  }
  // Looks is closed while SOON holds 'looks': everyone wears the first pack, whatever is stored (the store is never written here).
  function looksClosed() { return SOON.indexOf('looks') >= 0; }
  // The first pack id of TWC.slotsPacks.list(), or undefined.
  function firstPack() {
    const P = TWC.slotsPacks;
    if (!P || typeof P !== 'object' || !isFn(P.list)) return undefined;
    try { const l = P.list(); const id = Array.isArray(l) && l[0] ? l[0].id : undefined; return typeof id === 'string' ? id : undefined; } catch (e) { log('look list', e); return undefined; }
  }
  // The look I wear: the first pack while Looks is closed; else the stored pick (TWC.slotsLook.get()), or undefined when the look
  // file is missing (wear then reads the first pack).
  function myLook() {
    if (looksClosed()) return firstPack();
    const L = TWC.slotsLook;
    if (!L || !isFn(L.get)) return undefined;
    try { const id = L.get(); return typeof id === 'string' ? id : undefined; } catch (e) { log('look get', e); return undefined; }
  }
  // The Rival's red copy (P.RIVAL; P.other(mine) where it is missing): every enemy while Looks is closed, and the fallback when
  // there is no other pack.
  function rivalLook(P, mine) { return typeof P.RIVAL === 'string' && P.RIVAL ? P.RIVAL : P.other(mine); }
  // The pack ids of P.list(), in list order (strings only); [] when the list is missing or throws.
  function listedPacks(P) {
    if (!isFn(P.list)) return [];
    try {
      const l = P.list();
      return (Array.isArray(l) ? l : []).map((p) => p && p.id).filter((id) => typeof id === 'string');
    } catch (e) { log('look list', e); return []; }
  }
  // The pack ids of P.list() other than mine (mine undefined: the first pack, which wear then reads), in list order; [] when the
  // list is missing or throws.
  function otherPacks(P, mine) {
    const me = typeof mine === 'string' ? mine : firstPack();
    if (!isFn(P.list)) return [];
    try {
      const l = P.list();
      return (Array.isArray(l) ? l : []).map((p) => p && p.id).filter((id) => typeof id === 'string' && id !== me);
    } catch (e) { log('look list', e); return []; }
  }
  // The pick: others[mix(n) % others.length], n = the store's seedNext as read now (not written) plus the memory counter, which
  // then goes up by one. Deterministic: the same seedNext and counter give the same pick.
  function mixOf(n) {
    let h = Math.imul(n, PICK_MIX);
    h ^= h >>> 15;
    h = Math.imul(h, PICK_MIX_2);
    h ^= h >>> 13;
    return h >>> 0;
  }
  function pickFrom(others) {
    const n = int(store.get('seedNext', 1), 1, 1, 1e9) + S.picks;
    S.picks++;
    return others[mixOf(n) % others.length];
  }
  // The enemy while Looks is open (plan .plans/ltw-slots-online-mirror.md, "Who wears what"): online, the opponent's pick when it is
  // any listed pack, also when it equals mine (S.enemy is neither read nor written then); a Gauntlet fight's own enemy (run.enemy) in
  // the same way (plan .plans/ltw-gauntlet-road-map.md, contract C2); else the others (a pack that is not mine):
  // no other pack: the Rival's red copy; else the kept enemy S.enemy when it is one of the others; else a new pick from the others,
  // kept in S.enemy (cleared at every swap to the menu, so a rematch keeps it and a fresh match from the menu rolls again).
  function enemyFor(P, mine, run) {
    if (run && run.kind === 'online' && typeof run.opponentLook === 'string' && listedPacks(P).includes(run.opponentLook)) return run.opponentLook;
    if (run && run.kind === 'gauntlet' && typeof run.enemy === 'string' && listedPacks(P).includes(run.enemy)) return run.enemy;
    const others = otherPacks(P, mine);
    if (!others.length) return rivalLook(P, mine);
    if (typeof S.enemy === 'string' && others.includes(S.enemy)) return S.enemy;
    S.enemy = pickFrom(others);
    return S.enemy;
  }
  // The match about to be shown (solo, Gauntlet, online, and a screen with match: true) wears (mine, theirs): mine my stored pick,
  // theirs enemyFor. While Looks is closed: (the first pack, the Rival's red copy), online too. An unknown id never reaches wear.
  function wearFor(run) {
    const P = packsApi();
    if (!P) return null;
    try {
      const mine = myLook();
      const theirs = looksClosed() ? rivalLook(P, mine) : enemyFor(P, mine, run);
      P.wear(mine, theirs);
      return P.worn();
    } catch (e) { log('look wear', e); return null; }
  }
  // The title screen's two looks (contract E, "The title screen"): my pick near and the far gate from a pick of its own among the
  // others (not S.enemy; the title screen and the match roll separately), both prepared (not worn: the menu wears nothing).
  // { look, far } functions for TWC.menuScreen.make, far giving null with no other pack; null while Looks is closed or without
  // TWC.slotsPacks' get (the menu then gets no looks, as before).
  function titleLooks() {
    const P = packsApi();
    if (!P || !isFn(P.get) || looksClosed()) return null;
    try {
      const m = myLook();
      const mine = typeof m === 'string' ? m : firstPack();
      const others = otherPacks(P, mine);
      const farId = others.length ? pickFrom(others) : null;
      if (isFn(P.prepare)) {
        for (const id of [mine, farId]) if (typeof id === 'string') { try { P.prepare(id); } catch (e) { log('look prepare', e); } }
      }
      const getLook = (id) => { if (typeof id !== 'string') return null; try { return P.get(id); } catch (e) { log('look get', e); return null; } };
      return { look: () => getLook(mine), far: () => getLook(farId) };
    } catch (e) { log('title looks', e); return null; }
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
  // Puts the UI in force: with no ?ui= (raw undefined) always 'tower'; an explicit ?ui= wins as before contract D: an id of
  // uiList() sets it, 'look' sets none, 'pack' sets 'pack', anything else (an unknown or empty value) the first of uiList().
  // Called at boot and again every time a match is dressed (swap); memory only.
  function putUi(raw) {
    const P = uiApi();
    if (!P) return;
    try {
      let id = UI_TOWER;
      if (typeof raw === 'string') {
        const l = P.uiList();
        const ids = Array.isArray(l) ? l.map((u) => u && u.id).filter((x) => typeof x === 'string') : [];
        id = ids.length ? ids[0] : null;
        if (raw === 'look') id = null;
        else if (raw === 'pack') id = 'pack';
        else if (ids.includes(raw)) id = raw;
      }
      P.setUi(id);
    } catch (e) { log('ui set', e); }
  }

  /* ------------------------------------------------------------------ tools */

  function seek(seconds) {
    const h = S.handle;
    if (!h || !isFn(h.seek)) return;
    try { h.seek(seconds); } catch (e) { log('seek', e); }
  }
  function targets() {
    const r = S.runnable, st = stateNow();
    if (!r || !st) return [];
    try {
      let list = isFn(r.targets) ? r.targets(st) : [];
      // without TWC.menuBattle the session draws its own result card: its buttons
      if (S.screen === 'match' && !battleApi() && !S.change) {
        const p = TWC.slotsView && isFn(TWC.slotsView.picker) ? TWC.slotsView.picker(st) : null;
        list = p && Array.isArray(p.buttons) ? p.buttons : [];
      }
      return (Array.isArray(list) ? list : []).filter((b) => b && b.rect).map((b) => {
        const t = { id: b.id, label: b.label, rect: copyRect(b.rect), dim: b.dim === true };
        // a slide bar also carries its kind and its value (0..1) for the checks and the capture tool
        if (b.kind === 'slider') { t.kind = 'slider'; t.value = (typeof b.value === 'number' && isFinite(b.value)) ? b.value : 0; }
        return t;
      });
    } catch (e) { log('targets', e); return []; }
  }

  /* ------------------------------------------------------------------ boot */

  function unlockMusic(kind) {
    if (S.unlocked[kind]) return;
    S.unlocked[kind] = true;
    // the effects' audio context first (the code-made music plays through it), then the music player
    const fx = TWC.slotsSfx;
    if (fx && typeof fx === 'object' && isFn(fx.unlock)) { try { fx.unlock(); } catch (e) { log('sfx unlock', e); } }
    const mu = TWC.slotsMusic;
    if (mu && typeof mu === 'object' && isFn(mu.unlock)) { try { mu.unlock(); } catch (e) { log('music unlock', e); } }
  }

  // Is the page running inside the Android app? window.Capacitor (read through S.win like appPlugin) reports a native platform:
  // isNativePlatform() true, or getPlatform() a string other than 'web' where isNativePlatform is missing. Any error reads as false.
  function inApp() {
    try {
      const w = S.win || g;
      const C = w && w.Capacitor;
      if (!C) return false;
      if (isFn(C.isNativePlatform)) return !!C.isNativePlatform();
      if (isFn(C.getPlatform)) { const p = C.getPlatform(); return typeof p === 'string' && p !== 'web'; }
      return false;
    } catch (e) { log('in app', e); return false; }
  }

  // Sound at boot, inside the app only (contract M): the same unlock the first touch runs, once, with no touch. When the effects'
  // audio context was made but is not 'running' yet, one statechange listener calls the music's unlock again when it turns
  // 'running' (the music's unlock restarts a tune that is not running). No timer.
  function unlockAtBoot() {
    unlockMusic('boot');
    try {
      const fx = TWC.slotsSfx;
      const ctx = fx && typeof fx === 'object' && isFn(fx.context) ? fx.context() : null;
      if (!ctx || ctx.state === 'running' || !isFn(ctx.addEventListener)) return;
      let again = false;
      const onChange = () => {
        if (again || ctx.state !== 'running') return;
        again = true;
        if (isFn(ctx.removeEventListener)) { try { ctx.removeEventListener('statechange', onChange); } catch (e) { /* ignore */ } }
        const mu = TWC.slotsMusic;
        if (mu && typeof mu === 'object' && isFn(mu.unlock)) { try { mu.unlock(); } catch (e) { log('music unlock', e); } }
      };
      ctx.addEventListener('statechange', onChange);
    } catch (e) { log('boot unlock', e); }
  }

  // THE ROSTER (plan .plans/ltw-slots-humans-orcs.md, contract E, "Roster at boot"): which packs the game has, decided once, first
  // thing at boot: TWC.slotsRoster.apply() retires Neon and installs Orcs, then Aliens (slots-roster.js). A roster that is missing or has no
  // apply function is skipped; one that throws is logged. Either way boot goes on (with no roster the packs stay as slots-packs.js lists them).
  function applyRoster() {
    try {
      const Z = TWC.slotsRoster;
      if (Z && isFn(Z.apply)) Z.apply();
    } catch (e) { log('roster', e); }
  }

  // The house board (G1): the board every match view follows when it is made with no board of its own. ?board=old, or a null
  // BOARD_LANE, or a slots-view.js without the board pieces gives null (today's board). Never throws.
  function putBoard(query) {
    const V = TWC.slotsView;
    const live = V && typeof V === 'object' && V.boardLive && typeof V.boardLive === 'object' ? V.boardLive : null;
    if (!live) return;
    const want = typeof BOARD_LANE === 'number' && isFinite(BOARD_LANE) && isObj(V.BOARD_NEW) && query.board !== 'old';
    live.base = want ? Object.freeze(Object.assign({ laneW: BOARD_LANE }, V.BOARD_NEW)) : null;
  }

  // The Rally flags: on exactly when the wide board is in force (the same condition as putBoard), off with ?board=old. A
  // slots-view.js without FEEL.flags is left alone. Never throws.
  function putFlags(query) {
    const V = TWC.slotsView;
    const feel = V && typeof V === 'object' && V.FEEL && typeof V.FEEL === 'object' ? V.FEEL : null;
    const flags = feel && feel.flags && typeof feel.flags === 'object' ? feel.flags : null;
    if (!flags) return;
    flags.on = typeof BOARD_LANE === 'number' && isFinite(BOARD_LANE) && isObj(V.BOARD_NEW) && query.board !== 'old';
  }

  function boot(doc) {
    if (!doc || S.booted) return;
    S.booted = true;
    applyRoster();
    S.doc = doc;
    S.win = doc.defaultView || g;
    const query = parseQuery(S.win.location ? S.win.location.search : '');
    putBoard(query);
    putFlags(query);

    // capture mode first: before anything mounts
    if (query.capture === '1' || query.capture === 'true' || S.win.TWC_CAPTURE === true) {
      TWC.capture = true;
      if (doc.documentElement && doc.documentElement.classList) doc.documentElement.classList.add('capture');
    }
    // the transitions: off in capture mode and with ?trans=off (a still is never taken half way through a cover); else as found
    const T = transApi();
    if (T && (TWC.capture === true || query.trans === 'off')) T.off = true;
    S.rival = rivalOf(query.rival);
    // the raw ?ui= value (undefined when the page has none) is kept: the swap decides the UI again for every match
    S.uiQuery = Object.prototype.hasOwnProperty.call(query, 'ui') ? query.ui : undefined;
    putUi(S.uiQuery);
    if (isFn(TWC.setCurrentLook)) TWC.setCurrentLook(LOOK);
    openStore();
    // the stored music choice reaches the code-made music and the effects before any match can begin (it makes no sound and
    // creates no audio)
    const mu0 = TWC.slotsMusic;
    if (mu0 && typeof mu0 === 'object' && isFn(mu0.apply)) { try { mu0.apply(); } catch (e) { log('music apply', e); } }

    S.slot = isFn(doc.querySelector) ? doc.querySelector('[data-slot="screen"]') : null;
    if (isFn(doc.addEventListener)) {
      doc.addEventListener('pointerdown', (ev) => {
        // a mouse let go outside the picture still ends a drag there (the engine listens for pointerup on the canvas only)
        const t = ev && ev.target;
        if (t && String(t.tagName || '').toUpperCase() === 'CANVAS' && isFn(t.setPointerCapture)) { try { t.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } }
        unlockMusic('down');
      }, true);
      doc.addEventListener('pointerup', () => unlockMusic('up'), true);
    }

    const first = Object.prototype.hasOwnProperty.call(query, 'screen') ? idOf(query.screen) : S.screen;
    const pend = S.pending;
    S.pending = null;
    if (first === 'match') swap({ id: 'match', opts: pend || { kind: 'solo' }, first: true });
    else swap({ id: first, params: S.params, first: true });
    app.ready = true;
    // the phone's back (Android): one listener, only where Capacitor's App plugin is there
    listenBackKey();
    // the app only: the sound starts now, with no touch (contract M); a website waits for its first touch
    if (TWC.capture !== true && inApp()) unlockAtBoot();
  }

  const app = {
    boot, go, back, backKey, seek, targets, play, pause, resume, quit, store,
    leaveAsk, leaveKeep, leaveMatch, online: onlineStatus, version,
    ready: false, storage: null,
    levels: LEVELS.slice(),
    levelIds: LEVEL_IDS.slice(),
    level,
    tuned() {
      for (let i = 0; i < LEVEL_IDS.length; i++) if (!tunedDials(i)) return false;
      return true;
    },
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
    get board() {
      const V = TWC.slotsView;
      return V && V.boardLive && V.boardLive.base ? V.boardLive.base : null;
    },
    get busy() { return !!S.change; },
    get soon() { return SOON.slice(); },
    get paused() { return pausedNow(); },
    get leaving() { return leavingNow(); },
    get music() { const m = TWC.slotsMusic; return m && typeof m === 'object' ? m : null; },
    get last() {
      const r = S.last;
      return r ? { kind: r.kind, stage: r.stage, rival: r.rival, seed: r.seed, level: r.level, result: clone(r.result) } : null;
    },
  };
  TWC.slotsApp = app;
})(globalThis);
