/* Tower slots inside the game: slots-learn.js, the tutorial match, the Cards and the Learn hub (plan
   .plans/ltw-slots-guided-match-in-game.md, step 3, "The contract"; the menu's look, the corner and the wrapper's result card, plan
   .plans/ltw-slots-menu-into-game.md, step 7; the hub "Learn" with two buttons and the Cards opened from the title screen, plan
   .plans/ltw-slots-title-learn-cards.md, step 3, contract C). Registers the screen ids 'learn', 'cards' and 'guided' in TWC.slotsScreens (see the
   header of slots-app.js) and sets TWC.slotsLearn. Loaded after slots-howto.js and before slots-music.js; it hosts four scripts
   copied unchanged from concept sheet 9 (learn-core.js TWC.learn, learn-story.js, learn-press.js TWC.learnModes.press,
   learn-cards.js TWC.learnModes.cards), which load after slots-packs.js and are never edited here (tools/sync-slots.mjs writes
   them).

   A classic script on the one global TWC. Nothing here runs at load but registering: no DOM, no drawing, nothing mounted, no
   match made. Deterministic: no system random, no wall clock, no network; every clock advances in a runnable's step (the
   director's and the Cards' own), never in draw. Screens change only from a pointer handler (the hub's buttons), a corner's onTap
   (Skip, Back) or a result button (the tutorial's), never from a step, a draw, make or onEnd. It never reads the Rival's dock,
   never sets TWC.host (the director sets and puts it back around its own create), never writes TWC.capture or TWC.rival, and
   writes one store key, 'learn'.

   DEGRADING. When TWC.learn (with director and tapPoint) or TWC.learnModes.press.config is missing, 'guided' is not registered,
   and then 'learn' is not registered either (the hub is registered only when the tutorial screen can run), so the title screen's
   Learn falls through to the slides ('howto'; slots-app.js, menu), whose Done and round arrow then leave to the menu; when
   TWC.learnModes.cards (with runnable and parts) is missing, 'cards' is not registered and the title screen's Cards does nothing.
   TWC.slotsLearn is always set, and due(app) is false whenever the tutorial screen cannot run. The menu calls neither due nor
   start any more (plan .plans/ltw-slots-title-learn-cards.md, contract C): Play always starts a solo match.

   ===== TWC.slotsLearn = { KEY: 'learn', done(app), due(app), start(app), finish(app), skip(app) } =====
     KEY         'learn': the store key this file owns. { done: true } once the tutorial match was finished or skipped; missing or
                 anything else reads as not done. store.reset() (Records' "Reset records") clears it like every key.
     done(app)   true when the store says done.
     due(app)    not done, and the tutorial screen can run (TWC.learn.director, TWC.learnModes.press.config and the screen 'guided'
                 exist). A throw anywhere reads as false.
     start(app)  app.go('guided', { first: true }): the first-time tutorial. Nothing in the menu calls it any more (it was the
                 menu's Play and Gauntlet while due); it stays for tools and for the learning sheet to decide.
     finish(app) writes { done: true }.
     skip(app)   finish(app), then app.play({ kind: 'solo' }): a plain solo match with no tips (the first-time tutorial's corner
                 Skip).

   ===== THE SCREENS =====
     learn   "Learn", back 'menu', registered only when 'guided' is (the title screen's Learn opens it). A list screen in the
             menu's look (TWC.menuList.listScreen: the menu's scene, a cream panel, the gold title, centred labels). Two buttons,
             in order, size big: guided "Tutorial match" (gold, icon play, to 'guided' with no params: the replay) and basics
             "The basics" (blue, icon book, to 'howto', the five slides). The Cards are not on the hub: the title screen opens
             them. No Back row: the app's default round arrow (no corner field, back 'menu') is the way out, listed last in
             targets(). A button whose screen is not registered draws dimmed and does nothing. Targets: the list screen's { id,
             label, rect, dim } and then the corner's.
     cards   "Cards", back 'menu' (opened from the title screen), match: true (dressed like a solo match), corner { id: 'back', icon: 'back', onTap: app.back }
             (the round Back button top left, drawn and touched by TWC.menuBattle). TWC.learnModes.cards.runnable, wrapped: make
             sets TWC.learn.trials = false (no trial names: no "try:" or "now:" line), TWC.learn.open = { card } when
             app.params.card is one of the Cards' own book TWC.learnModes.cards.parts.BOOK (thirteen cards, the Meteor
             included; not TWC.learn.BOOK, the tutorial's twelve), else null (the sheet then opens Brute, the first card of
             tab 0, Army . Defence: one card is always open), and TWC.learn.backdrop (the sheet's hook for the list's background, see below); touches are
             dropped in capture mode (TWC.capture true) (plan .plans/ltw-cards-two-tabs-elemental-into-game.md, step 4);
             targets(st) = in this order, one { id: 'tab:<i>', label: <the tab's label>, rect } per tab (two: "Army . Defence"
             and "Boosts . Elemental", the dot U+00B7), one { id: 'card:<id>', label: <the face name>, rect } per card of the
             shown tab in the list's order (parts.listLayout(st.tab)); there is no Close target (the panel has no Close button, one card is
             always open, plan .plans/ltw-cards-always-one-open.md, step 3); the wrapper adds the corner's target.
             THE CARDS' BACKGROUND. Every time the Cards are made, TWC.learn.backdrop is set afresh: when TWC.menuKit has backdrop and
             panel, to a function backdrop(ctx, th, t, layout) that draws TWC.menuKit.backdrop(ctx, th, t) (the menu's scene) and then
             one cream TWC.menuKit.panel (radius 18) behind the list: x 6, w 348, from 8 above the title's top (LIST.titleY less half
             LIST.titleSize, sheet 9's learn-cards.js) to 16 below the last card's bottom (layout.bottom: the lower of the two
             tabs' last rows, the same on both tabs, so the panel keeps one size when the tab changes), clamped inside 0 to 640
             (cardsPanel). 16 and not 8 because TWC.menuKit.panel draws a 6 px lip along the bottom of its rectangle: with 8 the
             cream face ended 2 px under the cards and its ink edge ran through their bottom rims; with 16 the face ends 10 px
             under them, the same as the 10 px at the sides. Without the kit (or without backdrop or panel on it) it is set to null and the list fills as the sheet
             does. The sheet calls the hook in place of its own full-screen fill, inside its own save and restore; the opened card's
             panel never uses it. Nothing else sets or clears the hook.
     guided  "Tutorial match", back: null the first time (app.params.first === true), else 'learn'; match: true; doors: true (it is
             entered through the doors with "Get ready!"); the app wraps it in TWC.menuBattle with the entry's corner and result.
             The screen id 'guided', the runnable id 'slots-guided' and the store key stay as they were. make builds
             TWC.learn.director(cfg) with cfg = TWC.learnModes.press.config({ id: 'slots-guided', title: 'Tutorial match', onEnd })
             and cfg.card = false afresh and wraps it to add targets(st). With card false the match's host carries card: false, so
             the session draws no result card of its own and the wrapper draws the result card (VICTORY, DEFEAT or DRAW with its
             lines, in the menu's look) from the director's session, st.s. The director keeps its own defaults (sound included: the
             session's view sounds, silent in capture mode; in capture mode the director plays itself). The config's own buttons and
             onButton are not passed: the director keeps the press mode's defaults (Play again, Cards), which nothing reads while
             card is false.
               corner  the first time { id: 'skip', label: 'Skip', onTap: TWC.slotsLearn.skip(app) } (a small grey button top left);
                       a replay { id: 'back', icon: 'back', onTap: app.back } (the round Back button). The wrapper hides either
                       once the match is over (so Skip never stays over the victory card).
               result  { session: (st) => st.s, buttons, onResult } as a function of the app. First time: buttons [{ id: 'menu',
                       label: 'Menu' }]; 'menu' goes to 'menu'. Replay: buttons [{ id: 'again', label: 'Play again' }, { id: 'back',
                       label: 'Back' }]; 'again' shows the tutorial afresh with app.go('guided', {}, 'again') (a remount through the
                       short doors, not api.restart), 'back' goes to 'learn' ('menu' when the hub is not registered).
               both:   onEnd calls TWC.slotsLearn.finish(app). Nothing is added to Records (no app.play). The screen changes only
                       from the corner or a result button, never from onEnd.
             targets(st):
               while a beat waits for a press (a continue, action or flowing beat), from TIP_READY (0.3) director seconds after
                 it began (a continue beat ignores a tap in its first 0.25 s): [{ id: 'tip:<beat id>', label: <the tip's
                 sentence, TWC.learnModes.press.tips(m.R)>, rect: a 44 x 44 box centred on TWC.learn.tapPoint(st), kept inside
                 0..360 by 0..640 }];
               else [] (the wrapper adds the corner while the match runs and, once the result card has settled, lists only the
                 card's buttons).
             Pressing a tip target's centre with 'down' then 'up' presses the beat (the same path TWC.learn.tapPoint gives the
             director's own self-play). */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const KEY = 'learn';
  const TIP = 44;                  // a tip target's side (logical px)
  const TIP_READY = 0.3;           // director seconds after a beat began before its tip target is listed (learn-core's tap guard is 0.25)
  const W = 360, H = 640;
  const FIRST_BUTTONS = [{ id: 'menu', label: 'Menu' }];
  const REPLAY_BUTTONS = [{ id: 'again', label: 'Play again' }, { id: 'back', label: 'Back' }];

  /* ------------------------------------------------------------------ small helpers */

  function isFn(v) { return typeof v === 'function'; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function copyRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function log(what, e) {
    try { if (g.console) g.console.error('[tower slots learn] ' + what + ':', e); } catch (x) { /* ignore */ }
  }
  function screen(id) { const e = TWC.slotsScreens && TWC.slotsScreens[id]; return isObj(e) && isFn(e.make) ? e : null; }

  // What each screen needs from the sheet 9 copies (asked at load to register, and again at call time).
  function guidedParts() {
    const L = TWC.learn, M = TWC.learnModes, P = M && M.press;
    return L && isFn(L.director) && isFn(L.tapPoint) && P && isFn(P.config) ? { L, P } : null;
  }
  function cardsParts() {
    const L = TWC.learn, M = TWC.learnModes, C = M && M.cards;
    return L && C && isObj(C.runnable) && isFn(C.runnable.create) && C.parts && isFn(C.parts.listLayout) ? { L, C } : null;
  }

  /* ------------------------------------------------------------------ TWC.slotsLearn */

  function done(app) {
    try { const v = app.store.get(KEY); return isObj(v) && v.done === true; } catch (e) { log('done', e); return false; }
  }
  function due(app) {
    try { return !done(app) && !!guidedParts() && !!screen('guided'); } catch (e) { log('due', e); return false; }
  }
  function start(app) { app.go('guided', { first: true }); }
  function finish(app) { app.store.set(KEY, { done: true }); }
  function skip(app) { finish(app); app.play({ kind: 'solo' }); }

  TWC.slotsLearn = { KEY, done, due, start, finish, skip };

  /* ------------------------------------------------------------------ the hub: 'learn' */

  function makeHub(app) {
    // a hub button that opens screen `to`: dimmed (and doing nothing) while that screen is not registered
    const btn = (id, label, to, colour, icon) => {
      const on = !!screen(to);
      return { id, label, colour, icon, size: 'big', dim: !on, onTap: on ? () => app.go(to) : null };
    };
    return TWC.menuList.listScreen({
      id: 'slots-learn', title: 'Learn',
      build() {
        return {
          buttons: [
            btn('guided', 'Tutorial match', 'guided', 'gold', 'play'),
            btn('basics', 'The basics', 'howto', 'blue', 'book'),
          ],
        };
      },
    });
  }

  /* ------------------------------------------------------------------ the Cards: 'cards' */

  // The menu's kit when it has what the Cards' background draws with, else null.
  function menuKitOf() {
    const K = TWC.menuKit;
    return K && isFn(K.backdrop) && isFn(K.panel) ? K : null;
  }
  // The cream panel behind the Cards' list (logical px), from the layout the sheet hands the hook and the sheet's own title numbers:
  // x 6, w 348, from 8 above the title's top to 16 below the last card's bottom, clamped inside 0 to 640. 16, not 8: the kit's
  // panel draws a 6 px lip along the bottom of its rectangle, so the cream face ends 10 px under the cards (as at the sides)
  // instead of 2 px, where its ink edge ran through the cards' bottom rims.
  // The sheet's description panel (learn-cards.js PANEL) starts 6 under this rectangle's bottom; tools/check-slots.mjs holds it.
  function cardsPanel(layout, LIST) {
    const titleY = num(LIST && LIST.titleY, 30), titleSize = num(LIST && LIST.titleSize, 28);
    const top = clamp(titleY - titleSize / 2 - 8, 0, H);
    const bottom = clamp(num(layout && layout.bottom, H - 8) + 16, top, H);
    return { x: 6, y: top, w: 348, h: bottom - top };
  }
  // The hook for TWC.learn.backdrop: the menu's scene, then the cream panel; null without the kit (the sheet then fills as before).
  function cardsBackdrop(C) {
    if (!menuKitOf()) return null;
    return function backdrop(ctx, th, t, layout) {
      const K = menuKitOf();
      if (!K) throw new Error('no menu kit');         // the sheet then fills the screen itself
      K.backdrop(ctx, th, t);
      K.panel(ctx, th, cardsPanel(layout, C.parts && C.parts.LIST), { radius: 18 });
    };
  }

  function makeCards(app) {
    const { L, C } = cardsParts();
    const want = app.params && app.params.card;
    L.trials = false;                // the game hides the trial names
    L.backdrop = cardsBackdrop(C);   // the menu's scene and a cream panel behind the list (null without the kit)
    const r = C.runnable, P = C.parts;
    // the Cards' own book (thirteen cards, the Meteor included), not TWC.learn.BOOK (the tutorial's twelve)
    L.open = typeof want === 'string' && Array.isArray(P.BOOK) && P.BOOK.indexOf(want) >= 0 ? { card: want } : null;
    return {
      id: 'slots-cards', title: 'Cards', length: 0,
      create(seed) { return r.create(seed); },
      step(st, dt) { r.step(st, dt); },
      draw(ctx, st, th) { r.draw(ctx, st, th); },
      onPointer(st, type, x, y) {
        if (TWC.capture === true) return;      // capture mode: touches are dropped
        r.onPointer(st, type, x, y);
      },
      targets(st) {
        if (!st) return [];
        const lay = P.listLayout(st.tab);
        const out = lay.tabs.map((q) => ({ id: 'tab:' + q.index, label: q.label, rect: copyRect(q.rect) }));
        for (const c of lay.cards) out.push({ id: 'card:' + c.id, label: L.nameOf(c.id).main, rect: copyRect(c.rect) });
        return out;
      },
    };
  }

  /* ------------------------------------------------------------------ the tutorial match: 'guided' */

  // The sentence of a tip (the version's own words for that beat in the rules in force), or the beat id should it not be found.
  function tipLabel(P, st, id) {
    try {
      const list = isFn(P.tips) ? P.tips(st.m.R) : [];
      const t = Array.isArray(list) ? list.find((x) => x && x.id === id) : null;
      if (t && typeof t.say === 'string' && t.say) return t.say;
    } catch (e) { log('tip text', e); }
    return String(id);
  }
  function waits(c) {
    return !!c && (c.kind === 'continue' || c.kind === 'action' || c.kind === 'flow');
  }
  // The tip target while a beat waits for a press; otherwise none (the wrapper adds the corner, and after the end gives the
  // result card's buttons alone).
  function guidedTargets(L, P, st) {
    if (!st || !st.s || !st.m) return [];
    if (st.m.over) return [];
    const c = st.cur;
    if (!waits(c) || num(st.t, 0) - num(c.t0, 0) < TIP_READY - 1e-9) return [];
    const p = L.tapPoint(st);
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return [];
    const rect = { x: clamp(p.x - TIP / 2, 0, W - TIP), y: clamp(p.y - TIP / 2, 0, H - TIP), w: TIP, h: TIP };
    return [{ id: 'tip:' + c.id, label: tipLabel(P, st, c.id), rect }];
  }
  function makeGuided(app) {
    const { L, P } = guidedParts();
    const cfg = P.config({
      id: 'slots-guided',
      title: 'Tutorial match',
      // once per match, from the director's step on the end frame: the flag only, never a screen change
      onEnd() { finish(app); },
    });
    cfg.card = false;                // the wrapper draws the result card (the entry's result), not the session
    const r = L.director(cfg);
    return {
      id: r.id, title: r.title, length: 0,
      create(seed) { return r.create(seed); },
      step(st, dt) { r.step(st, dt); },
      draw(ctx, st, th) { r.draw(ctx, st, th); },
      onPointer(st, type, x, y) { r.onPointer(st, type, x, y); },
      caption(st) { return isFn(r.caption) ? r.caption(st) : ''; },
      events(st) { return isFn(r.events) ? r.events(st) : []; },
      targets(st) { return guidedTargets(L, P, st); },
    };
  }
  // the entry's corner: the first time a small Skip, a replay the round Back button (the wrapper hides either once the match is over)
  function guidedCorner(app) {
    if (app.params && app.params.first === true) return { id: 'skip', label: 'Skip', onTap: () => TWC.slotsLearn.skip(app) };
    return { id: 'back', icon: 'back', onTap: () => app.back() };
  }
  // the entry's result card: the wrapper's, over the director's session (st.s)
  function guidedResult(app) {
    const first = !!(app.params && app.params.first === true);
    return {
      session: (st) => st && st.s,
      buttons: (first ? FIRST_BUTTONS : REPLAY_BUTTONS).map((b) => ({ id: b.id, label: b.label })),
      onResult(id) {
        if (id === 'menu') app.go('menu');
        else if (id === 'again') app.go('guided', {}, 'again');
        else if (id === 'back') app.go(screen('learn') ? 'learn' : 'menu');
      },
    };
  }

  /* ------------------------------------------------------------------ registering (only what can run) */

  const canGuided = !!guidedParts(), canCards = !!cardsParts();
  if (canCards) {
    TWC.slotsScreens.cards = {
      title: 'Cards', back: 'menu', match: true,
      corner: (app) => ({ id: 'back', icon: 'back', onTap: () => app.back() }),
      make: makeCards,
    };
  }
  if (canGuided) {
    TWC.slotsScreens.guided = {
      title: 'Tutorial match',
      back: (app) => (app.params.first === true ? null : 'learn'),
      match: true,
      doors: true,
      corner: guidedCorner,
      result: guidedResult,
      make: makeGuided,
    };
  }
  // the hub only when the tutorial screen can run; without it the title screen's Learn falls through (slots-app.js, menu)
  if (canGuided) TWC.slotsScreens.learn = { title: 'Learn', back: 'menu', make: makeHub };
})(globalThis);
