#!/usr/bin/env python3
"""Freeze per-preset environment texts and their sha256 (Claude-review owned). Usage: build_env_frozen.py OUT.json."""
import sys, json, hashlib, subprocess
spoof = subprocess.check_output(['git', 'show', 'origin/main:tools/test/we03_e2_browser_check.py'], text=True)
start = spoof.index('GPU_SPOOF = """') + len('GPU_SPOOF = """')
SPOOF = spoof[start:spoof.index('"""', start)]
INIT = "localStorage.setItem('vh_settings',JSON.stringify({quality:'%Q%',qualityDevice:'%D%',fpsCap:30}));"
FP = ("() => { const v = __VH, g = v.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info');"
      " return { quality: v.STATE.quality, fpsCap: v.STATE.fpsCap, pedestrians: v.WORLD.pedestrians.length,"
      " windows: v.WORLD.winInstanced ? v.WORLD.winInstanced.count : 0, bodies: v.physicsWorld.bodies.length,"
      " renderer: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : null }; }")
ZERO = ("() => { const w = __VH.WORLD.winInstanced, m = new __VH.THREE.Matrix4(), p = new __VH.THREE.Vector3(),"
        " q = new __VH.THREE.Quaternion(), s = new __VH.THREE.Vector3(); let z = 0;"
        " for (let i = 0; i < w.count; i++) { w.getMatrixAt(i, m); m.decompose(p, q, s); if (s.x === 0) z++; } return z; }")
TERM = ("normal loader (10 presets): window.__phDone === true AND zero-scale winInstanced count (ZERO) equal over 3 consecutive"
        " snapshots 1000 ms apart AND identical in control and instrumented; timeout 120 s from navigation => INCONCLUSIVE."
        " PHONE_LOW (source skips loadPolyHavenModels): __phDone stays false by source; READY + 3 equal snapshots, ZERO == 0.")
EXPECT = {p: dict(quality=q, pedestrians=n, windows=w) for p, q, n, w in [
 ('PHONE_LOW','LOW',8,12138),('PHONE_MED','MED',10,12138),('TABLET_LOW','LOW',8,12138),('TABLET_MED','MED',12,12138),
 ('TABLET_HIGH','HIGH',14,12138),('DESKTOP_MED','MED',16,14704),('DESKTOP_HIGH','HIGH',16,14704),
 ('DESKTOP_ULTRA','ULTRA',24,14704),('IGPU_LOW','LOW',8,12138),('IGPU_MED','MED',12,12138),('IGPU_HIGH','HIGH',14,12138)]}
H = lambda t: hashlib.sha256(t.encode()).hexdigest()
doc = dict(spoof_script=SPOOF, spoof_sha256=H(SPOOF), spoof_applies_to=[p for p in EXPECT if p.startswith('DESKTOP_')],
  spoof_value='Test RTX discrete GPU', no_spoof=[p for p in EXPECT if not p.startswith('DESKTOP_')],
  init_script_template=INIT, init_sha256=H(INIT), fingerprint_js=FP, fingerprint_sha256=H(FP), zero_count_js=ZERO, zero_sha256=H(ZERO),
  terminal_predicate=TERM, terminal_sha256=H(TERM), expected_effective_preset=EXPECT,
  body_count_note='bodies recorded as diagnostic only; +/-2 between identical cold loads observed',
  no_freeze_helper=True, no_vh_save=True)
doc['environment_sha256'] = H(json.dumps({k: v for k, v in doc.items()}, sort_keys=True))
open(sys.argv[1], 'w', encoding='utf-8').write(json.dumps(doc, indent=1, sort_keys=True) + '\n')
print(doc['spoof_sha256'][:16], doc['terminal_sha256'][:16], doc['environment_sha256'])
