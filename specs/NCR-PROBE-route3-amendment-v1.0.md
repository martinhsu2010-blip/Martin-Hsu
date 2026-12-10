# NCR-PROBE route-3 amendment: separate Claude-impl for MPFB acquisition (v1.0)

Status: PROPOSED (D-248). Docs-only. Authorizes nothing. Amends `specs/NCR-PROBE-capability-verification-spec-v1.1.md` operator assignment for Probe A A1 only; A2/A3, Probe B, NCR-1 are untouched and unregistered.

## 1. Why
CAP-C passed offline (D-246). Network probe N1 (D-247, report 2026-12-10 23:02) showed that a Codex Cloud task has no outbound network under the restored original settings either: pypi.org and github.com both failed at the task proxy (port 8080 refused). Stage 1 under modified settings failed the same way. Codex therefore cannot acquire MPFB (plus its large asset pack) itself. Martin chose route 3 on 2026-12-10 23:04: the MPFB acquisition and A1 technical check are done by a Claude implementer in an environment that has network.

## 2. Roles (no self-review)
- Implementer: a SEPARATE fresh Claude conversation started by Martin with an implementer brief (AGENTS.md Claude-implementer section applies; it never merges, never touches sw.js/docs/specs/CI, no binaries in the repo, scratch only, no repository change).
- This conversation stays Claude-review (G0, retrievals, independent byte/metric verification). It must NOT implement or run MPFB for this task, and it must not read the implementer's conversation (CLAUDE.md): it uses only the written report, delivered files, the spec and the reviewers' output. The bpy venv used for CAP-C verification was a verification tool only, deleted afterwards.
- Cross-model reviewer: Gemini, mandatory (COLLAB 1.1 applies again for Claude implementation; D-241 omission covered CAP-C only). Scope read-only text/metrics; if Gemini cannot receive the files privately it may review scripts, logs and field dumps only and must not claim byte verification (Claude-review still verifies bytes).
- Codex remains available only for offline Blender tasks it has proven (CAP-C) if later assigned; no automatic assignment.

## 3. Scope of this route (A1 only, proposed)
Install an exact, pinned official MPFB package (and the Blender/bpy build it needs) in the implementer's isolated scratch environment; enable it headlessly; query addon/exporter versions; no character, no asset pack, no repo edit, no public file. The asset pack (about 267 MB per S0b) is NOT part of A1. Caps carried from the spec: <=2 official package acquisitions, <=1 GiB downloaded in total, <=3 GiB scratch, one attempt each, no retries, NT$0, no account/login/credit, no D2/AI services. Network hosts for the implementer must be listed exactly in a frozen allowlist v2 before any request (candidates only: extensions.blender.org, the GitHub release hosts actually named, PyPI if a bpy wheel is chosen); no host outside it.

## 4. Gates before ANY execution (all required, in order)
1. G0 rights retrieval (documentary, Claude-review): close G1 (rig/skeleton licence: read the referenced `LICENSE.ASSETS.md` of MakeHuman) and G3 (package-internal licence/version: MPFB extensions page, frozen as R07 in the S0b list). These use the 2 remaining follow-up retrievals; a reviewed refreeze of the URL list is needed because the exact assets-licence URL must be confirmed; Martin's separate 授權 needed; processed-summary evidence limit (G6) still applies. If a licence blocks use of MPFB outputs, STOP.
2. Martin approves the exact package/version/source URL/expected checksum/licence (a separate approval, not implied by this document).
3. Implementer brief + frozen allowlist v2 reviewed by Claude-review (G0) and registered; Martin starts the implementer conversation and gives separate 授權.
4. Gemini reviewer access and scope decided and frozen before the implementer starts (Martin chooses how files reach Gemini).
5. Delivery of any binary evidence to Claude-review only by Martin's explicit transfer, as in CAP-C; no repository binaries.

## 5. Outcome handling
A1 PASS opens review of A2 only. Any missing item = BLOCKED/INCONCLUSIVE with evidence, no auto-switch. T-020D1/C3/C4 stay parked.
