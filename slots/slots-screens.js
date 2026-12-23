/* Tower slots inside the game: slots-screens.js, the Settings, Difficulty and Records screens (plan
   .plans/ltw-tower-slots-full-ui.md, step 3; moved into the menu's look by .plans/ltw-slots-menu-into-game.md, step 6). Registers three
   screens on TWC.slotsScreens: 'settings', 'difficulty' and 'records'. Loaded after slots-app.js and before the other screen files; all
   three are TWC.menuList.listScreen specs (menu-list.js, the menu's look: a cream panel over the menu's scene, the title in the logo's
   lettering, buttons from TWC.menuKit with their labels centred, a touch that counts when it goes down and comes up on the same button)
   and follow the contract in the header of slots-app.js.

   A classic script on the one global TWC. Nothing here runs at load except the three registrations: no DOM, no drawing, no match.
   Deterministic: no system random, no wall clock, no network. It never reads the Rival's dock, never sets TWC.host (the solo match
   is started by the app's own play), never mounts anything, and never changes screens from a step or a draw (only from a button's
   tap).

   settings    Title "Settings", back 'menu'. Three rows (no Back row; the app's round Back corner leaves, app.back(): the menu):
               "Difficulty: <the stored level's name>" (blue, icon gauge, opens 'difficulty'; the name follows the store key
               difficulty, read on every draw and touch), "Sound" (purple, icon music, opens 'music', the Sound screen of
               slots-music.js; the row and the route keep the id music, the label was "Music" until .plans/ltw-slots-sound-screen.md,
               step 2) and "Records" (gold, icon medal, opens 'records'). A row whose screen is not registered (its file did not load) is dim and does nothing. Under
               Records one text row (TWC.menuList's { kind: 'label', text, size 12 }): the build's full version text,
               app.version().full, read in build() so it follows the page ("Dev build" locally); it is not a target (plan
               .plans/ltw-slots-title-learn-cards.md, contract B). The screen owns no store key.
   difficulty  Title "Difficulty", back 'settings'. Five buttons, easiest to hardest, one per app.levels entry (armyOnly, buffsOnly,
               planner, mix, adaptive); no Back row (the round corner leaves: Settings). The chosen one is drawn selected (a gold
               ring). A tap writes the store key difficulty (an index 0 to 4; this screen owns that key). Under the five buttons,
               when the tuner's Rival is in force (app.tuned() true: rival-brain.js loaded, plan
               .plans/ltw-tuner-levels-into-game.md, contract G4): "Rival: <level name>" (NAMES) and that level's line from HOWS;
               otherwise "Rival: <style name>" and the style's how line, from app.styles() (app.levels). The room for them is the
               tallest of the five levels' text in force, so the panel never changes size when you choose. The ids of the buttons
               are level1 to level5.
   records     Title "Records", back 'settings'. Reads the store keys records and gauntlet and writes nothing. Lines: matches
               played, won, lost, drawn (online matches included); wins per level; the fastest solo win as m:ss; the
               Gauntlet's line, "Gauntlet: fight <the highest open one> of 15" or, with all 15 won, "Gauntlet: cleared" (the store
               key read by TWC.slotsGauntlet.read, slots-gauntlet.js; without that file by the same rule here: a value without
               v: 2 is a fresh Gauntlet; plan .plans/ltw-gauntlet-road-map.md, contracts C2 and C3); "Online: <won> won of <played>" (records.online, 0 of 0 when a stored object has none) and, only when
               records.online.link is stored (six finite numbers of 0 or more; anything else is not shown), two lines at size 12 under
               it: "Last online link: <typical> ms, slow <slow> ms, worst <worst> ms" and "Taps wait <delay> ms. The match waited
               <waited / 1000, one decimal> s." (plan .plans/ltw-online-tap-feel.md, step 4). One button,
               "Reset records": the first tap arms it ("Tap again to reset", in the foe colour), the second tap calls
               app.store.reset() (which clears every store key: records, Gauntlet progress, difficulty, the music choice and the
               look). A tap anywhere but on that button, or leaving the screen, disarms it. Under it, in small type, "This also
               clears Gauntlet progress and settings." No Back row (the round corner leaves: Settings); the button's id is reset.

   NO BACK ROW. None of the three has a Back row (since .plans/ltw-slots-monday-fixes.md, step 4): the one way back is the round arrow
   top left, which slots-app.js gives every entry that has no corner field and a back that is a screen (the default corner, listed last
   in targets() as 'back'). Nothing here replaces the row. Difficulty and Records draw text under their last button (the Rival's
   words, the reset note); the list screen sizes its panel from its buttons alone, so each gives the list screen its own panel rect,
   worked out from a probe list screen with the same buttons plus the room of that text (panelWithRoom), centred the way the list
   screen centres its own; the panel stays under 608 tall, so neither needs an entry field corner of its own.

   THE FIVE LEVEL NAMES. The current game's Difficulty screen shows three tiers (Easy, Normal, Hard; www/index.html), and its config
   defines five internal levels with other words (Easy, Medium, Hard, Very Hard, Ludicrous; www/game/03-config.js) that no screen
   shows. The game therefore has no five player-facing names, so these screens use Very easy, Easy, Normal, Hard, Very hard. NAMES
   below is the one list: Settings' row, the Difficulty buttons and Records' "Wins by level" all read it. The level buttons' colours
   are menuKit keys (the game's aliases hp, you and crystal, then gold and foe); the old fourth colour, copper, is not a menu colour
   (the kit reads an unknown key as blue), so that button is gold. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const NAMES = ['Very easy', 'Easy', 'Normal', 'Hard', 'Very hard'];
  // the Difficulty screen's line under "Rival: <level name>" for each level, when the tuner's Rival is in force (app.tuned())
  const HOWS = [
    'Slow, and it often picks a weak card. A good first match.',
    'Slow to react, and it makes mistakes.',
    'Steady, with a mistake now and then.',
    'Quick, and it picks well.',
    'The Rival at its best: fast and rarely wrong.',
  ];
  const LEVEL_COLOURS = ['hp', 'you', 'crystal', 'gold', 'foe'];
  const DEFAULT_LEVEL = 2;
  const FIGHTS = 15;
  const RESET_NOTE = 'This also clears Gauntlet progress and settings.';
  // Settings' last row, the full version text (app.version().full; plan .plans/ltw-slots-title-learn-cards.md, contract B)
  const VERSION_SIZE = 12;
  const UI = () => TWC.slotsUI;

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function count(v) { return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function clockOf(sec) {
    const t = Math.floor(sec);
    const m = Math.floor(t / 60), s = t % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  // The room a list screen's own panel does not know about: text drawn under its last button. The list screen sizes its panel from
  // its buttons alone, so a spec's panel is worked out here: a probe list screen (the same buttons, nothing else) gives the panel
  // the buttons need, `room` px are added below the last button and the taller panel is centred as the list screen centres its own
  // (top never above 16, at most 608 tall). Pure: it reads the probe's layout of the state it is given, writes nothing.
  function panelWithRoom(probe, s, room) {
    const P = probe.layout(s).panel;
    const h = Math.min(640 - 32, P.h + Math.max(0, room));
    return { x: P.x, y: Math.max(16, Math.round((640 - h) / 2)), w: P.w, h };
  }
  function levelOf(app) {
    const i = app.level();
    return typeof i === 'number' && i >= 0 && i < NAMES.length ? i : DEFAULT_LEVEL;
  }

  /* ------------------------------------------------------------------ settings */

  TWC.slotsScreens.settings = {
    title: 'Settings',
    back: 'menu',
    make(app) {
      // a row that opens another screen; dim and silent while that screen is not registered
      function row(id, label, colour, icon) {
        return {
          id, label, colour, size: 'mid', icon, dim: !TWC.slotsScreens[id],
          onTap: () => { if (TWC.slotsScreens[id]) app.go(id); },
        };
      }
      return TWC.menuList.listScreen({
        id: 'slots-settings', title: 'Settings',
        build() {
          return {
            buttons: [
              row('difficulty', 'Difficulty: ' + NAMES[levelOf(app)], 'blue', 'gauge'),
              row('music', 'Sound', 'purple', 'music'),
              row('records', 'Records', 'gold', 'medal'),
              // the build's full version text, read on every build so it follows the page (a text row: never a target)
              { kind: 'label', text: app.version().full, size: VERSION_SIZE },
            ],
          };
        },
      });
    },
  };

  /* ------------------------------------------------------------------ difficulty */

  TWC.slotsScreens.difficulty = {
    title: 'Difficulty',
    back: 'settings',
    make(app) {
      const U = UI();
      const RIVAL_SIZE = 16, HOW_SIZE = 14, TEXT_GAP = 14, NAME_GAP = 4;
      const lineH = (size) => Math.round(size * 1.3);
      const innerW = U.PANEL.w - U.PANEL.padX * 2;

      function styleOf(i) {
        const id = app.levels[i];
        const list = app.styles();
        for (const st of list) if (st.id === id) return st;
        return { id, name: id, how: '' };
      }
      // with the tuner's Rival in force (app.tuned(), plan .plans/ltw-tuner-levels-into-game.md, contract G4) the level's name and
      // its HOWS line; otherwise the style's name and how line
      function textOf(i) {
        if (typeof app.tuned === 'function' && app.tuned()) return { name: 'Rival: ' + NAMES[i], how: HOWS[i] };
        const st = styleOf(i);
        return { name: 'Rival: ' + st.name, how: st.how || '' };
      }
      function howH(i) { return U.blockHeight(null, null, textOf(i).how, { size: HOW_SIZE, maxW: innerW }); }
      // the room under the buttons: the tallest of the five levels' text, so the panel never changes size when you choose
      function textRoom() {
        let h = 0;
        for (let i = 0; i < NAMES.length; i++) h = Math.max(h, lineH(RIVAL_SIZE) + NAME_GAP + howH(i));
        return TEXT_GAP + h;
      }
      const room = textRoom();
      function buttonsNow() {
        const cur = levelOf(app);
        return NAMES.map((name, i) => ({
          id: 'level' + (i + 1), label: name, colour: LEVEL_COLOURS[i], size: 'mid', selected: i === cur,
          onTap: () => { app.store.set('difficulty', i); },
        }));
      }
      const probe = TWC.menuList.listScreen({ id: 'slots-difficulty-probe', title: 'Difficulty', build() { return { buttons: buttonsNow() }; } });
      return TWC.menuList.listScreen({
        id: 'slots-difficulty', title: 'Difficulty',
        build(s) {
          // the panel covers the five buttons and the Rival text under them (the room of the tallest), centred
          return { buttons: buttonsNow(), panel: panelWithRoom(probe, s, room) };
        },
        draw(ctx, s, th, L) {
          const last = L.buttons.find((b) => b.id === 'level' + NAMES.length);
          if (!last) return;
          const t = textOf(levelOf(app));
          let y = last.rect.y + last.rect.h + TEXT_GAP;
          U.textBlock(ctx, th, t.name, U.CX, y, { size: RIVAL_SIZE, weight: 900, maxW: innerW });
          y += lineH(RIVAL_SIZE) + NAME_GAP;
          U.textBlock(ctx, th, t.how, U.CX, y, { size: HOW_SIZE, maxW: innerW });
        },
      });
    },
  };

  /* ------------------------------------------------------------------ records */

  TWC.slotsScreens.records = {
    title: 'Records',
    back: 'settings',
    make(app) {
      const U = UI();
      const NOTE_SIZE = 12, NOTE_GAP = 10;
      const innerW = U.PANEL.w - U.PANEL.padX * 2;
      const noteH = U.blockHeight(null, null, RESET_NOTE, { size: NOTE_SIZE, maxW: innerW });

      function recordsNow() {
        const r = app.store.get('records');
        const o = isObj(r) ? r : {};
        const by = Array.isArray(o.byLevel) ? o.byLevel : [];
        const on = isObj(o.online) ? o.online : {};
        // the last online match's link readout: shown only when all six numbers are there and are finite and 0 or more
        const lk = isObj(on.link) ? on.link : null;
        const link = lk && ['typical', 'slow', 'worst', 'samples', 'waited', 'delay'].every((k) => typeof lk[k] === 'number' && Number.isFinite(lk[k]) && lk[k] >= 0) ? lk : null;
        return {
          played: count(o.played), won: count(o.won), lost: count(o.lost), drawn: count(o.drawn),
          online: { played: count(on.played), won: count(on.won), link },
          byLevel: NAMES.map((n, i) => ({ played: count(by[i] && by[i].played), won: count(by[i] && by[i].won) })),
          fastest: typeof o.fastestWin === 'number' && Number.isFinite(o.fastestWin) && o.fastestWin >= 0 ? o.fastestWin : null,
        };
      }
      // the Gauntlet's progress { unlocked, cleared }: read by its own file when that is there; else here, by the same rule (a value
      // without v: 2 is the older eight fights and reads as a fresh start; unlocked is at least the fights won in a row plus 1)
      function gauntletNow() {
        const raw = app.store.get('gauntlet');
        const G = TWC.slotsGauntlet;
        if (isObj(G) && typeof G.read === 'function') return G.read(raw);
        const o = isObj(raw) && raw.v === 2 ? raw : {};
        const cleared = Array.isArray(o.cleared) ? o.cleared : [];
        let run = 0;
        while (run < FIGHTS && cleared.indexOf(run + 1) >= 0) run++;
        return { unlocked: Math.min(FIGHTS, Math.max(run + 1, count(o.unlocked))), cleared };
      }
      function gauntletLine() {
        const p = gauntletNow();
        let all = true;
        for (let n = 1; n <= FIGHTS; n++) if (p.cleared.indexOf(n) < 0) all = false;
        return all ? 'Gauntlet: cleared' : 'Gauntlet: fight ' + p.unlocked + ' of ' + FIGHTS;
      }
      // Pure: reads the store and the armed flag, writes nothing.
      function content(s) {
        const r = recordsNow();
        const armed = !!(s.ui && s.ui.armed);
        const lines = [
          { text: r.played + ' played, ' + r.won + ' won, ' + r.lost + ' lost, ' + r.drawn + ' drawn', size: 14 },
          { text: 'Wins by level', size: 13, colour: 'iron', gap: 10 },
        ];
        NAMES.forEach((name, i) => {
          lines.push({ text: name + ': ' + r.byLevel[i].won + ' won of ' + r.byLevel[i].played, size: 13, gap: 3 });
        });
        lines.push({ text: 'Fastest solo win: ' + (r.fastest == null ? 'none yet' : clockOf(r.fastest)), size: 14, gap: 10 });
        lines.push({ text: gauntletLine(), size: 14, gap: 4 });
        lines.push({ text: 'Online: ' + r.online.won + ' won of ' + r.online.played, size: 14, gap: 4 });
        const lk = r.online.link;
        if (lk) {
          lines.push({ text: 'Last online link: ' + Math.round(lk.typical) + ' ms, slow ' + Math.round(lk.slow) + ' ms, worst ' + Math.round(lk.worst) + ' ms', size: 12, gap: 2 });
          lines.push({ text: 'Taps wait ' + Math.round(lk.delay) + ' ms. The match waited ' + (lk.waited / 1000).toFixed(1) + ' s.', size: 12, gap: 2 });
        }
        return {
          title: 'Records',
          lines,
          buttons: [
            {
              id: 'reset', label: armed ? 'Tap again to reset' : 'Reset records', colour: armed ? 'foe' : 'iron', size: 'mid',
              onTap: (st) => {
                if (st.ui.armed) { st.ui.armed = false; app.store.reset(); } else st.ui.armed = true;
              },
            },
          ],
        };
      }
      const probe = TWC.menuList.listScreen({ id: 'slots-records-probe', title: 'Records', build: content });
      const run = TWC.menuList.listScreen({
        id: 'slots-records', title: 'Records',
        init(s) { s.ui.armed = false; },
        // the panel covers the lines, the Reset button and the small note under it, centred
        build(s) { return Object.assign(content(s), { panel: panelWithRoom(probe, s, NOTE_GAP + noteH) }); },
        draw(ctx, s, th, L) {
          const b = L.buttons.find((x) => x.id === 'reset');
          if (!b) return;
          U.textBlock(ctx, th, RESET_NOTE, U.CX, b.rect.y + b.rect.h + NOTE_GAP, { size: NOTE_SIZE, colour: 'iron', maxW: innerW });
        },
      });
      // a touch that goes down anywhere but on the Reset button disarms it
      const press = run.onPointer;
      run.onPointer = function (s, type, x, y) {
        if (s && type === 'down' && TWC.capture !== true && s.ui.armed) {
          const hit = run.layout(s).buttons.find((b) => b.id === 'reset' && x >= b.rect.x && x <= b.rect.x + b.rect.w && y >= b.rect.y && y <= b.rect.y + b.rect.h);
          if (!hit) s.ui.armed = false;
        }
        press.call(run, s, type, x, y);
      };
      return run;
    },
  };
})(globalThis);
