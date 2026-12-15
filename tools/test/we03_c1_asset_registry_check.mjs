// WE-03C1 (T-018C1) deterministic Asset Registry checks: WS08-WS11, C1-G01..G17, NC01-NC21.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, section } from './collision_harness.mjs';

const BASE = '04482eaaf2108e656078327e313f4dc00697b8ae';
const B_END = '        // === WE03B-CHUNK-REGISTRY END ===';
const BEGIN = '        // === WE03C1-ASSET-REGISTRY BEGIN ===';
const END = '        // === WE03C1-ASSET-REGISTRY END ===';
const bBlock = section(html, '        // === WE03B-CHUNK-REGISTRY BEGIN ===', B_END);
const block = section(html, BEGIN, END);

const loadApi = (src = block) => {
    const win = { __VH: { diag: { sentinel: 1 } } };
    return { api: new Function('window', `'use strict';\n${src}\nreturn WE03C1_API;`)(win), win };
};
const loadBoth = (c1Src = block) => {
    const win = { __VH: { diag: { sentinel: 1 } } };
    return { ...new Function('window', `'use strict';\n${bBlock}\n${c1Src}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API };`)(win), win };
};
const makeRng = (seed) => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

function makeMockThree() {
    const mkProtoDispose = (kind) => function () {
        if (this._onDispose) this._onDispose(this);
        if (this._failDispose) throw new Error(`${kind} dispose failed`);
        this._disposed += 1;
    };
    class BufferAttribute { constructor(array, itemSize, normalized = false) { Object.assign(this, { array, itemSize, normalized }); } }
    class InterleavedBuffer { constructor(array, stride) { Object.assign(this, { array, stride }); } }
    class InterleavedBufferAttribute { constructor(data, itemSize, offset, normalized = false) { Object.assign(this, { isInterleavedBufferAttribute: true, data, itemSize, offset, normalized }); } }
    class BufferGeometry {
        constructor() { Object.assign(this, { isBufferGeometry: true, attributes: {}, morphAttributes: {}, index: null, _disposed: 0 }); }
        setAttribute(k, a) { this.attributes[k] = a; return this; }
        setIndex(a) { this.index = a; return this; }
    }
    BufferGeometry.prototype.dispose = mkProtoDispose('GEOMETRY');
    class BaseMat { constructor(p = {}) { Object.assign(this, { isMaterial: true, _disposed: 0 }, p); } }
    BaseMat.prototype.dispose = mkProtoDispose('MATERIAL');
    class MeshBasicMaterial extends BaseMat {}
    class MeshLambertMaterial extends BaseMat {}
    class MeshStandardMaterial extends BaseMat {}
    class Texture {
        constructor(image = null) {
            Object.assign(this, {
                isTexture: true, _disposed: 0, image, source: { data: image }, format: 1023, type: 1009,
                colorSpace: '', wrapS: 1001, wrapT: 1001, magFilter: 1006, minFilter: 1008, generateMipmaps: true, flipY: true,
            });
        }
    }
    Texture.prototype.dispose = mkProtoDispose('TEXTURE');
    class DataTexture extends Texture {
        constructor(data, width, height, format = 1023, type = 1009) {
            super({ data, width, height });
            Object.assign(this, { format, type, magFilter: 1003, minFilter: 1003, generateMipmaps: false, flipY: false });
        }
    }
    class CanvasTexture extends Texture { constructor(canvas) { super(canvas); } }
    return {
        three: {
            BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute,
            MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Texture, DataTexture, CanvasTexture,
            RGBAFormat: 1023, RedFormat: 1028, UnsignedByteType: 1009, FloatType: 1015,
            NearestMipmapNearestFilter: 1004, NearestMipmapLinearFilter: 1005, LinearMipmapNearestFilter: 1007, LinearMipmapLinearFilter: 1008,
            LinearFilter: 1006, NearestFilter: 1003, ClampToEdgeWrapping: 1001, SRGBColorSpace: 'srgb', NoColorSpace: '',
        },
    };
}
const texDesc = (o = {}) => ({
    width: 16, height: 16, format: 1023, type: 1009, colorSpace: '',
    wrapS: 1001, wrapT: 1001, magFilter: 1003, minFilter: 1003, generateMipmaps: false, flipY: false, ...o,
});
const makeTex = (mint, d) => Object.assign(
    mint.texture('DataTexture', new Uint8Array(d.width * d.height * 4), d.width, d.height, d.format, d.type),
    { colorSpace: d.colorSpace, wrapS: d.wrapS, wrapT: d.wrapT, magFilter: d.magFilter, minFilter: d.minFilter, generateMipmaps: d.generateMipmaps, flipY: d.flipY }
);
const makeGeom = (mint, len = 9, buf = null) => mint.geometry().setAttribute('position', mint.attribute(buf ? new Float32Array(buf) : new Float32Array(len), 3));
const gOpts = (key, extra = {}) => ({ key, type: 'GEOMETRY', descriptor: { variant: 'v' }, factory: (m) => makeGeom(m, 9), ...extra });
const tOpts = (key, d, extra = {}) => ({ key, type: 'TEXTURE', descriptor: d, factory: (m) => makeTex(m, d), ...extra });

// C1-C1, C1-G16, C1-G17 runtime coexistence check (used by NC21 directly)
function checkCoexist(c1Src = block) {
    const { bApi, c1Api, win } = loadBoth(c1Src);
    assert.equal(win.__VH.we03, bApi, 'C1_G16_B_IDENTITY');
    assert.ok(Object.isFrozen(win.__VH.we03) && Object.values(win.__VH.we03).every((v) => typeof v === 'function'), 'C1_G16_B_INTACT');
    assert.equal(win.__VH.we03c1, c1Api, 'C1_C1_EXPORT');
    assert.ok(Object.isFrozen(win.__VH.we03c1) && Object.values(win.__VH.we03c1).every((v) => typeof v === 'function'), 'C1_C1_FROZEN_FUNCS');
    assert.deepEqual(Object.keys(win.__VH.we03c1).sort(), ['createAssetRegistry', 'estimateTextureBytes', 'formatAssetKey', 'getAssetRegistryConstants', 'getInstanceCount', 'parseAssetKey'], 'C1_C1_EXPORTS_EXACT');
    assert.deepEqual(win.__VH.diag, { sentinel: 1 }, 'C1_C1_DIAG_UNTOUCHED');
    assert.equal(c1Api.getInstanceCount(), 0, 'C1_G17_ZERO_ON_LOAD');
}

