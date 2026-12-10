# NCR-CAP-C registration and environment G0 (v1.0)

Status: registered PROPOSED (D-243). Not authorized. Docs-only. Author: Claude-review. Governing text: `specs/NCR-PROBE-capability-verification-spec-v1.1.md` section 1.1 (C0-C4) and G0 conditions C1-C5 in `specs/NCR-s0b-probe-g0-review-v1.0.md`. Parent: T-021A (NCR-0), accepted S0a/S0b (D-239, D-242).

## 1. Scope (unchanged from spec 1.1)
Minimal Codex capability check, NOT Probe A: real headless Python/Blender (bpy), one original primitive fixture NCR-CAP-C-FIXTURE (.blend <=2 MiB, .glb <=64 KiB), native private download by Martin, direct attach to Claude-review, independent hash and reopen check. No MPFB install, no character, no repo edit, no new terms retrieval, NT$0. Operator Codex (conditional); verifier fresh Claude-review (mandatory); extra reviewer OMITTED for CAP-C only (D-241). Cap 80 executable lines, STOP at 72.

## 2. Environment G0 (observed 2026-12-10 ~21:50 Asia/Taipei, read-only, in Martin's own signed-in browser at his request)
- Account plan shown: Plus. One Codex Cloud environment: `Martin-Hsu` -> repo `martinhsu2010-blip/Martin-Hsu`, branch main, sharing "private".
- Install commands: unset. Startup skills: unset. HTTP secrets: none. Environment variables: none.
- Internet: "enable all public internet" OFF. "Package-manager domains" preset ON (host list not shown). "Extra allowed domains": none. This is a preset plus a custom-domain field, so exact-host enforcement is possible only if the preset is turned OFF and the frozen hosts are entered as extra domains (condition C1). If the preset cannot be turned off, STOP and return to Martin.
- SSH access toggle shows ON (observed only; not part of CAP-C; no change requested here).
- Not established: whether the extra-domain list applies to setup phase, agent phase or both; whether task results offer file-download buttons (Martin reported "can download" for item 3, unverified by Claude); OS/arch, disk, RAM, Python version; result of the earlier "READ-ONLY connectivity check" (a desktop-app local task, not readable on the web).
- Incident record: opening the environment "Edit" action in the web UI automatically created a new Codex conversation "編輯 Martin-Hsu" (draft environment editor). No message was sent, nothing was saved or published, no setting changed. It is a UI side effect and can be deleted by Martin. Not authorized in advance; recorded for transparency.

## 3. Frozen allowlist
`specs/NCR-CAP-C-allowlist-v1.0.json` (4 exact hosts, 4 requests, agent phase only, one route: official bpy wheel from PyPI). Download.blender.org is excluded (one route only). The GitHub release-asset host and the exact bpy wheel URL/SHA-256 stay reserved/unfrozen until C0 facts and a reviewed refreeze plus Martin's separate approval of the exact package. H2-H4 prove reachability only, never artifact availability.

## 4. Conditions before CAP-C may start (all required, each by Martin's explicit action or answer)
1. Isolation (spec C0): use a separately approved isolated environment (proposed name `Martin-Hsu-CAPC`, no secrets, same repo read-only use) with preset OFF and exactly H1-H4 as extra domains; do not change the existing `Martin-Hsu` environment for other tasks. Martin alone changes settings; any computer-use assistance needs his explicit permission for that step, and nothing is saved without his "OK".
2. Sanitized screenshot of the final settings before and after, reviewed by Claude-review (G0 re-check). Broad or preset-only internet = STOP.
3. Separate Martin "授權" for CAP-C itself (this registration authorizes nothing).
4. Install checkpoint: exact bpy version, wheel URL, expected SHA-256, licence, pinned dependencies (<=4 files, <=1 GiB received, <=3 GiB footprint) approved by Martin before any download.
5. BASE: Codex records actual HEAD vs requested main SHA and the five protected-file SHAs against the D-239 ledger; stale or non-equivalent HEAD = STOP.
6. Transfers: Martin downloads unchanged .glb and .blend and attaches them to Claude-review under a separate explicit permission; no public link, repo commit, base64, zip wrapper or renamed extension.
7. Claude-review reopening of the .blend needs Blender/bpy in its own environment (separate permission, autoexec disabled), else INCONCLUSIVE.

## 5. Outcomes
PASS only per spec C4. Anything missing = BLOCKED or INCONCLUSIVE with evidence. On FAIL/BLOCKED return to Martin: PARK, separately approve Claude-impl, or design a split compromise. Nothing automatic. T-020D1, C3, C4 stay PARKED; Probe A and its reviewer decision stay open and unregistered.

## 6. Out of scope now
No setting change, environment creation, task, execution, retrieval, install, generation, transfer, spend, binary, runtime change or CACHE bump.
