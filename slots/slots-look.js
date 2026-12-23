/* Tower slots inside the game: slots-look.js, the stored look (TWC.slotsLook) and the 'look' screen. Plan
   .plans/ltw-slots-run-2-packs.md, step 7 (2026-12-02); the screen moved into the menu's look and lost "Match my pack" by
   .plans/ltw-slots-menu-into-game.md, step 6 (2026-12-05). Loaded after slots-music.js (see the header of slots-app.js), so after
   slots-app.js, slots-ui.js and the synced pack-page.js and slots-packs.js (TWC.slotsPacks), and after the sheet 8 copies
   (TWC.menuList, TWC.menuKit), which the screen reads when it is made and drawn.

   A classic script on the one global TWC. Nothing here runs at load: no DOM, no drawing, no canvas, no look is made. Deterministic:
   no system random, no wall clock, no network. Every use of TWC.slotsPacks is behind a guard, so a page without it shows the
   screen with no rows and wears nothing.

   WORDS (slots-packs.js). A pack is three pictures and a few facts about them (Blobbins is made in code; Orcs and Aliens are each
   drawn in code into a sheet at boot by the roster, slots-roster.js, which also retires Neon). A look is a pack made ready to draw. A match wears the
   look you picked here, and you always fight a pack that is not yours: online the opponent's pick when it differs from yours,
   otherwise a pack the app picks from the others (with one other pack, that one). The Rival's red copy is worn only when there is
   no other pack (plan .plans/ltw-slots-humans-orcs.md, contract E; the app wears both, this file only stores the pick). One UI
   (the Tower style) is drawn whatever is worn.

   TWC.slotsLook = {
     get()        the stored pick: a pack id of TWC.slotsPacks.list(); a missing or unknown stored value reads as the first pack (the
                  store is not rewritten); null only when TWC.slotsPacks is missing or lists nothing
     set(id)      stores id (true) when it is a pack id of the list, else changes nothing (false)
     rival(id)    TWC.slotsPacks.other(id) (id left out: of the stored pick); null without TWC.slotsPacks. Kept as it was; the app no
                  longer reads it, it picks the Rival's pack itself (see WORDS: the red copy TWC.slotsPacks.RIVAL only when no other pack)
     match()      the stored switch that was "Match my pack": true or false; a missing or non-boolean stored value reads as false (the
                  store is not rewritten). Kept only so nothing breaks: nothing reads it, since "Match my pack" went (the game has one UI)
     setMatch(v)  stores v === true (any other value stores false) and returns true when it was stored, false when the store threw.
                  Kept and read by nothing, as match() is
   }
   The app reads get() when a match is shown and wears (get(), the enemy it picks); see THE LOOKS in slots-app.js. Looks is open
   (plan .plans/ltw-slots-humans-orcs.md: the menu's brush opens this screen). Were it closed again (slots-app.js SOON holding
   'looks') every match would wear the first pack and the Rival, whatever get() says, and the stored pick would be kept untouched.
   The screen is also reached by app.go('look') or ?screen=look.

   THE STORE KEYS (owner: this file), read and written through TWC.slotsApp.store. No default in the app's DEFAULTS: a missing
   value reads as the first pack (look) or as off (uiMatch) here. Records' "Reset records" clears the whole store, so it clears
   both.
     look     a pack id
     uiMatch  boolean, the old switch "Match my pack"; nothing writes it any more (setMatch is kept, never called) and nothing reads it

   THE SCREEN 'look' (title "Looks", back 'menu'; the menu's brush opens it): a
   TWC.menuList.listScreen spec (menu-list.js: the menu's look, centred labels, a touch that counts when it goes down and comes up
   on the same button). One row per TWC.slotsPacks.list() entry (id 'look:<pack id>', the pack's name, size mid; its colour by pack
   id, Blobbins ('toy') blue, Orcs ('orcs') green and Inkvaders ('aliens') purple, and any other pack by its place in the list, blue
   first and purple second, as the practice page's Looks screen has them; Orcs is shown as D'Orks, its id stays 'orcs'; Aliens is
   shown as Inkvaders, its id stays 'aliens'), the stored one drawn selected (a gold
   ring) and carrying a tick; a tap stores that pack (and prepares its look). Each row carries its pack's icon at its left end
   (ROW_ICON px, the same TWC.slotsPacks.draw.icon picture as the tile) and the chosen row a tick at its right end (field tick on
   the row), both drawn by this screen's draw hook (drawRowMarks) on top of the list screen's buttons, moving with the button's press
   and its pop; the rows no longer pass an icon to the kit (the kit would draw it in the left slot, which the pack icon takes).
   Entering the screen prepares every listed pack, so every row has its picture at once. Under the rows: the chosen pack's icon (ICON px square,
   TWC.slotsPacks.draw.icon, centred, on a plain tile so the place never sits empty while the icon is not ready). The tile has no
   caption: the line "Your Rival wears the other one." went with the red Rival, and so did the second line and the "Match my pack"
   row (id 'look:match'). No Back row: the app's default round arrow (the entry has no corner field, back 'menu') is the way out,
   listed last in targets() as 'back'. The screen wears nothing itself. Entering the screen prepares every listed pack's look and
   tapping a pack row prepares that pack's (made once, then kept), so the icons are ready to draw; draw never prepares. The icon tile is not a button, so the list
   screen's panel does not know it: the screen gives the list screen its own panel rect, worked out from a probe list screen with the
   same rows plus TILE_ROOM (the gap to the icon, the icon and the tile's padding), so the panel's usual bottom padding sits under
   the tile and the rows, the tile and that padding are centred together. With no packs (TWC.slotsPacks missing) there are no rows,
   no tile and no room added: an empty panel with the title. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});
  TWC.slotsScreens = TWC.slotsScreens || {};

  const KEY = 'look';
  const ROW_PREFIX = 'look:';
  const CX = 180;                  // the canvas's middle (360 wide)
  const ICON = 96;                 // the icon's size, px square
  const ICON_GAP = 18;             // from the last pack row to the icon
  const TILE_PAD = 4;              // the tile drawn round the icon
  const ROW_ICON = 32;             // the pack icon on its row, px square
  const ROW_ICON_PAD = 9;          // from the button's left edge to the icon, and from its right edge to the tick's room
  const ROW_TICK = 28;             // the tick's size
  const ROW_POP = 0.22;            // seconds; the list screen's tap pop (TAP_POP in menu-list.js)
  // copies lipFor in menu-kit.js (the button's lip under its face), so the marks sit on the face and sink with it
  function lipFor(h) { return h >= 68 ? 7 : h >= 56 ? 6 : 5; }
  // the pack rows' menuKit colours: by pack id (Blobbins blue, Orcs green; plan .plans/ltw-slots-humans-orcs.md, contract E, "The
  // Looks screen"; Inkvaders, id 'aliens', purple; plan .plans/ltw-slots-inkvaders-in-game.md, step 3), and any other pack by its
  // place in the list, as before (the practice page's Looks)
  const ID_COLOURS = Object.freeze({ toy: 'blue', orcs: 'green', aliens: 'purple' });
  const PACK_COLOURS = ['blue', 'purple'];
  function rowColour(id, i) {
    return Object.prototype.hasOwnProperty.call(ID_COLOURS, id) ? ID_COLOURS[id] : PACK_COLOURS[i % PACK_COLOURS.length];
  }
  const MATCH_KEY = 'uiMatch';
  // the room under the last pack row for the icon tile: the gap to the icon, the icon and the tile's padding below it (the list
  // screen's own bottom padding then sits under that)
  const TILE_ROOM = ICON_GAP + ICON + TILE_PAD;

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
    return list().map((p, i) => {
      const on = p.id === pick;
      return {
        id: ROW_PREFIX + p.id, label: typeof p.name === 'string' && p.name ? p.name : p.id, colour: rowColour(p.id, i),
        size: 'mid', selected: on, tick: on, pack: p.id,
        onTap: () => { if (set(p.id)) prepare(p.id); },
      };
    });
  }

  // The marks on the pack rows, drawn on top of the list screen's buttons: each row's pack icon at its left end and, on the chosen
  // row, the kit's tick at its right end. They follow the button's press (sink by the lip) and its tap pop, with numbers copied from
  // the kit (lipFor, FEEL.tapGrow) and the list screen (ROW_POP).
  function drawRowMarks(ctx, s, th, L) {
    const P = packs(), K = TWC.menuKit;
    for (const b of L.buttons) {
      if (!b || typeof b.pack !== 'string' || !b.rect) continue;
      const r = b.rect;
      const lip = th && th.flat ? 0 : lipFor(r.h);
      const sink = s && s.down === b.id ? lip : 0;
      const cy = r.y + sink + (r.h - lip) / 2;
      const p = s && s.press;
      const k = p && p.id === b.id ? (s.t - p.t0) / ROW_POP : -1;
      const tapGrow = K && K.FEEL && typeof K.FEEL.tapGrow === 'number' ? K.FEEL.tapGrow : 0.06;
      const grow = k >= 0 && k < 1 ? tapGrow * Math.sin(Math.PI * k) : 0;
      ctx.save();
      if (grow !== 0) {
        const mx = r.x + r.w / 2, my = r.y + r.h / 2;
        ctx.translate(mx, my); ctx.scale(1 + grow, 1 + grow); ctx.translate(-mx, -my);
      }
      if (P && P.draw && isFn(P.draw.icon) && isFn(P.get)) {
        try {
          const look = P.get(b.pack);
          if (look) P.draw.icon(ctx, look, r.x + ROW_ICON_PAD, cy - ROW_ICON / 2, ROW_ICON);
        } catch (e) { /* the row stays a plain text button */ }
      }
      if (b.tick === true && K && isFn(K.icon)) {
        try { K.icon(ctx, th, 'check', r.x + r.w - ROW_ICON_PAD - ROW_ICON / 2, cy, ROW_TICK); } catch (e) { /* no tick */ }
      }
      ctx.restore();
    }
  }

  // The icon tile under the last pack row.
  function drawIcon(ctx, th, L) {
    let last = null;
    for (const b of L.buttons) if (b.id.indexOf(ROW_PREFIX) === 0) last = b.rect;
    if (!last) return;
    const x = CX - ICON / 2, y = last.y + last.h + ICON_GAP;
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
  }

  TWC.slotsScreens.look = {
    title: 'Looks',
    back: 'menu',
    make(app) {
      void app;
      const probe = TWC.menuList.listScreen({ id: 'slots-look-probe', title: 'Looks', build() { return { buttons: rows() }; } });
      return TWC.menuList.listScreen({
        id: 'slots-look', title: 'Looks',
        init() { for (const p of list()) prepare(p.id); },
        build(s) {
          const buttons = rows();
          if (!buttons.length) return { buttons };
          // the panel covers the rows and the icon tile under them, centred as the list screen centres its own
          const P = probe.layout(s).panel;
          const h = Math.min(640 - 32, P.h + TILE_ROOM);
          return { buttons, panel: { x: P.x, y: Math.max(16, Math.round((640 - h) / 2)), w: P.w, h } };
        },
        draw(ctx, s, th, L) { drawRowMarks(ctx, s, th, L); drawIcon(ctx, th, L); },
      });
    },
  };
})(globalThis);
