// T-023 reference (art lab). Measurement: gate on minus gate off at the fixed poses, plus memory, build and LOD times.
export async function measure(tag) {
    const C = window.__city, V = window.__VH, P = window.__T023_POSES || (await import('./poses.js')).t023Poses(C, V);
    const mem = () => { let bytes = 0; const seen = new Set(); C.group.traverse(o => { if (!o.geometry) return; if (!seen.has(o.geometry)) { seen.add(o.geometry); for (const a of Object.values(o.geometry.attributes)) bytes += a.array.byteLength; } if (o.instanceMatrix) bytes += o.instanceMatrix.array.byteLength + (o.instanceColor ? o.instanceColor.array.byteLength : 0); }); const rem = V.scene.getObjectByName('T023-remnants'); if (rem) for (const r of rem.children) bytes += r.isInstancedMesh ? r.instanceMatrix.array.byteLength + (r.instanceColor ? r.instanceColor.array.byteLength : 0) : r.geometry.index.array.byteLength; /* remnants share the old vertex buffers; only their own index / instance arrays are new */ return +(bytes / 1048576).toFixed(1); };
    // __cap(name, position, lookAt, hourOfDay)
    const out = { poses: P, profile: document.body.innerText.match(/Device:[^\n]*/)?.[0], lite: C.lite, buildMs: Math.round(window.__cityMs), memLoad: mem(), d: {} };
    for (const [k, { p, l }] of Object.entries(P)) {
        const r = {};
        for (const on of [false, true]) { C.show(on); V.camera.position.set(...p); for (let i = 0; i < 30; i++) C.updateLod(true); r[on] = await window.__cap(tag + '_' + k + (on ? '' : '_off'), p, l, k === 'aerial' ? 15.5 : 16.5); }
        C.show(true);
        out.d[k] = [r[true].calls - r[false].calls, r[true].tris - r[false].tris];
    }
    const times = [], walk = [];
    for (let z = -660; z <= 660; z += 60) for (const x of [-420, -120, 110]) { V.camera.position.set(x, 2, z); for (let i = 0; i < 30; i++) { const t = performance.now(); C.updateLod(true); times.push(performance.now() - t); } walk.push(mem()); }
    times.sort((a, b) => b - a);
    out.memMax = Math.max(...walk); out.lodMax = Math.round(times[0]); out.lodP95 = +times[Math.floor(times.length * 0.05)].toFixed(1);
    return out;
}
