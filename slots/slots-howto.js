/* Tower slots inside the game: slots-howto.js, the "How to Play" screen (plan .plans/ltw-tower-slots-full-ui.md, step 5).
   Registers the screen id 'howto' in TWC.slotsScreens (see the header of slots-app.js). Loaded after slots-app.js and before
   slots-learn.js and slots-music.js.

   A classic script on the one global TWC. Nothing here runs at load: no DOM, no drawing, nothing mounted. Deterministic: no system
   random, no wall clock, no network. The one animation clock (s.t) advances in step, never in draw. Nothing acts in capture mode
   (TWC.capture true). The screen changes only from a pointer handler ('down' on Previous, Next or Done). It writes no store
   key and never reads the Rival's dock.

   THE SCREEN. Five pages, one panel each, in the menu's look (plan .plans/ltw-slots-menu-into-game.md, step 7; TWC.menuKit, menu-kit.js,
   read at call time): the menu's scene behind (menuKit.backdrop, on the screen's own clock s.t), a cream panel (menuKit.panel), the
   heading in the logo's gold lettering (menuKit.title, size 26, shrunk to the panel's inner width 264; its box is 1.28 times its
   size tall, 33.3, inside the 34 the heading row has, so nothing below it moves), a small drawing in a picture box at the top of the
   panel, then two to four short lines. At the bottom five page dots (the page you are on is the big gold one) and up to two buttons
   (menuKit.button with centre: true, rects 126 x 44): Previous on the left (id 'prev', grey; one page back; not drawn and not a
   target on page 1, so page 1 has Next alone) and Next on the right (id 'next', blue; page 5: "Done", green, leaves). Next keeps
   its place on the right on every page. There is no Back button: the round arrow top left is the way out (the app's default
   corner, the entry has no corner field), from any page, to the hub. Without TWC.menuKit the screen draws as before (the dimmed
   field, the game's panel, title and buttons).
   With the Learn hub registered ('learn', slots-learn.js; plan .plans/ltw-slots-guided-match-in-game.md, step 3; named "Learn"
   and opened from the title screen's Learn since plan .plans/ltw-slots-title-learn-cards.md) the slides are its "The basics":
   page 5's "Done" goes to 'learn' and the entry's back (app.back(), the round arrow) is 'learn'; without it (the title screen's
   Learn then opens the slides directly) both go to the menu. The hub is looked up at call time.
   The panel has the same height on every page so the buttons never move. The page to open comes from app.params.page (1 to 5,
   anything else means 1), so a capture tool can open a page directly with app.go('howto', { page: n }).

   WORDS AND NUMBERS. Every number on a page is read from the rules in force (app.rules(), the Round four rules object), never
   typed here. TWC.slotsHowto.pages(R) returns the five pages built from a rules object R: [{ heading, lines: [string] }].
   Two numbers are implicit in the rules and so appear as words: energy gains one point each time its interval passes (R.energy
   has start, every and cap), and the Guard card adds one guard.

   TARGETS. targets(s) -> [{ id: 'prev' | 'next', label, rect, dim: false }]: page 1 lists [next "Next"], pages 2 to 4 [prev
   "Previous", next "Next"], page 5 [prev "Previous", next "Done"]; the rects are 126 x 44, inside 360 x 640. The app adds the
   round arrow's target 'back' after them.

   THE DRAWINGS (each stays inside its 264 x 108 box, clipped to it; every one is built from the engine's own helpers):
     1 the goal      two gates (TWC.draw.gate) with a track between them tinted by the rules' zones, the line's knot pushed into
                     their zone, a push arrow from each side
     2 your cards    three cards (card face, TWC.slotsView.kit.cardIcon and kit.rim, a gold cost badge) over the energy row as
                     the dock draws it (bolt icon, number, TWC.draw.bar pips)
     3 lock, re-roll three small cards, the middle one locked (kit.padlock closed, a gold ring), the others with an open padlock,
                     and the dock's Re-roll button (TWC.draw.button) with its price
     4 guards        your gate, a row of guard shields (filled for the guards you start with, outlines for the posts still free),
                     the dashed raid line across the track, the knot past it, and an arrow from the guards to the line
     5 big, shield   a small Brute, an arrow and the big Brute in its purple flame (kit.flame, kit.cardIcon big) with the two
                     costs, and a gate under its shield dome (TWC.draw.gate with barrier) with the "+" amount
     5 the shield    (rules with no big versions, R.over null: Round four) the Gate shield's plate (kit.cardIcon gshield) and an
                     arrow onto a gate under its shield dome, with the "+" amount; no Brute

   PAGE 5 follows the rules: with big versions (R.over set) it is "Big cards and the shield"; without them (Round four, the
   game's rules since 2026-11-30, plan .plans/ltw-slots-run-1-sound-no-big-pack-page.md, step 8) it is "The Gate shield", with
   no big-card lines and the shield drawing above. Its last line follows R.capBy: 'hp' (time-up counts the gate's own HP only)
   says the shield does not count; any other value keeps "a shield still standing counts too".

   BOMBARD AND NO CLIMBING DAMAGE (2026-12-09, plan .plans/ltw-bombard-no-climbing-damage.md, step 6). R.late is null on Round four and
   Lighter wall: page 1's open win sentence then says there is no time limit and a match at the cap is decided on gate HP, with no word of
   damage doubling, and nothing reads a field of R.late (the rules' late rule, when a rules object has it, is described as before: "gate
   damage doubles at 1:00 and goes up again every minute", or the capped system's "Damage doubles late, from 1:00." line). Page 4
   ("Guards and raids", the Barricade's page) gains a last line when the rules have the card: "Bombard makes your towers hit their gate
   twice as hard for 6 s. Save it for a raid." (the card's name from the kit, "twice" or "n times" from R.cards.bombard.mult, the
   seconds from R.cards.bombard.time); rules without the card (Round three) have no such line. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const PAGE_COUNT = 5;

  // the panel's measures (logical units, 360 x 640)
  const PAD_TOP = 22, PAD_BOTTOM = 22, HEAD_H = 34, HEAD_SIZE = 20, HEAD_GAP = 6;
  // the heading in the menu kit's lettering: its box is 1.28 times its size tall (menu-kit.js TITLE: two outlines 0.23, cap 0.71,
  // descender 0.22, lip 0.12), so size 26 (33.3 tall) fits the 34 the old heading row had and the panel's contents keep their places
  const KIT_HEAD_SIZE = 26, KIT_TITLE_K = 1.28;
  const BOX_W = 264, BOX_H = 108, BOX_GAP = 12;
  const LINE_SIZE = 15, LINE_H = 20, PARA_GAP = 8;
  const DOTS_GAP = 10, DOTS_H = 10, DOTS_SPACE = 10, BTN_H = 44, BTN_W = 264;

  /* ------------------------------------------------------------------ small helpers */

  function isFn(v) { return typeof v === 'function'; }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function obj(v) { return v && typeof v === 'object' ? v : {}; }
  function UI() { return TWC.slotsUI; }
  function kit() { return TWC.slotsView && TWC.slotsView.kit ? TWC.slotsView.kit : null; }
  // The menu's kit (menu-kit.js), when it has what the slides draw with, else null (the old drawing is used)
  function menuKit() {
    const K = TWC.menuKit;
    return K && isFn(K.backdrop) && isFn(K.panel) && isFn(K.title) && isFn(K.button) ? K : null;
  }
  function copyRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }

  // a number as text: at most one decimal; '?' when the rules did not carry it (nothing is typed in as a stand-in)
  function fmt(n) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return '?';
    return String(Math.round(n * 10) / 10);
  }
  function clock(secs) {
    if (typeof secs !== 'number' || !Number.isFinite(secs)) return '?';
    const s = Math.max(0, Math.floor(secs + 1e-6));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function secs(n) { return fmt(n) + (n === 1 ? ' second' : ' seconds'); }
  function times(n) { return n === 2 ? 'twice' : fmt(n) + ' times'; }
  function cardName(id) {
    const K = kit();
    return K && isFn(K.cardName) ? K.cardName(id) : String(id);
  }
  function andList(list) {
    if (list.length <= 1) return list.join('');
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }

  /* ------------------------------------------------------------------ the words */

  // The win sentence on page 1. A capped system (no R.open) keeps its one sentence about the clock. An open system (R.open === true:
  // Round four and Lighter wall, since 2026-12-08) has no time limit in the game; its timeCap is a far safety stop, so the words say so,
  // say when damage steps up (R.late.at, R.late.mult, R.late.every, R.late.add) and name the stop (R.timeCap). All numbers are the rules'.
  // R.late can be null (Round four and Lighter wall since 2026-12-09: no climbing damage): then `late` here is null, nothing reads a
  // field of it and no sentence mentions damage doubling; a rules object that does have it (the Gauntlet's stage 7) is described as before.
  function winLine(R, late) {
    const gate = 'Break their gate (' + fmt(R.gateHp) + ' HP) to win';
    if (R.open !== true) return gate + ', or have more HP when the clock runs out at ' + clock(R.timeCap) + '.';
    if (!late) return gate + '. There is no time limit. A match that reaches ' + clock(R.timeCap) + ' is decided on gate HP.';
    const first = num(late.mult, 2) === 2 ? 'doubles' : 'becomes x' + fmt(late.mult);
    const climbs = num(late.every, 0) > 0 && num(late.add, 0) > 0;
    const every = num(late.every, 0) === 60 ? 'every minute' : 'every ' + secs(late.every);
    return gate + '. There is no time limit: gate damage ' + first + ' at ' + clock(late.at) +
      (climbs ? ' and goes up again ' + every : '') + '. A match that reaches ' + clock(R.timeCap) + ' is decided on gate HP.';
  }

  // The five pages from a rules object R (the Round four rules): [{ heading, lines: [string] }].
  function pages(R) {
    R = obj(R);
    const C = obj(R.cards), E = obj(R.energy), P = obj(R.post), S = obj(R.slots), late = R.late && typeof R.late === 'object' ? R.late : null;
    const O = R.over && typeof R.over === 'object' ? R.over : null;
    const bar = obj(C.barricade), gs = obj(C.gshield), bomb = obj(C.bombard);

    const goal = [
      'Two gates, one lane, and a line that both armies push.',
      'Push the line into their zone and your tower fires on their gate.',
      winLine(R, late),
    ];
    // an open system's win sentence already says when damage steps up, so the separate line is for capped rules that have the rule
    if (R.open !== true && late) goal.push((num(late.mult, 2) === 2 ? 'Damage doubles' : 'Damage is x' + fmt(late.mult)) + ' late, from ' + clock(late.at) + '.');

    const cards = [
      'You hold ' + fmt(S.n) + ' cards, and each one has a cost in energy.',
      'You start with ' + fmt(E.start) + ' energy and get 1 more every ' + fmt(E.every) + ' seconds, up to ' + fmt(E.cap) + '.',
      'Tap a card to play it.',
      // slots.lockDeal 'empty' (the game's round5): free cards come only when no slot holds a card; otherwise when every unlocked slot is empty
      S.lockDeal === 'empty' ? 'When all your cards are gone, new cards come in for free.' : 'When every card you have not locked is gone, new cards come in for free.',
    ];

    const reroll = num(S.flat, 0) > 0
      ? 'Re-roll costs ' + fmt(S.flat) + ' energy, however many cards you hold.'
      : 'Re-roll costs ' + fmt(S.each) + ' energy for each card you hold.';
    // 'empty': the lock is no free partial Re-roll, so the page says new cards come only by a Re-roll while a card is locked
    const lock = S.lockDeal === 'empty' ? [
      'Tap a card\'s padlock to keep it. You can lock one card at a time.',
      reroll,
      'Re-roll swaps every card you have not locked and fills your empty slots.',
      'While a card is locked, new cards come only by a Re-roll.',
      'Tap the padlock again to let the card go.',
    ] : [
      'Tap a card\'s padlock to keep it. You can lock one card at a time, and it is free.',
      reroll,
      'Re-roll swaps every card you have not locked.',
      'Tap the padlock again to let the card go.',
    ];

    const guards = [
      'Guards stand at your gate. You start with ' + fmt(P.start) + ' and can have up to ' + fmt(P.max) + '; ' + cardName('garrison') + ' adds one.',
      'When the line crosses your raid line, they all rush out. Each one pushes ' + fmt(P.push) +
        (num(P.dps, 0) > 0 ? ' and hits for ' + fmt(P.dps) + ' a second.' : '.') + (P.half ? ' They stop at the middle.' : ''),
      bar.shove
        ? cardName('barricade') + ' puts a wall at the edge of your zone for ' + secs(bar.time) + '. It shoves a raid back out, and the line cannot pass it.'
        : bar.raid
        ? cardName('barricade') + ' only works while you are being raided. It holds the line for ' + secs(bar.time) + ', so lock it for the next raid.'
        : cardName('barricade') + ' holds the line for ' + secs(bar.time) + '.',
    ];
    // Bombard (since 2026-12-09, plan .plans/ltw-bombard-no-climbing-damage.md): only when the rules have the card
    if (C.bombard && typeof C.bombard === 'object') {
      guards.push(cardName('bombard') + ' makes your towers hit their gate ' + (num(bomb.mult, 2) === 2 ? 'twice' : fmt(bomb.mult) + ' times') +
        ' as hard for ' + fmt(bomb.time) + ' s. Save it for a raid.');
    }

    // with no big versions (Round four) the page is about the Gate shield alone
    const big = [];
    if (O) {
      big.push('A card you can pay for ' + times(num(O.mult, 2)) + ' over plays its big version, and costs ' + times(num(O.mult, 2)) + ' as much.');
      big.push('Cards with a big version: ' + andList(Object.keys(obj(O.cards)).map(cardName)) + '.');
    }
    big.push(cardName('gshield') + ' adds ' + fmt(gs.hp) + ' over your gate. It takes fire first.');
    big.push(R.capBy === 'hp' ? "If time runs out, only the gate's own HP counts, not the shield." : 'If time runs out, a shield still standing counts too.');

    return [
      { heading: 'The goal', lines: goal },
      { heading: 'Your cards', lines: cards },
      { heading: 'Lock and Re-roll', lines: lock },
      { heading: 'Guards and raids', lines: guards },
      { heading: O ? 'Big cards and the shield' : 'The Gate shield', lines: big },
    ];
  }

  /* ------------------------------------------------------------------ the drawings (local box coordinates: 0..264 by 0..108) */

  // a flat arrow from x0 to x1 at height y, 16 tall at the head
  function arrow(ctx, th, x0, x1, y, key) {
    const d = x1 >= x0 ? 1 : -1, hx = x1 - d * 8;
    TWC.shape.poly(ctx, th, [x0, y - 3, hx, y - 3, hx, y - 8, x1, y, hx, y + 8, hx, y + 3, x0, y + 3], key, { lw: 0.8 });
  }
  // the lane track between two gates: tinted by the rules' zones, x0 to x0 + w, h tall
  function track(ctx, th, R, x0, y, w, h) {
    const z = Array.isArray(R.zones) ? R.zones : [], lane = num(R.lane, 0);
    const zl = lane > 0 ? clamp(num(z[0], 0) / lane, 0, 1) : 0, zr = lane > 0 ? clamp(num(z[1], 0) / lane, 0, 1) : 1;
    TWC.shape.rrect(ctx, th, x0, y, w, h, h / 2, 'panelDark', { lw: 1 });
    ctx.save();
    TWC.path.begin(ctx); TWC.path.rrect(ctx, x0, y, w, h, h / 2); ctx.clip();
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'you'), 0.5); ctx.fillRect(x0, y, w * zl, h);
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'foe'), 0.5); ctx.fillRect(x0 + w * zr, y, w * (1 - zr), h);
    ctx.restore();
    TWC.shape.rrect(ctx, th, x0, y, w, h, h / 2, 'panelDark', { lw: 1, noFill: true });
    return { x: (lane2) => x0 + w * clamp(lane2 / (lane > 0 ? lane : 1), 0, 1), zl: x0 + w * zl, zr: x0 + w * zr };
  }
  function knot(ctx, th, x, y) { TWC.shape.circle(ctx, th, x, y, 7, 'gold', { lw: 1 }); }
  // a card face with its picture, cost badge (optional) and rarity rim
  function face(ctx, th, K, id, r, t, cost, named) {
    TWC.shape.rrect(ctx, th, r.x, r.y, r.w, r.h, 8, 'panel', { lw: 1 });
    K.cardIcon(ctx, id, r.x + r.w / 2, r.y + r.h * (named ? 0.42 : 0.5), Math.min(r.w, r.h) * (named ? 0.5 : 0.62), th, 'you');
    if (named) TWC.draw.text(ctx, th, K.cardName(id), r.x + r.w / 2, r.y + r.h - 9, { size: 11, weight: 900, colourKey: 'ink', maxW: r.w - 6, glow: false });
    K.rim(ctx, r, K.rarity(id), t, th, 8);
    if (cost !== null) {
      TWC.shape.circle(ctx, th, r.x + 8, r.y + 8, 9, 'gold', { lw: 1 });
      TWC.draw.text(ctx, th, fmt(cost), r.x + 8, r.y + 8.5, { size: 12, weight: 900, colourKey: 'white', outline: true, maxW: 14, glow: false });
    }
  }
  function costOf(R, id) { const c = obj(obj(R.cards)[id]).cost; return typeof c === 'number' ? c : null; }

  const DRAW = [
    // 1 the goal: your gate, a track with the zones and the line pushed into their zone, their gate
    function goal(ctx, th, R, t) {
      const gw = num(R.gateHp, 0), o = { w: 80, h: 28, phase: t };
      TWC.draw.gate(ctx, th, 46, 56, 'you', gw, gw, o);
      TWC.draw.gate(ctx, th, 218, 56, 'foe', gw, gw, o);
      const tr = track(ctx, th, R, 86, 48, 92, 16);
      const kx = tr.x(70) + Math.sin(t * 2) * 3;
      arrow(ctx, th, 94 + Math.sin(t * 5) * 2, 126 + Math.sin(t * 5) * 2, 30, 'you');
      arrow(ctx, th, 170 - Math.sin(t * 5) * 2, 138 - Math.sin(t * 5) * 2, 30, 'foe');
      knot(ctx, th, kx, 56);
      TWC.draw.text(ctx, th, 'Yours', (86 + tr.zl) / 2, 82, { size: 11, weight: 900, colourKey: 'ink', maxW: 40, glow: false });
      TWC.draw.text(ctx, th, 'Theirs', (tr.zr + 178) / 2, 82, { size: 11, weight: 900, colourKey: 'ink', maxW: 40, glow: false });
    },
    // 2 your cards: three cards with their costs over the energy row as the dock draws it
    function cards(ctx, th, R, t, K) {
      const ids = ['brute', 'chargers', 'spark'];
      ids.forEach((id, i) => face(ctx, th, K, id, { x: 25 + i * 76, y: 4, w: 62, h: 70 }, t, costOf(R, id), true));
      const E = obj(R.energy), n = Math.max(1, Math.min(16, Math.round(num(E.cap, 1)))), x0 = 56, span = 192, gap = 2, pw = (span - gap * (n - 1)) / n;
      TWC.draw.icon(ctx, th, 'bolt', 18, 92, 8);
      TWC.draw.text(ctx, th, fmt(E.start), 30, 92.5, { size: 16, weight: 900, colourKey: 'ink', align: 'left', maxW: 20, glow: false });
      for (let i = 0; i < n; i++) TWC.draw.bar(ctx, th, x0 + i * (pw + gap), 85, pw, 14, clamp(num(E.start, 0) - i, 0, 1), 'spark');
    },
    // 3 lock and re-roll: the middle card locked, the others free, and the Re-roll button with its price
    function lock(ctx, th, R, t, K) {
      const ids = ['brute', 'giant', 'chargers'];
      ids.forEach((id, i) => {
        const r = { x: 8 + i * 56, y: 34, w: 48, h: 62 }, locked = i === 1;
        if (locked) TWC.shape.rrect(ctx, th, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 11, 'gold', { lw: 1 });
        face(ctx, th, K, id, r, t, null, false);
        K.padlock(ctx, r.x + r.w / 2, 18, 20, locked, th);
      });
      const S = obj(R.slots), price = num(S.flat, 0) > 0 ? S.flat : S.each;
      TWC.draw.button(ctx, th, 176, 42, 84, 44, 'Re-roll ' + fmt(price), { colourKey: 'you', size: 14, pressed: 0, dim: 0, pulse: 0 });
    },
    // 4 guards and raids: your gate, its guard shields, the raid line, the knot past it, the guards rushing out
    function guards(ctx, th, R, t) {
      const P = obj(R.post), gw = num(R.gateHp, 0);
      TWC.draw.gate(ctx, th, 44, 40, 'you', gw, gw, { w: 80, h: 28, phase: t });
      const tr = track(ctx, th, R, 84, 32, 166, 16);
      const kx = tr.x(32) + Math.sin(t * 2) * 2;
      // the raid line: dashed, across the track at the edge of your zone
      TWC.path.begin(ctx);
      for (let y = 22; y < 56; y += 7) TWC.path.seg(ctx, tr.zl, y, tr.zl, y + 4);
      ctx.strokeStyle = TWC.col(th, 'ink'); ctx.lineWidth = 2; ctx.stroke();
      TWC.draw.text(ctx, th, 'raid line', tr.zl, 68, { size: 11, weight: 900, colourKey: 'ink', maxW: 60, glow: false });
      // their push toward your gate, from the far end
      arrow(ctx, th, 248 + Math.sin(t * 5) * 2, 196 + Math.sin(t * 5) * 2, 14, 'foe');
      knot(ctx, th, kx, 40);
      // the posts: filled shields for the guards you start with, plain outlines for the free posts
      const max = Math.max(1, Math.min(6, Math.round(num(P.max, 1)))), start = Math.round(num(P.start, 0));
      for (let i = 0; i < max; i++) {
        const cx = 44 + (i - (max - 1) / 2) * 22, k = 0.75;
        const pts = [-13, -2, 13, -2, 13, 8, 0, 19, -13, 8].map((v, j) => (j % 2 ? 86 + v * k : cx + v * k));
        TWC.shape.poly(ctx, th, pts, i < start ? 'you' : 'panelDark', { lw: 0.8 });
      }
      ctx.save();
      ctx.translate(96, 82); ctx.rotate(-0.65);
      arrow(ctx, th, 0 + Math.sin(t * 5) * 2, 56 + Math.sin(t * 5) * 2, 0, 'you');
      ctx.restore();
    },
    // 5 big cards and the shield: small Brute to its big version in the purple flame, and a gate under its shield dome; with
    // no big versions, the Gate shield's plate onto a gate under its dome instead
    function big(ctx, th, R, t, K) {
      const O = R.over && typeof R.over === 'object' ? R.over : null, mult = O ? num(O.mult, 1) : 1, c = costOf(R, 'brute');
      if (!O) {
        const gw0 = num(R.gateHp, 0), gs0 = obj(obj(R.cards).gshield), bob = Math.sin(t * 3) * 2;
        K.cardIcon(ctx, 'gshield', 66, 48 + bob, 44, th, 'you');
        TWC.draw.text(ctx, th, cardName('gshield'), 66, 94, { size: 11, weight: 900, colourKey: 'ink', maxW: 80, glow: false });
        arrow(ctx, th, 98, 126 + Math.sin(t * 5) * 2, 52, 'gold');
        TWC.draw.gate(ctx, th, 186, 58, 'you', gw0, gw0, { w: 88, h: 30, phase: t, barrier: 1 });
        TWC.draw.pill(ctx, th, 186, 96, '+' + fmt(gs0.hp), { size: 11, colourKey: K.SHIELD_KEY });
        return;
      }
      K.cardIcon(ctx, 'brute', 28, 56, 28, th, 'you');
      arrow(ctx, th, 52, 74 + Math.sin(t * 5) * 2, 56, 'gold');
      K.flame(ctx, 106, 58, 24, t, th, 1, 0);
      K.cardIcon(ctx, 'brute', 106, 56, 40, th, 'you', true);
      if (c !== null) {
        TWC.draw.pill(ctx, th, 28, 96, fmt(c), { size: 11, colourKey: 'gold' });
        TWC.draw.pill(ctx, th, 106, 96, fmt(c * mult), { size: 11, colourKey: 'gold' });
      }
      const gw = num(R.gateHp, 0), gs = obj(obj(R.cards).gshield);
      TWC.draw.gate(ctx, th, 200, 60, 'you', gw, gw, { w: 80, h: 28, phase: t, barrier: 1 });
      TWC.draw.pill(ctx, th, 200, 96, '+' + fmt(gs.hp), { size: 11, colourKey: K.SHIELD_KEY });
    },
  ];

  /* ------------------------------------------------------------------ the screen */

  // the panel's height: the same on every page (the tallest body decides)
  function bodyOf(lines) {
    const U = UI();
    let h = 0, n = 0;
    const out = lines.map((text) => {
      const rows = U.wrap(null, null, text, BOX_W, { size: LINE_SIZE, weight: 800 });
      const e = { rows, h: rows.length * LINE_H };
      h += e.h + (n ? PARA_GAP : 0);
      n += 1;
      return e;
    });
    return { rows: out, h };
  }
  function metricsOf(list) {
    const bodies = list.map((p) => bodyOf(p.lines));
    const tallest = bodies.reduce((a, b) => Math.max(a, b.h), 0);
    const h = PAD_TOP + HEAD_H + HEAD_GAP + BOX_H + BOX_GAP + tallest + DOTS_GAP + DOTS_H + DOTS_SPACE + BTN_H + PAD_BOTTOM;
    return { bodies, tallest, h };
  }

  // The Learn hub ('learn', slots-learn.js) when it is registered, else null: the slides lead back to it, else to the menu.
  // Asked at call time (slots-learn.js loads after this file).
  function hub() {
    const e = TWC.slotsScreens && TWC.slotsScreens.learn;
    return e && typeof e === 'object' && isFn(e.make) ? 'learn' : null;
  }
  function wayOut() { return hub() || 'menu'; }

  function make(app) {
    function layout(s) {
      const U = UI(), M = s.ui.metrics, page = s.ui.page, body = M.bodies[page - 1];
      const P = { x: U.PANEL.x, y: Math.max(16, Math.round((U.H - M.h) / 2)), w: U.PANEL.w, h: Math.min(U.H - 32, M.h) };
      const ix = P.x + (P.w - BOX_W) / 2;
      const headY = P.y + PAD_TOP + HEAD_H / 2;
      const box = { x: ix, y: P.y + PAD_TOP + HEAD_H + HEAD_GAP, w: BOX_W, h: BOX_H };
      let y = box.y + BOX_H + BOX_GAP;
      const lines = body.rows.map((e, i) => { const l = { rows: e.rows, y }; y += e.h + (i < body.rows.length - 1 ? PARA_GAP : 0); return l; });
      const btnY = P.y + P.h - PAD_BOTTOM - BTN_H;
      const col = U.column({ x: U.CX, y: btnY, items: [{ size: 'small', w: BTN_W, h: BTN_H, half: true }, { size: 'small', w: BTN_W, h: BTN_H, half: true }] });
      const first = page === 1, last = page === PAGE_COUNT;
      const buttons = [];
      if (!first) buttons.push({ id: 'prev', label: 'Previous', colour: 'iron', rect: col.rects[0] });
      buttons.push({ id: 'next', label: last ? 'Done' : 'Next', colour: last ? 'hp' : 'you', rect: col.rects[1] });
      const dots = [];
      for (let i = 0; i < PAGE_COUNT; i++) dots.push({ x: U.CX + (i - (PAGE_COUNT - 1) / 2) * 18, y: btnY - DOTS_SPACE - DOTS_H / 2, on: i === page - 1 });
      return { panel: P, headY, box, lines, buttons, dots, heading: s.ui.pages[page - 1].heading };
    }

    return {
      id: 'slots-howto', title: 'How to Play', length: 0,
      create(seed) {
        const U = UI(), sd = Math.max(1, Math.round(num(seed, 1)));
        const list = pages(app.rules());
        const want = Math.round(Number(app.params && app.params.page));
        const s = { t: 0, seed: sd, field: U.field(sd), ui: {}, press: null };
        s.ui.R = app.rules() || {};
        s.ui.pages = list;
        s.ui.metrics = metricsOf(list);
        s.ui.page = Number.isFinite(want) ? clamp(want, 1, PAGE_COUNT) : 1;
        return s;
      },
      step(s, dt) {
        if (!s) return;
        dt = clamp(dt, 0, 0.25);
        s.t += dt;
        UI().stepField(s.field, dt);
      },
      draw(ctx, s, th) {
        const U = UI(), K = kit(), MK = menuKit();
        th = U.theme(th);
        const L = layout(s);
        ctx.save();
        if (MK) {
          // the menu's look: its scene behind (on this screen's own clock), its cream panel, the heading in the logo's gold lettering
          // shrunk to the panel's inner width; the heading's box is centred on the old heading row
          MK.backdrop(ctx, th, s.t);
          MK.panel(ctx, th, L.panel);
          MK.title(ctx, th, L.heading, U.CX, L.headY - (KIT_HEAD_SIZE * KIT_TITLE_K) / 2, { size: KIT_HEAD_SIZE, maxW: BOX_W, colour: 'gold' });
        } else {
          U.drawField(ctx, th, s.field);
          U.panel(ctx, th, L.panel);
          U.title(ctx, th, L.heading, L.headY, { size: HEAD_SIZE, maxW: BOX_W });
        }
        // the picture box: the field's green, the drawing clipped to it
        TWC.shape.rrect(ctx, th, L.box.x, L.box.y, L.box.w, L.box.h, 12, 'bg', { lw: 1 });
        if (K && s.ui.R) {
          ctx.save();
          TWC.path.begin(ctx); TWC.path.rrect(ctx, L.box.x, L.box.y, L.box.w, L.box.h, 12); ctx.clip();
          ctx.translate(L.box.x, L.box.y);
          DRAW[s.ui.page - 1](ctx, th, s.ui.R, s.t, K);
          ctx.restore();
        }
        for (const l of L.lines) {
          l.rows.forEach((row, i) => {
            TWC.draw.text(ctx, th, row, U.CX, l.y + LINE_H * (i + 0.5), { size: LINE_SIZE, weight: 800, colourKey: 'ink', maxW: BOX_W, glow: false });
          });
        }
        for (const d of L.dots) TWC.shape.circle(ctx, th, d.x, d.y, d.on ? 5 : 3.5, d.on ? 'gold' : 'panelDark', { lw: 1 });
        for (const b of L.buttons) {
          const pr = s.press && s.press.id === b.id ? U.pressK(s.t, s.press.t0, 0.15) : 0;
          if (MK) MK.button(ctx, th, b.rect, b.label, { colour: b.colour, centre: true, pressed: pr, t: s.t });
          else U.button(ctx, th, { rect: b.rect, label: b.label, colour: b.colour, size: 'small', pressed: pr }, s.t);
        }
        ctx.restore();
      },
      onPointer(s, type, x, y) {
        if (!s || type !== 'down' || TWC.capture === true) return;
        const b = UI().hit(layout(s).buttons, num(x, -1), num(y, -1));
        if (!b) return;
        s.press = { id: b.id, t0: s.t };
        if (b.id === 'prev') {
          if (s.ui.page > 1) s.ui.page -= 1;
        } else if (s.ui.page < PAGE_COUNT) s.ui.page += 1;
        else app.go(wayOut());
      },
      targets(s) {
        return layout(s).buttons.map((b) => ({ id: b.id, label: b.label, rect: copyRect(b.rect), dim: false }));
      },
      layout,
    };
  }

  TWC.slotsScreens.howto = { title: 'How to Play', back: () => wayOut(), make };
  TWC.slotsHowto = { pages };
})(globalThis);
