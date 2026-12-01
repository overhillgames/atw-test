/* Tower slots inside the game: slots-ui.js, the toy-look kit every menu screen draws with (TWC.slotsUI). Plan
   .plans/ltw-tower-slots-full-ui.md, step 2, "The app core". Loaded after engine.js, rules-slots.js, slots-view.js and
   slots-dock.js and before slots-app.js and the screen files.

   A classic script on the one global TWC. Nothing here runs at load: no DOM, no drawing, no match is made. Deterministic: no
   system random, no wall clock, no network. Every clock advances in a runnable's step, never in its draw.

   UNITS. Everything is in the canvas's logical units, 360 x 640, x to the right and y down from the top-left corner. A rect is
   { x, y, w, h } with x, y its top-left corner. Colours are palette keys of the toy theme (TWC.themes.toy.c): 'you' (blue, the
   primary), 'gold', 'iron' (grey, quiet), 'foe' (red), 'hp' (green), 'crystal' (purple), 'copper', 'panel', 'panelDark',
   'ink', 'white'. th is the theme the mount hands draw(ctx, s, th); every helper falls back to TWC.themes.toy when th is
   missing.

   TWC.slotsUI = {
     W 360, H 640, CX 180            the canvas size and its centre x
     SIZES                           the three button sizes: big { w 256, h 56, font 22 }, mid { w 256, h 48, font 18 },
                                     small { w 180, h 44, font 16 }. Every button is at least MIN_H (44) tall
     MIN_H 44, GAP 12                the smallest button height and the default gap between stacked buttons
     PANEL { x 24, w 312, radius 18, padX 24, padTop 26, padBottom 24 }   the default panel's sides and padding

     theme(th) -> th, or TWC.themes.toy when th has no palette

     THE DIMMED FIELD BACKDROP (Round four's field at its first moment, never played, only animated by the view; dimmed as the
     sheet's session dims its start panel). Make it in a screen's create, step it in step, draw it first in draw:
       field(seed = 1) -> f          { t, m, view } (m and view are null when the rules or view scripts are missing)
       stepField(f, dt)              advances f.t and the view's clocks (dt clamped to 0..0.25 s)
       drawField(ctx, th, f, o)      draws the whole canvas: the field, then a dark wash. o { dim 0.3 (the wash's alpha) }.
                                     With no view it draws the plain field.

     PIECES
       panel(ctx, th, rect, o)       the session's panel: o { radius 18, colour 'panel', stroke 'ink', lw 1 }
       title(ctx, th, str, y, o)     a head title centred on (o.x, y): o { x 180, size 32, colour 'ink', maxW 272 } (shrinks to fit
                                     maxW)
       pill(ctx, th, str, x, y, o) -> width   the engine's pill centred on x, y: o { size 15, colour 'gold' }; height size + 12
       button(ctx, th, b, t)         one button. b { rect, label, colour 'you', size 'mid', font (px; default the size's font),
                                     pressed 0..1 (the face sinks), dim (true: greyed), selected (true: a gold ring round it),
                                     pulse (true: the "tap me" ring that breathes on t, or a number 0..1) }. t = the screen clock
                                     (s.t), only read for pulse: true
       pressK(t, t0, dur = 0.15) -> 1 at t0 falling to 0 after dur (the pressed value of a tap made at t0)

     TEXT (sizes in px; weight 800 and the body face unless told; role 'head' is the theme's display face)
       measure(ctx, th, str, o) -> px   the width of str: o { size 14, weight 800, role 'body' }. With a ctx that has
                                     measureText it measures with the theme's font; with ctx null it estimates from the letters
                                     (a little wide on purpose, so a wrap made from the estimate never overflows)
       wrap(ctx, th, str, maxW, o) -> [line]   words into lines no wider than maxW by measure (o as measure); '\n' forces a
                                     break; a single word wider than maxW keeps its own line
       textBlock(ctx, th, str, x, y, o) -> { lines, h }   draws wrapped text, its TOP at y, each line centred on x (or o.align
                                     'left' from x / 'right' to x): o { size 14, weight 800, role 'body', colour 'ink', maxW 272,
                                     lineH round(size * 1.3), align 'center', alpha 1, maxLines (extra lines dropped) }. Every line
                                     is drawn with maxW, so it shrinks rather than overflows. ctx null: measures only (estimate),
                                     draws nothing
       blockHeight(ctx, th, str, o) -> px   the h textBlock would return (o as textBlock)

     LAYOUT AND HITS
       column(spec) -> { rects: [rect], h, bottom }   stacks items top to bottom. spec { x 180 (the centre x), y (the top), gap
                                     12, items: [{ size 'mid', w, h, half, gapBefore }] }: each item takes its size's w and h
                                     unless given (h never below 44); two consecutive items with half: true share one row, each
                                     (w - gap) / 2 wide (w = the first's width); gapBefore adds space above that item. rects are
                                     in item order
       inRect(x, y, rect) -> boolean  (edges count)
       hit(list, x, y, pad = 0) -> the first entry of list ({ rect, ... }) whose rect, grown by pad, holds x, y, or null

     THE LIST SCREEN (a panel with a title, optional lines of text and a column of buttons over the dimmed field)
       listScreen(spec) -> runnable { id, title, length: 0, create(seed), step(s, dt), draw(ctx, s, th), onPointer(s, type, x,
                                     y), targets(s), layout(s) }
       spec {
         id, title          runnable id (default 'slots-screen') and the title drawn (default '')
         pill               optional pill text under the title (gold, 15 px)
         lines              optional [string | { text, size 15, colour 'ink', weight 800, role 'body', gap 6 (space above) }],
                            wrapped to the panel's inner width (264) and centred
         space              optional px of empty room under the lines for your own drawing (L.space is its rect)
         buttons            [{ id, label, colour 'you', size 'mid' | 'big' | 'small', w, h, font, half, gapBefore, dim,
                              selected, pulse, onTap(s, b) }]. A 'down' on a button that is not dim calls b.onTap(s, b), else
                            spec.onTap(b.id, s, b). A dim button draws greyed and does nothing
         panel              optional fixed rect; default: x 24, w 312, its height from the content, centred on y 320 (top never
                            above 16)
         gap                optional px between stacked buttons (default GAP, 12); a screen with many rows (Music) sets less
         build(s) -> object optional: called on every draw, pointer and targets call; whatever it returns (title, pill,
                            lines, space, buttons, panel, gap) replaces the static fields above for that call. Use it for labels
                            that change, a selected row or a dimmed row. Keep it pure (read s, never write it)
         init(s)            optional: called in create; put your state in s.ui (only there)
         step(s, dt)        optional: called every frame after the backdrop's step
         draw(ctx, s, th, L) optional: called last in draw (on top of everything) with the layout L
         onTap(id, s, b)    optional: the fallback tap handler
         seed               optional backdrop seed (default the mount's seed)
       }
       The state s = { t (screen seconds, from step), field (the backdrop), ui {}, press { id, t0 } | null }.
       layout(s) -> L = { panel, titleY, pillY, lines: [{ lines, y, size, colour, weight, role, lineH }], space (rect or null),
                          buttons: [{ ...the button entry, rect }] }; it measures text with the estimate (no ctx), so draw,
                          pointer and targets always agree.
       targets(s) -> [{ id, label, rect, dim }] (rects copied).
       Pointer: only 'down' acts, and nothing acts in capture mode (TWC.capture true): drive capture with the app's go.
   } */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const W = 360, H = 640, CX = 180;
  const SYSTEM = 'round4';      // the backdrop's rules: the system the game plays (slots-app.js SYSTEM)
  const MIN_H = 44, GAP = 12;
  const SIZES = {
    big: { w: 256, h: 56, font: 22 },
    mid: { w: 256, h: 48, font: 18 },
    small: { w: 180, h: 44, font: 16 },
  };
  const PANEL = { x: 24, w: 312, radius: 18, padX: 24, padTop: 26, padBottom: 24 };
  const TITLE_SIZE = 32, TITLE_H = 40, PILL_GAP = 8, PILL_SIZE = 15, LINES_GAP = 14, LINE_SIZE = 15, SPACE_GAP = 12, BTN_GAP = 20;

  /* ------------------------------------------------------------------ small helpers */

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function isFn(v) { return typeof v === 'function'; }
  function theme(th) { return th && th.c ? th : TWC.themes && TWC.themes.toy; }
  function copyRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function inRect(x, y, r) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function hit(list, x, y, pad) {
    const p = num(pad, 0);
    x = num(x, -1e9); y = num(y, -1e9);
    for (const e of list || []) {
      const r = e && e.rect;
      if (r && x >= r.x - p && x <= r.x + r.w + p && y >= r.y - p && y <= r.y + r.h + p) return e;
    }
    return null;
  }
  function pressK(t, t0, dur) { return 1 - clamp((num(t, 0) - num(t0, -99)) / Math.max(0.01, num(dur, 0.15)), 0, 1); }
  function sizeOf(name) { return SIZES[name] || SIZES.mid; }
  function log(what, e) {
    try { if (g.console) g.console.error('[tower slots ui] ' + what + ':', e); } catch (x) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ the dimmed field backdrop */

  function field(seed) {
    seed = Math.max(1, Math.round(num(seed, 1)));
    const f = { t: 0, m: null, view: null };
    try {
      if (TWC.slots && isFn(TWC.slots.create) && TWC.slotsView && isFn(TWC.slotsView.create)) {
        f.m = TWC.slots.create({ system: SYSTEM, seed });
        f.view = TWC.slotsView.create(f.m, { seed, dock: false });
      }
    } catch (e) { log('field', e); f.m = null; f.view = null; }
    return f;
  }
  function stepField(f, dt) {
    if (!f) return;
    dt = clamp(dt, 0, 0.25);
    f.t += dt;
    if (f.view && f.m && TWC.slotsView && isFn(TWC.slotsView.update)) TWC.slotsView.update(f.view, f.m, dt);
  }
  function drawField(ctx, th, f, o) {
    th = theme(th); o = o || {};
    if (f && f.view && f.m && TWC.slotsView && isFn(TWC.slotsView.draw)) {
      TWC.slotsView.draw(ctx, f.view, f.m, th, { dock: false, hud: false, banner: false, you: false, flies: false });
    } else {
      ctx.fillStyle = th.c.bg;
      ctx.fillRect(0, 0, W, H);
      if (TWC.draw && isFn(TWC.draw.field)) TWC.draw.field(ctx, th, { lanes: [{ x: CX, w: 136 }], top: 0, bottom: H });
    }
    ctx.fillStyle = TWC.rgba(TWC.col(th, 'dark'), clamp(num(o.dim, 0.3), 0, 1));
    ctx.fillRect(0, 0, W, H);
  }

  /* ------------------------------------------------------------------ pieces */

  function panel(ctx, th, r, o) {
    th = theme(th); o = o || {};
    TWC.shape.rrect(ctx, th, r.x, r.y, r.w, r.h, num(o.radius, PANEL.radius), o.colour || 'panel', { stroke: o.stroke || 'ink', lw: num(o.lw, 1) });
  }
  function title(ctx, th, str, y, o) {
    th = theme(th); o = o || {};
    TWC.draw.text(ctx, th, str, num(o.x, CX), y, { size: num(o.size, TITLE_SIZE), weight: 900, colourKey: o.colour || 'ink', role: 'head', glow: false, maxW: num(o.maxW, 272) });
  }
  function pill(ctx, th, str, x, y, o) {
    th = theme(th); o = o || {};
    return TWC.draw.pill(ctx, th, num(x, CX), y, str, { size: num(o.size, PILL_SIZE), colourKey: o.colour || 'gold' });
  }
  function button(ctx, th, b, t) {
    th = theme(th);
    if (!b || !b.rect) return;
    const r = b.rect, sz = sizeOf(b.size);
    const pulse = b.pulse === true ? 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(num(t, 0) * 4)) : clamp(num(b.pulse, 0), 0, 1);
    if (b.selected) {
      TWC.shape.rrect(ctx, th, r.x - 5, r.y - 5, r.w + 10, r.h + 10, Math.min(th.r + 7, (r.h + 10) / 2.5), 'gold', { stroke: 'ink', lw: 1 });
    }
    TWC.draw.button(ctx, th, r.x, r.y, r.w, r.h, b.label == null ? '' : String(b.label), {
      colourKey: b.colour || 'you', size: num(b.font, sz.font), pressed: clamp(num(b.pressed, 0), 0, 1),
      dim: b.dim ? 1 : 0, pulse: b.dim ? 0 : pulse,
    });
  }

  /* ------------------------------------------------------------------ text */

  // The letter-width estimate (fractions of the font size), a little wide for a heavy sans so a wrap never overflows.
  function estimate(str, size, weight) {
    let w = 0;
    for (const ch of String(str)) {
      if (ch === ' ') w += 0.3;
      else if ('il.,:;\'!|Ijtf'.indexOf(ch) >= 0) w += 0.32;
      else if ('r()[]-"'.indexOf(ch) >= 0) w += 0.4;
      else if ('mwMW'.indexOf(ch) >= 0) w += 0.9;
      else if (ch >= 'A' && ch <= 'Z') w += 0.7;
      else if (ch >= '0' && ch <= '9') w += 0.6;
      else w += 0.6;
    }
    return w * num(size, 14) * (num(weight, 800) >= 700 ? 1.06 : 1);
  }
  function measure(ctx, th, str, o) {
    o = o || {};
    const size = num(o.size, 14), weight = num(o.weight, 800);
    const s = str == null ? '' : String(str);
    if (!s) return 0;
    if (ctx && isFn(ctx.measureText) && isFn(TWC.font)) {
      ctx.save();
      TWC.font(ctx, size, weight, theme(th), o.role);
      const w = ctx.measureText(s).width;
      ctx.restore();
      return num(w, estimate(s, size, weight));
    }
    return estimate(s, size, weight);
  }
  function wrap(ctx, th, str, maxW, o) {
    const out = [];
    maxW = Math.max(1, num(maxW, 272));
    for (const para of String(str == null ? '' : str).split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (line && measure(ctx, th, test, o) > maxW) { out.push(line); line = w; } else line = test;
      }
      out.push(line);
    }
    while (out.length > 1 && out[out.length - 1] === '') out.pop();
    return out.length === 1 && out[0] === '' ? [] : out;
  }
  function blockOpts(o) {
    o = o || {};
    const size = num(o.size, 14);
    return { size, weight: num(o.weight, 800), role: o.role, maxW: num(o.maxW, 272), lineH: num(o.lineH, Math.round(size * 1.3)), maxLines: num(o.maxLines, 0) };
  }
  function textBlock(ctx, th, str, x, y, o) {
    o = o || {};
    const b = blockOpts(o);
    let lines = wrap(ctx, th, str, b.maxW, b);
    if (b.maxLines > 0) lines = lines.slice(0, b.maxLines);
    const h = lines.length * b.lineH;
    if (ctx && TWC.draw && isFn(TWC.draw.text)) {
      th = theme(th);
      const al = o.align === 'left' || o.align === 'right' ? o.align : 'center';
      lines.forEach((ln, i) => {
        TWC.draw.text(ctx, th, ln, num(x, CX), num(y, 0) + b.lineH * (i + 0.5), {
          size: b.size, weight: b.weight, role: b.role, colourKey: o.colour || 'ink', align: al, maxW: b.maxW, alpha: num(o.alpha, 1), glow: false,
        });
      });
    }
    return { lines, h };
  }
  function blockHeight(ctx, th, str, o) {
    const b = blockOpts(o);
    let n = wrap(ctx, th, str, b.maxW, b).length;
    if (b.maxLines > 0) n = Math.min(n, b.maxLines);
    return n * b.lineH;
  }

  /* ------------------------------------------------------------------ layout */

  function column(spec) {
    spec = spec || {};
    const cx = num(spec.x, CX), gap = num(spec.gap, GAP);
    let y = num(spec.y, 0);
    const top = y;
    const items = Array.isArray(spec.items) ? spec.items : [];
    const rects = [];
    let first = true;
    for (let i = 0; i < items.length; i++) {
      const it = items[i] || {}, sz = sizeOf(it.size);
      const pair = it.half && items[i + 1] && items[i + 1].half;
      if (!first) y += gap;
      y += Math.max(0, num(it.gapBefore, 0));
      first = false;
      if (pair) {
        const it2 = items[i + 1], sz2 = sizeOf(it2.size);
        const w = num(it.w, sz.w), hw = (w - gap) / 2;
        const h = Math.max(MIN_H, num(it.h, sz.h), num(it2.h, sz2.h));
        rects.push({ x: cx - w / 2, y, w: hw, h });
        rects.push({ x: cx - w / 2 + hw + gap, y, w: hw, h });
        y += h;
        i++;
      } else {
        const w = num(it.w, sz.w), h = Math.max(MIN_H, num(it.h, sz.h));
        rects.push({ x: cx - w / 2, y, w, h });
        y += h;
      }
    }
    return { rects, h: y - top, bottom: y };
  }

  /* ------------------------------------------------------------------ the list screen */

  function listScreen(spec) {
    spec = spec || {};
    function viewOf(s) {
      const v = {
        title: spec.title, pill: spec.pill, lines: spec.lines, space: spec.space, buttons: spec.buttons, panel: spec.panel,
        gap: spec.gap,
      };
      if (isFn(spec.build)) {
        const b = spec.build(s);
        if (b && typeof b === 'object') for (const k of Object.keys(v)) if (b[k] !== undefined) v[k] = b[k];
      }
      return v;
    }
    function layout(s) {
      const v = viewOf(s);
      const innerW = PANEL.w - PANEL.padX * 2;
      const titleStr = v.title == null ? '' : String(v.title);
      const pillStr = v.pill == null ? '' : String(v.pill);
      // heights first (from the top of the panel), then place
      let y = PANEL.padTop;
      const titleY = titleStr ? y + TITLE_H / 2 : null;
      if (titleStr) y += TITLE_H;
      let pillY = null;
      if (pillStr) { y += PILL_GAP; pillY = y + (PILL_SIZE + 12) / 2; y += PILL_SIZE + 12; }
      const lines = [];
      const list = Array.isArray(v.lines) ? v.lines : [];
      list.forEach((ln) => {
        const e = typeof ln === 'string' ? { text: ln } : ln && typeof ln === 'object' ? ln : null;
        if (!e || e.text == null || e.text === '') return;
        const size = num(e.size, LINE_SIZE), weight = num(e.weight, 800), lineH = Math.round(size * 1.3);
        const ws = wrap(null, null, String(e.text), innerW, { size, weight, role: e.role });
        y += !lines.length ? (titleStr || pillStr ? LINES_GAP : 0) : num(e.gap, 6);
        lines.push({ lines: ws, y, size, weight, role: e.role, colour: e.colour || 'ink', lineH });
        y += ws.length * lineH;
      });
      let space = null;
      const sp = Math.max(0, num(v.space, 0));
      if (sp > 0) { y += SPACE_GAP; space = { x: PANEL.x + PANEL.padX, y, w: innerW, h: sp }; y += sp; }
      const btnList = (Array.isArray(v.buttons) ? v.buttons : []).filter((b) => b && typeof b === 'object');
      if (btnList.length && y > PANEL.padTop) y += BTN_GAP;
      const col = column({ x: CX, y, gap: Math.max(0, num(v.gap, GAP)), items: btnList });
      y = col.bottom + PANEL.padBottom;
      // the panel: fixed, or the content's height centred on the canvas
      let P;
      if (v.panel && typeof v.panel === 'object') P = { x: num(v.panel.x, PANEL.x), y: num(v.panel.y, 16), w: num(v.panel.w, PANEL.w), h: num(v.panel.h, y) };
      else { const h = Math.min(H - 32, y); P = { x: PANEL.x, y: Math.max(16, Math.round((H - h) / 2)), w: PANEL.w, h }; }
      const dy = P.y;
      for (const l of lines) l.y += dy;
      if (space) space.y += dy;
      return {
        panel: P,
        titleY: titleY == null ? null : titleY + dy, title: titleStr,
        pillY: pillY == null ? null : pillY + dy, pill: pillStr,
        lines, space,
        buttons: btnList.map((b, i) => Object.assign({}, b, { rect: { x: col.rects[i].x, y: col.rects[i].y + dy, w: col.rects[i].w, h: col.rects[i].h } })),
      };
    }
    const runnable = {
      id: spec.id || 'slots-screen', title: spec.title == null ? '' : String(spec.title), length: 0,
      create(seed) {
        const sd = Math.max(1, Math.round(num(spec.seed, num(seed, 1))));
        const s = { t: 0, seed: sd, field: field(sd), ui: {}, press: null };
        if (isFn(spec.init)) spec.init(s);
        return s;
      },
      step(s, dt) {
        if (!s) return;
        dt = clamp(dt, 0, 0.25);
        s.t += dt;
        stepField(s.field, dt);
        if (isFn(spec.step)) spec.step(s, dt);
      },
      draw(ctx, s, th) {
        th = theme(th);
        const L = layout(s);
        ctx.save();
        drawField(ctx, th, s.field);
        panel(ctx, th, L.panel);
        if (L.title) title(ctx, th, L.title, L.titleY, { maxW: L.panel.w - 40 });
        if (L.pill) pill(ctx, th, L.pill, CX, L.pillY);
        for (const l of L.lines) {
          l.lines.forEach((t, i) => {
            TWC.draw.text(ctx, th, t, CX, l.y + l.lineH * (i + 0.5), { size: l.size, weight: l.weight, role: l.role, colourKey: l.colour, maxW: L.panel.w - PANEL.padX * 2, glow: false });
          });
        }
        for (const b of L.buttons) {
          const pr = s.press && s.press.id === b.id ? pressK(s.t, s.press.t0, 0.15) : 0;
          button(ctx, th, Object.assign({}, b, { pressed: Math.max(pr, clamp(num(b.pressed, 0), 0, 1)) }), s.t);
        }
        if (isFn(spec.draw)) { ctx.save(); spec.draw(ctx, s, th, L); ctx.restore(); }
        ctx.restore();
      },
      onPointer(s, type, x, y) {
        if (!s || type !== 'down' || TWC.capture === true) return;
        const L = layout(s);
        const b = hit(L.buttons, num(x, -1), num(y, -1));
        if (!b || b.dim) return;
        s.press = { id: b.id, t0: s.t };
        if (isFn(b.onTap)) b.onTap(s, b);
        else if (isFn(spec.onTap)) spec.onTap(b.id, s, b);
      },
      targets(s) {
        return layout(s).buttons.map((b) => ({ id: b.id, label: b.label, rect: copyRect(b.rect), dim: !!b.dim }));
      },
      layout,
    };
    return runnable;
  }

  TWC.slotsUI = {
    W, H, CX, SIZES, MIN_H, GAP, PANEL,
    theme, field, stepField, drawField,
    panel, title, pill, button, pressK,
    measure, wrap, textBlock, blockHeight,
    column, inRect, hit,
    listScreen,
  };
})(globalThis);
