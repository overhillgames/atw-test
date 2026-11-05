// Line Tower Wars runtime, the beta report bridge: answers Leo's studio playtest page (https://www.overhill.games/beta),
// which shows this build in a frame and can't look inside it, so the game hands over a report itself: a screenshot of
// the battle, the game state, a replay of the match (in the save slot), recent taps and keys, the browser, recent
// console errors and crashes. Plus the console API that loads a report's replay. Plan .plans/ltw-beta-report-bridge.md
// (2026-11-04). The protocol is Leo's, copied from his RPG Maker plugin js/plugins/Doors_FeedbackBridge.js (Doors
// origin/main), so his page needs no change.
// A classic script sharing the game's global scope, loaded first, right after build-info.js and before game/01-defs.js,
// so its error capture sees every later script. At load it touches only window, document, window.ATW_BUILD and its own
// names. Every game name it reads (state, tugState, pixiState, playerSlotsEl, LOGICAL_CANVAS_WIDTH,
// LOGICAL_CANVAS_HEIGHT, TUG_NET_BUILD, startNewMatch, activeArtPackId, tugLogPlayerId, ProtoSim, tugFeedbackHold,
// tugReplayExport, tugReplayParse, tugReplayRecentActions, tugReplaySetSpeed, tugReplayPlayOn) is read at report or
// call time behind typeof, inside try/catch. It is not a tug file: deleting game/tug/ leaves a working bridge without
// replays. It writes no game state (tugState only through tugFeedbackHold, tugReplaySetSpeed and tugReplayPlayOn).
//
// The protocol (window.postMessage; <p> is the prefix, ATW_FEEDBACK_PREFIX "doors-feedback/" until the page speaks):
//   page -> game  { type: "<p>capture", id }   take a report now (reason "request"; id echoed back, or null)
//                 { type: "<p>pause" }         the page's form is open: tugFeedbackHold(true) (solo, live only)
//                 { type: "<p>resume" }        tugFeedbackHold(false)
//   game -> page  { type: "<p>ready" }         once, on window load
//                 { type: "<p>report", id, reason, screenshot, video, state, save, inputs, system, errors, crash }
//     reason      "request" (the page asked), "hotkey" (F8 or the "Report a bug" button), "crash"
//     screenshot  JPEG Blob of the battle canvas (game screen with Pixi ready only), or null
//     video       always [] (no recording: battery, heat and frame rate on phones; the replay replaces it)
//     state       atwFeedbackState(): build, screen, the tester's playtest-log id, the match (sides, clock, selection,
//                 online, replay, last actions); a part that throws becomes null plus stateError
//     save        tugReplayExport(): the replay text (JSON, kind "atw-replay") of the running or last match, or null
//     inputs      [{ input, secondsAgo }], the last ATW_FEEDBACK_MAX_INPUTS, oldest first: "tap <x>,<y> <target>"
//                 (frame px on the game screen, page px elsewhere; target "#id", "canvas" or "page") or a key's code
//     system      { userAgent, screen, viewport, touch, gpu, renderer, fps, memoryMB }
//     errors      the last ATW_FEEDBACK_MAX_ERRORS console.error lines, window errors and unhandled rejections
//     crash       { message, stack, source } for an uncaught error in our own scripts, else null
//   An incoming type is accepted when it matches /^([a-z0-9-]+-feedback\/)(capture|pause|resume)$/; the game keeps
//   that prefix and replies with it, so a per-game prefix from Leo works for requested reports. Only `ready` and
//   unprompted reports (F8, the button, crashes) before the first message use the constant.
//   Origins: exactly https://www.overhill.games and https://overhill.games, or any http://localhost[:port] or
//   http://127.0.0.1[:port] (Leo's local dev, tools/feedback/). The parent's origin comes from
//   location.ancestorOrigins[0], else document.referrer, kept only if allowed; else from the first valid message
//   (atwFeedbackLearnOrigin, once). Incoming messages count only from window.parent and an allowed origin (the known
//   one, once known). Outgoing ones go to the known origin, else to each fixed origin (the browser drops the wrong one).
//   One report at a time (a busy flag, as Doors). Crashes: at most one report per distinct message, and
//   ATW_FEEDBACK_MAX_CRASHES per page load; rejections only go into errors.
//
// When it is active: only inside a frame (window.parent !== window). Outside one (the harness, run-game.bat, the
// Android app) it adds no listener, no console.error wrapper, no button and posts nothing; only the console API and
// atwFeedbackSiteLabel exist. Inside a frame: the message listener, a console.error wrapper, window error and
// unhandledrejection listeners, a passive capture-phase tap and key logger on window, F8 on document, and, once the
// parent origin is known, <button id="pause-report-btn"> as the last child of #pause-overlay (CSS in
// theme/jon-battle.css shows it only in tug; index.html's capture-phase click map must never list its id). Any tap in
// the game while held releases the hold, so a page that never sends resume can't freeze the game. Online is never
// held (tugFeedbackHold refuses).
//
// Shared names other files may use: atwFeedbackSiteLabel() ("overhill.games/beta" inside Leo's page on overhill.games,
// else ""; tug-log.js's site), window.ATWFeedback and window.DoorsFeedback (only when nothing else defined it).
// Console API (always defined, inside or outside the frame):
//   ATWFeedback.loadSave(input)  replay text, its object, or a whole report with a save string: parses it
//                                (tugReplayParse; a bad input throws a readable Error), warns on a build or pack
//                                mismatch, starts the replay match and returns a one-line summary
//   ATWFeedback.speed(x)         playback speed, clamped 0.25..16 (tugReplaySetSpeed); null when no replay plays
//   ATWFeedback.playOn()         play on past the report moment (tugReplayPlayOn); false when no replay plays
//   ATWFeedback.save()           this match's replay text (tugReplayExport), e.g. copy(ATWFeedback.save())
//   DoorsFeedback.loadSave(t)    the same as ATWFeedback.loadSave, for Leo's "Copy load command"
//   Each returns null or false when tug/tug-replay.js is missing.
//
// Known limits: the screenshot is the Pixi battle canvas only (the menus, the pause, quit and end cards, the status
// line and the DOM slot outlines are not in it; the state names the screen); no video; the in-game button lives only
// on the tug pause card. Every handler and the whole report build sit in try/catch; a failure logs one
// console.info("[feedback] ...") line (never console.error, so it can't feed the crash path) and the game goes on.
// Pull-out: delete this file and its script tag; tug-log.js's one call is typeof-guarded, and the CSS rule for
// #pause-report-btn then matches nothing.

