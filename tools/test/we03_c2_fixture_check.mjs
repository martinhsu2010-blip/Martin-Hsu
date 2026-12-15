// WE-03C2a (T-018C2a) deterministic fixture & loader checks: C2-G01..G17, G21..G26, 100 cycles, NC01-NC18 & NC21-NC28.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, section } from './collision_harness.mjs';

const BASE = '9f601e0b6306a7b2960a7499de66a2447d64f896';
const C1_END = '        // === WE03C1-ASSET-REGISTRY END ===';
const BEGIN = '        // === WE03C2-FIXTURE BEGIN ===';
const END = '        // === WE03C2-FIXTURE END ===';
const bBlock = section(html, '        // === WE03B-CHUNK-REGISTRY BEGIN ===', '        // === WE03B-CHUNK-REGISTRY END ===');
const c1Block = section(html, '        // === WE03C1-ASSET-REGISTRY BEGIN ===', C1_END);
const block = section(html, BEGIN, END);
const canonicalPlan = JSON.parse(execFileSync('git', ['show', BASE + ':specs/we03/fixture_plan.json'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));

function loadStack(c2Src = block, search = '') {
    let rafCalls = 0, lsWrites = 0;
    const win = {
        __VH: {
            diag: { sentinel: 1 },
            PLAYER: { x: 10, z: 20, mode: 'drive' },
            MISSION: { active: false },
            STATE: { quality: 'LOW' },
            scene: { children: [], add(o) { this.children.push(o); }, remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); } },
            __th: () => 0,
            THREE: makeMockThree(),
        },
    };
    const fakeLoc = { search };
    const fakeLS = { setItem() { lsWrites += 1; }, getItem() { return null; }, removeItem() { lsWrites += 1; } };
    const raf = (fn) => { rafCalls += 1; return rafCalls; };
    const cancelRaf = () => {};
    const { bApi, c1Api, c2Api } = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE',
        `'use strict';\n${bBlock}\n${c1Block}\n${c2Src}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API, c2Api: WE03C2_API };`
    )(win, fakeLoc, raf, cancelRaf, fakeLS, 'PHONE');
    return { bApi, c1Api, c2Api, win, getRafCalls: () => rafCalls, getLsWrites: () => lsWrites };
}

function makeMockThree() {
    class BufferAttribute { constructor(array, itemSize, normalized = false) { Object.assign(this, { array, itemSize, normalized }); } }
    class InterleavedBuffer { constructor(array, stride) { Object.assign(this, { array, stride }); } }
    class InterleavedBufferAttribute { constructor(data, itemSize, offset, normalized = false) { Object.assign(this, { isInterleavedBufferAttribute: true, data, itemSize, offset, normalized }); } }
    class BufferGeometry {
        constructor() { Object.assign(this, { isBufferGeometry: true, attributes: {}, morphAttributes: {}, groups: [], index: null, _disposed: 0 }); }
        setAttribute(k, a) { this.attributes[k] = a; return this; }
        setIndex(a) { this.index = a; return this; }
        dispose() { this._disposed += 1; }
    }
    class BaseMat { constructor(p = {}) { Object.assign(this, { isMaterial: true, _disposed: 0 }, p); } dispose() { this._disposed += 1; } }
    class MeshBasicMaterial extends BaseMat {}
    class MeshLambertMaterial extends BaseMat {}
    class MeshStandardMaterial extends BaseMat {}
    class Texture {
        constructor(image = null) {
            Object.assign(this, { isTexture: true, _disposed: 0, image, source: { data: image }, format: 1023, type: 1009, colorSpace: '', wrapS: 1001, wrapT: 1001, magFilter: 1006, minFilter: 1008, generateMipmaps: true, flipY: true });
        }
        dispose() { this._disposed += 1; }
    }
    class DataTexture extends Texture {
        constructor(data, width, height, format = 1023, type = 1009) {
            super({ data, width, height });
            Object.assign(this, { format, type, magFilter: 1003, minFilter: 1003, generateMipmaps: false, flipY: false });
        }
    }
    class CanvasTexture extends Texture {}
    class Vec3 { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
    class Group { constructor() { this.children = []; this.name = ''; } add(o) { this.children.push(o); } remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); } }
    class Mesh {
        constructor(geometry, material) {
            Object.assign(this, { isMesh: true, geometry, material, name: '', castShadow: true, receiveShadow: true, position: new Vec3(), rotation: new Vec3(), scale: Object.assign(new Vec3(), { x: 1, y: 1, z: 1 }) });
        }
    }
    return {
        BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute,
        MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Texture, DataTexture, CanvasTexture, Group, Mesh,
        RGBAFormat: 1023, RedFormat: 1028, UnsignedByteType: 1009, NearestMipmapNearestFilter: 1004, NearestMipmapLinearFilter: 1005,
        LinearMipmapNearestFilter: 1007, LinearMipmapLinearFilter: 1008, LinearFilter: 1006, NearestFilter: 1003,
        RepeatWrapping: 1000, ClampToEdgeWrapping: 1001, SRGBColorSpace: 'srgb', NoColorSpace: '',
    };
}

