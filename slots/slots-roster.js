/* Tower slots (concept sheet 7): slots-roster.js, the one place that says which packs the game has (TWC.slotsRoster). Plan
   .plans/ltw-slots-humans-orcs.md, step 3 (contract B); the Aliens added by .plans/ltw-slots-inkvaders-in-game.md, step 1.
   Checked by tools/check-orcs.mjs (rule roster) and tools/check-aliens.mjs (rule install).
   A classic script, loaded after slots-packs.js, the four Orcs scripts (slots-orcs.js, slots-orcs-fighters.js,
   slots-orcs-riders.js, slots-orcs-works.js) and the four Aliens scripts (slots-aliens.js, slots-aliens-fighters.js,
   slots-aliens-riders.js, slots-aliens-works.js). Loading it defines TWC.slotsRoster and does nothing else: no DOM, no canvas, no
   timer, no storage, no random, no clock. The pack page (packs.html) and the game both load it and call apply() once, so the two
   lists of packs cannot drift apart. Without the call everything behaves as before: Neon is still in list().

   TWC.slotsRoster = Object.freeze({ RETIRED, apply })
     RETIRED          frozen ['neon']: the code packs the game does not offer (hidden with TWC.slotsPacks.retire, not deleted)
     apply()          { packs: [ids, in list() order], retired: [ids], orcs: 'orcs' | null, aliens: 'aliens' | null }
                      Without TWC.slotsPacks: { packs: [], retired: [], orcs: null, aliens: null }. Else, in this order: retire(id)
                      for each id of RETIRED when retire is a function; TWC.orcsPack.install() when it is a function (its return is
                      kept as orcs; null when it is missing or threw); TWC.aliensPack.install() the same way (kept as aliens), so
                      an install that throws never stops the other; then list() and retired() are read. Never throws. A second
                      call changes nothing and returns the same values.
   After apply() on a page with the Orcs and the Aliens scripts and a canvas, list() is Blobbins, D'Orks, Inkvaders and other() goes
   toy, orcs, aliens, toy: other('toy') is 'orcs', other('orcs') is 'aliens' and other('aliens') is 'toy'. With the Aliens scripts
   missing it is Blobbins, D'Orks; with the Orcs scripts missing it is Blobbins, Inkvaders; with neither, or no canvas, Blobbins
   alone. */
(function (g) {
  'use strict';
  const TWC = (g.TWC = g.TWC || {});

  const RETIRED = Object.freeze(['neon']);

  function ids(fn) {
    try {
      const v = typeof fn === 'function' ? fn() : null;
      if (!Array.isArray(v)) return [];
      return v.map((p) => (p && typeof p === 'object' ? p.id : p)).filter((id) => typeof id === 'string');
    } catch (e) { return []; }
  }

  // one pack's install(): its id, or null when the pack or its install is missing, or it threw or returned no id
  function install(pack) {
    if (!pack || typeof pack.install !== 'function') return null;
    try { const r = pack.install(); return typeof r === 'string' ? r : null; } catch (e) { return null; }
  }

  function apply() {
    const P = TWC.slotsPacks;
    if (!P || typeof P !== 'object') return { packs: [], retired: [], orcs: null, aliens: null };
    if (typeof P.retire === 'function') {
      for (const id of RETIRED) { try { P.retire(id); } catch (e) { /* a refused retire leaves the pack listed */ } }
    }
    const orcs = install(TWC.orcsPack);
    const aliens = install(TWC.aliensPack);
    return { packs: ids(typeof P.list === 'function' ? () => P.list() : null), retired: ids(typeof P.retired === 'function' ? () => P.retired() : null), orcs, aliens };
  }

  TWC.slotsRoster = Object.freeze({ RETIRED, apply });
})(globalThis);
