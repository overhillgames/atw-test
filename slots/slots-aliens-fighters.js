/* Tower slots (concept sheet 7): slots-aliens-fighters.js, the Aliens pack's fighters. Plan .plans/ltw-slots-aliens-pack.md, step 3;
   the walkers and the icon redrawn as squids by .plans/ltw-slots-aliens-squid.md, step 2 (contract B); the Brute's and the
   king's bodies swapped by .plans/ltw-slots-aliens-king-swap.md, step 2 (contracts A, B and D).
   A classic script, loaded by packs.html after slots-aliens.js. It registers, through TWC.aliensPack.define, the drawers of
   grunt_walk_1 to grunt_walk_3, grunt_pose, grunt_weapon (the trooper), the same five for brute and for giant (the king), and
   icon, drawn with TWC.aliensPack.kit. The drawer contract and the kit are documented in slots-aliens.js's header. Checked by
   tools/check-aliens.mjs (node tools/check-aliens.mjs --allow-missing --report prints each drawer's reach).

   WORKING NOTES (sheet pixels, cell-local). The design is refs/aliens-squid-sketch.png (the trooper) and, for the Brute, the king
   and the icon, refs/aliens-king-sketch.png; the table WALKERS holds the numbers that drew them. F is c.feet, bx the walker's
   middle (c.centre.x; the trooper's kit.GAME.grunt.dx further right), s the stride of the frame (walk 1 = +1, walk 2 = 0,
   walk 3 = -1, a pose 0). ux is the body's middle (it sways with s), gx the planted middle (it does not), by the body's ground;
   a point (x, v) of the table sits at (ux + x, by + v), so v is negative going up.
   THE SQUIDS  one build, squid(), for all three: a dome with one eye, two antennae with lime balls, and four tapered tentacles on
          the ground, an outer and an inner one a side. Nothing else: the figure is widest at the ground.
          A tentacle is a run of circles about every 2 px along the line kit.path.curve draws through six points (tube()), so a
          tight curl leaves no holes. In one kit.union the tentacles and the dome merge with no inner lines; the dark wedges between
          the tentacles are the outline's ink. Only its root and knee move with the body: the foot is planted from gx and F.
          Walk 2: the body low, every tip curling outward. Walks 1 and 3: every tip curls the way of s; the outer tentacle that
          would curl inward is stretched out flat instead; the left outer and the right inner one (walk 3: the other two) are
          raised 10 px. A pose: tips outward, the eye looking right, a small open mouth, and no right outer tentacle: that one is
          the weapon tentacle, whose tip is centred on c.hand (no weapon in the cell; the game draws it there).
   THE WEAPON TENTACLE  its first CUT share is part of the body's union; the rest, the curl, is drawn last with its own outline
          (curl()), and the circles about the cut are painted over in skin so that no line crosses the tentacle at the join.
   TROOPER (F 198)  the small one: a round open eye, three spots, the lime shield on a short tentacle of its own at the left.
   BRUTE  (F 216)  the slimmer one: a narrow dome in its own union in front of the tentacles, a pale collar with a lime diamond
          over the seam (it covers the pose's mouth), an angry lid, three spots, the antennae on top of the head.
   KING   (F 216)  the big one: the wide dome, thick outer tentacles, a bigger angry eye, a wide lime crown of three points (no
          knobs, no gem), the antennae out at the sides of the head so the crown does not cover them, his own places for the
          three spots and the shine. No collar.
   WHY    until 2026-12-21 the two bodies were the other way round, and the Brute looked bigger than the king on the sheet.
   BARE   c.bare === true (test pictures only) leaves out the collar and the crown; the Brute's body is then one union.
   WEAPONS (pivot about (128, 200), pointing straight up, the middle of the grip on the pivot). Ray baton (round 3, long
          again, about 180 px; round 1's pointed glow read as a spear, round 2's short one as a stub): a metalDark grip 28 wide
          (y-30 to y+30) with two lime bands, a metal pommel, a metal emitter cup (y-50 to y-28), and on top a glowing lime
          tube 32 wide from y-132 to y-40 (a capsule with a rounded end, a limeLight core stripe, an ink outline and a flat
          translucent halo), about half the weapon. Plasma hammer: a metalDark shaft, a suit-wrapped grip (y-28 to y+28), a
          metal pommel, a metal collar, and a blocky grey-steel head 120 x 72 (centre y-124; metal with plate striking faces at
          both ends, round 1's colours again in round 3) with a lime diamond core r 15 in a metalDark socket. The king's
          hammer: head 144 x 84 (centre y-128), a lime core r 19, two plate bands on the shaft.
   ICON   a rounded tile of C.you (16 to 240, r 44) with a youLight disc behind the king's head: the antennae at its sides, four
          tentacle tops and the wide dome as one union, the shine, the spots, the seams, the eye and the crown, clipped to the
          tile, then the tile's outline again. No collar.
   Rounds 1 to 3 of the pack's first run settled the weapons (the baton long, the hammer heads in grey steel). The bodies of that
   run stood on the D'Orks' build and were replaced on 2026-12-21.
*/
(function (g) {
  'use strict';
  const TWC = g.TWC;
  const P = TWC && TWC.aliensPack;
  if (!P || typeof P.define !== 'function' || !P.kit) return;
  const K = P.kit, GAME = K.GAME;
  const STRIDE = [1, 0, -1];                    // walk 1, 2, 3 (pack-page.js STRIDE: +1, 0, -1)

  function strideOf(c) {
    const f = c && typeof c.frame === 'number' && c.frame >= 1 && c.frame <= 3 ? c.frame : 2;
    return STRIDE[f - 1];
  }
  // Points relative to (x, y) as absolute points.
  function at(x, y, pts) { return pts.map((p) => [x + p[0], y + p[1]]); }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function handOf(c, dx, dy) {
    const h = c && c.hand;
    return h && Number.isFinite(h.x) && Number.isFinite(h.y) ? [h.x, h.y] : [dx, dy];
  }
  function pivotOf(c) {
    const p = c && c.pivot;
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? [p.x, p.y] : [128, 200];
  }

  /* ------------------------------------------------------------------ the trooper's energy shield */
  function shield(ctx, x, y, r, angle) {
    K.glow(ctx, x, y, r, { squash: 1.25, core: 0.5, lw: 0.8, angle });
    K.at(ctx, x, y, angle, 1, () => {
      K.shape(ctx, null, (q) => K.path.ellipse(q, 0, 0, r * 0.78, r * 1.25 * 0.78), { stroke: 'limeDark', lw: 0.3 });
      K.line(ctx, [[-r * 0.52, -r * 0.5], [-r * 0.3, -r * 0.84]], 'eye', 4, { alpha: 0.8 });
    });
  }

  /* ------------------------------------------------------------------ the squids: the numbers */
  // rise, dip, sway, ox: the body over the feet line, how much lower it is on walk 2, its sway a stride, its shift on a pose.
  // dome { rx, top, wide, bw, bot }: half width, top, widest height, the hem's half width and height. A tentacle { root, knee, foot,
  // sink, r0, r1, hook, up, back, ease }: see feet(). flat: how much further out the stretched outer foot goes; tuck: how much
  // closer the outer foot curling outward stands on walks 1 and 3; seam: where the dark line down a tentacle ends (its share).
  // pins: ink dots [x times s, v, r] from (gx, F) behind the body on walks 1 and 3, where the outlines of two tentacles leave a pinhole;
  // fill: the same in skin on a pose, where two tentacles leave a speck of ink.
  // collar: wears the collar, with the dome in its own union in front of the tentacles. crown [v, w, h]: the crown stands on v,
  // w wide, h tall. spotAt [[x share of rx, height share of the dome above wide, radius share of rx]] and shine [x share of rx,
  // height share]: a walker's own places for the spots and the shine (without them squid() uses its default places).
  // patch: on a pose, skin (points from c.hand) over the square step the dome's hem leaves where the weapon tentacle starts.
  const WALKERS = {
    trooper: {
      game: GAME.grunt, rise: 4, dip: 6, sway: 5, ox: -17, lw: 0.8, dome: { rx: 50, top: -152, wide: -100, bw: 44, bot: -60 },
      outer: { root: [27, -72], knee: [48, -34], foot: 60, sink: 7, r0: 13, r1: 6.2, hook: 19, up: 17, back: 3, ease: 0.85 },
      inner: { root: [10, -64], knee: [16, -34], foot: 17, sink: 5, r0: 11.5, r1: 5.5, hook: 13, up: 6, back: -2, ease: 0.85 },
      flat: 14, tuck: 5, seam: 0.56, seamW: 3.2,
      antenna: { pts: [[14, -144], [18, -170], [36, -168]], ball: 9.5, w: 7 },
      eye: { v: -102, r: 26, lid: 0.12 }, spots: 1, mouth: { d: 11, rx: 7, ry: 5 },
      hand: [197, 112], weapon: { pts: [[-34, 26], [-30, 58], [6, 60], [30, 34], [24, -8], [0, 0]], r0: 13, r1: 6.5 },
      pins: [[-39.5, -20, 2]], fill: [24, -43, 2],
    },
    brute: {
      game: GAME.brute, rise: 0, dip: 7, sway: 4, ox: -13, lw: 0.82, dome: { rx: 47, top: -180, wide: -130, bw: 40, bot: -90 },
      outer: { root: [30, -98], knee: [58, -58], foot: 64, sink: 7, r0: 17, r1: 7, hook: 21, up: 21, back: 4, ease: 0.85 },
      inner: { root: [12, -94], knee: [19, -52], foot: 18, sink: 5, r0: 15, r1: 6, hook: 14, up: 8, back: -2, ease: 0.85 },
      flat: 14, tuck: 5, seam: 0.56, seamW: 4.5,
      antenna: { pts: [[14, -172], [22, -192], [42, -192]], ball: 9.5, w: 7 },
      eye: { v: -127, r: 24, lid: 0.9 }, spots: 1.1, mouth: { d: 14, rx: 7, ry: 5 }, collar: true,
      hand: [199, 159], weapon: { pts: [[-50, -14], [-34, 28], [2, 38], [30, 18], [25, -14], [0, 0]], r0: 17, r1: 8 },
      pins: [[0, -36, 3], [0, -31, 3]], fill: null,
    },
    king: {
      game: GAME.giant, rise: 5, dip: 8, sway: 4, ox: -9, lw: 0.85, dome: { rx: 78, top: -166, wide: -110, bw: 68, bot: -70 },
      outer: { root: [44, -84], knee: [66, -40], foot: 61, sink: 9, r0: 24, r1: 8, hook: 36, up: 31, back: 3, ease: 0.62 },
      inner: { root: [16, -78], knee: [21, -44], foot: 19, sink: 6, r0: 16.5, r1: 7, hook: 13, up: 7, back: -2, ease: 0.85 },
      flat: 22, tuck: 6, seam: 0.46, seamW: 4.5,
      antenna: { pts: [[64, -136], [88, -146], [93, -174]], ball: 10.5, w: 8 },
      eye: { v: -109, r: 32, lid: 1 }, spots: 1.1, mouth: { d: 14, rx: 11, ry: 6 },
      spotAt: [[0.7, 0.42, 0.08], [0.84, 0.14, 0.055], [0.62, 0.1, 0.045]], shine: [-0.7, 0.3], crown: [-152, 112, 41],
      hand: [199, 159], weapon: { pts: [[-46, -22], [-34, 30], [2, 42], [28, 22], [25, -14], [0, 0]], r0: 22, r1: 9 },
      pins: [[-46, -28, 4], [0, -31, 2]], fill: [30, -27, 4.5],
      patch: [[-29, -23], [-11.5, -19.5], [-15, -12], [-18, -3], [-18, 7], [-27, 7]],
    },
  };
  const CUT = 0.66;                             // the share of the weapon tentacle that belongs to the body
  const JOIN = 20;                              // circles painted over in skin before that cut (see curl())
  const STEP = 2;                               // px between two circles of a tentacle

  /* ------------------------------------------------------------------ the squids: the parts */
  // The smooth line of kit.path.curve through pts, as points: quadratic pieces through the middles of the control points.
  function smooth(pts) {
    const n = pts.length, out = [pts[0]];
    if (n < 3) return pts.slice();
    let a = pts[0];
    for (let i = 1; i < n - 1; i++) {
      const q = pts[i], b = i === n - 2 ? pts[n - 1] : [(q[0] + pts[i + 1][0]) / 2, (q[1] + pts[i + 1][1]) / 2];
      for (let k = 1; k <= 16; k++) {
        const t = k / 16, u = 1 - t;
        out.push([u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1]]);
      }
      a = b;
    }
    return out;
  }
  // A tapered tentacle as circles [x, y, r] about every STEP px along that line, r0 at the root to r1 at the tip.
  function tube(pts, r0, r1, ease) {
    const p = smooth(pts), len = [0];
    for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const total = len[len.length - 1], n = Math.max(2, Math.floor(total / STEP)), out = [];
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const d = (total * i) / n;
      while (j < p.length - 2 && len[j + 1] < d) j++;
      const u = Math.min(1, (d - len[j]) / Math.max(1e-6, len[j + 1] - len[j]));
      out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u, r0 + (r1 - r0) * Math.pow(i / n, ease || 1)]);
    }
    return out;
  }
  // The build of a run of circles, for kit.union and kit.shape.
  function run(t) { return (q) => { for (const c of t) K.path.circle(q, c[0], c[1], c[2]); }; }
  // The dome: half an ellipse over the top, then in to the hem on both sides, the hem sagging a little.
  function dome(x, y, d) {
    return (q) => {
      const vp = y + d.wide + 0.55 * (d.bot - d.wide);
      q.moveTo(x - d.rx, y + d.wide);
      q.ellipse(x, y + d.wide, d.rx, d.wide - d.top, 0, Math.PI, Math.PI * 2);
      q.quadraticCurveTo(x + 1.02 * d.rx, vp, x + d.bw, y + d.bot);
      q.quadraticCurveTo(x, y + d.bot + 14, x - d.bw, y + d.bot);
      q.quadraticCurveTo(x - 1.02 * d.rx, vp, x - d.rx, y + d.wide);
      q.closePath();
    };
  }
  function antennae(ctx, x, y, a, sway) {
    for (const sd of [-1, 1]) {
      const [r, b, t] = a.pts, tx = x + sd * t[0] + sway, ty = y + t[1];
      K.line(ctx, [[x + sd * r[0], y + r[1]], [x + sd * b[0] + 0.3 * sway, y + b[1]], [tx, ty]], 'ink', a.w, { smooth: true });
      K.glow(ctx, tx, ty, a.ball, { core: 0.5, lw: 0.42 });
    }
  }
  // The tentacles on the ground, each a tube: the outer ones (only the left one on a pose), then the inner ones.
  function feet(w, ux, by, gx, F, s, pose) {
    const leg = (sd, o, outer) => {
      const d = s === 0 ? sd : s;                       // the way the tip curls: 1 right, -1 left
      const lift = s !== 0 && (outer ? sd === -s : sd === s) ? 10 : 0;
      let { foot, hook, up, back } = o;
      if (s === 0) foot -= outer ? (pose ? 9 : 4) : 0;
      else if (d === sd) foot -= outer ? w.tuck : 0;
      else if (outer) { foot += w.flat; hook *= 0.45; up *= 0.25; back = -2; }
      else foot += 0.75 * hook;
      const fx = gx + sd * foot, y = F - o.r1 - lift - o.sink;
      return tube([[ux + sd * o.root[0], by + o.root[1]], [ux + sd * o.knee[0], by + o.knee[1]], [fx - 2 * d, y + 4],
        [fx + d * hook, y + 5], [fx + d * (hook + 3), y - 0.6 * up], [fx + d * (hook - back), y - up]], o.r0, o.r1, o.ease);
    };
    const out = [leg(-1, w.outer, true)];
    if (!pose) out.push(leg(1, w.outer, true));
    return out.concat([leg(-1, w.inner, false), leg(1, w.inner, false)]);
  }
  // The end of the weapon tentacle t from circle k on, over the body: its own outline, then the join painted over in skin
  // (JOIN circles back: as far as the curl's outline can reach over the tentacle on the inside of the bend).
  function curl(ctx, t, k, lw) {
    K.union(ctx, 'skin', [run(t.slice(k))], { lw });
    K.shape(ctx, 'skin', run(t.slice(Math.max(0, k - JOIN), k + 2)), { noStroke: true });
  }
  // The Brute's collar: the plate band, the line along it and the lime diamond; pts, line and gem are absolute points.
  function collar(ctx, pts, line, gem, o) {
    K.blob(ctx, pts, 'plate', { lw: o.lw });
    K.line(ctx, line, 'plateDark', o.w, { smooth: true });
    K.poly(ctx, gem, 'lime', { lw: o.edge / P.LINE });
  }
  // The king's crown, w x h, standing on (x, y).
  function crown(ctx, x, y, w, h) {
    K.shape(ctx, 'lime', (q) => {
      K.path.poly(q, [[x - 0.42 * w, y], [x - 0.5 * w, y - 0.78 * h], [x - 0.22 * w, y - 0.42 * h], [x, y - h],
        [x + 0.22 * w, y - 0.42 * h], [x + 0.5 * w, y - 0.78 * h], [x + 0.42 * w, y]], true);
      q.quadraticCurveTo(x, y + 0.2 * h, x - 0.42 * w, y);
      q.closePath();
    }, { lw: 0.8 });
    K.poly(ctx, [[x - 0.36 * w, y - 0.2 * h], [x - 0.42 * w, y - 0.56 * h], [x - 0.26 * w, y - 0.3 * h]], 'limeLight', { noStroke: true });
    K.poly(ctx, [[x - 6, y - 0.42 * h], [x, y - 0.78 * h], [x + 4, y - 0.42 * h]], 'limeLight', { noStroke: true });
    K.line(ctx, [[x - 0.38 * w, y - 0.08 * h], [x, y + 0.04 * h], [x + 0.38 * w, y - 0.08 * h]], 'limeDark', 4, { smooth: true });
  }

  /* ------------------------------------------------------------------ the squids: the build all three share */
  function squid(ctx, c, kind, pose) {
    const w = WALKERS[kind], d = w.dome, e = w.eye;
    const bare = c.bare === true;                      // test pictures only (slots-aliens.js): no collar, no crown
    const collared = !!w.collar && !bare;
    const s = pose ? 0 : strideOf(c);
    const F = num(c.feet, w.game.feet), bx = num(c.centre && c.centre.x, c.w / 2) + w.game.dx;
    const ux = bx + (pose ? w.ox : w.sway * s), gx = bx + (pose ? w.ox : 0);
    const by = F - w.rise + (!pose && s === 0 ? w.dip : 0);
    const A = (pts) => at(ux, by, pts);
    antennae(ctx, ux, by, w.antenna, -6 * s);
    // the trooper's short tentacle holding the shield
    const sh = [ux - 66, by - 92 + 4 * s];
    if (kind === 'trooper') K.union(ctx, 'skin', [run(tube(A([[-30, -72], [-52, -68]]).concat([sh]), 11, 9))], { lw: w.lw });
    // the body: the tentacles, the weapon tentacle's first part and the dome as one shape (under a collar the dome is in front,
    // on its own)
    const legs = feet(w, ux, by, gx, F, s, pose);
    const h = handOf(c, w.hand[0], w.hand[1]);
    const arm = pose ? tube(at(h[0], h[1], w.weapon.pts), w.weapon.r0, w.weapon.r1) : [];
    const cut = Math.floor(arm.length * CUT);
    const low = legs.map(run);
    if (pose) low.push(run(arm.slice(0, cut + 2)));
    if (s !== 0) for (const [x, v, r] of w.pins) K.circle(ctx, gx + x * s, F + v, r, 'ink', { noStroke: true });
    if (collared) {
      K.union(ctx, 'skin', low, { lw: w.lw });
      K.union(ctx, 'skin', [dome(ux, by, d)], { lw: w.lw });
    } else K.union(ctx, 'skin', low.concat([dome(ux, by, d)]), { lw: w.lw });
    if (pose && w.fill) K.circle(ctx, gx + w.fill[0], F + w.fill[1], w.fill[2], 'skin', { noStroke: true });
    if (pose && w.patch) K.poly(ctx, at(h[0], h[1], w.patch), 'skin', { noStroke: true });
    // the shine, the spots, the dark line down each tentacle
    const dh = d.wide - d.top;
    const [shx, shv] = w.shine || [-0.52, 0.55];
    K.ellipse(ctx, ux + shx * d.rx, by + d.wide - shv * dh, 0.2 * d.rx, 0.1 * d.rx, 'skinLight', { noStroke: true, rot: -0.7 });
    if (w.spots) {
      for (const [x, v, r] of w.spotAt || [[0.5, 0.62, 0.085], [0.68, 0.34, 0.06], [0.3, 0.8, 0.05]]) {
        K.circle(ctx, ux + x * d.rx, by + d.wide - v * dh, r * d.rx * w.spots, 'skinDark', { noStroke: true });
      }
    }
    for (const t of legs) K.line(ctx, t.slice(Math.floor(t.length * 0.3), Math.floor(t.length * w.seam)), 'skinDark', w.seamW);
    // the eye and the pose's open mouth
    K.eye(ctx, ux + (pose ? 3 : 0), by + e.v, e.r, { lid: e.lid, look: pose ? { x: 0.6, y: 0 } : { x: 0, y: 0.1 } });
    if (pose) K.ellipse(ctx, ux + 3, by + e.v + e.r + w.mouth.d, w.mouth.rx, w.mouth.ry, 'ink', { noStroke: true });
    if (collared) {
      collar(ctx, A([[-64, -112], [-30, -97], [30, -97], [64, -112], [60, -84], [24, -71], [-24, -71], [-60, -84]]),
        A([[-46, -90], [0, -77], [46, -90]]), A([[0, -97], [9, -84], [0, -71], [-9, -84]]), { lw: 0.8, w: 5, edge: 5 });
    }
    if (w.crown && !bare) crown(ctx, ux, by + w.crown[0], w.crown[1], w.crown[2]);
    if (pose) curl(ctx, arm, cut, w.lw);
    if (kind === 'trooper') shield(ctx, sh[0], sh[1], 28, -0.1);
  }

  /* ------------------------------------------------------------------ the weapons, alone, pointing up, grip middle on c.pivot */
  function baton(ctx, c) {
    const [x, y] = pivotOf(c);
    // round 3: long again (round 1's length; round 2's stub lost), but the glowing part is a light TUBE, not a pointed blade:
    // a lime capsule 32 wide (a little wider than the grip) from y-132 to y-40 with a rounded end, a pale core stripe, a flat
    // translucent halo round it, set in a metal emitter cup; below, the metalDark grip with two lime bands and a pommel.
    const tube = (q, d) => K.path.rrect(q, x - 16 - d, y - 132 - d, 32 + 2 * d, 92 + 2 * d, 16 + d);
    K.shape(ctx, 'lime', (q) => tube(q, 7), { noStroke: true, alpha: 0.3 });
    K.shape(ctx, 'lime', (q) => tube(q, 0), { noStroke: true });
    K.rrect(ctx, x - 9, y - 124, 12, 74, 6, 'limeLight', { noStroke: true });
    K.shape(ctx, null, (q) => tube(q, 0), { lw: 0.6 });
    // the grip with two lime bands, the pommel
    K.rrect(ctx, x - 14, y - 30, 28, 60, 8, 'metalDark', { lw: 0.6 });
    K.line(ctx, [[x - 7, y - 24], [x - 7, y + 24]], 'metal', 3);
    K.rrect(ctx, x - 16, y - 16, 32, 8, 3, 'lime', { lw: 0.4 });
    K.rrect(ctx, x - 16, y + 6, 32, 8, 3, 'lime', { lw: 0.4 });
    K.rrect(ctx, x - 17, y + 28, 34, 11, 5, 'metal', { lw: 0.6 });
    // the emitter cup holding the tube
    K.rrect(ctx, x - 21, y - 50, 42, 22, 7, 'metal', { lw: 0.6 });
    K.line(ctx, [[x - 13, y - 44], [x + 4, y - 44]], 'metalLight', 3);
  }
  function hammer(ctx, c, king) {
    const [x, y] = pivotOf(c);
    const hw = king ? 72 : 60, hh = king ? 42 : 36, hy = y - (king ? 128 : 124), cr = king ? 19 : 15;
    // the shaft, its collar under the head, the wrapped grip and the pommel
    K.rrect(ctx, x - 11, hy + hh - 4, 22, y + 30 - (hy + hh - 4), 6, 'metalDark', { lw: 0.6 });
    if (king) {
      K.rrect(ctx, x - 15, y - 54, 30, 9, 3, 'plate', { lw: 0.45 });
      K.rrect(ctx, x - 15, hy + hh + 22, 30, 9, 3, 'plate', { lw: 0.45 });
    }
    K.rrect(ctx, x - 14, y - 28, 28, 56, 6, 'suit', { lw: 0.6 });
    for (let d = -20; d <= 20; d += 10) K.line(ctx, [[x - 10, d + y + 3], [x + 10, d + y - 3]], 'suitDark', 3);
    K.rrect(ctx, x - 16, y + 28, 32, 12, 5, 'metal', { lw: 0.6 });
    K.rrect(ctx, x - 18, hy + hh - 2, 36, 12, 4, 'metal', { lw: 0.6 });
    // the blocky grey-steel head with its plate striking faces (round 3: back to round 1's colours, which the blind pick chose)
    K.rrect(ctx, x - hw, hy - hh, 2 * hw, 2 * hh, 10, 'metal');
    K.line(ctx, [[x - hw + 22, hy - hh + 9], [x + hw - 22, hy - hh + 9]], 'metalLight', 5);
    for (const d of [-1, 1]) {
      const fx = d < 0 ? x - hw - 6 : x + hw - 16;
      K.rrect(ctx, fx, hy - hh - 6, 22, 2 * hh + 12, 7, 'plate', { lw: 0.8 });
      K.line(ctx, [[fx + 7, hy - hh + 4], [fx + 7, hy + hh - 4]], 'plateLight', 4);
    }
    // the lime diamond core in its socket
    K.poly(ctx, [[x, hy - cr * 1.3 - 9], [x + cr + 8, hy], [x, hy + cr * 1.3 + 9], [x - cr - 8, hy]], 'metalDark', { lw: 0.6 });
    K.glow(ctx, x, hy, cr, { shape: 'diamond', squash: 1.3, core: 0.45 });
  }

  /* ------------------------------------------------------------------ the icon: the king's head on a tile of your colour */
  function icon(ctx, c) {
    const W = num(c.w, 256), H = num(c.h, 256), x = W / 2;
    const tile = (q) => K.path.rrect(q, 16, 16, W - 32, H - 32, 44);
    K.shape(ctx, 'you', tile);
    ctx.save();
    ctx.beginPath(); tile(ctx); ctx.clip();
    K.circle(ctx, x, 132, 96, 'youLight', { noStroke: true });
    // the antennae at the sides of the head, then the tops of four tentacles and the dome as one shape, its shine and spots, the
    // dark line down each tentacle, the eye and the crown
    antennae(ctx, x, 0, { pts: [[70, 104], [94, 98], [92, 62]], ball: 13, w: 9 }, 0);
    const tops = [];
    for (const sd of [-1, 1]) {
      for (const [a, b, d, r0, r1] of [[58, 82, 96, 30, 24], [20, 27, 30, 24, 20]]) {
        tops.push(tube([[x + sd * a, 186], [x + sd * b, 218], [x + sd * d, 262]], r0, r1));
      }
    }
    K.union(ctx, 'skin', tops.map(run).concat([dome(x, 0, { rx: 86, top: 66, wide: 134, bw: 78, bot: 190 })]), { lw: 0.95 });
    K.ellipse(ctx, x - 62, 118, 15, 7.5, 'skinLight', { noStroke: true, rot: -0.9 });
    for (const [dx, y, r] of [[62, 104, 7.5], [73, 124, 5], [55, 122, 4]]) K.circle(ctx, x + dx, y, r, 'skinDark', { noStroke: true });
    for (const t of tops) K.line(ctx, t.slice(Math.floor(t.length * 0.3), Math.floor(t.length * 0.62)), 'skinDark', 6);
    K.eye(ctx, x, 138, 40, { lid: 1, look: { x: 0, y: 0.1 } });
    crown(ctx, x, 86, 134, 58);
    ctx.restore();
    K.shape(ctx, null, tile);
  }

  /* ------------------------------------------------------------------ registration */
  for (const f of [1, 2, 3]) {
    P.define('grunt_walk_' + f, (ctx, c) => squid(ctx, c, 'trooper', false));
    P.define('brute_walk_' + f, (ctx, c) => squid(ctx, c, 'brute', false));
    P.define('giant_walk_' + f, (ctx, c) => squid(ctx, c, 'king', false));
  }
  P.define('grunt_pose', (ctx, c) => squid(ctx, c, 'trooper', true));
  P.define('brute_pose', (ctx, c) => squid(ctx, c, 'brute', true));
  P.define('giant_pose', (ctx, c) => squid(ctx, c, 'king', true));
  P.define('grunt_weapon', (ctx, c) => baton(ctx, c));
  P.define('brute_weapon', (ctx, c) => hammer(ctx, c, false));
  P.define('giant_weapon', (ctx, c) => hammer(ctx, c, true));
  P.define('icon', (ctx, c) => icon(ctx, c));
})(globalThis);