// C2-C2, C2-C15 lock + 5 self-controls, static banned tokens, normal-mode isolation (C2-G23, C2-G24, NC13, NC24, NC25)
function checkStaticAndNormal(c2Src = block) {
    assert.equal(html.split(BEGIN).length - 1, 1, 'WE03C2 BEGIN must appear once');
    assert.equal(html.split(END).length - 1, 1, 'WE03C2 END must appear once');
    assert.equal(html.indexOf(BEGIN), html.indexOf(C1_END) + C1_END.length + 1, 'WE03C2 must follow WE03C1 END');
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
    const AUTHORIZED = ['WE03C2B-REPLAY', 'WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE', 'WE03E1-PREDICTIVE-SCHEDULER', 'WE03E2-DESTINATION-READINESS', 'T022-SITE-A-V2', 'T023-CITY-INSTALL', 'T032-WORLD2-INSTALL'] /* T-023 (D-282) */ /* T-022 (D-274) */;
    const strip = (t, name) => {
        const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm');
        assert.ok((t.match(re) || []).length <= 1, name + ' must appear at most once');
        return t.replace(re, '');
    };
    const outsideWith = (h, auth) => auth.reduce(strip, strip(h, 'WE03C2-FIXTURE'));
    assert.equal(outsideWith(html, AUTHORIZED), before, 'Only WE03C2-FIXTURE (and authorized later sections) may differ from BASE');
    {   // C2-C15 five self-controls
        const clean = outsideWith(html, AUTHORIZED), anchor = '    </script>\n';
        const pair = '        // === WE03C2B-REPLAY BEGIN ===\n        const x = 1;\n        // === WE03C2B-REPLAY END ===\n';
        assert.equal(outsideWith(clean.replace(anchor, pair + anchor), AUTHORIZED), before, 'authorized section tolerated');
        assert.notEqual(outsideWith('// stray edit\n' + clean, AUTHORIZED), before, 'stray edit outside block caught');
        assert.notEqual(outsideWith(clean.replace(anchor, pair + '        const stray = 1;\n' + anchor), AUTHORIZED), before, 'stray edit next to section caught');
        assert.throws(() => outsideWith(clean.replace(anchor, pair + pair + anchor), AUTHORIZED), /at most once/, 'duplicate authorized section rejected');
        assert.notEqual(outsideWith(clean.replace(anchor, '        // === WE03C2B-REPLAY BEGIN ===\n        const y = 1;\n' + anchor), AUTHORIZED), before, 'unterminated BEGIN caught');
    }
    assert.doesNotMatch(c2Src, /\b(?:setInterval|setTimeout|fetch|localStorage)\b|Math\.random|Date\.now/, 'C2_STATIC_BANNED');
    const s = loadStack(c2Src, '');
    assert.equal(s.win.__VH.we03, s.bApi, 'C2_G24_APIS_INTACT');
    assert.equal(s.win.__VH.we03c1, s.c1Api, 'C2_G24_APIS_INTACT');
    assert.equal(s.win.__VH.we03c2, s.c2Api, 'C2_G24_APIS_INTACT');
    assert.ok(Object.isFrozen(s.win.__VH.we03c2) && Object.values(s.win.__VH.we03c2).every((v) => typeof v === 'function'), 'C2_C2_API_FROZEN_FUNCS');
    assert.deepEqual(s.win.__VH.diag, { sentinel: 1 }, 'C2_G24_APIS_INTACT');
    assert.equal(s.c1Api.getInstanceCount(), 0, 'C2_G23_NORMAL_OFF');
    assert.equal(s.c2Api.snapshot().state, 'OFF', 'C2_G23_NORMAL_OFF');
    assert.equal(s.win.__VH.scene.children.length, 0, 'C2_G23_NORMAL_OFF');
    assert.equal(s.getRafCalls(), 0, 'NC25_NORMAL_NO_RAF');
    assert.equal(s.getLsWrites(), 0, 'NC24_NO_PERSIST');
    assert.equal(s.c2Api.activate({ count: 40, lod: 2 }).reason, 'NORMAL_MODE_DISABLED', 'C2_G23_NORMAL_OFF');
    // Invalid URL queries fail closed at boot
    const badBoot = loadStack(c2Src, '?we03lod=1');
    assert.equal(badBoot.c2Api.snapshot().state, 'FAILED', 'C2_G13_INVALID_FLAG');
    assert.equal(badBoot.c2Api.snapshot().lastError, 'LOD_WITHOUT_TEST', 'C2_G13_INVALID_FLAG');
    assert.equal(badBoot.getRafCalls(), 0, 'C2_G13_INVALID_FLAG');
}

