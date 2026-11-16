// Line Tower Wars runtime, tug mode: the nudges (plan .plans/ltw-how-to-play.md step 2). Three small paper cards drawn on
// the tug battle screen that tell a new player what to do, each gone for good once the player has done that thing once
// on this device: "build" (tap a spot to build a turret, with two bobbing arrows over my spots), "win" (a narrow card of
// four short lines under the clock chip with an ink arrow up to the enemy gate: their gate's HP, break it to win, and the
// gate with more HP wins at time up; shown at the start of every Solo or Gauntlet match until the first win) and "hold"
// (what the "+N aggressive" chip means, shown for a few seconds the first time it lights). A card holds up to four
// centred lines of text. Solo and Gauntlet only: never online, never in a replay. Classic script sharing the one global scope: index.html loads it after tug/tug-pixi.js, tug/tug-sfx.js and
// tug/tug-feel.js and before tug/tug-mode.js. Private names start with tugNudge / TUG_NUDGE.
//
// The contract (tug-pixi.js and tug-mode.js call every one of these behind a typeof guard, so the game runs unchanged
// without this file):
//   TUG_NUDGE                 the tuning list below (one on / off switch per nudge, the key, the card and its places)
//   tugNudgeReset()           a new match: forgets this match's timers (the win card's start, the hold card's start, the
//                             fades); the saved done flags stay. tugStartMatch and tugEndMatch call it
//   tugNudgeAttach(layer)     layer = tug-pixi's HUD container (L.hud): adds this file's one container to it, last
//   tugNudgeDetach()          drops every node reference without touching the nodes (tug-pixi destroys the layer next);
//                             the match's timers and fades survive, so a scene rebuild mid-match carries on where it was
//   tugNudgeFrame(snap)       once per drawn frame with the view snapshot: decides what shows, fades, draws
//   tugNudgeResult(kind)      the end card shows ("win" | "lose" | "draw"): a win is the "win" nudge's done mark
// Every public function returns quietly when tugState is null; nothing is drawn while no layer is attached;
// tugNudgeFrame's body is in a try/catch that logs once, so a nudge bug never stops the match drawing.
//
// Clock: state.animationClock, so the timings and the fades freeze under the pause card. The one exception is the end
// of the match (tugState.over, or the gate-fall hold), where that clock has stopped: a card still fading then fades on
// real time so it does not hang half drawn behind the end card. No randomness anywhere.
// It never writes `state`, `tugState` or the match: it reads tugState (net, replay, over, ending, match, hud) and the
// view snapshot's slotStates. The only thing it saves is its own localStorage key (the three done flags). Nothing runs
// at load time but declarations.

// -------------------------------------------------------------------------------------------------
// The tuning list (seconds, frame px; Claude's first picks, Baz tunes by hand)
// -------------------------------------------------------------------------------------------------

const TUG_NUDGE = {
  on: { build: true, win: true, hold: true }, // one switch per nudge
  storageKey: "ltw-tug-nudges", // behind ATW_STORAGE_PREFIX; JSON { build, win, hold } of done flags
  // the card: a paper round rect with an ink outline holding one to four centred lines of ink text; text is scaled down
  // to fit maxWidth (a card may carry its own maxWidth in its own list below, which wins over this one); fadeSeconds = how
  // long a card takes to fade in or out; pointer = the half width and the height of the hold card's little ink triangle
  card: { padX: 10, padY: 7, radius: 8, outline: 2, textSize: 15, lineGap: 2, maxWidth: 260, fadeSeconds: 0.25, pointer: 7 },
  // the build card is centred on cx with its bottom edge on bottom; the two ink down-arrows sit at arrowXs with their tips
  // at arrowTip and bob up and down by bob px every bobPeriod seconds
  build: { cx: 210, bottom: 452, arrowXs: [150, 270], arrowTip: 470, arrowW: 12, arrowH: 9, bob: 3, bobPeriod: 0.9 },
  // the win card: its left edge on left and its top edge on top (frame px, under the clock chip), its own maxWidth so the
  // text shrinks before the card can reach the enemy's left turret, shown for the first seconds of the match. The ink
  // arrow runs from the card's top edge, fromRight px in from its right end, to the frame point (toX, toY) by the left end
  // of the enemy wall: width = the shaft's thickness, head = the filled triangle's length (and about its width)
  win: { left: 12, top: 60, maxWidth: 116, seconds: 8, arrow: { fromRight: 10, toX: 146, toY: 36, width: 3, head: 8 } },
  hold: { right: 410, bottom: 464, pointerX: 370, seconds: 7 } // its right edge on right, its bottom on bottom
};

