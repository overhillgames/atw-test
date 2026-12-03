/* Tower slots inside the game: slots-look.js, the stored look (TWC.slotsLook) and the 'look' screen. Plan
   .plans/ltw-slots-run-2-packs.md, step 7 (2026-12-02). Loaded after slots-music.js (see the header of slots-app.js), so after
   slots-app.js, slots-ui.js and the synced pack-page.js and slots-packs.js (TWC.slotsPacks).

   A classic script on the one global TWC. Nothing here runs at load: no DOM, no drawing, no canvas, no look is made. Deterministic:
   no system random, no wall clock, no network. Every use of TWC.slotsPacks is behind a guard, so a page without it shows the
   screen with no rows and wears nothing.

   WORDS (slots-packs.js). A pack is three pictures and a few facts about them (Toybox and Neon are made in code). A look is a pack
   made ready to draw. In a match you wear the look you picked here and the Rival wears the other one.

   TWC.slotsLook = {
     get()        the stored pick: a pack id of TWC.slotsPacks.list(); a missing or unknown stored value reads as the first pack (the
                  store is not rewritten); null only when TWC.slotsPacks is missing or lists nothing
     set(id)      stores id (true) when it is a pack id of the list, else changes nothing (false)
     rival(id)    the Rival's pack when you wear id (TWC.slotsPacks.other(id)); id left out: the stored pick's rival; null without
                  TWC.slotsPacks
     match()      the stored switch "Match my pack" (plan .plans/ltw-slots-ui-pack.md, step 5): true or false; a missing or
                  non-boolean stored value reads as false (the store is not rewritten)
     setMatch(v)  stores v === true (any other value stores false) and returns true when it was stored, false when the store threw
   }
   The app reads get() when a match is shown and wears (get(), the Rival's pack), and match() to decide the UI in force; see THE
   LOOKS in slots-app.js. The switch is yours alone: it is never handed to slots-net.js.

   THE STORE KEYS (owner: this file), read and written through TWC.slotsApp.store. No default in the app's DEFAULTS: a missing
   value reads as the first pack (look) or as off (uiMatch) here. Records' "Reset records" clears the whole store, so it clears
   both.
     look     a pack id
     uiMatch  boolean, the switch "Match my pack" (default off: today's neutral UI stays unless the player turns it on)

   THE SCREEN 'look' (back 'menu'): a list screen with the title "Look", one row per TWC.slotsPacks.list() entry (id 'look:<pack
   id>', the pack's name, the stored one marked with the gold ring), then one more row, the switch (id 'look:match', the label
   "Match my pack: on" or "Match my pack: off", the iron colour of the menus' secondary buttons and never marked, so it reads as
   a switch and not as a third pack; a tap flips the stored value). Under the rows: the chosen pack's icon (ICON px square,
   TWC.slotsPacks.draw.icon, on a plain tile so the place never sits empty while the icon is not ready), the line "Your Rival
   wears the other one." and a second line that follows the pick and the switch: switch on and the pack has a UI of its own
   (its TWC.slotsPacks.list() entry has ui true) "Its own buttons and panels come with it."; switch on and no UI "This pack has
   no buttons of its own."; switch off "Buttons and panels stay the same.". Entering the screen and tapping a pack row prepare
   that pack's look (made once, then kept), so its icon is ready to draw; draw never prepares. The panel is the list screen's own
   height (the probe measures the rows, the switch among them) plus the room for the icon and the two lines (the second may wrap
   to two lines, so room for two), centred on the canvas as the list screen centres its own. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const KEY = 'look';
  const ROW_PREFIX = 'look:';
  const LINE = 'Your Rival wears the other one.';
  const ICON = 96;                 // the icon's size, px square
  const ICON_GAP = 18;             // from the last row to the icon tile
  const LINE_GAP = 12;             // from the icon tile to the line
  const LINE_SIZE = 15;
  const LINE_H = 20;               // the line's height (round(15 x 1.3))
  const TILE_PAD = 4;              // the tile drawn round the icon
  const MATCH_KEY = 'uiMatch';
  const MATCH_ID = ROW_PREFIX + 'match';
  const LINE_OWN = 'Its own buttons and panels come with it.';
  const LINE_NONE = 'This pack has no buttons of its own.';
  const LINE_OFF = 'Buttons and panels stay the same.';
  const LINE2_GAP = 6;             // from the first line to the second
  const LINE2_LINES = 2;           // the second line may wrap to two lines
  const EXTRA = ICON_GAP + ICON + LINE_GAP + LINE_H + LINE2_GAP + LINE2_LINES * LINE_H;   // the room added under the rows (the switch row is measured with them)

  function isFn(v) { return typeof v === 'function'; }
  function packs() {
    const P = TWC.slotsPacks;
    return P && typeof P === 'object' && isFn(P.list) && isFn(P.other) ? P : null;
  }
  function list() {
    const P = packs();
    if (!P) return [];
    try { const l = P.list(); return Array.isArray(l) ? l.filter((p) => p && typeof p.id === 'string') : []; } catch (e) { return []; }
  }
  function known(id) { return typeof id === 'string' && list().some((p) => p.id === id); }
  function first() { const l = list(); return l.length ? l[0].id : null; }

  /* ------------------------------------------------------------------ the stored pick */

  // Memory stand-in for the case where slots-app.js is missing (the store key would otherwise have nowhere to live).
  let memPick = null;
  function storeOf() {
    const a = TWC.slotsApp;
    return a && a.store && isFn(a.store.get) && isFn(a.store.set) ? a.store : null;
  }
  function get() {
    const st = storeOf();
    let v = null;
    if (st) { try { v = st.get(KEY, null); } catch (e) { v = null; } } else v = memPick;
    return known(v) ? v : first();
  }
  function set(id) {
    if (!known(id)) return false;
    const st = storeOf();
    if (st) { try { st.set(KEY, id); } catch (e) { return false; } } else memPick = id;
    return true;
  }
  function rival(id) {
    const P = packs();
    const mine = known(id) ? id : get();
    if (!P || mine == null) return null;
    try { return P.other(mine); } catch (e) { return null; }
  }
  // Makes the look of a pack ready (once; the packs script keeps it), so its icon can be drawn.
  function prepare(id) {
    const P = packs();
    if (!P || !isFn(P.prepare) || !known(id)) return;
    try { P.prepare(id); } catch (e) { /* the screen draws the plain tile */ }
  }

  // The switch "Match my pack": a boolean under its own key; same memory stand-in as the pick.
  let memMatch = false;
  function match() {
    const st = storeOf();
    let v = false;
    if (st) { try { v = st.get(MATCH_KEY, null); } catch (e) { v = false; } } else v = memMatch;
    return v === true;
  }
  function setMatch(v) {
    const on = v === true;
    const st = storeOf();
    if (st) { try { st.set(MATCH_KEY, on); } catch (e) { return false; } } else memMatch = on;
    return true;
  }

  TWC.slotsLook = { get, set, rival, match, setMatch };

  /* ------------------------------------------------------------------ the screen */

  function rows() {
    const pick = get();
    const rs = list().map((p) => ({
      id: ROW_PREFIX + p.id, label: typeof p.name === 'string' && p.name ? p.name : p.id, colour: 'crystal', size: 'mid',
      selected: p.id === pick,
      onTap: () => { if (set(p.id)) prepare(p.id); },
    }));
    // the switch: after the pack rows, another colour, never marked
    rs.push({
      id: MATCH_ID, label: 'Match my pack: ' + (match() ? 'on' : 'off'), colour: 'iron', size: 'mid', font: 16,
      onTap: () => { setMatch(!match()); },
    });
    return rs;
  }

  // The second line: whether the worn pack brings its own UI, as far as the switch says it is used.
  function lineTwo() {
    if (!match()) return LINE_OFF;
    const pick = get();
    const entry = list().find((p) => p.id === pick);
    return entry && entry.ui === true ? LINE_OWN : LINE_NONE;
  }

  // The icon tile and the lines under the last row.
  function drawUnder(ctx, th, L) {
    const U = TWC.slotsUI;
    const last = L.buttons.length ? L.buttons[L.buttons.length - 1].rect : null;
    const top = last ? last.y + last.h : L.panel.y + 66;
    const x = U.CX - ICON / 2, y = top + ICON_GAP;
    if (TWC.shape && isFn(TWC.shape.rrect)) {
      TWC.shape.rrect(ctx, th, x - TILE_PAD, y - TILE_PAD, ICON + TILE_PAD * 2, ICON + TILE_PAD * 2, 14, 'panelDark', { stroke: 'ink', lw: 1 });
    }
    const P = packs();
    const id = get();
    if (P && id != null && P.draw && isFn(P.draw.icon) && isFn(P.get)) {
      try {
        const look = P.get(id);
        if (look) P.draw.icon(ctx, look, x, y, ICON);
      } catch (e) { /* the plain tile stays */ }
    }
    const ly = y + ICON + LINE_GAP;
    U.textBlock(ctx, th, LINE, U.CX, ly, { size: LINE_SIZE, maxW: L.panel.w - 48 });
    U.textBlock(ctx, th, lineTwo(), U.CX, ly + LINE_H + LINE2_GAP, { size: LINE_SIZE, maxW: L.panel.w - 48, maxLines: LINE2_LINES });
  }

  TWC.slotsScreens.look = {
    title: 'Look',
    back: 'menu',
    make() {
      const U = TWC.slotsUI;
      // the rows alone, to measure the list screen's own height; the screen adds EXTRA under it for the icon and the line
      const probe = U.listScreen({ id: 'slots-look-probe', title: 'Look', build() { return { buttons: rows() }; } });
      return U.listScreen({
        id: 'slots-look', title: 'Look',
        init() { prepare(get()); },
        build(s) {
          const natural = probe.layout(s).panel;
          const h = Math.min(U.H - 32, natural.h + EXTRA);
          return { buttons: rows(), panel: { x: natural.x, y: Math.max(16, Math.round((U.H - h) / 2)), w: natural.w, h } };
        },
        draw(ctx, s, th, L) { drawUnder(ctx, th, L); },
      });
    },
  };
})(globalThis);
