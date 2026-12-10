# NCR-CAP-C network probe N1 (v1.0)

Status: registered PROPOSED (D-247). Not authorized. Docs-only. Author: Claude-review. Follows D-246 (CAP-C PASS with caveats) and Martin's choice "1" (2026-12-10 22:59) among three MPFB delivery routes.

## 1. Question
Does a Codex Cloud task in the Martin-Hsu environment under its ORIGINAL settings (restored 2026-12-10 ~22:58: public internet OFF, package-manager preset ON, no extra domains, install/startup/secrets unset) have any outbound network at all? Stage 1 failed under modified settings at the task proxy (127.0.0.1:8080 refused), so the cause (settings vs platform) is unknown.

## 2. Scope (read-only, tiny)
- Two requests only: HEAD https://pypi.org/simple/bpy/ (a package-manager host expected to be inside the preset) and HEAD https://github.com/makehumancommunity/mpfb2 (not expected inside the preset). One request each, 15 s timeout, no redirect following, no body, headers only (<=4 KiB), no retry.
- Also record only the NAMES of proxy environment variables, and whether anything listens on the proxy port is NOT probed beyond the single curl result.
- No settings change, no install, no download, no repository edit, no file creation outside /tmp, no new fixture. <=12 executable lines, reports its own line count (pass condition: count reported).
- Same BASE rule as Stage 1: repo found under /workspace, HEAD may stay at dad6a5c2 (docs-only drift accepted in D-245); no checkout fix.

## 3. Interpretation table
- Both OK or answer from server: network exists; github host reachability decides route 2 feasibility (record exact status, Location not followed).
- pypi OK, github fails with refusal/denial: package-manager preset works, MPFB hosts blocked; next route needs extra-domain settings (Martin action) or route 2/3.
- Both fail at proxy again: the task phase has no network irrespective of our settings; routes 2 (setup phase, unproven) or 3 (Claude implements the MPFB part, needs Martin decision and cross-model review) remain.
Results never prove artifact availability, licences or rights (G1-G4 stay open).

## 4. Record of today's settings change
Codex network settings were temporarily modified (D-244) and restored 2026-12-10 ~22:58 by Claude-review in Martin's browser with his explicit approvals; before/after panel states were checked on screen. Auto-created Codex conversations may be deleted by Martin.

## 5. Not covered
No authorization. Needs Martin's "批准，合併" and a separate "授權". Probe A, MPFB acquisition, D2, T-020D1/C3/C4 untouched.
