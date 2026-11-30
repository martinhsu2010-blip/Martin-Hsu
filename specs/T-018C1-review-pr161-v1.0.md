# T-018C1 PR #161 review v1.0 (Claude, independent verification)

PR #161 `gemini/T-018C1-asset-registry`, head `3fa180d42078bc9e673eb6bce07221581dff2eb4`, BASE `04482eaaf2108e656078327e313f4dc00697b8ae` (merge base confirmed). Implementer Gemini (D-071, D-078). Date 2026-11-30.

## Verdict: ACCEPT (recommend merge). No blocking finding; two non-blocking notes (N-1, N-2).

## 1. Scope, size, governance
- Files: `index.html` +396/-0 (one `WE03C1-ASSET-REGISTRY` section directly after the B END line), `tools/test/we03_c1_asset_registry_check.mjs` 519, `tools/test/we03_c1_browser_check.py` 220 (tests 739 <= 800). No other file. Within C1-C16.
- Outside the section `index.html` is byte-identical to BASE (C1 Node lock, plus A2 and B outside-block locks with the C1-C13 authorized lists, all PASS).
- D-013 protection re-checked before this review: PR required, `enforce_admins` true, no force push, no deletion, rulesets empty. Open PRs: #161 and Claude's docs PR #160 only (single-code-PR lock holds).
- CI on head: syntax, a2, b, check (PWA/regression), facade all success. `we03-c1.yml` is not wired yet (C1-C19: Claude adds it in the release PR; acceptance follows that CI run).

## 2. Code review against C1-C1..C1-C20 (diff read in full)
| Condition | Result |
|---|---|
| C1-C1 API | PASS. Only `window.__VH.we03c1 = WE03C1_API` (frozen, functions only); `__VH.we03`/`__VH.diag` never referenced. NC21 RED. |
| C1-C2 ownership | PASS. Injected `three`; `factory(mint, deps)`; per-call `callPrimary`/`callGeomParts`; post-factory checks (one primary, type, geometry parts minted in this call and unclaimed, material textures only declared deps, texture fields equal descriptor); rollback disposes every minted primary and releases dep handles; own non-configurable `dispose` that rejects and counts; registry disposes via the prototype. |
| C1-C3 keys/descriptors | PASS. Strict key regex + round-trip; plain-data canonicalisation with UTF-16 sort, rejects -0/NaN/inf/symbols/cycles/sparse arrays/class instances; conflict checked before deps, factory or counts. |
| C1-C4 handles | PASS with N-1. Frozen null-prototype handles, `HANDLE_ISSUER` WeakMap, `releasedHandles` WeakSet, overflow guard. |
| C1-C5 deps | PASS. Dep handles only on creation, one per distinct key, released only after successful material dispose (order verified: `mat,tex`). |
| C1-C6 reentrancy | PASS. `inMutator` during factory and dispose; collect from a dispose listener returns REENTRANT. |
| C1-C7 collection, clock | PASS. Required clock, no `Date.now`/`performance.now`; `CLOCK_BACKWARDS` rejected without change; `oldestEligibleIdleMs` in snapshot; no timers. |
| C1-C8 cache | PASS with N-2. LRI + key order, sole-retained textures counted once, unknown size never admitted, live records never evicted. |
| C1-C9 failure/shutdown | PASS. DISPOSE_FAILED terminal, bytes still counted, deps kept, key blocked, shutdown rejects outstanding handles or failures. |
| C1-C10 snapshot | PASS. Fresh frozen objects, no live records/Maps. |
| C1-C11 estimates | PASS. All six oracle numbers reproduced; RGB and float -> UNKNOWN; shared ArrayBuffer counted once. |
| C1-C12..C1-C15 tests | PASS. WS08 10,500 events with an independent oracle checked after every event; NC01-NC21 each RED on its own tag (my run). |

