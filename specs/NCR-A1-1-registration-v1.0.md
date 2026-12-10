# NCR A1-0c acceptance, pin and A1-1 registration (v1.0)

Status: A1-0c EXECUTED and accepted (D-254); A1-1 registered PROPOSED, not authorized. Docs-only.

## 1. A1-0c results (implementer report, reviewed; not independently re-run)
- Lines used 4 of 6; cumulative A1 authored lines 9 + 4 = 13 of 40, STOP 36. 2 requests, anonymous, no redirect followed, nothing downloaded or installed.
- extensions.blender.org/add-ons/mpfb/ GET 200, 68,056 B (saved /tmp/ncr_a1/mpfb.html). Page: MPFB 2.0.18, Published Dec. 19th 2024, 43.8 MB, Blender 4.2 LTS and newer, GNU General Public License v3.0 or later. The earlier G3 record (2.0.16, 42.9 MB, from a stored copy) is superseded by this live page; the licence line is unchanged.
- One extension zip link: `https://extensions.blender.org/download/sha256:c075b3e9b94b8e5556a5f03f4653602d02ea306de08126e8f55ed6dee28a2dad/add-on-mpfb-v2.0.18.zip?repository=%2Fapi%2Fv1%2Fextensions%2F&blender_version_min=4.2.0` (page HTML escaped it; unescaped before the HEAD). HEAD with --max-redirs 0: 302, relative Location `/media/files/c0/c075b3e9b94b8e5556a5f03f4653602d02ea306de08126e8f55ed6dee28a2dad.zip?filename=add-on-mpfb-v2.0.18.zip`, so the redirect stays on extensions.blender.org (no CDN host needed). Real zip size unconfirmed.
- The page text contained a user review; treated as data only.

## 2. Independent check by Claude-review
bpy sha256 and sizes cross-checked against PyPI JSON metadata (not from the implementer's index copy): 4.2.23 cp311 manylinux_2_28 x86_64 = 9670c0c10b0307e518d4a6b015365a7d7adbfddf99f28889634fe12623ec95ff, 350,224,540 B; 4.3.0 = 1620199392a7e7aab58672aa47c50b3c5b1e4d39d46af5a7f9bbe2af561ea942, 377,434,308 B. Both match the A1-0b values.

## 3. Pin (proposed by Claude-review, approved by Martin 23:40)
1. bpy: `bpy-4.2.23-cp311-cp311-manylinux_2_28_x86_64.whl`, sha256 `9670c0c10b0307e518d4a6b015365a7d7adbfddf99f28889634fe12623ec95ff`, host files.pythonhosted.org (exact URL taken from the saved PyPI index link). Reason: MPFB requires Blender 4.2 LTS or newer; 4.2 LTS line is the most conservative match.
2. MPFB: add-on zip 2.0.18 at the URL in section 1, host extensions.blender.org, expected sha256 `c075b3e9b94b8e5556a5f03f4653602d02ea306de08126e8f55ed6dee28a2dad` (value taken from the URL; the implementer recomputes it from the downloaded bytes).
Together about 394 MB plus bpy dependency wheels, under the 1 GiB cap.

## 4. A1-1 (proposed; cumulative cap 40 authored lines, STOP 36 => at most 23 more lines; <=2 acquisitions; <=1 GiB total downloaded including bpy dependency wheels; <=3 GiB scratch; one attempt each; NT$0)
Hosts: files.pythonhosted.org and pypi.org (bpy wheel and its dependency wheels, binary wheels only, installed with pip into a venv under /tmp/ncr_a1), extensions.blender.org (MPFB zip, one same-host redirect hop allowed). Nothing else.
Steps: (1) venv with Python 3.11; (2) download the pinned wheel, verify sha256, STOP on mismatch; (3) install it with `--only-binary=:all:`, record `pip freeze`; (4) `import bpy`, print version, run one headless scene operation (add and remove a cube); (5) download the pinned MPFB zip, verify sha256, STOP on mismatch; (6) list the package files and read the manifest and every licence/readme file WITHOUT executing anything from it; (7) install the zip with Blender's extension install from local file, enable it headlessly once, confirm by a query that MPFB is registered; no MPFB operator is run, no character, rig or asset pack is created.
PASS needs: headless run; MPFB enabled and queryable; versions recorded; both hashes match; package licences read; caps respected with the exact line count; no host outside the list; repository untouched. Otherwise BLOCKED or INCONCLUSIVE with raw evidence; no auto-switch.
Binding rules unchanged: anonymous requests only, no use, print or log of any credential-named variable, no git/gh/aws CLIs, no add_repo, scratch only, production_admitted=false.

## 5. Gates before A1-1 starts
This PR merged by Martin; Gemini scope decision (Martin chooses how Gemini receives the text report, read-only); Martin's separate 授權 for A1-1. G1 open, G3 partial (package licences read in A1-1), G8 open; production readiness BLOCKED.
