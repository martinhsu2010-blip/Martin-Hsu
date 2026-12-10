# NCR-CAP-C acceptance (v1.0)

Author/verifier: Claude-review (fresh, independent). Status: Stage 2 EXECUTED under Martin's 授權 (2026-12-10 22:46). Verdict: **CAP-C PASS WITH CAVEATS**. Docs-only. A PASS opens review of Probe A A1; it authorizes nothing.

## 1. Evidence
Codex Cloud task (environment Martin-Hsu, repo checkout dad6a5c2 accepted as docs-only drift in `specs/NCR-CAP-C-stage1-acceptance-v1.0.md`), preinstalled Blender 4.3.2, offline, scratch `/workspace/scratch/ncr_capc`, repository clean (git status empty, HEAD unchanged). The three scripts ran as frozen; raw output reviewed line by line.
- Fixture NCR-CAP-C-FIXTURE: `.blend` 404,256 B sha256 `7fc7ed21f06f126ecea455800e6caac69ec0adf31b0d526ceea3cd6b3da88114`; `.glb` 1,968 B sha256 `369d748c493f48fb9c411eaa2f3d7e05b9aceeceaf060d85bf84df1ebed2ecc5`.
- Transfer: Martin downloaded both files from the Codex task (the task offered a download link) and attached them unchanged to Claude-review; bytes and SHA-256 equal Codex's report. Both extensions (.blend, .glb) were accepted by the receiving side.
- Independent verification by Claude-review: GLB parse (magic glTF, version 2, declared length 1,968 = actual, 1 node, 1 mesh, 1 material, 12 triangles, indices < 24, no images/extensions/scripts); .blend structure (Blender 4.3 header, ends at ENDB, 1 OB/ME/MA, 0 text blocks); full reopen in a fresh process with bpy 5.3.1 in an isolated venv under /tmp (separately approved by Martin, autoexec off, official PyPI package, not in the repo): opened as file version 4.3.34, object NCR_CAPC_FIXTURE, 1 mesh, 1 material, 0 texts/images, 8 vertices, 6 polygons, 12 triangles, dimensions 1.0 x 1.0 x 1.0, material colour (0.2, 0.5, 0.8, 1.0); GLB re-import gave 1 object, 12 triangles. The venv is scratch and is not an approved production tool.
- Gate mapping: C0 environment and cost: Plus plan, no charge or credit use observed (PASS); C1: required hosts none after refreeze v1.1, BASE verified (PASS); C2 headless Blender run (PASS); C3 binary creation, fresh-process reopen by sender, delivery, independent receiver reopen (PASS).

## 2. Caveats (carried forward)
1. Codex did not report its executable-line count in either stage (F1, repeated). Computed by Claude-review: scripts 24 lines plus about 10 shell lines, i.e. within the Stage 2 cap 36; cumulative with the conservatively counted Stage 1 (36) is at most about 70 of STOP 72, no overrun evidenced. Future blocks must make the count part of the pass condition.
2. The task network was unreachable (proxy 127.0.0.1:8080 refused); H1-H4 stay BLOCKED/UNPROVEN. CAP-C did not need network. MPFB acquisition has no proven path: a later A1 needs a separately approved route to bring the MPFB package into the environment.
3. Delivery was by a download link offered by the task. Whether the link is private to Martin's account was not verified by Claude-review. No size limit was established beyond the observed 404 KiB .blend; the 4 MiB / 16 MiB production envelopes remain UNPROVEN.
4. Codex's Blender 4.3.2 is a distro build used from `/usr/bin/blender`; its package-internal licence was not reviewed (G3 gap). The fixture is a primitive only and proves nothing about MPFB, rigging, textures or licences (G1-G4 remain open). production_admitted=false.
5. Martin's Codex network settings remain modified (preset OFF, 4 extra domains) until he restores them; Stage 2 needed none. Two auto-created conversations may be deleted by Martin.

## 3. Next (none authorized)
Options for Martin: restore Codex network settings; decide Probe A registration (A1 needs the MPFB delivery route and the reviewer decision, Gemini or omit); or PARK. Probe A, NCR-1, D2, T-020D1/C3/C4 untouched.