const ATW_FEEDBACK_PREFIX = "doors-feedback/";    // Leo's Doors names; if Leo goes per game, this is the one change
const ATW_FEEDBACK_ORIGINS = ["https://www.overhill.games", "https://overhill.games"];
const ATW_FEEDBACK_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
const ATW_FEEDBACK_TYPE = /^([a-z0-9-]+-feedback\/)(capture|pause|resume)$/;
const ATW_FEEDBACK_MAX_ERRORS = 20;
const ATW_FEEDBACK_MAX_INPUTS = 50;
const ATW_FEEDBACK_MAX_CRASHES = 3;
const ATW_FEEDBACK_JPEG = 0.85;
const ATW_FEEDBACK_PAPER = "#efe3cc";             // the screenshot's fill when #game-screen has no background colour

let atwFeedbackOrigin = null;                     // the parent's origin, once known and allowed
let atwFeedbackPrefix = ATW_FEEDBACK_PREFIX;      // the prefix the page last used
let atwFeedbackBusy = false;                      // a report is being built
let atwFeedbackHeld = false;                      // tugFeedbackHold(true) took
const atwFeedbackErrors = [];                     // strings, oldest first
const atwFeedbackInputs = [];                     // { input, time: performance.now() }, oldest first
const atwFeedbackCrashSeen = [];                  // crash messages already reported this page load
let atwFeedbackButton = null;                     // #pause-report-btn, once added

