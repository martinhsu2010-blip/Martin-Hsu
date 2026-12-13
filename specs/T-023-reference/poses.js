// T-023 pose rule (spec v1.2 s6): one street pose per type, derived from the parcels of the running
// profile, plus a fixed aerial pose. For each type, parcels (infill only if h >= 15) are tried in
// (x, z) order; for each face (nearest-road face first, then +x, -x, +z, -z) the camera stands at the first
// point 10..60 m out from the face (2 m steps) that is on a road and outside every parcel (1 m margin),
// shifted along the face by +s, -s, 0 (s = 10 m infill, 22 m main), at 1.7 m,
// looking at the parcel centre (height: infill min(0.4h, 7 m), main min(0.7h, 45 m)). A pose is valid when the camera is on a road surface and outside every
// parcel (1 m margin), the first parcel box hit by the sight line is the target, and no camera blocker (all layers) and no drawn object (trees, pillars,
// props; T-023 itself excluded) is hit before it.
export function t023Poses(C, V) {
    const T = V.THREE, rc = new T.Raycaster(), out = {};
    rc.layers.enableAll(); rc.camera = V.camera; // sprites need a camera to be ray-tested
    const inParcel = (x, z, pad) => C.parcels.some(q => Math.abs(x - q.x) <= q.w / 2 + pad && Math.abs(z - q.z) <= q.d / 2 + pad);
    const boxHit = (o, d, q) => { // ray vs parcel box, returns entry distance or null
        let t0 = 0, t1 = 1e9;
        for (const [oo, dd, lo, hi] of [[o.x, d.x, q.x - q.w / 2, q.x + q.w / 2], [o.y, d.y, 0, q.h], [o.z, d.z, q.z - q.d / 2, q.z + q.d / 2]]) {
            if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return null; continue; }
            let a = (lo - oo) / dd, b = (hi - oo) / dd; if (a > b) [a, b] = [b, a];
            t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return null;
        }
        return t0;
    };
    const order = (a, b) => a.x - b.x || a.z - b.z;
    // faces in order: the one towards the nearest road first, then +x, -x, +z, -z
    const faces = (b) => { const r = C.roadNear(b.x, b.z), f = Math.abs(r.dx) > Math.abs(r.dz) ? [Math.sign(r.dx), 0] : [0, Math.sign(r.dz)]; return [f, [1, 0], [-1, 0], [0, 1], [0, -1]]; };
    for (const t of ['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5']) {
        search: for (const b of C.parcels.filter(q => q.t === t && (!q.infill || q.h >= 15)).sort(order)) for (const [ux, uz] of faces(b)) for (const sgn of [1, -1, 0]) {
            // walk out from the face in 2 m steps (10..60 m) to the first road point outside every parcel
            const side = sgn * (b.infill ? 10 : 22); let p = null;
            for (let k = 10; k <= 60 && !p; k += 2) {
                const off = (Math.abs(ux) ? b.w : b.d) / 2 + k, x = b.x + ux * off - uz * side, z = b.z + uz * off + ux * side;
                if (!inParcel(x, z, 1) && C.roadNear(x, z).d <= 0) p = [x, 1.7, z].map(v => Math.round(v * 10) / 10);
            }
            if (!p) continue;
            const l = [b.x, b.infill ? Math.min(b.h * 0.4, 7) : Math.min(b.h * 0.7, 45), b.z].map(v => Math.round(v * 10) / 10);
            if (inParcel(p[0], p[2], 1) || C.roadNear(p[0], p[2]).d > 0) continue;
            const o = new T.Vector3(...p), d = new T.Vector3(...l).sub(o).normalize();
            let best = null;
            for (const q of C.parcels) { const h = boxHit(o, d, q); if (h !== null && (!best || h < best.h)) best = { q, h }; }
            if (!best || best.q !== b) continue;
            rc.set(o, d); rc.far = best.h - 0.5;
            if (rc.intersectObjects(V.WORLD.cameraBlockers, false).length) continue;
            // nothing drawn (trees, pillars, props) between the camera and the target either
            const drawn = (o) => { for (let q = o; q; q = q.parent) if (!q.visible || q === C.group) return false; return true; };
            // (hits inside a parcel footprint are buildings, already handled by the parcel test above)
            if (rc.intersectObject(V.scene, true).some(h => drawn(h.object) && !h.object.isSkinnedMesh && !inParcel(h.point.x, h.point.z, 0.6))) continue;
            out[t] = { p, l, parcel: [b.x, b.z] };
            break search;
        }
    }
    out.aerial = { p: [260, 180, -40], l: [-120, 0, -120] };
    return out;
}