// C2-G01..G06: canonical JSON parity, sets, composition, B chunks, overlaps, protected zones
function checkCanonicalData(c2Api, bApi) {
    const embedded = c2Api.getCanonicalObjects();
    const expected = canonicalPlan.objects;
    assert.equal(embedded.length, expected.length, 'C2_G03_NO_DUP_ID');
    const seenIds = new Set();
    for (let i = 0; i < expected.length; i++) {
        const a = embedded[i], e = expected[i];
        assert.equal(seenIds.has(a.id), false, 'C2_G03_NO_DUP_ID');
        seenIds.add(a.id);
        assert.equal(a.id, e.id, 'C2_G01_CANONICAL_MATCH');
        assert.equal(a.proto, e.proto, 'C2_G01_CANONICAL_MATCH');
        assert.equal(a.region, e.region, 'C2_G01_CANONICAL_MATCH');
        assert.equal(a.kind, e.kind, 'C2_G01_CANONICAL_MATCH');
        assert.equal(a.phase, e.phase, 'C2_G01_CANONICAL_MATCH');
        assert.deepEqual(a.b, e.b, 'C2_G01_CANONICAL_MATCH');
        assert.deepEqual(a.owner_chunk_128, e.owner_chunk_128, 'C2_G04_CHUNKS_MATCH');
        assert.deepEqual(a.coverage_chunks_128, e.coverage_chunks_128, 'C2_G04_CHUNKS_MATCH');
        assert.equal(a.classification, e.classification ?? null, 'C2_G01_CANONICAL_MATCH');
        assert.equal(a.intended_region, e.intended_region ?? null, 'C2_G01_CANONICAL_MATCH');
    }
    for (const k of [40, 57, 60, 120]) {
        const sub = c2Api.getCanonicalObjects(k);
        const ids = sub.map((o) => o.id);
        assert.deepEqual(new Set(ids), new Set(canonicalPlan.sets[String(k)]), `C2_G02_SETS_COMPOSITION set=${k}`);
        const comp = { R01: 0, R02: 0, R05: 0, R08: 0 };
        for (const o of sub) comp[o.proto] += 1;
        assert.deepEqual(comp, canonicalPlan.composition[String(k)], `C2_G02_SETS_COMPOSITION comp=${k}`);
    }
    const bReg = bApi.createChunkRegistry();
    for (let i = 0; i < embedded.length; i++) {
        const o = embedded[i], [x0, z0, x1, z1] = o.b;
        const r = bReg.register({ object_id: o.id, prototype_id: o.proto, bounds: { minX: x0, minZ: z0, maxX: x1, maxZ: z1 } });
        assert.equal(r.chunk_id, `L0:${o.owner_chunk_128[0]}:${o.owner_chunk_128[1]}`, 'C2_G04_CHUNKS_MATCH');
        assert.deepEqual(r.coverage_chunks, o.coverage_chunks_128.map((c) => `L0:${c[0]}:${c[1]}`).sort(bApi.compareChunkId), 'C2_G04_CHUNKS_MATCH');
    }
    checkProtectedBounds(c2Api);
}
function checkProtectedBounds(c2Api) {
    const embedded = c2Api.getCanonicalObjects(), siteA = canonicalPlan.site_a_protection;
    const [bMinX, bMinZ] = canonicalPlan.beach_regions[0][0], [bMaxX, bMaxZ] = canonicalPlan.beach_regions[0][2];
    for (let i = 0; i < embedded.length; i++) {
        const o = embedded[i], [x0, z0, x1, z1] = o.b;
        assert.equal(x0 < siteA[2] && x1 > siteA[0] && z0 < siteA[3] && z1 > siteA[1], false, `C2_G06_PROTECTED siteA ${o.id}`);
        assert.equal(x0 < bMaxX && x1 > bMinX && z0 < bMaxZ && z1 > bMinZ, false, `C2_G06_PROTECTED beach ${o.id}`);
        for (let j = i + 1; j < embedded.length; j++) {
            const p = embedded[j].b;
            assert.equal(x0 < p[2] && x1 > p[0] && z0 < p[3] && z1 > p[1], false, `C2_G05_NO_OVERLAP ${o.id}/${embedded[j].id}`);
        }
    }
}