function atwFeedbackNote(text, err) {
  try {
    console.info("[feedback] " + text + (err ? ": " + (err && err.message ? err.message : String(err)) : ""));
  } catch (e) {
    // nothing left to do
  }
}

function atwFeedbackAllowed(origin) {
  return typeof origin === "string" && (ATW_FEEDBACK_ORIGINS.indexOf(origin) >= 0 || ATW_FEEDBACK_LOCAL.test(origin));
}

// The one place the parent's origin becomes known (at load or on the first valid message); later calls do nothing.
function atwFeedbackLearnOrigin(origin) {
  try {
    if (atwFeedbackOrigin || !atwFeedbackAllowed(origin)) {
      return;
    }
    atwFeedbackOrigin = origin;
    atwFeedbackAddButton();
  } catch (err) {
    atwFeedbackNote("origin not kept", err);
  }
}

// "overhill.games/beta" when the game runs inside Leo's beta page on overhill.games, else "" (tug-log.js's site).
function atwFeedbackSiteLabel() {
  return atwFeedbackOrigin && ATW_FEEDBACK_ORIGINS.indexOf(atwFeedbackOrigin) >= 0 ? "overhill.games/beta" : "";
}

function atwFeedbackPost(message) {
  const targets = atwFeedbackOrigin ? [atwFeedbackOrigin] : ATW_FEEDBACK_ORIGINS;
  for (const origin of targets) {
    try {
      window.parent.postMessage(message, origin);
    } catch (err) {
      atwFeedbackNote("post to " + origin + " failed", err);
    }
  }
}

function atwFeedbackPushError(text) {
  try {
    atwFeedbackErrors.push(String(text));
    if (atwFeedbackErrors.length > ATW_FEEDBACK_MAX_ERRORS) {
      atwFeedbackErrors.shift();
    }
  } catch (err) {
    // never throw from the error path
  }
}

function atwFeedbackLogInput(input) {
  atwFeedbackInputs.push({ input, time: performance.now() });
  if (atwFeedbackInputs.length > ATW_FEEDBACK_MAX_INPUTS) {
    atwFeedbackInputs.shift();
  }
}

function atwFeedbackRecentInputs(now) {
  return atwFeedbackInputs.map(({ input, time }) => ({ input, secondsAgo: Math.round((now - time) / 100) / 10 }));
}

