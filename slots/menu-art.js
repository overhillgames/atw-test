/* Tower Wars concept sheet 8: menu-art.js, the main menu's picture (TWC.menuArt). Plan .plans/ltw-slots-sheet-8-main-menu.md, step 2,
   "The contract". A classic script on the one global TWC, loaded after sheet 7's slots-packs.js. Loading it defines TWC.menuArt and does
   nothing else: no DOM, no canvas, no timer, no storage, no random source, no clock. Every function draws in logical 360 x 640 units into
   the context it is given, saves and restores it, and is a function of its arguments only (t is the screen's own clock in seconds).

   ===== TWC.menuArt =====
   PALETTES   frozen, keyed by name: 'toy' (day: blue sky, white clouds, green grass, sand lane) and 'glow' (night: dark sky, stars, the
              same shapes in the Neon look's colours; kept here but never used, since the menu is one look whatever is worn). Each holds the
              scene's materials ({ c fill, s shade, e outline }), the logo's colours, the buttons' colours (read by menu-screen.js) and the
              icons' colours.
   palette(th) always the day (toy) palette, whatever th is (the glow theme and the ink theme included).
   LAYOUT     frozen numbers: horizon, lane, farGate, nearGate, fighters, walker, logo, trees, rocks, clouds. Positions are in screen units.
   TEXT       frozen { top: 'TOWER', bottom: 'WARS' }.
   ICONS      frozen ['gear', 'help', 'brush', 'trophy', 'globe'].
   PROPS      frozen ['pine', 'rock', 'tuft'], the scenery pieces prop() draws.
   prop(ctx, th, kind, x, base, size, t)   one scenery piece in the day palette, standing on y = base: 'pine' (size is its height),
              'rock' (size is its radius), 'tuft' (size is a scale, 1 the menu's own). t is the clock in seconds (the pine and the tuft
              sway). Returns true, or false and draws nothing for any other kind. The scene draws its own trees, rocks and tufts through it.
   scene(ctx, th, t, o)   the whole 360 x 640 picture behind the buttons: sky, drifting clouds, soft far hills and a line of small far
              trees on the horizon, grass, the lane narrowing toward the far gate, pebbles, rocks, grass tufts, pine trees down both
              sides, the far gate (the Rival's), the near gate (yours), the flags waving, the fighters bobbing (five in front of the near
              gate, spread so no two bodies overlap by more than a quarter of the smaller one's width and no fighter's feet lie inside
              the reach of Play's pulse ring) and one Grunt walking up the lane every LAYOUT.walker.every seconds (smaller as it nears the
              far gate, fading out in the last tenth of the walk).
              o { look: a TWC.slotsPacks look or null, far: a look or null, fighters: true, walker: true }. fighters false draws no
              fighter and no walker; walker false draws no walking Grunt.
              Gates and fighters: your gate and your fighters are drawn with TWC.slotsPacks.draw.gate / .unit in o.look when that helper
              returns true, else with the engine's TWC.draw.gate (part 'back', so no HP bar) and TWC.draw.unit in th. The far gate is the
              Rival's: with no o.far (missing, null or not an object), or when the pack helper is missing or does not return true for it,
              red flags and band, drawn with the engine's TWC.draw.gate in th (a pack's gate picture is drawn in its own side colour, so
              it cannot show the Rival's red; the engine's gate is the same shape the code packs draw). With a look in o.far and
              TWC.slotsPacks.draw.gate present, the far gate is asked from it: fn(ctx, far, FG.x, FG.y, 0, { scale: FG.scale }); when that
              returns true the engine's foe gate is not drawn, a code look (far.made === 'code') gets the gateway door over it in its own
              theme (far.th when it is a theme, else th) and its own side colour ('you'), and a files look nothing more. A gateway door
              in the side colour is drawn over each gate drawn by the engine or by a code pack (a pack drawn from an artist's files is left
              as the artist drew it). TWC.draw and TWC.slotsPacks.draw are read at call time, never kept.
   logo(ctx, th, x, y, o) "TOWER" over "WARS" centred on x with its top at y. o { scale 1, t 0 } (t gives a slow bob of at most 2 units).
              Letters drawn one at a time in the theme's head font at weight 900, every letter of a word on one baseline: a soft shadow, a
              thick dark outline, a darker lip under each word, the fill, a darker lower part and a light band across the tops; a stone
              battlement with two towers and two red flags behind the top word. Returns { x, y, w, h }, the box it covered.
   icon(ctx, th, name, x, y, size, o) a flat picture centred on x, y, about size across: 'gear', 'help' (a question mark), 'brush',
              'trophy', 'globe'. Drawn with paths only (no text). Returns true, or false and draws nothing for another name. o is unused
              (reserved).
   walkerAt(t) where the walking Grunt is at time t: { p (0..1 through its walk), feet (y), scale, alpha } (read by the check). */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 640, PI = Math.PI, TAU = PI * 2;
  const NO = Object.freeze({});

  /* ------------------------------------------------------------------ small helpers */
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function c01(v) { v = num(v, 0); return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  // hash(n): a fixed pseudo-random 0..1 from a number (the engine's formula, kept here so loading needs nothing).
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function freeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) freeze(o[k]); }
    return o;
  }
  function isTheme(th) { return !!th && typeof th === 'object' && !!th.c; }
  function themeOf(th) { return isTheme(th) ? th : (TWC.themes && TWC.themes.toy) || { id: 'toy', c: {}, lw: 3 }; }

  /* ------------------------------------------------------------------ the palettes */
  const INK = '#2b2238';
  const PALETTES = freeze({
    toy: {
      ink: INK, lw: 3, glowK: 0,
      sky: ['#3f9ff0', '#9ad8ff'], stars: null,
      cloud: { c: '#ffffff', s: '#d6ecfb', e: '#8fc9ee' },
      hill: { c: '#a8dc95', s: '#95d083', e: '#5f9c69' },
      farTree: { c: '#4aa673', s: '#378b5e', e: INK },
      grass: ['#9fdc7c', '#84cb62'], blot: '#9bd981', tuft: '#5aa84a',
      lane: { c: '#f0dca8', s: '#e2c68d', e: INK }, pebble: '#d2b47c',
      tree: { c: '#3ea45e', s: '#2c864b', e: INK }, treeLight: '#66c27c',
      trunk: { c: '#a9693a', s: '#86502a', e: INK },
      rock: { c: '#bcc5ce', s: '#929eaa', e: INK }, rockLight: '#e3e8ec',
      stone: { c: '#d7dde5', s: '#aeb7c3', e: INK },
      flag: { c: '#f2685a', s: '#c9483d', e: INK }, pole: '#8c5529',
      shade: 'rgba(43,30,20,0.20)',
      logo: {
        ink: INK, shadow: 'rgba(25,40,80,0.30)',
        top: { c: '#e9eff8', band: '#ffffff', s: '#c3cfe3', lip: '#7f8eae', edge: null },
        bottom: { c: '#ffc83a', band: '#ffe68f', s: '#f59d1b', lip: '#c4650f', edge: null },
        spark: '#ffffff',
      },
      btn: {
        play: { c: '#ffc83a', s: '#f6a922', lip: '#c97a0c', text: '#b8680a', e: INK },
        mode: { c: '#a983ff', s: '#9369f0', lip: '#6644c4', text: '#5a3aa8', e: INK },
        round: { c: '#2fa3dc', s: '#2287c1', lip: '#1a6290', ring: '#a6e1ff', e: INK },
        gloss: 'rgba(255,255,255,0.42)', pulse: '#ffe27a', stage: '#fff1b0', shine: 'rgba(255,255,255,0.55)',
      },
      icon: {
        white: '#ffffff', whiteS: '#d2e3f1', wood: '#e9a95f', woodS: '#c9843d', metal: '#eef1f5', metalS: '#aab5c1',
        paint: '#ff5d8f', paintS: '#d63f6f', gold: '#ffc83a', goldS: '#e39a14', ocean: '#3aa7ff', oceanS: '#2384d6',
        land: '#5bcf5f', landS: '#3fae4a',
      },
    },
    glow: {
      ink: '#dff4ff', lw: 2, glowK: 0.6,
      sky: ['#04081f', '#16215e'], stars: '#dff4ff',
      cloud: { c: '#131b4c', s: '#0e153c', e: '#33448f' },
      hill: { c: '#0f1844', s: '#0c1338', e: '#3a4fb0' },
      farTree: { c: '#0d2a4a', s: '#0a2038', e: '#2ee8ff' },
      grass: ['#141d50', '#0b1131'], blot: '#111a48', tuft: '#2a3b86',
      lane: { c: '#141e4b', s: '#10183e', e: '#3fe0ff' }, pebble: '#27357a',
      tree: { c: '#0f3a4f', s: '#0a2a3a', e: '#45ffb0' }, treeLight: '#165a6e',
      trunk: { c: '#5a3416', s: '#40240e', e: '#ff9d4d' },
      rock: { c: '#27306a', s: '#1c2452', e: '#8ea6ff' }, rockLight: '#3a4590',
      stone: { c: '#1e2a66', s: '#151e4d', e: '#9db4ff' },
      flag: { c: '#ff3fae', s: '#b02a7a', e: '#ffb0e0' }, pole: '#b8642a',
      shade: 'rgba(0,0,0,0.35)',
      logo: {
        ink: '#050816', shadow: 'rgba(0,0,0,0.55)',
        top: { c: '#e9f7ff', band: '#ffffff', s: '#9fdcff', lip: '#1f6f99', edge: '#2ee8ff' },
        bottom: { c: '#ffb42e', band: '#ffe08a', s: '#ff8a1e', lip: '#8a4a00', edge: '#ff3fae' },
        spark: '#a8f6ff',
      },
      btn: {
        play: { c: '#4a3006', s: '#3c2705', lip: '#1e1302', text: '#8a5a00', e: '#ffb42e' },
        mode: { c: '#25164f', s: '#1d1142', lip: '#0e0822', text: '#5a3aa8', e: '#d08bff' },
        round: { c: '#0b2747', s: '#081e38', lip: '#04101f', ring: '#2ee8ff', e: '#2ee8ff' },
        gloss: 'rgba(255,255,255,0.10)', pulse: '#ffb42e', stage: '#ffe08a', shine: 'rgba(255,255,255,0.18)',
      },
      icon: {
        white: '#e9f7ff', whiteS: '#a8d8f0', wood: '#ff9d4d', woodS: '#b8642a', metal: '#dfe8ff', metalS: '#8ea6ff',
        paint: '#ff3fae', paintS: '#b02a7a', gold: '#ffb42e', goldS: '#c98400', ocean: '#2ea8ff', oceanS: '#1a6fb8',
        land: '#45ff9c', landS: '#22b86a',
      },
    },
  });
  // the menu is one look whatever is worn or chosen: the day palette for every theme (PALETTES.glow stays above, unused)
  function palette(th) { void th; return PALETTES.toy; }

  /* ------------------------------------------------------------------ the layout (screen units) */
  const LAYOUT = freeze({
    horizon: 207,
    lane: { x: 180, top: 222, topW: 96, bottom: 640, bottomW: 184 },
    farGate: { x: 180, y: 204, scale: 0.88 },            // the Rival's; wall base at y + 20 x scale
    nearGate: { x: 180, y: 386, scale: 1.45 },           // yours
    // feet y; ph offsets the bob so they do not move as one. One row across the near gate, 51 apart: bodies (TWC.unitSize x scale)
    // never touch, and every foot, shadow included, stays above the reach of Play's pulse ring (menu-screen.js, ring reach)
    fighters: [
      { kind: 'grunt', x: 78, feet: 436, scale: 1.45, ph: 0.71 },
      { kind: 'grunt', x: 129, feet: 431, scale: 1.3, ph: 0.0 },
      { kind: 'brute', x: 180, feet: 436, scale: 1.2, ph: 0.2 },
      { kind: 'grunt', x: 231, feet: 431, scale: 1.3, ph: 0.37 },
      { kind: 'grunt', x: 282, feet: 436, scale: 1.45, ph: 0.53 },
    ],
    walker: { every: 6, from: 372, to: 224, scaleFrom: 1.15, scaleTo: 0.5, fadeIn: 0.06, fadeOut: 0.1, step: 1.1 },
    logo: { x: 180, y: 12, w: 228, h: 152 },
    // pine trees: [x, base y, height]
    trees: [[16, 228, 100], [62, 223, 64], [302, 221, 60], [344, 230, 100], [20, 308, 78], [342, 334, 78], [24, 438, 80], [338, 508, 74]],
    // rocks: [x, base y, radius]
    rocks: [[62, 240, 12], [320, 256, 11], [96, 300, 7], [270, 292, 7], [38, 328, 13], [334, 364, 14], [30, 492, 11]],
    // clouds: [x, y, size, speed px a second]
    clouds: [[44, 92, 1.0, 5], [262, 130, 1.25, 4], [140, 170, 0.8, 6], [322, 52, 0.7, 7], [-40, 150, 1.1, 4.5]],
  });
  const TEXT = Object.freeze({ top: 'TOWER', bottom: 'WARS' });
  const ICONS = Object.freeze(['gear', 'help', 'brush', 'trophy', 'globe']);
  const PROPS = Object.freeze(['pine', 'rock', 'tuft']);

  // the logo's own numbers, in units below its top (y) and from its centre (x)
  const LOGO = freeze({
    w: 228, h: 152,
    words: [
      { key: 'top', base: 80, cap: 42, width: 200 },
      { key: 'bottom', base: 138, cap: 46, width: 214 },
    ],
    outline: 0.115,       // half the outline's width, as a share of the font size
    lip: 5, shadow: 4, track: 0.035,
    kern: { TO: 0.03, OW: 0.02, WA: 0.07, AW: 0.07, AR: 0.0, RS: 0.0, WE: 0.01 },
    towers: [-58, 58], towerW: 30, towerTop: 22, wallTop: 32, wallBottom: 66, wallHalf: 86, flagTop: 2, flagH: 14,
  });

  // tufts: a fixed table made once from the hash (pure)
  const TUFTS = (function () {
    const out = [];
    for (let i = 0; i < 46; i++) {
      const y = 214 + hash(i * 7.31 + 2) * 420, x = hash(i * 3.17 + 5) * W;
      const half = laneHalf(y);
      if (Math.abs(x - 180) < half + 10) continue;
      out.push(Object.freeze([x, y, 0.65 + 0.6 * ((y - 207) / 433)]));
    }
    return Object.freeze(out);
  })();
  function laneHalf(y) {
    const L = LAYOUT.lane;
    const k = (y - L.top) / (L.bottom - L.top);
    return lerp(L.topW, L.bottomW, k) / 2;
  }

  /* ------------------------------------------------------------------ painting */
  // solid(ctx, th, P, build, m, o): fill a shape in material m ({ c, s, e }), lay its shade over it (o.shade: a path builder, clipped to
  // the shape), then outline it. Toy: the theme's thick ink outline. Glow (flat): the same fills, a thinner lit outline with a glow.
  // o { lw (factor), shade, rule ('nonzero' | 'evenodd'), extra (draws inside the clip after the shade) }
  function solid(ctx, th, P, build, m, o) {
    o = o || NO;
    const rule = o.rule === 'evenodd' ? 'evenodd' : 'nonzero';
    const lw = P.lw * num(o.lw, 1);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); build(ctx);
    ctx.fillStyle = m.c; ctx.fill(rule);
    if ((o.shade && m.s) || o.extra) {
      ctx.save();
      ctx.clip(rule);
      if (o.shade && m.s) { ctx.beginPath(); o.shade(ctx); ctx.fillStyle = m.s; ctx.fill(); }
      if (o.extra) o.extra(ctx);
      ctx.restore();
    }
    if (lw > 0) {
      ctx.beginPath(); build(ctx);
      const e = m.e || P.ink;
      ctx.strokeStyle = e; ctx.lineWidth = lw;
      if (th.flat && P.glowK > 0) { ctx.shadowColor = e; ctx.shadowBlur = num(th.glow, 10) * P.glowK; }
      ctx.stroke();
    }
    ctx.restore();
  }
  function ellipseShadow(ctx, P, x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = P.shade;
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the sky */
  function sky(ctx, th, P, t) {
    const hz = LAYOUT.horizon;
    ctx.save();
    const gr = ctx.createLinearGradient(0, 0, 0, hz + 10);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, hz + 12);
    if (P.stars) {
      ctx.fillStyle = P.stars;
      for (let i = 0; i < 40; i++) {
        const x = hash(i * 3.1 + 0.4) * W, y = 4 + hash(i * 7.3 + 1.1) * (hz - 30), r = 0.6 + hash(i * 1.7 + 3) * 1.1;
        ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.3 + hash(i) * 1.6) + i * 2.1));
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  const PUFFS = [[-30, 4, 15], [-13, -6, 19], [9, -11, 22], [30, -1, 17], [44, 6, 11], [-44, 8, 10]];
  function cloudPath(ctx, x, y, s) {
    for (const [dx, dy, r] of PUFFS) { ctx.moveTo(x + (dx + r) * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); }
    ctx.moveTo(x - 50 * s, y + 8 * s);
    ctx.rect(x - 50 * s, y + 2 * s, 100 * s, 16 * s);
  }
  function clouds(ctx, th, P, t) {
    const span = W + 180;
    for (const [x0, y, s, v] of LAYOUT.clouds) {
      let x = (x0 + t * v + 90) % span;
      if (x < 0) x += span;
      x -= 90;
      ctx.save();
      ctx.lineJoin = 'round';
      // outline first (thick), then the fill over it: only the outer edge shows
      ctx.beginPath(); cloudPath(ctx, x, y, s);
      ctx.strokeStyle = P.cloud.e; ctx.lineWidth = 4 * s; ctx.stroke();
      ctx.fillStyle = P.cloud.c; ctx.fill();
      ctx.beginPath(); cloudPath(ctx, x, y, s); ctx.clip();
      ctx.fillStyle = P.cloud.s;
      ctx.beginPath(); ctx.rect(x - 60 * s, y + 6 * s, 120 * s, 16 * s); ctx.fill();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ the horizon: far hills and the far tree line */
  function hills(ctx, th, P) {
    const hz = LAYOUT.horizon;
    const build = (c) => {
      c.moveTo(0, hz + 6);
      for (let x = 0; x <= W; x += 12) c.lineTo(x, hz - 9 - 5 * Math.sin(x * 0.028 + 1.2) - 3 * Math.sin(x * 0.071 + 0.4));
      c.lineTo(W, hz + 6); c.closePath();
    };
    solid(ctx, th, P, build, P.hill, { lw: 0.55 });
  }
  function smallPine(ctx, th, P, x, base, h, lwK) {
    const w = h * 0.62;
    const tiers = [[base - h * 0.62, base, w], [base - h, base - h * 0.42, w * 0.72]];
    for (const [top, bot, tw] of tiers) {
      const build = (c) => { c.moveTo(x, top); c.lineTo(x + tw / 2, bot); c.lineTo(x - tw / 2, bot); c.closePath(); };
      solid(ctx, th, P, build, P.farTree, { lw: lwK, shade: (c) => c.rect(x, top - 2, tw, bot - top + 4) });
    }
  }
  function farTrees(ctx, th, P) {
    const base = LAYOUT.horizon + 5;
    for (let i = 0; i < 30; i++) {
      const x = -6 + i * 13 + (hash(i * 1.37 + 0.2) - 0.5) * 6;
      const h = 13 + hash(i * 2.31 + 0.7) * 12;
      smallPine(ctx, th, P, x, base + hash(i * 5.1) * 3, h, 0.55);
    }
  }

  /* ------------------------------------------------------------------ the ground: grass, lane, tufts */
  function grass(ctx, th, P) {
    const hz = LAYOUT.horizon;
    ctx.save();
    const gr = ctx.createLinearGradient(0, hz, 0, H);
    gr.addColorStop(0, P.grass[0]); gr.addColorStop(1, P.grass[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, hz, W, H - hz);
    ctx.fillStyle = P.blot;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const y = hz + 30 + hash(i * 7.7 + 1) * (H - hz - 40), k = (y - hz) / (H - hz);
      const x = hash(i * 3.1 + 2) * W, r = (16 + hash(i * 1.3 + 5) * 26) * (0.5 + k);
      ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 0.4, 0, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
  }
  function lanePts() {
    const L = LAYOUT.lane;
    return [L.x - L.topW / 2, L.top, L.x + L.topW / 2, L.top, L.x + L.bottomW / 2, L.bottom + 4, L.x - L.bottomW / 2, L.bottom + 4];
  }
  function lane(ctx, th, P) {
    const p = lanePts(), L = LAYOUT.lane;
    const build = (c) => { c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.lineTo(p[6], p[7]); c.closePath(); };
    // the shade: a sand strip just inside each edge (wider toward the bottom)
    const shade = (c) => {
      const inset = (y) => 5 + 6 * ((y - L.top) / (L.bottom - L.top));
      c.moveTo(p[0], p[1]); c.lineTo(p[0] + inset(L.top), p[1]); c.lineTo(p[6] + inset(L.bottom), p[7]); c.lineTo(p[6], p[7]); c.closePath();
      c.moveTo(p[2], p[3]); c.lineTo(p[2] - inset(L.top), p[3]); c.lineTo(p[4] - inset(L.bottom), p[5]); c.lineTo(p[4], p[5]); c.closePath();
    };
    const pebbles = (c) => {
      c.fillStyle = P.pebble;
      c.beginPath();
      for (let i = 0; i < 22; i++) {
        const y = L.top + 12 + hash(i * 4.7 + 0.9) * (L.bottom - L.top - 20), k = (y - L.top) / (L.bottom - L.top);
        const half = laneHalf(y) - 12, x = L.x + (hash(i * 2.9 + 3.3) * 2 - 1) * half, r = 1.6 + 2.6 * k + hash(i) * 1.2;
        c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.55, 0, 0, TAU);
      }
      c.fill();
    };
    solid(ctx, th, P, build, P.lane, { lw: 0.85, shade, extra: pebbles });
  }
  // one grass tuft: three blades standing on y, k the scale (1 is the menu's own)
  function tuft(ctx, th, P, x, y, k, t) {
    const sway = Math.sin(t * 1.6 + x * 0.05) * 1.2 * k;
    ctx.save();
    ctx.strokeStyle = P.tuft; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2 * k + 0.4;
    ctx.beginPath();
    ctx.moveTo(x - 4 * k, y); ctx.lineTo(x - 6 * k + sway, y - 6 * k);
    ctx.moveTo(x, y); ctx.lineTo(x + sway, y - 8 * k);
    ctx.moveTo(x + 4 * k, y); ctx.lineTo(x + 6 * k + sway, y - 6 * k);
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ rocks and pine trees */
  function rock(ctx, th, P, x, y, r) {
    ellipseShadow(ctx, P, x + 2, y, r * 1.15, r * 0.32);
    const pts = [x - r, y, x - r * 0.92, y - r * 0.5, x - r * 0.55, y - r * 0.92, x + r * 0.1, y - r * 1.04, x + r * 0.72, y - r * 0.7, x + r, y - r * 0.12, x + r * 0.96, y];
    const build = (c) => { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
    solid(ctx, th, P, build, P.rock, {
      lw: r < 9 ? 0.7 : 0.9,
      shade: (c) => { c.moveTo(x + r * 0.15, y - r * 1.2); c.lineTo(x + r * 1.2, y - r * 1.2); c.lineTo(x + r * 1.2, y + 2); c.lineTo(x - r * 0.25, y + 2); c.closePath(); },
      extra: (c) => { c.fillStyle = P.rockLight; c.beginPath(); c.ellipse(x - r * 0.42, y - r * 0.6, r * 0.26, r * 0.15, -0.5, 0, TAU); c.fill(); },
    });
  }
  function pine(ctx, th, P, x, base, h, t) {
    const sway = Math.sin(t * 1.25 + x * 0.05) * h * 0.012;
    ellipseShadow(ctx, P, x + 3, base, h * 0.36, h * 0.07);
    // trunk
    const tw = h * 0.13;
    solid(ctx, th, P, (c) => { c.rect(x - tw / 2, base - h * 0.22, tw, h * 0.22); }, P.trunk, { lw: 0.85, shade: (c) => c.rect(x, base - h * 0.3, tw, h * 0.3) });
    const tiers = [[base - h * 0.64, base - h * 0.13, h * 0.76], [base - h * 0.86, base - h * 0.42, h * 0.6], [base - h, base - h * 0.66, h * 0.42]];
    tiers.forEach(([top, bot, w], k) => {
      const ax = x + sway * (k + 1) / 3;
      const build = (c) => {
        c.moveTo(ax, top);
        c.lineTo(x + w / 2, bot);
        c.lineTo(x + w / 4, bot - h * 0.035);
        c.lineTo(x, bot + h * 0.012);
        c.lineTo(x - w / 4, bot - h * 0.035);
        c.lineTo(x - w / 2, bot);
        c.closePath();
      };
      solid(ctx, th, P, build, P.tree, {
        shade: (c) => { c.moveTo(ax, top - 4); c.lineTo(x + w, top - 4); c.lineTo(x + w, bot + 6); c.lineTo(x + w * 0.05, bot + 6); c.closePath(); },
        extra: (c) => {
          c.strokeStyle = P.treeLight; c.lineWidth = Math.max(1.5, h * 0.03); c.lineCap = 'round';
          c.beginPath(); c.moveTo(ax - w * 0.06, top + (bot - top) * 0.25); c.lineTo(x - w * 0.3, bot - h * 0.06); c.stroke();
        },
      });
    });
  }

  // prop(ctx, th, kind, x, base, size, t): one scenery piece in the day palette standing on y = base (see the header)
  function prop(ctx, th, kind, x, base, size, t) {
    if (PROPS.indexOf(kind) < 0) return false;
    th = themeOf(th);
    const P = palette(th);
    x = num(x, 0); base = num(base, 0); t = num(t, 0);
    if (kind === 'pine') pine(ctx, th, P, x, base, Math.max(0, num(size, 64)), t);
    else if (kind === 'rock') rock(ctx, th, P, x, base, Math.max(0, num(size, 10)));
    else tuft(ctx, th, P, x, base, Math.max(0, num(size, 1)), t);
    return true;
  }

  /* ------------------------------------------------------------------ gates and fighters */
  function packFn(name) {
    const SP = TWC.slotsPacks;
    return SP && SP.draw && typeof SP.draw[name] === 'function' ? SP.draw[name] : null;
  }
  function isLook(look) { return !!look && typeof look === 'object'; }
  function codeLook(look) { return isLook(look) && look.made === 'code'; }
  // the gateway over a gate drawn by the engine (or a code pack): in gate units, the wall's centre at 0, 0, the base band at y 13..20
  function door(ctx, th, G, side) {
    const sk = side === 'foe' ? 'foe' : 'you';
    if (typeof TWC.paint !== 'function') return;
    ctx.save();
    ctx.translate(G.x, G.y); ctx.scale(G.scale, G.scale);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const shape = (c) => {
      c.moveTo(-30, 14); c.lineTo(-30, -1); c.quadraticCurveTo(-30, -8, -23, -8); c.lineTo(23, -8); c.quadraticCurveTo(30, -8, 30, -1);
      c.lineTo(30, 14); c.closePath();
    };
    ctx.beginPath(); shape(ctx);
    TWC.paint(ctx, th, sk, { lw: 0.8 });
    ctx.save();
    ctx.beginPath(); shape(ctx); ctx.clip();
    // a darker lower half and the planks
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(0, -9, 32, 24);
    ctx.strokeStyle = TWC.col ? TWC.col(th, sk + 'Dark') : '#1f6f99'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const px of [-15, 0, 15]) { ctx.moveTo(px, -8); ctx.lineTo(px, 14); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.fillRect(-27, -6, 20, 3);
    ctx.restore();
    // an iron bar across
    ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(30, 4);
    if (typeof TWC.chunk === 'function') TWC.chunk(ctx, th, 'ironDark', 2.2);
    ctx.restore();
  }
  function gateAt(ctx, th, look, side, G, t) {
    let drew = false;
    const fn = side === 'you' && isLook(look) ? packFn('gate') : null;
    if (fn) drew = fn(ctx, look, G.x, G.y, 0, { scale: G.scale }) === true;
    if (!drew) {
      const D = TWC.draw;
      if (D && typeof D.gate === 'function') {
        ctx.save();
        ctx.translate(G.x, G.y); ctx.scale(G.scale, G.scale);
        D.gate(ctx, th, 0, 0, side, 1, 1, { part: 'back', showHp: false, phase: t * 0.8 + (side === 'foe' ? 1.3 : 0) });
        ctx.restore();
      }
    }
    if (!drew || codeLook(look)) door(ctx, th, G, side);
  }
  // the far gate from o.far: asked from the pack helper at the far gate's x, y and scale; a code look gets the gateway door over it in
  // that look's own theme and its own side colour ('you'), a files look nothing more. Returns false (and draws nothing) when there is
  // no far look, no helper, or the helper does not return true: the caller then draws the engine's red gate as before.
  function farGateFrom(ctx, th, far, G) {
    const fn = isLook(far) ? packFn('gate') : null;
    if (!fn || fn(ctx, far, G.x, G.y, 0, { scale: G.scale }) !== true) return false;
    if (codeLook(far)) door(ctx, isTheme(far.th) ? far.th : th, G, 'you');
    return true;
  }
  const BODY = Object.freeze({ grunt: 11, brute: 15 });   // body centre above the feet, as sheet 7's view has it
  function unitAt(ctx, th, look, kind, x, feet, sc, phase, o) {
    const fn = isLook(look) ? packFn('unit') : null;
    if (fn && fn(ctx, look, kind, x, feet, { scale: sc, phase, alpha: num(o.alpha, 1) }) === true) return;
    const D = TWC.draw;
    if (!D || typeof D.unit !== 'function') return;
    const opt = { side: 'you', phase, scale: sc, alpha: num(o.alpha, 1) };
    if (o.face) opt.face = o.face;
    D.unit(ctx, th, kind, x, feet - (BODY[kind] || 11) * sc, opt);
  }
  // the walker: where the Grunt walking up the lane is at time t (null while it is not shown)
  function walkerAt(t) {
    const Wk = LAYOUT.walker;
    let p = (num(t, 0) % Wk.every) / Wk.every;
    if (p < 0) p += 1;
    const alpha = Math.min(c01(p / Wk.fadeIn), c01((1 - p) / Wk.fadeOut));
    return { p, feet: lerp(Wk.from, Wk.to, p), scale: lerp(Wk.scaleFrom, Wk.scaleTo, p), alpha };
  }

  /* ------------------------------------------------------------------ the scene */
  function scene(ctx, th, t, o) {
    th = themeOf(th); o = o || NO; t = num(t, 0);
    const P = palette(th), look = isLook(o.look) ? o.look : null, far = isLook(o.far) ? o.far : null, people = o.fighters !== false, walking = o.walker !== false;
    ctx.save();
    sky(ctx, th, P, t);
    clouds(ctx, th, P, t);
    hills(ctx, th, P);
    farTrees(ctx, th, P);
    grass(ctx, th, P);
    lane(ctx, th, P);
    for (const [x, y, k] of TUFTS) prop(ctx, th, 'tuft', x, y, k, t);
    // everything standing on the ground, drawn far to near by its base
    const items = [];
    const FG = LAYOUT.farGate, NG = LAYOUT.nearGate;
    items.push({ y: FG.y + 20 * FG.scale, draw: () => { if (!(far && farGateFrom(ctx, th, far, FG))) gateAt(ctx, th, look, 'foe', FG, t); } });
    items.push({ y: NG.y + 20 * NG.scale, draw: () => gateAt(ctx, th, look, 'you', NG, t) });
    for (const [x, b, r] of LAYOUT.rocks) items.push({ y: b, draw: () => prop(ctx, th, 'rock', x, b, r, t) });
    for (const [x, b, h] of LAYOUT.trees) items.push({ y: b, draw: () => prop(ctx, th, 'pine', x, b, h, t) });
    if (people) {
      const wk = walkerAt(t);
      if (walking && wk.alpha > 0.01) items.push({ y: wk.feet, draw: () => unitAt(ctx, th, look, 'grunt', LAYOUT.lane.x, wk.feet, wk.scale, t * LAYOUT.walker.step, { alpha: wk.alpha }) });
      for (const f of LAYOUT.fighters) items.push({ y: f.feet, draw: () => unitAt(ctx, th, look, f.kind, f.x, f.feet, f.scale, t * 0.22 + f.ph, { face: 1 }) });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the logo */
  function wordLayout(ctx, th, text, S) {
    if (typeof TWC.font === 'function') TWC.font(ctx, S, 900, th, 'head'); else ctx.font = '900 ' + S + 'px sans-serif';
    const xs = [];
    let x = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (i > 0) x -= S * (LOGO.track + num(LOGO.kern[text[i - 1] + ch], 0));
      xs.push(x);
      x += num(ctx.measureText(ch).width, S * 0.7);
    }
    return { xs, total: x };
  }
  function drawWord(ctx, th, P, word, text, cy) {
    const L = P.logo, C = L[word.key];
    const S = word.cap / 0.71;
    const lay = wordLayout(ctx, th, text, S);
    const sx = Math.max(0.78, Math.min(1.18, word.width / Math.max(1, lay.total)));
    const ow = S * LOGO.outline * 2, lip = LOGO.lip;
    const by = cy + word.base, capTop = by - word.cap;    // every letter of the word sits on the baseline by (plus a layer's offset)
    const x0 = -lay.total / 2;
    const each = (fn) => { for (let i = 0; i < text.length; i++) fn(text[i], x0 + lay.xs[i]); };
    ctx.save();
    ctx.scale(sx, 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    // a soft shadow under the whole word
    ctx.strokeStyle = L.shadow; ctx.lineWidth = ow;
    each((ch, x) => ctx.strokeText(ch, x + 1, by + lip + LOGO.shadow));
    // the outline, carried down over the lip
    ctx.strokeStyle = L.ink; ctx.lineWidth = ow;
    for (const dy of [lip, lip / 2, 0]) each((ch, x) => ctx.strokeText(ch, x, by + dy));
    // glow: a lit edge inside the dark outline
    if (C.edge) {
      ctx.save();
      ctx.strokeStyle = C.edge; ctx.lineWidth = Math.max(2, ow * 0.35);
      if (th.flat) { ctx.shadowColor = C.edge; ctx.shadowBlur = num(th.glow, 10); }
      each((ch, x) => ctx.strokeText(ch, x, by));
      ctx.restore();
    }
    // the lip
    ctx.fillStyle = C.lip;
    each((ch, x) => ctx.fillText(ch, x, by + lip));
    // the face
    ctx.fillStyle = C.c;
    each((ch, x) => ctx.fillText(ch, x, by));
    // the darker lower part
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 - 40, by - word.cap * 0.42, lay.total + 80, word.cap * 0.42 + 3); ctx.clip();
    ctx.fillStyle = C.s;
    each((ch, x) => ctx.fillText(ch, x, by));
    ctx.restore();
    // the light band across the tops of the letters
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 - 40, capTop - 6, lay.total + 80, word.cap * 0.3 + 6); ctx.clip();
    ctx.fillStyle = C.band;
    each((ch, x) => ctx.fillText(ch, x, by));
    ctx.restore();
    ctx.restore();
  }
  // the battlement behind the top word: two towers with flags, a wall with merlons between them (units from the logo's top centre)
  function battlement(ctx, th, P, t) {
    const B = LOGO, st = P.stone;
    // the wall and its merlons
    const wall = (c) => {
      c.rect(-B.wallHalf, B.wallTop, B.wallHalf * 2, B.wallBottom - B.wallTop);
      for (let x = -B.wallHalf + 4; x <= B.wallHalf - 14; x += 18) c.rect(x, B.wallTop - 9, 11, 10);
    };
    solid(ctx, th, P, wall, st, { lw: 0.9, shade: (c) => c.rect(-B.wallHalf - 2, B.wallTop + 12, B.wallHalf * 2 + 4, 40) });
    for (const tx of B.towers) {
      // the pole and flag
      ctx.save();
      ctx.strokeStyle = P.logo.ink; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, B.towerTop - 6); ctx.lineTo(tx, B.flagTop); ctx.stroke();
      ctx.strokeStyle = P.pole; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(tx, B.towerTop - 6); ctx.lineTo(tx, B.flagTop); ctx.stroke();
      ctx.restore();
      const w1 = Math.sin(t * 4.2 + tx) * 2.2, w2 = Math.sin(t * 4.2 + tx + 1.4) * 2.2;
      const fx = tx + 1.5;
      const flag = (c) => {
        c.moveTo(fx, B.flagTop);
        c.quadraticCurveTo(fx + 9, B.flagTop - 2 + w1, fx + 18, B.flagTop + 2 + w2);
        c.lineTo(fx + 12, B.flagTop + B.flagH / 2 + w2 * 0.5);
        c.lineTo(fx + 18, B.flagTop + B.flagH + w2);
        c.quadraticCurveTo(fx + 9, B.flagTop + B.flagH - 2 + w1, fx, B.flagTop + B.flagH);
        c.closePath();
      };
      solid(ctx, th, P, flag, P.flag, { lw: 0.75, shade: (c) => c.rect(fx, B.flagTop + B.flagH * 0.55, 24, 20) });
      // the tower and its cap
      const tw = B.towerW;
      solid(ctx, th, P, (c) => c.rect(tx - tw / 2, B.towerTop + 6, tw, B.wallBottom - B.towerTop - 6), st,
        { lw: 0.9, shade: (c) => c.rect(tx + tw * 0.15, B.towerTop, tw, 60) });
      const cap = (c) => {
        c.rect(tx - tw / 2 - 4, B.towerTop, tw + 8, 9);
        c.rect(tx - tw / 2 - 4, B.towerTop - 7, 8, 8); c.rect(tx - 4, B.towerTop - 7, 8, 8); c.rect(tx + tw / 2 - 4, B.towerTop - 7, 8, 8);
      };
      solid(ctx, th, P, cap, st, { lw: 0.9, shade: (c) => c.rect(tx + 4, B.towerTop - 8, tw, 20) });
      // a window slit
      ctx.save();
      ctx.fillStyle = P.logo.ink;
      ctx.beginPath(); ctx.rect(tx - 2.5, B.towerTop + 14, 5, 9); ctx.fill();
      ctx.restore();
    }
  }
  function sparkle(ctx, P, x, y, r, a) {
    if (a <= 0.02 || r <= 0.2) return;
    ctx.save();
    ctx.globalAlpha *= c01(a);
    ctx.fillStyle = P.logo.spark;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function logo(ctx, th, x, y, o) {
    th = themeOf(th); o = o || NO;
    const P = palette(th);
    x = num(x, W / 2); y = num(y, LAYOUT.logo.y);
    const sc = Math.max(0.1, num(o.scale, 1)), t = num(o.t, 0);
    const bob = Math.sin(t * 1.7) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(sc, sc);
    battlement(ctx, th, P, t);
    drawWord(ctx, th, P, LOGO.words[0], TEXT.top, 0);
    drawWord(ctx, th, P, LOGO.words[1], TEXT.bottom, 0);
    // two small twinkles on the letters
    const k1 = Math.sin(t * 2.3), k2 = Math.sin(t * 2.3 + 2.6);
    sparkle(ctx, P, -88, 44, 6 * Math.max(0, k1), Math.max(0, k1));
    sparkle(ctx, P, 92, 100, 7 * Math.max(0, k2), Math.max(0, k2));
    ctx.restore();
    return { x: x - (LOGO.w / 2) * sc, y: y + bob, w: LOGO.w * sc, h: LOGO.h * sc };
  }

  /* ------------------------------------------------------------------ the icons */
  function icon(ctx, th, name, x, y, size, o) {
    if (ICONS.indexOf(name) < 0) return false;
    th = themeOf(th); void o;
    const P = palette(th), I = P.icon;
    x = num(x, 0); y = num(y, 0);
    const u = Math.max(2, num(size, 26)) / 2;
    const lw = Math.max(1.4, u * 0.17) / P.lw;     // solid() multiplies by P.lw
    ctx.save();
    ctx.translate(x, y);
    if (name === 'gear') {
      const R = u * 0.98, r = u * 0.74, hole = u * 0.32, n = 8;
      const build = (c) => {
        for (let i = 0; i < n; i++) {
          const a = (i * TAU) / n, h = PI / n;
          const p = [[r, a - h], [R, a - h * 0.55], [R, a + h * 0.55], [r, a + h]];
          p.forEach(([rad, ang], k) => { const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad; if (i === 0 && k === 0) c.moveTo(px, py); else c.lineTo(px, py); });
        }
        c.closePath();
        c.moveTo(hole, 0); c.arc(0, 0, hole, 0, TAU);
      };
      solid(ctx, th, P, build, { c: I.white, s: I.whiteS }, { lw, rule: 'evenodd', shade: (c) => { c.moveTo(-R, R * 0.2); c.lineTo(R, -R * 0.6); c.lineTo(R * 1.2, R * 1.2); c.lineTo(-R, R * 1.2); c.closePath(); } });
    } else if (name === 'help') {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const hook = (c) => { c.moveTo(-u * 0.4, -u * 0.36); c.arc(0, -u * 0.3, u * 0.4, PI * 1.08, PI * 2.38); c.lineTo(0, u * 0.24); };
      const wdt = u * 0.34;
      ctx.beginPath(); hook(ctx); ctx.strokeStyle = P.btn.round.e || P.ink; ctx.lineWidth = wdt + Math.max(2.8, u * 0.3);
      if (th.flat) { ctx.strokeStyle = P.logo.ink; }
      ctx.stroke();
      ctx.beginPath(); hook(ctx); ctx.strokeStyle = I.white; ctx.lineWidth = wdt;
      if (th.flat && P.glowK > 0) { ctx.shadowColor = I.white; ctx.shadowBlur = num(th.glow, 10) * 0.5; }
      ctx.stroke();
      ctx.shadowBlur = 0;
      solid(ctx, th, P, (c) => { c.moveTo(u * 0.21, u * 0.66); c.arc(0, u * 0.66, u * 0.21, 0, TAU); }, { c: I.white, s: I.whiteS }, { lw });
    } else if (name === 'brush') {
      ctx.rotate(PI / 4);
      // the handle (up), the ferrule, the bristles with paint on the tip (down)
      solid(ctx, th, P, (c) => { c.moveTo(-u * 0.17, -u * 0.08); c.lineTo(-u * 0.13, -u * 0.92); c.quadraticCurveTo(0, -u * 1.08, u * 0.13, -u * 0.92); c.lineTo(u * 0.17, -u * 0.08); c.closePath(); },
        { c: I.wood, s: I.woodS }, { lw, shade: (c) => c.rect(0, -u * 1.2, u, u * 1.2) });
      solid(ctx, th, P, (c) => c.rect(-u * 0.24, -u * 0.12, u * 0.48, u * 0.3), { c: I.metal, s: I.metalS }, { lw, shade: (c) => c.rect(u * 0.02, -u * 0.2, u, u * 0.5) });
      const tip = (c) => { c.moveTo(-u * 0.27, u * 0.18); c.quadraticCurveTo(-u * 0.34, u * 0.7, 0, u * 1.0); c.quadraticCurveTo(u * 0.34, u * 0.7, u * 0.27, u * 0.18); c.closePath(); };
      solid(ctx, th, P, tip, { c: I.paint, s: I.paintS }, { lw, shade: (c) => c.rect(u * 0.02, u * 0.1, u, u), extra: (c) => { c.fillStyle = I.woodS; c.fillRect(-u, u * 0.16, u * 2, u * 0.16); } });
    } else if (name === 'trophy') {
      ctx.lineCap = 'round';
      // the handles: an ink ring under a gold ring on each side
      for (const d of [-1, 1]) {
        const arcP = (c) => { c.moveTo(d * u * 0.5, -u * 0.62); c.arc(d * u * 0.56, -u * 0.36, u * 0.27, -PI / 2, PI / 2, d < 0); };
        ctx.beginPath(); arcP(ctx); ctx.strokeStyle = th.flat ? I.goldS : P.ink; ctx.lineWidth = u * 0.16 + (th.flat ? 0 : Math.max(2.8, u * 0.3)); ctx.stroke();
        ctx.beginPath(); arcP(ctx); ctx.strokeStyle = I.gold; ctx.lineWidth = u * 0.16; ctx.stroke();
      }
      const gold = { c: I.gold, s: I.goldS };
      solid(ctx, th, P, (c) => c.rect(-u * 0.13, u * 0.12, u * 0.26, u * 0.36), gold, { lw, shade: (c) => c.rect(0, 0, u, u) });
      solid(ctx, th, P, (c) => { c.rect(-u * 0.48, u * 0.46, u * 0.96, u * 0.3); }, gold, { lw, shade: (c) => c.rect(-u, u * 0.62, u * 2, u) });
      const cup = (c) => { c.moveTo(-u * 0.62, -u * 0.78); c.lineTo(u * 0.62, -u * 0.78); c.quadraticCurveTo(u * 0.6, u * 0.18, 0, u * 0.2); c.quadraticCurveTo(-u * 0.6, u * 0.18, -u * 0.62, -u * 0.78); c.closePath(); };
      solid(ctx, th, P, cup, gold, {
        lw, shade: (c) => c.rect(u * 0.12, -u, u, u * 1.4),
        extra: (c) => {
          c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(-u * 0.42, -u * 0.66, u * 0.14, u * 0.56);
          // a star on the cup
          c.fillStyle = I.goldS; c.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -PI / 2 + (i * PI) / 5, rr = i % 2 ? u * 0.09 : u * 0.22;
            const px = Math.cos(a) * rr, py = -u * 0.34 + Math.sin(a) * rr;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.closePath(); c.fill();
        },
      });
    } else if (name === 'globe') {
      const R = u * 0.92;
      solid(ctx, th, P, (c) => { c.moveTo(R, 0); c.arc(0, 0, R, 0, TAU); }, { c: I.ocean, s: I.oceanS }, {
        lw,
        shade: (c) => { c.moveTo(R * 0.2, -R * 1.1); c.quadraticCurveTo(R * 0.9, 0, R * 0.2, R * 1.1); c.lineTo(R * 1.2, R * 1.2); c.lineTo(R * 1.2, -R * 1.2); c.closePath(); },
        extra: (c) => {
          c.fillStyle = I.land; c.strokeStyle = I.landS; c.lineWidth = Math.max(1, u * 0.06);
          c.beginPath();
          c.moveTo(-R * 0.75, -R * 0.45); c.quadraticCurveTo(-R * 0.3, -R * 0.85, R * 0.05, -R * 0.55); c.quadraticCurveTo(-R * 0.05, -R * 0.2, -R * 0.3, -R * 0.1);
          c.quadraticCurveTo(-R * 0.1, R * 0.25, -R * 0.35, R * 0.6); c.quadraticCurveTo(-R * 0.8, R * 0.2, -R * 0.75, -R * 0.45); c.closePath();
          c.moveTo(R * 0.25, R * 0.0); c.quadraticCurveTo(R * 0.7, -R * 0.25, R * 0.85, R * 0.2); c.quadraticCurveTo(R * 0.6, R * 0.75, R * 0.3, R * 0.55);
          c.quadraticCurveTo(R * 0.05, R * 0.3, R * 0.25, R * 0.0); c.closePath();
          c.moveTo(R * 0.35, -R * 0.75); c.quadraticCurveTo(R * 0.6, -R * 0.75, R * 0.55, -R * 0.5); c.quadraticCurveTo(R * 0.35, -R * 0.45, R * 0.35, -R * 0.75); c.closePath();
          c.fill(); c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(-R * 0.4, -R * 0.48, R * 0.22, R * 0.12, -0.6, 0, TAU); c.fill();
        },
      });
    }
    ctx.restore();
    return true;
  }

  TWC.menuArt = Object.freeze({ PALETTES, LAYOUT, TEXT, ICONS, PROPS, palette, scene, logo, icon, prop, walkerAt });
})(globalThis);
