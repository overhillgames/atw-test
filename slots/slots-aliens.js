/* Tower slots (concept sheet 7): slots-aliens.js, the frame of the Aliens pack (TWC.aliensPack). Plan .plans/ltw-slots-aliens-pack.md,
   step 1 (contracts B, C and D). Checked by tools/check-aliens.mjs.
   A classic script, loaded by packs.html after the four Orcs scripts and before the three piece files (slots-aliens-fighters.js,
   slots-aliens-riders.js, slots-aliens-works.js), which register their drawers here. Loading it defines TWC.aliensPack and does
   nothing else: no canvas, no image, no timer, no storage, no window or document until a function is called. The pack is a pack made
   from pictures: install() draws the sheet and the icon into two canvases and hands them to TWC.slotsPacks.add, which reads the five
   colour squares and makes the background from them. It is copied from slots-orcs.js (the frame and the general helpers behave the
   same); the palette and the character helpers are the aliens' own. slots-roster.js installs it, on the pack page and in the
   game alike; the game holds copies of the four scripts (atw-dev's tools/sync-slots.mjs, since 2026-12-21).

   TWC.aliensPack = {
     ID 'aliens', NAME 'Inkvaders'  (the shown name, set 2026-12-21; the id and every code name stay aliens)
     C                the frozen palette (THE PALETTE below)
     LINE             12: the outline width of the figures, in sheet pixels (the weight of the D'Orks and Blobbins)
     kit              the shared drawing helpers (THE KIT below)
     define(name, fn) registers the drawer of one drawing cell; name is a cell name of TWC.packPage.layout().cells (kind 'art') or
                      'icon'. Returns true; false (nothing kept) when name is not a non-empty string or fn is not a function. A second
                      define of the same name replaces the first. An unknown name is kept and listed by parts(); the check fails it.
     parts()          the names defined so far, in the order first defined, a fresh array
     missing()        the drawing cells of the layout, then 'icon', that have no drawer, a fresh array (without the pack page script
                      it lists only 'icon' when it is missing)
     draw(ctx, part, o)  part 'sheet' (1536 x 2048) or 'icon' (256 x 256); returns true when drawn, false for another part, no context,
                      or (for 'sheet') no TWC.packPage. o is optional: { onError(name, error) } is told about a drawer that threw (the
                      drawing goes on with the next cell; the check uses it). { bare: true }, for 'sheet' only, gives every drawer a c
                      with bare: true: for the capture tool, to judge the bodies without the crown and the collar; the game and the page
                      never ask for it. The sheet: each colour cell is filled edge to edge with
                      C[its key], no outline; each drawing cell with a drawer is drawn as save, translate to the cell's top left,
                      beginPath, rect(0, 0, w, h), clip, the drawer, restore; a drawing cell with no drawer, the unused cells and the
                      background stay clear (no shadows, no ground, no words). The icon: save, beginPath, rect(0, 0, 256, 256), clip,
                      the drawer 'icon', restore.
     install()        makes a 1536 x 2048 and a 256 x 256 canvas with TWC.makeCanvas, draws 'sheet' and 'icon' into them and calls
                      TWC.slotsPacks.add({ id: 'aliens', name: 'Inkvaders', sheet, icon }). Returns 'aliens', or null when
                      TWC.slotsPacks, the pack page script or a canvas is missing (or add refuses). When the list already has 'aliens'
                      it adds nothing and returns 'aliens'.
   }

   A DRAWER is fn(ctx, c). The origin is the cell's top left and the drawing is clipped to the cell. c is a frozen plain object, all
   in pixels from the cell's top left:
     { name, w, h, feet, centre: { x, y }, hand, pivot, box: { x, y, w, h }, frame, stage, recoil }
     feet     the feet line's y (walkers, the Guard, the gate, the tower, the flag), else null (weapons, the dart)
     hand     { x, y } on an attack pose (the weapon tentacle's tip goes here), else null
     pivot    { x, y } on a weapon cell (the middle of the grip goes here; the weapon points straight up), else null
     box      the dotted box: 10% to 90% of the cell (a 256 cell: x 25.6, y 25.6, w 204.8, h 204.8)
     frame    1, 2 or 3 on walks, runs and stands (1 for tower_idle, 1 and 2 for the firing cells), else null
     stage    0 to 4 on the five gate cells, else null
     recoil   0, 1 and 0.5 on tower_idle, tower_fire_1, tower_fire_2, else null
     bare     true, and there only when draw was given { bare: true } (test pictures only); otherwise c has no such field
   The icon's c is { name: 'icon', w: 256, h: 256, centre: { x: 128, y: 128 }, box: { x: 25.6, y: 25.6, w: 204.8, h: 204.8 } }.
   Rules for every drawer (contract C): leave the context as found (balanced save and restore, no leftover alpha, transform or clip);
   every number passed to the context finite; ink at least 8 px inside every edge of the cell, filling the dotted box the way
   Blobbins and the D'Orks do (draw big); walkers stand with the lowest point of their tentacles on c.feet (within 3 px; no soles),
   centred on c.centre.x (the Grunt sits 19 px right of it, kit.GAME.grunt.dx); the Guard's lowest ink (the tip of its flame) is
   on c.feet; an attack pose has no weapon and the tip of its weapon tentacle centred on c.hand; a weapon is drawn alone, straight
   up, the middle of its grip on c.pivot; in each of the three tower cells the lowest point of any path is within 2 px of c.feet.
   Draw with the kit so the family looks like one family; whatever the kit lacks is drawn in the piece's own file (never here).

   HOW THE GAME USES A CELL (restated from pack-page.js FIG, BODY, GATE_H and slots-packs.js drawUnit, drawGuard, drawGate, drawTower,
   drawDart; tools/check-aliens.mjs checks feet against the layout). kit.GAME holds these numbers. s is sheet pixels a game unit: the
   game shrinks the cell by 1 / s.
     grunt    s 6.5, feet 198, dx 19: anchored at (128 + 19, 198); body centre 11 units (71.5 px) above the feet
     brute    s 4.3, feet 216; body centre 15 units (64.5 px) above      giant: as the Brute
     charger  s 5.5, feet 150; body centre 9 units (49.5 px) above; the top player's copy is flipped about the body centre (y 100.5),
              so the small saucer must read right both ways up
     guard    s 4.8, feet 190; body centre 11 units (52.8 px) above
     gate     s 2.85, feet 204 in a 768 x 256 cell: the game's wall is 150 x 40 units, so 427.5 x 114 px, centred on x 384, from y 90
              to the feet line 204 (x 170 to 598; Blobbins' end towers reach x 92 to 676, and the dome may rise above y 90)
     tower    s 2.7, feet 219: anchored at (128, 219), the base's lowest point
     dart     s 4.4: the tip at (128, 62); it flies tip first, so the bolt points straight up from there
     flag     (no game units) feet 248 in its 256 cell: the pole's foot on (128, 248); the game probes x 128 at y 100, 150, 200 and
              240 (the pole) and y 86 at x 150, 180 and 210 (the cloth); nothing right of x 237 or below the feet line
   A pose's lunge, the weapon's swing about c.hand, the swoosh, the crack and the jab are added by the game.

   THE PALETTE (contract D; the five squares are the reference's, exact; the rest measured from refs/aliens-gpt.png and tuned by eye)
     you '#6d3878' youLight '#be91cf' youDark '#3a2146' lane1 '#d7ccc6' bg '#876894'   the five colour squares
     ink '#271734'                                                                    every outline and the pupils
     skin    '#9059ab', skinLight '#ae72c6', skinDark '#5f3d7c'                       the squids' skin, the pod's body
     lime    '#96e02c', limeLight '#d2f67e', limeDark '#5f9a1c'                       ONLY what glows: antenna tips, the crown,
                                                                                      the shield, weapon cores, lights, thrusters,
                                                                                      shots, the pod's fins (limeLight: the cores)
     metal   '#665a7e', metalLight '#8f8aa6', metalDark '#453a59'                     hulls, the cannon, shafts, grips, the pole
     plate   '#a9a3b8', plateLight '#d0cbdb', plateDark '#6f6884'                     the Brute's collar, the hammers' faces and
                                                                                      bands, some of the broken Gate's rubble
     suit    '#4e3666', suitLight '#694c82', suitDark '#33213f'                       the hammers' wrapped grip (suit, suitDark),
                                                                                      kit.boot; no piece uses suitLight
     glass '#e6def0' (the saucers' domes, drawn see-through), eye '#fbf7ff' (eyeballs, glints),
     streak '#b9b2c4' (speed and motion lines)
   No teal anywhere. Bodies are purple (skin); lime is a light, never a body colour.
   Wherever a helper takes a colour it takes a palette key ('metal') or a colour string ('#123456'); an unknown key draws in
   kit.MISSING (magenta), which the check refuses.

   THE KIT (coordinates are sheet pixels in the drawer's own space; every size has a default; o is always optional). lw is a factor
   on LINE: the outline is LINE x lw px. Helpers that take a size pick lw from it (a small shape gets a thinner outline); pass o.lw to
   set it. Inside a scaled space (kit.at with a scale k) an outline grows with k, so pass lw / k to keep the sheet weight (the widths
   given to kit.line and kit.thick are in the current space too, so they grow with k as well). Every
   helper leaves the context as it found it (it may leave a path behind, as a canvas does; the next helper begins its own).
   General helpers (the same names, arguments and behaviour as in slots-orcs.js):
     kit.col(colour)                          a palette key or a colour string -> the colour string (unknown key: kit.MISSING)
     kit.GAME                                 the anchor numbers above, frozen (the game's, the same as the Orcs')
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
     kit.blob(ctx, pts, fill, o)              an outlined smooth closed shape (path.blob): bodies, fins, wreckage
     kit.union(ctx, fill, builds, o)          several shapes as one outlined shape with no lines where they overlap: every build
                                              (a function (ctx) that adds to the path) stroked in ink at 2 x LINE x lw, then every
                                              build filled. The outside line is LINE x lw wide, so the shape looks LINE x lw / 2
                                              bigger than with outline. o { lw 1 }
     kit.line(ctx, pts, colour, width, o)     a plain stroked line, round caps and joins, no outline: cracks, stalks, seams, speed
                                              lines. o { smooth false (path.curve), alpha 1 }
     kit.thick(ctx, pts, fill, width, o)      a chunky outlined line (as the engine's chunk): ink at width + 2 x LINE x lw, then fill
                                              at width. Limbs, shafts, legs, the barrel. o { lw 1, smooth false }
     kit.at(ctx, x, y, angle, k, fn)          save, translate(x, y), rotate(angle 0), scale(k 1), fn(ctx), restore (always)
     kit.mirror(ctx, cx, fn)                  fn(ctx, 1), then fn(ctx, -1) flipped about the upright line x = cx: draw the right half
                                              (x > cx) once and get both. Both calls are balanced. The second argument is the side
                                              (1 right, -1 left): a shift of d x side inside fn moves both halves the same way
     kit.fist(ctx, x, y, r, o)                a round purple fist with two knuckle lines. o { lw r / 30 within 0.4 to 1, skin 'skin' }
                                              Trooper 12 to 15, Brute and king 26 to 32
     kit.boot(ctx, x, y, w, h, o)             a suit boot, x its middle, y the sole (put it on c.feet), w wide, h tall, with a dark
                                              sole line. o { lw w / 40 within 0.4 to 1, fill 'suit' }. Trooper 26 x 18 to 32 x 22,
                                              Brute and king 40 x 22 to 46 x 26
   (No piece uses kit.alienHead, kit.fist or kit.boot since 2026-12-21, when the walkers became squids (plan
   .plans/ltw-slots-aliens-squid.md); the sizes given there for the trooper, the Brute and the king are the old bodies'.)
   Alien helpers (the family look: one big eye, two antennae with lime ball tips, a thick dark outline, flat tones, lime only where
   something glows):
     kit.alienHead(ctx, x, y, size, o)        a round purple alien head centred on x, y; size is the head's width (it is about as
                                              tall). ONE big eye a little above the middle (a pale eyeball, an ink pupil, one small
                                              highlight), two thin ink antennae rising from the top and curving out, each ending in a
                                              lime ball with a pale core. No ears, no tusks, no horns, no nose. Drawn back to front:
                                              the helmet's glass, the antennae, the head (a darker chin, a light shine), the eye and
                                              its lid, the mouth, the crown, the helmet's highlight, rim and collar. o {
                                                lw          outline factor, default size / 100 kept within 0.4 to 1
                                                antennae 1  antenna length a (0 or false: none): the ball's centre is (0.92 + 0.62 x
                                                            a) x size / 2 above the head's centre and its top 0.2 x size / 2 higher
                                                            (a 1: 0.77 and 0.87 x size); the head's own top is 0.5 x size up. The
                                                            trooper 0.5 to 0.7, the Brute 1.1 to 1.3 (the long ones), the king 0.9 to
                                                            1.1, the icon 0.8 to 1.0
                                                spread 1    how far out the tips lean (0 straight up, 2 wide), 0 to 2; the tip is
                                                            (0.36 + 0.36 x spread x a) x size / 2 out from the middle (0.5 + ... with
                                                            the crown)
                                                sway 0      -1 to 1: both tips lean the same way (walk frames: +s, 0, -s), scaled by
                                                            the length
                                                eye 1       the eye's size, 0.5 to 1.5 (1: the eyeball's radius is 0.22 x size, so it
                                                            is 0.44 x size across); the trooper 1.1 to 1.25, the Brute and king 1
                                                lid 0       the angry lid across the top of the eye, 0 to 1 (0: none, round and open;
                                                            1: a skin lid slanting down to the middle, a heavy ink edge). The trooper 0
                                                            to 0.3, the Brute 0.8 to 1, the king 1
                                                look        { x, y }, -1 to 1: where the pupil looks (default { x: 0, y: 0 })
                                                mouth null  null (none, as on the reference), 'frown', 'grin' (bared teeth) or 'open'
                                                            (a shout, for a pose)
                                                crown false true: the king's lime crown of three points on the head with a small
                                                            dark-lime gem at its front, between the antennae (the antennae come out at
                                                            its sides)
                                                helmet false  true or a radius in head units (default 1.42; grown so the antennae and
                                                            their balls stay inside): the trooper's clear bubble round the whole head,
                                                            see-through glass, one curved highlight upper left, an ink rim and a metal
                                                            collar under the chin, the bubble cut flat by the collar (with antennae 0.6
                                                            and spread 1 the bubble is about 1.46 x size wide, from 0.87 x size above
                                                            the head's centre to the collar's foot 0.51 x size below it)
                                                skin 'skin', skinLight 'skinLight', skinDark 'skinDark'  the three skin tones
                                              }
                                              Suggested sizes (F the feet line; the dotted box starts at y 25.6, so keep the antenna
                                              balls' tops at y 20 or lower down): trooper 58 to 66 with helmet true, antennae 0.6,
                                              eye 1.2, head centre about (body x, F - 110) (size 62 there: the bubble from y 34 to the
                                              collar's foot at y 120, about half the figure's height, as on the reference); Brute 86
                                              to 96, antennae 1.2, lid 1, centre about F - 112 (size 90 there: the balls' tops near
                                              y 20, the chin near y 149, the shoulders rising to the head's lower half); king 88 to
                                              96 with crown true, antennae 1.0, lid 1, centre about F - 110 (the balls' tops near y
                                              26); the icon 130 to 140 with crown true, antennae 0.9, centre about (128, 150) on the
                                              C.you tile (size 140 there: about y 30 to 222 with the outline)
     kit.eye(ctx, x, y, r, o)                 the one big eye on its own, centred on x, y, r its eyeball's radius: a pale eyeball,
                                              an ink pupil, one glint, an ink rim; alienHead draws its eye with it. o {
                                                lw r / 40 within 0.25 to 0.8, lid 0 (as alienHead), look { x, y } (as alienHead),
                                                pupil 0.46 (the pupil's radius over r, 0.15 to 0.8), fill 'eye' (the eyeball; 'lime'
                                                for the small saucer's lime eye), lidFill 'skin' (the lid's colour)
                                              }
                                              The pod 22 to 28 (lid 0 to 0.3), the lime eye in the small saucer's dome comes from
                                              kit.dome's eye option, the flag's lime eye 12 to 16 with fill 'lime'
     kit.glow(ctx, x, y, r, o)                a lime light centred on x, y: a flat lime shape, a paler core, an ink outline, and an
                                              optional soft halo (one flat translucent ring behind it, no gradient). o {
                                                lw r / 40 within 0.25 to 0.7
                                                shape 'round'  'round' (an ellipse, r wide and r x squash tall), 'diamond' (points at
                                                            r across and r x squash up and down: the hammer's core), 'flame' (a round
                                                            top of radius r on x, y and a point below it: its tip is at y + r x (1 +
                                                            1.6 x squash) when angle is 0 (the path's tip; the outline reaches about
                                                            LINE x lw / 2 further): the pod's flame, the thrusters)
                                                squash 1    the height over the width, 0.2 to 3 (a rod: 3; a flat thruster glow: 0.5)
                                                core 0.5    the pale core's size over the shape, 0 to 0.9 (0 or false: none); limeLight
                                                halo 0      true or a size: a ring of 0.45 x halo x r round the shape, lime at alpha 0.3
                                                ink true    false: no outline (shots and flashes may go without)
                                                angle 0     turns it about x, y (radians)
                                                fill 'lime', coreFill 'limeLight'
                                              }
                                              Antenna tips (the squids', and alienHead's); the trooper's shield r 26 to 32, squash 1.25; the
                                              baton's rod r 10 to 13, squash 3; the hammer's core diamond r 13 to 16 (Brute) and 16
                                              to 20 (king), squash 1.3; the small saucer's thruster r 24 to 30, squash 0.5, halo
                                              0.6; the pod's flame r 8 to 12 (place y = F - r x 2.6 so the tip is on the feet line);
                                              the dart r 20 to 24, halo 0.5, core 0.55 (centre y = 62 + r, so its top is on the
                                              tip); the cannon's muzzle r 14 to 18, its flash r 26 to 34 with halo 1; the flag's
                                              ball r 8 to 10
     kit.light(ctx, x, y, w, h, o)            a small window or lamp centred on x, y, w x h, with an ink outline: lit, a lime fill
                                              and a limeLight glint; dark, a metalDark fill and a faint glint. o {
                                                lw min(w, h) / 40 within 0.25 to 0.6, lit true (false: dark), round false (true:
                                                an oval lamp; else a rounded rectangle), halo 0 (lit only: a translucent lime ring
                                                0.4 x halo x min(w, h) wide), angle 0, fill 'lime', off 'metalDark'
                                              }
                                              The landed saucer's windows 22 to 28 x 14 to 18; the small saucer's rim lamps 9 to 12 x
                                              7 to 9, round; the cannon base's lights 16 to 20 x 12 to 14
     kit.dome(ctx, x, y, rx, ry, o)           a glass dome: the upper half of an ellipse standing on the line y, centred on x, rx
                                              wide each way and ry tall, with one curved highlight upper left, an ink outline and a
                                              metal rim along its base. Plain glass is see-through (glass at alpha 0.55 over
                                              whatever is behind it). o {
                                                lw ry / 45 within 0.4 to 1
                                                lit false   true: lit lime inside (lime, a limeLight glow upper left, glass over it):
                                                            the landed saucer's dome
                                                eye false   true: a dark inside with one lime eye looking out (kit.eye, fill 'lime'):
                                                            the small saucer's dome
                                                look        { x, y }, -1 to 1: where that eye looks (default { x: 0, y: 0 })
                                                crack 0     true or 0 to 1: an ink crack down from the top (1 most of the way down)
                                                smashed false  true: the top broken off along a fixed jagged line, the dark inside
                                                            showing under the break; 'part': only the upper right broken
                                                            out, with ink cracks running from the break (the step before
                                                            true: what it leaves standing covers what true leaves)
                                                rim true    false: no metal rim along the base
                                                angle 0     turns it about x, y
                                              }
                                              The small saucer rx 30 to 36, ry 26 to 30 (eye true), its base a little above the
                                              hull's centre; the landed saucer rx 70 to 84, ry 50 to 60 (lit true; smashed 'part'
                                              in state 2, true in states 3 and 4), its base on the hull's top (about the hull's centre y - 0.7
                                              x the hull's ry)
     kit.hull(ctx, x, y, rx, ry, o)           a saucer body centred on x, y: a flattened ellipse in metal with a lighter rim band and
                                              an ink outline. Seen from the side (the default): the top half metal with a shine, a
                                              metalLight band across the middle edged by two ink seams, the bottom metalDark, the
                                              lights along the band. Seen from above (o.top): a metalDark rim side at the front, a
                                              metalLight rim ring, a metal deck in the middle with a seam and a shine, the lights
                                              round the rim ring. o {
                                                lw ry / 40 within 0.4 to 1
                                                top false   true: seen from above (the small saucer)
                                                band true   false: no light band (side view)
                                                lights 0    how many lamps: side view, evenly along the band (windows, w about 0.16
                                                            x rx); seen from above, round the rim (round lamps 0.13 x rx)
                                                dark []     indexes (0 first, left to right; from above, round from spin) of lamps
                                                            drawn dark
                                                panels false  side view: a skinDark (purple) panel between each two lamps
                                                spin 0      seen from above: turns the lamps round the rim (radians); the run steps it
                                                angle 0     turns the whole hull about x, y (a bank)
                                                fill 'metal'  the hull's colour; its Light and Dark tones are used when the palette
                                                            has them, else metal's
                                              }
                                              The small saucer top true, rx 74 to 84, ry 58 to 66, lights 6 to 8, centre on the body
                                              centre (y 100.5); the landed saucer rx 200 to 230 (centred on x 384), ry 38 to 46,
                                              centre y 140 to 150, lights 6 or 7, panels true, its lowest point at least 20 px above
                                              the feet line for the legs and the belly glow; the cannon's base rx 74 to 84, ry 24 to
                                              30, lights 3 or 4, centre y = F - ry so its lowest point is on the feet line
     kit.MISSING                              '#ff00ff', the colour of an unknown key
   What the kit leaves to the pieces: the squids' domes and tentacles, the Brute's collar, the king's crown, the weapons, the pod's shell
   and fins, the landed saucer's legs, the turret and the barrel, the pennant, debris (drawn with the general helpers in the
   piece's own file).
*/
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2;
  const ID = 'aliens', NAME = 'Inkvaders';
  const SHEET = { w: 1536, h: 2048 }, ICON = { w: 256, h: 256 };
  const LINE = 12;
  const MISSING = '#ff00ff';
  const BOX = 0.1;                                    // the dotted box: 10% to 90% of a cell

  /* ------------------------------------------------------------------ the palette */
  const C = Object.freeze({
    you: '#6d3878', youLight: '#be91cf', youDark: '#3a2146', lane1: '#d7ccc6', bg: '#876894',
    ink: '#271734',
    skin: '#9059ab', skinLight: '#ae72c6', skinDark: '#5f3d7c',
    lime: '#96e02c', limeLight: '#d2f67e', limeDark: '#5f9a1c',
    metal: '#665a7e', metalLight: '#8f8aa6', metalDark: '#453a59',
    plate: '#a9a3b8', plateLight: '#d0cbdb', plateDark: '#6f6884',
    suit: '#4e3666', suitLight: '#694c82', suitDark: '#33213f',
    glass: '#e6def0', eye: '#fbf7ff', streak: '#b9b2c4',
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
  // A palette key's tone ('metal' + 'Light' -> 'metalLight'), or the fallback when the palette has no such key.
  function tone(key, suffix, fallback) {
    const k = typeof key === 'string' ? key + suffix : '';
    return Object.prototype.hasOwnProperty.call(C, k) ? k : fallback;
  }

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
  // fn(ctx) with the current path built by build as the clip, inside a save and restore (always).
  function clipped(ctx, build, fn) {
    ctx.save();
    try {
      ctx.beginPath(); build(ctx); ctx.clip();
      fn(ctx);
    } finally { ctx.restore(); }
  }

  /* ------------------------------------------------------------------ the eye */
  function eye(ctx, x, y, r, o) {
    o = obj(o);
    x = num(x, 0); y = num(y, 0); r = Math.max(0.05, num(r, 24));
    const lw = lwOf(o, clamp(r / 40, 0.25, 0.8));
    const look = obj(o.look), lx = clamp(num(look.x, 0), -1, 1), ly = clamp(num(look.y, 0), -1, 1);
    const lid = o.lid === false ? 0 : clamp(num(o.lid, 0), 0, 1);
    const pr = r * clamp(num(o.pupil, 0.46), 0.15, 0.8);
    const ball = (c) => path.circle(c, x, y, r);
    // the eyeball, the pupil and its glint
    shape(ctx, o.fill || 'eye', ball, { noStroke: true });
    const px = x + lx * (r - pr) * 0.62, py = y + ly * (r - pr) * 0.62;
    circle(ctx, px, py, pr, 'ink', { noStroke: true });
    circle(ctx, px - pr * 0.36, py - pr * 0.38, pr * 0.32, 'eye', { noStroke: true });
    // the angry lid: a skin cap over the top of the eye, slanting down to the middle, with a heavy ink edge
    if (lid > 0) {
      const yEnd = y - r * (1.0 - 0.2 * lid), yMid = y - r * (1.0 - 0.72 * lid);
      const edge = [[x - r * 1.02, yEnd], [x, yMid], [x + r * 1.02, yEnd]];
      clipped(ctx, ball, () => {
        poly(ctx, [[x - r * 1.02, y - r * 1.02]].concat(edge, [[x + r * 1.02, y - r * 1.02]]), o.lidFill || 'skin', { noStroke: true });
        line(ctx, edge, 'ink', LINE * lw * 1.1);
      });
    }
    shape(ctx, null, ball, { lw });
  }

  /* ------------------------------------------------------------------ the glow */
  // The path of a glow of radius R, centred on 0, 0.
  function glowPath(c, kind, R, sq) {
    if (kind === 'diamond') { path.poly(c, [[0, -R * sq], [R, 0], [0, R * sq], [-R, 0]]); return; }
    if (kind === 'flame') {
      const L = R * 1.6 * sq;
      c.moveTo(-R, 0); c.arc(0, 0, R, PI, TAU);
      c.quadraticCurveTo(R * 0.95, R * 0.9, 0, R + L);
      c.quadraticCurveTo(-R * 0.95, R * 0.9, -R, 0);
      c.closePath();
      return;
    }
    path.ellipse(c, 0, 0, R, R * sq, 0);
  }
  function glow(ctx, x, y, r, o) {
    o = obj(o);
    r = Math.max(0.05, num(r, 20));
    const kind = o.shape === 'diamond' || o.shape === 'flame' ? o.shape : 'round';
    const sq = clamp(num(o.squash, 1), 0.2, 3);
    const lw = lwOf(o, clamp(r / 40, 0.25, 0.7));
    const halo = o.halo === true ? 1 : Math.max(0, num(o.halo, 0));
    const core = o.core === false ? 0 : clamp(num(o.core, 0.5), 0, 0.9);
    const fill = o.fill || 'lime', coreFill = o.coreFill || 'limeLight';
    at(ctx, x, y, num(o.angle, 0), 1, () => {
      if (halo > 0) shape(ctx, fill, (c) => glowPath(c, kind, r * (1 + 0.45 * halo), sq), { noStroke: true, alpha: 0.3 });
      shape(ctx, fill, (c) => glowPath(c, kind, r, sq), { noStroke: true });
      if (core > 0) {
        if (kind === 'round') ellipse(ctx, -r * 0.14 * (1 - core), -r * sq * 0.14 * (1 - core), r * core, r * core * sq, coreFill, { noStroke: true });
        else shape(ctx, coreFill, (c) => glowPath(c, kind, r * core, sq), { noStroke: true });
      }
      if (o.ink !== false) shape(ctx, null, (c) => glowPath(c, kind, r, sq), { lw });
    });
  }

  /* ------------------------------------------------------------------ the light */
  function light(ctx, x, y, w, h, o) {
    o = obj(o);
    w = Math.max(1, num(w, 18)); h = Math.max(1, num(h, 12));
    const m = Math.min(w, h), lw = lwOf(o, clamp(m / 40, 0.25, 0.6));
    const lit = o.lit !== false, round = o.round === true;
    const halo = lit ? (o.halo === true ? 1 : Math.max(0, num(o.halo, 0))) : 0;
    const b = (d) => (c) => (round ? path.ellipse(c, 0, 0, w / 2 + d, h / 2 + d, 0) : path.rrect(c, -w / 2 - d, -h / 2 - d, w + 2 * d, h + 2 * d, m * 0.3 + d));
    at(ctx, x, y, num(o.angle, 0), 1, () => {
      if (halo > 0) shape(ctx, o.fill || 'lime', b(m * 0.4 * halo), { noStroke: true, alpha: 0.35 });
      shape(ctx, lit ? o.fill || 'lime' : o.off || 'metalDark', b(0), { noStroke: true });
      if (lit) {
        if (round) ellipse(ctx, -w * 0.16, -h * 0.16, w * 0.18, h * 0.14, 'limeLight', { noStroke: true });
        else rrect(ctx, -w / 2 + m * 0.22, -h / 2 + m * 0.2, w * 0.45, Math.max(1, h * 0.24), h * 0.1, 'limeLight', { noStroke: true });
      } else {
        line(ctx, [[-w * 0.24, h * 0.16], [w * 0.06, -h * 0.2]], 'metal', Math.max(1, m * 0.12));
      }
      shape(ctx, null, b(0), { lw });
    });
  }

  /* ------------------------------------------------------------------ the dome */
  // The smashed dome's break, in dome units (x over rx, y over ry; up is negative); its two ends lie on the ellipse.
  const JAG = [[-0.82, -0.5724], [-0.6, -0.78], [-0.4, -0.5], [-0.16, -0.8], [0.06, -0.46], [0.28, -0.74], [0.5, -0.5], [0.8, -0.6]];
  const JAG_L = PI + Math.acos(0.82), JAG_R = TAU - Math.acos(0.8);
  // The half-smashed dome's break (smashed 'part'): the upper right only, ending where JAG ends, and the ink cracks from its corners
  // ([points, width over the crack's width]).
  const PART = [[0.12, -0.9928], [0.15, -0.88], [0.26, -0.745], [0.36, -0.84], [0.45, -0.59], [0.57, -0.7], [0.67, -0.575], [0.8, -0.6]];
  const PART_L = TAU - Math.acos(0.12);
  const PART_CRACKS = [[[[0.45, -0.59], [0.34, -0.42], [0.45, -0.27], [0.37, -0.11]], 1],
    [[[0.26, -0.745], [0.09, -0.65], [0.0, -0.45], [-0.15, -0.37]], 1], [[[0.0, -0.45], [0.07, -0.29]], 0.8],
    [[[0.67, -0.575], [0.73, -0.38], [0.67, -0.22]], 0.8]];
  // The crack, from the top down, in dome units, and its one branch.
  const CRACK = [[0.12, -0.97], [0.0, -0.74], [0.17, -0.53], [0.04, -0.3], [0.12, -0.1]];
  const CRACK_BRANCH = [[0.0, -0.74], [-0.16, -0.62]];
  function domePath(c, rx, ry, smashed) {
    c.moveTo(-rx, 0);
    if (!smashed) { c.ellipse(0, 0, rx, ry, 0, PI, TAU); c.closePath(); return; }
    c.ellipse(0, 0, rx, ry, 0, PI, smashed === 'part' ? PART_L : JAG_L);
    for (const p of smashed === 'part' ? PART : JAG) c.lineTo(p[0] * rx, p[1] * ry);
    c.ellipse(0, 0, rx, ry, 0, JAG_R, TAU);
    c.closePath();
  }
  function dome(ctx, x, y, rx, ry, o) {
    o = obj(o);
    rx = Math.max(2, num(rx, 60)); ry = Math.max(2, num(ry, 44));
    const lw = lwOf(o, clamp(ry / 45, 0.4, 1));
    const part = o.smashed === 'part', smashed = part ? 'part' : o.smashed === true;
    const jag = part ? PART : JAG;
    const crack = o.crack === true ? 1 : clamp(num(o.crack, 0), 0, 1);
    const lit = o.lit === true, hasEye = o.eye === true;
    const build = (c) => domePath(c, rx, ry, smashed);
    const sc = (p) => [p[0] * rx, p[1] * ry];
    at(ctx, x, y, num(o.angle, 0), 1, () => {
      clipped(ctx, build, () => {
        if (lit) {
          shape(ctx, 'lime', build, { noStroke: true });
          ellipse(ctx, -rx * 0.2, -ry * 0.56, rx * 0.4, ry * 0.26, 'limeLight', { noStroke: true });
        } else if (hasEye) {
          shape(ctx, 'metalDark', build, { noStroke: true });
          const er = Math.min(rx * 0.42, ry * 0.5);
          eye(ctx, 0, -ry * 0.44, er, { fill: 'lime', look: o.look, lw: clamp(er / 40, 0.25, 0.6) });
        }
        shape(ctx, 'glass', build, { noStroke: true, alpha: lit || hasEye ? 0.22 : 0.55 });
        if (smashed) {
          const under = jag.map((p) => [p[0] * rx, p[1] * ry + ry * 0.16]).reverse();
          poly(ctx, jag.map(sc).concat(under), 'metalDark', { noStroke: true });
        }
        const low = smashed === true, t0 = low ? PI + 0.2 : PI + 0.5, t1 = low ? PI + 0.45 : PI + 1.0;
        const hl = [];
        for (let i = 0; i <= 3; i++) { const t = t0 + ((t1 - t0) * i) / 3; hl.push([Math.cos(t) * rx * 0.78, Math.sin(t) * ry * 0.78]); }
        line(ctx, hl, 'eye', Math.max(1.5, ry * 0.09), { smooth: true, alpha: 0.85 });
      });
      if (crack > 0) {
        const k = (p) => [p[0] * rx, (-0.97 + (p[1] + 0.97) * crack) * ry];
        const w = Math.max(1.5, LINE * lw * 0.42);
        line(ctx, CRACK.map(k), 'ink', w);
        line(ctx, CRACK_BRANCH.map(k), 'ink', w * 0.8);
      }
      if (part) for (const [pts, f] of PART_CRACKS) line(ctx, pts.map(sc), 'ink', Math.max(1.5, LINE * lw * 0.42) * f);
      shape(ctx, null, build, { lw });
      if (o.rim !== false) {
        const rh = Math.max(3, ry * 0.16);
        rrect(ctx, -rx - rh * 0.4, -rh * 0.5, 2 * rx + rh * 0.8, rh, rh * 0.5, 'metal', { lw: lw * 0.8 });
      }
    });
  }

  /* ------------------------------------------------------------------ the hull */
  function hull(ctx, x, y, rx, ry, o) {
    o = obj(o);
    rx = Math.max(2, num(rx, 100)); ry = Math.max(2, num(ry, 32));
    const lw = lwOf(o, clamp(ry / 40, 0.4, 1));
    const fill = o.fill || 'metal';
    const lightT = tone(fill, 'Light', 'metalLight'), darkT = tone(fill, 'Dark', 'metalDark');
    const n = Math.max(0, Math.min(24, Math.round(num(o.lights, 0))));
    const dark = new Set(Array.isArray(o.dark) ? o.dark.filter((v) => typeof v === 'number') : []);
    const body = (c) => path.ellipse(c, 0, 0, rx, ry, 0);
    at(ctx, x, y, num(o.angle, 0), 1, () => {
      if (o.top === true) {
        // seen from above: the rim's side at the front, the rim ring, the deck
        shape(ctx, darkT, body, { noStroke: true });
        ellipse(ctx, 0, -ry * 0.07, rx * 0.97, ry * 0.88, lightT, { noStroke: true });
        ellipse(ctx, 0, -ry * 0.1, rx * 0.74, ry * 0.64, fill, { lw: lw * 0.5 });
        ellipse(ctx, -rx * 0.34, -ry * 0.36, rx * 0.2, ry * 0.08, lightT, { noStroke: true, rot: -0.35 });
        const spin = num(o.spin, 0);
        for (let i = 0; i < n; i++) {
          const a = spin + (i * TAU) / n;
          light(ctx, Math.cos(a) * rx * 0.855, -ry * 0.085 + Math.sin(a) * ry * 0.76, rx * 0.13, rx * 0.13 * Math.max(0.55, ry / rx),
            { round: true, lit: !dark.has(i), lw: clamp(rx / 220, 0.25, 0.45) });
        }
      } else {
        // seen from the side: the top half, the light band across the middle, the dark underside
        const bt = -ry * 0.2, bb = ry * 0.26;
        shape(ctx, fill, body, { noStroke: true });
        clipped(ctx, body, () => {
          rrect(ctx, -rx - 2, bb, 2 * rx + 4, ry - bb, 0, darkT, { noStroke: true });
          if (o.band !== false) rrect(ctx, -rx - 2, bt, 2 * rx + 4, bb - bt, 0, lightT, { noStroke: true });
          ellipse(ctx, -rx * 0.34, -ry * 0.58, rx * 0.3, ry * 0.12, lightT, { noStroke: true });
          const sw = Math.max(1.5, LINE * lw * 0.45);
          line(ctx, [[-rx - 2, bt], [rx + 2, bt]], 'ink', sw);
          line(ctx, [[-rx - 2, bb], [rx + 2, bb]], 'ink', sw);
        });
        if (n > 0) {
          const span = rx * 0.78, bh = bb - bt, ly = (bt + bb) / 2;
          const xs = [];
          for (let i = 0; i < n; i++) xs.push(n === 1 ? 0 : -span + (2 * span * i) / (n - 1));
          const wAt = (px) => rx * 0.16 * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (px / rx) * (px / rx))));
          const llw = clamp(bh / 60, 0.25, 0.45);
          if (o.panels === true) {
            for (let i = 0; i + 1 < n; i++) {
              const px = (xs[i] + xs[i + 1]) / 2, pw = wAt(px) * 0.8;
              rrect(ctx, px - pw / 2, ly - bh * 0.26, pw, bh * 0.52, bh * 0.1, 'skinDark', { lw: llw });
            }
          }
          for (let i = 0; i < n; i++) light(ctx, xs[i], ly, wAt(xs[i]), bh * 0.62, { lit: !dark.has(i), lw: llw });
        }
      }
      shape(ctx, null, body, { lw });
    });
  }

  /* ------------------------------------------------------------------ the alien head */
  // Drawn in head units: the head is 2 wide (x -1 to 1) and about 2 tall (y -1 to 1), centre 0, 0; one unit is size / 2 px.
  const HEAD = [[0, -1.02], [0.74, -0.92], [1.06, -0.3], [1.0, 0.4], [0.66, 0.88], [0, 1.0], [-0.66, 0.88], [-1.0, 0.4],
    [-1.06, -0.3], [-0.74, -0.92]];
  const HELMET_Y = -0.28, COLLAR_Y = 0.84, BALL = 0.2;
  // The antenna on the right (side 1) or the left (side -1): base, bend and tip in head units.
  function antenna(a, spread, sway, side, crown) {
    const b = crown ? 0.5 : 0.36;
    return [[b, -0.8], [b + 0.1 * spread * a + 0.1 * sway * a * side, -0.88 - 0.34 * a], [b + 0.36 * spread * a + 0.3 * sway * a * side, -0.92 - 0.62 * a]];
  }
  // The head's lower part, for the darker chin: the head's own outline below a shallow curve (no clip, so the recorded reach is true).
  function chinPath(c) {
    c.moveTo(-0.83, 0.64);
    c.quadraticCurveTo(0, 0.8, 0.83, 0.64);
    c.quadraticCurveTo(0.66, 0.88, 0.33, 0.94);
    c.quadraticCurveTo(0, 1.0, -0.33, 0.94);
    c.quadraticCurveTo(-0.66, 0.88, -0.83, 0.64);
    c.closePath();
  }
  function alienHead(ctx, x, y, size, o) {
    o = obj(o);
    size = Math.max(4, num(size, 90));
    const r = size / 2;
    const lw = lwOf(o, clamp(size / 100, 0.4, 1));
    const u = lw / r;                                  // an outline factor that gives LINE x lw px inside the head's scale
    const skin = o.skin || 'skin', skinLight = o.skinLight || 'skinLight', skinDark = o.skinDark || 'skinDark';
    const ant = o.antennae === false ? 0 : Math.max(0, num(o.antennae, 1));
    const spread = clamp(num(o.spread, 1), 0, 2);
    const sway = clamp(num(o.sway, 0), -1, 1);
    const eyeK = clamp(num(o.eye, 1), 0.5, 1.5);
    const lid = o.lid === false ? 0 : clamp(num(o.lid, 0), 0, 1);
    const mouth = o.mouth === 'frown' || o.mouth === 'grin' || o.mouth === 'open' ? o.mouth : null;
    const crown = o.crown === true;
    let R = 0;
    if (o.helmet) {
      R = typeof o.helmet === 'number' && Number.isFinite(o.helmet) && o.helmet > 0 ? o.helmet : 1.42;
      R = Math.max(R, 1.38);
      if (ant > 0) {
        for (const side of [1, -1]) {
          const t = antenna(ant, spread, sway, side, crown)[2];
          R = Math.max(R, Math.hypot(t[0], t[1] - HELMET_Y) + BALL + 0.1);
        }
      }
    }
    const er = 0.44 * eyeK, ey = -0.08 - 0.06 * (eyeK - 1);
    const headPath = (c) => path.blob(c, HEAD);
    // the bubble: the circle of radius R round (0, HELMET_Y), cut flat by the collar's line
    const a1 = R ? Math.asin(clamp((COLLAR_Y - HELMET_Y) / R, -1, 1)) : 0, a0 = PI - a1, hw = R * Math.cos(a1);
    const bubble = (c) => { c.moveTo(Math.cos(a0) * R, HELMET_Y + Math.sin(a0) * R); c.arc(0, HELMET_Y, R, a0, a1); c.closePath(); };
    at(ctx, x, y, 0, r, () => {
      // the helmet's glass, behind everything
      if (R) shape(ctx, 'glass', bubble, { noStroke: true, alpha: 0.35 });
      // the antennae, behind the head: thin ink stalks curving out, lime balls
      if (ant > 0) {
        mirror(ctx, 0, (_c, side) => {
          const p = antenna(ant, spread, sway, side, crown);
          line(ctx, p, 'ink', 0.11, { smooth: true });
          glow(ctx, p[2][0], p[2][1], BALL, { lw: u * 0.55, core: 0.45 });
        });
      }
      // the head: skin, a darker chin, a shine, then its outline
      shape(ctx, skin, headPath, { noStroke: true });
      shape(ctx, skinDark, chinPath, { noStroke: true });
      ellipse(ctx, -0.5, -0.56, 0.24, 0.12, skinLight, { noStroke: true, rot: -0.6 });
      shape(ctx, null, headPath, { lw: u });
      // the one big eye and its lid
      eye(ctx, 0, ey, er, { lw: u * 0.6, lid, look: o.look, lidFill: skin });
      // the mouth
      if (mouth) {
        const my = Math.min(0.74, Math.max(0.58, ey + er + 0.16));
        if (mouth === 'frown') line(ctx, [[-0.26, my + 0.06], [0, my - 0.04], [0.26, my + 0.06]], 'ink', 0.08, { smooth: true });
        else if (mouth === 'grin') {
          rrect(ctx, -0.32, my - 0.08, 0.64, 0.16, 0.06, 'eye', { lw: u * 0.45 });
          for (const tx of [-0.11, 0.11]) line(ctx, [[tx, my - 0.07], [tx, my + 0.07]], 'ink', 0.035);
        } else {
          blob(ctx, [[-0.3, my - 0.1], [0.3, my - 0.1], [0.22, my + 0.2], [-0.22, my + 0.2]], 'ink', { noStroke: true });
          ellipse(ctx, 0, my + 0.1, 0.12, 0.05, skinDark, { noStroke: true });
        }
      }
      // the king's crown: three lime points on the head, a dark-lime gem at its front
      if (crown) {
        const cb = (c) => {
          c.moveTo(-0.58, -0.66);
          for (const p of [[-0.64, -1.24], [-0.34, -0.98], [0, -1.44], [0.34, -0.98], [0.64, -1.24], [0.58, -0.66]]) c.lineTo(p[0], p[1]);
          c.quadraticCurveTo(0, -0.88, -0.58, -0.66);
          c.closePath();
        };
        shape(ctx, 'lime', cb, { lw: u * 0.8 });
        line(ctx, [[-0.5, -0.86], [0, -0.98], [0.5, -0.86]], 'limeDark', 0.07, { smooth: true });
        poly(ctx, [[-0.5, -0.98], [-0.56, -1.14], [-0.42, -1.04]], 'limeLight', { noStroke: true });
        poly(ctx, [[0, -1.2], [0.11, -1.06], [0, -0.92], [-0.11, -1.06]], 'limeDark', { lw: u * 0.45 });
        circle(ctx, -0.03, -1.1, 0.03, 'limeLight', { noStroke: true });
      }
      // the helmet's front: one highlight, the rim, the collar
      if (R) {
        const yc = COLLAR_Y;
        const hl = [];
        for (let i = 0; i <= 3; i++) { const t = PI * 1.12 + (PI * 0.28 * i) / 3; hl.push([Math.cos(t) * R * 0.8, HELMET_Y + Math.sin(t) * R * 0.8]); }
        line(ctx, hl, 'eye', 0.13, { smooth: true, alpha: 0.8 });
        circle(ctx, Math.cos(PI * 1.47) * R * 0.8, HELMET_Y + Math.sin(PI * 1.47) * R * 0.8, 0.06, 'eye', { noStroke: true, alpha: 0.8 });
        shape(ctx, null, bubble, { lw: u * 0.8 });
        rrect(ctx, -hw - 0.08, yc - 0.06, 2 * hw + 0.16, 0.24, 0.1, 'metal', { lw: u * 0.8 });
        line(ctx, [[-hw + 0.06, yc], [hw - 0.06, yc]], 'metalLight', 0.05);
      }
    });
  }

  /* ------------------------------------------------------------------ fist, boot */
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
    rrect(ctx, x - w / 2, y - h, w, h, Math.min(w, h) * 0.42, o.fill || 'suit', { noStroke: true });
    line(ctx, [[x - w / 2 + h * 0.3, y - h * 0.24], [x + w / 2 - h * 0.3, y - h * 0.24]], 'suitDark', Math.max(1.2, h * 0.14));
    rrect(ctx, x - w / 2, y - h, w, h, Math.min(w, h) * 0.42, null, { lw });
  }

  const kit = Object.freeze({
    col, GAME, MISSING,
    path: Object.freeze(path),
    outline, shape, circle, ellipse, rrect, poly, blob, union, line, thick, at, mirror,
    alienHead, eye, glow, light, dome, hull, fist, boot,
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
  // The c a drawer is given for a layout cell (contract C). bare: c gets the field bare: true (test pictures only); else it has no such field.
  function cellArg(cell, bare) {
    const x = cell.x, y = cell.y;
    const c = {
      name: cell.name, w: cell.w, h: cell.h,
      feet: typeof cell.feet === 'number' ? cell.feet - y : null,
      centre: rel(cell.centre, x, y) || Object.freeze({ x: cell.w / 2, y: cell.h / 2 }),
      hand: rel(cell.hand, x, y), pivot: rel(cell.pivot, x, y),
      box: boxOf(cell.w, cell.h),
      frame: typeof cell.frame === 'number' ? cell.frame : null,
      stage: typeof cell.stage === 'number' ? cell.stage : null,
      recoil: typeof cell.recoil === 'number' ? cell.recoil : null,
    };
    if (bare) c.bare = true;
    return Object.freeze(c);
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
        runDrawer(ctx, cell.name, cell.x, cell.y, cell.w, cell.h, cellArg(cell, o.bare === true), o);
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

  TWC.aliensPack = { ID, NAME, C, LINE, kit, define, parts, missing, draw, install };
})(globalThis);
