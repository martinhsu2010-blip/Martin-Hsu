// Reference only (T-045): the conifer construction behind tree_sheet_mock.jpg, taken from the mock renderer.
// It assumes `THREE`, `TAU = 2 * Math.PI` and `V = new THREE.Vector3()`. It is a starting point, not game code:
// no atlas, no mip coverage, no impostor, no wind, one variant per species.
// ---- conifer models: a tapered bark trunk, whorls of needle-textured branch cards, and a dark inner core
function needleTexture(hues, tipHue) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.lineCap = 'round';
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const needles = (x0, y0, x1, y1, len, n) => {
        const a = Math.atan2(y1 - y0, x1 - x0);
        for (let i = 0; i < n; i++) {
            const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
            for (const side of [1, -1]) {
                const d = a + side * (0.75 + r() * 0.5), l = len * (0.55 + r() * 0.6) * (1 - t * 0.35);
                g.strokeStyle = t > 0.82 && r() < 0.6 ? tipHue : hues[Math.floor(r() * hues.length)]; g.lineWidth = 2.4 + r() * 1.6;
                g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); g.stroke();
            }
        }
    };
    // side twigs, longest near the trunk, then the main stem with its own needles
    for (let k = 0; k < 13; k++) {
        const t = 0.05 + k / 14, x = 14 + 470 * t, reach = 118 * (1 - t * 0.78);
        for (const side of [1, -1]) {
            const ex = x + reach * (0.75 + r() * 0.3), ey = 128 + side * reach * (0.8 + r() * 0.25);
            g.strokeStyle = '#4a3726'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 128); g.lineTo(ex, ey); g.stroke();
            needles(x, 128, ex, ey, 25, 26);
        }
    }
    g.strokeStyle = '#4a3726'; g.lineWidth = 7; g.beginPath(); g.moveTo(8, 128); g.lineTo(470, 128); g.stroke();
    needles(30, 128, 500, 128, 34, 70);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
