# T-024 — prompt for Codex (implementer)

You are the implementer of **T-024 City v3** (HIGH risk, LARGE; registered only after Martin approves the spec). Read `AGENTS.md` and `COLLAB.md` first.

**Spec (binding):** `specs/T-024-spec-v1.x.md` (the version Martin approves). T-023 v1.4 stays binding wherever T-024 does not change it (parcels, assignment, facing, hiding, hook, handle, failure paths).

**Starting point:** the shipped T-023 module `js/city/index.js` and test `tools/test/t023_city_check.py`. Extend them; do not rebuild the hiding, LOD or hook logic unless a T-024 rule needs it.

**Branch:** `codex/T-024-city-v3` from current `main`. **One PR**, one commit per stage S1–S5 (spec §11). Stop rule: if a stage fails a rule or budget, stop after the previous stage, Draft PR + report; never loosen a rule.

**Allowed / forbidden files:** spec §10. In particular: no road, collider, physics, traffic or save change; no standing street prop; no `sw.js`, docs, or other workflow.

**Before opening the PR, run and paste:** `node --check js/city/*.js`; `python tools/test/t024_city_check.py --base <main sha> --artifacts <dir>` on DESKTOP_HIGH (spoofed GPU), TABLET_MED, PHONE_LOW (every §8 item, the §6 table with all numbers, every mutation rejected); every existing CI job's test locally where possible, with the list of tests that got `city=0` / `house=0` (spec §8.12); the contact sheets (§8.11); `assets/city/LICENSES.md` if any texture was added.

**Most likely pitfalls:**
1. Near-band geometry must replace, not overlap, the painted element (coplanar rule §4.1.1).
2. Interior mapping room depth must be clamped inside the parcel (see-through rule §4.1.3).
3. More variants = more instance groups = more draw calls: watch the lite +30 budget from S2 on.
4. Default-on changes every test that opens `index.html` without a query: run them all before S5 is committed.
5. Site A carve-out must follow the new house gate (§9.2), or the city will cover the new houses.