## 3. Independent verification (Claude)
### 3.1 Tests
Node on head: C1 PASS (NC01-NC21 RED), A2 PASS, B PASS. Browser on head: C1 PASS (0 instances in normal play; isolated renderer 0,0 -> 1,1 -> 0,0, 100 cycles 0,0; game memory 220/51 before = after; Site A intact), B PASS, A2 PASS 2 of 3 runs (one run flagged `contacts` on the BASE/BASE side too: environment, known A2 behaviour; CI a2 green). `pwatest.py` on BASE and PR: identical (`swReg` active, 0 external requests, all assets true). AGENTS checks PASS (Gemini's report; the same suite ran green in CI).

### 3.2 Adversarial probe with real three.js r160 classes (`probe.mjs`, 30 cases, all OK)
Borrowed geometry, minted geometry with a world attribute or world index, material with a world texture, undeclared registry texture, two primaries in one call (both disposed), mint after factory, reentrant acquire inside a factory, texture size mismatch, dep rollback after a throwing factory, shared material for 3 consumers (one dep handle), consumer `dispose()` blocked, dispose order, reentrant collect, clock regression, cache retention (16x16 RGBA8 mips = 1,364 bytes), byte-budget eviction in one collect, dispose failure, estimate oracles, ArrayBuffer dedup, frozen snapshots, foreign/forged/stale reasons. World objects were never disposed and kept their prototype `dispose`.

### 3.3 Rendering (C1-C17), `render_grid.py`, alternating order, 20 warm-up + 120 frames
| Preset | Location | Time | Draw calls BASE / PR | Triangles BASE / PR | Resources |
|---|---|---|---|---|---|
| PHONE_LOW | CBD | 12:00 | 317 / 317 | 672908 / 672908 | equal |
| PHONE_LOW | CBD | 23:00 | 319 / 286 | 678120 / 664676 | see 3.3 |
| PHONE_LOW | Suburbs | 12:00 | 133 / 133 | 670834 / 670834 | equal |
| PHONE_LOW | Suburbs | 23:00 | 169 / 169 | 725912 / 725912 | see 3.3 |
| TABLET_MED | CBD | 12:00 | 374 / 374 | 2100828 / 2100828 | equal |
| TABLET_MED | CBD | 23:00 | 387 / 387 | 2059808 / 2059808 | equal |
| TABLET_MED | Suburbs | 12:00 | 150 / 150 | 1216921 / 1216921 | equal |
| TABLET_MED | Suburbs | 23:00 | 178 / 178 | 1655235 / 1655235 | equal |
| DESKTOP_HIGH | CBD | 12:00 | 889 / 889 | 6138350 / 6138350 | equal |
| DESKTOP_HIGH | CBD | 23:00 | 1041 / 1041 | 6390532 / 6390532 | equal |
| DESKTOP_HIGH | Suburbs | 12:00 | 418 / 418 | 4485441 / 4485441 | equal |
| DESKTOP_HIGH | Suburbs | 23:00 | 520 / 520 | 4725857 / 4725857 | equal |

The two PHONE_LOW 23:00 differences are not reproducible on BASE itself (`night_repro.py`, 3 BASE + 3 PR sessions each): Suburbs BASE gave 152 and 169 draw calls; meshes vary 621-724 on both sides (async model loading; PHONE_LOW has no `__phDone` wait). CBD 23:00: all six sessions 319 draw calls / 678,120 triangles. Verdict for those two cells: BASE/BASE not reproducible, PR inside the BASE range, no C1-caused delta (the section is byte-isolated and creates nothing in normal play). Other 10 cells: equal.

### 3.4 Physics, D-029 (`we03_b_measure.py --mode pr`, 5 alternating pairs, CBD, 900 + 360 steps)
| Preset | Pair ratios PR/BASE | Median | Verdict | Settled bodies / shapes |
|---|---|---|---|---|
| PHONE_LOW | 1.118, 0.871, 1.117, 1.132, 1.009 | 1.117 | PASS | 551 / 4086 both sides |
| TABLET_MED | 1.006, 0.900, 0.986, 0.925, 1.051 | 0.986 | PASS | 582 / 4131 both sides |
| DESKTOP_HIGH | 1.087, 0.978, 1.055, 0.996, 0.964 | 0.996 | PASS | 691 / 4219 both sides |

BASE/BASE control on the same machine (pre-start audit, main 04482ea): VALID on all three. No extension needed.

## 4. Non-blocking notes
- **N-1** `release()` reads the clock before mutating when the last reference goes; a backwards clock makes it throw `CLOCK_BACKWARDS` instead of returning `{accepted:false, reason}` (C1-C4). State is unchanged and the handle stays valid. Record for C3, which wires the clock.
- **N-2** A cache hit with a different `cachePolicy` keeps the policy given at creation, silently. The draft does not define this; C3's spec should decide (reject or document).
- Browser check covers PHONE_LOW only (same as B); the other presets are covered by the pre-start audit and 3.3.

## 5. Release plan (after Martin's "合併")
Merge #161; release PR by Claude: `.github/workflows/we03-c1.yml` (fetch-depth 0, playwright 1.55.0, C1 Node + browser checks), CACHE bump, TASKS/DECISIONS/LOG/HANDOFF; acceptance after that CI is green. Then Claude re-measures the S26 Ultra / PHONE_MED / CBD day cell with Martin (D-078 item 3). The eight pending device cells are required before T-018C2.
