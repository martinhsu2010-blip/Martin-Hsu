// Fixed-pose capture, used from the preview console for before/after comparison.
window.__cap = async (name, pos, look, hour = 17.6) => {
  const V = window.__VH, { camera, renderer, STATE } = V;
  STATE.pauseRender = true;
  STATE.timeOfDay = hour; V.applySkyParams(V.skyAtHour(hour), true);
  camera.fov = 62; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  camera.position.set(...pos); camera.lookAt(new V.THREE.Vector3(...look)); camera.updateMatrixWorld(true);
  V.sunLight.target.position.set(...look); V.sunLight.position.copy(V.sunLight.target.position).add(new V.THREE.Vector3(120, 160, 90)); V.sunLight.target.updateMatrixWorld();
  if (window.__lab?.beforeRender) window.__lab.beforeRender();
  const draw = () => (STATE.usePostFX && V.composer) ? V.composer.render() : renderer.render(V.scene, camera);
  renderer.info.autoReset = false; draw(); renderer.info.reset(); draw();
  const stats = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
  renderer.info.autoReset = true;
  await fetch('/shot?name=' + name, { method: 'POST', body: renderer.domElement.toDataURL('image/jpeg', 0.9) });
  return stats;
};

// Capture the same poses with the prototype off (before) and on (after), plus stats.
window.__pair = async () => {
  const lab = window.__lab, V = window.__VH, out = {};
  const poses = { curb: [[113.6, 2.6, 38], [128, 5.6, -4], 17.6], front: [[113.6, 3.2, 14], [129, 6.4, -4], 17.6], walk: [[118.6, 2.2, 14], [126, 3.6, -8], 16], night: [[113.6, 2.6, 38], [128, 5.6, -4], 21] };
  const base = { fog: V.scene.fog.density, th: V.bloomPass.threshold, st: V.bloomPass.strength, hemi: V.hemiLight.intensity };
  for (const [k, [p, l, h]] of Object.entries(poses)) {
    for (const on of [false, true]) {
      lab.group.visible = on; lab.lighting = on;
      if (!on) { V.scene.fog.density = 0.0011; V.bloomPass.threshold = 0.85; V.bloomPass.strength = 0.32; V.hemiLight.intensity = 0.85; }
      out[k + (on ? '_after' : '_before')] = await window.__cap(k + (on ? '_after' : '_before'), p, l, h);
    }
  }
  return out;
};