// -------------------------------------------------------------------------------------------------
// Bookkeeping (never on state or tugState)
// -------------------------------------------------------------------------------------------------

const TUG_NUDGE_KEYS = ["build", "win", "hold"];
const TUG_NUDGE_LINES_MAX = 4; // text nodes per card; a card never shows more lines than this

const tugNudge = {
  // nodes (tugNudgeAttach; dropped by tugNudgeDetach)
  root: null, // the one container on the HUD layer
  arrows: null, // the build card's two arrows: { box: Container (bobs), g: Graphics }
  cards: null, // by key: { box, bg, lines (the text nodes), key (the shown strings joined, null until first shown), w, h, drawnW, drawnH }
  // what the match has shown (survives a detach / attach; tugNudgeReset forgets it)
  winT0: null, // animation clock at the first frame after the reset
  holdT0: null, // animation clock when the hold chip first lit this match
  lastClock: null, // the last frame's animation clock and real time, for the fade step
  lastReal: null,
  alpha: { build: 0, win: 0, hold: 0 }, // each card's alpha now
  // the saved done flags, read lazily once ({ build, win, hold }; null until read)
  done: null,
  errorLogged: false
};

// -------------------------------------------------------------------------------------------------
// Small helpers
// -------------------------------------------------------------------------------------------------

function tugNudgeNow() {
  return typeof performance !== "undefined" && performance && typeof performance.now === "function"
    ? performance.now() / 1000
    : Date.now() / 1000;
}

function tugNudgeNum(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function tugNudgeColour(key, fallback) {
  try {
    if (typeof packColourNumber === "function") {
      const c = packColourNumber(key);
      if (Number.isFinite(c)) {
        return c;
      }
    }
  } catch (error) {
    // a pack without that colour: the fallback
  }
  return fallback;
}

function tugNudgeCss(key, fallback) {
  try {
    if (typeof packColourCss === "function") {
      const c = packColourCss(key);
      if (typeof c === "string" && c) {
        return c;
      }
    }
  } catch (error) {
    // a pack without that colour: the fallback
  }
  return fallback;
}

function tugNudgeAttached() {
  return !!tugNudge.root && !tugNudge.root.destroyed && !!tugNudge.cards;
}

function tugNudgeSwitch(key) {
  return !!(TUG_NUDGE.on && TUG_NUDGE.on[key]);
}

// -------------------------------------------------------------------------------------------------
// The saved done flags (the pattern of 08-gauntlet.js: a prefixed key, try / catch around storage and JSON)
// -------------------------------------------------------------------------------------------------

function tugNudgeStorageKey() {
  return (typeof ATW_STORAGE_PREFIX === "string" ? ATW_STORAGE_PREFIX : "") + String(TUG_NUDGE.storageKey);
}

// The flags, read once; a missing, broken or blocked store reads as nothing done.
function tugNudgeDone() {
  if (tugNudge.done) {
    return tugNudge.done;
  }
  const done = { build: false, win: false, hold: false };
  try {
    const raw = localStorage.getItem(tugNudgeStorageKey());
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      for (const key of TUG_NUDGE_KEYS) {
        done[key] = parsed[key] === true;
      }
    }
  } catch (error) {
    // nothing saved yet, or no storage: nothing is done
  }
  tugNudge.done = done;
  return done;
}

// Marks one nudge done and writes the whole object; a storage failure only means it shows again next time.
function tugNudgeMarkDone(key) {
  const done = tugNudgeDone();
  if (done[key]) {
    return;
  }
  done[key] = true;
  try {
    localStorage.setItem(tugNudgeStorageKey(), JSON.stringify(done));
  } catch (error) {
    // not saved
  }
}

// -------------------------------------------------------------------------------------------------
// The contract: reset, attach, detach
// -------------------------------------------------------------------------------------------------

function tugNudgeHideAll() {
  const cards = tugNudge.cards;
  if (cards) {
    for (const key of TUG_NUDGE_KEYS) {
      const c = cards[key];
      if (c && c.box && !c.box.destroyed) {
        c.box.visible = false;
      }
    }
  }
  if (tugNudge.arrows && tugNudge.arrows.box && !tugNudge.arrows.box.destroyed) {
    tugNudge.arrows.box.visible = false;
  }
}