// m:ss, whole seconds rounded down (tug-mode.js's clock text).
function atwFeedbackClock(seconds) {
  const whole = Math.max(0, Math.floor((Number(seconds) || 0) + 1e-9));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

// One decimal at most (tug-mode.js's HP text).
function atwFeedbackNum(value) {
  return Math.round(Math.max(0, Number(value) || 0) * 10) / 10;
}

function atwFeedbackBattleDt() {
  return typeof ProtoSim !== "undefined" && ProtoSim && Number(ProtoSim.BATTLE_DT) > 0 ? Number(ProtoSim.BATTLE_DT) : 1 / 30;
}

// ---- the report's state ----

// One view snapshot side (tugState.snap.player or .ai; snapshotSide in sim.js) in readable form.
function atwFeedbackSide(S) {
  if (!S) {
    return null;
  }
  const turrets = (Array.isArray(S.towers) ? S.towers : []).map((t, i) => {
    if (!t) {
      const st = Array.isArray(S.slotStates) ? S.slotStates[i] : null;
      const left = Array.isArray(S.rubble) ? Number(S.rubble[i]) || 0 : 0;
      return st === "rubble" || left > 0 ? "rubble " + Math.ceil(left) + "s" : "empty";
    }
    const traits = {};
    if (t.traits && typeof t.traits === "object") {
      for (const kind of Object.keys(t.traits)) {
        if (Number(t.traits[kind]) > 0) {
          traits[kind] = t.traits[kind];
        }
      }
    }
    return {
      slot: (Number.isFinite(t.slot) ? t.slot : i) + 1,
      level: t.level,
      hp: atwFeedbackNum(t.hp) + "/" + atwFeedbackNum(t.maxHp),
      building: !!t.building,
      ready: t.ready === true,
      traits
    };
  });
  const mobs = {};
  for (const u of Array.isArray(S.units) ? S.units : []) {
    if (u && u.hp > 0) {
      mobs[u.defId] = (mobs[u.defId] || 0) + 1;
    }
  }
  return {
    gate: S.gate ? atwFeedbackNum(S.gate.hp) + "/" + atwFeedbackNum(S.gate.maxHp) : null,
    gold: Math.floor(Math.max(0, Number(S.gold) || 0) * 10 + 1e-9) / 10,
    turrets,
    mobs,
    queue: (Array.isArray(S.build) ? S.build : []).map((b) => b.defId)
  };
}

function atwFeedbackMatch() {
  if (typeof tugState === "undefined" || !tugState || !tugState.match) {
    return null;
  }
  const ts = tugState;
  const match = ts.match;
  const out = {};
  const errs = [];
  const part = (name, fn) => {
    try {
      out[name] = fn();
    } catch (err) {
      out[name] = null;
      errs.push(name + ": " + (err && err.message ? err.message : String(err)));
    }
  };
  const info = ts.logInfo || {};
  part("kind", () => info.kind || null);
  part("difficulty", () => info.difficulty || "");
  part("stage", () => info.stage || 0);
  part("skill", () => (info.skill === undefined ? null : info.skill));
  part("pack", () => info.pack || "");
  part("clock", () => atwFeedbackClock(match.clock));
  part("left", () => atwFeedbackClock(Math.max(0, (Number(match.tug.time.matchSeconds) || 0) - (Number(match.clock) || 0))));
  part("phase", () => match.phase);
  part("over", () => !!ts.over);
  part("result", () => {
    const r = match.result;
    if (!r) {
      return null;
    }
    const me = ts.mySide || "player";
    const winner = r.winner === me ? "you" : (r.winner === "player" || r.winner === "ai" ? "them" : "draw");
    return { winner, reason: r.reason === undefined ? null : r.reason };
  });
  part("you", () => atwFeedbackSide(ts.snap ? ts.snap.player : null));
  part("them", () => atwFeedbackSide(ts.snap ? ts.snap.ai : null));
  part("selected", () => (ts.selected && Number.isFinite(ts.selected.slot) ? "turret " + (ts.selected.slot + 1) : null));
  part("aggressive", () => (ts.hud ? ts.hud.hold : 0));
  part("online", () => (ts.net ? { role: ts.net.role || null, tick: ts.tick, desync: ts.desync === undefined ? null : ts.desync } : null));
  part("replay", () => {
    const rp = ts.replay;
    if (!rp) {
      return null;
    }
    return {
      tick: ts.tick,
      endTick: Number.isFinite(rp.endTick) ? rp.endTick : null,   // null once played on (Infinity)
      driftAt: rp.driftAt === undefined ? null : rp.driftAt,
      speed: rp.speed
    };
  });
  part("lastActions", () => (typeof tugReplayRecentActions === "function" ? tugReplayRecentActions(10) : []));
  if (errs.length) {
    out.stateError = errs.join("; ");
  }
  return out;
}

function atwFeedbackState() {
  const out = {};
  const errs = [];
  const part = (name, fn) => {
    try {
      out[name] = fn();
    } catch (err) {
      out[name] = null;
      errs.push(name + ": " + (err && err.message ? err.message : String(err)));
    }
  };
  const build = window.ATW_BUILD || {};
  part("game", () => "Tower Wars");
  part("build", () => build.label || "local (" + build.channel + ")");
  part("commit", () => build.commit || null);
  part("netBuild", () => (typeof TUG_NET_BUILD !== "undefined" ? TUG_NET_BUILD || null : null));
  part("screen", () => (typeof state !== "undefined" && state ? state.screen : null));
  part("paused", () => (typeof state !== "undefined" && state ? !!state.paused : false));
  part("player", () => (typeof tugLogPlayerId === "function" ? tugLogPlayerId() || null : null));
  part("frame", () => atwFeedbackOrigin || null);
  part("match", atwFeedbackMatch);
  if (out.match && out.match.stateError) {
    errs.push("match." + out.match.stateError);
  }
  if (errs.length) {
    out.stateError = errs.join("; ");
  }
  return out;
}

// ---- the report's other parts ----

function atwFeedbackSystem() {
  const info = {
    userAgent: navigator.userAgent,
    screen: window.screen.width + "x" + window.screen.height + " @" + window.devicePixelRatio + "x",
    viewport: window.innerWidth + "x" + window.innerHeight,
    touch: navigator.maxTouchPoints || 0,
    gpu: null,
    renderer: null,
    fps: null,
    memoryMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null
  };
  try {
    const app = typeof pixiState !== "undefined" && pixiState ? pixiState.app : null;
    const renderer = app ? app.renderer : null;
    if (renderer) {
      info.renderer = renderer.name || (renderer.type !== undefined ? String(renderer.type) : null);
      try {
        info.fps = app.ticker ? Math.round(app.ticker.FPS) : null;
      } catch (err) {
        info.fps = null;
      }
      const gl = renderer.gl;
      if (gl) {
        const debug = gl.getExtension("WEBGL_debug_renderer_info");
        info.gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      }
    }
  } catch (err) {
    // no WebGL renderer or no Pixi: gpu, renderer and fps stay as far as they got
  }
  return info;
}

function atwFeedbackSave() {
  try {
    return typeof tugReplayExport === "function" ? tugReplayExport() || null : null;
  } catch (err) {
    atwFeedbackNote("no save", err);
    return null;
  }
}

function atwFeedbackPaperColour() {
  try {
    const el = document.getElementById("game-screen");
    const bg = el ? getComputedStyle(el).backgroundColor : "";
    const transparent = !bg || bg === "transparent" || /^rgba\(.*,\s*0(\.0+)?\s*\)$/.test(bg);
    return transparent ? ATW_FEEDBACK_PAPER : bg;
  } catch (err) {
    return ATW_FEEDBACK_PAPER;
  }
}

// An opaque copy of a canvas-like source (the Pixi canvas is transparent where the DOM paper shows through, and JPEG
// would turn that black).
function atwFeedbackOpaque(source) {
  const w = Math.max(1, Math.round(source.width));
  const h = Math.max(1, Math.round(source.height));
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d");
  ctx.fillStyle = atwFeedbackPaperColour();
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return out;
}

function atwFeedbackDataUrlBlob(url) {
  const comma = url.indexOf(",");
  if (comma < 0 || url.slice(0, comma).indexOf("image/jpeg") < 0) {
    return null;
  }
  const bin = atob(url.slice(comma + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: "image/jpeg" });
}

// The battle canvas as a JPEG Blob, or null. The opaque canvas is made synchronously (so it matches the state taken
// in the same call); only the JPEG encode is async. Never rejects.
function atwFeedbackScreenshot() {
  let screenOk = false;
  try {
    screenOk = typeof state !== "undefined" && state && state.screen === "game"
      && typeof pixiState !== "undefined" && pixiState && pixiState.ready && pixiState.app && pixiState.app.renderer;
  } catch (err) {
    screenOk = false;
  }
  if (!screenOk) {
    return Promise.resolve(null);
  }
  const app = pixiState.app;
  let opaque = null;
  try {
    const extracted = app.renderer.extract.canvas({ target: app.stage, frame: app.screen });
    opaque = atwFeedbackOpaque(extracted);
  } catch (err) {
    atwFeedbackNote("extract failed, trying the canvas", err);
    opaque = null;
  }
  if (!opaque) {
    // Fallback: draw the stage and read the canvas in the same task (the WebGL buffer is only valid until then).
    try {
      app.renderer.render(app.stage);
      let url = null;
      try {
        url = atwFeedbackOpaque(app.canvas).toDataURL("image/jpeg", ATW_FEEDBACK_JPEG);
      } catch (err) {
        url = app.canvas.toDataURL("image/jpeg", ATW_FEEDBACK_JPEG);
      }
      return Promise.resolve(atwFeedbackDataUrlBlob(url));
    } catch (err) {
      atwFeedbackNote("no screenshot", err);
      return Promise.resolve(null);
    }
  }
  return new Promise((resolve) => {
    try {
      opaque.toBlob((blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          resolve(atwFeedbackDataUrlBlob(opaque.toDataURL("image/jpeg", ATW_FEEDBACK_JPEG)));
        } catch (err) {
          atwFeedbackNote("no screenshot", err);
          resolve(null);
        }
      }, "image/jpeg", ATW_FEEDBACK_JPEG);
    } catch (err) {
      atwFeedbackNote("no screenshot", err);
      resolve(null);
    }
  });
}

