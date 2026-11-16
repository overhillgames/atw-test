// Line Tower Wars runtime, tug mode: the feel layer (plan .plans/ltw-battle-feel-pass.md step 2). Everything that
// makes the tug battle screen answer back and is not a sound recipe: the tuning list TUG_FEEL, event detection from
// the view snapshot and from the match after a step, the gold coins flying to the gold chip, the screen shake, the
// press and refusal poses of the dock elements, the wiggle on my empty turret spots, and the gate-fall moment with
// its blast (a flash, two ink rings, ink blots and flying splinters, on a win, a loss or a draw alike; plan
// .plans/ltw-feel-tuning-menus.md step 2). Classic script sharing the one global scope: index.html loads it after
// tug/tug-pixi.js and tug/tug-sfx.js and before tug/tug-mode.js. Private names start with tugFeel / TUG_FEEL.
//
// The contract (tug-pixi.js and tug-mode.js call every one of these behind a typeof guard, so the game runs unchanged
// without this file):
//   TUG_FEEL                  the tuning list below (Baz's "shake smaller, coin faster" is a one-line edit there)
//   tugFeelReset()            forget everything (a new match); tugStartMatch and tugEndMatch call it
//   tugFeelAttach(layer)      layer = tug-pixi's HUD container (L.hud): adds this file's one container to it, last
//   tugFeelDetach()           drops every node reference without touching the nodes (tug-pixi destroys the layer next);
//                             what the match remembers survives, coins, blasts and splinters in flight are dropped
//   tugFeelStep(match)        after one ProtoSim.step: this step's gold (hits, drip, hold); reads only
//   tugFeelFrame(snap)        once per drawn frame with the view snapshot: detects events, advances and draws
//   tugFeelTap(key, ok)       a tap's outcome; key "mob:<id>" | "tab:<slot>" | "slot:<slot>" | "frame:<i>" | "back" | null
//   tugFeelPose(key)          { sx, sy, dx, rot } for that key now (also "mark:<slot>"); one reused object, read at once
//   tugFeelShakeOffset()      { x, y } in frame px for the stage (0, 0 when still)
//   tugFeelGoldScale()        the gold chip's bump multiplier (1 when still)
//   tugFeelHoldScale()        the hold chip's bump multiplier (1 when still)
//   tugFeelEnd(info)          the gate-fall moment: info = { kind: "win" | "lose" | "draw", fallen: view sides }
//   tugFeelResult(kind, quiet) the end card shows: the win / lose / draw sting unless quiet
// Every public function returns quietly (neutral values) when tugState is null; nothing is drawn while no layer is
// attached; tugFeelFrame's body is in a try/catch that logs once, so a feel bug never stops the match drawing.
//
// Two clocks. This file's own drawings and timings (coins, gate flashes, the gate blast and its splinters, poses,
// bumps, the shake, the wiggle) run on real time, performance.now() / 1000, because state.animationClock stops at
// match end and under the solo pause card. The field puffs (dust, shards, sparks, the star) go through 18b's juiceFrameFx, which runs on the animation
// clock like the rest of the field.
// Randomness: this file's own mulberry32 (tugFeelRand), reseeded by tugFeelReset. Never the global random
// generator (the harness seeds it and counts the calls).
// It never writes `state`, `tugState` or the match: it reads tugState (mySide, mirrorY, replay, over, match.phase,
// slotPx) and the match's hits and stats. Sounds go through tugSfx (tug-sfx.js), vibration through
// triggerPlacementHaptic (05-layout.js), both behind typeof guards. Nothing runs at load time but declarations.

// -------------------------------------------------------------------------------------------------
// The tuning list (seconds, frame px, radians; Claude's first picks, Baz tunes by hand)
// -------------------------------------------------------------------------------------------------

const TUG_FEEL = {
  // screen shake: amp px at the start, decaying to 0 over seconds; scale 0 switches every shake off; hz = how fast it
  // swings back and forth; gateHit.gap = at most one gate-hit shake this often
  shake: {
    scale: 1,
    hz: 16,
    gateHit: { amp: 3, seconds: 0.18, gap: 0.5 },
    turretDown: { amp: 6, seconds: 0.3 },
    gateFall: { amp: 16, seconds: 0.7 }
  },
  press: { seconds: 0.22, squash: 0.9, overshoot: 1.06 }, // a good tap: scale 1 -> squash -> overshoot -> 1
  nope: { seconds: 0.28, px: 5, hz: 9 }, // a refused tap: a sideways shake of px at hz, dying out over seconds
  // gold coins flying to the gold chip: popSeconds to pop popPx out from the start (up, the others fanned), then
  // flySeconds easing in to the chip; at most perHitMax coins per gold hit, stagger apart; at most maxLive in flight
  // (past that the chip just bumps); d = the coin across, ring = its ink ring
  coin: { popSeconds: 0.12, flySeconds: 0.45, popPx: 14, perHitMax: 3, stagger: 0.05, maxLive: 24, d: 12, ring: 2 },
  goldBump: { scale: 0.3, seconds: 0.3 }, // the gold chip's coin and number: up to 1 + scale, back over seconds
  holdBump: { scale: 0.3, seconds: 0.3 }, // the hold chip's "+N", the same way
  ladder: { buyWindow: 0.9, coinWindow: 0.4 }, // a buy (a coin landing) within this of the last climbs one note
  // my empty turret spots until I first build: active seconds of every period (slot 1 offset later), the mark's scale
  // up to 1 + scale and a rotation swinging +- rot twice; the dock tab's scale pulse up to 1 + tabScale
  wiggle: { period: 1.6, active: 0.5, scale: 0.12, rot: 0.08, tabScale: 0.04, offset: 0.3 },
  gateFlash: { seconds: 0.15, alpha: 0.7 }, // a gate taking damage: a flash over its wall, fading over seconds
  // the field puffs (18b's juiceFrameFx, animation clock): their seconds, scales, and the star's height over the foot;
  // readyStars = how many stars a turret's level-ready moment throws, readyStarSpread = px between them
  fx: { seconds: 0.5, dustScale: 1.4, shardScale: 1.3, sparkScale: 1.2, shardSpread: 22, starAbove: 58, readyStars: 3, readyStarSpread: 14 },
  // the gate-fall moment, a blast at every fallen gate whatever the result: holdSeconds before the end card
  // (tug-mode.js reads it); flash = the whole frame lit (paper, or red when only my gate fell) at alpha, fading over
  // seconds; ring = two ink rings growing to radius px over seconds, width px at the start, the second (70% the size)
  // starting second later; blots = count ink blots within spread px of the centre, growing to a radius between
  // radius[0] and [1] while fading over seconds; debris = count splinters flung from the gate bars into the field at
  // speed px/s (min, max), falling at gravity px/s^2, spinning up to spin rad/s, gone after life seconds, fading out
  // over its last fade seconds
  end: {
    holdSeconds: 1.1,
    flash: { seconds: 0.16, alpha: 0.6 },
    ring: { seconds: 0.55, radius: 240, width: 9, second: 0.09 },
    blots: { count: 7, seconds: 0.5, radius: [10, 26], spread: 46 },
    debris: { count: 32, speed: [200, 520], gravity: 900, spin: 14, life: 1.0, fade: 0.3 }
  },
  // vibration (triggerPlacementHaptic) for these, mine only (gateFall: any gate falling)
  haptics: { build: true, turretDown: true, pick: true, gateFall: true }
};

