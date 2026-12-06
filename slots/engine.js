/* Tower Wars concept sheet 2: the shared engine, TWC (evolved from sheet 1's; every sheet 1 helper,
   option and the demo contract still work).
   A classic script. It loads in a browser and in Node (check.mjs) with no DOM:
   nothing here touches document, window or a real canvas until a function is called
   (TWC.mount, TWC.boot, or the paper texture through TWC.makeCanvas).

   Conventions every helper follows
   - ctx is a 2D canvas context already scaled to the logical 360 x 640 phone screen.
   - th is a theme object (TWC.themes.toy, .glow or .ink). A missing theme falls back to toy.
     Drawing never branches on a theme's id: it reads the theme's fields (flat, lw, wobble, boil,
     washOffset, paper, shadow, aura, fontHead, fontBody, ...). See THEMES below.
   - Call TWC.setLook(th, timeSeconds) before drawing a frame (TWC.mount does it for you). The path
     builders read the current look from it (hand-drawn wobble and boil for ink). A helper called with a
     different theme than the current look switches the look itself, keeping the time.
   - colourKey arguments are theme palette keys (see PALETTE KEYS below) or a raw '#rrggbb' colour.
   - side is 'you' (bottom, faces up) or 'foe' (top, faces down). Anything else counts as 'you'.
   - stage is 1 Timber, 2 Iron, 3 Crystal. Out-of-range or missing values are clamped (default 1).
   - Every helper saves and restores the context, tolerates missing opts, NaN and odd values,
     and never throws for an unknown kind (it draws a sensible default instead).
   - Anchors: pieces (tower, gate, unit, spot) and round things (gem, pill, icon, hand) are placed
     by a point described per helper. Anything with x, y, w, h (card, button, bar) is TOP-LEFT.

   PALETTE KEYS (all three themes have all of them)
   bg bg2 tuft lane1 lane2 lane3 laneEdge1 laneEdge2 laneEdge3 ink text white dark track
   you youLight youDark foe foeLight foeDark gold goldDark hp hpLow
   wood woodDark iron ironDark crystal core copper stone stoneDark bone
   frost ice spark smoke dirt panel panelDark cardArt
   sword boot shield coin star (match-board gem colours)
   Plus 'shade' (toy shadow colour, rgba) which is not for colourKey use. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 640, PI = Math.PI, TAU = PI * 2;
  const NO = Object.freeze({});
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

  TWC.W = W;
  TWC.H = H;
  TWC.STEP = 1 / 60;
  if (!Array.isArray(TWC.demos)) TWC.demos = [];

  /* ------------------------------------------------------------------ numbers */

  // num(v, d): v if it is a finite number, else d.
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  // clamp(v, lo = 0, hi = 1): NaN or missing v gives lo.
  function clamp(v, lo, hi) {
    lo = num(lo, 0); hi = num(hi, 1);
    v = num(v, lo);
    return v < lo ? lo : v > hi ? hi : v;
  }
  function c01(v) { return clamp(v, 0, 1); }
  // k01(v): true -> 1, a number -> clamped 0..1, anything else -> 0.
  function k01(v) { return v === true ? 1 : c01(v); }
  function lerp(a, b, t) { a = num(a, 0); b = num(b, 0); return a + (b - a) * num(t, 0); }

  TWC.num = num;
  TWC.clamp = clamp;
  TWC.lerp = lerp;
  // dist(x1, y1, x2, y2): straight-line distance.
  TWC.dist = function (x1, y1, x2, y2) { return Math.hypot(num(x2, 0) - num(x1, 0), num(y2, 0) - num(y1, 0)); };
  // seg(t, a, b): 0 before a, 1 after b, linear in between. Handy for scripted beats.
  TWC.seg = function (t, a, b) {
    t = num(t, 0); a = num(a, 0); b = num(b, 0);
    if (b <= a) return t >= b ? 1 : 0;
    return c01((t - a) / (b - a));
  };
  // tween(t, a, b, from, to, easeFn): value moving from 'from' to 'to' while t goes a..b.
  TWC.tween = function (t, a, b, from, to, e) {
    const k = TWC.seg(t, a, b);
    return lerp(from, to, typeof e === 'function' ? e(k) : k);
  };
  // hash(n): deterministic pseudo-random 0..1 from a number. Safe to call inside draw.
  TWC.hash = function (n) {
    const s = Math.sin(num(n, 0) * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  // lob(x0, y0, x1, y1, k, height): position along a lobbed arc at progress k 0..1.
  // Returns { x, y, z }: x, y is the ground point, z the height above it (draw the ball at y - z).
  TWC.lob = function (x0, y0, x1, y1, k, height) {
    k = c01(k);
    return { x: lerp(x0, x1, k), y: lerp(y0, y1, k), z: 4 * num(height, 40) * k * (1 - k) };
  };

  // rng(seed): mulberry32. Returns a function giving numbers in [0, 1). Same seed, same sequence.
  TWC.rng = function (seed) {
    let a = (Math.floor(num(seed, 1)) >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // ease.*(t): t is clamped to 0..1. pulse goes 0 -> 1 -> 0.
  TWC.ease = {
    linear: (t) => c01(t),
    inQuad: (t) => { t = c01(t); return t * t; },
    outQuad: (t) => { t = c01(t); return 1 - (1 - t) * (1 - t); },
    inCubic: (t) => { t = c01(t); return t * t * t; },
    outCubic: (t) => { t = 1 - c01(t); return 1 - t * t * t; },
    inOutCubic: (t) => { t = c01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    inOutSine: (t) => { t = c01(t); return -(Math.cos(PI * t) - 1) / 2; },
    outBack: (t) => {
      t = c01(t);
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    outElastic: (t) => {
      t = c01(t);
      if (t === 0 || t === 1) return t;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
    },
    outBounce: (t) => {
      t = c01(t);
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) { t -= 1.5 / d1; return n1 * t * t + 0.75; }
      if (t < 2.5 / d1) { t -= 2.25 / d1; return n1 * t * t + 0.9375; }
      t -= 2.625 / d1;
      return n1 * t * t + 0.984375;
    },
    pulse: (t) => Math.sin(PI * c01(t)),
  };

  /* ------------------------------------------------------------------ colours */

  function hexRgb(c) {
    if (typeof c !== 'string' || c[0] !== '#') return null;
    let h = c.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return null;
    const n = parseInt(h, 16);
    if (!Number.isFinite(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const mixCache = new Map();
  // mix(a, b, t): blend two '#rrggbb' colours. Non-hex input returns a unchanged.
  function mix(a, b, t) {
    t = c01(t);
    const key = a + '|' + b + '|' + t;
    const hit = mixCache.get(key);
    if (hit) return hit;
    const A = hexRgb(a), B = hexRgb(b);
    let out;
    if (!A) out = typeof a === 'string' && a ? a : '#888888';
    else if (!B) out = a;
    else {
      out = '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
    }
    if (mixCache.size > 4000) mixCache.clear();
    mixCache.set(key, out);
    return out;
  }
  // rgba(c, a): '#rrggbb' plus alpha as an rgba() string. Non-hex input returns c unchanged.
  function rgba(c, a) {
    const A = hexRgb(c);
    if (!A) return typeof c === 'string' && c ? c : '#888888';
    return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + Math.round(c01(a) * 1000) / 1000 + ')';
  }
  TWC.mix = mix;
  TWC.rgba = rgba;

  /* ------------------------------------------------------------------ themes */

  /* THEMES. TWC.themes = { toy, glow, ink }. Every theme has every field below; drawing reads the
     fields and never the id. A new look is a new object with these fields.
       id, name     the key in TWC.themes ('name' kept for sheet 1 code)
       label        the name shown on the page ('Toybox', 'Night Arcade', 'Ink and paper')
       note         optional one-line label the page shows beside the look (ink has one)
       flat         false: solid fill + thick ink outline, shadows; true: darkened fill, thin bright outline, glow
       lw           outline width;  r: UI corner radius
       shadow       ground shadows: 'soft' (oval), 'none' (only when forced, e.g. flyers), 'hatch' (pencil strokes)
       glow         glow blur for outlines (0 = none);  aura: 0..1 scale on small coloured glows in non-flat looks
       hilite       small top-left shine on pieces (and the shine bands on buttons, bars and banners)
       additive     effects drawn with 'lighter';  fillDark: how far flat fills are pushed toward the background
       wobble       px of hand-drawn jitter applied inside every path builder (0 = exact geometry)
       boil         jitter re-seeds per second, from the scene time given to TWC.setLook (0 = still lines)
       washOffset   px a fill is shifted from its outline (a wash that missed the line a little)
       paper        true: the field and UI panels get a paper grain texture (TWC.makeCanvas needed)
       pencil       true: lane edges, grass and fine details are drawn as pencil strokes
       tuftW        grass stroke width
       fontHead, fontBody   CSS font families for TWC.font roles 'head' and 'body'
       fontWeight   0 = use the weight asked for; a number forces it (hand fonts have one weight)
       fontScale    size multiplier for the theme's fonts (hand fonts run small) */
  const toy = {
    id: 'toy', name: 'toy', label: 'Toybox',
    flat: false,      // false: filled pieces with a thick dark outline
    lw: 3,            // outline width
    r: 9,             // UI corner radius
    shadow: 'soft',   // ground shadows
    glow: 0,          // glow blur for outlines (0 = none)
    aura: 1,
    hilite: true,     // small top-left highlight on pieces
    additive: false,  // effects drawn with 'lighter'
    fillDark: 0,      // how far fills are pushed toward the background
    wobble: 0, boil: 0, washOffset: 0, paper: false, pencil: false, tuftW: 3,
    fontHead: FONT, fontBody: FONT, fontWeight: 0, fontScale: 1,
    c: {
      bg: '#8ccf72', bg2: '#9bd981', tuft: '#62ad53',
      lane1: '#f0dca8', lane2: '#d6dbe0', lane3: '#e4d6fb',
      laneEdge1: '#d1b07a', laneEdge2: '#a7b0ba', laneEdge3: '#b49fe6',
      ink: '#2b2238', text: '#2b2238', white: '#ffffff', dark: '#1b1626', track: '#3b3348',
      you: '#2fa3dc', youLight: '#a6e1ff', youDark: '#1f6f99',
      foe: '#f2685a', foeLight: '#ffbdb3', foeDark: '#a9443a',
      gold: '#ffc83a', goldDark: '#c98f12', hp: '#5ccf61', hpLow: '#ff5b4b',
      wood: '#c98448', woodDark: '#8c5529', iron: '#aab5c1', ironDark: '#5a6571',
      crystal: '#b993ff', core: '#86f4ff', copper: '#e0913f',
      stone: '#ddd3c4', stoneDark: '#a79a87', bone: '#f6ecd6',
      frost: '#c4f1ff', ice: '#eefcff', spark: '#ffe54d', smoke: '#f1ede8', dirt: '#b98a55',
      panel: '#fff7e6', panelDark: '#ead8b2', cardArt: '#d3efc4',
      sword: '#ff5d5d', boot: '#5bcf5f', shield: '#409dff', coin: '#ffc83a', star: '#b77dff',
      shade: 'rgba(43,30,20,0.2)',
    },
  };
  const glow = {
    id: 'glow', name: 'glow', label: 'Night Arcade',
    flat: true, lw: 1.75, r: 7, shadow: 'none', glow: 12, aura: 1, hilite: false, additive: true, fillDark: 0.5,
    wobble: 0, boil: 0, washOffset: 0, paper: false, pencil: false, tuftW: 3,
    fontHead: FONT, fontBody: FONT, fontWeight: 0, fontScale: 1,
    c: {
      bg: '#0b1131', bg2: '#101945', tuft: '#26377e',
      lane1: '#141e4b', lane2: '#192152', lane3: '#221a54',
      laneEdge1: '#3fe0ff', laneEdge2: '#8ea6ff', laneEdge3: '#d38bff',
      ink: '#dff4ff', text: '#e9f7ff', white: '#ffffff', dark: '#050816', track: '#1a2350',
      you: '#2ee8ff', youLight: '#a8f6ff', youDark: '#0f6f86',
      foe: '#ff3fae', foeLight: '#ffb0e0', foeDark: '#8a1d5f',
      gold: '#ffb42e', goldDark: '#a86b00', hp: '#45ff9c', hpLow: '#ff4d6a',
      wood: '#ff9d4d', woodDark: '#b8642a', iron: '#9db4ff', ironDark: '#5a6bb0',
      crystal: '#d08bff', core: '#8ff8ff', copper: '#ffae5c',
      stone: '#7f8fd0', stoneDark: '#4c5a99', bone: '#fff0d6',
      frost: '#9ef0ff', ice: '#e0fbff', spark: '#fff066', smoke: '#8d9ad6', dirt: '#c79a6a',
      panel: '#151d47', panelDark: '#0e1438', cardArt: '#121a42',
      sword: '#ff5a7a', boot: '#4dff8a', shield: '#4aa8ff', coin: '#ffc23a', star: '#c88bff',
      shade: 'rgba(0,0,0,0)',
    },
  };
  // Ink and paper: a stand-in in the spirit of the game's current hand-drawn art (wobbly warm-black
  // outlines, flat washes that slightly miss the line, cream paper, pencil-hatch shadows, hand lettering).
  // It takes the non-flat branch everywhere; the hand-drawn feel comes from the fields below.
  const ink = {
    id: 'ink', name: 'ink', label: 'Ink and paper',
    note: 'Ink and paper: a stand-in in the spirit of the game\'s current hand-drawn art. Not the artist\'s work.',
    flat: false, lw: 2.2, r: 8, shadow: 'hatch', glow: 0, aura: 0, hilite: false, additive: false, fillDark: 0,
    wobble: 1.2, boil: 6, washOffset: 1.5, paper: true, pencil: true, tuftW: 1.3,
    fontHead: '"Caveat Brush", "Segoe Print", "Comic Sans MS", cursive',
    fontBody: '"Patrick Hand", "Segoe Print", "Comic Sans MS", cursive',
    fontWeight: 400, fontScale: 1.12,
    c: {
      bg: '#efe5cf', bg2: '#e7dbc0', tuft: '#5f5446',
      lane1: '#f7f0df', lane2: '#eceae3', lane3: '#f1eaf0',
      laneEdge1: '#8b6e50', laneEdge2: '#77756f', laneEdge3: '#87779a',
      ink: '#241c16', text: '#241c16', white: '#fbf7ee', dark: '#1a1411', track: '#ddd0b4',
      you: '#5b9e96', youLight: '#b2d6cf', youDark: '#33706a',
      foe: '#b8553d', foeLight: '#e6ad9b', foeDark: '#7f3627',
      gold: '#d4a33c', goldDark: '#9a7125', hp: '#7ea65c', hpLow: '#c4563f',
      wood: '#a07a54', woodDark: '#6e5136', iron: '#aab0b3', ironDark: '#6e7477',
      crystal: '#a8d9d4', core: '#d8f2ed', copper: '#c48d50',
      stone: '#dbd0b8', stoneDark: '#a99b80', bone: '#f4ebd8',
      frost: '#bcd9e7', ice: '#e9f4f7', spark: '#e8d37a', smoke: '#dcd4c5', dirt: '#a98b65',
      panel: '#f4ebd8', panelDark: '#e4d6b8', cardArt: '#ece1c7',
      sword: '#b8553d', boot: '#7ea65c', shield: '#5687a6', coin: '#d4a33c', star: '#8f72a8',
      shade: 'rgba(72,52,32,0.16)',
    },
  };
  TWC.themes = { toy, glow, ink };

  /* ------------------------------------------------------------------ the current look (TWC.setLook) */

  // LK is the look the path builders draw in. TWC.setLook sets it; thm() adopts a theme passed to a
  // helper when it differs (keeping the time), so a helper called with the ink theme draws hand-drawn.
  const LK = { th: toy, t: 0, wob: 0, bf: 0, wash: 0 };
  function adopt(th) {
    LK.th = th;
    LK.wob = Math.max(0, num(th.wobble, 0));
    const boil = Math.max(0, num(th.boil, 0));
    LK.bf = boil > 0 ? Math.floor(LK.t * boil) % 997 : 0;
    LK.wash = Math.max(0, num(th.washOffset, 0));
  }
  // setLook(th, timeSeconds): call before drawing a frame. Stores the look the builders read (wobble,
  // boil frame from the time, wash offset). TWC.mount and check.mjs call it before every draw.
  TWC.setLook = function (th, t) {
    LK.t = num(t, 0);
    adopt(th && th.c ? th : toy);
  };
  // look(): the theme the builders are drawing in right now.
  TWC.look = function () { return LK.th; };
  function thm(th) {
    th = th && th.c ? th : toy;
    if (th !== LK.th) adopt(th);
    return th;
  }
  // col(th, key, fallbackKey): resolve a palette key (or pass a raw colour through).
  function col(th, key, fb) {
    const c = thm(th).c;
    if (typeof key === 'string' && key) {
      if (Object.prototype.hasOwnProperty.call(c, key)) return c[key];
      if (key[0] === '#' || key.slice(0, 3) === 'rgb' || key.slice(0, 3) === 'hsl') return key;
    }
    if (typeof fb === 'string' && fb !== key) return col(th, fb);
    return c.text;
  }
  function darkOf(th, key) { const c = thm(th).c; return c[key + 'Dark'] || mix(col(th, key), '#000000', 0.32); }
  function lightOf(th, key) { const c = thm(th).c; return c[key + 'Light'] || mix(col(th, key), '#ffffff', 0.45); }
  function sideKey(side) { return side === 'foe' || side === 'enemy' ? 'foe' : 'you'; }
  function stageOf(s) { s = Math.round(num(s, 1)); return s < 1 ? 1 : s > 3 ? 3 : s; }
  TWC.col = col;
  TWC.sideKey = sideKey;

  /* ------------------------------------------------------------------ paths and paint */

  /* Hand-drawn paths. With the current look's wobble at 0 the builders emit exact geometry (sheet 1's
     paths, unchanged). With wobble > 0 they emit short jittered segments: straight edges get 1 to 4
     segments with a sideways wobble, curves are sampled every ~6 px with a radial wobble, closed shapes
     overshoot their start by about a pixel and open strokes overshoot both ends. Jitter comes from a
     hash of the coordinates and the boil frame (TWC.setLook), never from a random source, and allocates
     nothing.

     The wash offset (theme.washOffset) needs the path twice: once shifted for the fill, once in place for
     the outline. So while a wash look is current, a path started with bp() / TWC.path.begin(ctx) is also
     recorded into REC (a preallocated buffer); paint() replays it. A path started with a plain
     ctx.beginPath() still wobbles, but paint() fills it in place (no recording is live then: every public
     helper leaves the recorder off when it returns). Builders must run under the same transform as the
     paint() that follows them. */
  const REC = { buf: new Float64Array(3 * 6000), n: 0, ok: false };
  function bp(ctx) { ctx.beginPath(); REC.n = 0; REC.ok = LK.wash > 0; }
  function nr() { REC.ok = false; }   // a direct path op follows: paint this path in place
  function rec(op, x, y) {
    const i = REC.n * 3;
    if (i + 3 > REC.buf.length) { REC.ok = false; return; }
    REC.buf[i] = op; REC.buf[i + 1] = x; REC.buf[i + 2] = y; REC.n++;
  }
  function replay(ctx, dx, dy) {
    const b = REC.buf;
    for (let i = 0, n = REC.n * 3; i < n; i += 3) {
      const op = b[i];
      if (op === 0) ctx.moveTo(b[i + 1] + dx, b[i + 2] + dy);
      else if (op === 1) ctx.lineTo(b[i + 1] + dx, b[i + 2] + dy);
      else ctx.closePath();
    }
  }
  function rMove(ctx, x, y) { ctx.moveTo(x, y); if (REC.ok) rec(0, x, y); }
  function rLine(ctx, x, y) { ctx.lineTo(x, y); if (REC.ok) rec(1, x, y); }
  function rClose(ctx) { ctx.closePath(); if (REC.ok) rec(2, 0, 0); }
  // handOn(): true when builders must emit polylines (wobble on, or a wash recording is live).
  function handOn() { return LK.wob > 0 || REC.ok; }
  // jv(x, y, k): deterministic -1..1 from a point, a salt and the boil frame.
  function jv(x, y, k) {
    const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719 + LK.bf * 4.1414) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  }
  // The pen: PX, PY is the last (unjittered) point, SX, SY the subpath start.
  // FDX, FDY is the direction of the subpath's first edge (a closing overshoot continues along it).
  let PX = 0, PY = 0, SX = 0, SY = 0, FDX = 1, FDY = 0, FIRST = false;
  function penMove(ctx, x, y) {
    const w = LK.wob * 0.45;
    rMove(ctx, x + jv(x, y, 1) * w, y + jv(x, y, 2) * w);
    PX = SX = x; PY = SY = y; FIRST = true;
  }
  function penLine(ctx, x, y) {
    const w = LK.wob, dx = x - PX, dy = y - PY;
    if (FIRST && (dx || dy)) { FDX = dx; FDY = dy; FIRST = false; }
    if (w > 0) {
      const len = Math.abs(dx) + Math.abs(dy);
      const n = len < 12 ? 1 : len < 34 ? 2 : len < 80 ? 3 : 4;
      if (n > 1) {
        const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        for (let i = 1; i < n; i++) {
          const t = i / n, px = PX + dx * t, py = PY + dy * t, o = jv(px, py, 3) * w * 0.7;
          rLine(ctx, px + nx * o, py + ny * o);
        }
      }
    }
    const v = w * 0.45;
    rLine(ctx, x + jv(x, y, 1) * v, y + jv(x, y, 2) * v);
    PX = x; PY = y;
  }
  // penClose: back to the start, then (wobble on) a short overshoot past the start along the first edge
  // instead of a closePath, so the stroke ends like a hand-closed outline. Fill closes the subpath implicitly.
  function penClose(ctx) {
    penLine(ctx, SX, SY);
    if (LK.wob > 0) {
      const L = Math.hypot(FDX, FDY);
      if (L > 0.01) { const os = LK.wob * 1.1; rLine(ctx, SX + (FDX / L) * os, SY + (FDY / L) * os); }
    } else rClose(ctx);
  }
  // penArc: sample an (elliptical) arc. first true: moveTo the first sample; false: lineTo it (skipped
  // when it is the current point). Radial wobble per sample.
  function penArc(ctx, cx, cy, rx, ry, rot, a0, sweep, first) {
    const R = Math.max(rx, ry), w = LK.wob * 0.7 * Math.min(1, R / 8);   // small loops (eyes) wobble less
    const full = Math.abs(sweep) >= TAU - 1e-6;
    let n = Math.ceil((Math.abs(sweep) * R) / 6);
    n = Math.max(full ? 8 : 2, Math.min(full ? 28 : 16, n));
    const cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = first ? 0 : 1; i <= n; i++) {
      if (full && i === n && !first) break;
      const a = a0 + (sweep * i) / n;
      const k = full && i === n ? 0 : i;   // a full loop ends on the same wobble it started with
      const o = R > 0.5 ? jv(cx + k * 1.7, cy + R, 5) * w : 0;
      const ex = Math.cos(a) * (rx + o), ey = Math.sin(a) * (ry + o);
      const px = cx + ex * cr - ey * sr, py = cy + ex * sr + ey * cr;
      if (i === 0) { rMove(ctx, px, py); SX = px; SY = py; FIRST = false; }
      else { if (first && i === 1) { FDX = px - SX; FDY = py - SY; } rLine(ctx, px, py); }
      PX = px; PY = py;
    }
  }
  // A full hand-drawn loop: starts at a hashed angle, goes round once and overshoots a little outward.
  function penLoop(ctx, x, y, rx, ry, rot) {
    const a0 = jv(x, y, 9) * PI;
    penArc(ctx, x, y, rx, ry, rot, a0, TAU, true);
    if (LK.wob > 0) {
      const a = a0 + 0.35, o = LK.wob * 0.8 * Math.min(1, Math.max(rx, ry) / 8), cr = Math.cos(rot), sr = Math.sin(rot);
      const ex = Math.cos(a) * (rx + o), ey = Math.sin(a) * (ry + o);
      rLine(ctx, x + ex * cr - ey * sr, y + ex * sr + ey * cr);
    } else rClose(ctx);
  }
  // canvas arc() sweep for a0..a1 with the anticlockwise flag.
  function sweepOf(a0, a1, ccw) {
    let s = a1 - a0;
    if (!ccw) { if (s >= TAU) return TAU; s %= TAU; if (s < 0) s += TAU; }
    else { if (s <= -TAU) return -TAU; s %= TAU; if (s > 0) s -= TAU; }
    return s;
  }

  // Path builders: they add to the current path; start it with bp(ctx) (TWC.path.begin) or ctx.beginPath().
  function rr(ctx, x, y, w, h, r) {
    x = num(x, 0); y = num(y, 0); w = num(w, 0); h = num(h, 0);
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    r = Math.max(0, Math.min(num(r, 0), w / 2, h / 2));
    if (handOn()) {
      penMove(ctx, x + r, y);
      penLine(ctx, x + w - r, y);
      if (r > 0.5) penArc(ctx, x + w - r, y + r, r, r, 0, -PI / 2, PI / 2, false);
      penLine(ctx, x + w, y + h - r);
      if (r > 0.5) penArc(ctx, x + w - r, y + h - r, r, r, 0, 0, PI / 2, false);
      penLine(ctx, x + r, y + h);
      if (r > 0.5) penArc(ctx, x + r, y + h - r, r, r, 0, PI / 2, PI / 2, false);
      penLine(ctx, x, y + r);
      if (r > 0.5) penArc(ctx, x + r, y + r, r, r, 0, PI, PI / 2, false);
      penClose(ctx);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -PI / 2, 0);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + w - r, y + h - r, r, 0, PI / 2);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + h - r, r, PI / 2, PI);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, PI, PI * 1.5);
    ctx.closePath();
  }
  function circ(ctx, x, y, r) {
    x = num(x, 0); y = num(y, 0); r = Math.max(0, num(r, 0));
    if (handOn()) { penLoop(ctx, x, y, r, r, 0); return; }
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  function ell(ctx, x, y, rx, ry, rot) {
    x = num(x, 0); y = num(y, 0); rx = Math.max(0, num(rx, 0)); ry = Math.max(0, num(ry, 0)); rot = num(rot, 0);
    if (handOn()) { penLoop(ctx, x, y, rx, ry, rot); return; }
    ctx.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  }
  function poly(ctx, pts) {
    if (!pts || pts.length < 4) return;
    if (handOn()) {
      penMove(ctx, num(pts[0], 0), num(pts[1], 0));
      for (let i = 2; i + 1 < pts.length; i += 2) penLine(ctx, num(pts[i], 0), num(pts[i + 1], 0));
      penClose(ctx);
      return;
    }
    ctx.moveTo(num(pts[0], 0), num(pts[1], 0));
    for (let i = 2; i + 1 < pts.length; i += 2) ctx.lineTo(num(pts[i], 0), num(pts[i + 1], 0));
    ctx.closePath();
  }
  function starPath(ctx, x, y, R, r, n, rot) {
    x = num(x, 0); y = num(y, 0); R = Math.max(0, num(R, 8)); r = Math.max(0, num(r, R * 0.45));
    n = Math.max(3, Math.round(num(n, 5))); rot = num(rot, -PI / 2);
    const h = handOn();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i * PI) / n, rad = i % 2 ? r : R;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (h) { if (i === 0) penMove(ctx, px, py); else penLine(ctx, px, py); }
      else if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    if (h) penClose(ctx); else ctx.closePath();
  }
  // seg(ctx, x0, y0, x1, y1): one straight stroke as its own subpath (hand-drawn: wobbles and overshoots
  // both ends by about a pixel). Use it instead of moveTo + lineTo for detail lines.
  function seg(ctx, x0, y0, x1, y1) {
    x0 = num(x0, 0); y0 = num(y0, 0); x1 = num(x1, 0); y1 = num(y1, 0);
    if (handOn()) {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
      const os = L > 0.01 ? (LK.wob * 0.8) / L : 0;
      penMove(ctx, x0 - dx * os, y0 - dy * os);
      penLine(ctx, x1 + dx * os, y1 + dy * os);
      return;
    }
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  }
  // Open-path pieces that follow the look (use these instead of the ctx calls inside hand-drawn shapes).
  function mv(ctx, x, y) { x = num(x, 0); y = num(y, 0); if (handOn()) penMove(ctx, x, y); else { ctx.moveTo(x, y); PX = SX = x; PY = SY = y; } }
  function ln(ctx, x, y) { x = num(x, 0); y = num(y, 0); if (handOn()) penLine(ctx, x, y); else { ctx.lineTo(x, y); PX = x; PY = y; } }
  function cl(ctx) { if (handOn()) penClose(ctx); else ctx.closePath(); }
  // arcB(ctx, x, y, r, a0, a1, ccw, join): like ctx.arc. join true: a line joins the current point to the
  // arc's start (canvas behaviour after a moveTo); false: the arc starts a new subpath.
  function arcB(ctx, x, y, r, a0, a1, ccw, join) {
    x = num(x, 0); y = num(y, 0); r = Math.max(0, num(r, 0)); a0 = num(a0, 0); a1 = num(a1, 0);
    if (handOn()) {
      const s = sweepOf(a0, a1, !!ccw);
      if (join) { ln(ctx, x + Math.cos(a0) * r, y + Math.sin(a0) * r); penArc(ctx, x, y, r, r, 0, a0, s, false); }
      else penArc(ctx, x, y, r, r, 0, a0, s, true);
      return;
    }
    if (!join) ctx.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r);
    ctx.arc(x, y, r, a0, a1, !!ccw);
    PX = x + Math.cos(a1) * r; PY = y + Math.sin(a1) * r;
  }
  // ellArc(ctx, x, y, rx, ry, rot, a0, a1, join): an elliptical arc going clockwise from a0 to a1.
  function ellArc(ctx, x, y, rx, ry, rot, a0, a1, join) {
    x = num(x, 0); y = num(y, 0); rx = Math.max(0, num(rx, 0)); ry = Math.max(0, num(ry, 0)); rot = num(rot, 0);
    a0 = num(a0, 0); a1 = num(a1, 0);
    if (handOn()) {
      const s = sweepOf(a0, a1, false);
      if (join) {
        const ex = Math.cos(a0) * rx, ey = Math.sin(a0) * ry;
        ln(ctx, x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot));
      }
      penArc(ctx, x, y, rx, ry, rot, a0, s, !join);
      return;
    }
    if (!join) {
      const ex = Math.cos(a0) * rx, ey = Math.sin(a0) * ry;
      ctx.moveTo(x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot));
    }
    ctx.ellipse(x, y, rx, ry, rot, a0, a1);
  }
  // bez(ctx, c1x, c1y, c2x, c2y, x, y): a cubic curve from the current point (set with mv / ln).
  function bez(ctx, c1x, c1y, c2x, c2y, x, y) {
    if (!handOn()) { ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x, y); PX = x; PY = y; return; }
    const x0 = PX, y0 = PY, n = 7;
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      const px = a * x0 + b * c1x + c * c2x + d * x, py = a * y0 + b * c1y + c * c2y + d * y;
      if (i < n) { const o = jv(px, py, 6) * LK.wob * 0.5; rLine(ctx, px + o, py - o); PX = px; PY = py; }
      else penLine(ctx, x, y);
    }
  }
  // quad(ctx, cx, cy, x, y): a quadratic curve from the current point.
  function quad(ctx, cx, cy, x, y) {
    if (!handOn()) { ctx.quadraticCurveTo(cx, cy, x, y); PX = x; PY = y; return; }
    bez(ctx, PX + (2 / 3) * (cx - PX), PY + (2 / 3) * (cy - PY), x + (2 / 3) * (cx - x), y + (2 / 3) * (cy - y), x, y);
  }
  // TWC.path: the builders for page modules. begin(ctx) starts a path the ink wash can offset
  // (ctx.beginPath() works too; then paint fills in place). The others add to the current path:
  //   rrect(ctx, x, y, w, h, r)  circle(ctx, x, y, r)  ellipse(ctx, x, y, rx, ry, rot)  poly(ctx, [x0, y0, ...])
  //   star(ctx, x, y, R, r, n, rot)  seg(ctx, x0, y0, x1, y1)  moveTo(ctx, x, y)  lineTo(ctx, x, y)  close(ctx)
  //   arc(ctx, x, y, r, a0, a1, ccw, join)  bezier(ctx, c1x, c1y, c2x, c2y, x, y)  quad(ctx, cx, cy, x, y)
  TWC.path = {
    begin: bp, rrect: rr, circle: circ, ellipse: ell, poly, star: starPath, seg,
    moveTo: mv, lineTo: ln, close: cl, arc: arcB, bezier: bez, quad,
  };

  // paint(ctx, th, colourKey, o): fill and outline the current path in the look's style.
  // toy: solid fill + thick dark outline. glow: darkened flat fill + thin bright outline with a glow.
  // o: { lw: outline width factor, noFill, noStroke, solid (glow: do not darken the fill),
  //      fillDark (glow: 0..1 override of how far the fill is darkened), stroke: colourKey for the outline, noGlow }
  function paint(ctx, th, key, o) {
    th = thm(th); o = o || NO;
    const c = col(th, key);
    if (th.flat) {
      if (!o.noFill) { ctx.fillStyle = o.solid ? c : mix(c, th.c.bg, clamp(num(o.fillDark, th.fillDark), 0, 1)); ctx.fill(); }
      if (!o.noStroke) {
        ctx.save();
        const sc = o.stroke ? col(th, o.stroke) : mix(c, '#ffffff', 0.35);
        if (th.glow && !o.noGlow) { ctx.shadowColor = o.stroke ? sc : c; ctx.shadowBlur = th.glow; }
        ctx.strokeStyle = sc;
        ctx.lineWidth = th.lw * num(o.lw, 1);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Non-flat looks. With a wash offset and a recorded path, the fill is the path shifted down-left
      // (one misaligned print plate) and the outline is drawn on the true path. Paper looks lay the grain
      // over panel-coloured fills.
      const wo = num(th.washOffset, 0);
      const wash = wo > 0 && REC.ok && REC.n > 0;
      const grainy = th.paper && (key === 'panel' || key === 'panelDark' || key === 'cardArt');
      if (!o.noFill) {
        ctx.fillStyle = c;
        if (wash) {
          ctx.beginPath(); replay(ctx, -wo, wo * 0.8);
          ctx.fill();
          if (grainy) grainIn(ctx);
          ctx.beginPath(); replay(ctx, 0, 0);
        } else {
          ctx.fill();
          if (grainy) grainIn(ctx);
        }
      }
      if (!o.noStroke) {
        ctx.strokeStyle = o.stroke ? col(th, o.stroke) : th.c.ink;
        ctx.lineWidth = th.lw * num(o.lw, 1);
        ctx.stroke();
      }
    }
  }
  // grainIn(ctx): lay the paper grain inside the current path (save, clip, pattern fill, restore).
  function grainIn(ctx) {
    const pat = grainPattern(ctx);
    if (!pat) return;
    ctx.save();
    ctx.clip();
    ctx.globalAlpha *= 0.9;
    ctx.fillStyle = pat;
    ctx.fillRect(-W, -H, W * 3, H * 3);
    ctx.restore();
  }
  // chunk(ctx, th, colourKey, width): stroke the current path as a chunky outlined line
  // (toy: dark outline around a coloured core; glow: one bright glowing line).
  function chunk(ctx, th, key, width) {
    th = thm(th); width = Math.max(0.5, num(width, 4));
    const c = col(th, key);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (th.flat) {
      if (th.glow) { ctx.shadowColor = c; ctx.shadowBlur = th.glow * 0.8; }
      ctx.strokeStyle = mix(c, '#ffffff', 0.2);
      ctx.lineWidth = Math.max(1.5, width * 0.75);
      ctx.stroke();
    } else {
      ctx.strokeStyle = th.c.ink; ctx.lineWidth = width + th.lw * 2; ctx.stroke();
      ctx.strokeStyle = c; ctx.lineWidth = width; ctx.stroke();
    }
    ctx.restore();
  }
  // detail(ctx, th, colourKey): stroke the current path as a 3 px detail line (thinner and softer in glow,
  // a 1.6 px pen line in pencil looks).
  function detail(ctx, th, key) {
    th = thm(th);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = th.flat ? rgba(mix(col(th, key), '#ffffff', 0.3), 0.75) : col(th, key);
    ctx.lineWidth = th.flat ? 1.5 : th.pencil ? 1.6 : 3;
    ctx.stroke();
    ctx.restore();
  }
  // hilite(ctx, th, x, y, rx, ry): the small top-left shine (toy only). x, y is its centre.
  function hilite(ctx, th, x, y, rx, ry) {
    if (!thm(th).hilite) return;
    rx = num(rx, 0); ry = num(ry, rx * 0.6);
    if (rx < 1.5) return;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    bp(ctx); ell(ctx, x, y, rx, ry, -0.6); ctx.fill();
    ctx.restore();
  }
  // groundShadow(ctx, th, x, y, w, force): a shadow centred on the ground point x, y, by th.shadow:
  //   'soft' an oval (always); 'none' only when force is true (flyers need it to read as airborne);
  //   'hatch' a faint wash plus four or five short diagonal pencil strokes.
  function groundShadow(ctx, th, x, y, w, force) {
    th = thm(th); w = Math.max(0, num(w, 20)); x = num(x, 0); y = num(y, 0);
    const kind = th.shadow === 'none' || th.shadow === 'hatch' ? th.shadow : th.flat ? 'none' : 'soft';
    if (kind === 'none') {
      if (!force) return;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      bp(ctx); ell(ctx, x, y, w / 2, w / 6); ctx.fill();
      return;
    }
    if (kind === 'hatch') {
      const rx = w * 0.5, ry = Math.max(1.5, w * 0.16), cx = x + 2, cy = y + 1;
      ctx.save();
      ctx.fillStyle = th.c.shade;
      bp(ctx); ell(ctx, cx, cy, rx * 0.9, ry * 0.85, 0); ctx.fill();
      const n = w < 26 ? 4 : 5;
      bp(ctx);
      for (let i = 0; i < n; i++) {
        const f = -0.72 + (1.44 * i) / (n - 1), px = cx + f * rx, hh = ry * Math.sqrt(Math.max(0, 1 - f * f)) * 1.15 + 0.6;
        seg(ctx, px - hh * 0.7, cy + hh, px + hh * 0.7, cy - hh);
      }
      ctx.strokeStyle = rgba(th.c.ink, 0.55); ctx.lineWidth = 1; ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(43,30,20,0.12)';
    bp(ctx); ell(ctx, x + 2, y + 1, w * 0.56, w * 0.2); ctx.fill();
    ctx.fillStyle = th.c.shade;
    bp(ctx); ell(ctx, x + 2, y + 1, w * 0.42, w * 0.14); ctx.fill();
  }
  // font(ctx, size, weight, th, role): set ctx.font from the theme. role 'head' or 'body' (default body)
  // picks th.fontHead / th.fontBody; th.fontWeight (when set) replaces the weight; th.fontScale scales the
  // size. With no th, the current look (TWC.setLook) is used, so sheet 1 calls TWC.font(ctx, 13, 700) follow it.
  function font(ctx, size, weight, th, role) {
    const t = th && th.c ? th : LK.th;
    const fam = (role === 'head' ? t.fontHead : t.fontBody) || FONT;
    const wgt = num(t.fontWeight, 0) > 0 ? t.fontWeight : (weight || 800);
    const sz = clamp(num(size, 14) * Math.max(0.5, num(t.fontScale, 1)), 4, 220);
    ctx.font = wgt + ' ' + Math.round(sz * 10) / 10 + 'px ' + fam;
  }
  /* Paper. A grain texture (transparent: mottling, speckles, a few fibres) is drawn once per canvas pixel
     size into an offscreen canvas from TWC.hash, then reused: the field blits it over th.c.bg, and paint()
     lays it inside panel-coloured fills as a pattern. Offscreen canvases come from TWC.makeCanvas(w, h),
     which a host may replace (check.mjs installs a stand-in). The default uses document or OffscreenCanvas
     when called and returns null when neither exists, and then paper looks simply draw without grain. */
  TWC.makeCanvas = function (w, h) {
    try {
      if (g.document && typeof g.document.createElement === 'function') {
        const c = g.document.createElement('canvas'); c.width = w; c.height = h; return c;
      }
      if (typeof g.OffscreenCanvas === 'function') return new g.OffscreenCanvas(w, h);
    } catch (e) { /* no canvas here */ }
    return null;
  };
  const GRAIN = new Map();   // 'w x h' -> { canvas, pattern, sx, sy } (or null when no canvas could be made)
  let grainMaker = null;     // the TWC.makeCanvas the cache was filled with; a new one empties the cache
  function grainFor(ctx) {
    if (grainMaker !== TWC.makeCanvas) { GRAIN.clear(); grainMaker = TWC.makeCanvas; }
    const cv = ctx && ctx.canvas;
    const cw = Math.round(clamp(num(cv && cv.width, W), 16, 4096)), ch = Math.round(clamp(num(cv && cv.height, H), 16, 4096));
    const key = cw + 'x' + ch;
    if (GRAIN.has(key)) return GRAIN.get(key);
    let entry = null;
    try {
      const mk = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(cw, ch) : null;
      const gx = mk && typeof mk.getContext === 'function' ? mk.getContext('2d') : null;
      if (gx) { paintGrain(gx, cw, ch); entry = { canvas: mk, pattern: undefined, sx: cw / W, sy: ch / H }; }
    } catch (e) { entry = null; }
    if (GRAIN.size > 8) GRAIN.clear();
    GRAIN.set(key, entry);
    return entry;
  }
  function paintGrain(gx, cw, ch) {
    const h = TWC.hash, s = Math.min(cw / W, ch / H) || 1;
    gx.clearRect(0, 0, cw, ch);
    // mottling: a few large soft blots
    for (let i = 0; i < 14; i++) {
      gx.fillStyle = i % 2 ? 'rgba(120,90,50,0.035)' : 'rgba(255,250,235,0.08)';
      gx.beginPath();
      gx.ellipse(h(i * 3.3 + 1) * cw, h(i * 5.1 + 2) * ch, (40 + h(i * 1.7) * 90) * s, (30 + h(i * 2.9) * 70) * s, h(i) * PI, 0, TAU);
      gx.fill();
    }
    // speckles: paper tooth, 1 to 2 device px, in two tones
    const n = Math.round((cw * ch) / 700);
    for (let pass = 0; pass < 2; pass++) {
      gx.fillStyle = pass ? 'rgba(255,252,240,0.35)' : 'rgba(70,52,34,0.16)';
      gx.beginPath();
      for (let i = 0; i < n; i++) {
        const k = i * 2 + pass * 7919;
        const d = 1 + Math.floor(h(k * 0.37 + 5) * 2);
        gx.rect(Math.floor(h(k * 1.13 + 3) * cw), Math.floor(h(k * 2.71 + 9) * ch), d, d);
      }
      gx.fill();
    }
    // fibres: a few short curved hairs
    gx.strokeStyle = 'rgba(110,84,56,0.16)'; gx.lineWidth = Math.max(1, s * 0.6); gx.lineCap = 'round';
    gx.beginPath();
    for (let i = 0; i < 46; i++) {
      const x = h(i * 7.7 + 11) * cw, y = h(i * 3.9 + 13) * ch, a = h(i * 1.9 + 17) * TAU, L = (6 + h(i * 4.3) * 14) * s;
      gx.moveTo(x, y);
      gx.quadraticCurveTo(x + Math.cos(a + 0.6) * L * 0.6, y + Math.sin(a + 0.6) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L);
    }
    gx.stroke();
  }
  // paperIn(ctx, x, y, w, h): draw the grain over a rectangle in logical units (field, page panels).
  function paperIn(ctx, x, y, w, h) {
    const e = grainFor(ctx);
    if (!e) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(num(x, 0), num(y, 0), Math.max(0, num(w, 0)), Math.max(0, num(h, 0))); ctx.clip();
    ctx.drawImage(e.canvas, 0, 0, W, H);
    ctx.restore();
  }
  // grainPattern(ctx): a repeating pattern of the grain scaled to logical units (null when unavailable).
  function grainPattern(ctx) {
    const e = grainFor(ctx);
    if (!e) return null;
    if (e.pattern === undefined) {
      e.pattern = null;
      try {
        const p = ctx.createPattern(e.canvas, 'repeat');
        if (p && typeof p.setTransform === 'function' && typeof g.DOMMatrix === 'function') p.setTransform(new g.DOMMatrix([1 / e.sx, 0, 0, 1 / e.sy, 0, 0]));
        e.pattern = p || null;
      } catch (x) { e.pattern = null; }
    }
    return e.pattern;
  }
  TWC.paper = paperIn;

  // wrap(ctx, str, maxW): split text into lines no wider than maxW with the current ctx.font.
  function wrap(ctx, str, maxW) {
    const words = String(str == null ? '' : str).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (line && ctx.measureText(test).width > maxW) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  // pub(fn): the public face of a helper. When it returns, no wash recording is live, so a later
  // ctx.beginPath() + builders + TWC.paint by a page module can never replay a stale path.
  function pub(fn) {
    return function () { try { return fn.apply(this, arguments); } finally { REC.ok = false; } };
  }
  TWC.paint = pub(paint);
  TWC.chunk = pub(chunk);
  TWC.detail = pub(detail);
  TWC.hilite = pub(hilite);
  TWC.font = font;
  TWC.wrap = wrap;

  // TWC.shape.*: build a path and paint it in one call (for demo-local drawing in the house style).
  TWC.shape = {
    rrect(ctx, th, x, y, w, h, r, key, o) { bp(ctx); rr(ctx, x, y, w, h, r); paint(ctx, th, key, o); },
    circle(ctx, th, x, y, r, key, o) { bp(ctx); circ(ctx, x, y, r); paint(ctx, th, key, o); },
    ellipse(ctx, th, x, y, rx, ry, key, o) { bp(ctx); ell(ctx, x, y, rx, ry, 0); paint(ctx, th, key, o); },
    poly(ctx, th, pts, key, o) { bp(ctx); poly(ctx, pts); paint(ctx, th, key, o); },
    star(ctx, th, x, y, R, r, key, o) { bp(ctx); starPath(ctx, x, y, R, r, 5); paint(ctx, th, key, o); },
    // line(ctx, th, [x0, y0, x1, y1, ...], key, width): a chunky open polyline.
    line(ctx, th, pts, key, width) {
      if (!pts || pts.length < 4) return;
      bp(ctx);
      mv(ctx, num(pts[0], 0), num(pts[1], 0));
      for (let i = 2; i + 1 < pts.length; i += 2) ln(ctx, num(pts[i], 0), num(pts[i + 1], 0));
      chunk(ctx, th, key, width);
    },
  };
  for (const k of Object.keys(TWC.shape)) TWC.shape[k] = pub(TWC.shape[k]);

  /* ------------------------------------------------------------------ text */

  // draw.text(ctx, th, str, x, y, opts) -> width drawn.
  // x, y is the anchor given by opts.align ('center' default, 'left', 'right') and baseline ('middle' default).
  // opts { size 14, weight 800, colourKey 'text', align, baseline, outline (true or colourKey), alpha, maxW, glow (false to skip in glow),
  //        role 'body' (default) or 'head' (the theme's display face; banners and button labels use it) }
  function text(ctx, th, str, x, y, o) {
    th = thm(th); o = o || NO;
    const s = str == null ? '' : String(str);
    if (!s) return 0;
    let size = clamp(num(o.size, 14), 4, 160);
    ctx.save();
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    font(ctx, size, o.weight || 800, th, o.role);
    const al = o.align === 'left' || o.align === 'right' ? o.align : 'center';
    ctx.textAlign = al;
    ctx.textBaseline = typeof o.baseline === 'string' ? o.baseline : 'middle';
    let tw = ctx.measureText(s).width;
    const maxW = num(o.maxW, 0);
    if (maxW > 0 && tw > maxW) {
      size = Math.max(4, (size * maxW) / tw);
      font(ctx, size, o.weight || 800, th, o.role);
      tw = ctx.measureText(s).width;
    }
    x = num(x, 0); y = num(y, 0);
    const c = col(th, o.colourKey || 'text');
    if (o.outline) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = col(th, o.outline === true ? (th.flat ? 'dark' : 'ink') : o.outline);
      ctx.lineWidth = Math.max(2, size * 0.24);
      ctx.strokeText(s, x, y);
    }
    if (th.flat && th.glow && o.glow !== false) { ctx.shadowColor = c; ctx.shadowBlur = 8; }
    ctx.fillStyle = c;
    ctx.fillText(s, x, y);
    ctx.restore();
    return tw;
  }

  /* ------------------------------------------------------------------ icons */

  // draw.icon(ctx, th, name, x, y, r, colourKey): small symbol centred on x, y with radius r.
  // names: 'coin' 'heart' 'clock' 'star' 'bolt' (lightning) 'lock' 'sword' 'boot' 'shield'; others draw a dot.
  function icon(ctx, th, name, x, y, r, key) {
    th = thm(th); x = num(x, 0); y = num(y, 0); r = Math.max(1, num(r, 8));
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    switch (name) {
      case 'coin':
        bp(ctx); circ(ctx, x, y, r); paint(ctx, th, key || 'gold', { lw: 0.8 });
        bp(ctx); circ(ctx, x, y, r * 0.55);
        ctx.strokeStyle = th.flat ? rgba(col(th, 'gold'), 0.8) : col(th, 'goldDark');
        ctx.lineWidth = Math.max(1.5, r * 0.2); ctx.stroke();
        hilite(ctx, th, x - r * 0.4, y - r * 0.4, r * 0.3, r * 0.2);
        break;
      case 'heart':
        bp(ctx);
        mv(ctx, x, y + r * 0.9);
        bez(ctx, x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.25, x, y - r * 0.45);
        bez(ctx, x + r * 0.7, y - r * 1.25, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
        cl(ctx);
        paint(ctx, th, key || 'hpLow', { lw: 0.8 });
        hilite(ctx, th, x - r * 0.45, y - r * 0.35, r * 0.25, r * 0.17);
        break;
      case 'clock':
        bp(ctx); circ(ctx, x, y, r); paint(ctx, th, key || 'white', { lw: 0.8 });
        bp(ctx); mv(ctx, x, y - r * 0.6); ln(ctx, x, y); ln(ctx, x + r * 0.45, y + r * 0.2);
        ctx.strokeStyle = th.flat ? col(th, 'ink') : th.c.ink; ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.stroke();
        break;
      case 'star':
        bp(ctx); starPath(ctx, x, y, r * 1.1, r * 0.5, 5); paint(ctx, th, key || 'gold', { lw: 0.8 });
        break;
      case 'bolt':
      case 'zap':
        bp(ctx);
        poly(ctx, [x + r * 0.25, y - r, x - r * 0.6, y + r * 0.15, x - r * 0.05, y + r * 0.15,
          x - r * 0.3, y + r, x + r * 0.6, y - r * 0.2, x + r * 0.05, y - r * 0.2]);
        paint(ctx, th, key || 'spark', { lw: 0.8 });
        break;
      case 'lock':
        bp(ctx); arcB(ctx, x, y - r * 0.1, r * 0.48, PI, TAU, false, false);
        chunk(ctx, th, 'ironDark', Math.max(2, r * 0.26));
        bp(ctx); rr(ctx, x - r * 0.75, y - r * 0.15, r * 1.5, r * 1.1, r * 0.25); paint(ctx, th, key || 'gold', { lw: 0.8 });
        break;
      case 'sword':
      case 'boot':
      case 'shield':
        gem(ctx, th, name, x, y, r * 2.3);
        break;
      default:
        bp(ctx); circ(ctx, x, y, r * 0.8); paint(ctx, th, key || 'white', { lw: 0.8 });
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ field */

  // draw.field(ctx, th, opts): background, lane(s) and lane edges. Fills the band top..bottom, full width.
  // opts { stage 1..3 (lane tint and texture), lanes: [{ x: centre, w: width }] default [{ x: 180, w: 132 }],
  //        top 0, bottom 640, spots: [{ x, y, side, plus }] (tower pads drawn on top, see draw.spot) }
  function field(ctx, th, o) {
    th = thm(th); o = o || NO;
    const st = stageOf(o.stage);
    const top = num(o.top, 0), bot = Math.max(top, num(o.bottom, H));
    const hgt = bot - top;
    const lanes = (Array.isArray(o.lanes) && o.lanes.length ? o.lanes : [{ x: W / 2, w: 132 }])
      .filter((L) => L && typeof L === 'object')
      .map((L) => ({ x: num(L.x, W / 2), w: Math.max(0, num(L.w, 132)) }));
    const onLane = (px) => lanes.some((L) => Math.abs(px - L.x) < L.w / 2 + 10);
    const laneCol = th.c['lane' + st], edge = th.c['laneEdge' + st];
    ctx.save();
    ctx.fillStyle = th.c.bg;
    ctx.fillRect(0, top, W, hgt);
    if (th.paper) paperIn(ctx, 0, top, W, hgt);
    ctx.beginPath(); ctx.rect(0, top, W, hgt); ctx.clip();
    if (!th.flat) {
      ctx.fillStyle = th.c.bg2;
      bp(ctx);
      for (let i = 0; i < 7; i++) {
        const px = TWC.hash(i * 3.1 + 2) * W, py = top + TWC.hash(i * 7.7 + 1) * hgt, r = 26 + TWC.hash(i * 1.3 + 5) * 30;
        ell(ctx, px, py, r, r * 0.6, 0);
      }
      const ga = ctx.globalAlpha;
      ctx.globalAlpha = ga * (th.paper ? 0.6 : 1);
      ctx.fill();
      ctx.globalAlpha = ga;
      ctx.strokeStyle = th.c.tuft; ctx.lineWidth = num(th.tuftW, 3); ctx.lineCap = 'round';
      bp(ctx);
      for (let i = 0; i < 36; i++) {
        const px = TWC.hash(i * 12.9 + 3) * W, py = top + 8 + TWC.hash(i * 4.3 + 9) * Math.max(0, hgt - 8);
        if (onLane(px)) continue;
        seg(ctx, px - 5, py, px - 3, py - 6);
        seg(ctx, px, py, px, py - 8);
        seg(ctx, px + 5, py, px + 3, py - 6);
        if (th.pencil) { seg(ctx, px - 8, py + 0.5, px + 8, py + 0.5); seg(ctx, px + 2, py, px + 5, py - 10); }
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = rgba(th.c.tuft, 0.9);
      bp(ctx);
      for (let gx = 12; gx < W; gx += 24) {
        for (let gy = 12; gy < H; gy += 24) {
          if (gy >= top && gy <= bot && !onLane(gx)) ctx.rect(gx - 1.5, gy - 1.5, 3, 3);
        }
      }
      ctx.fill();
    }
    for (let li = 0; li < lanes.length; li++) {
      const lx = lanes[li].x, lw = lanes[li].w, L = lx - lw / 2, R = lx + lw / 2;
      if (handOn()) {
        // a wash that slightly misses the pencil edges
        const wo = num(th.washOffset, 0);
        ctx.fillStyle = laneCol;
        bp(ctx); nr(); rr(ctx, L + 2 - wo, top - 6, lw - 4, hgt + 12, 0); ctx.fill();
        if (th.paper) { ctx.save(); ctx.clip(); ctx.globalAlpha *= 0.7; paperIn(ctx, L - 4, top, lw + 8, hgt); ctx.restore(); }
      } else {
        ctx.fillStyle = laneCol;
        ctx.fillRect(L, top, lw, hgt);
      }
      if (!th.flat) {
        if (st === 2) {
          ctx.strokeStyle = rgba(edge, 0.5); ctx.lineWidth = th.pencil ? 1.4 : 3; ctx.lineCap = 'round';
          bp(ctx);
          let row = 0;
          for (let yy = top + 22; yy < bot; yy += 40, row++) {
            seg(ctx, L + 8, yy, R - 8, yy);
            const off = row % 2 ? lw / 4 : 0;
            for (let xx = L + lw / 4 + off; xx < R - 10; xx += lw / 2) {
              seg(ctx, xx, yy + 6, xx, Math.min(bot, yy + 34));
            }
          }
          ctx.stroke();
        } else if (st === 3) {
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          bp(ctx);
          for (let i = 0; i < 12; i++) {
            const px = L + 12 + TWC.hash(i * 5.3 + li * 31 + 7) * Math.max(0, lw - 24);
            const py = top + TWC.hash(i * 9.1 + li * 17 + 3) * hgt;
            poly(ctx, [px, py - 5, px + 3, py, px, py + 5, px - 3, py]);
          }
          ctx.fill();
        } else {
          ctx.fillStyle = edge;
          bp(ctx);
          for (let i = 0; i < 12; i++) {
            const px = L + 12 + TWC.hash(i * 5.3 + li * 31 + 7) * Math.max(0, lw - 24);
            const py = top + TWC.hash(i * 9.1 + li * 17 + 3) * hgt;
            circ(ctx, px, py, 2 + TWC.hash(i * 2.2 + li) * 1.5);
          }
          ctx.fill();
        }
        if (th.pencil) {
          // pencil edges: a firm line and a lighter second pass beside it (a sketchy redraw)
          ctx.save();
          ctx.lineCap = 'round'; ctx.strokeStyle = edge;
          ctx.lineWidth = 1.7;
          bp(ctx); seg(ctx, L, top - 4, L, bot + 4); seg(ctx, R, top - 4, R, bot + 4); ctx.stroke();
          ctx.globalAlpha *= 0.45; ctx.lineWidth = 1.1;
          bp(ctx); seg(ctx, L + 2.5, top - 4, L + 1.5, bot + 4); seg(ctx, R - 2, top - 4, R - 2.8, bot + 4); ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = edge;
          ctx.fillRect(L, top, 5, hgt);
          ctx.fillRect(R - 5, top, 5, hgt);
        }
      } else {
        ctx.save();
        ctx.strokeStyle = rgba(edge, 0.2); ctx.lineWidth = 2;
        ctx.setLineDash([10, 14]);
        bp(ctx); seg(ctx, lx, top, lx, bot); ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowColor = edge; ctx.shadowBlur = 10;
        ctx.strokeStyle = edge; ctx.lineWidth = 2;
        bp(ctx); seg(ctx, L, top, L, bot); seg(ctx, R, top, R, bot); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    if (Array.isArray(o.spots)) for (const s of o.spots) if (s && typeof s === 'object') spot(ctx, th, s.x, s.y, s);
  }

  // draw.spot(ctx, th, x, y, opts): a flat stone tower pad. x, y is its centre on the ground
  // (place a tower's base point on the same x, y). opts { side (rim colour), plus (draw a '+' for an empty spot) }
  function spot(ctx, th, x, y, o) {
    th = thm(th); o = o || NO; x = num(x, 0); y = num(y, 0);
    ctx.save();
    ctx.lineJoin = 'round';
    bp(ctx); ell(ctx, x, y, 22, 8, 0);
    paint(ctx, th, 'stone', { lw: 0.8, stroke: o.side ? sideKey(o.side) : undefined });
    bp(ctx); ell(ctx, x, y - 1.5, 15, 4.5, 0);
    ctx.fillStyle = rgba(col(th, 'stoneDark'), 0.45); ctx.fill();
    if (o.plus) {
      bp(ctx); seg(ctx, x - 5, y - 1, x + 5, y - 1); seg(ctx, x, y - 5, x, y + 3);
      chunk(ctx, th, 'white', 3);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ gate */

  // draw.gate(ctx, th, x, y, side, hp, hpMax, opts): a castle wall with battlements, two corner towers
  // with side-coloured flags, a side-coloured base band, and an HP bar with the number on its face.
  // x, y is the CENTRE of the wall body. Footprint about 150 wide; wall -24..+20 around y, flags to y - 40.
  // opts { w 150, h 40, hit 0..1 (white flash), broken (rubble, no HP bar), barrier 0..1 (shield dome),
  //        showHp true, phase (seconds, waves the flags),
  //        part: 'back' (shadow, wall, merlons, corner towers, flags, base band, or the rubble),
  //              'front' (HP bar and number, hit flash, dome), omitted = both as in sheet 1,
  //        barDy 0 (px added to the y of the HP bar and its number only; nothing else moves. Sheet 8's base UI plan, step 4:
  //              the calm battle lifts the Rival gate's bar above its battlements with it) }
  // Depth: draw the 'back' part in TWC.sorted with y = TWC.gateDepth(y, opts), then 'front' after the
  // sorted pass, so units above the wall's base are hidden by it and the HP bar stays on top.
  function gate(ctx, th, x, y, side, hp, hpMax, o) {
    th = thm(th); o = o || NO;
    x = num(x, W / 2); y = num(y, H / 2);
    const sk = sideKey(side);
    const w = clamp(num(o.w, 150), 70, W * 2), h = clamp(num(o.h, 40), 28, 120);
    const mx = num(hpMax, 0) > 0 ? hpMax : 60;
    const hv = clamp(num(hp, mx), 0, mx * 100);
    const frac = c01(hv / mx);
    const hit = c01(o.hit), dome = k01(o.barrier);
    const L = -w / 2, R = w / 2, T = -h / 2 + 8, B = h / 2, tw = 24;
    const wave = Math.sin(num(o.phase, 0) * 4) * 2;
    const back = o.part !== 'front', front = o.part !== 'back';
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(x, y);
    if (back) {
      if (!th.flat) { bp(ctx); rr(ctx, L + 4, B - 5, w, 10, 5); ctx.fillStyle = th.c.shade; ctx.fill(); }
      if (o.broken) {
        const pts = [L + 8, B];
        const n = 9;
        for (let i = 0; i <= n; i++) pts.push(L + 8 + ((w - 16) * i) / n, 4 + (TWC.hash(i * 3.7 + 1) - 0.5) * 14);
        pts.push(R - 8, B);
        bp(ctx); rr(ctx, L, T + 12, tw, B - T - 12, 3); rr(ctx, R - tw, T + 16, tw, B - T - 16, 3);
        paint(ctx, th, 'stoneDark');
        bp(ctx); poly(ctx, pts); paint(ctx, th, 'stoneDark');
        bp(ctx);
        for (let i = 0; i < 7; i++) circ(ctx, L + 14 + (i * (w - 28)) / 6, B - 2 + TWC.hash(i * 1.9) * 4, 5 + TWC.hash(i * 4.1 + 2) * 3);
        paint(ctx, th, 'stone', { lw: 0.7 });
        bp(ctx);
        mv(ctx, -20, 0); ln(ctx, -14, 8); ln(ctx, -18, 14);
        mv(ctx, 24, -2); ln(ctx, 18, 6); ln(ctx, 22, 12);
        detail(ctx, th, 'ink');
      } else {
        const inL = L + tw + 4, span = w - 2 * tw - 8;
        const mw = 11, gap = 8, n = Math.max(1, Math.floor((span + gap) / (mw + gap)));
        const used = n * mw + (n - 1) * gap, m0 = inL + (span - used) / 2;
        bp(ctx);
        for (let i = 0; i < n; i++) rr(ctx, m0 + i * (mw + gap), T - 8, mw, 12, 2.5);
        paint(ctx, th, 'stone');
        bp(ctx); rr(ctx, L + tw - 4, T, w - 2 * tw + 8, B - T, 3); paint(ctx, th, 'stone');
        if (th.pencil) {
          // a few stone courses in pen
          bp(ctx);
          for (let r = 1; r < 3; r++) {
            const yy = T + ((B - 7 - T) * r) / 3;
            seg(ctx, L + tw, yy, R - tw, yy);
            for (let xx = L + tw + 10 + (r % 2) * 12; xx < R - tw - 4; xx += 24) seg(ctx, xx, yy, xx, yy - (B - 7 - T) / 3 + 1);
          }
          ctx.strokeStyle = rgba(th.c.ink, 0.45); ctx.lineWidth = 1; ctx.stroke();
        }
        bp(ctx); rr(ctx, L + tw - 4, B - 7, w - 2 * tw + 8, 7, 2); paint(ctx, th, sk, { lw: 0.8 });
        for (const cx of [L + tw / 2, R - tw / 2]) {
          const dir = cx < 0 ? -1 : 1;
          bp(ctx); seg(ctx, cx, T - 12, cx, T - 30); chunk(ctx, th, 'woodDark', 2.5);
          bp(ctx); poly(ctx, [cx, T - 30, cx + 14 * dir, T - 26 + wave, cx, T - 20]); paint(ctx, th, sk, { lw: 0.8 });
          bp(ctx); rr(ctx, cx - tw / 2, T - 6, tw, B - T + 6, 4); paint(ctx, th, 'stone');
          bp(ctx); rr(ctx, cx - tw / 2 - 3, T - 12, tw + 6, 8, 3); paint(ctx, th, 'stone');
          hilite(ctx, th, cx - 6, T + 2, 2.5, 4);
          bp(ctx); seg(ctx, cx - 5, T + 10, cx + 5, T + 10); detail(ctx, th, 'stoneDark');
        }
      }
    }
    if (front) {
      if (!o.broken) {
        if (o.showHp !== false) {
          const bw = Math.min(88, w - 2 * tw - 12), bh = 16, by = (T + B) / 2 - bh / 2 - 2 + num(o.barDy, 0);
          bp(ctx); nr(); rr(ctx, -bw / 2, by, bw, bh, bh / 2);
          ctx.fillStyle = th.c.track; ctx.fill();
          ctx.lineWidth = th.flat ? 1.5 : 2; ctx.strokeStyle = th.flat ? rgba(col(th, sk), 0.8) : th.c.ink; ctx.stroke();
          if (frac > 0) {
            ctx.save();
            const fc = col(th, frac > 0.35 ? 'hp' : 'hpLow');
            if (th.flat) { ctx.shadowColor = fc; ctx.shadowBlur = 8; }
            bp(ctx); rr(ctx, -bw / 2 + 2, by + 2, (bw - 4) * frac, bh - 4, (bh - 4) / 2);
            ctx.fillStyle = fc; ctx.fill();
            ctx.restore();
          }
          text(ctx, th, String(Math.round(hv)), 0, by + bh / 2 + 0.5, { size: 13, weight: 900, colourKey: 'white', outline: true, glow: false });
        }
        if (hit > 0) {
          bp(ctx); rr(ctx, L, T - 12, w, B - T + 12, 4);
          ctx.fillStyle = 'rgba(255,255,255,' + Math.round(0.65 * hit * 100) / 100 + ')'; ctx.fill();
        }
      }
      if (dome > 0) {
        const rx = w / 2 + 6, ry = h + 22, lc = lightOf(th, sk);
        ctx.save();
        ctx.globalAlpha *= dome;
        bp(ctx); mv(ctx, -rx, B); ellArc(ctx, 0, B, rx, ry, 0, PI, TAU, true); cl(ctx);
        ctx.fillStyle = rgba(lc, 0.28); ctx.fill();
        ctx.shadowColor = col(th, sk); ctx.shadowBlur = th.flat ? 14 : 6 * num(th.aura, 1);
        ctx.strokeStyle = th.pencil ? darkOf(th, sk) : lc; ctx.lineWidth = th.pencil ? 2 : 3; ctx.stroke();
        ctx.shadowBlur = 0;
        if (th.hilite || th.flat) {
          bp(ctx); ellArc(ctx, 0, B, rx - 9, ry - 9, 0, PI * 1.15, PI * 1.42, false);
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  // gateDepth(y, opts): the y at which a gate drawn at centre y sits on the ground (its wall bottom).
  // Sort the gate's 'back' part at this y: a unit whose sort y is smaller is drawn first, behind the wall.
  TWC.gateDepth = function (y, o) { o = o || NO; return num(y, H / 2) + clamp(num(o.h, 40), 28, 120) / 2; };

  /* ------------------------------------------------------------------ towers */

  const TOWER_HEAD = [0, -29, -38, -42];  // head centre above the base point, by stage
  const TOWER_TALL = [0, 46, 52, 58];     // overall height including the head, by stage
  function towerAim(o, sk) { return num(o.aim, sk === 'foe' ? PI / 2 : -PI / 2); }
  function stageMat(st) { return st === 1 ? 'wood' : st === 2 ? 'iron' : 'crystal'; }

  function towerBody(ctx, th, st, sk) {
    if (st === 1) {
      bp(ctx); ell(ctx, 0, -2, 17, 6, 0); paint(ctx, th, sk);
      bp(ctx); rr(ctx, -12, -21, 24, 20, 3); paint(ctx, th, 'wood');
      bp(ctx); mv(ctx, -4, -17); ln(ctx, -4, -5); mv(ctx, 4, -17); ln(ctx, 4, -5); detail(ctx, th, 'woodDark');
      hilite(ctx, th, -8, -15, 2, 3.5);
      bp(ctx); rr(ctx, -14, -25, 28, 6, 3); paint(ctx, th, sk);
    } else if (st === 2) {
      bp(ctx); ell(ctx, 0, -2, 19, 6.5, 0); paint(ctx, th, sk);
      bp(ctx); poly(ctx, [-15, -2, 15, -2, 12, -30, -12, -30]); paint(ctx, th, 'iron');
      bp(ctx); rr(ctx, -14.4, -11, 28.8, 4, 1); rr(ctx, -13.2, -22, 26.4, 4, 1);
      paint(ctx, th, 'ironDark', { noStroke: !th.flat, lw: 0.6 });
      hilite(ctx, th, -8, -25, 2, 2.6);
      bp(ctx); rr(ctx, -15, -39, 7, 6, 1.5); rr(ctx, 8, -39, 7, 6, 1.5); paint(ctx, th, sk, { lw: 0.8 });
      bp(ctx); rr(ctx, -15, -35, 30, 6, 3); paint(ctx, th, sk);
    } else {
      bp(ctx); ell(ctx, 0, -2, 20, 7, 0); paint(ctx, th, sk);
      bp(ctx); poly(ctx, [-16, -2, 16, -2, 12, -34, -12, -34]); paint(ctx, th, 'crystal');
      ctx.save();
      ctx.shadowColor = col(th, 'core'); ctx.shadowBlur = 10 * (th.flat ? 1 : num(th.aura, 1));
      bp(ctx); poly(ctx, [0, -29, 6.5, -19, 0, -9, -6.5, -19]); paint(ctx, th, 'core', { solid: true, lw: 0.7 });
      ctx.restore();
      hilite(ctx, th, -2, -22, 1.6, 2.6);
      bp(ctx);
      poly(ctx, [-4, -37, 0, -58, 4, -37]);
      poly(ctx, [-8, -36, -16, -52, -3, -38]);
      poly(ctx, [8, -36, 16, -52, 3, -38]);
      paint(ctx, th, 'crystal', { lw: 0.8 });
      bp(ctx); rr(ctx, -15, -39, 30, 6, 3); paint(ctx, th, sk);
    }
  }

  function headBolt(ctx, th, st, sk, aim, rec, loaded) {
    const bw = 14 + st;
    ctx.save();
    ctx.rotate(aim + PI / 2);                 // local -y now points along aim
    bp(ctx); rr(ctx, -4, -13, 8, 22, 3.5); paint(ctx, th, sk);
    const ty = -2 - 7 * rec;                  // bow tips: drawn back at rest, snapped forward after a shot
    const ny = 4 + (ty - 4) * rec;            // nock point: pulled back at rest, straight after a shot
    bp(ctx); mv(ctx, -bw, ty); ln(ctx, 0, ny); ln(ctx, bw, ty);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineWidth = 2;
    ctx.strokeStyle = th.flat ? 'rgba(255,255,255,0.85)' : th.c.ink;
    ctx.stroke();
    ctx.restore();
    if (loaded && rec < 0.5) {
      bp(ctx); mv(ctx, 0, ny); ln(ctx, 0, -15); chunk(ctx, th, 'woodDark', 2.5);
      bp(ctx); poly(ctx, [-3.5, -14, 0, -21, 3.5, -14]); paint(ctx, th, 'iron', { lw: 0.7 });
    }
    bp(ctx); mv(ctx, -bw, ty); quad(ctx, 0, -15 - 3 * rec, bw, ty);
    chunk(ctx, th, stageMat(st), 4.5);
    if (st >= 2) {
      bp(ctx); circ(ctx, -bw, ty, 3); circ(ctx, bw, ty, 3);
      paint(ctx, th, st === 3 ? 'core' : 'ironDark', { lw: 0.6 });
    }
    bp(ctx); circ(ctx, 0, 2, 4.5); paint(ctx, th, 'ironDark', { lw: 0.8 });
    ctx.restore();
  }

  function headCannon(ctx, th, st, sk, aim, rec) {
    const kick = 5 * rec;
    ctx.save();
    ctx.rotate(aim + PI / 2);
    bp(ctx); rr(ctx, -6, -19 + kick, 12, 21, 4); paint(ctx, th, 'ironDark');
    bp(ctx); rr(ctx, -7.5, -22 + kick, 15, 6, 3); paint(ctx, th, st === 3 ? 'crystal' : st === 2 ? 'iron' : 'wood');
    bp(ctx); circ(ctx, 0, 3, 10.5); paint(ctx, th, sk);
    if (st >= 2) { bp(ctx); arcB(ctx, 0, 3, 6.5, PI * 0.15, PI * 0.85, false, false); detail(ctx, th, darkOf(th, sk)); }
    hilite(ctx, th, -4, -1, 3.5, 2.2);
    if (rec > 0.4) {
      const a = (rec - 0.4) / 0.6;
      bp(ctx);
      circ(ctx, -3, -27 + kick - (1 - a) * 4, 4 + 3 * (1 - a));
      circ(ctx, 4, -25 + kick - (1 - a) * 6, 3.5 + 3 * (1 - a));
      ctx.fillStyle = rgba(col(th, 'smoke'), 0.85 * a); ctx.fill();
    }
    ctx.restore();
  }

  function headFrost(ctx, th, st, sk, rec, ph) {
    bp(ctx); poly(ctx, [-9, 5, 9, 5, 6, -2, -6, -2]); paint(ctx, th, stageMat(st));
    const cy = -9 + Math.sin(ph * 2.5) * 1.5;
    if (rec > 0) {
      bp(ctx); circ(ctx, 0, cy, 13);
      ctx.fillStyle = rgba(col(th, 'frost'), 0.45 * rec); ctx.fill();
    }
    ctx.save();
    if (th.flat || rec > 0) { ctx.shadowColor = col(th, 'frost'); ctx.shadowBlur = (6 + 10 * rec) * (th.flat ? 1 : num(th.aura, 1)); }
    bp(ctx); poly(ctx, [0, cy - 10, 7, cy - 3, 7, cy + 3, 0, cy + 8, -7, cy + 3, -7, cy - 3]);
    paint(ctx, th, 'frost');
    ctx.restore();
    bp(ctx); mv(ctx, 0, cy - 7); ln(ctx, 0, cy + 5); detail(ctx, th, 'white');
    hilite(ctx, th, -3.5, cy - 2, 1.6, 2.6);
  }

  function headSpark(ctx, th, st, sk, rec, ph) {
    bp(ctx); rr(ctx, -2.5, -10, 5, 15, 2); paint(ctx, th, 'ironDark', { lw: 0.7 });
    for (const yy of [3, -1.5, -6]) { bp(ctx); ell(ctx, 0, yy, 9, 3.2, 0); chunk(ctx, th, 'copper', 3); }
    const oy = -13;
    ctx.save();
    if (th.flat || rec > 0) { ctx.shadowColor = col(th, 'spark'); ctx.shadowBlur = (8 + 12 * rec) * (th.flat ? 1 : num(th.aura, 1)); }
    bp(ctx); circ(ctx, 0, oy, 7); paint(ctx, th, 'spark', { solid: true });
    ctx.restore();
    hilite(ctx, th, -2.5, oy - 2.5, 2.4, 1.6);
    const crackle = Math.max(rec, 0.25 + 0.25 * Math.sin(ph * 9));
    if (crackle > 0.15) {
      ctx.save();
      ctx.globalAlpha *= c01(crackle);
      bp(ctx);
      mv(ctx, -7, oy); ln(ctx, -12, oy - 4); ln(ctx, -10, oy - 8);
      mv(ctx, 7, oy); ln(ctx, 12, oy - 4); ln(ctx, 10, oy - 8);
      ctx.strokeStyle = col(th, 'spark'); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (th.flat) { ctx.shadowColor = col(th, 'spark'); ctx.shadowBlur = 8; }
      ctx.stroke();
      ctx.restore();
    }
  }

  // draw.tower(ctx, th, kind, x, y, opts): a tower standing on the BASE POINT x, y (bottom centre, on the ground).
  // kinds: 'bolt' crossbow on a post, 'cannon' stubby barrel on a round base, 'frost' crystal on a pedestal,
  //        'spark' coil with an orb. Unknown kinds draw 'bolt'.
  // Size: about 36 wide; 46 / 52 / 58 tall for stage 1 / 2 / 3 (TWC.towerHeight). Stage changes the body shape:
  //   1 Timber: plank box; 2 Iron: taller tapered body with bands and a notched cap; 3 Crystal: glowing core and a crest.
  // opts { side 'you'|'foe', stage 1..3, aim (radians, canvas angle; default up for you, down for foe; bolt and
  //        cannon heads turn to it), recoil 0..1 (1 = just fired: bow snaps forward / barrel kicks back with a puff /
  //        crystal and orb flare; decay it to 0 over ~0.25 s), pop 0..1 (stage-up bounce and ring; run 0 -> 1),
  //        selected (gold ring and chevron), range (px, dashed range circle), phase (seconds, idle motion),
  //        scale 1, alpha 1, wheels (cart with two wheels under the base, for a moving tower), loaded true }
  function tower(ctx, th, kind, x, y, o) {
    th = thm(th); o = o || NO;
    const sk = sideKey(o.side), st = stageOf(o.stage), rec = c01(o.recoil), pop = c01(o.pop);
    const aim = towerAim(o, sk), ph = num(o.phase, 0), sc = Math.max(0, num(o.scale, 1));
    x = num(x, 0); y = num(y, 0);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.translate(x, y);
    const range = num(o.range, 0);
    if (range > 0) {
      ctx.save();
      bp(ctx); circ(ctx, 0, -14 * sc, range);
      ctx.fillStyle = rgba(col(th, sk), 0.08); ctx.fill();
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = rgba(th.flat ? col(th, sk) : darkOf(th, sk), 0.7); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.scale(sc, sc);
    groundShadow(ctx, th, 0, 0, o.wheels ? 50 : 40);
    const sel = k01(o.selected);
    if (sel > 0) {
      ctx.save();
      ctx.globalAlpha *= sel;
      bp(ctx); ell(ctx, 0, -1, 27, 9.5, 0);
      ctx.strokeStyle = col(th, 'gold'); ctx.lineWidth = 3.5;
      if (th.flat) { ctx.shadowColor = col(th, 'gold'); ctx.shadowBlur = 10; }
      ctx.stroke();
      ctx.restore();
    }
    const sp = Math.sin(PI * pop);
    ctx.scale(1 + 0.16 * sp, 1 + 0.28 * sp);
    if (o.wheels) {
      const spin = ph * 5;
      for (const wx of [-14, 14]) {
        bp(ctx); circ(ctx, wx, -3, 6.5); paint(ctx, th, 'ironDark');
        bp(ctx);
        mv(ctx, wx + Math.cos(spin) * 4.5, -3 + Math.sin(spin) * 4.5); ln(ctx, wx - Math.cos(spin) * 4.5, -3 - Math.sin(spin) * 4.5);
        detail(ctx, th, 'iron');
      }
      bp(ctx); rr(ctx, -20, -11, 40, 9, 4); paint(ctx, th, 'woodDark');
      ctx.translate(0, -8);
    }
    towerBody(ctx, th, st, sk);
    ctx.save();
    ctx.translate(0, TOWER_HEAD[st]);
    if (kind === 'cannon') headCannon(ctx, th, st, sk, aim, rec);
    else if (kind === 'frost') headFrost(ctx, th, st, sk, rec, ph);
    else if (kind === 'spark') headSpark(ctx, th, st, sk, rec, ph);
    else headBolt(ctx, th, st, sk, aim, rec, o.loaded !== false);
    ctx.restore();
    if (sel > 0) {
      const cy = -TOWER_TALL[st] - 9 - Math.abs(Math.sin(ph * 4)) * 3;
      bp(ctx); poly(ctx, [-7, cy - 6, 7, cy - 6, 0, cy + 3]); paint(ctx, th, 'gold', { lw: 0.8 });
    }
    if (pop > 0) {
      ctx.save();
      bp(ctx); circ(ctx, 0, -TOWER_TALL[st] / 2, 14 + 26 * pop);
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.round((1 - pop) * 90) / 100 + ')';
      ctx.lineWidth = 4;
      if (th.flat) { ctx.shadowColor = col(th, 'core'); ctx.shadowBlur = 12; }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // towerMuzzle(kind, x, y, opts) -> { x, y }: where a tower's shot starts (dart tip, barrel mouth,
  // crystal centre, orb centre) for a tower drawn at base point x, y with the same opts.
  TWC.towerMuzzle = function (kind, x, y, o) {
    o = o || NO;
    const sk = sideKey(o.side), st = stageOf(o.stage), aim = towerAim(o, sk), sc = Math.max(0, num(o.scale, 1));
    let hx = 0, hy = TOWER_HEAD[st] + (o.wheels ? -8 : 0);
    if (kind === 'frost') hy -= 9;
    else if (kind === 'spark') hy -= 13;
    else {
      const len = kind === 'cannon' ? 22 : 16;
      hx += Math.cos(aim) * len; hy += Math.sin(aim) * len;
    }
    return { x: num(x, 0) + hx * sc, y: num(y, 0) + hy * sc };
  };
  // towerHeight(stage): overall drawn height in px at scale 1.
  TWC.towerHeight = function (stage) { return TOWER_TALL[stageOf(stage)]; };
  // aimAt(x0, y0, x1, y1): the aim angle from one point to another (for opts.aim).
  TWC.aimAt = function (x0, y0, x1, y1) { return Math.atan2(num(y1, 0) - num(y0, 0), num(x1, 0) - num(x0, 0)); };
  TWC.STAGES = ['', 'Timber', 'Iron', 'Crystal'];

  /* ------------------------------------------------------------------ units */

  const UNIT_W = { grunt: 20, runner: 16, brute: 30, flyer: 20, siege: 34 };
  TWC.unitSize = Object.assign({}, UNIT_W);

  function eyes(ctx, th, x, y, gap, face, r) {
    bp(ctx); circ(ctx, x - gap, y, r); circ(ctx, x + gap, y, r);
    ctx.fillStyle = col(th, 'white'); ctx.fill();
    if (!th.flat) { ctx.lineWidth = 1.5; ctx.strokeStyle = th.c.ink; ctx.stroke(); }
    bp(ctx); circ(ctx, x - gap, y + face * r * 0.35, r * 0.6); circ(ctx, x + gap, y + face * r * 0.35, r * 0.6);
    ctx.fillStyle = th.flat ? th.c.dark : th.c.ink; ctx.fill();
  }
  function miniBar(ctx, th, cx, y, w, frac) {
    const f = c01(frac);
    bp(ctx); nr(); rr(ctx, cx - w / 2, y, w, 5, 2.5);
    ctx.fillStyle = th.c.track; ctx.fill();
    if (!th.flat) { ctx.lineWidth = 1.5; ctx.strokeStyle = th.c.ink; ctx.stroke(); }
    if (f > 0) {
      bp(ctx); rr(ctx, cx - w / 2 + 1, y + 1, (w - 2) * f, 3, 1.5);
      ctx.fillStyle = col(th, f > 0.35 ? 'hp' : 'hpLow'); ctx.fill();
    }
  }
  // The weapon flash of one swing (opts.attack), drawn in front of the body. k is the swing 0..1,
  // fy the forward unit direction (+1 down for foe, -1 up for you), by the body centre y.
  function attackFx(ctx, th, kind, k, fy, by) {
    const flash = Math.sin(PI * k);
    if (flash <= 0.02) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const fa = fy > 0 ? PI / 2 : -PI / 2;          // the facing angle
    if (kind === 'grunt') {
      // a sword swipe: the blade sweeps across the front, a pale swoosh trails it
      const a = fa - 1.15 * fy + 2.3 * fy * k, hx = 7, hy = by + fy * 2;
      ctx.globalAlpha *= c01(flash * 1.6);
      bp(ctx); arcB(ctx, 1, by, 17, fa - 1.15 * fy, a, fy < 0, false);
      ctx.strokeStyle = th.flat ? rgba(col(th, 'white'), 0.8) : rgba(col(th, 'white'), 0.9);
      ctx.lineWidth = 4 * flash + 1;
      if (th.flat && th.glow) { ctx.shadowColor = col(th, 'white'); ctx.shadowBlur = th.glow * 0.6; }
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (!th.flat) { bp(ctx); arcB(ctx, 1, by, 20, fa - 1.15 * fy, a, fy < 0, false); ctx.strokeStyle = rgba(th.c.ink, 0.5); ctx.lineWidth = 1.2; ctx.stroke(); }
      bp(ctx); seg(ctx, hx, hy, hx + Math.cos(a) * 15, hy + Math.sin(a) * 15); chunk(ctx, th, 'iron', 3);
      bp(ctx); seg(ctx, hx - Math.sin(a) * 3.5, hy + Math.cos(a) * 3.5, hx + Math.sin(a) * 3.5, hy - Math.cos(a) * 3.5); chunk(ctx, th, 'woodDark', 2);
    } else if (kind === 'brute') {
      // a club slam: raised behind for the first half, down in front for the second, then a ground crack
      const up = k < 0.5 ? TWC.ease.outQuad(k / 0.5) : 1 - TWC.ease.inQuad((k - 0.5) / 0.5);
      const a = fa + fy * (0.25 - 2.3 * up) * -1;
      const hx = 15, hy = by + 2;
      ctx.save();
      ctx.translate(hx, hy); ctx.rotate(a - PI / 2);
      bp(ctx); rr(ctx, -2.5, 0, 5, 12, 2); paint(ctx, th, 'woodDark', { lw: 0.7 });
      bp(ctx); rr(ctx, -5, 10, 10, 11, 4.5); paint(ctx, th, 'wood', { lw: 0.8 });
      ctx.restore();
      if (k > 0.5) {
        const g = c01((k - 0.5) / 0.5), cy = by + fy * 22, al = 1 - g * 0.8;
        ctx.globalAlpha *= al;
        bp(ctx);
        mv(ctx, 4, cy); ln(ctx, 9, cy + fy * 3); ln(ctx, 7, cy + fy * 7);
        mv(ctx, 12, cy); ln(ctx, 17, cy - fy * 2); ln(ctx, 22, cy + fy * 2);
        ctx.strokeStyle = th.flat ? rgba(col(th, 'dirt'), 0.9) : th.c.ink; ctx.lineWidth = th.flat ? 1.5 : 1.8; ctx.stroke();
        bp(ctx); ell(ctx, 12, cy, 6 + 12 * g, 2 + 3 * g, 0);
        ctx.strokeStyle = rgba(col(th, th.flat ? 'dirt' : 'smoke'), 0.8); ctx.lineWidth = 2; ctx.stroke();
      }
    } else if (kind === 'runner') {
      // a dash-through: long streaks behind and a bright chevron at the nose
      ctx.globalAlpha *= c01(flash * 1.4);
      bp(ctx);
      for (const lx of [-5, 0, 5]) seg(ctx, lx, by - fy * (8 + Math.abs(lx)), lx, by - fy * (22 + 10 * k - Math.abs(lx)));
      ctx.strokeStyle = th.flat ? rgba(col(th, 'white'), 0.8) : rgba(th.c.ink, 0.55); ctx.lineWidth = 2; ctx.stroke();
      bp(ctx); mv(ctx, -6, by + fy * 10); ln(ctx, 0, by + fy * 16); ln(ctx, 6, by + fy * 10);
      chunk(ctx, th, 'white', 2.5);
    } else if (kind === 'flyer') {
      ctx.globalAlpha *= flash;
      bp(ctx); starPath(ctx, 0, by + fy * 14, 5, 2.2, 4, 0);
      paint(ctx, th, 'white', { lw: 0.6 });
    }
    ctx.restore();
  }

  // draw.unit(ctx, th, kind, x, y, opts): a unit whose lane position is x, y.
  // For ground units x, y is the CENTRE of the body (feet a little below, about y + size/2).
  // A flyer's lane position x, y is where its ground shadow sits; its body floats about 15 px higher.
  // kinds and widths: 'grunt' 20 (round, shield, helmet), 'runner' 16 (teardrop pointing forward, speed lines),
  //   'brute' 30 (big block with horns and fists), 'flyer' 20 (wings, beak, floats), 'siege' 34 (ram on four wheels).
  //   Unknown kinds draw 'grunt'.
  // Facing: 'you' faces up (eyes, beak and ram point up), 'foe' faces down.
  // opts { side, hp 0..1 (a small bar above when below 1), phase (seconds walked; drives bob, steps, wings, wheels),
  //        slowed (true or 0..1: icy tint and ice chips), scale 1, alpha 1, hit 0..1 (white flash),
  //        strike 0..1 (siege ram thrust), face (+1 down / -1 up, overrides side facing),
  //        attack 0..1 (one visible swing; run it 0 -> 1 over about 0.3 s per hit. The body lunges about 5 px
  //          toward its facing and a weapon flashes in front: grunt a sword swipe, brute a club slam with a
  //          small ground crack, runner a dash-through streak (use it on the gate touch), flyer a peck;
  //          siege maps attack onto strike) }
  // Sort units by their feet: y + TWC.unitSize[kind] / 2 (a flyer by its shadow y).
  function unit(ctx, th, kind, x, y, o) {
    th = thm(th); o = o || NO;
    if (!Object.prototype.hasOwnProperty.call(UNIT_W, kind)) kind = 'grunt';
    const sk = sideKey(o.side);
    const face = num(o.face, sk === 'foe' ? 1 : -1) >= 0 ? 1 : -1;
    const ph = num(o.phase, 0), sc = Math.max(0, num(o.scale, 1));
    const slow = k01(o.slowed), hitK = c01(o.hit), atk = c01(o.attack);
    const body = slow > 0 ? mix(col(th, sk), col(th, 'frost'), 0.6 * slow) : col(th, sk);
    const bodyDark = slow > 0 ? mix(darkOf(th, sk), col(th, 'frost'), 0.5 * slow) : darkOf(th, sk);
    const bodyLight = lightOf(th, sk);
    const uw = UNIT_W[kind];
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.translate(num(x, 0), num(y, 0));
    ctx.scale(sc, sc);
    if (atk > 0 && kind !== 'siege') ctx.translate(0, face * 5 * Math.sin(PI * atk));
    let topY = -12, midY = 0;
    if (kind === 'grunt') {
      const by = -Math.abs(Math.sin(ph * 8)) * 2, s1 = Math.sin(ph * 8) * 2;
      groundShadow(ctx, th, 0, 11, 24);
      bp(ctx); circ(ctx, -4.5, 8.5 + s1, 3.5); circ(ctx, 4.5, 8.5 - s1, 3.5); paint(ctx, th, bodyDark, { lw: 0.7 });
      bp(ctx); circ(ctx, 0, by, 10); paint(ctx, th, body);
      hilite(ctx, th, -3.5, by - 3, 2.6, 1.8);
      bp(ctx); arcB(ctx, 0, by, 10, PI + 0.5, -0.5, false, false); cl(ctx); paint(ctx, th, 'iron', { lw: 0.8 });
      eyes(ctx, th, 2, by + (face > 0 ? 3 : 0.5), 3.4, face, 2.5);
      bp(ctx); rr(ctx, -15.5, by - 3, 9, 13, 3.5); paint(ctx, th, 'wood');
      bp(ctx); circ(ctx, -11, by + 3.5, 2.2); paint(ctx, th, 'iron', { noStroke: true });
      if (atk > 0) attackFx(ctx, th, kind, atk, face, by);
      topY = by - 11; midY = by;
    } else if (kind === 'runner') {
      const by = -Math.abs(Math.sin(ph * 14)) * 2.5;
      groundShadow(ctx, th, 0, 9, 16);
      const sh = (Math.abs(ph) * 40) % 6;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineWidth = th.pencil ? 1.6 : 3;
      ctx.strokeStyle = th.flat ? rgba(bodyLight, 0.85) : rgba(th.c.ink, 0.45);
      bp(ctx);
      for (const [lx, len] of [[-4.5, 7], [0, 11], [4.5, 7]]) {
        const y0 = by - face * (11 + sh * 0.5);
        seg(ctx, lx, y0, lx, y0 - face * len);
      }
      ctx.stroke();
      ctx.restore();
      // the teardrop, nose forward (built in place so the builders and the wash reach it)
      bp(ctx);
      mv(ctx, 0, by + face * 11);
      bez(ctx, 4, by + face * 8, 7, by + face * 4, 7, by);
      arcB(ctx, 0, by, 7, 0, PI, face > 0, true);
      bez(ctx, -7, by + face * 4, -4, by + face * 8, 0, by + face * 11);
      cl(ctx);
      paint(ctx, th, body);
      hilite(ctx, th, -3, by - 2, 2, 1.5);
      bp(ctx); seg(ctx, -6.5, by - face * 1.5, 6.5, by - face * 1.5); detail(ctx, th, bodyDark);
      eyes(ctx, th, 0, by + face * 3.5, 2.6, face, 2.2);
      if (atk > 0) attackFx(ctx, th, kind, atk, face, by);
      topY = by - (face < 0 ? 13 : 9); midY = by;
    } else if (kind === 'brute') {
      const s = Math.sin(ph * 5), by = -Math.abs(s) * 2.5;
      groundShadow(ctx, th, 0, 15, 36);
      bp(ctx); rr(ctx, -12, 10 + s * 1.5, 9, 6.5, 3); rr(ctx, 3, 10 - s * 1.5, 9, 6.5, 3); paint(ctx, th, bodyDark, { lw: 0.8 });
      bp(ctx); poly(ctx, [-12, by - 9, -16, by - 21, -5, by - 12]); poly(ctx, [12, by - 9, 16, by - 21, 5, by - 12]);
      paint(ctx, th, 'bone', { lw: 0.8 });
      bp(ctx); rr(ctx, -15, by - 13, 30, 25, 10); paint(ctx, th, body);
      hilite(ctx, th, -8, by - 7, 3.5, 2.3);
      const ey = by - 3 + face * 2;
      eyes(ctx, th, 0, ey, 5, face, 2.6);
      bp(ctx); seg(ctx, -9.5, ey - 5, -2.5, ey - 2.5); seg(ctx, 9.5, ey - 5, 2.5, ey - 2.5);
      detail(ctx, th, 'ink');
      bp(ctx); circ(ctx, -16, by + 4 + s * 2, 6); circ(ctx, 16, by + 4 - s * 2, 6); paint(ctx, th, bodyDark);
      if (atk > 0) attackFx(ctx, th, kind, atk, face, by);
      topY = by - 22; midY = by;
    } else if (kind === 'flyer') {
      const ly = -15 + Math.sin(ph * 5) * 3, fl = Math.sin(ph * 18);
      groundShadow(ctx, th, 0, 6, 18, true);
      bp(ctx);
      poly(ctx, [-5, ly - 2, -19, ly - 8 - fl * 6, -15, ly + 3 - fl * 2, -6, ly + 4]);
      poly(ctx, [5, ly - 2, 19, ly - 8 - fl * 6, 15, ly + 3 - fl * 2, 6, ly + 4]);
      paint(ctx, th, bodyLight);
      bp(ctx); poly(ctx, [-3.5, ly + face * 5, 0, ly + face * 11.5, 3.5, ly + face * 5]); paint(ctx, th, 'gold', { lw: 0.7 });
      bp(ctx); circ(ctx, 0, ly, 7.5); paint(ctx, th, body);
      hilite(ctx, th, -2.5, ly - 3.5, 2.2, 1.5);
      eyes(ctx, th, 0, ly + face * 1, 2.8, face, 2.2);
      if (atk > 0) attackFx(ctx, th, kind, atk, face, ly);
      topY = ly - 12; midY = ly;
    } else {
      const strike = Math.max(c01(o.strike), atk > 0 ? Math.sin(PI * atk) : 0), spin = ph * 6;
      groundShadow(ctx, th, 0, 13, 38);
      ctx.save();
      ctx.scale(1, face);                         // forward = +y while building
      for (const [wx, wy] of [[-12, -8], [12, -8], [-12, 7], [12, 7]]) {
        bp(ctx); circ(ctx, wx, wy, 5.5); paint(ctx, th, 'ironDark');
        bp(ctx);
        seg(ctx, wx + Math.cos(spin) * 3.5, wy + Math.sin(spin) * 3.5, wx - Math.cos(spin) * 3.5, wy - Math.sin(spin) * 3.5);
        detail(ctx, th, 'iron');
      }
      bp(ctx); rr(ctx, -4.5, 6 + strike * 6, 9, 18, 3); paint(ctx, th, 'wood');
      bp(ctx); rr(ctx, -6.5, 21 + strike * 6, 13, 7, 3); paint(ctx, th, 'iron');
      bp(ctx); rr(ctx, -10, -12, 20, 22, 4); paint(ctx, th, 'wood');
      bp(ctx); seg(ctx, -5, -2, 5, -2); seg(ctx, -5, 4, 5, 4); detail(ctx, th, 'woodDark');
      bp(ctx); rr(ctx, -11.5, -14, 23, 11, 5); paint(ctx, th, body);
      ctx.restore();
      hilite(ctx, th, -5, -face * 9, 3, 1.8);
      topY = face < 0 ? -32 : -18; midY = 0;
    }
    if (slow > 0) {
      ctx.save();
      ctx.globalAlpha *= slow;
      const cx = uw / 2 - 1, cy = topY + 6;
      bp(ctx);
      poly(ctx, [-cx, cy - 5, -cx + 3.5, cy, -cx, cy + 5, -cx - 3.5, cy]);
      poly(ctx, [cx, cy - 3, cx + 3, cy + 1, cx, cy + 5, cx - 3, cy + 1]);
      paint(ctx, th, 'ice', { lw: 0.6 });
      ctx.restore();
    }
    if (hitK > 0) {
      bp(ctx); circ(ctx, 0, midY, uw * 0.6);
      ctx.fillStyle = 'rgba(255,255,255,' + Math.round(hitK * 60) / 100 + ')'; ctx.fill();
    }
    if (typeof o.hp === 'number' && Number.isFinite(o.hp) && o.hp < 1) miniBar(ctx, th, 0, topY - 8, Math.max(16, uw * 0.9), o.hp);
    ctx.restore();
  }

  /* ------------------------------------------------------------------ shots */

  // draw.shot(ctx, th, kind, shot): one projectile or beam belonging to a tower kind.
  //  'bolt'   shot { x, y (the dart TIP), angle (radians) or vx, vy or x0, y0 (where it came from), side }
  //           a short dart with a fading trail behind it.
  //  'cannon' shot { x, y (GROUND point under the ball), z (height above the ground, px), side }
  //           a ball drawn at y - z with its shadow at y. TWC.lob gives x, y, z along an arc.
  //  'frost'  shot { x0, y0 (muzzle), x1, y1 (target), k 0..1 strength (default 1), t (seconds, shimmer) }
  //           a steady pale beam with travelling sparkles and a flare on the target.
  //  'spark'  shot { points: [{ x, y }, ...] (muzzle then each target in order), t (seconds), seed, k 0..1 }
  //           a jagged lightning line through every point that re-jitters about 24 times a second.
  function shot(ctx, th, kind, s) {
    th = thm(th);
    if (!s || typeof s !== 'object') return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'cannon') {
      const x = num(s.x, 0), y = num(s.y, 0), z = Math.max(0, num(s.z, num(s.h, 0)));
      ctx.fillStyle = th.flat ? 'rgba(0,0,0,0.4)' : th.c.shade;
      bp(ctx); ell(ctx, x, y, Math.max(2, 6 - z * 0.03), Math.max(1, 2.4 - z * 0.012), 0); ctx.fill();
      bp(ctx); circ(ctx, x, y - z, 6.5); paint(ctx, th, 'ironDark', { lw: 0.8 });
      hilite(ctx, th, x - 2.2, y - z - 2.2, 2, 1.4);
    } else if (kind === 'frost') {
      const x0 = num(s.x0, 0), y0 = num(s.y0, 0), x1 = num(s.x1, x0), y1 = num(s.y1, y0);
      const k = c01(num(s.k, 1)), t = num(s.t, 0), fc = col(th, 'frost');
      if (th.additive) ctx.globalCompositeOperation = 'lighter';
      bp(ctx); mv(ctx, x0, y0); ln(ctx, x1, y1);
      ctx.strokeStyle = rgba(fc, 0.3 * k); ctx.lineWidth = 12; ctx.stroke();
      ctx.strokeStyle = rgba(fc, 0.65 * k); ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.round(0.95 * k * 100) / 100 + ')'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,' + Math.round(0.9 * k * 100) / 100 + ')';
      bp(ctx);
      for (let i = 0; i < 4; i++) {
        let u = t * 1.6 + i / 4; u -= Math.floor(u);
        const px = lerp(x0, x1, u), py = lerp(y0, y1, u);
        poly(ctx, [px, py - 4, px + 3, py, px, py + 4, px - 3, py]);
      }
      ctx.fill();
      bp(ctx); circ(ctx, x1, y1, 7 + Math.sin(t * 12) * 1.5);
      ctx.fillStyle = rgba(fc, 0.55 * k); ctx.fill();
    } else if (kind === 'spark') {
      const pts = Array.isArray(s.points)
        ? s.points.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y)) : [];
      if (pts.length >= 2) {
        const k = c01(num(s.k, 1)), seed = Math.floor(num(s.t, 0) * 24) + num(s.seed, 0) * 97;
        const sc = col(th, 'spark');
        bp(ctx);
        mv(ctx, pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
          const n = Math.max(2, Math.min(8, Math.round(len / 18)));
          for (let j = 1; j < n; j++) {
            const off = (TWC.hash(seed * 13 + i * 7 + j) - 0.5) * 16;
            ln(ctx, a.x + (dx * j) / n + nx * off, a.y + (dy * j) / n + ny * off);
          }
          ln(ctx, b.x, b.y);
        }
        if (th.additive) ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(sc, 0.45 * k); ctx.lineWidth = 8; ctx.stroke();
        if (th.flat) { ctx.shadowColor = sc; ctx.shadowBlur = 10; }
        ctx.strokeStyle = 'rgba(255,255,255,' + Math.round(k * 100) / 100 + ')'; ctx.lineWidth = 3; ctx.stroke();
        ctx.shadowBlur = 0;
        bp(ctx);
        for (let i = 1; i < pts.length; i++) circ(ctx, pts[i].x, pts[i].y, 5 + TWC.hash(seed + i) * 2);
        ctx.fillStyle = rgba(sc, 0.8 * k); ctx.fill();
      }
    } else {
      const x = num(s.x, 0), y = num(s.y, 0);
      let ang = num(s.angle, NaN);
      if (!Number.isFinite(ang)) {
        if (Number.isFinite(s.vx) && Number.isFinite(s.vy) && (s.vx || s.vy)) ang = Math.atan2(s.vy, s.vx);
        else if (Number.isFinite(s.x0) && Number.isFinite(s.y0) && (s.x0 !== x || s.y0 !== y)) ang = Math.atan2(y - s.y0, x - s.x0);
        else ang = sideKey(s.side) === 'foe' ? PI / 2 : -PI / 2;
      }
      const tc = lightOf(th, sideKey(s.side));
      ctx.translate(x, y); ctx.rotate(ang);       // forward = +x
      ctx.save();
      if (th.additive) ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createLinearGradient(-38, 0, -8, 0);
      grad.addColorStop(0, rgba(tc, 0));
      grad.addColorStop(1, rgba(tc, 0.9));
      ctx.strokeStyle = grad; ctx.lineWidth = 3.5;
      bp(ctx); mv(ctx, -38, 0); ln(ctx, -8, 0); ctx.stroke();
      ctx.restore();
      bp(ctx); mv(ctx, -13, 0); ln(ctx, 1, 0); chunk(ctx, th, 'woodDark', 2.5);
      bp(ctx); poly(ctx, [-11, 0, -16, -4.5, -14, 0, -16, 4.5]); paint(ctx, th, sideKey(s.side), { lw: 0.6 });
      bp(ctx); poly(ctx, [0, -3.5, 8, 0, 0, 3.5]); paint(ctx, th, 'iron', { lw: 0.7 });
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ gems */

  // draw.gem(ctx, th, kind, x, y, size, opts): one match-board gem CENTRED on x, y. size is the cell size
  // (the gem fills about 90% of it). Each kind has its own outline shape AND colour AND white symbol:
  //   'sword' red diamond with a sword, 'boot' green rounded square with a boot, 'shield' blue shield with a cross,
  //   'coin' gold disc with a ring, 'star' purple star. Unknown kinds draw 'coin'.
  // opts { pop 0..1 (clearing: grows and fades out), glow 0..1 (white halo, e.g. a hint), alpha 1, scale 1 }
  function gem(ctx, th, kind, x, y, size, o) {
    th = thm(th); o = o || NO;
    const kinds = ['sword', 'boot', 'shield', 'coin', 'star'];
    if (kinds.indexOf(kind) < 0) kind = 'coin';
    const pop = c01(o.pop), gl = c01(o.glow);
    const r = Math.max(2, num(size, 52)) * 0.45;
    const alpha = c01(num(o.alpha, 1)) * (1 - pop);
    if (alpha <= 0) return;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha *= alpha;
    ctx.translate(num(x, 0), num(y, 0));
    const s = Math.max(0, num(o.scale, 1)) * (1 + 0.4 * TWC.ease.outCubic(pop));
    ctx.scale(s, s);
    if (gl > 0) {
      ctx.save();
      bp(ctx); circ(ctx, 0, 0, r * 1.08);
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.round(gl * 90) / 100 + ')'; ctx.lineWidth = 4;
      ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12 * gl;
      ctx.stroke();
      ctx.restore();
    }
    if (!th.flat) {
      ctx.save(); ctx.translate(1.5, 3);
      bp(ctx); gemShape(ctx, kind, r); ctx.fillStyle = th.c.shade; ctx.fill();
      ctx.restore();
    }
    bp(ctx); gemShape(ctx, kind, r); paint(ctx, th, kind, { fillDark: 0.3 });
    hilite(ctx, th, -r * 0.38, -r * 0.42, r * 0.22, r * 0.14);
    const wc = th.flat ? mix(col(th, kind), '#ffffff', 0.7) : col(th, 'white');
    ctx.fillStyle = wc;
    bp(ctx);
    if (kind === 'sword') {
      rr(ctx, -2.5, -r * 0.62, 5, r * 0.92, 2);
      rr(ctx, -r * 0.36, r * 0.22, r * 0.72, 4, 2);
      rr(ctx, -2, r * 0.3, 4, r * 0.3, 1.5);
      ctx.fill();
    } else if (kind === 'boot') {
      poly(ctx, [-r * 0.3, -r * 0.52, r * 0.1, -r * 0.52, r * 0.1, r * 0.08, r * 0.52, r * 0.18, r * 0.52, r * 0.46, -r * 0.3, r * 0.46]);
      ctx.fill();
    } else if (kind === 'shield') {
      rr(ctx, -2.5, -r * 0.48, 5, r * 0.92, 1.5);
      rr(ctx, -r * 0.36, -r * 0.16, r * 0.72, 5, 1.5);
      ctx.fill();
    } else if (kind === 'coin') {
      circ(ctx, 0, 0, r * 0.52);
      ctx.strokeStyle = wc; ctx.lineWidth = Math.max(2, r * 0.13); ctx.stroke();
      bp(ctx); rr(ctx, -2, -r * 0.28, 4, r * 0.56, 2); ctx.fill();
    } else {
      starPath(ctx, 0, 0, r * 0.32, r * 0.15, 5);
      ctx.fill();
    }
    ctx.restore();
  }
  function gemShape(ctx, kind, r) {
    if (kind === 'sword') poly(ctx, [0, -r, r, 0, 0, r, -r, 0]);
    else if (kind === 'boot') rr(ctx, -r * 0.84, -r * 0.84, r * 1.68, r * 1.68, r * 0.38);
    else if (kind === 'shield') {
      mv(ctx, -r * 0.85, -r * 0.82);
      ln(ctx, r * 0.85, -r * 0.82);
      ln(ctx, r * 0.85, -r * 0.05);
      quad(ctx, r * 0.8, r * 0.62, 0, r * 0.98);
      quad(ctx, -r * 0.8, r * 0.62, -r * 0.85, -r * 0.05);
      cl(ctx);
    } else if (kind === 'coin') circ(ctx, 0, 0, r * 0.88);
    else starPath(ctx, 0, 0, r * 1.02, r * 0.5, 5);
  }

  /* ------------------------------------------------------------------ cards */

  function drawArt(ctx, th, art, cx, bottom, aw, ah, side) {
    if (!art || typeof art !== 'object') return;
    const sk = sideKey(art.side || side);
    if (art.type === 'tower') {
      const st = stageOf(art.stage);
      const s = Math.min(1, Math.max(0.2, (ah - 6) / TOWER_TALL[st]));
      tower(ctx, th, art.kind, cx, bottom - 5, { side: sk, stage: st, scale: s, phase: art.phase });
    } else if (art.type === 'unit') {
      const k = Object.prototype.hasOwnProperty.call(UNIT_W, art.kind) ? art.kind : 'grunt';
      const s = clamp((ah * 0.55) / UNIT_W[k], 0.4, 1.8);
      unit(ctx, th, k, cx, bottom - ah / 2 + (k === 'flyer' ? 9 * s : 2), { side: sk, scale: s, phase: art.phase });
    } else if (art.type === 'gem') {
      gem(ctx, th, art.kind, cx, bottom - ah / 2, Math.min(aw, ah) * 0.85);
    } else if (art.type === 'icon') {
      icon(ctx, th, art.kind, cx, bottom - ah / 2, Math.min(aw, ah) * 0.3);
    }
  }

  // draw.card(ctx, th, x, y, w, h, opts): a hand card; x, y is the TOP-LEFT corner (guide size 62 x 84).
  // opts { art: { type: 'tower'|'unit'|'gem'|'icon', kind, stage, side }, cost (number in a gold coin, top-left),
  //        label (bottom line), title + text (for a text card with no art, e.g. a twist or a perk; text wraps),
  //        textSize 11, counter: { type, kind } (a 'beats' row with a mini picture of what it beats),
  //        dim (true or 0..1), lift 0..1 (raises 10 px and grows), glow 0..1 (gold halo), side (frame colour),
  //        faceDown (card back), flip 0..1 (0 back, 1 face, squashes through 0.5 to animate a flip),
  //        scale 1, alpha 1 }
  function card(ctx, th, x, y, w, h, o) {
    th = thm(th); o = o || NO;
    x = num(x, 0); y = num(y, 0); w = Math.max(12, num(w, 62)); h = Math.max(12, num(h, 84));
    const lift = c01(o.lift), gl = c01(o.glow), dimK = k01(o.dim), sk = sideKey(o.side);
    let back = !!o.faceDown, sx = 1;
    if (typeof o.flip === 'number' && Number.isFinite(o.flip)) {
      const f = c01(o.flip);
      sx = Math.abs(Math.cos(PI * f));
      back = f < 0.5;
    }
    sx = Math.max(0.02, sx);
    const sc = Math.max(0, num(o.scale, 1)) * (1 + 0.06 * lift);
    const R = Math.min(th.r + 1, w / 4, h / 4);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.translate(x + w / 2, y + h / 2 - 10 * lift);
    ctx.scale(sx * sc, sc);
    const L = -w / 2, T = -h / 2;
    if (!th.flat) {
      bp(ctx); rr(ctx, L + 2, T + 4 + 6 * lift, w, h, R);
      ctx.fillStyle = th.c.shade; ctx.fill();
    }
    if (gl > 0) {
      ctx.save();
      bp(ctx); rr(ctx, L - 4, T - 4, w + 8, h + 8, R + 4);
      ctx.strokeStyle = rgba(col(th, 'gold'), gl); ctx.lineWidth = 5;
      ctx.shadowColor = col(th, 'gold'); ctx.shadowBlur = 14 * gl;
      ctx.stroke();
      ctx.restore();
    }
    if (back) {
      bp(ctx); rr(ctx, L, T, w, h, R); paint(ctx, th, sk);
      bp(ctx); rr(ctx, L + 6, T + 6, w - 12, h - 12, Math.max(0, R - 4));
      ctx.strokeStyle = lightOf(th, sk); ctx.lineWidth = 3; ctx.stroke();
      const e = Math.min(w, h) / 62;
      bp(ctx); poly(ctx, [0, -15 * e, 12 * e, 0, 0, 15 * e, -12 * e, 0]); paint(ctx, th, darkOf(th, sk), { lw: 0.8 });
      text(ctx, th, '?', 0, 1, { size: 18 * e, weight: 900, colourKey: 'white', outline: true });
    } else {
      bp(ctx); rr(ctx, L, T, w, h, R); paint(ctx, th, 'panel', { stroke: th.flat ? sk : 'ink' });
      if (!th.flat) {
        bp(ctx); rr(ctx, L + 3.5, T + 3.5, w - 7, h - 7, Math.max(0, R - 2.5));
        ctx.strokeStyle = col(th, sk); ctx.lineWidth = 3; ctx.stroke();
      }
      let cy = T + 6;
      const art = o.art && typeof o.art === 'object' ? o.art : null;
      if (art) {
        const aw = w - 12, ah = Math.max(8, h * 0.56 - 4);
        bp(ctx); rr(ctx, L + 6, cy, aw, ah, Math.max(0, R - 4));
        ctx.fillStyle = col(th, 'cardArt'); ctx.fill();
        ctx.save();
        bp(ctx); rr(ctx, L + 6, cy, aw, ah, Math.max(0, R - 4)); ctx.clip();
        drawArt(ctx, th, art, 0, cy + ah, aw, ah, sk);
        ctx.restore();
        cy += ah + 4;
      } else {
        if (o.title) {
          text(ctx, th, o.title, 0, cy + 9, { size: Math.min(14, w / 6), weight: 900, colourKey: sk, maxW: w - 12, role: 'head' });
          cy += 20;
        }
        if (o.text) {
          const ts = clamp(num(o.textSize, 11), 6, 30);
          ctx.save();
          font(ctx, ts, 700, th);
          const lines = wrap(ctx, o.text, w - 14);
          ctx.restore();
          const lh = ts * 1.25, bottomY = h / 2 - (o.label ? 22 : 8);
          const startY = cy + Math.max(0, (bottomY - cy - lines.length * lh) / 2) + lh / 2;
          for (let i = 0; i < lines.length; i++) text(ctx, th, lines[i], 0, startY + i * lh, { size: ts, weight: 700, colourKey: 'ink', maxW: w - 10 });
        }
      }
      if (o.counter && typeof o.counter === 'object') {
        const ry = cy + 6;
        text(ctx, th, 'beats', 3, ry, { size: 9, weight: 800, colourKey: 'ink', align: 'right' });
        ctx.save();
        ctx.translate(13, ry);
        drawArt(ctx, th, Object.assign({ side: 'foe' }, o.counter), 0, 8, 16, 16, 'foe');
        ctx.restore();
      }
      if (o.label) text(ctx, th, o.label, 0, h / 2 - 11, { size: Math.min(12, w / 5), weight: 900, colourKey: 'ink', maxW: w - 8 });
      if (o.cost != null && o.cost !== '') {
        bp(ctx); circ(ctx, L + 4, T + 4, 10); paint(ctx, th, 'gold', { lw: 0.8 });
        text(ctx, th, String(o.cost), L + 4, T + 4.5, { size: 11, weight: 900, colourKey: th.flat ? 'white' : 'ink' });
      }
    }
    if (dimK > 0) {
      bp(ctx); rr(ctx, L, T, w, h, R);
      ctx.fillStyle = rgba(th.c.dark, 0.5 * dimK); ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ HUD pieces */

  // draw.pill(ctx, th, x, y, text, opts) -> width. A rounded label (gold counter, timer, stage name, score chip).
  // x, y is its CENTRE (or its left / right edge with opts.align 'left' / 'right'). Height = size + 12.
  // opts { size 14, colourKey 'panel' (background; any palette key), textKey (text colour), icon ('coin' 'heart'
  //        'clock' 'star' 'bolt' 'lock' 'sword' 'boot' 'shield'), iconKey (icon colour), minW, align, alpha }
  function pill(ctx, th, x, y, label, o) {
    th = thm(th); o = o || NO;
    const str = label == null ? '' : String(label);
    const size = clamp(num(o.size, 14), 6, 64);
    const key = o.colourKey || 'panel';
    ctx.save();
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.lineJoin = 'round';
    font(ctx, size, 800, th);
    const tw = str ? ctx.measureText(str).width : 0;
    const hgt = Math.round(size + 12), pad = hgt * 0.42, ir = size * 0.6;
    const hasIcon = typeof o.icon === 'string' && o.icon.length > 0;
    const w = Math.max(num(o.minW, 0), tw + pad * 2 + (hasIcon ? ir * 2 + (str ? 5 : 0) : 0));
    x = num(x, 0); y = num(y, 0);
    let cx = x;
    if (o.align === 'left') cx = x + w / 2; else if (o.align === 'right') cx = x - w / 2;
    const L = cx - w / 2, T = y - hgt / 2;
    if (!th.flat) { bp(ctx); rr(ctx, L, T + 3, w, hgt, hgt / 2); ctx.fillStyle = th.c.shade; ctx.fill(); }
    bp(ctx); rr(ctx, L, T, w, hgt, hgt / 2);
    paint(ctx, th, key, { stroke: key === 'panel' ? 'ink' : undefined, lw: 0.85 });
    let tx = cx - (w - pad * 2) / 2;
    if (hasIcon) { icon(ctx, th, o.icon, tx + ir, y, ir, o.iconKey); tx += ir * 2 + 5; }
    if (str) {
      const plain = key === 'panel' || key === 'white';
      text(ctx, th, str, tx + tw / 2, y + 0.5, {
        size, weight: 800, colourKey: o.textKey || (plain ? 'ink' : 'white'), outline: !o.textKey && !plain,
      });
    }
    ctx.restore();
    return w;
  }

  // draw.bar(ctx, th, x, y, w, h, frac, colourKey, opts): a meter; x, y is the TOP-LEFT corner.
  // frac 0..1 fills from the left in colourKey (default 'hp').
  // opts { notches: [0.33, 0.66] (marks at those fractions), flash 0..1 (white overlay) }
  function bar(ctx, th, x, y, w, h, frac, key, o) {
    th = thm(th); o = o || NO;
    x = num(x, 0); y = num(y, 0); w = Math.max(0, num(w, 0)); h = Math.max(2, num(h, 8));
    const f = c01(frac), c = col(th, key || 'hp'), R = h / 2, ins = Math.min(2, h * 0.2);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (!th.flat) { bp(ctx); rr(ctx, x, y + 2, w, h, R); ctx.fillStyle = th.c.shade; ctx.fill(); }
    bp(ctx); rr(ctx, x, y, w, h, R); ctx.fillStyle = th.c.track; ctx.fill();
    if (f > 0 && w > 2 * ins) {
      const fw = (w - 2 * ins) * f;
      ctx.save();
      if (th.flat && th.glow) { ctx.shadowColor = c; ctx.shadowBlur = th.glow * 0.7; }
      bp(ctx); rr(ctx, x + ins, y + ins, fw, h - 2 * ins, R - ins); ctx.fillStyle = c; ctx.fill();
      ctx.restore();
      if (th.hilite && h >= 8 && fw > 6) {
        bp(ctx); rr(ctx, x + ins + 2, y + ins + 1, fw - 4, (h - 2 * ins) * 0.35, (h - 2 * ins) * 0.17);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      }
    }
    if (Array.isArray(o.notches)) {
      bp(ctx);
      for (const n of o.notches) {
        if (!Number.isFinite(n) || n <= 0 || n >= 1) continue;
        mv(ctx, x + w * n, y + 1.5); ln(ctx, x + w * n, y + h - 1.5);
      }
      ctx.strokeStyle = th.flat ? 'rgba(255,255,255,0.7)' : th.c.ink; ctx.lineWidth = th.flat ? 1.5 : 2.5; ctx.stroke();
    }
    const fl = c01(o.flash);
    if (fl > 0) { bp(ctx); rr(ctx, x, y, w, h, R); ctx.fillStyle = 'rgba(255,255,255,' + Math.round(fl * 70) / 100 + ')'; ctx.fill(); }
    bp(ctx); rr(ctx, x, y, w, h, R);
    ctx.lineWidth = th.flat ? 1.5 : th.lw * 0.8;
    ctx.strokeStyle = th.flat ? rgba(c, 0.75) : th.c.ink;
    ctx.stroke();
    ctx.restore();
  }

  // draw.banner(ctx, th, text, sub, k, opts): a big announcement ribbon centred across the screen.
  // k is the banner's own life 0..1: it slams in over the first 15%, holds, fades and rises over the last 15%;
  // nothing is drawn at k <= 0 or k >= 1. Example: banner(ctx, th, 'STAGE 2: IRON', null, TWC.seg(t, 9, 11.5)).
  // opts { colourKey 'gold' (ribbon colour; 'you' / 'foe' for a side), y 270 (centre), scale 1, size 34 }
  function banner(ctx, th, str, sub, k, o) {
    th = thm(th); o = o || NO;
    k = num(k, -1);
    if (k <= 0 || k >= 1) return;
    const key = o.colourKey || 'gold';
    const size = clamp(num(o.size, 34), 10, 80);
    const cy = num(o.y, H * 0.42);
    let s = 1, a = 1, dy = 0;
    if (k < 0.15) { const t = k / 0.15; s = 0.4 + 0.6 * TWC.ease.outBack(t); a = c01(t * 2); }
    else if (k > 0.85) { const t = (k - 0.85) / 0.15; s = 1 + 0.08 * t; a = 1 - t; dy = -14 * t; }
    const label = str == null ? '' : String(str);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalAlpha *= a;
    ctx.translate(W / 2, cy + dy);
    const sc = s * Math.max(0, num(o.scale, 1));
    ctx.scale(sc, sc);
    font(ctx, size, 900, th, 'head');
    let tw = ctx.measureText(label).width;
    const maxText = W - 90;
    const fs = tw > maxText ? (size * maxText) / tw : size;
    if (fs !== size) tw = maxText;
    const bw = Math.max(150, tw + 56), bh = fs + 22;
    const dk = darkOf(th, key);
    bp(ctx);
    poly(ctx, [-bw / 2 + 8, -bh / 2 + 9, -bw / 2 - 22, -bh / 2 + 9, -bw / 2 - 11, 9, -bw / 2 - 22, bh / 2 + 9, -bw / 2 + 8, bh / 2 + 9]);
    poly(ctx, [bw / 2 - 8, -bh / 2 + 9, bw / 2 + 22, -bh / 2 + 9, bw / 2 + 11, 9, bw / 2 + 22, bh / 2 + 9, bw / 2 - 8, bh / 2 + 9]);
    paint(ctx, th, dk);
    if (!th.flat) { bp(ctx); rr(ctx, -bw / 2, -bh / 2 + 5, bw, bh, 10); ctx.fillStyle = th.c.shade; ctx.fill(); }
    bp(ctx); rr(ctx, -bw / 2, -bh / 2, bw, bh, 10); paint(ctx, th, key);
    if (th.hilite) {
      bp(ctx); rr(ctx, -bw / 2 + 8, -bh / 2 + 5, bw - 16, bh * 0.22, bh * 0.11);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    }
    text(ctx, th, label, 0, 1, { size: fs, weight: 900, colourKey: 'white', outline: true, role: 'head' });
    if (sub != null && sub !== '') pill(ctx, th, 0, bh / 2 + 22, String(sub), { size: 14 });
    ctx.restore();
  }

  // draw.button(ctx, th, x, y, w, h, label, opts): a chunky game button; x, y is the TOP-LEFT corner.
  // toy: a raised face over a darker lip (the face sinks when pressed). glow: a lit outline.
  // opts { colourKey 'you', pulse 0..1 (ring and slight grow; drive it with a sine for a 'tap me' pulse),
  //        pressed (true or 0..1), dim (true or 0..1), locked (padlock, dimmed), icon (icon name left of the label),
  //        art: { type: 'unit'|'tower'|'gem'|'icon', kind, stage } (picture above the label, for unit buttons),
  //        cost (number in a gold coin badge at the top-right), size (label font size) }
  function button(ctx, th, x, y, w, h, label, o) {
    th = thm(th); o = o || NO;
    x = num(x, 0); y = num(y, 0); w = Math.max(12, num(w, 100)); h = Math.max(12, num(h, 44));
    const key = o.colourKey || 'you';
    const pulse = c01(o.pulse), pr = k01(o.pressed), dimK = Math.max(k01(o.dim), o.locked ? 0.55 : 0);
    const R = Math.min(th.r + 2, h / 2.5);
    const lip = th.flat ? 0 : 5, pp = lip * pr;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(1 + 0.05 * pulse, 1 + 0.05 * pulse);
    if (pulse > 0) {
      ctx.save();
      bp(ctx); rr(ctx, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, R + 5);
      ctx.strokeStyle = rgba(col(th, th.flat ? key : 'gold'), pulse); ctx.lineWidth = 4;
      ctx.shadowColor = col(th, th.flat ? key : 'gold'); ctx.shadowBlur = 12 * pulse * (th.flat ? 1 : num(th.aura, 1));
      ctx.stroke();
      ctx.restore();
    }
    if (!th.flat) {
      bp(ctx); rr(ctx, -w / 2 + 2, -h / 2 + lip + 3, w, h - lip, R); ctx.fillStyle = th.c.shade; ctx.fill();
      bp(ctx); rr(ctx, -w / 2, -h / 2 + lip, w, h - lip, R); paint(ctx, th, darkOf(th, key));
      bp(ctx); rr(ctx, -w / 2, -h / 2 + pp, w, h - lip, R); paint(ctx, th, key);
      if (th.hilite) {
        bp(ctx); rr(ctx, -w / 2 + 6, -h / 2 + pp + 4, w - 12, (h - lip) * 0.22, (h - lip) * 0.11);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      }
    } else {
      bp(ctx); rr(ctx, -w / 2, -h / 2, w, h, R);
      paint(ctx, th, key, { solid: pr > 0.5 });
    }
    const cy = -lip / 2 + pp;
    const fs = clamp(num(o.size, Math.min(16, h * 0.4)), 6, 40);
    const str = label == null ? '' : String(label);
    const art = o.art && typeof o.art === 'object' ? o.art : null;
    if (art) {
      const ah = (h - lip) * (str ? 0.62 : 0.85);
      const top = -h / 2 + pp + 3;
      drawArt(ctx, th, Object.assign({ side: 'you' }, art), 0, top + ah, w - 8, ah, 'you');
      if (str) text(ctx, th, str, 0, top + ah + (h - lip - ah - 3) / 2, { size: Math.min(fs, 11), weight: 900, colourKey: 'white', outline: true, maxW: w - 6, role: 'head' });
    } else if (o.icon) {
      const ir = fs * 0.62;
      font(ctx, fs, 900, th, 'head');
      const tw = str ? ctx.measureText(str).width : 0;
      const total = ir * 2 + (str ? 6 + tw : 0);
      icon(ctx, th, o.icon, -total / 2 + ir, cy, ir);
      if (str) text(ctx, th, str, -total / 2 + ir * 2 + 6 + tw / 2, cy + 0.5, { size: fs, weight: 900, colourKey: 'white', outline: true, role: 'head' });
    } else if (str) {
      text(ctx, th, str, 0, cy + 0.5, { size: fs, weight: 900, colourKey: 'white', outline: true, maxW: w - 10, role: 'head' });
    }
    if (dimK > 0) {
      bp(ctx); rr(ctx, -w / 2, -h / 2 + pp, w, h - lip, R);
      ctx.fillStyle = rgba(th.c.dark, 0.5 * dimK); ctx.fill();
    }
    if (o.locked) icon(ctx, th, 'lock', 0, cy, Math.min(12, h * 0.28));
    if (o.cost != null && o.cost !== '') {
      bp(ctx); circ(ctx, w / 2 - 3, -h / 2 + pp + 2, 9.5); paint(ctx, th, 'gold', { lw: 0.8 });
      text(ctx, th, String(o.cost), w / 2 - 3, -h / 2 + pp + 2.5, { size: 10.5, weight: 900, colourKey: th.flat ? 'white' : 'ink' });
    }
    ctx.restore();
  }

  // draw.hand(ctx, th, x, y, pressed, opts): the ghost pointing hand. x, y is the FINGERTIP; the hand
  // extends down and to the right of it (about 30 x 52). pressed (true or 0..1) shrinks it a touch and
  // shows a tap ripple around the fingertip. opts { alpha 0.95, scale 1 }
  function hand(ctx, th, x, y, pressed, o) {
    th = thm(th); o = o || NO;
    const p = k01(pressed), sc = Math.max(0, num(o.scale, 1));
    x = num(x, 0); y = num(y, 0);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(x, y);
    if (p > 0) {
      ctx.save();
      bp(ctx); circ(ctx, 0, 0, 9 + 9 * p);
      ctx.fillStyle = 'rgba(255,255,255,' + Math.round(p * 30) / 100 + ')'; ctx.fill();
      ctx.strokeStyle = th.flat ? rgba(col(th, 'you'), 0.9) : 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 3;
      if (th.flat) { ctx.shadowColor = col(th, 'you'); ctx.shadowBlur = 10; }
      ctx.stroke();
      if (!th.flat) { bp(ctx); circ(ctx, 0, 0, 11 + 9 * p); ctx.strokeStyle = rgba(th.c.ink, 0.35); ctx.lineWidth = 2; ctx.stroke(); }
      ctx.restore();
    }
    ctx.globalAlpha *= c01(num(o.alpha, 0.95));
    ctx.rotate(-0.42);
    const k = sc * (1 - 0.08 * p);
    ctx.scale(k, k);
    const fill = th.flat ? 'ink' : 'white';
    bp(ctx); ell(ctx, -8, 31, 5, 9, -0.5); paint(ctx, th, fill);
    bp(ctx); rr(ctx, -7, 18, 27, 26, 9); paint(ctx, th, fill);
    bp(ctx); circ(ctx, 9.5, 21, 5); circ(ctx, 15, 23.5, 5); circ(ctx, 18.5, 29, 4.5); paint(ctx, th, fill);
    bp(ctx); rr(ctx, -5.5, -1, 11, 29, 5.5); paint(ctx, th, fill);
    hilite(ctx, th, -2, 4, 1.6, 3);
    bp(ctx); rr(ctx, -6, 42, 26, 9, 3); paint(ctx, th, 'you', { lw: 0.8 });
    ctx.restore();
  }

  /* ------------------------------------------------------------------ effects */

  const FXK = {
    spark: { n: 10, key: 'spark' }, smoke: { n: 6, key: 'smoke' }, splash: { n: 12, key: 'dirt' },
    star: { n: 8, key: 'gold' }, coin: { n: 6, key: 'gold' }, ice: { n: 8, key: 'frost' },
    zap: { n: 6, key: 'spark' }, debris: { n: 12, key: 'stone' },
  };
  const MAX_PARTS = 600;
  // fx.draw under a calm skin (see fx.draw): floating texts at 0.8 of their size, full alpha to 0.85 of their life; debris chips fade
  // out as their life left goes from 0.5 to 0.2; spark streaks half as thick (0.4 of their size against 0.8)
  const FX_CALM = Object.freeze({ textScale: 0.8, textHold: 0.85, debrisFull: 0.5, debrisGone: 0.2, sparkWidth: 0.4 });
  function rnd(fx) { return fx && typeof fx.rnd === 'function' ? fx.rnd() : 0.5; }
  function isFx(fx) { return !!(fx && Array.isArray(fx.parts)); }

  TWC.fx = {
    // fx.create(seed) -> fx: one effects layer per demo state. Deterministic (its own rng from seed).
    create(seed) {
      return {
        parts: [], texts: [], rings: [], flies: [], arrived: {},
        shake: 0, shakeX: 0, shakeY: 0, t: 0, rnd: TWC.rng(num(seed, 7) + 101),
      };
    },
    // fx.burst(fx, x, y, kind, n, colourKey): particles from x, y.
    // kinds: 'spark' (hit streaks), 'smoke' (rising puffs), 'splash' (dirt thrown up), 'star', 'coin' (pop up and fall),
    //        'ice' (shards), 'zap' (tiny lightning), 'debris' (stone chunks). n defaults per kind (max 80).
    burst(fx, x, y, kind, n, key) {
      if (!isFx(fx)) return;
      if (!Object.prototype.hasOwnProperty.call(FXK, kind)) kind = 'spark';
      const def = FXK[kind];
      const count = Math.round(clamp(num(n, def.n), 0, 80));
      x = num(x, 0); y = num(y, 0);
      for (let i = 0; i < count; i++) {
        const a = rnd(fx) * TAU, r1 = rnd(fx), r2 = rnd(fx), ca = Math.cos(a), sa = Math.sin(a);
        const p = { kind, x, y, vx: 0, vy: 0, g: 0, drag: 0, life: 0.5, max: 0.5, size: 4, rot: rnd(fx) * TAU, vr: (rnd(fx) - 0.5) * 10, key: key || def.key };
        let sp;
        switch (kind) {
          case 'spark': sp = 90 + r1 * 150; p.vx = ca * sp; p.vy = sa * sp; p.max = 0.25 + r2 * 0.2; p.size = 3 + r2; p.drag = 3; break;
          case 'smoke': sp = 10 + r1 * 30; p.vx = ca * sp; p.vy = sa * sp - 25; p.max = 0.6 + r2 * 0.4; p.size = 5 + r1 * 3; p.drag = 1.5; break;
          case 'splash': sp = 60 + r1 * 90; p.vx = ca * sp; p.vy = sa * sp * 0.6 - 70; p.g = 320; p.max = 0.45 + r2 * 0.15; p.size = 3.5 + r2 * 2.5; break;
          case 'star': sp = 50 + r1 * 80; p.vx = ca * sp; p.vy = sa * sp - 20; p.max = 0.6 + r2 * 0.2; p.size = 5 + r2 * 2.5; p.drag = 2; break;
          case 'coin': p.vx = (r1 - 0.5) * 130; p.vy = -150 - r2 * 90; p.g = 520; p.max = 0.8 + r2 * 0.2; p.size = 5.5; p.vr = 8 + r1 * 6; break;
          case 'ice': sp = 60 + r1 * 90; p.vx = ca * sp; p.vy = sa * sp; p.max = 0.45 + r2 * 0.2; p.size = 3.5 + r2 * 2.5; p.drag = 2.5; break;
          case 'zap': sp = 40 + r1 * 80; p.vx = ca * sp; p.vy = sa * sp; p.max = 0.18 + r2 * 0.12; p.size = 6 + r2 * 5; break;
          default: sp = 70 + r1 * 140; p.vx = ca * sp; p.vy = sa * sp * 0.6 - 120; p.g = 520; p.max = 0.8 + r2 * 0.4; p.size = 3.5 + r2 * 4.5;
        }
        p.life = p.max;
        fx.parts.push(p);
      }
      if (fx.parts.length > MAX_PARTS) fx.parts.splice(0, fx.parts.length - MAX_PARTS);
    },
    // fx.text(fx, x, y, str, colourKey, opts): outlined text that pops, rises about 30 px and fades over ~1 s.
    // x, y is where it starts (centre). colourKey default 'white'. opts { size 16, life 1 }
    text(fx, x, y, str, key, o) {
      if (!isFx(fx)) return;
      o = o || NO;
      const life = clamp(num(o.life, 1), 0.2, 5);
      fx.texts.push({ x: num(x, 0), y: num(y, 0), str: str == null ? '' : String(str), key: key || 'white', size: clamp(num(o.size, 16), 6, 60), life, max: life });
      if (fx.texts.length > 60) fx.texts.shift();
    },
    // fx.ring(fx, x, y, r, colourKey): a ring centred on x, y that expands to radius r and fades (~0.45 s).
    ring(fx, x, y, r, key) {
      if (!isFx(fx)) return;
      fx.rings.push({ x: num(x, 0), y: num(y, 0), r: Math.max(1, num(r, 30)), key: key || 'white', life: 0.45, max: 0.45 });
      if (fx.rings.length > 40) fx.rings.shift();
    },
    // fx.shake(fx, amount): screen shake of up to 'amount' px that decays in ~0.3 s.
    // Apply it yourself: ctx.translate(fx.shakeX, fx.shakeY) before drawing the world.
    shake(fx, amount) {
      if (!isFx(fx)) return;
      fx.shake = Math.max(num(fx.shake, 0), clamp(num(amount, 0), 0, 30));
    },
    // fx.fly(fx, x, y, tx, ty, kind, opts): an item that flies on an arc from x, y to tx, ty, then pops.
    // kind 'coin' or 'star' (or any gem kind with opts.gem). On arrival fx.arrived[tag] counts up by one,
    // so a demo can bump its counter when the coin lands. opts { dur 0.6, delay 0, height 40, size 7, gem false,
    // tag (default kind), pop true (small star burst on arrival) }
    fly(fx, x, y, tx, ty, kind, o) {
      if (!isFx(fx)) return;
      o = o || NO;
      fx.flies.push({
        x0: num(x, 0), y0: num(y, 0), x1: num(tx, 0), y1: num(ty, 0), kind: typeof kind === 'string' ? kind : 'coin',
        gem: !!o.gem, t: -Math.max(0, num(o.delay, 0)), dur: Math.max(0.05, num(o.dur, 0.6)), h: num(o.height, 40),
        size: clamp(num(o.size, 7), 2, 40), tag: typeof o.tag === 'string' ? o.tag : (typeof kind === 'string' ? kind : 'coin'), pop: o.pop !== false,
      });
      if (fx.flies.length > 80) fx.flies.shift();
    },
    // fx.step(fx, dt): advance every effect (call once per simulation step).
    step(fx, dt) {
      if (!isFx(fx)) return;
      dt = clamp(num(dt, 0), 0, 0.1);
      fx.t = num(fx.t, 0) + dt;
      let j = 0;
      for (let i = 0; i < fx.parts.length; i++) {
        const p = fx.parts[i];
        p.life -= dt;
        if (p.life <= 0) continue;
        p.vy += p.g * dt;
        if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        fx.parts[j++] = p;
      }
      fx.parts.length = j;
      j = 0;
      for (let i = 0; i < fx.texts.length; i++) { const t = fx.texts[i]; t.life -= dt; if (t.life > 0) fx.texts[j++] = t; }
      fx.texts.length = j;
      j = 0;
      for (let i = 0; i < fx.rings.length; i++) { const r = fx.rings[i]; r.life -= dt; if (r.life > 0) fx.rings[j++] = r; }
      fx.rings.length = j;
      j = 0;
      const arrivals = [];
      for (let i = 0; i < fx.flies.length; i++) {
        const f = fx.flies[i];
        f.t += dt;
        if (f.t >= f.dur) { arrivals.push(f); continue; }
        fx.flies[j++] = f;
      }
      fx.flies.length = j;
      for (const f of arrivals) {
        if (!fx.arrived || typeof fx.arrived !== 'object') fx.arrived = {};
        fx.arrived[f.tag] = (fx.arrived[f.tag] || 0) + 1;
        if (f.pop) TWC.fx.burst(fx, f.x1, f.y1, 'star', 3);
      }
      if (num(fx.shake, 0) > 0.05) {
        fx.shakeX = (rnd(fx) * 2 - 1) * fx.shake;
        fx.shakeY = (rnd(fx) * 2 - 1) * fx.shake;
        fx.shake *= Math.exp(-dt * 9);
      } else {
        fx.shake = 0; fx.shakeX = 0; fx.shakeY = 0;
      }
    },
    // fx.draw(ctx, fx, th): draw rings, particles, flying items, then floating texts (on top).
    // In glow, rings and particles are additive ('lighter'). Does not apply the shake itself.
    // A theme whose skin has calm (th.skin.calm === true; sheet 8's base UI plan, the calm battle: only slots-packs.js' hidden
    // Tower style) changes how three things are drawn, nothing else (what is made, where and for how long is unchanged; FX_CALM):
    // a floating text is drawn at textScale of its size and at full alpha until textHold of its life, then fades to the end
    // (else from 0.7); a 'debris' chip fades out between debrisFull and debrisGone of its life left (else it is drawn at a x 1.6
    // to the end), so no faint chips linger on the field; a 'spark' streak is sparkWidth of its size thick (else 0.8). Without calm every call
    // is as before.
    // opts (optional) { place(q) }: q is a floating text's own record (read it, do not change it: q.x, q.y are where it starts);
    // place returns { x, y } to draw it from there instead (it rises and fades the same), or null to leave it. With no opts, or no
    // place, every call is as before.
    draw(ctx, fx, th, o) {
      th = thm(th);
      if (!isFx(fx)) return;
      const calm = !!(th.skin && th.skin.calm === true), place = o && typeof o.place === 'function' ? o.place : null;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (th.additive) ctx.globalCompositeOperation = 'lighter';
      for (const r of fx.rings) {
        const k = 1 - c01(r.life / r.max), rad = r.r * (0.25 + 0.75 * TWC.ease.outCubic(k));
        ctx.globalAlpha = 1 - k;
        if (!th.flat) {
          bp(ctx); circ(ctx, r.x, r.y, rad);
          ctx.strokeStyle = rgba(th.c.ink, 0.3); ctx.lineWidth = 4 + 5 * (1 - k); ctx.stroke();
        }
        bp(ctx); circ(ctx, r.x, r.y, rad);
        ctx.strokeStyle = col(th, r.key); ctx.lineWidth = 2 + 5 * (1 - k); ctx.stroke();
      }
      for (const p of fx.parts) {
        const a = c01(p.life / p.max), c = col(th, p.key);
        const al = p.kind === 'smoke' ? a * 0.6 : Math.min(1, a * 1.6);
        ctx.globalAlpha = calm && p.kind === 'debris' ? Math.min(al, c01((a - FX_CALM.debrisGone) / (FX_CALM.debrisFull - FX_CALM.debrisGone))) : al;
        bp(ctx);
        switch (p.kind) {
          case 'spark':
            mv(ctx, p.x, p.y); ln(ctx, p.x - p.vx * 0.04, p.y - p.vy * 0.04);
            ctx.strokeStyle = c; ctx.lineWidth = calm ? p.size * FX_CALM.sparkWidth : p.size * 0.8; ctx.stroke();
            break;
          case 'zap': {
            const ca = Math.cos(p.rot), sa = Math.sin(p.rot), s = p.size;
            mv(ctx, p.x - ca * s, p.y - sa * s);
            ln(ctx, p.x - ca * s * 0.3 - sa * 3, p.y - sa * s * 0.3 + ca * 3);
            ln(ctx, p.x + ca * s * 0.3 + sa * 3, p.y + sa * s * 0.3 - ca * 3);
            ln(ctx, p.x + ca * s, p.y + sa * s);
            ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.stroke();
            break;
          }
          case 'smoke':
            circ(ctx, p.x, p.y, p.size * (1 + (1 - a) * 1.3));
            ctx.fillStyle = c; ctx.fill();
            break;
          case 'splash':
            circ(ctx, p.x, p.y, p.size * (0.4 + 0.6 * a));
            ctx.fillStyle = c; ctx.fill();
            break;
          case 'star':
            starPath(ctx, p.x, p.y, p.size, p.size * 0.45, 5, p.rot);
            ctx.fillStyle = c; ctx.fill();
            if (!th.flat) { ctx.strokeStyle = th.c.ink; ctx.lineWidth = 1.2; ctx.stroke(); }
            break;
          case 'coin':
            ell(ctx, p.x, p.y, Math.max(0.8, p.size * Math.abs(Math.cos(p.rot))), p.size, 0);
            ctx.fillStyle = c; ctx.fill();
            if (!th.flat) { ctx.strokeStyle = th.c.ink; ctx.lineWidth = 1.5; ctx.stroke(); }
            break;
          case 'ice': {
            const ca = Math.cos(p.rot), sa = Math.sin(p.rot), s = p.size;
            poly(ctx, [p.x + ca * s, p.y + sa * s, p.x - sa * s * 0.45, p.y + ca * s * 0.45, p.x - ca * s, p.y - sa * s, p.x + sa * s * 0.45, p.y - ca * s * 0.45]);
            ctx.fillStyle = c; ctx.fill();
            break;
          }
          default: {
            const ca = Math.cos(p.rot), sa = Math.sin(p.rot), s = p.size * 0.6;
            poly(ctx, [p.x + (ca - sa) * s, p.y + (sa + ca) * s, p.x + (-ca - sa) * s, p.y + (-sa + ca) * s,
              p.x + (-ca + sa) * s, p.y + (-sa - ca) * s, p.x + (ca + sa) * s, p.y + (sa - ca) * s]);
            ctx.fillStyle = c; ctx.fill();
            if (!th.flat) { ctx.strokeStyle = th.c.ink; ctx.lineWidth = 1.2; ctx.stroke(); }
          }
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      for (const f of fx.flies) {
        if (f.t < 0) continue;
        const p = TWC.lob(f.x0, f.y0, f.x1, f.y1, TWC.ease.inOutSine(f.t / f.dur), f.h);
        if (f.gem) gem(ctx, th, f.kind, p.x, p.y - p.z, f.size * 2.6);
        else if (f.kind === 'star') icon(ctx, th, 'star', p.x, p.y - p.z, f.size);
        else if (f.kind === 'coin') icon(ctx, th, 'coin', p.x, p.y - p.z, f.size);
        else { bp(ctx); circ(ctx, p.x, p.y - p.z, f.size * 0.7); paint(ctx, th, f.kind, { lw: 0.7 }); }
      }
      for (const t of fx.texts) {
        const k = 1 - c01(t.life / t.max);
        const at = place ? place(t) : null, x0 = at && Number.isFinite(at.x) ? at.x : t.x, y0 = at && Number.isFinite(at.y) ? at.y : t.y;
        const yy = y0 - 30 * TWC.ease.outCubic(k);
        const sc = k < 0.15 ? 0.6 + 0.4 * TWC.ease.outBack(k / 0.15) : 1;
        const hold = FX_CALM.textHold, al = calm ? (k > hold ? 1 - (k - hold) / (1 - hold) : 1) : (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
        ctx.save();
        ctx.translate(x0, yy); ctx.scale(sc, sc);
        text(ctx, th, t.str, 0, 0, { size: calm ? t.size * FX_CALM.textScale : t.size, weight: 900, colourKey: t.key, outline: true, alpha: al });
        ctx.restore();
      }
      ctx.restore();
    },
  };

  /* ------------------------------------------------------------------ lane furniture (sheet 2) */

  // draw.frontLine(ctx, th, y, opts): the front line across the lane at y: a tinted band with dashed edges,
  // a small pennant on a pole at the right end and an arrow at the left end showing which way it moves.
  // opts { x0 114, x1 246 (lane edges), dir -1 (moving up, toward the enemy gate) | 1 (moving down) | 0,
  //        side (pennant colour: 'you' / 'foe'; default 'you' when dir < 0, 'foe' when dir > 0, else gold),
  //        t (seconds; default the TWC.setLook time) for the dash march and the flag wave, alpha 1 }
  function frontLine(ctx, th, y, o) {
    th = thm(th); o = o || NO;
    y = num(y, H / 2);
    const x0 = num(o.x0, 114), x1 = Math.max(x0 + 4, num(o.x1, 246));
    const dir = num(o.dir, 0) < 0 ? -1 : num(o.dir, 0) > 0 ? 1 : 0;
    const key = o.side ? sideKey(o.side) : dir < 0 ? 'you' : dir > 0 ? 'foe' : 'gold';
    const t = num(o.t, LK.t), c = col(th, key);
    ctx.save();
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = rgba(c, th.flat ? 0.22 : 0.2);
    bp(ctx); nr(); rr(ctx, x0, y - 5, x1 - x0, 10, 0); ctx.fill();
    if (th.flat && th.glow) { ctx.shadowColor = c; ctx.shadowBlur = th.glow * 0.6; }
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -(t * 14) % 13;
    ctx.strokeStyle = th.flat ? rgba(c, 0.9) : rgba(th.c.ink, 0.75);
    ctx.lineWidth = th.flat ? 1.5 : th.pencil ? 1.4 : 2;
    bp(ctx); seg(ctx, x0, y - 5, x1, y - 5); seg(ctx, x0, y + 5, x1, y + 5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = c; ctx.lineWidth = th.flat ? 2 : 2.5;
    bp(ctx); seg(ctx, x0 + 2, y, x1 - 2, y); ctx.stroke();
    ctx.shadowBlur = 0;
    // pennant
    const px = x1 + 8, wave = Math.sin(t * 5) * 2;
    bp(ctx); seg(ctx, px, y + 6, px, y - 22); chunk(ctx, th, 'woodDark', 2);
    bp(ctx); poly(ctx, [px, y - 22, px + 13, y - 18 + wave, px, y - 13]); paint(ctx, th, key, { lw: 0.8 });
    // arrow
    if (dir !== 0) {
      const ax = x0 - 10, bob = Math.sin(t * 6) * 2 * dir, ay = y + bob;
      bp(ctx);
      poly(ctx, [ax, ay + dir * 9, ax - 7, ay - dir * 1, ax - 2.5, ay - dir * 1, ax - 2.5, ay - dir * 8, ax + 2.5, ay - dir * 8, ax + 2.5, ay - dir * 1, ax + 7, ay - dir * 1]);
      paint(ctx, th, key, { lw: 0.8 });
    }
    ctx.restore();
  }

  // draw.zone(ctx, th, y0, y1, kind, opts): a faint tinted band across the lane between y0 and y1 with
  // diagonal stripes and a small label. kinds: 'neutral' (the band round the centre where nobody burns)
  // and 'siege' (where a siege can shell the gate). Unknown kinds draw 'neutral'.
  // opts { x0 114, x1 246, side ('you' / 'foe': tint of a siege zone, default 'you'), label (default
  //        'neutral' / 'siege range'; '' for none), alpha 1 }
  function zone(ctx, th, y0, y1, kind, o) {
    th = thm(th); o = o || NO;
    let a = num(y0, 0), b = num(y1, 0);
    if (b < a) { const s = a; a = b; b = s; }
    if (b - a < 1) return;
    const x0 = num(o.x0, 114), x1 = Math.max(x0 + 4, num(o.x1, 246));
    const siege = kind === 'siege';
    const key = siege ? sideKey(o.side) : 'gold', c = col(th, key);
    ctx.save();
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.beginPath(); ctx.rect(x0, a, x1 - x0, b - a); ctx.clip();
    ctx.fillStyle = rgba(c, th.flat ? 0.1 : 0.12);
    ctx.fillRect(x0, a, x1 - x0, b - a);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(th.flat ? c : th.c.ink, th.flat ? 0.25 : 0.18); ctx.lineWidth = th.pencil ? 1 : 1.5;
    bp(ctx);
    const span = b - a;
    for (let sx = x0 - span; sx < x1; sx += siege ? 9 : 13) seg(ctx, sx, b, sx + span, a);
    ctx.stroke();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = rgba(th.flat ? c : th.c.ink, 0.45); ctx.lineWidth = 1.2;
    bp(ctx); seg(ctx, x0, a + 0.5, x1, a + 0.5); seg(ctx, x0, b - 0.5, x1, b - 0.5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    const label = typeof o.label === 'string' ? o.label : siege ? 'siege range' : 'neutral';
    if (label) text(ctx, th, label, x1 - 4, a + Math.min(8, (b - a) / 2), { size: 9, weight: 800, align: 'right', colourKey: th.flat ? key : 'ink', alpha: 0.75, glow: false });
  }

  // draw.pushTag(ctx, th, x, y, a, b, opts): the "4 vs 2" tag beside the front line, centred on x, y.
  // a is your push (bottom side), b theirs. An arrow beside it shows where the line is going: up (toward
  // their gate) when a > b in your colour, down when b > a in theirs, none when equal.
  // opts { size 12, alpha 1 }. Returns the width drawn.
  function pushTag(ctx, th, x, y, a, b, o) {
    th = thm(th); o = o || NO;
    const A = Math.max(0, Math.round(num(a, 0) * 10) / 10), B = Math.max(0, Math.round(num(b, 0) * 10) / 10);
    const size = clamp(num(o.size, 12), 6, 30);
    ctx.save();
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    const w = pill(ctx, th, num(x, 0), num(y, 0), A + ' vs ' + B, { size });
    if (A !== B) {
      const up = A > B, key = up ? 'you' : 'foe', ax = num(x, 0) + w / 2 + 9, ay = num(y, 0), d = up ? -1 : 1, s = size * 0.55;
      bp(ctx);
      poly(ctx, [ax, ay + d * s * 1.1, ax - s, ay - d * s * 0.1, ax - s * 0.38, ay - d * s * 0.1, ax - s * 0.38, ay - d * s, ax + s * 0.38, ay - d * s, ax + s * 0.38, ay - d * s * 0.1, ax + s, ay - d * s * 0.1]);
      paint(ctx, th, key, { lw: 0.7 });
    }
    ctx.restore();
    return w;
  }

  // draw.meter(ctx, th, x, y, w, h, frac, stage, opts): the momentum meter. x, y is the TOP-LEFT corner.
  // A stage chip on the left (Timber / Iron / Crystal in that stage's material) and a bar filling with frac.
  // opts { side 'you' (chip rim), next (true: shows "Next: <stage + 1>" in the bar; default true below
  //        Crystal), banked (true at Crystal with a full meter: the bar glows and reads "Shockwave ready"),
  //        flash 0..1 (white overlay, e.g. a runner notch landing), notch (0..1: a marker at that fraction,
  //        e.g. where a runner touch lands), label (replaces the bar text), t (seconds, for the banked pulse) }
  function meter(ctx, th, x, y, w, h, frac, stage, o) {
    th = thm(th); o = o || NO;
    x = num(x, 0); y = num(y, 0); w = Math.max(40, num(w, 160)); h = clamp(num(h, 16), 8, 60);
    const st = stageOf(stage), f = c01(frac), t = num(o.t, LK.t);
    const banked = !!o.banked;
    const names = TWC.STAGES, mat = stageMat(st);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // stage chip
    const chipW = Math.min(64, w * 0.38), chipH = h + 6;
    bp(ctx); rr(ctx, x, y - 3, chipW, chipH, Math.min(th.r, chipH / 2));
    paint(ctx, th, mat, { lw: 0.85, stroke: th.flat ? sideKey(o.side) : undefined });
    text(ctx, th, names[st], x + chipW / 2, y + h / 2 + 0.5, { size: Math.min(13, h * 0.8), weight: 900, colourKey: st === 1 ? 'white' : 'ink', outline: st === 1, maxW: chipW - 8, role: 'head' });
    // bar
    const bx = x + chipW + 5, bw = Math.max(10, w - chipW - 5);
    const pulse = banked ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
    if (banked) {
      ctx.save();
      bp(ctx); nr(); rr(ctx, bx - 3, y - 3, bw + 6, h + 6, (h + 6) / 2);
      ctx.strokeStyle = rgba(col(th, 'gold'), 0.5 + 0.5 * pulse); ctx.lineWidth = 3;
      if (th.flat || num(th.aura, 1) > 0) { ctx.shadowColor = col(th, 'gold'); ctx.shadowBlur = 10 * pulse * (th.flat ? 1 : num(th.aura, 1)); }
      ctx.stroke();
      ctx.restore();
    }
    bar(ctx, th, bx, y, bw, h, banked ? 1 : f, 'gold', {
      flash: Math.max(c01(o.flash), banked ? pulse * 0.25 : 0),
      notches: Number.isFinite(o.notch) && o.notch > 0 && o.notch < 1 ? [o.notch] : undefined,
    });
    const label = typeof o.label === 'string' ? o.label
      : banked ? 'Shockwave ready'
      : (o.next !== false && st < 3) ? 'Next: ' + names[st + 1] : '';
    if (label && h >= 11) text(ctx, th, label, bx + bw / 2, y + h / 2 + 0.5, { size: Math.min(12, h * 0.72), weight: 900, colourKey: 'white', outline: true, maxW: bw - 10 });
    ctx.restore();
  }

  // draw.ember(ctx, th, x, y, rate, opts): pressure burning on a gate. x, y is the middle of the gate's
  // top edge; flames lick up from there. rate is the burn in HP per second (0 draws nothing); it grows
  // with rate (0.15 a small flicker, 2.4 a blaze with smoke). opts { w 110 (spread), t (seconds; default
  // the TWC.setLook time), alpha 1 }
  function ember(ctx, th, x, y, rate, o) {
    th = thm(th); o = o || NO;
    const r = num(rate, 0);
    if (!(r > 0)) return;
    x = num(x, W / 2); y = num(y, H / 2);
    const k = clamp(0.3 + (0.7 * Math.log2(Math.max(r, 0.01) / 0.15)) / 4, 0.15, 1);
    const w = Math.max(10, num(o.w, 110)), t = num(o.t, LK.t), hh = TWC.hash;
    ctx.save();
    ctx.globalAlpha *= c01(num(o.alpha, 1));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (k > 0.55) {
      ctx.fillStyle = rgba(col(th, 'smoke'), th.flat ? 0.35 : 0.55);
      bp(ctx); nr();
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.5 + hh(i * 3.1)) % 1;
        circ(ctx, x + (hh(i * 7.3) - 0.5) * w * 0.8, y - 14 - u * 40 * k, (4 + u * 9) * k);
      }
      ctx.fill();
    }
    const n = 3 + Math.round(k * 4);
    for (let i = 0; i < n; i++) {
      const fx = x + ((i + 0.5) / n - 0.5) * w * 0.9;
      const fl = 0.72 + 0.28 * Math.sin(t * 9 + i * 1.7) + 0.1 * Math.sin(t * 23 + i);
      const fh = (9 + 17 * k) * fl, fw = 4 + 4 * k, sway = Math.sin(t * 4 + i) * 2.5;
      for (let pass = 0; pass < 2; pass++) {
        const s = pass ? 0.55 : 1;
        bp(ctx);
        mv(ctx, fx - fw * s, y);
        quad(ctx, fx - fw * s, y - fh * s * 0.55, fx + sway, y - fh * s);
        quad(ctx, fx + fw * s, y - fh * s * 0.55, fx + fw * s, y);
        cl(ctx);
        if (th.additive) ctx.globalCompositeOperation = 'lighter';
        if (th.flat && th.glow) { ctx.shadowColor = col(th, 'copper'); ctx.shadowBlur = th.glow * 0.7; }
        paint(ctx, th, pass ? 'spark' : 'copper', { lw: pass ? 0.5 : 0.7, solid: true, noStroke: pass === 1 && !th.flat });
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    const m = Math.round(3 + 8 * k);
    ctx.fillStyle = col(th, 'spark');
    bp(ctx); nr();
    for (let i = 0; i < m; i++) {
      const u = (t * (0.6 + hh(i * 1.9) * 0.6) + hh(i * 5.7)) % 1;
      const ex = x + (hh(i * 2.3 + 1) - 0.5) * w + Math.sin(t * 3 + i) * 3, ey = y - 4 - u * (24 + 26 * k);
      ctx.rect(ex - 1, ey - 1, 2, 2);
    }
    ctx.fill();
    ctx.restore();
  }

  // sorted(items): depth sorting. items is an array of { y, draw } records (y = the thing's ground point:
  // a unit's feet, a tower's base, TWC.gateDepth for a gate's back part). Sorts the array in place by y
  // (stable: equal y keep their order) and calls each draw(item) in that order, smaller y first, so
  // things nearer the bottom of the screen are drawn over things above them. Returns the array.
  TWC.sorted = function (items) {
    if (!Array.isArray(items)) return items;
    items.sort((p, q) => num(p && p.y, 0) - num(q && q.y, 0));
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it && typeof it.draw === 'function') it.draw(it);
    }
    return items;
  };

  /* ------------------------------------------------------------------ exports */

  TWC.draw = {
    field, spot, gate, tower, unit, shot, card, gem, pill, bar, banner, button, hand, text, icon,
    // shadow(ctx, th, x, y, w, force): a ground shadow centred on x, y in the look's style (see groundShadow).
    shadow: groundShadow,
    // miniBar(ctx, th, cx, y, w, frac): the small unit HP bar; cx is its centre, y its top. 5 px tall.
    miniBar(ctx, th, cx, y, w, frac) { ctx.save(); miniBar(ctx, thm(th), num(cx, 0), num(y, 0), Math.max(4, num(w, 20)), frac); ctx.restore(); },
    frontLine, zone, pushTag, meter, ember,
  };
  for (const k of Object.keys(TWC.draw)) TWC.draw[k] = pub(TWC.draw[k]);
  TWC.fx.draw = pub(TWC.fx.draw);

  // register(demo): add a demo (or replace one with the same id). Kept sorted by demo.order.
  TWC.register = function (demo) {
    if (!demo || typeof demo !== 'object' || typeof demo.id !== 'string') return;
    const i = TWC.demos.findIndex((d) => d && d.id === demo.id);
    if (i >= 0) TWC.demos[i] = demo; else TWC.demos.push(demo);
    TWC.demos.sort((a, b) => num(a.order, 99) - num(b.order, 99));
  };

  /* ------------------------------------------------------------------ mounts and the shared loop (browser only) */

  /* TWC.mount(container, runnable, opts) -> handle
     Puts one animated canvas (in a phone frame by default) inside container and runs it on the one shared
     requestAnimationFrame loop. Nothing here runs until called.
     runnable { length? (seconds; loops or holds at the end; none = runs forever), create(seed) -> state,
                step(state, dt), draw(ctx, state, th), caption?(state) -> string, events?(state) -> string[],
                onPointer?(state, type, x, y) }  type 'down' | 'move' | 'up'; x, y in logical 360 x 640 units.
                Sheet 1 demos and TWC.lookScene are runnables.
     opts { seed 1, look 'current' (follows TWC.setCurrentLook and restyles when it changes) or a theme id,
            controls false (Restart and Pause buttons), caption false (a caption line under the canvas),
            loop true (at the end fade and start again; false: hold the last frame), frame true (phone frame),
            speed?: () => number (a multiplier on time, read every frame), label (canvas aria-label) }
     handle { restart(), destroy(), state(), seek(seconds), pause(), resume(), root (the element added) }
       seek(seconds): recreate the state, step it at 1/60 to that time (modulo length when looping) and draw
       once. destroy(): removes its listeners, its DOM and its entry in the loop; releases the canvas.
     Capture mode: with TWC.capture = true (set by the page before mounting) mounts draw their first frame
     and wait for seek(); no animation loop runs.
     Mounts off screen are skipped. An error in one mount shows a small note inside that mount only;
     the others keep running. Before every draw the runner calls TWC.setLook(th, state.t or its clock). */
  const FADE = 0.4;
  const MOUNTS = [];
  const LOOP = { running: false, last: 0, win: null };
  const IOS = [];          // [{ win, io }]: one IntersectionObserver per window
  let CUR = toy.id;      // the page's look until the page sets one
  if (typeof TWC.capture !== 'boolean') TWC.capture = false;

  // currentLook() -> id; setCurrentLook(id): the page's look. Every 'current' mount redraws in it.
  // (Remembering it in localStorage key 'twc-look' is the page's job, not the engine's.)
  TWC.currentLook = function () { return CUR; };
  TWC.setCurrentLook = function (id) {
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(TWC.themes, id)) return false;
    CUR = id;
    for (const m of MOUNTS) {
      if (m.look !== 'current') continue;
      m.dirty = true;
      if (TWC.capture || !LOOP.running) safeRender(m);
    }
    return true;
  };

  function themeOf(m) { return TWC.themes[m.look === 'current' ? CUR : m.look] || TWC.themes[CUR] || toy; }
  function mfail(m, e) {
    m.error = e || new Error('unknown error');
    const msg = (e && e.message) || String(e);
    if (m.errEl) { m.errEl.textContent = 'This loop stopped with an error: ' + msg + '. Press Restart to try again.'; m.errEl.hidden = false; }
    try { g.console && g.console.error('[concept sheet] ' + (m.runnable && m.runnable.id || 'mount') + ':', e); } catch (x) { /* ignore */ }
  }
  function mcreate(m) {
    const s = m.runnable.create(m.seed);
    if (!s || typeof s !== 'object') throw new Error('create() returned no state');
    return s;
  }
  function mrestart(m) {
    m.error = null;
    if (m.errEl) m.errEl.hidden = true;
    m.acc = 0; m.fade = 0; m.swapped = true; m.lastCap = null; m.dirty = true; m.clock = 0; m.ended = false;
    try { m.state = mcreate(m); } catch (e) { m.state = null; mfail(m, e); }
  }
  function mlength(m) { const L = num(m.runnable.length, 0); return L > 0 ? Math.max(0.5, L) : 0; }
  function mstep(m, dt) {
    m.acc += dt;
    let n = 0;
    while (m.acc >= TWC.STEP && n < 10) { m.runnable.step(m.state, TWC.STEP); m.clock += TWC.STEP; m.acc -= TWC.STEP; n++; }
    if (m.acc >= TWC.STEP) m.acc = 0;
  }
  function mrender(m) {
    const ctx = m.ctx, cv = m.canvas;
    const th = themeOf(m);
    TWC.setLook(th, num(m.state && m.state.t, m.clock));
    if (typeof ctx.reset === 'function') ctx.reset();
    ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    m.runnable.draw(ctx, m.state, th);
    ctx.restore();
    REC.ok = false;
    const fa = m.fade > 0 ? 1 - Math.abs(m.fade - FADE / 2) / (FADE / 2) : 0;
    if (fa > 0) {
      ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      ctx.globalAlpha = c01(fa);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (m.capEl && typeof m.runnable.caption === 'function') {
      const c = String(m.runnable.caption(m.state) || '');
      if (c !== m.lastCap) { m.capEl.textContent = c || ' '; m.lastCap = c; }
    }
    m.dirty = false;
  }
  function safeRender(m) {
    if (m.error || !m.state || !m.ctx) return;
    try { mrender(m); } catch (e) { mfail(m, e); }
  }
  function mtick(m, dt) {
    if (m.error || !m.state || !m.visible || !m.ctx) return;
    try {
      let moved = false;
      if (!m.paused && !m.ended) {
        const len = mlength(m);
        const sp = m.speed ? clamp(num(m.speed(), 1), 0, 8) : 1;
        const d = dt * sp;
        if (m.fade > 0) {
          m.fade = Math.max(0, m.fade - dt);
          if (!m.swapped && m.fade <= FADE / 2) { m.state = mcreate(m); m.clock = 0; m.swapped = true; m.acc = 0; }
          if (m.swapped) mstep(m, d);
        } else {
          mstep(m, d);
          if (len > 0 && m.clock >= len) {
            if (m.loop) { m.fade = FADE; m.swapped = false; } else m.ended = true;
          }
        }
        moved = true;
      }
      if (moved || m.dirty) mrender(m);
    } catch (e) { mfail(m, e); }
  }
  function frame(now) {
    if (!MOUNTS.length || TWC.capture) { LOOP.running = false; return; }
    now = num(now, 0);
    const dt = LOOP.last ? clamp((now - LOOP.last) / 1000, 0, 0.1) : 0;
    LOOP.last = now;
    const list = MOUNTS.slice();
    for (const m of list) mtick(m, dt);
    schedule();
  }
  function schedule() {
    const win = LOOP.win || g;
    if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(frame);
    else if (typeof win.setTimeout === 'function') win.setTimeout(() => frame(win.performance ? win.performance.now() : 0), 16);
    else LOOP.running = false;
  }
  function ensureLoop(win) {
    if (LOOP.running || TWC.capture) return;
    LOOP.running = true; LOOP.win = win; LOOP.last = 0;
    schedule();
  }
  function observerFor(win) {
    if (typeof win.IntersectionObserver !== 'function') return null;
    for (const e of IOS) if (e.win === win) return e.io;
    const io = new win.IntersectionObserver((entries) => {
      for (const en of entries) {
        const m = MOUNTS.find((x) => x.canvas === en.target);
        if (m) { m.visible = en.isIntersecting; if (m.visible) m.dirty = true; }
      }
    }, { rootMargin: '80px' });
    IOS.push({ win, io });
    return io;
  }

  TWC.mount = function (container, runnable, opts) {
    opts = opts || NO;
    const doc = container && container.ownerDocument;
    const dead = { restart() {}, destroy() {}, state() { return null; }, seek() {}, pause() {}, resume() {}, root: null };
    if (!doc || typeof doc.createElement !== 'function') return dead;
    const win = doc.defaultView || g;
    const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const m = {
      runnable: runnable || {}, look: typeof opts.look === 'string' ? opts.look : 'current', seed: num(opts.seed, 1),
      loop: opts.loop !== false, speed: typeof opts.speed === 'function' ? opts.speed : null,
      state: null, clock: 0, acc: 0, fade: 0, swapped: true, paused: false, ended: false, dirty: true,
      visible: true, error: null, lastCap: null, canvas: null, ctx: null, capEl: null, errEl: null,
      nodes: [], listeners: [], io: null,
    };
    const on = (target, type, fn) => { target.addEventListener(type, fn); m.listeners.push([target, type, fn]); };
    const root = el('div', opts.frame === false ? 'twc-mount' : 'phone');
    const cv = el('canvas', 'screen');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', String(opts.label || m.runnable.title || m.runnable.id || 'animated loop'));
    const errEl = el('div', 'err'); errEl.hidden = true;
    root.appendChild(cv); root.appendChild(errEl);
    container.appendChild(root); m.nodes.push(root);
    m.canvas = cv; m.errEl = errEl;
    if (opts.caption) { m.capEl = el('p', 'caption', ' '); container.appendChild(m.capEl); m.nodes.push(m.capEl); }
    let bPause = null;
    if (opts.controls) {
      const ctr = el('div', 'controls');
      const bRestart = el('button', 'ctl', 'Restart'); bRestart.type = 'button';
      bPause = el('button', 'ctl', 'Pause'); bPause.type = 'button';
      ctr.appendChild(bRestart); ctr.appendChild(bPause);
      container.appendChild(ctr); m.nodes.push(ctr);
      on(bRestart, 'click', () => { handle.restart(); });
      on(bPause, 'click', () => { if (m.paused) handle.resume(); else handle.pause(); });
    }
    const dpr = clamp(num(win.devicePixelRatio, 1), 1, 2);
    try { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); m.ctx = cv.getContext('2d'); } catch (e) { m.ctx = null; }
    if (typeof m.runnable.onPointer === 'function') {
      const send = (type) => (ev) => {
        if (!m.state || m.error) return;
        let x = 0, y = 0;
        try {
          const r = cv.getBoundingClientRect();
          x = ((ev.clientX - r.left) / Math.max(1, r.width)) * W;
          y = ((ev.clientY - r.top) / Math.max(1, r.height)) * H;
        } catch (e) { return; }
        try {
          m.runnable.onPointer(m.state, type, x, y);
          m.dirty = true;
          if (m.paused || TWC.capture || !LOOP.running) mrender(m);
        } catch (e) { mfail(m, e); }
        if (type === 'down' && typeof ev.preventDefault === 'function') ev.preventDefault();
      };
      cv.style.touchAction = 'none';
      on(cv, 'pointerdown', send('down'));
      on(cv, 'pointermove', send('move'));
      on(cv, 'pointerup', send('up'));
      on(cv, 'pointercancel', send('up'));
    }
    const handle = {
      root,
      state() { return m.state; },
      restart() { mrestart(m); if (bPause) bPause.textContent = 'Pause'; m.paused = false; safeRender(m); },
      pause() { m.paused = true; m.dirty = true; if (bPause) bPause.textContent = 'Play'; },
      resume() { m.paused = false; m.dirty = true; if (bPause) bPause.textContent = 'Pause'; },
      seek(seconds) {
        if (!m.ctx) return;
        try {
          m.error = null; if (m.errEl) m.errEl.hidden = true;
          let s = Math.max(0, num(seconds, 0));
          const len = mlength(m);
          if (len > 0 && m.loop) s %= len;
          m.state = mcreate(m); m.clock = 0; m.acc = 0; m.fade = 0; m.swapped = true; m.ended = false;
          const n = Math.round(s / TWC.STEP);
          for (let i = 0; i < n; i++) { m.runnable.step(m.state, TWC.STEP); m.clock += TWC.STEP; }
          mrender(m);
        } catch (e) { mfail(m, e); }
      },
      destroy() {
        for (const [t, type, fn] of m.listeners) { try { t.removeEventListener(type, fn); } catch (e) { /* ignore */ } }
        m.listeners.length = 0;
        if (m.io) { try { m.io.unobserve(cv); } catch (e) { /* ignore */ } }
        for (const n of m.nodes) { if (n.parentNode) n.parentNode.removeChild(n); }
        m.nodes.length = 0;
        const i = MOUNTS.indexOf(m);
        if (i >= 0) MOUNTS.splice(i, 1);
        try { cv.width = 0; cv.height = 0; } catch (e) { /* ignore */ }
        m.ctx = null; m.state = null; m.error = new Error('destroyed');
      },
    };
    MOUNTS.push(m);
    if (!m.ctx) { mfail(m, new Error('this browser gave no 2D canvas')); return handle; }
    if (typeof m.runnable.create !== 'function' || typeof m.runnable.step !== 'function' || typeof m.runnable.draw !== 'function') {
      mfail(m, new Error('the loop is missing create, step or draw'));
      return handle;
    }
    mrestart(m);
    m.io = observerFor(win);
    if (m.io) m.io.observe(cv);
    safeRender(m);
    ensureLoop(win);
    return handle;
  };

  /* ------------------------------------------------------------------ the page entry */

  // boot(doc): kept as a thin alias of TWC.site.boot (site.js), which builds the views, the look toggle and the
  // path. The interim page builder from step 1 is gone; index.html calls TWC.site.boot(document) directly.
  TWC.boot = function (doc) {
    if (TWC.site && typeof TWC.site.boot === 'function') return TWC.site.boot(doc);
    return undefined;
  };
})(globalThis);
