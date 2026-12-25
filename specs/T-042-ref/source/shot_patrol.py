import sys,base64,os
sys.path.insert(0,'./tools/world2'); import tokyo_check as T
R='OUT/cop/'
def shoot(a,profile):
    new=a.browser.new_context
    def ctxf(**kw):
        c=new(**kw); c.route('**/models/cars/sample.glb',lambda r:r.fulfill(body=open(R+'sample.glb','rb').read(),content_type='model/gltf-binary')); return c
    a.browser.new_context=ctxf; ctx,page,errors,_=T.session(a,profile,viewport=(1280,640)); page.evaluate(T.MOVE); import time; t0=time.time(); page.on('console',lambda m: print(round(time.time()-t0,1),m.text[:200],flush=True))
    r=page.evaluate(("""async () => { const {world2: w, PLAYER, camera, THREE, scene, renderer, CAR_MODELS, RealisticRaycastVehicle, WORLD, physicsWorld} = __VH, p = PLAYER.body.position, out = [], info = {};
      CAR_MODELS.sample = {...CAR_MODELS.fordcop, file: 'sample.glb', label: 'sample', paint: null, copLights: null, tire: null, glass: /Window_Material/};
      const N = await import('/js/world2/tokyo/net.js'); let best = null; for (const s of N.streets) if (s.k === 'ave') { const q = N.nearest(s, 800, -1195); if (!best || q.d < best.d) best = {...q, s}; } const L = N.along(best.s, best.q + DQ), half = N.halfAt(best.s, best.q + DQ); const x = L.x + L.nx * half * .5, z = L.z + L.nz * half * .5; p.set(x, C.floor(x, z) + 1.3, z); w.prime(x, z);
      for (let i = 0; i < 6000 && (i < 40 || !w.tokyo.settled); i++) { w.update(p.x, p.z, 1 / 60); await C.wait(1); }
      console.log('settled'); PLAYER.group.visible = false; __VH.STATE.timeOfDay = HOUR; __VH.applySkyParams(__VH.skyAtHour(HOUR), true); const yaw = Math.atan2(L.tx, L.tz), dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); const cars = {};
      const mk = (model, color, s, d) => { const cx = x + side.x * s + dir.x * d, cz = z + side.z * s + dir.z * d; const c = new RealisticRaycastVehicle({name: model, archetype: 'SUPER', model, color, x: cx, z: cz, y: C.floor(cx, cz) + 1.15, heading: yaw}); WORLD.vehicles.push(c); return c; };
      cars.sample = mk('sample', 0x0c5a66, 0, 0); cars.lexus = mk('fordcop', 0x111111, 2.9, 0);
      console.log('made'); p.set(x - side.x * 6, p.y, z - side.z * 6);
      for (let i = 0; i < 400 && !Object.values(cars).every(c => c.customApplied); i++) await C.wait(50);
      for (const c of Object.values(cars)) { const b = c.chassisBody; b.position.y = C.floor(b.position.x, b.position.z) + .62; b.quaternion.setFromEuler(0, yaw, 0); b.sleep?.(); c.vehicle.wheelInfos.forEach((wi, i) => { wi.suspensionLength = .30; wi.raycastResult.suspensionLength = .30; c.vehicle.updateWheelTransform(i); const t = wi.worldTransform; c.wheelMeshes[i].position.copy(t.position); c.wheelMeshes[i].quaternion.copy(t.quaternion); }); c.chassisGroup.position.copy(b.position); c.chassisGroup.quaternion.copy(b.quaternion); c.chassisGroup.updateMatrixWorld(true); }
      for (const [n, c] of Object.entries(cars)) { let t = 0, d = 0; c.carModel?.traverse(o => { if (o.isMesh) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; d++; } }); info[n] = {tri: t, meshes: d, y: +(c.chassisBody.position.y - C.floor(c.chassisBody.position.x, c.chassisBody.position.z)).toFixed(3), applied: !!c.customApplied, keys: n === 'sample' ? Object.getOwnPropertyNames(Object.getPrototypeOf(c)).filter(k => /update|sync/i.test(k)) : 0}; }
      console.log('placed', JSON.stringify(info)); const shot = (c, a, D, H, lk, f, off = 0) => { const q = c.chassisBody.position, g = C.floor(q.x, q.z), an = yaw + a; camera.fov = f; camera.updateProjectionMatrix(); camera.position.set(q.x + side.x * off + Math.sin(an) * D, g + H, q.z + side.z * off + Math.cos(an) * D); camera.lookAt(q.x + side.x * off, g + lk, q.z + side.z * off); camera.updateMatrixWorld(true); w.update(q.x, q.z, 1 / 60); S.draw(); console.log('shot'); out.push(document.getElementById('game-canvas').toDataURL('image/png')); };
      const show = (a, b) => { for (const [c, v] of [[cars.sample, a], [cars.lexus, b]]) c.setVisibility(v); };
      show(true, false); shot(cars.sample, -.60, 7.2, 1.35, .60, 36); shot(cars.sample, Math.PI - .60, 7.2, 1.7, .62, 36); shot(cars.sample, -Math.PI / 2, 8.2, 1.1, .62, 36); shot(cars.sample, .5, 7.2, 2.6, .5, 36);
      show(true, true); shot(cars.sample, .0, 9.5, 1.6, .75, 36, 1.45); shot(cars.sample, Math.PI, 9.5, 1.8, .75, 36, 1.45);
      return {out, info}; }""").replace('DQ',os.environ.get('DQ','34')).replace('HOUR',os.environ.get('HOUR','14.5')))
    for i,d in enumerate(r.pop('out')): open(R+os.environ.get('PRE','g')+f'{i}.png','wb').write(base64.b64decode(d.split(',')[1]))
    ctx.close(); return True,dict(**r,errors=errors[:4])
T.GATES['shoot']=shoot; sys.argv=['x','--only','shoot',sys.argv[1]]; T.main()