// -------------------------------------------------------------------------------------------------
// Bookkeeping (never on state or tugState)
// -------------------------------------------------------------------------------------------------

const TUG_FEEL_SEED = 0x2f6b4e13; // tugFeelRand's seed at every reset
const TUG_FEEL_SIDES = ["player", "ai"];
const TUG_FEEL_NEUTRAL = { sx: 1, sy: 1, dx: 0, rot: 0 }; // never handed out (tugFeelPose fills tugFeelPoseOut)
const tugFeelPoseOut = { sx: 1, sy: 1, dx: 0, rot: 0 }; // tugFeelPose's one reused answer

const tugFeel = {
  // nodes (tugFeelAttach; dropped by tugFeelDetach)
  root: null, // the one container on the HUD layer
  flashG: null, // the gate flashes
  blastG: null, // the gate blast: its flash, ink rings and ink blots, redrawn each frame while a blast is live
  coins: [], // coin slots: { node, live, t0, x0, y0, px, py }
  debris: [], // splinter slots: { node, live, x, y, vx, vy, rot, spin, t0 }
  flashDrawn: false, // flashG holds a drawing to clear
  blastDrawn: false, // blastG holds a drawing to clear
  // the live gate blasts: { side, x, y, t0, flash: "paper" | "red" | null, blots: [{ a, dist, radius, delay }] }
  // (not nodes: tugFeelReset, tugFeelHideAll and tugFeelDetach empty it)
  blasts: [],
  // what the match has shown (survives a detach / attach; tugFeelReset forgets it)
  seen: false, // a frame has been remembered since the reset
  gateHp: { player: null, ai: null },
  gateY: { player: null, ai: null }, // view y of each gate's line, from the last snapshot
  slotStates: { player: [], ai: [] },
  ready: [], // my turrets' ready flags by slot
  builtOnce: false, // one of my slots has left "empty" this match: the wiggle stops for good
  drip: null, // match.stats.goldBySource[me].drip / .hold as last seen (null: not yet)
  hold: null,
  // timings (real seconds)
  originT: 0, // the wiggle's beat starts here
  lastFrameT: null,
  flashT0: { player: null, ai: null },
  goldBumpT0: null,
  holdBumpT0: null,
  gateHitShakeT: null,
  shake: null, // { t0, amp, seconds, dirX, dirY }
  poses: new Map(), // key -> { kind: "press" | "nope", t0 }
  buy: { t: null, step: 0 }, // the buy ladder
  coinNote: { t: null, step: 0 }, // the coin-landing ladder
  rng: TUG_FEEL_SEED,
  errorLogged: false
};

// -------------------------------------------------------------------------------------------------
// Small helpers
// -------------------------------------------------------------------------------------------------

function tugFeelNow() {
  return typeof performance !== "undefined" && performance && typeof performance.now === "function"
    ? performance.now() / 1000
    : Date.now() / 1000;
}