// ---- the report ----

// Starts a report; returns false (and sends nothing) while another is being built.
function atwFeedbackReport(reason, id, crash) {
  if (atwFeedbackBusy) {
    return false;
  }
  atwFeedbackBusy = true;
  atwFeedbackReportRun(reason, id === undefined ? null : id, crash || null);
  return true;
}

async function atwFeedbackReportRun(reason, id, crash) {
  try {
    const now = performance.now();
    let stateObj = null;
    try {
      stateObj = atwFeedbackState();
    } catch (err) {
      stateObj = { stateError: err && err.message ? err.message : String(err) };
    }
    const save = atwFeedbackSave();
    let inputs = [];
    try {
      inputs = atwFeedbackRecentInputs(now);
    } catch (err) {
      inputs = [];
    }
    let system = null;
    try {
      system = atwFeedbackSystem();
    } catch (err) {
      system = null;
    }
    const errors = atwFeedbackErrors.slice();
    const screenshot = await atwFeedbackScreenshot();
    atwFeedbackPost({
      type: atwFeedbackPrefix + "report",
      id,
      reason,
      screenshot,
      video: [],
      state: stateObj,
      save,
      inputs,
      system,
      errors,
      crash
    });
  } catch (err) {
    atwFeedbackNote("report not sent", err);
  } finally {
    atwFeedbackBusy = false;
  }
}

