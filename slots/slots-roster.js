/* Tower slots (concept sheet 7): slots-roster.js, the one place that says which packs the game has (TWC.slotsRoster). Plan
   .plans/ltw-slots-humans-orcs.md, step 3 (contract B). Checked by tools/check-orcs.mjs (rule roster).
   A classic script, loaded after slots-packs.js and the four Orcs scripts (slots-orcs.js, slots-orcs-fighters.js,
   slots-orcs-riders.js, slots-orcs-works.js). Loading it defines TWC.slotsRoster and does nothing else: no DOM, no canvas, no timer,
   no storage, no random, no clock. The pack page (packs.html) and the game both load it and call apply() once, so the two lists of
   packs cannot drift apart. Without the call everything behaves as before: Neon is still in list().

   TWC.slotsRoster = Object.freeze({ RETIRED, apply })
     RETIRED          frozen ['neon']: the code packs the game does not offer (hidden with TWC.slotsPacks.retire, not deleted)
     apply()          { packs: [ids, in list() order], retired: [ids], orcs: 'orcs' | null }
                      Without TWC.slotsPacks: { packs: [], retired: [], orcs: null }. Else, in this order: retire(id) for each id of
                      RETIRED when retire is a function; TWC.orcsPack.install() when it is a function (its return is kept as orcs;
                      null when it is missing or threw); then list() and retired() are read. Never throws. A second call changes
                      nothing and returns the same values.
   After apply() on a page with the Orcs scripts and a canvas, list() is Blobbins then Orcs, other('toy') is 'orcs' and
   other('orcs') is 'toy'. With no Orcs scripts or no canvas, list() is Blobbins alone. */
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

  function apply() {
    const P = TWC.slotsPacks;
    if (!P || typeof P !== 'object') return { packs: [], retired: [], orcs: null };
    if (typeof P.retire === 'function') {
      for (const id of RETIRED) { try { P.retire(id); } catch (e) { /* a refused retire leaves the pack listed */ } }
    }
    let orcs = null;
    const O = TWC.orcsPack;
    if (O && typeof O.install === 'function') {
      try { const r = O.install(); orcs = typeof r === 'string' ? r : null; } catch (e) { orcs = null; }
    }
    return { packs: ids(typeof P.list === 'function' ? () => P.list() : null), retired: ids(typeof P.retired === 'function' ? () => P.retired() : null), orcs };
  }

  TWC.slotsRoster = Object.freeze({ RETIRED, apply });
})(globalThis);