// C1-C13 lock + 4 self-controls, C1-C14 static isolation
function checkStaticIsolation() {
    assert.equal(html.split(BEGIN).length - 1, 1, 'WE03C1 BEGIN must appear once');
    assert.equal(html.split(END).length - 1, 1, 'WE03C1 END must appear once');
    assert.equal(html.indexOf(BEGIN), html.indexOf(B_END) + B_END.length + 1, 'WE03C1 must follow WE03B END');
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
    const AUTHORIZED = ['WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE', 'WE03E1-PREDICTIVE-SCHEDULER', 'WE03E2-DESTINATION-READINESS', 'T022-SITE-A-V2', 'T023-CITY-INSTALL', 'T032-WORLD2-INSTALL'] /* T-023 (D-282) */ /* T-022 (D-274) */; // later registered sections (Claude, D-082)
    const strip = (t, name) => {
        const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm');
        assert.ok((t.match(re) || []).length <= 1, name + ' must appear at most once');
        return t.replace(re, '');
    };
    const outsideWith = (h, auth) => auth.reduce(strip, strip(h, 'WE03C1-ASSET-REGISTRY'));
    assert.equal(outsideWith(html, AUTHORIZED), before, 'Only WE03C1-ASSET-REGISTRY (and authorized later sections) may differ from BASE');
    {   // C1-C13 four lock self-controls
        const clean = outsideWith(html, AUTHORIZED), anchor = '    </script>\n';
        const pair = '        // === WE03C2-SELF-TEST BEGIN ===\n        const x = 1;\n        // === WE03C2-SELF-TEST END ===\n';
        assert.equal(outsideWith(clean.replace(anchor, pair + anchor), ['WE03C2-SELF-TEST']), before, 'authorized section tolerated');
        assert.notEqual(outsideWith('// stray edit\n' + clean, AUTHORIZED), before, 'stray edit outside block caught');
        assert.notEqual(outsideWith(clean.replace(anchor, pair + '        const stray = 1;\n' + anchor), ['WE03C2-SELF-TEST']), before, 'stray edit next to section caught');
        assert.throws(() => outsideWith(clean.replace(anchor, pair + pair + anchor), ['WE03C2-SELF-TEST']), /at most once/, 'duplicate authorized section rejected');
        assert.notEqual(outsideWith(clean.replace(anchor, '        // === WE03C2-SELF-TEST BEGIN ===\n        const y = 1;\n' + anchor), ['WE03C2-SELF-TEST']), before, 'malformed (unterminated) authorized section caught');
    }
    const bodyWithoutExport = block.replace(/^\s*if \(typeof window !== 'undefined' && window\.__VH\) window\.__VH\.we03c1 = WE03C1_API;\s*$/m, '');
    assert.doesNotMatch(
        bodyWithoutExport,
        /\b(?:setInterval|setTimeout|requestAnimationFrame|addEventListener|fetch|localStorage|localeCompare|uuid|scene|renderer|physicsWorld|traverse|__VH)\b|Date\.now|performance\.now|Math\.random|THREE\./,
        'C1_C14_BANNED_TOKENS'
    );
    checkCoexist();
}