// C2-G07, C2-G08, C2-G09, NC07, NC08, NC09, NC27
function checkPrototypes(c2Api) {
    const specs = {
        R01: { maxW: 32, maxD: 32, hMin: 7, hMax: 9, ceil: [12000, 3000, 300] },
        R02: { maxW: 46, maxD: 40, hMin: 8, hMax: 11, ceil: [20000, 5000, 600] },
        R05: { maxW: 20, maxD: 20, hMin: 4, hMax: 6, ceil: [5000, 1200, 150] },
        R08: { maxW: 22, maxD: 22, hMin: 10, hMax: 13, ceil: [8000, 2000, 240] },
    };
    const report = {};
    for (const [p, sp] of Object.entries(specs)) {
        const lods = [0, 1, 2].map((lod) => {
            const g = c2Api.buildPrototypeGeometryData(p, lod);
            assert.ok(g.positions.length > 0 && g.indices.length > 0 && g.indices.length % 3 === 0, 'C2_G07_VALID');
            const tris = g.indices.length / 3;
            assert.equal(g.triangles, tris, 'C2_G07_VALID');
            const seenIdx = new Set(), seenPos = new Set();
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
            for (let i = 0; i < g.positions.length; i += 3) {
                const x = g.positions[i], y = g.positions[i + 1], z = g.positions[i + 2];
                assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), 'C2_G07_VALID');
                if (x < minX) minX = x; if (x > maxX) maxX = x;
                if (y < minY) minY = y; if (y > maxY) maxY = y;
                if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
            }
            for (let i = 0; i < g.indices.length; i += 3) {
                const a = g.indices[i], b = g.indices[i + 1], c = g.indices[i + 2];
                assert.ok(a !== b && b !== c && a !== c, 'C2_G07_NO_DUP_ZERO_FACE');
                const ik = [a, b, c].sort((u, v) => u - v).join(',');
                assert.equal(seenIdx.has(ik), false, 'C2_G07_NO_DUP_ZERO_FACE');
                seenIdx.add(ik);
                const pt = (v) => `${Math.round(g.positions[v * 3] * 1e4)},${Math.round(g.positions[v * 3 + 1] * 1e4)},${Math.round(g.positions[v * 3 + 2] * 1e4)}`;
                const pk = [pt(a), pt(b), pt(c)].sort().join('|');
                assert.equal(seenPos.has(pk), false, 'C2_G07_NO_DUP_ZERO_FACE');
                seenPos.add(pk);
                const ax = g.positions[a * 3], ay = g.positions[a * 3 + 1], az = g.positions[a * 3 + 2];
                const ux = g.positions[b * 3] - ax, uy = g.positions[b * 3 + 1] - ay, uz = g.positions[b * 3 + 2] - az;
                const vx = g.positions[c * 3] - ax, vy = g.positions[c * 3 + 1] - ay, vz = g.positions[c * 3 + 2] - az;
                assert.ok(0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-6, 'C2_G07_NO_DUP_ZERO_FACE');
            }
            return { tris, minX, maxX, minY, maxY, minZ, maxZ };
        });
        assert.ok(lods[0].tris > lods[1].tris && lods[1].tris > lods[2].tris, `C2_G08_LOD_ORDER ${p}`);
        assert.ok(lods[0].tris >= sp.ceil[0] * 0.5 && lods[0].tris <= sp.ceil[0], `C2_G08_TRI_CEIL ${p} LOD0=${lods[0].tris}`);
        assert.ok(lods[1].tris >= sp.ceil[1] * 0.4 && lods[1].tris <= sp.ceil[1], `C2_G08_TRI_CEIL ${p} LOD1=${lods[1].tris}`);
        assert.ok(lods[2].tris >= 12 && lods[2].tris <= sp.ceil[2], `C2_G08_TRI_CEIL ${p} LOD2=${lods[2].tris}`);
        for (const l of lods) {
            assert.ok(l.maxX - l.minX <= sp.maxW + 1e-6 && l.maxZ - l.minZ <= sp.maxD + 1e-6, `C2_G09_LOD_BOUNDS fit ${p}`);
            assert.ok(l.minY >= -1e-6 && l.maxY >= sp.hMin && l.maxY <= sp.hMax, `C2_G09_LOD_BOUNDS height ${p}`);
        }
        for (const k of ['minX', 'maxX', 'minZ', 'maxZ']) {
            assert.ok(Math.max(...lods.map((l) => l[k])) - Math.min(...lods.map((l) => l[k])) <= 0.25, `C2_G09_LOD_BOUNDS hDev ${p}`);
        }
        assert.ok(Math.max(...lods.map((l) => l.maxY)) - Math.min(...lods.map((l) => l.maxY)) <= 0.5, `C2_G09_LOD_BOUNDS yDev ${p}`);
        report[p] = lods.map((l) => l.tris);
    }
    return report;
}

