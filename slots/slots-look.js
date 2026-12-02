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
   }
   The app reads get() when a match is shown and wears (get(), the Rival's pack); see THE LOOKS in slots-app.js.

   THE STORE KEY (owner: this file): look, a pack id, read and written through TWC.slotsApp.store. No default in the app's DEFAULTS:
   a missing value reads as the first pack here. Records' "Reset records" clears the whole store, so it clears the pick too.

   THE SCREEN 'look' (back 'menu'): a list screen with the title "Look", one row per TWC.slotsPacks.list() entry (id 'look:<pack
   id>', the pack's name, the stored one marked with the gold ring), and under the rows the chosen pack's icon (ICON px square,
   TWC.slotsPacks.draw.icon, on a plain tile so the place never sits empty while the icon is not ready) and the line "Your Rival
   wears the other one.". Entering the screen and tapping a row prepare that pack's look (made once, then kept), so its icon is
   ready to draw; draw never prepares. The panel is the list screen's own height plus the room for the icon and the line, centred
   on the canvas as the list screen centres its own. */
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
  const EXTRA = ICON_GAP + ICON + LINE_GAP + LINE_H;   // the room added under the rows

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

  TWC.slotsLook = { get, set, rival };

  /* ------------------------------------------------------------------ the screen */

  function rows() {
    const pick = get();
    return list().map((p) => ({
      id: ROW_PREFIX + p.id, label: typeof p.name === 'string' && p.name ? p.name : p.id, colour: 'crystal', size: 'mid',
      selected: p.id === pick,
      onTap: () => { if (set(p.id)) prepare(p.id); },
    }));
  }

  // The icon tile and the line under the last row.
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
    U.textBlock(ctx, th, LINE, U.CX, y + ICON + LINE_GAP, { size: LINE_SIZE, maxW: L.panel.w - 48 });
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