function tugNudgeReset() {
  if (!tugState) {
    return;
  }
  tugNudge.winT0 = null;
  tugNudge.holdT0 = null;
  tugNudge.lastClock = null;
  tugNudge.lastReal = null;
  tugNudge.alpha.build = 0;
  tugNudge.alpha.win = 0;
  tugNudge.alpha.hold = 0;
  tugNudgeHideAll();
}

// One text line of a card: the HUD's head font, ink, no pointer events, empty until the card first shows.
function tugNudgeMakeText() {
  const node = tugPxNoEvents(jonText("", { font: "head", size: tugNudgeNum(TUG_NUDGE.card.textSize, 15), fill: tugNudgeCss("ink", "#141414") }));
  node.visible = false;
  return node;
}

// One container (events off), last on `layer`: the two bobbing arrows, then the build, win and hold cards. The cards are
// built once here (their text empty, their Graphics empty); tugNudgeDraw fills the text and draws the box when a card
// shows or changes size.
function tugNudgeAttach(layer) {
  if (!layer || layer.destroyed || typeof PIXI === "undefined") {
    return;
  }
  if (tugNudgeAttached() && tugNudge.root.parent === layer) {
    return;
  }
  tugNudgeDetach(); // stale references (a layer that is gone) are only dropped
  try {
    const root = new PIXI.Container();
    root.eventMode = "none";

    // the arrows: one Graphics holding both, tips at build.arrowTip; the container bobs
    const B = TUG_NUDGE.build;
    const ink = tugNudgeColour("ink", 0x141414);
    const arrowW = tugNudgeNum(B.arrowW, 12);
    const arrowH = tugNudgeNum(B.arrowH, 9);
    const tip = tugNudgeNum(B.arrowTip, 470);
    const xs = Array.isArray(B.arrowXs) ? B.arrowXs : [];
    const arrowBox = new PIXI.Container();
    arrowBox.eventMode = "none";
    arrowBox.visible = false;
    const arrowG = new PIXI.Graphics();
    arrowG.eventMode = "none";
    for (const x of xs) {
      const ax = tugNudgeNum(x, 0);
      arrowG.poly([ax - arrowW / 2, tip - arrowH, ax + arrowW / 2, tip - arrowH, ax, tip]).fill({ color: ink });
      arrowG.rect(ax - arrowW / 6, tip - arrowH - arrowH, arrowW / 3, arrowH).fill({ color: ink });
    }
    arrowBox.addChild(arrowG);
    root.addChild(arrowBox);

    const cards = {};
    for (const key of TUG_NUDGE_KEYS) {
      const box = new PIXI.Container();
      box.eventMode = "none";
      box.visible = false;
      const bg = new PIXI.Graphics();
      bg.eventMode = "none";
      const lines = [];
      for (let i = 0; i < TUG_NUDGE_LINES_MAX; i += 1) {
        lines.push(tugNudgeMakeText());
      }
      box.addChild(bg, ...lines);
      root.addChild(box);
      cards[key] = { box, bg, lines, key: null, w: 0, h: 0, drawnW: -1, drawnH: -1 };
    }

    layer.addChild(root);
    tugNudge.root = root;
    tugNudge.arrows = { box: arrowBox, g: arrowG };
    tugNudge.cards = cards;
  } catch (error) {
    tugNudgeDetach();
    if (!tugNudge.errorLogged) {
      tugNudge.errorLogged = true;
      console.error("[tug-nudge] attach failed", error);
    }
  }
}

// Drops every node reference; the nodes themselves belong to tug-pixi's layer, destroyed right after. The match's timers
// and fades stay, so a later attach (a scene rebuild) carries on.
function tugNudgeDetach() {
  tugNudge.root = null;
  tugNudge.arrows = null;
  tugNudge.cards = null;
}

// -------------------------------------------------------------------------------------------------
// What shows
// -------------------------------------------------------------------------------------------------

// Solo or Gauntlet (not online), not a replay, the match live and not over.
function tugNudgeEligible() {
  const t = tugState;
  return !!t && !t.net && !t.replay && !!t.match && t.match.phase === "live" && t.over !== true;
}

