# NCR Probe A1 closure (v1.0)

Status: A1 CLOSED as INCONCLUSIVE (D-256). Docs-only. Nothing authorized beyond what is recorded here.

## 1. A1-2 execution record (implementer report, reviewed; not independently re-run)
- The implementer conversation did not contain the A1-2 brief (only the authorization line reached it). It acted on its own earlier suggestion. The execution is therefore INVALID as a test of the registered A1-2 (`specs/NCR-A1-2-registration-v1.0.md`): the plural operator `bpy.ops.extensions.package_install_files` was not tried (the singular name was called again; its `hasattr` check proves nothing because `bpy.ops` returns proxies for any name), the manual-unzip fallback that A1-2 prohibits was used, and the licence sweep and number reconciliation were not done.
- Line cap: 12 authored lines against 10 allowed; cumulative about 48 (STOP 46 breached, hard 50 not reached). The implementer reported the overrun itself and stopped.
- Safety: offline, scratch /tmp/ncr_a1 only (now 1.5 GB), no credential variable, no repository, no MPFB operator, character, rig or asset. MPFB code did run during the fallback enable (inside the scratch user directory); its `register()` raised an exception whose text was cut off by `tail -20`; MPFB was not registered.
- Value of the evidence: the enable result in the headless bpy module is unverified. The singular-name result must not be read as "extension operators are unavailable".

## 2. A1 outcome
- Established (hash-checked, reported): bpy 4.2.23 cp311 installs and runs a headless cube test; the official MPFB 2.0.18 zip downloaded from extensions.blender.org matches the pinned sha256; package contents listed without executing; manifest says GPL-3.0-or-later; no LICENSE file inside the package.
- Not established: MPFB enabled and queryable in headless bpy; licence of bundled assets (G1 open, G3 partial); the A1-1 report discrepancies (2 unexplained zip files, 8 vs 9 dependency wheels, ~1 MB byte gap).
- Production readiness stays BLOCKED; production_admitted=false.

## 3. Decision (Martin, 2026-12-10 23:58: 收尾)
No further implementer stage. The lines cap is exhausted and is not extended. The remaining highest-value item, the bundled-asset licence, will be checked by Claude-review on a copy of the official zip that Martin downloads himself and attaches: verify sha256 c075b3e9b94b8e5556a5f03f4653602d02ea306de08126e8f55ed6dee28a2dad, read all licence/readme/text files, scan every file (gz decompressed in memory) for licence patterns, execute nothing from the package, keep nothing in the repository. The headless-enable question is deferred to a separately registered probe only if the NCR work continues.
Environment: the Claude Code web environment "Default" still allows `extensions.blender.org` (added D-253); revert (clear the domain) on Martin's approval.
