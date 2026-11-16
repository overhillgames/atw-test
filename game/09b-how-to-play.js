// Line Tower Wars runtime, part 09b: the How to Play screen (four panels, a pager, a swipe, open and back).
// Added 2026-11-09 with plan .plans/ltw-how-to-play.md step 1. Classic script sharing the one global scope:
// index.html loads it right after game/09a-menu-feel.js. Private names start with howTo / HOW_TO.
//
// What it does: the Play Match list (Solo Match, Gauntlet / How to Play, Back) opens a menu screen of windowed panels,
// one per part of the game: The goal, Gold, Turrets, Units. One panel shows at a time. Prev and Next, a row of dots,
// a sideways swipe on the panel and the Left and Right arrow keys move between them. Its Back returns to the Play
// Match list, not the title pair. The panels show the game's own sprites and the tug rules' real numbers.
//
// The contract:
//   HOW_TO_PAGES                 the page list below (title, art, lines). The wording is a first draft for Baz to rewrite.
//   howToPlayOpen()              #open-how-to-play-btn calls it: page 0, build the panels, setScreen("howToPlay").
//   howToPlayScreenSync(screen)  09-menu.js's setScreen calls it beside its toggle lines, behind a typeof guard; it
//                                shows #how-to-play-screen on "howToPlay" and hides it on every other screen.
//   The section's markup is in index.html; its look is theme/jon-howto.css on top of the records screen's shell.
//
// The buttons are wired here by their own element listeners, not by index.html's click map (which only acts on the
// ids it lists and on .options-back-btn), so 09a-menu-feel.js still gives them the press and the click sound.
//
// The sprites depend on the art pack and the numbers on tug/rules.js, which loads after this file, and the saved art
// pack is applied after load. So every outside name (PROTO_TUG, attackerSpriteConfigSets, attackerSpriteConfig,
// towerSpritePaths, setScreen, openPlayChoice, state) is read when the screen opens or an event arrives, behind a
// typeof guard. A missing sprite leaves that picture out. No randomness is used anywhere. The game runs unchanged
// without this file: delete it and its script tag and the setScreen line does nothing (the section stays hidden).

// -------------------------------------------------------------------------------------------------
// Tuning
// -------------------------------------------------------------------------------------------------

// A swipe: more than minPx across and more than ratio times the vertical travel.
const HOW_TO_SWIPE = { minPx: 48, ratio: 1.5 };

// The numbers the panels quote when tug/rules.js is not loaded (the values of PROTO_TUG on 2026-11-09).
const HOW_TO_FALLBACK = {
  matchSeconds: 300,
  gate: 60,
  start: 10,
  drip: 6,
  cap: 3,
  turret: 4,
  rubble: 20,
  queue: 5,
  costs: { imp: 1, runner: 2, brute: 2, wisp: 3, tank: 5 }
};

// The five turret stills on the Turrets panel, in this order.
const HOW_TO_TOWERS = [
  { id: "violet", name: "Violet" },
  { id: "red", name: "Red" },
  { id: "yellow", name: "Yellow" },
  { id: "blue", name: "Blue" },
  { id: "green", name: "Green" }
];

// The pages. art: "goal" (my Grunt beside an enemy Grunt), "coins" (three drawn coins), "towers" (HOW_TO_TOWERS),
// "units" (one row per entry of units). Each line is a function of the numbers (howToRules).
const HOW_TO_PAGES = [
  {
    title: "The goal",
    art: "goal",
    lines: [
      () => "Break the enemy gate at the top before they break yours at the bottom.",
      (r) => `Each gate has ${r.gate} health. Units that reach a gate chip it down, and each gate has a gun that shoots back.`,
      (r) => `A match lasts ${howToClock(r.matchSeconds)}. If both gates still stand, the gate with more health wins. Equal health is a draw.`
    ]
  },
  {
    title: "Gold",
    art: "coins",
    lines: [
      (r) => `You start with ${r.start} gold and get 1 more every ${r.drip} seconds.`,
      () => "Every enemy unit or turret your side destroys pays gold.",
      (r) => `Aggressive: each of your units in the enemy half adds +1 to your next payout, up to +${r.cap}. The chip above your gold shows it.`,
      () => "Spend gold on units (the cards at the bottom) and on turrets."
    ]
  },
  {
    title: "Turrets",
    art: "towers",
    lines: [
      (r) => `Tap one of your two spots to build a turret for ${r.turret} gold.`,
      () => "A turret gains experience as it fights. When a level is ready it glows gold: tap it and pick one upgrade. Upgrades are free.",
      () => "Its colour follows its strongest upgrade: red Splash, yellow Slow, blue Multi, green Heavy.",
      () => "The letters above a turret are its upgrades: R Range, F Rate, H HP, D Damage, S Splash, L Slow, M Multi, B Heavy.",
      (r) => `A destroyed turret leaves rubble for ${r.rubble} seconds before you can rebuild there.`
    ]
  },
  {
    title: "Units",
    art: "units",
    units: [
      { id: "imp", name: "Grunt", line: "Cheap fighter. Fights whatever it meets." },
      { id: "runner", name: "Runner", line: "Fast. Ignores everything else and shoots the gate." },
      { id: "brute", name: "Anti-Siege", line: "Runs at an enemy Siege and blows up on it. Two kill one." },
      { id: "wisp", name: "Sniper", line: "Shoots from far away and hits groups. Dies fast." },
      { id: "tank", name: "Siege", line: "Slow and tough. Turrets do half damage to it. Breaks turrets and hits the gate hard." }
    ],
    lines: [
      (r) => `Tap a card to train a unit. Up to ${r.queue} can train at once.`
    ]
  }
];

