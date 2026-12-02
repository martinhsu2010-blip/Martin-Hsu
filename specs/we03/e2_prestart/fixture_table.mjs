// T-018E2 pre-start audit (Claude-review): canonical fixture extents and D collision boxes for 40 / 57 / 60 / 120 objects.
import { html, root, THREE, CANNON } from '../../../tools/test/traffic_harness.mjs';
const sec = (src, name) => { const b = src.indexOf(`        // === ${name} BEGIN ===`), e = src.indexOf(`        // === ${name} END ===`, b); if (b < 0 || e < b) throw new Error(name); return src.slice(b, e + `        // === ${name} END ===`.length); };
const S = ['WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE'].map((n) => sec(html, n)).join('\n');
const win = { __VH: { THREE, CANNON, physicsWorld: new CANNON.World(), scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), renderer: { render() {} }, __th: () => 0, STATE: { quality: 'MED' }, getActivePosition: () => ({ x: 0, y: 0, z: 0 }) } };
const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance',
    `'use strict';\n${S}\nreturn { c2: WE03C2_API, d: WE03D_API };`)(win, { search: '' }, () => 0, () => {}, { setItem() {}, getItem() { return null; }, removeItem() {} }, 'PHONE', { now: () => 0 });
const out = {};
for (const n of [40, 57, 60, 120]) {
    const objs = api.c2.getCanonicalObjects(n), C = api.c2.getConstants();
    const ds = api.d.buildDescriptors(objs, C.PROTOS, () => 0);
    const ext = objs.reduce((a, o) => [Math.min(a[0], o.b[0]), Math.min(a[1], o.b[1]), Math.max(a[2], o.b[2]), Math.max(a[3], o.b[3])], [1e9, 1e9, -1e9, -1e9]);
    out[n] = { count: objs.length, extent: ext, descKeys: ds && ds.length !== undefined ? ds.length : Object.keys(ds || {}).length, sample: objs.slice(0, 3).map((o) => ({ id: o.id, proto: o.proto, b: o.b })) };
    if (n === 57) out.descSample = (Array.isArray(ds) ? ds : [...(ds.values ? ds.values() : Object.values(ds))]).slice(0, 2);
}
console.log(JSON.stringify(out, null, 1));
if (process.argv[2] === 'list') for (const n of [57]) for (const o of api.c2.getCanonicalObjects(n)) console.log(o.id, o.proto, o.b.join(','));
if (process.argv[2] === 'dest') { // chosen destinations + expected sets (footprint distance, as D/C3/C4 use)
    const fd = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
    const DEST = { E2_P1: [108, 1013, 0], E2_P2: [190, 960, Math.PI / 2], E2_N1: [-547, 969, Math.PI], E2_N2: [-454, -806, -Math.PI / 2] };
    const D12 = { PHONE_LOW: 250, PHONE_MED: 300, TABLET_MED: 350, DESKTOP_HIGH: 500, FIXED: 300 };
    for (const n of [40, 57]) {
        const objs = api.c2.getCanonicalObjects(n);
        for (const [id, [x, z]] of Object.entries(DEST)) {
            const clear = Math.min(...objs.map((o) => fd(o.b, x, z))), col = objs.filter((o) => fd(o.b, x, z) <= 140).length, ret = objs.filter((o) => fd(o.b, x, z) <= 180).length;
            console.log(n, id, 'x', x, 'z', z, 'clearance_to_footprints', clear.toFixed(1), 'collision<=140:', col, 'retained<=180:', ret, 'visual', Object.entries(D12).map(([k, d]) => k[0] + k[1] + ':' + objs.filter((o) => fd(o.b, x, z) <= d).length).join(' '));
        }
    }
}
