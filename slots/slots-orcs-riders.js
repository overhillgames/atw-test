/* Tower slots (concept sheet 7): slots-orcs-riders.js, the Orcs pack's wolf rider and Guard. Plan .plans/ltw-slots-orcs-pack.md,
   step 5. A classic script, loaded by packs.html after slots-orcs-fighters.js. It registers, through TWC.orcsPack.define, the
   drawers of charger_run_1 to charger_run_3 (the wolf rider, seen from above and behind, running up the sheet) and guard_stand_1 to
   guard_stand_3 (the helmeted Guard crouched behind his plank shield), drawn with TWC.orcsPack.kit to contracts C and D (kinds 4
   and 5). The drawer contract and the kit are documented in slots-orcs.js's header. Checked by tools/check-orcs.mjs.

   WORKING NOTES (for a later round; all numbers are cell pixels of a 256 x 256 cell, origin its top left; rounds 1 and 2 drawn blind)
   Both figures are drawn in a "design cell": the Charger with its centre x at 128 and its feet line at 150, the Guard with its
   centre x at 128 and its feet line at 190 (kit.GAME). Each drawer wraps the drawing in kit.at(c.centre.x - 128, c.feet - feet), so
   a layout change moves the figure with its anchor.

   CHARGER, round 3 (the last). Round 1 failed (small, narrow and tangled: a "small robot", the wolf's head read as a spiked
     helmet, the plume as a thin strip, the speed lines under it as feet). Round 2 was judged worse than round 1 (legs splayed
     straight out like a pelt rug, a pale wolf, the head a small spike, a plume so wide it hid the rider: "a red bug on a rug").
     Round 3 takes round 1's compact wolf with legs under it and round 2's single clean outline and side speed lines.
     charger(ctx, c, g, streaks), g = GALLOP[frame - 1] = { s: 1 stretched out or 0 gathered, lead: +1 the left legs reach further,
     -1 the right ones, 0 none }; streaks = STREAKS[frame - 1], two short slanted speed lines on each side of the tail.
     The game anchors it on the feet line 150; its body centre is 49.5 above (y 100.5) and the top player's copy is flipped about
     that line. Sizes: nose tip y 22 (28 gathered), a sturdy body oval centre (cx, 140) 42 x 52 each way (gathered (cx, 136),
     46 x 44, shorter and wider), tail from y 178 to 226 (gathered 166 to 204); about 132 px wide with the legs.
     The wolf is ONE kit.union shape in mid-grey 'wolf' (lw 0.65): the ragged bushy tail (TAIL_L / TAIL_R), four tapered legs
     (limbPath, 22 to 14 wide) with round paws (r 9) running ALONG the body, the body oval, a big head about as wide as the body
     (headPath: rounded nose tip, tapered snout, a broad skull 35 each side at y0 + 56, back at y0 + 82) and two tall ears (base
     hx +- 19 to 36 at y0 + 50 to 56, tips hx +- 30, y0 + 8). The ears are drawn again on top with their own outline (lw 0.45)
     and a wolfDark inside. Legs keep a small gap from the head so an ink seam separates them.
     On top: a pale (wolfLight) ragged tail tip, dark fur strokes on the tail and haunches, toe marks, a pale muzzle, the black
     nose at the tip, two red eyes (hx +- 11, y0 + 33) under ink brows.
     Frames: 1 stretched (left front paw up beside the head at hx - 52, y 64; right front beside the shoulder at cx + 46, y 94;
     left hind back beside the tail at cx - 40, y 224; right hind at cx + 46, y 198; body leans 2 left; tail and plume swing
     right); 2 gathered (paws drawn in beside the body at +-48, y 118 and +-50, y 160; head back 6; tail short, swung left; the
     rider up 4, plume swung left); 3 the mirror of 1.
     The rider, about 40% of the figure's length, in his own frame (origin his head centre, (cx, 122), 118 gathered): legs
     astride (dark boots at the wolf's sides, y 175), wide green shoulders and back (+-32, y 130 to 172) with a leather belt, two
     green arms out past his head (elbows +-40, y 116) to fists on the wolf's neck (+-24, y 94 plus the head's pull-back), green
     pointed ears swept back by the wind (tips +-44, y 144, drawn so they clear the arms), his head from behind (kit.orcHead
     back: true, size 50, no kit ears, round iron helmet with a riveted rim, no spike), and a red plume: a narrow tail of hair
     12 px wide from the top of the helmet down his back, flaring to about 16 px and swinging out at its end (local y 52).
     Speed lines: two short pale lines each side of the tail, slanting out 8 px (stretched x +- 62 to 84, y 206 to 238;
     gathered x +- 42 to 66, y 192 to 222), clear of the paws, none under the body.
   GUARD: guard(ctx, c, b), b = the bob in px = GUARD_BOB units (0, 0.8, 1.6) x kit.GAME.guard.s, so 0, 3.84 and 7.68.
     The game anchors it on the feet line 190, centred on x 128. The boots stay on the feet line; everything above rises by b.
     Back to front: the body (skin blob, hunched shoulders y 114 to 148, x 64 to 192, ending at the hips y 172), legs (leather,
     crouched, knees out), boots (kit.boot on the feet line at x 80 and 184), a leather belt with a stud, iron pauldrons on both
     shoulders, the head (kit.orcHead size 84 at y 90: helmet with centre spike and cheek guards, ears 1, grim mouth, tusks), the
     shield (a heater shape x 96 to 192, top y 136, its point y 212: four kit.plank planks clipped to it, an iron band across, an
     iron rim stroked on its edge, five studs; it sits right of centre as in the reference), then the left arm (picture's left)
     wrapping round to a fist on the shield's left rim. The mouth (y 113) and the tusks (to y 118) stay above the rim (y 123).
     Reach: spike tip about y 17 on the high frame, the shield's point with its rim about y 225, ears x 57 to 199.
   Line weights: the main shapes lw 0.75 (9 px), parts 0.5 to 0.6, small details 0.3 to 0.45 (the kit's head and fist pick their own).
*/
(function (g) {
  'use strict';
  const TWC = g.TWC;
  const P = TWC && TWC.orcsPack;
  if (!P || typeof P.define !== 'function' || !P.kit) return;
  const kit = P.kit;
  const LINE = P.LINE;
  const GAME = kit.GAME;

  // Points of a triangle pulled toward its middle by f (an inner ear).
  function shrink(pts, f) {
    const mx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, my = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    return pts.map((p) => [mx + (p[0] - mx) * f, my + (p[1] - my) * f]);
  }

  /* ------------------------------------------------------------------ the Charger, the wolf rider */
  // s: 1 stretched out, 0 gathered. lead: +1 the left legs reach further, -1 the right ones, 0 none.
  const GALLOP = [{ s: 1, lead: 1 }, { s: 0, lead: 0 }, { s: 1, lead: -1 }];
  // Speed lines a frame, behind the wolf at both sides of the tail: [x from the body's middle, top, bottom]; they slant out 8.
  const STREAKS = [
    [[62, 214, 238], [76, 206, 226]],
    [[42, 198, 222], [58, 192, 212]],
    [[62, 214, 238], [76, 206, 226]],
  ];
  // The tail's ragged edges: [x from its middle line, t from base 0 to tip 1].
  const TAIL_L = [[-13, 0], [-18, 0.14], [-15, 0.26], [-21, 0.4], [-17, 0.5], [-20, 0.64], [-14, 0.76], [-13, 0.86], [-5, 0.97]];
  const TAIL_R = [[13, 0], [19, 0.1], [16, 0.22], [21, 0.34], [17, 0.46], [20, 0.58], [15, 0.7], [13, 0.82], [5, 0.95]];

  // The wolf's head from above: a rounded nose tip at y0, a tapered snout, a broad skull (35 each side at y0 + 56), its back at
  // y0 + 82.
  function headPath(c, hx, y0) {
    c.moveTo(hx - 9, y0 + 6);
    c.quadraticCurveTo(hx, y0 - 4, hx + 9, y0 + 6);
    c.lineTo(hx + 16, y0 + 30);
    c.quadraticCurveTo(hx + 36, y0 + 36, hx + 35, y0 + 56);
    c.quadraticCurveTo(hx + 32, y0 + 80, hx, y0 + 82);
    c.quadraticCurveTo(hx - 32, y0 + 80, hx - 35, y0 + 56);
    c.quadraticCurveTo(hx - 36, y0 + 36, hx - 16, y0 + 30);
    c.closePath();
  }
  // A leg: a tapered limb from a (w1 wide) to b (w2 wide). The paw is its own build, so the fills never cancel.
  function limbPath(c, a, b, w1, w2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    kit.path.poly(c, [[a[0] + nx * w1 / 2, a[1] + ny * w1 / 2], [b[0] + nx * w2 / 2, b[1] + ny * w2 / 2],
      [b[0] - nx * w2 / 2, b[1] - ny * w2 / 2], [a[0] - nx * w1 / 2, a[1] - ny * w1 / 2]]);
  }

  function charger(ctx, c, gal, streaks) {
    const feet = GAME.charger.feet;
    kit.at(ctx, c.centre.x - 128, c.feet - feet, 0, 1, () => {
      const S = gal.s, L = gal.lead;
      const cx = 128 - L * 2, hx = cx;                                // the body leans a little toward the leading legs
      const back = (1 - S) * 6;                                       // the head pulled back when gathered
      const y0 = 22 + back;                                           // the nose's tip
      const by = S ? 140 : 136, brx = S ? 42 : 46, bry = S ? 52 : 44;     // the body: sturdy oval, shorter and wider when gathered
      const tb = by + bry - 14, tlen = S ? 48 : 38, swing = S ? 12 * L : -6;   // the tail: base, length, how far its tip swings
      const tail = (prof) => prof.map(([dx, t]) => [cx + dx + swing * t * t, tb + t * tlen]);

      // speed lines, behind the wolf at both sides of the tail, slanting out
      for (const [dx, ya, yb] of streaks) {
        for (const side of [-1, 1]) kit.line(ctx, [[cx + side * dx, ya], [cx + side * (dx + 8), yb]], 'streak', 5);
      }

      // the legs, along the body: stretched, the front paws reach up beside the head and the hind paws back beside the tail (the
      // leading side further); gathered, all four are drawn in beside the body
      const legs = [];
      for (const side of [-1, 1]) {
        const lead = S > 0 && side * L < 0;
        const fa = [cx + side * 30, 112], ha = [cx + side * 28, S ? 170 : 164];
        const fp = !S ? [cx + side * 48, 118] : lead ? [hx + side * 52, 64] : [cx + side * 46, 94];
        const hp = !S ? [cx + side * 50, 160] : lead ? [cx + side * 40, 224] : [cx + side * 46, 198];
        legs.push([fa, fp], [ha, hp]);
      }

      // the wolf's whole silhouette as one shape (one outline): tail, legs and paws, body, head, ears
      const tailPts = tail(TAIL_L).concat([[cx + swing, tb + tlen]], tail(TAIL_R).reverse());
      const ear = (side) => [[hx + side * 19, y0 + 50], [hx + side * 30, y0 + 8], [hx + side * 36, y0 + 56]];
      const builds = [(c2) => kit.path.poly(c2, tailPts)];
      for (const [a, b] of legs) {
        builds.push((c2) => limbPath(c2, a, b, 22, 14));
        builds.push((c2) => kit.path.circle(c2, b[0], b[1], 9));
      }
      builds.push((c2) => kit.path.ellipse(c2, cx, by, brx, bry));
      builds.push((c2) => headPath(c2, hx, y0));
      for (const side of [-1, 1]) builds.push((c2) => kit.path.poly(c2, ear(side)));
      kit.union(ctx, 'wolf', builds, { lw: 0.65 });

      // the tail's pale ragged tip and two dark fur strokes; fur strokes on the haunches
      kit.poly(ctx, tail(TAIL_L.slice(5)).concat([[cx + swing, tb + tlen]], tail(TAIL_R.slice(6)).reverse(), tail([[6, 0.74], [-6, 0.68]])),
        'wolfLight', { noStroke: true });
      kit.line(ctx, tail([[-6, 0.18], [-3, 0.42]]), 'wolfDark', 3);
      kit.line(ctx, tail([[7, 0.26], [5, 0.5]]), 'wolfDark', 3);
      for (const side of [-1, 1]) kit.line(ctx, [[cx + side * 30, by + bry - 28], [cx + side * 24, by + bry - 16]], 'wolfDark', 3);
      // toes on each paw
      for (const [a, b] of legs) {
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        for (const k of [-1, 1]) {
          const px = b[0] - uy * k * 3.5, py = b[1] + ux * k * 3.5;
          kit.line(ctx, [[px + ux * 2, py + uy * 2], [px + ux * 7, py + uy * 7]], 'wolfDark', 2.5);
        }
      }
      // the face: a pale muzzle, the black nose at the tip, two red eyes looking forward under dark brows
      kit.ellipse(ctx, hx, y0 + 19, 8, 15, 'wolfLight', { noStroke: true });
      kit.ellipse(ctx, hx, y0 + 6, 8, 6, 'ink', { noStroke: true });
      kit.ellipse(ctx, hx - 2.5, y0 + 4.5, 2.5, 1.5, 'wolfLight', { noStroke: true });
      for (const side of [-1, 1]) {
        kit.ellipse(ctx, hx + side * 11, y0 + 33, 5.5, 4.2, 'wolfEye', { lw: 0.3, rot: -side * 0.4 });
        kit.ellipse(ctx, hx + side * 10.5, y0 + 33.3, 1.5, 2.8, 'ink', { noStroke: true });
        kit.line(ctx, [[hx + side * 5, y0 + 28], [hx + side * 16, y0 + 25]], 'ink', 3);
      }
      // the two tall ears again on top, each with its own outline and a dark inside, so they stand on the skull
      for (const side of [-1, 1]) {
        kit.poly(ctx, ear(side), 'wolf', { lw: 0.45 });
        kit.poly(ctx, shrink(ear(side), 0.5), 'wolfDark', { noStroke: true });
      }

      // the rider, in his own frame (origin his head's centre): a green orc sitting in the middle of the wolf's back, grey all
      // round him; he rises 4 when the wolf gathers; his fists stay on the wolf's neck
      const lift = S ? 0 : 4, oy = 122 - lift, rx = cx, pl = S ? 14 * L : -8;
      const fy = 94 + back - oy;
      kit.at(ctx, rx, oy, 0, 1, () => {
        for (const side of [-1, 1]) {                                                  // his legs astride
          kit.thick(ctx, [[side * 18, 44], [side * 32, 50]], 'leatherDark', 8, { lw: 0.35 });
          kit.ellipse(ctx, side * 35, 53, 5.5, 7, 'leatherDark', { lw: 0.35 });
        }
        kit.blob(ctx, [[-30, 8], [30, 8], [32, 22], [22, 44], [0, 50], [-22, 44], [-32, 22]], 'skin', { lw: 0.5 });   // shoulders, back
        kit.line(ctx, [[0, 26], [0, 42]], 'skinDark', 3);
        kit.thick(ctx, [[-20, 40], [20, 40]], 'leather', 6, { lw: 0.3 });
        for (const side of [-1, 1]) {                                                  // his arms, out past his head, to the neck
          kit.thick(ctx, [[side * 28, 14], [side * 40, -6], [side * 24, fy]], 'skin', 10, { lw: 0.45 });
          kit.fist(ctx, side * 24, fy, 8);
        }
        for (const side of [-1, 1]) {                                                  // pointed ears, swept back by the wind
          const e = [[side * 18, 4], [side * 44, 22], [side * 18, 16]];
          kit.poly(ctx, e, 'skin', { lw: 0.4 });
          kit.poly(ctx, shrink(e, 0.45), 'skinDark', { noStroke: true });
        }
        kit.orcHead(ctx, 0, 0, 50, { back: true, ears: false, helmet: { spike: false } });   // green head, round iron helmet with a rim
        // the red plume: a narrow tail of hair from the top of the helmet streaming back down his back
        kit.blob(ctx, [[-6, -24], [6, -24], [6, 0], [6 + pl * 0.4, 20], [10 + pl, 40], [pl + 2, 52], [pl - 8, 46], [-6 + pl * 0.6, 26], [-6, 2]],
          'red', { lw: 0.4 });
        kit.line(ctx, [[0, -18], [pl * 0.3, 16], [pl * 0.8, 40]], 'redDark', 2.5, { smooth: true });
      });
    });
  }

  /* ------------------------------------------------------------------ the Guard */
  const GUARD_BOB = [0, 0.8, 1.6];   // pack-page.js GUARD_BOB: low, middle, high, in engine units

  function shieldPath(ctx, x0, x1, st) {
    const sx = (x0 + x1) / 2, sb = st + 42, tip = st + 76, r = 10;
    ctx.moveTo(x0 + r, st);
    ctx.lineTo(x1 - r, st); ctx.quadraticCurveTo(x1, st, x1, st + r);
    ctx.lineTo(x1, sb); ctx.quadraticCurveTo(x1 - 4, st + 66, sx, tip);
    ctx.quadraticCurveTo(x0 + 4, st + 66, x0, sb);
    ctx.lineTo(x0, st + r); ctx.quadraticCurveTo(x0, st, x0 + r, st);
    ctx.closePath();
  }

  function guard(ctx, c, b) {
    const feet = GAME.guard.feet;
    kit.at(ctx, c.centre.x - 128, c.feet - feet, 0, 1, () => {
      const up = -b;                       // everything above the boots rises by b
      // the body, hunched, ending at the hips
      kit.blob(ctx, [[64, 148 + up], [76, 122 + up], [100, 114 + up], [156, 114 + up], [180, 122 + up], [192, 148 + up], [184, 172 + up],
        [72, 172 + up]], 'skin', { lw: 0.75 });
      kit.ellipse(ctx, 84, 150 + up, 9, 14, 'skinDark', { noStroke: true });
      // legs, crouched, knees out, then the boots on the feet line
      kit.thick(ctx, [[100, 166 + up], [72, 172 + up * 0.5], [80, 182]], 'leather', 20, { lw: 0.6 });
      kit.thick(ctx, [[156, 166 + up], [184, 172 + up * 0.5], [178, 182]], 'leather', 20, { lw: 0.6 });
      kit.boot(ctx, 80, 190, 42, 22, { lw: 0.55 });
      kit.boot(ctx, 184, 190, 42, 22, { lw: 0.55 });
      // a leather belt with a stud
      kit.thick(ctx, [[72, 164 + up], [110, 166 + up]], 'leather', 10, { lw: 0.45 });
      kit.stud(ctx, 90, 165 + up, 5);
      // iron pauldrons
      for (const [x, s] of [[76, -1], [180, 1]]) {
        kit.ellipse(ctx, x, 132 + up, 19, 14, 'iron', { lw: 0.55, rot: s * 0.35 });
        kit.ellipse(ctx, x - 5, 127 + up, 8, 4, 'ironLight', { noStroke: true, rot: s * 0.35 });
        kit.stud(ctx, x + s * 4, 136 + up, 3.5);
      }
      // the head: iron helmet with a centre spike and cheek guards, tusks, ears out to the sides
      kit.orcHead(ctx, 128, 90 + up, 84, { helmet: { spike: true, cheeks: true }, mouth: 'grim', brow: 1, ears: 1 });
      // the shield: vertical planks, an iron band, an iron rim and studs
      const x0 = 96, x1 = 192, st = 136 + up, sx = (x0 + x1) / 2;
      ctx.save();
      ctx.beginPath(); shieldPath(ctx, x0, x1, st); ctx.clip();
      for (let i = 0; i < 4; i++) kit.plank(ctx, x0 + i * 24, st - 4, 24, 86, { lw: 0.35 });
      kit.band(ctx, x0 - 6, st + 28, x1 - x0 + 12, 12, { rivets: 4, lw: 0.4 });
      ctx.restore();
      ctx.save();
      ctx.beginPath(); shieldPath(ctx, x0, x1, st);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = kit.col('ink'); ctx.lineWidth = 12 + 2 * LINE * 0.6; ctx.stroke();
      ctx.strokeStyle = kit.col('iron'); ctx.lineWidth = 12; ctx.stroke();
      ctx.strokeStyle = kit.col('ironLight'); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      for (const [x, y] of [[x0 + 6, st + 6], [x1 - 6, st + 6], [x0, st + 34], [x1, st + 34], [sx, st + 72]]) kit.stud(ctx, x, y, 5);
      // the left arm wrapping round to a fist on the shield's rim
      kit.thick(ctx, [[72, 144 + up], [60, 164 + up], [92, 172 + up]], 'skin', 20, { lw: 0.6 });
      kit.fist(ctx, 98, 170 + up, 15);
    });
  }

  /* ------------------------------------------------------------------ the drawers */
  [1, 2, 3].forEach((k) => {
    P.define('charger_run_' + k, (ctx, c) => charger(ctx, c, GALLOP[k - 1], STREAKS[k - 1]));
    P.define('guard_stand_' + k, (ctx, c) => guard(ctx, c, GUARD_BOB[k - 1] * GAME.guard.s));
  });
})(globalThis);