// C1-G01..G15, C1-C2..C1-C11, Examples A/B/C, B external association
function checkCoreGates(api) {
    const k1 = api.formatAssetKey({ type: 'GEOMETRY', namespace: 'res', id: 'house_A', revision: 0, variant: 'lod0' });
    assert.equal(k1, 'GEOMETRY:res/house_A@0#lod0', 'C1_C3_FORMAT');
    assert.deepEqual(api.parseAssetKey(k1), { type: 'GEOMETRY', namespace: 'res', id: 'house_A', revision: 0, variant: 'lod0' }, 'C1_C3_PARSE');
    assert.equal(api.formatAssetKey({ type: 'TEXTURE', namespace: 'n', id: 't', revision: 12 }), 'TEXTURE:n/t@12');
    for (const bad of ['GEOMETRY:a/b@01', 'GEOMETRY:a/b@-1', 'BAD:a/b@1', 'GEOMETRY:a b/c@1', 'GEOMETRY:a/b@9007199254740992', 123]) {
        assert.throws(() => api.parseAssetKey(bad), (e) => e.code === 'INVALID_KEY');
    }
    assert.throws(() => api.formatAssetKey({ type: 'GEOMETRY', namespace: 'a', id: 'b', revision: -0 }), (e) => e.code === 'INVALID_KEY');

    let now = 1000;
    const mk = makeMockThree();
    const reg = api.createAssetRegistry({ three: mk.three, clock: () => now });
    const reg2 = api.createAssetRegistry({ three: mk.three, clock: () => now });
    assert.ok(api.getInstanceCount() >= 2);

    const cyc = { variant: 'a' }; cyc.self = cyc;
    const sparse = [1, , 3]; // eslint-disable-line no-sparse-arrays
    for (const d of [{ variant: 'a', n: -0 }, { variant: 'a', n: NaN }, { variant: 'a', n: Infinity }, { variant: 'a', fn: () => {} }, { variant: 'a', u: undefined }, { variant: 'a', d: new Date() }, cyc, { variant: 'a', s: sparse }, { variant: 'a', [Symbol('x')]: 1 }]) {
        assert.throws(() => reg.acquire(gOpts('GEOMETRY:t/bad@1', { descriptor: d })), (e) => e.code === 'INVALID_DESCRIPTOR');
    }

    // C1-G01..G04 & Example A (57 consumers)
    const gKey = 'GEOMETRY:res/bldg@1#near', d1 = { b: 2, variant: 'near', a: 1 }, d2 = { a: 1, variant: 'near', b: 2 };
    const first = reg.acquire(gOpts(gKey, { descriptor: d1 }));
    const handles = [first.handle];
    for (let i = 1; i < 57; i++) {
        const acq = reg.acquire(gOpts(gKey, { descriptor: d2 }));
        assert.equal(acq.resource, first.resource, 'C1_G01_SHARE_IDENTITY');
        assert.notEqual(acq.handle, first.handle, 'C1_G04_DISTINCT_HANDLES');
        handles.push(acq.handle);
    }
    assert.ok(Object.isFrozen(first.handle) && Object.getPrototypeOf(first.handle) === null && Object.keys(first.handle).length === 0, 'C1_G04_OPAQUE');
    assert.equal(reg.snapshot().factoryInvocationCount, 1, 'C1_G01_SHARE_IDENTITY');
    assert.equal(reg.getRecordInfo(gKey).ref_count, 57, 'C1_G01_REF_INC');
    assert.throws(() => reg.acquire(gOpts(gKey, { descriptor: { variant: 'far' } })), (e) => e.code === 'DESCRIPTOR_CONFLICT', 'C1_G02_DESC_CONFLICT');
    assert.equal(reg.snapshot().descriptorConflictRejectionCount, 1, 'C1_G02_DESC_CONFLICT');
    assert.equal(reg.getRecordInfo(gKey).ref_count, 57, 'C1_G02_NO_REF_MUT');
    assert.throws(() => reg.acquire(gOpts('TEXTURE:res/bldg@1')), (e) => e.code === 'TYPE_MISMATCH', 'C1_G03_TYPE_MISMATCH');

    // Consumer direct dispose() rejected (C1-C2 item 6, NC19)
    assert.throws(() => first.resource.dispose(), (e) => e.code === 'EXTERNAL_DISPOSE_REJECTED', 'C1_C2_CONSUMER_DISPOSE');
    assert.equal(first.resource._disposed, 0, 'C1_C2_CONSUMER_DISPOSE');
    assert.equal(reg.snapshot().externalDisposeRejected, 1, 'C1_C2_CONSUMER_DISPOSE');

    // Release 56 handles -> ref_count=1, collect() must NOT dispose (WS09, NC07)
    for (let i = 0; i < 56; i++) assert.deepEqual(reg.release(handles[i]), { accepted: true, reason: null });
    reg.collect();
    assert.equal(first.resource._disposed, 0, 'WS09_NO_LIVE_DISPOSE');
    assert.equal(reg.getRecordInfo(gKey).ref_count, 1, 'WS09_NO_LIVE_DISPOSE');
    assert.equal(reg.snapshot().successfulDisposalCount, 0, 'WS09_NO_LIVE_DISPOSE');

    // C1-G05: duplicate, foreign, forged, stale handles
    assert.deepEqual(reg.release(handles[0]), { accepted: false, reason: 'ALREADY_RELEASED' }, 'C1_G05_DUP_RELEASE');
    const foreign = reg2.acquire(gOpts('GEOMETRY:f/x@1'));
    assert.deepEqual(reg.release(foreign.handle), { accepted: false, reason: 'FOREIGN' }, 'C1_G05_FOREIGN_HANDLE');
    assert.deepEqual(reg.release(Object.freeze(Object.create(null))), { accepted: false, reason: 'UNKNOWN' }, 'C1_G05_FORGED_HANDLE');
    assert.equal(reg.getRecordInfo(gKey).ref_count, 1, 'C1_G05_NO_MUT');

    assert.deepEqual(reg.release(handles[56]), { accepted: true, reason: null });
    assert.equal(reg.collect().disposedCount, 1);
    assert.equal(first.resource._disposed, 1, 'WS09_SINGLE_DISPOSE');
    const life2 = reg.acquire(gOpts(gKey, { descriptor: d1 }));
    assert.deepEqual(reg.release(handles[56]), { accepted: false, reason: 'ALREADY_RELEASED' }, 'C1_G05_STALE_HANDLE');
    assert.equal(reg.getRecordInfo(gKey).ref_count, 1, 'C1_G05_STALE_HANDLE');
    reg.release(life2.handle); reg.collect();
    reg2.release(foreign.handle); reg2.collect(); assert.equal(reg2.shutdown().accepted, true);

    // C1-C2 ownership: borrowed (NC08), double mint, shared BufferAttribute (NC20), post-factory mint
    const borrowed = new mk.three.BufferGeometry();
    assert.throws(() => reg.acquire(gOpts('GEOMETRY:o/b@1', { factory: () => borrowed })), (e) => e.code === 'OWNERSHIP_REJECTED', 'C1_C2_BORROWED_REJECT');
    assert.equal(borrowed._disposed, 0, 'WS09_OWNERSHIP');
    let savedMint = null, leakedAttr = null, extraG1 = null, extraG2 = null;
    assert.throws(() => reg.acquire(gOpts('GEOMETRY:o/dbl@1', { factory: (m) => { extraG1 = m.geometry(); extraG2 = m.geometry(); return extraG1; } })), (e) => e.code === 'OWNERSHIP_REJECTED');
    assert.ok(extraG1._disposed === 1 && extraG2._disposed === 1, 'C1_C2_CLEANUP_ON_FAIL');
    const gOwn = reg.acquire(gOpts('GEOMETRY:o/a1@1', { factory: (m) => { savedMint = m; leakedAttr = m.attribute(new Float32Array(9), 3); return m.geometry().setAttribute('position', leakedAttr); } }));
    assert.throws(() => savedMint.geometry(), (e) => e.code === 'MINT_CLOSED');
    assert.throws(() => reg.acquire(gOpts('GEOMETRY:o/a2@1', { factory: (m) => m.geometry().setAttribute('position', leakedAttr) })), (e) => e.code === 'OWNERSHIP_REJECTED', 'C1_C2_SHARED_ATTR');
    reg.release(gOwn.handle); reg.collect();

    // C1-G06 factory throw & C1-G07 material-texture deps, rollback, disposal order (Example B)
    const tKey = 'TEXTURE:res/atlas@1', td = texDesc({ width: 8, height: 8 });
    const tAcq = reg.acquire(tOpts(tKey, td));
    assert.throws(() => reg.acquire({
        key: 'MATERIAL:res/fail@1', type: 'MATERIAL', descriptor: { kind: 'MeshStandardMaterial', textures: { map: tKey } },
        deps: { map: tAcq.handle }, factory: (m) => { m.material('MeshStandardMaterial', {}); throw new Error('boom'); },
    }), (e) => e.code === 'CREATION_FAILED', 'C1_G06_FACTORY_FAIL');
    assert.equal(reg.getRecordInfo('MATERIAL:res/fail@1'), null, 'C1_G06_FACTORY_FAIL');
    assert.equal(reg.getRecordInfo(tKey).dependency_ref_count, 0, 'C1_G07_DEP_ROLLBACK');
    const extTex = new mk.three.DataTexture(new Uint8Array(16), 2, 2);
    assert.throws(() => reg.acquire({
        key: 'MATERIAL:res/un@1', type: 'MATERIAL', descriptor: { kind: 'MeshStandardMaterial', textures: { map: tKey } },
        deps: { map: tAcq.handle }, factory: (m, deps) => m.material('MeshStandardMaterial', { map: deps.map, emissiveMap: extTex }),
    }), (e) => e.code === 'OWNERSHIP_REJECTED', 'C1_C2_UNDECLARED_TEX');
    assert.equal(reg.getRecordInfo(tKey).dependency_ref_count, 0, 'C1_G07_DEP_ROLLBACK');

    const m1Key = 'MATERIAL:res/m1@1', m2Key = 'MATERIAL:res/m2@1', order = [];
    const m1Desc = { kind: 'MeshStandardMaterial', textures: { map: tKey, emissiveMap: tKey } };
    const m1 = reg.acquire({
        key: m1Key, type: 'MATERIAL', descriptor: m1Desc, deps: { map: tAcq.handle, emissiveMap: tAcq.handle },
        factory: (m, d) => Object.assign(m.material('MeshStandardMaterial', { map: d.map, emissiveMap: d.emissiveMap }), { _onDispose: () => order.push(['m1_dispose', reg.getRecordInfo(tKey).ref_count]) }),
    });
    assert.equal(reg.getRecordInfo(tKey).dependency_ref_count, 1, 'C1_G07_DEP_ACQUIRE');
    const m1Hit = reg.acquire({ key: m1Key, type: 'MATERIAL', descriptor: m1Desc, deps: { map: tAcq.handle, emissiveMap: tAcq.handle }, factory: () => { throw new Error('hit'); } });
    assert.equal(reg.getRecordInfo(tKey).dependency_ref_count, 1, 'C1_C5_HIT_NO_EXTRA_DEP');
    const m2 = reg.acquire({
        key: m2Key, type: 'MATERIAL', descriptor: { kind: 'MeshLambertMaterial', textures: { map: tKey } },
        deps: { map: tAcq.handle }, factory: (m, d) => m.material('MeshLambertMaterial', { map: d.map }),
    });
    assert.equal(reg.getRecordInfo(tKey).ref_count, 3, 'C1_G07_DEP_ACQUIRE');
    reg.release(tAcq.handle); reg.release(m1.handle); reg.release(m1Hit.handle); reg.collect();
    assert.deepEqual(order, [['m1_dispose', 2]], 'C1_G07_DEP_ORDER');
    assert.equal(tAcq.resource._disposed, 0, 'WS09_NO_LIVE_DISPOSE');
    reg.release(m2.handle); reg.collect();
    assert.equal(tAcq.resource._disposed, 1, 'C1_G07_CASCADE_DISPOSE');

    // C1-C6 Reentrancy during factory and dispose
    const reentErrs = [];
    const rf = reg.acquire(gOpts('GEOMETRY:re/f@1', {
        factory: (m) => {
            for (const fn of [() => reg.acquire(gOpts('GEOMETRY:re/f@1')), () => reg.collect(), () => reg.clearCache()]) { try { fn(); } catch (e) { reentErrs.push(e.code); } }
            reentErrs.push(reg.release(Object.create(null)).reason, reg.shutdown().reason);
            return makeGeom(m);
        },
    }));
    assert.deepEqual(reentErrs, ['REENTRANT', 'REENTRANT', 'REENTRANT', 'REENTRANT', 'REENTRANT'], 'C1_C6_REENTRANT');
    reg.release(rf.handle);
    const rd = reg.acquire(gOpts('GEOMETRY:re/d@1', {
        factory: (m) => Object.assign(makeGeom(m), { _onDispose: () => { assert.throws(() => reg.collect(), (e) => e.code === 'REENTRANT'); assert.equal(reg.shutdown().reason, 'REENTRANT'); } }),
    }));
    reg.release(rd.handle); reg.collect(); assert.equal(reg.shutdown().accepted, true);

    // C1-G08, C1-G09, Example C (cache retention, LRU + UTF-16 tie-break, reacquire cancel, retained deps)
    let cNow = 1000;
    const cReg = api.createAssetRegistry({ three: mk.three, clock: () => cNow, cacheLimits: { maxRecords: 2, maxBytes: 1000 } });
    const gA = cReg.acquire(gOpts('GEOMETRY:c/B@1', { cachePolicy: 'CACHEABLE' }));
    const gB = cReg.acquire(gOpts('GEOMETRY:c/a@1', { cachePolicy: 'CACHEABLE' }));
    const gLive = cReg.acquire(gOpts('GEOMETRY:c/live@1', { cachePolicy: 'CACHEABLE', factory: (m) => makeGeom(m, 200) }));
    cReg.release(gA.handle); cReg.release(gB.handle);
    assert.equal(cReg.collect().disposedCount, 0, 'C1_G08_NO_LIVE_EVICT');
    assert.equal(gLive.resource._disposed, 0, 'C1_G08_NO_LIVE_EVICT');
    assert.equal(cReg.snapshot().cachedRecordCount, 2, 'C1_G08_CACHE_RETENTION');
    assert.equal(cReg.snapshot().successfulDisposalCount, 0, 'C1_G08_CACHE_NOT_DISPOSED');
    const gARe = cReg.acquire(gOpts('GEOMETRY:c/B@1', { cachePolicy: 'CACHEABLE', factory: () => { throw new Error('hit'); } }));
    assert.equal(gARe.resource, gA.resource, 'C1_G09_REACQUIRE_CANCEL');
    assert.equal(cReg.getRecordInfo('GEOMETRY:c/B@1').zero_ref_since, null, 'C1_G09_REACQUIRE_CANCEL');
    cReg.collect(); assert.equal(gA.resource._disposed, 0, 'C1_G09_REACQUIRE_CANCEL');
    cReg.release(gARe.handle); cNow = 1100;
    const gC = cReg.acquire(gOpts('GEOMETRY:c/c@1', { cachePolicy: 'CACHEABLE' }));
    cReg.release(gC.handle);
    assert.equal(cReg.collect().disposedCount, 1, 'C1_G08_LRU_EVICT');
    assert.equal(gA.resource._disposed, 1, 'C1_G08_UTF16_TIE');
    assert.equal(gLive.resource._disposed, 0, 'C1_G08_NO_LIVE_EVICT');
    cReg.release(gLive.handle); cReg.clearCache(); cReg.collect();
    const ct = cReg.acquire(tOpts('TEXTURE:c/t@1', td, { cachePolicy: 'CACHEABLE' }));
    const cm = cReg.acquire({ key: 'MATERIAL:c/m@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:c/t@1' } }, deps: { map: ct.handle }, cachePolicy: 'CACHEABLE', factory: (m, d) => m.material('MeshBasicMaterial', { map: d.map }) });
    cReg.release(ct.handle); cReg.release(cm.handle); cReg.collect();
    const cSnap = cReg.snapshot();
    assert.deepEqual([cSnap.cachedRecordCount, cSnap.cacheRetainedDependencyCount, cSnap.estimatedCacheBytes], [1, 1, 256], 'C1_G08_EX_C');
    cReg.clearCache(); cReg.collect(); assert.equal(cReg.shutdown().accepted, true);

    // C1-G10: 5-second cleanup contract with fake clock & backwards clock rejection
    let t5 = 1000;
    const r5 = api.createAssetRegistry({ three: mk.three, clock: () => t5 });
    const h5 = r5.acquire(gOpts('GEOMETRY:t/f5@1'));
    r5.release(h5.handle);
    t5 = 999; assert.throws(() => r5.collect(), (e) => e.code === 'CLOCK_BACKWARDS', 'C1_C7_CLOCK_BACKWARDS');
    assert.equal(r5.getRecordInfo('GEOMETRY:t/f5@1').lifecycle_state, 'IDLE', 'C1_C7_CLOCK_BACKWARDS');
    t5 = 6000; assert.equal(r5.snapshot().oldestEligibleIdleMs, 5000, 'C1_G10_FIVE_SEC');
    assert.equal(r5.collect().disposedCount, 1, 'C1_G10_FIVE_SEC');
    t5 = 5999; assert.throws(() => r5.collect(), (e) => e.code === 'CLOCK_BACKWARDS', 'C1_C7_CLOCK_BACKWARDS');
    t5 = 6000;
    const h5b = r5.acquire(gOpts('GEOMETRY:t/f5b@1'));
    t5 = 7000; r5.release(h5b.handle); t5 = 11999;
    const h5bRe = r5.acquire(gOpts('GEOMETRY:t/f5b@1', { factory: () => { throw new Error('hit'); } }));
    t5 = 12000; r5.collect(); assert.equal(h5b.resource._disposed, 0, 'C1_G10_FIVE_SEC');
    r5.release(h5bRe.handle); r5.collect(); assert.equal(r5.shutdown().accepted, true);

    // C1-G11, C1-G12, C1-G13: oracle byte numbers, dedup, unknown-size
    assert.equal(api.estimateTextureBytes(texDesc({ width: 1024, height: 1024, format: 1023, generateMipmaps: true, minFilter: 1008 })), 5592404, 'C1_G11_TEX_MIPS');
    assert.equal(api.estimateTextureBytes(texDesc({ width: 1024, height: 1024, format: 1023, generateMipmaps: false, minFilter: 1006 })), 4194304, 'C1_G11_TEX_NOMIPS');
    assert.equal(api.estimateTextureBytes(texDesc({ width: 512, height: 512, format: 1028, generateMipmaps: true, minFilter: 1008 })), 349525, 'C1_G11_R8_MIPS');
    assert.equal(api.estimateTextureBytes(texDesc({ width: 512, height: 512, format: 1028, generateMipmaps: false, minFilter: 1006 })), 262144, 'C1_G11_R8_NOMIPS');
    assert.equal(api.estimateTextureBytes(texDesc({ width: 1024, height: 512, format: 1023, generateMipmaps: true, minFilter: 1008 })), 2796204, 'C1_G11_NON_SQ');
    assert.equal(api.estimateTextureBytes(texDesc({ width: 5, height: 3, format: 1023, generateMipmaps: true, minFilter: 1008 })), 72, 'C1_G11_ODD_MIPS');
    assert.equal(api.estimateTextureBytes(texDesc({ width: 16, height: 16, type: 1015 })), null, 'C1_G13_UNKNOWN_SIZE');

    const mReg = api.createAssetRegistry({ three: mk.three, clock: () => 100, cacheLimits: { maxRecords: 5, maxBytes: 100000 } });
    const sharedBuf = new ArrayBuffer(128);
    const sg1 = mReg.acquire(gOpts('GEOMETRY:m/s1@1', { descriptor: { variant: 'a' }, factory: (m) => makeGeom(m, 0, sharedBuf).setIndex(m.attribute(new Uint16Array(sharedBuf), 1)) }));
    const sg2 = mReg.acquire(gOpts('GEOMETRY:m/s2@1', { descriptor: { variant: 'b' }, factory: (m) => m.geometry().setAttribute('position', m.interleavedAttribute(m.interleavedBuffer(new Float32Array(sharedBuf), 4), 3, 0, false)) }));
    assert.equal(mReg.getRecordInfo('GEOMETRY:m/s1@1').estimated_bytes, 128, 'C1_G12_PER_REC');
    assert.equal(mReg.snapshot().estimatedGeometryBytes, 128, 'C1_G12_SHARED_BUF_DEDUP');
    const sharedImg = { width: 8, height: 8, data: new Uint8Array(256) }, stDesc = texDesc({ width: 8, height: 8, magFilter: 1006, minFilter: 1006, generateMipmaps: false, flipY: true });
    const mkSharedTex = (m) => Object.assign(m.texture('Texture', sharedImg), { magFilter: 1006, minFilter: 1006, generateMipmaps: false, flipY: true });
    const st1 = mReg.acquire(tOpts('TEXTURE:m/t1@1', stDesc, { factory: mkSharedTex }));
    const st2 = mReg.acquire(tOpts('TEXTURE:m/t2@1', stDesc, { factory: mkSharedTex }));
    assert.equal(mReg.snapshot().estimatedTextureBytes, 256, 'C1_G12_SHARED_TEX_DEDUP');
    const unk = mReg.acquire(tOpts('TEXTURE:m/unk@1', texDesc({ width: 8, height: 8, type: 1015 }), { cachePolicy: 'CACHEABLE' }));
    assert.equal(mReg.snapshot().unknownSizeResourceCount, 1, 'C1_G13_UNKNOWN_SIZE');
    mReg.release(unk.handle); assert.equal(mReg.collect().disposedCount, 1, 'C1_G13_NO_CACHE_UNKNOWN');
    for (const x of [sg1, sg2, st1, st2]) mReg.release(x.handle);
    mReg.collect(); assert.equal(mReg.shutdown().accepted, true);

    // C1-G14 dispose failure, C1-G15 shutdown, C1-C10 immutability, B external association
    const fReg = api.createAssetRegistry({ three: mk.three, clock: () => 100 });
    const ft = fReg.acquire(tOpts('TEXTURE:df/t@1', td));
    const fm = fReg.acquire({
        key: 'MATERIAL:df/m@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:df/t@1' } },
        deps: { map: ft.handle }, factory: (m, d) => Object.assign(m.material('MeshBasicMaterial', { map: d.map }), { _failDispose: true }),
    });
    const sh1 = fReg.shutdown();
    assert.deepEqual([sh1.accepted, sh1.reason, sh1.outstandingHandleCount, sh1.outstandingKeys], [false, 'OUTSTANDING_HANDLES', 2, ['MATERIAL:df/m@1', 'TEXTURE:df/t@1']], 'C1_G15_SHUTDOWN');
    fReg.release(ft.handle); fReg.release(fm.handle);
    assert.equal(fReg.collect().failedCount, 1, 'C1_G14_DISPOSE_FAIL');
    const fSnap = fReg.snapshot();
    assert.deepEqual([fSnap.disposalFailureCount, fSnap.materialRecordCount, fSnap.activeDependencyHandleCount, fSnap.keysByState.DISPOSE_FAILED], [1, 1, 1, ['MATERIAL:df/m@1']], 'C1_G14_DISPOSE_FAIL');
    assert.ok(fSnap.disposeErrors['MATERIAL:df/m@1'].includes('dispose failed'), 'C1_G14_DISPOSE_FAIL');
    assert.throws(() => fReg.acquire({ key: 'MATERIAL:df/m@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:df/t@1' } }, deps: { map: ft.handle }, factory: () => {} }), (e) => e.code === 'DISPOSE_FAILED_KEY', 'C1_G14_REACQ_BLOCKED');
    assert.equal(fReg.collect().failedCount, 0, 'C1_G14_NO_RETRY');
    assert.equal(fReg.shutdown().reason, 'DISPOSE_FAILED_RECORDS', 'C1_G15_SHUTDOWN_FAIL');
    assert.throws(() => { fSnap.materialRecordCount = 99; }, TypeError, 'C1_C10_IMMUTABLE');
    assert.throws(() => { fSnap.keysByState.DISPOSE_FAILED.push('x'); }, TypeError, 'C1_C10_IMMUTABLE');

    const { bApi } = loadBoth();
    const bReg = bApi.createChunkRegistry(), aReg = api.createAssetRegistry({ three: mk.three, clock: () => 0 });
    bReg.register({ object_id: 'p1', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 10, maxZ: 10 } });
    const assoc = new Map([['p1', [aReg.acquire(gOpts('GEOMETRY:b/r01@1')).handle]]]);
    assert.deepEqual(bReg.getObject('p1').resource_handles, {}, 'C1_B_COMPAT');
    for (const hs of assoc.values()) for (const h of hs) aReg.release(h);
    aReg.collect(); assert.equal(aReg.shutdown().accepted, true);
}

