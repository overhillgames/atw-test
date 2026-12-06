/* Tower slots (concept sheet 7): slots-orcs-fighters.js, the Orcs pack's fighters. Plan .plans/ltw-slots-orcs-pack.md, step 4.
   A classic script, loaded by packs.html after slots-orcs.js. It registers, through TWC.orcsPack.define, the drawers of
   grunt_walk_1 to grunt_walk_3, grunt_pose, grunt_weapon, the same five for brute and for giant (the warchief), and icon, drawn with
   TWC.orcsPack.kit to contracts C and D (kinds 1, 2, 3 and 9). The drawer contract and the kit are documented in slots-orcs.js's
   header. Checked by tools/check-orcs.mjs (node tools/check-orcs.mjs --allow-missing --report prints each drawer's reach).

   WORKING NOTES (sheet pixels, cell-local; F is c.feet, s the stride of the frame: walk 1 = +1, walk 2 = 0, walk 3 = -1)
   Brute and chief walks: walk 1 lifts the picture-left boot 18 px (and 5 px out), walk 3 the picture-right one, walk 2 has both
   soles on F and the upper body 4 px lower; the upper body sways 4 x s px, the head tilts 0.05 x s (Brute) or 0.02 x s (chief),
   the fists swing against each other (Brute 12 x s, chief 10 x s). Every one of those changes is a multiple of s, so their walk 2
   is drawn exactly as in round 1. Grunt walks (round 3): see GRUNT. A pose: feet planted wide, the upper body lower, roaring
   mouth, pupils looking right, the other arm swung out, the weapon arm's fist (no weapon) centred on c.hand.
   GRUNT  (round 3 rebuild; F 198, body x = c.centre.x + kit.GAME.grunt.dx = 147, ux = body x - 3 x s, 6 px left in the pose).
          Proportions as the reference cut-out: head 76 (about 46 % of the 160 px figure; was 96 and most of the figure), ears
          1.35 (tips about 75 px out), the kit's tusks off; gruntFace() adds heavy ink brows over the kit's, a thick frown
          (walks; the pose keeps the kit's roar) and two bold bone tusks (24 px tall, 12 px at the base) rising from the lower
          jaw. Legs and boots are drawn first, not tilted: hips (ux +/- 12, F - 44), walk 2 boots 30 x 20 at body x +/- 15 on F;
          walk 1 the picture-left boot forward (34 x 23 on F, 1 px further out) and the right raised and tucked (25 x 16, sole at
          F - 15, 4 px in); walk 3 the mirror; the raised leg drawn first. The upper body is drawn in kit.at about the waist
          (ux, F + uy - 40), tilted -0.05 x s (toward the forward leg), local y = feet-relative v + 40: arms first (shield arm
          from (-28, -88), right arm (30, -88) to (43, -70) to its fist r 14 at (44 - 4 s, -50 - 10 s), so it hangs at the
          hip and is joined to the shoulder in every frame), torso union (blob v -96 to -50, shoulder bumps r 13 at x +/- 30,
          v -86), a crossed leather harness (two straps (+/-26, -92) to (-/+25, -56)) with an iron ring at (0, -74), a short
          leather tunic v -50 down to a zigzag hem at v -36 to -43, dark belt v -58 to -46 with an iron buckle, the fist, the
          head at (-2, -126) (pose (-6, -124), tilted -0.08), the pose arm, and last the shield (r 36, unchanged) at
          (-54 - 4 s, -58 + 7 s) (pose (-48, -66)). Pose: c.hand is about (197, 112), at shoulder height, so the weapon arm
          runs straight out from the shoulder (28, -86) to the fist (r 15).
   BRUTE  (F 216, body x = c.centre.x = 128). Head 104 at (x, F - 108), horns 1.05 (tips near y 20), ears 0.7, tusks 1.25, chin
          near F-56. Torso: one outlined union of a blob (F-100 to F-24, 140 wide at the shoulders) and two shoulder balls r 34
          at x +/- 64, F - 84. Arms (32 wide) hang from the shoulder balls to fists r 22 at x +/- 84, F - 36 (drawn before the
          torso so the shoulder balls cover their tops). Leather hip wrap F-44 to a ragged hem near F-22 to F-30, a dark belt
          F-50 to F-32 with a bone skull (36) at (x, F - 34), a light leather front flap down to F-6, boots 44 x 24 at x +/- 28.
          Pose: c.hand is about (199, 159): the right arm is foreshortened, a short stub from the shoulder ball to a big fist
          (r 23) in front of it; the left fist swings out to (x - 78, F - 44).
   CHIEF  (giant cells, F 216, x 128; its own builder chief(), round 2). Head 120 (Brute 104) at (x, F - 110), horns 0.82, ears
          0.7, tusks 1.3, NOT the kit's crown option: kit.skull lifts any size under 1 to 1, so the kit crown's skull is drawn a
          whole head unit wide (round 1's "big skull like a helmet"). crown() draws instead, in head pixels: a cream bone band on
          the brow (bottom at -0.52 to -0.58 head units) with seven jagged points (centre peak -1.46), the horns coming out at
          its sides, and a small skull (0.2 x the head, 24 px) at its front centre. The red garment is one cape: behind
          everything a wide red sheet (F-122 down to a torn hem at F-2 to F-20, out to 104 px, two dark folds a side) that shows
          below the fists and around the boots; in front, one red mantle poly across both shoulders and the upper arms, from
          F-144 behind the head (it shows as a collar framing the head's sides) out to 104 px and down to a torn hem at F-52 to
          F-70, with dark folds and a light top on each shoulder. Shoulder balls r 34 at x +/- 62 (wholly under the mantle),
          arms 34 wide, fists r 25 at (x +/- 80, F - 52) drawn after the mantle so they come out from under it, boots 48 x 26,
          belt 124 wide with two iron studs, belt skull 38 at (x, F - 27). Pose: left fist (x - 74, F - 56), right a stub to a
          fist r 27 on c.hand.
   WEAPONS (pivot about (128, 200), pointing straight up): Grunt (round 3), a broad dark-iron cleaver (ironDark blade y-152 to
          y-36, about 71 wide, the cutting edge bulging out in a curve on the left with a bright iron band and a glint, a jagged
          back with three notches on the right, two rivets) on an iron collar and a wrapped wooden handle with a dark pommel
          at y+28. Brute, a
          wooden club widening to 60 at the head (top y-160), 7 iron spikes, iron studs, a rope-wrapped grip (y-24 to y+24), a
          leather collar, a dark pommel at y+28. Chief, the same club 22 % wider and taller (top y-166) with 11 longer spikes and
          an iron band. The clubs are about as tall as their owner, as in the reference (Toybox's clubs are much smaller).
   ICON   a rounded tile of C.you (16 to 240, r 44) with a light disc behind the warchief's head (124, horns 1, crown() as on the
          figure, tusks 1.3) at (128, 140) and red cape shoulders at the bottom, clipped to the tile, then the tile's outline again.
   Round 1 was drawn blind. Round 1 verdict (blind critic): Grunt and Brute "the same character", the warchief not (big skull
   instead of a crown, red wing shards instead of a mantle, same size as the Brute), and walk frames hardly differing. Round 2
   reworked only the warchief, the icon's crown, and the size of the step in walks 1 and 3; the Grunt and the Brute are otherwise
   untouched. Round 2 verdict: warchief and Brute "the same character" (keep both as they are); Grunt not ("a big-eared head on
   stub feet with no tusks", weak frown, a stubby grey knife, the free fist looking like a ball off the body). Round 3 rebuilt
   only the Grunt (body, face, walk) and its cleaver; nothing of the Brute, the warchief, their weapons or the icon changed.
*/
(function (g) {
  'use strict';
  const TWC = g.TWC;
  const P = TWC && TWC.orcsPack;
  if (!P || typeof P.define !== 'function' || !P.kit) return;
  const K = P.kit, GAME = K.GAME;
  const PI = Math.PI;
  const STRIDE = [1, 0, -1];                    // walk 1, 2, 3 (pack-page.js STRIDE: +1, 0, -1)

  function strideOf(c) {
    const f = c && typeof c.frame === 'number' && c.frame >= 1 && c.frame <= 3 ? c.frame : 2;
    return STRIDE[f - 1];
  }
  // Points relative to (x, y) as absolute points.
  function at(x, y, pts) { return pts.map((p) => [x + p[0], y + p[1]]); }
  // A limb: a chunky outlined line, smooth when it has an elbow.
  function limb(ctx, pts, fill, w, lw) { K.thick(ctx, pts, fill, w, { lw: lw || 0.85, smooth: pts.length > 2 }); }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function handOf(c, dx, dy) {
    const h = c && c.hand;
    return h && Number.isFinite(h.x) && Number.isFinite(h.y) ? [h.x, h.y] : [dx, dy];
  }

  /* ------------------------------------------------------------------ the Grunt's round shield */
  function shield(ctx, x, y, r) {
    K.circle(ctx, x, y, r, 'iron');
    const ri = r * 0.72;
    K.circle(ctx, x, y, ri, 'wood', { lw: 0.5 });
    for (const d of [-0.42, 0, 0.42]) {
      const dx = d * ri, h = Math.sqrt(ri * ri - dx * dx) - 4;
      K.line(ctx, [[x + dx, y - h], [x + dx, y + h]], 'woodDark', 3);
    }
    K.line(ctx, [[x - r * 0.62, y - r * 0.5], [x - r * 0.3, y - r * 0.8]], 'ironLight', 4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8;
      K.stud(ctx, x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, 4);
    }
    K.stud(ctx, x, y, 8.5);
  }

  /* ------------------------------------------------------------------ the Grunt */
  // The Grunt's face over the kit head (head pixels, head size S centred on 0, 0): heavy ink brows slanting down to the middle,
  // a thick down-turned mouth (walks) and two bold bone tusks rising from the lower jaw.
  function gruntFace(ctx, S, pose) {
    const r = S / 2;
    const U = (pts) => pts.map((p) => [p[0] * r, p[1] * r]);
    K.mirror(ctx, 0, () => { K.line(ctx, U([[0.08, -0.08], [0.66, -0.46]]), 'ink', 0.2 * r); });
    if (!pose) K.line(ctx, U([[-0.42, 0.72], [0, 0.46], [0.42, 0.72]]), 'ink', 0.12 * r, { smooth: true });
    const tb = pose ? 0.84 : 0.74;
    K.mirror(ctx, 0, () => {
      K.poly(ctx, U([[0.14, tb + 0.02], [0.2, tb - 0.3], [0.38, tb - 0.64], [0.48, tb - 0.3], [0.46, tb + 0.02]]), 'bone', { lw: 0.35 });
    });
  }
  function grunt(ctx, c, pose) {
    const s = pose ? 0 : strideOf(c);
    const F = num(c.feet, GAME.grunt.feet), bx = num(c.centre && c.centre.x, c.w / 2) + GAME.grunt.dx;
    const uy = pose ? 6 : (s === 0 ? 4 : 0);
    const ux = bx + (pose ? -6 : -3 * s);
    const by = F + uy;
    const HS = 76;                                       // head size: about 46 % of the figure's height, as the reference
    // boots [x, sole y, w, h]: walk 1 the picture-left leg forward (boot lower and bigger), the other raised and tucked;
    // walk 3 the mirror; walk 2 level; the pose planted wide
    let fl, fr;
    if (pose) { fl = [bx - 30, F, 32, 21]; fr = [bx + 28, F, 32, 21]; }
    else if (s === 0) { fl = [bx - 15, F, 30, 20]; fr = [bx + 15, F, 30, 20]; }
    else if (s > 0) { fl = [bx - 18, F, 34, 23]; fr = [bx + 11, F - 15, 25, 16]; }
    else { fl = [bx - 11, F - 15, 25, 16]; fr = [bx + 18, F, 34, 23]; }
    const leg = (hx, b) => limb(ctx, [[hx, by - 44], [b[0], b[1] - b[3] + 5]], 'skinDark', b[2] > 30 ? 17 : 15);
    const boot = (b) => K.boot(ctx, b[0], b[1], b[2], b[3]);
    // the raised (smaller) leg first, so the forward one is in front
    const legs = [[ux - 12, fl], [ux + 12, fr]].sort((a, b) => a[1][2] - b[1][2]);
    for (const [hx, b] of legs) { leg(hx, b); boot(b); }
    // the upper body, tilted about the waist: local y = feet-relative v + 40
    const tilt = pose ? 0 : -0.05 * s;
    K.at(ctx, ux, by - 40, tilt, 1, () => {
      const p = (x, v) => [x, v + 40];
      const L = (pts) => pts.map((q) => p(q[0], q[1]));
      const sh = pose ? p(-48, -66) : p(-54 - 4 * s, -58 + 7 * s);
      const fist = p(44 - 4 * s, -50 - 10 * s);
      // arms first, so the shoulders cover their roots
      limb(ctx, [p(-28, -88), [sh[0] + 10, sh[1]]], 'skin', 17);
      if (!pose) limb(ctx, [p(30, -88), p(43, -70), fist], 'skin', 16);
      // torso with shoulders, the crossed leather harness and its ring, tunic, belt
      K.union(ctx, 'skin', [
        (q) => K.path.blob(q, L([[-30, -96], [30, -96], [38, -78], [31, -50], [-31, -50], [-38, -78]])),
        (q) => K.path.circle(q, -30, p(0, -86)[1], 13),
        (q) => K.path.circle(q, 30, p(0, -86)[1], 13),
      ], { lw: 0.8 });
      K.ellipse(ctx, -16, p(0, -64)[1], 7, 4, 'skinLight', { noStroke: true, rot: -0.3 });
      limb(ctx, [p(-26, -92), p(25, -56)], 'leather', 8, 0.5);
      limb(ctx, [p(26, -92), p(-25, -56)], 'leather', 8, 0.5);
      K.circle(ctx, 0, p(0, -74)[1], 6, 'iron', { lw: 0.45 });
      K.poly(ctx, L([[-34, -50], [34, -50], [36, -42], [28, -37], [18, -43], [8, -36], [-2, -43], [-12, -36], [-22, -43], [-30, -37], [-36, -42]]), 'leather');
      K.rrect(ctx, -35, p(0, -58)[1], 70, 12, 5, 'leatherDark', { lw: 0.7 });
      K.rrect(ctx, -7, p(0, -60)[1], 14, 16, 4, 'iron', { lw: 0.5 });
      if (!pose) K.fist(ctx, fist[0], fist[1], 14);
      // head
      const hp = pose ? p(-6, -124) : p(-2, -126);
      K.at(ctx, hp[0], hp[1], pose ? -0.08 : 0, 1, () => {
        K.orcHead(ctx, 0, 0, HS, { lw: 0.85, ears: 1.35, tusks: false, brow: 1, mouth: pose ? 'roar' : 'frown', look: pose ? { x: 0.6, y: 0 } : { x: 0, y: 0 } });
        gruntFace(ctx, HS, pose);
      });
      // the pose's weapon arm: straight out from the shoulder to the fist on c.hand
      if (pose) {
        const h = handOf(c, 197, 112), hl = [h[0] - ux, h[1] - (by - 40)];
        limb(ctx, [p(28, -86), hl], 'skin', 17);
        K.fist(ctx, hl[0], hl[1], 15);
      }
      // the shield, in front
      shield(ctx, sh[0], sh[1], 36);
    });
  }

  /* ------------------------------------------------------------------ the warchief's own bone crown (not the kit's) */
  // In head-local pixels for a head of size S centred on 0, 0: a cream band on the brow with jagged upright bone points, the
  // horns coming out at its sides, and a small skull at its front centre.
  function crown(ctx, S) {
    const r = S / 2;
    const P = (pts) => pts.map((p) => [p[0] * r, p[1] * r]);
    K.poly(ctx, P([[-0.56, -0.58], [-0.64, -1.08], [-0.46, -0.9], [-0.33, -1.3], [-0.18, -0.96], [0, -1.46], [0.18, -0.96], [0.33, -1.3],
      [0.46, -0.9], [0.64, -1.08], [0.56, -0.58], [0, -0.52]]), 'bone', { lw: 0.8 });
    K.line(ctx, P([[-0.52, -0.76], [0, -0.72], [0.52, -0.76]]), 'boneDark', 4, { smooth: true });
    K.line(ctx, P([[-0.32, -1.18], [-0.3, -0.98]]), 'boneDark', 3);
    K.line(ctx, P([[0.32, -1.18], [0.3, -0.98]]), 'boneDark', 3);
    K.line(ctx, P([[-0.6, -1.0], [-0.58, -0.86]]), 'boneDark', 3);
    K.line(ctx, P([[0.6, -1.0], [0.58, -0.86]]), 'boneDark', 3);
    K.ellipse(ctx, -0.42 * r, -0.66 * r, 0.08 * r, 0.04 * r, 'boneLight', { noStroke: true });
    K.skull(ctx, 0, -0.74 * r, S * 0.2);
  }

  /* ------------------------------------------------------------------ the Brute */
  function big(ctx, c, pose) {
    const s = pose ? 0 : strideOf(c);
    const F = num(c.feet, GAME.brute.feet), bx = num(c.centre && c.centre.x, c.w / 2);
    const uy = pose ? 8 : (s === 0 ? 4 : 0);
    const ux = bx + (pose ? -6 : 4 * s);
    const y = (v) => F + v + uy;
    const by = F + uy;
    const sr = 34, fr = 22;
    let fl, frt;
    if (pose) { fl = [bx - 40, F]; frt = [bx + 38, F]; }
    else {
      fl = [bx - 28 - (s > 0 ? 5 : 0), F - (s > 0 ? 18 : 0)];
      frt = [bx + 28 + (s < 0 ? 5 : 0), F - (s < 0 ? 18 : 0)];
    }
    // legs
    limb(ctx, [[ux - 24, y(-34)], [fl[0], fl[1] - 14]], 'skinDark', 24);
    limb(ctx, [[ux + 24, y(-34)], [frt[0], frt[1] - 14]], 'skinDark', 24);
    // arms hang from the shoulder balls (the torso, drawn next, covers their tops)
    const lf = pose ? [ux - 78, y(-44)] : [ux - 84, y(-36) + 12 * s];
    limb(ctx, [[ux - 70, y(-82)], [pose ? ux - 80 : ux - 86, y(-60)], lf], 'skin', 32);
    K.fist(ctx, lf[0], lf[1], fr);
    if (!pose) {
      const rf = [ux + 84, y(-36) - 12 * s];
      limb(ctx, [[ux + 70, y(-82)], [ux + 86, y(-60)], rf], 'skin', 32);
      K.fist(ctx, rf[0], rf[1], fr);
    }
    // torso: one shape with the two shoulder balls
    K.union(ctx, 'skin', [
      (q) => K.path.blob(q, at(ux, by, [[-58, -100], [58, -100], [70, -62], [52, -24], [-52, -24], [-70, -62]])),
      (q) => K.path.circle(q, ux - 64, y(-84), sr),
      (q) => K.path.circle(q, ux + 64, y(-84), sr),
    ]);
    K.ellipse(ctx, ux - 74, y(-100), 13, 7, 'skinLight', { noStroke: true, rot: -0.5 });
    K.ellipse(ctx, ux + 74, y(-100), 13, 7, 'skinLight', { noStroke: true, rot: 0.5 });
    // hip wrap, boots, front flap, belt, skull
    K.poly(ctx, at(ux, by, [[-56, -44], [56, -44], [58, -28], [46, -22], [36, -30], [24, -24], [-24, -24], [-36, -30], [-46, -22], [-58, -28]]), 'leather');
    K.boot(ctx, fl[0], fl[1], 44, 24);
    K.boot(ctx, frt[0], frt[1], 44, 24);
    K.poly(ctx, at(ux, by, [[-18, -36], [18, -36], [16, -12], [0, -6], [-16, -12]]), 'leatherLight', { lw: 0.8 });
    K.rrect(ctx, ux - 60, y(-50), 120, 18, 6, 'leatherDark', { lw: 0.8 });
    K.skull(ctx, ux, y(-34), 36);
    // head
    K.at(ctx, ux, y(-108), pose ? -0.06 : 0.05 * s, 1, () => {
      K.orcHead(ctx, 0, 0, 104, { horns: 1.05, ears: 0.7, tusks: 1.25, brow: 1, crown: false,
        mouth: pose ? 'roar' : 'frown', look: pose ? { x: 0.6, y: 0 } : { x: 0, y: 0 } });
    });
    // the pose's weapon arm: foreshortened, a stub from the shoulder ball to a big fist on c.hand
    if (pose) {
      const h = handOf(c, 199, 159);
      limb(ctx, [[ux + 64, y(-86)], [h[0], h[1]]], 'skin', 34);
      K.fist(ctx, h[0], h[1], fr + 1);
    }
  }

  /* ------------------------------------------------------------------ the warchief */
  // The Brute's build, heavier: one red cape (hanging behind to near the feet, a torn hem showing below the fists and between
  // the legs) worn with a red mantle over both shoulders and the upper arms that rises behind the head as a collar; the
  // forearms come out under it to big fists; head 116 with the bone crown between the horns; bigger boots and belt skull.
  function chief(ctx, c, pose) {
    const s = pose ? 0 : strideOf(c);
    const F = num(c.feet, GAME.giant.feet), bx = num(c.centre && c.centre.x, c.w / 2);
    const uy = pose ? 8 : (s === 0 ? 4 : 0);
    const ux = bx + (pose ? -6 : 4 * s);
    const y = (v) => F + v + uy;
    const by = F + uy;
    const fr = 25, w = -3 * s;
    let fl, frt;
    if (pose) { fl = [bx - 42, F]; frt = [bx + 40, F]; }
    else {
      fl = [bx - 30 - (s > 0 ? 5 : 0), F - (s > 0 ? 18 : 0)];
      frt = [bx + 30 + (s < 0 ? 5 : 0), F - (s < 0 ? 18 : 0)];
    }
    // the cape, behind everything
    K.poly(ctx, at(ux, by, [[-64, -122], [64, -122], [96, -100], [102, -50], [104 + w, -8], [92 + w, -20], [82 + w, -4], [70 + w, -16], [58, -2],
      [44, -14], [30, -2], [16, -12], [0, -2], [-16, -12], [-30, -2], [-44, -14], [-58, -2], [-70 + w, -16], [-82 + w, -4], [-92 + w, -20],
      [-104 + w, -8], [-102, -50], [-96, -100]]), 'red');
    for (const d of [-1, 1]) {
      K.line(ctx, at(ux, by, [[d * 66, -60], [d * 70 + w, -12]]), 'redDark', 5);
      K.line(ctx, at(ux, by, [[d * 90, -64], [d * 94 + w, -18]]), 'redDark', 5);
    }
    // legs
    limb(ctx, [[ux - 26, y(-34)], [fl[0], fl[1] - 15]], 'skinDark', 26);
    limb(ctx, [[ux + 26, y(-34)], [frt[0], frt[1] - 15]], 'skinDark', 26);
    // arms (the mantle covers the upper arms; the fists are drawn after it)
    const lf = pose ? [ux - 74, y(-56)] : [ux - 80, y(-52) + 10 * s];
    const rf = [ux + 80, y(-52) - 10 * s];
    limb(ctx, [[ux - 68, y(-84)], [pose ? ux - 78 : ux - 84, y(-66)], lf], 'skin', 34);
    if (!pose) limb(ctx, [[ux + 68, y(-84)], [ux + 84, y(-66)], rf], 'skin', 34);
    // torso with the shoulder balls
    K.union(ctx, 'skin', [
      (q) => K.path.blob(q, at(ux, by, [[-60, -102], [60, -102], [72, -62], [54, -24], [-54, -24], [-72, -62]])),
      (q) => K.path.circle(q, ux - 62, y(-86), 34),
      (q) => K.path.circle(q, ux + 62, y(-86), 34),
    ]);
    // hip wrap, boots, front flap, belt with studs, belt skull
    K.poly(ctx, at(ux, by, [[-58, -44], [58, -44], [60, -28], [48, -22], [38, -30], [26, -24], [-26, -24], [-38, -30], [-48, -22], [-60, -28]]), 'leather');
    K.boot(ctx, fl[0], fl[1], 48, 26);
    K.boot(ctx, frt[0], frt[1], 48, 26);
    K.poly(ctx, at(ux, by, [[-19, -36], [19, -36], [17, -12], [0, -5], [-17, -12]]), 'leatherLight', { lw: 0.8 });
    K.rrect(ctx, ux - 62, y(-50), 124, 18, 6, 'leatherDark', { lw: 0.8 });
    K.stud(ctx, ux - 44, y(-41), 4.5); K.stud(ctx, ux + 44, y(-41), 4.5);
    K.skull(ctx, ux, y(-27), 38);
    // the mantle: one red garment over both shoulders and the upper arms, rising behind the head as a collar
    K.poly(ctx, at(ux, by, [[-102, -92], [-95, -118], [-70, -134], [-36, -142], [0, -144], [36, -142], [70, -134], [95, -118], [102, -92],
      [104, -64], [95, -70], [89, -54], [80, -66], [70, -52], [62, -68], [52, -60], [44, -74], [24, -70], [0, -74], [-24, -70], [-44, -74],
      [-52, -60], [-62, -68], [-70, -52], [-80, -66], [-89, -54], [-95, -70], [-104, -64]]), 'red');
    for (const d of [-1, 1]) {
      K.line(ctx, at(ux, by, [[d * 72, -126], [d * 78, -74]]), 'redDark', 5);
      K.line(ctx, at(ux, by, [[d * 94, -110], [d * 98, -76]]), 'redDark', 5);
      K.ellipse(ctx, ux + d * 84, y(-122), 13, 5, 'redLight', { noStroke: true, rot: d * 0.45 });
    }
    // the fists, out from under the mantle
    K.fist(ctx, lf[0], lf[1], fr);
    if (!pose) K.fist(ctx, rf[0], rf[1], fr);
    // head with the crown
    K.at(ctx, ux, y(-110), pose ? -0.06 : 0.02 * s, 1, () => {
      K.orcHead(ctx, 0, 0, 120, { horns: 0.82, ears: 0.7, tusks: 1.3, brow: 1, mouth: pose ? 'roar' : 'frown', look: pose ? { x: 0.6, y: 0 } : { x: 0, y: 0 } });
      crown(ctx, 120);
    });
    // the pose's weapon arm: foreshortened, out from under the mantle to a big fist on c.hand
    if (pose) {
      const h = handOf(c, 199, 159);
      limb(ctx, [[ux + 70, y(-84)], [h[0], h[1]]], 'skin', 36);
      K.fist(ctx, h[0], h[1], fr + 2);
    }
  }

  /* ------------------------------------------------------------------ the weapons, alone, pointing up, grip middle on c.pivot */
  function pivotOf(c) {
    const p = c && c.pivot;
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? [p.x, p.y] : [128, 200];
  }
  function cleaver(ctx, c) {
    const [x, y] = pivotOf(c);
    // handle and pommel
    K.thick(ctx, [[x, y - 30], [x, y + 24]], 'wood', 16, { lw: 0.7 });
    for (const d of [-16, -5, 6, 17]) K.line(ctx, [[x - 7, y + d - 3], [x + 7, y + d + 3]], 'woodDark', 3);
    K.circle(ctx, x, y + 28, 9, 'woodDark', { lw: 0.7 });
    // the broad dark blade: a curved cutting edge bulging out on the left, a jagged notched back on the right
    K.poly(ctx, at(x, y, [[-16, -36], [18, -36], [16, -46], [27, -56], [28, -72], [16, -80], [30, -90], [30, -104], [17, -112], [30, -122],
      [26, -138], [8, -152], [-14, -150], [-32, -136], [-41, -112], [-39, -84], [-30, -58]]), 'ironDark');
    // the bright cutting edge along the curve, with a glint
    K.poly(ctx, at(x, y, [[-26, -56], [-34, -84], [-36, -112], [-28, -134], [-12, -146], [-10, -138], [-22, -127], [-25, -110], [-23, -84],
      [-17, -58]]), 'iron', { noStroke: true });
    K.line(ctx, at(x, y, [[-30, -92], [-31, -118]]), 'ironLight', 3);
    // two rivets near the handle
    K.stud(ctx, x + 2, y - 52, 4);
    K.stud(ctx, x + 4, y - 66, 4);
    // the collar where blade meets handle
    K.rrect(ctx, x - 20, y - 44, 40, 12, 4, 'iron', { lw: 0.6 });
  }
  function spike(ctx, x, y, a, len, wid) {
    const ca = Math.cos(a), sa = Math.sin(a);
    K.poly(ctx, [[x - sa * wid / 2, y + ca * wid / 2], [x + ca * len, y + sa * len], [x + sa * wid / 2, y - ca * wid / 2]], 'iron', { lw: 0.6 });
  }
  function club(ctx, c, chief) {
    const [x, y] = pivotOf(c);
    const k = chief ? 1.22 : 1, top = chief ? -166 : -160, len = chief ? 21 : 18, wid = chief ? 16 : 14;
    const B = at(x, y, [[-14, -22], [14, -22], [20 * k, -60], [30 * k, -104], [30 * k, -140], [16 * k, top], [-16 * k, top], [-30 * k, -140], [-30 * k, -104], [-20 * k, -60]]);
    // spikes first, so the club's head covers their roots
    const side = chief ? [-74, -100, -126, -150] : [-80, -112, -142];
    for (const sy of side) {
      const ex = (sy < -96 ? 27 : 22) * k;
      spike(ctx, x - ex, y + sy, PI + 0.12, len, wid);
      spike(ctx, x + ex, y + sy, -0.12, len, wid);
    }
    spike(ctx, x, y + top + 6, -PI / 2, len, wid);
    if (chief) { spike(ctx, x - 22, y + top + 12, -PI / 2 - 0.75, len, wid); spike(ctx, x + 22, y + top + 12, -PI / 2 + 0.75, len, wid); }
    // the head of the club
    K.blob(ctx, B, 'wood');
    K.line(ctx, at(x, y, [[-8 * k, -40], [-12 * k, -92]]), 'woodDark', 4);
    K.line(ctx, at(x, y, [[10 * k, -100], [12 * k, -146]]), 'woodDark', 4);
    K.line(ctx, at(x, y, [[-16 * k, -118], [-14 * k, -140]]), 'woodLight', 4);
    for (const p of chief ? [[-12, -78], [14, -122], [-14, -146], [12, -64]] : [[-10, -74], [12, -118], [-12, -132]]) K.stud(ctx, x + p[0] * k, y + p[1], chief ? 5.5 : 5);
    if (chief) K.band(ctx, x - 38, y - 104, 76, 14, { rivets: 3 });
    // collar, wrapped grip, pommel
    K.thick(ctx, [[x, y - 24], [x, y + 24]], 'rope', chief ? 24 : 22, { lw: 0.7 });
    for (let d = -20; d <= 18; d += 9) K.line(ctx, [[x - 10, y + d + 4], [x + 10, y + d - 2]], 'woodDark', 3);
    K.rrect(ctx, x - (chief ? 19 : 17), y - 32, chief ? 38 : 34, 11, 4, 'leather', { lw: 0.6 });
    K.circle(ctx, x, y + 28, chief ? 11 : 10, 'woodDark', { lw: 0.7 });
  }

  /* ------------------------------------------------------------------ the icon: the warchief's head on a tile of your colour */
  function icon(ctx, c) {
    const W = num(c.w, 256), H = num(c.h, 256);
    const tile = (q) => K.path.rrect(q, 16, 16, W - 32, H - 32, 44);
    K.shape(ctx, 'you', tile);
    ctx.save();
    ctx.beginPath(); tile(ctx); ctx.clip();
    K.circle(ctx, W / 2, 124, 92, 'youLight', { noStroke: true });
    K.blob(ctx, [[20, 238], [28, 212], [86, 194], [170, 194], [228, 212], [236, 238]], 'red');
    K.line(ctx, [[60, 214], [50, 238]], 'redDark', 5);
    K.line(ctx, [[196, 214], [206, 238]], 'redDark', 5);
    K.at(ctx, W / 2, 140, 0, 1, () => {
      K.orcHead(ctx, 0, 0, 124, { horns: 1, ears: 0.7, tusks: 1.3, brow: 1 });
      crown(ctx, 124);
    });
    ctx.restore();
    K.shape(ctx, null, tile);
  }

  /* ------------------------------------------------------------------ registration */
  for (const f of [1, 2, 3]) {
    P.define('grunt_walk_' + f, (ctx, c) => grunt(ctx, c, false));
    P.define('brute_walk_' + f, (ctx, c) => big(ctx, c, false));
    P.define('giant_walk_' + f, (ctx, c) => chief(ctx, c, false));
  }
  P.define('grunt_pose', (ctx, c) => grunt(ctx, c, true));
  P.define('brute_pose', (ctx, c) => big(ctx, c, true));
  P.define('giant_pose', (ctx, c) => chief(ctx, c, true));
  P.define('grunt_weapon', (ctx, c) => cleaver(ctx, c));
  P.define('brute_weapon', (ctx, c) => club(ctx, c, false));
  P.define('giant_weapon', (ctx, c) => club(ctx, c, true));
  P.define('icon', (ctx, c) => icon(ctx, c));
})(globalThis);
