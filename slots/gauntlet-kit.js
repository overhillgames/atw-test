/* Tower Wars concept sheet 2: gauntlet-kit.js, the Gauntlet map and its step layout, shared by the three
   concepts (plan .plans/ltw-concept-sheet-2-run-2.md, step 2, "Foundation: the Gauntlet kit"). Extracted from
   tug-gauntlet.js without changing how the tug Gauntlet looks or behaves (tug is variant 0).

   A classic script: loads in Node with no DOM; DOM work happens only inside mountStep. Deterministic: the map's
   time comes from the runner, randomness only from TWC.fx's own seeded generator and TWC.hash. Every shape goes
   through TWC.path + TWC.paint / TWC.draw, so the three looks restyle it; nothing branches on a look's id (only
   on theme fields such as th.flat). The kit knows no game rules: a concept's stage data, its minis and its
   themed drawing come in through cfg.

   ===========================================================================================================
   TWC.gauntletKit.make(cfg) -> kit
   ===========================================================================================================
   cfg {
     id        string, required. Prefix of the map's runnable id: map.id = id + '-map' (tug passes 'gauntlet',
               so its map stays 'gauntlet-map'; use e.g. 'classic-gauntlet', 'brawl-gauntlet').
     title     string, default 'The Gauntlet'. The heading drawn on the map's top bar; map.title = title + ' map'.
     stages    array of exactly 8 stage objects, in order (n = 1 to 8; stage 8 is the boss). The kit keeps
               this same array (kit.stages === cfg.stages, not a copy), so a stage's mini may be attached
               after make(). Fields the kit reads:
                 n         1 to 8
                 name      string. Shown on the card heading, the tab title, the selected-marker pill (a
                           trailing ' (boss)' is dropped there) and the map caption
                 theme     one line of scenery, the card's grey line
                 twist     the changed rule, lower-case first letter is fine (the card capitalises it); also in
                           the map caption 'Stage n, <name>: <twist>.'
                 theyLike  the opponent's habit (card row "They like to")
                 youWin    the stage's win condition (card row "You win")
                 reward    what clearing it gives (card row "Reward")
                 mini      optional: a runnable loop that shows the twist (see MINIS below). Only stages with
                           a mini get the "See it" button
               Fields the kit carries but never reads: mods (the concept's rules overrides), view (the concept's
               renderer options), and anything else the concept wants to keep with a stage.
     cleared   integer 0 to 8, default 3. Stages 1..cleared are drawn as done (blue disc, flag, tick badge,
               filled dot in the top bar, chip "Cleared").
     current   integer 1 to 8, default cleared + 1 (4). The next stage: gold disc with pulsing rings, the
               bobbing token above it, chip "Next", the walked road (gold dashes) ends here, the starting tab.
               Stages after it are "ahead": dimmed, chip "Not reached yet".
     variant   0, 1 or 2, default 0. The road's shape, so the three concepts' maps do not look alike; all use the
               same markers, emblems, gate, top bar and footer, on the 360 x 640 canvas:
                 0  the tug map: a tight zig-zag, one marker per bend, alternating left (x ~105) and right
                    (x ~252) from y 560 up to the boss at (180, 140). Emblems sit beside each marker on the
                    outer side.
                 1  "the hook": the road climbs a left-hand column (stages 1 to 3, x ~70 to 100), crosses the
                    middle once (between 3 and 4), climbs a right-hand column (4 to 6, x ~260 to 285), crosses back
                    (6 to 7) and turns up to the boss. Big open ground bottom right and middle left.
                 2  "three sweeps": three wide sweeps of three stages each: right to left along the bottom
                    (1 to 3), left to right across the middle (4 to 6), then a diagonal up to the left (7, 8) and
                    a turn back to the gate. Emblems sit above the bottom and middle rows.
               See kit.markers, kit.emblems and kit.road for the exact numbers of the variant you chose.
     token     unit kind for "you" standing on the current stage, default 'grunt' (any TWC.draw.unit kind).
     emblem(ctx, th, n, x, y, t)   optional. Draws stage n's emblem content (an icon about 16 px across)
               centred on x, y, inside the kit's 14 px panel disc. Called inside ctx.save()/restore() with the
               alpha already lowered for stages ahead. Default: a gold star (a shield on stage 8).
     backdrop(ctx, th, t)          optional. Scenery drawn on the ground before the road (cliffs, ponds,
               peaks...). Default: a few plain trees and rocks placed away from the road; pass false for none.
     roadside(ctx, th, t)          optional. Things drawn after the road and the gate, before emblems and
               markers (fences, stalls, tents, fires). Default: nothing.
     overlay(ctx, th, t)           optional. Drawn over the markers and the token, under the selected-stage
               pill, the effects and the top bar (drifting mist, snow). Default: nothing.
               Every hook gets t = the map's time in seconds; it must leave ctx as it found it (save/restore
               if it changes state) and draw with TWC.path + TWC.paint / TWC.draw so the looks reach it. Use
               kit.markers, kit.emblems and kit.road to keep scenery off the road.
   }

   kit = {
     id, title, variant, cleared, current
     stages                 cfg.stages (same array)
     map                    a runnable for TWC.mount / api.mount and for the check:
                              { id, title, length: 0 (runs on, never loops, so a selection is never dropped),
                                create(seed) -> state { t, sel, selT, fx, downAt },
                                step(state, dt), draw(ctx, state, th), caption(state) -> string,
                                onPointer(state, type, x, y) (a 'down' within 30 px of a marker, 34 for the
                                boss, selects it; tapping the selected one again replays its ring),
                                digest(state) -> { t, sel, fx } }
                            Draw order: the field (grass only), backdrop, the road (walked part gold dashes,
                            the rest faint dots), the enemy gate at (180, 92), roadside, emblems, markers,
                            the token, overlay, the selected stage's name pill, effects, the top bar (title
                            and eight progress dots), the footer pill "Tap a stage" at y 620.
     markers                [ 8 x { n, x, y } ] marker centres, logical 360 x 640 (copies). Marker radius
                            18, the boss 22.
     emblems                [ 8 x { n, x, y } ] emblem disc centres (radius 14)
     road                   [ { x, y } ] the road's centre line (Catmull-Rom samples, 12 per leg; marker n is
                            sample n * 12); the road is 26 px wide
     selected(state)        -> n (1 to 8) or null
     select(state, n, quiet?)  programmatic selection (tabs, deep links). Not quiet: a gold ring and a star
                            burst at the marker and the marker pops. Quiet: no effects, no pop. Out-of-range or
                            non-numeric n is ignored.
     statusOf(n)            -> 'done' | 'next' | 'ahead'
     stage(n)               -> the stage object for n, clamped to 1..8 (non-numbers give the current stage)
   }

   ===========================================================================================================
   TWC.gauntletKit.mountStep(container, api, kit, opts) -> { destroy() }
   ===========================================================================================================
   Step 4 of a concept's path. Register it as
       TWC.concept('<id>').steps[4] = { title: 'The Gauntlet',
                                        mount: (container, api) => TWC.gauntletKit.mountStep(container, api, KIT, OPTS) };
   (tug keeps TWC.tugSteps[4], which is the same object as TWC.concept('tug').steps once the shell provides it).
   It builds, with the site's CSS kit: a .step-grid with a .phone-slot (the map, or a stage's mini) and a .side
   column holding opts.lead (p.lead), eight .tabs buttons "1".."8" (title = the stage name), a .card (h2
   "n. <name>", a status chip, the theme line, a .kv list The twist / They like to / You win / Reward, and the
   buttons "See it" (only on stages with a mini, while the map shows) and "Back to the map" (while a mini
   shows)), then opts.note (p.note).
   Behaviour: a tab or a tapped marker picks a stage (the card follows the map's selection by polling every
   120 ms, outside capture mode only). "See it" mounts the stage's mini in the phone slot (with controls,
   caption, loop); "Back to the map" or picking any tab while a mini shows goes back to the map. Every canvas
   goes through api.mount (look 'current'); the map is mounted with controls off and caption on, and re-selects
   the current stage quietly whenever its state is created (restart, seek, capture).
   Deep links (api.params, written back with api.setParam): stage=1..8 (default kit.current; out of range is
   clamped), mini=1 (show that stage's mini, if it has one; otherwise the key is removed).
   opts {
     lead      string, the one-line intro above the tabs
     note      string, the small grey line under the card (e.g. twists are for the Gauntlet and friendly
               matches only)
     labels    optional { twist, theyLike, youWin, reward }: the card's row labels, default 'The twist',
               'They like to', 'You win', 'Reward' (Classic might say 'The fixed rule')
     mapLabel  optional, the map canvas's aria label, default 'The Gauntlet map: eight stages'
     miniLabel optional, suffix of a mini's aria label after the stage name, default ': a short loop of its twist'
   }

   ===========================================================================================================
   MINIS and TWC.gauntletKit.miniFrame(ctx, th, stage, opts) -> { top, panelY, bottom, left, right }
   ===========================================================================================================
   A stage's mini is a plain runnable { id, title, length (8 to 10 s), create(seed), step(state, dt),
   draw(ctx, state, th), caption(state), events(state) -> [beat names seen so far], digest(state)? }: a real
   simulation with that stage's mods and scripted inputs. mountStep mounts it with api.mount(slot, mini,
   { look: 'current', controls: true, caption: true, loop: true }) so it loops every `length` seconds.
   The shared frame: draw your scene over the whole canvas first, then call
       TWC.gauntletKit.miniFrame(ctx, th, stage, { strip, speed, panel })
   which draws on top of it
     - the title strip, a dark bar from the top edge to y 46: a gold disc with the stage number at (24, 23),
       the stage name at (46, 15), opts.strip (one line, at most 262 px wide; default 'Twist: ' + stage.twist)
       at (46, 33), and when opts.speed is a number a fast-forward mark "x<speed>" at the top right (x 318..345);
     - unless opts.panel === false, the bottom twist panel: a panel from y 506 to the bottom edge (opts.panelY
       moves its top).
   It returns the layout: { top: 46, panelY: 506, bottom: 640, left: 0, right: 360 }. The free scene area is
   x 0..360, y 46..506 (keep anything that matters inside it); draw your panel's contents after miniFrame,
   inside y panelY + 10 .. 630 (TWC.gauntletKit.hint(ctx, th, text, y) writes a centred 12.5 px line there,
   tug uses y 596..624 for its two hint lines), then your effects and any overlay banner.
   TWC.gauntletKit.MINI = { stripBottom: 46, panelY: 506 } holds the same numbers. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 640;

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function c01(v) { return clamp(v, 0, 1); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function seg(t, a, b) { return b <= a ? (t >= b ? 1 : 0) : c01((t - a) / (b - a)); }
  function cap(s) { s = String(s || ''); return s ? s[0].toUpperCase() + s.slice(1) : s; }

  /* ================================================================== road shapes */
  // Marker centres (bottom to top), the road's two ends and, where the side-of-marker rule would put an emblem
  // on the road, an explicit emblem centre (ex, ey). Variant 0 is the tug map, exactly as it was.
  const GATE_AT = { x: 180, y: 92 };
  const VARIANTS = [
    {
      start: { x: 30, y: 612 }, end: { x: 180, y: 112 },
      markers: [
        { n: 1, x: 100, y: 560 }, { n: 2, x: 254, y: 506 }, { n: 3, x: 108, y: 446 }, { n: 4, x: 250, y: 384 },
        { n: 5, x: 106, y: 322 }, { n: 6, x: 254, y: 260 }, { n: 7, x: 110, y: 198 }, { n: 8, x: 180, y: 140 },
      ],
    },
    {
      start: { x: 40, y: 614 }, end: { x: 180, y: 112 },
      markers: [
        { n: 1, x: 92, y: 560 }, { n: 2, x: 74, y: 484 }, { n: 3, x: 100, y: 408 }, { n: 4, x: 262, y: 384, ex: 222, ey: 348 },
        { n: 5, x: 284, y: 304 }, { n: 6, x: 260, y: 228 }, { n: 7, x: 112, y: 232 }, { n: 8, x: 180, y: 146 },
      ],
    },
    {
      start: { x: 334, y: 616 }, end: { x: 180, y: 112 },
      markers: [
        { n: 1, x: 288, y: 560, ex: 290, ey: 520 }, { n: 2, x: 180, y: 544, ex: 180, ey: 504 },
        { n: 3, x: 72, y: 518, ex: 30, ey: 506 }, { n: 4, x: 92, y: 436, ex: 48, ey: 430 },
        { n: 5, x: 190, y: 414, ex: 190, ey: 374 }, { n: 6, x: 290, y: 388, ex: 332, ey: 374 },
        { n: 7, x: 236, y: 292, ex: 280, ey: 284 }, { n: 8, x: 134, y: 198, ex: 88, ey: 204 },
      ],
    },
  ];
  const SAMP = 12;
  // Catmull-Rom samples through start, the eight markers and the end. Marker n sits at index n * SAMP.
  function buildRoad(start, markers, end) {
    const P = [start].concat(markers, [end]), out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < SAMP; k++) {
        const t = k / SAMP, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
      }
    }
    out.push({ x: end.x, y: end.y });
    return out;
  }
  const MARK_R = 18, BOSS_R = 22, TAP_R = 30, EMBLEM_R = 14;
  function markerR(n) { return n === 8 ? BOSS_R : MARK_R; }
  function emblemAt(mk) {
    if (Number.isFinite(mk.ex) && Number.isFinite(mk.ey)) return { x: mk.ex, y: mk.ey };
    if (mk.n === 8) return { x: mk.x + 44, y: mk.y + 4 };
    return mk.x < 180 ? { x: mk.x - 42, y: mk.y - 14 } : { x: mk.x + 42, y: mk.y - 14 };
  }

  /* ================================================================== the plain defaults */
  // Default backdrop: a few trees and rocks at hashed spots that keep clear of the road, the markers and
  // the emblems, the top bar and the footer. Chosen once per kit.
  function plainScenery(road, markers, emblems, variant) {
    const out = [];
    const clear = (x, y, r) => {
      for (const p of road) if (Math.hypot(p.x - x, p.y - y) < 13 + r + 6) return false;
      for (const m of markers) if (Math.hypot(m.x - x, m.y - y) < markerR(m.n) + r + 22) return false;
      for (const e of emblems) if (Math.hypot(e.x - x, e.y - y) < EMBLEM_R + r + 6) return false;
      for (const o of out) if (Math.hypot(o.cx - x, o.cy - y) < o.cr + r + 8) return false;
      return true;
    };
    for (let i = 0; i < 80 && out.length < 9; i++) {
      const tree = i % 3 !== 2, r = tree ? 11 + TWC.hash(i * 5.3 + variant * 17.1) * 4 : 7 + TWC.hash(i * 2.9 + 4.4) * 4;
      const x = 16 + TWC.hash(i * 7.31 + 0.5 + variant * 101.3) * (W - 32);
      const y = 150 + TWC.hash(i * 3.17 + 9.1 + variant * 57.7) * 440;
      // a tree's crown sits about 18 px above its foot: test the crown's circle, a rock's own
      const cx = x, cy = tree ? y - 18 : y, cr = tree ? r + 8 : r;
      if (x - r < 4 || x + r > W - 4 || cy - cr < 52 || !clear(cx, cy, cr)) continue;
      out.push({ x, y, r, tree, cx, cy, cr });
    }
    return out;
  }
  function drawPlainScenery(ctx, th, list) {
    const P = TWC.path, S = TWC.shape, D = TWC.draw;
    for (const it of list) {
      if (it.tree) {
        D.shadow(ctx, th, it.x, it.y + 2, it.r * 2);
        S.rrect(ctx, th, it.x - 3, it.y - 12, 6, 14, 2, 'woodDark', { lw: 0.7 });
        P.begin(ctx); P.circle(ctx, it.x - it.r * 0.45, it.y - 16, it.r * 0.75); P.circle(ctx, it.x + it.r * 0.45, it.y - 16, it.r * 0.75); P.circle(ctx, it.x, it.y - 24, it.r * 0.85);
        TWC.paint(ctx, th, 'hp', { lw: 0.8 });
      } else {
        S.ellipse(ctx, th, it.x, it.y, it.r, it.r * 0.62, 'stone', { lw: 0.7 });
        S.ellipse(ctx, th, it.x - it.r * 0.25, it.y - it.r * 0.2, it.r * 0.4, it.r * 0.22, 'stoneDark', { lw: 0.4 });
      }
    }
  }
  function plainEmblem(ctx, th, n, x, y) {
    TWC.draw.icon(ctx, th, n === 8 ? 'shield' : 'star', x, y, n === 8 ? 5.4 : 7);
  }

  /* ================================================================== make */
  function make(cfg) {
    cfg = cfg || {};
    const STAGES = cfg.stages;
    if (!Array.isArray(STAGES) || STAGES.length !== 8) throw new Error('gauntletKit.make: cfg.stages must hold eight stages');
    const CLEARED = Math.round(clamp(num(cfg.cleared, 3), 0, 8));
    const NEXT = Math.round(clamp(num(cfg.current, CLEARED + 1), 1, 8));
    const VARIANT = Math.round(clamp(num(cfg.variant, 0), 0, VARIANTS.length - 1));
    const TITLE = typeof cfg.title === 'string' && cfg.title ? cfg.title : 'The Gauntlet';
    const TOKEN = typeof cfg.token === 'string' && cfg.token ? cfg.token : 'grunt';
    const shapeDef = VARIANTS[VARIANT];
    const MARKERS = shapeDef.markers.map((mk) => ({ n: mk.n, x: mk.x, y: mk.y }));
    const EMBLEMS = shapeDef.markers.map((mk) => Object.assign({ n: mk.n }, emblemAt(mk)));
    const ROAD = buildRoad(shapeDef.start, MARKERS, shapeDef.end);
    const emblemFn = typeof cfg.emblem === 'function' ? cfg.emblem : plainEmblem;
    const scenery = typeof cfg.backdrop === 'function' || cfg.backdrop === false ? null : plainScenery(ROAD, MARKERS, EMBLEMS, VARIANT);
    const backdropFn = typeof cfg.backdrop === 'function' ? cfg.backdrop : scenery ? (ctx, th) => drawPlainScenery(ctx, th, scenery) : null;
    const roadsideFn = typeof cfg.roadside === 'function' ? cfg.roadside : null;
    const overlayFn = typeof cfg.overlay === 'function' ? cfg.overlay : null;

    function stageOf(n) { return STAGES[clamp(Math.round(num(n, NEXT)), 1, 8) - 1]; }
    function statusOf(n) { return n <= CLEARED ? 'done' : n === NEXT ? 'next' : 'ahead'; }

    function selected(state) {
      const n = state && state.sel;
      return Number.isInteger(n) && n >= 1 && n <= 8 ? n : null;
    }
    function select(state, n, quiet) {
      if (!state || typeof state !== 'object') return;
      n = Math.round(num(Number(n), NaN));
      if (!(n >= 1 && n <= 8)) return;
      if (state.sel === n) return;
      state.sel = n;
      if (quiet) { state.selT = -9; return; }
      state.selT = num(state.t, 0);
      const mk = MARKERS[n - 1], fx = state.fx;
      if (fx) {
        TWC.fx.ring(fx, mk.x, mk.y, markerR(n) + 26, 'gold');
        TWC.fx.burst(fx, mk.x, mk.y, 'star', 7);
      }
    }

    const map = {
      id: String(cfg.id || 'gauntlet') + '-map',
      title: TITLE + ' map',
      length: 0,
      create(seed) {
        return { t: 0, sel: null, selT: -9, fx: TWC.fx.create(num(seed, 1) + 51), downAt: null };
      },
      step(s, dt) {
        dt = num(dt, 0);
        s.t += dt;
        TWC.fx.step(s.fx, dt);
      },
      onPointer(s, type, x, y) {
        if (type !== 'down') return;
        x = num(x, NaN); y = num(y, NaN);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        let best = null, bd = Infinity;
        for (const mk of MARKERS) {
          const d = Math.hypot(x - mk.x, y - mk.y);
          if (d <= TAP_R + (mk.n === 8 ? 4 : 0) && d < bd) { best = mk; bd = d; }
        }
        if (best) {
          if (s.sel === best.n) { s.selT = s.t; TWC.fx.ring(s.fx, best.x, best.y, markerR(best.n) + 22, 'gold'); }
          else select(s, best.n);
        }
      },
      caption(s) {
        const n = selected(s);
        if (!n) return 'Stage ' + NEXT + ' is next. Tap any stage to read its card.';
        const st = STAGES[n - 1];
        return 'Stage ' + n + ', ' + st.name + ': ' + st.twist + '.';
      },
      draw(ctx, s, th) { drawMap(ctx, s, th); },
      digest(s) { return { t: Math.round(s.t * 100) / 100, sel: selected(s) || 0, fx: s.fx.parts.length }; },
    };

    /* ---------------------------------------------------------------- map drawing */
    function drawMap(ctx, s, th) {
      const D = TWC.draw, t = num(s.t, 0);
      ctx.save();
      // The ground: the engine's field with its one lane parked off the canvas (grass, grain and tufts only).
      D.field(ctx, th, { lanes: [{ x: -400, w: 20 }] });
      if (backdropFn) backdropFn(ctx, th, t);
      drawRoad(ctx, th, t);
      D.gate(ctx, th, GATE_AT.x, GATE_AT.y, 'foe', 60, 60, { part: 'back', w: 132, h: 36, phase: t });
      if (roadsideFn) roadsideFn(ctx, th, t);
      for (const mk of MARKERS) drawEmblem(ctx, th, mk, t);
      for (const mk of MARKERS) drawMarker(ctx, th, s, mk, t);
      drawToken(ctx, th, t);
      if (overlayFn) overlayFn(ctx, th, t);
      const n = selected(s);
      if (n) {
        const mk = MARKERS[n - 1], r = markerR(n);
        const py = n === 8 ? mk.y + r + 24 : mk.y + r + 18, px = n === 8 ? mk.x + 24 : clamp(mk.x, 78, W - 78);
        D.pill(ctx, th, px, py, n + '. ' + STAGES[n - 1].name.replace(' (boss)', ''), { size: 12, colourKey: 'gold' });
      }
      TWC.fx.draw(ctx, s.fx, th);
      drawHeader(ctx, th, t);
      drawFooter(ctx, th, t);
      ctx.restore();
    }

    function drawHeader(ctx, th, t) {
      const D = TWC.draw;
      TWC.shape.rrect(ctx, th, -6, -14, W + 12, 60, 12, 'panelDark', { lw: 0.8, stroke: th.flat ? 'gold' : 'ink' });
      D.text(ctx, th, TITLE, 16, 24, { size: 24, weight: 900, colourKey: 'text', align: 'left', role: 'head' });
      for (let i = 0; i < 8; i++) {
        const x = 222 + i * 16, y = 24, done = i + 1 <= CLEARED, next = i + 1 === NEXT;
        const r = next ? 5 + 0.8 * Math.sin(t * 4) : 4.5;
        TWC.path.begin(ctx); TWC.path.circle(ctx, x, y, r);
        TWC.paint(ctx, th, done ? 'you' : next ? 'gold' : 'panel', { lw: 0.6 });
      }
    }
    function drawFooter(ctx, th, t) {
      const k = 0.03 * Math.sin(t * 3);
      ctx.save();
      ctx.translate(W / 2, 620); ctx.scale(1 + k, 1 + k); ctx.translate(-W / 2, -620);
      TWC.draw.pill(ctx, th, W / 2, 620, 'Tap a stage', { size: 13, icon: 'star' });
      ctx.restore();
    }

    function roadPath(ctx, i0, i1) {
      const P = TWC.path;
      P.moveTo(ctx, ROAD[i0].x, ROAD[i0].y);
      for (let i = i0 + 1; i <= i1; i++) P.lineTo(ctx, ROAD[i].x, ROAD[i].y);
    }
    function drawRoad(ctx, th, t) {
      const last = ROAD.length - 1, reach = NEXT * SAMP;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      TWC.path.begin(ctx); roadPath(ctx, 0, last);
      if (th.flat) {
        ctx.save();
        ctx.shadowColor = th.c.laneEdge1; ctx.shadowBlur = 10;
        ctx.strokeStyle = th.c.laneEdge1; ctx.lineWidth = 27; ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = th.c.lane1; ctx.lineWidth = 23; ctx.stroke();
      } else {
        ctx.strokeStyle = th.c.ink; ctx.lineWidth = 26 + th.lw * 2; ctx.stroke();
        ctx.strokeStyle = th.c.lane1; ctx.lineWidth = 26; ctx.stroke();
        if (th.paper) {
          ctx.strokeStyle = TWC.rgba(th.c.laneEdge1, 0.35); ctx.lineWidth = 2;
          TWC.path.begin(ctx);
          for (let i = 0; i < last; i += 3) {
            const a = ROAD[i], b = ROAD[i + 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.max(1, Math.hypot(dx, dy));
            const nx = -dy / L, ny = dx / L, o = (TWC.hash(i * 3.7) - 0.5) * 12;
            TWC.path.seg(ctx, a.x + nx * o, a.y + ny * o, a.x + nx * o + dx * 0.6, a.y + ny * o + dy * 0.6);
          }
          ctx.stroke();
        }
      }
      // the road you have walked: marching gold dashes; the road ahead: faint dots
      ctx.setLineDash([8, 8]); ctx.lineDashOffset = -t * 7;
      TWC.path.begin(ctx); roadPath(ctx, 0, reach);
      ctx.strokeStyle = TWC.col(th, th.flat ? 'gold' : 'goldDark'); ctx.lineWidth = 3.2; ctx.stroke();
      ctx.setLineDash([2.5, 9]); ctx.lineDashOffset = 0;
      TWC.path.begin(ctx); roadPath(ctx, reach, last);
      ctx.strokeStyle = TWC.rgba(TWC.col(th, 'laneEdge1'), 0.75); ctx.lineWidth = 3; ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    function drawEmblem(ctx, th, mk, t) {
      const P = TWC.path, e = EMBLEMS[mk.n - 1], st = statusOf(mk.n);
      ctx.save();
      if (st === 'ahead') ctx.globalAlpha *= 0.72;
      P.begin(ctx); P.circle(ctx, e.x, e.y, EMBLEM_R);
      TWC.paint(ctx, th, 'panel', { lw: 0.7, stroke: th.flat ? 'gold' : undefined });
      emblemFn(ctx, th, mk.n, e.x, e.y, t);
      ctx.restore();
    }

    function drawMarker(ctx, th, s, mk, t) {
      const D = TWC.draw, P = TWC.path, st = statusOf(mk.n), sel = s.sel === mk.n;
      const r0 = markerR(mk.n);
      let sc = 1;
      if (sel) sc = s.selT > -9 ? lerp(1.42, 1.14, TWC.ease.outBack(seg(t, s.selT, s.selT + 0.4))) : 1.14;
      const r = r0 * sc, x = mk.x, y = mk.y;
      ctx.save();
      if (st === 'next') {
        for (let i = 0; i < 2; i++) {
          const k = (t * 0.7 + i * 0.5) % 1;
          P.begin(ctx); P.circle(ctx, x, y, r + 4 + k * 22);
          ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), 0.85 * (1 - k)); ctx.lineWidth = 3 * (1 - k) + 1; ctx.stroke();
        }
      }
      if (sel) {
        ctx.save();
        P.begin(ctx); P.circle(ctx, x, y, r + 8);
        if (!th.flat) { ctx.strokeStyle = TWC.rgba(th.c.ink, 0.65); ctx.lineWidth = 7; ctx.stroke(); }
        else { ctx.shadowColor = TWC.col(th, 'gold'); ctx.shadowBlur = 12; }
        ctx.strokeStyle = TWC.col(th, 'gold'); ctx.lineWidth = 3.5; ctx.stroke();
        ctx.setLineDash([5, 6]); ctx.lineDashOffset = -t * 14;
        P.begin(ctx); P.circle(ctx, x, y, r + 14);
        ctx.strokeStyle = TWC.rgba(TWC.col(th, 'gold'), 0.8); ctx.lineWidth = 2; ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (st === 'ahead' && !sel) ctx.globalAlpha *= 0.66;
      D.shadow(ctx, th, x, y + r * 0.85, r * 2.2);
      const key = st === 'done' ? 'you' : st === 'next' ? 'gold' : mk.n === 8 ? 'foe' : 'panelDark';
      P.begin(ctx); P.circle(ctx, x, y, r);
      TWC.paint(ctx, th, key, { lw: 0.9 });
      P.begin(ctx); P.circle(ctx, x, y, r - 4.5);
      ctx.strokeStyle = TWC.rgba(TWC.col(th, 'white'), th.flat ? 0.35 : 0.5); ctx.lineWidth = 1.5; ctx.stroke();
      const light = key === 'panelDark';
      D.text(ctx, th, String(mk.n), x, y + 0.5, { size: (mk.n === 8 ? 19 : 16) * sc, weight: 900, colourKey: light ? 'text' : 'white', outline: !light, role: 'head' });
      if (mk.n === 8) D.pill(ctx, th, x, y - r - 9, 'BOSS', { size: 9, colourKey: 'foe' });
      if (st === 'done') {
        // a planted flag and a tick badge
        const fx0 = x + r * 0.55, fy0 = y - r * 0.55, wave = Math.sin(t * 5 + mk.n) * 1.8;
        P.begin(ctx); P.seg(ctx, fx0, fy0, fx0, fy0 - 22); TWC.chunk(ctx, th, 'woodDark', 1.8);
        TWC.shape.poly(ctx, th, [fx0, fy0 - 22, fx0 + 13, fy0 - 18 + wave, fx0, fy0 - 13], 'gold', { lw: 0.6 });
        const bx = x - r * 0.75, by = y + r * 0.7;
        P.begin(ctx); P.circle(ctx, bx, by, 7.5);
        TWC.paint(ctx, th, 'hp', { lw: 0.7, solid: true });
        P.begin(ctx); P.moveTo(ctx, bx - 3.4, by + 0.3); P.lineTo(ctx, bx - 0.8, by + 3); P.lineTo(ctx, bx + 3.6, by - 3);
        TWC.chunk(ctx, th, 'white', 2);
      }
      ctx.restore();
    }

    // You: a unit standing on the current stage, bobbing.
    function drawToken(ctx, th, t) {
      const mk = MARKERS[NEXT - 1], bob = Math.abs(Math.sin(t * 2.6)) * 4;
      TWC.draw.unit(ctx, th, TOKEN, mk.x - 2, mk.y - MARK_R - 13 - bob, { side: 'you', phase: 0, scale: 0.95 });
    }

    return {
      id: cfg.id, title: TITLE, variant: VARIANT, cleared: CLEARED, current: NEXT,
      stages: STAGES,
      map,
      markers: MARKERS.map((mk) => ({ n: mk.n, x: mk.x, y: mk.y })),
      emblems: EMBLEMS.map((e) => ({ n: e.n, x: e.x, y: e.y })),
      road: ROAD.map((p) => ({ x: p.x, y: p.y })),
      selected,
      select,
      statusOf,
      stage: stageOf,
    };
  }

  /* ================================================================== the minis' shared frame */
  const STRIP_BOTTOM = 46, PANEL_Y = 506;
  function miniFrame(ctx, th, stage, opts) {
    const D = TWC.draw, P = TWC.path;
    stage = stage || {};
    opts = opts || {};
    // The title strip: the stage number, its name, the twist in one line, the time-lapse mark.
    TWC.shape.rrect(ctx, th, -6, -14, W + 12, 60, 12, 'panelDark', { lw: 0.8, stroke: th.flat ? 'gold' : 'ink' });
    P.begin(ctx); P.circle(ctx, 24, 23, 14);
    TWC.paint(ctx, th, 'gold', { lw: 0.8, solid: true });
    D.text(ctx, th, String(stage.n), 24, 23.5, { size: 16, weight: 900, colourKey: th.flat ? 'dark' : 'ink', role: 'head', glow: false });
    D.text(ctx, th, String(stage.name || ''), 46, 15, { size: 15, weight: 900, colourKey: 'text', align: 'left', role: 'head', maxW: 230 });
    const strip = typeof opts.strip === 'string' ? opts.strip : 'Twist: ' + String(stage.twist || '');
    D.text(ctx, th, strip, 46, 33, { size: 11.5, weight: 700, colourKey: 'text', align: 'left', maxW: 262, alpha: 0.9 });
    if (typeof opts.speed === 'number' && Number.isFinite(opts.speed)) {
      const x = 318, y = 15;
      P.begin(ctx);
      P.poly(ctx, [x, y - 5.5, x + 6.5, y, x, y + 5.5]);
      P.poly(ctx, [x + 6, y - 5.5, x + 12.5, y, x + 6, y + 5.5]);
      TWC.paint(ctx, th, 'gold', { lw: 0.7 });
      D.text(ctx, th, 'x' + opts.speed, x + 27, y + 0.5, { size: 12, weight: 900, colourKey: 'text' });
    }
    const py = clamp(num(opts.panelY, PANEL_Y), STRIP_BOTTOM, H);
    if (opts.panel !== false) {
      TWC.shape.rrect(ctx, th, -6, py, W + 12, H - py + 20, 14, 'panel', { lw: 0.8, stroke: th.flat ? 'you' : 'ink' });
    }
    return { top: STRIP_BOTTOM, panelY: py, bottom: H, left: 0, right: W };
  }
  function hint(ctx, th, str, y) {
    TWC.draw.text(ctx, th, str, W / 2, y, { size: 12.5, weight: 700, colourKey: 'text', maxW: W - 24 });
  }

  /* ================================================================== step 4 of a path */
  function mountStep(container, api, kit, opts) {
    opts = opts || {};
    const labels = Object.assign({ twist: 'The twist', theyLike: 'They like to', youWin: 'You win', reward: 'Reward' }, opts.labels || {});
    const mapLabel = typeof opts.mapLabel === 'string' ? opts.mapLabel : 'The Gauntlet map: eight stages';
    const miniLabel = typeof opts.miniLabel === 'string' ? opts.miniLabel : ': a short loop of its twist';
    const STAGES = kit.stages, map = kit.map, select = kit.select, selected = kit.selected;
    const stageOf = kit.stage, statusOf = kit.statusOf;
    const E = (tag, cls, text) => api.el(tag, cls, text);
    const doc = container && container.ownerDocument;
    const win = doc && doc.defaultView;
    const params = api.params || {};
    let cur = clamp(Math.round(num(Number(params.stage), kit.current)), 1, 8);
    let showingMini = params.mini === '1' && !!stageOf(cur).mini;
    let handle = null, timer = null, dead = false;

    const grid = E('div', 'step-grid');
    const slot = E('div', 'phone-slot');
    const side = E('div', 'side');
    grid.appendChild(slot); grid.appendChild(side);
    container.appendChild(grid);

    side.appendChild(E('p', 'lead', opts.lead || ''));
    const tabs = E('div', 'tabs');
    const tabBtns = STAGES.map((st) => {
      const b = E('button', 'tab', String(st.n));
      b.type = 'button';
      b.setAttribute('aria-label', 'Stage ' + st.n + ': ' + st.name);
      b.title = st.name;
      b.addEventListener('click', () => pick(st.n));
      tabs.appendChild(b);
      return b;
    });
    side.appendChild(tabs);
    const card = E('div', 'card');
    const head = E('h2');
    const chip = E('span', 'chip');
    const themeP = E('p', 'muted');
    const kv = E('dl', 'kv');
    const actions = E('p');
    const seeBtn = E('button', 'btn btn-primary', 'See it');
    const backBtn = E('button', 'btn', 'Back to the map');
    seeBtn.type = 'button'; backBtn.type = 'button';
    seeBtn.addEventListener('click', () => { if (stageOf(cur).mini) show(true); });
    backBtn.addEventListener('click', () => show(false));
    actions.appendChild(seeBtn); actions.appendChild(backBtn);
    card.appendChild(head); card.appendChild(chip); card.appendChild(themeP); card.appendChild(kv); card.appendChild(actions);
    side.appendChild(card);
    side.appendChild(E('p', 'note', opts.note || ''));

    // The map, re-selecting the current stage whenever its state is created (restart, seek, capture).
    const mapRun = Object.assign({}, map, {
      create(seed) { const s = map.create(seed); select(s, cur, true); return s; },
    });

    function render() {
      const st = stageOf(cur), status = statusOf(cur);
      head.textContent = st.n + '. ' + st.name;
      chip.className = 'chip ' + (status === 'done' ? 'chip-good' : status === 'next' ? 'chip-soon' : '');
      chip.textContent = status === 'done' ? 'Cleared' : status === 'next' ? 'Next' : 'Not reached yet';
      themeP.textContent = st.theme;
      kv.textContent = '';
      for (const [k, v] of [[labels.twist, st.twist], [labels.theyLike, st.theyLike], [labels.youWin, st.youWin], [labels.reward, st.reward]]) {
        kv.appendChild(E('dt', null, k));
        kv.appendChild(E('dd', null, cap(v)));
      }
      tabBtns.forEach((b, i) => { b.className = 'tab' + (i + 1 === cur ? ' is-active' : ''); });
      seeBtn.className = 'btn btn-primary' + (st.mini && !showingMini ? '' : ' hidden');
      backBtn.className = 'btn' + (showingMini ? '' : ' hidden');
      actions.className = st.mini || showingMini ? '' : 'hidden';
    }
    function mountPhone() {
      if (handle) { handle.destroy(); handle = null; }
      const st = stageOf(cur);
      if (showingMini && st.mini) handle = api.mount(slot, st.mini, { look: 'current', controls: true, caption: true, loop: true, label: st.name + miniLabel });
      else { showingMini = false; handle = api.mount(slot, mapRun, { look: 'current', controls: false, caption: true, loop: true, label: mapLabel }); }
    }
    function show(mini) {
      showingMini = !!mini && !!stageOf(cur).mini;
      api.setParam('mini', showingMini ? '1' : null);
      mountPhone();
      render();
    }
    function pick(n) {
      n = clamp(Math.round(num(n, cur)), 1, 8);
      const wasMini = showingMini;
      cur = n;
      api.setParam('stage', String(n));
      if (wasMini) { show(false); return; }
      const s = handle && handle.state();
      if (s) select(s, n);
      render();
    }
    function poll() {
      if (dead || showingMini || !handle) return;
      const s = handle.state();
      const n = s ? selected(s) : null;
      if (n && n !== cur) { cur = n; api.setParam('stage', String(n)); render(); }
    }

    api.setParam('stage', String(cur));
    if (!showingMini) api.setParam('mini', null);
    mountPhone();
    render();
    if (!api.capture && win && typeof win.setInterval === 'function') timer = win.setInterval(poll, 120);
    return {
      destroy() {
        dead = true;
        if (timer != null && win && typeof win.clearInterval === 'function') win.clearInterval(timer);
        timer = null;
        if (handle) { handle.destroy(); handle = null; }
      },
    };
  }

  TWC.gauntletKit = {
    make,
    mountStep,
    miniFrame,
    hint,
    MINI: { stripBottom: STRIP_BOTTOM, panelY: PANEL_Y },
    VARIANTS: VARIANTS.length,
  };
})(globalThis);