// WS08: >= 10,000 seeded events, >= 10% invalid releases, independent oracle checked after EVERY event
function checkWS08(api) {
    let now = 0;
    const mk = makeMockThree();
    const reg = api.createAssetRegistry({ three: mk.three, clock: () => now, cacheLimits: { maxRecords: 4, maxBytes: 4096 } });
    const foreignReg = api.createAssetRegistry({ three: mk.three, clock: () => now });
    const fHandle = foreignReg.acquire(gOpts('GEOMETRY:ext/f@1')).handle;
    const rng = makeRng(18031), td = texDesc({ width: 8, height: 8 });
    const gKeys = Array.from({ length: 6 }, (_, i) => `GEOMETRY:ws/g${i}@1`);
    const tKeys = Array.from({ length: 4 }, (_, i) => `TEXTURE:ws/t${i}@1`);
    const mKeys = Array.from({ length: 4 }, (_, i) => ({ key: `MATERIAL:ws/m${i}@1`, tk: tKeys[i % tKeys.length] }));
    const oRecs = new Map(), liveExt = [], staleHandles = [];
    let oFactory = 0, oDisposed = 0, oInvalidRel = 0, invalidEvents = 0;

    const oBytes = (list) => {
        let b = 0; const seenT = new Set();
        for (const r of list) { if (r.type === 'GEOMETRY') b += 36; else if (r.type === 'TEXTURE') { seenT.add(r.key); b += 256; } }
        for (const r of list) if (r.type === 'MATERIAL' && r.tk) {
            const tr = oRecs.get(r.tk), fromC = list.filter((x) => x.type === 'MATERIAL' && x.tk === r.tk).length;
            if (tr && tr.ext.size === 0 && tr.dep > 0 && fromC === tr.dep && !seenT.has(r.tk)) { seenT.add(r.tk); b += 256; }
        }
        return b;
    };
    const oDrain = (tNow, clearAll) => {
        for (let pass = 0; pass < 30; pass++) {
            const idle = [...oRecs.values()].filter((r) => r.state === 'IDLE').sort((a, b) => (a.zeroAt - b.zeroAt) || (a.key < b.key ? -1 : 1));
            const batch = clearAll ? idle.filter((r) => r.policy === 'CACHEABLE')
                : (idle.some((r) => r.policy === 'TRANSIENT') ? idle.filter((r) => r.policy === 'TRANSIENT')
                    : (() => { const ca = idle.filter((r) => r.policy === 'CACHEABLE'); return (ca.length > 4 || oBytes(ca) > 4096) ? [ca[0]] : []; })());
            if (!batch.length) break;
            for (const r of batch) {
                oRecs.delete(r.key); oDisposed += 1;
                if (r.tk) { const tr = oRecs.get(r.tk); tr.dep -= 1; if (tr.ext.size + tr.dep === 0) { tr.state = 'IDLE'; tr.zeroAt = tNow; } }
            }
        }
    };
    const EVENTS = 10500;
    for (let ev = 0; ev < EVENTS; ev++) {
        now += 1;
        const r = rng();
        if (r < 0.14) {
            invalidEvents += 1;
            const h = ev % 3 === 0 ? fHandle : (ev % 3 === 1 && staleHandles.length ? staleHandles[ev % staleHandles.length] : Object.freeze(Object.create(null)));
            assert.equal(reg.release(h).accepted, false, 'WS08_INVALID_NO_MUT');
            oInvalidRel += 1;
        } else if (r < 0.56 && liveExt.length < 40) {
            const pick = rng(), pol = ev % 3 === 0 ? 'CACHEABLE' : 'TRANSIENT';
            const recAcq = (k, type, tk, acq) => {
                if (!oRecs.has(k)) { oRecs.set(k, { key: k, type, ext: new Set([acq.handle]), dep: 0, policy: pol, state: 'LIVE', zeroAt: null, res: acq.resource, tk }); if (tk) oRecs.get(tk).dep += 1; oFactory += 1; }
                else { const o = oRecs.get(k); assert.equal(acq.resource, o.res, 'WS08_SHARE'); o.ext.add(acq.handle); o.state = 'LIVE'; o.zeroAt = null; }
                liveExt.push({ key: k, handle: acq.handle });
            };
            if (pick < 0.45) { const k = gKeys[Math.floor(rng() * gKeys.length)]; recAcq(k, 'GEOMETRY', null, reg.acquire(gOpts(k, { cachePolicy: pol }))); }
            else if (pick < 0.78) { const k = tKeys[Math.floor(rng() * tKeys.length)]; recAcq(k, 'TEXTURE', null, reg.acquire(tOpts(k, td, { cachePolicy: pol }))); }
            else {
                const mc = mKeys[Math.floor(rng() * mKeys.length)], tH = liveExt.find((x) => x.key === mc.tk);
                if (tH) recAcq(mc.key, 'MATERIAL', mc.tk, reg.acquire({ key: mc.key, type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: mc.tk } }, deps: { map: tH.handle }, cachePolicy: pol, factory: (m, d) => m.material('MeshBasicMaterial', { map: d.map }) }));
            }
        } else if (r < 0.88 && liveExt.length > 0) {
            const item = liveExt.splice(Math.floor(rng() * liveExt.length), 1)[0];
            assert.deepEqual(reg.release(item.handle), { accepted: true, reason: null }, 'WS08_REL_OK');
            if (staleHandles.length < 32) staleHandles.push(item.handle);
            const o = oRecs.get(item.key); o.ext.delete(item.handle);
            if (o.ext.size + o.dep === 0) { o.state = 'IDLE'; o.zeroAt = now; }
        } else if (r < 0.96) { reg.collect(); oDrain(now, false); }
        else { reg.clearCache(); oDrain(now, true); }

        const s = reg.snapshot();
        let oExt = 0, oDep = 0;
        for (const o of oRecs.values()) {
            const info = reg.getRecordInfo(o.key);
            assert.ok(info && info.ref_count >= 0 && info.ref_count === o.ext.size + o.dep, `WS08_ORACLE_REF ${o.key} ev=${ev}`);
            assert.equal(info.lifecycle_state, o.state, `WS08_STATE ${o.key} ev=${ev}`);
            assert.equal(o.res._disposed, 0, 'WS09_NO_LIVE_DISPOSE');
            oExt += o.ext.size; oDep += o.dep;
        }
        assert.deepEqual([s.geometryRecordCount + s.materialRecordCount + s.textureRecordCount, s.activeExternalHandleCount, s.activeDependencyHandleCount, s.factoryInvocationCount, s.successfulDisposalCount, s.invalidReleaseRejectionCount], [oRecs.size, oExt, oDep, oFactory, oDisposed, oInvalidRel], `WS08_COUNTS ev=${ev}`);
    }
    assert.ok(invalidEvents >= EVENTS * 0.1, 'WS08_MIN_10PCT_INVALID');
    for (const item of liveExt) reg.release(item.handle);
    reg.collect(); reg.clearCache(); reg.collect();
    const end = reg.snapshot();
    assert.deepEqual([end.geometryRecordCount, end.materialRecordCount, end.textureRecordCount, end.activeExternalHandleCount, end.activeDependencyHandleCount, end.cachedRecordCount, end.estimatedGeometryBytes, end.estimatedTextureBytes], [0, 0, 0, 0, 0, 0, 0, 0], 'WS10_ZERO_CLEANUP');
    assert.equal(reg.shutdown().accepted, true, 'WS10_SHUTDOWN');
    foreignReg.release(fHandle); foreignReg.collect(); foreignReg.shutdown();
}

