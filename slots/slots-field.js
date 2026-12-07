/* Tower Wars concept sheet 8: slots-field.js, the battle field's scenery (TWC.slotsField). Plan .plans/ltw-slots-sheet-8-base-ui.md,
   step 5, "The contract". A classic script on the one global TWC, loaded after menu-art.js. Loading it defines TWC.slotsField and does
   nothing else: no DOM, no canvas, no timer, no storage, no random source, no clock. half() reads nothing but its arguments and
   TWC.menuArt (looked up when it is called, never kept).

   What it is for: the battle screen's grass is bare, the main menu's lawn has pine trees, rocks and grass tufts. This puts the same
   pieces (drawn by TWC.menuArt.prop) on the battle field, in the gutters beside the lane, so the battle belongs with the menu. The
   battle view calls half() once for each half of the ground, inside that half's clip, after the ground, zones and wash are drawn.
   Only the Toybox looks get scenery: the look's id 'toy' and 'rival' (the red Toybox the Rival wears). Any other look draws nothing.

   ===== TWC.slotsField =====
   on          true. The page sets it false for "today". It is the battle view's switch, read before it calls half(): half() itself
               does not read it and draws when called. TWC.slotsField as a whole is not frozen, because the page sets on.
   PROPS       frozen list of { kind, x, y, size } over the 360 x 500 field (y is the piece's base, where it stands): kind 'pine'
               (size its height, 10 to 46), 'rock' (size its radius, 5 to 9) or 'tuft' (size a scale, 0.7 to 1). Pines, rocks and tufts
               stand down both gutters (the left one x 0 to 78, the right one x 272 to 360), taller pines toward the outer edges and
               toward the bottom, smaller ones toward the top and in from the edge; two small far pines stand along the top edge behind
               the Rival's gate (bases y 24 to 29), as many as the clock, the pause button and the "Damage x2" pill leave room for.
               The list is sorted by y, so a half draws back to front.
   SETS        frozen { toy: PROPS, rival: PROPS }.
   KEEP_OUT    frozen list of { x, y, w, h, what, src } rects no piece's box may touch (a box is everything the drawing covers: trunk,
               canopy, shadow, outline). They are restated here from sheet 7's slots-view.js, each with the line it comes from (as read
               on 2026-12-04; the numbers are copies, the file is not loaded): the lane with the flag's column and the pin bolts, both
               gate rects, the Barricade's timer ring, every guard post (both sides), both rows of buff badges, the two alert tags, the
               clock pill, the "Damage x2" pill, the pause square and the dock. No pine stands within 30 units outside a gate rect's
               sides (rocks and tufts may).
   half(ctx, look, o)   draws, with TWC.menuArt.prop(ctx, th, kind, x, y, size, t), every piece of SETS[look.id] whose base y lies in
               o.clip's y range (the clip's y up to, not including, y + h; so two halves that meet never both draw a piece and never
               both skip it). o { clip: { x, y, w, h }, top: true for the Rival's half (not read here: the scenery is the same on
               both halves), t: seconds, lane: optional { x0, x1 } }. With o.lane (the board plan,
               .plans/ltw-build-number-and-board-sheet.md, Contract F: sheet 7's view passes it only on a board that is not today's),
               a piece whose x lies from lane.x0 - 12 to lane.x1 + 12 is not drawn; without it, half() draws what it always drew.
               th is look.th when that is a theme object, else TWC.themes.toy. Returns how many pieces it
               drew; a look with no set, a missing clip or no TWC.menuArt.prop draws nothing and returns 0. The caller clips. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const hasOwn = Object.prototype.hasOwnProperty;

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function p(kind, x, y, size) { return Object.freeze({ kind, x, y, size }); }

  /* ------------------------------------------------------------------ the placements (x, base y, size), sorted by y */
  const PROPS = Object.freeze([
    p('pine', 69, 24, 12), p('pine', 58, 29, 20),                    // the far row, left of the clock, right of the pause button
    p('rock', 52, 74, 6), p('pine', 343, 90, 34), p('rock', 340, 104, 6), p('tuft', 38, 66, 0.8), p('tuft', 352, 112, 0.8),
    p('pine', 22, 130, 36), p('pine', 336, 150, 40), p('tuft', 62, 160, 0.9),
    p('rock', 14, 176, 8), p('pine', 62, 205, 30), p('tuft', 290, 215, 0.9), p('pine', 24, 222, 42), p('rock', 296, 232, 8),
    p('tuft', 36, 250, 1), p('pine', 338, 255, 42), p('tuft', 284, 260, 0.9), p('rock', 56, 262, 9), p('tuft', 14, 270, 0.9),
    p('pine', 300, 288, 32), p('tuft', 330, 300, 1), p('pine', 21, 310, 44), p('rock', 284, 318, 9), p('tuft', 320, 330, 0.8),
    p('pine', 60, 336, 32), p('tuft', 50, 366, 0.9), p('pine', 22, 400, 44), p('pine', 343, 420, 36), p('tuft', 40, 446, 0.8),
    p('rock', 50, 456, 6), p('tuft', 64, 482, 0.9), p('pine', 24, 484, 46), p('rock', 300, 484, 6), p('tuft', 322, 486, 0.8),
    p('pine', 343, 490, 36),
  ].sort((a, b) => a.y - b.y || a.x - b.x));
  const SETS = Object.freeze({ toy: PROPS, rival: PROPS });

  /* ------------------------------------------------------------------ where nothing may stand
     Every rect is { x, y, w, h, what, src }; src names the slots-view.js line (2026-12-04) the numbers come from. */
  function k(x, y, w, h, what, src) { return Object.freeze({ x, y, w, h, what, src }); }
  const KEEP = [
    // the lane, the flag's column and the pin bolts, the field's whole height: LANE_X0 112 and LANE_X1 248 (line 725); the flag post
    // stands at LANE_X0 - 16 = 96 with its flag reaching to 82 (lines 2428 to 2430); the pin's bolts are at 113 and 247 (PIN_BOLT, line
    // 747), up to 11 round with their outline; the tower base is at x 180 (CX, line 725; towerBase, line 1058)
    k(78, 0, 184, 500, 'lane, flag column, pin bolts, towers', 'slots-view.js 725, 747, 1058, 2428'),
    // the Barricade's timer ring: BAR_RING x 258, r 9 (line 786), a ring 2.5 out from it and a 5 wide stroke (lines 2792 to 2795): x 244 to 272;
    // it stands at the wall's height, anywhere along the lane (not in the plan's list, added)
    k(244, 0, 28, 500, 'Barricade timer ring', 'slots-view.js 786, 2790'),
    // both gate rects: GATE_RECT (line 732)
    k(100, 418, 160, 70, 'your gate', 'slots-view.js 732'),
    k(100, 34, 160, 70, 'the Rival\'s gate', 'slots-view.js 732'),
    // the guard posts, four a side: POST_X 84, 276, 58, 302 and POST_FEET 420 (yours) and 132 (the Rival's) (lines 775 and 776); each is a
    // dashed ellipse 14 out and 5 up from feet + 1 (line 2701) with the shield outline 19 above the feet (line 2692) and a guard 30 tall
    // (line 774): x +/- 16, from 38 above the feet to 8 below
    k(84 - 16, 420 - 38, 32, 46, 'your post 1', 'slots-view.js 775, 776, 2701'),
    k(276 - 16, 420 - 38, 32, 46, 'your post 2', 'slots-view.js 775, 776, 2701'),
    k(58 - 16, 420 - 38, 32, 46, 'your post 3', 'slots-view.js 775, 776, 2701'),
    k(302 - 16, 420 - 38, 32, 46, 'your post 4', 'slots-view.js 775, 776, 2701'),
    k(84 - 16, 132 - 38, 32, 46, 'the Rival\'s post 1', 'slots-view.js 775, 776, 2701'),
    k(276 - 16, 132 - 38, 32, 46, 'the Rival\'s post 2', 'slots-view.js 775, 776, 2701'),
    k(58 - 16, 132 - 38, 32, 46, 'the Rival\'s post 3', 'slots-view.js 775, 776, 2701'),
    k(302 - 16, 132 - 38, 32, 46, 'the Rival\'s post 4', 'slots-view.js 775, 776, 2701'),
    // the buff badges, two to a row: BUFF_ICON (280, 442) and (280, 66), the next 27 right (line 792), BUFF_R 11 (line 793), a ring 2.5 out
    // and its pop of up to 1.3 times (lines 2941 to 2948): 20 round the centres, and the seconds under it (to 25 below, line 2950)
    k(280 - 20, 442 - 20, 27 + 40, 48, 'your buff badges', 'slots-view.js 792, 793, 2940'),
    k(280 - 20, 66 - 20, 27 + 40, 48, 'the Rival\'s buff badges', 'slots-view.js 792, 793, 2940'),
    // the two alert tags: 92 x 36 centred on GUTTER_R 304 + TAG2_DX 4 = 308 (lines 746, 2353, 2356, 2365), at LABEL_Y.them 180 and
    // LABEL_Y.you 360 (line 730)
    k(308 - 46, 180 - 18, 92, 36, 'alert tag, top', 'slots-view.js 730, 746, 2353, 2365'),
    k(308 - 46, 360 - 18, 92, 36, 'alert tag, bottom', 'slots-view.js 730, 746, 2356, 2365'),
    // the clock pill: CLOCK (line 740)
    k(140, 5, 80, 26, 'clock pill', 'slots-view.js 740, 2995'),
    // the "Damage x2" pill: LATE_TAG centre (304, 18) (line 741), 90 x 26 allowed (line 2996)
    k(304 - 45, 18 - 13, 90, 26, 'Damage x2 pill', 'slots-view.js 741, 2996'),
    // the pause square: 4, 4, 44, 44 (the plan; the pause button is the page's)
    k(4, 4, 44, 44, 'pause button', 'plan: PAUSE 4, 4, 44, 44'),
    // the dock: from y 496 (DOCK y 500, line 723, and its shadow band 5 above it, line 3749; the field is 500 tall)
    k(0, 496, 360, 144, 'dock', 'slots-view.js 723, 3749'),
  ];
  const KEEP_OUT = Object.freeze(KEEP);

  /* ------------------------------------------------------------------ drawing */
  function isTheme(th) { return !!th && typeof th === 'object' && !!th.c; }
  const LANE_PAD = 12;   // o.lane: a piece whose x lies from x0 - LANE_PAD to x1 + LANE_PAD is not drawn

  function half(ctx, look, o) {
    const A = TWC.menuArt;
    if (!ctx || !look || typeof look !== 'object' || !o || typeof o !== 'object' || !o.clip || typeof o.clip !== 'object') return 0;
    if (!A || typeof A.prop !== 'function') return 0;
    const id = look.id;
    if (typeof id !== 'string' || !hasOwn.call(SETS, id)) return 0;
    const y0 = num(o.clip.y, NaN), h = num(o.clip.h, NaN);
    if (!(y0 === y0) || !(h === h)) return 0;
    const y1 = y0 + h, t = num(o.t, 0);
    const th = isTheme(look.th) ? look.th : (TWC.themes && TWC.themes.toy) || null;
    const set = SETS[id];
    // the board plan: a wider lane keeps its pieces off it (LANE_PAD px either side)
    const L = o.lane && typeof o.lane === 'object' ? o.lane : null;
    const lx0 = L ? num(L.x0, NaN) - LANE_PAD : NaN, lx1 = L ? num(L.x1, NaN) + LANE_PAD : NaN;
    let drawn = 0;
    for (let i = 0; i < set.length; i++) {
      const q = set[i];
      if (q.x >= lx0 && q.x <= lx1) continue;
      if (q.y >= y0 && q.y < y1 && A.prop(ctx, th, q.kind, q.x, q.y, q.size, t) === true) drawn++;
    }
    return drawn;
  }

  TWC.slotsField = { on: true, PROPS, SETS, KEEP_OUT, half };
})(globalThis);