// C2-G10..G17, C2-G21..G22, C2-G26, 100 lifecycle cycles, NC10..NC12, NC14..NC18, NC21..NC23, NC26, NC28
function checkLoaderLifecycle(c2Api, bApi, c1Api, win = null, run100 = true) {
    // URL parser (C2-G13, NC14)
    for (const q of ['', '?fps=1']) assert.equal(c2Api.parseTestQuery(q).mode, 'NORMAL');
    for (const q of ['?we03test=', '?we03test=50', '?we03test=40&we03test=60', '?we03lod=1', '?we03test=40&we03lod=3', '?we03test=40&we03lod=1&we03lod=2']) {
        assert.equal(c2Api.parseTestQuery(q).valid, false, `C2_G13_INVALID_FLAG ${q}`);
    }
    assert.deepEqual(c2Api.parseTestQuery('?we03test=57&fps=1'), { mode: 'TEST', active: true, valid: true, count: 57, lod: 2, error: null });
    assert.deepEqual(c2Api.parseTestQuery('?we03test=120&we03lod=0'), { mode: 'TEST', active: true, valid: true, count: 120, lod: 0, error: null });

    let now = 0, nextId = 0, preset = 'PHONE_LOW', failAt = -1;
    const rafMap = new Map(), three = makeMockThree();
    const scene = { children: [], add(o) { this.children.push(o); }, remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); } };
    let thCalls = 0;
    const mkLoader = (testMode = true) => c2Api.createFixtureLoader({
        three, scene, we03: bApi, we03c1: c1Api, testMode,
        terrainHeight: () => { thCalls += 1; if (failAt > 0 && thCalls === failAt) throw new Error('INJECTED_TH_FAIL'); return 0; },
        getPreset: () => preset, clock: () => ++now,
        raf: (fn) => { const id = ++nextId; rafMap.set(id, fn); return id; },
        cancelRaf: (id) => { rafMap.delete(id); },
    });
    const stepOne = () => { const it = rafMap.entries().next(); if (it.done) return false; const [id, fn] = it.value; rafMap.delete(id); fn(); return true; };
    const drainToReady = (ld) => { for (let i = 0; i < 40 && ld.snapshot().state === 'INITIALIZING'; i++) stepOne(); };

    // Unsupported preset (C2-G14, NC15) & invalid count
    const ld = mkLoader(true);
    preset = 'PHONE_HIGH';
    assert.equal(ld.activate({ count: 40, lod: 2 }).reason, 'UNSUPPORTED_PRESET', 'C2_G14_UNSUPPORTED_PRESET');
    assert.equal(ld.snapshot().state, 'FAILED', 'C2_G14_UNSUPPORTED_PRESET');
    preset = 'PHONE_LOW';
    assert.equal(ld.activate({ count: 50, lod: 2 }).reason, 'INVALID_WE03TEST', 'C2_G13_INVALID_FLAG');

    // Batched init 60@LOD1: check C2-G15 (not READY early), C2-G21 (repeat reject), sharing, R8, single-mat, aoMap, teardown
    const pSnapBefore = win ? JSON.stringify([win.__VH.PLAYER, win.__VH.MISSION]) : null;
    assert.equal(ld.activate({ count: 60, lod: 1 }).accepted, true);
    stepOne(); // 8 of 60 built
    assert.equal(ld.snapshot().state, 'INITIALIZING', 'C2_G15_NO_EARLY_READY');
    assert.equal(ld.snapshot().attached, false, 'C2_G15_NO_EARLY_READY');
    assert.equal(scene.children.length, 0, 'C2_G15_NO_EARLY_READY');
    assert.equal(ld.activate({ count: 40, lod: 2 }).reason, 'ALREADY_ACTIVE', 'C2_G21_REPEAT_REJECT');
    drainToReady(ld);
    const s60 = ld.snapshot();
    assert.equal(s60.state, 'READY', 'C2_G15_READY');
    assert.equal(s60.attached, true, 'C2_G15_READY');
    assert.equal(scene.children.length, 1, 'C2_G15_READY');
    assert.equal(scene.children[0].children.length, 60, 'C2_G03_NO_DUP_MESH');
    assert.equal(s60.fixtureMeshCount, 60, 'C2_G03_NO_DUP_MESH');
    assert.equal(s60.geometryRecordCount, 4, 'C2_G10_SHARED_GEOM');
    assert.equal(s60.materialRecordCount, 4, 'C2_G10_SHARED_GEOM');
    assert.equal(s60.textureRecordCount, 8, 'C2_G12_SHARED_TEX');
    assert.equal(s60.estimatedTextureBytes, 23767716, 'C2_G11_TEX_EST');
    const probes = ld.getTexturesForProbe();
    const geomSet = new Set(probes.map((x) => x.geom)), matSet = new Set(probes.map((x) => x.mat));
    for (const pr of probes) {
        assert.equal(pr.atlas.format, three.RGBAFormat, 'C2_G11_TEX_EST');
        assert.equal(pr.mask.format, three.RedFormat, 'C2_G11_TEX_EST');
        assert.ok(pr.mat.aoMap === pr.mask, 'NC28_MASK_SAMPLED');
        assert.ok(pr.mat.aoMapIntensity > 0, 'NC28_MASK_SAMPLED');
    }
    for (const m of scene.children[0].children) {
        assert.ok(geomSet.has(m.geometry), 'C2_G10_SHARED_GEOM');
        assert.ok(!Array.isArray(m.material) && matSet.has(m.material) && m.geometry.groups.length === 0, 'NC26_SINGLE_MAT');
        assert.equal(m.castShadow, false); assert.equal(m.receiveShadow, false);
        assert.deepEqual([m.scale.x, m.scale.y, m.scale.z], [1, 1, 1]);
    }
    if (win) assert.equal(JSON.stringify([win.__VH.PLAYER, win.__VH.MISSION]), pSnapBefore, 'NC21_PROD_UNTOUCHED');
    // Preset change during READY triggers safe teardown
    preset = 'PHONE_MED';
    stepOne();
    assert.notEqual(ld.snapshot().state, 'READY', 'C2_G14_PRESET_CHANGE_TEARDOWN');
    assert.equal(scene.children.length, 0, 'C2_G22_GROUP_REMOVED');
    assert.equal(ld.snapshot().lastCleanup.accepted, true, 'C2_G22_HANDLES_RELEASED');
    assert.equal(ld.snapshot().lastCleanup.disposedCount, 16, 'C2_G22_HANDLES_RELEASED');
    assert.equal(ld.snapshot().activeHandleCount, 0, 'C2_G22_HANDLES_RELEASED');
    assert.equal(ld.snapshot().state, 'OFF', 'C2_G14_PRESET_CHANGE_TEARDOWN');
    preset = 'PHONE_LOW';

    // C2-G16: failure mid-init rolls back cleanly (NC17)
    thCalls = 0; failAt = 10;
    assert.equal(ld.activate({ count: 40, lod: 2 }).accepted, true);
    drainToReady(ld);
    failAt = -1;
    assert.equal(ld.snapshot().state, 'FAILED', 'C2_G16_FAIL_ROLLBACK');
    assert.equal(scene.children.length, 0, 'C2_G16_FAIL_ROLLBACK');
    assert.equal(ld.snapshot().lastCleanup.accepted, true, 'C2_G16_FAIL_ROLLBACK');
    assert.equal(ld.snapshot().activeHandleCount, 0, 'C2_G16_FAIL_ROLLBACK');

    // C2-G17: cancelled init rejects stale rAF callback (NC18)
    assert.equal(ld.activate({ count: 40, lod: 2 }).accepted, true);
    stepOne();
    const staleCb = rafMap.values().next().value;
    assert.equal(ld.teardown('CANCEL_TEST').accepted, true);
    staleCb();
    assert.equal(ld.snapshot().state, 'OFF', 'C2_G17_STALE_CANCEL');
    assert.equal(ld.activate({ count: 40, lod: 2 }).accepted, true);
    staleCb(); // stale callback from cancelled session must be ignored during active session 2
    drainToReady(ld);
    assert.equal(ld.snapshot().state, 'READY', 'C2_G17_STALE_CANCEL');
    assert.equal(scene.children.length, 1, 'C2_G17_STALE_CANCEL');
    assert.equal(ld.teardown('CANCEL_TEST_CLEAN').accepted, true);

    // 100 deterministic lifecycle cycles across 40/57/60/120 (C2-C14, C2-G26)
    if (run100) {
        const sizes = [40, 57, 60, 120];
        for (let c = 0; c < 100; c++) {
            const cnt = sizes[c % 4], lod = c % 3;
            assert.equal(ld.activate({ count: cnt, lod }).accepted, true);
            drainToReady(ld);
            const rs = ld.snapshot();
            assert.equal(rs.state, 'READY'); assert.equal(rs.fixtureMeshCount, cnt);
            const td = ld.teardown('CYCLE');
            assert.equal(td.accepted, true, `C2_G22_HANDLES_RELEASED cyc=${c}`);
            assert.equal(td.disposedCount, 16, `C2_G22_HANDLES_RELEASED cyc=${c}`);
            assert.equal(scene.children.length, 0, `C2_G22_GROUP_REMOVED cyc=${c}`);
            assert.equal(ld.snapshot().activeHandleCount, 0, `C2_G22_HANDLES_RELEASED cyc=${c}`);
        }
    }
}

