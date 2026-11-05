// Line Tower Wars runtime, tug mode replays: records a tug match (seed, rules, every sim action with its step number,
// hash checkpoints), turns it into the replay text a beta report carries in its save slot, reads that text back, and
// plays it in the real game by applying the recorded actions at their steps. A tug match is exactly reproducible (the
// sim draws only from its seeded mulberry32, steps a fixed 1/30 s, and the bot thinks on the sim clock with match.rng),
// so the seed plus the actions replays the whole match, the AI's moves included, in about 10 KB. Plan
// .plans/ltw-beta-report-bridge.md (2026-11-04).
// A classic script sharing the game's global scope, loaded after tug/tug-log.js and before 20-main.js. It reads
// tugState (tug-mode.js), ProtoSim (sim.js), updateStatus (12-rounds.js), window.ATW_BUILD and TUG_NET_BUILD (tug-net.js),
// every outside name behind typeof. It never throws into the frame loop: every function tug-mode.js calls from the frame
// or lockstep loop (tugReplayNote, tugReplayNoteHash, tugReplayApplyDue, tugReplayCheckHash, tugReplayKeep) wraps its
// whole body in try/catch and logs one console.info("[tug-replay] ...") line (the first TUG_REPLAY_ERROR_LOGS per
// match), because a throw inside tugModeNetSteps, after tug-net.js has taken that tick's inputs out of its store, would
// lose the rest of them and desync the match. Nothing here draws Math.random, Date.now or performance.now (Date only
// stamps startedAt), so a playback follows the sim alone. Pull-out: delete this file and its script tag; every call into
// it (tug-mode.js, 00-feedback.js) is typeof-guarded, so the game plays and reports without replays.
//
// Called by tug-mode.js:
//   tugReplayStartLog(seed, rulesCopy, mySide, online, info) -> the recorder (tugState.replayLog), live matches only
//   tugReplayNote(k, side, a, ok)     right after each sim action call (solo: tugQueueMob, tugCancelQueued, tugSlotTap's
//                                     placeTower, tugPickOffer; online: tugModeApplyInput, both roles in applied order)
//   tugReplayNoteHash(tick, hash)     every TUG_MODE_HASH_EVERY ticks after the step (online: the hash tugNetReportHash gets)
//   tugReplayKeep()                   tugEndMatch, before tugState is dropped: tugReplayLast = this match's record
//   tugReplayBeginPlayback(record)    tugStartMatch with options.replay -> the playback state (tugState.replay), or null
//   tugReplayApplyDue(match)          during playback, first in each step of the solo loop: that tick's recorded actions
//   tugReplayCheckHash(tick, hash)    during playback, every TUG_MODE_HASH_EVERY ticks after the step: the drift check
//   tugReplayStatus(text)             the status line plus one console line
// Called by 00-feedback.js: tugReplayExport(), tugReplayParse(input), tugReplayRecentActions(n), tugReplaySetSpeed(x),
// tugReplayPlayOn(); tugReplayLast is the last ended live match's record (or null).
//
// The recorder (tugState.replayLog): { seed, rules, mySide, online, info, startedAt, build, actions: [], hashes: [],
//   truncated }. Only a live match records (tugState.replayLog set, tugState.replay null).
// The playback state (tugState.replay): { record (the normalised record), cursor (index of the next action), hashAt (Map
//   tick -> recorded hash), speed (0.25..16), endTick (the report moment; Infinity after tugReplayPlayOn), atMoment (true
//   while stopped there), driftAt (null, or the tick the first hash differed), online (record.online: no bot thinks) }.
//
// The replay text (tugReplayExport: JSON.stringify of this object; tugReplayParse reads it back):
//   { kind: "atw-replay", v: 1,
//     build: { commit, label, channel (window.ATW_BUILD's, or null), net (TUG_NET_BUILD, or null) },
//     startedAt: the ISO time the match started,
//     seed: the seed tugStartMatch gave ProtoSim.createMatch,
//     rules: a JSON copy of the rules object tugStartMatch gave ProtoSim.createMatch, taken before the call,
//     mySide: "player" | "ai" (my sim side: player solo and host, ai guest), online: bool,
//     info: tugState.logInfo's { kind, difficulty, stage, skill, pack },
//     actions: [[tick, side, k, a, ok], ...] every sim action in applied order. tick: tugState.tick when it was applied
//       (the steps taken so far; it went in before that tick's bot think and step), side: the sim side, k: "mob" |
//       "cancel" | "tower" | "pick", a: the mob id | queue index | slot | { slot, kind } (a JSON copy; undefined is null),
//       ok: 1 | 0 (the sim's answer). Selection taps and taps tugModeCanAct refused touch no sim state and are not here.
//     hashes: [[tick, tugModeHash], ...] every TUG_MODE_HASH_EVERY ticks,
//     endTick: tugState.tick at export (the report moment), over: bool, result: null | { winner (a sim side or "draw"),
//     reason }, clock: match.clock at export, truncated: bool (past TUG_REPLAY_MAX_ACTIONS; such a replay can't be played) }
// Playback (tug-mode.js's solo loop, while tugState.replay is set), each step in the live order: tugReplayApplyDue
// applies every action with t === tugState.tick through the same ProtoSim call live play made; at endTick the replay
// stops (atMoment) before the bot's think and the step; otherwise the bot thinks if due (solo records only), the sim
// steps and tick += 1. A tap happens between frames, at a step boundary, before the next frame's think check and step,
// and online inputs are applied before their tick's step, so this order is the one the match was played in. The first
// recorded hash that differs sets driftAt and says so once (a different JavaScript engine can round Math.hypot, pow,
// sin or cos differently; the same engine should never drift).