// The fade step in seconds, 0..0.1: the animation clock's delta (frozen under the pause card), or real time once the
// match is over or in its gate-fall hold, where the animation clock has stopped.
function tugNudgeStepSeconds(clock) {
  const real = tugNudgeNow();
  const clockDt = tugNudge.lastClock === null ? 0 : clock - tugNudge.lastClock;
  const realDt = tugNudge.lastReal === null ? 0 : real - tugNudge.lastReal;
  tugNudge.lastClock = clock;
  tugNudge.lastReal = real;
  const useReal = tugState.over === true || !!tugState.ending;
  const dt = useReal ? realDt : clockDt;
  return dt < 0 ? 0 : (dt > 0.1 ? 0.1 : dt);
}

// Decides each card's target (shown or not) from the snapshot and the clock, keeps the timers, marks the done flags, and
// moves each card's alpha toward its target. Nothing here needs a layer.
function tugNudgeTick(snap, clock) {
  const done = tugNudgeDone();
  const eligible = tugNudgeEligible();
  const dt = tugNudgeStepSeconds(clock);

  // did I build a turret: any of my slots is building or a tower
  const states = snap.player && Array.isArray(snap.player.slotStates) ? snap.player.slotStates : [];
  let built = false;
  for (let i = 0; i < states.length; i += 1) {
    if (states[i] === "building" || states[i] === "tower") {
      built = true;
    }
  }
  const holdValue = tugState.hud ? tugNudgeNum(tugState.hud.hold, 0) : 0;

  // the win card's clock starts at the first frame after the reset; a clock that went backwards re-bases the timers
  if (tugNudge.winT0 === null || clock < tugNudge.winT0) {
    tugNudge.winT0 = clock;
  }
  if (tugNudge.holdT0 !== null && clock < tugNudge.holdT0) {
    tugNudge.holdT0 = clock;
  }
  if (eligible && tugNudgeSwitch("hold") && !done.hold && tugNudge.holdT0 === null && holdValue > 0) {
    tugNudge.holdT0 = clock;
  }

  // the build deed is recorded whether or not its card is switched on
  if (eligible && !done.build && built) {
    tugNudgeMarkDone("build");
  }

  // the hold card: shown for hold.seconds from the start, then done
  let holdWant = false;
  if (eligible && tugNudgeSwitch("hold") && !done.hold && tugNudge.holdT0 !== null) {
    if (clock - tugNudge.holdT0 >= tugNudgeNum(TUG_NUDGE.hold.seconds, 7)) {
      tugNudgeMarkDone("hold");
    } else {
      holdWant = true;
    }
  }
  const winWant = eligible && tugNudgeSwitch("win") && !done.win
    && clock - tugNudge.winT0 < tugNudgeNum(TUG_NUDGE.win.seconds, 8);
  // the build card steps aside while the hold card shows and returns after it if still not done
  const buildWant = eligible && tugNudgeSwitch("build") && !done.build && !built && !holdWant;

  const fade = tugNudgeNum(TUG_NUDGE.card.fadeSeconds, 0.25);
  const wants = { build: buildWant, win: winWant, hold: holdWant };
  for (const key of TUG_NUDGE_KEYS) {
    const target = wants[key] ? 1 : 0;
    let a = tugNudge.alpha[key];
    if (fade > 0) {
      const step = dt / fade;
      a = a < target ? Math.min(target, a + step) : Math.max(target, a - step);
    } else {
      a = target;
    }
    tugNudge.alpha[key] = a;
  }
}

// -------------------------------------------------------------------------------------------------
// Drawing
// -------------------------------------------------------------------------------------------------

// The lines of each card (one to four strings, empty ones dropped) from the match's own numbers; a missing number leaves
// its line out (the win card's first line then reads "Their gate" without the HP).
function tugNudgeLines(key) {
  const tug = tugState && tugState.match ? tugState.match.tug : null;
  let lines;
  if (key === "build") {
    const cost = tug && tug.turret ? Number(tug.turret.cost) : NaN;
    lines = ["Tap a spot to build a turret", Number.isFinite(cost) ? cost + " gold" : ""];
  } else if (key === "win") {
    const hp = tug && tug.gate ? Number(tug.gate.hp) : NaN;
    lines = [Number.isFinite(hp) ? "Their gate: " + hp + " HP" : "Their gate", "Break it to win", "Time up: the gate", "with more HP wins"];
  } else {
    const cap = tug && tug.gold && tug.gold.hold ? Number(tug.gold.hold.cap) : NaN;
    lines = ["Aggressive: units past the middle", Number.isFinite(cap) ? "add gold, up to +" + cap : ""];
  }
  return lines.filter((line) => line !== "");
}

