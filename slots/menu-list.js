/* Tower Wars concept sheet 8: menu-list.js, the list screen in the menu's look (TWC.menuList). Plan .plans/ltw-slots-sheet-8-base-ui.md,
   step 2, "The contract". A classic script on the one global TWC, loaded after menu-kit.js (TWC.menuKit, read at call time). Loading it
   defines TWC.menuList and does nothing else: no DOM, no canvas, no timer, no storage, no random source, no clock. Everything that moves
   is a function of the state's t, which advances only in step.

   It takes the spec the game's list screen takes (atw-dev www/slots/slots-ui.js, TWC.slotsUI.listScreen) and gives the same layout(s)
   and targets(s) shapes, with these differences: a button has two more fields, icon (a kit icon name, on the button's left) and sub (a
   small second line); a touch counts when it goes down and comes up on the same button that is not dim (the menu's rule, not the game's
   "down only"); the backdrop is the menu's scene (TWC.menuKit.backdrop), not the dimmed field; the state has no field.

   ===== TWC.menuList =====
   SIZES      frozen, the game's three button sizes: big { w 256, h 56, font 22 }, mid { w 256, h 48, font 18 }, small { w 180, h 44,
              font 16 }.
   MIN_H 44, GAP 12   the smallest button height and the default gap between stacked buttons (the game's).
   PANEL      frozen { x 24, w 312, radius 18, padX 24, padTop 26, padBottom 24 } (the game's).
   listScreen(spec) -> runnable { id, title, length: 0, create(seed), step(s, dt), draw(ctx, s, th), onPointer(s, type, x, y),
              targets(s), layout(s) }.
     spec     { id ('menu-list'), title (''), pill (a gold tag under the title), lines ([string | { text, size 15, colour 'ink', weight
              800, role 'body', gap 6 }], wrapped to the panel's inner width 264 and centred), space (px of empty room under the lines,
              L.space), buttons ([{ id, label, colour 'blue' (a menuKit colour key or the game's: you, crystal, iron, foe, hp, gold),
              size 'mid' | 'big' | 'small', w, h, font, half (two in a row share one row), gapBefore, dim, selected, pulse, icon, sub,
              onTap(s, b) } | { kind: 'slider', ... } | { kind: 'label', ... } (the two row kinds, below)]), panel (a fixed rect; default x 24, w 312, its height from the content, centred on y 320, top never above
              16), gap (px between stacked buttons, default 12), build(s) (called on every draw, pointer and targets call; what it returns
              replaces the static fields above for that call; keep it pure), init(s) (called in create; your state goes in s.ui), step(s,
              dt) (called every step), draw(ctx, s, th, L) (called last, on top), onTap(id, s, b) (the fallback tap handler), seed
              (accepted and unused: the backdrop has no seed) }.
     rows     an entry of buttons may have a kind. No kind (or any value but the two below): a button, exactly as above.
              kind: 'slider'  a slide bar { id, label, value 0..1, colour 'blue', w (256), h (56, never under 44), gapBefore, dim,
                     onChange(v, s, b), onRelease(v, s, b) }. Never half. Drawn with menuKit.slider (label, colour, dim, pressed 1 while it is
                     being dragged), left out of the one-label-size-per-height count; with no menuKit.slider it draws nothing and throws
                     nothing (and takes no touch without menuKit.sliderValue). The value is the caller's: the list keeps only the drag's id
                     and reads value from the spec (or build) on every call, clamped to 0..1.
              kind: 'label'   a line of text between rows { text, size 13, weight 800, colour 'ink', gapBefore }, wrapped to the inner
                     width 264 and centred; its height is its lines times round(size * 1.3), with no 44 minimum; never a target, never hit,
                     never half; an empty text takes no room (and no gap).
              Rows stack with gap as buttons do (gapBefore is added); the panel's height counts every row, text rows included.
     state    { t, ui: {}, press: { id, t0 } | null, down: id | null, drag: id | null }.
     layout(s) { panel, titleY, title, pillY, pill, lines: [{ lines, y, size, weight, role, colour, lineH }], space (rect or null),
              buttons: [{ ...the button entry, rect }] (buttons and slide bars in order; a slide bar's entry also has kind: 'slider' and
              its value), labels: [{ text, lines, rect, size, weight, colour, lineH }] (the text rows, never in buttons; [] with none) },
              measured with the game's letter estimate (no ctx), so draw, pointer and targets always agree. titleY and pillY are the centres
              of the title row and the pill.
     targets(s) [{ id, label, rect, dim }] (rects copied); a slide bar's entry also carries kind: 'slider' and value.
     draw     menuKit.backdrop at the screen's clock, the panel (menuKit.panel), the title in the logo's gold lettering (menuKit.title),
              the pill, the lines, the text rows, then every slide bar (menuKit.slider) and every button in order, each button with
              menuKit.button (pulse on the screen's clock), each with centre: true, so its label sits on the button's middle whether or not it has an icon and does not move when an icon comes or goes. Buttons of
              the same height on the screen draw their labels at one size: the smallest menuKit.fit among them, worked out each frame
              from the buttons as they are (so a long label brings the others of its height down with it; a button with no label is
              left out of the count). A button that is down sinks by its lip; the last button tapped pops for 0.22 s, as the menu's do.
     touches  'down' notes the button under the touch (none when it is dim); 'up' on that same button, not dim, plays the game's button
              sound (TWC.slotsSfx 'tap', behind typeof guards) and calls b.onTap(s, b), or else spec.onTap(b.id, s, b), once. A down on
              one button and an up on another or on nothing calls nothing. With no drag 'move' changes nothing.
              A slide bar: 'down' on one that is not dim sets s.down and s.drag to its id and calls onChange(menuKit.sliderValue(rect, x),
              s, b); 'move' while s.drag is set looks the bar up by id in a fresh layout (found: onChange at x, clamped, so a finger past
              either end holds 0 or 1; not found: the drag ends silently); 'up' while s.drag is set calls onChange at x once more, then
              onRelease(v, s, b) when it is a function, plays the tap sound once, sets s.press to { id, t0 } and clears s.drag and s.down
              (no onTap for a slide bar). A new 'down' anywhere first ends a drag that never got its 'up'. A dim bar takes nothing.
   marks()    [{ id: 'list', t: 1.0, label: 'A list screen' }]. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 640, CX = 180, PI = Math.PI;

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : v > hi ? hi : v; }
  function isFn(v) { return typeof v === 'function'; }
  function kit() { return TWC.menuKit; }

  // the game's numbers (slots-ui.js lines 100 to 107)
  const MIN_H = 44, GAP = 12;
  const SIZES = Object.freeze({
    big: Object.freeze({ w: 256, h: 56, font: 22 }),
    mid: Object.freeze({ w: 256, h: 48, font: 18 }),
    small: Object.freeze({ w: 180, h: 44, font: 16 }),
  });
  const PANEL = Object.freeze({ x: 24, w: 312, radius: 18, padX: 24, padTop: 26, padBottom: 24 });
  // this screen's own: the title in the logo's lettering is a little bigger and taller than the game's plain title
  const TITLE_SIZE = 34, TITLE_H = 44, PILL_GAP = 8, PILL_SIZE = 15, LINES_GAP = 14, LINE_SIZE = 15, SPACE_GAP = 12, BTN_GAP = 20;
  const TAP_POP = 0.22;

  // the slide bar's default width and height, and the text row's default size and weight (kind: 'slider' and kind: 'label' entries)
  const SLIDER_W = 256, SLIDER_H = 56, LABEL_SIZE = 13, LABEL_WEIGHT = 800;

  function sizeOf(name) { return SIZES[name] || SIZES.mid; }
  // an entry that is a button: no kind, or any kind but the two row kinds
  function isPlain(it) { return !it || (it.kind !== 'slider' && it.kind !== 'label'); }
  function isSlider(it) { return !!it && it.kind === 'slider'; }
  function copyRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }
  function hit(list, x, y) {
    for (const e of list || []) {
      const r = e && e.rect;
      if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return e;
    }
    return null;
  }

  // the game's letter-width estimate (slots-ui.js estimate), a little wide on purpose, so a wrap made from it never overflows
  function estimate(str, size, weight) {
    let w = 0;
    for (const ch of String(str)) {
      if (ch === ' ') w += 0.3;
      else if ('il.,:;\'!|Ijtf'.indexOf(ch) >= 0) w += 0.32;
      else if ('r()[]-"'.indexOf(ch) >= 0) w += 0.4;
      else if ('mwMW'.indexOf(ch) >= 0) w += 0.9;
      else if (ch >= 'A' && ch <= 'Z') w += 0.7;
      else w += 0.6;
    }
    return w * num(size, 14) * (num(weight, 800) >= 700 ? 1.06 : 1);
  }
  function wrap(str, maxW, size, weight) {
    const out = [];
    for (const para of String(str == null ? '' : str).split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (line && estimate(test, size, weight) > maxW) { out.push(line); line = w; } else line = test;
      }
      out.push(line);
    }
    while (out.length > 1 && out[out.length - 1] === '') out.pop();
    return out.length === 1 && out[0] === '' ? [] : out;
  }
  // the game's column (slots-ui.js column): items top to bottom, two consecutive half items share a row
  function column(cx, top, gap, items) {
    let y = top;
    const rects = [];
    let first = true;
    for (let i = 0; i < items.length; i++) {
      const it = items[i] || {}, sz = sizeOf(it.size);
      // a slide bar and a text row are never half: only two plain buttons share a row
      const pair = isPlain(it) && it.half && items[i + 1] && isPlain(items[i + 1]) && items[i + 1].half;
      if (!first) y += gap;
      y += Math.max(0, num(it.gapBefore, 0));
      first = false;
      if (it.kind === 'slider') {
        const w = num(it.w, SLIDER_W), h = Math.max(MIN_H, num(it.h, SLIDER_H));
        rects.push({ x: cx - w / 2, y, w, h });
        y += h;
      } else if (it.kind === 'label') {
        const w = num(it.w, 0), h = Math.max(0, num(it.h, 0));
        rects.push({ x: cx - w / 2, y, w, h });
        y += h;
      } else if (pair) {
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
    return { rects, bottom: y };
  }

  // One label size per button height on a screen: the smallest TWC.menuKit.fit among the buttons of that height, worked out from the
  // buttons as they are this frame (labels, icons, second lines). A button's own size is its font, else its size's. A button with no
  // label is left out of the count and keeps its own size. Without menuKit.fit every button keeps its own size.
  function labelSizes(ctx, th, K, buttons) {
    const own = buttons.map((b) => num(b.font, sizeOf(b.size).font));
    const fits = buttons.map((b, i) => (b.label == null || b.label === '' || !isFn(K.fit)
      ? null
      : K.fit(ctx, th, b.rect, b.label, { font: own[i], icon: b.icon || null, sub: b.sub == null ? null : b.sub, centre: true })));
    const least = new Map();
    fits.forEach((f, i) => { const h = buttons[i].rect.h; if (f != null && (!least.has(h) || f < least.get(h))) least.set(h, f); });
    return buttons.map((b, i) => (fits[i] == null ? own[i] : least.get(b.rect.h)));
  }

  function listScreen(spec) {
    spec = spec && typeof spec === 'object' ? spec : {};
    function viewOf(s) {
      const v = { title: spec.title, pill: spec.pill, lines: spec.lines, space: spec.space, buttons: spec.buttons, panel: spec.panel, gap: spec.gap };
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
      let y = PANEL.padTop;
      const titleY = titleStr ? y + TITLE_H / 2 : null;
      if (titleStr) y += TITLE_H;
      let pillY = null;
      if (pillStr) { y += PILL_GAP; pillY = y + (PILL_SIZE + 12) / 2; y += PILL_SIZE + 12; }
      const lines = [];
      (Array.isArray(v.lines) ? v.lines : []).forEach((ln) => {
        const e = typeof ln === 'string' ? { text: ln } : ln && typeof ln === 'object' ? ln : null;
        if (!e || e.text == null || e.text === '') return;
        const size = num(e.size, LINE_SIZE), weight = num(e.weight, 800), lineH = Math.round(size * 1.3);
        const ws = wrap(String(e.text), innerW, size, weight);
        y += !lines.length ? (titleStr || pillStr ? LINES_GAP : 0) : num(e.gap, 6);
        lines.push({ lines: ws, y, size, weight, role: e.role, colour: e.colour || 'ink', lineH });
        y += ws.length * lineH;
      });
      let space = null;
      const sp = Math.max(0, num(v.space, 0));
      if (sp > 0) { y += SPACE_GAP; space = { x: PANEL.x + PANEL.padX, y, w: innerW, h: sp }; y += sp; }
      // the rows: buttons, slide bars and text rows in order; a text row with nothing to show takes no room, and its wrapped lines give
      // its height (the column takes a row's height from it)
      const rows = [];
      (Array.isArray(v.buttons) ? v.buttons : []).forEach((b) => {
        if (!b || typeof b !== 'object') return;
        if (b.kind === 'label') {
          if (b.text == null || b.text === '') return;
          const size = num(b.size, LABEL_SIZE), weight = num(b.weight, LABEL_WEIGHT), lineH = Math.round(size * 1.3);
          const ws = wrap(String(b.text), innerW, size, weight);
          if (!ws.length) return;
          rows.push({ src: b, kind: 'label', lines: ws, size, weight, lineH, item: { kind: 'label', w: innerW, h: ws.length * lineH, gapBefore: b.gapBefore } });
        } else rows.push({ src: b, kind: isSlider(b) ? 'slider' : 'button', item: b });
      });
      if (rows.length && y > PANEL.padTop) y += BTN_GAP;
      const col = column(CX, y, Math.max(0, num(v.gap, GAP)), rows.map((r) => r.item));
      y = col.bottom + PANEL.padBottom;
      let P;
      if (v.panel && typeof v.panel === 'object') P = { x: num(v.panel.x, PANEL.x), y: num(v.panel.y, 16), w: num(v.panel.w, PANEL.w), h: num(v.panel.h, y) };
      else { const h = Math.min(H - 32, y); P = { x: PANEL.x, y: Math.max(16, Math.round((H - h) / 2)), w: PANEL.w, h }; }
      const dy = P.y;
      for (const l of lines) l.y += dy;
      if (space) space.y += dy;
      const buttons = [], labels = [];
      rows.forEach((r, i) => {
        const c = col.rects[i], rect = { x: c.x, y: c.y + dy, w: c.w, h: c.h };
        if (r.kind === 'label') labels.push({ text: String(r.src.text), lines: r.lines, rect, size: r.size, weight: r.weight, colour: r.src.colour || 'ink', lineH: r.lineH });
        else if (r.kind === 'slider') buttons.push(Object.assign({}, r.src, { kind: 'slider', value: clamp(r.src.value, 0, 1), rect }));
        else buttons.push(Object.assign({}, r.src, { rect }));
      });
      return {
        panel: P,
        titleY: titleY == null ? null : titleY + dy, title: titleStr,
        pillY: pillY == null ? null : pillY + dy, pill: pillStr,
        lines, space,
        buttons, labels,
      };
    }
    function popOf(s, id) {
      const p = s.press;
      if (!p || p.id !== id) return 0;
      const k = (s.t - p.t0) / TAP_POP;
      return k >= 0 && k < 1 ? Math.sin(PI * k) : 0;
    }
    // the pill: a gold tag (no lip, so it never reads as a button) with ink letters
    function drawPill(ctx, th, str, y) {
      const K = kit(), G = K ? K.colour('gold') : { face: '#ffc83a', lip: '#c97a0c' };
      const h = PILL_SIZE + 12, w = estimate(str, PILL_SIZE, 900) + 26;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (TWC.path && isFn(TWC.path.rrect)) TWC.path.rrect(ctx, CX - w / 2, y - h / 2, w, h, h / 2); else ctx.rect(CX - w / 2, y - h / 2, w, h);
      ctx.fillStyle = G.face; ctx.fill();
      ctx.strokeStyle = '#2b2238'; ctx.lineWidth = th.flat ? 2 : 2.5; ctx.stroke();
      ctx.restore();
      if (TWC.draw && isFn(TWC.draw.text)) TWC.draw.text(ctx, th, str, CX, y + 0.5, { size: PILL_SIZE, weight: 900, colourKey: 'ink', role: 'head', glow: false, maxW: PANEL.w - 60 });
    }
    function sound() {
      const S = TWC.slotsSfx;
      if (!S || !isFn(S.play)) return;
      try { if (isFn(S.unlock)) S.unlock(); S.play('tap'); } catch (e) { /* no sound here */ }
    }
    const runnable = {
      id: spec.id || 'menu-list', title: spec.title == null ? '' : String(spec.title), length: 0,
      create(seed) {
        void seed;
        const s = { t: 0, ui: {}, press: null, down: null, drag: null };
        if (isFn(spec.init)) spec.init(s);
        return s;
      },
      step(s, dt) {
        if (!s) return;
        dt = clamp(dt, 0, 0.25);
        s.t += dt;
        if (isFn(spec.step)) spec.step(s, dt);
      },
      draw(ctx, s, th) {
        if (!s) return;
        th = th && th.c ? th : TWC.themes.toy;
        const K = kit(), L = layout(s);
        ctx.save();
        if (K) {
          K.backdrop(ctx, th, s.t);
          K.panel(ctx, th, L.panel, { radius: PANEL.radius });
          if (L.title) K.title(ctx, th, L.title, CX, L.titleY - TITLE_SIZE * 0.53, { size: TITLE_SIZE, maxW: L.panel.w - 40, colour: 'gold' });
        }
        if (L.pill) drawPill(ctx, th, L.pill, L.pillY);
        if (TWC.draw && isFn(TWC.draw.text)) {
          for (const l of L.lines) {
            l.lines.forEach((t, i) => {
              TWC.draw.text(ctx, th, t, CX, l.y + l.lineH * (i + 0.5), { size: l.size, weight: l.weight, role: l.role, colourKey: l.colour, maxW: L.panel.w - PANEL.padX * 2, glow: false });
            });
          }
          for (const l of L.labels) {
            l.lines.forEach((t, i) => {
              TWC.draw.text(ctx, th, t, CX, l.rect.y + l.lineH * (i + 0.5), { size: l.size, weight: l.weight, colourKey: l.colour, maxW: L.panel.w - PANEL.padX * 2, glow: false });
            });
          }
        }
        if (K) {
          // the slide bars are left out of the one-label-size-per-height count; they draw with menuKit.slider (nothing without it)
          const plain = L.buttons.filter((b) => !isSlider(b));
          const fonts = labelSizes(ctx, th, K, plain);
          let pi = 0;
          L.buttons.forEach((b) => {
            if (isSlider(b)) {
              if (isFn(K.slider)) K.slider(ctx, th, b.rect, b.value, { colour: b.colour || 'blue', label: b.label, pressed: s.drag === b.id ? 1 : 0, dim: !!b.dim });
              return;
            }
            const font = fonts[pi++];
            K.button(ctx, th, b.rect, b.label, {
              colour: b.colour || 'blue', font, icon: b.icon || null, sub: b.sub == null ? null : b.sub, centre: true,
              pressed: s.down === b.id && !b.dim ? 1 : clamp(num(b.pressed, 0), 0, 1), dim: !!b.dim, selected: !!b.selected,
              pulse: b.pulse, t: s.t, pop: popOf(s, b.id),
            });
          });
        }
        if (isFn(spec.draw)) { ctx.save(); spec.draw(ctx, s, th, L); ctx.restore(); }
        ctx.restore();
      },
      onPointer(s, type, x, y) {
        if (!s) return;
        x = num(x, -1); y = num(y, -1);
        const K = kit(), valueAt = (b) => K.sliderValue(b.rect, x);
        const bar = (id) => layout(s).buttons.find((e) => isSlider(e) && e.id === id) || null;
        if (type === 'down') {
          s.drag = null;                     // a new down ends a drag that never got its up
          const b = hit(layout(s).buttons, x, y);
          if (b && isSlider(b)) {
            if (b.dim || !K || !isFn(K.sliderValue)) { s.down = null; return; }
            s.down = s.drag = b.id;
            if (isFn(b.onChange)) b.onChange(valueAt(b), s, b);
            return;
          }
          s.down = b && !b.dim ? b.id : null;
          return;
        }
        if (type === 'move') {
          if (s.drag == null) return;
          const b = bar(s.drag);
          if (!b || !K || !isFn(K.sliderValue)) { s.drag = s.down = null; return; }
          if (isFn(b.onChange)) b.onChange(valueAt(b), s, b);
          return;
        }
        if (type !== 'up') return;
        if (s.drag != null) {
          const b = bar(s.drag);
          if (b && K && isFn(K.sliderValue)) {
            const v = valueAt(b);
            if (isFn(b.onChange)) b.onChange(v, s, b);
            if (isFn(b.onRelease)) b.onRelease(v, s, b);
            sound();
            s.press = { id: b.id, t0: s.t };
          }
          s.drag = s.down = null;
          return;
        }
        const d = s.down;
        s.down = null;
        if (d == null) return;
        const b = hit(layout(s).buttons, x, y);
        if (!b || b.dim || b.id !== d) return;
        s.press = { id: b.id, t0: s.t };
        sound();
        if (isFn(b.onTap)) b.onTap(s, b);
        else if (isFn(spec.onTap)) spec.onTap(b.id, s, b);
      },
      targets(s) {
        return layout(s).buttons.map((b) => {
          const t = { id: b.id, label: b.label, rect: copyRect(b.rect), dim: !!b.dim };
          if (isSlider(b)) { t.kind = 'slider'; t.value = b.value; }
          return t;
        });
      },
      layout,
    };
    return runnable;
  }
  function marks() { return [{ id: 'list', t: 1.0, label: 'A list screen' }]; }

  TWC.menuList = Object.freeze({ SIZES, MIN_H, GAP, PANEL, listScreen, marks });
})(globalThis);
