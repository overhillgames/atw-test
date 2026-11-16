// Line Tower Wars runtime, part 09a: the menu feel layer (sounds, press and refusal classes, slider ticks, Gauntlet stamp).
// Added 2026-11-09 with plan .plans/ltw-feel-tuning-menus.md step 4. Classic script sharing the one global scope:
// index.html loads it right after game/09-menu.js. Private names start with menuFeel / MENU_FEEL.
//
// What it does: makes the title screen, the option screens, the records, the Gauntlet map and the DOM cards of the game
// screen (end card, pause card, quit card, the online search card) answer a tap. A press squashes the element, a refused
// pick shakes and thuds, every button clicks, a slider ticks higher as its value rises, a screen change rustles like a
// page, starting a match drums, and a Gauntlet stage just cleared stamps onto the map.
//
// The contract:
//   MENU_FEEL                               the one tuning list below (switch sounds or presses off, change timings).
//   menuFeelScreenChanged(previous, screen) 09-menu.js's setScreen calls it last, behind a typeof guard.
//   menuFeelGauntletRefreshed()             08-gauntlet.js's refreshGauntletUI calls it last, behind a typeof guard.
//   Classes it sets, which theme/jon-feel.css animates:
//     feel-press   the pressed button, option card or Gauntlet marker, for MENU_FEEL.pressMs
//     feel-nope    a refused option card or Gauntlet marker, for MENU_FEEL.nopeMs
//     feel-swap    #menu-screen, for MENU_FEEL.swapMs after Play Match or Back swaps the dock buttons
//     feel-stamp   the .gauntlet-marker of the stage just cleared, re-applied on every map redraw inside
//                  MENU_FEEL.stampMs, with the inline custom property --feel-skip (minus the milliseconds already
//                  played) so the stamp carries on instead of restarting when innerHTML rebuilds the markers
//   Sounds it plays from TUG_SFX (tug/tug-sfx.js) through tugSfx: uiTap, uiBack, uiSelect, uiTick, uiPage, uiStart,
//   uiStamp, uiStep and nope.
//
// Why the listeners sit on window in the capture phase: index.html's inline click map listens on document in the capture
// phase and stops propagation for most menu buttons, and 20-main.js's end-card guard does the same inside the end card.
// A listener on document or lower would never hear those clicks; window's capture phase runs before both. So this file
// checks the end-card guard itself, and it never calls preventDefault or stops propagation: it only listens.
//
// Every outside name (tugSfx, triggerPlacementHaptic, matchEndGuardActive, matchEndOverlayEl, gauntletProgress,
// getGauntletSelectedStage, state, menuScreenEl) is read at event time behind a typeof guard, and every listener and hook
// body is wrapped in try/catch (the first error is logged once, then it stays quiet): a feel bug must never stop a button
// working. No randomness is used anywhere. The game runs unchanged without this file: delete it and its script tag and
// the two hook lines do nothing.

// -------------------------------------------------------------------------------------------------
// Tuning
// -------------------------------------------------------------------------------------------------

// Times in milliseconds. softGain scales the soft knock for a tap on what is already picked.
const MENU_FEEL = { sounds: true, press: true, pressMs: 240, nopeMs: 320, swapMs: 320, stampMs: 700, arriveMs: 820, tickSteps: 10, softGain: 0.5, haptics: { start: true, stamp: true } };

// What a press or a click is about: the nearest of these around the event target.
const MENU_FEEL_TARGETS = "button, .art-pack-option, .music-pack-option, .gauntlet-marker";
// Links inside the art and music cards: neither a press nor a sound.
const MENU_FEEL_LINKS = ".artist-social-link, .music-composer-link";
const MENU_FEEL_OPTION_CARDS = ".difficulty-option, .art-pack-option, .music-pack-option";
const MENU_FEEL_BACK_BUTTONS = ".options-back-btn, #menu-back-btn, #gauntlet-back-btn, #records-back-btn, #how-to-play-back-btn, #matchmaking-cancel-btn, #quit-cancel-btn, #pause-menu-btn, #match-home-btn";

// -------------------------------------------------------------------------------------------------
// State (touched only inside functions)
// -------------------------------------------------------------------------------------------------

let menuFeelErrorLogged = false;
let menuFeelClassTimers = null; // className -> WeakMap(element -> timer id), made on first use
let menuFeelFrontierSeen = null; // the highest Gauntlet frontier already shown on the map
let menuFeelStamp = null; // { stage, t0 } of the stage stamping now
let menuFeelArriveTimer = 0; // the pending knock when the orb lands

// -------------------------------------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------------------------------------

function menuFeelReport(err) {
  if (menuFeelErrorLogged) {
    return;
  }
  menuFeelErrorLogged = true;
  try {
    if (typeof console !== "undefined" && typeof console.error === "function") {
      console.error("[menu-feel] a menu feel effect failed; the menus work as before", err);
    }
  } catch (ignored) {
    // nothing to log to
  }
}

