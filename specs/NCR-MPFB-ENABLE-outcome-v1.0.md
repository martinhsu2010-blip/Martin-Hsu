# NCR-MPFB-ENABLE outcome v1.0 (D-260)

Date: 2026-12-11. Author: Claude-review. Status: outcome recorded, verdict INCONCLUSIVE.

## Run
One execution of the frozen script (specs/NCR-MPFB-ENABLE-run-v2.sh.txt, 26 physical non-blank lines, sha256 3d2dd8e381f56932c1bc29e6a3f4b7106e2c4bbba21e85fdd8b53f20a605a617) by the earlier Claude-impl conversation, offline, authorized by Martin at 2026-12-11 22:01 (Asia/Taipei). The implementer states it typed only the frozen script, once, with no retry or fallback.

## Reported result (implementer's report, full text relayed by Martin)
- exit=139 (Segmentation fault; stdout 2194 B; stderr 0 B).
- stdout: bpy 4.2.23 from the venv, online False, user resources = scratch directory; plural operator RNA has filepath/repo/enable_on_install; STATUS Installed "mpfb"; MPFB initialization finished; RESULT {'FINISHED'}; enabled True, version (2, 0, 18), module file /tmp/ncr_a1/enable_v1_resources/extensions/user_default/mpfb/__init__.py; sentinel True, mpfb_types 241, objects 3 3; no NETWORK ATTEMPT line.
- The crash came after the last print, at interpreter shutdown. No traceback, empty stderr. Cause undiagnosed.

## Verdict against the frozen PASS reading
Every functional criterion is met. The criterion exit=0 is not met. The freeze says anything else is INCONCLUSIVE or BLOCKED. Verdict: **INCONCLUSIVE** (functional enable evidence positive; process exit anomalous). Not PASS: waiving the exit criterion after the fact would break the freeze. Not INVALID: the script ran as designed, once, with coherent output.

## Reviews
- Gemini (relayed): stdout internally consistent with a genuine offline enable inside the scratch tree; bpy-as-module SIGSEGV at shutdown with registered extensions is a known pattern but benign teardown is only inferred; agrees INCONCLUSIVE and no automatic retry. Blind spots it names: provenance is self-reported (no sha256 of the executed script or the zip in the report), containment is inferred from stdout (no filesystem diff, no OS-level network isolation), enable-only scope.
- Claude-review independent reading: agrees with the above. Note the "line 51" in the bash message cannot be matched to the 26-line count from the report alone (heredoc, blank lines and comments are not counted); this is unverified, not evidence of a deviation. Claude-review did not run MPFB and did not touch the implementer's scratch directory.

## Not concluded
No claim about MPFB assets, rig/morph/texture licences (G1 open, G3 partial, G2/G8 open), character generation, persistence across processes, or the cause of the crash. Production stays BLOCKED. production_admitted=false.

## Options for Martin (no default, nothing authorized)
A. Accept the probe as "enable works offline, exit 139 recorded as a caveat" and move on to a separate scope review. No new run.
B. Ask ChatGPT for a separate diagnostic probe spec (new directory name, new G0, new authorization quoting its script sha256), e.g. with faulthandler or explicit add-on disable before exit, plus a filesystem diff and script/zip hashes in the evidence.
STOP_EXISTS blocks any rerun in enable_v1_resources. No automatic retry, fallback, download or rights retrieval.