// All 26 C2a negative controls (NC01-NC18, NC21-NC28)
function checkNegativeControls() {
    const patch = (pairs) => {
        let s = block;
        for (const [pat, rep] of pairs) { assert.ok(s.includes(pat), `NC_ANCHOR missing: ${pat}`); s = s.replace(pat, rep); }
        return s;
    };
    const runData = (s) => { const st = loadStack(s, ''); checkCanonicalData(st.c2Api, st.bApi); };
    const runProto = (s) => { const st = loadStack(s, ''); checkPrototypes(st.c2Api); };
    const runLife = (s) => { const st = loadStack(s, ''); checkLoaderLifecycle(st.c2Api, st.bApi, st.c1Api, st.win, false); };
    const runNorm = (s) => checkStaticAndNormal(s);

    const cases = [
        ['NC01', 'C2_G01_CANONICAL_MATCH', () => runData(patch([['"B1_R01_002"', '"B1_R01_999"']]))],
        ['NC02', 'C2_G02_SETS_COMPOSITION', () => runData(patch([['[38,897,80,931],[0,7],[[0,7]],40', '[38,897,80,931],[0,7],[[0,7]],57']]))],
        ['NC03', 'C2_G03_NO_DUP_ID', () => runData(patch([['["B1_R01_002","R01","B1",0,1,[38,897,80,931],[0,7],[[0,7]],40,null,null],', '["B1_R01_002","R01","B1",0,1,[38,897,80,931],[0,7],[[0,7]],40,null,null],["B1_R01_002","R01","B1",0,1,[38,897,80,931],[0,7],[[0,7]],40,null,null],']]))],
        ['NC04', 'C2_G03_NO_DUP_MESH', () => runLife(patch([['group.add(mesh); meshTable.set(', 'group.add(mesh); if (o.coverage_chunks_128.length > 1) group.add(mesh); meshTable.set('], ['|| group.children.length !== items.length', '']]))],
        ['NC05', 'C2_G04_CHUNKS_MATCH', () => runData(patch([['[38,897,80,931],[0,7],[[0,7]],40', '[38,897,80,931],[1,7],[[0,7]],40']]))],
        ['NC06', 'C2_G06_PROTECTED', () => checkProtectedBounds(loadStack(patch([['[38,897,80,931]', '[-500,-800,-470,-770]']]), '').c2Api)],
        ['NC07', 'C2_G08_TRI_CEIL', () => runProto(patch([['det: Object.freeze([5, 2, 2, 5, 18])', 'det: Object.freeze([25, 10, 10, 20, 40])']]))],
        ['NC08', 'C2_G08_LOD_ORDER', () => runProto(patch([['if (lod <= 1) {', 'if (lod === 0 || lod === 2) {']]))],
        ['NC09', 'C2_G09_LOD_BOUNDS', () => runProto(patch([['addRing(chw, chd, bodyTop, H, 0.45, 2, 0);', 'addRing(chw, chd, bodyTop, lod === 2 ? H + 1.0 : H, 0.45, 2, 0);']]))],
        ['NC10', 'C2_G10_SHARED_GEOM', () => runLife(patch([['mesh = new three.Mesh(pr.geom, pr.mat);', 'mesh = new three.Mesh(new three.BufferGeometry(), pr.mat);']]))],
        ['NC11', 'C2_G12_SHARED_TEX', () => runLife(patch([['for (const p of protos) {', 'for (const p of protos) { handles.textures.push(st.assetReg.acquire({ key: `TEXTURE:we03c2/${p}-dup@1`, type: "TEXTURE", descriptor: { width: 512, height: 512, format: three.RedFormat, type: three.UnsignedByteType, ...texCfg(three.NoColorSpace) }, cachePolicy: "TRANSIENT", factory: (m) => Object.assign(m.texture("DataTexture", buildMaskPixels(p), 512, 512, three.RedFormat, three.UnsignedByteType), texCfg(three.NoColorSpace)) }).handle);']]))],
        ['NC12', 'C2_G11_TEX_EST', () => runLife(patch([['three.RedFormat, type: three.UnsignedByteType, ...mCfg', 'three.RGBAFormat, type: three.UnsignedByteType, ...mCfg'], ['buildMaskPixels(p), 512, 512, three.RedFormat', 'buildMaskPixels(p), 512, 512, three.RGBAFormat']]))],
        ['NC13', 'C2_G23_NORMAL_OFF', () => runNorm(patch([["if (bootQuery.mode === 'TEST' && typeof window !== 'undefined' && window.__VH) { const ld = ensureLiveLoader(); if (ld) ld.activate({ count: bootQuery.count, lod: bootQuery.lod }); }", "if (typeof window !== 'undefined' && window.__VH) { const ld = createFixtureLoader({ three: window.__VH.THREE, scene: window.__VH.scene, terrainHeight: window.__VH.__th, we03: window.__VH.we03, we03c1: window.__VH.we03c1, getPreset: () => 'PHONE_LOW', clock: () => 1, raf: (f) => requestAnimationFrame(f), cancelRaf: () => {}, testMode: true }); liveLoader = ld; ld.activate({ count: 40, lod: 2 }); }"]]))],
        ['NC14', 'C2_G13_INVALID_FLAG', () => runLife(patch([['!/^(40|57|60|120)$/.test(tVals[0])', '!/^(40|50|57|60|120)$/.test(tVals[0])']]))],
        ['NC15', 'C2_G14_UNSUPPORTED_PRESET', () => runLife(patch([["SUPPORTED_PRESETS: Object.freeze(['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH']),", "SUPPORTED_PRESETS: Object.freeze(['PHONE_LOW', 'PHONE_MED', 'PHONE_HIGH', 'TABLET_MED', 'DESKTOP_HIGH']),"]]))],
        ['NC16', 'C2_G15_NO_EARLY_READY', () => runLife(patch([["st.state = 'INITIALIZING'; st.lastError = null;", "st.state = 'READY'; st.lastError = null;"]]))],
        ['NC17', 'C2_G16_FAIL_ROLLBACK', () => runLife(patch([['while (list.length) st.assetReg.release(list.pop());', 'if (targetState !== "FAILED") while (list.length) st.assetReg.release(list.pop());']]))],
        ['NC18', 'C2_G17_STALE_CANCEL', () => runLife(patch([['if (myToken !== sessionToken) return;', 'if (false) return;']]))],
        ['NC21', 'NC21_PROD_UNTOUCHED', () => runLife(patch([['scene.add(group); st.attached = true;', 'scene.add(group); st.attached = true; if (typeof window !== "undefined" && window.__VH && window.__VH.PLAYER) window.__VH.PLAYER.x = 999;']]))],
        ['NC22', 'C2_G22_GROUP_REMOVED', () => runLife(patch([['if (group && st.attached && scene) { scene.remove(group); st.attached = false; }', 'if (false) {}']]))],
        ['NC23', 'C2_G22_HANDLES_RELEASED', () => runLife(patch([['while (list.length) st.assetReg.release(list.pop());', 'while (list.length > 1) st.assetReg.release(list.pop());']]))],
        ['NC24', 'NC24_NO_PERSIST', () => {
            const s = patch([['const bootQuery = parseTestQuery(', 'if (typeof localStorage !== "undefined") localStorage.setItem("we03_leak", "1"); const bootQuery = parseTestQuery(']]);
            const st = loadStack(s, '');
            assert.equal(st.getLsWrites(), 0, 'NC24_NO_PERSIST');
        }],
        ['NC25', 'NC25_NORMAL_NO_RAF', () => {
            const s = patch([['const bootQuery = parseTestQuery(', 'if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => {}); const bootQuery = parseTestQuery(']]);
            const st = loadStack(s, '');
            assert.equal(st.getRafCalls(), 0, 'NC25_NORMAL_NO_RAF');
        }],
        ['NC26', 'NC26_SINGLE_MAT', () => runLife(patch([['mesh = new three.Mesh(pr.geom, pr.mat);', 'mesh = new three.Mesh(pr.geom, [pr.mat]);']]))],
        ['NC27', 'C2_G07_NO_DUP_ZERO_FACE', () => runProto(patch([['const positions = new Float32Array(pos)', 'if (lod === 0) idx.push(0, 1, 2); const positions = new Float32Array(pos)']]))],
        ['NC28', 'NC28_MASK_SAMPLED', () => runLife(patch([['aoMap: d.aoMap, aoMapIntensity: 0.55', 'aoMap: null, aoMapIntensity: 0']]))],
    ];
    for (const [id, tag, fn] of cases) {
        let caught = null;
        try { fn(); } catch (err) { caught = err; }
        assert.ok(caught instanceof assert.AssertionError, `${id} must fail via AssertionError, got: ${caught}`);
        assert.ok(String(caught.message).includes(tag), `${id} expected tag ${tag}, got: ${caught.message}`);
        console.log(`${id} RED (caught ${tag})`);
    }
}

checkStaticAndNormal();
const st = loadStack();
checkCanonicalData(st.c2Api, st.bApi);
const triReport = checkPrototypes(st.c2Api);
checkLoaderLifecycle(st.c2Api, st.bApi, st.c1Api, st.win, true);
checkNegativeControls();
const analytic120 = 26 * triReport.R01[0] + 14 * triReport.R02[0] + 68 * triReport.R05[0] + 12 * triReport.R08[0];
console.log('TRIANGLES:', JSON.stringify(triReport), 'analytic120_LOD0=' + analytic120);
console.log('RESULT: PASS (WE-03C2a C2-G01..G17/G21..G26, 100 lifecycle cycles, NC01-NC18 & NC21-NC28 all RED)');
