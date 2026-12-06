/* Tower Wars concept sheet 8: menu-kit.js, the main menu's own pieces for every screen (TWC.menuKit). Plan
   .plans/ltw-slots-sheet-8-base-ui.md, step 2, "The contract". A classic script on the one global TWC, loaded after menu-art.js
   (TWC.menuArt, read at call time, never kept). Loading it defines TWC.menuKit and does nothing else: no DOM, no canvas, no timer, no
   storage, no random source, no clock. Every function draws in logical 360 x 640 units into the context it is given, saves and restores
   it, and is a function of its arguments only (t is the screen's own clock in seconds). The menu's buttons and round icon buttons are
   drawn here (menu-screen.js calls this kit), so a screen behind the menu and the menu cannot differ.

   ===== TWC.menuKit =====
   COLOURS    frozen, by key, each { face, light, lip, shade, text }: gold (Play's), purple (the mode buttons'), blue (the round
              buttons'), grey, red, green. face is the button's top, shade its darker lower part, lip the darker edge under it, text
              the darker copy under a label, light a pale tint (the round button's inner ring).
   colour(key) the entry for key; also the game's keys: you is blue, crystal purple, iron grey, foe red, hp green; an unknown key is
              blue.
   FEEL       frozen tuning numbers: the pulse (halo, ring line, glow, speed, swell), the shine, the press and the tap pop, the icon
              room on a button (pad, size and face height it is drawn for), the label's margin, the round button's icon.
   room(rect, o) where a button's label goes: { cx (from the button's left edge), maxW }. With o.icon the label is centred in the room
              between the icon's right edge and the button's right edge, FEEL.margin from each end; without, centred on the button
              with 15 to each side. With o.centre the label is on the button's middle (cx is half the width): with a valid o.icon its
              room is the width less the icon's room and FEEL.margin on both sides (never below 1); with no icon (none, or a name the
              kit does not have) nothing is kept free and its room is the width less FEEL.sideRoom, as a button with no icon and no
              centre has it (never below 1), so a narrow button (an 80 wide Low, a 76 wide Skip) keeps a readable label. o { icon, lip,
              centre } as button's.
   fit(ctx, th, rect, label, o) -> px   the size button draws that label at: o.font (default the face height's) capped as button caps
              it (and by the second line's cap when o.sub is set), then shrunk to the room the way TWC.draw.text shrinks (room() gives
              the room: with centre and no icon it is the width less FEEL.sideRoom), size times room over the measured width, never
              below 4. o as button's (font, icon, sub, lip, centre). Measures with the context
              (the look's head face, weight 900) and puts ctx.font back; draws nothing. Returns 0 for a rect that is not { x, y, w, h }
              with w and h above 0.
   button(ctx, th, rect, label, o)   the menu's raised button: a soft shadow, a darker lip under the face, the face with a darker
              lower part and a light band, a thick ink outline, the label in white with an ink outline over a darker copy.
              o { colour 'blue', font (px; default fits the face's height), icon (a kit icon name on the left, or null), sub (a small
              second line under the label, or null), pressed 0..1 (the face sinks by its lip), dim (greyed, no pulse), selected (a gold
              ring round it), pulse (true: the "tap me" halo that breathes on t, a slight swell and a shine sweep; or a number 0..1 for a
              steady halo), t (the screen clock), pop 0..1 (the tap pop, a swell), lip, radius (default from the height), centre
              (default false: the label, and the sub line, are centred on the button, in the room room() gives with centre (with an
              icon the room that keeps the icon's room free on both sides, with no icon the width less FEEL.sideRoom); the icon is
              drawn where it always is, and the label sits at the height a button with no icon has, so it does not move when an icon
              comes or goes (its size may: a centred label with no icon has a wider room); without centre the label is centred in the
              room beside the icon, as the menu's own buttons have it) }.
              The label shrinks to fit its room and never leaves the face. Returns true, or false and draws nothing for a rect that is
              not { x, y, w, h } with w and h above 0.
   round(ctx, th, rect, icon, o)   the menu's round icon button: a disc with a shadow, a lip, a lower shade, a gloss, an ink
              outline, a pale inner ring and the icon. o { colour 'blue', pressed 0..1 (shrinks by 6%), pop 0..1, dim (default false:
              the disc in the kit's grey, the whole button at 0.7 alpha, as button's dim; it draws inside its own save and restore, and
              a call without dim draws exactly as it always did) }. Returns true (an unknown icon leaves the disc bare), or false and
              draws nothing for a bad rect.
   panel(ctx, th, rect, o)   a cream panel with the menu's ink outline and a lip, a light band along the top and a fine inner line.
              o { radius: 18 }. Returns true, or false and draws nothing for a bad rect.
   SLIDER     frozen, the slide bar's own numbers: { pad 16 (from the rect's side to the track's end), groove 12 (the bar's height), knob 13
              (the knob's radius), labelSize 14, labelY 11 (the label's centre below the rect's top), trackUp 19 (the track's middle above
              the rect's bottom edge when there is a label) }. FEEL is not touched.
   sliderTrack(rect, o) -> { x0, x1, cy, r } | null   where the track runs: x0 the rect's x plus SLIDER.pad, x1 its right edge less the
              pad, r the knob's radius. With o.label set cy is the rect's bottom less SLIDER.trackUp, with none the rect's middle. null for
              a bad rect (and for one too narrow to have a track, x1 not past x0).
   sliderValue(rect, x) -> 0..1   (x - x0) / (x1 - x0), clamped to 0..1; 0 for a bad rect or an x that is not a finite number.
   slider(ctx, th, rect, value, o)   the menu's slide bar, drawn inside its own save and restore as a function of its arguments only:
              the label (when set: ink, weight 900, the head face, SLIDER.labelSize, centred on the rect's middle x at the rect's top plus
              labelY, shrunk to the rect's width less twice the pad), the groove (a rounded bar SLIDER.groove high from x0 less half a
              groove to x1 plus half a groove, centred on the track's middle, in a darker cream with the ink outline), the fill (the same
              bar from its left end to the knob's centre, in the colour's face; nothing at value 0) and the knob (a disc of SLIDER.knob
              at x0 + value * (x1 - x0): a soft shadow, the colour's lip 2 below, the face, a pale inner ring in light, the ink outline).
              o { colour 'blue', label, pressed 0..1 (swells the knob by up to 8%), dim (the kit's grey, the whole bar at 0.7 alpha, as a
              dim button is) }. value is clamped to 0..1 (not a finite number is 0). Returns true, or false and draws nothing for a bad
              rect.
   title(ctx, th, str, x, y, o)   a screen title in the logo's lettering (outlined letters, a soft shadow, a lip, a darker lower
              part and a light band across the tops), centred on x with its top at y. o { size 30, maxW 272 (the size shrinks to fit),
              colour 'white' (the logo's TOWER) or 'gold' (its WARS) }. Returns { x, y, w, h }, the box it covered; an empty string
              draws nothing and returns a box of width 0.
   icon(ctx, th, name, x, y, size, o)   a flat picture centred on x, y, about size across: TWC.menuArt's five ('gear', 'help',
              'brush', 'trophy', 'globe', drawn by menuArt.icon) and the kit's own nine: 'pause', 'back', 'book', 'cards', 'play',
              'music', 'gauge', 'medal', 'check' (paths only, no text). Returns true, or false and draws nothing for another name.
   ICONS      frozen, all fourteen names.
   backdrop(ctx, th, t, o)   the menu's scene with no fighters, no walker and no logo (TWC.menuArt.scene), then a soft ink wash so a
              panel reads over it. o { dim: 0.25 (the wash's alpha) }. Returns true. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const W = 360, H = 640, PI = Math.PI, TAU = PI * 2;
  const NO = Object.freeze({});
  const INK = '#2b2238';

  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function c01(v) { v = num(v, 0); return v < 0 ? 0 : v > 1 ? 1 : v; }
  function isFn(f) { return typeof f === 'function'; }
  function art() { return TWC.menuArt; }
  function themeOf(th) { return th && th.c ? th : (TWC.themes && TWC.themes.toy) || { id: 'toy', c: {}, lw: 3 }; }
  function rgba(c, a) { return isFn(TWC.rgba) ? TWC.rgba(c, a) : c; }
  function rectOf(r) {
    if (!r || typeof r !== 'object') return null;
    const x = r.x, y = r.y, w = r.w, h = r.h;
    if (![x, y, w, h].every((v) => typeof v === 'number' && Number.isFinite(v)) || !(w > 0) || !(h > 0)) return null;
    return { x, y, w, h };
  }
  function rr(c, x, y, w, h, r) {
    if (TWC.path && isFn(TWC.path.rrect)) TWC.path.rrect(c, x, y, w, h, r);
    else c.rect(x, y, w, h);
  }
  function text(ctx, th, str, x, y, o) {
    if (TWC.draw && isFn(TWC.draw.text)) TWC.draw.text(ctx, th, str, x, y, o);
  }
  // the menu's day palette (menuArt.palette), or the few numbers the kit needs when menu-art.js is not loaded
  const FALLBACK = Object.freeze({
    ink: INK, lw: 3, shade: 'rgba(43,30,20,0.20)',
    btn: Object.freeze({ gloss: 'rgba(255,255,255,0.42)', pulse: '#ffe27a', stage: '#fff1b0', shine: 'rgba(255,255,255,0.55)' }),
    icon: Object.freeze({
      white: '#ffffff', whiteS: '#d2e3f1', wood: '#e9a95f', woodS: '#c9843d', metal: '#eef1f5', metalS: '#aab5c1',
      paint: '#ff5d8f', paintS: '#d63f6f', gold: '#ffc83a', goldS: '#e39a14', ocean: '#3aa7ff', oceanS: '#2384d6',
      land: '#5bcf5f', landS: '#3fae4a',
    }),
    logo: Object.freeze({
      ink: INK, shadow: 'rgba(25,40,80,0.30)',
      top: Object.freeze({ c: '#e9eff8', band: '#ffffff', s: '#c3cfe3', lip: '#7f8eae' }),
      bottom: Object.freeze({ c: '#ffc83a', band: '#ffe68f', s: '#f59d1b', lip: '#c4650f' }),
    }),
  });
  function pal(th) { const A = art(); return A && isFn(A.palette) ? A.palette(th) : FALLBACK; }

  /* ------------------------------------------------------------------ colours and numbers */
  const E = (face, shade, lip, text, light) => Object.freeze({ face, light, lip, shade, text });
  const COLOURS = Object.freeze({
    gold: E('#ffc83a', '#f6a922', '#c97a0c', '#b8680a', '#ffe68f'),
    purple: E('#a983ff', '#9369f0', '#6644c4', '#5a3aa8', '#d9c7ff'),
    blue: E('#2fa3dc', '#2287c1', '#1a6290', '#155a85', '#a6e1ff'),
    grey: E('#aab5c1', '#97a3b0', '#6b7684', '#56606c', '#e3e8ec'),
    red: E('#f2685a', '#df5547', '#a9443a', '#8e3229', '#ffbdb3'),
    green: E('#5ccf61', '#47b84d', '#2f8a36', '#2a7230', '#c4f5b8'),
  });
  const ALIAS = Object.freeze({ you: 'blue', crystal: 'purple', iron: 'grey', foe: 'red', hp: 'green' });
  function colour(key) {
    if (typeof key === 'string') {
      if (Object.prototype.hasOwnProperty.call(COLOURS, key)) return COLOURS[key];
      if (Object.prototype.hasOwnProperty.call(ALIAS, key)) return COLOURS[ALIAS[key]];
    }
    return COLOURS.blue;
  }
  const FEEL = Object.freeze({
    halo: 6, ringWidth: 3.5, ringGlow: 10, pulseSpeed: 4.2, pulseGrow: 0.03,
    shineEvery: 3.4, shineFor: 0.7, shineAt: 1.6,
    iconDown: 0.94, tapGrow: 0.06,
    iconPad: 11, iconSize: 36, faceRef: 56, margin: 10, sideRoom: 30,
    subLabel: 17, subSize: 12, subUp: 8, subDown: 13,
    roundIcon: 27, roundRef: 48, fontK: 0.42, fontMax: 0.72,
  });
  const PANEL_C = Object.freeze({ face: '#fff7e6', shade: '#f3e6c8', lip: '#d9c29a', line: '#ecdcb8', band: 'rgba(255,255,255,0.75)' });
  // the slide bar's own numbers (a table of its own so FEEL, and the buttons' drawing, stay as they were): pad is the space from the
  // rect's side to the track's end, groove the bar's height, knob its radius, labelSize and labelY the label's size and its centre below
  // the rect's top, trackUp how far the track's middle sits above the rect's bottom edge when there is a label
  const SLIDER = Object.freeze({ pad: 16, groove: 12, knob: 13, labelSize: 14, labelY: 11, trackUp: 19 });
  const GROOVE_C = '#e3d0a6';

  function lipFor(h) { return h >= 68 ? 7 : h >= 56 ? 6 : 5; }
  function radiusFor(h) { return h >= 68 ? 18 : h >= 56 ? 16 : 14; }
  // the face height a button's numbers scale with: its height less its lip (the toy lip, also in a flat look, so the label and icon
  // sit the same in every look)
  function faceH(r, o) { return r.h - num(o.lip, lipFor(r.h)); }
  function iconSizeOf(fhN) { return (fhN * FEEL.iconSize) / FEEL.faceRef; }
  function roomOf(r, o) {
    if (o.centre) {
      // centred with an icon: the icon's room is kept free on both sides, so the label sits on the button's middle and does not
      // change place when the icon comes or goes; centred with no icon: nothing is kept free, the room is the width less
      // FEEL.sideRoom (as a button with no icon and no centre has it), so a narrow button still gets a readable label
      if (o.icon && ICONS.indexOf(o.icon) >= 0) {
        const s = iconSizeOf(faceH(r, o)), left = (FEEL.iconPad * s) / FEEL.iconSize + s;
        return { cx: r.w / 2, maxW: Math.max(1, r.w - 2 * (left + FEEL.margin)) };
      }
      return { cx: r.w / 2, maxW: Math.max(1, r.w - FEEL.sideRoom) };
    }
    if (o.icon && ICONS.indexOf(o.icon) >= 0) {
      const s = iconSizeOf(faceH(r, o)), left = (FEEL.iconPad * s) / FEEL.iconSize + s;
      return { cx: left + (r.w - left) / 2, maxW: r.w - left - 2 * FEEL.margin };
    }
    return { cx: r.w / 2, maxW: r.w - FEEL.sideRoom };
  }
  function room(rect, o) {
    const r = rectOf(rect);
    if (!r) return null;
    return roomOf(r, o || NO);
  }
  function shineAt(t) {
    const sk = (t - FEEL.shineAt) / FEEL.shineEvery;
    const within = (sk - Math.floor(sk)) * FEEL.shineEvery;
    return t >= FEEL.shineAt && within < FEEL.shineFor ? within / FEEL.shineFor : -1;
  }

  /* ------------------------------------------------------------------ the raised button (the menu's own) */
  // raised(ctx, th, P, B, r, o): a darker lip under a face, a darker lower part, a glossy band, an outline; o.content(ctx, cx, cy, fh)
  // draws the label in the same transform. B { c face, s shade, lip, e outline }. o { lip, radius, sink 0..1, grow, pulse (0..1, a
  // halo), shine (0..1 across, or -1) }
  function raised(ctx, th, P, B, r, o) {
    const flat = !!th.flat, lip = flat ? 0 : o.lip, sink = o.sink >= 1 ? lip : o.sink > 0 ? lip * o.sink : 0, Rd = o.radius;
    const lw = flat ? 2 : P.lw, fh = r.h - lip, fy = r.y + sink;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, k = 1 + num(o.grow, 0);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
    if (o.pulse > 0) {
      const hp = FEEL.halo;
      ctx.save();
      ctx.beginPath(); rr(ctx, r.x - hp, r.y - hp, r.w + hp * 2, r.h + hp * 2, Rd + hp);
      ctx.fillStyle = rgba(P.btn.pulse, 0.22 * o.pulse); ctx.fill();
      ctx.strokeStyle = rgba(P.btn.pulse, 0.35 + 0.5 * o.pulse); ctx.lineWidth = FEEL.ringWidth;
      ctx.shadowColor = P.btn.pulse; ctx.shadowBlur = FEEL.ringGlow * o.pulse;
      ctx.stroke();
      ctx.restore();
    }
    if (!flat) { ctx.beginPath(); rr(ctx, r.x + 2, r.y + lip + 4, r.w, fh, Rd); ctx.fillStyle = P.shade; ctx.fill(); }
    if (lip > 0) {
      ctx.beginPath(); rr(ctx, r.x, r.y + lip, r.w, fh, Rd);
      ctx.fillStyle = B.lip; ctx.fill(); ctx.strokeStyle = B.e; ctx.lineWidth = lw; ctx.stroke();
    }
    const face = (c) => rr(c, r.x, fy, r.w, fh, Rd);
    ctx.beginPath(); face(ctx); ctx.fillStyle = B.c; ctx.fill();
    ctx.save();
    ctx.beginPath(); face(ctx); ctx.clip();
    ctx.fillStyle = B.s; ctx.fillRect(r.x - 2, fy + fh * 0.6, r.w + 4, fh);
    ctx.beginPath(); rr(ctx, r.x + 9, fy + 5, r.w - 18, fh * 0.3, Math.min(Rd - 4, fh * 0.15)); ctx.fillStyle = P.btn.gloss; ctx.fill();
    if (o.shine >= 0 && o.shine <= 1) {
      const sx = r.x - 40 + (r.w + 80) * o.shine;
      ctx.beginPath();
      ctx.moveTo(sx, fy - 4); ctx.lineTo(sx + 20, fy - 4); ctx.lineTo(sx - 2, fy + fh + 4); ctx.lineTo(sx - 22, fy + fh + 4); ctx.closePath();
      ctx.fillStyle = P.btn.shine; ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); face(ctx);
    ctx.strokeStyle = B.e; ctx.lineWidth = lw;
    if (flat) { ctx.shadowColor = B.e; ctx.shadowBlur = num(th.glow, 10) * 0.8; }
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (isFn(o.content)) o.content(ctx, cx, fy + fh / 2, fh);
    ctx.restore();
  }
  // a label with a darker copy under it (Toybox) so the letters stand off the face
  function label(ctx, th, C, str, x, y, size, maxW) {
    if (!th.flat) text(ctx, th, str, x, y + 2.5, { size, weight: 900, colourKey: C.text, outline: C.text, role: 'head', maxW, glow: false });
    text(ctx, th, str, x, y, { size, weight: 900, colourKey: 'white', outline: true, role: 'head', maxW });
  }
  // the label's size before it shrinks to its room: the font option or the face height's default, never over the face's cap
  function baseFont(fhN, o) { return Math.min(num(o.font, Math.round(fhN * FEEL.fontK)), fhN * FEEL.fontMax); }
  function button(ctx, th, rect, str, o) {
    const r = rectOf(rect);
    if (!r) return false;
    th = themeOf(th); o = o || NO;
    const P = pal(th), dim = !!o.dim, C = colour(dim ? 'grey' : o.colour);
    const B = { c: C.face, s: C.shade, lip: C.lip, e: INK };
    const lip = num(o.lip, lipFor(r.h)), radius = num(o.radius, radiusFor(r.h)), fhN = r.h - lip;
    const pressed = c01(o.pressed), t = num(o.t, 0);
    let pulse = 0, swell = 0, shine = -1;
    if (!dim) {
      if (o.pulse === true) {
        const p = 0.5 + 0.5 * Math.sin(t * FEEL.pulseSpeed);
        shine = shineAt(t);
        if (!(pressed > 0)) { pulse = p; swell = FEEL.pulseGrow * p; }
      } else if (!(pressed > 0)) pulse = c01(o.pulse);
    }
    const grow = swell + FEEL.tapGrow * c01(o.pop);
    const lab = str == null ? '' : String(str), sub = o.sub == null || o.sub === '' ? null : String(o.sub);
    const iconName = typeof o.icon === 'string' && ICONS.indexOf(o.icon) >= 0 ? o.icon : null;
    const font = baseFont(fhN, o), centre = !!o.centre;
    // a dim or selected button draws inside its own save (a plain one adds no call, so the menu's frame is the frame it always was)
    const wrap = dim || !!o.selected;
    if (wrap) ctx.save();
    if (dim) ctx.globalAlpha *= 0.7;
    if (o.selected && !dim) {
      const G = COLOURS.gold, gp = 5;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.beginPath(); rr(ctx, r.x - gp, r.y - gp, r.w + gp * 2, r.h + gp * 2, radius + gp);
      ctx.fillStyle = G.face; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = th.flat ? 2 : P.lw; ctx.stroke();
      ctx.restore();
    }
    raised(ctx, th, P, B, r, {
      lip, radius, sink: pressed, grow, pulse, shine,
      content: (c, cx, cy) => {
        const rm = roomOf(r, { icon: iconName, lip, centre });
        // centred: on the button's middle whatever the icon, and at the height a button with no icon has
        const beside = iconName && !centre, tx = beside ? r.x + rm.cx : cx, maxW = rm.maxW;
        if (iconName) {
          const s = iconSizeOf(fhN);
          icon(c, th, iconName, r.x + ((FEEL.iconPad * s) / FEEL.iconSize + s / 2), cy, s);
        }
        if (sub) {
          if (lab) label(c, th, C, lab, tx, cy - (fhN * FEEL.subUp) / FEEL.faceRef, Math.min(font, (fhN * FEEL.subLabel) / FEEL.faceRef), maxW);
          text(c, th, sub, tx, cy + (fhN * FEEL.subDown) / FEEL.faceRef, { size: (fhN * FEEL.subSize) / FEEL.faceRef, weight: 900, colourKey: P.btn.stage, outline: th.flat ? true : C.text, role: 'head', maxW });
        } else if (lab) {
          label(c, th, C, lab, tx, beside ? cy : cy + 1, font, maxW);
        }
      },
    });
    if (wrap) ctx.restore();
    return true;
  }
  // the size button draws this label at (px, before the look's font scale): base font, the cap a second line brings, then shrunk to the
  // room the way TWC.draw.text shrinks (size times room over the measured width). Measures only; ctx.font is put back, nothing is drawn.
  function fit(ctx, th, rect, str, o) {
    const r = rectOf(rect);
    if (!r) return 0;
    th = themeOf(th); o = o || NO;
    const lip = num(o.lip, lipFor(r.h)), fhN = r.h - lip;
    const iconName = typeof o.icon === 'string' && ICONS.indexOf(o.icon) >= 0 ? o.icon : null;
    const lab = str == null ? '' : String(str), sub = o.sub == null || o.sub === '' ? null : String(o.sub);
    let size = baseFont(fhN, o);
    if (sub && lab) size = Math.min(size, (fhN * FEEL.subLabel) / FEEL.faceRef);
    size = Math.min(160, Math.max(4, size));
    const maxW = roomOf(r, { icon: iconName, lip, centre: !!o.centre }).maxW;
    if (!lab || !ctx || !isFn(ctx.measureText) || !(maxW > 0)) return size;
    const was = ctx.font;
    if (isFn(TWC.font)) TWC.font(ctx, size, 900, th, 'head'); else ctx.font = '900 ' + size + 'px sans-serif';
    const tw = num(ctx.measureText(lab).width, 0);
    ctx.font = was;
    return tw > maxW ? Math.max(4, (size * maxW) / tw) : size;
  }

  /* ------------------------------------------------------------------ the round icon button (the menu's own) */
  function round(ctx, th, rect, name, o) {
    const r = rectOf(rect);
    if (!r) return false;
    th = themeOf(th); o = o || NO;
    const dim = !!o.dim;
    const P = pal(th), C = colour(dim ? 'grey' : o.colour), flat = !!th.flat;
    const pressed = c01(o.pressed);
    const k = (pressed >= 1 ? FEEL.iconDown : pressed > 0 ? 1 - (1 - FEEL.iconDown) * pressed : 1) * (1 + FEEL.tapGrow * c01(o.pop));
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, Rd = r.w / 2 - 2, lip = flat ? 0 : 3, lw = flat ? 2 : P.lw;
    // a dim disc draws inside its own save, like a dim button (a plain one adds no call)
    if (dim) { ctx.save(); ctx.globalAlpha *= 0.7; }
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(k, k);
    ctx.lineJoin = 'round';
    const disc = (c, y, rad) => { c.moveTo(rad, y); c.arc(0, y, rad, 0, PI * 2); };
    if (!flat) { ctx.beginPath(); disc(ctx, lip + 3, Rd); ctx.fillStyle = P.shade; ctx.fill(); }
    if (lip > 0) { ctx.beginPath(); disc(ctx, lip, Rd); ctx.fillStyle = C.lip; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.beginPath(); disc(ctx, 0, Rd); ctx.fillStyle = C.face; ctx.fill();
    ctx.save();
    ctx.beginPath(); disc(ctx, 0, Rd); ctx.clip();
    ctx.fillStyle = C.shade; ctx.beginPath(); ctx.ellipse(0, Rd * 0.95, Rd * 1.2, Rd * 0.8, 0, 0, PI * 2); ctx.fill();
    ctx.fillStyle = P.btn.gloss; ctx.beginPath(); ctx.ellipse(-Rd * 0.25, -Rd * 0.55, Rd * 0.55, Rd * 0.22, -0.35, 0, PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); disc(ctx, 0, Rd);
    ctx.strokeStyle = INK; ctx.lineWidth = lw;
    if (flat) { ctx.shadowColor = INK; ctx.shadowBlur = num(th.glow, 10) * 0.8; }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath(); disc(ctx, 0, Rd - 5); ctx.strokeStyle = C.light; ctx.lineWidth = 2.2; ctx.stroke();
    if (typeof name === 'string' && ICONS.indexOf(name) >= 0) icon(ctx, th, name, 0, 0, (r.w * FEEL.roundIcon) / FEEL.roundRef);
    ctx.restore();
    if (dim) ctx.restore();
    return true;
  }

  /* ------------------------------------------------------------------ the panel */
  function panel(ctx, th, rect, o) {
    const r = rectOf(rect);
    if (!r) return false;
    th = themeOf(th); o = o || NO;
    const P = pal(th), flat = !!th.flat;
    const lip = flat ? 0 : 6, lw = flat ? 2 : P.lw, fh = Math.max(1, r.h - lip);
    const Rd = Math.max(0, Math.min(num(o.radius, 18), fh / 2, r.w / 2));
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (!flat) { ctx.beginPath(); rr(ctx, r.x + 3, r.y + lip + 5, r.w, fh, Rd); ctx.fillStyle = P.shade; ctx.fill(); }
    if (lip > 0) {
      ctx.beginPath(); rr(ctx, r.x, r.y + lip, r.w, fh, Rd);
      ctx.fillStyle = PANEL_C.lip; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    }
    const face = (c) => rr(c, r.x, r.y, r.w, fh, Rd);
    ctx.beginPath(); face(ctx); ctx.fillStyle = PANEL_C.face; ctx.fill();
    ctx.save();
    ctx.beginPath(); face(ctx); ctx.clip();
    ctx.fillStyle = PANEL_C.shade; ctx.fillRect(r.x - 2, r.y + fh - 16, r.w + 4, 18);
    const bw = r.w - 28;
    if (bw > 4) { ctx.beginPath(); rr(ctx, r.x + 14, r.y + 6, bw, 8, 4); ctx.fillStyle = PANEL_C.band; ctx.fill(); }
    if (r.w > 24 && fh > 24) {
      ctx.beginPath(); rr(ctx, r.x + 8, r.y + 8, r.w - 16, fh - 16, Math.max(0, Rd - 6));
      ctx.strokeStyle = PANEL_C.line; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); face(ctx);
    ctx.strokeStyle = INK; ctx.lineWidth = lw;
    if (flat) { ctx.shadowColor = INK; ctx.shadowBlur = num(th.glow, 10) * 0.8; }
    ctx.stroke();
    ctx.restore();
    return true;
  }

  /* ------------------------------------------------------------------ the slide bar */
  // where the track runs inside rect: { x0, x1, cy, r } (r the knob's radius), or null for a bad rect or one too narrow for a track
  function sliderTrack(rect, o) {
    const r = rectOf(rect);
    if (!r) return null;
    o = o || NO;
    const x0 = r.x + SLIDER.pad, x1 = r.x + r.w - SLIDER.pad;
    if (!(x1 > x0)) return null;
    const hasLabel = o.label != null && o.label !== '';
    return { x0, x1, cy: hasLabel ? r.y + r.h - SLIDER.trackUp : r.y + r.h / 2, r: SLIDER.knob };
  }
  // the value 0..1 a touch at x means: its place along the track, clamped; 0 for a bad rect or an x that is not a finite number
  function sliderValue(rect, x) {
    const tk = sliderTrack(rect, NO);
    if (!tk || typeof x !== 'number' || !Number.isFinite(x)) return 0;
    return c01((x - tk.x0) / (tk.x1 - tk.x0));
  }
  function slider(ctx, th, rect, value, o) {
    const r = rectOf(rect);
    if (!r) return false;
    o = o || NO;
    const tk = sliderTrack(r, o);
    if (!tk) return false;
    th = themeOf(th);
    const P = pal(th), flat = !!th.flat, dim = !!o.dim, C = colour(dim ? 'grey' : o.colour);
    const v = c01(value), pressed = c01(o.pressed), lw = flat ? 2 : P.lw;
    const G = SLIDER.groove, gx0 = tk.x0 - G / 2, gw = tk.x1 - tk.x0 + G, kx = tk.x0 + v * (tk.x1 - tk.x0), cy = tk.cy;
    const groove = (c, w) => rr(c, gx0, cy - G / 2, w, G, Math.min(G / 2, w / 2));
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (dim) ctx.globalAlpha *= 0.7;
    if (o.label != null && o.label !== '') {
      text(ctx, th, String(o.label), r.x + r.w / 2, r.y + SLIDER.labelY, { size: SLIDER.labelSize, weight: 900, colourKey: 'ink', role: 'head', maxW: r.w - 2 * SLIDER.pad, glow: false });
    }
    ctx.beginPath(); groove(ctx, gw); ctx.fillStyle = GROOVE_C; ctx.fill();
    if (v > 0) { ctx.beginPath(); groove(ctx, kx - gx0); ctx.fillStyle = C.face; ctx.fill(); }
    ctx.beginPath(); groove(ctx, gw); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    // the knob: a soft shadow, the colour's lip 2 below, the face, a pale inner ring, the ink outline
    const R = SLIDER.knob * (1 + 0.08 * pressed), lip = flat ? 0 : 2;
    const disc = (c, y, rad) => { c.moveTo(kx + rad, y); c.arc(kx, y, rad, 0, TAU); };
    if (!flat) { ctx.beginPath(); disc(ctx, cy + lip + 2, R); ctx.fillStyle = P.shade; ctx.fill(); }
    if (lip > 0) { ctx.beginPath(); disc(ctx, cy + lip, R); ctx.fillStyle = C.lip; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.beginPath(); disc(ctx, cy, R); ctx.fillStyle = C.face; ctx.fill();
    ctx.beginPath(); disc(ctx, cy, Math.max(1, R - 4)); ctx.strokeStyle = C.light; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); disc(ctx, cy, R);
    ctx.strokeStyle = INK; ctx.lineWidth = lw;
    if (flat) { ctx.shadowColor = INK; ctx.shadowBlur = num(th.glow, 10) * 0.8; }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
    return true;
  }

  /* ------------------------------------------------------------------ the title, in the logo's lettering */
  // The logo (menu-art.js drawWord) draws each word in layers: a soft shadow, a thick ink outline carried down over the lip, the lip,
  // the face, a darker lower part (clipped) and a light band across the tops (clipped). The title draws the same layers on the whole
  // string, in the theme's head face at weight 900, centred on x.
  const TITLE = Object.freeze({ outline: 0.115, cap: 0.71, desc: 0.22, lip: 0.12, shadow: 0.1 });
  function title(ctx, th, str, x, y, o) {
    th = themeOf(th); o = o || NO;
    const s = str == null ? '' : String(str);
    x = num(x, W / 2); y = num(y, 0);
    if (!s) return { x, y, w: 0, h: 0 };
    const P = pal(th), L = P.logo, C = o.colour === 'gold' ? L.bottom : L.top;
    const maxW = Math.max(10, num(o.maxW, 272));
    let size = Math.max(6, num(o.size, 30));
    const setFont = (sz) => { if (isFn(TWC.font)) TWC.font(ctx, sz, 900, th, 'head'); else ctx.font = '900 ' + sz + 'px sans-serif'; };
    ctx.save();
    setFont(size);
    let w = num(ctx.measureText(s).width, size * 0.6 * s.length);
    const ow0 = size * TITLE.outline * 2;
    if (w + ow0 > maxW) { size = Math.max(6, (size * maxW) / (w + ow0)); setFont(size); w = num(ctx.measureText(s).width, size * 0.6 * s.length); }
    const ow = size * TITLE.outline * 2, cap = size * TITLE.cap, lip = size * TITLE.lip, sh = size * TITLE.shadow;
    const by = y + ow / 2 + cap;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.strokeStyle = L.shadow; ctx.lineWidth = ow;
    ctx.strokeText(s, x + 1, by + lip + sh);
    ctx.strokeStyle = L.ink;
    for (const dy of [lip, lip / 2, 0]) ctx.strokeText(s, x, by + dy);
    ctx.fillStyle = C.lip; ctx.fillText(s, x, by + lip);
    ctx.fillStyle = C.c; ctx.fillText(s, x, by);
    ctx.save();
    ctx.beginPath(); ctx.rect(x - w / 2 - 20, by - cap * 0.42, w + 40, cap * 0.42 + 3); ctx.clip();
    ctx.fillStyle = C.s; ctx.fillText(s, x, by);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(x - w / 2 - 20, by - cap - 6, w + 40, cap * 0.3 + 6); ctx.clip();
    ctx.fillStyle = C.band; ctx.fillText(s, x, by);
    ctx.restore();
    ctx.restore();
    return { x: x - w / 2 - ow / 2, y, w: w + ow, h: ow + cap + size * TITLE.desc + lip };
  }

  /* ------------------------------------------------------------------ the icons */
  const OWN = Object.freeze(['pause', 'back', 'book', 'cards', 'play', 'music', 'gauge', 'medal', 'check']);
  const ICONS = Object.freeze(['gear', 'help', 'brush', 'trophy', 'globe'].concat(OWN));
  // solid(ctx, th, P, build, m, o): fill a shape in material m ({ c, s }), lay its shade over it (o.shade, clipped), then the ink
  // outline (as menu-art.js does). o { lw (factor), shade, extra }
  function solid(ctx, th, P, build, m, o) {
    o = o || NO;
    const lw = P.lw * num(o.lw, 1);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); build(ctx);
    ctx.fillStyle = m.c; ctx.fill();
    if ((o.shade && m.s) || o.extra) {
      ctx.save();
      ctx.clip();
      if (o.shade && m.s) { ctx.beginPath(); o.shade(ctx); ctx.fillStyle = m.s; ctx.fill(); }
      if (o.extra) o.extra(ctx);
      ctx.restore();
    }
    if (lw > 0) {
      ctx.beginPath(); build(ctx);
      ctx.strokeStyle = th.flat ? P.logo.ink : P.ink; ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  }
  // blob: several overlapping pieces outlined as one (the outline drawn first and twice as wide, the fill over it), then shaded
  function blob(ctx, th, P, build, m, lw, shade) {
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); build(ctx);
    ctx.strokeStyle = P.ink; ctx.lineWidth = P.lw * lw * 2; ctx.stroke();
    ctx.fillStyle = m.c; ctx.fill();
    if (shade && m.s) { ctx.clip(); ctx.beginPath(); shade(ctx); ctx.fillStyle = m.s; ctx.fill(); }
    ctx.restore();
  }
  function starPath(c, x, y, R, r) {
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i * PI) / 5, rad = i % 2 ? r : R;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }
  function icon(ctx, th, name, x, y, size, o) {
    if (typeof name !== 'string' || ICONS.indexOf(name) < 0) return false;
    if (OWN.indexOf(name) < 0) {
      const A = art();
      return A && isFn(A.icon) ? A.icon(ctx, th, name, x, y, size, o) === true : false;
    }
    th = themeOf(th);
    const P = pal(th), I = P.icon;
    x = num(x, 0); y = num(y, 0);
    const u = Math.max(2, num(size, 26)) / 2;
    const lw = Math.max(1.4, u * 0.17) / P.lw;     // solid() multiplies by P.lw
    const white = { c: I.white, s: I.whiteS }, gold = { c: I.gold, s: I.goldS };
    const lowerHalf = (c) => c.rect(-u * 1.3, u * 0.12, u * 2.6, u * 1.3);
    ctx.save();
    ctx.translate(x, y);
    if (name === 'pause') {
      const bar = (c) => { rr(c, -u * 0.62, -u * 0.72, u * 0.44, u * 1.44, u * 0.14); rr(c, u * 0.18, -u * 0.72, u * 0.44, u * 1.44, u * 0.14); };
      solid(ctx, th, P, bar, white, { lw, shade: lowerHalf });
    } else if (name === 'back') {
      const arrow = (c) => {
        c.moveTo(-u * 0.88, 0); c.lineTo(-u * 0.08, -u * 0.78); c.lineTo(-u * 0.08, -u * 0.34); c.lineTo(u * 0.82, -u * 0.34);
        c.lineTo(u * 0.82, u * 0.34); c.lineTo(-u * 0.08, u * 0.34); c.lineTo(-u * 0.08, u * 0.78); c.closePath();
      };
      solid(ctx, th, P, arrow, white, { lw, shade: (c) => c.rect(-u * 1.2, u * 0.05, u * 2.4, u) });
    } else if (name === 'book') {
      // the cover under the pages, then the two pages meeting at the spine, a few lines of writing on each
      const cover = (c) => {
        c.moveTo(-u * 1.0, -u * 0.5); c.lineTo(0, -u * 0.36); c.lineTo(u * 1.0, -u * 0.5); c.lineTo(u * 1.0, u * 0.66);
        c.lineTo(0, u * 0.86); c.lineTo(-u * 1.0, u * 0.66); c.closePath();
      };
      solid(ctx, th, P, cover, { c: I.paint, s: I.paintS }, { lw, shade: (c) => c.rect(-u * 1.2, u * 0.5, u * 2.4, u) });
      for (const d of [-1, 1]) {
        const page = (c) => {
          c.moveTo(0, -u * 0.46); c.quadraticCurveTo(d * u * 0.42, -u * 0.74, d * u * 0.88, -u * 0.6); c.lineTo(d * u * 0.88, u * 0.5);
          c.quadraticCurveTo(d * u * 0.42, u * 0.38, 0, u * 0.66); c.closePath();
        };
        solid(ctx, th, P, page, white, {
          lw, shade: (c) => c.rect(d < 0 ? -u * 0.3 : 0, -u, u * 0.3, u * 2),
          extra: (c) => {
            c.strokeStyle = I.whiteS; c.lineWidth = Math.max(1, u * 0.09); c.lineCap = 'round';
            c.beginPath();
            for (let k = 0; k < 3; k++) { const yy = -u * 0.28 + k * u * 0.27; c.moveTo(d * u * 0.2, yy); c.lineTo(d * u * 0.68, yy - u * 0.06); }
            c.stroke();
          },
        });
      }
    } else if (name === 'cards') {
      const card = (c) => rr(c, -u * 0.48, -u * 0.7, u * 0.96, u * 1.36, u * 0.16);
      ctx.save();
      ctx.translate(-u * 0.22, -u * 0.02); ctx.rotate(-0.3);
      solid(ctx, th, P, card, gold, { lw, shade: (c) => c.rect(0, -u, u, u * 2) });
      ctx.restore();
      ctx.save();
      ctx.translate(u * 0.24, u * 0.06); ctx.rotate(0.18);
      solid(ctx, th, P, card, white, {
        lw, shade: (c) => c.rect(-u, u * 0.3, u * 2, u),
        extra: (c) => { c.fillStyle = I.gold; c.beginPath(); starPath(c, 0, -u * 0.04, u * 0.34, u * 0.15); c.fill(); },
      });
      ctx.restore();
    } else if (name === 'play') {
      const tri = (c) => { c.moveTo(-u * 0.5, -u * 0.8); c.lineTo(u * 0.86, 0); c.lineTo(-u * 0.5, u * 0.8); c.closePath(); };
      solid(ctx, th, P, tri, white, { lw: lw * 1.1, shade: (c) => c.rect(-u, u * 0.1, u * 2, u) });
    } else if (name === 'music') {
      const notes = (c) => {
        c.moveTo(-u * 0.12, u * 0.52); c.ellipse(-u * 0.42, u * 0.52, u * 0.32, u * 0.23, -0.35, 0, TAU);
        c.moveTo(u * 0.88, u * 0.36); c.ellipse(u * 0.58, u * 0.36, u * 0.32, u * 0.23, -0.35, 0, TAU);
        c.rect(-u * 0.2, -u * 0.6, u * 0.16, u * 1.1);
        c.rect(u * 0.8, -u * 0.78, u * 0.16, u * 1.1);
        c.moveTo(-u * 0.2, -u * 0.6); c.lineTo(u * 0.96, -u * 0.9); c.lineTo(u * 0.96, -u * 0.58); c.lineTo(-u * 0.2, -u * 0.28); c.closePath();
      };
      blob(ctx, th, P, notes, white, lw, (c) => c.rect(-u * 1.2, u * 0.45, u * 2.4, u));
    } else if (name === 'gauge') {
      const cy = u * 0.32, R = u * 0.92;
      solid(ctx, th, P, (c) => { c.moveTo(-R, cy); c.arc(0, cy, R, PI, TAU); c.closePath(); }, white, {
        lw,
        extra: (c) => {
          c.lineWidth = u * 0.24; c.lineCap = 'butt';
          const band = (a0, a1, colr) => { c.strokeStyle = colr; c.beginPath(); c.arc(0, cy, R * 0.66, a0, a1); c.stroke(); };
          band(PI, PI * 1.36, I.land); band(PI * 1.36, PI * 1.66, I.gold); band(PI * 1.66, TAU, I.paint);
        },
      });
      const a = PI * 1.58, nx = Math.cos(a) * R * 0.72, ny = cy + Math.sin(a) * R * 0.72;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = P.ink; ctx.lineWidth = Math.max(2, u * 0.17);
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(nx, ny); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(0, cy, u * 0.16, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (name === 'medal') {
      const left = (c) => { c.moveTo(-u * 0.62, -u * 0.95); c.lineTo(-u * 0.16, -u * 0.95); c.lineTo(u * 0.18, -u * 0.1); c.lineTo(-u * 0.26, -u * 0.1); c.closePath(); };
      const right = (c) => { c.moveTo(u * 0.62, -u * 0.95); c.lineTo(u * 0.16, -u * 0.95); c.lineTo(-u * 0.18, -u * 0.1); c.lineTo(u * 0.26, -u * 0.1); c.closePath(); };
      solid(ctx, th, P, left, { c: I.ocean, s: I.oceanS }, { lw, shade: (c) => c.rect(-u, -u * 0.5, u * 2, u) });
      solid(ctx, th, P, right, { c: I.paint, s: I.paintS }, { lw, shade: (c) => c.rect(-u, -u * 0.5, u * 2, u) });
      solid(ctx, th, P, (c) => { c.moveTo(u * 0.56, u * 0.36); c.arc(0, u * 0.36, u * 0.56, 0, TAU); }, gold, {
        lw, shade: (c) => c.rect(u * 0.1, -u, u, u * 2),
        extra: (c) => { c.fillStyle = I.goldS; c.beginPath(); starPath(c, 0, u * 0.38, u * 0.3, u * 0.13); c.fill(); },
      });
    } else if (name === 'check') {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const tick = (c) => { c.moveTo(-u * 0.68, u * 0.02); c.lineTo(-u * 0.18, u * 0.56); c.lineTo(u * 0.74, -u * 0.6); };
      const wdt = u * 0.36;
      ctx.beginPath(); tick(ctx); ctx.strokeStyle = th.flat ? P.logo.ink : P.ink; ctx.lineWidth = wdt + Math.max(2.8, u * 0.3); ctx.stroke();
      ctx.beginPath(); tick(ctx); ctx.strokeStyle = I.white; ctx.lineWidth = wdt; ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  /* ------------------------------------------------------------------ the backdrop */
  function backdrop(ctx, th, t, o) {
    th = themeOf(th); o = o || NO;
    const A = art(), dim = c01(num(o.dim, 0.25));
    ctx.save();
    if (A && isFn(A.scene)) A.scene(ctx, th, num(t, 0), { fighters: false, walker: false });
    else { ctx.fillStyle = '#9ad8ff'; ctx.fillRect(0, 0, W, H); }
    if (dim > 0) { ctx.fillStyle = 'rgba(43,34,56,' + Math.round(dim * 1000) / 1000 + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    return true;
  }

  TWC.menuKit = Object.freeze({ COLOURS, FEEL, SLIDER, ICONS, colour, room, fit, button, round, panel, sliderTrack, sliderValue, slider, title, icon, backdrop });
})(globalThis);
