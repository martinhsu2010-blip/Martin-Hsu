# NCR-CAP-C Stage 1 acceptance (v1.0)

Author: Claude-review. Status: Stage 1 EXECUTED under Martin's 授權 (2026-12-10 22:15); outcome INCONCLUSIVE for network, PASS for BASE and offline tooling. Docs-only. Refreeze proposal in section 4; Stage 2 NOT authorized.

## 1. What ran
Codex Cloud, environment Martin-Hsu (settings applied 2026-12-10 22:13: public internet OFF, package-manager preset OFF, 4 extra domains pypi.org, files.pythonhosted.org, extensions.blender.org, github.com; install/startup/secrets unchanged). Three attempts: (1) run in a non-repo workspace (/workspace, no .git, C0 facts only, C1 failed at proxy), (2) v2 stopped at the repo precheck, my precheck was too strict (my error), (3) v3 found the checkout at /workspace/Martin-Hsu and completed Steps 1-3. Raw output was reviewed line by line (Martin pasted it; no file bytes were transferred).

## 2. Findings (raw output, independently checked)
- BASE: repo `/workspace/Martin-Hsu`, branch `work`, clean, HEAD `dad6a5c2…` (D-238, #328), requested `c402e513…`. HEAD is stale. Claude-review recomputed `git diff dad6a5c2..c402e513`: only specs/ and DECISIONS/TASKS/LOG/HANDOFF changed; index.html, sw.js, Xbot, Michelle, Soldier unchanged. Codex's five sizes and SHA-256 equal the D-239 ledger (all MATCH). Exact-input equivalence accepted for Stage 2 (docs-only drift; no checkout reset needed).
- Environment: Linux x86_64 6.18.64, 3 cores, ~9.9 GB RAM, 7.5 GB free in /workspace and /tmp, Python 3.12.14, pip 26.2.2, `bpy` not importable, **`/usr/bin/blender` present, Blender 4.3.2**.
- C1: HTTP_PROXY, HTTPS_PROXY, NO_PROXY are set (names only recorded). All four requests failed at once with curl exit 7 "Failed to connect to proxy port 8080 after 0 ms". That is no network path in the task phase, not an HTTP answer from any frozen host: H1-H4 are BLOCKED/UNPROVEN, not "denied" and not "reachable". Cause not established (proxy not running vs setting not applied vs policy); no workaround attempted.
- Codex did not report its executable-line count (required by the block). Finding F1: counted conservatively as the full Stage 1 cap of 36.
- Not established: file download/attach UI in task results, setup-vs-task network difference, Codex-specific terms.
- Process notes: Claude-review's first attempt to create an isolated environment failed (one environment per repository), two auto-created Codex conversations remain ("編輯 Martin-Hsu", "設定 Martin-Hsu"), settings were changed and published only on Martin's explicit approval.

## 3. Verdict
Stage 1: BASE PASS, tooling PASS (preinstalled Blender 4.3.2), network INCONCLUSIVE/BLOCKED. CAP-C overall: not decided.

## 4. Refreeze proposal (allowlist v1.1, `specs/NCR-CAP-C-allowlist-v1.1.json`)
- CAP-C needs no network: use the preinstalled Blender 4.3.2, so H1/H2 (bpy wheel) are dropped and no install checkpoint exists (spec C1/C2 allow removal by approved refreeze). H3/H4 stay informational only and are NOT proven.
- Stage 2 (separate 授權 and separate block): C2 real headless Blender 4.3.2 run, C3 original primitive NCR-CAP-C-FIXTURE (.blend <=2 MiB, .glb <=64 KiB), fresh-process reopen of the .blend, hashes/sizes, private download by Martin, direct attach to Claude-review, my independent reopen (needs Blender or bpy in my own environment, separate permission, autoexec disabled; otherwise INCONCLUSIVE). Stage 2 uses no network, writes only under /tmp, edits nothing in the repo, <=36 executable lines (cumulative 72 STOP), reports its line count, one attempt, no retry.
- Open risk carried forward: MPFB acquisition has no proven network path (H3/H4 BLOCKED). A later Probe A cannot rely on network; it would need a separately approved delivery route for the MPFB package. This does not block CAP-C Stage 2.
- Martin's Codex settings stay as modified until Martin chooses to restore them; restoration is recommended after Stage 2 (preset ON, extra domains empty) because Stage 2 needs no network.