const TUG_REPLAY_KIND = "atw-replay";
const TUG_REPLAY_VERSION = 1;
const TUG_REPLAY_MAX_ACTIONS = 20000;           // a whole match is a few hundred; past this the recorder stops (truncated)
const TUG_REPLAY_KINDS = ["mob", "cancel", "tower", "pick"];
const TUG_REPLAY_SPEED_MIN = 0.25;              // tugReplaySetSpeed's clamp
const TUG_REPLAY_SPEED_MAX = 16;
const TUG_REPLAY_ERROR_LOGS = 5;                // caught failures logged per match (then silent), so a broken hook can't flood the console

let tugReplayLast = null;       // the last ended live match's record (tugReplayKeep), for a report after the match
let tugReplayErrorCount = 0;    // caught failures this match (reset by tugReplayStartLog and tugReplayBeginPlayback)

// ------------------------------------------------------------------------------------------------- helpers

// tugState, or null when tug-mode.js is missing or no match runs.
function tugReplayTug() {
  return typeof tugState !== "undefined" && tugState ? tugState : null;
}

// The recorder of the running live match, or null (no match, no recorder, or a playback).
function tugReplayLiveLog() {
  const ts = tugReplayTug();
  return ts && ts.replayLog && !ts.replay ? ts.replayLog : null;
}

// The playback state while a replay plays (not yet over), else null.
function tugReplayPlaying() {
  const ts = tugReplayTug();
  return ts && ts.replay && !ts.over ? ts.replay : null;
}

// One console line for a caught failure, the first TUG_REPLAY_ERROR_LOGS per match.
function tugReplayFail(what, err) {
  tugReplayErrorCount += 1;
  if (tugReplayErrorCount <= TUG_REPLAY_ERROR_LOGS) {
    console.info(`[tug-replay] ${what}: ${err && err.message ? err.message : String(err)}`);
  }
}

// A JSON copy (undefined, a function or anything JSON can't hold becomes null, as JSON.stringify drops it).
function tugReplayCopy(v) {
  const text = JSON.stringify(v);
  return text === undefined ? null : JSON.parse(text);
}

function tugReplayIsObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

