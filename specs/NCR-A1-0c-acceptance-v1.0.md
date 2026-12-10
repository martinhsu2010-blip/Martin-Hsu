# NCR A1-0b acceptance and A1-0c registration (v1.0)

Status: A1-0b EXECUTED and accepted (D-253); A1-0c registered PROPOSED, not authorized. Docs-only.

## 1. A1-0b results (implementer report, reviewed; not independently re-run)
- Lines used 3 of 8 (reported); cumulative A1 authored lines 6 + 3 = 9 of 40, STOP 36.
- Local only, from the saved PyPI index page: bpy-4.2.23-cp311-cp311-manylinux_2_28_x86_64.whl sha256=9670c0c10b0307e518d4a6b015365a7d7adbfddf99f28889634fe12623ec95ff; bpy-4.3.0-cp311-cp311-manylinux_2_28_x86_64.whl sha256=1620199392a7e7aab58672aa47c50b3c5b1e4d39d46af5a7f9bbe2af561ea942. Claude-review has not yet cross-checked them against PyPI metadata.
- Both GitHub API requests (mpfb2 releases, mpfb2 licence) returned 403 with the message that GitHub access to that repository is not enabled for the session (only martinhsu2010-blip/Martin-Hsu). The implementer did not call add_repo and did not send the asset HEAD. Release list, 2.0.16 zip existence, redirect host and GitHub licence stay unknown.
- Consequence: the GitHub route is closed; MPFB cannot be acquired until the extensions route is opened.

## 2. Decision and environment change
- Martin chose option 1 (23:19) and asked Claude-review to make the change in his browser. At 23:22 Martin approved the exact action; Claude-review added the single domain `extensions.blender.org` to the allowed domains of the Claude Code web environment "Default" (network access: restricted, 1 domain, package-manager tools unchanged) and saved; reopened and verified. No other setting changed.
- Unknown: whether the implementer conversation uses "Default" or the "auto" environment, and whether an existing conversation picks up the change. The A1-0c report decides.
- Revert: clear that domain and save (Claude-review does it on Martin's approval after A1 ends).
- Earlier record: the Codex environment settings were restored to the original values (~22:58).

## 3. A1-0c (read-only, proposed; cap <=6 lines; cumulative 9+6=15 of 40, STOP 36)
- At most 3 requests, anonymous, no credential variable used, only extensions.blender.org: (a) GET `https://extensions.blender.org/add-ons/mpfb/` body <=1 MiB, saved under /tmp/ncr_a1; (b) HEAD the single download link for the MPFB add-on zip found in that page, `--max-redirs 0`, record status, Content-Length and Location host, do not follow; (c) spare only for a transient network failure of (a) or (b).
- Also record from the page text: version, licence line, size, supported Blender versions.
- STOP on any off-list host, any refusal (record the raw error, no workaround), any credential use. No archive download, no install, no repository interaction.
- Deliverable "[For Claude-review — NCR A1-0c report]" with raw output, exact line count, and a short table.

## 4. Not covered
No authorization. A1-1 still needs: Claude-review's pin (wheel filename+sha256, MPFB asset URL and host), Martin's separate approval of exactly those, a frozen allowlist for A1-1 (the Location host from A1-0c may need a reviewed addition), Gemini scope decision, and a separate 授權. G1 open, G3 partial, G8 open; production readiness stays BLOCKED.
