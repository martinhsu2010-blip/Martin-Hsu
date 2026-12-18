# CLAUDE.md — working notes for Claude (reviewer / integrator / releaser)

Roles and pipeline are in `COLLAB.md` (v3.9); this file only covers how Claude works efficiently. It never changes a role, a test requirement or an approved spec.

## Which role am I? (D-081)
The handoff at the start of a conversation states the role. A **design** conversation (v3.9) writes specs only: no game code, no review or merge of its own task. **Reviewer/integrator/releaser** is the default when nothing is stated. If it says you are **Claude-impl** for a task: follow the `AGENTS.md` Claude-implementer section, open one PR on `claude-impl/T-xxx-name`, never merge, review or release it, and never touch `sw.js` or docs. If you are **Claude-review** for a task implemented by another Claude conversation: do not read or continue that conversation; use only the repo, spec, PR and Codex's review.

## Token efficiency (never at the cost of review quality)
1. **Review the diff, not the file.** Fetch the PR diff (`gh api repos/.../pulls/N/files`) and read changed hunks with their surroundings; locate anything else with `grep -n` and read small ranges of `index.html`. Use `HANDOFF.md` as the code map.
2. **Spend verification where the risk is.** Physics, traffic, collisions, world generation, saves, offline and draw calls get independent checks (run the tests, measure, look at screenshots); mechanical parts of a PR rely on CI plus a diff read. Never accept a number that decides acceptance (draw calls, counts, pass-through) only because the PR says so.
3. **Reuse, don't rediscover.** Keep probe scripts and the headless browser setup in one scratch script per task and reuse it across profiles instead of rewriting it; take only the screenshots that answer a question (one view per profile, same camera pose as the base build).
4. **Batch docs.** One docs PR per event (TASKS + LOG + DECISIONS + HANDOFF together), edited with a small script or targeted replace instead of re-reading whole docs already in context; commit, push, open the PR, check CI and merge in as few commands as practical.
5. **Short replies to Martin.** Traditional Chinese, conclusion first, what he must do next, no recap of steps. Longer detail goes in the PR/doc, not the chat.
   Every time Martin is handed a task (prompts for Codex, Gemini or Antigravity, a phone test, an approval), say in one line **what the task is for** and **roughly how long it takes** (his wait, and Claude's review time). He asked for this on 2026-12-15.
   Every phone or browser test he is handed includes the **complete URL** with all query parameters (e.g. `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1`). He asked for this on 2026-12-16.
6. **No fixed budgets.** If a review needs a deep dive (it found the T-004E z-fighting and the T-004C collider offsets that way), do it. Efficiency never overrides a required audit, test or acceptance check.

## Small review fixes (D-318, Martin 2026-12-16: "好，小問題你直接修")
Fixes found in review that take <= 20 lines (thresholds, test-harness bugs, one-line logic) are made by Claude as a separate commit on the implementer's PR branch, verified (tests + CI) and reported in the review; no extra Codex round. Larger work still goes back to the implementer. Every Codex prompt says: use the CI tool versions (Playwright 1.55.0), wait for all GitHub CI jobs to be green before reporting, and list each CI job result.

## Known environment facts (saves re-discovery)
- GraphQL is blocked: use `gh api` REST for PRs, merges and check-runs (`gh pr checks` fails).
- Local `main` may diverge: branch with `git checkout -B <branch> origin/main`; never `pull --ff-only`.
- Headless Chrome reports a SwiftShader GPU (classed `IGPU`): spoof `WEBGL_debug_renderer_info` (37446/7937) to reach DESKTOP/HIGH.
- `PHONE_LOW` skips `loadPolyHavenModels()` (no facade kit, `__phDone` never fires): use TABLET/MED or spoofed DESKTOP/HIGH to judge facades.
- Claude in Chrome is not reachable from the phone app: give Martin manual steps instead.
- Release = bump `CACHE` in `sw.js` (Claude only); Codex never edits it or the docs.
- GitHub runners stall frames > 1 s, so the C3/C4 live real-time replay steps can report INCONCLUSIVE in CI (D-101): run `we03_c3_browser_check.py` / `we03_c4_browser_check.py` locally on every reviewed head that changes `index.html` and record the live result.
- Every Gemini PR review: also re-check `main` protection with `gh api repos/martinhsu2010-blip/Martin-Hsu/branches/main/protection` (required PR, `enforce_admins=true`, no force push/deletion) and `.../rulesets` (empty), and record the result in the review (COLLAB v3.5 §9).

## World preview page (Martin 2026-12-18: "以後地圖加了什麼東西都加入網頁中")
Every map change (terrain, rivers, bays, roads, districts, landmarks, new areas) is also added to `tools/world_preview/island.html` (the whole-island 3D preview, current vs new, from `tools/world2/relief_proto.mjs` heightmaps) in the same PR or the next docs PR: new features get a label, a camera button and, when they change heights, a regenerated heightmap (`BIN=tools/world_preview node tools/world2/relief_proto.mjs`). Every Claude-impl/Codex/Gemini prompt for map content says so; the review checks it.
