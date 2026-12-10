# NCR-PROBE A1 registration (route 3) (v1.0)

Status: registered PROPOSED (D-251). Not authorized. Docs-only. Implements `specs/NCR-PROBE-route3-amendment-v1.0.md`; amends nothing else. Martin chose "A1" on 2026-12-10 23:08 after reading the G1/G3 results (D-250).

## 1. Accepted position for A1 only
Martin accepts for this technical check only: G1 (rig licence) OPEN, G3 PARTIAL (asset bundling and package-internal licences to be read from the package in A1-1), G8 (terms for Claude-implementer output) not retrieved. Consequences carried as binding conditions: A1 uses NO system-assets pack, creates NO character or rig, admits nothing (production_admitted=false), writes nothing to the repository, and any later unit (A1-T, A2, A3, NCR-1) needs these gaps closed or separately re-accepted by Martin.

## 2. Roles
Implementer: a fresh Claude conversation started by Martin from brief files issued by Claude-review (AGENTS.md Claude-implementer section, adapted: scratch only, no branch, no PR, no repository write). Claude-review (this conversation): G0, refreeze of Stage A1-1, byte/metric verification of received evidence; never implements and never reads the implementer's conversation. Cross-model reviewer: Gemini, mandatory, read-only on the text report (scripts, logs, version/field dumps); Gemini cannot verify bytes unless Martin delivers files and the interface supports it, and must say so.

## 3. Stages and caps (spec A1: authored lines 40, STOP 36; <=2 acquisitions; <=1 GiB downloaded; <=3 GiB scratch; NT$0; one attempt each)
- A1-0 (read-only, <=12 lines): record OS/arch, CPU/RAM/disk, Python versions available (3.11/3.12/3.13), pip version, existing Blender/bpy presence, effective network facts for the 3 hosts of `specs/NCR-A1-allowlist-v2.json` (headers only), the bpy wheel list (names, Python tags, sizes) for the available Python, and the MPFB page's official download link text. No download, no install. STOP and report to Claude-review.
- Refreeze: Claude-review selects the exact bpy version, wheel filename and sha256, and the MPFB package URL/version/sha256 from the A1-0 report; Martin approves them (separate approval); allowlist v2 stage A1-1 is frozen by a docs PR; Martin's separate 授權 for A1-1.
- A1-1 (<=28 lines; cumulative <=40, STOP 36): in an isolated venv under a scratch directory, install the approved bpy wheel; verify sha256 before use; run a headless scene operation; download the approved MPFB package (single route); verify sha256; unzip and list the package files (manifest, licence files) WITHOUT executing anything from them; then install/enable MPFB headlessly via Blender's extension mechanism in a temporary user-config directory; query add-on enablement, MPFB version and the glTF exporter version; no asset pack, no human creation, no export of any character. Read and quote the package's own licence/manifest files (G3). One attempt per acquisition, no retry.
- PASS needs: headless run, MPFB enabled and callable by a query, versions recorded, hashes match, package licences read, caps respected with the exact line count reported, no network use outside the frozen hosts, repo untouched. Otherwise BLOCKED or INCONCLUSIVE with raw evidence; no auto-switch; no A1-T/A2 without separate acceptance.

## 4. Deliverables
Plain UTF-8 text report headed "[For Claude-review — NCR A1 Stage <x> report]": raw command output, hashes, versions, line count, licence file texts as found (verbatim excerpts under 15 words where copyrighted text is quoted, otherwise filenames and SPDX identifiers), logs. No binary deliverables. Evidence is checked by Claude-review (hashes recomputed if Martin supplies files; otherwise the claim stays "reported").

## 5. Gates before A1-0 starts
Martin's 批准合併 of this registration and the brief; Martin's separate 授權 for A1-0; Martin opens the implementer conversation himself and pastes the brief; Gemini access/scope for the later A1-1 review decided before A1-1 (Martin chooses how Gemini receives the text report).