// ---- the frame's listeners ----

function atwFeedbackOnMessage(event) {
  try {
    if (event.source !== window.parent) {
      return;
    }
    const origin = event.origin;
    if (atwFeedbackOrigin ? origin !== atwFeedbackOrigin : !atwFeedbackAllowed(origin)) {
      return;
    }
    const data = event.data;
    if (!data || typeof data.type !== "string") {
      return;
    }
    const m = ATW_FEEDBACK_TYPE.exec(data.type);
    if (!m) {
      return;
    }
    atwFeedbackLearnOrigin(origin);
    atwFeedbackPrefix = m[1];
    if (m[2] === "capture") {
      atwFeedbackReport("request", data.id === undefined ? null : data.id, null);
    } else if (m[2] === "pause") {
      atwFeedbackHeld = typeof tugFeedbackHold === "function" ? !!tugFeedbackHold(true) : false;
    } else {
      atwFeedbackRelease();
    }
  } catch (err) {
    atwFeedbackNote("message not handled", err);
  }
}

function atwFeedbackRelease() {
  atwFeedbackHeld = false;
  if (typeof tugFeedbackHold === "function") {
    tugFeedbackHold(false);
  }
}

// "tap <x>,<y> <target>": frame px on the game screen (the slot row covers the safe frame exactly, as tug-mode.js
// reads it), page px elsewhere.
function atwFeedbackOnPointer(event) {
  try {
    if (atwFeedbackHeld) {
      atwFeedbackRelease();
    }
    let x = Math.round(event.pageX);
    let y = Math.round(event.pageY);
    try {
      if (typeof state !== "undefined" && state && state.screen === "game" && typeof playerSlotsEl !== "undefined" && playerSlotsEl
        && typeof LOGICAL_CANVAS_WIDTH !== "undefined" && typeof LOGICAL_CANVAS_HEIGHT !== "undefined") {
        const rect = playerSlotsEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          x = Math.round(((event.clientX - rect.left) / rect.width) * LOGICAL_CANVAS_WIDTH);
          y = Math.round(((event.clientY - rect.top) / rect.height) * LOGICAL_CANVAS_HEIGHT);
        }
      }
    } catch (err) {
      // page px then
    }
    let target = "page";
    const el = event.target && event.target.nodeType === 1 ? event.target : null;
    if (el) {
      const named = el.closest("button, [id]");
      if (el.tagName === "CANVAS") {
        target = "canvas";
      } else if (named && named.id) {
        target = "#" + named.id;
      } else if (named) {
        const withId = named.parentElement ? named.parentElement.closest("[id]") : null;
        target = withId ? "#" + withId.id : "page";
      }
    }
    atwFeedbackLogInput("tap " + x + "," + y + " " + target);
  } catch (err) {
    atwFeedbackNote("tap not logged", err);
  }
}