// WS11 early resource-layer check: 100 acquire/release/collect cycles
function checkWS11(api) {
    let now = 0;
    const mk = makeMockThree(), reg = api.createAssetRegistry({ three: mk.three, clock: () => ++now }), td = texDesc({ width: 8, height: 8 });
    for (let i = 0; i < 100; i++) {
        const g = reg.acquire(gOpts('GEOMETRY:cyc/g@1')), t = reg.acquire(tOpts('TEXTURE:cyc/t@1', td));
        const m1 = reg.acquire({ key: 'MATERIAL:cyc/m1@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:cyc/t@1' } }, deps: { map: t.handle }, factory: (m, d) => m.material('MeshBasicMaterial', { map: d.map }) });
        const m2 = reg.acquire({ key: 'MATERIAL:cyc/m2@1', type: 'MATERIAL', descriptor: { kind: 'MeshStandardMaterial', textures: { map: 'TEXTURE:cyc/t@1' } }, deps: { map: t.handle }, factory: (m, d) => m.material('MeshStandardMaterial', { map: d.map }) });
        reg.release(g.handle); reg.release(t.handle); reg.release(m1.handle); reg.release(m2.handle); reg.collect();
        const s = reg.snapshot();
        assert.deepEqual([s.geometryRecordCount, s.materialRecordCount, s.textureRecordCount, s.activeExternalHandleCount, s.activeDependencyHandleCount, s.estimatedGeometryBytes, s.estimatedTextureBytes], [0, 0, 0, 0, 0, 0, 0], `WS11_100_CYCLES cycle=${i}`);
    }
    assert.equal(reg.snapshot().successfulDisposalCount, 400, 'WS11_100_CYCLES');
    assert.equal(reg.shutdown().accepted, true, 'WS11_100_CYCLES');
}