// mulberry32 on tugFeel.rng: a float in [0, 1).
function tugFeelRand() {
  tugFeel.rng = (tugFeel.rng + 0x6d2b79f5) | 0;
  let t = tugFeel.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function tugFeelClamp01(u) {
  return u < 0 ? 0 : (u > 1 ? 1 : u);
}

function tugFeelEaseOut(u) {
  const k = 1 - tugFeelClamp01(u);
  return 1 - k * k * k;
}

function tugFeelColour(key, fallback) {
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

function tugFeelGate() {
  return typeof TUG_PX_GATE !== "undefined" && TUG_PX_GATE ? TUG_PX_GATE : { x: 150, width: 120, height: 14 };
}

// The rectangle of a side's gate wall in frame px ({ x, y, width, height }, top-left and size): tug-pixi.js's wall when it
// is there, else the old bar's rectangle around the gate line.
function tugFeelWallRect(side) {
  const y = tugFeelGateY(side);
  if (Number.isFinite(y)) {
    if (typeof tugPxWallRect === "function") {
      try {
        const r = tugPxWallRect(side, y);
        if (r && Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.width) && Number.isFinite(r.height)) {
          return r;
        }
      } catch (error) {
        // fall back to the bar rectangle below
      }
    }
  }
  const G = tugFeelGate();
  return { x: G.x, y: y - G.height / 2, width: G.width, height: G.height };
}

function tugFeelGoldTarget() {
  return typeof TUG_PX_GOLD !== "undefined" && TUG_PX_GOLD ? TUG_PX_GOLD : { cx: 370, cy: 559 };
}

function tugFeelAttached() {
  return !!tugFeel.root && !tugFeel.root.destroyed;
}

function tugFeelSfx(id, opts) {
  if (typeof tugSfx !== "function") {
    return;
  }
  try {
    tugSfx(id, opts);
  } catch (error) {
    // tugSfx never throws; a sound is never worth a broken frame
  }
}

// Vibration for one of TUG_FEEL.haptics' moments ("impact" | "success"); triggerPlacementHaptic is async.
function tugFeelHaptic(moment, type) {
  if (!TUG_FEEL.haptics || !TUG_FEEL.haptics[moment] || typeof triggerPlacementHaptic !== "function") {
    return;
  }
  try {
    const p = triggerPlacementHaptic(type);
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
  } catch (error) {
    // no vibration
  }
}

// A field puff through 18b (animation clock, masked fx layer); missing before preload.
function tugFeelFx(name, x, y, dur, options) {
  if (typeof juiceFrameFx !== "function") {
    return;
  }
  try {
    juiceFrameFx(name, x, y, dur, options);
  } catch (error) {
    // the effect is skipped
  }
}

// A view slot's centre, foot and turret top in frame px (null when the slot has no place).
function tugFeelSlotPoint(side, slot) {
  const c = tugState && typeof tugState.slotPx === "function" ? tugState.slotPx(side, slot) : null;
  if (!c) {
    return null;
  }
  let foot = c.y + 8;
  if (typeof juiceTowerBase === "function") {
    try {
      const base = juiceTowerBase(side, slot, 1);
      if (base && Number.isFinite(base.baseY)) {
        foot = base.baseY;
      }
    } catch (error) {
      // the estimate above
    }
  }
  return { x: c.x, y: c.y, foot, top: foot - TUG_FEEL.fx.starAbove };
}

// My gate's view y: the last snapshot's, else from the match (mirrored for the guest), else near the dock.
function tugFeelMyGateY(match) {
  if (Number.isFinite(tugFeel.gateY.player)) {
    return tugFeel.gateY.player;
  }
  const me = tugState.mySide;
  const raw = match && match[me] && match[me].gate ? Number(match[me].gate.y) : NaN;
  if (Number.isFinite(raw)) {
    return me === "ai" ? tugState.mirrorY - raw : raw;
  }
  return 590;
}

// A gate's view y for the gate-fall moment: the last snapshot's, else from the match.
function tugFeelGateY(side) {
  if (Number.isFinite(tugFeel.gateY[side])) {
    return tugFeel.gateY[side];
  }
  const match = tugState ? tugState.match : null;
  const simSide = tugState && tugState.mySide === "ai" ? (side === "player" ? "ai" : "player") : side;
  const raw = match && match[simSide] && match[simSide].gate ? Number(match[simSide].gate.y) : NaN;
  if (Number.isFinite(raw)) {
    return tugState.mySide === "ai" ? tugState.mirrorY - raw : raw;
  }
  return side === "player" ? 590 : 90;
}

// Starts a shake of `cfg` ({ amp, seconds }) unless a stronger one is still running.
function tugFeelStartShake(cfg, now) {
  const scale = Number(TUG_FEEL.shake.scale) || 0;
  const amp = (Number(cfg.amp) || 0) * scale;
  const seconds = Number(cfg.seconds) || 0;
  if (!(amp > 0) || !(seconds > 0)) {
    return;
  }
  if (tugFeel.shake && tugFeelShakeStrength(tugFeel.shake, now) > amp) {
    return;
  }
  const a = tugFeelRand() * Math.PI * 2;
  tugFeel.shake = { t0: now, amp, seconds, dirX: Math.cos(a), dirY: Math.sin(a) };
}

function tugFeelShakeStrength(sh, now) {
  const u = (now - sh.t0) / sh.seconds;
  if (u < 0 || u >= 1) {
    return 0;
  }
  return sh.amp * (1 - u) * (1 - u);
}

// A bump multiplier: up to 1 + scale over the first quarter, back to 1 by the end.
function tugFeelBump(t0, cfg) {
  if (t0 === null || !cfg) {
    return 1;
  }
  const seconds = Number(cfg.seconds) || 0;
  if (!(seconds > 0)) {
    return 1;
  }
  const u = (tugFeelNow() - t0) / seconds;
  if (u < 0 || u >= 1) {
    return 1;
  }
  const k = u < 0.25 ? u / 0.25 : (1 - (u - 0.25) / 0.75) * (1 - (u - 0.25) / 0.75);
  return 1 + (Number(cfg.scale) || 0) * k;
}

// The press pose's scale at u (0..1): 1 -> squash -> overshoot -> 1.
function tugFeelPressScale(u) {
  const P = TUG_FEEL.press;
  if (u < 0.3) {
    return 1 + (P.squash - 1) * tugFeelEaseOut(u / 0.3);
  }
  if (u < 0.65) {
    return P.squash + (P.overshoot - P.squash) * tugFeelEaseOut((u - 0.3) / 0.35);
  }
  return P.overshoot + (1 - P.overshoot) * tugFeelEaseOut((u - 0.65) / 0.35);
}

// The slot number after a key's prefix ("tab:1" -> 1), or -1.
function tugFeelKeySlot(key, from) {
  let n = 0;
  let any = false;
  for (let i = from; i < key.length; i += 1) {
    const d = key.charCodeAt(i) - 48;
    if (d < 0 || d > 9) {
      return -1;
    }
    n = n * 10 + d;
    any = true;
  }
  return any ? n : -1;
}

// The wiggle runs while the match is live, not a replay, and I have never had a turret this match.
function tugFeelWiggleOn() {
  return !!tugState && !!tugState.match && tugState.match.phase === "live" && !tugState.over && !tugState.replay
    && !tugFeel.builtOnce;
}

// Where in the wiggle beat a slot is: 0..1 while active, -1 between beats.
function tugFeelWiggleU(slot, now) {
  const W = TUG_FEEL.wiggle;
  const period = Number(W.period) || 0;
  const active = Number(W.active) || 0;
  if (!(period > 0) || !(active > 0)) {
    return -1;
  }
  let p = (now - tugFeel.originT - slot * (Number(W.offset) || 0)) % period;
  if (p < 0) {
    p += period;
  }
  return p < active ? p / active : -1;
}

function tugFeelHideAll() {
  for (const c of tugFeel.coins) {
    c.live = false;
    if (c.node && !c.node.destroyed) {
      c.node.visible = false;
    }
  }
  for (const s of tugFeel.debris) {
    s.live = false;
    if (s.node && !s.node.destroyed) {
      s.node.visible = false;
    }
  }
  tugFeel.blasts.length = 0;
  if (tugFeel.flashG && !tugFeel.flashG.destroyed) {
    tugFeel.flashG.clear();
  }
  tugFeel.flashDrawn = false;
  if (tugFeel.blastG && !tugFeel.blastG.destroyed) {
    tugFeel.blastG.clear();
  }
  tugFeel.blastDrawn = false;
}

// -------------------------------------------------------------------------------------------------
// The contract: reset, attach, detach
// -------------------------------------------------------------------------------------------------

function tugFeelReset() {
  tugFeel.seen = false;
  tugFeel.gateHp.player = null;
  tugFeel.gateHp.ai = null;
  tugFeel.gateY.player = null;
  tugFeel.gateY.ai = null;
  tugFeel.slotStates.player.length = 0;
  tugFeel.slotStates.ai.length = 0;
  tugFeel.ready.length = 0;
  tugFeel.builtOnce = false;
  tugFeel.drip = null;
  tugFeel.hold = null;
  tugFeel.originT = tugFeelNow();
  tugFeel.lastFrameT = null;
  tugFeel.flashT0.player = null;
  tugFeel.flashT0.ai = null;
  tugFeel.goldBumpT0 = null;
  tugFeel.holdBumpT0 = null;
  tugFeel.gateHitShakeT = null;
  tugFeel.shake = null;
  tugFeel.poses.clear();
  tugFeel.buy.t = null;
  tugFeel.buy.step = 0;
  tugFeel.coinNote.t = null;
  tugFeel.coinNote.step = 0;
  tugFeel.rng = TUG_FEEL_SEED;
  tugFeelHideAll();
}

// One container (events off), last on `layer`: the gate flash Graphics, the gate blast Graphics, then the coin pool
// (coin.maxLive coins, a gold circle with an ink ring as tugPxCoin draws it), then the splinter pool
// (end.debris.count thin ink-outlined splinters in muted, paper3 and ink). Every pooled node is drawn once here and
// reused; the two Graphics are cleared and redrawn while they have something to show.
function tugFeelAttach(layer) {
  if (!layer || layer.destroyed || typeof PIXI === "undefined") {
    return;
  }
  if (tugFeelAttached() && tugFeel.root.parent === layer) {
    return;
  }
  tugFeelDetach(); // stale references (a layer that is gone) are only dropped
  try {
    const root = new PIXI.Container();
    root.eventMode = "none";
    const flashG = new PIXI.Graphics();
    flashG.eventMode = "none";
    const blastG = new PIXI.Graphics();
    blastG.eventMode = "none";
    const coinGroup = new PIXI.Container();
    coinGroup.eventMode = "none";
    const debrisGroup = new PIXI.Container();
    debrisGroup.eventMode = "none";
    root.addChild(flashG, blastG, coinGroup, debrisGroup);

    const C = TUG_FEEL.coin;
    const gold = tugFeelColour("gold", 0xf2c14e);
    const ink = tugFeelColour("ink", 0x2b2118);
    const d = Number(C.d) || 12;
    const ring = Number(C.ring) || 0;
    const coins = [];
    const nCoins = Math.max(0, Math.floor(Number(C.maxLive) || 0));
    for (let i = 0; i < nCoins; i += 1) {
      const g = new PIXI.Graphics();
      g.circle(0, 0, (d - ring) / 2).fill({ color: gold }).stroke({ width: ring, color: ink });
      g.eventMode = "none";
      g.visible = false;
      coinGroup.addChild(g);
      coins.push({ node: g, live: false, t0: 0, x0: 0, y0: 0, px: 0, py: 0 });
    }

    // the splinters: 3 to 5 px wide, 9 to 16 px long, sizes and colours in rotation (no randomness here, so attaching
    // never moves tugFeelRand's stream)
    const D = TUG_FEEL.end && TUG_FEEL.end.debris ? TUG_FEEL.end.debris : {};
    const splinterInk = tugFeelColour("ink", 0x141414);
    const splinterColours = [tugFeelColour("muted", 0x5a4a3a), tugFeelColour("paper3", 0xdcc9a8), splinterInk];
    const debris = [];
    const nDebris = Math.max(0, Math.floor(Number(D.count) || 0));
    for (let i = 0; i < nDebris; i += 1) {
      const g = new PIXI.Graphics();
      const w = 3 + (i % 3);
      const h = 9 + ((i * 5) % 8);
      g.rect(-w / 2, -h / 2, w, h).fill({ color: splinterColours[i % splinterColours.length] })
        .stroke({ width: 1, color: splinterInk });
      g.eventMode = "none";
      g.visible = false;
      debrisGroup.addChild(g);
      debris.push({ node: g, live: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, spin: 0, t0: 0 });
    }

    layer.addChild(root);
    tugFeel.root = root;
    tugFeel.flashG = flashG;
    tugFeel.blastG = blastG;
    tugFeel.coins = coins;
    tugFeel.debris = debris;
    tugFeel.flashDrawn = false;
    tugFeel.blastDrawn = false;
  } catch (error) {
    tugFeelDetach();
    if (!tugFeel.errorLogged) {
      tugFeel.errorLogged = true;
      console.error("[tug-feel] attach failed", error);
    }
  }
}

// Drops every node reference; the nodes themselves belong to tug-pixi's layer, destroyed right after. Coins, blasts
// and splinters in flight go with them; what the match has shown stays.
function tugFeelDetach() {
  tugFeel.root = null;
  tugFeel.flashG = null;
  tugFeel.blastG = null;
  tugFeel.coins = [];
  tugFeel.debris = [];
  tugFeel.blasts.length = 0;
  tugFeel.flashDrawn = false;
  tugFeel.blastDrawn = false;
}

// -------------------------------------------------------------------------------------------------
// The contract: after a step
// -------------------------------------------------------------------------------------------------

function tugFeelLiveCoins() {
  let n = 0;
  for (const c of tugFeel.coins) {
    if (c.live) {
      n += 1;
    }
  }
  return n;
}

// Launches one coin from (x, y), the index-th of its group (0 pops straight up, the others fan out), starting at t0.
// Returns false when no coin can fly (the pool is full or nothing is attached).
function tugFeelLaunchCoin(x, y, index, t0) {
  const C = TUG_FEEL.coin;
  const maxLive = Math.max(0, Math.floor(Number(C.maxLive) || 0));
  if (!tugFeelAttached() || tugFeelLiveCoins() >= maxLive) {
    return false;
  }
  let slot = null;
  for (const c of tugFeel.coins) {
    if (!c.live && c.node && !c.node.destroyed) {
      slot = c;
      break;
    }
  }
  if (!slot) {
    return false;
  }
  const k = Math.ceil(index / 2);
  const sign = index % 2 === 1 ? -1 : 1;
  const a = -Math.PI / 2 + sign * k * 0.55 + (tugFeelRand() - 0.5) * 0.3;
  const pop = Number(C.popPx) || 0;
  slot.live = true;
  slot.t0 = t0;
  slot.x0 = x;
  slot.y0 = y;
  slot.px = x + Math.cos(a) * pop;
  slot.py = y + Math.sin(a) * pop;
  slot.node.visible = false; // shown from t0 (tugFeelDrawCoins)
  return true;
}

// After one ProtoSim.step (tug-mode.js, both loops): my gold hits of this step (age 0) launch coins from where they
// happened; a drip tick launches one from my gate; a hold payment bumps the hold chip (its coins come as a gold hit at
// my front mob). Past coin.maxLive no coin flies and the gold chip bumps at once. Reads only.
function tugFeelStep(match) {
  if (!tugState || !match) {
    return;
  }
  try {
    const me = tugState.mySide;
    const now = tugFeelNow();
    const C = TUG_FEEL.coin;
    const perHitMax = Math.max(1, Math.floor(Number(C.perHitMax) || 1));
    const stagger = Math.max(0, Number(C.stagger) || 0);
    const hits = Array.isArray(match.hits) ? match.hits : [];
    for (let i = 0; i < hits.length; i += 1) {
      const h = hits[i];
      if (!h || h.kind !== "gold" || h.side !== me || h.age !== 0 || !(h.amount > 0)) {
        continue;
      }
      const x = Number(h.x);
      const y = me === "ai" ? tugState.mirrorY - Number(h.y) : Number(h.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        continue;
      }
      const n = Math.min(perHitMax, Math.max(1, Math.round(h.amount)));
      for (let k = 0; k < n; k += 1) {
        if (!tugFeelLaunchCoin(x, y, k, now + k * stagger)) {
          tugFeel.goldBumpT0 = now;
          break;
        }
      }
    }
    const book = match.stats && match.stats.goldBySource ? match.stats.goldBySource[me] : null;
    const drip = book ? Number(book.drip) || 0 : 0;
    const hold = book ? Number(book.hold) || 0 : 0;
    if (tugFeel.drip !== null && drip > tugFeel.drip) {
      const G = tugFeelGate();
      if (!tugFeelLaunchCoin(G.x + G.width / 2, tugFeelMyGateY(match), 0, now)) {
        tugFeel.goldBumpT0 = now;
      }
    }
    if (tugFeel.hold !== null && hold > tugFeel.hold) {
      tugFeel.holdBumpT0 = now;
    }
    tugFeel.drip = drip;
    tugFeel.hold = hold;
  } catch (error) {
    if (!tugFeel.errorLogged) {
      tugFeel.errorLogged = true;
      console.error("[tug-feel] step", error);
    }
  }
}

// -------------------------------------------------------------------------------------------------
// The contract: per frame
// -------------------------------------------------------------------------------------------------

// Remembers the snapshot's values (gates, slot states, my turrets' ready flags); "built once" as soon as one of my
// slots shows anything but "empty".
function tugFeelRemember(snap) {
  for (const side of TUG_FEEL_SIDES) {
    const S = snap[side];
    if (!S) {
      continue;
    }
    if (S.gate) {
      tugFeel.gateHp[side] = Number(S.gate.hp);
      tugFeel.gateY[side] = Number(S.gate.y);
    }
    const states = Array.isArray(S.slotStates) ? S.slotStates : [];
    const memo = tugFeel.slotStates[side];
    for (let slot = 0; slot < states.length; slot += 1) {
      memo[slot] = states[slot];
      if (side === "player" && states[slot] !== "empty") {
        tugFeel.builtOnce = true;
      }
    }
    if (side === "player") {
      const towers = Array.isArray(S.towers) ? S.towers : [];
      for (let slot = 0; slot < towers.length; slot += 1) {
        tugFeel.ready[slot] = !!(towers[slot] && towers[slot].ready === true);
      }
    }
  }
}

// Compares the snapshot with what was remembered and fires the moments.
function tugFeelDetect(snap, now) {
  const G = tugFeelGate();
  const F = TUG_FEEL.fx;
  for (const side of TUG_FEEL_SIDES) {
    const S = snap[side];
    if (!S) {
      continue;
    }
    const mine = side === "player";
    // a gate took damage: a flash over its wall; mine thumps and shakes (at most once per gap), theirs knocks
    const hp = S.gate ? Number(S.gate.hp) : NaN;
    const was = tugFeel.gateHp[side];
    if (Number.isFinite(hp) && Number.isFinite(was) && hp < was) {
      tugFeel.flashT0[side] = now;
      if (mine) {
        tugFeelSfx("gateHit");
        const gap = Number(TUG_FEEL.shake.gateHit.gap) || 0;
        if (tugFeel.gateHitShakeT === null || now - tugFeel.gateHitShakeT >= gap) {
          tugFeel.gateHitShakeT = now;
          tugFeelStartShake(TUG_FEEL.shake.gateHit, now);
        }
      } else {
        tugFeelSfx("gateKnock");
      }
    }
    // slot transitions
    const states = Array.isArray(S.slotStates) ? S.slotStates : [];
    const memo = tugFeel.slotStates[side];
    for (let slot = 0; slot < states.length; slot += 1) {
      const now0 = states[slot];
      const before = memo[slot];
      if (before === undefined || now0 === before) {
        continue;
      }
      const p = tugFeelSlotPoint(side, slot);
      if (now0 === "rubble") {
        // a turret fell (either side)
        tugFeelStartShake(TUG_FEEL.shake.turretDown, now);
        tugFeelSfx("turretDown", { gain: mine ? 1 : 0.7 });
        if (p) {
          tugFeelFx("dust", p.x - 14, p.foot + 2, F.seconds, { fade: true, anchorY: 0.8, scale: F.dustScale, flip: true });
          tugFeelFx("dust", p.x + 14, p.foot + 2, F.seconds, { fade: true, anchorY: 0.8, scale: F.dustScale });
          for (let k = 0; k < 6; k += 1) {
            const a = tugFeelRand() * Math.PI * 2;
            const r = F.shardSpread * (0.35 + 0.65 * tugFeelRand());
            tugFeelFx("shard", p.x + Math.cos(a) * r, (p.y + p.foot) / 2 - 10 + Math.sin(a) * r, F.seconds,
              { fade: true, scale: F.shardScale, rotation: tugFeelRand() * Math.PI * 2 });
          }
        }
        if (mine) {
          tugFeelHaptic("turretDown", "impact");
        }
      } else if (mine && before === "empty" && (now0 === "building" || now0 === "tower")) {
        // I built a turret
        tugFeelSfx("build");
        if (p) {
          tugFeelFx("dust", p.x, p.foot + 2, F.seconds, { fade: true, anchorY: 0.8, scale: F.dustScale });
        }
        tugFeelHaptic("build", "impact");
      }
    }
    // my turrets' level-ready flag
    if (mine) {
      const towers = Array.isArray(S.towers) ? S.towers : [];
      for (let slot = 0; slot < towers.length; slot += 1) {
        const t = towers[slot];
        const ready = !!(t && t.ready === true);
        const wasReady = tugFeel.ready[slot] === true;
        if (ready === wasReady) {
          continue;
        }
        const p = tugFeelSlotPoint(side, slot);
        if (ready) {
          tugFeelSfx("ready");
          if (p) {
            const n = Math.max(1, Math.floor(Number(F.readyStars) || 1));
            const spread = Number(F.readyStarSpread) || 0;
            for (let k = 0; k < n; k += 1) {
              tugFeelFx("star", p.x + (k - (n - 1) / 2) * spread, p.top - (k % 2 === 1 ? 8 : 0), F.seconds, { fade: true });
            }
          }
        } else if (t && states[slot] === "tower") {
          // the level was picked (the turret still stands)
          tugFeelSfx("pick");
          if (p) {
            const cy = (p.top + p.foot) / 2;
            for (let k = 0; k < 4; k += 1) {
              const a = (k / 4) * Math.PI * 2 + tugFeelRand() * 0.6;
              tugFeelFx("spark", p.x + Math.cos(a) * 16, cy + Math.sin(a) * 16, F.seconds * 0.5, { fade: true, scale: F.sparkScale, rotation: a });
            }
            tugFeelFx("star", p.x, p.top, F.seconds, { fade: true });
          }
          tugFeelHaptic("pick", "success");
        }
      }
    }
  }
}

// The coins: hidden until their start, popping out, then easing in to the gold chip; a landing plays the coin note on
// its ladder and bumps the chip.
function tugFeelDrawCoins(now) {
  const C = TUG_FEEL.coin;
  const popS = Math.max(0, Number(C.popSeconds) || 0);
  const flyS = Math.max(0.01, Number(C.flySeconds) || 0.01);
  const T = tugFeelGoldTarget();
  for (const c of tugFeel.coins) {
    if (!c.live) {
      continue;
    }
    const node = c.node;
    if (!node || node.destroyed) {
      c.live = false;
      continue;
    }
    const age = now - c.t0;
    if (age < 0) {
      if (node.visible) {
        node.visible = false;
      }
      continue;
    }
    if (age < popS) {
      const k = tugFeelEaseOut(age / popS);
      node.position.set(c.x0 + (c.px - c.x0) * k, c.y0 + (c.py - c.y0) * k);
      node.scale.set(1 + 0.2 * k);
    } else {
      const u = (age - popS) / flyS;
      if (u >= 1) {
        c.live = false;
        node.visible = false;
        tugFeelCoinLanded(now);
        continue;
      }
      const k = u * u;
      node.position.set(c.px + (T.cx - c.px) * k, c.py + (T.cy - c.py) * k);
      node.scale.set(1.2 - 0.2 * u);
    }
    if (!node.visible) {
      node.visible = true;
    }
  }
}

function tugFeelCoinLanded(now) {
  const L = tugFeel.coinNote;
  const win = Number(TUG_FEEL.ladder.coinWindow) || 0;
  L.step = L.t !== null && now - L.t <= win ? Math.min(L.step + 1, 32) : 0;
  L.t = now;
  tugFeelSfx("coin", { step: L.step });
  tugFeel.goldBumpT0 = now;
}

// The gate blast's tuning, read at use time with safe fallbacks.
function tugFeelBlastCfg() {
  const E = TUG_FEEL.end || {};
  const FL = E.flash || {};
  const R = E.ring || {};
  const B = E.blots || {};
  const blotR = Array.isArray(B.radius) ? B.radius : [];
  const blotLo = Number(blotR[0]) || 10;
  return {
    flashSeconds: Number(FL.seconds) || 0.16,
    flashAlpha: Number(FL.alpha) || 0,
    ringSeconds: Number(R.seconds) || 0.55,
    ringRadius: Number(R.radius) || 240,
    ringWidth: Number(R.width) || 9,
    ringSecond: Number(R.second) || 0,
    blotCount: Math.max(0, Math.floor(Number(B.count) || 0)),
    blotSeconds: Number(B.seconds) || 0.5,
    blotLo,
    blotHi: Number(blotR[1]) || blotLo,
    blotSpread: Number(B.spread) || 0
  };
}

// The splinters' tuning, read at use time with safe fallbacks.
function tugFeelDebrisCfg() {
  const D = TUG_FEEL.end && TUG_FEEL.end.debris ? TUG_FEEL.end.debris : {};
  const speed = Array.isArray(D.speed) ? D.speed : [];
  const lo = Number(speed[0]) || 200;
  const life = Number(D.life) || 1;
  return {
    speedLo: lo,
    speedHi: Number(speed[1]) || lo,
    gravity: Number(D.gravity) || 0,
    spin: Number(D.spin) || 0,
    life,
    fade: Math.min(life, Math.max(0, Number(D.fade) || 0))
  };
}

// The gate blasts into blastG: first the frame flash (paper, or red when only my gate fell), then per blast its ink
// blots and its two ink rings. A blast is dropped once its last part is over; blastG is cleared once when nothing is
// live, as tugFeelDrawFlashes does.
function tugFeelDrawBlasts(now) {
  const g = tugFeel.blastG;
  if (!g || g.destroyed) {
    return;
  }
  const blasts = tugFeel.blasts;
  if (blasts.length === 0 && !tugFeel.blastDrawn) {
    return;
  }
  g.clear();
  tugFeel.blastDrawn = false;
  if (blasts.length === 0) {
    return;
  }
  const B = tugFeelBlastCfg();
  const ink = tugFeelColour("ink", 0x141414);
  for (let i = blasts.length - 1; i >= 0; i -= 1) {
    const b = blasts[i];
    const age = now - b.t0;
    let maxDelay = 0;
    for (const blot of b.blots) {
      maxDelay = Math.max(maxDelay, blot.delay);
    }
    const total = Math.max(B.flashSeconds, B.ringSecond + B.ringSeconds, maxDelay + B.blotSeconds);
    if (age >= total) {
      blasts.splice(i, 1);
    }
  }
  // the flash: one rect over the frame, with a margin for the shake
  for (const b of blasts) {
    if (!b.flash) {
      continue;
    }
    const u = (now - b.t0) / B.flashSeconds;
    if (u < 0 || u >= 1) {
      continue;
    }
    const colour = b.flash === "red" ? tugFeelColour("red", 0xd8405a) : tugFeelColour("paper", 0xf0e0c8);
    const alpha = B.flashAlpha * (1 - u) * (1 - u);
    if (alpha > 0) {
      g.rect(-30, -30, 480, 820).fill({ color: colour, alpha });
      tugFeel.blastDrawn = true;
    }
  }
  for (const b of blasts) {
    const age = now - b.t0;
    // the ink blots, each from its own small delay
    for (const blot of b.blots) {
      const u = (age - blot.delay) / B.blotSeconds;
      if (u < 0 || u >= 1) {
        continue;
      }
      const r = blot.radius * tugFeelEaseOut(u);
      if (r < 0.5) {
        continue;
      }
      g.circle(b.x + Math.cos(blot.a) * blot.dist, b.y + Math.sin(blot.a) * blot.dist, r)
        .fill({ color: ink, alpha: 0.75 * (1 - u) });
      tugFeel.blastDrawn = true;
    }
    // the two ink rings, the second ring.second later and 70% the size
    for (let k = 0; k < 2; k += 1) {
      const u = (age - (k === 0 ? 0 : B.ringSecond)) / B.ringSeconds;
      if (u < 0 || u >= 1) {
        continue;
      }
      const r = B.ringRadius * (k === 0 ? 1 : 0.7) * tugFeelEaseOut(u);
      if (r < 0.5) {
        continue;
      }
      g.circle(b.x, b.y, r).stroke({ width: B.ringWidth * (1 - u) + 1, color: ink, alpha: 0.85 * (1 - u) });
      tugFeel.blastDrawn = true;
    }
  }
}

// The splinters: flung, falling, spinning, slowed a little on x by the air; no flutter and no speed cap (heavy
// pieces). Opaque until their last debris.fade seconds, then fading out; gone at the end of debris.life or past the
// frame's bottom.
function tugFeelDrawDebris(now, dt) {
  const D = tugFeelDebrisCfg();
  for (const s of tugFeel.debris) {
    if (!s.live) {
      continue;
    }
    const node = s.node;
    if (!node || node.destroyed) {
      s.live = false;
      continue;
    }
    s.vy += D.gravity * dt;
    s.vx *= 1 - Math.min(1, 0.8 * dt); // a little air drag
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.rot += s.spin * dt;
    const age = now - s.t0;
    if (age >= D.life || s.y > 790) {
      s.live = false;
      node.visible = false;
      continue;
    }
    const left = D.life - age;
    node.alpha = D.fade > 0 && left < D.fade ? left / D.fade : 1;
    node.position.set(s.x, s.y);
    node.rotation = s.rot;
    if (!node.visible) {
      node.visible = true;
    }
  }
}

// The gate flashes over each gate's wall (mine red, theirs white), fading over gateFlash.seconds.
function tugFeelDrawFlashes(now) {
  const g = tugFeel.flashG;
  if (!g || g.destroyed) {
    return;
  }
  const GF = TUG_FEEL.gateFlash;
  const seconds = Number(GF.seconds) || 0;
  let any = false;
  for (const side of TUG_FEEL_SIDES) {
    const t0 = tugFeel.flashT0[side];
    if (t0 === null) {
      continue;
    }
    const u = seconds > 0 ? (now - t0) / seconds : 1;
    if (u < 0 || u >= 1) {
      tugFeel.flashT0[side] = null;
      continue;
    }
    any = true;
  }
  if (!any && !tugFeel.flashDrawn) {
    return;
  }
  g.clear();
  tugFeel.flashDrawn = false;
  if (!any) {
    return;
  }
  for (const side of TUG_FEEL_SIDES) {
    const t0 = tugFeel.flashT0[side];
    const y = tugFeel.gateY[side];
    if (t0 === null || !Number.isFinite(y)) {
      continue;
    }
    const u = (now - t0) / seconds;
    const colour = side === "player" ? tugFeelColour("red", 0xc8433a) : 0xffffff;
    const W = tugFeelWallRect(side); // the whole wall
    g.rect(W.x, W.y, W.width, W.height).fill({ color: colour, alpha: (Number(GF.alpha) || 0) * (1 - u) });
    tugFeel.flashDrawn = true;
  }
}

// Once per drawn frame (updatePixiTug, after the floaters): the first frame after a reset only remembers; later frames
// fire the moments against what was remembered, then the gate flashes, the gate blasts, the coins and the splinters
// advance on real time (the poses,
// bumps and shake are computed from their start times whenever they are read).
function tugFeelFrame(snap) {
  if (!tugState || !snap) {
    return;
  }
  try {
    const now = tugFeelNow();
    let dt = tugFeel.lastFrameT === null ? 0 : now - tugFeel.lastFrameT;
    dt = dt < 0 ? 0 : (dt > 0.1 ? 0.1 : dt);
    tugFeel.lastFrameT = now;
    if (tugFeel.seen) {
      tugFeelDetect(snap, now);
    }
    tugFeelRemember(snap);
    tugFeel.seen = true;
    if (!tugFeelAttached()) {
      return;
    }
    tugFeelDrawFlashes(now);
    tugFeelDrawBlasts(now);
    tugFeelDrawCoins(now);
    tugFeelDrawDebris(now, dt);
  } catch (error) {
    if (!tugFeel.errorLogged) {
      tugFeel.errorLogged = true;
      console.error("[tug-feel] frame", error);
    }
  }
}

// -------------------------------------------------------------------------------------------------
// The contract: taps, poses, shake, bumps
// -------------------------------------------------------------------------------------------------

// A tap's outcome. ok: the press pose for key and a sound (buy on the buy ladder for a mob card, else press); not ok:
// the refusal pose and the nope sound. A null key plays the sound only.
function tugFeelTap(key, ok) {
  if (!tugState) {
    return;
  }
  const now = tugFeelNow();
  const hasKey = typeof key === "string" && key.length > 0;
  if (hasKey) {
    let p = tugFeel.poses.get(key);
    if (!p) {
      p = { kind: "press", t0: now };
      tugFeel.poses.set(key, p);
    }
    p.kind = ok ? "press" : "nope";
    p.t0 = now;
  }
  if (!ok) {
    tugFeelSfx("nope");
    return;
  }
  if (hasKey && key.startsWith("mob:")) {
    const L = tugFeel.buy;
    const win = Number(TUG_FEEL.ladder.buyWindow) || 0;
    L.step = L.t !== null && now - L.t <= win ? Math.min(L.step + 1, 32) : 0;
    L.t = now;
    tugFeelSfx("buy", { step: L.step });
  } else {
    tugFeelSfx("press");
  }
}

// { sx, sy, dx, rot } for key right now: its press or refusal pose, times the wiggle for "mark:<slot>" (scale and
// rotation) and "tab:<slot>" (a scale pulse). One reused object: read it at once.
function tugFeelPose(key) {
  const out = tugFeelPoseOut;
  out.sx = TUG_FEEL_NEUTRAL.sx;
  out.sy = TUG_FEEL_NEUTRAL.sy;
  out.dx = TUG_FEEL_NEUTRAL.dx;
  out.rot = TUG_FEEL_NEUTRAL.rot;
  if (!tugState || typeof key !== "string") {
    return out;
  }
  const now = tugFeelNow();
  const p = tugFeel.poses.size > 0 ? tugFeel.poses.get(key) : undefined;
  if (p) {
    if (p.kind === "press") {
      const seconds = Number(TUG_FEEL.press.seconds) || 0;
      const u = seconds > 0 ? (now - p.t0) / seconds : 1;
      if (u < 0 || u >= 1) {
        tugFeel.poses.delete(key);
      } else {
        const s = tugFeelPressScale(u);
        out.sx = s;
        out.sy = s;
      }
    } else {
      const N = TUG_FEEL.nope;
      const seconds = Number(N.seconds) || 0;
      const age = now - p.t0;
      const u = seconds > 0 ? age / seconds : 1;
      if (u < 0 || u >= 1) {
        tugFeel.poses.delete(key);
      } else {
        out.dx = (Number(N.px) || 0) * Math.sin(2 * Math.PI * (Number(N.hz) || 0) * age) * (1 - u);
      }
    }
  }
  const isMark = key.startsWith("mark:");
  const isTab = !isMark && key.startsWith("tab:");
  if ((isMark || isTab) && tugFeelWiggleOn()) {
    const slot = tugFeelKeySlot(key, isMark ? 5 : 4);
    const u = slot >= 0 ? tugFeelWiggleU(slot, now) : -1;
    if (u >= 0) {
      const W = TUG_FEEL.wiggle;
      const e = Math.sin(Math.PI * u);
      if (isMark) {
        const s = 1 + (Number(W.scale) || 0) * e;
        out.sx *= s;
        out.sy *= s;
        out.rot += (Number(W.rot) || 0) * Math.sin(4 * Math.PI * u);
      } else {
        const s = 1 + (Number(W.tabScale) || 0) * e;
        out.sx *= s;
        out.sy *= s;
      }
    }
  }
  return out;
}

// The stage offset in frame px: the running shake, a decaying swing along its direction; (0, 0) when still.
function tugFeelShakeOffset() {
  const sh = tugFeel.shake;
  if (!tugState || !sh) {
    return { x: 0, y: 0 };
  }
  const now = tugFeelNow();
  const strength = tugFeelShakeStrength(sh, now);
  if (!(strength > 0) || !(Number(TUG_FEEL.shake.scale) > 0)) {
    if (now - sh.t0 >= sh.seconds) {
      tugFeel.shake = null;
    }
    return { x: 0, y: 0 };
  }
  const swing = Math.cos(2 * Math.PI * (Number(TUG_FEEL.shake.hz) || 0) * (now - sh.t0));
  const m = strength * swing;
  return { x: Math.round(sh.dirX * m), y: Math.round(sh.dirY * m) };
}

function tugFeelGoldScale() {
  return tugState ? tugFeelBump(tugFeel.goldBumpT0, TUG_FEEL.goldBump) : 1;
}

function tugFeelHoldScale() {
  return tugState ? tugFeelBump(tugFeel.holdBumpT0, TUG_FEEL.holdBump) : 1;
}

// -------------------------------------------------------------------------------------------------
// The contract: the end
// -------------------------------------------------------------------------------------------------

// A gate fell (tug-mode.js, at the start of the end hold), whatever the result: the fall sound, shake and vibration,
// and at each fallen gate a blast (flash, ink rings, ink blots), splinters flung into the field, and shards and dust
// along its wall.
function tugFeelEnd(info) {
  if (!tugState || !info) {
    return;
  }
  try {
    const now = tugFeelNow();
    tugFeelSfx("gateFall");
    tugFeelStartShake(TUG_FEEL.shake.gateFall, now);
    tugFeelHaptic("gateFall", "impact");
    const F = TUG_FEEL.fx;
    const list = Array.isArray(info.fallen) ? info.fallen : [];
    const fallen = [];
    for (const side of list) {
      if ((side === "player" || side === "ai") && fallen.indexOf(side) < 0) {
        fallen.push(side);
      }
    }
    // the frame flash, once: paper when the rival's gate fell (alone or with mine), red when only mine fell
    const flashKey = fallen.indexOf("ai") >= 0 ? "paper" : "red";
    const nDebris = tugFeel.debris.length; // the whole pool (end.debris.count splinters when attached)
    for (let i = 0; i < fallen.length; i += 1) {
      const side = fallen[i];
      const G = tugFeelWallRect(side); // the fallen wall: x span from it, y from its centre
      const y = G.y + G.height / 2;
      tugFeelStartBlast(side, G.x + G.width / 2, y, i === 0 ? flashKey : null, now);
      // the splinters split evenly between the fallen gates (the first ones take any remainder)
      const share = Math.floor(nDebris / fallen.length) + (i < nDebris % fallen.length ? 1 : 0);
      tugFeelLaunchDebris(side, G, y, share, now);
      for (let k = 0; k < 12; k += 1) {
        const x = G.x + (G.width * (k + 0.5)) / 12 + (tugFeelRand() - 0.5) * 10;
        tugFeelFx("shard", x, y + (tugFeelRand() - 0.5) * 48, F.seconds * 1.4,
          { fade: true, scale: F.shardScale, rotation: tugFeelRand() * Math.PI * 2 });
      }
      for (let k = 0; k < 5; k += 1) {
        const x = G.x + (G.width * (k + 0.5)) / 5;
        tugFeelFx("dust", x, y + 4, F.seconds * 1.4,
          { fade: true, anchorY: 0.8, scale: F.dustScale * 1.6, flip: k % 2 === 0 });
      }
    }
  } catch (error) {
    if (!tugFeel.errorLogged) {
      tugFeel.errorLogged = true;
      console.error("[tug-feel] end", error);
    }
  }
}

// Starts one blast record at (x, y): its blots' angles, distances, radii and small delays are drawn now.
function tugFeelStartBlast(side, x, y, flash, now) {
  const B = tugFeelBlastCfg();
  const blots = [];
  for (let k = 0; k < B.blotCount; k += 1) {
    blots.push({
      a: tugFeelRand() * Math.PI * 2,
      dist: B.blotSpread * tugFeelRand(),
      radius: B.blotLo + (B.blotHi - B.blotLo) * tugFeelRand(),
      delay: tugFeelRand() * 0.08
    });
  }
  tugFeel.blasts.push({ side, x, y, t0: now, flash, blots });
}

// Flings up to n free splinters from random points along a gate's wall into the field: a fan of +-1.4 rad around
// straight up for my gate (the bottom), straight down for the rival's (the top, at 80% speed).
function tugFeelLaunchDebris(side, G, y, n, now) {
  if (!(n > 0)) {
    return;
  }
  const D = tugFeelDebrisCfg();
  const base = side === "player" ? -Math.PI / 2 : Math.PI / 2;
  const speedScale = side === "player" ? 1 : 0.8;
  let left = n;
  for (const s of tugFeel.debris) {
    if (left <= 0) {
      break;
    }
    if (s.live || !s.node || s.node.destroyed) {
      continue;
    }
    const a = base + (tugFeelRand() - 0.5) * 2 * 1.4;
    const v = (D.speedLo + (D.speedHi - D.speedLo) * tugFeelRand()) * speedScale;
    s.live = true;
    s.t0 = now;
    s.x = G.x + G.width * tugFeelRand();
    s.y = y;
    s.vx = Math.cos(a) * v;
    s.vy = Math.sin(a) * v;
    s.rot = tugFeelRand() * Math.PI * 2;
    s.spin = (tugFeelRand() - 0.5) * 2 * D.spin;
    s.node.alpha = 1;
    s.node.visible = false; // shown from the next frame (tugFeelDrawDebris)
    left -= 1;
  }
}

// The end card is showing: the win, lose or draw sting, unless quiet (the Gauntlet win already played its own).
function tugFeelResult(kind, quiet) {
  if (!tugState || quiet) {
    return;
  }
  if (kind === "win" || kind === "lose" || kind === "draw") {
    tugFeelSfx(kind);
  }
}