function atwFeedbackOnKeyLog(event) {
  try {
    if (event.repeat || event.key === "F8") {
      return;
    }
    atwFeedbackLogInput(event.code || event.key || "key");
  } catch (err) {
    atwFeedbackNote("key not logged", err);
  }
}

function atwFeedbackOnF8(event) {
  try {
    if (event.key !== "F8" || event.repeat) {
      return;
    }
    event.preventDefault();
    atwFeedbackReport("hotkey", null, null);
  } catch (err) {
    atwFeedbackNote("F8 not handled", err);
  }
}

function atwFeedbackOnError(event) {
  try {
    const message = String(event && event.message !== undefined ? event.message : "error");
    const file = event && event.filename ? String(event.filename) : "";
    const line = event && event.lineno ? event.lineno : 0;
    atwFeedbackPushError(message + " at " + file + ":" + line);
    const own = file && location.origin && location.origin !== "null" && file.indexOf(location.origin) === 0;
    if (!own || atwFeedbackCrashSeen.length >= ATW_FEEDBACK_MAX_CRASHES || atwFeedbackCrashSeen.indexOf(message) >= 0) {
      return;
    }
    const crash = {
      message,
      stack: event.error && event.error.stack ? String(event.error.stack) : null,
      source: file + ":" + line
    };
    if (atwFeedbackReport("crash", null, crash)) {
      atwFeedbackCrashSeen.push(message);
    }
  } catch (err) {
    atwFeedbackNote("error not captured", err);
  }
}

function atwFeedbackOnRejection(event) {
  try {
    const reason = event ? event.reason : undefined;
    atwFeedbackPushError("unhandled rejection: " + (reason && reason.stack ? reason.stack : String(reason)));
  } catch (err) {
    atwFeedbackNote("rejection not captured", err);
  }
}

// Doors' format: each argument's stack if it is an Error, else String, joined by spaces.
function atwFeedbackWrapConsole() {
  const original = console.error;
  console.error = function (...args) {
    try {
      atwFeedbackPushError(args.map((a) => (a instanceof Error ? a.stack : String(a))).join(" "));
    } catch (err) {
      // never block the real console
    }
    return original.apply(this, args);
  };
}

// The phone's way to report: a button under the tug pause card (styled and shown only in tug by jon-battle.css).
function atwFeedbackAddButton() {
  if (atwFeedbackButton) {
    return;
  }
  const overlay = document.getElementById("pause-overlay");
  if (!overlay) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        try {
          atwFeedbackAddButton();
        } catch (err) {
          atwFeedbackNote("no report button", err);
        }
      }, { once: true });
    }
    return;
  }
  const button = document.createElement("button");
  button.id = "pause-report-btn";
  button.className = "secondary";
  button.type = "button";
  button.textContent = "Report a bug";
  button.addEventListener("click", () => {
    try {
      atwFeedbackReport("hotkey", null, null);
    } catch (err) {
      atwFeedbackNote("button report failed", err);
    }
  });
  overlay.appendChild(button);
  atwFeedbackButton = button;
}

function atwFeedbackReady() {
  try {
    atwFeedbackPost({ type: atwFeedbackPrefix + "ready" });
  } catch (err) {
    atwFeedbackNote("ready not sent", err);
  }
}