const NEEDLE = {
    spruce: needleTexture(['#2f5537', '#3a6440', '#27492f', '#45704a'], '#74975a'),
    pine: needleTexture(['#46683a', '#537a40', '#3b5a33', '#618a48'], '#92ac5c'),
};
const leafMat = tex => {
    const m = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.34 });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); };
    return m;
};
const barkMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// kind: height, where the crown starts, its radius there, droop of the branches, needle texture, trunk colour
const SPECIES = {
    spruce: { h: 23, base: 1.6, rad: 4.4, droop: 0.42, tex: 'spruce', bark: 0x5a4534, girth: 0.46 },
    tall: { h: 29, base: 4.5, rad: 3.5, droop: 0.34, tex: 'spruce', bark: 0x54402f, girth: 0.5 },
    fir: { h: 12, base: 0.5, rad: 3.0, droop: 0.22, tex: 'spruce', bark: 0x5a4534, girth: 0.25 },
    lodge: { h: 27, base: 12.5, rad: 2.9, droop: 0.2, tex: 'pine', bark: 0x8b715a, girth: 0.38 },
};
const LODS = [{ gap: 0.62, per: 6, seg: 3, skirt: true }, { gap: 1.45, per: 5, seg: 1, skirt: true }, { gap: 2.9, per: 4, seg: 1, skirt: false }];
function conifer(sp, lod) {
    const L = LODS[lod], pos = [], nor = [], uv = [], col = [];
    let s = 5 + sp.h; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const push = (p, n, u, v, k) => { pos.push(...p); nor.push(...n); uv.push(u, v); col.push(k, k, k); };
    const n = Math.max(5, Math.round((sp.h - sp.base) / L.gap));
    for (let i = 0; i < n; i++) {
        const t = i / n, y = sp.base + (sp.h - sp.base - 0.8) * t + (r() - 0.5) * L.gap * 0.5, len = (sp.rad * Math.pow(1 - t, 0.82) + 0.55) * (0.86 + r() * 0.28) * (lod === 2 ? 1.12 : 1);
        for (let j = 0; j < L.per; j++) {
            const a = j / L.per * TAU + i * 2.4 + (r() - 0.5) * 0.5, ca = Math.cos(a), sa = Math.sin(a), l = len * (0.82 + r() * 0.3), wide = l * (lod === 2 ? 0.85 : 0.6), roll = (r() - 0.5) * 0.9;
            const nn = V.set(ca * 0.75, 0.66, sa * 0.75).normalize().toArray(), shade = 0.78 + 0.3 * t + r() * 0.16;
            const axis = q => [ca * l * q, y + r() * 0.04 - sp.droop * l * (q - 0.45 * q * q * q), sa * l * q];
            const quad = (q0, q1, off0, off1, dk) => {
                const A = axis(q0), B = axis(q1), P = (C, o, side) => [C[0] + o[0] * side, C[1] + o[1] * side, C[2] + o[2] * side];
                const a0 = P(A, off0, 1), a1 = P(A, off1, 1), b0 = P(B, off0, 1), b1 = P(B, off1, 1);
                const v0 = 0, v1 = 1;
                push(a0, nn, q0, v0, shade * dk * (0.8 + 0.2 * q0)); push(b0, nn, q1, v0, shade * dk * (0.8 + 0.2 * q1)); push(a1, nn, q0, v1, shade * dk * (0.8 + 0.2 * q0));
                push(a1, nn, q0, v1, shade * dk * (0.8 + 0.2 * q0)); push(b0, nn, q1, v0, shade * dk * (0.8 + 0.2 * q1)); push(b1, nn, q1, v1, shade * dk * (0.8 + 0.2 * q1));
            };
            for (let k = 0; k < L.seg; k++) {
                const q0 = k / L.seg, q1 = (k + 1) / L.seg;
                const side = [-sa * wide / 2, Math.sin(roll) * wide / 2, ca * wide / 2];
                quad(q0, q1, side, side.map(v => -v), 1);
                if (L.skirt) quad(q0, q1, [0, wide * 0.12, 0], [-sa * wide * 0.12, -wide * 0.62, ca * wide * 0.12], 0.78);
            }
        }
    }
    // the leader at the very top
    for (let j = 0; j < 3; j++) {
        const a = j / 3 * Math.PI, w = 0.75, y0 = sp.h - 2.6, y1 = sp.h + 0.4, e = [Math.cos(a) * w, 0, Math.sin(a) * w], nn = [-Math.sin(a) * 0.7, 0.7, Math.cos(a) * 0.7];
        push([-e[0], y0, -e[2]], nn, 0, 0, 1); push([-e[0] * 0.2, y1, -e[2] * 0.2], nn, 1, 0, 1.2); push([e[0], y0, e[2]], nn, 0, 1, 1);
        push([e[0], y0, e[2]], nn, 0, 1, 1); push([-e[0] * 0.2, y1, -e[2] * 0.2], nn, 1, 0, 1.2); push([e[0] * 0.2, y1, e[2] * 0.2], nn, 1, 1, 1.2);
    }
    const leaves = new THREE.BufferGeometry();
    leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaves.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leaves.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    // trunk with root flare, dead stubs under a high crown, and the dark core that stops the sky showing through
    const parts = [], c = new THREE.Color();
    const part = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; c.setHex(hex); parts.push([g, c.clone()]); };
    const sides = lod === 0 ? 9 : 5;
    part(new THREE.CylinderGeometry(0.08, sp.girth, sp.h * 0.94, sides, 4, true).translate(0, sp.h * 0.47, 0), sp.bark);
    if (lod < 2) part(new THREE.CylinderGeometry(sp.girth, sp.girth * 1.55, 0.9, sides, 1, true).translate(0, 0.45, 0), sp.bark);
    if (lod === 0 && sp.base > 8) for (let k = 0; k < 9; k++) { const a = k * 2.4, y = 3 + k * (sp.base - 3) / 9; part(new THREE.CylinderGeometry(0.02, 0.07, 0.9 + r() * 0.7, 4).translate(0, 0.6, 0).rotateZ(1.75).rotateY(a).translate(0, y, 0), 0x6a5646); }
    part(new THREE.ConeGeometry(sp.rad * 0.3, (sp.h - sp.base) * 0.9, lod === 0 ? 10 : 6, 1, true).translate(0, sp.base + (sp.h - sp.base) * 0.45, 0), 0x16271b);
    const tp = [], tn = [], tc = [];
    for (const [g, k] of parts) { tp.push(...g.attributes.position.array); tn.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { const f = 0.85 + ((i * 29) % 11) * 0.028; tc.push(k.r * f, k.g * f, k.b * f); } }
    const trunk = new THREE.BufferGeometry();
    trunk.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); trunk.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3)); trunk.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
    return { leaves, trunk, tris: pos.length / 9 + tp.length / 9 };
}
const MODELS = Object.fromEntries(Object.entries(SPECIES).map(([k, sp]) => [k, [0, 1, 2].map(l => conifer(sp, l))]));
const LEAF = { spruce: leafMat(NEEDLE.spruce), pine: leafMat(NEEDLE.pine) };
