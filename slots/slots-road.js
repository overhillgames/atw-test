/* Tower Wars: slots-road.js, the Gauntlet's land (TWC.slotsRoad). Plan .plans/ltw-gauntlet-road-map.md, step 1, contract C1. A classic
   script on the one global TWC, written by hand for the game (not a sheet copy), loaded after menu-art.js (TWC.menuArt: the day palette
   and the rocks, read at call time, never kept) and before slots-gauntlet.js. Loading it makes its frozen tables and defines
   TWC.slotsRoad, and does nothing else: no DOM, no canvas, no timer, no storage, no random source, no clock. Every function draws into
   the context it is given, saves and restores it, and is a function of its arguments only (t is the screen's own clock in seconds).

   ===== TWC.slotsRoad =====
   W, H       360 and 3340: the land in world units, the same size as canvas units. World y 0 is the TOP (the enemy castle).
   AREAS      frozen [5], bottom to top, { id, name, level, y0, y1 }: home, woods, ruins, camp, castle.
   STOPS      frozen [15], n = 1 (bottom) to 15 (top), { n, area (index into AREAS), x, y }: the centre of each stone's top face. Each
              lies on the road's middle, three to an area.
   STONE      frozen { rx, ry, depth }: the drawn stone's top face (half sizes) and the height of its side.
   draw(ctx, th, { top, height, t, state })
              the slice of the land from world y top to top + height, drawn at canvas y 0 to height over the full width, and clipped to
              that. t defaults to 0, height to 640. state(n), optional, gives 'plain', 'locked', 'open' or 'beaten' for stone n; missing
              or anything else is 'plain' (a grey stone). No text and no numbers are drawn. Returns true, or false and draws nothing
              when TWC.menuArt is missing.
   stone(ctx, th, x, y, state, t)   one stone, the centre of its top face at x, y in canvas units. Returns as draw does.

   How it is made: grass, road, river and stones first, then everything that stands on the ground from far to near by its foot (base y).
   land() is the one table of standing things: the hand-placed list PLACED, the pines the woods grow by themselves (growWoods), and
   small bushes in the gaps (scatter), which also lays the flat things (tufts, daisies, pebbles). It is worked out once, on the first
   draw and not at load, and never changes after that. Every item knows its whole box
   (boxOf: shadow, flag and height included) and is drawn when that box touches the slice, so nothing pops at an edge. Its shape (partsOf)
   never covers a stone or the road's middle. What moves with t: flags, flames, glowing eyes and door, river glints, clouds. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 3340, PI = Math.PI, TAU = PI * 2;
  const NO = Object.freeze({});

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  // hash(n): a fixed pseudo-random 0..1 from a number (the engine's formula, kept here so loading needs nothing).
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function freeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) freeze(o[k]); }
    return o;
  }

  /* ------------------------------------------------------------------ the tables (C1) */
  const AREAS = freeze([
    { id: 'home', name: 'Home fields', level: 0, y0: 2560, y1: 3340 },
    { id: 'woods', name: 'Deep woods', level: 1, y0: 1920, y1: 2560 },
    { id: 'ruins', name: 'Old battlefield', level: 2, y0: 1280, y1: 1920 },
    { id: 'camp', name: 'War camp', level: 3, y0: 640, y1: 1280 },
    { id: 'castle', name: 'Castle gates', level: 4, y0: 0, y1: 640 },
  ]);
  const STOPS = freeze([
    [128, 2940], [232, 2780], [128, 2606], [236, 2400], [124, 2195], [230, 1985], [134, 1780], [236, 1580],
    [126, 1370], [232, 1170], [126, 985], [236, 800], [130, 616], [232, 464], [180, 312],
  ].map(([x, y], i) => ({ n: i + 1, area: Math.floor(i / 3), x, y })));
  const STONE = freeze({ rx: 34, ry: 20, depth: 10 });

  /* ------------------------------------------------------------------ the road and the river */
  const ROAD = freeze({ w: 78, edge: 86, rim: 94 });          // widths: the sand, its darker edge, the worn grass beside it
  const FOE = freeze({ x: 180, y: 262 });                     // the enemy castle: the middle of its door's foot
  const MINE = freeze({ x: 184, y: 3188 });                   // your castle: the middle of its door's foot
  // the road as curves [x0, y0, c1x, c1y, c2x, c2y, x1, y1], from behind your castle, out past its right side, up to the enemy's door
  const CURVES = (function () {
    const a = STOPS[0], out = [
      [MINE.x + 46, 3148, 254, 3143, 266, 3118, 266, 3084],     // its round end is hidden by the castle's right tower and wall
      [266, 3084, 266, 3020, a.x, 3020, a.x, a.y],
    ];
    for (let i = 0; i + 1 < STOPS.length; i++) {
      const p = STOPS[i], q = STOPS[i + 1], d = (p.y - q.y) * 0.62;
      out.push([p.x, p.y, p.x, p.y - d, q.x, q.y + d, q.x, q.y]);
    }
    const z = STOPS[STOPS.length - 1];
    out.push([z.x, z.y, z.x, z.y - 14, FOE.x, FOE.y + 14, FOE.x, FOE.y - 6]);
    return freeze(out);
  })();
  // the road's middle as points about 5 apart (for keeping things off it, and for the road's pebbles); made by buildLand
  function roadMiddle() {
    const out = [];
    for (const c of CURVES) {
      const n = Math.max(4, Math.ceil(Math.hypot(c[6] - c[0], c[7] - c[1]) / 4));
      for (let i = 0; i <= n; i++) {
        const k = i / n, m = 1 - k, a = m * m * m, b = 3 * m * m * k, d = 3 * m * k * k, e = k * k * k;
        out.push([a * c[0] + b * c[2] + d * c[4] + e * c[6], a * c[1] + b * c[3] + d * c[5] + e * c[7]]);
      }
    }
    return out;
  }
  // a side path that leaves the road squarely below the first stone, over the bridge and out of the picture
  const SPUR = freeze([[140, 2976, 112, 2986, 88, 3009, 62, 3026], [62, 3026, 30, 3047, 0, 3066, -34, 3088]]);
  const SPUR_Y = freeze([2920, 3130]);
  // the river's middle: a smooth line through the halfway points
  const RIVER = freeze([[-30, 2992], [14, 3022], [46, 3072], [40, 3140], [32, 3190], [54, 3250], [42, 3300], [64, 3380]]);
  const RIVER_Y = freeze([2940, H]);
  const BRIDGE = freeze({ x: 30, y: 3047, a: -0.57, half: 38, wide: 17 });

  /* ------------------------------------------------------------------ the colours that menu-art's palette does not have */
  const COL = freeze({
    ink: '#2b2238',
    grass: [[0, '#8cc46a'], [0.17, '#8fc867'], [0.24, '#9bcf6a'], [0.37, '#9dce70'], [0.45, '#a0d071'], [0.55, '#98d06c'], [0.6, '#79c458'], [0.74, '#77c556'], [0.79, '#90d968'], [1, '#97df6c']],
    blot: 'rgba(255,255,190,0.17)', dip: 'rgba(30,110,50,0.11)', rim: 'rgba(66,128,48,0.42)',
    sand: { c: '#f3dfa9', s: '#e4c78c', e: '#b78d52' }, pebble: '#d2b47c',
    tree: { c: '#35a058', s: '#237a45', hi: '#6cc97f' },
    bush: { c: '#52b757', s: '#34934a', hi: '#93da7f' },
    pale: { c: '#dfe3eb', s: '#b1b8c8', line: '#9aa3b6' },
    ruin: { c: '#bab9c6', s: '#8e8ca2', line: '#807e95', hi: '#d9d9e2' },
    dark: { c: '#735e92', s: '#4e3e6b', line: '#453660', hi: '#957fb6' },
    hole: '#3a3049', gloom: '#241a35',
    wood: { c: '#a9693a', s: '#7d4a27', hi: '#d79a5c' },
    log: { c: '#94603a', s: '#6a4128' }, stake: { c: '#71482f', s: '#4a2d1f', tip: '#d9aa6c', tipS: '#a97945', rope: '#d8bd8a' },
    hide: { c: '#ecd6a8', red: '#cf3c36', patch: '#a9713f', mud: 'rgba(84,54,28,0.30)' }, iron: { c: '#dde3ec', s: '#9aa5b5' },
    bark: { c: '#8a5f45', s: '#6a4632', hi: '#b58462' },
    red: { c: '#e4473f', s: '#b52f35' }, cream: '#fbeccb', blue: { c: '#37a0ee', s: '#2477c4' }, bone: '#fff3dc',
    water: { c: '#4cb8f5', s: '#2e93dc', hi: '#c5efff' }, earth: { c: '#a87447', s: '#7f5230' },
    veil: 'rgba(43,34,56,0.20)',
  });
  const STATES = freeze({
    plain: { c: '#aaa9b8', hi: '#c6c5d1', s: '#706e87' },
    locked: { c: '#918fa2', hi: '#a3a1b3', s: '#5c5a71' },
    open: { c: '#ffdc7a', hi: '#fff0b8', s: '#c98d2c' },
    beaten: { c: '#b9e6a6', hi: '#dbf6cd', s: '#5b9f57' },
  });

  /* ------------------------------------------------------------------ painting */
  // A place G { x, y, s, f }: local 0, 0 is the foot on the ground, y up is negative, s the scale, f -1 mirrors it.
  function px(G, x) { return G.x + G.f * G.s * x; }
  function py(G, y) { return G.y + G.s * y; }
  function polyIn(ctx, G, p) {
    ctx.moveTo(px(G, p[0]), py(G, p[1]));
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(px(G, p[i]), py(G, p[i + 1]));
    ctx.closePath();
  }
  // the right part (share k) of the local span a..b, right on the screen also when mirrored: the light is always on the upper left
  function sideIn(ctx, G, a, b, top, foot, k) {
    const x0 = px(G, a), x1 = px(G, b), w = Math.abs(x1 - x0) * k;
    ctx.fillRect(Math.max(x0, x1) - w, py(G, top), w + 1, G.s * (foot - top));
  }
  // shape: a closed outline p filled with m.c, inside it the shade strips o.side [[a, b, top, foot, share]] and o.inside(ctx), then ink
  function shape(ctx, G, p, m, o) {
    o = o || NO;
    ctx.beginPath(); polyIn(ctx, G, p);
    ctx.fillStyle = m.c; ctx.fill();
    if (o.side || o.inside) {
      ctx.save(); ctx.clip();
      if (o.side) { ctx.fillStyle = m.s; for (const q of o.side) sideIn(ctx, G, q[0], q[1], q[2], q[3], q[4]); }
      if (o.inside) o.inside(ctx);
      ctx.restore();
      ctx.beginPath(); polyIn(ctx, G, p);
    }
    ctx.strokeStyle = COL.ink; ctx.lineWidth = num(o.lw, 3);
    ctx.stroke();
  }
  // marks: open lines [[x, y, x, y, ...], ...] in one stroke (brick joints, cracks, planks)
  function marks(ctx, G, lines, colour, lw) {
    ctx.beginPath();
    for (const l of lines) { ctx.moveTo(px(G, l[0]), py(G, l[1])); for (let i = 2; i < l.length; i += 2) ctx.lineTo(px(G, l[i]), py(G, l[i + 1])); }
    ctx.strokeStyle = colour; ctx.lineWidth = lw; ctx.stroke();
  }
  function oval(ctx, x, y, rx, ry, colour) { ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
  function archIn(ctx, G, cx, foot, w, h) {
    const r = w / 2;
    ctx.moveTo(px(G, cx) - r * G.s, py(G, foot)); ctx.lineTo(px(G, cx) - r * G.s, py(G, foot - h + r));
    ctx.arc(px(G, cx), py(G, foot - h + r), r * G.s, PI, TAU);
    ctx.lineTo(px(G, cx) + r * G.s, py(G, foot)); ctx.closePath();
  }
  function arch(ctx, G, cx, foot, w, h, colour, lw) {
    ctx.beginPath(); archIn(ctx, G, cx, foot, w, h);
    ctx.fillStyle = colour; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = num(lw, 2.4); ctx.stroke();
  }
  // a pole from x0, y0 up to x1, y1 in screen units
  function pole(ctx, x0, y0, x1, y1, w, colour) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = COL.ink; ctx.lineWidth = w + 4; ctx.stroke();
    ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.stroke();
  }
  // a swallow-tailed flag flying to the right from x, y (its top corner at the pole), w wide and h tall, waving on t
  function flag(ctx, x, y, w, h, m, t) {
    const a = Math.sin(t * 3.4 + x * 0.7 + y) * h * 0.14, b = Math.sin(t * 3.4 + x * 0.7 + y - 1.3) * h * 0.18;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.12 + a, x + w, y + h * 0.1 + b);
    ctx.lineTo(x + w * 0.72, y + h * 0.52 + b * 0.7); ctx.lineTo(x + w, y + h * 0.92 + b);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.85 + a, x, y + h); ctx.closePath();
    ctx.fillStyle = m.c; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2, y + h * 0.76); ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.66 + a, x + w * 0.76, y + h * 0.72 + b);
    ctx.strokeStyle = m.s; ctx.lineWidth = h * 0.2; ctx.stroke();
  }
  // a pale skull about 2r wide, centred on x, y
  function skull(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.52, y + r * 1.15); ctx.lineTo(x - r * 0.56, y + r * 0.62);
    ctx.arc(x, y, r, PI * 0.8, PI * 2.2); ctx.lineTo(x + r * 0.52, y + r * 1.15); ctx.closePath();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.2; ctx.stroke(); ctx.fillStyle = COL.bone; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - r * 0.42, y + r * 0.08, r * 0.28, r * 0.34, 0, 0, TAU); ctx.moveTo(x + r * 0.7, y + r * 0.08);
    ctx.ellipse(x + r * 0.42, y + r * 0.08, r * 0.28, r * 0.34, 0, 0, TAU);
    ctx.rect(x - r * 0.08, y + r * 0.72, r * 0.16, r * 0.43);
    ctx.fillStyle = COL.ink; ctx.fill();
  }
  // a hanging cloth with a pointed foot, its top edge centred on x, y; withSkull puts the skull on it
  function banner(ctx, x, y, w, h, m, withSkull) {
    const a = w / 2;
    ctx.beginPath(); ctx.moveTo(x - a, y); ctx.lineTo(x + a, y); ctx.lineTo(x + a, y + h); ctx.lineTo(x, y + h * 0.8); ctx.lineTo(x - a, y + h); ctx.closePath();
    ctx.fillStyle = m.c; ctx.fill();
    ctx.fillStyle = m.s; ctx.fillRect(x + a * 0.5, y, a * 0.5, h * 0.86);
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.4; ctx.stroke();
    if (withSkull) skull(ctx, x, y + h * 0.34, w * 0.29);
  }
  // a battlement: the local outline of a wall from a to b with n teeth of height hT, its top at top and its foot at foot
  function battle(a, b, foot, top, n, hT) {
    const p = [a, foot], w = (b - a) / (2 * n - 1);
    for (let i = 0; i < n; i++) {
      const x = a + i * 2 * w;
      p.push(x, top - hT, x + w, top - hT);
      if (i < n - 1) p.push(x + w, top, x + 2 * w, top);
    }
    p.push(b, foot);
    return p;
  }
  // a square tower: the body and a wider crown with teeth, cx its middle, w its width, from foot up to top (the crown's foot)
  function tower(ctx, G, cx, w, foot, top, m) {
    const a = cx - w / 2, b = cx + w / 2;
    shape(ctx, G, [a, foot, a, top, b, top, b, foot], m, {
      side: [[a, b, top, foot, 0.34], [a, b, top, top + 6, 1]],
      inside: (c) => marks(c, G, [[a + 4, foot - 12, a + 13, foot - 12, a + 13, foot - 6], [a + 5, top + 22, a + 14, top + 22], [b - 13, foot - 24, b - 4, foot - 24, b - 4, foot - 18]], m.line, 1.6),
    });
    shape(ctx, G, battle(a - 5, b + 5, top + 2, top - 9, 3, 9), m, { side: [[a - 5, b + 5, top - 20, top + 3, 0.34]] });
  }

  /* ------------------------------------------------------------------ trees and bushes */
  // a skirt: its top, its hem and its half width (shares of the height), then for the shade the hem above it, where its side comes out
  // from under that hem (share of the half width) and the side curve's control point from there on
  const SKIRTS = freeze([[0.68, 0.17, 0.38, 0.42, 0.37, 0.637, 0.277], [0.86, 0.42, 0.3, 0.65, 0.342, 0.617, 0.517], [1, 0.65, 0.21, 0, 0, 0.34, 0.783]]);
  // a pine h tall: a trunk and three skirts with rounded hems, each half in shade
  function pine(ctx, x, y, h, shadow) {
    oval(ctx, x + h * 0.05, y, h * 0.36, h * 0.085, shadow);
    const tw = h * 0.14;
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.8;
    ctx.fillStyle = COL.wood.c; ctx.fillRect(x - tw / 2, y - h * 0.24, tw, h * 0.24);
    ctx.fillStyle = COL.wood.s; ctx.fillRect(x + tw * 0.08, y - h * 0.24, tw * 0.42, h * 0.24);
    ctx.strokeRect(x - tw / 2, y - h * 0.24, tw, h * 0.24);
    const e = h * 0.036;
    ctx.fillStyle = COL.tree.c;
    for (const [up, low, wide] of SKIRTS) {
      const top = y - h * up, hem = y - h * low, a = h * wide, my = lerp(top, hem, 0.62);
      ctx.beginPath();
      ctx.moveTo(x, top); ctx.quadraticCurveTo(x + a * 0.34, my, x + a, hem);
      ctx.quadraticCurveTo(x + a * 0.72, hem + e * 1.9, x + a * 0.36, hem + e * 0.6); ctx.quadraticCurveTo(x, hem + e * 2.6, x - a * 0.36, hem + e * 0.6);
      ctx.quadraticCurveTo(x - a * 0.72, hem + e * 1.9, x - a, hem); ctx.quadraticCurveTo(x - a * 0.34, my, x, top); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // the shade of all three in one go: each skirt's right half, from where it comes out under the hem above it
    ctx.beginPath();
    for (const [up, low, wide, over, sx, cx, cy] of SKIRTS) {
      const hem = y - h * low, a = h * wide;
      if (over) { ctx.moveTo(x + 0.6, y - h * over + e * 1.6 + 1.6); ctx.lineTo(x + a * sx, y - h * over + e * 1.2 + 1.7); } else ctx.moveTo(x + 0.6, y - h * up + 3.4);
      ctx.quadraticCurveTo(x + a * cx - 1.6, y - h * cy + 0.6, x + a - 3, hem - 0.4);
      ctx.quadraticCurveTo(x + a * 0.7, hem + e * 1.2 - 1, x + a * 0.36, hem + e * 0.6 - 1.4); ctx.lineTo(x + a * 0.12, hem + e * 1.4 - 1.4); ctx.closePath();
    }
    ctx.fillStyle = COL.tree.s; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.035, y - h * 0.9); ctx.lineTo(x - h * 0.12, y - h * 0.7); ctx.moveTo(x - h * 0.13, y - h * 0.6); ctx.lineTo(x - h * 0.2, y - h * 0.46);
    ctx.strokeStyle = COL.tree.hi; ctx.lineWidth = Math.max(1.6, h * 0.03); ctx.stroke();
  }
  // a bush about 2.9 r wide: three round lumps in shade, the same lumps smaller and lighter up and left of them
  const LUMPS = freeze([[-0.8, -0.32, 0.6], [0.02, -0.62, 0.8], [0.84, -0.3, 0.58]]);
  function bush(ctx, x, y, r, shadow) {
    oval(ctx, x + r * 0.12, y + r * 0.16, r * 1.5, r * 0.34, shadow);
    const lumps = (dx, dy, k) => {
      ctx.beginPath();
      for (const [ax, ay, ar] of LUMPS) { ctx.moveTo(x + (ax + dx + ar * k) * r, y + (ay + dy) * r); ctx.arc(x + (ax + dx) * r, y + (ay + dy) * r, ar * r * k, 0, TAU); }
    };
    lumps(0, 0, 1);
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = COL.bush.s; ctx.fill();
    lumps(-0.07, -0.12, 0.8); ctx.fillStyle = COL.bush.c; ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.05, y - r * 0.68, r * 0.52, PI * 1.08, PI * 1.5);
    ctx.strokeStyle = COL.bush.hi; ctx.lineWidth = Math.max(1.6, r * 0.13); ctx.stroke();
  }
  // a bare dead tree, drawn 100 tall
  const LIMBS = freeze([
    [[0, 2, -3, -34, 3, -58]],
    [[-2, -34, -19, -50, -23, -76], [-19, -50, -36, -59], [3, -56, -7, -78, -3, -98], [3, -56, 22, -71, 26, -94], [22, -71, 38, -76], [-7, -78, -17, -90]],
  ]);
  function dead(ctx, G, shadow) {
    oval(ctx, G.x + 5 * G.s, G.y, 24 * G.s, 6 * G.s, shadow);
    const k = G.s;
    marks(ctx, G, LIMBS[1], COL.ink, 5.4 * k + 5); marks(ctx, G, LIMBS[0], COL.ink, 12 * k + 5);
    shape(ctx, G, [-13, 3, -5, -14, 6, -14, 14, 3, 4, -1], COL.bark, { lw: 2.6 });
    marks(ctx, G, LIMBS[1], COL.bark.c, 5.4 * k); marks(ctx, G, LIMBS[0], COL.bark.c, 12 * k);
    ctx.beginPath(); ctx.moveTo(G.x + 3.5 * k, G.y); ctx.lineTo(px(G, -3) + 4 * k, py(G, -34)); ctx.lineTo(px(G, 3) + 3.4 * k, py(G, -54));
    ctx.strokeStyle = COL.bark.s; ctx.lineWidth = 4.4 * k; ctx.stroke();
  }

  /* ------------------------------------------------------------------ the old battlefield */
  // outlines [x, y, ...] of broken stonework, with the parts whose right side is in shade, arches [cx, foot, w, h] and joints
  const RUINS = freeze({
    towerA: {
      p: [-64, 0, -62, -92, -68, -96, -68, -120, -56, -120, -56, -110, -45, -110, -45, -120, -31, -120, -31, -110, -20, -110, -20, -118, -10, -116, -6, -100, -13, -94, -10, -78, -14, -68, 2, -66, 6, -55, 20, -55, 24, -44, 38, -42, 42, -28, 54, -26, 58, -12, 70, -10, 74, 0],
      side: [[-62, -12, -94, 0, 0.36], [-68, -8, -122, -94, 0.3], [-12, 74, -40, 0, 0.42]], arches: [[-38, -46, 15, 26], [18, 0, 19, 31]],
      lines: [[-56, -28, -46, -28, -46, -20], [-58, -80, -50, -80], [-24, -34, -16, -34, -16, -26], [34, -24, 44, -24], [-4, -48, 6, -48], [-62, -94, -13, -94], [-22, -92, -27, -80, -21, -72]],
    },
    towerB: {
      p: [-74, 0, -70, -22, -56, -26, -52, -42, -38, -46, -36, -84, -42, -88, -42, -116, -31, -116, -31, -106, -20, -106, -20, -118, -6, -118, -4, -104, 6, -96, 10, -106, 18, -90, 16, -72, 24, -64, 22, -46, 36, -42, 40, -28, 53, -25, 57, -10, 66, 0],
      side: [[-36, 22, -86, 0, 0.36], [-42, 18, -120, -84, 0.3], [22, 66, -46, 0, 0.5]], arches: [[-8, -48, 16, 28], [-50, 0, 15, 20]],
      lines: [[-30, -30, -20, -30, -20, -22], [-28, -70, -20, -70], [2, -22, 12, -22, 12, -14], [28, -22, 38, -22], [-36, -86, 14, -86], [8, -92, 3, -80, 9, -70]],
    },
    wallA: {
      p: [-74, 0, -73, -62, -66, -66, -66, -76, -54, -76, -54, -67, -42, -67, -42, -76, -29, -75, -26, -60, -15, -57, -11, -46, 4, -47, 8, -56, 21, -55, 25, -40, 38, -37, 42, -24, 55, -20, 60, -8, 72, 0],
      side: [[-73, -26, -78, 0, 0.3], [-26, 72, -34, 0, 0.5]], arches: [[-49, 0, 24, 42], [10, 0, 19, 32]],
      lines: [[-70, -52, -60, -52], [-34, -48, -34, -40, -26, -40], [-28, -16, -18, -16, -18, -24], [28, -22, 38, -22], [-12, -36, -4, -36], [0, -46, 4, -39]],
    },
    wallB: {
      p: [-62, 0, -60, -50, -52, -60, -40, -58, -36, -72, -20, -72, -16, -63, -2, -64, 3, -74, 18, -72, 22, -56, 34, -52, 37, -31, 49, -26, 54, 0],
      side: [[-60, 54, -28, 0, 0.3], [-36, 22, -74, -40, 0.3]], arches: [[-9, 0, 36, 46]],
      lines: [[-52, -40, -42, -40, -42, -32], [-54, -16, -44, -16], [-26, -60, -16, -60], [28, -36, 28, -28, 38, -28], [18, -14, 28, -14], [8, -72, 5, -62, 11, -56]],
    },
    stub: {
      p: [-32, 0, -31, -42, -22, -48, -10, -45, -6, -30, 8, -27, 11, -14, 25, -11, 30, 0],
      side: [[-32, -6, -48, 0, 0.4], [-6, 30, -30, 0, 0.5]], arches: [],
      lines: [[-26, -30, -16, -30, -16, -22], [-6, -14, 4, -14]],
    },
  });
  function ruin(ctx, G, kind, shadow) {
    const R = RUINS[kind], a = R.p[0], b = R.p[R.p.length - 2];
    oval(ctx, px(G, (a + b) / 2) + 6 * G.s, G.y + 1, (b - a) * 0.56 * G.s, 10 * G.s, shadow);
    shape(ctx, G, R.p, COL.ruin, { side: R.side, inside: (c) => marks(c, G, R.lines, COL.ruin.line, 1.8) });
    for (const q of R.arches) arch(ctx, G, q[0], q[1], q[2], q[3], COL.hole);
  }
  // a heap of fallen blocks, about 56 wide
  const BLOCKS = freeze([[-26, 1, -24, -11, -11, -13, -8, -1], [-3, 4, -8, -9, 5, -17, 14, -9, 12, 4], [16, 2, 18, -8, 28, -7, 29, 2], [-14, 8, -14, 0, -5, -1, -4, 8]]);
  const FACES = freeze([[3, 3, 4, -9, 12, -8, 11, 3], [-14, 0, -12, -11, -10, -2], [23, 1, 24, -6, 27, -6, 28, 1]]);
  function rubble(ctx, G, m, shadow) {
    oval(ctx, G.x + 4 * G.s, G.y + 3 * G.s, 32 * G.s, 8 * G.s, shadow);
    ctx.beginPath(); for (const p of BLOCKS) polyIn(ctx, G, p);
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 4.4; ctx.stroke(); ctx.fillStyle = m.c; ctx.fill();
    ctx.beginPath(); for (const p of FACES) polyIn(ctx, G, p); ctx.fillStyle = m.s; ctx.fill();
    marks(ctx, G, [[-21, -8, -14, -9], [-4, -8, 3, -12.5]], m.hi, 2);
  }
  // a torn red flag on a leaning pole
  function torn(ctx, G, t, shadow) {
    oval(ctx, G.x + 4, G.y + 1, 13, 4, shadow);
    const x1 = px(G, 9), y1 = py(G, -84), a = Math.sin(t * 2.3 + G.x) * 1.8;
    pole(ctx, G.x, G.y, x1, y1, 4.4, COL.wood.c); pole(ctx, px(G, -2), py(G, -72), px(G, 36), py(G, -78), 3.4, COL.wood.c);
    ctx.beginPath(); ctx.moveTo(px(G, 11), py(G, -73)); ctx.lineTo(px(G, 34), py(G, -76)); ctx.lineTo(px(G, 36) + a, py(G, -44));
    ctx.lineTo(px(G, 30) + a, py(G, -51)); ctx.lineTo(px(G, 27) + a, py(G, -34)); ctx.lineTo(px(G, 20) + a, py(G, -46)); ctx.lineTo(px(G, 14) + a * 0.6, py(G, -38)); ctx.closePath();
    ctx.fillStyle = COL.red.c; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.6; ctx.stroke();
    marks(ctx, G, [[28, -70, 30, -56]], COL.red.s, 4);
    arch(ctx, G, 20, -58, 6, 7, COL.gloom, 0.8);
  }

  /* ------------------------------------------------------------------ the war camp */
  // a rough field tent about 114 wide and 96 tall: a low lopsided roof with a torn edge, two poles crossing out of its top, a mended
  // patch, a slit, mud along its foot and both door flaps pulled back
  const TENT = freeze({
    wall: [-42, -40, 42, -40, 57, 0, -57, 0], wallRed: [[-42, -40, -27, -40, -38, 0, -57, 0], [27, -40, 42, -40, 57, 0, 38, 0]],
    roof: [-3, -80, 8, -69, 23, -56, 51, -38, 48, -30, 33, -29, 28, -21, 21, -30, 2, -28, -17, -29, -23, -19, -29, -29, -49, -30, -51, -37, -25, -55, -11, -68],
    roofRed: [[-3, -80, -11, -68, -25, -55, -51, -37, -51, -18, -29, -18], [-3, -80, -11, -18, 11, -18], [-3, -80, 8, -69, 23, -56, 51, -38, 51, -18, 30, -18]],
  });
  function tent(ctx, G, shadow) {
    oval(ctx, G.x + 6 * G.s, G.y, 62 * G.s, 11 * G.s, shadow);
    const hide = { c: COL.hide.c };
    const stripes = (list, mud) => (c) => {
      c.beginPath(); for (const p of list) polyIn(c, G, p); c.fillStyle = COL.hide.red; c.fill();
      if (mud) { c.fillStyle = COL.hide.mud; sideIn(c, G, -58, 58, -8, 1, 1); }
      c.fillStyle = COL.veil; sideIn(c, G, -57, 57, -100, 1, 0.4);
    };
    shape(ctx, G, TENT.wall, hide, { inside: stripes(TENT.wallRed, true) });
    shape(ctx, G, [1, -42, 21, 0, -18, 0], { c: COL.gloom }, { lw: 2.4 });
    shape(ctx, G, [-3, -40, -10, -20, -18, 0, -31, 0, -23, -17, -12, -34], { c: '#d3b67f' }, { lw: 2.2 });
    shape(ctx, G, [6, -38, 21, 0, 30, 0, 22, -18], { c: '#b8975f' }, { lw: 2.2 });
    pole(ctx, px(G, -8), py(G, -66), px(G, 7), py(G, -97), 3.4 * G.s, COL.wood.c); pole(ctx, px(G, 4), py(G, -66), px(G, -12), py(G, -93), 3.4 * G.s, COL.wood.c);
    shape(ctx, G, TENT.roof, hide, { inside: stripes(TENT.roofRed, false) });
    shape(ctx, G, [10, -57, 23, -50, 19, -38, 6, -44], { c: COL.hide.patch }, { lw: 1.8 });
    marks(ctx, G, [[13, -60, 11, -53], [24, -46, 17, -46], [11, -38, 13, -45], [4, -50, 11, -49]], COL.hide.c, 1.8);
    shape(ctx, G, [-27, -47, -21, -51, -24, -36, -31, -33], { c: COL.gloom }, { lw: 1.6 });
  }
  function flameIn(ctx, x, y, w, h, a) {
    ctx.beginPath(); ctx.moveTo(x + a, y - h);
    ctx.bezierCurveTo(x + a + w * 0.12, y - h * 0.68, x + w * 0.56, y - h * 0.55, x + w * 0.5, y - h * 0.2);
    ctx.quadraticCurveTo(x + w * 0.42, y, x, y); ctx.quadraticCurveTo(x - w * 0.46, y, x - w * 0.5, y - h * 0.24);
    ctx.quadraticCurveTo(x - w * 0.5, y - h * 0.46, x - w * 0.3, y - h * 0.62); ctx.quadraticCurveTo(x - w * 0.24, y - h * 0.44, x - w * 0.13, y - h * 0.48);
    ctx.quadraticCurveTo(x - w * 0.12, y - h * 0.78, x + a, y - h); ctx.closePath();
  }
  function fire(ctx, G, t) {
    const k = G.s, x = G.x, y = G.y, n = t * 7 + x;
    const f = 1 + 0.07 * Math.sin(n) + 0.05 * Math.sin(n * 1.7 + 1), a = Math.sin(n * 0.8) * 2.6 * k;
    oval(ctx, x, y + 1, 42 * k, 16 * k, 'rgba(255,190,80,0.28)'); oval(ctx, x, y + 1, 29 * k * (0.5 + f / 2), 11 * k, 'rgba(255,214,110,0.42)');
    const ring = (from, to) => {
      ctx.beginPath();
      for (let i = from; i < to; i++) { const q = (i / 9) * TAU + 0.35, sx = x + Math.cos(q) * 20 * k, sy = y + Math.sin(q) * 7.5 * k; ctx.moveTo(sx + 6 * k, sy); ctx.ellipse(sx, sy, 6 * k, 4.8 * k, 0, 0, TAU); }
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = COL.ruin.c; ctx.fill();
    };
    ring(4, 9);
    pole(ctx, x - 13 * k, y + 2, x + 12 * k, y - 8 * k, 5 * k, COL.log.c); pole(ctx, x + 13 * k, y + 2, x - 12 * k, y - 8 * k, 5 * k, COL.log.c);
    flameIn(ctx, x, y + 1, 30 * k, 46 * k * f, a); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.6; ctx.stroke(); ctx.fillStyle = '#f2502c'; ctx.fill();
    flameIn(ctx, x, y, 21 * k, 33 * k * f, a * 0.8); ctx.fillStyle = '#ff9a2e'; ctx.fill();
    flameIn(ctx, x, y - 1, 12 * k, 20 * k * f, a * 0.5); ctx.fillStyle = '#ffe36b'; ctx.fill();
    ring(0, 4);
  }
  // a wall of n sharpened stakes standing close, each 12 wide and about tall high, its ends dy nearer than its middle
  function stakes(ctx, G, n, dy, tall, shadow) {
    const w = n * 6;
    ctx.beginPath(); ctx.moveTo(px(G, -w) + 5, py(G, dy) + 2); ctx.quadraticCurveTo(G.x + 5, py(G, -dy) + 2, px(G, w) + 7, py(G, dy) + 2);
    ctx.strokeStyle = shadow; ctx.lineWidth = 11 * G.s; ctx.stroke();
    const each = (fn) => { for (let i = 0; i < n; i++) { const k = (i * 2 + 1) / n - 1, y = dy * k * k; fn(i * 12 - w, y, y - tall * (0.86 + 0.22 * hash(i * 3.7 + n * 1.3 + G.x)), i); } };
    const all = () => { ctx.beginPath(); each((x, y, h) => polyIn(ctx, G, [x, y, x, h + 15, x + 6, h, x + 12, h + 15, x + 12, y])); };
    all(); ctx.fillStyle = COL.stake.c; ctx.fill();
    ctx.fillStyle = COL.stake.s; each((x, y, h) => sideIn(ctx, G, x, x + 12, h + 15, y, 0.45));
    ctx.beginPath(); each((x, y, h) => polyIn(ctx, G, [x, h + 15, x + 6, h, x + 12, h + 15])); ctx.fillStyle = COL.stake.tip; ctx.fill();
    ctx.beginPath(); each((x, y, h) => { const a = G.f < 0 ? x : x + 12; polyIn(ctx, G, [x + 6, h + 15, x + 6, h, a, h + 15]); }); ctx.fillStyle = COL.stake.tipS; ctx.fill();
    all(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.6; ctx.stroke();
    // a beam lashed along it, no longer than the wall
    const beam = [], rope = [];
    each((x, y, h, i) => { const q = y - tall * 0.4; beam.push(x + 6, q); if (i % 2) rope.push([x + 3, q - 4, x + 9, q + 4]); });
    marks(ctx, G, [beam], COL.ink, 8 * G.s); marks(ctx, G, [beam], COL.log.s, 4 * G.s); marks(ctx, G, rope, COL.stake.rope, 2.4 * G.s);
  }
  // a rack of four spears with the enemy's round shield leaning on it, about 60 wide and 84 tall
  const SPEARS = freeze([[-20, 2, -23, -62], [-7, 3, -8, -68], [7, 3, 9, -66], [20, 2, 24, -60]]);
  function rack(ctx, G, shadow) {
    oval(ctx, G.x + 4 * G.s, G.y + 2 * G.s, 33 * G.s, 7 * G.s, shadow);
    const k = G.s;
    marks(ctx, G, [[-30, 1, -24, -40], [30, 1, 24, -40], [-28, -34, 28, -34]], COL.ink, 5 * k + 4); marks(ctx, G, [[-30, 1, -24, -40], [30, 1, 24, -40], [-28, -34, 28, -34]], COL.log.c, 5 * k);
    marks(ctx, G, SPEARS, COL.ink, 3.6 * k + 3.6); marks(ctx, G, SPEARS, COL.wood.hi, 3.6 * k);
    ctx.beginPath(); for (const q of SPEARS) polyIn(ctx, G, [q[2] - 6, q[3] + 2, q[2], q[3] - 18, q[2] + 6, q[3] + 2, q[2], q[3] + 7]);
    ctx.fillStyle = COL.iron.c; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.4; ctx.stroke();
    const x = px(G, 1), y = py(G, -16), disc = (r, c) => { ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.fillStyle = c; ctx.fill(); };
    disc(19, COL.dark.c); ctx.strokeStyle = COL.ink; ctx.lineWidth = 3; ctx.stroke();
    disc(14, COL.red.c); ctx.lineWidth = 2; ctx.stroke();
    skull(ctx, x, y - 1.4 * k, 7.4 * k);
  }
  // a timber lookout on two legs with a stake breastwork, a hide roof, the skull cloth hung under it and a red war flag, 142 tall
  function lookout(ctx, G, t, shadow) {
    const k = G.s;
    oval(ctx, G.x + 5 * k, G.y + 1, 32 * k, 8 * k, shadow);
    const brace = [[-20, -6, 16, -54], [20, -6, -16, -54]], legs = [[-22, 0, -17, -62], [22, 0, 17, -62]], posts = [[-17, -70, -17, -102], [17, -70, 17, -102]];
    marks(ctx, G, brace, COL.ink, 3.4 * k + 3.6); marks(ctx, G, brace, COL.log.s, 3.4 * k);
    marks(ctx, G, legs, COL.ink, 7 * k + 4); marks(ctx, G, legs, COL.log.c, 7 * k);
    ctx.fillStyle = COL.gloom; sideIn(ctx, G, -17, 17, -102, -70, 1);
    marks(ctx, G, posts, COL.ink, 5 * k + 4); marks(ctx, G, posts, COL.log.c, 5 * k);
    pole(ctx, G.x, py(G, -112), G.x, py(G, -140), 3.4 * k, COL.wood.c); flag(ctx, G.x + 2, py(G, -140), 27 * k, 18 * k, COL.red, t);
    shape(ctx, G, [-29, -96, -7, -118, 7, -118, 29, -96, 17, -92, 5, -97, -9, -92, -18, -96], { c: COL.hide.red, s: COL.red.s }, { side: [[-29, 29, -120, -90, 0.4]] });
    ctx.beginPath(); for (let i = 0; i < 5; i++) polyIn(ctx, G, [i * 10 - 25, -60, i * 10 - 25, -80, i * 10 - 20, -90, i * 10 - 15, -80, i * 10 - 15, -60]);
    ctx.fillStyle = COL.stake.c; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.6; ctx.stroke();
    marks(ctx, G, [[-27, -64, 27, -64]], COL.ink, 6 * k + 4); marks(ctx, G, [[-27, -64, 27, -64]], COL.log.c, 6 * k);
    banner(ctx, G.x, py(G, -60), 25 * k, 40 * k, COL.red, true);
  }
  function crate(ctx, G, shadow) {
    oval(ctx, G.x + 4 * G.s, G.y, 19 * G.s, 5 * G.s, shadow);
    shape(ctx, G, [-15, 0, -15, -26, 15, -26, 15, 0], COL.wood, {
      side: [[-15, 15, -26, 0, 0.36]],
      inside: (c) => { marks(c, G, [[-9, -5, 9, -21]], COL.wood.s, 7); marks(c, G, [[-9, -5, 9, -21]], COL.wood.hi, 3.6); marks(c, G, [[-10, 0, -10, -26], [10, 0, 10, -26], [-15, -21, 15, -21], [-15, -5, 15, -5]], COL.ink, 1.5); },
    });
  }

  /* ------------------------------------------------------------------ the castle gates */
  // a broken piece of the enemy's outer wall with a skull cloth on its tower, about 120 wide
  const DARKWALL = freeze([-60, 0, -58, -38, -50, -44, -46, -54, -34, -52, -30, -42, -14, -42, -14, 0]);
  const DARKWALL2 = freeze([26, 0, 26, -46, 34, -52, 44, -46, 46, -32, 56, -28, 60, 0]);
  function darkwall(ctx, G, shadow) {
    oval(ctx, G.x + 6 * G.s, G.y + 1, 66 * G.s, 11 * G.s, shadow);
    const D = COL.dark;
    shape(ctx, G, DARKWALL, D, { side: [[-60, -14, -56, 0, 0.3]], inside: (c) => marks(c, G, [[-50, -26, -40, -26, -40, -18], [-30, -30, -20, -30], [-36, -10, -26, -10]], D.line, 1.8) });
    shape(ctx, G, DARKWALL2, D, { side: [[26, 60, -54, 0, 0.45]], inside: (c) => marks(c, G, [[32, -22, 42, -22, 42, -14]], D.line, 1.8) });
    tower(ctx, G, 6, 42, 2, -72, D);
    banner(ctx, px(G, 6), py(G, -62), 27 * G.s, 48 * G.s, COL.red, true);
  }
  // a dark standard: a pole with a crossbar and a skull cloth
  function standard(ctx, G, shadow) {
    oval(ctx, G.x + 4, G.y + 1, 13 * G.s, 4 * G.s, shadow);
    pole(ctx, G.x, G.y, G.x, py(G, -90), 4.4 * G.s, COL.dark.c);
    shape(ctx, G, [-5, -88, 0, -103, 5, -88], { c: COL.bone }, { lw: 2.2 });
    pole(ctx, px(G, -18), py(G, -80), px(G, 18), py(G, -80), 3.6 * G.s, COL.dark.c);
    banner(ctx, G.x, py(G, -77), 29 * G.s, 50 * G.s, COL.red, true);
  }
  function foeCastle(ctx, t) {
    const D = COL.dark, G = { x: FOE.x, y: FOE.y, s: 1, f: 1 };
    oval(ctx, G.x, G.y + 12, 166, 15, 'rgba(43,30,40,0.26)');
    // the two tall towers behind, with flags
    for (const d of [-1, 1]) {
      const cx = d * 76;
      pole(ctx, G.x + cx, G.y - 164, G.x + cx, G.y - 206, 3.4, COL.wood.c); flag(ctx, G.x + cx + 2, G.y - 206, 26, 17, COL.red, t);
      tower(ctx, G, cx, 40, 0, -148, D);
      banner(ctx, G.x + cx, G.y - 134, 17, 36, COL.red, false);
      // the wall to the keep
      const a = d < 0 ? -60 : 36, b = a + 24;
      shape(ctx, G, battle(a, b, 0, -84, 2, 9), D, { side: [[a, b, -94, 0, 0.35]] });
      arch(ctx, G, (a + b) / 2, -50, 9, 18, COL.gloom, 2);
    }
    // the outer walls, a step nearer: a spiked end tower, a wall, a tower with the skull cloth
    const N = { x: G.x, y: G.y + 12, s: 1, f: 1 };
    for (const d of [-1, 1]) {
      const a = d < 0 ? -134 : 92, b = a + 42;
      shape(ctx, N, battle(a, b, 0, -62, 3, 9), D, { side: [[a, b, -30, 0, 1]], inside: (c) => marks(c, N, [[a + 8, -44, a + 18, -44, a + 18, -36], [a + 24, -20, a + 34, -20], [a + 6, -16, a + 15, -16]], D.line, 1.8) });
      const e = d * 138;
      shape(ctx, N, [e - 13, 0, e - 12, -76, e + 12, -76, e + 13, 0], D, { side: [[e - 13, e + 13, -78, 0, 0.4]] });
      shape(ctx, N, [e - 17, -74, e, -114, e + 17, -74], D, { side: [[e - 17, e + 17, -116, -74, 0.46]] });
      tower(ctx, N, d * 98, 42, 2, -78, D);
      banner(ctx, N.x + d * 98, N.y - 68, 28, 54, COL.red, true);
    }
    // the horns, then the keep: a head with a flat brow, its mouth the way in
    for (const d of [-1, 1]) {
      const h = { x: G.x, y: G.y, s: 1, f: d };
      ctx.beginPath(); ctx.moveTo(px(h, 24), py(h, -122));
      ctx.quadraticCurveTo(px(h, 44), py(h, -142), px(h, 42), py(h, -184)); ctx.quadraticCurveTo(px(h, 74), py(h, -146), px(h, 44), py(h, -98)); ctx.closePath();
      ctx.fillStyle = COL.bone; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(h, 46), py(h, -170)); ctx.quadraticCurveTo(px(h, 64), py(h, -142), px(h, 46), py(h, -108));
      ctx.strokeStyle = '#d3b594'; ctx.lineWidth = 5; ctx.stroke();
    }
    shape(ctx, G, [-50, 0, -47, -52, -51, -74, -46, -116, -34, -130, 34, -130, 46, -116, 51, -74, 47, -52, 50, 0], D, {
      side: [[-50, 50, -132, 0, 0.24]],
      inside: (c) => {
        c.fillStyle = D.hi; c.fillRect(G.x - 34, G.y - 127, 50, 5);
        marks(c, G, [[-42, -28, -32, -28, -32, -20], [32, -40, 42, -40], [-44, -58, -36, -58], [34, -14, 42, -14]], D.line, 1.8);
      },
    });
    const p = 0.86 + 0.14 * Math.sin(t * 2.6), q = 0.88 + 0.08 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 11.9 + 1);
    // the eyes under a heavy brow
    oval(ctx, G.x - 23, G.y - 88, 19, 13, 'rgba(255,120,30,' + (0.4 * p).toFixed(3) + ')'); oval(ctx, G.x + 23, G.y - 88, 19, 13, 'rgba(255,120,30,' + (0.4 * p).toFixed(3) + ')');
    for (const d of [-1, 1]) {
      const h = { x: G.x, y: G.y, s: 1, f: d };
      shape(ctx, h, [9, -82, 37, -97, 35, -84, 22, -78], { c: '#ff8a26' }, { lw: 2.6 });
      shape(ctx, h, [17, -83.5, 31, -91, 30, -84.5, 22, -81.5], { c: '#ffe873' }, { lw: 0.01 });
      shape(ctx, h, [2, -90, 40, -113, 45, -101, 6, -80], { c: D.s }, { lw: 2.6 });
      shape(ctx, h, [2.5, -66, 8, -72, 9, -64], { c: COL.gloom }, { lw: 1 });
    }
    // the mouth: a glowing doorway with fangs, its light on the road
    oval(ctx, G.x, G.y + 6, 47, 14, 'rgba(255,150,40,' + (0.42 * q).toFixed(3) + ')');
    ctx.beginPath(); archIn(ctx, G, 0, 1, 52, 56); ctx.fillStyle = COL.gloom; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 3; ctx.stroke();
    const gr = ctx.createLinearGradient(0, G.y - 50, 0, G.y);
    gr.addColorStop(0, '#d6361f'); gr.addColorStop(0.5, '#ff8a26'); gr.addColorStop(1, '#ffe067');
    ctx.beginPath(); archIn(ctx, G, 0, 0, 42, 50); ctx.fillStyle = gr; ctx.fill();
    oval(ctx, G.x, G.y - 12, 13 * q, 13 * q, 'rgba(255,246,190,0.6)');
    ctx.beginPath(); polyIn(ctx, G, [-19, -39, -10, -46, -11, -26]); polyIn(ctx, G, [19, -39, 10, -46, 11, -26]); polyIn(ctx, G, [-7, -48, 0, -49, -3, -36]); polyIn(ctx, G, [7, -48, 1, -49, 4, -36]);
    ctx.fillStyle = COL.bone; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.8; ctx.stroke();
  }

  /* ------------------------------------------------------------------ your castle */
  function myCastle(ctx, t) {
    const S = COL.pale, G = { x: MINE.x, y: MINE.y, s: 1, f: 1 };
    oval(ctx, G.x + 4, G.y, 88, 12, 'rgba(43,30,20,0.24)');
    shape(ctx, G, battle(-34, 34, 0, -70, 4, 10), S, {
      side: [[-34, 34, -30, 0, 1]],
      inside: (c) => marks(c, G, [[-30, -56, -20, -56], [14, -60, 24, -60, 24, -53], [-28, -38, -28, -30, -20, -30], [22, -40, 32, -40]], S.line, 1.8),
    });
    arch(ctx, G, 0, 0, 46, 54, S.s, 2.6);
    // the wooden door: planks, two iron bands, a ring
    ctx.beginPath(); archIn(ctx, G, 0, 1, 36, 46); ctx.fillStyle = COL.wood.c; ctx.fill();
    marks(ctx, G, [[-9, 0, -9, -40], [0, 0, 0, -44], [9, 0, 9, -40]], COL.wood.s, 2);
    marks(ctx, G, [[-17, -13, 17, -13], [-17, -29, 17, -29]], '#5a6571', 3.6);
    ctx.beginPath(); archIn(ctx, G, 0, 1, 36, 46); ctx.strokeStyle = COL.ink; ctx.lineWidth = 3; ctx.stroke();
    oval(ctx, G.x + 5, G.y - 20, 2.6, 2.6, '#ffc83a');
    for (const d of [-1, 1]) {
      const cx = d * 52;
      pole(ctx, G.x + cx, G.y - 112, G.x + cx, G.y - 150, 3.4, COL.wood.c); flag(ctx, G.x + cx + 2, G.y - 150, 29, 18, COL.blue, t);
      tower(ctx, G, cx, 44, 2, -96, S);
      banner(ctx, G.x + cx, G.y - 78, 20, 46, COL.blue, false);
    }
  }
  // a small blue pennant on a pole, along the home road
  function pennant(ctx, G, t, shadow) {
    oval(ctx, G.x + 4, G.y + 1, 11, 4, shadow);
    pole(ctx, G.x, G.y, G.x, py(G, -58), 3.6, COL.wood.c); flag(ctx, G.x + 2, py(G, -58), 26 * G.s, 17 * G.s, COL.blue, t);
  }

  /* ------------------------------------------------------------------ what stands where */
  // boxOf(k, s, f, v): how far kind k at size s reaches: [left, right, up, down, ground depth above the foot]. Shadows, flags (at their
  // widest wave) and outlines are inside it. s is the height for a pine, the radius for a bush and a rock, else a scale.
  function boxOf(k, s, f, v) {
    const m = (l, r) => (f < 0 ? [r, l] : [l, r]);
    let q;
    switch (k) {
      case 'pine': return [s * 0.38 + 2, s * 0.42 + 2, s + 2, s * 0.09 + 2, s * 0.09];
      case 'bush': return [s * 1.42 + 3, s * 1.64 + 3, s * 1.42 + 3, s * 0.5 + 3, s * 0.4];
      case 'rock': return [s * 1.15 + 2, s * 1.2 + 4, s * 1.06 + 2, s * 0.32 + 2, s * 0.35];
      case 'dead': q = m(38 * s, 40 * s); return [q[0] + 5, q[1] + 5, 98 * s + 6, 6 * s + 6, 8 * s];
      case 'towerA': case 'towerB': case 'wallA': case 'wallB': case 'stub': {
        const p = RUINS[k].p, a = p[0], b = p[p.length - 2];
        let hi = 0, lo = 0, le = 0;
        for (let i = 0; i < p.length; i += 2) { hi = Math.max(hi, p[i]); le = Math.max(le, -p[i]); lo = Math.max(lo, -p[i + 1]); }
        q = m(le * s, hi * s);
        const c = f * s * (a + b) / 2, h = (b - a) * 0.56 * s;
        return [Math.max(q[0] + 2, h - c - 6 * s), Math.max(q[1] + 2, h + c + 6 * s), lo * s + 2, 10 * s + 2, 10 * s];
      }
      case 'rubble': return [30 * s + 3, 37 * s + 3, 18 * s + 3, 11 * s + 3, 12 * s];
      case 'torn': q = m(5 * s, 38 * s); return [Math.max(q[0] + 6, 10), Math.max(q[1] + 6, 18), 86 * s + 5, 6, 5];
      case 'tent': return [59 * s + 2, 69 * s + 2, 99 * s + 4, 11 * s + 2, 14 * s];
      case 'fire': return [43 * s, 43 * s, 54 * s + 3, 17 * s + 3, 16 * s];
      case 'stakes': { const w = v[0] * 6 * s; return [w + 4, w + 15, v[2] * 1.09 * s + 3, (v[1] + 6) * s + 4, 6 * s]; }
      case 'rack': return [33 * s + 4, 38 * s + 4, 87 * s + 3, 10 * s + 3, 6 * s];
      case 'lookout': return [31 * s + 3, 38 * s + 5, 145 * s + 4, 9 * s + 3, 8 * s];
      case 'crate': return [17 * s + 2, 23 * s + 2, 26 * s + 2, 5 * s + 2, 6 * s];
      case 'darkwall': return [61 * s + 2, 72 * s + 2, 91 * s + 2, 12 * s + 2, 12 * s];
      case 'standard': return [20 * s + 3, 20 * s + 6, 103 * s + 3, 4 * s + 3, 5];
      case 'pennant': return [10, 28 * s + 6, 58 * s + 8, 6, 5];
      case 'foe': return [168, 168, 212, 28, 20];
      case 'mine': return [86, 94, 157, 13, 10];
      default: return [0, 0, 0, 0, 0];
    }
  }
  // partsOf(k, s, v): the drawn shape itself (no shadow) as a few local boxes [x0, x1, top, foot], for telling what it covers: a tent or
  // a pine is wide at its foot and thin at its top. null: the whole box.
  function partsOf(k, s, v) {
    switch (k) {
      case 'pine': return [[-0.39 * s, 0.39 * s, -0.42 * s, 0.03 * s], [-0.27 * s, 0.27 * s, -0.66 * s, -0.42 * s], [-0.13 * s, 0.13 * s, -s, -0.66 * s]];
      case 'dead': return [[-13, 14, -50, 3], [-38, 38, -80, -50], [-24, 27, -98, -80]];
      case 'towerA': return [[-68, -8, -121, 0], [-14, 38, -67, 0], [38, 74, -42, 0]];
      case 'towerB': return [[-42, 19, -119, 0], [-74, -34, -46, 0], [18, 66, -64, 0]];
      case 'wallA': return [[-74, -25, -77, 0], [-26, 26, -60, 0], [24, 72, -40, 0]];
      case 'wallB': return [[-62, 24, -75, 0], [22, 54, -56, 0]];
      case 'torn': return [[-3, 12, -86, 0], [8, 40, -80, -33]];
      case 'tent': return [[-57, 57, -18, 1], [-51, 51, -44, -18], [-27, 27, -62, -44], [-13, 12, -98, -62]];
      case 'fire': return [[-27, 27, -12, 14], [-16, 16, -50, -12]];
      case 'stakes': { const w = v[0] * 6, a = v[1], h = -v[2] * 1.08; return [[-w * 0.4, w * 0.4, h, a * 0.16], [-w * 0.75, -w * 0.4, h + a * 0.16, a * 0.57], [w * 0.4, w * 0.75, h + a * 0.16, a * 0.57], [-w, -w * 0.75, h + a * 0.56, a], [w * 0.75, w, h + a * 0.56, a]]; }
      case 'rack': return [[-32, 32, -42, 3], [-30, 31, -87, -42]];
      case 'lookout': return [[-26, 26, -118, 1], [-3, 30, -143, -118]];
      case 'darkwall': return [[-60, -14, -55, 0], [-21, 34, -92, 3], [26, 60, -53, 0]];
      case 'standard': return [[-20, 20, -104, -26], [-4, 4, -26, 1]];
      case 'pennant': return [[-4, 4, -60, 1], [0, 29, -63, -36]];
      case 'foe': return [[-152, 152, -206, 14]];
      case 'mine': return [[-80, 80, -120, 3], [-55, 84, -154, -120]];
      default: return null;
    }
  }
  function item(k, x, y, s, f, v) {
    f = f === -1 ? -1 : 1; v = v === undefined ? 0 : v;
    const b = boxOf(k, s, f, v), x0 = x - b[0], x1 = x + b[1], y0 = y - b[2], y1 = y + b[3];
    const own = k === 'pine' ? 1 : s, parts = partsOf(k, s, v);      // a pine's boxes are already at its size
    return {
      k, x, y, s, f, v, x0, x1, y0, y1, g0: y - b[4],
      parts: parts ? parts.map(([l, r, a, d]) => ({ x0: x + own * (f < 0 ? -r : l), x1: x + own * (f < 0 ? -l : r), y0: y + own * a, y1: y + own * d })) : [{ x0, x1, y0, y1 }],
    };
  }
  // the hand-placed things: [kind, x, foot y, size, mirror, extra]
  const PLACED = [
    ['foe', FOE.x, FOE.y, 1], ['mine', MINE.x, MINE.y, 1],
    // castle gates
    ['pine', 10, 300, 84], ['pine', 350, 302, 88], ['pine', 50, 322, 62], ['pine', 316, 326, 60],
    ['rubble', 106, 290, 0.8, 1, 'dark'], ['rubble', 246, 290, 0.8, -1, 'dark'],
    ['darkwall', 78, 420, 1.05], ['standard', 300, 412, 0.95], ['pine', 342, 440, 98], ['dead', 20, 470, 0.8],
    ['rock', 136, 446, 13], ['bush', 60, 470, 15], ['pine', 100, 520, 84], ['standard', 150, 500, 0.8], ['pine', 32, 548, 104],
    ['bush', 318, 488, 17], ['rock', 336, 520, 12],
    ['darkwall', 282, 604, 1.1, -1], ['pine', 346, 640, 104], ['rubble', 214, 628, 0.9, 1, 'dark'], ['pine', 26, 640, 92], ['standard', 66, 602, 0.8],
    ['rock', 252, 646, 12],
    // the war camp: whole forts open toward the road, each with its stake wall [stakes, how far its ends come forward, height] behind,
    // the skull banner, a tent, a fire, a rack of arms, a crate and a short piece of wall in front
    ['stakes', 61, 742, 1, 1, [9, 24, 64]], ['standard', 26, 773, 1.15], ['tent', 60, 800, 1], ['rack', 146, 812, 0.9], ['fire', 98, 852, 0.88], ['crate', 154, 842, 0.95], ['stakes', 32, 866, 1, 1, [5, 6, 40]],
    ['stakes', 319, 738, 0.9, 1, [6, 14, 62]], ['standard', 342, 762, 0.86], ['tent', 320, 794, 0.64, -1], ['fire', 312, 832, 0.66],
    ['lookout', 42, 1007, 0.92], ['bush', 18, 1006, 12],
    ['stakes', 304, 934, 1, 1, [9, 24, 64]], ['standard', 336, 966, 1.15], ['tent', 301, 994, 1, -1], ['rack', 212, 1000, 0.95], ['fire', 250, 1046, 0.88], ['crate', 293, 1052, 0.9], ['stakes', 336, 1068, 1, 1, [4, 5, 40]],
    ['stakes', 60, 1110, 1, 1, [9, 24, 64]], ['standard', 26, 1141, 1.15], ['tent', 60, 1168, 1], ['fire', 154, 1172, 0.92], ['rack', 104, 1240, 0.9], ['crate', 20, 1200, 0.95], ['stakes', 32, 1246, 1, 1, [5, 6, 40]],
    ['stakes', 319, 1140, 0.9, 1, [6, 14, 62]], ['standard', 341, 1168, 0.88], ['rack', 310, 1194, 0.86], ['crate', 294, 1230, 0.9],
    // the old battlefield
    ['dead', 338, 1322, 0.9, -1], ['towerB', 272, 1402, 1.14], ['rubble', 210, 1420, 0.95, 1], ['rock', 344, 1420, 14], ['bush', 324, 1440, 15],
    ['dead', 38, 1360, 0.95], ['stub', 38, 1412, 1.1], ['rubble', 60, 1440, 0.8, -1],
    ['towerA', 84, 1552, 1.12], ['torn', 155, 1592, 1], ['rubble', 40, 1580, 0.95, 1], ['dead', 24, 1656, 0.9], ['bush', 118, 1582, 14],
    ['wallA', 76, 1656, 0.9], ['rubble', 24, 1700, 0.8, -1],
    ['stub', 320, 1532, 1.15, -1], ['dead', 338, 1606, 1, -1], ['rubble', 312, 1630, 0.95, 1], ['rock', 338, 1652, 14],
    ['wallB', 290, 1738, 1.2, -1], ['rock', 206, 1734, 13], ['torn', 338, 1756, 0.9, -1],
    ['towerB', 278, 1846, 1.02, -1], ['rubble', 224, 1840, 0.9, 1], ['dead', 344, 1890, 0.85, -1], ['bush', 326, 1862, 14],
    ['dead', 42, 1782, 1.02], ['stub', 40, 1846, 1.15], ['rubble', 74, 1862, 0.85, -1], ['rock', 24, 1874, 14],
    // home fields
    ['pine', 28, 2650, 100], ['bush', 70, 2668, 16], ['pine', 40, 2744, 108], ['pine', 96, 2752, 84], ['pine', 14, 2800, 86], ['bush', 74, 2790, 20], ['bush', 116, 2780, 17], ['rock', 126, 2822, 13],
    ['pine', 24, 2880, 92], ['pennant', 157, 2780, 1], ['rock', 18, 2964, 12], ['bush', 54, 2966, 13],
    ['pine', 226, 2616, 82], ['pine', 288, 2612, 104], ['pine', 340, 2648, 112], ['bush', 258, 2636, 17], ['bush', 306, 2668, 18], ['rock', 250, 2676, 15],
    ['pine', 338, 2748, 92], ['bush', 308, 2776, 16], ['rock', 338, 2790, 15],
    ['pine', 330, 2876, 108], ['bush', 286, 2882, 19], ['rock', 234, 2896, 16], ['pennant', 214, 2930, 1], ['bush', 306, 2950, 14], ['pine', 344, 3002, 80],
    ['bush', 108, 3197, 13], ['bush', 263, 3198, 14], ['bush', 196, 3109, 12], ['pine', 338, 3134, 74], ['bush', 334, 3202, 16], ['rock', 292, 3240, 13], ['bush', 118, 3286, 22], ['pine', 336, 3316, 96], ['bush', 284, 3308, 20], ['rock', 190, 3300, 15], ['bush', 212, 3334, 18], ['bush', -2, 3318, 12], ['pine', 108, 3342, 60],
  ];

  /* ------------------------------------------------------------------ keeping the road clear */
  const STONE_BOX = freeze({ x: STONE.rx + 5, up: STONE.ry + 5, down: STONE.ry + STONE.depth + 5 });
  function hitsStone(b) {
    return STOPS.some((q) => b.x1 > q.x - STONE_BOX.x && b.x0 < q.x + STONE_BOX.x && b.y1 > q.y - STONE_BOX.up && b.y0 < q.y + STONE_BOX.down);
  }
  // BANDS: things sorted into strips of the land BAND tall, so a question about one spot looks at a few of them and not at all
  const BAND = 32, BANDS = Math.ceil(H / BAND) + 1;
  function bandOf(y) { return Math.max(0, Math.min(BANDS - 1, Math.floor(y / BAND))); }
  function newBands() { const out = []; for (let i = 0; i < BANDS; i++) out.push([]); return out; }
  // does the road's middle (mid: its points in bands) come within m of the box?
  function nearMiddle(mid, x0, y0, x1, y1, m) {
    for (let i = bandOf(y0 - m), z = bandOf(y1 + m); i <= z; i++) {
      for (const q of mid[i]) {
        const dx = q[0] < x0 ? x0 - q[0] : q[0] > x1 ? q[0] - x1 : 0, dy = q[1] < y0 ? y0 - q[1] : q[1] > y1 ? q[1] - y1 : 0;
        if (dx * dx + dy * dy < m * m) return true;
      }
    }
    return false;
  }
  // an item may stand here: its foot is off the sand, and nothing of it reaches the road's middle or a stone
  function stands(mid, b) { return !b.parts.some((p) => hitsStone(p) || nearMiddle(mid, p.x0, p.y0, p.x1, p.y1, 16)) && !nearMiddle(mid, b.x0 + 4, b.g0, b.x1 - 6, b.y1 - 3, 34); }

  // the woods: a loose grid from the area's top to its foot, a big pine where one fits, else a smaller one, else a bush
  function growWoods(mid) {
    const out = [];
    for (let r = 0; r < 12; r++) {
      const y = 1950 + r * 56;
      for (let c = 0; c < 8; c++) {
        const n = r * 17 + c * 3.1, x = -6 + c * 57 + (r % 2 ? 28 : 0) + (hash(n) - 0.5) * 14, yy = y + (hash(n + 0.7) - 0.5) * 18;
        if (x > W + 8) continue;
        const sizes = [98 + hash(n + 2.3) * 24, 82, 66];
        let done = null;
        for (const h of sizes) { const it = item('pine', x, yy, h); if (stands(mid, it)) { done = it; break; } }
        if (!done) { const it = item('bush', x, yy, 13 + hash(n + 4.1) * 5); if (stands(mid, it)) done = it; }
        if (done) out.push(done);
      }
    }
    return out;
  }
  // small things in the gaps, by area
  function scatter(mid, items, flat) {
    const out = [], shapes = newBands();
    for (const b of items) for (const p of b.parts) for (let i = bandOf(p.y0), z = bandOf(p.y1 + 9); i <= z; i++) shapes[i].push(p);
    for (let r = 0; r < 125; r++) {
      const y0 = 336 + r * 24;
      for (let c = 0; c < 13; c++) {
        const n = r * 23 + c * 5.7 + 9, x = 6 + c * 29 + (r % 2 ? 14 : 0) + (hash(n) - 0.5) * 14, y = y0 + (hash(n + 1.9) - 0.5) * 12;
        if (x > W - 4 || y > H - 4 || (y > 2950 && x < 92)) continue;
        if ((y > 2950 && y < 3044 && x < 122) || (y > 3180 && y < 3224 && Math.abs(x - MINE.x) < 46)) continue;      // the side path, your door
        if (nearMiddle(mid, x - 6, y - 6, x + 6, y + 3, 46)) continue;
        if (shapes[bandOf(y)].some((p) => x > p.x0 - 7 && x < p.x1 + 7 && y > p.y0 && y < p.y1 + 9)) continue;
        const k = hash(n + 3.3), a = AREAS.findIndex((q) => y >= q.y0 && y < q.y1);
        const flower = a === 0 ? 0.7 : 0, small = a === 0 ? 0.76 : a === 1 ? 0.3 : a === 2 ? 0.16 : a === 3 ? 0 : 0.12, peb = a === 0 ? 0.79 : a === 1 ? 0.36 : 0.56;
        if (k < flower) flat.daisies.push([x, y, 0.9 + hash(n + 5) * 0.45]);
        else if (k < small) { const it = item('bush', x, y, 9 + hash(n + 6) * 5); if (stands(mid, it)) out.push(it); }
        else if (k < peb) flat.pebbles.push([x, y, 2.6 + hash(n + 7) * 2.8]);
        else if (k < 0.92) flat.tufts.push([x, y, 0.95 + hash(n + 8) * 0.5]);
      }
    }
    return out;
  }
  // the daisies on the home fields' open spots; scatter adds more
  const DAISIES = [[86, 3066], [222, 3232], [190, 2922], [262, 2914], [276, 2716], [306, 2712], [168, 2806], [56, 2912], [78, 2888], [290, 2822], [324, 2806], [232, 3292], [256, 3318], [156, 3310], [346, 3040], [48, 2820], [196, 2868], [150, 3240], [340, 3158]].map(([x, y], i) => [x, y, 1 + hash(i * 3.3) * 0.4]);
  // land() -> { middle, items, flat }: worked out once, on the first draw and not at load, then kept (it is the same every time)
  let LAND = null;
  function land() { return LAND || (LAND = buildLand()); }
  function buildLand() {
    const middle = roadMiddle(), mid = newBands(), flat = { tufts: [], daisies: DAISIES.slice(), pebbles: [] };
    for (const q of middle) mid[bandOf(q[1])].push(q);
    const list = PLACED.map((q) => item(q[0], q[1], q[2], q[3], q[4], q[5])).concat(growWoods(mid));
    const all = list.concat(scatter(mid, list, flat));
    return { middle, flat, items: all.map((it, i) => ({ it, i })).sort((a, b) => a.it.y - b.it.y || a.i - b.i).map((q) => q.it) };
  }
  // trodden earth under the camp and ash on the battlefield: [x, y, rx, ry, colour], drawn on the grass
  const PATCHES = freeze([
    ...[[84, 806, 104, 50], [322, 798, 46, 34], [284, 1000, 104, 50], [84, 1176, 104, 52], [322, 1178, 46, 34]].map((q) => [...q, 'rgba(196,150,84,0.42)']),
    ...[[78, 1562, 92, 24], [270, 1412, 92, 24], [84, 1690, 84, 20], [276, 1852, 88, 22], [278, 1732, 80, 18], [44, 1420, 50, 18]].map((q) => [...q, 'rgba(112,104,104,0.24)']),
    ...[[78, 428, 92, 22], [276, 600, 92, 22], [180, 280, 170, 30]].map((q) => [...q, 'rgba(70,50,96,0.24)']),
    [MINE.x, 3197, 33, 10, COL.sand.s], [MINE.x, 3196, 26, 7, COL.sand.c],          // the worn patch at your door
  ]);
  const BLOTS = (function () {
    const out = [];
    for (let i = 0; i < 96; i++) out.push([hash(i * 3.1 + 2) * W, 250 + i * 33 + hash(i * 7.7) * 24, 34 + hash(i * 1.3 + 5) * 44, 7 + hash(i * 2.9 + 1) * 8]);
    return freeze(out);
  })();

  /* ------------------------------------------------------------------ the ground */
  // the whole sky, the far hills and a line of small far pines (only when the slice reaches them)
  const HORIZON = 230;
  const CLOUDS = freeze([[52, 44, 0.86, 0], [304, 34, 0.96, 2], [176, 20, 0.6, 4], [338, 112, 0.62, 1], [18, 122, 0.66, 3]]);
  const PUFFS = freeze([[-30, 3, 14], [-12, -7, 18], [11, -11, 21], [32, 1, 15]]);
  function sky(ctx, P, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, HORIZON);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, HORIZON);
    for (const [x0, y, s, k] of CLOUDS) {
      const x = x0 + Math.sin(t * 0.16 + k * 1.7) * 9;
      ctx.beginPath();
      for (const [dx, dy, r] of PUFFS) { ctx.moveTo(x + (dx + r) * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); }
      ctx.rect(x - 44 * s, y + 4 * s, 90 * s, 13 * s);
      ctx.strokeStyle = P.cloud.e; ctx.lineWidth = 4.4 * s; ctx.stroke(); ctx.fillStyle = P.cloud.c; ctx.fill();
      ctx.fillStyle = P.cloud.s; ctx.fillRect(x - 43 * s, y + 11 * s, 88 * s, 6 * s);
    }
    ctx.beginPath(); ctx.moveTo(-4, HORIZON); ctx.lineTo(-4, 196); ctx.quadraticCurveTo(50, 166, 110, 196); ctx.quadraticCurveTo(180, 176, 250, 196); ctx.quadraticCurveTo(312, 162, 364, 194); ctx.lineTo(364, HORIZON); ctx.closePath();
    ctx.fillStyle = P.hill.c; ctx.fill(); ctx.strokeStyle = P.hill.e; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 28; i++) {
      const x = -4 + i * 13.6 + (hash(i * 1.37) - 0.5) * 6, h = 17 + hash(i * 2.31 + 0.7) * 13, b = 214 - 16 * (1 - Math.pow((x - 180) / 184, 2)) + 4;
      ctx.moveTo(x, b - h); ctx.lineTo(x + h * 0.32, b); ctx.lineTo(x - h * 0.32, b); ctx.closePath();
    }
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = P.farTree.c; ctx.fill();
  }
  function grass(ctx, top, foot) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of COL.grass) gr.addColorStop(k, c);
    ctx.fillStyle = gr;
    if (top < HORIZON) {
      ctx.beginPath(); ctx.moveTo(-6, 216); ctx.quadraticCurveTo(180, 180, 366, 216); ctx.lineTo(366, foot + 6); ctx.lineTo(-6, foot + 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6, 216); ctx.quadraticCurveTo(180, 180, 366, 216); ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.4; ctx.stroke();
    } else ctx.fillRect(0, top, W, foot - top);
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      BLOTS.forEach(([x, y, rx, ry], i) => { if (i % 2 === k && y + ry > top && y - ry < foot) { ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); } });
      ctx.fillStyle = k ? COL.blot : COL.dip; ctx.fill();
    }
    for (const [x, y, rx, ry, c] of PATCHES) if (y + ry > top && y - ry < foot) oval(ctx, x, y, rx, ry, c);
  }
  // the parts of the road that touch the slice, joined into runs
  function curvesIn(ctx, list, top, foot) {
    let on = false;
    ctx.beginPath();
    for (const c of list) {
      const a = Math.min(c[1], c[3], c[5], c[7]) - 60, b = Math.max(c[1], c[3], c[5], c[7]) + 60;
      if (b < top || a > foot) { on = false; continue; }
      if (!on) ctx.moveTo(c[0], c[1]);
      ctx.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]);
      on = true;
    }
  }
  const PEBBLE_FROM = 46;
  function road(ctx, middle, top, foot) {
    const spur = SPUR_Y[1] > top && SPUR_Y[0] < foot;
    const both = (w, k, colour) => {
      ctx.strokeStyle = colour;
      if (spur) { ctx.beginPath(); for (const c of SPUR) { if (c === SPUR[0]) ctx.moveTo(c[0], c[1]); ctx.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]); } ctx.lineWidth = k; ctx.stroke(); }
      curvesIn(ctx, CURVES, top, foot); ctx.lineWidth = w; ctx.stroke();
    };
    both(ROAD.rim, 50, COL.rim); both(ROAD.edge, 42, COL.sand.e); both(ROAD.w, 34, COL.sand.s); both(ROAD.w - 13, 24, COL.sand.c);
    ctx.beginPath();
    // n numbers a pebble's shape and place; PEBBLE_FROM keeps each one where it was when the road's first stretch was longer
    for (let n = 6; n < middle.length + PEBBLE_FROM; n += 7) {
      const at = middle[n - PEBBLE_FROM];
      if (!at) continue;
      const [mx, my] = at, x = mx + (hash(n * 2.9) - 0.5) * 54, y = my + (hash(n * 4.7) - 0.5) * 12, r = 1.6 + hash(n) * 2.4;
      if (y + r > top && y - r < foot) { ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); }
    }
    ctx.fillStyle = COL.pebble; ctx.fill();
  }
  function riverIn(ctx, dx, dy) {
    const p = RIVER;
    ctx.beginPath(); ctx.moveTo(p[0][0] + dx, p[0][1] + dy);
    for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0] + dx, p[i][1] + dy, (p[i][0] + p[i + 1][0]) / 2 + dx, (p[i][1] + p[i + 1][1]) / 2 + dy);
    ctx.lineTo(p[p.length - 1][0] + dx, p[p.length - 1][1] + dy);
  }
  function river(ctx, t) {
    const run = (dx, dy, w, c) => { riverIn(ctx, dx, dy); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
    run(0, 0, 64, COL.ink); run(0, 0, 58, COL.earth.c); run(0, 4, 50, COL.earth.s);
    run(0, 5, 45, COL.ink); run(0, 5, 40, COL.water.s); run(-3, 4, 31, COL.water.c);
    // glints sliding down the water
    ctx.save();
    ctx.setLineDash([13, 34]); ctx.lineDashOffset = -t * 15; run(-9, 5, 2.8, COL.water.hi);
    ctx.setLineDash([20, 47]); ctx.lineDashOffset = 21 - t * 11; run(6, 6, 2.8, COL.water.hi);
    ctx.restore();
    // the plank bridge
    const B = BRIDGE;
    ctx.save();
    ctx.translate(B.x, B.y); ctx.rotate(B.a);
    ctx.fillStyle = 'rgba(20,40,80,0.28)'; ctx.fillRect(-B.half + 8, -B.wide + 7, B.half * 2 - 14, B.wide * 2 + 4);
    ctx.fillStyle = COL.wood.c; ctx.fillRect(-B.half, -B.wide, B.half * 2, B.wide * 2);
    ctx.fillStyle = COL.wood.hi; ctx.fillRect(-B.half, -B.wide, B.half * 2, 6);
    ctx.fillStyle = COL.wood.s; ctx.fillRect(-B.half, B.wide - 7, B.half * 2, 7);
    ctx.beginPath(); for (let i = 1; i < 6; i++) { const x = -B.half + (i * B.half) / 3; ctx.moveTo(x, -B.wide); ctx.lineTo(x, B.wide); }
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeRect(-B.half, -B.wide, B.half * 2, B.wide * 2);
    for (const d of [-1, 1]) {
      ctx.fillStyle = COL.wood.hi;
      ctx.beginPath(); ctx.rect(d * B.half - 4, -B.wide - 6, 8, 12); ctx.rect(d * B.half - 4, B.wide - 6, 8, 12); ctx.fill(); ctx.lineWidth = 2.4; ctx.stroke();
    }
    ctx.restore();
  }
  function flats(ctx, P, FLAT, top, foot) {
    const seen = (q) => q[1] + 14 > top && q[1] - 16 < foot;
    ctx.beginPath();
    for (const q of FLAT.tufts) {
      if (!seen(q)) continue;
      const [x, y, k] = q;
      ctx.moveTo(x - 4 * k, y); ctx.lineTo(x - 7 * k, y - 6 * k); ctx.moveTo(x, y); ctx.lineTo(x, y - 9 * k); ctx.moveTo(x + 4 * k, y); ctx.lineTo(x + 7 * k, y - 6 * k);
    }
    ctx.strokeStyle = P.tuft; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.beginPath();
    for (const q of FLAT.pebbles) if (seen(q)) { ctx.moveTo(q[0] + q[2] * 1.3, q[1]); ctx.ellipse(q[0], q[1], q[2] * 1.3, q[2], 0, 0, TAU); }
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 3.4; ctx.stroke(); ctx.fillStyle = P.rock.c; ctx.fill();
    ctx.beginPath();
    for (const q of FLAT.daisies) {
      if (!seen(q)) continue;
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2, x = q[0] + Math.cos(a) * 4.6 * q[2], y = q[1] + Math.sin(a) * 4 * q[2], r = 3.1 * q[2]; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    }
    ctx.strokeStyle = '#4f8f43'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath();
    for (const q of FLAT.daisies) if (seen(q)) { ctx.moveTo(q[0] + 2.8 * q[2], q[1]); ctx.arc(q[0], q[1], 2.8 * q[2], 0, TAU); }
    ctx.fillStyle = '#ffc83a'; ctx.fill();
  }

  /* ------------------------------------------------------------------ a stone */
  function stoneIn(ctx, x, y, state) {
    const C = Object.prototype.hasOwnProperty.call(STATES, state) ? STATES[state] : STATES.plain, rx = STONE.rx, ry = STONE.ry, d = STONE.depth;
    oval(ctx, x + 3, y + d + 3, rx + 5, ry + 3, 'rgba(90,60,25,0.30)');
    ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.lineTo(x - rx, y + d); ctx.ellipse(x, y + d, rx, ry, 0, PI, 0, true); ctx.lineTo(x + rx, y); ctx.closePath();
    ctx.fillStyle = C.s; ctx.fill(); ctx.strokeStyle = COL.ink; ctx.lineWidth = 3; ctx.stroke();
    // the joints of its side
    ctx.beginPath();
    for (const k of [-0.62, -0.2, 0.24, 0.66]) { const sx = x + rx * k, sy = y + ry * Math.sqrt(1 - k * k); ctx.moveTo(sx, sy + 1); ctx.lineTo(sx, sy + d); }
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = C.c; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, rx - 4.5, ry - 4, 0, PI * 0.95, PI * 1.6); ctx.strokeStyle = C.hi; ctx.lineWidth = 2.6; ctx.stroke();
  }

  /* ------------------------------------------------------------------ one standing thing */
  function thing(ctx, th, P, it, t) {
    const sh = P.shade;
    switch (it.k) {
      case 'pine': pine(ctx, it.x, it.y, it.s, sh); break;
      case 'bush': bush(ctx, it.x, it.y, it.s, sh); break;
      case 'rock': TWC.menuArt.prop(ctx, th, 'rock', it.x, it.y, it.s, 0); break;
      case 'dead': dead(ctx, it, sh); break;
      case 'towerA': case 'towerB': case 'wallA': case 'wallB': case 'stub': ruin(ctx, it, it.k, sh); break;
      case 'rubble': rubble(ctx, it, it.v === 'dark' ? COL.dark : COL.ruin, sh); break;
      case 'torn': torn(ctx, it, t, sh); break;
      case 'tent': tent(ctx, it, sh); break;
      case 'fire': fire(ctx, it, t); break;
      case 'stakes': stakes(ctx, it, it.v[0], it.v[1], it.v[2], sh); break;
      case 'rack': rack(ctx, it, sh); break;
      case 'lookout': lookout(ctx, it, t, sh); break;
      case 'crate': crate(ctx, it, sh); break;
      case 'darkwall': darkwall(ctx, it, sh); break;
      case 'standard': standard(ctx, it, sh); break;
      case 'pennant': pennant(ctx, it, t, sh); break;
      case 'foe': foeCastle(ctx, t); break;
      case 'mine': myCastle(ctx, t); break;
      default: break;
    }
  }

  /* ------------------------------------------------------------------ the public two */
  function draw(ctx, th, o) {
    if (!TWC.menuArt) return false;
    o = o || NO;
    const P = TWC.menuArt.palette(th), top = num(o.top, 0), height = Math.max(0, num(o.height, 640)), t = num(o.t, 0), foot = top + height, L = land();
    const stateOf = typeof o.state === 'function' ? o.state : null;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, height); ctx.clip();
    ctx.translate(0, -top);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (top < HORIZON) sky(ctx, P, t);
    grass(ctx, top, foot);
    road(ctx, L.middle, top, foot);
    if (foot > RIVER_Y[0] && top < RIVER_Y[1]) river(ctx, t);
    flats(ctx, P, L.flat, top, foot);
    for (const q of STOPS) if (q.y + STONE.ry * 2 + STONE.depth > top && q.y - STONE.ry * 2 < foot) stoneIn(ctx, q.x, q.y, stateOf ? stateOf(q.n) : 'plain');
    for (const it of L.items) if (it.y1 > top && it.y0 < foot) thing(ctx, th, P, it, t);
    ctx.restore();
    return true;
  }
  function stone(ctx, th, x, y, state, t) {
    void th; void t;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    stoneIn(ctx, num(x, 0), num(y, 0), state);
    ctx.restore();
    return true;
  }

  TWC.slotsRoad = Object.freeze({ W, H, AREAS, STOPS, STONE, draw, stone });
})(globalThis);