// Frame only: the parent's origin, the listeners, the console.error wrapper and `ready` on load.
function atwFeedbackInit() {
  let framed = false;
  try {
    framed = window.parent !== window;
  } catch (err) {
    framed = false;
  }
  if (!framed) {
    return;
  }
  let candidate = null;
  try {
    const ancestors = location.ancestorOrigins;
    if (ancestors && ancestors.length) {
      candidate = ancestors[0];
    } else if (document.referrer) {
      candidate = new URL(document.referrer).origin;
    }
  } catch (err) {
    candidate = null;
  }
  if (candidate) {
    atwFeedbackLearnOrigin(candidate);
  }
  window.addEventListener("message", atwFeedbackOnMessage);
  window.addEventListener("error", atwFeedbackOnError);
  window.addEventListener("unhandledrejection", atwFeedbackOnRejection);
  window.addEventListener("pointerdown", atwFeedbackOnPointer, { capture: true, passive: true });
  window.addEventListener("keydown", atwFeedbackOnKeyLog, { capture: true, passive: true });
  document.addEventListener("keydown", atwFeedbackOnF8);
  atwFeedbackWrapConsole();
  if (document.readyState === "complete") {
    atwFeedbackReady();
  } else {
    window.addEventListener("load", atwFeedbackReady, { once: true });
  }
}

// ---- the console API (always defined) ----

function atwFeedbackBuildChecks(record) {
  try {
    const build = window.ATW_BUILD || {};
    const theirs = record && record.build ? record.build.commit || "" : "";
    const ours = build.commit || "";
    if (theirs && ours && theirs !== ours) {
      console.warn("[feedback] this replay is from " + theirs + ", this build is " + ours + ": it may drift");
    } else if (theirs && !ours) {
      console.warn("[feedback] local build: can't confirm it matches " + theirs);
    }
    const pack = record && record.info ? record.info.pack || "" : "";
    const active = typeof activeArtPackId === "string" ? activeArtPackId : "";
    if (pack && active && pack !== active) {
      console.info("[feedback] the tester played on the " + pack + " pack (this game has " + active
        + "): pick " + pack + " on the Art screen for the same picture");
    }
  } catch (err) {
    atwFeedbackNote("build check skipped", err);
  }
}

// Set on window only (no top-level binding), so nothing else can collide with the name.
window.ATWFeedback = {
  // input: the replay text, its object, or a whole report with a save string. Throws a readable Error on a bad input.
  loadSave(input) {
    if (typeof tugReplayParse !== "function") {
      atwFeedbackNote("replays need tug/tug-replay.js");
      return null;
    }
    const record = tugReplayParse(input);
    if (typeof window.startNewMatch !== "function") {
      atwFeedbackNote("the game isn't loaded: no startNewMatch");
      return null;
    }
    atwFeedbackBuildChecks(record);
    window.startNewMatch({ mode: "tug", replay: record });
    const info = record.info || {};
    const commit = record.build && record.build.commit ? record.build.commit : "local";
    const n = Array.isArray(record.actions) ? record.actions.length : 0;
    return "Replay loaded: " + (info.kind || "solo") + " match from build " + commit + ", " + n + " actions, stops at "
      + atwFeedbackClock((Number(record.endTick) || 0) * atwFeedbackBattleDt()) + ".";
  },
  speed(x) {
    return typeof tugReplaySetSpeed === "function" ? tugReplaySetSpeed(Number(x)) : null;
  },
  playOn() {
    return typeof tugReplayPlayOn === "function" ? !!tugReplayPlayOn() : false;
  },
  save() {
    return typeof tugReplayExport === "function" ? tugReplayExport() : null;
  }
};

if (typeof window.DoorsFeedback === "undefined") {
  window.DoorsFeedback = { loadSave: (t) => window.ATWFeedback.loadSave(t) };
}

try {
  atwFeedbackInit();
} catch (err) {
  atwFeedbackNote("bridge not started", err);
}
