# NCR-CAP-C environment amendment (v1.0)

Status: PROPOSED (D-244). Amends `specs/NCR-CAP-C-registration-v1.0.md` section 4 condition 1 only. Docs-only. Authorizes nothing.

## 1. Why
Condition 1 required a separately created isolated environment. On 2026-12-10 ~22:05 Martin approved "幫我設定"; Claude-review tried the web "create environment" flow in Martin's signed-in browser. The product allows one environment per repository: the flow opened the same `Martin-Hsu` environment settings (install commands unset, preset ON, no extra domains) and started an automatic Codex "environment onboarding" conversation that begins running the repository in the cloud. Claude-review pressed Stop; no setting was changed, saved or published. Two auto-created conversations ("編輯 Martin-Hsu", "設定 Martin-Hsu") remain and may be deleted by Martin. No isolated environment exists.

## 2. Amended condition 1 (Martin chose this on 2026-12-10 22:06: "批准")
Temporarily edit the existing `Martin-Hsu` environment, only for the CAP-C window, then restore it.
- Before change: capture a screenshot of the full settings (record preset ON, extra domains none, install/startup unset, secrets/env none, SSH shown ON).
- Temporary state: public internet OFF; package-manager preset OFF; extra allowed domains exactly the 4 hosts of `specs/NCR-CAP-C-allowlist-v1.0.json` (pypi.org, files.pythonhosted.org, extensions.blender.org, github.com); install commands, startup skills, secrets, env vars unchanged (unset). Nothing else touched (not SSH, not repo binding, not sharing).
- Save only with Martin's explicit "OK" for that save. Do not use "save and publish" through an automatic onboarding conversation; Claude-review must not let Codex's onboarding run (it executes the repo). Use the settings panel only.
- After CAP-C ends (any outcome, or after 24 h without a CAP-C task, or when Martin says stop): restore the original state (preset ON, extra domains empty), with before/after screenshots. Martin is told that during the window his other Codex tasks can reach only the 4 hosts.
- If the panel cannot disable the preset or enter exact domains, STOP; broad or preset-only internet is not equivalent.
- Unknown (to be recorded at C0): whether the extra-domain list applies to setup, agent or both phases.

## 3. Unchanged
Allowlist, 4 requests, bpy route, install checkpoint, transfer permission, reviewer, caps and NT$0. Separate Martin "授權" for CAP-C is still required; Martin's settings "OK" is a separate act from that. CAP-C is not started.