// The widest a card's box may be: its own maxWidth in its own tuning list when that is a number, else the shared one.
function tugNudgeCardMaxWidth(key) {
  const shared = tugNudgeNum(TUG_NUDGE.card.maxWidth, 260);
  const own = TUG_NUDGE[key] ? TUG_NUDGE[key].maxWidth : undefined;
  return typeof own === "number" ? tugNudgeNum(own, shared) : shared;
}

// Sets a card's text when it changed and fits it: all the lines scaled down together so the widest fits maxWidth, stacked
// with lineGap, the box sized round them; text nodes past the last line are hidden. Returns true when the size changed
// (the box needs a redraw).
function tugNudgeLayoutCard(card, lines, maxWidth) {
  const C = TUG_NUDGE.card;
  const padX = tugNudgeNum(C.padX, 10);
  const padY = tugNudgeNum(C.padY, 7);
  const gap = tugNudgeNum(C.lineGap, 2);
  const list = lines.slice(0, card.lines.length);
  const joined = list.join("\n");
  if (joined !== card.key) {
    card.key = joined;
    const heights = [];
    let widest = 0;
    for (let i = 0; i < card.lines.length; i += 1) {
      const node = card.lines[i];
      node.scale.set(1);
      if (i < list.length) {
        node.text = list[i];
        node.visible = true;
        widest = Math.max(widest, node.width);
        heights.push(node.height);
      } else {
        node.visible = false;
      }
    }
    const avail = Math.max(1, maxWidth - 2 * padX);
    const s = widest > avail ? avail / widest : 1;
    let total = 0;
    for (let i = 0; i < list.length; i += 1) {
      total += i === 0 ? heights[i] * s : gap + heights[i] * s;
    }
    card.w = widest * s + 2 * padX;
    card.h = total + 2 * padY;
    let y = -card.h / 2 + padY;
    for (let i = 0; i < list.length; i += 1) {
      const hLine = heights[i] * s;
      card.lines[i].scale.set(s);
      card.lines[i].position.set(0, y + hLine / 2);
      y += hLine + gap;
    }
  }
  const changed = Math.abs(card.w - card.drawnW) > 0.5 || Math.abs(card.h - card.drawnH) > 0.5;
  return changed;
}

// The win card's arrow, in the card's own space (origin at its centre): an ink shaft from the card's top edge, fromRight px
// in from its right end, to the base of a filled ink triangle whose tip is the enemy gate point (toX, toY). The frame
// point is converted to local coordinates from the card's place (left and top plus half its size), so the arrow is
// redrawn whenever the card's size changes. The shaft stops at the head's base so its round cap does not poke through
// the tip.
function tugNudgeDrawWinArrow(g, w, h, ink) {
  const W = TUG_NUDGE.win;
  const A = W.arrow || {};
  const tx = tugNudgeNum(A.toX, 146) - (tugNudgeNum(W.left, 12) + w / 2);
  const ty = tugNudgeNum(A.toY, 36) - (tugNudgeNum(W.top, 60) + h / 2);
  const sx = w / 2 - tugNudgeNum(A.fromRight, 10);
  const sy = -h / 2;
  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (!(len > 0.001)) {
    return; // the card's edge is already on the target: nothing to point along
  }
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(Math.max(tugNudgeNum(A.head, 8), 0), len);
  const bx = tx - ux * head; // the middle of the head's base
  const by = ty - uy * head;
  const half = head / 2; // the base is perpendicular to the shaft and about as wide as the head is long
  g.moveTo(sx, sy).lineTo(bx, by).stroke({ width: tugNudgeNum(A.width, 3), color: ink, cap: "round" });
  g.poly([bx - uy * half, by + ux * half, bx + uy * half, by - ux * half, tx, ty]).fill({ color: ink });
}