// -------------------------------------------------------------------------------------------------
// State (touched only inside functions)
// -------------------------------------------------------------------------------------------------

let howToPage = 0; // the page showing
let howToSwipe = null; // { id, x, y } of the pointer that went down on the panels, until it lifts or cancels

// -------------------------------------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------------------------------------

function howToReport(err) {
  try {
    if (typeof console !== "undefined" && typeof console.error === "function") {
      console.error("[how-to-play] building the panels failed", err);
    }
  } catch (ignored) {
    // nothing to log to
  }
}

// A number at a dotted path inside `table`, or `fallback` when any step is missing or the value is not a number.
function howToNumber(table, path, fallback) {
  let value = table;
  for (const key of path.split(".")) {
    value = value && typeof value === "object" ? value[key] : undefined;
  }
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

// The numbers the panels quote: PROTO_TUG's when tug/rules.js is loaded, else HOW_TO_FALLBACK's.
function howToRules() {
  const t = typeof PROTO_TUG !== "undefined" && PROTO_TUG ? PROTO_TUG : null;
  const f = HOW_TO_FALLBACK;
  const costs = {};
  for (const id of Object.keys(f.costs)) {
    costs[id] = howToNumber(t, `costs.mob.${id}`, f.costs[id]);
  }
  return {
    matchSeconds: howToNumber(t, "time.matchSeconds", f.matchSeconds),
    gate: howToNumber(t, "gate.hp", f.gate),
    start: howToNumber(t, "gold.start", f.start),
    drip: howToNumber(t, "gold.dripSeconds", f.drip),
    cap: howToNumber(t, "gold.hold.cap", f.cap),
    turret: howToNumber(t, "turret.cost", f.turret),
    rubble: howToNumber(t, "build.rubbleSeconds", f.rubble),
    queue: howToNumber(t, "queue.max", f.queue),
    costs
  };
}

// 300 -> "5:00"
function howToClock(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// A path made absolute against the page, so a url() set inline means the same file wherever the rule sits.
function howToUrl(path) {
  if (typeof path !== "string" || !path) {
    return null;
  }
  try {
    return new URL(path, document.baseURI).href;
  } catch (err) {
    return null;
  }
}

// A creep's sprite config on one side ("player" or "ai") of the current art pack, or null.
function howToCreepConfig(side, id) {
  const sets = typeof attackerSpriteConfigSets !== "undefined" && attackerSpriteConfigSets ? attackerSpriteConfigSets : null;
  const fromSet = sets && sets[side] ? sets[side][id] : null;
  if (fromSet) {
    return fromSet;
  }
  if (side === "player" && typeof attackerSpriteConfig !== "undefined" && attackerSpriteConfig) {
    return attackerSpriteConfig[id] || null;
  }
  return null;
}

// A turret colour's still on my side of the current art pack, or null.
function howToTowerPath(id) {
  const paths = typeof towerSpritePaths !== "undefined" && towerSpritePaths ? towerSpritePaths : null;
  const entry = paths ? paths[id] : null;
  if (typeof entry === "string") {
    return entry;
  }
  return entry && typeof entry.path === "string" ? entry.path : null;
}

function howToMake(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (typeof text === "string") {
    el.textContent = text;
  }
  return el;
}

// Frame 0 of a creep sheet (the frames sit side by side): the sheet scaled to `frames` widths, shown from the left.
// Null when the config or its path is missing.
function howToCreepArt(cfg, label) {
  const url = cfg && typeof cfg === "object" ? howToUrl(cfg.path) : null;
  if (!url) {
    return null;
  }
  const frames = Number(cfg.frames) >= 1 ? Math.floor(Number(cfg.frames)) : 1;
  const el = howToMake("span", "howto-creep");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  el.style.backgroundImage = `url(${JSON.stringify(url)})`;
  el.style.backgroundSize = `${frames * 100}% 100%`;
  const fw = Number(cfg.frameWidth);
  const fh = Number(cfg.frameHeight);
  if (fw > 0 && fh > 0) {
    el.style.aspectRatio = `${fw} / ${fh}`;
  }
  return el;
}

// A turret still, or null when the pack has none for that colour. A file that fails to load removes itself.
function howToTowerArt(tower) {
  const url = howToUrl(howToTowerPath(tower.id));
  if (!url) {
    return null;
  }
  const img = howToMake("img", "howto-tower");
  img.alt = `${tower.name} turret`;
  img.draggable = false;
  img.decoding = "async";
  img.addEventListener("error", () => img.remove());
  img.src = url;
  return img;
}

// -------------------------------------------------------------------------------------------------
// Building
// -------------------------------------------------------------------------------------------------

function howToBuildArt(page, rules) {
  if (page.art === "goal") {
    const mine = howToCreepArt(howToCreepConfig("player", "imp"), "Your Grunt");
    const theirs = howToCreepArt(howToCreepConfig("ai", "imp"), "Enemy Grunt");
    if (!mine || !theirs) {
      return null;
    }
    const row = howToMake("div", "howto-art howto-art-goal");
    row.append(mine, howToMake("span", "howto-vs", "vs"), theirs);
    return row;
  }
  if (page.art === "coins") {
    const row = howToMake("div", "howto-art howto-art-coins");
    row.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i += 1) {
      row.append(howToMake("span", "howto-coin"));
    }
    return row;
  }
  if (page.art === "towers") {
    const row = howToMake("div", "howto-art howto-art-towers");
    for (const tower of HOW_TO_TOWERS) {
      const img = howToTowerArt(tower);
      if (img) {
        row.append(img);
      }
    }
    return row.childElementCount > 0 ? row : null;
  }
  if (page.art === "units") {
    const list = howToMake("div", "howto-units");
    for (const unit of page.units || []) {
      const row = howToMake("div", "howto-unit");
      const cell = howToMake("span", "howto-unit-art");
      const art = howToCreepArt(howToCreepConfig("player", unit.id), unit.name);
      if (art) {
        cell.append(art);
      }
      const text = howToMake("span", "howto-unit-text");
      const head = howToMake("span", "howto-unit-head");
      const cost = rules.costs[unit.id];
      head.append(howToMake("strong", "howto-unit-name", unit.name), howToMake("span", "howto-unit-cost", `${cost} gold`));
      text.append(head, howToMake("span", "howto-unit-line", unit.line));
      row.append(cell, text);
      list.append(row);
    }
    return list;
  }
  return null;
}

function howToBuildPage(page, index, rules) {
  const article = howToMake("article", "panel howto-page");
  article.dataset.page = String(index);
  const header = howToMake("div", "panel-header");
  header.append(howToMake("h2", "", page.title));
  article.append(header);
  const art = howToBuildArt(page, rules);
  if (art) {
    article.append(art);
  }
  if (page.lines && page.lines.length > 0) {
    const list = howToMake("ul", "howto-lines");
    for (const line of page.lines) {
      list.append(howToMake("li", "", line(rules)));
    }
    article.append(list);
  }
  return article;
}

// Rebuilds every panel and dot from HOW_TO_PAGES with the current art pack and rules, then shows howToPage.
function howToBuild() {
  const pagesEl = document.getElementById("howto-pages");
  const dotsEl = document.getElementById("howto-dots");
  if (!pagesEl || !dotsEl) {
    return;
  }
  const rules = howToRules();
  pagesEl.replaceChildren();
  dotsEl.replaceChildren();
  HOW_TO_PAGES.forEach((page, index) => {
    pagesEl.append(howToBuildPage(page, index, rules));
    const dot = howToMake("button", "howto-dot");
    dot.type = "button";
    dot.setAttribute("aria-label", `Page ${index + 1}: ${page.title}`);
    dot.addEventListener("click", () => howToGo(index));
    dotsEl.append(dot);
  });
  howToGo(howToPage);
}

// -------------------------------------------------------------------------------------------------
// Paging
// -------------------------------------------------------------------------------------------------

// Shows page `index` (clamped to the list): its panel, its dot marked. At the ends Prev (first page) and Next (last page) are disabled and
// hidden (class howto-gone, visibility: hidden, so the dots stay centred); Back is the way out.
function howToGo(index) {
  const last = HOW_TO_PAGES.length - 1;
  const target = Math.max(0, Math.min(last, Math.floor(Number(index) || 0)));
  const changed = target !== howToPage;
  howToPage = target;
  const pagesEl = document.getElementById("howto-pages");
  if (pagesEl) {
    for (const article of pagesEl.children) {
      article.classList.toggle("hidden", article.dataset.page !== String(target));
    }
    const content = pagesEl.closest(".jon-content");
    if (changed && content) {
      content.scrollTop = 0;
    }
  }
  const dotsEl = document.getElementById("howto-dots");
  if (dotsEl) {
    Array.from(dotsEl.children).forEach((dot, i) => {
      const current = i === target;
      dot.classList.toggle("is-current", current);
      if (current) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });
  }
  const prevEl = document.getElementById("howto-prev-btn");
  if (prevEl) {
    prevEl.disabled = target <= 0;
    prevEl.classList.toggle("howto-gone", target <= 0);
  }
  const nextEl = document.getElementById("howto-next-btn");
  if (nextEl) {
    nextEl.disabled = target >= last;
    nextEl.classList.toggle("howto-gone", target >= last);
  }
}

function howToOnScreen() {
  return typeof state !== "undefined" && Boolean(state) && state.screen === "howToPlay";
}

// -------------------------------------------------------------------------------------------------
// Open, back and the screen hook
// -------------------------------------------------------------------------------------------------

function howToPlayOpen() {
  howToPage = 0;
  howToSwipe = null;
  try {
    howToBuild();
  } catch (err) {
    howToReport(err);
  }
  if (typeof setScreen === "function") {
    setScreen("howToPlay");
  }
}

// setScreen("menu") strips .choosing, so the Play Match list is opened again after it.
function howToPlayBack() {
  howToSwipe = null;
  if (typeof setScreen === "function") {
    setScreen("menu");
  }
  if (typeof openPlayChoice === "function") {
    openPlayChoice();
  }
}

function howToPlayScreenSync(screen) {
  const section = document.getElementById("how-to-play-screen");
  if (section) {
    section.classList.toggle("hidden", screen !== "howToPlay");
  }
  if (screen !== "howToPlay") {
    howToSwipe = null;
  }
}

// -------------------------------------------------------------------------------------------------
// Listeners
// -------------------------------------------------------------------------------------------------

// The swipe starts on the panels area only (it holds no buttons, so a swipe never doubles a button's click).
function howToOnPointerDown(event) {
  if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
    return;
  }
  howToSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

// The lift is heard on window, so a finger or mouse released off the panels still ends its swipe.
function howToOnPointerUp(event) {
  const swipe = howToSwipe;
  if (!swipe || event.pointerId !== swipe.id) {
    return;
  }
  howToSwipe = null;
  if (!howToOnScreen()) {
    return;
  }
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  if (Math.abs(dx) > HOW_TO_SWIPE.minPx && Math.abs(dx) > HOW_TO_SWIPE.ratio * Math.abs(dy)) {
    howToGo(howToPage + (dx < 0 ? 1 : -1));
  }
}

// A cancel (the browser took the gesture for a scroll) pages nothing.
function howToOnPointerCancel(event) {
  if (howToSwipe && event.pointerId === howToSwipe.id) {
    howToSwipe = null;
  }
}

function howToOnKeyDown(event) {
  if (!howToOnScreen() || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    howToGo(howToPage - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    howToGo(howToPage + 1);
  }
}

// -------------------------------------------------------------------------------------------------
// Registration (the only load-time wiring; skipped where there is no DOM or no section)
// -------------------------------------------------------------------------------------------------

function howToWire() {
  if (typeof document === "undefined" || typeof window === "undefined" || typeof window.addEventListener !== "function") {
    return;
  }
  const onClick = (id, handler) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", () => handler());
    }
  };
  onClick("open-how-to-play-btn", howToPlayOpen);
  onClick("how-to-play-back-btn", howToPlayBack);
  onClick("howto-prev-btn", () => howToGo(howToPage - 1));
  onClick("howto-next-btn", () => howToGo(howToPage + 1));
  const pagesEl = document.getElementById("howto-pages");
  if (pagesEl) {
    pagesEl.addEventListener("pointerdown", howToOnPointerDown, { passive: true });
  }
  window.addEventListener("pointerup", howToOnPointerUp, { passive: true });
  window.addEventListener("pointercancel", howToOnPointerCancel, { passive: true });
  document.addEventListener("keydown", howToOnKeyDown);
}

howToWire();