function menuFeelNow() {
  return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}

function menuFeelSfx(id, opts) {
  if (!MENU_FEEL.sounds || typeof tugSfx !== "function") {
    return;
  }
  tugSfx(id, opts);
}

// A vibration through 05-layout.js; its promise's rejection is swallowed.
function menuFeelHaptic(type) {
  if (typeof triggerPlacementHaptic !== "function") {
    return;
  }
  try {
    const p = triggerPlacementHaptic(type);
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
  } catch (err) {
    // no vibration
  }
}

function menuFeelOnScreen(screen) {
  return typeof state !== "undefined" && Boolean(state) && state.screen === screen;
}

// The event target as an Element (a text node gives its parent), or null.
function menuFeelElement(target) {
  let el = target || null;
  if (el && el.nodeType !== 1) {
    el = el.parentElement || null;
  }
  return el && typeof el.closest === "function" ? el : null;
}

// True while 20-main.js's end-card guard swallows clicks inside the end card and `el` is inside it.
function menuFeelGuarded(el) {
  if (typeof matchEndGuardActive !== "function" || typeof matchEndOverlayEl === "undefined" || !matchEndOverlayEl) {
    return false;
  }
  return matchEndOverlayEl.contains(el) && Boolean(matchEndGuardActive());
}

// Adds `className` to `el` for `ms`, restarting it when it is already on (remove, a reflow, add). A second flash on the
// same element replaces the first one's timer. Removing a class from an element that has left the page is harmless.
function menuFeelFlash(el, className, ms) {
  if (!menuFeelClassTimers) {
    menuFeelClassTimers = {};
  }
  if (!menuFeelClassTimers[className]) {
    menuFeelClassTimers[className] = new WeakMap();
  }
  const timers = menuFeelClassTimers[className];
  const previous = timers.get(el);
  if (previous) {
    clearTimeout(previous);
  }
  el.classList.remove(className);
  void el.offsetWidth; // a harmless read that forces a reflow, so the animation starts over
  el.classList.add(className);
  timers.set(el, setTimeout(() => {
    try {
      timers.delete(el);
      el.classList.remove(className);
    } catch (err) {
      menuFeelReport(err);
    }
  }, ms));
}

function menuFeelFrontier() {
  if (typeof gauntletProgress === "undefined" || !gauntletProgress) {
    return null;
  }
  const frontier = Math.floor(Number(gauntletProgress.unlockedStage));
  return Number.isFinite(frontier) ? Math.max(0, frontier) : null;
}

// Puts feel-stamp on the stamping marker (just rebuilt by refreshGauntletUI), --feel-skip = how far in it already is.
function menuFeelApplyStamp() {
  if (!menuFeelStamp || typeof document === "undefined") {
    return;
  }
  const elapsed = menuFeelNow() - menuFeelStamp.t0;
  if (!(elapsed >= 0) || elapsed > MENU_FEEL.stampMs) {
    menuFeelStamp = null;
    return;
  }
  const marker = document.querySelector(`#gauntlet-marker-layer [data-stage="${menuFeelStamp.stage}"]`);
  if (!marker) {
    return;
  }
  marker.style.setProperty("--feel-skip", `${-Math.round(elapsed)}ms`);
  marker.classList.add("feel-stamp");
}

// -------------------------------------------------------------------------------------------------
// Listeners
// -------------------------------------------------------------------------------------------------

function menuFeelOnPointerDown(event) {
  try {
    if (!MENU_FEEL.press) {
      return;
    }
    const target = menuFeelElement(event && event.target);
    if (!target || target.closest(MENU_FEEL_LINKS)) {
      return;
    }
    const el = target.closest(MENU_FEEL_TARGETS);
    if (!el || el.disabled === true || el.classList.contains("locked") || el.classList.contains("pending") || menuFeelGuarded(el)) {
      return;
    }
    menuFeelFlash(el, "feel-press", MENU_FEEL.pressMs);
  } catch (err) {
    menuFeelReport(err);
  }
}

