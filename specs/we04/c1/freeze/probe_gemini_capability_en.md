# T-019C1 pre-start capability probe for Gemini (read-only; paste to Gemini)

You are being asked to run a read-only capability check for task T-019C1. Do not modify any file in any repository, do not push, do not download any model, texture or other asset binary, and do not log in anywhere. Answer in English with the exact commands you ran and their outputs.

Inputs: the HTML page `Download_WE04A2_Stage2_Rev3.html` that Martin attaches (it embeds a base64 tar.xz). Repository: https://github.com/martinhsu2010-blip/Martin-Hsu (public clone with FULL history, not shallow; run `git rev-parse --is-shallow-repository`, it must print false).

1. Decode the archive from the page to `we04a2_stage2_raw_evidence.tar.xz`. Report byte size and SHA-256. Expected: 47,216 bytes and 13d37314b11efae12b0af3d839c8dbeba1dce6f90175c5115c5e932bf80a0e85.
2. List the members safely (`tar -tvJf`), report the member count and confirm there is no absolute path, no `..`, no symlink or hardlink. Expected: 19 regular files.
3. Open `audit_manifest.json` inside the archive, read the list `evidence_files_excluding_self`, recompute the SHA-256 of each listed file and report how many match. Expected: 18 of 18.
4. Retrieve ONE documentary source only: https://raw.githubusercontent.com/google/draco/master/LICENSE. Report the HTTP status, UTC time, byte count, SHA-256 of the response and its first line. Do not retrieve anything else.
5. Check out the repository at main and run, with full output and exit code for each: `python3 tools/test/syntax_check.py`, `python3 tools/test/i18n_check.py`, `node tools/test/i18n_check.mjs`, `node tools/test/hud_check.mjs`, `node tools/test/camera_check.mjs $(git rev-parse HEAD)`, `node tools/test/traffic_check.mjs`, `node tools/test/collision_check.mjs`, `node tools/test/suburb_check.mjs`, `node tools/test/urban_check.mjs`. Expected: nine exit codes 0.
6. Report `python3 --version` and `node --version`.
7. Reachability: for each URL in the list below, report only the HTTP status (use `curl -s -o /dev/null -w '%{http_code}' -m 15 URL`). Do not save or read the bodies.
   https://raw.githubusercontent.com/mrdoob/three.js/r160/LICENSE
   https://raw.githubusercontent.com/google/draco/master/LICENSE
   https://google.github.io/draco/
   https://sketchfab.com/3d-models/ferrari-458-italia-57bf6cc56931426e87494f554df1dab6
   https://sketchfab.com/licenses
   https://polyhaven.com/license
   https://raw.githubusercontent.com/fontsource/font-files/main/fonts/google/orbitron/LICENSE
   https://raw.githubusercontent.com/pmndrs/cannon-es/master/LICENSE
   https://raw.githubusercontent.com/zeux/meshoptimizer/master/LICENSE.md
   https://kenney.nl/assets/car-kit
   https://opengameart.org/content/car-kit
   https://www.mixamo.com/
   https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html
   https://creativecommons.org/licenses/by/4.0/legalcode
   https://registry.npmjs.org/three/0.160.0
8. Can you do a partial (blobless) git clone and list a tree without fetching blobs? Run: `git clone --filter=blob:none --no-checkout --depth 1 --branch r160 https://github.com/mrdoob/three.js /tmp/t3 && git -C /tmp/t3 ls-tree -r HEAD | grep -c "examples/jsm/libs/draco/gltf/"` and report the output. Never run `git ls-tree -l`, `git grep` or `git show` of a binary path in that clone (they fetch blobs). If you cannot clone, say so.

End with one line: PASS if items 1, 2, 3, 5 match the expected values and items 4, 6, 7 and 8 produced output, otherwise FAIL and which items.
