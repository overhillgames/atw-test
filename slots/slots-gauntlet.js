/* Tower slots inside the game: slots-gauntlet.js, the Gauntlet screen (plan .plans/ltw-tower-slots-full-ui.md, step 4, "The
   Gauntlet"). Registers TWC.slotsScreens.gauntlet and exposes the stage table as TWC.slotsGauntlet = { stages }.

   A classic script on the one global TWC, loaded after gauntlet-kit.js, slots-ui.js and slots-app.js. Nothing runs at load but
   building the stage table: no DOM, no drawing, no match. Deterministic: no system random, no wall clock, no network; the map's
   clocks and the card's pulse advance in step, never in draw. It never reads the Rival's dock, never sets TWC.host, TWC.rival or
   TWC.capture, and writes only the store key it owns, gauntlet.

   THE MAP. Sheet 2's toy Gauntlet map, drawn by gauntlet-kit.js (TWC.gauntletKit, a byte-identical copy of
   concepts/sheet-2/gauntlet-kit.js written only by tools/sync-slots.mjs; it runs on sheet 7's engine unchanged, which is
   byte-identical to sheet 2's). This file drives the kit's map runnable (create, step, draw, select) and never uses its DOM
   parts (mountStep). Kit settings: road variant 0 (the zig-zag up to the boss), cleared = the stages won in a row from stage 1,
   current = the highest unlocked stage (the gold marker with the token), the plain trees and rocks, an emblem per stage, and an
   overlay hook that puts a padlock badge on every locked marker. Logical layout (360 x 640): the top bar 0..46 (title "The
   Gauntlet" and eight progress dots), the eight markers bottom to top at (100, 560) (254, 506) (108, 446) (250, 384)
   (106, 322) (254, 260) (110, 198) and the boss (180, 140) under the enemy gate at (180, 92), the footer pill at y 620.

   THE STAGE CARD (drawn here, on the canvas). A panel 344 x 230 at x 8: at y 50 (under the top bar) while stage 1, 2, 3 or 4 is
   selected, at y 404 (to the bottom edge less 6) while stage 5, 6, 7 or 8 is, so the selected marker and the marker next to the
   card (5 or 4) stay in view. Inside, top to bottom: a gold pill "Stage n", the name, a status pill on the right ("Cleared",
   "Open" or "Locked"); the theme line; four wrapped rows "Twist: ..." (or "No twist"), "They like to: ..." (the Rival style's how
   line, app.styles()), "You win: Break their gate, or have more HP at the m:ss time cap." (the time from app.rules().timeCap) on a capped system, and
   "You win: Break their gate." on an open one (app.rules().open === true: no time limit; Round four and Lighter wall),
   "Reward: Opens stage n + 1" (stage 8: "Reward: The Gauntlet is cleared"); then, centred at the bottom, the gold "Fight" button
   (160 x 48, menuKit.button) or, on a locked stage, a plate "Locked: clear stage n - 1 first" (no button). The rows shrink from 12.5 px down to
   11 px until they fit; every line is measured with the kit's estimate (TWC.slotsUI.wrap with no ctx), so layout, drawing,
   pointer and targets agree.

   POINTER ('down' only; nothing while TWC.capture is true): the Fight button starts the stage; any other touch on the card does
   nothing; a touch on a marker's box (60 x 60, the boss 68 x 68, clipped where the card covers it) selects that marker through
   the kit (a locked one too, to read its card). targets(s): 'fight' (when the selected stage is open) and 'stage1'..'stage8'
   for every marker box at least 44 tall outside the card. The runnable also carries layout(s) (the card, its rows as fitted, the
   Fight rect or null, the marker boxes) and kit (the kit object) for the check and the capture tool; read them, never write.

   ON ENTRY the selected stage is app.params.stage (1 to 8) when given, else the highest unlocked stage.

   THE SCREEN'S ENTRY (plan .plans/ltw-slots-menu-into-game.md, step 8): { title: 'Gauntlet', back: 'menu', corner, make }. The
   corner is the round blue Back button (id 'back', icon 'back', onTap app.back(), which goes to the menu) that the app has
   TWC.menuBattle.wrap draw and touch in the top left 44 x 44 square; it is the last of app.targets(). The map is entered with a
   fade (the app's default kind); the screen has no doors of its own, the match it starts has. The fallback screen, when the kit
   did not load, is a list with a Back that goes to 'menu'. The Fight button is TWC.menuKit.button (gold, centre: true, the same
   160 x 48 rect, the pulse and the press as before); without TWC.menuKit it is the old slotsUI button.

   A MATCH. Fight calls app.play({ kind: 'gauntlet', stage, rival, mods, title: 'Stage n', buttons, onEnd, onButton }). The app
   enters it through the doors (enter 'gate', the default), whose card reads "Stage n" instead of "Get ready!", and wraps the match
   in TWC.menuBattle, which draws the result card and hands its button taps to onButton:
     onEnd(result)    a win (result.won === true) saves progress: stage n joins cleared and unlocked becomes at least n + 1
                      (at most 8). A loss or a draw saves nothing. Never changes screens.
     buttons(result)  resolved on the end frame after onEnd: a win on stages 1 to 7 "Next stage" (next) and "Map" (map); a win
                      on stage 8 "Map" only; a loss or a draw "Try again" (retry) and "Map".
     onButton(id)     next: plays stage n + 1 at once, through the doors with its own title "Stage n + 1"; retry: plays stage n
                      again on a new seed (the app's seedNext) with enter 'again' (the doors shut and open, no card) and the same
                      title; map: a fade back to this screen with stage n selected (app.go('gauntlet', { stage: n })).
   THE STORE KEY gauntlet (owned here): { unlocked: 1..8, cleared: [stage numbers won, ascending] }. Read with repairs: cleared
   keeps whole numbers 1..8 once each, ascending; unlocked is at least the stages won in a row + 1 and at most 8.

   THE STAGES (STAGES below; every match is the round4 rules, a twist is a rules override for both sides through mods.R):
     1 First steps   Army only    no twist
     2 Glass gates   Buffs only   both gates start at 50 HP                 mods.R { gateHp: 50 }
     3 Full pockets  First card   energy starts at 8                        mods.R { energy: { start: 8 } }
     4 The Keeper    Best bot     no twist
     5 The long war  Planner      both gates start at 110 HP                mods.R { gateHp: 110 }
     6 Slow coin     Reactor      a point of energy takes 1.5 times as long mods.R { energy: { every: 2.25 } } (round4: 1.5)
     7 Sudden death  Mix          damage doubles from 0:30                  mods.R { late: { at: 30, mult: 2, every: 60, add: 1 } }
     8 Thin walls    Coin flip    at most two guards a side                 mods.R { post: { max: 2 } } (the boss)
   Each stage's twist line on the card says the normal value too, read from app.rules() (the round4 rules). */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  /* ------------------------------------------------------------------ the stage table */

  // twist: the plan's words. normal(R): the value the twist replaces, from the round4 rules (shown as "normally ...").
  // 2026-12-04 (plan .plans/ltw-slots-timeup-hp-only-gauntlet-swap.md): stages 4 and 8 swapped. Baz played all eight by hand: Thin walls took about ten tries and the rest, the Keeper included, fell at once, so Thin walls is the boss for now. Not measured.
  const STAGES = [
    { n: 1, name: 'First steps', theme: 'A quiet field to learn the ropes.', rival: 'armyOnly', twist: null, mods: null },
    { n: 2, name: 'Glass gates', theme: 'Thin gates. Every hit counts.', rival: 'buffsOnly',
      twist: 'Both gates start at 50 HP', normal: (R) => R.gateHp + ' HP', mods: { R: { gateHp: 50 } } },
    { n: 3, name: 'Full pockets', theme: 'Everyone starts rich. Spend it fast.', rival: 'firstCard',
      twist: 'Energy starts at 8', normal: (R) => String(R.energy.start), mods: { R: { energy: { start: 8 } } } },
    { n: 4, name: 'The Keeper', theme: 'The best bot bars the road.', rival: 'adaptive', twist: null, mods: null },
    { n: 5, name: 'The long war', theme: 'Thick gates. Dig in for a long fight.', rival: 'planner',
      twist: 'Both gates start at 110 HP', normal: (R) => R.gateHp + ' HP', mods: { R: { gateHp: 110 } } },
    { n: 6, name: 'Slow coin', theme: 'Energy trickles in. Make every card count.', rival: 'reactor',
      twist: 'One energy every 2.25 s', normal: (R) => R.energy.every + ' s', mods: { R: { energy: { every: 2.25 } } } },
    { n: 7, name: 'Sudden death', theme: 'The towers bite hard, and early.', rival: 'mix',
      twist: 'Damage doubles from 0:30', normal: () => 'no double damage', mods: { R: { late: { at: 30, mult: 2, every: 60, add: 1 } } } },
    { n: 8, name: 'Thin walls (boss)', theme: 'Few guards at home, so raids sting.', rival: 'coinFlip',
      twist: 'At most two guards a side', normal: (R) => String(R.post.max), mods: { R: { post: { max: 2 } } } },
  ];

  const W = 360, H = 640, LAST = 8;
  const CARD = { x: 8, w: 344, h: 230, topY: 50, bottomY: 404, pad: 14, radius: 16 };
  const FIGHT = { w: 160, h: 48, below: 12 };
  const ROW = { sizes: [12.5, 12, 11.5, 11], gap: 3, maxLines: 3 };
  const MARK_BOX = 60, BOSS_BOX = 68, MIN_H = 44;
  const EMBLEMS = ['boot', 'heart', 'bolt', 'shield', 'heart', 'coin', 'clock', 'sword'];

  /* ------------------------------------------------------------------ small helpers */

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function isFn(v) { return typeof v === 'function'; }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function clock(sec) {
    const s = Math.max(0, Math.round(num(sec, 0)));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function stageNo(v) {
    const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
    return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= LAST ? n : null;
  }
  function log(what, e) {
    try { if (g.console) g.console.error('[tower slots gauntlet] ' + what + ':', e); } catch (x) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ progress (store key gauntlet) */

  function progressOf(app) {
    const v = app.store.get('gauntlet') || {};
    const seen = {};
    const cleared = (Array.isArray(v.cleared) ? v.cleared : []).map(stageNo).filter((n) => n && !seen[n] && (seen[n] = true)).sort((a, b) => a - b);
    let run = 0;
    while (run < LAST && seen[run + 1]) run++;
    const unlocked = Math.round(clamp(Math.max(num(v.unlocked, 1), run + 1), 1, LAST));
    return { unlocked, cleared, run };
  }
  function saveWin(app, n) {
    const p = progressOf(app);
    const cleared = p.cleared.indexOf(n) >= 0 ? p.cleared : p.cleared.concat([n]).sort((a, b) => a - b);
    app.store.set('gauntlet', { unlocked: Math.max(p.unlocked, Math.min(LAST, n + 1)), cleared });
  }

  /* ------------------------------------------------------------------ the words */

  function twistLine(st, R) {
    if (!st.twist) return 'No twist';
    let was = '';
    try { was = R && isFn(st.normal) ? st.normal(R) : ''; } catch (e) { was = ''; }
    return 'Twist: ' + st.twist + (was ? ' (normally ' + was + ')' : '') + '.';
  }
  function howOf(app, id) {
    const st = (app.styles() || []).find((x) => x.id === id);
    return st && st.how ? st.how : 'Plays its own way.';
  }
  // an open system (R.open === true: Round four and Lighter wall) has no time limit, so its win line has no time cap
  function isOpen(R) { return !!R && R.open === true; }
  function rows(app, st, R) {
    const cap = R && num(R.timeCap, 0) > 0 ? R.timeCap : 120;
    return [
      twistLine(st, R),
      'They like to: ' + howOf(app, st.rival),
      isOpen(R) ? 'You win: Break their gate.' : 'You win: Break their gate, or have more HP at the ' + clock(cap) + ' time cap.',
      st.n < LAST ? 'Reward: Opens stage ' + (st.n + 1) : 'Reward: The Gauntlet is cleared',
    ];
  }

  /* ------------------------------------------------------------------ the result buttons */

  function resultButtons(n, result) {
    if (result && result.won === true) {
      return n < LAST ? [{ id: 'next', label: 'Next stage' }, { id: 'map', label: 'Map' }] : [{ id: 'map', label: 'Map' }];
    }
    return [{ id: 'retry', label: 'Try again' }, { id: 'map', label: 'Map' }];
  }

  /* ------------------------------------------------------------------ the screen */

  function make(app) {
    const U = TWC.slotsUI, K = TWC.gauntletKit;
    if (!K || !isFn(K.make)) {
      return U.listScreen({
        id: 'slots-gauntlet', title: 'Gauntlet', lines: ['The Gauntlet map did not load.'],
        buttons: [{ id: 'back', label: 'Back', colour: 'iron', size: 'small', onTap: () => app.go('menu') }],
      });
    }
    const R = app.rules() || null;
    const prog = progressOf(app);
    const open = (n) => n >= 1 && n <= prog.unlocked;
    const first = stageNo(app.params.stage) || prog.unlocked;
    const kitStages = STAGES.map((st) => ({
      n: st.n, name: st.name, theme: st.theme, twist: st.twist ? st.twist.toLowerCase() : 'no twist',
      theyLike: howOf(app, st.rival), youWin: isOpen(R) ? 'break their gate' : 'break their gate, or have more HP at the time cap',
      reward: st.n < LAST ? 'opens stage ' + (st.n + 1) : 'the Gauntlet is cleared',
    }));
    const kit = K.make({
      id: 'slots-gauntlet', title: 'The Gauntlet', stages: kitStages, variant: 0,
      cleared: Math.min(prog.run, LAST), current: prog.unlocked,
      emblem(ctx, th, n, x, y) {
        const name = EMBLEMS[n - 1] || 'star';
        TWC.draw.icon(ctx, th, name, x, y, n === 2 ? 4.8 : n === 5 ? 7.6 : 6.4);
      },
      overlay(ctx, th) {
        for (const mk of kit.markers) {
          if (open(mk.n)) continue;
          const r = mk.n === LAST ? 22 : 18, bx = mk.x + r * 0.78, by = mk.y + r * 0.62;
          TWC.path.begin(ctx); TWC.path.circle(ctx, bx, by, 8.5);
          TWC.paint(ctx, th, 'panel', { lw: 0.8 });
          TWC.draw.icon(ctx, th, 'lock', bx, by + 0.5, 5.2);
        }
      },
    });
    const map = kit.map;

    // One stage's rows, wrapped at the largest size that fits the room between the theme line and the button.
    const fitCache = {};
    function fitRows(n, room) {
      if (fitCache[n]) return fitCache[n];
      const list = rows(app, STAGES[n - 1], R), maxW = CARD.w - CARD.pad * 2;
      let out = null;
      for (const size of ROW.sizes) {
        const lineH = Math.round(size * 1.25);
        const wrapped = list.map((t) => U.wrap(null, null, t, maxW, { size, weight: 800 }).slice(0, ROW.maxLines));
        const h = wrapped.reduce((a, w) => a + w.length * lineH, 0) + ROW.gap * (wrapped.length - 1);
        out = { size, lineH, wrapped, h };
        if (h <= room) break;
      }
      fitCache[n] = out;
      return out;
    }

    function selectedOf(s) { return (s && kit.selected(s.map)) || first; }
    function layout(s) {
      const n = selectedOf(s), mk = kit.markers[n - 1];
      const card = { x: CARD.x, y: mk.y >= 360 ? CARD.topY : CARD.bottomY, w: CARD.w, h: CARD.h };
      const headY = card.y + 22, themeY = card.y + 46;
      const btn = { x: W / 2 - FIGHT.w / 2, y: card.y + card.h - FIGHT.below - FIGHT.h, w: FIGHT.w, h: FIGHT.h };
      const rowsTop = card.y + 60, room = btn.y - 8 - rowsTop;
      const fit = fitRows(n, room);
      const markers = [];
      for (const m of kit.markers) {
        const sz = m.n === LAST ? BOSS_BOX : MARK_BOX;
        let y0 = m.y - sz / 2, y1 = m.y + sz / 2;
        const x0 = Math.max(0, m.x - sz / 2), x1 = Math.min(W, m.x + sz / 2);
        if (y1 > card.y && y0 < card.y + card.h) {
          if (m.y < card.y) y1 = Math.min(y1, card.y); else if (m.y > card.y + card.h) y0 = Math.max(y0, card.y + card.h); else continue;
        }
        y0 = Math.max(0, y0); y1 = Math.min(H, y1);
        if (y1 - y0 >= MIN_H) markers.push({ n: m.n, id: 'stage' + m.n, label: 'Stage ' + m.n, x: m.x, y: m.y, rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } });
      }
      return { n, open: open(n), card, headY, themeY, rowsTop, fit, fight: open(n) ? btn : null, lockRect: open(n) ? null : btn, markers };
    }

    // enter: undefined for the doors (the default 'gate', its card reading "Stage n"), 'again' for a replay of the same stage
    function start(n, enter) {
      const st = STAGES[n - 1];
      if (!st) return;
      const opts = {
        kind: 'gauntlet', stage: n, rival: st.rival, title: 'Stage ' + n,
        buttons: (result) => resultButtons(n, result),
        onEnd(result) { if (result && result.won === true) saveWin(app, n); },
        onButton(id) {
          if (id === 'next' && n < LAST) start(n + 1);
          else if (id === 'retry') start(n, 'again');
          else app.go('gauntlet', { stage: n });
        },
      };
      if (enter) opts.enter = enter;
      if (st.mods) opts.mods = clone(st.mods);
      app.play(opts);
    }

    function drawCard(ctx, th, s, L) {
      const D = TWC.draw, st = STAGES[L.n - 1], c = L.card, left = c.x + CARD.pad, right = c.x + c.w - CARD.pad;
      U.panel(ctx, th, c, { radius: CARD.radius });
      // the head: "Stage n", the name, the status
      const pw = D.pill(ctx, th, left, L.headY, 'Stage ' + st.n, { size: 13, colourKey: 'gold', align: 'left' });
      const done = prog.cleared.indexOf(st.n) >= 0;
      const status = done ? 'Cleared' : L.open ? 'Open' : 'Locked';
      const sw = D.pill(ctx, th, right, L.headY, status, { size: 12, colourKey: done ? 'hp' : L.open ? 'you' : 'iron', align: 'right', icon: L.open ? undefined : 'lock' });
      const nameX = left + pw + 10, nameW = Math.max(40, right - sw - 10 - nameX);
      D.text(ctx, th, st.name, nameX, L.headY + 0.5, { size: 19, weight: 900, colourKey: 'ink', role: 'head', align: 'left', maxW: nameW, glow: false });
      // the theme line
      D.text(ctx, th, st.theme, c.x + c.w / 2, L.themeY, { size: 12.5, weight: 700, colourKey: 'ink', alpha: 0.7, maxW: c.w - CARD.pad * 2, glow: false });
      // the four rows
      const f = L.fit;
      let y = L.rowsTop;
      f.wrapped.forEach((lines, i) => {
        if (i) y += ROW.gap;
        lines.forEach((ln) => {
          D.text(ctx, th, ln, left, y + f.lineH / 2, { size: f.size, weight: 800, colourKey: 'ink', align: 'left', maxW: c.w - CARD.pad * 2, glow: false });
          y += f.lineH;
        });
      });
      // the Fight button, or the locked plate
      if (L.fight) {
        const pressed = s.press ? U.pressK(s.t, s.press.t0, 0.15) : 0;
        if (TWC.menuKit && isFn(TWC.menuKit.button)) {
          TWC.menuKit.button(ctx, th, L.fight, 'Fight', { colour: 'gold', centre: true, pulse: true, t: s.t, pressed });
        } else {
          U.button(ctx, th, { rect: L.fight, label: 'Fight', colour: 'you', size: 'mid', pulse: true, pressed }, s.t);
        }
      } else {
        const r = { x: c.x + 20, y: L.lockRect.y, w: c.w - 40, h: L.lockRect.h };
        TWC.shape.rrect(ctx, th, r.x, r.y, r.w, r.h, 12, 'panelDark', { stroke: 'ink', lw: 0.8 });
        const txt = 'Locked: clear stage ' + (st.n - 1) + ' first';
        const tw = U.measure(null, th, txt, { size: 15, weight: 900 });
        const x0 = r.x + r.w / 2 - (tw + 22) / 2;
        D.icon(ctx, th, 'lock', x0 + 8, r.y + r.h / 2, 7);
        D.text(ctx, th, txt, x0 + 22, r.y + r.h / 2 + 0.5, { size: 15, weight: 900, colourKey: 'ink', align: 'left', maxW: r.w - 44, glow: false });
      }
    }

    return {
      id: 'slots-gauntlet', title: 'Gauntlet', length: 0,
      create(seed) {
        const s = { t: 0, map: map.create(num(seed, 1)), press: null };
        kit.select(s.map, first, true);
        return s;
      },
      step(s, dt) {
        if (!s) return;
        dt = clamp(dt, 0, 0.25);
        s.t += dt;
        map.step(s.map, dt);
      },
      draw(ctx, s, th) {
        th = U.theme(th);
        const L = layout(s);
        ctx.save();
        map.draw(ctx, s.map, th);
        drawCard(ctx, th, s, L);
        ctx.restore();
      },
      onPointer(s, type, x, y) {
        if (!s || type !== 'down' || TWC.capture === true) return;
        x = num(x, -1); y = num(y, -1);
        const L = layout(s);
        if (L.fight && U.inRect(x, y, L.fight)) {
          s.press = { t0: s.t };
          try { start(L.n); } catch (e) { log('start', e); }
          return;
        }
        if (U.inRect(x, y, L.card)) return;
        const m = U.hit(L.markers, x, y);
        if (m) map.onPointer(s.map, 'down', m.x, m.y);
      },
      targets(s) {
        const L = layout(s), out = [];
        if (L.fight) out.push({ id: 'fight', label: 'Fight', rect: Object.assign({}, L.fight) });
        for (const m of L.markers) out.push({ id: m.id, label: m.label, rect: Object.assign({}, m.rect) });
        return out;
      },
      layout,
      kit,
    };
  }

  TWC.slotsGauntlet = { stages: STAGES, resultButtons };
  TWC.slotsScreens.gauntlet = {
    title: 'Gauntlet', back: 'menu',
    corner: (app) => ({ id: 'back', icon: 'back', onTap: () => app.back() }),
    make,
  };
})(globalThis);
