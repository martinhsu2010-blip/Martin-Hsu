# NCR A1-0 acceptance and A1-0b addendum (v1.0)

Status: A1-0 EXECUTED and accepted (D-252); A1-0b registered PROPOSED, not authorized. Docs-only.

## 1. History
- Attempt 1 (23:12): Martin pasted brief v1 into Codex by mistake. Report evidence (Codex paths, Codex proxy variables, same machine as CAP-C) shows a Codex task, not a Claude implementer. Read-only, 9 lines, nothing downloaded; third confirmation that Codex tasks have no outbound network. INVALID for route 3; no harm.
- Attempt 2 (23:14): brief v2 in a fresh Claude conversation (Claude Code on the web, Ubuntu 24.04.5, 4 CPU, 15 GiB RAM, 60 GiB free). Report reviewed line by line; Claude-review did not read that conversation.

## 2. A1-0 results (implementer report, reviewed; not independently re-run)
- Lines used 6 of 12 (reported). Scratch /tmp/ncr_a1, outside any repository; the only saved file is the PyPI index page (93,993 bytes). Nothing downloaded or installed; no git command run.
- Python: 3.11.18 (/usr/bin/python3.11), 3.12.3, 3.13.18 (default); no Blender; no bpy; pip 24.0.
- Network through the agent proxy: pypi.org/simple/bpy/ HEAD and GET 200 (93,993 B); files.pythonhosted.org/ HEAD 404 (host reachable); extensions.blender.org/add-ons/mpfb/ BLOCKED, proxy 403 "no rule or network setting allows this host" (session settings). MPFB download text not obtained.
- bpy wheels (x86_64 manylinux_2_28): cp311 has 4.2.0, 4.2.13, 4.2.15, 4.2.17-4.2.23, 4.3.0, 4.4.0, 4.5.x, 5.0.0, 5.0.1; cp313 has 5.1.0-5.3.1; no cp312. Sizes not shown by the index.
- Credential-named environment variables exist in the implementer session (GH_TOKEN, GITHUB_TOKEN, cloud tokens, AWS keys). Names only were printed, none used. Binding rule for A1-1: no use, print or log of any credential variable; no git, gh, aws or cloud CLI; no authenticated request.

## 3. Findings and consequence
1. The official extensions route is blocked in the implementer session by network settings that are Martin's to change. The registered allowlist (v2) allows a GitHub route only by refreeze when the extensions route is unavailable; it is unavailable.
2. bpy candidate: Python 3.11 with a Blender 4.2 LTS-line wheel is the most conservative match for MPFB's stated "Blender 4.2 LTS and newer" (a user review reports trouble on 4.5); 4.3.0 matches the CAP-C fixture generation. Final pin is Claude-review's, from index hashes, after A1-0b.
3. Wheel sha256 values are in the saved index page's link fragments; A1-0b extracts them locally (no network).

## 4. A1-0b (read-only, proposed; cap: <=8 lines; cumulative A1 count 6+8=14 of 40, STOP 36)
- Local only: from /tmp/ncr_a1/bpy.html print, for the cp311 manylinux_2_28 wheels of 4.2.23 and 4.3.0, the exact filename and the sha256 in the link fragment.
- Network, at most 3 requests, no archive download: (a) GET `https://api.github.com/repos/makehumancommunity/mpfb2/releases?per_page=5` unauthenticated (do not send any token), body <=256 KiB, record tag names, dates, asset names and sizes; (b) HEAD of the browser_download_url of the single MPFB add-on zip whose version equals 2.0.16 (or the newest listed, report which), `--max-redirs 0`, record status and the Location header host (do not follow it); (c) GET of the repository LICENSE file listing only via the same API (`https://api.github.com/repos/makehumancommunity/mpfb2/license`, headers plus the `license.spdx_id` field). Hosts: api.github.com, github.com only. The redirect/asset host named by Location (for example a githubusercontent host) is RECORDED, NOT FOLLOWED; Claude-review refreezes it before A1-1.
- STOP on any off-list host, any refusal (record the raw error, no workaround), any credential use.
- Deliverable "[For Claude-review — NCR A1-0b report]" with raw output, exact line count, and a table. No install, no download of any archive, no repository interaction.

## 5. Not covered
No authorization. A1-1 still needs: Claude-review's pin (wheel filename+sha256, MPFB asset URL and host), Martin's separate approval of exactly those, a frozen allowlist v3 for A1-1, Gemini scope decision, separate 授權. Probe A A1-T/A2/A3 untouched.
