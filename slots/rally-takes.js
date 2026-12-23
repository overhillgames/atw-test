/* Tower slots: Rally flags (concept sheet 13): rally-takes.js, the flags and their sounds (plan .plans/ltw-sheet-13-rally-flags.md,
   step 2, "Contract T", and its second round, plan .plans/ltw-sheet-13-flags-even.md, step 2, "Contract T2", drawn against the opts
   of "Contract G"). When Rally is played, six flags come out on the edges of the half of whoever played it (three in each gutter
   beside the lane), cheer while Rally runs and leave when it ends. A classic script: nothing
   runs at load but building the tables; it needs sheet 7's engine.js loaded first (TWC.hash, TWC.seg, TWC.ease, TWC.rng, TWC.col and
   the themes; every one has a local fallback, so a missing helper never throws) and reads TWC.slotsView (layout, boardFlag,
   boardLive) and TWC.slotsSfx (the sound) only when called. The stage (rally-stage.js, TWC.rallyStage) calls it behind typeof
   guards; without this file the stage plays its placeholder.

   ONE PICTURE. The flag is one still picture, picture(ctx, th, side): one flag drawn upright in a 256 x 256 cell (CELL) with the
   foot of the pole on the mark FOOT (x 128, y 248: the bottom centre of the cell). Back to front: the pole (cell x 122 to 134, from
   the foot up to y 48, a pointed stake from y 232 to the foot; wood with a light stripe and an ink edge), the cloth (a plain
   swallow-tailed cloth flying to the right from the top of the pole: its root on the pole from y 52 to 120, its free end at x 236
   from y 56 to 116 with the tail's notch 28 deep at x 208, y 86; the side's colour, one lighter stripe near its top edge, an ink
   edge), two ink ties round the pole at y 58 and 114, and the knob (a gold ball of radius 12 at y 38 with an ink edge and a white
   shine). No text. Every ink edge is 5 cell px wide. At scale 1 a cell px is PX (0.22) canvas px, so the pole stands 44 px (cell y
   48 to 248) and the cloth is 22 x 15 px. The picture's box, ink included, is cell x 113 to 239 and y 23 to 251 (BOX).
   picture(ctx, th, side) and cell() paint the cloth in the seat's colour from the same source the board's push flags use
   (slots-view.js drawFlags paints the cloth with TWC.paint(ctx, th, sideKey(s)), whose colour is TWC.col(th, 'you') for side 0 and
   TWC.col(th, 'foe') for side 1); the literal fallbacks are the toy palette's (#2fa3dc and #f2685a). The two sides' pictures differ
   only in colour values. draw does the same unless it is handed the theme of the look that side wears (THE WORN LOOK'S COLOURS below).
   THE WORN LOOK'S COLOURS (plan .plans/ltw-lock-rule-flag-music.md, "Contract F"). draw reads opts.wear once per call: a theme object
   (the look's own theme, which the view passes only with looks worn, when the look brings no flag picture and has colours of its
   own). It counts when it is an object whose c is an object and no valid opts.picture is given. Then the cloth and its light stripe
   of that draw, from either seat, are the wear theme's own 'you' colours: the cloth opts.wear.c.you (the value TWC.col(opts.wear,
   'you') gives; wearPal says why it is read directly), the stripe opts.wear.c.youLight; a value that is missing (not an own key) or
   not a non-empty string keeps the seat's colour for that part. The ink,
   the white, the gold, the wood, the dust, placement, poses, the mirror and timing still come from th and the seat. So a pack worn
   on the top seat plants its own colour, not the seat's red. Without opts.wear (or with one that does not count) every draw call is
   the same as before.
   Everything a flag does on screen is that one picture: (a) the whole picture moved, scaled and turned about its foot (one
   translate, rotate and scale), mirrored for the right gutter, and clipped at the ground line (the flag's foot y) so that a flag
   moved down sinks into the ground; (b) the cloth drawn in NSTRIP (8) vertical strips, each a clip of the same picture shifted a
   little (the ripple, and the curl and wrap of the way out). drawFlag draws picture() once clipped to cell x < CLOTH_CLIP (137:
   the pole, the knob, the ties and the cloth's root, never rippled) and then once per strip (cell x 137 to 240 in 8 equal strips,
   each clip moved with its own shift). The only other thing this file draws is the dust puff of "Rush in" (five soft specks at the
   foot), which is an effect of the game, not part of the flag. Flags in the right gutter are mirrored (scale -1 across, about the
   foot), so every cloth flies toward the lane; the left gutter's flags are the picture as drawn (its cloth already flies right,
   toward the lane). Flags stand upright on the screen on both phones.
   A PACK'S OWN PICTURE (plan .plans/ltw-pack-flag-and-check-cleanup.md, "Contract F1"). draw reads opts.picture once per call: { image,
   x, y, w, h }, the source rectangle in the image's own pixels. It is valid when image is any non-null object and x and y are finite
   and w and h are finite and above 0; anything else, or no key, counts as no picture. With a valid picture drawFlag draws
   ctx.drawImage(image, x, y, w, h, 0, 0, CELL, CELL) at each place it draws the code picture (the still part once, then once per
   strip), inside the same saves, transforms and clips, so a pack's flag is planted, rocked, rippled and mirrored by the same code;
   placement, poses, the ground and field clips, the mirror, the dust (it keeps the side's colours) and the sounds do not change.
   Without a valid picture every draw call is the same as before. GUIDE (frozen, read from CELL, FOOT, CLOTH_CLIP and CLOTH_END) is
   what an artist must respect: { cell: 256, foot: { x: 128, y: 248 }, still: 137, end: 240 }. Left of still is drawn still, from
   still to end the cloth ripples, and nothing right of end or below foot.y is ever seen.

   cell(ctx, th, side, box) draws the pack cell for the page: the 256 cell scaled into box ({ x, y, w, h }, or { x0, y0, x1, y1 };
   the largest square that fits, centred; default 0, 0, 256, 256), a dashed ink cell edge (dash 6, 4), the picture, and a small
   cross (6 px arms, MARK colour) with the word "foot" left of it on the foot mark.

   THE SIX FLAGS (even and fixed to the board, as built in round two). Three in each gutter (gutter 'left' and 'right'), on the edges of the half
   of whoever played Rally, from its castle to the edge of the neutral strip. In each gutter the flags are k = 0, 1, 2, k 0 nearest
   the caster's castle. The two gutters get the same three feet, and the feet are worked out from nothing but the board, the size and
   the caster: never from the line (opts.line, opts.line0, opts.view.lineShown, match.line) and never from a push flag, so the flags
   do not move with the line and do not step aside for a push flag (who is in front is the stage's draw path, not placement).
   Geometry: TWC.slotsView.layout (yOf, laneOf, hud.h 36, dock.y 500; else the house numbers yOf(u) = 440 - 3.38 u) and
   opts.view.board (x0, x1: the lane's edges, 60 and 300 on the lane 240 board; else 60 and 300). The field box is y from the HUD's
   bottom to the dock's top; everything is clipped to it.
     Gutter x. A flag's foot (the pole) stands at x0 x GUT_X (0.3) in the left gutter and x1 + (360 - x1) x (1 - GUT_X) in the right
     (18 and 342 on the lane 240 board). What the view draws in the gutters of a BOARD_NEW board, read from slots-view.js: the guards
     stand inside the lane ('edge' posts at x0 + 16, x0 + 44, x1 - 44, x1 - 16, about 13 px each side of the post, so x 63 to 297)
     and so do the towers' row (x 126, 180, 234) and the gate wings (to the lane's edges); the scenery is ground; in the gutters there
     are the two push flags (yours at flagX[0] 34, theirs at flagX[1] 326; each about 81 px across at its largest, so each covers its
     whole gutter), the Rally bar and "x2" across the line from each push flag, the Barricade's timer ring (x 310 at its wall's
     height) and the second and third buff timers (x 307 and 334 at y 442 and 66, only while a second buff runs). The poles at 18
     and 342 keep the flags' boxes inside the gutters (at Tall, x 13.7 to 49.7 and 310.3 to 346.3; leaning 10 degrees toward the lane
     the cloth's end still stays left of x 60 and right of x 300), clear of the guards and towers. This file does not read the push
     flags at all.
     The span. H is the picture's box above the foot at the picked size ((FOOT.y - BOX.y0) x k, 49.5 px at Medium) and Hb its box
     below the foot ((BOX.y1 - FOOT.y) x k, 0.66 px at Medium). Z is the caster's zone edge in lanes: opts.match.R.zones[0] for
     caster 0 and zones[1] for caster 1 (43 and 57 in the rules); when missing, 0.43 and 0.57 of the lane's length (opts.lane, else
     100). The span runs from the castle end yF to the neutral end yN, both as a foot y:
       caster 0   yF = dock.y - FLOOR_GAP (10, so y 490: beside its castle); yN = yOf(Z) + H (the box's top on the zone's edge).
       caster 1   yF = hud.h + TOP_GAP (4) + H (the box's top 4 px under the HUD); yN = yOf(Z) - Hb (the box's bottom on the zone's
                  edge).
     So no flag's box ever leaves the caster's zone or the field box. Flag k stands at the foot yF + (yN - yF) x q, with q by place
     (PLACES below): wide 0, 0.5, 1; middle 0.25, 0.5, 0.75; gate 0, 0.2, 0.4. At Medium on the lane 240 board that is, for caster 0,
     y 490, 417.1, 344.2 (wide), 453.5, 417.1, 380.6 (middle) and 490, 460.8, 431.7 (gate), and for caster 1 y 89.5, 168.1, 246.7 /
     128.8, 168.1, 207.4 / 89.5, 120.9, 152.4.
     Spacing. Two flags of a gutter are at least SEP (80 cell px x the scale: the cloth's height and a little) apart along the lane,
     so a nearer flag's cloth never covers the one behind it, only its pole. When two neighbours would stand nearer than SEP the step
     is widened to SEP, middle staying centred on q 0.5 and gate starting at q 0 (wide already starts at 0 and ends at yN); no foot
     ever leaves the span from yF to yN, and when three do not fit SEP apart (the span shorter than 2 x SEP) they are spread evenly
     over the whole span (q 0, 0.5, 1). At Medium and at Small and Tall the three places stay SEP apart without the widening.
   spots(opts) gives the six places as draw puts them at full height (no way in, cheer, sink or way out; upright): [{ gutter, k, lane,
   x, y, box: { x0, y0, x1, y1 } }], the left gutter's k 0 to 2 then the right's, x and y the foot, lane = layout.laneOf(y), box the
   picture's BOX on the canvas. The two gutters' y values are equal and their x values are mirrored (18 and 342 on the lane 240
   board); the result is the same on every frame of a cycle and whatever the line is.

   Reading opts (Contract G: { view, match, caster, target, speed, lead, pick: { entry, cheer, size, place, clock, exit }, rally: { on,
   left, full, until, plays, endC }, line0, line, lane }); every field is guarded, a missing one never throws:
     caster   0 or 1; else from the phone ('them' is 1, anything else 0)
     pick     ids, each resolved here with get (an unknown or missing id is the list's default); a layer id in it is never read
     placement reads only view.board, match.R.zones, lane (the zone fallback), caster and pick.size and pick.place; line0, line,
              view.lineShown and match.line are never read (the stage still hands them over)
     picture  and wear: optional, the view's own (A PACK'S OWN PICTURE and THE WORN LOOK'S COLOURS above); the stage passes neither
     rally    plays: cycle seconds after the tap of each accepted play (finite numbers only, sorted); p0 = max(0, plays[0]). Nothing is
              drawn when plays is empty, before c = 0 or before p0. endC: the cycle second Rally ended (the way out starts there);
              null while Rally runs; when it is not a number and on is false with left 0, the end is taken as the last play + full.
              left and full: the clock for "Sink" (left / full; left from until - match.t when left is missing).
     The Rally time (for the sink's rise only): match.R.cards.rally.time, else full when there is one play, else (full + the time
     between the first and the last play) / 2, else 6.
   A second Rally changes nothing except through left and full: the way in reads plays[0] alone, and the sink's rise reads the later
   plays only to ease from the height before each.

   THE LISTS (frozen [{ id, name, about, ... }]; def: true marks the default; the order never changes; the page is locked, plan
   .plans/ltw-pack-flag-and-check-cleanup.md, "Contract L13": the entry marked def in each list is Baz's pick, wide, under, rush,
   beat, medium, stay, run and no sound). get(list, id) -> the entry
   (list an array, or a key of LISTS, or 'sound'); an unknown or missing id gives the entry marked def.
     ENTRIES "How they come in" (in: seconds, at most 0.5; plant: when the flag plants, from its own start). The three flags of a
     gutter start STAGGER_IN (0.06 s) apart, k 0 (nearest the caster's gate) first; both gutters together. Before its start a flag
     is drawn in its start pose (off the screen, under the ground or above the field).
       rush    Rush in (def)     in 0.4, plant 0.28: runs in from its own screen edge (from fully off it) to its spot over 0.28 s
                                 (ease out), leaning toward the lane by 13 degrees x the speed left, bobbing 3 px; plants with a dust
                                 puff (0.35 s) and one overshoot wobble (7 degrees back past upright and home, 0.28 to 0.4 s).
       spring  Spring up         in 0.3, plant 0.16: rises out of the ground at its spot over 0.16 s (ease out), while growing to
                                 1.12 times its size and back (0.08 to 0.3 s).
       drop    Drop and plant    in 0.45, plant 0.24: falls from above the field (from just past the HUD) with gravity over 0.24 s,
                                 tilted 3 degrees, sticks 3 px into the ground (back out by 0.45 s) and quivers (7 degrees, 13 a
                                 second, dying away).
     CHEERS "The cheer" (each joins over 0.15 s after the flag's way in and stops over 0.12 s as its way out starts; all with the
     ripple; the beat counts from p0):
       rock    All together           all six turn side to side in time (the same way on the screen), 8 degrees, once a second.
       beat    Come on, let's go (def) twice a second each flag snaps 9 degrees toward the lane (the way its cloth flies) and lunges
                                      2.5 px toward the enemy's gate, then eases back, with a 4 px hop on each beat; the ripple
                                      quickens on the beat.
       wave    One after another      a wave runs up each gutter from the castle end to the neutral end (k 0 to 2): once every 0.9 s, flag k rocks
                                      (10 degrees toward the lane, then back past upright) with a 3 px hop over 0.45 s from 0.2 x k s
                                      into the pass.
     SIZES "Size" (scale: at 1 the pole stands 44 px and the cloth is 22 x 15): small Small 0.75; medium Medium 1 (def); tall Tall 1.3.
     PLACES "Where they stand" (fixed spacings along the span of THE SIX FLAGS; q is the share of the way from the castle end to the
     neutral end; the place changes nothing else and is never read against the line):
       wide    Spread wide (def)      q 0, 0.5, 1 (k 0 to 2): evenly from the castle to the edge of the neutral strip.
       middle  Middle of your zone    q 0.25, 0.5, 0.75: closer together, centred on the middle of the span.
       gate    By the castle          q 0, 0.2, 0.4: close together beside the castle.
     LAYERS "Who is in front" (an unknown id is the default; draw does not read it: the stage picks the draw path from it, so this
     list is here only so the page reads its names and sentences from one place, like every other row):
       under   Push flag on top (def) the stage draws the Rally flags right after the scenery, under the push flags and the other signs
                                      on the board.
       over    Rally flags on top     the stage draws the Rally flags over the whole match screen.
     CLOCKS "Over the six seconds":
       stay    Stay up (def)          full height for as long as Rally runs.
       sink    Sink as the time runs out   each flag stands 0.35 + 0.65 x left / full of its height out of the ground (the whole
                                      picture moved down and clipped at the ground line); when a later play adds time it rises from
                                      the height it had before that play, eased (ease out) over RISE (0.3 s), with no second way in.
     EXITS "How they leave" (out: seconds from opts.rally.endC; flag k starts STAGGER_OUT (0.05 s) x k later and takes out - 0.1 s, so
     the last is gone at endC + out; after(pick) is the picked exit's out + 0.2):
       shrivel Shrivel                out 0.5: the cloth's strips slide toward the pole (up to 80 percent of their distance) and up
                                      (up to 22 cell px), then the whole flag shrinks into its foot.
       furl    Furl and sink          out 0.6: the strips slide onto the pole and stagger 4 cell px, so the cloth is wrapped round it,
                                      then the whole flag sinks straight down into the ground.
       run     Run off (def)          out 0.45: the flag hops 7 px and pulls itself out of the ground (undoing any sink), leans 12
                                      degrees away from the lane and runs off its own screen edge, bobbing.
     The ripple: strip i (of 8) is shifted up and down by 7 cell px x (its middle's distance from the cloth's root / the cloth's
     length) x sin(2 pi 2.3 c - 0.8 i + the flag's own phase); stronger while running, falling or on a beat; gone by the end of a
     curl or wrap.
     SOUNDS "The sound" (soundPick(id), soundPicked a getter, Rally's sound only at load):
       none    Rally's sound only (def)   adds nothing.
       snap    Cloth snap        two snaps of heavy cloth 0.12 s apart: each a band of white noise (highpass 250 or 300 Hz, lowpass
                                 2.4 or 3.2 kHz, bandpass 1.1 or 1.4 kHz) gone by 0.1 s, over a thump of brown noise below 500 or
                                 550 Hz; all gone by 0.24 s.
       horn    Horn call         two notes rising, G4 (392 Hz) then D5 (587.3 Hz) from 0.19 s, each a pair of sawtooths 2.5 Hz apart
                                 that scoop up into the note over 0.03 s, under a lowpass opening 1.4 to 2.2 kHz (2.6 kHz on the
                                 second), with a 40 to 50 ms attack; gone by 0.55 s.
       shout     A shout         a crowd "hey": white noise through three vowel bands (600 to 680 Hz, 1800 to 2100 Hz and 2600 Hz,
                                 bandpass Q 3 to 4) and two low sawtooth voices (190 and 240 Hz) through the first two bands, with
                                 a quick swell (45 ms) and fall, a second, smaller voice group 25 ms later a little lower; gone by
                                 0.38 s.
     Every voice is a layer of data (VOICES[id]: buf 'white' or 'brown', or osc with hz (and hzFrom, a scoop), at, hp (110 Hz or more),
     f [type, freq, Q, freq it ramps to, over seconds] (Q at most 0.8, a bandpass at most 6), env [seconds, value, 'lin' | 'exp']).
     Played once, as the first flag plants: at p0 + the entry's plant. Never looped, nothing when the flags leave, nothing at a later
     play. peak(id) is the summed envelopes' highest value (every millisecond over 1 s); no version passes 1.3 times Cloth snap's
     (null for an unknown id, 0 for none).

   CALLS (TWC.rallyTakes):
     ENTRIES, CHEERS, SIZES, PLACES, LAYERS, CLOCKS, EXITS, SOUNDS   the lists above
     LISTS                 frozen { entry, cheer, size, place, layer, clock, exit } to the seven look lists (layer is LAYERS)
     get(list, id)         above
     draw(ctx, th, phone, c, opts)   the six flags at c (cycle seconds after the tap) over the match screen, inside one save and
                           restore (restored in a finally), clipped to the field box; nothing when c < 0, plays is empty, c < p0 or
                           c >= endC + out. The flags are drawn farthest first (by foot y), then the dust. Pure: everything is a
                           function of its arguments (no state between frames, TWC.hash for every phase, never the system random);
                           a missing theme draws in the toy palette.
     shake(c, opts)        always { x: 0, y: 0 } (Rally shakes nothing).
     sound(phone, c0, c1, opts)   plays the picked version when p0 + the entry's plant lies in [c0, c1), from phone 'you' only (the
                           stage may call it on both phones; the other stays silent so nothing doubles). Made live with WebAudio on
                           TWC.slotsSfx.context() into TWC.slotsSfx.bus('sfx'), no audio files, all scheduled on the audio clock;
                           silent when the sfx script is missing or off, there is no context, it is not running, or TWC.capture is
                           true; never throws. Not stretched at half speed.
     after(pick)           the picked exit's out + 0.2 (pick an object with exit, or an exit id).
     soundPick(id)         picks a version (false for an unknown id, the pick unchanged); soundPicked reads it.
     peak(id)              above.
     picture(ctx, th, side)  the one picture in cell coordinates (side 0 or 'you', 1 or 'foe' or 'them').
     cell(ctx, th, side, box)  above.
     FOOT                  frozen { x: 128, y: 248 }.
     GUIDE                 frozen { cell, foot: { x, y }, still, end } (A PACK'S OWN PICTURE above).
     spots(opts)           above.
   This file keeps per audio context its noise buffers, and one pick, the sound version. The only global it adds is TWC.rallyTakes. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
  const W = 360;
  const EPS = 1e-9;

  /* ------------------------------------------------------------------ the lists */
  function en(o, def) { return Object.freeze(def ? Object.assign({}, o, { def: true }) : o); }
  const ENTRIES = Object.freeze([
    en({ id: 'rush', name: 'Rush in', about: 'Each flag runs in from its own edge of the screen, leaning forward, and plants itself with a puff of dust and one wobble.', in: 0.4, plant: 0.28 }, true),
    en({ id: 'spring', name: 'Spring up', about: 'Each flag shoots up out of the ground on its spot, a little too tall, and settles.', in: 0.3, plant: 0.16 }),
    en({ id: 'drop', name: 'Drop and plant', about: 'Each flag falls from above, sticks in the ground and quivers.', in: 0.45, plant: 0.24 }),
  ]);
  const CHEERS = Object.freeze([
    en({ id: 'rock', name: 'All together', about: 'All six flags rock side to side together, once a second.' }),
    en({ id: 'beat', name: 'Come on, let\'s go', about: 'All six flags lunge toward the enemy\'s gate and back in beats, twice a second, with a little hop on each beat.' }, true),
    en({ id: 'wave', name: 'One after another', about: 'A wave runs along each edge, starting at the castle, each flag rocking as it passes, once every 0.9 seconds.' }),
  ]);
  const SIZES = Object.freeze([
    en({ id: 'small', name: 'Small', about: 'Flags three quarters of the usual size.', scale: 0.75 }),
    en({ id: 'medium', name: 'Medium', about: 'The usual size, the pole about twice as tall as a soldier.', scale: 1 }, true),
    en({ id: 'tall', name: 'Tall', about: 'Flags 30 percent taller than the usual size.', scale: 1.3 }),
  ]);
  const PLACES = Object.freeze([
    en({ id: 'wide', name: 'Spread wide', about: 'Three flags on each edge, spread evenly from the castle to the edge of the neutral strip.' }, true),
    en({ id: 'middle', name: 'Middle of your zone', about: 'Three flags on each edge, closer together in the middle of your zone.' }),
    en({ id: 'gate', name: 'By the castle', about: 'Three flags on each edge, close together beside the castle.' }),
  ]);
  const LAYERS = Object.freeze([
    en({ id: 'under', name: 'Push flag on top', about: 'The Rally flags are drawn under the push flags and the other signs on the board, so a push flag covers any Rally flag it meets.' }, true),
    en({ id: 'over', name: 'Rally flags on top', about: 'The Rally flags are drawn over everything on the board, so they cover a push flag where they meet.' }),
  ]);
  const CLOCKS = Object.freeze([
    en({ id: 'stay', name: 'Stay up', about: 'The flags stay at full height for as long as Rally runs.' }, true),
    en({ id: 'sink', name: 'Sink as the time runs out', about: 'The flags sink into the ground as Rally runs down, and rise again when a second Rally adds time.' }),
  ]);
  const EXITS = Object.freeze([
    en({ id: 'shrivel', name: 'Shrivel', about: 'The cloth curls up to the pole and the whole flag shrinks into the ground.', out: 0.5 }),
    en({ id: 'furl', name: 'Furl and sink', about: 'The cloth wraps round the pole, then the pole sinks straight down.', out: 0.6 }),
    en({ id: 'run', name: 'Run off', about: 'Each flag pulls itself out of the ground and runs back off its own edge of the screen.', out: 0.45 }, true),
  ]);
  const SOUNDS = Object.freeze([
    en({ id: 'none', name: 'Rally\'s sound only', about: 'The flags add no sound, so only Rally\'s own sound plays.' }, true),
    en({ id: 'snap', name: 'Cloth snap', about: 'Two quick snaps of heavy cloth as the first flag plants.' }),
    en({ id: 'horn', name: 'Horn call', about: 'A short rising call of two notes on a horn as the first flag plants.' }),
    en({ id: 'shout', name: 'A shout', about: 'A short crowd shout of "hey" as the first flag plants.' }),
  ]);
  const LISTS = Object.freeze({ entry: ENTRIES, cheer: CHEERS, size: SIZES, place: PLACES, layer: LAYERS, clock: CLOCKS, exit: EXITS });
  function listOf(list) {
    if (Array.isArray(list)) return list;
    if (list === 'sound') return SOUNDS;
    if (typeof list === 'string' && Object.prototype.hasOwnProperty.call(LISTS, list)) return LISTS[list];
    return null;
  }
  function get(list, id) {
    const L = listOf(list);
    if (!L || !L.length) return null;
    return L.find((e) => e && e.id === id) || L.find((e) => e && e.def) || L[0];
  }

  /* ------------------------------------------------------------------ the numbers */
  const CELL = 256;
  const FOOT = Object.freeze({ x: 128, y: 248 });
  const PX = 0.22;                                    // canvas px per cell px at scale 1 (the pole's 200 cell px -> 44 px)
  const BOX = Object.freeze({ x0: 113, x1: 239, y0: 23, y1: 251 });   // the picture, ink included, in cell px
  const CLOTH_CLIP = 137, CLOTH_END = 240, NSTRIP = 8;               // the still part is x < 137; the strips share 137 to 240
  const STRIP_W = (CLOTH_END - CLOTH_CLIP) / NSTRIP;
  // what a pack's flag must respect (Contract F1): left of still is drawn still, from still to end the cloth ripples, nothing right of
  // end or below foot.y is ever seen
  const GUIDE = Object.freeze({ cell: CELL, foot: Object.freeze({ x: FOOT.x, y: FOOT.y }), still: CLOTH_CLIP, end: CLOTH_END });
  const SEP_CELL = 80;                                // the least spacing of two flags of a gutter along the lane, in cell px
  const GUT_X = 0.3;                                  // the pole's place across a gutter, from the screen's edge
  const FLOOR_GAP = 10, TOP_GAP = 4;                  // px: caster 0's castle-end foot above the dock; caster 1's box under the HUD
  const SPACING = Object.freeze({ wide: [0, 0.5, 1], middle: [0.25, 0.5, 0.75], gate: [0, 0.2, 0.4] });   // each place: q along the span, k 0 to 2
  const STAGGER_IN = 0.06, STAGGER_OUT = 0.05;        // s between the flags of a gutter (k 0 first)
  const CHEER_IN = 0.15, CHEER_OUT = 0.12;            // s the cheer takes to join and to stop
  const RISE = 0.3;                                   // s the sink takes to rise after a later play
  const SINK_LOW = 0.35;                              // the sink's height when Rally's time is out
  const DUST_LIFE = 0.35;
  const RIP = { a: 7, rate: 2.3, step: 0.8 };         // the ripple: cell px at the free end, cycles a second, phase per strip
  const ALL_AFTER = 0.2;                              // after(pick) = out + this

  /* ------------------------------------------------------------------ small helpers (engine first, local fallback) */
  function isFn(v) { return typeof v === 'function'; }
  function fin(v) { return typeof v === 'number' && Number.isFinite(v); }
  function num(v, d) { return fin(v) ? v : d; }
  function obj(v) { return v && typeof v === 'object' ? v : {}; }
  function c01(v) { v = num(v, 0); return v < 0 ? 0 : v > 1 ? 1 : v; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(n) {
    if (isFn(TWC.hash)) { const h = TWC.hash(n); if (fin(h)) return h; }
    const s = Math.sin(num(n, 0) * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function seg(t, a, b) {
    if (isFn(TWC.seg)) { const v = TWC.seg(t, a, b); if (fin(v)) return v; }
    if (b <= a) return t >= b ? 1 : 0;
    return c01((t - a) / (b - a));
  }
  const EASE0 = {
    inQuad: (t) => { t = c01(t); return t * t; },
    outQuad: (t) => { t = c01(t); return 1 - (1 - t) * (1 - t); },
    outCubic: (t) => { t = 1 - c01(t); return 1 - t * t * t; },
    inOutQuad: (t) => { t = c01(t); return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); },
  };
  function ease(name, t) {
    const E = TWC.ease && isFn(TWC.ease[name]) ? TWC.ease : EASE0;
    try { return num(E[name](t), EASE0[name](t)); } catch (e) { return EASE0[name](t); }
  }
  function sideKey(side) { return side === 1 || side === 'foe' || side === 'them' ? 'foe' : 'you'; }

  /* ------------------------------------------------------------------ colours */
  const TOY = { ink: '#2b2238', white: '#ffffff', gold: '#ffc83a', you: '#2fa3dc', foe: '#f2685a', youLight: '#a6e1ff', foeLight: '#ffbdb3' };
  const WOOD = { body: '#a8744a', light: '#d6a274' };
  const DUST = '#efe4c8';
  const MARK = '#d8345f';
  // { ink, white, gold, cloth, clothLight, wood, woodLight } for side's flag in th (the toy palette where th has no colours)
  function pal(th, side) {
    const key = sideKey(side);
    const ok = !!(th && th.c && typeof th.c === 'object');
    const c = ok ? th.c : TWC.themes && TWC.themes.toy && TWC.themes.toy.c ? TWC.themes.toy.c : {};
    const pick = (k) => (typeof c[k] === 'string' && c[k] ? c[k] : TOY[k]);
    const out = { ink: pick('ink'), white: pick('white'), gold: pick('gold'), cloth: pick(key), clothLight: pick(key + 'Light'), wood: WOOD.body, woodLight: WOOD.light };
    if (ok && isFn(TWC.col)) {
      // the push flag's own source: TWC.col(th, 'you' | 'foe')
      try { const s = TWC.col(th, key); if (typeof s === 'string' && s) out.cloth = s; } catch (e) { /* the fallback stands */ }
      try { const s = TWC.col(th, 'gold'); if (typeof s === 'string' && s) out.gold = s; } catch (e) { /* the fallback stands */ }
    }
    return out;
  }
  // opts.wear (THE WORN LOOK'S COLOURS): P with its cloth and light stripe taken from the wear theme's own 'you' colours, a fresh
  // object; P itself when w is not a theme with colours (so a draw without it paints exactly as before). The cloth is w.c.you, which
  // is what TWC.col(w, 'you') returns whenever w.c has its own 'you'; TWC.col is not called here, because it makes w the engine's
  // current look (wobble, boil and wash for whatever the view draws next) and gives w.c.text for a theme with no 'you'
  function wearPal(P, w) {
    if (!w || typeof w !== 'object' || !w.c || typeof w.c !== 'object') return P;
    const out = Object.assign({}, P), own = (k) => Object.prototype.hasOwnProperty.call(w.c, k) && typeof w.c[k] === 'string' && w.c[k] !== '';
    if (own('you')) out.cloth = w.c.you;
    if (own('youLight')) out.clothLight = w.c.youLight;
    return out;
  }
  function fontOf(th) { return th && typeof th.fontHead === 'string' && th.fontHead ? th.fontHead : 'system-ui, sans-serif'; }

  /* ------------------------------------------------------------------ the one picture */
  function poly(ctx, pts) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { if (i === 0) ctx.moveTo(pts[i], pts[i + 1]); else ctx.lineTo(pts[i], pts[i + 1]); } ctx.closePath(); }
  function seg2(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
  // the flag in cell coordinates, from palette P; draws the same calls every time for one palette
  function pictureP(ctx, P) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // the pole and its stake
    poly(ctx, [122, 48, 134, 48, 134, 232, 128, 248, 122, 232]);
    ctx.fillStyle = P.wood; ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 5; ctx.stroke();
    seg2(ctx, 125.5, 56, 125.5, 226); ctx.strokeStyle = P.woodLight; ctx.lineWidth = 3; ctx.stroke();
    // the cloth: a plain swallow tail flying right from the top of the pole
    poly(ctx, [134, 52, 236, 56, 208, 86, 236, 116, 134, 120]);
    ctx.fillStyle = P.cloth; ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 5; ctx.stroke();
    seg2(ctx, 142, 63, 220, 65); ctx.strokeStyle = P.clothLight; ctx.lineWidth = 4; ctx.stroke();
    // two ties round the pole
    seg2(ctx, 119, 55, 137, 61); ctx.strokeStyle = P.ink; ctx.lineWidth = 4; ctx.stroke();
    seg2(ctx, 119, 111, 137, 117); ctx.stroke();
    // the knob
    ctx.beginPath(); ctx.arc(128, 38, 12, 0, TAU);
    ctx.fillStyle = P.gold; ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(124, 34, 3.5, 0, TAU); ctx.fillStyle = P.white; ctx.fill();
  }
  function picture(ctx, th, side) {
    if (!ctx) return;
    ctx.save();
    try { pictureP(ctx, pal(th, side)); } finally { ctx.restore(); }
  }
  function cell(ctx, th, side, box) {
    if (!ctx) return;
    const b = obj(box);
    let x = 0, y = 0, w = CELL, h = CELL;
    if (fin(b.x) && fin(b.y) && fin(b.w) && fin(b.h)) { x = b.x; y = b.y; w = b.w; h = b.h; }
    else if (fin(b.x0) && fin(b.y0) && fin(b.x1) && fin(b.y1)) { x = Math.min(b.x0, b.x1); y = Math.min(b.y0, b.y1); w = Math.abs(b.x1 - b.x0); h = Math.abs(b.y1 - b.y0); }
    const s = Math.min(w, h) / CELL;
    if (!(s > 0)) return;
    const ox = x + (w - CELL * s) / 2, oy = y + (h - CELL * s) / 2, P = pal(th, side);
    ctx.save();
    try {
      ctx.globalAlpha = 1;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.rect(ox + 0.5, oy + 0.5, CELL * s - 1, CELL * s - 1);
      ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([]);
      ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s); pictureP(ctx, P); ctx.restore();
      // the foot mark: a cross and the word
      const fx = ox + FOOT.x * s, fy = oy + FOOT.y * s, r = 6;
      ctx.lineCap = 'round'; ctx.strokeStyle = MARK; ctx.lineWidth = 1.5;
      seg2(ctx, fx - r, fy, fx + r, fy); ctx.stroke();
      seg2(ctx, fx, fy - r, fx, fy + r); ctx.stroke();
      ctx.font = '700 ' + Math.max(9, Math.round(12 * Math.min(1, s * 1.5))) + 'px ' + fontOf(th);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = MARK;
      ctx.fillText('foot', fx - r - 4, fy);
    } finally { ctx.restore(); }
  }

  /* ------------------------------------------------------------------ geometry */
  const HOUSE = { x0: 60, x1: 300, hud: 36, dockY: 500, Y0: 440, PXL: 3.38 };
  function geom(view) {
    const G = { x0: HOUSE.x0, x1: HOUSE.x1, hud: HOUSE.hud, dockY: HOUSE.dockY, yOfL: null, laneOfL: null };
    const SV = TWC.slotsView && typeof TWC.slotsView === 'object' ? TWC.slotsView : null;
    try {
      const L = SV ? SV.layout : null;
      if (L && typeof L === 'object') {
        if (L.hud && fin(L.hud.h)) G.hud = L.hud.h;
        if (L.dock && fin(L.dock.y)) G.dockY = L.dock.y;
        if (isFn(L.yOf)) G.yOfL = L.yOf;
        if (isFn(L.laneOf)) G.laneOfL = L.laneOf;
      }
    } catch (e) { /* the house numbers stand */ }
    const b = view && typeof view === 'object' && view.board && typeof view.board === 'object' ? view.board : null;
    if (b && fin(b.x0) && fin(b.x1) && b.x1 > b.x0) { G.x0 = b.x0; G.x1 = b.x1; }
    G.yOf = (u) => {
      u = num(u, 50);
      if (G.yOfL) { try { const y = G.yOfL(u); if (fin(y)) return y; } catch (e) { /* fall through */ } }
      return HOUSE.Y0 - u * HOUSE.PXL;
    };
    G.laneOf = (y) => {
      y = num(y, G.yOf(50));
      if (G.laneOfL) { try { const u = G.laneOfL(y); if (fin(u)) return u; } catch (e) { /* fall through */ } }
      return (HOUSE.Y0 - y) / HOUSE.PXL;
    };
    G.poleX = { left: G.x0 * GUT_X, right: G.x1 + (W - G.x1) * (1 - GUT_X) };
    return G;
  }
  function casterOf(phone, opts) {
    if (opts && (opts.caster === 0 || opts.caster === 1)) return opts.caster;
    return phone === 'them' ? 1 : 0;
  }
  function picksOf(opts) {
    const p = obj(opts.pick);
    const id = (k) => (typeof p[k] === 'string' ? p[k] : undefined);
    return { entry: get(ENTRIES, id('entry')), cheer: get(CHEERS, id('cheer')), size: get(SIZES, id('size')), place: get(PLACES, id('place')), clock: get(CLOCKS, id('clock')), exit: get(EXITS, id('exit')) };
  }
  // a flag's box on the canvas with its foot at (x, y), cell px k canvas px, mirrored (mir -1) or not
  function boxAt(x, y, k, mir) {
    const a = x + (BOX.x0 - FOOT.x) * k * mir, b = x + (BOX.x1 - FOOT.x) * k * mir;
    return { x0: Math.min(a, b), y0: y + (BOX.y0 - FOOT.y) * k, x1: Math.max(a, b), y1: y + (BOX.y1 - FOOT.y) * k };
  }
  // the three feet of one gutter: from the castle end yF to the neutral end yN, flag 0 nearest the castle (q along the span by place);
  // two neighbours never nearer than SEP (the step widens, middle staying centred and gate staying at the castle), no foot leaves
  // the span, and when three do not fit SEP apart they spread evenly over the whole span
  function footsOf(id, yF, yN, SEP) {
    const q = SPACING[id] || SPACING.wide, span = yN - yF, len = Math.abs(span), sg = span < 0 ? -1 : 1;
    let f;
    if (len < 2 * SEP - EPS) f = [yF, yF + span * 0.5, yN];
    else {
      const step = Math.max(len * (q[1] - q[0]), SEP), at = (i) => (id === 'middle' ? yF + span * 0.5 + sg * step * (i - 1) : yF + sg * step * i);
      f = [at(0), at(1), at(2)];
    }
    const lo = Math.min(yF, yN), hi = Math.max(yF, yN);
    return f.map((y) => clamp(y, lo, hi));
  }
  // where the six flags stand, from nothing but the board, the size and the caster (never the line, never a push flag): { G, cs, k
  // (canvas px per cell px), H (box above the foot), Hb (box below it), SEP, feet { left: [3], right: [3] }, list [6] }
  function placeOf(phone, opts, pk) {
    const G = geom(opts.view), cs = casterOf(phone, opts), k = PX * num(pk.size.scale, 1);
    const match = obj(opts.match), zones = obj(match.R).zones;
    const lane = num(opts.lane, 100) > 0 ? num(opts.lane, 100) : 100;
    const Z = Array.isArray(zones) && fin(zones[cs]) ? zones[cs] : (cs === 0 ? 0.43 : 0.57) * lane;   // the caster's zone edge, in lanes
    const H = (FOOT.y - BOX.y0) * k, Hb = (BOX.y1 - FOOT.y) * k, SEP = SEP_CELL * k;
    const yF = cs === 0 ? G.dockY - FLOOR_GAP : G.hud + TOP_GAP + H;       // the castle end
    const yN = cs === 0 ? G.yOf(Z) + H : G.yOf(Z) - Hb;                    // the neutral end: the box on the zone's edge
    const feet = footsOf(pk.place.id, yF, yN, SEP), feetOf = {}, list = [];
    for (const gt of ['left', 'right']) {
      const mir = gt === 'left' ? 1 : -1, x = G.poleX[gt];
      feetOf[gt] = feet.slice();
      for (let i = 0; i < 3; i++) list.push({ gutter: gt, k: i, x, y: feet[i], mir, inward: mir, lane: G.laneOf(feet[i]), box: boxAt(x, feet[i], k, mir) });
    }
    return { G, cs, k, H, Hb, SEP, feet: feetOf, list };
  }
  function spots(opts) {
    opts = obj(opts);
    const pk = picksOf(opts), PL = placeOf(undefined, opts, pk);
    return PL.list.map((s) => ({ gutter: s.gutter, k: s.k, lane: s.lane, x: s.x, y: s.y, box: Object.assign({}, s.box) }));
  }

  /* ------------------------------------------------------------------ Rally's clock */
  // { plays, p0, endC (or null), left, full, ratio, F1 } from opts.rally, or null when no play is known
  function timeOf(opts) {
    const R = obj(opts.rally), match = obj(opts.match);
    const plays = (Array.isArray(R.plays) ? R.plays : []).filter(fin).map((x) => Math.max(0, x)).sort((a, b) => a - b);
    if (!plays.length) return null;
    const full = Math.max(0, num(R.full, 0));
    let left = fin(R.left) ? Math.max(0, R.left) : fin(R.until) && fin(match.t) ? Math.max(0, R.until - match.t) : R.on === true ? full : 0;
    let endC = fin(R.endC) ? R.endC : null;
    if (endC === null && R.on === false && left <= EPS && full > 0) endC = plays[plays.length - 1] + full;
    let F1 = NaN;
    try { F1 = num(match.R && match.R.cards && match.R.cards.rally ? match.R.cards.rally.time : NaN, NaN); } catch (e) { F1 = NaN; }
    if (!(F1 > 0)) F1 = plays.length === 1 && full > 0 ? full : full > 0 ? (full + (plays[plays.length - 1] - plays[0])) / 2 : 6;
    if (!(F1 > 0)) F1 = 6;
    return { plays, p0: plays[0], endC, left, full, ratio: full > EPS ? c01(left / full) : R.on === true ? 1 : 0, F1 };
  }
  // the clock's ratio just before play j (j >= 1), by the rules' adding (a later Rally adds its time, up to twice its length)
  function ratioBefore(T, j) {
    let full = T.F1, at = T.plays[0];
    for (let i = 1; i <= j; i++) {
      const left = Math.max(0, full - (T.plays[i] - at));
      if (i === j) return full > EPS ? c01(left / full) : 0;
      full = Math.min(left + T.F1, 2 * T.F1); at = T.plays[i];
    }
    return 1;
  }
  // the share of a flag's height out of the ground at c (1 unless the clock is "Sink")
  function heightAt(c, T, pk) {
    if (pk.clock.id !== 'sink') return 1;
    let r = T.ratio;
    for (let j = T.plays.length - 1; j >= 1; j--) {
      const pj = T.plays[j];
      if (pj > c + EPS) continue;
      if (c - pj < RISE) { const rb = ratioBefore(T, j); if (r > rb) r = rb + (r - rb) * ease('outCubic', seg(c, pj, pj + RISE)); }
      break;
    }
    return SINK_LOW + (1 - SINK_LOW) * c01(r);
  }

  /* ------------------------------------------------------------------ one flag's pose at c */
  // { x, y (the foot), ground (the ground line's y), dy, sink (px moved down, clipped at the ground), rot, s (times the size), rip
  // (the ripple's strength), curl: { x, y } (how far the strips slide), dust (seconds since the plant, or null), phase }
  function poseOf(c, sp, T, pk, PL) {
    const E = pk.entry, X = pk.exit, kk = sp.k, k = PL.k, G = PL.G, cs = PL.cs;
    const start = T.p0 + STAGGER_IN * kk, u = Math.max(0, c - start), inEnd = start + E.in;
    const H = PL.H, edgeX = sp.inward > 0 ? -(BOX.x1 - FOOT.x) * k - 4 : W + (BOX.x1 - FOOT.x) * k + 4;
    const p = { x: sp.x, y: sp.y, ground: sp.y + 0.5, dy: 0, sink: (1 - heightAt(c, T, pk)) * H, rot: 0, s: 1, rip: 1, curl: { x: 0, y: 0, alt: 0 }, dust: null, phase: hash(kk * 3.7 + (sp.inward > 0 ? 0 : 11.3)) * TAU };
    // the way in
    if (u < E.in) {
      if (E.id === 'rush') {
        const RUN = E.plant, q = seg(u, 0, RUN);
        p.x = lerp(edgeX, sp.x, ease('outQuad', q));
        p.rot = sp.inward * 13 * DEG * (1 - q);
        p.dy = -3 * Math.abs(Math.sin(PI * q * 4)) * (1 - q);
        p.rot += -sp.inward * 7 * DEG * Math.sin(PI * seg(u, RUN, E.in));
        p.rip = 1 + 0.8 * (1 - q);
      } else if (E.id === 'spring') {
        const r = ease('outCubic', seg(u, 0, E.plant));
        p.sink += (1 - r) * (H + 2);
        p.s = 1 + 0.12 * Math.sin(PI * seg(u, 0.08, E.in));
      } else {
        const FALL = E.plant, q = seg(u, 0, FALL), drop = (sp.y - G.hud) + H + 6;
        p.dy = -drop * (1 - q * q);
        p.rot = sp.inward * 3 * DEG * (1 - q);
        if (u >= FALL) {
          const v = u - FALL;
          p.sink += 3 * (1 - seg(u, 0.35, E.in));
          p.rot += sp.inward * 7 * DEG * Math.exp(-v * 14) * Math.sin(TAU * 13 * v);
        } else p.rip = 1.8;
      }
    }
    if (E.id === 'rush' && u >= E.plant) p.dust = u - E.plant;
    // the way out (and the cheer's weight)
    let ue = -1, D = Math.max(0.05, X.out - 2 * STAGGER_OUT);
    if (T.endC !== null) ue = c - (T.endC + STAGGER_OUT * kk);
    const wc = seg(c, inEnd, inEnd + CHEER_IN) * (ue >= 0 ? 1 - seg(ue, 0, CHEER_OUT) : 1);
    // the cheer
    if (wc > 0) {
      const tc = c - T.p0;
      if (pk.cheer.id === 'rock') {
        p.rot += 8 * DEG * Math.sin(TAU * tc) * wc;
      } else if (pk.cheer.id === 'beat') {
        const b = (tc * 2) - Math.floor(tc * 2);
        const e = b < 0.12 ? ease('outQuad', b / 0.12) : 1 - ease('inOutQuad', seg(b, 0.12, 0.7));
        p.rot += sp.inward * 9 * DEG * e * wc;
        p.dy += (-4 * Math.sin(PI * seg(b, 0, 0.3)) + (cs === 0 ? -1 : 1) * 2.5 * e) * wc;
        p.rip *= 1 + 0.6 * e * wc;
      } else {
        const ph = tc - 0.9 * Math.floor(tc / 0.9), q = seg(ph, 0.2 * kk, 0.2 * kk + 0.45);
        if (q > 0 && q < 1) {
          p.rot += sp.inward * 10 * DEG * Math.sin(TAU * q) * (1 - 0.4 * q) * wc;
          p.dy += -3 * Math.sin(PI * q) * wc;
          p.rip *= 1 + 0.6 * Math.sin(PI * q) * wc;
        }
      }
    }
    if (ue >= 0) {
      const v = Math.min(ue, D);
      if (X.id === 'shrivel') {
        const q1 = ease('outQuad', seg(v, 0, 0.6 * D)), q2 = ease('inQuad', seg(v, 0.3 * D, D));
        p.curl = { x: 0.8 * q1, y: 22 * q1, alt: 0 };
        p.rip *= 1 - q1;
        p.s *= Math.max(0.001, 1 - q2);
      } else if (X.id === 'furl') {
        const q1 = ease('inOutQuad', seg(v, 0, 0.5 * D)), q2 = ease('inQuad', seg(v, 0.45 * D, D));
        p.curl = { x: 0.95 * q1, y: 0, alt: 4 * q1 };
        p.rip *= 1 - q1;
        p.sink += q2 * (H + PL.Hb + 2);
      } else {
        const pull = seg(v, 0, 0.25 * D), rq = ease('inQuad', seg(v, 0.2 * D, D));
        p.dy += -7 * Math.sin(PI * pull);
        p.sink *= 1 - ease('outQuad', pull);
        p.rot += -sp.inward * 12 * DEG * seg(v, 0, 0.3 * D);
        p.x = lerp(p.x, edgeX, rq);
        p.dy += -3 * Math.abs(Math.sin(TAU * 2 * rq));
        p.rip *= 1.8;
      }
    }
    return p;
  }

  /* ------------------------------------------------------------------ drawing a flag from the one picture */
  // strip i's shift in cell px at c: the ripple (up and down, growing toward the free end) and the way out's curl or wrap
  function stripShift(i, c, p) {
    const xm = CLOTH_CLIP + (i + 0.5) * STRIP_W, w = (xm - CLOTH_CLIP) / (CLOTH_END - CLOTH_CLIP);
    const rip = RIP.a * p.rip * w * Math.sin(TAU * RIP.rate * c - RIP.step * i + p.phase);
    const d = xm - CLOTH_CLIP + 3;
    return { x: -d * p.curl.x, y: rip - p.curl.y * w + (i % 2 ? 1 : -1) * p.curl.alt };
  }
  // opts.picture (Contract F1): { image, x, y, w, h }, a pack's own flag, the source rectangle in the image's own pixels; null when absent
  // or not valid (image any non-null object, x and y finite, w and h finite and above 0); read once per draw
  function pictureOf(opts) {
    const q = opts.picture;
    if (!q || typeof q !== 'object') return null;
    if (!q.image || typeof q.image !== 'object' || !fin(q.x) || !fin(q.y) || !fin(q.w) || !fin(q.h) || !(q.w > 0) || !(q.h > 0)) return null;
    return q;
  }
  function drawFlag(ctx, P, PL, sp, p, c, pic) {
    const sc = PL.k * p.s;
    // the one picture: the code picture, or the pack's rectangle drawn onto the same 256 cell
    const paint = pic ? () => ctx.drawImage(pic.image, pic.x, pic.y, pic.w, pic.h, 0, 0, CELL, CELL) : () => pictureP(ctx, P);
    ctx.save();
    try {
      // the ground line: nothing of the flag below its foot's y
      ctx.beginPath(); ctx.rect(-W, -W, 3 * W, p.ground + W); ctx.clip();
      ctx.translate(p.x, p.y + p.dy + p.sink);
      if (p.rot) ctx.rotate(p.rot);
      ctx.scale(sp.mir * sc, sc);
      ctx.translate(-FOOT.x, -FOOT.y);
      // the still part: the pole, the knob, the ties and the cloth's root
      ctx.save();
      ctx.beginPath(); ctx.rect(-CELL, -CELL, CLOTH_CLIP + CELL, 3 * CELL); ctx.clip();
      paint();
      ctx.restore();
      // the cloth, strip by strip, each a clip of the same picture shifted a little
      for (let i = 0; i < NSTRIP; i++) {
        const d = stripShift(i, c, p);
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.beginPath(); ctx.rect(CLOTH_CLIP + i * STRIP_W, -CELL, STRIP_W + 0.6, 3 * CELL); ctx.clip();
        paint();
        ctx.restore();
      }
    } finally { ctx.restore(); }
  }
  // the dust puff of "Rush in" at the foot, age seconds after the plant (an effect of the game, not the flag)
  function drawDust(ctx, P, sp, age, k) {
    if (!(age >= 0 && age < DUST_LIFE)) return;
    const e = ease('outQuad', age / DUST_LIFE), a = 0.75 * (1 - e), s = k / PX;
    for (let j = 0; j < 5; j++) {
      const side = j < 2 ? -1 : j > 2 ? 1 : 0, h = hash(j * 5.3 + sp.k * 1.7 + (sp.inward > 0 ? 0 : 7.1));
      const x = sp.x + (side * (4 + 14 * e) + (h - 0.5) * 4) * s, y = sp.y - (1.5 + 5 * e * h) * s, r = (2 + 3.2 * e + h) * s;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.75, 0, 0, TAU);
      ctx.globalAlpha = c01(a); ctx.fillStyle = DUST; ctx.fill();
      ctx.globalAlpha = c01(a * 0.5); ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function draw(ctx, th, phone, c, opts) {
    if (!ctx || !(typeof c === 'number' && Number.isFinite(c) && c >= 0)) return;
    opts = obj(opts);
    const T = timeOf(opts);
    if (!T || c < T.p0 - EPS) return;
    const pk = picksOf(opts);
    if (T.endC !== null && c >= T.endC + pk.exit.out - EPS) return;
    const PL = placeOf(phone, opts, pk), G = PL.G, pic = pictureOf(opts), P = pic ? pal(th, PL.cs) : wearPal(pal(th, PL.cs), opts.wear);
    const poses = PL.list.map((sp, i) => ({ sp, i, p: poseOf(c, sp, T, pk, PL) }));
    poses.sort((a, b) => a.sp.y - b.sp.y || a.i - b.i);
    ctx.save();
    try {
      // the field box: nothing over the HUD or the dock
      ctx.beginPath(); ctx.rect(0, G.hud, W, G.dockY - G.hud); ctx.clip();
      ctx.globalAlpha = 1;
      for (const f of poses) drawFlag(ctx, P, PL, f.sp, f.p, c, pic);
      for (const f of poses) if (f.p.dust !== null) drawDust(ctx, P, f.sp, f.p.dust, PL.k);
    } finally {
      ctx.restore();
    }
  }
  function shake() { return { x: 0, y: 0 }; }
  function after(pick) {
    const id = typeof pick === 'string' ? pick : obj(pick).exit;
    return Math.round((get(EXITS, id).out + ALL_AFTER) * 1000) / 1000;
  }

  /* ------------------------------------------------------------------ the sound */
  const FLOOR = 0.0001;
  const PICK = { id: (SOUNDS.find((s) => s.def) || SOUNDS[0]).id };
  function soundPick(id) {
    if (typeof id !== 'string' || !SOUNDS.some((s) => s.id === id)) return false;
    PICK.id = id;
    return true;
  }
  const F_ = 'lowpass', B_ = 'bandpass';
  // Cloth snap: two snaps of heavy cloth 0.12 s apart, each a noise band over a brown thump
  const L_SNAP1 = { buf: 'white', hp: 250, f: [[F_, 2400, 0.7], [B_, 1100, 0.6]], env: [[0.003, 0.5, 'lin'], [0.03, 0.15, 'exp'], [0.09, FLOOR, 'exp']] };
  const L_THUD1 = { buf: 'brown', hp: 110, f: [[F_, 500, 0.6]], env: [[0.004, 0.3, 'lin'], [0.1, FLOOR, 'exp']] };
  const L_SNAP2 = { buf: 'white', at: 0.12, hp: 300, f: [[F_, 3200, 0.7], [B_, 1400, 0.6]], env: [[0.002, 0.58, 'lin'], [0.025, 0.17, 'exp'], [0.1, FLOOR, 'exp']] };
  const L_THUD2 = { buf: 'brown', at: 0.12, hp: 110, f: [[F_, 550, 0.6]], env: [[0.004, 0.32, 'lin'], [0.12, FLOOR, 'exp']] };
  // Horn call: G4 then D5, each a pair of sawtooths 2.5 Hz apart, scooping up, under an opening lowpass, a soft attack
  const L_H1A = { osc: 'sawtooth', hz: 392, hzFrom: 370, glide: 0.03, hp: 150, f: [[F_, 1400, 0.7, 2200, 0.08]], env: [[0.04, 0.2, 'lin'], [0.17, 0.16, 'lin'], [0.22, FLOOR, 'exp']] };
  const L_H1B = { osc: 'sawtooth', hz: 394.5, hzFrom: 372, glide: 0.03, hp: 150, f: [[F_, 1400, 0.7, 2200, 0.08]], env: [[0.04, 0.16, 'lin'], [0.17, 0.13, 'lin'], [0.22, FLOOR, 'exp']] };
  const L_H2A = { osc: 'sawtooth', at: 0.19, hz: 587.3, hzFrom: 556, glide: 0.03, hp: 150, f: [[F_, 1600, 0.7, 2600, 0.1]], env: [[0.05, 0.22, 'lin'], [0.26, 0.17, 'lin'], [0.36, FLOOR, 'exp']] };
  const L_H2B = { osc: 'sawtooth', at: 0.19, hz: 589.8, hzFrom: 558, glide: 0.03, hp: 150, f: [[F_, 1600, 0.7, 2600, 0.1]], env: [[0.05, 0.18, 'lin'], [0.26, 0.14, 'lin'], [0.36, FLOOR, 'exp']] };
  // A shout: a crowd "hey", noise through three vowel bands and two low voices, a quick swell and fall, a smaller group 25 ms later
  function heyGroup(at, k, g) {
    const env = (v) => [[0.045, v * g, 'lin'], [0.14, v * g * 0.6, 'exp'], [0.32, FLOOR, 'exp']];
    return [
      { buf: 'white', at, hp: 200, f: [[B_, 600 * k, 3, 680 * k, 0.25], [F_, 3000, 0.7]], env: env(0.3) },
      { buf: 'white', at, hp: 600, f: [[B_, 1800 * k, 3.5, 2100 * k, 0.25]], env: env(0.24) },
      { buf: 'white', at, hp: 1500, f: [[B_, 2600 * k, 4]], env: env(0.12) },
      { osc: 'sawtooth', at, hz: 190 * k, hzFrom: 176 * k, glide: 0.06, hp: 150, f: [[B_, 640 * k, 2, 700 * k, 0.25], [F_, 2500, 0.7]], env: env(0.06) },
      { osc: 'sawtooth', at, hz: 240 * k, hzFrom: 224 * k, glide: 0.06, hp: 150, f: [[B_, 1900 * k, 2, 2100 * k, 0.25], [F_, 3500, 0.7]], env: env(0.05) },
    ];
  }
  function frz(list) { return Object.freeze(list.map((L) => Object.freeze(L))); }
  const VOICES = Object.freeze({
    none: frz([]),
    snap: frz([L_SNAP1, L_THUD1, L_SNAP2, L_THUD2]),
    horn: frz([L_H1A, L_H1B, L_H2A, L_H2B]),
    shout: frz(heyGroup(0, 1, 1).concat(heyGroup(0.025, 0.94, 0.35))),
  });
  // a layer's envelope value at t seconds after its own start (after at); 0 outside it
  function envAt(L, t) {
    const env = L.env;
    if (!(t >= 0) || !env || !env.length || t >= env[env.length - 1][0]) return 0;
    let t0 = 0, v0 = FLOOR;
    for (const p of env) {
      const t1 = Math.max(0.001, p[0]), v1 = Math.max(FLOOR, p[1]);
      if (t <= t1) {
        const k = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
        return p[2] === 'lin' ? v0 + (v1 - v0) * k : v0 * Math.pow(v1 / v0, k);
      }
      t0 = t1; v0 = v1;
    }
    return 0;
  }
  function peak(id) {
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(VOICES, id)) return null;
    const list = VOICES[id];
    let mx = 0;
    for (let i = 0; i < 1000; i++) {
      const t = i / 1000;
      let s = 0;
      for (const L of list) s += envAt(L, t - num(L.at, 0));
      if (s > mx) mx = s;
    }
    return Math.round(mx * 10000) / 10000;
  }

  const AUD = { ctx: null, buf: null, more: null };
  function audio() {
    const X = TWC.slotsSfx;
    if (!X || TWC.capture === true || !X.on || !isFn(X.context) || !isFn(X.bus)) return null;
    const c = X.context();
    if (!c || c.state !== 'running') return null;
    const bus = X.bus('sfx');
    if (!bus) return null;
    if (AUD.ctx !== c) { AUD.ctx = c; AUD.buf = noiseBuffer(c); AUD.more = {}; }
    return AUD.buf ? { c, bus, buf: AUD.buf } : null;
  }
  function rateOf(c) { const r = num(c.sampleRate, 44100); return r > 0 ? r : 44100; }
  function rngOf(seed) {
    if (isFn(TWC.rng)) return TWC.rng(seed);
    let i = 0;
    return () => hash(seed + (i++) * 0.731);
  }
  function noiseBuffer(c) {
    try {
      const rate = rateOf(c), n = Math.floor(rate * 2);
      const b = c.createBuffer(1, n, rate), d = b.getChannelData(0), r = rngOf(0x5a4c13);
      for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
      return b;
    } catch (e) { return null; }
  }
  // brown: 2 s of white noise through a leaky integrator (flat to 150 Hz, falling above), no DC, RMS 0.5: the thump's body
  function makeBrown(d, rate, r) {
    const n = d.length, p = Math.exp(-TAU * 150 / rate);
    let y = 0, s = 0, s2 = 0;
    for (let i = 0; i < n; i++) { y = p * y + (1 - p) * (r() * 2 - 1); d[i] = y; s += y; }
    const mean = s / n;
    for (let i = 0; i < n; i++) { d[i] -= mean; s2 += d[i] * d[i]; }
    const k = s2 > 0 ? 0.5 / Math.sqrt(s2 / n) : 0;
    for (let i = 0; i < n; i++) d[i] *= k;
  }
  function bufOf(A, name) {
    if (name === 'white') return { b: A.buf, len: 2 };
    if (name !== 'brown' || !AUD.more) return null;
    if (!('brown' in AUD.more)) {
      try {
        const c = A.c, rate = rateOf(c), n = Math.floor(rate * 2);
        const b = c.createBuffer(1, n, rate);
        makeBrown(b.getChannelData(0), rate, rngOf(0x5a4c23));
        AUD.more.brown = { b, len: 2 };
      } catch (e) { AUD.more.brown = null; }
    }
    return AUD.more.brown;
  }
  function hz(A, f) { const top = rateOf(A.c) * 0.45; f = num(f, 440); return f < 20 ? 20 : f > top ? top : f; }
  function done(src, nodes) { src.onended = () => { for (const n of nodes) { try { if (n) n.disconnect(); } catch (e) { /* gone */ } } }; }
  // one voice: source -> highpass -> filters -> envelope gain -> the sfx bus
  function voice(A, now, L) {
    const c = A.c, t0 = now + Math.max(0, num(L.at, 0)), env = L.env, last = env[env.length - 1][0];
    if (!(last > 0.01)) return;
    let src, B = null;
    if (L.osc) {
      src = c.createOscillator();
      src.type = L.osc;
      if (fin(L.hzFrom)) {
        src.frequency.setValueAtTime(hz(A, L.hzFrom), t0);
        src.frequency.linearRampToValueAtTime(hz(A, L.hz), t0 + Math.max(0.005, num(L.glide, 0.03)));
      } else src.frequency.setValueAtTime(hz(A, L.hz), t0);
    } else {
      B = bufOf(A, L.buf);
      if (!B || !B.b) return;
      src = c.createBufferSource();
      src.buffer = B.b;
    }
    const hp = c.createBiquadFilter(), nodes = [src, hp];
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(hz(A, Math.max(110, num(L.hp, 130))), t0);
    hp.Q.setValueAtTime(0.7, t0);
    src.connect(hp);
    let tail = hp;
    for (const f of L.f || []) {
      const n = c.createBiquadFilter();
      n.type = f[0];
      n.frequency.setValueAtTime(hz(A, f[1]), t0);
      n.Q.setValueAtTime(Math.max(0.0001, Math.min(f[0] === B_ ? 6 : 0.8, num(f[2], 0.7))), t0);
      if (num(f[3], 0) > 0) n.frequency.linearRampToValueAtTime(hz(A, f[3]), t0 + Math.max(0.01, Math.min(last, num(f[4], last))));
      tail.connect(n); tail = n; nodes.push(n);
    }
    const gn = c.createGain();
    gn.gain.setValueAtTime(FLOOR, t0);
    for (const p of env) {
      const v = Math.max(FLOOR, p[1]), t = t0 + Math.max(0.001, p[0]);
      if (p[2] === 'lin') gn.gain.linearRampToValueAtTime(v, t); else gn.gain.exponentialRampToValueAtTime(v, t);
    }
    tail.connect(gn); gn.connect(A.bus); nodes.push(gn);
    if (L.osc) src.start(t0);
    else src.start(t0, hash(t0 * 7.3 + num(L.hp, 0) * 0.01) * Math.max(0, B.len - last - num(L.at, 0) - 0.1));
    src.stop(t0 + last + 0.03);
    done(src, nodes);
  }
  function sound(phone, c0, c1, opts) {
    try {
      if (phone !== 'you') return;
      if (!(typeof c0 === 'number' && typeof c1 === 'number' && c1 > c0)) return;
      const list = VOICES[PICK.id];
      if (!list || !list.length) return;
      opts = obj(opts);
      const T = timeOf(opts);
      if (!T) return;
      const at = T.p0 + picksOf(opts).entry.plant;
      if (!(at >= c0 && at < c1)) return;
      const A = audio();
      if (!A) return;
      const now = num(A.c.currentTime, 0);
      for (const L of list) { try { voice(A, now, L); } catch (e) { /* one voice never stops another */ } }
    } catch (e) { /* a sound never stops a phone */ }
  }

  TWC.rallyTakes = {
    ENTRIES, CHEERS, SIZES, PLACES, LAYERS, CLOCKS, EXITS, SOUNDS, LISTS,
    get, draw, shake, sound, after, soundPick, peak, picture, cell, FOOT, GUIDE, spots,
    get soundPicked() { return PICK.id; },
  };
})(globalThis);