// m:ss of a tick count (elapsed sim time), rounded down.
function tugReplayClock(tick) {
  const dt = typeof ProtoSim !== "undefined" && ProtoSim && ProtoSim.BATTLE_DT > 0 ? ProtoSim.BATTLE_DT : 1 / 30;
  const whole = Math.max(0, Math.floor((Number(tick) || 0) * dt + 1e-9));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// The status line (updateStatus, 12-rounds.js) and one console line. Never throws.
function tugReplayStatus(text) {
  try {
    if (typeof updateStatus === "function") {
      updateStatus(text);
    }
    console.info("[tug-replay] " + text);
  } catch (err) {
    tugReplayFail("status line failed", err);
  }
}

// ---------------------------------------------------------------------------------------------- recording

// The recorder for a live match (tugStartMatch keeps it in tugState.replayLog). rulesCopy is already a JSON copy taken
// before createMatch; info (tugState.logInfo) is copied here. null if anything fails (the match then runs unrecorded).
function tugReplayStartLog(seed, rulesCopy, mySide, online, info) {
  try {
    tugReplayErrorCount = 0;
    const b = typeof window !== "undefined" && window.ATW_BUILD && typeof window.ATW_BUILD === "object" ? window.ATW_BUILD : {};
    const str = (v) => (typeof v === "string" && v ? v : null);
    return {
      seed,
      rules: rulesCopy,
      mySide,
      online: !!online,
      info: tugReplayCopy(info || {}),
      startedAt: new Date().toISOString(), // the only clock read here: a label, never used by playback
      build: {
        commit: str(b.commit),
        label: str(b.label),
        channel: str(b.channel),
        net: typeof TUG_NET_BUILD === "string" ? TUG_NET_BUILD : null
      },
      actions: [],
      hashes: [],
      truncated: false
    };
  } catch (err) {
    tugReplayFail("recording not started", err);
    return null;
  }
}

// One sim action, right after its ProtoSim call: [tugState.tick, side, k, a copy, ok]. Only while a live match records.
function tugReplayNote(k, side, a, ok) {
  try {
    const log = tugReplayLiveLog();
    if (!log || log.truncated) {
      return;
    }
    if (log.actions.length >= TUG_REPLAY_MAX_ACTIONS) {
      log.truncated = true;
      console.info(`[tug-replay] recording stopped after ${TUG_REPLAY_MAX_ACTIONS} actions: this match's replay can't be played`);
      return;
    }
    log.actions.push([tugReplayTug().tick, side, k, a === undefined ? null : tugReplayCopy(a), ok ? 1 : 0]);
  } catch (err) {
    tugReplayFail("an action was not recorded", err);
  }
}

// A hash checkpoint after a step: [tick, hash]. Only while a live match records.
function tugReplayNoteHash(tick, hash) {
  try {
    const log = tugReplayLiveLog();
    if (!log || log.truncated) {
      return;
    }
    log.hashes.push([tick, hash >>> 0]);
  } catch (err) {
    tugReplayFail("a hash was not recorded", err);
  }
}

// The export object for the running live match (see the header), or null (no match, no recorder, or a playback).
function tugReplayRecord() {
  const log = tugReplayLiveLog();
  const ts = tugReplayTug();
  if (!log || !ts.match) {
    return null;
  }
  const match = ts.match;
  const over = !!ts.over || match.phase === "over";
  const res = over && match.result ? { winner: match.result.winner, reason: match.result.reason } : null;
  return {
    kind: TUG_REPLAY_KIND,
    v: TUG_REPLAY_VERSION,
    build: Object.assign({}, log.build),
    startedAt: log.startedAt,
    seed: log.seed,
    rules: log.rules,
    mySide: log.mySide,
    online: log.online,
    info: log.info,
    actions: log.actions.slice(),
    hashes: log.hashes.slice(),
    endTick: ts.tick,
    over,
    result: res,
    clock: match.clock,
    truncated: !!log.truncated
  };
}

// tugEndMatch: the ending live match's record becomes tugReplayLast (a report after the match still carries it). A
// playback has no record, so the last live match stays.
function tugReplayKeep() {
  try {
    const rec = tugReplayRecord();
    if (rec) {
      tugReplayLast = rec;
    }
  } catch (err) {
    tugReplayFail("the match's record was not kept", err);
  }
}

// The replay text for the running live match, else the last ended one, else null.
function tugReplayExport() {
  try {
    const rec = tugReplayRecord() || tugReplayLast;
    return rec ? JSON.stringify(rec) : null;
  } catch (err) {
    tugReplayFail("export failed", err);
    return null;
  }
}

// -------------------------------------------------------------------------------------------------- reading

// input: the replay text, its object, or a report (its JSON text or its object) whose save holds the replay text.
// Returns a normalised copy (the header's format, every field present); throws Error("Not a Tower Wars replay: ...").
function tugReplayParse(input) {
  const bad = (what) => new Error(`Not a Tower Wars replay: ${what}`);
  try {
    const fromText = (text) => {
      try {
        return JSON.parse(text);
      } catch (err) {
        throw bad("the text is not JSON");
      }
    };
    let src = typeof input === "string" ? fromText(input) : input;
    if (tugReplayIsObject(src) && src.kind !== TUG_REPLAY_KIND && "save" in src) {
      // a whole report: Leo's admin panel or the local test page; the save slot holds the replay text
      if (typeof src.save === "string") {
        src = fromText(src.save);
      } else if (tugReplayIsObject(src.save)) {
        src = src.save;
      } else {
        throw bad("the report has no save");
      }
    }
    if (!tugReplayIsObject(src)) {
      throw bad("expected the replay text, its object, or a report with a save");
    }
    const r = tugReplayCopy(src); // a fresh copy: nothing below shares the caller's objects
    if (r.kind !== TUG_REPLAY_KIND) {
      throw bad(`kind is ${JSON.stringify(r.kind)}, not "${TUG_REPLAY_KIND}"`);
    }
    if (r.v !== TUG_REPLAY_VERSION) {
      throw bad(`version ${JSON.stringify(r.v)}; this build reads version ${TUG_REPLAY_VERSION}`);
    }
    if (r.truncated === true) {
      throw bad(`the recording stopped after ${TUG_REPLAY_MAX_ACTIONS} actions, so it can't replay the match`);
    }
    if (typeof r.seed !== "number" || !Number.isFinite(r.seed)) {
      throw bad("no seed");
    }
    if (!tugReplayIsObject(r.rules) || r.rules.mode !== "tug") {
      throw bad("the rules are not a tug match's");
    }
    if (r.mySide !== "player" && r.mySide !== "ai") {
      throw bad(`mySide is ${JSON.stringify(r.mySide)}`);
    }
    if (typeof r.online !== "boolean") {
      throw bad("online is not true or false");
    }
    if (!Array.isArray(r.actions)) {
      throw bad("no actions list");
    }
    let prev = 0;
    const actions = r.actions.map((e, i) => {
      if (!Array.isArray(e) || e.length !== 5) {
        throw bad(`action ${i} is not [tick, side, kind, arg, ok]`);
      }
      const [t, s, k, a, ok] = e;
      if (!Number.isInteger(t) || t < 0) {
        throw bad(`action ${i} has tick ${JSON.stringify(t)}`);
      }
      if (t < prev) {
        throw bad(`action ${i} (tick ${t}) comes before the tick of the one ahead of it (${prev})`);
      }
      if (s !== "player" && s !== "ai") {
        throw bad(`action ${i} has side ${JSON.stringify(s)}`);
      }
      if (TUG_REPLAY_KINDS.indexOf(k) < 0) {
        throw bad(`action ${i} has kind ${JSON.stringify(k)}`);
      }
      prev = t;
      return [t, s, k, a === undefined ? null : a, ok ? 1 : 0];
    });
    if (!Array.isArray(r.hashes)) {
      throw bad("no hashes list");
    }
    const hashes = r.hashes.map((e, i) => {
      if (!Array.isArray(e) || e.length !== 2 || !Number.isInteger(e[0]) || e[0] < 0 || !Number.isInteger(e[1])) {
        throw bad(`hash ${i} is not [tick, hash]`);
      }
      return [e[0], e[1] >>> 0];
    });
    if (!Number.isInteger(r.endTick) || r.endTick < 0) {
      throw bad(`endTick is ${JSON.stringify(r.endTick)}`);
    }
    const str = (v) => (typeof v === "string" && v ? v : null);
    const b = tugReplayIsObject(r.build) ? r.build : {};
    const info = tugReplayIsObject(r.info) ? r.info : {};
    const stage = Number(info.stage);
    const result = tugReplayIsObject(r.result)
      ? { winner: typeof r.result.winner === "string" ? r.result.winner : null, reason: typeof r.result.reason === "string" ? r.result.reason : null }
      : null;
    return {
      kind: TUG_REPLAY_KIND,
      v: TUG_REPLAY_VERSION,
      build: { commit: str(b.commit), label: str(b.label), channel: str(b.channel), net: str(b.net) },
      startedAt: str(r.startedAt),
      seed: r.seed,
      rules: r.rules,
      mySide: r.mySide,
      online: r.online,
      info: {
        kind: typeof info.kind === "string" && info.kind ? info.kind : (r.online ? "online" : "solo"),
        difficulty: typeof info.difficulty === "string" ? info.difficulty : "",
        stage: Number.isFinite(stage) ? Math.max(0, Math.floor(stage)) : 0,
        skill: Number.isFinite(info.skill) ? info.skill : null,
        pack: typeof info.pack === "string" ? info.pack : ""
      },
      actions,
      hashes,
      endTick: r.endTick,
      over: r.over === true,
      result,
      clock: typeof r.clock === "number" && Number.isFinite(r.clock) ? r.clock : null,
      truncated: false
    };
  } catch (err) {
    if (err && typeof err.message === "string" && err.message.indexOf("Not a Tower Wars replay: ") === 0) {
      throw err;
    }
    throw bad(err && err.message ? err.message : String(err));
  }
}

// --------------------------------------------------------------------------------------------------- playback

// tugStartMatch with options.replay: the playback state (see the header) from a fresh normalised copy of the record,
// so a record handed in directly is checked too. null (one console line) when it isn't a replay.
function tugReplayBeginPlayback(record) {
  try {
    const rec = tugReplayParse(record);
    const hashAt = new Map();
    for (const [t, h] of rec.hashes) {
      hashAt.set(t, h);
    }
    tugReplayErrorCount = 0;
    return { record: rec, cursor: 0, hashAt, speed: 1, endTick: rec.endTick, atMoment: false, driftAt: null, online: rec.online };
  } catch (err) {
    console.info(`[tug-replay] the replay can't start: ${err && err.message ? err.message : String(err)}`);
    return null;
  }
}

// First in each step of the playback loop: every recorded action with t === tugState.tick, in recorded order, through
// the same ProtoSim call live play made (pick normalised as tugModeApplyInput does, so a malformed pick replays as it
// was played). Then, at endTick, the replay stops at the report moment (atMoment) and says so once.
function tugReplayApplyDue(match) {
  try {
    const ts = tugReplayTug();
    const rp = ts ? ts.replay : null;
    if (!rp || !match || typeof ProtoSim === "undefined") {
      return;
    }
    const actions = rp.record.actions;
    const tick = ts.tick;
    while (rp.cursor < actions.length && actions[rp.cursor][0] <= tick) {
      const [t, s, k, a] = actions[rp.cursor];
      rp.cursor += 1;
      if (t < tick) {
        console.warn(`[tug-replay] the action at tick ${t} (${k}) came too late, at tick ${tick}: skipped`);
        continue;
      }
      try {
        if (k === "mob") {
          ProtoSim.queueMob(match, s, a);
        } else if (k === "cancel") {
          ProtoSim.cancelMob(match, s, a);
        } else if (k === "tower") {
          ProtoSim.placeTower(match, s, a);
        } else if (k === "pick") {
          const pick = a && typeof a === "object" ? a : {};
          ProtoSim.pickUpgrade(match, s, pick.slot, pick.kind);
        }
      } catch (err) {
        console.error(`[tug-replay] the action at tick ${t} (${k}) failed`, err);
      }
    }
    if (!rp.atMoment && tick >= rp.endTick) {
      rp.atMoment = true;
      const drift = rp.driftAt !== null ? ` It drifted at ${tugReplayClock(rp.driftAt)}: it may not match what the tester saw.` : "";
      tugReplayStatus(`Replay: the report moment (${tugReplayClock(tick)}). ATWFeedback.playOn() plays on.${drift}`);
    }
  } catch (err) {
    tugReplayFail("applying the recorded actions failed", err);
  }
}

// Every TUG_MODE_HASH_EVERY ticks during playback: the first recorded hash that differs sets driftAt, warns once in
// the console and says so in the status line. Ticks without a recorded hash (past the report moment) are not checked.
function tugReplayCheckHash(tick, hash) {
  try {
    const rp = tugReplayPlaying();
    if (!rp || rp.driftAt !== null || !rp.hashAt) {
      return;
    }
    const want = rp.hashAt.get(tick);
    if (want === undefined || want === (hash >>> 0)) {
      return;
    }
    rp.driftAt = tick;
    console.warn(`[tug-replay] drift at tick ${tick} (${tugReplayClock(tick)}): hash ${hash >>> 0}, recorded ${want}`);
    tugReplayStatus(`Replay drifted at ${tugReplayClock(tick)}: from here on it may not match what the tester saw.`);
  } catch (err) {
    tugReplayFail("the drift check failed", err);
  }
}

// ATWFeedback.speed(x): while a replay plays, x clamped to 0.25..16 becomes the playback speed and is returned (a
// non-number leaves it as it was); null when no replay plays.
function tugReplaySetSpeed(x) {
  try {
    const rp = tugReplayPlaying();
    if (!rp) {
      return null;
    }
    const n = Number(x);
    if (Number.isFinite(n)) {
      rp.speed = Math.min(TUG_REPLAY_SPEED_MAX, Math.max(TUG_REPLAY_SPEED_MIN, n));
    }
    return rp.speed;
  } catch (err) {
    tugReplayFail("speed not set", err);
    return null;
  }
}

// ATWFeedback.playOn(): while a replay plays, the stop at the report moment goes away (endTick Infinity) and the
// accumulator restarts, so playing on doesn't jump. The tester's side then stays idle while the bot plays on. true, or
// false when no replay plays.
function tugReplayPlayOn() {
  try {
    const rp = tugReplayPlaying();
    if (!rp) {
      return false;
    }
    rp.atMoment = false;
    rp.endTick = Infinity;
    tugReplayTug().acc = 0;
    tugReplayStatus("Replay: playing on; the tester's side stays idle after the report moment.");
    return true;
  } catch (err) {
    tugReplayFail("play on failed", err);
    return false;
  }
}

// The last n actions as "<m:ss> <you|them> <verb>[ (refused)]" ("1:20 you queue runner", "1:22 you pick range on
// turret 1 (refused)"), oldest first: the recorder's, or during playback the record's up to the cursor; [] when none.
function tugReplayRecentActions(n) {
  try {
    const ts = tugReplayTug();
    if (!ts) {
      return [];
    }
    let list = null;
    let end = 0;
    if (ts.replay && ts.replay.record) {
      list = ts.replay.record.actions;
      end = Math.min(ts.replay.cursor, list.length);
    } else if (ts.replayLog) {
      list = ts.replayLog.actions;
      end = list.length;
    }
    if (!list || end <= 0) {
      return [];
    }
    const count = Number.isInteger(n) && n > 0 ? n : 10;
    const out = [];
    for (let i = Math.max(0, end - count); i < end; i += 1) {
      out.push(tugReplayActionText(list[i], ts.mySide));
    }
    return out;
  } catch (err) {
    return [];
  }
}

// One action as a line for a report (sim slots and queue indexes shown from 1, as the dock does).
function tugReplayActionText(e, mySide) {
  const [t, s, k, a, ok] = e;
  const num = (v) => (Number.isInteger(v) ? String(v + 1) : String(v));
  let verb;
  if (k === "mob") {
    verb = `queue ${a}`;
  } else if (k === "cancel") {
    verb = `cancel queue #${num(a)}`;
  } else if (k === "tower") {
    verb = `build turret ${num(a)}`;
  } else {
    const pick = a && typeof a === "object" ? a : {};
    verb = `pick ${pick.kind} on turret ${num(pick.slot)}`;
  }
  return `${tugReplayClock(t)} ${s === mySide ? "you" : "them"} ${verb}${ok ? "" : " (refused)"}`;
}
