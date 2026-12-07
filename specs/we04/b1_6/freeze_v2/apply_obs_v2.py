#!/usr/bin/env python3
"""Additive observer patch v2 (T-019B1.6 P1 attempt 2). Usage: apply_obs.py BASE OUT. Inserts whole lines only; every line ends with //@@OBS-<id>."""
import sys, re
src = open(sys.argv[1], encoding='utf-8', newline='').read()
SITES = [
 ('H',  'before', '        const WORLD = {\n', [
  "        window.__OBS = {",
  "            ev: [],",
  "            cap: 20000,",
  "            overflow: false,",
  "            t0: performance.now(),",
  "            log(k, d) {",
  "                if (this.ev.length >= this.cap) {",
  "                    this.overflow = true;",
  "                    return;",
  "                }",
  "                try {",
  "                    this.ev.push([k, d]);",
  "                } catch (e) {",
  "                    this.overflow = true;",
  "                }",
  "            }",
  "        };"]),
 ('S1', 'before', '                        const bGroup = new THREE.Group();\n', [
  "                        window.__OBS.log('S1', {",
  "                            px, pz, w, h, d, district, wi0: windowData.length,",
  "                            nb: WORLD.buildings.length, nr: WORLD.roofs.length,",
  "                            bd0: physicsWorld.bodies.length, nw0: nightWindowData.length,",
  "                            hv0: hvacTransforms.length, cb0: WORLD.cameraBlockers.length",
  "                        });"]),
 ('S2', 'after',  '                            maxZ: pz + d / 2 + 1.0\n                        });\n', [
  "                        window.__OBS.log('S2', {",
  "                            wi1: windowData.length, nb: WORLD.buildings.length, nr: WORLD.roofs.length,",
  "                            bd1: physicsWorld.bodies.length, nw1: nightWindowData.length,",
  "                            hv1: hvacTransforms.length, cb1: WORLD.cameraBlockers.length,",
  "                            bGroup, bodyMesh, body: physicsWorld.bodies[physicsWorld.bodies.length - 1]",
  "                        });"]),
 ('K1', 'after',  '                const base = big.base;\n', [
  "                window.__OBS.log('K1', {",
  "                    bi, infill: !!r.infill, ck, bk, cl: chunk.list.length,",
  "                    p: base.plaster.length, t1: base.trim_01.length, t2: base.trim_02.length,",
  "                    lists: [chunk.list, base.plaster, base.trim_01, base.trim_02]",
  "                });"]),
 ('K2', 'before', '            });\n\n            const addMesh = (geo, mat) => {\n', [
  "                window.__OBS.log('K2', {",
  "                    bi, cl: chunk.list.length,",
  "                    p: base.plaster.length, t1: base.trim_01.length, t2: base.trim_02.length",
  "                });"]),
 ('K3', 'before', '            g.computeBoundingSphere();\n            return g;\n        }\n        function facadeBoxPart', [
  "            window.__OBS.log('K3', { list, withColor, nv, ni, g });"]),
 ('K4', 'before', '            updateFacadeLOD(true);\n            console.log(\'[VH] 模組化外牆完成：\'', [
  "            window.__OBS.log('K4', { wiN: wi ? wi.count : 0 });"]),
 ('B1', 'before', '            let merged = 0, removed = 0;\n            groups.forEach(list => {\n', [
  "            window.__OBS.log('B1', {",
  "                groups: [...groups.entries()].map(([k, l]) => [k, l.slice()])",
  "            });"]),
 ('B2', 'after',  '                if (wasBlocker) WORLD.cameraBlockers.push(mesh);\n            });\n', [
  "            window.__OBS.log('B2', { merged, removed });"]),
]

out = src
for sid, mode, anchor, text in SITES:
    n = out.count(anchor)
    if n != 1:
        sys.exit('ANCHOR %s count=%d' % (sid, n))
    i = out.index(anchor)
    if mode == 'after':
        i += len(anchor)
    block = ''.join(l + ' //@@OBS-' + sid + '\n' for l in text)
    out = out[:i] + block + out[i:]
open(sys.argv[2], 'w', encoding='utf-8', newline='').write(out)
print('sites', len(SITES))
