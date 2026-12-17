/* Tower slots (concept sheet 7): pack-page.js, the pack page (TWC.packPage). Plan .plans/ltw-slots-pack-sheet-v2.md, step 3 (the
   second version of the sheet; the first was step 7 of .plans/ltw-slots-run-1-sound-no-big-pack-page.md). It draws what one pack is
   made of, so the page can be shown to an artist or a composer: "this is all you make".
   A classic script: loading it defines TWC.packPage and nothing else. It touches no window, no document and no canvas until a
   function is called, so it loads in a bare node:vm context with only console. No timers: the live preview runs on the page's
   requestAnimationFrame, reached through the document's defaultView behind guards, and draw() can be called by hand with a time.

   AN ART PACK IS THREE PICTURES
     The sprite sheet  1536 x 2048, a grid of 256 px cells, six across and eight down. Row by row:
                         1 Grunt    walk 1, 2, 3, attack pose, weapon (a sword), then the Rally flag (plan
                                    .plans/ltw-pack-flag-and-check-cleanup.md, Contract F2: one picture of a flag on its pole)
                         2 Brute    walk 1, 2, 3, attack pose, weapon (a club), one cell not used
                         3 Giant    walk 1, 2, 3, attack pose, weapon (a club), one cell not used
                         4 Charger run 1, 2, 3 and Guard stand 1, 2, 3
                         5 Gate whole and gate under 75%, each three cells wide
                         6 Gate under 50% and gate under 25%, each three cells wide
                         7 Gate destroyed (three cells wide), tower idle, tower firing 1, tower firing 2
                         8 The dart and five colour squares (your colour, its light, its dark, the lane, the ground)
                       31 drawings, 5 colour squares and 2 cells not used. Every figure faces up the lane, wears your side's colours,
                       fills about 80% of its cell, stands with its feet on the cell's feet line and is centred on the cell's centre
                       mark. Figures are drawn upright, as your own side. For the player at the top the game draws each one the same
                       way up, flips the Charger and turns the dart to the way it flies; a pack drawn from straight above can ask
                       for every figure to be flipped (layout().turn is the one table).
                       Walks, the run and the Guard's stand are three frames played 1, 2, 3, 2 at 6 frames a second (frame 2 is the
                       feet together; frame 3 may be frame 1 flipped). An attack is two pictures: the attack pose (the figure braced
                       to hit, no weapon, with a "hand" mark on the template where the weapon's grip goes) and the weapon (alone,
                       pointing straight up, at the size it has in the hand, its grip on the cell's "grip" mark). The game swings the
                       weapon about that point (the Grunt sweeps across its front, the Brute and Giant raise and slam) and adds the
                       swoosh, the ground crack and the lunge. The Guard has no weapon: his strike is a jab of his whole figure.
                       The gate is five pictures: whole, under 75%, under 50%, under 25% (of its health) and destroyed.
                       The blank template shows each cell's name, its feet line (red), its centre mark (blue), the hand and grip marks
                       (green), the box a figure should fill and the way it faces; the three tower cells add the circle the tower
                       stands on (purple, dashed, "ground", its front edge on the red feet line: the tower's lowest point is on the
                       red line and the tower stands on the circle). The filled sheet is the Toybox art from the engine.
     The background    1080 x 1920: the board with no units, no gates, no zones and no words (the engine's field with the slots lane,
                       drawn in the 360 x 640 game box at 3 times). The guides add the lane edges, both gates, both raid lines, the
                       top strip and the card area.
     The icon          256 x 256: the pack's Brute, Grunt and tower in one clump on a tile in the pack's colour.

   THE UI SHEET (an optional fourth picture; plan .plans/ltw-slots-ui-pack.md, step 1)
     1280 x 768, a grid of 256 px cells, five across and three down. Every piece is drawn at 4 sheet pixels to a game unit, so a
     cell is 64 x 64 game units, and a piece sits in a box inside its cell (the rest of the cell is room for shadows). Row by row:
                       1 panel (the result card's body and its shadow), tray (the tray under the cards and the shadow it throws up),
                         card (a card: shadow, lip and face), well (an empty card slot), button (the main button)
                       2 pill (a plain label pill), bar (a meter's track), then three cells not used
                       3 five colour squares: ink, trayInk, panel, panelDark, plate
     Seven pieces and five colour squares. Six pieces are cut in nine (corners keep their size, the edges and the middle stretch);
     the pill and the bar are cut in three (the ends keep their shape, the middle stretches sideways). layout() holds the character
     sheet only; uiLayout() is the one table for this sheet, in sheet pixels: the box of each piece, its cut lines (inset, the
     distance of each line from the box's edge), its mode and the sentence an artist reads. The card's bottom inset is 13 plus the
     lip of the dock's card button (UI_LIP below, the same number as LIP in slots-dock.js).
     The filled sheet is drawn once per piece with the engine's own primitives in the theme given (a UI theme; the toy theme when none
     is given), the shapes the match draws today for a designed UI style: the panel and tray as the result card and the dock's
     base draw them, the card and the well as the dock's card button and slot frame, the button, pill and bar as TWC.draw's own.
     The five squares are the theme's colours for those keys, with a fallback where a theme lacks one (tray, trayEdge, trayInk, well
     and plate). The picture is see-through where nothing is drawn. The blank template shows each piece's name, its box dotted, its
     cut lines and the words for how it stretches, with the cells not used marked as on the character sheet.

   WHERE THE FILLED FRAMES COME FROM (the game's own drawings, so the sheet is the real code art sampled at fixed points)
     Grunt, Brute, Charger  TWC.draw.unit kinds 'grunt', 'brute', 'runner'. Walk and run frames 1, 2, 3 are the engine's stride
                            sin(phase x freq) at +1, 0 and -1 (phase pi/2, 0 and 3 pi/2 over freq, so even the Charger's speed lines
                            differ). The attack pose is the standing figure (frame 2) braced: a transform about the feet that makes
                            it 10% wider and 10% shorter and leans it 1.5 (x its scale) toward its facing, so it is a different
                            drawing from every walk frame. The engine draws its weapons only inside a swing, so the two weapons are
                            redrawn here to the shapes of engine.js attackFx: the sword a 15 long iron blade 3 wide with a 7 wide dark
                            wood crossguard at the grip, the club a dark wood handle 5 x 12 and a wood head 10 x 11.
     Giant                  the engine's brute with TWC.slotsView.kit.crown, as the field draws it; its club is the Brute's at the
                            Giant's scale.
     Guard                  TWC.slotsView.kit.guard: stand 1, 2, 3 are his bob low (at rest), middle and high.
     Gate                   TWC.draw.gate with part 'back' (no health bar); under 75%, 50% and 25% add TWC.slotsView.kit.gateDamage
                            stage 1, 2 and 3 at the gate's scale (the same drawing the match puts on its gates); destroyed is
                            broken: true.
     Tower                  TWC.draw.tower 'cannon' on wheels, recoil 0, 1 and 0.5, its lowest point on the feet line (the game draws
                            it on a circle, see THE GROUND CIRCLE below; the filled sheet has no circle, marks are on the template only).
     Dart                   TWC.draw.shot 'bolt' pointing up.
   The figures are drawn with a shallow copy of the theme in use (the toy theme unless draw() is given opts.theme) whose shadow is
   switched off (shadow 'none', and a clear 'shade' colour for the gate's wall shadow), so no ground shadow is in the sheet: the
   game draws its own. The background is drawn in the theme as it is, and the five colour squares and the icon's tile take their
   colours from it.

   THE GROUND CIRCLE (plan .plans/ltw-board-round-2.md, step 4, contract C5 to C7)
     On the board a tower stands on a circle: an ellipse rx 15 and ry 5.5 game px, the tower's picture drawn with its feet line 5.5 px
     (one ry) below the circle's middle at the tower scale 0.8, from a sheet drawn at 2.7 sheet px a unit. One game px is therefore
     2.7 / 0.8 sheet px, so on the sheet the circle is an ellipse rx 50.6 and ry 18.6 whose front (lower) edge is on the feet line:
     layout() gives each tower cell ground { x, y, rx, ry } (x the cell's centre, y the feet line minus ry; null on every other cell).
     The template draws it dashed and purple with the word "ground"; the preview's Tower tile draws the game's solid plate under the
     tower (the side's light colour at 0.85, an ink edge 1.6 wide) and one empty dashed marker beside it, at the game's proportions.

   THE HAND AND THE GRIP
     The hand mark of a pose cell is the engine's grip point for that figure, relative to its body centre (the Grunt 7 right and 2
     above it, the Brute and Giant 15 right and 2 below it), times the figure's scale, put through the pose's brace. The grip mark of
     a weapon cell (its pivot) is at PIVOT: the middle of the cell across and 200 px down, low enough that a weapon twice as long as
     the Toybox club still fits above it. The preview puts the weapon cell's pivot on the pose cell's hand point.

   THE RALLY FLAG CELL (plan .plans/ltw-pack-flag-and-check-cleanup.md, Contract F2)
     Row 1, column 6: one picture of a flag on its pole, drawn upright, the foot of the pole on the foot mark (128, 248 in the cell) and
     the cloth flying to the right. The game plants it, rocks it, ripples the cloth and turns it round on the right edge of the field.
     The numbers are the take's (TWC.rallyTakes.GUIDE, sheet 13: left of x 137 stays still, from 137 to 240 the cloth ripples, nothing
     right of 240 or below 248 shows); this file reads them when the take is loaded and falls back to the same numbers (FLAG_GUIDE).
     The blank template draws in that cell, besides its name and size, a small cross on the foot with the word "foot", a dashed line at
     137 with "ripples", a thin line at 240 with "end" and a thin line at 248 with "ground". The filled sheet draws the take's own
     picture (TWC.rallyTakes.picture(ctx, theme, 'you')) at scale 1, its 0, 0 on the cell's top left, and nothing in that cell when the
     take is not loaded. A pack that leaves the cell empty gets the game's own flag (TWC.slotsPacks.flagOf).

   THE PREVIEW (everything in it for a figure is copied out of the filled sheet's cells with drawImage)
     Walk, run, stand   the three frames in the order 1, 2, 3, 2 at 6 frames a second, with "frame n of 3"; the tower's fire is its
                        three cells in order.
     Attack             the pose cell, then the weapon cell turned about its pivot at the hand point, on a smooth clock: a swing of
                        SWING.time (0.3 s), then a rest, every SWING.cycle (1 s). The angle is attackFx's: the sweep runs evenly
                        across the front (fa - 1.15 fy + 2.3 fy k), the slam eases up over the first half and down over the second
                        (fa + fy (0.25 - 2.3 up) x -1). The Grunt's sword holds, then turns back to the start in the rest; the slam
                        ends where it began. Drawn by the game, marked "game adds" on the tile: the body's lunge (5 x scale toward
                        its facing by sin(pi k)), the Grunt's swoosh and the Brute's and Giant's ground crack and dust ring.
                        An attack tile is framed on its whole swing (VIEW: a point of the pose cell at the tile's middle, at
                        0.42 or 0.44 instead of a walk tile's 0.5), so the weapon stays inside the tile at every angle.
     Strike             the Guard's stand 2 cell jabbed 4 x scale forward and back over JAB.time (0.22 s), every SWING.cycle.
     Gate               the five gate cells in turn, one a second, with the stage's name.

   TWC.packPage = {
     boot(document)   builds the page in packs.html: draws the five pictures and the live preview, fills the sound and music tables,
                      wires the switches and the buttons, and sets ready. ?capture=1 sets TWC.capture, adds the class "capture" to
                      <html> and runs no animation loop (the preview is drawn once at 0 s; draw(t) moves it).
     layout()         the cell table, a fresh copy every call: { sheet, cells, unused, background, icon, preview, fps, turn }. cells are 36
                      { name, label, row, col, x, y, w, h, kind ('art' | 'colour'), figure, anim ('walk' | 'run' | 'stand' | 'pose'
                      | 'weapon' | 'idle' | 'fire' | null), frame, frames, order, loop, fps, feet, centre, hand, pivot, swing,
                      weapon, stage, ground, recoil, colour }: row and col count from 1, x, y, w, h are pixels on the sheet, feet is the
                      feet line's y on the sheet (null where a picture has none, the weapons included), centre the centre mark
                      { x, y }; order [1, 2, 3, 2] on walk, run and stand cells; hand { x, y } on an attack pose cell; pivot
                      { x, y }, swing 'sweep' | 'slam' and weapon 'sword' | 'club' on a weapon cell; stage 0 to 4 on a gate cell
                      (0 whole, 1 under 75%, 2 under 50%, 3 under 25%, 4 destroyed); ground { x, y, rx, ry } on a tower cell (the circle it stands on, sheet
                      pixels); null where a field does not apply. Points are
                      sheet pixels. Names: <fig>_walk_1..3, <fig>_pose, <fig>_weapon (fig grunt, brute, giant), charger_run_1..3,
                      guard_stand_1..3, gate_whole, gate_75, gate_50, gate_25, gate_broken, tower_idle, tower_fire_1,
                      tower_fire_2, dart, colour_you, colour_light, colour_dark, colour_lane, colour_ground, and flag (the Rally
                      flag, row 1 column 6, figure 'flag', its feet line the foot of the pole 248 px down the cell). unused are the 2
                      cells not used (row 2 and row 3, column 6). preview: { w, h, tiles, swing, jab, stageEvery } (a tile is { row, word, kind, x, y, w, h, cells, ... } and the
                      Tower tile also k, dx, unit, plate and marker, the circles it draws, in preview pixels; null on the others). turn is how the game turns each figure for
                      the player at the top: { grunt, brute, giant, guard, gate, tower: 'none' (drawn the same way up), charger:
                      'flip', dart: 'aim' (turned to the way it flies) }. The page, tools/check-packs.mjs and a future pack loader
                      read this one table.
     uiLayout()       the UI sheet's cell table, a fresh copy every call: { sheet: { w: 1280, h: 768 }, cell: 256, scale: 4, cells, unused }.
                      cells are 12 { name, label, row, col, x, y, w, h, kind ('piece' | 'colour'), mode ('nine' | 'three' | null),
                      box { x, y, w, h }, inset { l, t, r, b }, edge ('stretch'), says, colour ({ key } | null) } in sheet pixels (row
                      and col from 1; label is [title, what it is]). Names: panel, tray, card, well, button, pill, bar, colour_ink,
                      colour_tray_ink, colour_panel, colour_panel_dark, colour_plate (their keys: ink, trayInk, panel, panelDark,
                      plate). A colour square's box is its whole cell, and it has no inset and no edge. unused are the 3 cells not
                      used (row 2, columns 3 to 5). The page, tools/check-packs.mjs and the pack loader read this one table.
     draw(ctx, part, opts)   draws one picture into a 2D context at its full size: part 'sheet' (opts.filled), 'background'
                      (opts.guides), 'icon', 'preview' (opts.t seconds, opts.source the filled sheet's canvas to copy cells from),
                      'ui' (opts.filled: the UI sheet, 1280 x 768).
                      opts.theme (an engine theme object) is read by 'sheet' (filled), 'background', 'icon' and 'ui' (filled): left out,
                      they are drawn in the toy theme. The call puts back the look it found (TWC.setLook) when it is done. Two more options,
                      both left out by default: opts.image on 'background' (a picture drawn over the whole board instead of the
                      engine's field, under the guides) and opts.look on 'preview' (a ready look of TWC.slotsPacks: the figures then
                      come from that look's sheet through TWC.slotsPacks.draw, the helpers the match uses; an attack outside its live
                      swing, and any figure whose helper returns false, copy the look's cells as before).
     draw(t | { sheet: 'blank' | 'filled', guides, ui: 'blank' | 'filled', match: true | false, t })   after boot: flips the page's
                      switches (the character sheet's, the guides, the UI sheet's and "Match my pack") and redraws the preview at t (in
                      capture mode the match under "Play a match in this pack" is also moved to t seconds, and redrawn when match
                      changes). Returns { sheet, guides, t, ui, match } (ui and match as they stand).
     ready            false until boot has finished.
   }

   THE PACKS ON THE PAGE (plan .plans/ltw-slots-run-2-packs.md, step 5; the UI sheet added by step 4 of .plans/ltw-slots-ui-pack.md). All of this needs TWC.slotsPacks (slots-packs.js, loaded after this
   file, so it is touched only at boot and later, never at load); without it the page is as it was: Blobbins (the first pack, drawn in the Toybox style) only, no pack buttons.
     Pack buttons   one #pack-pick-<id> a pack in TWC.slotsPacks.list() (Blobbins first), the chosen one aria-pressed. A choice calls
                    wear(id, other(id)), then redraws the filled sheet, the background (both, with and without guides), the icon and the
                    preview from that pack's look. A code pack's pictures are drawn with TWC.packPage's own drawing in the pack's theme;
                    a pack made from files shows the pictures it was given. The save buttons' names carry the id:
                    pack-sheet-<id>-1536x2048.png, pack-background-<id>-1080x1920.png, pack-background-guides-<id>-1080x1920.png,
                    pack-icon-<id>-256x256.png (the blank template keeps pack-sheet-blank-1536x2048.png).
     The UI sheet   the fourth heading, "4. The UI sheet (optional)": #ui-pack-note follows the chosen pack ("<Pack> brings its own UI
                    sheet." / "<Pack> has no UI sheet, so the game uses the base UI. This is the base UI as a sheet." / for a UI picture
                    that failed, the packs script's own sentence, "This picture is W x H. A UI sheet is 1280 x 768.", and the base
                    UI); switch #ui-show-blank and #ui-show-filled; canvases #ui-blank and #ui-filled (1280 x 768) in boxes
                    #ui-blank-box and #ui-filled-box. The filled one copies the chosen pack's UI sheet (look.ui.sheet, scaled to
                    1280 x 768) when that is ready, else the base UI as a sheet (uiSheet(first id of uiList()).sheet), else it is drawn
                    with draw(ctx, 'ui', { filled: true, theme }) in the best theme at hand; a file pack's UI picture that is still
                    loading shows the base and is looked at again on every frame and every draw() (no timers), then repainted.
                    save-ui-blank saves ui-sheet-blank-1280x768.png, save-ui-filled saves ui-sheet-<id>-1280x768.png (<id> the pack
                    whose UI is shown, else base). #ui-rows lists the seven pieces (title, what it is, how it stretches) and
                    #ui-colour-list the five colour squares (what each colours).
     Own sheet      #pack-file takes up to four pictures. Each is read as a data address and measured; by shape (same shape and at least
                    that big): 1536 x 2048 is the sheet, 1080 x 1920 the background, a square of 256 or more the icon, 1280 x 768 the UI
                    sheet (a picture of that shape that is smaller is still sorted as the UI sheet, and the packs script then says why it
                    cannot be used). Anything else gets "This picture is W x H. A sheet is 1536 x 2048." (and what the other three are) in
                    #pack-file-note. A sheet adds the pack "yours" ("Your sheet") through TWC.slotsPacks.add, with its button, and chooses
                    it; a background, an icon or a UI sheet chosen later is added to the same pack (added again with the pictures it
                    already has). A UI sheet chosen when there is no sheet of your own yet makes "yours" from the chosen pack's own
                    pictures (its look's sheet, background and icon) plus the UI. With no sheet yet and no pack to lend, the note says
                    what to choose.
     The match      #pack-match holds a phone-shaped canvas mounted through TWC.mount with TWC.slotsModes.round4.runnable (the toy theme,
                    pointer wiring as site.js does it), you wearing the chosen pack and the Rival the next one; #pack-match-restart is
                    its Restart. #ui-match is the switch "Match my pack: on" / "Match my pack: off" (aria-pressed), on when the page opens:
                    before the mount, on puts 'pack' in force with TWC.slotsPacks.setUi, off puts the first id of uiList() in force; a
                    click flips it, calls setUi, changes the words and, in capture mode, redraws the match as a pack choice does. A packs
                    script with no setUi, or one that throws, still mounts the match. The match follows a choice by itself on its next frame; in capture mode no frame runs, so a choice
                    redraws it with seek and draw({ t }) moves it. Nothing here starts a sound: the match unlocks audio on its own
                    first tap, as it does on the sheet page.
   The page's ids: canvases sheet-blank, sheet-filled, bg, bg-guides, icon, preview, ui-blank, ui-filled; switches sheet-show-blank,
   sheet-show-filled, bg-guides-toggle, ui-show-blank, ui-show-filled, ui-match; boxes sheet-blank-box, sheet-filled-box, bg-box, bg-guides-box,
   ui-blank-box, ui-filled-box; save buttons save-sheet-blank, save-sheet-filled, save-bg, save-bg-guides, save-icon, save-ui-blank, save-ui-filled;
   pack row pack-picks, pack-picks-note and pack-pick-<id>; UI note ui-pack-note and lists ui-rows, ui-colour-list; file picker pack-file and
   pack-file-note; match pack-match, pack-match-restart and pack-match-note; music buttons tune-loop, tune-raid, tune-late, tune-win, tune-lose,
   tune-stop; sound buttons sfx-<slot id>-<step>.
*/
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI;

  /* ------------------------------------------------------------------ sizes */
  const CELL = 256, COLS = 6, ROWS = 8;
  const SHEET = { w: CELL * COLS, h: CELL * ROWS };
  const BG = { w: 1080, h: 1920, box: { w: 360, h: 640 }, scale: 3 };
  const ICON = { w: 256, h: 256 };
  const FPS = 6;
  const FILL = 0.8;                     // a figure fills about this much of its cell (the dotted box in the template)
  const INK = '#2b2238';
  const MARK = { feet: '#d0553f', centre: '#2f7fbf', hand: '#1e9a55', ground: '#8e4fc0' };   // the template's marks: red, blue, green for hand and grip, purple for a tower's ground circle

  // Each figure's size and feet line, in sheet pixels, chosen so every frame of it fits inside the dotted box (10% to 90% of its
  // cell) and the figure's frames together are centred on the centre mark. s: the drawing's scale; feet: the feet line, px from the
  // cell's top (for the dart, the tip's y); dx: px the figure is drawn right of the cell's middle (the Grunt's shield sticks out on
  // its left, so it moves right to sit centred). Measured from the engine's drawings (tools/check-packs.mjs checks the fit).
  const FIG = {
    grunt: { s: 6.5, feet: 198, dx: 19 },
    brute: { s: 4.3, feet: 216 },
    giant: { s: 4.3, feet: 216 },
    charger: { s: 5.5, feet: 150 },
    guard: { s: 4.8, feet: 190 },
    gate: { s: 2.85, feet: 204 },
    tower: { s: 2.7, feet: 219 },
    dart: { s: 4.4, feet: 62 },
    flag: { s: 1, feet: 248 },          // the Rally flag: drawn at scale 1, the foot of its pole 248 px down the cell (FLAG_GUIDE.foot.y)
  };
  // What a pack's flag must respect, the numbers of TWC.rallyTakes.GUIDE (sheet 13) for when that script is not loaded: the cell, the
  // foot of the pole, where the cloth starts to ripple (left of it stays still) and the last x the game shows.
  const FLAG_GUIDE = { cell: 256, foot: { x: 128, y: 248 }, still: 137, end: 240 };
  // The circle a tower stands on, as the game's board draws it (slots-view.js BOARD_TOWER rx 15 and ry 5.5 game px, the tower picture at
  // the tower scale TS 0.8; tools/check-packs.mjs reads those numbers from that file and fails on a mismatch). One game px is
  // FIG.tower.s / TOWER_GAME.scale sheet px, so on the sheet the circle is an ellipse rx 50.6 and ry 18.6. Its front (lower) edge is
  // on the feet line: the game draws the tower's picture 5.5 px (one ry) below the circle's middle.
  const TOWER_GAME = { rx: 15, ry: 5.5, scale: 0.8 };
  const GROUND = { rx: TOWER_GAME.rx / TOWER_GAME.scale * FIG.tower.s, ry: TOWER_GAME.ry / TOWER_GAME.scale * FIG.tower.s };
  // The engine's numbers this file matches: a unit's body centre sits this far above its feet (x scale), the field's values.
  const BODY = { grunt: 11, brute: 15, giant: 15, charger: 9, guard: 11 };
  const WALK_FREQ = { grunt: 8, brute: 5, giant: 5, charger: 14 };   // the engine's stride: sin(phase x freq)
  const STRIDE = [PI / 2, 0, 1.5 * PI];                               // frames 1, 2, 3: the stride at +1, 0 and -1
  const GUARD_BOB_FREQ = 8;                                           // kit.guard's bob: |sin(phase x 8)| x 1.6
  const GUARD_BOB = [0, PI / 6, PI / 2];                              // stand 1, 2, 3: bob low (0), middle (0.8), high (1.6)
  const ORDER = [1, 2, 3, 2];                                         // how walks, runs and stands play
  const GATE_H = 40;                                                  // the engine's gate height: the wall's base is GATE_H / 2 below its centre
  // The attack pose's brace, about the feet: wider by sx, shorter by sy, and moved lean x scale toward its facing (up).
  const BRACE = { sx: 1.1, sy: 0.9, lean: 1.5 };
  // The engine's grip point (attackFx) relative to the body centre, for your side (facing up), at scale 1.
  const GRIP = { grunt: { x: 7, y: -2 }, brute: { x: 15, y: 2 }, giant: { x: 15, y: 2 } };
  const WEAPON = {
    grunt: { kind: 'sword', swing: 'sweep', extra: 'swoosh' },
    brute: { kind: 'club', swing: 'slam', extra: 'crack' },
    giant: { kind: 'club', swing: 'slam', extra: 'crack' },
  };
  const PIVOT = { x: 128, y: 200 };                                   // the grip mark in a weapon cell, px from the cell's top left
  // The preview's clocks: one swing of `time` seconds every `cycle`; the sweep holds `hold`, then turns back to its start over `back`.
  const SWING = { time: 0.3, cycle: 1, hold: 0.15, back: 0.3 };
  const LUNGE = 5;                                                    // draw.unit's lunge in a swing (x scale)
  const JAB = { time: 0.22, px: 4 };                                  // the field's guard strike: 4 px forward and back (x scale)
  const STAGE_EVERY = 1;                                              // the Gate tile shows a new stage every second
  // How an attack tile frames its swing: the point of the pose cell (px from its top left) put at the tile's middle, and the scale.
  // The whole swing (the weapon at every angle, the lunge, the swoosh or the crack) stays inside the tile; a walk tile is 0.5.
  const VIEW = { grunt: { x: 160, y: 99, k: 0.42 }, brute: { x: 137, y: 127, k: 0.44 }, giant: { x: 137, y: 124, k: 0.44 } };

  // The colour squares: palette keys of the toy theme, with its values as a fallback.
  const SWATCH = [
    { name: 'colour_you', key: 'you', word: 'your colour', hex: '#2fa3dc' },
    { name: 'colour_light', key: 'youLight', word: 'its light', hex: '#a6e1ff' },
    { name: 'colour_dark', key: 'youDark', word: 'its dark', hex: '#1f6f99' },
    { name: 'colour_lane', key: 'lane1', word: 'the lane', hex: '#f0dca8' },
    { name: 'colour_ground', key: 'bg', word: 'the ground', hex: '#8ccf72' },
  ];
  // The gate's five pictures: [name, words, stage, row, col], and a line for the blank template.
  const GATES = [
    ['gate_whole', 'whole', 0, 5, 1, 'the gate at full health'],
    ['gate_75', 'under 75%', 1, 5, 4, 'shown once its health is under 75%'],
    ['gate_50', 'under 50%', 2, 6, 1, 'shown once its health is under 50%'],
    ['gate_25', 'under 25%', 3, 6, 4, 'shown once its health is under 25%'],
    ['gate_broken', 'destroyed', 4, 7, 1, 'shown when the gate falls'],
  ];
  const UNUSED = [[2, 6], [3, 6]];

  // The rows as the page lists them, in the plan's order.
  const ROW_TEXT = [
    { row: 1, title: 'Grunt', says: 'walk 1, 2 and 3, the attack pose, the weapon (a sword), then the Rally flag' },
    { row: 2, title: 'Brute', says: 'walk 1, 2 and 3, the attack pose, the weapon (a club), one cell not used' },
    { row: 3, title: 'Giant', says: 'walk 1, 2 and 3, the attack pose, the weapon (a club), one cell not used' },
    { row: 4, title: 'Charger and Guard', says: 'the Charger\'s run 1, 2 and 3, then the Guard\'s stand 1, 2 and 3 (he never walks far)' },
    { row: 5, title: 'Gate', says: 'whole, and under 75% of its health, each three cells wide' },
    { row: 6, title: 'Gate', says: 'under 50% and under 25% of its health, each three cells wide' },
    { row: 7, title: 'Gate and tower', says: 'gate destroyed (three cells wide), tower idle, tower firing 1, tower firing 2' },
    { row: 8, title: 'Dart and colours', says: 'the dart, then five colour squares: your colour, its light, its dark, the lane, the ground' },
  ];

  /* ------------------------------------------------------------------ the cell table */
  // Where the hand mark of a figure's pose cell sits, in sheet pixels (cell top left x, y): the engine's grip point through the brace.
  function handOf(fig, x, y) {
    const f = FIG[fig], gp = GRIP[fig], s = f.s;
    const dx = gp.x * s, dy = -BODY[fig] * s + gp.y * s;          // from the feet, before the brace
    return { x: x + CELL / 2 + (f.dx || 0) + BRACE.sx * dx, y: y + f.feet + BRACE.sy * dy - BRACE.lean * s };
  }
  // The pose's body centre after the brace, in sheet pixels.
  function bodyOf(fig, x, y) {
    const f = FIG[fig], s = f.s;
    return { x: x + CELL / 2 + (f.dx || 0), y: y + f.feet - BRACE.sy * BODY[fig] * s - BRACE.lean * s };
  }

  function buildCells(theme) {
    const cells = [], unused = [];
    const put = (row, col, span, o) => {
      const x = (col - 1) * CELL, y = (row - 1) * CELL, w = span * CELL, h = CELL;
      const f = o.figure ? FIG[o.figure] : null;
      const moving = o.anim === 'walk' || o.anim === 'run' || o.anim === 'stand';
      cells.push({
        name: o.name, label: o.label, row, col, x, y, w, h, kind: o.kind || 'art',
        figure: o.figure || null, anim: o.anim || null, frame: o.frame || null, frames: o.frames || null,
        order: moving ? ORDER.slice() : null,
        loop: typeof o.loop === 'boolean' ? o.loop : null, fps: moving || o.anim === 'idle' || o.anim === 'fire' ? FPS : null,
        feet: f && o.figure !== 'dart' && o.anim !== 'weapon' ? y + f.feet : null,
        centre: o.kind === 'colour' ? null : { x: x + w / 2, y: y + h / 2 },
        hand: o.anim === 'pose' ? handOf(o.figure, x, y) : null,
        pivot: o.anim === 'weapon' ? { x: x + PIVOT.x, y: y + PIVOT.y } : null,
        swing: o.anim === 'weapon' ? WEAPON[o.figure].swing : null,
        weapon: o.anim === 'weapon' ? WEAPON[o.figure].kind : null,
        stage: typeof o.stage === 'number' ? o.stage : null,
        ground: o.figure === 'tower' ? { x: x + w / 2, y: y + f.feet - GROUND.ry, rx: GROUND.rx, ry: GROUND.ry } : null,
        recoil: typeof o.recoil === 'number' ? o.recoil : null,
        colour: o.colour || null,
      });
    };
    const units = [['grunt', 'Grunt'], ['brute', 'Brute'], ['giant', 'Giant']];
    units.forEach(([fig, word], i) => {
      for (let k = 1; k <= 3; k++) put(i + 1, k, 1, { name: fig + '_walk_' + k, label: [word, 'walk ' + k], figure: fig, anim: 'walk', frame: k, frames: 3, loop: true });
      put(i + 1, 4, 1, { name: fig + '_pose', label: [word, 'attack pose'], figure: fig, anim: 'pose' });
      put(i + 1, 5, 1, { name: fig + '_weapon', label: [word, 'weapon (' + WEAPON[fig].kind + ')'], figure: fig, anim: 'weapon' });
      if (i === 0) put(1, 6, 1, { name: 'flag', label: ['Rally flag', 'flying right'], figure: 'flag' });
    });
    for (let k = 1; k <= 3; k++) put(4, k, 1, { name: 'charger_run_' + k, label: ['Charger', 'run ' + k], figure: 'charger', anim: 'run', frame: k, frames: 3, loop: true });
    for (let k = 1; k <= 3; k++) put(4, 3 + k, 1, { name: 'guard_stand_' + k, label: ['Guard', 'stand ' + k], figure: 'guard', anim: 'stand', frame: k, frames: 3, loop: true });
    for (const [name, words, stage, row, col] of GATES) put(row, col, 3, { name, label: ['Gate', words], figure: 'gate', stage });
    put(7, 4, 1, { name: 'tower_idle', label: ['Tower', 'idle'], figure: 'tower', anim: 'idle', frame: 1, frames: 1, loop: true, recoil: 0 });
    put(7, 5, 1, { name: 'tower_fire_1', label: ['Tower', 'firing 1'], figure: 'tower', anim: 'fire', frame: 1, frames: 2, loop: false, recoil: 1 });
    put(7, 6, 1, { name: 'tower_fire_2', label: ['Tower', 'firing 2'], figure: 'tower', anim: 'fire', frame: 2, frames: 2, loop: false, recoil: 0.5 });
    put(8, 1, 1, { name: 'dart', label: ['Dart', 'flying'], figure: 'dart' });
    SWATCH.forEach((sw, i) => put(8, 2 + i, 1, { name: sw.name, label: ['Colour', sw.word], kind: 'colour', colour: { key: sw.key, hex: hexOf(sw, theme) } }));
    for (const [row, col] of UNUSED) {
      unused.push({ name: 'unused_' + row + '_' + col, row, col, x: (col - 1) * CELL, y: (row - 1) * CELL, w: CELL, h: CELL, kind: 'unused' });
    }
    return { cells, unused };
  }
  // A colour square's fill: the theme's palette value for its key, with the toy value as a fallback.
  function hexOf(sw, th) {
    const v = th && th.c && th.c[sw.key];
    return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : sw.hex;
  }

  // The game box's guides, read from the view's layout (with the same numbers as a fallback).
  function guideBox() {
    const L = TWC.slotsView && TWC.slotsView.layout;
    const rect = (r, d) => (r && Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.w) && Number.isFinite(r.h) ? { x: r.x, y: r.y, w: r.w, h: r.h } : d);
    const lane = L && L.lane && Number.isFinite(L.lane.x0) && Number.isFinite(L.lane.x1) ? { x0: L.lane.x0, x1: L.lane.x1 } : { x0: 112, x1: 248 };
    const edges = L && L.zones && L.zones.edges && Number.isFinite(L.zones.edges.you) && Number.isFinite(L.zones.edges.them)
      ? { you: L.zones.edges.you, them: L.zones.edges.them } : { you: 440 - 43 * 3.38, them: 440 - 57 * 3.38 };
    const gate = (s, d) => rect(L && typeof L.gateRect === 'function' ? L.gateRect(s) : null, d);
    return {
      lane, raid: edges,
      gates: [gate(0, { x: 100, y: 418, w: 160, h: 70 }), gate(1, { x: 100, y: 34, w: 160, h: 70 })],
      top: rect(L && L.hud, { x: 0, y: 0, w: 360, h: 36 }),
      cards: rect(L && L.dock, { x: 0, y: 500, w: 360, h: 140 }),
    };
  }

  // The live preview: one row a figure, one tile a move. kind 'frames' (cells in frame order, played by `order` at FPS), 'swing'
  // (a pose and its weapon on the swing clock), 'jab' (one cell pushed forward and back) or 'stages' (the gate's five cells in turn).
  const PREVIEW = { w: 344, h: 948, tile: 128, rowH: 140, labelW: 70, wideW: 264, wideH: 88, stand: { dx: 38, gap: 60 } };
  const walkCells = (p) => [1, 2, 3].map((k) => p + k);
  const PREVIEW_ROWS = [
    { label: 'Grunt', tiles: [{ word: 'Walk', kind: 'frames', cells: walkCells('grunt_walk_') }, { word: 'Attack', kind: 'swing', fig: 'grunt' }] },
    { label: 'Brute', tiles: [{ word: 'Walk', kind: 'frames', cells: walkCells('brute_walk_') }, { word: 'Attack', kind: 'swing', fig: 'brute' }] },
    { label: 'Giant', tiles: [{ word: 'Walk', kind: 'frames', cells: walkCells('giant_walk_') }, { word: 'Attack', kind: 'swing', fig: 'giant' }] },
    { label: 'Charger', tiles: [{ word: 'Run', kind: 'frames', cells: walkCells('charger_run_') }] },
    { label: 'Guard', tiles: [{ word: 'Stand', kind: 'frames', cells: walkCells('guard_stand_') }, { word: 'Strike', kind: 'jab', cell: 'guard_stand_2' }] },
    { label: 'Tower', tiles: [{ word: 'Fire', kind: 'frames', cells: ['tower_idle', 'tower_fire_1', 'tower_fire_2'], order: [1, 2, 3], stand: true }] },
    { label: 'Gate', tiles: [{ word: 'Damage', kind: 'stages', cells: GATES.map((gt) => gt[0]), wide: true }] },
  ];
  function previewTiles(cells) {
    const out = [];
    PREVIEW_ROWS.forEach((r, i) => {
      r.tiles.forEach((tl, j) => {
        const wide = !!tl.wide || !!tl.stand;
        const t = {
          row: r.label, word: tl.word, kind: tl.kind,
          x: PREVIEW.labelW + j * (PREVIEW.tile + 8), y: 8 + i * PREVIEW.rowH, w: wide ? PREVIEW.wideW : PREVIEW.tile, h: tl.stand ? PREVIEW.tile : wide ? PREVIEW.wideH : PREVIEW.tile,
          cells: [], order: null, fps: null, pose: null, weapon: null, swing: null, extra: null, every: null, view: null,
          k: null, dx: 0, unit: null, plate: null, marker: null,
        };
        // A tile that stands its figure on the game's circles (the Tower tile): the cell is copied k preview px to a sheet px, dx px right
        // of the tile's left edge; plate is the solid circle under the tower and marker the empty dashed one beside it (preview px, middle
        // and radii), unit the preview px to a game px (for line widths). The picture's feet line is one ry below the circles' middle.
        if (tl.stand) {
          const g = (cells || []).find((c) => c.name === tl.cells[0]), k = PREVIEW.tile / CELL;
          if (g && g.ground) {
            t.k = k; t.dx = PREVIEW.stand.dx; t.unit = k * FIG.tower.s / TOWER_GAME.scale;
            t.plate = { x: t.x + t.dx + (g.ground.x - g.x) * k, y: t.y + (g.ground.y - g.y) * k, rx: g.ground.rx * k, ry: g.ground.ry * k };
            t.marker = { x: t.plate.x + PREVIEW.stand.gap, y: t.plate.y, rx: t.plate.rx, ry: t.plate.ry };
          }
        }
        if (tl.kind === 'frames') { t.cells = tl.cells.slice(); t.order = (tl.order || ORDER).slice(); t.fps = FPS; }
        else if (tl.kind === 'swing') {
          t.pose = tl.fig + '_pose'; t.weapon = tl.fig + '_weapon'; t.cells = [t.pose, t.weapon];
          t.swing = WEAPON[tl.fig].swing; t.extra = WEAPON[tl.fig].extra; t.view = Object.assign({}, VIEW[tl.fig]);
        } else if (tl.kind === 'jab') { t.cells = [tl.cell]; }
        else if (tl.kind === 'stages') { t.cells = tl.cells.slice(); t.every = STAGE_EVERY; }
        out.push(t);
      });
    });
    return out;
  }

  // How the game turns each figure for the player at the top (a fresh copy every call). 'none': drawn the same way up; 'flip': flipped
  // about the figure's body centre; 'aim': turned to the way it flies. A pack seen from straight above may ask for every 'none' to be a 'flip'.
  function turnTable() {
    return { grunt: 'none', brute: 'none', giant: 'none', guard: 'none', gate: 'none', tower: 'none', charger: 'flip', dart: 'aim' };
  }

  // The table for a theme: the colour squares carry that theme's five colours. layout() is the toy table; the sheet draws its own.
  function layoutIn(theme) {
    const { cells, unused } = buildCells(theme);
    return {
      sheet: { w: SHEET.w, h: SHEET.h, cell: CELL, cols: COLS, rows: ROWS, fill: FILL, facing: 'up', rowText: ROW_TEXT.map((r) => Object.assign({}, r)) },
      cells, unused,
      background: { w: BG.w, h: BG.h, box: { w: BG.box.w, h: BG.box.h }, scale: BG.scale, guides: guideBox() },
      icon: { w: ICON.w, h: ICON.h },
      preview: { w: PREVIEW.w, h: PREVIEW.h, tiles: previewTiles(cells),swing: Object.assign({}, SWING), jab: Object.assign({}, JAB), stageEvery: STAGE_EVERY },
      fps: FPS,
      turn: turnTable(),
    };
  }
  function layout() { return layoutIn(toyTheme()); }

  /* ------------------------------------------------------------------ the theme the figures are drawn in */
  // A shallow copy of the given theme with its ground shadow off: groundShadow draws nothing for shadow 'none' (unless forced, which
  // only a flyer does), and the gate's wall shadow is painted in th.c.shade, so a clear shade hides it. engine.js is not touched.
  // One copy is kept for each theme it is asked about.
  const PACK_COPIES = new WeakMap();
  function packTheme(base) {
    if (!base || typeof base !== 'object' || !base.c) return null;
    let th = PACK_COPIES.get(base);
    if (!th) {
      th = Object.assign({}, base, { shadow: 'none', c: Object.assign({}, base.c, { shade: 'rgba(0,0,0,0)' }) });
      PACK_COPIES.set(base, th);
    }
    return th;
  }
  function toyTheme() { return (TWC.themes && TWC.themes.toy) || null; }
  // The theme a picture is drawn in: opts.theme when it is a theme object, else the toy theme (the toy theme is read only then).
  function themeOf(o) {
    const t = o && o.theme;
    return t && typeof t === 'object' && t.c && typeof t.c === 'object' ? t : toyTheme();
  }
  // The look the engine is drawing in now (put back when a picture is done); the theme drawn in when the engine cannot say.
  function lookNow(fallback) {
    const l = typeof TWC.look === 'function' ? TWC.look() : null;
    return l && l.c ? l : fallback;
  }
  function putBack(look) { if (look && typeof TWC.setLook === 'function') TWC.setLook(look, 0); }
  function kit() { return TWC.slotsView && TWC.slotsView.kit ? TWC.slotsView.kit : null; }
  function num(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v : d; }
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function colourOf(th, key, d) { const v = th && th.c && th.c[key]; return typeof v === 'string' ? v : d; }
  // A picture's size: an image's natural size, else the width and height a canvas has.
  function sizeOf(img) {
    if (!img || typeof img !== 'object') return { w: 0, h: 0 };
    return { w: num(img.naturalWidth, 0) || num(img.width, 0), h: num(img.naturalHeight, 0) || num(img.height, 0) };
  }
  // The TWC.slotsPacks of this page, or null when its script is not loaded (it loads after this one, so ask at use, never at load).
  function packs() {
    const P = TWC.slotsPacks;
    return P && typeof P === 'object' && typeof P.list === 'function' && typeof P.wear === 'function' && typeof P.prepare === 'function' && P.draw && typeof P.draw === 'object' ? P : null;
  }

  /* ------------------------------------------------------------------ one figure in its cell */
  // The stride at frame 1, 2, 3: +1, 0 and -1.
  function stridePhase(fig, frame) { return STRIDE[(frame - 1) % 3] / WALK_FREQ[fig]; }

  function drawFigure(ctx, th, cell) {
    const f = FIG[cell.figure];
    if (!f) return;
    const D = TWC.draw, K = kit();
    const cx = cell.x + cell.w / 2 + (f.dx || 0), feet = cell.y + f.feet, s = f.s;
    const fig = cell.figure;
    if (fig === 'flag') { drawFlagPicture(ctx, th, cell); return; }
    if (cell.anim === 'weapon') { drawWeapon(ctx, th, cell); return; }
    if (fig === 'grunt' || fig === 'brute' || fig === 'giant' || fig === 'charger') {
      if (!D || typeof D.unit !== 'function') return;
      const kind = fig === 'grunt' ? 'grunt' : fig === 'charger' ? 'runner' : 'brute';
      const moving = cell.anim === 'walk' || cell.anim === 'run';
      const phase = moving ? stridePhase(fig, cell.frame) : 0;
      const by = feet - BODY[fig] * s;
      const brace = cell.anim === 'pose';
      if (brace) {
        // the brace, about the feet: wider, shorter, leaning toward its facing (up)
        ctx.save();
        ctx.translate(cx, feet - BRACE.lean * s); ctx.scale(BRACE.sx, BRACE.sy); ctx.translate(-cx, -feet);
      }
      D.unit(ctx, th, kind, cx, by, { side: 'you', phase, scale: s });
      if (fig === 'giant' && K && typeof K.crown === 'function') K.crown(ctx, th, cx, by, s, phase);
      if (brace) ctx.restore();
    } else if (fig === 'guard') {
      if (!K || typeof K.guard !== 'function') return;
      // stand 1, 2, 3: his bob low, middle and high
      const phase = GUARD_BOB[(num(cell.frame, 1) - 1) % 3] / GUARD_BOB_FREQ;
      K.guard(ctx, th, cx, feet - BODY.guard * s, { side: 'you', scale: s, phase });
    } else if (fig === 'gate') {
      if (!D || typeof D.gate !== 'function') return;
      const gy = feet - (GATE_H / 2) * s, stage = num(cell.stage, 0);
      ctx.save();
      ctx.translate(cx, gy); ctx.scale(s, s);
      D.gate(ctx, th, 0, 0, 'you', 75, 75, { part: 'back', broken: stage === 4, phase: 0 });
      ctx.restore();
      if (stage >= 1 && stage <= 3 && K && typeof K.gateDamage === 'function') K.gateDamage(ctx, th, cx, gy, stage, { side: 'you', scale: s });
    } else if (fig === 'tower') {
      if (!D || typeof D.tower !== 'function') return;
      D.tower(ctx, th, 'cannon', cx, feet, { side: 'you', stage: 1, wheels: true, recoil: num(cell.recoil, 0), phase: 0, aim: -PI / 2, scale: s });
    } else if (fig === 'dart') {
      if (!D || typeof D.shot !== 'function') return;
      ctx.save();
      ctx.translate(cx, cell.y + f.feet); ctx.scale(s, s);
      D.shot(ctx, th, 'bolt', { x: 0, y: 0, angle: -PI / 2, side: 'you' });
      ctx.restore();
    }
  }

  // The Rally take of sheet 13 (TWC.rallyTakes) when it is loaded and has its picture, else null: it is read at use, never at load.
  function flagTake() {
    const T = TWC.rallyTakes;
    return T && typeof T === 'object' && typeof T.picture === 'function' ? T : null;
  }
  // The numbers a flag must respect: the take's GUIDE when it has one, else this file's own (the same numbers).
  function flagGuide() {
    const T = TWC.rallyTakes, G = T && typeof T === 'object' ? T.GUIDE : null;
    const ok = G && typeof G === 'object' && G.foot && typeof G.foot === 'object' && Number.isFinite(G.foot.x) && Number.isFinite(G.foot.y) && Number.isFinite(G.still) && Number.isFinite(G.end);
    return ok ? { foot: { x: G.foot.x, y: G.foot.y }, still: G.still, end: G.end } : { foot: { x: FLAG_GUIDE.foot.x, y: FLAG_GUIDE.foot.y }, still: FLAG_GUIDE.still, end: FLAG_GUIDE.end };
  }
  // The filled sheet's flag cell: the take's own picture at scale 1, its 0, 0 on the cell's top left (nothing without the take).
  function drawFlagPicture(ctx, th, cell) {
    const T = flagTake();
    if (!T) return;
    ctx.save();
    ctx.translate(cell.x, cell.y);
    T.picture(ctx, th, 'you');
    ctx.restore();
  }

  // A weapon alone, pointing straight up, its grip on the cell's pivot, at its figure's scale: the shapes of engine.js attackFx
  // (there the sword is a 15 long iron chunk 3 wide from the grip with a 7 wide dark wood crossguard across the grip, and the club,
  // turned so its +y runs along the swing angle, a dark wood handle 5 x 12 from the grip and a wood head 10 x 11 from 10 out).
  function drawWeapon(ctx, th, cell) {
    const P = TWC.path, f = FIG[cell.figure], p = cell.pivot;
    if (!P || !f || !p || typeof TWC.paint !== 'function' || typeof TWC.chunk !== 'function') return;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.scale(f.s, f.s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (cell.weapon === 'sword') {
      P.begin(ctx); P.seg(ctx, 0, 0, 0, -15); TWC.chunk(ctx, th, 'iron', 3);
      P.begin(ctx); P.seg(ctx, -3.5, 0, 3.5, 0); TWC.chunk(ctx, th, 'woodDark', 2);
    } else {
      ctx.rotate(-PI);                    // the engine's rotate(a - pi / 2) with a = -pi / 2 (straight up)
      P.begin(ctx); P.rrect(ctx, -2.5, 0, 5, 12, 2); TWC.paint(ctx, th, 'woodDark', { lw: 0.7 });
      P.begin(ctx); P.rrect(ctx, -5, 10, 10, 11, 4.5); TWC.paint(ctx, th, 'wood', { lw: 0.8 });
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the sheet */
  function font(ctx, px, bold) { ctx.font = (bold ? 'bold ' : '') + px + 'px system-ui, Segoe UI, Arial, sans-serif'; }
  function label(ctx, str, x, y, px, bold, colour, align) {
    font(ctx, px, bold);
    ctx.fillStyle = colour || INK; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawSheet(ctx, filled, o) {
    // only the filled sheet is drawn in a theme (the blank template is plain marks and words)
    const base = filled ? themeOf(o) : null;
    const L = filled ? layoutIn(base) : layout();
    ctx.save();
    if (filled) {
      const th = packTheme(base), found = lookNow(base);
      if (th && typeof TWC.setLook === 'function') TWC.setLook(th, 0);
      const take = flagTake();
      for (const c of L.cells) {
        if (c.figure === 'flag' && !take) continue;          // the flag cell stays clear without the take (nothing is drawn, not even its clip)
        ctx.save();
        ctx.beginPath(); ctx.rect(c.x, c.y, c.w, c.h); ctx.clip();
        if (c.kind === 'colour') { ctx.fillStyle = c.colour.hex; ctx.fillRect(c.x, c.y, c.w, c.h); }
        else if (th) drawFigure(ctx, th, c);
        ctx.restore();
      }
      putBack(found);
    } else {
      L.cells.forEach((c) => blankCell(ctx, c));
      L.unused.forEach((c) => unusedCell(ctx, c));
    }
    ctx.restore();
  }

  // The green ring of the hand and grip marks, with its word.
  function ring(ctx, x, y, word, wx, wy, align) {
    ctx.strokeStyle = MARK.hand; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, PI * 2); ctx.stroke();
    ctx.fillStyle = MARK.hand;
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, PI * 2); ctx.fill();
    label(ctx, word, wx, wy, 16, true, MARK.hand, align);
  }

  // A blank cell: its name, the box a figure fills, its feet line, its centre mark, which way it faces and its size; a pose cell adds
  // the hand mark; a weapon cell has the grip mark and "points up" instead of the feet line, the centre mark and "faces up".
  function blankCell(ctx, c) {
    ctx.save();
    ctx.fillStyle = (c.row + c.col) % 2 ? '#f6f1e7' : '#efe8da';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#a89c86'; ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2);
    const word = c.label[0].toUpperCase(), what = c.label[1];
    if (c.kind === 'colour') {
      label(ctx, word, c.x + 16, c.y + 28, 24, true);
      label(ctx, what, c.x + 16, c.y + 54, 22, false);
      label(ctx, 'one flat colour,', c.x + c.w / 2, c.y + 150, 17, false, '#6b604f', 'center');
      label(ctx, 'fill the whole cell', c.x + c.w / 2, c.y + 174, 17, false, '#6b604f', 'center');
      label(ctx, c.w + ' x ' + c.h, c.x + 16, c.y + c.h - 16, 15, false, '#7d7262');
      ctx.restore();
      return;
    }
    if (c.figure === 'flag') {
      // the Rally flag: no dotted box, feet line or centre mark; the take's guides instead, then its name and size as every cell has
      flagGuides(ctx, c);
      label(ctx, word, c.x + 16, c.y + 28, 24, true);
      label(ctx, what, c.x + 16, c.y + 54, 22, false);
      label(ctx, c.w + ' x ' + c.h, c.x + 16, c.y + c.h - 16, 15, false, '#7d7262');
      ctx.restore();
      return;
    }
    // the box a figure fills (about 80% of the cell)
    const bx = c.x + c.w * (1 - FILL) / 2, by = c.y + c.h * (1 - FILL) / 2;
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = '#b5a98f'; ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, c.w * FILL, c.h * FILL);
    ctx.setLineDash([]);
    if (c.anim === 'weapon') {
      // the grip mark, and an arrow up from it: the way the weapon points
      const p = c.pivot;
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = MARK.hand; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 16); ctx.lineTo(p.x, c.y + 88); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - 9, c.y + 89); ctx.lineTo(p.x, c.y + 78); ctx.lineTo(p.x + 9, c.y + 89); ctx.stroke();
      label(ctx, 'points', p.x + 16, c.y + 88, 13, false, '#6b604f', 'left');
      label(ctx, 'up', p.x + 16, c.y + 104, 13, false, '#6b604f', 'left');
      ring(ctx, p.x, p.y, 'grip', p.x + 18, p.y, 'left');
    } else {
      // a tower's ground circle: dashed, in its own colour, its front edge on the feet line (drawn first, so the red line is over it)
      if (c.ground) {
        const g = c.ground;
        ctx.setLineDash([10, 7]);
        ctx.strokeStyle = MARK.ground; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(g.x, g.y, g.rx, g.ry, 0, 0, PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'ground', g.x, g.y + g.ry + 17, 15, true, MARK.ground, 'center');
      }
      // the feet line
      if (c.feet != null) {
        ctx.setLineDash([16, 9]);
        ctx.strokeStyle = MARK.feet; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(c.x + 10, c.feet); ctx.lineTo(c.x + c.w - 10, c.feet); ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'feet', c.x + c.w - 14, c.feet - 13, 15, true, MARK.feet, 'right');
      }
      // the centre mark
      const m = c.centre;
      ctx.strokeStyle = MARK.centre; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(m.x - 18, m.y); ctx.lineTo(m.x + 18, m.y); ctx.moveTo(m.x, m.y - 18); ctx.lineTo(m.x, m.y + 18); ctx.stroke();
      // the hand mark of an attack pose: where the weapon's grip goes
      if (c.hand) ring(ctx, c.hand.x, c.hand.y, 'hand', c.hand.x, c.hand.y + 22, 'center');
      // which way it faces: up the lane
      const ax = c.x + c.w - 24;
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(ax, c.y + 62); ctx.lineTo(ax, c.y + 20); ctx.moveTo(ax - 8, c.y + 29); ctx.lineTo(ax, c.y + 20); ctx.lineTo(ax + 8, c.y + 29); ctx.stroke();
      label(ctx, 'faces', ax - 14, c.y + 30, 13, false, '#6b604f', 'right');
      label(ctx, 'up', ax - 14, c.y + 46, 13, false, '#6b604f', 'right');
    }
    // a gate's line: when the game shows it
    if (c.figure === 'gate' && typeof c.stage === 'number') {
      const gt = GATES.find((x) => x[2] === c.stage);
      if (gt) label(ctx, gt[5], c.x + c.w / 2, c.y + c.h - 16, 16, false, '#6b604f', 'center');
    }
    // its name and size
    label(ctx, word, c.x + 16, c.y + 28, 24, true);
    label(ctx, what, c.x + 16, c.y + 54, 22, false);
    label(ctx, c.w + ' x ' + c.h, c.x + 16, c.y + c.h - 16, 15, false, '#7d7262');
    ctx.restore();
  }
  // The Rally flag cell's guides (the numbers of TWC.rallyTakes.GUIDE, or this file's FLAG_GUIDE): a small cross on the foot of the
  // pole with "foot", a dashed line where the cloth starts to ripple with "ripples" to its right near the top, a thin line at the last x
  // the game shows with "end", and a thin line at the foot's y with "ground". The same colours and sizes as the other cells' marks.
  function flagGuides(ctx, c) {
    const G = flagGuide(), fx = c.x + G.foot.x, fy = c.y + G.foot.y, sx = c.x + G.still, ex = c.x + G.end, top = c.y + 72;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the ground: a thin line across the cell at the foot's y
    ctx.strokeStyle = MARK.feet; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(c.x + 10, fy); ctx.lineTo(c.x + c.w - 10, fy); ctx.stroke();
    label(ctx, 'ground', c.x + c.w - 14, fy - 13, 15, true, MARK.feet, 'right');
    // where the cloth starts to ripple: dashed, with the word to its right
    ctx.setLineDash([16, 9]);
    ctx.strokeStyle = MARK.centre; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, fy); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, 'ripples', sx + 8, top + 12, 15, true, MARK.centre, 'left');
    // the last x the game shows: a thin line
    ctx.strokeStyle = MARK.centre; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ex, top); ctx.lineTo(ex, fy); ctx.stroke();
    label(ctx, 'end', ex - 6, top + 40, 15, true, MARK.centre, 'right');
    // the foot of the pole: a small cross
    ctx.strokeStyle = MARK.feet; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(fx - 7, fy); ctx.lineTo(fx + 7, fy); ctx.moveTo(fx, fy - 7); ctx.lineTo(fx, fy + 7); ctx.stroke();
    label(ctx, 'foot', fx + 12, fy - 14, 15, true, MARK.feet, 'left');
  }

  // A cell that is not used: hatched, with "not used".
  function unusedCell(ctx, c) {
    ctx.save();
    ctx.fillStyle = '#e3dccd';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#a89c86'; ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2);
    ctx.strokeStyle = 'rgba(120,108,88,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < c.w; i += 32) for (let j = 0; j < c.h; j += 32) { ctx.moveTo(c.x + i + 4, c.y + j + 28); ctx.lineTo(c.x + i + 28, c.y + j + 4); }
    ctx.stroke();
    ctx.fillStyle = '#e3dccd';
    ctx.fillRect(c.x + 58, c.y + 110, c.w - 116, 36);
    label(ctx, 'not used', c.x + c.w / 2, c.y + c.h / 2, 22, true, '#7d7262', 'center');
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the UI sheet */
  const UI_SHEET = { w: 1280, h: 768 };
  const UI_CELL = 256, UI_SCALE = 4;                                  // 256 px cells; every piece is drawn at 4 sheet pixels a game unit
  const UI_LIP = 4;                                                   // the dock's LIP (slots-dock.js, const LIP): a card button's lip, game units
  // The pieces: [name, row, col, box w, box h (game units), inset l, t, r, b (game units, from the box), mode, title, what it is].
  // A box is centred in its 64 x 64 game unit cell. The card's bottom inset is 13 plus the dock's lip.
  const UI_PIECES = [
    ['panel', 1, 1, 48, 44, [20, 20, 20, 20], 'nine', 'Panel', 'the result card'],
    ['tray', 1, 2, 48, 40, [2, 4, 2, 2], 'nine', 'Tray', 'the tray under the cards'],
    ['card', 1, 3, 48, 48, [13, 13, 13, 13 + UI_LIP], 'nine', 'Card', 'a card: shadow, lip, face'],
    ['well', 1, 4, 48, 44, [13, 13, 13, 13], 'nine', 'Well', 'an empty card slot'],
    ['button', 1, 5, 48, 44, [14, 14, 14, 19], 'nine', 'Button', 'the main button'],
    ['pill', 2, 1, 48, 26, [13, 0, 13, 0], 'three', 'Pill', 'a plain label pill'],
    ['bar', 2, 2, 48, 8, [4, 0, 4, 0], 'three', 'Bar', 'a meter\'s track'],
  ];
  // The colour squares: [name, key, what it colours]; they fill row 3, left to right.
  const UI_COLOURS = [
    ['colour_ink', 'ink', 'text and outlines'],
    ['colour_tray_ink', 'trayInk', 'words on the tray'],
    ['colour_panel', 'panel', 'card and panel faces'],
    ['colour_panel_dark', 'panelDark', 'the lip, the dark side'],
    ['colour_plate', 'plate', 'plate behind a picture'],
  ];
  const UI_UNUSED = [[2, 3], [2, 4], [2, 5]];
  const UI_SAYS = {
    nine: 'Corners keep their size. The edges and the middle stretch.',
    three: 'The ends keep their shape. The middle stretches sideways.',
  };
  // Where a theme lacks a colour key the sheet's pieces and squares fall back to another key, then to a plain colour.
  const UI_FALL = { tray: 'panelDark', trayEdge: 'ink', trayInk: 'ink', well: 'panelDark', plate: 'dark' };
  const UI_HEX = { ink: INK, dark: INK, panel: '#fbf3e0', panelDark: '#d9c9a3', shade: 'rgba(0,0,0,0.2)' };

  // The UI sheet's cell table in sheet pixels (a fresh copy every call).
  function uiLayout() {
    const k = UI_SCALE, cells = [], unused = [];
    const origin = (row, col) => ({ x: (col - 1) * UI_CELL, y: (row - 1) * UI_CELL });
    for (const [name, row, col, gw, gh, ins, mode, title, what] of UI_PIECES) {
      const o = origin(row, col), bw = gw * k, bh = gh * k;
      cells.push({
        name, label: [title, what], row, col, x: o.x, y: o.y, w: UI_CELL, h: UI_CELL, kind: 'piece', mode,
        box: { x: o.x + (UI_CELL - bw) / 2, y: o.y + (UI_CELL - bh) / 2, w: bw, h: bh },
        inset: { l: ins[0] * k, t: ins[1] * k, r: ins[2] * k, b: ins[3] * k },
        edge: 'stretch', says: UI_SAYS[mode], colour: null,
      });
    }
    UI_COLOURS.forEach(([name, key, what], i) => {
      const o = origin(3, 1 + i);
      cells.push({
        name, label: ['Colour', what], row: 3, col: 1 + i, x: o.x, y: o.y, w: UI_CELL, h: UI_CELL, kind: 'colour', mode: null,
        box: { x: o.x, y: o.y, w: UI_CELL, h: UI_CELL }, inset: null, edge: null,
        says: 'One flat colour. Fill the whole square.', colour: { key },
      });
    });
    for (const [row, col] of UI_UNUSED) {
      const o = origin(row, col);
      unused.push({ name: 'unused_' + row + '_' + col, row, col, x: o.x, y: o.y, w: UI_CELL, h: UI_CELL, kind: 'unused' });
    }
    return { sheet: { w: UI_SHEET.w, h: UI_SHEET.h }, cell: UI_CELL, scale: UI_SCALE, cells, unused };
  }

  // The theme the pieces are drawn in: a shallow copy of the given theme with its ground shadow off. Unlike the figures' copy the
  // shade colour stays, because the pieces carry their own shadows (the card's, the panel's, the pill's, the button's, the bar's).
  const UI_COPIES = new WeakMap();
  function uiTheme(base) {
    if (!base || typeof base !== 'object' || !base.c) return null;
    let th = UI_COPIES.get(base);
    if (!th) { th = Object.assign({}, base, { shadow: 'none' }); UI_COPIES.set(base, th); }
    return th;
  }
  // A theme's colour for a key, with the fallbacks above.
  function uiColour(th, key) {
    let k = key;
    for (let i = 0; i < 3; i++) {
      const v = th && th.c && th.c[k];
      if (typeof v === 'string' && v) return v;
      if (!UI_FALL[k]) break;
      k = UI_FALL[k];
    }
    return UI_HEX[k] || UI_HEX.panel;
  }

  function drawUi(ctx, filled, o) {
    const L = uiLayout();
    ctx.save();
    if (!filled) {
      L.cells.forEach((c, i) => (c.kind === 'colour' ? blankUiColour(ctx, c) : blankUiPiece(ctx, c, i === 0)));
      L.unused.forEach((c) => unusedCell(ctx, c));
      ctx.restore();
      return;
    }
    const base = themeOf(o), th = uiTheme(base), found = lookNow(base);
    ctx.clearRect(0, 0, UI_SHEET.w, UI_SHEET.h);
    if (th && typeof TWC.setLook === 'function') TWC.setLook(th, 0);
    for (const c of L.cells) {
      ctx.save();
      ctx.beginPath(); ctx.rect(c.x, c.y, c.w, c.h); ctx.clip();
      if (c.kind === 'colour') { ctx.fillStyle = uiColour(th || base, c.colour.key); ctx.fillRect(c.x, c.y, c.w, c.h); }
      else if (th) drawUiPiece(ctx, th, c);
      ctx.restore();
    }
    putBack(found);
    ctx.restore();
  }

  // One piece, once, at its box: 4 sheet pixels to a game unit, so the piece's outline rectangle lands on the cell's box. These are the
  // shapes the match draws for a designed UI style (slots-view.js drawCard, drawDockBase; slots-dock.js drawCardBtn, drawFrame; the
  // engine's button, pill and bar), always the designed ones whatever the theme.
  function drawUiPiece(ctx, th, c) {
    const D = TWC.draw, S = TWC.shape, P = TWC.path;
    if (!D || !S || !P || typeof TWC.rgba !== 'function') return;
    const x = c.box.x / UI_SCALE, y = c.box.y / UI_SCALE, w = c.box.w / UI_SCALE, h = c.box.h / UI_SCALE;
    const fillRR = (rx, ry, rw, rh, r, colour) => { P.begin(ctx); P.rrect(ctx, rx, ry, rw, rh, r); ctx.fillStyle = colour; ctx.fill(); };
    ctx.save();
    ctx.scale(UI_SCALE, UI_SCALE);
    if (c.name === 'panel') {
      fillRR(x + 2, y + 6, w, h, 18, TWC.rgba(uiColour(th, 'dark'), 0.28));
      S.rrect(ctx, th, x, y, w, h, 18, 'panel', { stroke: 'ink', lw: 1 });
    } else if (c.name === 'tray') {
      const dk = uiColour(th, 'dark');
      ctx.fillStyle = TWC.rgba(dk, 0.10); ctx.fillRect(x, y - 5, w, 5);
      ctx.fillStyle = TWC.rgba(dk, 0.14); ctx.fillRect(x, y - 2, w, 2);
      ctx.fillStyle = uiColour(th, 'tray'); ctx.fillRect(x, y, w, h);
      ctx.fillStyle = uiColour(th, 'trayEdge'); ctx.fillRect(x, y, w, 2);
    } else if (c.name === 'card') {
      const lip = th.flat ? 0 : UI_LIP, fh = h - lip;
      fillRR(x + 1, y + lip + 3, w - 2, fh, 11, uiColour(th, 'shade'));
      if (lip) S.rrect(ctx, th, x, y + lip, w, fh, 11, 'panelDark', { lw: 0.8 });
      S.rrect(ctx, th, x, y, w, fh, 11, 'panel', { lw: 0.8 });
    } else if (c.name === 'well') {
      P.begin(ctx); P.rrect(ctx, x, y, w, h, 11);
      ctx.fillStyle = uiColour(th, 'well'); ctx.fill();
      ctx.strokeStyle = TWC.rgba(uiColour(th, 'trayEdge'), 0.6); ctx.lineWidth = 1.5; ctx.stroke();
    } else if (c.name === 'button') {
      if (typeof D.button === 'function') D.button(ctx, th, x, y, w, h, '', { colourKey: 'you' });
    } else if (c.name === 'pill') {
      if (typeof D.pill === 'function') D.pill(ctx, th, x + w / 2, y + h / 2, '', { size: 14, minW: 48 });
    } else if (c.name === 'bar') {
      if (typeof D.bar === 'function') D.bar(ctx, th, x, y, w, h, 0, 'spark');
    }
    ctx.restore();
  }

  // A blank cell's ground and border, as the character sheet's blank cells have them.
  function blankUiGround(ctx, c) {
    ctx.fillStyle = (c.row + c.col) % 2 ? '#f6f1e7' : '#efe8da';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#a89c86'; ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2);
  }
  // A blank piece cell: its name and what it is, the box dotted, the cut lines (four for nine, the two upright ones for three) drawn
  // across the box at the inset, and the words for how it stretches. The first one also says the size once.
  function blankUiPiece(ctx, c, first) {
    ctx.save();
    blankUiGround(ctx, c);
    const b = c.box, n = c.inset;
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = '#b5a98f'; ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.setLineDash([]);
    ctx.strokeStyle = MARK.centre; ctx.lineWidth = 2;
    const stroke = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    stroke(b.x + n.l, b.y - 4, b.x + n.l, b.y + b.h + 4);
    stroke(b.x + b.w - n.r, b.y - 4, b.x + b.w - n.r, b.y + b.h + 4);
    if (c.mode === 'nine') {
      stroke(b.x - 4, b.y + n.t, b.x + b.w + 4, b.y + n.t);
      stroke(b.x - 4, b.y + b.h - n.b, b.x + b.w + 4, b.y + b.h - n.b);
    }
    label(ctx, c.label[0].toUpperCase(), c.x + 10, c.y + 14, 16, true);
    label(ctx, c.label[1], c.x + 10, c.y + 30, 13, false);
    if (first) {
      label(ctx, '64 x 64 game units, 4 px each', c.x + c.w - 8, c.y + 14, 10, false, '#7d7262', 'right');
      label(ctx, 'dotted: the box. blue: the cuts', c.x + c.w - 8, c.y + 27, 10, false, '#7d7262', 'right');
    }
    const lines = c.says.split('. ').map((s, i, all) => (i < all.length - 1 ? s + '.' : s));
    lines.forEach((s, i) => label(ctx, s, c.x + c.w / 2, c.y + c.h - 19 + i * 13, 12, false, '#6b604f', 'center'));
    ctx.restore();
  }
  // A blank colour cell: its name, what it colours and how to fill it.
  function blankUiColour(ctx, c) {
    ctx.save();
    blankUiGround(ctx, c);
    label(ctx, c.label[0].toUpperCase(), c.x + 16, c.y + 28, 24, true);
    label(ctx, c.label[1], c.x + 16, c.y + 54, 18, false);
    label(ctx, 'one flat colour,', c.x + c.w / 2, c.y + 150, 17, false, '#6b604f', 'center');
    label(ctx, 'fill the whole square', c.x + c.w / 2, c.y + 174, 17, false, '#6b604f', 'center');
    label(ctx, c.w + ' x ' + c.h, c.x + 16, c.y + c.h - 16, 15, false, '#7d7262');
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the background */
  function drawBackground(ctx, guides, o) {
    const th = themeOf(o), found = lookNow(th);
    ctx.save();
    ctx.scale(BG.scale, BG.scale);
    if (th && typeof TWC.setLook === 'function') TWC.setLook(th, 0);
    const lane = guideBox().lane;
    const pic = o && o.image && typeof o.image === 'object' ? o.image : null, ps = pic ? sizeOf(pic) : null;
    if (ps && ps.w > 0 && ps.h > 0) {
      // a pack's own background picture over the whole board (a pack made from files)
      try { ctx.drawImage(pic, 0, 0, ps.w, ps.h, 0, 0, BG.box.w, BG.box.h); } catch (e) { /* not drawable */ }
    } else if (th && TWC.draw && typeof TWC.draw.field === 'function') {
      // the field the match is drawn on (the view's own call: the slots lane, stage 1), with nothing on it
      TWC.draw.field(ctx, th, { lanes: [{ x: (lane.x0 + lane.x1) / 2, w: lane.x1 - lane.x0 }], top: 0, bottom: BG.box.h });
    } else {
      ctx.fillStyle = '#8ccf72'; ctx.fillRect(0, 0, BG.box.w, BG.box.h);
    }
    if (guides) drawGuides(ctx);
    ctx.restore();
    putBack(found);
  }
  // The guides, in the 360 x 640 game box: where the game draws its own things over the background.
  function drawGuides(ctx) {
    const G = guideBox();
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const band = (r, words) => {
      ctx.fillStyle = 'rgba(43,34,56,0.45)'; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.strokeRect(r.x + 0.6, r.y + 0.6, r.w - 1.2, r.h - 1.2);
      words.forEach((wd, i) => label(ctx, wd, r.x + r.w / 2, r.y + r.h / 2 + (i - (words.length - 1) / 2) * 13, i ? 9 : 10, i === 0, '#ffffff', 'center'));
    };
    // the lane's edges, from the top strip to the card area
    const y0 = G.top.y + G.top.h, y1 = G.cards.y;
    for (const x of [G.lane.x0, G.lane.x1]) {
      ctx.strokeStyle = 'rgba(43,34,56,0.55)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    }
    label(ctx, 'lane edge', G.lane.x0 - 4, 160, 8, true, '#ffffff', 'right');
    label(ctx, 'lane edge', G.lane.x1 + 4, 160, 8, true, '#ffffff', 'left');
    label(ctx, 'The lane: the fight', (G.lane.x0 + G.lane.x1) / 2, 200, 8, true, INK, 'center');
    label(ctx, 'moves up and down it', (G.lane.x0 + G.lane.x1) / 2, 211, 8, false, INK, 'center');
    // both raid lines, across the lane
    const raid = (y, colour, words) => {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = colour; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(G.lane.x0, y); ctx.lineTo(G.lane.x1, y); ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, words, G.lane.x1 + 6, y, 8, true, '#ffffff', 'left');
    };
    raid(G.raid.them, '#f2685a', 'Their raid line');
    raid(G.raid.you, '#2fa3dc', 'Your raid line');
    // both gates (drawn by the game from the sprite sheet)
    G.gates.forEach((r, i) => {
      ctx.fillStyle = 'rgba(255,200,58,0.25)'; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#c98f12'; ctx.lineWidth = 1.6; ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      label(ctx, i === 0 ? 'Your gate' : 'Their gate', r.x + r.w / 2, r.y + r.h / 2, 10, true, INK, 'center');
    });
    // the top strip and the card area (covered by the game)
    band(G.top, ['Top strip: the clock and the names']);
    band(G.cards, ['Card area', 'the cards and buttons cover this']);
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the icon */
  // The Brute large in the middle, the Grunt in front of it to the left, the tower behind it on the right, over a light disc on a tile
  // in the pack's colour. Positions in icon pixels: units by their body centre, the tower by its base point.
  const ICON_AT = {
    tower: { x: 199, y: 158, s: 1.85 },
    brute: { x: 118, y: 128, s: 3.1 },
    grunt: { x: 82, y: 176, s: 2.8 },
  };
  function drawIcon(ctx, o) {
    const base = themeOf(o), th = packTheme(base), found = lookNow(base);
    const c = (k, d) => (base && base.c && typeof base.c[k] === 'string' ? base.c[k] : d);
    ctx.save();
    if (TWC.path && typeof TWC.paint === 'function' && th) {
      if (typeof TWC.setLook === 'function') TWC.setLook(th, 0);
      ctx.save();
      ctx.translate(128, 128); ctx.scale(2.7, 2.7);
      TWC.path.begin(ctx); TWC.path.rrect(ctx, -42, -42, 84, 84, 16); TWC.paint(ctx, th, 'you', { lw: 1 });
      TWC.path.begin(ctx); TWC.path.circle(ctx, 0, -2, 34);
      ctx.fillStyle = c('youLight', '#a6e1ff'); ctx.fill();
      ctx.restore();
      const D = TWC.draw, A = ICON_AT;
      if (D && typeof D.tower === 'function') D.tower(ctx, th, 'cannon', A.tower.x, A.tower.y, { side: 'you', stage: 1, wheels: true, recoil: 0, phase: 0, aim: -PI / 2, scale: A.tower.s });
      if (D && typeof D.unit === 'function') {
        D.unit(ctx, th, 'brute', A.brute.x, A.brute.y, { side: 'you', phase: 0, scale: A.brute.s });
        D.unit(ctx, th, 'grunt', A.grunt.x, A.grunt.y, { side: 'you', phase: stridePhase('grunt', 1), scale: A.grunt.s });
      }
      putBack(found);
    } else {
      ctx.fillStyle = c('you', '#2fa3dc'); ctx.fillRect(12, 12, 232, 232);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ the preview */
  function easeInOut(t) { t = c01(t); return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); }
  // The swing clock at t seconds: k is the weapon's place in the engine's swing (0 to 1), live is true while the swing itself runs
  // (the lunge, the swoosh and the crack show only then).
  function swingAt(t, swing) {
    const c = ((t % SWING.cycle) + SWING.cycle) % SWING.cycle;
    if (c < SWING.time) return { k: c / SWING.time, live: true };
    if (swing === 'sweep') {
      const r = c - SWING.time;
      if (r < SWING.hold) return { k: 1, live: false };
      return { k: 1 - easeInOut((r - SWING.hold) / SWING.back), live: false };
    }
    return { k: 0, live: false };
  }
  // The weapon's angle in the engine (your side: fa = -pi / 2, fy = -1).
  function weaponAngle(swing, k) {
    const fa = -PI / 2, fy = -1;
    if (swing === 'sweep') return fa - 1.15 * fy + 2.3 * fy * k;
    const up = k < 0.5 ? 1 - (1 - k / 0.5) * (1 - k / 0.5) : 1 - ((k - 0.5) / 0.5) * ((k - 0.5) / 0.5);
    return fa + fy * (0.25 - 2.3 * up) * -1;
  }
  // Copy one cell with its top left at dx, dy, one layout pixel to k preview pixels; ks is the sheet's pixels to a layout pixel (1 for
  // the standard sheet, 2 for a sheet twice the size, whose cells are scaled to match).
  function copyCell(ctx, src, c, dx, dy, k, ks) {
    if (!c || !src || typeof ctx.drawImage !== 'function') return;
    const q = k / (ks || 1);
    try { ctx.drawImage(src, c.x, c.y, c.w, c.h, dx, dy, c.w * q, c.h * q); } catch (e) { /* no picture yet */ }
  }
  // The game's extras, in preview pixels around the braced body centre bx, by (u = one engine unit).
  function drawSwoosh(ctx, th, bx, by, u, k) {
    const flash = Math.sin(PI * k);
    if (flash <= 0.02) return;
    const a0 = -PI / 2 + 1.15, a = a0 - 2.3 * k;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha *= c01(flash * 1.6);
    ctx.beginPath(); ctx.moveTo(bx + u + Math.cos(a0) * 17 * u, by + Math.sin(a0) * 17 * u); ctx.arc(bx + u, by, 17 * u, a0, a, true);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = (4 * flash + 1) * u; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + u + Math.cos(a0) * 20 * u, by + Math.sin(a0) * 20 * u); ctx.arc(bx + u, by, 20 * u, a0, a, true);
    ctx.strokeStyle = 'rgba(43,34,56,0.5)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
    ctx.restore();
  }
  function drawCrack(ctx, th, bx, by, u, k) {
    if (k <= 0.5) return;
    const gk = c01((k - 0.5) / 0.5), cy = by - 22 * u;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha *= 1 - gk * 0.8;
    ctx.beginPath();
    ctx.moveTo(bx + 4 * u, cy); ctx.lineTo(bx + 9 * u, cy - 3 * u); ctx.lineTo(bx + 7 * u, cy - 7 * u);
    ctx.moveTo(bx + 12 * u, cy); ctx.lineTo(bx + 17 * u, cy + 2 * u); ctx.lineTo(bx + 22 * u, cy - 2 * u);
    ctx.strokeStyle = colourOf(th, 'ink', INK); ctx.lineWidth = 1.8 * u; ctx.stroke();
    const rx = (6 + 12 * gk) * u, ry = (2 + 3 * gk) * u;
    ctx.beginPath(); ctx.moveTo(bx + 12 * u + rx, cy); ctx.ellipse(bx + 12 * u, cy, rx, ry, 0, 0, PI * 2);
    ctx.globalAlpha *= 0.8;
    ctx.strokeStyle = colourOf(th, 'smoke', '#d9d2c3'); ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.restore();
  }

  // The figure helpers of TWC.slotsPacks (the drawing the match uses) for one walk, run, stand, tower or gate cell: cell is the layout's
  // cell, x0 and y0 its top left on the preview, kt preview pixels to a layout pixel, extra the Guard's jab in preview pixels. True when
  // a helper drew it.
  function viaHelper(ctx, SPK, look, cell, x0, y0, kt, extra) {
    const D = SPK.draw, f = cell ? FIG[cell.figure] : null;
    if (!D || !f) return false;
    const x = x0 + (CELL / 2 + (f.dx || 0)) * kt, y = y0 + f.feet * kt, sc = f.s * kt;
    try {
      if (cell.anim === 'walk' || cell.anim === 'run') return typeof D.unit === 'function' && D.unit(ctx, look, cell.figure, x, y, { scale: sc, phase: stridePhase(cell.figure, cell.frame), shadow: false }) === true;
      if (cell.anim === 'stand') return typeof D.guard === 'function' && D.guard(ctx, look, x, y, { scale: sc, phase: GUARD_BOB[num(cell.frame, 1) - 1] / GUARD_BOB_FREQ, jab: num(extra, 0), shadow: false }) === true;
      if (cell.anim === 'idle' || cell.anim === 'fire') return typeof D.tower === 'function' && D.tower(ctx, look, x, y, { scale: sc, recoil: num(cell.recoil, 0), shadow: false }) === true;
      if (cell.figure === 'gate') return typeof D.gate === 'function' && D.gate(ctx, look, x0 + (cell.w / 2) * kt, y0 + (f.feet - (GATE_H / 2) * f.s) * kt, num(cell.stage, 0), { scale: f.s * kt, shadow: false }) === true;
    } catch (e) { return false; }
    return false;
  }

  // The Tower tile's circles, drawn before the picture (so under it), as the game's board draws them (slots-view.js drawTowerPlate and
  // drawTowerMarker, sizes in game px times tile.unit): a solid plate in the side's light colour at 0.85 with an ink edge 1.6 wide under
  // the standing tower, and beside it one empty marker, dashed in the side's dark colour over a faint light fill, at 0.55.
  function drawGround(ctx, th, tile) {
    const P = tile.plate, M = tile.marker, u = tile.unit;
    if (!P || !M || !(u > 0)) return;
    const light = colourOf(th, 'youLight', '#a6e1ff'), dark = colourOf(th, 'youDark', '#1f6f99'), ink = colourOf(th, 'ink', INK);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx, P.ry, 0, 0, PI * 2);
    ctx.globalAlpha = 0.85; ctx.fillStyle = light; ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = ink; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(M.x, M.y, M.rx, M.ry, 0, 0, PI * 2);
    ctx.globalAlpha = 0.55 * 0.3; ctx.fillStyle = light; ctx.fill();
    ctx.globalAlpha = 0.55; ctx.setLineDash([4 * u, 3 * u]); ctx.strokeStyle = dark; ctx.lineWidth = 1.8 * u; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Each tile copies the sheet's cells: frames in their order at 6 a second, an attack as its pose and its weapon on the swing clock,
  // the Guard's jab, the gate's stages. Only the extras marked "game adds" are drawn here. With a ready look of TWC.slotsPacks (the
  // look argument) the figures are drawn by that script's helpers, the way the match draws them, from the look's own sheet; a tile
  // whose helper draws nothing, and an attack outside its live swing (the pose with its weapon held, which the match never shows),
  // copy the look's cells instead. With no look this is the drawing from the sheet canvas the page passes, as before.
  function drawPreview(ctx, t, source, look) {
    const L = layout(), byName = {};
    for (const c of L.cells) byName[c.name] = c;
    t = Math.max(0, num(t, 0));
    const SPK = look && look.ready === true && look.sheet && look.cells ? packs() : null;
    const lc = SPK ? look.cells : byName;                                  // the cells copied from (a look's are scaled to its sheet)
    const ks = SPK ? Math.max(1e-6, sizeOf(look.sheet).w / SHEET.w) : 1;
    const src = SPK ? look.sheet : source;
    const th = SPK && look.th ? look.th : toyTheme();
    ctx.save();
    ctx.fillStyle = '#fff7e6'; ctx.fillRect(0, 0, PREVIEW.w, PREVIEW.h);
    const rowsDone = {};
    for (const tile of L.preview.tiles) {
      if (!rowsDone[tile.row]) { rowsDone[tile.row] = true; label(ctx, tile.row, 8, tile.y + tile.h / 2, 15, true, INK, 'left'); }
      ctx.fillStyle = '#ece3d1'; ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
      ctx.strokeStyle = '#b5a98f'; ctx.lineWidth = 1.5; ctx.strokeRect(tile.x + 0.75, tile.y + 0.75, tile.w - 1.5, tile.h - 1.5);
      let note = '';
      ctx.save();
      ctx.beginPath(); ctx.rect(tile.x, tile.y, tile.w, tile.h); ctx.clip();
      if (tile.kind === 'frames') {
        const n = tile.order.length, i = Math.floor(t * tile.fps + 1e-9) % n, fr = tile.order[i], name = tile.cells[fr - 1];
        const kf = tile.k || tile.w / CELL, xf = tile.x + (tile.dx || 0);        // the Tower tile stands its picture on the game's circles
        if (tile.plate) drawGround(ctx, th, tile);
        if (!(SPK && viaHelper(ctx, SPK, look, byName[name], xf, tile.y, kf))) copyCell(ctx, src, lc[name], xf, tile.y, kf, ks);
        note = 'frame ' + fr + ' of ' + tile.cells.length;
      } else if (tile.kind === 'swing') {
        const pose = byName[tile.pose], wc = byName[tile.weapon], lpose = lc[tile.pose], lwc = lc[tile.weapon];
        if (pose && wc && src) {
          const V = tile.view, kt = V.k, kc = kt / ks, fg = FIG[pose.figure], s = fg.s, u = s * kt, sw = swingAt(t, tile.swing);
          const lunge = sw.live ? LUNGE * u * Math.sin(PI * sw.k) : 0;          // toward its facing: up
          const ox = tile.x + tile.w / 2 - V.x * kt, oy = tile.y + tile.h / 2 - V.y * kt - lunge;
          let done = false;
          if (SPK && sw.live && sw.k > 0 && sw.k < 1 && SPK.draw && typeof SPK.draw.unit === 'function') {
            // the match's own attack: the lunge, the weapon on its hand and the swoosh or the crack are the helper's
            try { done = SPK.draw.unit(ctx, look, pose.figure, ox + (CELL / 2 + (fg.dx || 0)) * kt, oy + lunge + fg.feet * kt, { scale: u, attack: sw.k, shadow: false }) === true; } catch (e) { done = false; }
          }
          if (!done) {
            copyCell(ctx, src, lpose, ox, oy, kt, ks);
            const body = bodyOf(pose.figure, pose.x, pose.y);
            const bx = ox + (body.x - pose.x) * kt, by = oy + (body.y - pose.y) * kt;
            if (sw.live && tile.extra === 'swoosh') drawSwoosh(ctx, th, bx, by, u, sw.k);
            const hx = ox + (lpose.hand.x - lpose.x) * kc, hy = oy + (lpose.hand.y - lpose.y) * kc;
            ctx.save();
            ctx.translate(hx, hy); ctx.rotate(weaponAngle(tile.swing, sw.k) + PI / 2);
            copyCell(ctx, src, lwc, -(lwc.pivot.x - lwc.x) * kc, -(lwc.pivot.y - lwc.y) * kc, kt, ks);
            ctx.restore();
            if (sw.live && tile.extra === 'crack') drawCrack(ctx, th, bx, by, u, sw.k);
          }
        }
        note = tile.extra === 'swoosh' ? 'game adds swoosh' : 'game adds crack';
      } else if (tile.kind === 'jab') {
        const c = byName[tile.cells[0]], kt = tile.w / CELL;
        const cyc = ((t % SWING.cycle) + SWING.cycle) % SWING.cycle, jk = cyc < JAB.time ? cyc / JAB.time : 0;
        const jab = JAB.px * FIG.guard.s * kt * Math.sin(PI * jk);
        if (!(SPK && viaHelper(ctx, SPK, look, c, tile.x, tile.y, kt, jab))) copyCell(ctx, src, lc[tile.cells[0]], tile.x, tile.y - jab, kt, ks);
        note = 'game adds the jab';
      } else if (tile.kind === 'stages') {
        const i = Math.floor(t / tile.every + 1e-9) % tile.cells.length, c = byName[tile.cells[i]];
        const kt = tile.w / (c ? c.w : CELL);
        if (!(SPK && c && viaHelper(ctx, SPK, look, c, tile.x, tile.y, kt))) copyCell(ctx, src, lc[tile.cells[i]], tile.x, tile.y, kt, ks);
        note = c ? c.label[1] : '';
      }
      ctx.restore();
      label(ctx, tile.word, tile.x + 6, tile.y + 11, 12, true, '#6b604f', 'left');
      if (note) label(ctx, note, tile.x + tile.w - 6, tile.y + tile.h - 10, tile.kind === 'swing' || tile.kind === 'jab' ? 10 : 11, false, '#6b604f', 'right');
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ draw: one picture, or the page */
  function isCtx(c) { return !!c && typeof c === 'object' && typeof c.fillRect === 'function' && typeof c.save === 'function'; }
  function drawPart(ctx, part, o) {
    o = o && typeof o === 'object' ? o : {};
    if (part === 'sheet') drawSheet(ctx, !!o.filled, o);
    else if (part === 'background') drawBackground(ctx, !!o.guides, o);
    else if (part === 'icon') drawIcon(ctx, o);
    else if (part === 'preview') drawPreview(ctx, o.t, o.source || null, o.look || null);
    else if (part === 'ui') drawUi(ctx, !!o.filled, o);
    else return false;
    return true;
  }

  // The page's state after boot.
  // pack: the chosen pack's id (null without TWC.slotsPacks); look: its look once it is made; last: the last pack that drew; yours: the
  // pictures chosen with #pack-file so far, as data addresses; match: the handle of the mounted match; picks: the pack buttons by id.
  // ui: which of the UI sheet's two pictures shows ('blank' | 'filled'); matchOn: the "Match my pack" switch (on when the page opens);
  // uiWait: the id of a chosen pack whose UI picture is still loading; uiShown: what the filled UI canvas shows, { id, source }.
  const PAGE = { doc: null, win: null, el: {}, sheet: 'filled', guides: false, t: 0, capture: false, looping: false, lastUrl: null,
    pack: null, look: null, last: null, yours: null, match: null, picks: {}, ui: 'filled', matchOn: true, uiWait: null, uiShown: null, uiFailSaid: null };

  function draw(a, b, c) {
    if (isCtx(a)) return drawPart(a, b, c);
    let moved = false, flipped = false;
    if (typeof a === 'number' && Number.isFinite(a)) { PAGE.t = Math.max(0, a); moved = true; }
    else if (a && typeof a === 'object') {
      if (a.sheet === 'blank' || a.sheet === 'filled') PAGE.sheet = a.sheet;
      if (typeof a.guides === 'boolean') PAGE.guides = a.guides;
      if (a.ui === 'blank' || a.ui === 'filled') PAGE.ui = a.ui;
      if (typeof a.match === 'boolean' && a.match !== PAGE.matchOn) { PAGE.matchOn = a.match; flipped = true; }
      if (typeof a.t === 'number' && Number.isFinite(a.t)) { PAGE.t = Math.max(0, a.t); moved = true; }
    }
    uiPoll();
    applySwitches();
    drawPreviewNow();
    if (flipped) applyMatchUi();
    if (moved || flipped) seekMatch();
    return { sheet: PAGE.sheet, guides: PAGE.guides, t: PAGE.t, ui: PAGE.ui, match: PAGE.matchOn };
  }

  /* ------------------------------------------------------------------ the page */
  function byId(id) { return PAGE.doc && typeof PAGE.doc.getElementById === 'function' ? PAGE.doc.getElementById(id) : null; }
  function ctxOf(cv) { try { return cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null; } catch (e) { return null; } }
  function sizeCanvas(cv, w, h) { if (cv) { cv.width = w; cv.height = h; } }
  function on(el, type, fn) { if (el && typeof el.addEventListener === 'function') el.addEventListener(type, fn); }
  function make(tag, text, cls) {
    const el = PAGE.doc.createElement(tag);
    if (text != null) el.textContent = String(text);
    if (cls) el.className = cls;
    return el;
  }

  function applySwitches() {
    const E = PAGE.el, show = (el, yes) => { if (el) el.hidden = !yes; }, press = (el, yes) => { if (el && typeof el.setAttribute === 'function') el.setAttribute('aria-pressed', yes ? 'true' : 'false'); };
    show(E.sheetBlankBox, PAGE.sheet === 'blank'); show(E.sheetFilledBox, PAGE.sheet === 'filled');
    press(E.showBlank, PAGE.sheet === 'blank'); press(E.showFilled, PAGE.sheet === 'filled');
    show(E.bgBox, !PAGE.guides); show(E.bgGuidesBox, PAGE.guides);
    press(E.guidesToggle, PAGE.guides);
    if (E.guidesToggle) E.guidesToggle.textContent = PAGE.guides ? 'Show guides: on' : 'Show guides: off';
    show(E.uiBlankBox, PAGE.ui === 'blank'); show(E.uiFilledBox, PAGE.ui === 'filled');
    press(E.uiShowBlank, PAGE.ui === 'blank'); press(E.uiShowFilled, PAGE.ui === 'filled');
    press(E.uiMatch, PAGE.matchOn);
    if (E.uiMatch) E.uiMatch.textContent = PAGE.matchOn ? 'Match my pack: on' : 'Match my pack: off';
  }
  function drawPreviewNow() {
    const cv = PAGE.el.preview, ctx = ctxOf(cv);
    if (ctx) drawPreview(ctx, PAGE.t, PAGE.el.sheetFilled || null, PAGE.look);
  }

  /* ------------------------------------------------------------------ the packs on the page */
  const FILE_NAMES = { sheet: 'pack-sheet-toybox-1536x2048.png', bg: 'pack-background-1080x1920.png', guides: 'pack-background-guides-1080x1920.png', icon: 'pack-icon-256x256.png' };
  const NOTE_FIRST = 'Choose the sheet: a picture of 1536 x 2048. You can add a background (1080 x 1920), an icon (256 x 256) and a UI sheet (1280 x 768) at the same time.';
  // The save buttons' file names: with the packs script they carry the chosen pack's id; without it they are as they were.
  function fileFor(kind) {
    const id = PAGE.pack;
    if (kind === 'ui') return 'ui-sheet-' + (packs() && PAGE.uiShown && PAGE.uiShown.source === 'pack' ? PAGE.uiShown.id : 'base') + '-' + UI_SHEET.w + 'x' + UI_SHEET.h + '.png';
    if (!packs() || !id) return FILE_NAMES[kind];
    if (kind === 'sheet') return 'pack-sheet-' + id + '-' + SHEET.w + 'x' + SHEET.h + '.png';
    if (kind === 'bg') return 'pack-background-' + id + '-' + BG.w + 'x' + BG.h + '.png';
    if (kind === 'guides') return 'pack-background-guides-' + id + '-' + BG.w + 'x' + BG.h + '.png';
    return 'pack-icon-' + id + '-' + ICON.w + 'x' + ICON.h + '.png';
  }
  function setText(el, text) { if (el) el.textContent = String(text); }

  // Which of a pack's four pictures a picture of w x h is, by its shape (and at least the size): 'sheet' (1536 x 2048), 'background'
  // (1080 x 1920), 'icon' (a square of 256 or more), 'ui' (1280 x 768 or the same shape bigger), or null. A picture of the UI sheet's
  // shape that is smaller than 1280 x 768 is still sorted as the UI sheet: the packs script then says why it cannot be used.
  function shapeOf(w, h) {
    if (!(w > 0 && h > 0)) return null;
    if (w >= SHEET.w && w * SHEET.h === h * SHEET.w) return 'sheet';
    if (w >= BG.w && w * BG.h === h * BG.w) return 'background';
    if (w >= ICON.w && w === h) return 'icon';
    if (w * UI_SHEET.h === h * UI_SHEET.w) return 'ui';
    return null;
  }
  function shapeSentence(w, h) {
    return 'This picture is ' + w + ' x ' + h + '. A sheet is ' + SHEET.w + ' x ' + SHEET.h + '. A background is ' + BG.w + ' x ' + BG.h + ', an icon is ' + ICON.w + ' x ' + ICON.h + ' and a UI sheet is ' + UI_SHEET.w + ' x ' + UI_SHEET.h + '.';
  }

  // Paint the filled sheet, the background (with and without guides) and the icon from a look. A code pack is drawn by this file's own
  // drawing in the pack's theme. A pack made from files shows the pictures it was given; a background or icon it was not given is made
  // in code in the pack's theme.
  function paintPictures(look) {
    const E = PAGE.el, th = look && look.th ? look.th : null, files = !!look && look.made === 'files' && look.ready === true;
    const clear = (cv) => { const c = ctxOf(cv); if (c && typeof c.clearRect === 'function') c.clearRect(0, 0, cv.width, cv.height); return c; };
    const pic = (c, img, w, h) => { const s = sizeOf(img); try { c.drawImage(img, 0, 0, s.w, s.h, 0, 0, w, h); } catch (e) { /* not drawable */ } };
    const sheet = clear(E.sheetFilled);
    if (sheet) { if (files && look.sheet) pic(sheet, look.sheet, SHEET.w, SHEET.h); else drawPart(sheet, 'sheet', { filled: true, theme: th }); }
    const image = files && look.background ? look.background : null;
    const bg = clear(E.bg);
    if (bg) drawPart(bg, 'background', { guides: false, theme: th, image });
    const bgg = clear(E.bgGuides);
    if (bgg) drawPart(bgg, 'background', { guides: true, theme: th, image });
    const ic = clear(E.icon);
    if (ic) { if (files && look.icon) pic(ic, look.icon, ICON.w, ICON.h); else drawPart(ic, 'icon', { theme: th }); }
    paintUi(look);
  }

  // The UI section. The chosen pack's UI look (null when it brings none), read behind a guard: a look's ui is made the first time it is read.
  function uiOf(look) { try { return look && look.ui ? look.ui : null; } catch (e) { return null; } }
  function uiPending(look) { const u = uiOf(look); return !!u && look.made === 'files' && u.ready !== true && !u.failed; }
  // The base UI as a sheet: the code-made sheet of the first UI style, or null where it cannot be made.
  function baseUi() {
    const S = packs();
    try {
      if (!S || typeof S.uiSheet !== 'function' || typeof S.uiList !== 'function') return null;
      const l = S.uiList();
      return Array.isArray(l) && l.length ? S.uiSheet(l[0].id) : null;
    } catch (e) { return null; }
  }
  // The filled UI picture: the chosen pack's own UI sheet when it has a ready one (scaled to 1280 x 768), else the base UI as a sheet; where
  // neither is ready it is drawn in code in the best theme at hand. A pack whose UI picture is still loading shows the base meanwhile and
  // is looked at again by uiPoll. The note and the button's words follow what is shown.
  function paintUi(look) {
    const E = PAGE.el, cv = E.uiFilled, c = ctxOf(cv);
    const u = uiOf(look), own = !!u && u.ready === true && !!u.sheet;
    let src = own ? u.sheet : null, source = own ? 'pack' : 'base';
    if (!src) { const b = baseUi(); if (b && b.ready === true && b.sheet) src = b.sheet; }
    PAGE.uiWait = uiPending(look) ? look.id : null;
    PAGE.uiShown = { id: own ? look.id : 'base', source };
    if (c) {
      if (typeof c.clearRect === 'function') c.clearRect(0, 0, cv.width, cv.height);
      let drawn = false;
      if (src) { const s = sizeOf(src); try { c.drawImage(src, 0, 0, s.w, s.h, 0, 0, UI_SHEET.w, UI_SHEET.h); drawn = true; } catch (e) { drawn = false; } }
      if (!drawn) {
        let th = null;
        try { const S = packs(), cur = S && typeof S.ui === 'function' ? S.ui() : null; th = cur && cur.th ? cur.th : null; } catch (e) { th = null; }
        drawPart(c, 'ui', { filled: true, theme: th || (look && look.th) || null });
      }
    }
    updateUiLabels(look);
  }
  // The words that follow the UI: the note under the heading and the filled picture's button.
  function updateUiLabels(look) {
    const E = PAGE.el;
    if (!look) return;
    const u = uiOf(look), name = look.name;
    let note;
    if (!u) note = name + ' has no UI sheet, so the game uses the base UI. This is the base UI as a sheet.';
    else if (u.failed) note = name + ' brought a UI sheet that could not be used. ' + u.failed + ' The game uses the base UI. This is the base UI as a sheet.';
    else if (u.ready !== true && look.made === 'files') note = name + ' brings its own UI sheet. It is still loading, so the base UI is shown until it is ready.';
    else note = name + ' brings its own UI sheet.';
    setText(E.uiNote, note);
    if (E.uiShowFilled) E.uiShowFilled.textContent = PAGE.uiShown && PAGE.uiShown.source === 'pack' ? (look.made === 'files' ? 'Your UI sheet' : 'Filled with the ' + name + ' UI') : 'Filled with the base UI';
    // a UI picture that could not be used is said once in the note under the file picker too
    if (u && u.failed && look.made === 'files' && PAGE.uiFailSaid !== look.id + '|' + u.failed) {
      PAGE.uiFailSaid = look.id + '|' + u.failed;
      setText(E.fileNote, (PAGE.noteLines ? PAGE.noteLines + ' ' : '') + 'The UI sheet could not be used. ' + u.failed);
    }
  }
  // A file pack's UI picture can become ready (or fail) after the pack is chosen: look again on the page's frame clock and on every draw().
  function uiPoll() {
    if (!PAGE.uiWait) return;
    const S = packs(), look = S ? S.get(PAGE.uiWait) : null;
    if (!look || look.id !== PAGE.pack) { PAGE.uiWait = null; return; }
    if (!uiPending(look)) paintUi(look);
  }

  function markPicks() {
    for (const id of Object.keys(PAGE.picks)) {
      const b = PAGE.picks[id];
      if (b && typeof b.setAttribute === 'function') b.setAttribute('aria-pressed', id === PAGE.pack ? 'true' : 'false');
    }
  }
  // One button a pack of TWC.slotsPacks.list(), in its order; a button already made is kept (so its place does not move).
  function renderPicks() {
    const S = packs(), bar = PAGE.el.picks;
    if (!S || !bar) return;
    const list = S.list();
    for (const p of list) {
      let b = PAGE.picks[p.id];
      if (!b) {
        b = make('button', p.name, 'ctl');
        b.id = 'pack-pick-' + p.id; b.type = 'button';
        if (typeof b.setAttribute === 'function') b.setAttribute('aria-pressed', 'false');
        const id = p.id;
        on(b, 'click', () => choose(id));
        bar.appendChild(b);
        PAGE.picks[p.id] = b;
      } else b.textContent = p.name;
    }
    for (const id of Object.keys(PAGE.picks)) {
      if (list.some((p) => p.id === id)) continue;
      const b = PAGE.picks[id];
      if (b && typeof bar.removeChild === 'function') { try { bar.removeChild(b); } catch (e) { /* already gone */ } }
      delete PAGE.picks[id];
    }
    markPicks();
  }

  // The words that follow a pack: the filled sheet's button, the line under the pack row, the line under the match.
  function updateLabels(look) {
    const S = packs(), E = PAGE.el;
    if (!S || !look) return;
    const rival = S.list().find((p) => p.id === S.other(look.id));
    const rivalName = rival ? rival.name : '';
    if (E.showFilled) E.showFilled.textContent = look.made === 'files' ? 'Your sheet' : 'Filled with the ' + look.name + ' art';
    setText(E.picksNote, look.name + (look.made === 'files' ? ': made from your pictures.' : ': made in code.') + ' The Rival in the match wears ' + rivalName + '.');
    setText(E.matchNote, 'You wear ' + look.name + ' and the Rival wears ' + rivalName + '. Press Play to start.');
  }

  // In capture mode no animation frame runs, so the match is redrawn by hand: recreated and stepped to the page's time.
  function seekMatch() {
    if (!PAGE.capture || !PAGE.match || typeof PAGE.match.seek !== 'function') return;
    try { PAGE.match.seek(PAGE.t); } catch (e) { /* the match shows its own error */ }
  }

  // A look is ready (or has failed): show it. A pack made from files that cannot be used is dropped and the last good pack comes back.
  function settleLook(look) {
    const S = packs();
    if (!S || !look) return;
    if (look.failed && look.made === 'files') {
      setText(PAGE.el.fileNote, (PAGE.noteLines ? PAGE.noteLines + ' ' : '') + 'This pack could not be used. ' + look.failed);
      S.remove(look.id);
      if (look.id === 'yours') PAGE.yours = null;
      renderPicks();
      const back = PAGE.last && PAGE.last !== look.id && S.list().some((p) => p.id === PAGE.last) ? PAGE.last : S.list()[0].id;
      choose(back);
      return;
    }
    PAGE.look = look.ready === true ? look : null;
    PAGE.last = look.id;
    paintPictures(look);
    updateLabels(look);
    drawPreviewNow();
    seekMatch();
  }

  // Choose a pack: it and the next one are worn in the match, and the page's pictures and preview are drawn from it.
  function choose(id) {
    const S = packs();
    if (!S || !S.list().some((p) => p.id === id)) return false;
    PAGE.pack = id;
    markPicks();
    S.wear(id, S.other(id));
    S.prepare(id, (look) => { if (PAGE.pack === id) settleLook(look); });
    return true;
  }

  // Put the UI the switch says in force: 'pack' when "Match my pack" is on, else the first id of uiList(); then the button's words. A packs
  // script with no setUi (or no uiList for the off case), or one that throws, changes nothing here and never stops the match.
  function applyMatchUi() {
    try {
      const S = packs();
      if (S && typeof S.setUi === 'function') {
        if (PAGE.matchOn) S.setUi('pack');
        else if (typeof S.uiList === 'function') {
          const l = S.uiList();
          if (Array.isArray(l) && l.length && l[0] && typeof l[0].id === 'string') S.setUi(l[0].id);
        }
      }
    } catch (e) { /* the match then follows the pack, as before */ }
    const E = PAGE.el;
    if (E.uiMatch) {
      E.uiMatch.textContent = PAGE.matchOn ? 'Match my pack: on' : 'Match my pack: off';
      if (typeof E.uiMatch.setAttribute === 'function') E.uiMatch.setAttribute('aria-pressed', PAGE.matchOn ? 'true' : 'false');
    }
  }
  // A click on the switch: flip it, put the UI in force, and in capture mode redraw the match the way a pack choice does.
  function flipMatch() { PAGE.matchOn = !PAGE.matchOn; applyMatchUi(); seekMatch(); }

  // The match: the game's own session on a phone-shaped canvas. TWC.mount draws it; its loop follows the worn looks by itself.
  function mountMatch() {
    const E = PAGE.el;
    if (!E.matchSlot) return;
    const M = TWC.slotsModes && TWC.slotsModes.round4;
    if (!M || !M.runnable || typeof TWC.mount !== 'function') { setText(E.matchNote, 'The match needs the game scripts, and they are not loaded here.'); return; }
    // The UI in force follows "Match my pack" (step 4 of .plans/ltw-slots-ui-pack.md; before it was always the first UI style): on, 'pack'
    // is put in force, so the buttons come from the pack's UI sheet when it has one and from the base UI when it has not; off, the first
    // style. Done before the match is mounted, so its first frame is already drawn that way.
    applyMatchUi();
    let h = null;
    try {
      h = TWC.mount(E.matchSlot, M.runnable, { look: 'toy', seed: 1, loop: false, controls: false, caption: false, frame: false, label: 'A match in the chosen pack: playable screen' });
    } catch (e) {
      setText(E.matchNote, 'The match could not start: ' + (e && e.message ? e.message : String(e)));
      return;
    }
    PAGE.match = h || null;
    const cv = h && h.root && typeof h.root.querySelector === 'function' ? h.root.querySelector('canvas') : null;
    // keep the pointer on the canvas while a finger or the mouse is down, so a drag that leaves it still ends there
    if (cv) on(cv, 'pointerdown', (ev) => { try { if (typeof cv.setPointerCapture === 'function') cv.setPointerCapture(ev.pointerId); } catch (e) { /* no capture here */ } });
  }

  // Read one picked file as a data address and measure it: cb({ name, data, w, h }) or cb({ name, error }).
  function readPicture(file, cb) {
    const W = PAGE.win, name = file && file.name ? String(file.name) : 'A picture';
    const FR = W && typeof W.FileReader === 'function' ? W.FileReader : null;
    if (!FR) { cb({ name, error: name + ': this browser cannot read the file.' }); return; }
    let rd = null;
    try { rd = new FR(); } catch (e) { cb({ name, error: name + ': this browser cannot read the file.' }); return; }
    rd.onerror = () => cb({ name, error: name + ': the file could not be read.' });
    rd.onload = () => {
      const data = rd.result;
      let img = null;
      try { img = W && typeof W.Image === 'function' ? new W.Image() : PAGE.doc.createElement('img'); } catch (e) { img = null; }
      if (!img || typeof data !== 'string') { cb({ name, error: name + ': this is not a picture the browser can show.' }); return; }
      img.onerror = () => cb({ name, error: name + ': this is not a picture the browser can show.' });
      img.onload = () => { const s = sizeOf(img); cb({ name, data, w: s.w, h: s.h }); };
      img.src = data;
    };
    try { rd.readAsDataURL(file); } catch (e) { cb({ name, error: name + ': the file could not be read.' }); }
  }

  // The pictures are in: sort each by its shape, say what happened to each, and add or update the pack "yours".
  function filesRead(results) {
    const S = packs(), E = PAGE.el, got = {}, lines = [];
    for (const r of results) {
      if (!r) continue;
      if (r.error) { lines.push(r.error); continue; }
      const kind = shapeOf(r.w, r.h);
      if (!kind) { lines.push(r.name + ': ' + shapeSentence(r.w, r.h)); continue; }
      const word = kind === 'ui' ? 'UI sheet' : kind;
      if (got[kind]) { lines.push(r.name + ': a ' + word + ' is already chosen, so this one is left out.'); continue; }
      got[kind] = r.data;
      lines.push(r.name + ': used as the ' + word + ' (' + r.w + ' x ' + r.h + ').');
    }
    const rec = Object.assign({ sheet: null, background: null, icon: null, ui: null }, PAGE.yours || {});
    for (const k of ['sheet', 'background', 'icon', 'ui']) if (got[k]) rec[k] = got[k];
    if (!S) { PAGE.noteLines = lines.join(' '); setText(E.fileNote, 'Trying your own sheet needs the packs script, and it is not loaded here.'); return; }
    // A UI sheet with no sheet of your own yet: the pack "yours" is made from the chosen pack's own pictures plus your UI.
    if (!rec.sheet && rec.ui) {
      const own = S.get(PAGE.pack);
      if (own && own.ready === true && own.sheet) {
        rec.sheet = own.sheet;
        if (!rec.background && own.background) rec.background = own.background;
        if (!rec.icon && own.icon) rec.icon = own.icon;
        lines.push('No sheet of your own yet, so ' + own.name + ' lends its pictures to your UI sheet.');
      }
    }
    if (!rec.sheet) {
      PAGE.yours = rec;
      lines.push('There is no sheet yet. Also choose a picture of 1536 x 2048.');
      PAGE.noteLines = lines.join(' ');
      setText(E.fileNote, PAGE.noteLines);
      return;
    }
    if (!rec.background) lines.push('No background yet: the match uses the game\'s own ground.');
    if (!rec.icon) lines.push('No icon yet: the page shows one made in code.');
    if (!rec.ui) lines.push('No UI sheet yet: the game uses the base UI.');
    PAGE.noteLines = lines.join(' ');
    setText(E.fileNote, PAGE.noteLines);
    const id = S.add({ id: 'yours', name: 'Your sheet', sheet: rec.sheet, background: rec.background, icon: rec.icon, ui: rec.ui });
    if (!id) { setText(E.fileNote, PAGE.noteLines + ' ' + (S.lastError || 'This pack could not be added.')); return; }
    PAGE.yours = rec;
    renderPicks();
    choose('yours');
  }

  // The file picker's change: up to four pictures, read one after another and sorted together.
  function pickFiles() {
    const input = PAGE.el.file, raw = input && input.files ? input.files : null;
    const all = raw ? Array.prototype.slice.call(raw) : [];
    if (!all.length) { setText(PAGE.el.fileNote, NOTE_FIRST); return; }
    const files = all.slice(0, 4), results = new Array(files.length);
    let left = files.length;
    try { input.value = ''; } catch (e) { /* the same file can be chosen again only where this works */ }
    files.forEach((f, i) => readPicture(f, (r) => {
      results[i] = r;
      left--;
      if (left === 0) {
        if (all.length > files.length) results.push({ name: '', error: 'Only the first four pictures are used.' });
        filesRead(results);
      }
    }));
  }

  // Save a canvas as a PNG through a download link (toBlob, then an object address the link points at; the previous one is
  // released on the next save).
  function save(cv, file) {
    const W = PAGE.win, U = W && W.URL;
    if (!cv || typeof cv.toBlob !== 'function' || !U || typeof U.createObjectURL !== 'function') return false;
    cv.toBlob((blob) => {
      if (!blob) return;
      if (PAGE.lastUrl) { try { U.revokeObjectURL(PAGE.lastUrl); } catch (e) { /* already gone */ } }
      const url = U.createObjectURL(blob);
      PAGE.lastUrl = url;
      const a = make('a');
      a.href = url; a.download = file; a.style.display = 'none';
      PAGE.doc.body.appendChild(a);
      a.click();
      PAGE.doc.body.removeChild(a);
    }, 'image/png');
    return true;
  }

  // Sound: browsers start audio only from a tap, so every button unlocks first; a context still waking up plays once it is running.
  function sfx() { return TWC.slotsSfx || null; }
  function whenRunning(fn) {
    const S = sfx();
    if (S && typeof S.unlock === 'function') { try { S.unlock(); } catch (e) { /* no audio */ } }
    const c = S && typeof S.context === 'function' ? S.context() : null;
    if (c && c.state === 'suspended' && typeof c.resume === 'function') {
      try { c.resume().then(fn, () => {}); } catch (e) { fn(); }
      return;
    }
    fn();
  }
  function playSound(id, step) { whenRunning(() => { const S = sfx(); if (S && typeof S.play === 'function') { try { S.play(id, { step }); } catch (e) { /* silent */ } } }); }
  function tune(slotId) {
    whenRunning(() => {
      const T = TWC.slotsTune;
      if (!T) return;
      try { if (slotId === 'stop') { if (typeof T.stop === 'function') T.stop(); } else if (typeof T.preview === 'function') T.preview(slotId); } catch (e) { /* silent */ }
    });
  }

  // The track picker: one button per track the music script lists, the chosen one marked. With no list there is no picker.
  function trackList() {
    const T = TWC.slotsTune;
    return T && Array.isArray(T.TRACKS) ? T.TRACKS.filter((t) => t && typeof t.id === 'string') : [];
  }
  function currentTrackId(list) {
    const T = TWC.slotsTune;
    let id = null;
    try { if (T && typeof T.track === 'function') id = T.track(); } catch (e) { id = null; }
    return list.some((t) => t.id === id) ? id : (list.length ? list[0].id : null);
  }
  // A pick: stop what is playing, switch, then redraw the marks, the about line, the spec line and the table.
  function chooseTrack(id) {
    whenRunning(() => {
      const T = TWC.slotsTune;
      if (!T) return;
      try { if (typeof T.stop === 'function') T.stop(); } catch (e) { /* silent */ }
      try { if (typeof T.setTrack === 'function') T.setTrack(id); } catch (e) { /* silent */ }
      showTrack();
    });
  }
  function showTrack() {
    const list = trackList(), cur = currentTrackId(list);
    const about = byId('tune-about'), spec = byId('tune-spec');
    for (const t of list) {
      const b = byId('tune-track-' + t.id);
      if (b && typeof b.setAttribute === 'function') b.setAttribute('aria-pressed', t.id === cur ? 'true' : 'false');
    }
    const t = list.find((x) => x.id === cur);
    if (about) about.textContent = t && t.about ? String(t.about) : '';
    if (spec) spec.textContent = specLine();
    fillTuneTable();
  }
  function fillTuneTable() {
    const tb = byId('tune-rows');
    if (!tb) return;
    tb.textContent = '';
    for (const r of tuneRows()) {
      const tr = make('tr');
      tr.appendChild(make('td', r.name));
      tr.appendChild(make('td', r.kind));
      tr.appendChild(make('td', r.when));
      tr.appendChild(make('td', secs(r.max)));
      tb.appendChild(tr);
    }
  }
  function fillTracks() {
    const list = trackList(), bar = byId('tune-tracks');
    if (!list.length) return;
    if (bar) {
      for (const t of list) {
        const btn = make('button', t.name || t.id, 'ctl');
        btn.id = 'tune-track-' + t.id; btn.type = 'button';
        if (typeof btn.setAttribute === 'function') btn.setAttribute('aria-pressed', 'false');
        on(btn, 'click', () => chooseTrack(t.id));
        bar.appendChild(btn);
      }
    }
    showTrack();
  }

  // The sound table: one row a slot, one Play button a variant. A slot with variants (the slot's `step`) gets a button for each.
  const SFX_VARIANTS = {
    play: [[1, 'Cost 1'], [2, 'Cost 2'], [3, 'Cost 3'], [4, 'Cost 4'], [5, 'Cost 5']],
    lock: [[1, 'Lock'], [0, 'Release']],
    death: [[0, 'Grunt'], [1, 'Brute'], [2, 'Giant']],
    gateHit: [[0, 'Their gate'], [1, 'Your gate']],
    gateCrack: [[0, 'Their gate'], [1, 'Your gate']],
    raid: [[0, 'You raid'], [1, 'You are raided']],
  };
  function plainWhen(s) { return String(s || '').replace(/\s*\((?:step|`step`)[^)]*\)/g, '').trim(); }
  function secs(v) { return Number.isFinite(v) ? (Math.round(v * 100) / 100) + ' s' : ''; }
  function sfxRows() {
    const S = sfx(), list = S && Array.isArray(S.SLOTS) ? S.SLOTS : [];
    return list.map((sl) => ({ id: sl.id, name: sl.name, when: plainWhen(sl.when), max: sl.max, buttons: (SFX_VARIANTS[sl.id] || [[0, 'Play']]).map(([step, word]) => ({ id: 'sfx-' + sl.id + '-' + step, step, word })) }));
  }
  const TUNE_BUTTON = { loop: 'Play loop', raid: 'Add the raid layer', late: 'Add the late layer', win: 'Win sting', lose: 'Lose sting' };
  const TUNE_KIND = { loop: 'Always playing', layer: 'Added on top of the loop', sting: 'Plays once, then the loop comes back' };
  function tuneRows() {
    const T = TWC.slotsTune, list = T && Array.isArray(T.SLOTS) ? T.SLOTS : [];
    return list.map((sl) => ({ id: sl.id, name: sl.name, kind: TUNE_KIND[sl.kind] || '', when: sl.when, max: sl.max, button: { id: 'tune-' + sl.id, word: TUNE_BUTTON[sl.id] || ('Play ' + sl.name) } }));
  }
  function specLine() {
    const T = TWC.slotsTune, S = T && T.SPEC;
    if (!S) return '';
    return 'Tempo ' + S.bpm + ' beats a minute, ' + S.beatsPerBar + ' beats a bar, ' + S.bars + ' bars: one pass of the loop is ' + S.seconds +
      ' seconds, and it repeats with no gap. The two layers play in time on top of it, and a sting takes over on the next beat.';
  }

  function fillSound() {
    const body = byId('sfx-rows');
    if (body) {
      for (const r of sfxRows()) {
        const tr = make('tr');
        tr.appendChild(make('td', r.name));
        tr.appendChild(make('td', r.when));
        tr.appendChild(make('td', secs(r.max)));
        const td = make('td');
        for (const b of r.buttons) {
          const btn = make('button', b.word === 'Play' ? 'Play' : b.word, 'play');
          btn.id = b.id; btn.type = 'button';
          on(btn, 'click', () => playSound(r.id, b.step));
          td.appendChild(btn);
        }
        tr.appendChild(td);
        body.appendChild(tr);
      }
    }
    const spec = byId('tune-spec');
    if (spec) spec.textContent = specLine();
    fillTracks();
    fillTuneTable();
    const bar = byId('tune-buttons');
    for (const r of tuneRows()) {
      if (bar) {
        const btn = make('button', r.button.word, 'ctl');
        btn.id = r.button.id; btn.type = 'button';
        on(btn, 'click', () => tune(r.id));
        bar.appendChild(btn);
      }
    }
    if (bar) {
      const stop = make('button', 'Stop', 'ctl');
      stop.id = 'tune-stop'; stop.type = 'button';
      on(stop, 'click', () => tune('stop'));
      bar.appendChild(stop);
    }
  }

  function fillRows() {
    const list = byId('sheet-rows');
    if (!list) return;
    for (const r of ROW_TEXT) {
      const li = make('li');
      li.appendChild(make('strong', 'Row ' + r.row + ', ' + r.title + ': '));
      li.appendChild(PAGE.doc.createTextNode(r.says));
      list.appendChild(li);
    }
    const sw = byId('colour-list');
    if (sw) {
      for (const c of layout().cells.filter((x) => x.kind === 'colour')) {
        const li = make('li');
        const chip = make('span', null, 'chip-colour');
        chip.style.background = c.colour.hex;
        li.appendChild(chip);
        li.appendChild(PAGE.doc.createTextNode(c.label[1] + ' (' + c.colour.hex + ')'));
        sw.appendChild(li);
      }
    }
    // the UI sheet: one line a piece (what it is and how it stretches) and one a colour square (what it colours)
    const ur = byId('ui-rows'), cl = byId('ui-colour-list'), U = uiLayout();
    if (ur) {
      for (const c of U.cells.filter((x) => x.kind === 'piece')) {
        const li = make('li');
        li.appendChild(make('strong', c.label[0] + ': '));
        li.appendChild(PAGE.doc.createTextNode(c.label[1] + '. ' + c.says));
        ur.appendChild(li);
      }
    }
    if (cl) {
      for (const c of U.cells.filter((x) => x.kind === 'colour')) {
        const li = make('li');
        li.appendChild(make('strong', UI_COLOUR_WORDS[c.colour.key][0] + ': '));
        li.appendChild(PAGE.doc.createTextNode('colours ' + UI_COLOUR_WORDS[c.colour.key][1] + '.'));
        cl.appendChild(li);
      }
    }
  }
  // What each colour square of the UI sheet colours, in the order of the sheet's row 3 (the name an artist reads, then what it colours).
  const UI_COLOUR_WORDS = {
    ink: ['Ink', 'the words on panels, cards and pills'],
    trayInk: ['Tray ink', 'the words on the tray'],
    panel: ['Panel', 'small chips and tags'],
    panelDark: ['Panel dark', 'their darker state'],
    plate: ['Plate', "the plate behind a card's picture"],
  };

  function loop(ts) {
    if (!PAGE.looping) return;
    PAGE.t = Math.max(0, num(ts, 0) / 1000);
    drawPreviewNow();
    uiPoll();
    const W = PAGE.win;
    if (W && typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(loop);
  }

  function boot(doc) {
    if (!doc || typeof doc.getElementById !== 'function') return false;
    PAGE.doc = doc;
    PAGE.win = doc.defaultView || null;
    const W = PAGE.win;
    const search = W && W.location && typeof W.location.search === 'string' ? W.location.search : '';
    PAGE.capture = /[?&]capture=(1|true)(&|$)/.test(search) || (W && W.TWC_CAPTURE === true);
    if (PAGE.capture) {
      TWC.capture = true;
      if (doc.documentElement && doc.documentElement.classList) doc.documentElement.classList.add('capture');
    }
    const E = PAGE.el;
    E.sheetBlank = byId('sheet-blank'); E.sheetFilled = byId('sheet-filled');
    E.bg = byId('bg'); E.bgGuides = byId('bg-guides'); E.icon = byId('icon'); E.preview = byId('preview');
    E.sheetBlankBox = byId('sheet-blank-box'); E.sheetFilledBox = byId('sheet-filled-box');
    E.bgBox = byId('bg-box'); E.bgGuidesBox = byId('bg-guides-box');
    E.showBlank = byId('sheet-show-blank'); E.showFilled = byId('sheet-show-filled'); E.guidesToggle = byId('bg-guides-toggle');
    E.uiBlank = byId('ui-blank'); E.uiFilled = byId('ui-filled'); E.uiBlankBox = byId('ui-blank-box'); E.uiFilledBox = byId('ui-filled-box');
    E.uiShowBlank = byId('ui-show-blank'); E.uiShowFilled = byId('ui-show-filled'); E.uiNote = byId('ui-pack-note'); E.uiMatch = byId('ui-match');
    // the five pictures at their full size (CSS shows them smaller; a save gives the real size)
    sizeCanvas(E.sheetBlank, SHEET.w, SHEET.h); sizeCanvas(E.sheetFilled, SHEET.w, SHEET.h);
    sizeCanvas(E.bg, BG.w, BG.h); sizeCanvas(E.bgGuides, BG.w, BG.h);
    sizeCanvas(E.icon, ICON.w, ICON.h); sizeCanvas(E.preview, PREVIEW.w, PREVIEW.h);
    sizeCanvas(E.uiBlank, UI_SHEET.w, UI_SHEET.h); sizeCanvas(E.uiFilled, UI_SHEET.w, UI_SHEET.h);
    E.picks = byId('pack-picks'); E.picksNote = byId('pack-picks-note');
    E.file = byId('pack-file'); E.fileNote = byId('pack-file-note');
    E.matchSlot = byId('pack-match'); E.matchRestart = byId('pack-match-restart'); E.matchNote = byId('pack-match-note');
    const paint = (cv, part, o) => { const c = ctxOf(cv); if (c) drawPart(c, part, o); };
    paint(E.sheetBlank, 'sheet', { filled: false });
    paint(E.uiBlank, 'ui', { filled: false });
    // the other pictures: the first pack's, once TWC.slotsPacks is there (below); as they always were when it is not
    const S = packs();
    if (!S) {
      paint(E.sheetFilled, 'sheet', { filled: true });
      paint(E.bg, 'background', { guides: false });
      paint(E.bgGuides, 'background', { guides: true });
      paint(E.icon, 'icon');
      paint(E.uiFilled, 'ui', { filled: true });
      PAGE.uiShown = { id: 'base', source: 'base' };
      setText(E.uiNote, 'Blobbins has no UI sheet, so the game uses the base UI. This is the base UI as a sheet.');
    }
    // the switches and the save buttons
    on(E.showBlank, 'click', () => draw({ sheet: 'blank' }));
    on(E.showFilled, 'click', () => draw({ sheet: 'filled' }));
    on(E.guidesToggle, 'click', () => draw({ guides: !PAGE.guides }));
    on(E.uiShowBlank, 'click', () => draw({ ui: 'blank' }));
    on(E.uiShowFilled, 'click', () => draw({ ui: 'filled' }));
    on(E.uiMatch, 'click', flipMatch);
    on(byId('save-sheet-blank'), 'click', () => save(E.sheetBlank, 'pack-sheet-blank-1536x2048.png'));
    on(byId('save-sheet-filled'), 'click', () => save(E.sheetFilled, fileFor('sheet')));
    on(byId('save-bg'), 'click', () => save(E.bg, fileFor('bg')));
    on(byId('save-bg-guides'), 'click', () => save(E.bgGuides, fileFor('guides')));
    on(byId('save-icon'), 'click', () => save(E.icon, fileFor('icon')));
    on(byId('save-ui-blank'), 'click', () => save(E.uiBlank, 'ui-sheet-blank-' + UI_SHEET.w + 'x' + UI_SHEET.h + '.png'));
    on(byId('save-ui-filled'), 'click', () => save(E.uiFilled, fileFor('ui')));
    on(E.file, 'change', pickFiles);
    on(E.matchRestart, 'click', () => { if (PAGE.match && typeof PAGE.match.restart === 'function') PAGE.match.restart(); });
    fillRows();
    fillSound();
    PAGE.t = 0;
    applySwitches();
    if (S) {
      // the first pack is chosen and worn before the match is mounted, so its first frame is already in that look
      renderPicks();
      choose(S.list()[0].id);
      mountMatch();
    } else {
      setText(E.fileNote, 'Trying your own sheet needs the packs script, and it is not loaded here.');
      setText(E.matchNote, 'The match needs the packs script, and it is not loaded here.');
    }
    drawPreviewNow();
    // the live preview runs on the page's frame clock, never in capture mode
    if (!PAGE.capture && W && typeof W.requestAnimationFrame === 'function') {
      PAGE.looping = true;
      W.requestAnimationFrame(loop);
    }
    TWC.packPage.ready = true;
    return true;
  }

  TWC.packPage = { boot, layout, uiLayout, draw, ready: false };
})(globalThis);