// The card's box, centred on its container's origin: paper fill, ink outline; the hold card adds its ink pointer under
// it at hold.pointerX (in the container's own space, since the container moves with the card's width) and the win card
// its arrow to the enemy gate.
function tugNudgeDrawBox(key, card) {
  const C = TUG_NUDGE.card;
  const paper = tugNudgeColour("paper", 0xf0e0c8);
  const ink = tugNudgeColour("ink", 0x141414);
  const w = card.w;
  const h = card.h;
  const g = card.bg;
  g.clear();
  g.roundRect(-w / 2, -h / 2, w, h, tugNudgeNum(C.radius, 8)).fill({ color: paper })
    .stroke({ width: tugNudgeNum(C.outline, 2), color: ink });
  if (key === "hold") {
    const H = TUG_NUDGE.hold;
    const half = tugNudgeNum(C.pointer, 7);
    const px = tugNudgeNum(H.pointerX, 370) - (tugNudgeNum(H.right, 410) - w / 2);
    g.poly([px - half, h / 2, px + half, h / 2, px, h / 2 + half]).fill({ color: ink });
  } else if (key === "win") {
    tugNudgeDrawWinArrow(g, w, h, ink);
  }
  card.drawnW = w;
  card.drawnH = h;
}

// Where a card's container sits for its current size.
function tugNudgePlaceCard(key, card) {
  if (key === "build") {
    const B = TUG_NUDGE.build;
    card.box.position.set(tugNudgeNum(B.cx, 210), tugNudgeNum(B.bottom, 452) - card.h / 2);
  } else if (key === "win") {
    const W = TUG_NUDGE.win;
    card.box.position.set(tugNudgeNum(W.left, 12) + card.w / 2, tugNudgeNum(W.top, 60) + card.h / 2);
  } else {
    const H = TUG_NUDGE.hold;
    card.box.position.set(tugNudgeNum(H.right, 410) - card.w / 2, tugNudgeNum(H.bottom, 464) - card.h / 2);
  }
}

// Shows each card at its alpha (hidden at 0): text and box refreshed only when the string or the size changed, the
// arrows riding the build card's alpha and bobbing as a container.
function tugNudgeDraw(clock) {
  const cards = tugNudge.cards;
  for (const key of TUG_NUDGE_KEYS) {
    const card = cards[key];
    if (!card || !card.box || card.box.destroyed) {
      continue;
    }
    const a = tugNudge.alpha[key];
    if (!(a > 0.001)) {
      if (card.box.visible) {
        card.box.visible = false;
      }
      if (key === "build" && tugNudge.arrows && tugNudge.arrows.box.visible) {
        tugNudge.arrows.box.visible = false;
      }
      continue;
    }
    if (tugNudgeLayoutCard(card, tugNudgeLines(key), tugNudgeCardMaxWidth(key))) {
      tugNudgeDrawBox(key, card);
    }
    tugNudgePlaceCard(key, card);
    card.box.alpha = a > 1 ? 1 : a;
    if (!card.box.visible) {
      card.box.visible = true;
    }
    if (key === "build" && tugNudge.arrows && !tugNudge.arrows.box.destroyed) {
      const B = TUG_NUDGE.build;
      const period = tugNudgeNum(B.bobPeriod, 0.9);
      const arrows = tugNudge.arrows.box;
      arrows.position.y = period > 0 ? tugNudgeNum(B.bob, 3) * Math.sin((2 * Math.PI * clock) / period) : 0;
      arrows.alpha = card.box.alpha;
      if (!arrows.visible) {
        arrows.visible = true;
      }
    }
  }
}

// -------------------------------------------------------------------------------------------------
// The contract: per frame, and the end card
// -------------------------------------------------------------------------------------------------

// Once per drawn frame (updatePixiTug, after the feel layer's frame): the timers, the done flags and the fades advance
// whether or not a layer is attached; the cards are drawn when one is.
function tugNudgeFrame(snap) {
  if (!tugState || !snap) {
    return;
  }
  try {
    const clock = tugNudgeNum(state.animationClock, 0);
    tugNudgeTick(snap, clock);
    if (!tugNudgeAttached()) {
      return;
    }
    tugNudgeDraw(clock);
  } catch (error) {
    if (!tugNudge.errorLogged) {
      tugNudge.errorLogged = true;
      console.error("[tug-nudge] frame", error);
    }
  }
}

// The end card is showing: a win is the "win" nudge's done mark (kept for a replay's sake: a replay's win is not mine).
function tugNudgeResult(kind) {
  if (!tugState || tugState.replay) {
    return;
  }
  if (kind === "win") {
    try {
      tugNudgeMarkDone("win");
    } catch (error) {
      if (!tugNudge.errorLogged) {
        tugNudge.errorLogged = true;
        console.error("[tug-nudge] result", error);
      }
    }
  }
}
