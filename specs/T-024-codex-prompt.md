# T-024 — prompt for Codex (implementer)

You are the implementer of **T-024 City v3** (HIGH risk, LARGE; registered only after Martin approves the spec). Read `AGENTS.md` and `COLLAB.md` first.

**Spec (binding):** `specs/T-024-spec-v1.x.md` (the version Martin approves). T-023 v1.4 stays binding wherever T-024 does not change it (parcels, assignment, facing, hiding, hook, handle, failure paths).

**Starting point:** the shipped T-023 module `js/city/index.js` and test `tools/test/t023_city_check.py`. Extend them; do not rebuild the hiding, LOD or hook logic unless a T-024 rule needs it.

**Branch:** `codex/T-024-city-v3` from current `main`. **One PR**, one commit per stage S1–S5 S0–S4 (spec §12; S0 is a budget spike). Stop rule: if a stage fails a rule or budget, stop after the previous stage, Draft PR + report; never loosen a rule.

**Allowed / forbidden files:** spec §11. No `index.html` change at all; no road, collider, physics, traffic or save change; no standing street prop; no binary files; no `sw.js`, docs, or other workflow. Default-on is NOT part of this task (T-024B).

**Before opening the PR, run and paste:** `node --check js/city/*.js`; `python tools/test/t024_city_check.py --base <main sha> --artifacts <dir>` on DESKTOP_HIGH (spoofed GPU), TABLET_MED, PHONE_LOW (every §8 item, the §6 table with all numbers, every mutation rejected); the S0 budget spike numbers; the contact sheets (§10.10).

**Most likely pitfalls:**
1. Near-band geometry only projects outward (≥ 0.04 m) from the solid layer-0 facade; never cut into it or hide part of it (spec §5).
2. Interior mapping room depth must be clamped inside the parcel (see-through rule §4.1.3).
3. More variants = more instance groups = more draw calls: watch the lite +30 budget from S2 on.
4. Lite textures: one 2048x1024 atlas, no separate emissive atlas (spec §6.2).
5. Landmarks never on the 4 billboard parcels (spec §4.4).
