/* Tower slots (concept sheet 7): slots-aliens-riders.js, the Aliens pack's small saucer and shield pod. Plan
   .plans/ltw-slots-aliens-pack.md, step 4. A classic script, loaded by packs.html after slots-aliens-fighters.js. It registers,
   through TWC.aliensPack.define, the drawers of charger_run_1 to charger_run_3 (the small flying saucer, seen from behind and a
   little above, flying up the sheet) and guard_stand_1 to guard_stand_3 (the one-eyed shield pod, hovering on its lime flame), drawn with
   TWC.aliensPack.kit to contracts C and D (kinds 4 and 5). The drawer contract and the kit are documented in slots-aliens.js's
   header. Checked by tools/check-aliens.mjs.

   WORKING NOTES (for a later round; all numbers are cell pixels of a 256 x 256 cell, origin its top left; rounds 1 and 2 drawn
   blind)
   Both figures are drawn in a "design cell", as the Orcs' riders are: the Charger with its centre x at 128 and its feet line at
   150, the Guard with its centre x at 128 and its feet line at 190 (kit.GAME). Each drawer wraps the drawing in
   kit.at(c.centre.x - 128, c.feet - feet), so a layout change moves the figure with its anchor.

   CHARGER, the small saucer: charger(ctx, c, f, streaks), f = RUN[frame - 1], streaks = STREAKS[frame - 1].
     The game anchors it on the feet line 150; its body centre is 49.5 above (y 100.5) and the top player's copy is mirrored top to
     bottom about that line, so the saucer is built round (128, 100.5), seen from behind at a low angle: a lens with the cockpit
     standing up from it and everything trailing (the thruster glow, the speed streaks) below it. Mirrored, the cockpit hangs
     below and the trail is above: the same saucer flying down the sheet.
     Round 1 (a top-down disc, rx 82 ry 62, with 8 rim lamps and a small dome inside the outline) failed: "a near-circular disc
     seen almost from above, with a ring of green rivet lights ... reads as a manhole cover". Round 2 lowered the camera: a flat
     lens, a raised cockpit breaking the hull's top, no lamps, a fat glow hanging under the rear. It was preferred to round 1 but
     still failed: "sits level, with vertical drip lines and a green tractor-beam cone ... reads as a hovering abductor" (the
     beam was a see-through lime exhaust flame; the drip lines six thin even lines hanging under the rim). Round 3 removes the
     exhaust, banks frames 1 and 3 by 0.28 rad (16 degrees) and puts three short fat tapered streaks in one cluster.
     Inside one kit.at at the body centre, turned by the bank f.a (and f.dy lower on the level frame), back to front:
       the streaks: STREAKS[frame - 1], three tapered shapes in 'streak' (no outline), a round fat end on the hull's back edge
         and a point trailing down, of clearly different lengths (about 58, 88 and 42 px). Frame 1: under the raised side (the
         right, x 58 to 96 in the hull's space); frame 3: the mirror; frame 2: fanned out from behind the thruster bulbs
       the thrusters: two lime bulbs at (+-32, 30) r 20 and one big one at (0, 36) r 32 (squash 0.8, halo 0.6), all x (0.85 +
         0.15 x f.g), hanging under the hull's rear edge (the reference's cluster of lime blobs)
       the hull: kit.hull side view (HULL rx 96, ry 30: top half metal with a shine, the metalLight band, the dark underside), no
         lamps; short metalDark panel seams on the band, starting at f.seam and 34 apart, so the band seems to turn frame by frame
       the cockpit: kit.dome (DOME) base at y -20, rx 48, ry 46, eye true: its top about 66 above the body centre, the lime eye
         (radius about 20) looking a little up the sheet
     Frames: 1 banked with its right side raised (a -0.28), 2 level and 4 lower with the glow smaller (g 0.75), 3 banked with
     its left side raised (a 0.28); the seams step 11 px a frame (0, 11, 22).
   GUARD, the shield pod: guard(ctx, c, b), b = the bob in px = GUARD_BOB units (0, 0.8, 1.6) x kit.GAME.guard.s, so 0, 3.84 and
     7.68. Front-on, centred on x 128. The flame's tip stays on the feet line 190; everything above it rises by b, so the flame
     grows by b (the flame's squash is worked out from the gap). Back to front:
       the fins: two big lime energy fins (FIN, mirrored about x 128) held up at the body's sides, each with a soft translucent
         halo, a limeDark strip along the body, a limeLight streak along its outer edge, and a metal hinge on the body's side;
         the fin's path x 168 to 230 (its halo, grown 1.1, reaches x 22 to 234 by the recorded boxes), the tips near y 32 (low
         frame)
       the cap: a metal cap on top of the body (x 104 to 152, y 30 to 54), its base under the body
       the flame: kit.glow 'flame' r 10 from (128, 164 - b), its path tip 1.5 above the feet line so its outline ends on it, and
         two short lime wisps curling out from its sides (the reference's lime cup under the point)
       the point: a metal cone (x 104 to 152 at y 142, the tip at y 166) with a metalLight stripe
       the body: a rounded purple shield (POD: x 78 to 178, y 46 to 148), a skinLight stripe on the left, a skinDark side on the
         right, a metal band across its foot
       the eye: a skinDark socket r 34 and kit.eye r 27 at (128, 92), a slight lid
   Line weights: the main shapes lw 0.75 (9 px), parts 0.4 to 0.6, small details 0.25 to 0.35 (the kit's lights, eye and glows pick
   their own).
*/
(function (g) {
  'use strict';
  const TWC = g.TWC;
  const P = TWC && TWC.aliensPack;
  if (!P || typeof P.define !== 'function' || !P.kit) return;
  const kit = P.kit;
  const GAME = kit.GAME;

  /* ------------------------------------------------------------------ the Charger, the small saucer */
  // a: the bank (radians), dy: px lower, g: the glow's length factor, seam: where the band's panel seams start.
  const RUN = [
    { a: -0.28, dy: 0, g: 1, seam: 0 },
    { a: 0, dy: 4, g: 0.75, seam: 11 },
    { a: 0.28, dy: 0, g: 1, seam: 22 },
  ];
  // Three speed streaks a frame, one cluster, in the hull's own (banked) space: [x0, y0, x1, y1, w], the fat round end (half
  // width w) at x0, y0 on the hull's back edge, the point at x1, y1 trailing down. Frames 1 and 3: under the raised side, the
  // middle one the longest; frame 2 (level): fanned out from behind the thruster bulbs.
  const STREAKS = [
    [[58, 20, 62, 78, 7], [74, 16, 80, 104, 8], [90, 8, 96, 50, 6]],
    [[-20, 46, -32, 96, 7], [0, 52, 0, 120, 8], [20, 46, 30, 86, 6]],
    [[-58, 20, -62, 78, 7], [-74, 16, -80, 104, 8], [-90, 8, -96, 50, 6]],
  ];
  const HULL = { rx: 96, ry: 30 };       // the lens: much wider than tall
  const DOME = { y: -20, rx: 48, ry: 46 };   // the cockpit: its base on the hull's upper part, standing well above the hull's top

  // A tapered speed streak: a round fat end of radius w at (x0, y0), narrowing to a point at (x1, y1).
  function streakPath(c, s) {
    const [x0, y0, x1, y1, w] = s;
    const t = Math.atan2(y1 - y0, x1 - x0);
    c.moveTo(x0 + Math.cos(t + Math.PI / 2) * w, y0 + Math.sin(t + Math.PI / 2) * w);
    c.arc(x0, y0, w, t + Math.PI / 2, t + Math.PI * 1.5);
    c.lineTo(x1, y1);
    c.closePath();
  }

  function charger(ctx, c, f, streaks) {
    const feet = GAME.charger.feet;
    kit.at(ctx, c.centre.x - 128, c.feet - feet, 0, 1, () => {
      const cx = 128, cy = feet - GAME.charger.body * GAME.charger.s + f.dy;   // the body centre, y 100.5 (level: 104.5)

      kit.at(ctx, cx, cy, f.a, 1, () => {
        // the speed streaks, one cluster trailing from the hull's back edge, behind everything
        for (const s of streaks) kit.shape(ctx, 'streak', (c2) => streakPath(c2, s), { noStroke: true });
        // the thrusters: a fat lime cluster hanging under the hull's rear (two side bulbs, one big middle one)
        for (const side of [-1, 1]) kit.glow(ctx, side * 32, 30, 20 * (0.85 + 0.15 * f.g), { squash: 0.85, core: 0.45 });
        kit.glow(ctx, 0, 36, 32 * (0.85 + 0.15 * f.g), { squash: 0.8, core: 0.5, halo: 0.6 });
        // the hull: a lens with a light rim band and a dark underside, no lamps
        kit.hull(ctx, 0, 0, HULL.rx, HULL.ry, { lights: 0 });
        // panel seams on the rim band, stepping along it frame by frame (the hull turning)
        const bt = -HULL.ry * 0.2 + 3, bb = HULL.ry * 0.26 - 3;
        for (let k = -3; k <= 3; k++) {
          const x = f.seam + k * 34;
          if (Math.abs(x) < 80) kit.line(ctx, [[x, bt], [x - 3, bb]], 'metalDark', 3);
        }
        // the raised cockpit with the one lime eye of the pilot
        kit.dome(ctx, 0, DOME.y, DOME.rx, DOME.ry, { eye: true, look: { x: 0, y: -0.25 } });
      });
    });
  }

  /* ------------------------------------------------------------------ the Guard, the shield pod */
  const GUARD_BOB = [0, 0.8, 1.6];   // pack-page.js GUARD_BOB: low, middle, high, in engine units

  // The right fin (the left one is its mirror about x 128): up and out from the body's side, its tip the highest point. k grows it
  // about (196, 76 + u) for its halo (1: the fin itself).
  function finPath(c, u, k) {
    const s = typeof k === 'number' ? k : 1;
    const p = (x, y) => [196 + (x - 196) * s, 76 + u + (y - 76) * s];
    const m = (q) => c.moveTo(q[0], q[1]), l = (q) => c.lineTo(q[0], q[1]), qc = (a, q) => c.quadraticCurveTo(a[0], a[1], q[0], q[1]);
    m(p(168, 62));
    l(p(212, 36));
    qc(p(230, 27), p(230, 46));
    l(p(228, 84));
    qc(p(224, 112), p(196, 122));
    l(p(168, 126));
    c.closePath();
  }
  // The pod's body: a rounded shield, flat-topped with round shoulders, sides narrowing to a blunt foot.
  function podPath(c, u) {
    c.moveTo(104, 46 + u);
    c.lineTo(152, 46 + u);
    c.quadraticCurveTo(178, 46 + u, 178, 72 + u);
    c.lineTo(176, 112 + u);
    c.quadraticCurveTo(172, 138 + u, 150, 148 + u);
    c.lineTo(106, 148 + u);
    c.quadraticCurveTo(84, 138 + u, 80, 112 + u);
    c.lineTo(78, 72 + u);
    c.quadraticCurveTo(78, 46 + u, 104, 46 + u);
    c.closePath();
  }

  function guard(ctx, c, b) {
    const feet = GAME.guard.feet;
    kit.at(ctx, c.centre.x - 128, c.feet - feet, 0, 1, () => {
      const u = -b, cx = 128;

      // the fins, held up at the body's sides
      kit.mirror(ctx, cx, () => {
        kit.shape(ctx, 'lime', (c2) => finPath(c2, u, 1.1), { noStroke: true, alpha: 0.3 });
        kit.shape(ctx, 'lime', (c2) => finPath(c2, u), { lw: 0.6 });
        kit.poly(ctx, [[168, 64 + u], [184, 54 + u], [184, 124 + u], [168, 126 + u]], 'limeDark', { noStroke: true });
        kit.line(ctx, [[216, 46 + u], [218, 80 + u], [210, 100 + u]], 'limeLight', 6);
        kit.shape(ctx, null, (c2) => finPath(c2, u), { lw: 0.6 });
        kit.rrect(ctx, 166, 78 + u, 20, 26, 6, 'metal', { lw: 0.4 });
      });

      // the cap on top
      kit.rrect(ctx, 104, 30 + u, 48, 26, 11, 'metal', { lw: 0.55 });
      kit.line(ctx, [[113, 38 + u], [127, 36 + u]], 'metalLight', 4);

      // the flame, its tip on the feet line, and two short lime wisps beside it
      const r = 10, fy = 164 + u, tip = feet - 1.5;
      const sq = ((tip - fy) / r - 1) / 1.6;
      for (const side of [-1, 1]) {
        kit.thick(ctx, [[cx + side * 7, fy + 6], [cx + side * 15, fy + 14], [cx + side * 21, fy + 10]], 'lime', 5, { lw: 0.25, smooth: true });
      }
      kit.glow(ctx, cx, fy, r, { shape: 'flame', squash: sq, core: 0.5 });

      // the point: a metal cone under the body
      kit.poly(ctx, [[104, 142 + u], [152, 142 + u], [cx, 166 + u]], 'metal', { lw: 0.55 });
      kit.line(ctx, [[116, 148 + u], [cx - 2, 160 + u]], 'metalLight', 4);

      // the body: a rounded purple shield with a light stripe on the left and a dark side on the right
      kit.shape(ctx, 'skin', (c2) => podPath(c2, u), { noStroke: true });
      ctx.save();
      ctx.beginPath(); podPath(ctx, u); ctx.clip();
      kit.ellipse(ctx, 196, 104 + u, 34, 86, 'skinDark', { noStroke: true });
      kit.rrect(ctx, 88, 62 + u, 10, 58, 5, 'skinLight', { noStroke: true });
      ctx.restore();
      kit.shape(ctx, null, (c2) => podPath(c2, u), { lw: 0.75 });
      kit.rrect(ctx, 100, 136 + u, 56, 12, 5, 'metal', { lw: 0.4 });

      // the one big eye in a dark socket
      kit.circle(ctx, cx, 92 + u, 34, 'skinDark', { lw: 0.35 });
      kit.eye(ctx, cx, 92 + u, 27, { lid: 0.15, look: { x: 0, y: 0.1 } });
    });
  }

  /* ------------------------------------------------------------------ the drawers */
  [1, 2, 3].forEach((k) => {
    P.define('charger_run_' + k, (ctx, c) => charger(ctx, c, RUN[k - 1], STREAKS[k - 1]));
    P.define('guard_stand_' + k, (ctx, c) => guard(ctx, c, GUARD_BOB[k - 1] * GAME.guard.s));
  });
})(globalThis);