// NC01-NC21: each mutation must trigger its own named AssertionError
function checkNegativeControls() {
    const patch = (pairs) => {
        let s = block;
        for (const [pat, rep] of pairs) { assert.ok(s.includes(pat), `NC_PATCH_ANCHOR missing: ${pat}`); s = s.replace(pat, rep); }
        return loadApi(s).api;
    };
    const mutate = (pat, rep) => patch([[pat, rep]]);
    const cases = [
        ['NC01', 'C1_G01_SHARE_IDENTITY', () => checkCoreGates(mutate('const existing = records.get(key);', 'const existing = null;'))],
        ['NC02', 'C1_G02_DESC_CONFLICT', () => checkCoreGates(mutate('if (existing.canonicalDescriptor !== canon)', 'if (false)'))],
        ['NC03', 'C1_G01_REF_INC', () => checkCoreGates(mutate('existing.ref_count += 1; existing.external_ref_count += 1;', 'existing.external_ref_count += 1;'))],
        ['NC04', 'C1_G05_DUP_RELEASE', () => checkCoreGates(mutate("if (!entry) return rej(releasedHandles.has(handle) ? 'ALREADY_RELEASED' : 'UNKNOWN');", "if (!entry) { if (releasedHandles.has(handle)) return Object.freeze({ accepted: true, reason: null }); return rej('UNKNOWN'); }"))],
        ['NC05', 'C1_G05_FOREIGN_HANDLE', () => checkCoreGates(mutate("if (issuer !== registryToken) return rej('FOREIGN');", "if (false) return rej('FOREIGN');"))],
        ['NC06', 'C1_G05_STALE_HANDLE', () => checkCoreGates(patch([
            ['const h = Object.freeze(Object.create(null));', 'const h = (mintHandle._f && mintHandle._f.get(key)) || Object.freeze(Object.create(null)); if (mintHandle._f) mintHandle._f.delete(key);'],
            ['activeHandles.delete(handle); releasedHandles.add(handle);', 'activeHandles.delete(handle); releasedHandles.add(handle); (mintHandle._f || (mintHandle._f = new Map())).set(entry.key, handle);'],
        ]))],
        ['NC07', 'WS09_NO_LIVE_DISPOSE', () => checkCoreGates(patch([
            ["if (rec.ref_count === 0) { rec.lifecycle_state = 'IDLE'; rec.zero_ref_since = now; }", "if (rec.ref_count <= 1) { rec.lifecycle_state = 'IDLE'; rec.zero_ref_since = now ?? 0; }"],
            ["if (rec.ref_count !== 0 || rec.external_ref_count !== 0 || rec.dep_ref_count !== 0 || !ownedResources.has(rec.resource_instance) || rec.lifecycle_state !== 'IDLE') return false;", "if (rec.ref_count > 1 || !ownedResources.has(rec.resource_instance) || rec.lifecycle_state !== 'IDLE') return false;"],
        ]))],
        ['NC08', 'C1_C2_BORROWED_REJECT', () => checkCoreGates(mutate("if (callPrimary.length !== 1 || result !== callPrimary[0].obj || callPrimary[0].type !== type) failOwn('Must mint and return one matching resource');", 'if (false) failOwn("");'))],
        ['NC09', 'C1_G07_DEP_ACQUIRE', () => checkCoreGates(mutate('const acquiredDeps = depInfo.depKeys.map((tk) => {', 'const acquiredDeps = [].map((tk) => {'))],
        ['NC10', 'C1_G07_DEP_ORDER', () => checkCoreGates(mutate(
            "try { protoDispose(rec.resource_instance); } catch (err) {\n                        rec.lifecycle_state = 'DISPOSE_FAILED'; rec.dispose_error = String(err && err.message ? err.message : err);\n                        counters.disposalFailureCount += 1; return false;\n                    } finally { inMutator = false; }\n                    records.delete(rec.resource_key); counters.successfulDisposalCount += 1;\n                    for (const d of rec.dependency_handles) {\n                        activeHandles.delete(d.handle); releasedHandles.add(d.handle);\n                        const tr = records.get(d.key);\n                        if (tr) { tr.ref_count -= 1; tr.dep_ref_count -= 1; if (tr.ref_count === 0) { tr.lifecycle_state = 'IDLE'; tr.zero_ref_since = now; } }\n                    }",
            "for (const d of rec.dependency_handles) { activeHandles.delete(d.handle); const tr = records.get(d.key); if (tr) { tr.ref_count -= 1; tr.dep_ref_count -= 1; } }\n                    try { protoDispose(rec.resource_instance); } finally { inMutator = false; }\n                    records.delete(rec.resource_key); counters.successfulDisposalCount += 1;"
        ))],
        ['NC11', 'C1_G07_DEP_ROLLBACK', () => checkCoreGates(mutate('for (const d of acquiredDeps) { activeHandles.delete(d.handle);', 'for (const d of []) { activeHandles.delete(d.handle);'))],
        ['NC12', 'C1_G08_CACHE_NOT_DISPOSED', () => checkCoreGates(mutate('estimatedCacheBytes: stats.bytes, ...counters,', 'estimatedCacheBytes: stats.bytes, ...counters, successfulDisposalCount: counters.successfulDisposalCount + kept.length,'))],
        ['NC13', 'C1_G08_NO_LIVE_EVICT', () => checkCoreGates(patch([
            ["if (r.lifecycle_state === 'IDLE') (r.cache_policy === 'CACHEABLE' ? idleCache : idleTrans).push(r);", "if (r.lifecycle_state === 'IDLE' || r.cache_policy === 'CACHEABLE') (r.cache_policy === 'CACHEABLE' ? idleCache : idleTrans).push(r);"],
            ["if (rec.ref_count !== 0 || rec.external_ref_count !== 0 || rec.dep_ref_count !== 0 || !ownedResources.has(rec.resource_instance) || rec.lifecycle_state !== 'IDLE') return false;", 'if (!ownedResources.has(rec.resource_instance)) return false;'],
        ]))],
        ['NC14', 'C1_G09_REACQUIRE_CANCEL', () => checkCoreGates(mutate("if (existing.lifecycle_state === 'IDLE') { existing.lifecycle_state = 'LIVE'; existing.zero_ref_since = null; }", 'if (false) {}'))],
        ['NC15', 'C1_G12_SHARED_BUF_DEDUP', () => checkCoreGates(mutate("if (r.resource_type === 'GEOMETRY') for (const b of r.backingBuffers) geomBufs.add(b);", "if (r.resource_type === 'GEOMETRY') geomBufs.add({ byteLength: r.estimated_bytes });"))],
        ['NC16', 'C1_G11_TEX_MIPS', () => checkCoreGates(mutate('const hasMips = desc.generateMipmaps === true && mips.includes(desc.minFilter);', 'const hasMips = false;'))],
        ['NC17', 'C1_G14_DISPOSE_FAIL', () => checkCoreGates(mutate("rec.lifecycle_state = 'DISPOSE_FAILED'; rec.dispose_error = String(err && err.message ? err.message : err);\n                        counters.disposalFailureCount += 1; return false;", 'records.delete(rec.resource_key); counters.successfulDisposalCount += 1; return true;'))],
        ['NC18', 'WS11_100_CYCLES', () => checkWS11(mutate('for (const rec of batch) {', 'for (const rec of batch.slice(0, -1)) {'))],
        ['NC19', 'C1_C2_CONSUMER_DISPOSE', () => checkCoreGates(mutate("value: function registryOwnedDisposeBlocked() { counters.externalDisposeRejected += 1; throw fail('EXTERNAL_DISPOSE_REJECTED', 'Direct dispose forbidden'); },", 'value: function () { protoDispose(this); },'))],
        ['NC20', 'C1_C2_SHARED_ATTR', () => checkCoreGates(mutate("if (gi.parts.some((p) => !callGeomParts.has(p) || CLAIMED_GEOM_PARTS.has(p))) failOwn('Unminted or shared geometry attribute');", 'if (false) failOwn("");'))],
        ['NC21', 'C1_G16_B_IDENTITY', () => checkCoexist(block.replace('window.__VH.we03c1 = WE03C1_API;', 'window.__VH.we03 = Object.freeze({ ...window.__VH.we03 }); window.__VH.we03c1 = WE03C1_API;'))],
    ];
    for (const [id, tag, fn] of cases) {
        let caught = null;
        try { fn(); } catch (err) { caught = err; }
        assert.ok(caught instanceof assert.AssertionError, `${id} must fail via AssertionError, got: ${caught}`);
        assert.ok(String(caught.message).includes(tag), `${id} expected assertion tag ${tag}, got: ${caught.message}`);
        console.log(`${id} RED (caught ${tag})`);
    }
}

checkStaticIsolation();
const { api } = loadApi();
checkCoreGates(api);
checkWS08(api);
checkWS11(api);
checkNegativeControls();
console.log('RESULT: PASS (WE-03C1 WS08-WS11, C1-G01..G17, NC01-NC21 all RED)');
