# T-019B1.6 frozen environment, terminal predicate and calibration (Claude-review, pre-start)

All texts and hashes are in `freeze/env_frozen.json` (built by `freeze/build_env_frozen.py`; environment_sha256 recorded there).
- Init script per load: `localStorage.setItem('vh_settings', {quality, qualityDevice, fpsCap:30})`, plus the harness GPU_SPOOF bytes
  (sha256 prefix 9b015697e575bcb9, only getParameter 37446 -> `Test RTX discrete GPU`) for DESKTOP_MED/HIGH/ULTRA only.
  PHONE_*, TABLET_*, IGPU_* get no spoof (IGPU uses the natural software renderer). Same bytes in control, instrumented and reviewer arms.
  No FREEZE helper, no vh_save, no RAF/time/random hook. Spoof is a narrow environment exception (D-143), never labeled real hardware.
- Effective preset = derived fingerprint (`fingerprint_js`): quality, fpsCap, pedestrians, window count, body count (diagnostic, +/-2
  between identical cold loads), renderer string; expected table in env_frozen.json (11 rows, measured on unmodified BASE in C4).
- Terminal predicate (sha256 prefix f2ed0fd009afdf21): `__phDone === true` and the zero-scale winInstanced count (`zero_count_js`)
  identical over 3 snapshots 1000 ms apart, equal in control and instrumented; timeout 120 s; PHONE_LOW is source-skipped
  (`__phDone` stays false) and uses READY + 3 equal snapshots with count 0. Observer-side completion never substitutes.
- Measured smoke (unmodified BASE, TABLET_MED, one load each, NOT calibration): zero-scale count 2558 x3, fingerprint matches expectation,
  physics 600 steps = 4.14 s, draw calls 254 x30 frames.

Calibration commands (reviewer-owned, outside the executor cap; run inside P1, never selected after seeing results):
- `python3 freeze/cc_calibrate.py <control_runtime_dir> <PRESET> physics` : N = 600 `physicsWorld.step(1/60)` after the terminal predicate,
  ratio = ms(B) / ms(A), both orders; >= 5 C/C pairs for PHONE_LOW and DESKTOP_HIGH. Floor = max |ratio - 1|; rule 2 x floor < 0.10 strictly.
- `python3 freeze/cc_calibrate.py <control_runtime_dir> <PRESET> draw` : 30 consecutive frames after 20 s warmup at the spawn pose, each read
  from a direct `renderer.render(scene, camera)` then `renderer.info.render.calls` (accepted `coverage_browser.py` method; reading
  info after the game's own multi-pass frame would return only the last pass); 3 windows for PHONE_LOW, DESKTOP_HIGH, TABLET_MED;
  max absolute matched-frame difference must be < 0.5 (so 0). Anything unmatched or noisy = INCONCLUSIVE, STOP positive release.
