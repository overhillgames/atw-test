/* Tower slots inside the game: slots-screens.js, the Difficulty and Records screens (plan
   .plans/ltw-tower-slots-full-ui.md, step 3). Registers two screens on TWC.slotsScreens: 'difficulty' and 'records'. Loaded after
   slots-app.js and before the other screen files; both are built with TWC.slotsUI.listScreen (slots-ui.js) and follow the contract
   in the header of slots-app.js.

   A classic script on the one global TWC. Nothing here runs at load except the two registrations: no DOM, no drawing, no match.
   Deterministic: no system random, no wall clock, no network. It never reads the Rival's dock, never sets TWC.host (the solo match
   is started by the app's own play), never mounts anything, and never changes screens from a step or a draw.

   difficulty  Title "Difficulty". Five buttons, easiest to hardest, one per app.levels entry (armyOnly, buffsOnly, planner, mix,
               adaptive). The chosen one is drawn selected (a gold ring). A tap writes the store key difficulty (an index 0 to 4;
               this screen owns that key). Under the buttons: "Rival: <style name>" and the style's how line, from app.styles().
               The ids of the buttons are level1 to level5.
   records     Title "Records". Reads the store keys records and gauntlet and writes nothing. Lines: matches played, won, lost,
               drawn (online matches included); wins per level; the fastest solo win as m:ss; the furthest Gauntlet stage;
               "Online: <won> won of <played>" (records.online, 0 of 0 when a stored object has none). One button, "Reset records": the
               first tap arms it ("Tap again to reset", in the foe colour), the second tap calls app.store.reset() (which clears
               every store key: records, Gauntlet progress, difficulty and the music choice). A tap anywhere else on the screen,
               or leaving it, disarms the button.

   THE FIVE LEVEL NAMES. The current game's Difficulty screen shows three tiers (Easy, Normal, Hard; www/index.html), and its config
   defines five internal levels with other words (Easy, Medium, Hard, Very Hard, Ludicrous; www/game/03-config.js) that no screen
   shows. The game therefore has no five player-facing names, so these screens use Very easy, Easy, Normal, Hard, Very hard. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const NAMES = ['Very easy', 'Easy', 'Normal', 'Hard', 'Very hard'];
  const LEVEL_COLOURS = ['hp', 'you', 'crystal', 'copper', 'foe'];
  const STAGES = 8;
  const RESET_NOTE = 'This also clears Gauntlet progress and settings.';
  const UI = () => TWC.slotsUI;

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function count(v) { return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function clockOf(sec) {
    const t = Math.floor(sec);
    const m = Math.floor(t / 60), s = t % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ------------------------------------------------------------------ difficulty */

  TWC.slotsScreens.difficulty = {
    title: 'Difficulty',
    back: 'menu',
    make(app) {
      const U = UI();
      const SZ = U.SIZES.mid;
      const RIVAL_SIZE = 16, HOW_SIZE = 14, TEXT_GAP = 14, NAME_GAP = 4;
      const lineH = (size) => Math.round(size * 1.3);
      const innerW = U.PANEL.w - U.PANEL.padX * 2;

      function styleOf(i) {
        const id = app.levels[i];
        const list = app.styles();
        for (const st of list) if (st.id === id) return st;
        return { id, name: id, how: '' };
      }
      function textOf(i) {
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
      function content(s) {
        const cur = app.level();
        return {
          title: 'Difficulty',
          buttons: NAMES.map((name, i) => ({
            id: 'level' + (i + 1), label: name, colour: LEVEL_COLOURS[i], size: 'mid', selected: i === cur,
            onTap: () => { app.store.set('difficulty', i); },
          })),
        };
      }
      const probe = U.listScreen({ id: 'slots-difficulty-probe', build: content });
      return U.listScreen({
        id: 'slots-difficulty', title: 'Difficulty',
        build(s) {
          const c = content(s);
          const h = Math.min(U.H - 32, probe.layout(s).panel.h + textRoom());
          c.panel = { y: Math.max(16, Math.round((U.H - h) / 2)), h };
          return c;
        },
        draw(ctx, s, th, L) {
          const last = L.buttons[L.buttons.length - 1];
          if (!last) return;
          const t = textOf(app.level());
          let y = last.rect.y + SZ.h + TEXT_GAP;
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
    back: 'menu',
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
        return {
          played: count(o.played), won: count(o.won), lost: count(o.lost), drawn: count(o.drawn),
          online: { played: count(on.played), won: count(on.won) },
          byLevel: NAMES.map((n, i) => ({ played: count(by[i] && by[i].played), won: count(by[i] && by[i].won) })),
          fastest: typeof o.fastestWin === 'number' && Number.isFinite(o.fastestWin) && o.fastestWin >= 0 ? o.fastestWin : null,
        };
      }
      function gauntletLine() {
        const gv = app.store.get('gauntlet');
        const o = isObj(gv) ? gv : {};
        const cleared = Array.isArray(o.cleared) ? o.cleared : [];
        let all = true;
        for (let n = 1; n <= STAGES; n++) if (cleared.indexOf(n) < 0) all = false;
        if (all) return 'Gauntlet: cleared';
        const n = Math.min(STAGES, Math.max(1, count(o.unlocked) || 1));
        return 'Gauntlet: Stage ' + n + ' of ' + STAGES;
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
        return {
          title: 'Records',
          lines,
          buttons: [{
            id: 'reset', label: armed ? 'Tap again to reset' : 'Reset records', colour: armed ? 'foe' : 'iron', size: 'mid',
            onTap: (st) => {
              if (st.ui.armed) { st.ui.armed = false; app.store.reset(); } else st.ui.armed = true;
            },
          }],
        };
      }
      const probe = U.listScreen({ id: 'slots-records-probe', build: content });
      const run = U.listScreen({
        id: 'slots-records', title: 'Records',
        init(s) { s.ui.armed = false; },
        build(s) {
          const c = content(s);
          const h = Math.min(U.H - 32, probe.layout(s).panel.h + NOTE_GAP + noteH);
          c.panel = { y: Math.max(16, Math.round((U.H - h) / 2)), h };
          return c;
        },
        draw(ctx, s, th, L) {
          const b = L.buttons[0];
          if (!b) return;
          U.textBlock(ctx, th, RESET_NOTE, U.CX, b.rect.y + b.rect.h + NOTE_GAP, { size: NOTE_SIZE, colour: 'iron', maxW: innerW });
        },
      });
      // a tap anywhere but on the button disarms it
      const press = run.onPointer;
      run.onPointer = function (s, type, x, y) {
        if (s && type === 'down' && TWC.capture !== true && s.ui.armed) {
          if (!U.hit(run.layout(s).buttons, x, y)) s.ui.armed = false;
        }
        press.call(run, s, type, x, y);
      };
      return run;
    },
  };
})(globalThis);
