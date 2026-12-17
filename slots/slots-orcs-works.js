/* Tower slots (concept sheet 7): slots-orcs-works.js, the Orcs pack's gate, catapult and dart. Plan .plans/ltw-slots-orcs-pack.md,
   step 6. A classic script, loaded by packs.html last of the four Orcs scripts. It registers, through TWC.orcsPack.define, the
   drawers of gate_whole, gate_75, gate_50, gate_25 and gate_broken (a wide low palisade in five states), tower_idle, tower_fire_1 and
   tower_fire_2 (the catapult seen from behind), dart (a rock flying straight up) and flag (the D'Orks' war banner for the pack
   page's Rally flag cell, plan .plans/ltw-pack-flag-and-check-cleanup.md Contract F3), drawn with TWC.orcsPack.kit to contracts C
   and D (kinds 6, 7 and 8). The drawer contract and the kit are documented in slots-orcs.js's header. Checked by
   tools/check-orcs.mjs. Loading it only registers drawers; it draws nothing until a drawer is called. No random numbers: every
   crack, break, gap, splinter and rock comes from the fixed tables below, so the five gate states stay one family.

   WORKING NOTES (sheet pixels, cell-local; cx is the cell's middle, b is c.feet)
   GATE (768 x 256, b 204, cx 384). The game's wall is x 170 to 598, y 90 to 204; the picture covers it and reaches wider with its
     end towers (x 92 to 676), as Toybox's end towers do. The plan fixes a wide low wall (about 3 : 1), so no near-square door.
     Round 2 (the round 1 critic: "a long low fence"; towers hidden under banner boxes, no door, damage too faint) rebuilt it as:
     - 2 end towers, centres cx -/+ 226 (x 158, 610): a bundle of three logs w 44 with 46-tall shaved points at -44, 0, +44, the
       middle one 184 tall (top y 20) and in front, the others 164 and 172 (outer lower); an iron band round the bundle at y 82
       to 98 (148 wide); a red banner 88 wide, 86 tall (y 88 to 174, notch tip y 153), skull 50 at y 128, hanging from that band
       on the tower's front, so log shows both sides (22 px), above (the points) and below (y 174 to 204).
     - palisade: two logs w 36 (points 40) each side, at cx -/+ 142 and -/+ 106, 140 and 146 tall (tops y 64 and 58).
     - the door: pointed posts w 30 at cx -/+ 73, 180 tall (top y 24); a lintel plank x cx -/+ 98, y 52 to 74; two leaves of
       three vertical planks, 58 wide each, y 72 to 204, a dark seam between them, two heavy iron bands per leaf (y 96 and
       162, 18 tall, 3 rivets), a ring handle on each leaf by the seam (y 130).
     - damage (DAMAGE[stage]) shows on the door first: under 75% bold cracks across the left leaf, a split plank on the right,
       a chipped tower point; under 50% the left leaf smashed (a dark jagged hole with light splintered edges), its upper band
       bent into it, a broken plank at the base, the right banner torn; under 25% the doorway dark and open with stubs and a
       hanging piece, the lintel cracked and tilted, a palisade log leaning on the door post, a broken tower log, both banners
       torn, planks, rocks and splinters at the base. Stage 4 is PILE (unchanged from round 1, which read well): stumps, two
       leaning logs, two lying logs, bent band pieces, both banners fallen (BAN_FALLEN, 112 x 116), rubble.
   TOWER (256, b 219, cx 128), round 3 (the round 2 critic: "a bone totem cart": no wooden arm, no A-frame, crossed bones it
     did not want, frames barely different; the orchestrator ruled the arm is wood, bones are accents only):
     - base beam (plank) y 178 to 200, x 52 to 204; wheels at cx -/+ 70, y 192, 20 x 28 with an iron hub (kept, read clear).
     - A-frame (FRAME): two wooden beams 16 wide leaning in from behind the wheels (cx -/+ 70, y 185) to (cx -/+ 26, y 89), open
       inside; a crossbar 16 wide at y 101 (cx -/+ 46) with rope at the joints (cx -/+ 31.5); an iron hub on the pivot (cx, 101).
     - arm (ARM): a wooden beam 14 wide from the pivot to a wooden cup. Idle: pulled back toward the viewer, cup low and large
       (y 171, 28 x 15) in front of the frame's lower half, a big rock (r 20, about 45 px across) in it. Firing 1: swung up, cup
       at y 54 above the frame's top, empty, the rock (r 13) in the air at y 27. Firing 2: coming to rest, cup at y 76 just above
       the crossbar, empty, three motion lines above (y 31 to 59).
     - a small pile of three rocks on the base in front, in place of the loose bone of rounds 1 to 3 (plan ltw-slots-humans-orcs.md,
       contract C): rock(cx - 12, b - 10, r 10, shape 1) and rock(cx + 11, b - 9, r 9, shape 2) side by side, rock(cx - 1, b - 24,
       r 8, shape 3) on top, drawn before the wheels. Seen from behind, left and right alike.
   DART (256), since the plan ltw-slots-humans-orcs.md (contract C) a rock: the tip is kit.GAME.dart.tip (128, 62). One rock, radius
     33, shape 0, centre (128, 95) (33 below the tip), so its fill's top sits at about y 62.8 (computed from the shape factors: the
     smooth outline passes through the midpoints of the corner points, not through them); three short grey streaks behind it
     (below, 6 wide): x 112 from y 138 to 158, x 128 from y 144 to 170, x 144 from y 138 to 158. No bone, no feathers.
   Round 1 was drawn blind; the critic called the catapult and the dart "the same thing" (leave them as they are) and the gate not.
   Round 2 rebuilt the gate only, again without launching anything; reach by tools/check-orcs.mjs --report (its recorded boxes: the
     drawing's corner points widened by half the outline, an over-estimate for curves; no capture was made for the rock change):
     gates whole to 25% x 81 to 687, y 14 to 213; destroyed x 113 to 661, y 43 to 219; tower x 32 to 224, y 12 (firing 1's rock),
     28 (firing 2) or 74 (idle) to 226 (the wheels; the rock pile's own bottom is computed at about 222: centre y 209 plus 11.2 for
     the largest shape factor 1.08 on r 10 times 1.15 times 0.9, plus half the 4.3 outline); dart, a rock (measured by the report,
     the rock change was made without a capture): x 86 to 170, y 54.7 (the top corner point 59.5 less half the 9.6 outline) to 173
     (the middle streak's end 170 plus its round cap); the rock's fill lies inside x 90.8 to 165.2 and y 62.8 to 130.2, computed
     from the shape factors (the widest corner point is 128 -/+ 37.2, the lowest 95 + 35.2) and not measured.
   Round 2's critic called the gate and the dart "the same thing" (leave them; only the under-75% cracks were made bolder,
     ink 10 and 8 px instead of 6 and 5) and the catapult not; round 3 rebuilt the catapult (above), again without launching.
   Things to try if a critic finds a gap: a bigger banner (BAN_TOWER, keep it narrower than the tower), the door wider
     (DOOR.half, then DOOR.post and PAL), more damage per stage (DAMAGE), the catapult's frame wider (FRAME), its cups (ARM).
*/
(function (g) {
  'use strict';
  const TWC = g.TWC;
  const O = TWC && TWC.orcsPack;
  if (!O || typeof O.define !== 'function' || !O.kit) return;
  const K = O.kit;
  const PI = Math.PI;

  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ------------------------------------------------------------------ small pieces drawn here (the kit has no rock or banner) */
  // Rock shapes: a radius factor for each of eight corners, picked by index, so rocks differ without random numbers.
  const ROCK = [
    [1.0, 0.86, 1.05, 0.92, 1.0, 0.88, 1.06, 0.9],
    [0.94, 1.05, 0.86, 1.0, 0.92, 1.08, 0.88, 1.0],
    [1.06, 0.92, 0.98, 0.84, 1.04, 0.94, 0.9, 1.02],
    [0.9, 1.0, 1.06, 0.9, 0.86, 1.0, 1.04, 0.94],
  ];
  function rock(ctx, x, y, r, k) {
    const f = ROCK[Math.abs(k | 0) % ROCK.length];
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + 0.2;
      pts.push([x + Math.cos(a) * r * 1.15 * f[i], y + Math.sin(a) * r * 1.15 * f[i] * 0.9]);
    }
    K.blob(ctx, pts, 'rock', { lw: clamp(r / 28, 0.35, 0.8) });
    K.ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.32, r * 0.18, 'rockLight', { rot: -0.4, noStroke: true });
    if (r > 12) K.line(ctx, [[x + r * 0.15, y + r * 0.1], [x + r * 0.42, y + r * 0.3]], 'rockDark', Math.max(2, r * 0.12));
  }
  // A thin wooden splinter, length len, centred on x, y and turned by a.
  function splinter(ctx, x, y, len, a) {
    K.at(ctx, x, y, a, 1, () => {
      K.poly(ctx, [[-len / 2, -4], [len / 2, 0], [-len / 2, 4], [-len * 0.3, 0]], 'woodLight', { lw: 0.35 });
    });
  }
  // A crack down a log, from y0 above the feet line (default 72) down 34 px.
  function crack(ctx, x, b, y0) {
    const t = b + num(y0, -72);
    K.line(ctx, [[x - 5, t], [x + 6, t + 11], [x - 4, t + 22], [x + 5, t + 34]], 'ink', 5);
  }
  // Rope lashed across a joint: two short crossing wraps.
  function rope(ctx, x, y, s) {
    s = num(s, 1);
    K.thick(ctx, [[x - 9 * s, y - 10 * s], [x + 9 * s, y + 10 * s]], 'rope', 6 * s, { lw: 0.3 });
    K.thick(ctx, [[x + 9 * s, y - 10 * s], [x - 9 * s, y + 10 * s]], 'rope', 6 * s, { lw: 0.3 });
  }

  /* ------------------------------------------------------------------ the banner */
  // A red banner with a swallow-tail bottom and a white skull. x its middle, top its top edge, B its size (BAN_TOWER hangs on a
  // tower's front, BAN_FALLEN lies on the destroyed pile; the TEAR shapes are drawn at 112 x 116 and scaled to B). tear: 0 whole,
  // 1 the outer tail ripped off, 2 ragged on both sides with a hole. side 1 tears the right (outer for the right banner), -1 the
  // left. rod: an iron rod across its top (the fallen ones keep theirs; on a tower the tower's iron band holds it).
  const BAN_TOWER = { w: 88, h: 86, skull: 50, skullAt: 0.465 };
  const BAN_FALLEN = { w: 112, h: 116, skull: 64, skullAt: 48 / 116 };
  const TEAR = [
    [[-56, 0], [56, 0], [56, 116], [0, 88], [-56, 116]],
    [[-56, 0], [56, 0], [56, 62], [44, 70], [52, 80], [38, 92], [26, 84], [0, 88], [-56, 116]],
    [[-50, 0], [56, 0], [56, 52], [42, 60], [50, 70], [30, 80], [18, 74], [4, 96], [-14, 84], [-30, 104], [-44, 92], [-56, 98],
      [-56, 64], [-46, 56], [-56, 46]],
  ];
  function banner(ctx, x, top, tear, side, B, rod) {
    const t = clamp(tear | 0, 0, 2), sd = side < 0 ? -1 : 1;
    const kx = B.w / 112, ky = B.h / 116;
    const P = (px, py) => [x + px * kx * sd, top + py * ky];
    K.poly(ctx, TEAR[t].map((p) => P(p[0], p[1])), 'red');
    // a dark hem under the top and a light fold down the inner side
    K.line(ctx, [P(-46, 12), P(46, 12)], 'redDark', 6);
    K.line(ctx, [P(-40, 20), P(-40, t === 2 ? 50 : 96)], 'redLight', 6);
    if (t >= 1) K.line(ctx, [P(30, 34), P(40, 52), P(34, 60)], 'redDark', 4);
    if (t === 2) { const hp = P(-32, 86); K.ellipse(ctx, hp[0], hp[1], 8 * kx, 6 * ky, 'woodDark', { lw: 0.4 }); }
    K.skull(ctx, x, top + B.h * B.skullAt, B.skull, { fill: 'boneLight', lw: 0.6 });
    if (rod) K.band(ctx, x - 62, top - 7, 124, 14, { rivets: 0, lw: 0.6 });
  }

  /* ------------------------------------------------------------------ the gate */
  // Everything as offsets from cx (the cell's middle) and b (the feet line). Left to right: tower, two palisade logs, door post,
  // the two door leaves under a lintel, door post, two palisade logs, tower.
  // End towers: a bundle of three thick sharpened logs (offsets -44, 0, +44 from the tower's middle; the middle one tallest and in
  // front), an iron band round the bundle at b - 122, the banner hanging from that band on the tower's front, narrower and shorter
  // than the tower so log shows on both sides, above (the points) and below.
  const TOWERS = [{ dx: -226, h: [164, 184, 172] }, { dx: 226, h: [172, 184, 164] }];
  const TOWER = { w: 44, tip: 46, off: [-44, 0, 44], order: [0, 2, 1], band: -122, bandH: 16, bandW: 148, banner: -116 };
  const PAL = [{ dx: -142, h: 140 }, { dx: -106, h: 146 }, { dx: 106, h: 146 }, { dx: 142, h: 140 }];
  const PAL_W = 36, PAL_TIP = 40;
  // The door: two leaves of three vertical planks, 58 wide each, from b - 132 to b; pointed posts 30 wide at -/+ 73, 180 tall;
  // a lintel plank across the posts' shoulders; two heavy iron bands on each leaf; a ring handle on each leaf by the seam.
  const DOOR = { half: 58, top: -132, post: 73, postW: 30, postH: 180, postTip: 30, lintel: [-98, -152, 196, 22], bands: [-108, -42], bandH: 18 };
  // Damage, per stage 0 to 3 (stage 4 is pile()). towers: per tower, per log (offsets -44, 0, +44): 'ok', 'chip', 'crack' (low,
  // under the banner), { broken: height }. pal: per palisade log: 'ok', 'chip', 'crack', 'chip+crack', 'lean'. door: 'whole',
  // 'cracked' (bold cracks across the left leaf, a split plank on the right), 'holed' (the left leaf smashed through, its upper
  // band bent, the split plank), 'open' (both leaves gone but for stubs and a hanging piece, the opening dark, the lintel cracked).
  // planks: [dx, dy, w, h, angle] broken planks lying at the base; rocks: [dx, dy, r, shape]; splinters: [dx, dy, length, angle].
  const DAMAGE = [
    { // whole
      towers: [['ok', 'ok', 'ok'], ['ok', 'ok', 'ok']], pal: ['ok', 'ok', 'ok', 'ok'], door: 'whole', tear: [0, 0],
      planks: [], rocks: [], splinters: [],
    },
    { // under 75%: bold cracks across the left leaf, a split plank, a chipped tower point
      towers: [['ok', 'chip', 'ok'], ['ok', 'ok', 'ok']], pal: ['ok', 'ok', 'ok', 'ok'], door: 'cracked', tear: [0, 0],
      planks: [], rocks: [], splinters: [[-74, -58, 18, 0.5], [34, -5, 16, 0.2]],
    },
    { // under 50%: the left leaf smashed with a jagged hole, a bent band, the right banner torn
      towers: [['ok', 'chip', 'ok'], ['ok', 'ok', 'chip']], pal: ['ok', 'crack', 'ok', 'crack'], door: 'holed', tear: [0, 1],
      planks: [[-100, -16, 50, 14, -0.2]], rocks: [[-58, -4, 7, 2], [40, -4, 6, 1]],
      splinters: [[-76, -66, 18, 0.5], [-40, -6, 18, 0.15], [-10, -5, 14, -0.3], [28, -5, 16, 0.25]],
    },
    { // under 25%: a wide jagged gap with stubs, a leaning palisade log, both banners torn, debris at the base
      towers: [['ok', 'chip', 'crack'], ['crack', 'ok', { broken: 128 }]], pal: ['crack', 'chip+crack', 'lean', 'ok'], door: 'open',
      tear: [1, 2],
      planks: [[-44, -20, 60, 14, 0.18], [8, -18, 50, 14, -0.3]],
      rocks: [[-30, -5, 11, 0], [36, -6, 12, 1], [72, -4, 9, 2], [-86, -4, 9, 3], [2, -3, 8, 2], [-170, -4, 8, 1], [180, -4, 9, 0]],
      splinters: [[-52, -36, 22, 0.6], [46, -46, 18, -0.7], [12, -64, 16, 0.4], [-112, -6, 18, 0.1], [114, -5, 16, -0.2]],
    },
  ];
  // One upright log in a state. crackY: where a crack starts, from b (the towers crack low, under their banners).
  function gateLog(ctx, x, b, w, h, tip, s, knot, crackY) {
    if (s && typeof s === 'object') {
      K.log(ctx, x, b, w, s.broken, { broken: true, knot });
      return;
    }
    const str = typeof s === 'string' ? s : 'ok';
    K.log(ctx, x, b, w, h, { tip, chip: str.indexOf('chip') >= 0, knot });
    if (str.indexOf('crack') >= 0) crack(ctx, x, b, crackY);
  }
  function tower(ctx, cx, b, T, states, tear, side) {
    const tc = cx + T.dx;
    for (const k of TOWER.order) gateLog(ctx, tc + TOWER.off[k], b, TOWER.w, T.h[k], TOWER.tip, states[k], k === 1, -40);
    banner(ctx, tc, b + TOWER.banner, tear, side, BAN_TOWER, false);
    K.band(ctx, tc - TOWER.bandW / 2, b + TOWER.band, TOWER.bandW, TOWER.bandH, { rivets: 4 });
  }
  // A door leaf of three vertical planks, top left x0, y0.
  function leaf(ctx, x0, y0, w, h) {
    K.rrect(ctx, x0, y0, w, h, 3, 'wood', { noStroke: true });
    for (let i = 0; i < 3; i++) K.line(ctx, [[x0 + (w * i) / 3 + 6, y0 + 8], [x0 + (w * i) / 3 + 6, y0 + h - 10]], 'woodLight', 4);
    for (let i = 1; i < 3; i++) K.line(ctx, [[x0 + (w * i) / 3, y0 + 4], [x0 + (w * i) / 3, y0 + h - 4]], 'woodDark', 4);
    K.rrect(ctx, x0, y0, w, h, 3, null, { lw: 0.7 });
  }
  // A jagged piece of a leaf (a stub or a hanging piece), points as offsets from cx, b, with its plank lines.
  function shard(ctx, cx, b, pts, lines) {
    K.poly(ctx, pts.map((p) => [cx + p[0], b + p[1]]), 'wood', { lw: 0.7 });
    for (const l of lines) K.line(ctx, l.map((p) => [cx + p[0], b + p[1]]), 'woodDark', 4);
  }
  function doorBand(ctx, cx, b, side, y) {
    K.band(ctx, side < 0 ? cx - 60 : cx + 3, b + y, 57, DOOR.bandH, { rivets: 3 });
  }
  function handle(ctx, x, y) {
    K.stud(ctx, x, y, 5);
    K.circle(ctx, x, y + 11, 8, null, { stroke: 'ironDark', lw: 0.4 });
  }
  function door(ctx, cx, b, kind) {
    const H = DOOR.half, y0 = b + DOOR.top, h = -DOOR.top;
    gateLog(ctx, cx - DOOR.post, b, DOOR.postW, DOOR.postH, DOOR.postTip, 'ok', false);
    gateLog(ctx, cx + DOOR.post, b, DOOR.postW, DOOR.postH, DOOR.postTip, 'ok', true);
    if (kind === 'open') {
      // the doorway, dark, with what is left of the leaves
      K.rrect(ctx, cx - H, y0, 2 * H, h, 2, 'ink', { noStroke: true });
      shard(ctx, cx, b, [[-58, 0], [-58, -54], [-50, -46], [-44, -64], [-36, -42], [-26, -56], [-16, -36], [-6, -48], [0, -30], [0, 0]],
        [[[-39, -4], [-39, -40]], [[-19, -4], [-19, -34]]]);
      shard(ctx, cx, b, [[0, 0], [2, -22], [12, -16], [20, -30], [32, -18], [44, -28], [58, -20], [58, 0]],
        [[[19, -4], [19, -16]], [[39, -4], [39, -18]]]);
      shard(ctx, cx, b, [[58, -132], [58, -58], [48, -68], [42, -50], [32, -76], [20, -66], [14, -96], [4, -88], [2, -132]],
        [[[19, -128], [19, -72]], [[39, -128], [39, -66]]]);
      K.band(ctx, cx - 60, b - 42, 40, 16, { angle: 0.08, rivets: 2 });
      K.band(ctx, cx + 4, b - 110, 56, 18, { angle: 0.1, rivets: 2 });
      return;
    }
    leaf(ctx, cx - H, y0, H, h);
    leaf(ctx, cx, y0, H, h);
    K.line(ctx, [[cx, y0 + 2], [cx, b - 2]], 'ink', 6);
    if (kind === 'cracked' || kind === 'holed') {
      // the right leaf's middle plank split from the bottom
      K.poly(ctx, [[cx + 28, b - 2], [cx + 33, b - 44], [cx + 37, b - 2]], 'ink', { noStroke: true });
      K.line(ctx, [[cx + 33, b - 44], [cx + 30, b - 62], [cx + 35, b - 80]], 'ink', 8);
    }
    if (kind === 'cracked') {
      // bold cracks across the left leaf
      K.line(ctx, [[cx - 56, b - 86], [cx - 44, b - 80], [cx - 36, b - 88], [cx - 26, b - 72], [cx - 14, b - 76], [cx - 4, b - 64]], 'ink', 10);
      K.line(ctx, [[cx - 36, b - 88], [cx - 32, b - 100]], 'ink', 4);
      K.line(ctx, [[cx - 26, b - 72], [cx - 30, b - 56]], 'ink', 4);
    }
    if (kind === 'holed') {
      // the left leaf smashed through: a dark jagged hole with raw splintered edges, its upper band bent into it
      K.poly(ctx, [[cx - 52, b - 98], [cx - 40, b - 88], [cx - 32, b - 102], [cx - 20, b - 90], [cx - 8, b - 96], [cx - 4, b - 66],
        [cx - 12, b - 52], [cx - 6, b - 34], [cx - 24, b - 40], [cx - 36, b - 26], [cx - 44, b - 44], [cx - 54, b - 38], [cx - 52, b - 66],
        [cx - 56, b - 80]], 'ink', { stroke: 'woodLight', lw: 0.45 });
      K.band(ctx, cx - 60, b - 108, 14, DOOR.bandH, { rivets: 0 });
      K.band(ctx, cx - 54, b - 100, 50, DOOR.bandH, { angle: 0.5, rivets: 2 });
      doorBand(ctx, cx, b, -1, DOOR.bands[1]);
    } else {
      for (const y of DOOR.bands) doorBand(ctx, cx, b, -1, y);
    }
    for (const y of DOOR.bands) doorBand(ctx, cx, b, 1, y);
    if (kind !== 'holed') handle(ctx, cx - 12, b - 74);
    handle(ctx, cx + 12, b - 74);
  }
  // Stage 4: the gate destroyed, a low pile.
  function pile(ctx, cx, b) {
    for (const [dx, dy, r, k] of [[-160, -8, 14, 0], [-60, -10, 16, 1], [40, -8, 15, 2], [140, -9, 14, 3], [-110, -4, 10, 1], [95, -4, 11, 0]]) {
      rock(ctx, cx + dx, b + dy, r, k);
    }
    // stumps of the end posts and of three middle logs
    for (const [dx, h, w] of [[-233, 58, 56], [-177, 76, 56], [177, 72, 56], [233, 54, 56], [-132, 46, 44], [132, 52, 44], [0, 38, 44]]) {
      K.log(ctx, cx + dx, b, w, h, { broken: true, grain: false });
    }
    // two logs leaning across, two bent band pieces
    // (a turned log swings its base corners below its base point, so the base points sit above the feet line)
    K.log(ctx, cx - 134, b - 20, 44, 150, { angle: 1.1, tip: 40, knot: true });
    K.log(ctx, cx + 156, b - 16, 44, 140, { angle: -0.8, tip: 40, chip: true });
    K.band(ctx, cx - 110, b - 40, 96, 16, { angle: 0.22 });
    K.band(ctx, cx + 30, b - 52, 86, 16, { angle: -0.35 });
    // two logs lying on the ground
    K.log(ctx, cx - 108, b - 12, 42, 188, { angle: PI / 2 - 0.06, tip: 36 });
    K.log(ctx, cx + 252, b - 14, 42, 168, { angle: -(PI / 2 - 0.08), tip: 36, knot: true });
    for (const [dx, dy, len, a] of [[-60, -64, 20, 0.5], [70, -74, 18, -0.4], [-14, -30, 16, 1.2]]) splinter(ctx, cx + dx, b + dy, len, a);
    // both banners fallen on the pile, skulls still showing
    K.at(ctx, cx - 188, b - 76, -1.3, 1, () => banner(ctx, 0, -BAN_FALLEN.h / 2, 1, -1, BAN_FALLEN, true));
    K.at(ctx, cx + 190, b - 76, 1.2, 1, () => banner(ctx, 0, -BAN_FALLEN.h / 2, 2, 1, BAN_FALLEN, true));
    for (const [dx, dy, r, k] of [[-20, -3, 12, 3], [200, -3, 11, 2], [-212, -3, 10, 0], [104, -2, 9, 1]]) rock(ctx, cx + dx, b + dy, r, k);
  }
  function gate(ctx, c) {
    const st = clamp(Math.round(num(c.stage, 0)), 0, 4);
    const cx = num(c.centre && c.centre.x, c.w / 2), b = num(c.feet, K.GAME.gate.feet);
    if (st === 4) { pile(ctx, cx, b); return; }
    const D = DAMAGE[st];
    // the palisade stretches (a leaning log is drawn after the door, leaning on its post)
    PAL.forEach((p, i) => { if (D.pal[i] !== 'lean') gateLog(ctx, cx + p.dx, b, PAL_W, p.h, PAL_TIP, D.pal[i], i === 0 || i === 3); });
    // the door, its posts and the lintel over them
    door(ctx, cx, b, D.door);
    const L = DOOR.lintel;
    K.plank(ctx, cx + L[0], b + L[1], L[2], L[3], { angle: D.door === 'open' ? 0.03 : 0 });
    if (D.door === 'open') K.line(ctx, [[cx + 22, b + L[1] + 2], [cx + 28, b + L[1] + 11], [cx + 20, b + L[1] + 20]], 'ink', 4);
    PAL.forEach((p, i) => { if (D.pal[i] === 'lean') K.log(ctx, cx + p.dx + 4, b - 6, PAL_W, p.h, { tip: PAL_TIP, angle: -0.3 }); });
    // the two end towers with their banners
    tower(ctx, cx, b, TOWERS[0], D.towers[0], D.tear[0], -1);
    tower(ctx, cx, b, TOWERS[1], D.towers[1], D.tear[1], 1);
    // debris at the base
    for (const [dx, dy, w, h, a] of D.planks) K.plank(ctx, cx + dx, b + dy, w, h, { angle: a, nails: false });
    for (const [dx, dy, r, k] of D.rocks) rock(ctx, cx + dx, b + dy, r, k);
    for (const [dx, dy, len, a] of D.splinters) splinter(ctx, cx + dx, b + dy, len, a);
  }

  /* ------------------------------------------------------------------ the catapult, seen from behind */
  // The arm, per frame, from the feet line b: the cup's centre y and size. The beam runs from the pivot (the crossbar's middle) to
  // the cup. Idle: pulled back toward the viewer, so the cup hangs low and large in front of the frame. Firing 1: swung up and
  // over, tall above the crossbar. Firing 2: forward and coming to rest, short above the crossbar.
  const ARM = {
    idle: { cup: -48, rx: 28, ry: 15 },
    fire1: { cup: -165, rx: 22, ry: 12 },
    fire2: { cup: -143, rx: 20, ry: 11 },
  };
  const FRAME = { foot: [70, -34], top: [26, -130], bar: -118, barHalf: 46, legW: 16 };
  function cup(ctx, x, y, rx, ry) {
    K.ellipse(ctx, x, y, rx, ry, 'wood', { lw: 0.7 });
    K.ellipse(ctx, x, y - ry * 0.18, rx * 0.68, ry * 0.5, 'woodDark', { noStroke: true });
  }
  function wheel(ctx, x, y) {
    K.ellipse(ctx, x, y, 20, 28, 'wood');
    K.ellipse(ctx, x, y, 11, 17, null, { stroke: 'woodDark', lw: 0.4 });
    K.line(ctx, [[x - 13, y - 12], [x - 13, y + 8]], 'woodLight', 4);
    K.stud(ctx, x, y, 7);
  }
  function catapult(ctx, c, mode) {
    const cx = num(c.centre && c.centre.x, c.w / 2), b = num(c.feet, K.GAME.tower.feet);
    const A = ARM[mode], F = FRAME;
    const piv = [cx, b + F.bar], cupY = b + A.cup;
    // the base beam between the wheels
    K.plank(ctx, cx - 76, b - 41, 152, 22);
    // the A-frame: two thick beams leaning in from the wheels, open inside, a crossbar near the top lashed with rope
    for (const s of [-1, 1]) {
      K.thick(ctx, [[cx + s * F.foot[0], b + F.foot[1]], [cx + s * F.top[0], b + F.top[1]]], 'wood', F.legW, { lw: 0.6 });
      K.line(ctx, [[cx + s * F.foot[0] - 4, b + F.foot[1] - 8], [cx + s * F.top[0] - 4, b + F.top[1] + 6]], 'woodLight', 4);
    }
    K.thick(ctx, [[cx - F.barHalf, piv[1]], [cx + F.barHalf, piv[1]]], 'wood', 16, { lw: 0.6 });
    const t = (F.foot[1] - F.bar) / (F.foot[1] - F.top[1]), lx = F.foot[0] + (F.top[0] - F.foot[0]) * t;
    rope(ctx, cx - lx, piv[1], 0.85);
    rope(ctx, cx + lx, piv[1], 0.85);
    // motion lines of the arm coming to rest
    if (mode === 'fire2') {
      K.line(ctx, [[cx - 24, b - 180], [cx - 24, b - 160]], 'streak', 7);
      K.line(ctx, [[cx, b - 188], [cx, b - 166]], 'streak', 7);
      K.line(ctx, [[cx + 24, b - 180], [cx + 24, b - 160]], 'streak', 7);
    }
    // the arm: a wooden beam from the pivot to a wooden cup, with an iron hub on the pivot
    K.thick(ctx, [piv, [cx, cupY]], 'wood', 14, { lw: 0.6 });
    K.line(ctx, [[cx - 3, piv[1] + (cupY > piv[1] ? 6 : -6)], [cx - 3, cupY + (cupY > piv[1] ? -10 : 10)]], 'woodLight', 3);
    K.stud(ctx, cx, piv[1], 7);
    cup(ctx, cx, cupY, A.rx, A.ry);
    if (mode === 'idle') rock(ctx, cx, cupY - 15, 20, 0);
    else if (mode === 'fire1') rock(ctx, cx, b - 192, 13, 1);
    // a small pile of three rocks on the base in front (two below, one on top)
    rock(ctx, cx - 12, b - 10, 10, 1);
    rock(ctx, cx + 11, b - 9, 9, 2);
    rock(ctx, cx - 1, b - 24, 8, 3);
    // the wheels, at the sides, in front of the beam's ends
    wheel(ctx, cx - 70, b - 27);
    wheel(ctx, cx + 70, b - 27);
  }

  /* ------------------------------------------------------------------ the dart */
  function dart(ctx, c) {
    const T = K.GAME.dart.tip, x = num(T.x, num(c.centre && c.centre.x, 128)), y = num(T.y, 62);
    // three short streaks trailing behind (below) the rock
    K.line(ctx, [[x - 16, y + 76], [x - 16, y + 96]], 'streak', 6);
    K.line(ctx, [[x, y + 82], [x, y + 108]], 'streak', 6);
    K.line(ctx, [[x + 16, y + 76], [x + 16, y + 96]], 'streak', 6);
    // the rock, its top on the tip (radius 33, centre 33 below the tip)
    rock(ctx, x, y + 33, 33, 0);
  }

  /* ------------------------------------------------------------------ the war banner (the Rally flag cell) */
  // Plan .plans/ltw-pack-flag-and-check-cleanup.md, Contract F3: the D'Orks' Rally flag, drawn in the pack page's flag cell
  // (256 x 256, the pole's foot on (128, c.feet), c.feet 248, the cloth flying to the right). Left to right it is a rough dark
  // wood pole (x 121 to 135) with a bone tusk on top in place of a ball and two rope wraps, and a ragged red cloth flying right
  // from the pole's top (path x 138 to 233, y 63 to 136) with a torn free end, a dark hem, a light fold and a pale skull painted on
  // it. The pole's lowest path point is 2 px above the feet line and its outline's half width is 1.98, so no ink falls below the
  // feet line; nothing is drawn right of x 237. No words. Every y is written for a feet line of 248 and moved by (c.feet - 248).
  function flagBanner(ctx, c) {
    const dy = num(c && c.feet, 248) - 248;
    const P = (pts) => pts.map((p) => [p[0], p[1] + dy]);
    // the pole: a rough dark wood stick, a little wider at its foot, with a light edge and two knots
    K.poly(ctx, P([[122, 66], [134, 64], [135.5, 150], [136, 246], [120, 246], [121, 150]]), 'woodDark', { lw: 0.33 });
    K.line(ctx, P([[126, 80], [126.5, 150], [125.5, 236]]), 'wood', 4);
    K.line(ctx, P([[131, 96], [131.5, 170], [131, 230]]), 'woodLight', 2.5);
    K.ellipse(ctx, 129, 188 + dy, 3.2, 5, 'wood', { lw: 0.3 });
    K.ellipse(ctx, 127, 130 + dy, 2.6, 4, 'wood', { lw: 0.3 });
    // the cloth: ragged top edge, a torn free end with notches, a bitten lower edge
    K.poly(ctx, P([[138, 70], [165, 63], [192, 71], [212, 64], [233, 74], [224, 86], [232, 98], [220, 106], [230, 118], [210, 122],
      [196, 132], [172, 126], [152, 136], [138, 130]]), 'red', { lw: 0.5 });
    K.line(ctx, P([[141, 77], [166, 71], [192, 78], [208, 72]]), 'redDark', 5);
    K.line(ctx, P([[146, 112], [168, 117], [186, 121]]), 'redDark', 4);
    K.line(ctx, P([[148, 88], [172, 94], [190, 99]]), 'redLight', 4);
    K.line(ctx, P([[206, 96], [214, 104], [208, 112]]), 'redDark', 3.5);
    // a pale skull painted on the cloth
    K.skull(ctx, 182, 102 + dy, 34, { fill: 'boneLight', lw: 0.45 });
    // two rope wraps holding the cloth's root on the pole
    rope(ctx, 128, 76 + dy, 0.8);
    rope(ctx, 128, 122 + dy, 0.8);
    // the bone tusk on top, curving up and to the right
    K.poly(ctx, P([[119, 66], [137, 66], [139, 50], [134, 34], [126, 24], [124, 38], [120, 52]]), 'bone', { lw: 0.5 });
    K.line(ctx, P([[130, 60], [132, 46], [128, 34]]), 'boneDark', 3);
  }

  /* ------------------------------------------------------------------ register */
  O.define('flag', flagBanner);
  for (const name of ['gate_whole', 'gate_75', 'gate_50', 'gate_25', 'gate_broken']) O.define(name, gate);
  O.define('tower_idle', (ctx, c) => catapult(ctx, c, 'idle'));
  O.define('tower_fire_1', (ctx, c) => catapult(ctx, c, 'fire1'));
  O.define('tower_fire_2', (ctx, c) => catapult(ctx, c, 'fire2'));
  O.define('dart', dart);
})(globalThis);
