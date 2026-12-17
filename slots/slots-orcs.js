/* Tower slots (concept sheet 7): slots-orcs.js, the frame of the Orcs pack (TWC.orcsPack). Plan .plans/ltw-slots-orcs-pack.md,
   step 2 (contracts B, C and D). Checked by tools/check-orcs.mjs.
   A classic script, loaded by packs.html after slots-packs.js and before the three piece files (slots-orcs-fighters.js,
   slots-orcs-riders.js, slots-orcs-works.js), which register their drawers here. Loading it defines TWC.orcsPack and does nothing
   else: no canvas, no image, no timer, no storage, no window or document until a function is called. The pack is a pack made from
   pictures: install() draws the sheet and the icon into two canvases and hands them to TWC.slotsPacks.add, which reads the five
   colour squares and makes the background from them. Nothing here is part of the game's sync list.

   TWC.orcsPack = {
     ID 'orcs', NAME "D'Orks"  (the shown name is D'Orks, set 2026-12-14; the id and every code name stay orcs)
     C                the frozen palette (THE PALETTE below)
     LINE             12: the outline width of the figures, in sheet pixels (Toybox's weight on the Brute: the toy theme's lw 3 x 4.3)
     kit              the shared drawing helpers (THE KIT below)
     define(name, fn) registers the drawer of one drawing cell; name is a cell name of TWC.packPage.layout().cells (kind 'art') or
                      'icon'. Returns true; false (nothing kept) when name is not a non-empty string or fn is not a function. A second
                      define of the same name replaces the first. An unknown name is kept and listed by parts(); the check fails it.
     parts()          the names defined so far, in the order first defined, a fresh array
     missing()        the drawing cells of the layout, then 'icon', that have no drawer, a fresh array ([] without the pack page script
                      lists only 'icon' when it is missing)
     draw(ctx, part, o)  part 'sheet' (1536 x 2048) or 'icon' (256 x 256); returns true when drawn, false for another part, no context,
                      or (for 'sheet') no TWC.packPage. o is optional: { onError(name, error) } is told about a drawer that threw (the
                      drawing goes on with the next cell; the check uses it). The sheet: each colour cell is filled edge to edge with
                      C[its key], no outline; each drawing cell with a drawer is drawn as save, translate to the cell's top left,
                      beginPath, rect(0, 0, w, h), clip, the drawer, restore; a drawing cell with no drawer, the unused cells and the
                      background stay clear (no shadows, no ground, no words). The icon: save, beginPath, rect(0, 0, 256, 256), clip,
                      the drawer 'icon', restore.
     install()        makes a 1536 x 2048 and a 256 x 256 canvas with TWC.makeCanvas, draws 'sheet' and 'icon' into them and calls
                      TWC.slotsPacks.add({ id: 'orcs', name: "D'Orks", sheet, icon }). Returns 'orcs', or null when TWC.slotsPacks, the
                      pack page script or a canvas is missing (or add refuses). When the list already has 'orcs' it adds nothing and
                      returns 'orcs'.
   }

   A DRAWER is fn(ctx, c). The origin is the cell's top left and the drawing is clipped to the cell. c is a frozen plain object, all
   in pixels from the cell's top left:
     { name, w, h, feet, centre: { x, y }, hand, pivot, box: { x, y, w, h }, frame, stage, recoil }
     feet     the feet line's y (walkers, the Guard, the gate, the tower), else null (weapons, the dart)
     hand     { x, y } on an attack pose (the weapon hand's fist goes here), else null
     pivot    { x, y } on a weapon cell (the middle of the grip goes here; the weapon points straight up), else null
     box      the dotted box: 10% to 90% of the cell (a 256 cell: x 25.6, y 25.6, w 204.8, h 204.8)
     frame    1, 2 or 3 on walks, runs and stands (1 for tower_idle, 1 and 2 for the firing cells), else null
     stage    0 to 4 on the five gate cells, else null
     recoil   0, 1 and 0.5 on tower_idle, tower_fire_1, tower_fire_2, else null
   The icon's c is { name: 'icon', w: 256, h: 256, centre: { x: 128, y: 128 }, box: { x: 25.6, y: 25.6, w: 204.8, h: 204.8 } }.
   Rules for every drawer (contract C): leave the context as found (balanced save and restore, no leftover alpha, transform or clip);
   every number passed to the context finite; ink at least 8 px inside every edge of the cell, filling the dotted box the way
   Toybox does; walkers and the Guard stand with their soles on c.feet, centred on c.centre.x (the Grunt may sit right of it); an
   attack pose has no weapon and its weapon fist centred on c.hand; a weapon is drawn alone, straight up, the middle of its grip on
   c.pivot. Draw with the kit so the family looks like one family; whatever the kit lacks is drawn in the piece's own file.

   HOW THE GAME USES A CELL (restated from pack-page.js FIG, BODY, GATE_H and slots-packs.js drawUnit, drawGuard, drawGate, drawTower,
   drawDart; tools/check-orcs.mjs checks feet and the dart's tip against the layout). kit.GAME holds these numbers. s is sheet pixels a
   game unit: the game shrinks the cell by 1 / s.
     grunt    s 6.5, feet 198, dx 19: anchored at (128 + 19, 198); body centre 11 units (71.5 px) above the feet
     brute    s 4.3, feet 216; body centre 15 units (64.5 px) above      giant: as the Brute
     charger  s 5.5, feet 150; body centre 9 units (49.5 px) above; the top player's copy is flipped about the body centre (y 100.5)
     guard    s 4.8, feet 190; body centre 11 units (52.8 px) above
     gate     s 2.85, feet 204 in a 768 x 256 cell: the game's wall is 150 x 40 units, so 427.5 x 114 px, centred on x 384, from y 90
              to the feet line 204 (Toybox's wall sits there, its end towers a little wider and its flags above)
     tower    s 2.7, feet 219: anchored at (128, 219), the base point between the wheels
     dart     s 4.4: the tip at (128, 62); it flies tip first, so the dart points straight up from there
   A pose's lunge, the weapon's swing about c.hand, the swoosh, the crack and the jab are added by the game.

   THE PALETTE (contract D; the five squares are the reference's, exact; the rest measured and tuned by eye)
     you '#626d2a' youLight '#9ba84e' youDark '#344326' lane1 '#cc9e7b' bg '#737d50'    the five colour squares
     ink '#2c1c30'                                                                    every outline and the pupils
     skin    '#7fa845', skinLight '#a3c463', skinDark '#56772c'                       orc skin
     bone    '#f3e5c7', boneLight '#fff8e8', boneDark '#c9b28a'                       tusks, horns, crown, skulls, bones
     wood    '#734f40', woodLight '#a07558', woodDark '#4c3229'                       logs, shields, club, catapult (woodLight: shaved tips)
     iron    '#a79c9b', ironLight '#d2cac7', ironDark '#4e4558'                       helmets, bands, rims, blades
     leather '#5a3d2e', leatherLight '#7b5741', leatherDark '#3d2920'                 tunics, belts, boots, straps
     red     '#b23a2e', redLight '#d45a45', redDark '#7a2520'                         cape, banners, the plume, the dart's feathers
     wolf    '#897f83', wolfLight '#aea5a8', wolfDark '#5d5458'                       the wolf
     rock    '#9e8d83', rockLight '#beb0a6', rockDark '#6c5f58'                       the catapult's rock, rubble
     eye '#fff4dc' (eye whites, the skull on a banner), wolfEye '#e0302a' (the wolf's red eyes), rope '#c9a36b' (a wrapped grip),
     streak '#b9b2b4' (speed and motion lines)
   Wherever a helper takes a colour it takes a palette key ('wood') or a colour string ('#123456'); an unknown key draws in
   kit.MISSING (magenta), which the check refuses.

   THE KIT (coordinates are sheet pixels in the drawer's own space; every size has a default; o is always optional). lw is a factor
   on LINE: the outline is LINE x lw px. Helpers that take a size pick lw from it (a small shape gets a thinner outline); pass o.lw to
   set it. Inside a scaled space (kit.at with a scale k) an outline grows with k, so pass lw / k to keep the sheet weight (the widths
   given to kit.line and kit.thick are in the current space too, so they grow with k as well). Every
   helper leaves the context as it found it (it may leave a path behind, as a canvas does; the next helper begins its own).
     kit.col(colour)                          a palette key or a colour string -> the colour string (unknown key: kit.MISSING)
     kit.GAME                                 the anchor numbers above, frozen
     kit.path.circle(ctx, x, y, r) / .ellipse(ctx, x, y, rx, ry, rot 0) / .rrect(ctx, x, y, w, h, r) / .poly(ctx, pts, open false)
       / .blob(ctx, pts) / .curve(ctx, pts)   add to the current path only (no beginPath, no paint). pts is [[x, y], ...],
                                              [{ x, y }, ...] or [x0, y0, x1, y1, ...]. blob: a smooth closed shape with the points as
                                              its corners' pull (the curve runs through the middles of the sides); curve: a smooth
                                              open line from the first point to the last, pulled by the ones between
     kit.outline(ctx, fill, o)                paints the current path: fills it with fill (null or false: no fill), then strokes it
                                              in C.ink (o.stroke: another colour) at LINE x lw with round joins and caps. o { lw 1,
                                              noFill, noStroke, alpha 1 }
     kit.shape(ctx, fill, build, o)           beginPath, build(ctx), kit.outline(ctx, fill, o): the outlined-shape helper
     kit.circle(ctx, x, y, r, fill, o)        an outlined circle. o as outline
     kit.ellipse(ctx, x, y, rx, ry, fill, o)  an outlined ellipse; o.rot turns it (radians)
     kit.rrect(ctx, x, y, w, h, r, fill, o)   an outlined rounded rectangle, top left x, y
     kit.poly(ctx, pts, fill, o)              an outlined polygon (round corners from the round joins)
     kit.blob(ctx, pts, fill, o)              an outlined smooth closed shape (path.blob): bodies, capes, rocks
     kit.union(ctx, fill, builds, o)          several shapes as one outlined shape with no lines where they overlap: every build
                                              (a function (ctx) that adds to the path) stroked in ink at 2 x LINE x lw, then every
                                              build filled. The outside line is LINE x lw wide, so the shape looks LINE x lw / 2
                                              bigger than with outline. o { lw 1 }
     kit.line(ctx, pts, colour, width, o)     a plain stroked line, round caps and joins, no outline: brows, cracks, grain, mouths,
                                              speed lines. o { smooth false (path.curve), alpha 1 }
     kit.thick(ctx, pts, fill, width, o)      a chunky outlined line (as the engine's chunk): ink at width + 2 x LINE x lw, then fill
                                              at width. Limbs, straps, handles, ropes, the catapult's beams. o { lw 1, smooth false }
     kit.at(ctx, x, y, angle, k, fn)          save, translate(x, y), rotate(angle 0), scale(k 1), fn(ctx), restore (always)
     kit.mirror(ctx, cx, fn)                  fn(ctx, 1), then fn(ctx, -1) flipped about the upright line x = cx: draw the right half
                                              (x > cx) once and get both. Both calls are balanced. The second argument is the side
                                              (1 right, -1 left): a shift of d x side inside fn moves both halves the same way
     kit.orcHead(ctx, x, y, size, o)          an orc head centred on x, y; size is the head's width without the ears (it is about
                                              as tall). Suggested sizes: Grunt 100 to 120, Brute and warchief 110 to 130, Guard 90
                                              to 110, the rider 44 to 60, the icon 120 to 140. Drawn back to front: horns, ears,
                                              head, face, helmet, crown. o {
                                                lw          outline factor, default size / 110 kept within 0.4 to 1
                                                ears 1      ear length (0 or false: none); pointed, out to the sides and a little up
                                                tusks 1     tusk length (0 or false: none); two bone tusks rising from the lower jaw
                                                brow 1      how angry the brows slant (0 flat, 1 fully angry; false: no brows)
                                                eyes 'open' 'open' (whites and pupils), 'slit' (two ink lines), 'red' (red whites)
                                                look        { x, y } pupils' shift, -1 to 1 (default { x: 0, y: 0 })
                                                mouth 'frown'  'frown', 'grim' (straight) or 'roar' (open, dark, tusks on the jaw)
                                                horns 0     true or a length (1 the Brute's): two big bone horns curving up and out
                                                crown false true: the warchief's bone crown on the head with a small skull at its centre
                                                helmet false  true or { spike true, cheeks true, plume false | 'up' | 'down' }: an iron
                                                            dome with a centre ridge, a riveted rim on the brows, a centre spike, cheek
                                                            guards (front view only) and a red plume (up: a tuft rising and leaning;
                                                            down: a crest trailing back toward the neck, for a head seen from behind)
                                                back false  true: seen from behind (no face, no cheek guards; the helmet rim sits lower)
                                                skin 'skin', skinLight 'skinLight', skinDark 'skinDark'  the three skin tones
                                              }
     kit.skull(ctx, x, y, size, o)            a bone skull centred on x, y, size wide (cranium, jaw, dark eye holes, nose, teeth).
                                              o { lw size / 90 within 0.25 to 1, fill 'bone' }. Belt skull about 34, crown skull
                                              about 0.45 of the head size, banner skull 40 to 60
     kit.bone(ctx, x1, y1, x2, y2, width, o)  a bone from x1, y1 to x2, y2: a shaft width wide and two round knobs at each end. o {
                                              lw width / 30 within 0.35 to 1, knob 1 (knob size), fill 'bone' }
     kit.log(ctx, x, base, w, h, o)           a sharpened upright log: x its middle, base its bottom, w wide, h tall with the point;
                                              the shaved point is woodLight, two grain lines woodDark. o { lw w / 40 within 0.4 to 1,
                                              tip w x 0.8 (point height), angle 0 (turns it about x, base: PI / 2 lies it to the
                                              right), chip false (true: the point chipped off on its right), broken false (true:
                                              snapped, a jagged top at the full height and no point), knot false, grain true,
                                              fill 'wood' }
     kit.plank(ctx, x, y, w, h, o)            a wooden plank, top left x, y, grain along its long side, a nail near each end. o { lw
                                              min(w, h) / 40 within 0.4 to 1, angle 0 (about its centre), nails true, fill 'wood' }
     kit.band(ctx, x, y, w, h, o)             an iron band (strap, rim, hoop), top left x, y, a light line on top and rivets along it.
                                              o { lw h / 30 within 0.35 to 1, angle 0 (about its centre), rivets (count; default one
                                              for about every 2.2 x h, at least 2; 0: none), fill 'iron' }
     kit.stud(ctx, x, y, r, o)                a round iron stud or rivet head with a glint. o { lw r / 12 within 0.25 to 0.6,
                                              fill 'iron' }
     kit.fist(ctx, x, y, r, o)                a round green fist with two knuckle lines. o { lw r / 30 within 0.4 to 1, skin 'skin' }
     kit.boot(ctx, x, y, w, h, o)             a leather boot, x its middle, y the sole (put it on c.feet), w wide, h tall, with a
                                              dark sole line. o { lw w / 40 within 0.4 to 1, fill 'leather' }
     kit.MISSING                              '#ff00ff', the colour of an unknown key
*/
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2;
  const ID = 'orcs', NAME = 'D\'Orks';
  const SHEET = { w: 1536, h: 2048 }, ICON = { w: 256, h: 256 };
  const LINE = 12;
  const MISSING = '#ff00ff';
  const BOX = 0.1;                                    // the dotted box: 10% to 90% of a cell

  /* ------------------------------------------------------------------ the palette */
  const C = Object.freeze({
    you: '#626d2a', youLight: '#9ba84e', youDark: '#344326', lane1: '#cc9e7b', bg: '#737d50',
    ink: '#2c1c30',
    skin: '#7fa845', skinLight: '#a3c463', skinDark: '#56772c',
    bone: '#f3e5c7', boneLight: '#fff8e8', boneDark: '#c9b28a',
    wood: '#734f40', woodLight: '#a07558', woodDark: '#4c3229',
    iron: '#a79c9b', ironLight: '#d2cac7', ironDark: '#4e4558',
    leather: '#5a3d2e', leatherLight: '#7b5741', leatherDark: '#3d2920',
    red: '#b23a2e', redLight: '#d45a45', redDark: '#7a2520',
    wolf: '#897f83', wolfLight: '#aea5a8', wolfDark: '#5d5458',
    rock: '#9e8d83', rockLight: '#beb0a6', rockDark: '#6c5f58',
    eye: '#fff4dc', wolfEye: '#e0302a', rope: '#c9a36b', streak: '#b9b2b4',
  });

  // The anchor numbers of the game (see the header), frozen.
  const GAME = deepFreeze({
    grunt: { s: 6.5, feet: 198, dx: 19, body: 11 },
    brute: { s: 4.3, feet: 216, dx: 0, body: 15 },
    giant: { s: 4.3, feet: 216, dx: 0, body: 15 },
    charger: { s: 5.5, feet: 150, dx: 0, body: 9 },
    guard: { s: 4.8, feet: 190, dx: 0, body: 11 },
    gate: { s: 2.85, feet: 204, wall: { w: 150, h: 40 } },
    tower: { s: 2.7, feet: 219 },
    dart: { s: 4.4, tip: { x: 128, y: 62 } },
  });

  /* ------------------------------------------------------------------ small helpers */
  function deepFreeze(o) { for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') deepFreeze(o[k]); return Object.freeze(o); }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function obj(o) { return o && typeof o === 'object' ? o : {}; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pos(v, d) { const n = num(v, d); return n > 0 ? n : d; }
  function col(k) {
    if (typeof k !== 'string' || !k) return MISSING;
    if (Object.prototype.hasOwnProperty.call(C, k)) return C[k];
    if (/^#[0-9a-f]{3,8}$/i.test(k) || /^rgba?\(/i.test(k)) return k;
    return MISSING;
  }
  // The outline factor: o.lw when it is a positive number, else d.
  function lwOf(o, d) { const v = num(o && o.lw, d); return v > 0 ? v : d; }
  // Points as [[x, y], ...] from [[x, y]], [{ x, y }] or a flat list.
  function pts(p) {
    const out = [];
    if (!Array.isArray(p)) return out;
    if (p.length && typeof p[0] === 'number') {
      for (let i = 0; i + 1 < p.length; i += 2) out.push([num(p[i], 0), num(p[i + 1], 0)]);
    } else {
      for (const q of p) {
        if (Array.isArray(q)) out.push([num(q[0], 0), num(q[1], 0)]);
        else if (q && typeof q === 'object') out.push([num(q.x, 0), num(q.y, 0)]);
      }
    }
    return out;
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  /* ------------------------------------------------------------------ paths (add to the current path) */
  const path = {
    circle(ctx, x, y, r) {
      x = num(x, 0); y = num(y, 0); r = Math.max(0, num(r, 0));
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
    },
    ellipse(ctx, x, y, rx, ry, rot) {
      x = num(x, 0); y = num(y, 0); rx = Math.max(0, num(rx, 0)); ry = Math.max(0, num(ry, 0)); rot = num(rot, 0);
      ctx.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx); ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    },
    rrect(ctx, x, y, w, h, r) {
      x = num(x, 0); y = num(y, 0); w = num(w, 0); h = num(h, 0);
      if (w < 0) { x += w; w = -w; }
      if (h < 0) { y += h; h = -h; }
      r = clamp(num(r, 0), 0, Math.min(w, h) / 2);
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    },
    poly(ctx, p, open) {
      const q = pts(p);
      if (!q.length) return;
      ctx.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
      if (!open) ctx.closePath();
    },
    blob(ctx, p) {
      const q = pts(p), n = q.length;
      if (n < 3) { path.poly(ctx, q); return; }
      const s = mid(q[n - 1], q[0]);
      ctx.moveTo(s[0], s[1]);
      for (let i = 0; i < n; i++) {
        const m = mid(q[i], q[(i + 1) % n]);
        ctx.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]);
      }
      ctx.closePath();
    },
    curve(ctx, p) {
      const q = pts(p), n = q.length;
      if (!n) return;
      ctx.moveTo(q[0][0], q[0][1]);
      if (n === 1) return;
      if (n === 2) { ctx.lineTo(q[1][0], q[1][1]); return; }
      for (let i = 1; i < n - 2; i++) {
        const m = mid(q[i], q[i + 1]);
        ctx.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]);
      }
      ctx.quadraticCurveTo(q[n - 2][0], q[n - 2][1], q[n - 1][0], q[n - 1][1]);
    },
  };

  /* ------------------------------------------------------------------ painting */
  function outline(ctx, fill, o) {
    o = obj(o);
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= clamp(num(o.alpha, 1), 0, 1);
    if (fill != null && fill !== false && !o.noFill) { ctx.fillStyle = col(fill); ctx.fill(); }
    if (!o.noStroke) {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = col(o.stroke || 'ink');
      ctx.lineWidth = LINE * lwOf(o, 1);
      ctx.stroke();
    }
    ctx.restore();
  }
  function shape(ctx, fill, build, o) {
    ctx.beginPath();
    if (typeof build === 'function') build(ctx);
    outline(ctx, fill, o);
  }
  function circle(ctx, x, y, r, fill, o) { shape(ctx, fill, (c) => path.circle(c, x, y, r), o); }
  function ellipse(ctx, x, y, rx, ry, fill, o) { shape(ctx, fill, (c) => path.ellipse(c, x, y, rx, ry, obj(o).rot), o); }
  function rrect(ctx, x, y, w, h, r, fill, o) { shape(ctx, fill, (c) => path.rrect(c, x, y, w, h, r), o); }
  function poly(ctx, p, fill, o) { shape(ctx, fill, (c) => path.poly(c, p), o); }
  function blob(ctx, p, fill, o) { shape(ctx, fill, (c) => path.blob(c, p), o); }
  function union(ctx, fill, builds, o) {
    o = obj(o);
    const list = (Array.isArray(builds) ? builds : [builds]).filter((b) => typeof b === 'function');
    if (!list.length) return;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = col(o.stroke || 'ink'); ctx.lineWidth = 2 * LINE * lwOf(o, 1);
    for (const b of list) { ctx.beginPath(); b(ctx); ctx.stroke(); }
    ctx.fillStyle = col(fill);
    for (const b of list) { ctx.beginPath(); b(ctx); ctx.fill(); }
    ctx.restore();
  }
  function line(ctx, p, colour, width, o) {
    o = obj(o);
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= clamp(num(o.alpha, 1), 0, 1);
    ctx.beginPath();
    if (o.smooth) path.curve(ctx, p); else path.poly(ctx, p, true);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = col(colour); ctx.lineWidth = pos(width, 4);
    ctx.stroke();
    ctx.restore();
  }
  function thick(ctx, p, fill, width, o) {
    o = obj(o);
    const w = pos(width, 16);
    ctx.save();
    ctx.beginPath();
    if (o.smooth) path.curve(ctx, p); else path.poly(ctx, p, true);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = col(o.stroke || 'ink'); ctx.lineWidth = w + 2 * LINE * lwOf(o, 1); ctx.stroke();
    ctx.strokeStyle = col(fill); ctx.lineWidth = w; ctx.stroke();
    ctx.restore();
  }
  function at(ctx, x, y, angle, k, fn) {
    ctx.save();
    try {
      ctx.translate(num(x, 0), num(y, 0));
      const a = num(angle, 0), s = num(k, 1);
      if (a) ctx.rotate(a);
      if (s !== 1 && s > 0) ctx.scale(s, s);
      if (typeof fn === 'function') fn(ctx);
    } finally { ctx.restore(); }
  }
  function mirror(ctx, cx, fn) {
    if (typeof fn !== 'function') return;
    cx = num(cx, 0);
    ctx.save();
    try { fn(ctx, 1); } finally { ctx.restore(); }
    ctx.save();
    try { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); fn(ctx, -1); } finally { ctx.restore(); }
  }

  /* ------------------------------------------------------------------ the orc head */
  // Drawn in head units: the head is 2 wide (x -1 to 1) and about 2 tall (y -0.95 to 1), centre 0, 0; one unit is size / 2 px.
  const HEAD = [[0, -0.98], [0.66, -0.92], [1.0, -0.42], [1.04, 0.18], [0.86, 0.7], [0.42, 0.98], [-0.42, 0.98], [-0.86, 0.7],
    [-1.04, 0.18], [-1.0, -0.42], [-0.66, -0.92]];
  function orcHead(ctx, x, y, size, o) {
    o = obj(o);
    size = Math.max(4, num(size, 110));
    const r = size / 2;
    const lw = lwOf(o, clamp(size / 110, 0.4, 1));
    const u = lw / r;                                  // an outline factor that gives LINE x lw px inside the head's scale
    const skin = o.skin || 'skin', skinLight = o.skinLight || 'skinLight', skinDark = o.skinDark || 'skinDark';
    const ears = o.ears === false ? 0 : Math.max(0, num(o.ears, 1));
    const tusks = o.tusks === false ? 0 : Math.max(0, num(o.tusks, 1));
    const brow = o.brow === false ? null : clamp(num(o.brow, 1), 0, 1);
    const horns = o.horns === true ? 1 : Math.max(0, num(o.horns, 0));
    const helmet = o.helmet ? (typeof o.helmet === 'object' ? o.helmet : {}) : null;
    const back = o.back === true;
    const look = obj(o.look), lx = clamp(num(look.x, 0), -1, 1), ly = clamp(num(look.y, 0), -1, 1);
    const mouth = o.mouth === 'roar' || o.mouth === 'grim' ? o.mouth : 'frown';
    const eyes = o.eyes === 'slit' || o.eyes === 'red' ? o.eyes : 'open';
    at(ctx, x, y, 0, r, () => {
      // horns, behind the head: from the top of the head, curving out and up
      if (horns > 0) {
        mirror(ctx, 0, () => {
          const h = horns;
          shape(ctx, 'bone', (c) => {
            c.moveTo(0.5, -0.8);
            c.quadraticCurveTo(0.62 + 0.5 * h, -0.78 - 0.3 * h, 0.86 + 0.36 * h, -0.66 - 0.98 * h);
            c.quadraticCurveTo(1.0 + 0.72 * h, -0.62 - 0.36 * h, 0.98, -0.4);
            c.closePath();
          }, { lw: u });
          line(ctx, [[0.8 + 0.28 * h, -0.78 - 0.22 * h], [0.98 + 0.34 * h, -0.62 - 0.2 * h]], 'boneDark', 0.07);
          line(ctx, [[0.86 + 0.24 * h, -0.98 - 0.38 * h], [1.0 + 0.3 * h, -0.86 - 0.4 * h]], 'boneDark', 0.06);
        });
      }
      // ears, behind the head: pointed, out to the sides and a little up
      if (ears > 0) {
        mirror(ctx, 0, () => {
          const e = ears;
          shape(ctx, skin, (c) => {
            c.moveTo(0.7, -0.5);
            c.quadraticCurveTo(0.95 + 0.45 * e, -0.62 - 0.12 * e, 0.92 + 0.78 * e, -0.62 - 0.22 * e);
            c.quadraticCurveTo(0.98 + 0.42 * e, -0.05, 0.82, 0.18);
            c.closePath();
          }, { lw: u });
          shape(ctx, skinDark, (c) => {
            c.moveTo(0.92, -0.36);
            c.quadraticCurveTo(1.0 + 0.32 * e, -0.48 - 0.1 * e, 0.9 + 0.6 * e, -0.56 - 0.18 * e);
            c.quadraticCurveTo(0.98 + 0.26 * e, -0.12, 0.92, 0.02);
            c.closePath();
          }, { noStroke: true });
        });
      }
      // the head
      blob(ctx, HEAD, skin, { lw: u });
      if (back) {
        // the nape: a darker band low on the back of the head
        shape(ctx, skinDark, (c) => { c.moveTo(-0.62, 0.62); c.quadraticCurveTo(0, 0.86, 0.62, 0.62); c.quadraticCurveTo(0.5, 0.9, 0, 0.94); c.quadraticCurveTo(-0.5, 0.9, -0.62, 0.62); c.closePath(); }, { noStroke: true });
        blob(ctx, HEAD, null, { lw: u });
      } else {
        // a shine on the forehead
        ellipse(ctx, -0.46, -0.56, 0.2, 0.11, skinLight, { rot: -0.55, noStroke: true });
        // eyes, under the brows
        mirror(ctx, 0, (_c, side) => {
          if (eyes === 'slit') { line(ctx, [[0.18, -0.08], [0.52, -0.14]], 'ink', 0.1); return; }
          ellipse(ctx, 0.36, -0.1, 0.19, 0.15, eyes === 'red' ? 'wolfEye' : 'eye', { lw: u * 0.45 });
          const px = 0.33 + 0.06 * lx * side, py = -0.07 + 0.06 * ly;   // side: the flipped half moves its pupil the other way, so both look alike
          circle(ctx, px, py, 0.085, 'ink', { noStroke: true });
          circle(ctx, px - 0.025 * side, py - 0.03, 0.03, 'eye', { noStroke: true });
        });
        // brows: a dark ridge slanting down to the middle
        if (brow !== null) {
          mirror(ctx, 0, () => {
            const inner = -0.2 + 0.13 * brow, outer = -0.34 - 0.08 * brow;
            thick(ctx, [[0.08, inner], [0.64, outer]], skinDark, 0.13, { lw: u * 0.8 });
          });
        }
        // nose and nostrils
        ellipse(ctx, 0, 0.2, 0.15, 0.1, skinDark, { noStroke: true });
        circle(ctx, -0.06, 0.23, 0.035, 'ink', { noStroke: true });
        circle(ctx, 0.06, 0.23, 0.035, 'ink', { noStroke: true });
        // mouth, then the tusks over it
        let tuskY = 0.6;
        if (mouth === 'roar') {
          blob(ctx, [[-0.4, 0.44], [0.4, 0.44], [0.34, 0.84], [-0.34, 0.84]], 'ink', { noStroke: true });
          ellipse(ctx, 0, 0.72, 0.15, 0.06, 'redDark', { noStroke: true });
          tuskY = 0.78;
        } else if (mouth === 'grim') {
          line(ctx, [[-0.32, 0.54], [0.32, 0.54]], 'ink', 0.075);
        } else {
          line(ctx, [[-0.34, 0.6], [0, 0.44], [0.34, 0.6]], 'ink', 0.075, { smooth: true });
        }
        if (tusks > 0) {
          mirror(ctx, 0, () => {
            const t = tusks, bx = 0.3;
            poly(ctx, [[bx - 0.1 * t, tuskY + 0.05], [bx + 0.03 + 0.04 * t, tuskY - 0.36 * t], [bx + 0.11 * t, tuskY + 0.04]], 'bone', { lw: u * 0.55 });
          });
        }
      }
      // the helmet
      if (helmet) {
        const brimY = back ? 0.06 : -0.27;
        if (helmet.spike !== false) poly(ctx, [[-0.16, -0.9], [0, -1.56], [0.16, -0.9]], 'iron', { lw: u * 0.8 });
        if (helmet.plume === 'up' || helmet.plume === true) {
          blob(ctx, [[-0.12, -0.9], [0.14, -0.94], [0.42, -1.42], [0.18, -1.82], [-0.12, -1.5]], 'red', { lw: u * 0.8 });
          line(ctx, [[0.02, -0.98], [0.16, -1.4], [0.12, -1.62]], 'redDark', 0.08, { smooth: true });
        }
        shape(ctx, 'iron', (c) => { c.moveTo(-1.08, brimY); c.bezierCurveTo(-1.1, -1.28, 1.1, -1.28, 1.08, brimY); c.closePath(); }, { lw: u });
        ellipse(ctx, -0.5, -0.62, 0.24, 0.1, 'ironLight', { rot: -0.6, noStroke: true });
        line(ctx, [[0, -0.97], [0, brimY - 0.08]], 'ironDark', 0.1);
        if (helmet.plume === 'down') {
          blob(ctx, [[-0.16, -1.02], [0.16, -1.02], [0.24, -0.4], [0.12, 0.3], [0, 0.62], [-0.12, 0.3], [-0.24, -0.4]], 'red', { lw: u * 0.8 });
          line(ctx, [[0, -0.9], [0, 0.4]], 'redDark', 0.08);
        }
        rrect(ctx, -1.14, brimY - 0.1, 2.28, 0.22, 0.08, 'iron', { lw: u * 0.8 });
        for (const rx of [-0.8, -0.4, 0.4, 0.8]) circle(ctx, rx, brimY + 0.01, 0.045, 'ironDark', { noStroke: true });
        if (helmet.cheeks !== false && !back) {
          mirror(ctx, 0, () => {
            poly(ctx, [[0.76, brimY + 0.08], [1.08, brimY + 0.08], [1.0, 0.52], [0.72, 0.4]], 'iron', { lw: u * 0.8 });
            circle(ctx, 0.9, 0.12, 0.045, 'ironDark', { noStroke: true });
          });
        }
      }
      // the warchief's bone crown, a small skull at its centre
      if (o.crown) {
        poly(ctx, [[-0.62, -0.74], [-0.66, -1.24], [-0.46, -1.0], [-0.3, -1.34], [-0.16, -1.0], [0, -1.3], [0.16, -1.0], [0.3, -1.34],
          [0.46, -1.0], [0.66, -1.24], [0.62, -0.74]], 'bone', { lw: u * 0.8 });
        line(ctx, [[-0.56, -0.86], [0.56, -0.86]], 'boneDark', 0.06);
        skull(ctx, 0, -0.94, 0.46, { lw: u * 0.6 });
      }
    });
  }

  /* ------------------------------------------------------------------ skull, bone */
  function skull(ctx, x, y, size, o) {
    o = obj(o);
    size = Math.max(1, num(size, 40));
    const lw = lwOf(o, clamp(size / 90, 0.25, 1)), u = lw / size;
    at(ctx, x, y, 0, size, () => {
      union(ctx, o.fill || 'bone', [(c) => path.ellipse(c, 0, -0.08, 0.5, 0.45, 0), (c) => path.rrect(c, -0.3, 0.12, 0.6, 0.34, 0.1)], { lw: u });
      ellipse(ctx, -0.19, -0.06, 0.13, 0.14, 'ink', { noStroke: true });
      ellipse(ctx, 0.19, -0.06, 0.13, 0.14, 'ink', { noStroke: true });
      poly(ctx, [[-0.06, 0.2], [0.06, 0.2], [0, 0.1]], 'ink', { noStroke: true });
      for (const tx of [-0.12, 0, 0.12]) line(ctx, [[tx, 0.3], [tx, 0.44]], 'ink', 0.05);
    });
  }
  function bone(ctx, x1, y1, x2, y2, width, o) {
    o = obj(o);
    x1 = num(x1, 0); y1 = num(y1, 0); x2 = num(x2, 0); y2 = num(y2, 0);
    const w = Math.max(1, num(width, 24));
    const lw = lwOf(o, clamp(w / 30, 0.35, 1));
    const len = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    const kr = 0.48 * w * Math.max(0.2, num(o.knob, 1)), off = 0.42 * w;
    at(ctx, x1, y1, a, 1, () => {
      union(ctx, o.fill || 'bone', [
        (c) => path.rrect(c, 0, -w / 2, len, w, w * 0.2),
        (c) => path.circle(c, 0, -off, kr), (c) => path.circle(c, 0, off, kr),
        (c) => path.circle(c, len, -off, kr), (c) => path.circle(c, len, off, kr),
      ], { lw });
      if (len > 2 * kr) line(ctx, [[kr * 1.1, w * 0.22], [len - kr * 1.1, w * 0.22]], 'boneDark', Math.max(1, w * 0.12));
    });
  }

  /* ------------------------------------------------------------------ wood and iron */
  function logPath(ctx, hw, h, tipH, rb, o) {
    const top = -h, sh = top + tipH;
    if (o.broken) {
      ctx.moveTo(-hw, top + 0.12 * hw * 2);
      ctx.lineTo(-hw * 0.5, top - 0.1 * hw * 2); ctx.lineTo(-hw * 0.1, top + 0.16 * hw * 2);
      ctx.lineTo(hw * 0.35, top - 0.16 * hw * 2); ctx.lineTo(hw * 0.6, top + 0.06 * hw * 2); ctx.lineTo(hw, top - 0.02 * hw * 2);
    } else if (o.chip) {
      ctx.moveTo(-hw, sh); ctx.lineTo(-hw * 0.22, top + tipH * 0.22); ctx.lineTo(hw * 0.12, top + tipH * 0.5);
      ctx.lineTo(hw * 0.42, top + tipH * 0.42); ctx.lineTo(hw, sh);
    } else {
      ctx.moveTo(-hw, sh); ctx.lineTo(0, top); ctx.lineTo(hw, sh);
    }
    ctx.lineTo(hw, -rb); ctx.quadraticCurveTo(hw, 0, hw - rb, 0);
    ctx.lineTo(-hw + rb, 0); ctx.quadraticCurveTo(-hw, 0, -hw, -rb);
    ctx.closePath();
  }
  function log(ctx, x, base, w, h, o) {
    o = obj(o);
    w = Math.max(2, num(w, 44)); h = Math.max(2, num(h, 160));
    const lw = lwOf(o, clamp(w / 40, 0.4, 1)), fill = o.fill || 'wood';
    const hw = w / 2, rb = Math.min(hw, w * 0.18);
    const tipH = o.broken ? 0 : clamp(num(o.tip, w * 0.8), 0, h * 0.9);
    const top = -h, sh = top + tipH;
    at(ctx, x, base, num(o.angle, 0), 1, () => {
      shape(ctx, fill, (c) => logPath(c, hw, h, tipH, rb, o), { noStroke: true });
      // the shaved point, or the light splinters of a break
      if (o.broken) {
        poly(ctx, [[-hw, top + 0.24 * hw], [-hw * 0.5, top - 0.2 * hw], [-hw * 0.1, top + 0.32 * hw], [hw * 0.35, top - 0.32 * hw],
          [hw * 0.6, top + 0.12 * hw], [hw, top - 0.04 * hw], [hw, top + 0.5 * hw], [-hw, top + 0.6 * hw]], 'woodLight', { noStroke: true });
        line(ctx, [[-hw * 0.5, top + 0.5 * hw], [-hw * 0.1, top + 0.32 * hw * 1.6], [hw * 0.35, top + 0.4 * hw]], 'woodDark', Math.max(1.5, w * 0.05));
      } else if (tipH > 0) {
        const zz = [[hw, sh + 0.1 * w], [hw * 0.35, sh - 0.02 * w], [-hw * 0.2, sh + 0.12 * w], [-hw, sh + 0.02 * w]];
        if (o.chip) poly(ctx, [[-hw * 0.22, top + tipH * 0.22], [hw * 0.12, top + tipH * 0.5], [hw * 0.42, top + tipH * 0.42], [hw, sh]].concat(zz), 'woodLight', { noStroke: true });
        else poly(ctx, [[0, top], [hw, sh]].concat(zz), 'woodLight', { noStroke: true });
        line(ctx, zz, 'woodDark', Math.max(1.5, LINE * lw * 0.4));
      }
      // grain and a knot
      if (o.grain !== false && h - tipH > w * 0.9) {
        const y0 = sh + w * 0.35, y1 = -Math.max(rb, w * 0.2);
        line(ctx, [[-hw * 0.38, y0], [-hw * 0.38, y0 + (y1 - y0) * 0.62]], 'woodDark', Math.max(1.5, w * 0.06));
        line(ctx, [[hw * 0.3, y0 + (y1 - y0) * 0.3], [hw * 0.3, y1]], 'woodDark', Math.max(1.5, w * 0.06));
      }
      if (o.knot) ellipse(ctx, hw * 0.05, sh + (h - tipH) * 0.55, w * 0.12, w * 0.08, 'woodDark', { noStroke: true });
      shape(ctx, null, (c) => logPath(c, hw, h, tipH, rb, o), { lw });
    });
  }
  function plank(ctx, x, y, w, h, o) {
    o = obj(o);
    x = num(x, 0); y = num(y, 0); w = Math.max(2, num(w, 120)); h = Math.max(2, num(h, 30));
    const m = Math.min(w, h), lw = lwOf(o, clamp(m / 40, 0.4, 1)), r = m * 0.12;
    at(ctx, x + w / 2, y + h / 2, num(o.angle, 0), 1, () => {
      rrect(ctx, -w / 2, -h / 2, w, h, r, o.fill || 'wood', { noStroke: true });
      const gw = Math.max(1.5, m * 0.06);
      if (w >= h) {
        line(ctx, [[-w / 2 + m * 0.5, -h * 0.16], [w * 0.12, -h * 0.16]], 'woodDark', gw);
        line(ctx, [[-w * 0.05, h * 0.2], [w / 2 - m * 0.5, h * 0.2]], 'woodDark', gw);
      } else {
        line(ctx, [[-w * 0.16, -h / 2 + m * 0.5], [-w * 0.16, h * 0.12]], 'woodDark', gw);
        line(ctx, [[w * 0.2, -h * 0.05], [w * 0.2, h / 2 - m * 0.5]], 'woodDark', gw);
      }
      if (o.nails !== false) {
        const d = (Math.max(w, h) / 2) - m * 0.32, nr = Math.max(1.2, m * 0.07);
        if (w >= h) { circle(ctx, -d, 0, nr, 'ironDark', { noStroke: true }); circle(ctx, d, 0, nr, 'ironDark', { noStroke: true }); }
        else { circle(ctx, 0, -d, nr, 'ironDark', { noStroke: true }); circle(ctx, 0, d, nr, 'ironDark', { noStroke: true }); }
      }
      rrect(ctx, -w / 2, -h / 2, w, h, r, null, { lw });
    });
  }
  function band(ctx, x, y, w, h, o) {
    o = obj(o);
    x = num(x, 0); y = num(y, 0); w = Math.max(2, num(w, 160)); h = Math.max(2, num(h, 18));
    const lw = lwOf(o, clamp(h / 30, 0.35, 1));
    at(ctx, x + w / 2, y + h / 2, num(o.angle, 0), 1, () => {
      rrect(ctx, -w / 2, -h / 2, w, h, h * 0.25, o.fill || 'iron', { noStroke: true });
      if (w > h * 1.2) line(ctx, [[-w / 2 + h * 0.45, -h * 0.2], [w / 2 - h * 0.45, -h * 0.2]], 'ironLight', Math.max(1, h * 0.14));
      const n = o.rivets === 0 ? 0 : Math.max(2, Math.round(num(o.rivets, Math.round(w / (h * 2.2)))));
      if (n > 0 && w > h * 1.4) {
        const x0 = -w / 2 + h * 0.6, span = w - h * 1.2;
        for (let i = 0; i < n; i++) circle(ctx, x0 + (n === 1 ? span / 2 : (span * i) / (n - 1)), h * 0.06, Math.max(1, h * 0.16), 'ironDark', { noStroke: true });
      }
      rrect(ctx, -w / 2, -h / 2, w, h, h * 0.25, null, { lw });
    });
  }
  function stud(ctx, x, y, r, o) {
    o = obj(o);
    r = Math.max(0.5, num(r, 6));
    circle(ctx, x, y, r, o.fill || 'iron', { lw: lwOf(o, clamp(r / 12, 0.25, 0.6)) });
    circle(ctx, num(x, 0) - r * 0.32, num(y, 0) - r * 0.32, r * 0.3, 'ironLight', { noStroke: true });
  }
  function fist(ctx, x, y, r, o) {
    o = obj(o);
    x = num(x, 0); y = num(y, 0); r = Math.max(1, num(r, 22));
    const skin = o.skin || 'skin';
    circle(ctx, x, y, r, skin, { lw: lwOf(o, clamp(r / 30, 0.4, 1)) });
    const dark = skin === 'skin' ? 'skinDark' : skin + 'Dark';
    const w = Math.max(1.2, r * 0.12);
    line(ctx, [[x - r * 0.5, y - r * 0.12], [x - r * 0.05, y - r * 0.3]], col(dark) === MISSING ? 'skinDark' : dark, w);
    line(ctx, [[x - r * 0.38, y + r * 0.22], [x + r * 0.08, y + r * 0.06]], col(dark) === MISSING ? 'skinDark' : dark, w);
  }
  function boot(ctx, x, y, w, h, o) {
    o = obj(o);
    x = num(x, 0); y = num(y, 0); w = Math.max(2, num(w, 40)); h = Math.max(2, num(h, 26));
    const lw = lwOf(o, clamp(w / 40, 0.4, 1));
    rrect(ctx, x - w / 2, y - h, w, h, Math.min(w, h) * 0.42, o.fill || 'leather', { noStroke: true });
    line(ctx, [[x - w / 2 + h * 0.3, y - h * 0.24], [x + w / 2 - h * 0.3, y - h * 0.24]], 'leatherDark', Math.max(1.2, h * 0.14));
    rrect(ctx, x - w / 2, y - h, w, h, Math.min(w, h) * 0.42, null, { lw });
  }

  const kit = Object.freeze({
    col, GAME, MISSING,
    path: Object.freeze(path),
    outline, shape, circle, ellipse, rrect, poly, blob, union, line, thick, at, mirror,
    orcHead, skull, bone, log, plank, band, stud, fist, boot,
  });

  /* ------------------------------------------------------------------ the drawers */
  const DRAWERS = new Map();   // name -> fn, in the order first defined
  function define(name, fn) {
    if (typeof name !== 'string' || !name || typeof fn !== 'function') return false;
    DRAWERS.set(name, fn);
    return true;
  }
  function parts() { return Array.from(DRAWERS.keys()); }
  function layoutNow() {
    const P = TWC.packPage;
    if (!P || typeof P.layout !== 'function') return null;
    const L = P.layout();
    return L && Array.isArray(L.cells) ? L : null;
  }
  function drawingCells(L) { return L ? L.cells.filter((c) => c.kind === 'art') : []; }
  function missing() {
    const out = drawingCells(layoutNow()).map((c) => c.name).filter((n) => !DRAWERS.has(n));
    if (!DRAWERS.has('icon')) out.push('icon');
    return out;
  }
  const rel = (p, x, y) => (p && Number.isFinite(p.x) && Number.isFinite(p.y) ? Object.freeze({ x: p.x - x, y: p.y - y }) : null);
  const boxOf = (w, h) => Object.freeze({ x: w * BOX, y: h * BOX, w: w * (1 - 2 * BOX), h: h * (1 - 2 * BOX) });
  // The c a drawer is given for a layout cell (contract C).
  function cellArg(cell) {
    const x = cell.x, y = cell.y;
    return Object.freeze({
      name: cell.name, w: cell.w, h: cell.h,
      feet: typeof cell.feet === 'number' ? cell.feet - y : null,
      centre: rel(cell.centre, x, y) || Object.freeze({ x: cell.w / 2, y: cell.h / 2 }),
      hand: rel(cell.hand, x, y), pivot: rel(cell.pivot, x, y),
      box: boxOf(cell.w, cell.h),
      frame: typeof cell.frame === 'number' ? cell.frame : null,
      stage: typeof cell.stage === 'number' ? cell.stage : null,
      recoil: typeof cell.recoil === 'number' ? cell.recoil : null,
    });
  }
  function iconArg() {
    return Object.freeze({ name: 'icon', w: ICON.w, h: ICON.h, centre: Object.freeze({ x: ICON.w / 2, y: ICON.h / 2 }), box: boxOf(ICON.w, ICON.h) });
  }
  // One drawer inside a save, its translate and its clip; a drawer that throws is reported and the drawing goes on.
  function runDrawer(ctx, name, x, y, w, h, arg, o) {
    const fn = DRAWERS.get(name);
    if (!fn) return;
    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      fn(ctx, arg);
    } catch (e) {
      if (o && typeof o.onError === 'function') o.onError(name, e);
    } finally {
      ctx.restore();
    }
  }
  function isCtx(c) { return !!c && typeof c === 'object' && typeof c.save === 'function' && typeof c.fillRect === 'function'; }
  function draw(ctx, part, o) {
    if (!isCtx(ctx)) return false;
    o = obj(o);
    if (part === 'icon') {
      runDrawer(ctx, 'icon', 0, 0, ICON.w, ICON.h, iconArg(), o);
      return true;
    }
    if (part !== 'sheet') return false;
    const L = layoutNow();
    if (!L) return false;
    for (const cell of L.cells) {
      if (cell.kind === 'colour') {
        const key = cell.colour && cell.colour.key;
        ctx.save();
        ctx.fillStyle = col(key);
        ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
        ctx.restore();
      } else if (cell.kind === 'art') {
        runDrawer(ctx, cell.name, cell.x, cell.y, cell.w, cell.h, cellArg(cell), o);
      }
    }
    return true;
  }

  /* ------------------------------------------------------------------ install */
  function canvas(w, h) {
    let cv = null;
    try { cv = typeof TWC.makeCanvas === 'function' ? TWC.makeCanvas(w, h) : null; } catch (e) { cv = null; }
    let ctx = null;
    try { ctx = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null; } catch (e) { ctx = null; }
    return ctx ? { cv, ctx } : null;
  }
  function install() {
    const P = TWC.slotsPacks;
    if (!P || typeof P.add !== 'function' || typeof P.list !== 'function') return null;
    if (!layoutNow()) return null;
    if (P.list().some((p) => p && p.id === ID)) return ID;
    const sheet = canvas(SHEET.w, SHEET.h), icon = canvas(ICON.w, ICON.h);
    if (!sheet || !icon) return null;
    draw(sheet.ctx, 'sheet');
    draw(icon.ctx, 'icon');
    return P.add({ id: ID, name: NAME, sheet: sheet.cv, icon: icon.cv }) === ID ? ID : null;
  }

  TWC.orcsPack = { ID, NAME, C, LINE, kit, define, parts, missing, draw, install };
})(globalThis);