function menuFeelOnClick(event) {
  try {
    const target = menuFeelElement(event && event.target);
    if (!target) {
      return;
    }
    const el = target.closest(MENU_FEEL_TARGETS);
    if (!el || menuFeelGuarded(el) || (el.tagName === "BUTTON" && el.disabled === true)) {
      return;
    }
    if (el.id === "open-play-btn" || el.id === "menu-back-btn") {
      const menuEl = typeof menuScreenEl !== "undefined" && menuScreenEl ? menuScreenEl : document.getElementById("menu-screen");
      if (menuEl) {
        menuFeelFlash(menuEl, "feel-swap", MENU_FEEL.swapMs);
      }
    }
    if (el.matches(MENU_FEEL_OPTION_CARDS)) {
      if (target.closest(MENU_FEEL_LINKS)) {
        return;
      }
      if (el.classList.contains("locked") || el.getAttribute("aria-disabled") === "true") {
        menuFeelSfx("nope");
        menuFeelFlash(el, "feel-nope", MENU_FEEL.nopeMs);
      } else if (el.getAttribute("aria-checked") === "true") {
        menuFeelSfx("uiTap", { gain: MENU_FEEL.softGain });
      } else {
        menuFeelSfx("uiSelect");
      }
      return;
    }
    if (el.classList.contains("gauntlet-marker")) {
      // this runs before 20-main.js's marker listener, so the selection is still the one before this tap
      const stage = Math.floor(Number(el.dataset.stage));
      const frontier = menuFeelFrontier();
      const selected = typeof getGauntletSelectedStage === "function" ? getGauntletSelectedStage() : null;
      if (Number.isFinite(stage) && frontier !== null && stage > frontier) {
        menuFeelSfx("nope");
        menuFeelFlash(el, "feel-nope", MENU_FEEL.nopeMs);
      } else if (Number.isFinite(stage) && stage === selected) {
        menuFeelSfx("uiTap", { gain: MENU_FEEL.softGain });
      } else {
        menuFeelSfx("uiStep");
      }
      return;
    }
    if (el.matches(MENU_FEEL_BACK_BUTTONS)) {
      menuFeelSfx("uiBack");
      return;
    }
    if (el.id === "match-play-again-btn") {
      menuFeelSfx("uiStart"); // the screen stays "game", so the screen hook stays silent
      return;
    }
    if (el.tagName === "BUTTON") {
      menuFeelSfx("uiTap");
    }
  } catch (err) {
    menuFeelReport(err);
  }
}

function menuFeelOnInput(event) {
  try {
    const el = menuFeelElement(event && event.target);
    if (!el || el.tagName !== "INPUT" || el.type !== "range") {
      return;
    }
    const value = Number(el.value);
    const max = Number(el.max) > 0 ? Number(el.max) : 100;
    if (!Number.isFinite(value)) {
      return;
    }
    menuFeelSfx("uiTick", { step: Math.round(value / max * MENU_FEEL.tickSteps) });
  } catch (err) {
    menuFeelReport(err);
  }
}

// -------------------------------------------------------------------------------------------------
// Hooks (called by 09-menu.js and 08-gauntlet.js behind typeof guards)
// -------------------------------------------------------------------------------------------------

function menuFeelScreenChanged(previousScreen, screen) {
  try {
    if (screen !== "gauntlet" && menuFeelArriveTimer) {
      clearTimeout(menuFeelArriveTimer);
      menuFeelArriveTimer = 0;
    }
    if (typeof previousScreen !== "string" || previousScreen === screen) {
      return;
    }
    if (screen === "game") {
      menuFeelSfx("uiStart");
      if (MENU_FEEL.haptics.start) {
        menuFeelHaptic("impact");
      }
      return;
    }
    menuFeelSfx("uiPage");
  } catch (err) {
    menuFeelReport(err);
  }
}

function menuFeelGauntletRefreshed() {
  try {
    const frontier = menuFeelFrontier();
    if (frontier === null) {
      return;
    }
    if (menuFeelFrontierSeen === null || frontier < menuFeelFrontierSeen) {
      menuFeelFrontierSeen = frontier;
    }
    if (menuFeelOnScreen("gauntlet") && frontier > menuFeelFrontierSeen) {
      // the frontier moved since the map last showed: the stage behind it was just cleared
      menuFeelStamp = { stage: frontier - 1, t0: menuFeelNow() };
      menuFeelFrontierSeen = frontier;
      menuFeelSfx("uiStamp");
      if (MENU_FEEL.haptics.stamp) {
        menuFeelHaptic("success");
      }
      if (menuFeelArriveTimer) {
        clearTimeout(menuFeelArriveTimer);
      }
      menuFeelArriveTimer = setTimeout(() => {
        try {
          menuFeelArriveTimer = 0;
          if (menuFeelOnScreen("gauntlet")) {
            menuFeelSfx("uiStep"); // the orb has landed on the new frontier
          }
        } catch (err) {
          menuFeelReport(err);
        }
      }, MENU_FEEL.arriveMs);
    }
    menuFeelApplyStamp();
  } catch (err) {
    menuFeelReport(err);
  }
}

// -------------------------------------------------------------------------------------------------
// Registration (the only load-time wiring; skipped where there is no DOM)
// -------------------------------------------------------------------------------------------------

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("pointerdown", menuFeelOnPointerDown, { capture: true, passive: true });
  window.addEventListener("click", menuFeelOnClick, { capture: true, passive: true });
  window.addEventListener("input", menuFeelOnInput, { capture: true, passive: true });
}
