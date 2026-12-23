/* Tower slots (concept sheet 7): slots-aliens-works.js, the Aliens pack's works. Plan .plans/ltw-slots-aliens-pack.md, step 5.
   A classic script, loaded by packs.html after slots-aliens-riders.js. It registers, through TWC.aliensPack.define, the drawers of
   gate_whole, gate_75, gate_50, gate_25, gate_broken (the landed saucer, whole to wreck), tower_idle, tower_fire_1, tower_fire_2
   (the ray cannon, seen from behind), dart (the plasma bolt) and flag (the Rally flag), drawn with TWC.aliensPack.kit to contracts
   C and D (kinds 6, 7, 8 and 10). The drawer contract and the kit are documented in slots-aliens.js's header. Checked by
   tools/check-aliens.mjs. Loading it only registers drawers; it draws nothing until a drawer is called. No random numbers: every
   crack, dent, gap, piece and stone comes from the fixed tables below, so the five gate states stay one family.

   WORKING NOTES (sheet pixels, cell-local; cx is the cell's middle, b is c.feet)
   GATE (768 x 256, b 204, cx 384). The game's wall is x 170 to 598, y 90 to 204. Round 2 (the round 1 critic: "stretched to about
     3.5 : 1 with a small dome and a thin dashed light line", the wreck "a saucer split in two halves") made it compact and tall,
     about 2.3 : 1 (x 162 to 606, y 10 to 208), as near the reference's 2 : 1 as the footprint allows. Drawn in the hull's own
     space, its origin the hull's centre (cx, b - 72 = 132):
     - hull (drawn here, not kit.hull: the reference's hull is taller above its rim than below): rx 216 (x 168 to 600), the top
       half ry 50 (y 82), the bottom half ry 34 (y 166); a light rim band at the widest line (local y -6 to 8), the underside
       dark, a shine upper left. On the upper hull a row of chunky blocks at local y -20: four lime windows 44 x 24 (x -/+50,
       -/+140) and three purple panels 36 x 22 between them (x 0, -/+95). The hull and its windows are drawn inside a clip so the
       chipped rim (left tip) and the dent (right top) are real bites, their broken edges stroked in ink (cut()).
     - the belly lamp: kit.light 84 x 22 at local y 34 (straddling the hull's bottom), halo 0.6.
     - dome: kit.dome lit, rx 106, ry 76, its base at local y -40 (y 92), its top at y 16.
     - legs: three thick struts (24 wide) behind the hull: two splayed from (-/+120, 16) to (-/+176, 52) with pads 68 x 16 on the
       feet line, and a middle one (26 wide, darker) under the belly lamp. Each strut ends 20 px above the feet line so its
       round ink cap stays under its pad.
     Damage (GATE[stage]): under 75% a crack down the hull through the right panel, window 2 dark, the left rim tip chipped; under
     50% that, plus the dome's upper right broken out with ink cracks running from the break (kit.dome smashed 'part'), the right
     top of the rim dented (window 3 dark under it) and three stones at the base. Every state is damage at rest, nothing glowing
     or flying off (2026-12-21: a lime lightning crack with dashes and a spark here read as one frame of an animation); under
     25% the dome smashed open all the way across, a dark jagged gap
     through the left panel, three windows dark, the left leg buckled and the middle one gone, so the saucer lists (turned -0.05
     about the right foot), loose panels, the fallen middle leg and stones at the base. Stage 4 is HEAP: one low rubble heap (a
     dark mound, x 162 to 610, top y about 70), jagged hull chunks and a purple panel sticking out of it (two chunks keep a lime
     window), a plate spike, the smashed dome lying tilted on top, a bent leg sticking out at the right, loose panels and stones.
   TOWER (256, b 219, cx 128), the ray cannon seen from behind and from well above, left and right alike, firing up the sheet.
     Round 3 (the round 2 critic: "an upright stacked tower with a speaker-like ring on its front ... no visible barrel") rebuilt
     it as the reference's three parts, the camera raised so the barrel lies along the sheet:
     - the base: ONE wide low dish, kit.hull rx 96, ry 26 (x 32 to 224, y 167 to 219, its lowest point on the feet line), its
       light band with four chunky lime window blocks (16 and 22 x 12 at y 194), a light deck ellipse on its top (y 178).
     - a short neck (36 wide, y 146 to 182) from the deck up under the barrel.
     - the barrel: ONE long fat tube running up the sheet, 56 wide at its near end (y 140, a plain rounded back end, no rings
       on it) and 48 at its far end (y 34), so about 2 : 1, with a light strip and a dark strip along its length; ONE thick
       breech ring (72 x 18) near its back end; the far end open to the viewer, a metal rim ellipse (64 x 26) holding the big
       lime muzzle disc (kit.glow r 24, squash 0.42, core 0.62, pale centre, halo 0.5).
     - recoil (c.recoil): the barrel kicks back toward the viewer and shows shorter, the far end down 22 x recoil, the near
       end and the ring 8 x recoil. Firing 1: a bright lime eight-point flash (radius 20, centre y 32) on the muzzle; firing 2:
       two short lime motion lines above it (y 16 to 23), no flash.
   DART (256): the tip is kit.GAME.dart.tip (128, 62); drawDart puts that point on the shot and turns the cell so its up is the
     direction of flight. Since 2026-12-21 (the squids: a ball with three thin legs read as one more squid) it is one lime
     shape like a comet flying straight up: a round head (r 38, centre y 100, so its top is on the tip) and ONE solid tail that
     starts as wide as the head and narrows to a single point (y 228), its edge torn in two steps on each side, outlined with
     the head as one (kit.union, lw 0.7). Inside, with no outline, two flames, each a round end up and curving in to one point:
     a pale one (radius 0.68 r on the head's centre, point at y 200) and a white-hot one in it (radius 0.34 r, 4 px higher,
     point at y 166). Round 2 (the round 1 critic: "the hard-edged, off-centre white disc in the head looks like an eye"): no
     round white dot and no pale ring round one. No halo, no separate streaks, nothing thin that waves.
   FLAG (256, feet 248), in the D'Orks' banner's place and size: a dark metal pole (path x 122 to 134, y 66 to 246, outline 4, so
     its ink ends on the feet line), a lime ball (r 9) on a metal collar on top, a C.you pennant (path x 137 to 233, y 63 to 134,
     outline 6, so ink to x 236) flying right with a notched free end, a darker hem along its foot, a light fold, a lime eye (kit.eye
     r 15, fill lime) painted on it at (180, 99), two metal rings holding it to the pole. Unchanged since round 1.
   Rounds 1 to 3 were drawn without launching anything; the reach comes from tools/check-aliens.mjs --report.
   Things to try if a critic finds a gap: the dome (DOME), the windows (WINDOWS, PANELS), more damage per stage (GATE), the heap
     (HEAP), the cannon's dish (DISH) and barrel (BARREL), the bolt's head and flames (HEAD), tail (TAIL) and flame curve (flame).
*/
(function (g) {
  'use strict';
  const TWC = g.TWC;
  const P = TWC && TWC.aliensPack;
  if (!P || typeof P.define !== 'function' || !P.kit) return;
  const K = P.kit;
  const LINE = typeof P.LINE === 'number' ? P.LINE : 12;
  const PI = Math.PI;

  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ------------------------------------------------------------------ small pieces drawn here (the kit has no stone or panel) */
  // Stone shapes: a radius factor for each of eight corners, picked by index, so stones differ without random numbers.
  const STONE = [
    [1.0, 0.86, 1.05, 0.92, 1.0, 0.88, 1.06, 0.9],
    [0.94, 1.05, 0.86, 1.0, 0.92, 1.08, 0.88, 1.0],
    [1.06, 0.92, 0.98, 0.84, 1.04, 0.94, 0.9, 1.02],
    [0.9, 1.0, 1.06, 0.9, 0.86, 1.0, 1.04, 0.94],
  ];
  const STONE_FILL = ['metalDark', 'plateDark', 'metal', 'plateDark'];
  function stone(ctx, x, y, r, k) {
    const i = Math.abs(k | 0) % STONE.length, f = STONE[i];
    const pts = [];
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4 + 0.2;
      pts.push([x + Math.cos(a) * r * 1.15 * f[j], y + Math.sin(a) * r * 1.15 * f[j] * 0.9]);
    }
    K.blob(ctx, pts, STONE_FILL[i], { lw: clamp(r / 28, 0.35, 0.8) });
    K.ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.3, r * 0.16, 'metalLight', { rot: -0.4, noStroke: true, alpha: 0.7 });
  }
  // A loose hull panel lying at the base: a small plate turned by a, with a seam.
  function panel(ctx, x, y, w, h, a, fill) {
    K.at(ctx, x, y, a, 1, () => {
      K.rrect(ctx, -w / 2, -h / 2, w, h, 3, fill, { lw: 0.4 });
      K.line(ctx, [[-w / 2 + 5, -h * 0.1], [w / 2 - 5, -h * 0.1]], 'metalLight', 2.5, { alpha: 0.8 });
    });
  }
  // A saucer leg: a thick strut from top to foot (more points bend it), w wide, and a round pad on the ground under the foot.
  function leg(ctx, pts, pad, fill, w) {
    K.thick(ctx, pts, fill || 'metal', num(w, 24), { lw: 0.7 });
    K.ellipse(ctx, pad[0], pad[1], pad[2], pad[3], 'metal', { lw: 0.7 });
    K.line(ctx, [[pad[0] - pad[2] * 0.55, pad[1] - pad[3] * 0.15], [pad[0] + pad[2] * 0.15, pad[1] - pad[3] * 0.4]], 'metalLight', 3.5);
  }
  // Something broken: fn draws inside the clip keep (a polygon), then each broken edge (a polyline along keep's border) is
  // stroked in ink, clipped to the body's own outline (body adds the body's path), so the bite shows one outline's width of ink.
  function cut(ctx, keep, edges, body, lw, fn) {
    ctx.save();
    try {
      ctx.beginPath(); K.path.poly(ctx, keep); ctx.clip();
      fn();
      if (edges.length) {
        ctx.save();
        try {
          ctx.beginPath(); body(ctx); ctx.clip();
          for (const e of edges) K.line(ctx, e, 'ink', LINE * 2 * lw);
        } finally { ctx.restore(); }
      }
    } finally { ctx.restore(); }
  }

  /* ------------------------------------------------------------------ the landed saucer */
  // Everything here is in the hull's space: origin the hull's centre (cx, b + HULL.dy). The feet line is local y -HULL.dy (72).
  const HULL = { dy: -72, rx: 216, top: 50, bot: 34, band: [-6, 8] };
  const WINDOWS = { y: -20, w: 44, h: 24, xs: [-140, -50, 50, 140] };
  const PANELS = { w: 36, h: 22, xs: [-95, 0, 95] };
  const DOME = { y: -40, rx: 106, ry: 76 };
  const LAMP = { y: 34, w: 84, h: 22 };
  const LEGS = { top: [120, 16], foot: [176, 52], pad: [186, 64, 34, 8], mid: [[0, 30], [0, 52]], midPad: [0, 64, 30, 8] };
  // The bites out of the hull: the chipped left rim tip and the dented right top (keep's border, and the edge stroked in ink).
  const CHIP = [[-240, 24], [-206, 16], [-194, 6], [-206, -2], [-196, -10], [-206, -22], [-240, -28]];
  const CHIP_EDGE = [[-206, 16], [-194, 6], [-206, -2], [-196, -10], [-206, -22]];
  const DENT = [[112, -80], [112, -42.8], [138, -31], [164, -25], [188, -19], [200, -18.9], [200, -80]];
  const DENT_EDGE = [[112, -42.8], [138, -31], [164, -25], [188, -19], [200, -18.9]];
  // The crack down the hull (through the right panel), the dark gap that splits it (through the left panel).
  const CRACK = [[92, -44], [104, -30], [88, -14], [104, 2], [90, 16], [98, 29]];
  const CRACK_BRANCH = [[104, -30], [120, -36]];
  const GAP = [[-108, -60], [-84, -60], [-92, -34], [-80, -14], [-94, 4], [-84, 22], [-96, 40], [-114, 40], [-102, 20], [-112, 2],
    [-98, -16], [-108, -36]];
  const GAP_EDGE = [[-84, -56], [-92, -34], [-80, -14], [-94, 4], [-84, 22]];
  // Per stage 0 to 3 (stage 4 is heap()): the windows drawn dark, what is broken, and which of DEBRIS.stones lie at the base.
  const GATE = [
    { dark: [], crack: false, chip: false, dent: false, dome: {}, gap: false, list: 0, lamp: 0.6, stones: [] },
    { dark: [2], crack: true, chip: true, dent: false, dome: {}, gap: false, list: 0, lamp: 0.6, stones: [] },
    { dark: [2, 3], crack: true, chip: true, dent: true, dome: { smashed: 'part' }, gap: false, list: 0, lamp: 0.6, stones: [1, 3, 4] },
    { dark: [0, 2, 3], crack: true, chip: true, dent: true, dome: { smashed: true }, gap: true, list: -0.05, lamp: 0,
      stones: [0, 1, 2, 3, 4, 5] },
  ];
  // The debris at the base (stage 3; stage 2 has some of the stones), from (cx, b): loose panels [dx, dy, w, h, angle, fill], stones [dx, dy, r, shape], the fallen middle leg.
  const DEBRIS = {
    panels: [[-110, -7, 34, 12, 0.35, 'skinDark'], [96, -7, 30, 11, -0.4, 'metal'], [150, -9, 26, 10, 0.9, 'skinDark']],
    stones: [[-214, -5, 9, 0], [-60, -5, 10, 1], [40, -4, 8, 2], [124, -4, 9, 3], [226, -5, 8, 1], [-20, -4, 7, 3]],
    leg: [[-36, -18], [4, -24]],
  };
  // The hull's outline: the top half ry HULL.top, the bottom half ry HULL.bot.
  function hullBody(c) {
    const H = HULL;
    c.moveTo(-H.rx, 0);
    c.ellipse(0, 0, H.rx, H.top, 0, PI, 2 * PI);
    c.ellipse(0, 0, H.rx, H.bot, 0, 0, PI);
    c.closePath();
  }
  // The hull with its rim band, dark underside, shine, and the row of windows and panels (dark: the windows drawn dark).
  function hull(ctx, dark) {
    const H = HULL, B = H.band;
    K.shape(ctx, 'metal', hullBody, { noStroke: true });
    ctx.save();
    try {
      ctx.beginPath(); hullBody(ctx); ctx.clip();
      K.rrect(ctx, -H.rx - 4, B[1], 2 * H.rx + 8, H.bot + 4, 0, 'metalDark', { noStroke: true });
      K.rrect(ctx, -H.rx - 4, B[0], 2 * H.rx + 8, B[1] - B[0], 0, 'metalLight', { noStroke: true });
      K.ellipse(ctx, -H.rx * 0.42, -H.top * 0.68, 58, 7, 'metalLight', { noStroke: true, rot: -0.12 });
      K.line(ctx, [[-H.rx - 4, B[0]], [H.rx + 4, B[0]]], 'ink', 6);
      K.line(ctx, [[-H.rx - 4, B[1]], [H.rx + 4, B[1]]], 'ink', 6);
    } finally { ctx.restore(); }
    K.shape(ctx, null, hullBody, { lw: 1 });
    for (const x of PANELS.xs) {
      K.rrect(ctx, x - PANELS.w / 2, WINDOWS.y - PANELS.h / 2, PANELS.w, PANELS.h, 5, 'skinDark', { lw: 0.5 });
      K.line(ctx, [[x - PANELS.w / 2 + 7, WINDOWS.y - 4], [x + PANELS.w / 2 - 7, WINDOWS.y - 4]], 'skin', 3);
    }
    WINDOWS.xs.forEach((x, i) => K.light(ctx, x, WINDOWS.y, WINDOWS.w, WINDOWS.h, { lit: dark.indexOf(i) < 0 }));
  }
  // The saucer body in the hull's space (legs behind, hull, damage, belly lamp, dome). D: a GATE entry.
  function saucer(ctx, D, legsToo) {
    const L = LEGS;
    if (legsToo) {
      leg(ctx, [[-L.top[0], L.top[1]], [-L.foot[0], L.foot[1]]], [-L.pad[0], L.pad[1], L.pad[2], L.pad[3]]);
      leg(ctx, L.mid, L.midPad, 'metalDark', 26);
    }
    leg(ctx, [L.top, L.foot], L.pad);
    const keep = [[-240, -80]].concat(D.dent ? DENT : [], [[240, -80], [240, 80], [-240, 80]], D.chip ? CHIP : []);
    const edges = [];
    if (D.chip) edges.push(CHIP_EDGE);
    if (D.dent) edges.push(DENT_EDGE);
    cut(ctx, keep, edges, hullBody, 1, () => hull(ctx, D.dark));
    if (D.dent) {
      K.line(ctx, [[132, -24], [160, -18], [184, -13]], 'metalDark', 5);
      K.line(ctx, [[150, -22], [158, -12]], 'ink', 3);
    }
    if (D.crack) {
      K.line(ctx, CRACK, 'ink', 8);
      K.line(ctx, CRACK_BRANCH, 'ink', 5);
    }
    if (D.gap) {
      ctx.save();
      try {
        ctx.beginPath(); hullBody(ctx); ctx.clip();
        K.poly(ctx, GAP, 'ink', { noStroke: true });
        K.line(ctx, GAP_EDGE, 'metalLight', 3);
      } finally { ctx.restore(); }
    }
    K.light(ctx, 0, LAMP.y, LAMP.w, LAMP.h, { halo: D.lamp });
    K.dome(ctx, 0, DOME.y, DOME.rx, DOME.ry, Object.assign({ lit: true }, D.dome));
  }
  // Stage 4: the saucer destroyed, one low rubble heap. Shards: [points, fill, band line or null, window [x, y, angle, lit] or null].
  const HEAP = {
    back: [[-180, -12, 14, 0], [-90, -14, 16, 1], [70, -14, 15, 2], [170, -12, 14, 3]],
    leg: { pts: [[150, -20], [196, -36], [212, -70]], pad: [216, -78, 26, 8, -1.15] },
    mound: [[-222, 0], [-206, -46], [-150, -74], [-70, -100], [10, -108], [90, -94], [160, -70], [212, -40], [226, 0]],
    shards: [
      [[[-200, -20], [-186, -66], [-118, -90], [-98, -62], [-120, -36]], 'metal', [[-188, -48], [-112, -72]], [-150, -64, -0.32, true]],
      [[[-96, -46], [-72, -118], [-44, -108], [-58, -50]], 'skinDark', null, null],
      [[[24, -56], [58, -116], [100, -108], [124, -66], [90, -40]], 'metal', [[44, -78], [112, -88]], [80, -96, 0.2, false]],
      [[[112, -28], [146, -84], [192, -64], [204, -22]], 'metal', [[132, -56], [196, -44]], [164, -64, 0.25, true]],
      [[[-26, -84], [-4, -134], [16, -86]], 'plateDark', null, null],
    ],
    dome: { x: -8, y: -96, rx: 54, ry: 40, a: -0.22 },
    panels: [[-160, -14, 36, 12, -0.5, 'skinDark'], [-30, -12, 40, 13, 0.25, 'metal'], [96, -14, 34, 12, -0.3, 'skinDark'],
      [196, -12, 30, 11, 0.6, 'metalLight']],
    front: [[-238, -6, 10, 1], [-130, -5, 11, 2], [-70, -6, 9, 3], [20, -6, 12, 0], [140, -5, 10, 1], [236, -6, 10, 2], [-200, -4, 8, 3],
      [70, -4, 8, 2]],
  };
  function heap(ctx, cx, b) {
    const at = (p) => [cx + p[0], b + p[1]];
    for (const [dx, dy, r, k] of HEAP.back) stone(ctx, cx + dx, b + dy, r, k);
    // a bent leg sticking out at the back right, its pad in the air
    K.thick(ctx, HEAP.leg.pts.map(at), 'metal', 22, { lw: 0.7 });
    const pd = HEAP.leg.pad;
    K.ellipse(ctx, cx + pd[0], b + pd[1], pd[2], pd[3], 'metal', { lw: 0.7, rot: pd[4] });
    // the mound
    K.blob(ctx, HEAP.mound.map(at), 'metalDark', { lw: 1 });
    // hull chunks and panels sticking out of it
    for (const [pts, fill, band, win] of HEAP.shards) {
      K.poly(ctx, pts.map(at), fill, { lw: 0.6 });
      if (band) K.line(ctx, band.map(at), 'metalLight', 9);
      if (win) K.light(ctx, cx + win[0], b + win[1], 26, 16, { angle: win[2], lit: win[3] });
    }
    const Dm = HEAP.dome;
    K.dome(ctx, cx + Dm.x, b + Dm.y, Dm.rx, Dm.ry, { smashed: true, angle: Dm.a });
    for (const [dx, dy, w, h, a, f] of HEAP.panels) panel(ctx, cx + dx, b + dy, w, h, a, f);
    for (const [dx, dy, r, k] of HEAP.front) stone(ctx, cx + dx, b + dy, r, k);
  }
  function gate(ctx, c) {
    const st = clamp(Math.round(num(c.stage, 0)), 0, 4);
    const cx = num(c.w, 768) / 2, b = num(c.feet, K.GAME.gate.feet);
    if (st === 4) { heap(ctx, cx, b); return; }
    const D = GATE[st];
    const hx = cx, hy = b + HULL.dy;
    const stones = () => { for (const i of D.stones) { const [dx, dy, r, k] = DEBRIS.stones[i]; stone(ctx, cx + dx, b + dy, r, k); } };
    if (!D.list) {
      K.at(ctx, hx, hy, 0, 1, () => saucer(ctx, D, true));
      stones();
      return;
    }
    // listing: the left leg buckled and the middle one gone, so the saucer turns about its right foot
    const px = cx + LEGS.pad[0], py = b - 4, a = D.list;
    const rot = (x, y) => {
      const dx = x - px, dy = y - py;
      return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)];
    };
    const top = rot(hx - LEGS.top[0], hy + LEGS.top[1]);
    leg(ctx, [top, [cx - 160, b - 34], [cx - 150, b - 24], [cx - 176, b - 20]], [cx - 182, b - 8, 34, 8]);
    K.at(ctx, px, py, a, 1, () => K.at(ctx, hx - px, hy - py, 0, 1, () => saucer(ctx, D, false)));
    K.thick(ctx, DEBRIS.leg.map((p) => [cx + p[0], b + p[1]]), 'metalDark', 18, { lw: 0.6 });
    for (const [dx, dy, w, h, an, f] of DEBRIS.panels) panel(ctx, cx + dx, b + dy, w, h, an, f);
    stones();
  }

  /* ------------------------------------------------------------------ the ray cannon, seen from behind */
  // From the feet line b. One wide low dish, a short neck, one long barrel up the sheet (its parts kick down by recoil).
  const DISH = { y: -26, rx: 96, ry: 26, deck: [-41, 56, 9], windows: [[-64, 16], [-22, 22], [22, 22], [64, 16]], winY: -25, winH: 12 };
  const NECK = { x: -18, y: -73, w: 36, h: 36, r: 8 };
  const BARREL = {
    near: [-79, 28], far: [-185, 24], cap: 12, kickNear: 8, kickFar: 22,
    ring: [-105, 36, 18], rim: [32, 13], muzzle: [24, 0.42],
  };
  function cannon(ctx, c, mode) {
    const cx = num(c.w, 256) / 2, b = num(c.feet, K.GAME.tower.feet);
    const rec = num(c.recoil, mode === 'fire1' ? 1 : mode === 'fire2' ? 0.5 : 0);
    // the dish: a wide low saucer, its lowest point on the feet line, lime window blocks on its band, a light deck on top
    const D = DISH;
    K.hull(ctx, cx, b + D.y, D.rx, D.ry, { lights: 0 });
    for (const [dx, w] of D.windows) K.light(ctx, cx + dx, b + D.winY, w, D.winH, { halo: 0.4 });
    K.ellipse(ctx, cx, b + D.deck[0], D.deck[1], D.deck[2], 'metalLight', { lw: 0.6 });
    // the short neck
    const N = NECK;
    K.rrect(ctx, cx + N.x, b + N.y, N.w, N.h, N.r, 'metal', { lw: 0.7 });
    K.line(ctx, [[cx + N.x + 8, b + N.y + 6], [cx + N.x + 8, b + N.y + N.h - 8]], 'metalLight', 4);
    // motion lines of the barrel coming back (firing 2)
    if (mode === 'fire2') {
      K.thick(ctx, [[cx - 14, 16], [cx - 14, 23]], 'lime', 6, { lw: 0.25 });
      K.thick(ctx, [[cx + 14, 16], [cx + 14, 23]], 'lime', 6, { lw: 0.25 });
    }
    // the barrel: one long fat tube up the sheet, its back end rounded toward the viewer
    const B = BARREL, yN = b + B.near[0] + B.kickNear * rec, yF = b + B.far[0] + B.kickFar * rec, wN = B.near[1], wF = B.far[1];
    K.shape(ctx, 'metal', (q) => {
      q.moveTo(cx - wN, yN); q.lineTo(cx - wF, yF); q.lineTo(cx + wF, yF); q.lineTo(cx + wN, yN);
      q.ellipse(cx, yN, wN, B.cap, 0, 0, PI); q.closePath();
    }, { lw: 0.8 });
    K.line(ctx, [[cx - wN + 11, yN + 2], [cx - wF + 10, yF + 6]], 'metalLight', 8);
    K.line(ctx, [[cx + wN - 10, yN + 2], [cx + wF - 9, yF + 6]], 'metalDark', 8);
    // one thick breech ring near the back end
    const Rg = B.ring, yR = b + Rg[0] + B.kickNear * rec;
    K.rrect(ctx, cx - Rg[1], yR, 2 * Rg[1], Rg[2], 7, 'metal', { lw: 0.7 });
    K.line(ctx, [[cx - Rg[1] + 8, yR + 5], [cx + Rg[1] - 8, yR + 5]], 'metalLight', 4);
    K.line(ctx, [[cx - Rg[1] + 6, yR + Rg[2] - 5], [cx + Rg[1] - 6, yR + Rg[2] - 5]], 'metalDark', 4);
    // the far end, open to the viewer: a metal rim holding the big lime muzzle disc
    K.ellipse(ctx, cx, yF, B.rim[0], B.rim[1], 'metal', { lw: 0.8 });
    K.glow(ctx, cx, yF, B.muzzle[0], { squash: B.muzzle[1], core: 0.62, halo: mode === 'fire1' ? 1 : mode === 'fire2' ? 0.6 : 0.5, lw: 0.5 });
    // the flash on the muzzle (firing 1)
    if (mode === 'fire1') {
      const star = [];
      for (let i = 0; i < 16; i++) {
        const an = -PI / 2 + (i * PI) / 8, r = i % 2 ? 9 : 20;
        star.push([cx + Math.cos(an) * r * 1.3, 32 + Math.sin(an) * r]);
      }
      K.poly(ctx, star, 'lime', { lw: 0.35 });
      K.glow(ctx, cx, 32, 10, { core: 0.6, ink: false, fill: 'limeLight', coreFill: 'eye' });
    }
  }

  /* ------------------------------------------------------------------ the plasma bolt */
  // A comet: a round head with its top on the tip, and one solid tail under it, drawn with the head as one shape.
  const HEAD = { r: 38, pale: 0.68, hot: 0.34 };
  // The tail's left edge and point, [dx from the tip's x, dy from the head's centre]; the right edge is its mirror.
  // Two torn steps a side. The first corner (dx null) is 0.96 of the head's radius out.
  const TAIL = [[null, 4], [-33, 40], [-22, 34], [-22, 78], [-11, 70], [0, 128]];
  // A flame's path: the top half of a circle of radius w on x, y, then from each side a curve bending in to one point at y1.
  function flame(q, x, y, w, y1) {
    const a = y + (y1 - y) * 0.26, b = y + (y1 - y) * 0.55;
    q.moveTo(x - w, y);
    q.arc(x, y, w, PI, 2 * PI);
    q.bezierCurveTo(x + w, a, x, b, x, y1);
    q.bezierCurveTo(x, b, x - w, a, x - w, y);
    q.closePath();
  }
  function dart(ctx) {
    const T = K.GAME.dart.tip, x = num(T.x, 128), y = num(T.y, 62), r = HEAD.r, cy = y + r;
    // a left edge ending on the middle line, and its mirror back up the right side
    const both = (left) => left.map(([dx, dy]) => [x + dx, cy + dy])
      .concat(left.slice(0, -1).reverse().map(([dx, dy]) => [x - dx, cy + dy]));
    const tail = both(TAIL.map(([dx, dy]) => [dx === null ? -0.96 * r : dx, dy]));
    K.union(ctx, 'lime', [(q) => K.path.circle(q, x, cy, r), (q) => K.path.poly(q, tail)], { lw: 0.7 });
    // inside, no outline: the pale flame, then the white-hot one in it
    K.shape(ctx, 'limeLight', (q) => flame(q, x, cy, r * HEAD.pale, cy + 100), { noStroke: true });
    K.shape(ctx, 'eye', (q) => flame(q, x, cy - 4, r * HEAD.hot, cy + 66), { noStroke: true });
  }

  /* ------------------------------------------------------------------ the Rally flag */
  // Every y is written for a feet line of 248 and moved by (c.feet - 248).
  function flag(ctx, c) {
    const dy = num(c && c.feet, 248) - 248;
    const Q = (pts) => pts.map((p) => [p[0], p[1] + dy]);
    // the pole: thin dark metal, a light edge; its path ends 2 px above the feet line, its outline's half width is 2
    K.rrect(ctx, 122, 66 + dy, 12, 180, 5, 'metalDark', { lw: 0.33 });
    K.line(ctx, Q([[125.5, 80], [125.5, 236]]), 'metal', 2.5);
    // the pennant in C.you, flying right, its free end notched
    K.poly(ctx, Q([[137, 68], [160, 63], [186, 69], [210, 64], [233, 70], [214, 100], [233, 132], [208, 127], [184, 133], [160, 127],
      [137, 134]]), 'you', { lw: 0.5 });
    K.line(ctx, Q([[141, 125], [160, 119], [184, 125], [206, 120]]), 'youDark', 7);
    K.line(ctx, Q([[146, 78], [168, 74], [190, 79], [206, 75]]), 'youLight', 4);
    // a lime eye painted on it
    K.eye(ctx, 180, 99 + dy, 15, { fill: 'lime' });
    // two metal rings holding it to the pole
    K.rrect(ctx, 119, 72 + dy, 18, 7, 3, 'metal', { lw: 0.3 });
    K.rrect(ctx, 119, 124 + dy, 18, 7, 3, 'metal', { lw: 0.3 });
    // the lime ball on a collar on top
    K.rrect(ctx, 120, 59 + dy, 16, 8, 3, 'metal', { lw: 0.3 });
    K.glow(ctx, 128, 49 + dy, 9, { core: 0.5, halo: 0.4 });
  }

  /* ------------------------------------------------------------------ register */
  for (const name of ['gate_whole', 'gate_75', 'gate_50', 'gate_25', 'gate_broken']) P.define(name, gate);
  P.define('tower_idle', (ctx, c) => cannon(ctx, c, 'idle'));
  P.define('tower_fire_1', (ctx, c) => cannon(ctx, c, 'fire1'));
  P.define('tower_fire_2', (ctx, c) => cannon(ctx, c, 'fire2'));
  P.define('dart', dart);
  P.define('flag', flag);
})(globalThis);
