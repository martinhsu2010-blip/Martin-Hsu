// WE-03D (T-018D) collision lifecycle checks: D-G01..G42, WS12/WS13 at Node level, NC01..NC30 (spec v1.1, G0 C-D1..C-D18, D-098).
// Real cannon-es 0.20 (libs/) isolated worlds with SAPBroadphase and instrumented step/addBody/removeBody; the accepted B/C1/C2a/C2b/C3/C4
// sections and the D section run together. Probes: box 2 x 1.5 x 4.5 m, 1,500 kg, group 64 / mask 64, 1/60 s, up to 3 substeps.
// Camera or replay poses are never used as collision evidence. Node timings are not device FPS.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, THREE, CANNON } from './traffic_harness.mjs';

const BASE = '8a4c93cfa5975b9940f99d866a1fa8666488c30f';
const sec = (src, name) => { const b = src.indexOf(`        // === ${name} BEGIN ===`), e = src.indexOf(`        // === ${name} END ===`, b); assert.ok(b >= 0 && e > b, `${name} present`); return src.slice(b, e + `        // === ${name} END ===`.length); };
const ACC = ['WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER'].map((n) => sec(html, n));
const dBlock = sec(html, 'WE03D-COLLISION-LIFECYCLE');
const PRESETS = ['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH'], UNSUPPORTED = ['TABLET_LOW', 'TABLET_HIGH', 'IGPU_LOW', 'IGPU_MED', 'IGPU_HIGH', 'DESKTOP_MED', 'DESKTOP_ULTRA'];
const HE = { R01: [15, 7.2, 14], R02: [22, 9.2, 19], R05: [9.3, 4.7, 9], R08: [10.5, 8.5, 10] }; // independent copy: (w/2, (h + roofM + 2)/2, d/2)
const POP = { 40: 40, 57: 57, 60: 60, 120: 120 };
const th0 = () => 0, thS = (x, z) => 0.25 + (x + z) * 1e-4;
const WS12 = { mid: 0, worlds: 0 }, WS13 = { dup: 0, checks: 0 };
const mut = (src, a, b) => { assert.equal(src.split(a).length, 2, `mutation anchor once: ${a.slice(0, 70)}`); return src.replace(a, b); };

// ---------- harness ----------
function mkWorld(gravity = 0) {
    const w = new CANNON.World(); w.gravity.set(0, gravity, 0); w.broadphase = new CANNON.SAPBroadphase(w); w.allowSleep = true;
    // mutations while step runs are counted (WS12) and blocked so a faulty variant cannot corrupt the engine before the assertion
    const M = w.__m = { inStep: false, mid: 0, adds: [], removes: [], frameAdds: 0, frameRemoves: 0 }, st = w.step.bind(w), ad = w.addBody.bind(w), rm = w.removeBody.bind(w);
    w.step = (...a) => { M.inStep = true; try { return st(...a); } finally { M.inStep = false; } };
    w.addBody = (b) => { if (M.inStep) { M.mid += 1; WS12.mid += 1; return undefined; } M.adds.push(b); if (b.collisionFilterGroup === 65) M.frameAdds += 1; return ad(b); };
    w.removeBody = (b) => { if (M.inStep) { M.mid += 1; WS12.mid += 1; return undefined; } M.removes.push(b); if (b.collisionFilterGroup === 65) M.frameRemoves += 1; return rm(b); };
    WS12.worlds += 1;
    return w;
}
function trackedCannon() { // records every Body D constructs, in order (stale-insertion detector)
    const created = [];
    class TBody extends CANNON.Body { constructor(o) { super(o); created.push(this); } }
    return { C: { ...CANNON, Body: TBody }, created };
}
function loadStack(d = dBlock, search = '', o = {}) {
    let rafCalls = 0, nextRaf = 1, perfT = 1000, lsWrites = 0;
    const rafMap = new Map(), world = o.world || mkWorld(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 1800);
    const tc = trackedCannon(), win = { __VH: { THREE, CANNON: tc.C, physicsWorld: world, scene, camera, renderer: { render() { return 'OK'; } }, __th: o.th || th0, STATE: { quality: o.quality || 'MED' }, getActivePosition: () => ({ x: 0, y: 0, z: 0 }) } };
    const raf = (fn) => { rafCalls += 1; const id = nextRaf++; rafMap.set(id, fn); return id; };
    const ls = { setItem() { lsWrites += 1; }, getItem() { return null; }, removeItem() { lsWrites += 1; } };
    const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance',
        `'use strict';\n${ACC.join('\n')}\n${d}\nreturn { bApi: WE03B_API, c2Api: WE03C2_API, c3Api: WE03C3_API, c4Api: WE03C4_API, dApi: WE03D_API };`)(
        win, { search }, raf, (id) => rafMap.delete(id), ls, o.profile || 'PHONE', { now: () => perfT });
    const pump = (n, stepWorld = true) => { for (let i = 0; i < n; i++) { perfT += 16; if (stepWorld) world.step(1 / 60, 1 / 60, 3); const f = [...rafMap.values()]; rafMap.clear(); for (const fn of f) fn(perfT); } };
    return { ...api, win, world, camera, created: tc.created, pump, rafMap, getRafCalls: () => rafCalls, getLsWrites: () => lsWrites };
}
const fake = (c2Api, objs) => ({ ...c2Api, getCanonicalObjects: () => Object.freeze(objs.map((o) => Object.freeze({ ...o, b: Object.freeze(o.b) }))) });
const obj = (id, x, z, proto = 'R05') => ({ id, proto, b: [x, z, x + 2 * HE[proto][0], z + 2 * HE[proto][2]] }); // footprint = box footprint
function mk(st, o = {}) {
    const world = o.world || mkWorld(), tc = trackedCannon(), E = { world, preset: o.preset || 'PHONE_MED', created: tc.created, latest: new Map(), stale: 0, preps: [], frameNo: 0, maxAdds: 0, maxRemoves: 0 };
    E.ctl = st.dApi.createController({
        CANNON: tc.C, world, terrainHeight: o.th || th0, we03: st.bApi, we03c2: o.objs ? fake(st.c2Api, o.objs) : st.c2Api, getPreset: () => E.preset, cpuClock: () => performance.now(), tReady: o.tReady,
        prepFault: o.fault, prepDelay: (id, a, sid) => { E.latest.set(id, tc.created[tc.created.length - 1]); E.preps.push({ frame: E.frameNo, id, a, sid }); return o.delay ? o.delay(id, a, sid) : 0; },
    });
    const ad = world.addBody; // stale-insertion detector: a D body entering the world must be the latest preparation for its object
    world.addBody = (b) => { if (b.collisionFilterGroup === 65 && tc.created.includes(b)) { const id = [...E.latest].find(([, x]) => x === b); if (!id) E.stale += 1; } return ad(b); };
    E.frame = (n = 1, { step = true, dt = 1 / 60 } = {}) => {
        for (let i = 0; i < n; i++) {
            if (step) world.step(1 / 60, dt, 3);
            if (E.before) E.before();
            world.__m.frameAdds = 0; world.__m.frameRemoves = 0; E.ctl.tick(); E.frameNo += 1;
            E.maxAdds = Math.max(E.maxAdds, world.__m.frameAdds); E.maxRemoves = Math.max(E.maxRemoves, world.__m.frameRemoves);
            ws13(E); if (E.after) E.after();
        }
    };
    E.snap = () => E.ctl.snapshot();
    E.dBodies = () => world.bodies.filter((b) => E.created.includes(b));
    E.bodyOf = (id) => { const i = E.ctl.inspect(); const p = i && i.byId.find(([k]) => k === id); return p ? p[1] : null; };
    E.rec = (id) => E.ctl.inspect().records.find((r) => r.id === id);
    return E;
}
function ws13(E) { // independent WS13 duplicate check: at most one D body per object position, every D body in the world owned
    const seen = new Map(), ins = E.ctl.inspect();
    for (const b of E.dBodies()) { const k = `${b.position.x}|${b.position.z}`; seen.set(k, (seen.get(k) || 0) + 1); if (ins && !ins.owned.includes(b)) WS13.dup += 1; }
    for (const n of seen.values()) if (n > 1) WS13.dup += 1;
    WS13.checks += 1;
}
function probe(w, x, y, z, vx = 0, vz = 0) {
    const b = new CANNON.Body({ mass: 1500, collisionFilterGroup: 64, collisionFilterMask: 64, linearDamping: 0, angularDamping: 0, allowSleep: false, fixedRotation: true });
    b.addShape(new CANNON.Box(new CANNON.Vec3(1, 0.75, 2.25))); b.position.set(x, y, z); b.velocity.set(vx, 0, vz); b.updateMassProperties(); w.addBody(b);
    return b;
}
const contact = (w, a, b) => { const c = new CANNON.ContactEquation(a, b); w.contacts.push(c); return c; };
const st0 = loadStack();
const D = st0.dApi, P = D.getConstants().PARAMS;

// ---------- static checks (G01 static, G40, G42) ----------
function staticCheck(d = dBlock) {
    const body = d.replace(/^\s*\/\/.*$/gm, '');
    const banned = /\b(setInterval|setTimeout|fetch|localStorage|sessionStorage|indexedDB|XMLHttpRequest|caches|serviceWorker|Math\.random|Date\.now|dispatchEvent|scene|THREE|camera|we03c3|we03c4|TREE_COLLIDERS|refreshTreeColliders|updateTrafficPhysics|teleportTo|SAVE|PLAYER|WORLD)\b/.exec(body);
    assert.equal(banned, null, `D_G01_STATIC banned token ${banned && banned[0]}`);
    assert.ok(!/\.step\s*[(=]|\.gravity|\.broadphase\s*=|defaultContactMaterial|collisionFilter(Group|Mask)\s*=|\.solver|import\s*\(/.test(body), 'D_G40_STATIC no step call/patch, gravity, broadphase swap, solver or filter writes');
    assert.equal((body.match(/requestAnimationFrame/g) || []).length, 1, 'D_G01_STATIC one rAF reference (session callback)');
    // F1: exactly one listener, the read-only postStep observer, registered in start and removed at teardown
    assert.deepEqual(body.match(/\w+\.(add|remove)EventListener\([^)]*\)/g), ["world.addEventListener('postStep', ss.onPost)", "world.removeEventListener('postStep', s.onPost)"], 'D_G01_STATIC only the postStep observer listener');
    const obs = body.slice(body.indexOf('ss.onPost = () => {'), body.indexOf("world.addEventListener('postStep', ss.onPost)"));
    const swept = body.slice(body.indexOf('function sweptAt(d) {'), body.indexOf('function clearSteps('));
    for (const [txt, nm] of [[obs, 'observer'], [swept, 'sweptAt']]) assert.ok(txt.length > 0 && !/addBody|removeBody|tick\(|broadphase|updateAABB|wakeUp|sleep\(|\.(position|velocity|quaternion|state|gen|body|reason|protStep)\s*=[^=]|\.(position|velocity)\.(set|copy)\(/.test(txt), `D_G01_STATIC ${nm} is read-only (no world/body/lifecycle mutation)`);
    assert.ok(!/\bslod\b|\.lod\b|getTexturesForProbe|visual_state/.test(body), 'D_G08_STATIC descriptors never read a visual LOD or state');
}
staticCheck();

function outsideCheck(h = html) { // D-G41: nothing outside the D section changes; D directly after C4 END; A2..C4 frozen
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
    const strip = (t, name) => { const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm'); assert.ok((t.match(re) || []).length <= 1, 'D_G41 ' + name + ' at most once'); return t.replace(re, ''); };
    assert.equal(strip(strip(strip(strip(strip(strip(strip(h, 'T032-WORLD2-INSTALL'), 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2'), 'WE03E2-DESTINATION-READINESS') /* T-022 (D-274) */, 'WE03E1-PREDICTIVE-SCHEDULER'), 'WE03D-COLLISION-LIFECYCLE'), 'WE03C3-VISUAL-LIFECYCLE'), strip(before, 'WE03C3-VISUAL-LIFECYCLE'), 'D_G41_OUTSIDE only the D section may differ from BASE'); // later: E1 section and bounded C3 edits (Claude, D-102)
    const c4End = '        // === WE03C4-LOD-CONTROLLER END ===\n';
    assert.equal(h.indexOf('        // === WE03D-COLLISION-LIFECYCLE BEGIN ==='), h.indexOf(c4End) + c4End.length, 'D_G41_OUTSIDE D directly after C4 END');
}
outsideCheck();
execFileSync('node', ['tools/test/we03_frozen_sections_check.mjs'], { cwd: root, stdio: 'pipe' }); // A2..C4 pinned (C-D16)
{
    const IMPL = '32fee428b5e6eb3a88157648b00ff6e316873724'; // T-018D merge commit (#199); later PRs (release, docs, E1+) may change other files (D-099)
    const changed = execFileSync('git', ['diff', '--name-only', BASE, IMPL], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
    assert.ok(changed.every((f) => ['index.html', 'tools/test/we03_d_collision_lifecycle_check.mjs', 'tools/test/we03_d_browser_check.py'].includes(f)), `D_G41_FILE_ALLOWLIST ${changed}`);
    assert.equal(execFileSync('git', ['diff', '--name-only', BASE, IMPL, '--', 'sw.js'], { cwd: root, encoding: 'utf8' }).trim(), '', 'D_G42 sw.js/CACHE unchanged');
}

// ---------- G01 normal mode, G02 activation, G03 presets ----------
function checkNormal(d = dBlock) {
    const st = loadStack(d, ''), n0 = st.world.bodies.length;
    st.pump(20);
    assert.equal(st.world.bodies.length, n0, 'D_G01_NORMAL no body'); assert.equal(st.created.length, 0, 'D_G01_NORMAL no Body constructed');
    assert.equal(st.getRafCalls(), 0, 'D_G01_NORMAL no rAF'); assert.equal(st.getLsWrites(), 0, 'D_G42 no storage');
    const s = st.win.__VH.we03d.snapshot();
    assert.ok(Object.isFrozen(st.win.__VH.we03d) && s.state === 'OFF' && s.mode === 'NORMAL' && s.ownedBodyCount === 0 && !s.rafActive, 'D_G01_NORMAL frozen export, OFF');
}
checkNormal();
function checkParse(d = dBlock) {
    const st = loadStack(d, ''), p = (q) => st.dApi.parseCollisionQuery(q, st.c3Api.parseStreamQuery);
    const T = [['', 'NORMAL', null, null], ['?we03stream=40', 'NORMAL', null, null], ['?we03stream=40&we03collision=1', 'COLLISION', 40, null], ['?we03stream=57&we03slod=auto&we03collision=1', 'COLLISION', 57, null],
        ['?we03collision=1&we03stream=60&we03slod=0', 'COLLISION', 60, null], ['?we03stream=120&we03slod=2&we03sreplay=S6_high_speed_pass&we03collision=1', 'COLLISION', 120, null],
        ['?we03collision=1', 'INVALID', null, 'COLLISION_WITHOUT_WE03STREAM'], ['?we03stream=40&we03collision=1&we03collision=1', 'INVALID', null, 'DUPLICATE_WE03COLLISION'],
        ['?we03stream=40&we03collision=0', 'INVALID', null, 'INVALID_WE03COLLISION'], ['?we03stream=40&we03collision=true', 'INVALID', null, 'INVALID_WE03COLLISION'], ['?we03stream=40&we03collision=', 'INVALID', null, 'INVALID_WE03COLLISION'],
        ['?we03stream=40&we03test=40&we03collision=1', 'INVALID', null, 'COLLISION_WITH_CONTROL_A'], ['?we03test=40&we03collision=1', 'INVALID', null, 'COLLISION_WITH_CONTROL_A'],
        ['?we03stream=41&we03collision=1', 'INVALID', null, 'INVALID_WE03STREAM'], ['?we03stream=40&we03stream=57&we03collision=1', 'INVALID', null, 'DUPLICATE_STREAM_FLAG'],
        ['?we03stream=40&we03slod=7&we03collision=1', 'INVALID', null, 'INVALID_WE03SLOD'], ['?we03stream=40&we03lod=1&we03collision=1', 'INVALID', null, 'STREAM_WITH_CONTROL_A']];
    for (const [q, mode, count, error] of T) { const r = p(q); assert.deepEqual([r.mode, r.count, r.error], [mode, count, error], `D_G02_PARSE ${q}`); }
    assert.equal(st.dApi.parseCollisionQuery('?we03stream=40&we03collision=1', null).mode, 'INVALID', 'D_G02_PARSE without the C3 parser fails closed');
    for (const [q, err] of [['?we03collision=1', 'COLLISION_WITHOUT_WE03STREAM'], ['?we03stream=40&we03collision=2', 'INVALID_WE03COLLISION'], ['?we03stream=40&we03test=40&we03collision=1', 'COLLISION_WITH_CONTROL_A']]) {
        const b = loadStack(d, q), n0 = b.world.bodies.length; b.pump(10);
        const s = b.win.__VH.we03d.snapshot();
        assert.ok(s.state === 'FAILED' && s.lastError === err && b.created.length === 0 && b.world.bodies.length === n0, `D_G02_BOOT fails closed before allocation ${q}`);
    }
    const plain = loadStack(d, '?we03stream=40&we03collision=2'), ref = loadStack(d, '?we03stream=40');
    assert.equal(plain.getRafCalls(), ref.getRafCalls(), 'D_G02_BOOT invalid D flag adds no rAF (C3 unchanged)');
    const ok = loadStack(d, '?we03stream=40&we03collision=1'), s = ok.win.__VH.we03d.snapshot();
    assert.ok(s.state === 'RUNNING' && s.fixtureCount === 40 && s.registeredObjectCount === 40 && s.rafActive && s.preset === 'PHONE_MED', 'D_G02_BOOT valid flag starts one session');
}
checkParse();
function checkPresets(d = dBlock) {
    const st = loadStack(d, '');
    for (const p of PRESETS) { const E = mk(st, { preset: p }); assert.equal(E.ctl.start({ count: 40 }).accepted, true, `D_G03 ${p}`); assert.equal(E.ctl.teardown('T').state, 'OFF', `D_G03 ${p} teardown`); }
    for (const p of UNSUPPORTED) { const E = mk(st, { preset: p }), r = E.ctl.start({ count: 40 }); assert.ok(!r.accepted && r.reason === 'UNSUPPORTED_PRESET' && E.created.length === 0, `D_G03 ${p} fails closed`); }
    for (const c of [0, 41, '40', null]) assert.equal(mk(st).ctl.start({ count: c }).reason, 'INVALID_WE03STREAM', `D_G02 count ${c}`);
    const E = mk(st); E.ctl.start({ count: 40 }); assert.equal(E.ctl.start({ count: 40 }).reason, 'ALREADY_ACTIVE', 'D_G02 no duplicate session');
}
checkPresets();

// ---------- G05/G06/G07/G08 populations and descriptors ----------
function checkDescriptors(d = dBlock) {
    for (const n of [40, 57, 60, 120]) {
        const st = loadStack(d, `?we03stream=${n}&we03slod=auto&we03collision=1`, { th: thS }), objs = st.c2Api.getCanonicalObjects(n), ins = st.win.__VH.we03d.inspect();
        assert.equal(objs.length, POP[n], 'D_G05 population'); assert.equal(ins.records.length, n, 'D_G05 one sidecar record per object');
        assert.equal(new Set(ins.records.map((r) => r.id)).size, n, 'D_G05 unique object_id');
        objs.forEach((o, k) => {
            const r = ins.records.find((x) => x.id === o.id), d0 = r.desc, he = HE[o.proto], cx = (o.b[0] + o.b[2]) / 2, cz = (o.b[1] + o.b[3]) / 2;
            assert.ok([...d0.he, ...d0.pos, d0.rotY].every(Number.isFinite) && d0.he.every((h) => h > 0), 'D_G06 finite positive');
            assert.deepEqual([...d0.he], he, `D_G06 half-extents ${o.id}`);
            assert.ok(Math.abs(d0.pos[0] - cx) < 1e-9 && Math.abs(d0.pos[2] - cz) < 1e-9 && Math.abs(d0.pos[1] - d0.he[1] - (thS(cx, cz) - 2)) < 1e-9, `D_G06 centre, bottom 2 m below terrain ${o.id}`);
            assert.equal(d0.rotY, (k & 1) ? Math.PI : 0, `D_G06 rotation as visual fixture ${o.id}`);
            assert.equal(st.win.__VH.we03.getChunkRegistryConstants().COLLISION_STATES[0], 'UNLOADED');
        });
        const descs = JSON.stringify(ins.records.map((r) => r.desc));
        for (const q of ['0', '1', '2']) { // D-G08: identical collision geometry whatever the visual LOD mode
            const o2 = loadStack(d, `?we03stream=${n}&we03slod=${q}&we03collision=1`, { th: thS });
            assert.equal(JSON.stringify(o2.win.__VH.we03d.inspect().records.map((r) => r.desc)), descs, `D_G08 LOD-invariant geometry slod=${q}`);
        }
        for (const id of ins.chunkReg.snapshot().objectIds) assert.equal(ins.chunkReg.getObject(id).collision_state, 'UNLOADED', 'D_G05 B collision_state unused (sidecar is the authority)');
    }
}
checkDescriptors();
function checkOneBody(d = dBlock) { // G07 + G04: one body / one shape per object; object covering two chunks probed from both sides
    const st = loadStack(d, ''), objs = st.c2Api.getCanonicalObjects(120), E = mk(st, { preset: 'TABLET_MED' }), two = objs.find((o) => o.coverage_chunks_128.length > 1);
    assert.ok(two, 'D_G04 fixture has a multi-chunk object');
    E.ctl.start({ count: 120 });
    const cx = (two.b[0] + two.b[2]) / 2, cz = (two.b[1] + two.b[3]) / 2;
    probe(E.world, cx - 60, 1, cz); probe(E.world, cx + 60, 1, cz); probe(E.world, cx, 1, cz + 60);
    E.frame(30);
    const s = E.snap(), ins = E.ctl.inspect();
    assert.ok(s.byState.ACTIVE >= 1 && E.bodyOf(two.id), 'D_G04 multi-chunk object resident');
    assert.equal(E.dBodies().length, s.ownedBodyCount, 'D_G07 world D bodies = owned'); assert.equal(s.ownedBodyCount, s.byState.ACTIVE + s.byState.REMOVE_PENDING, 'D_G07 one body per resident object');
    assert.equal(new Set(ins.byId.map(([id]) => id)).size, ins.byId.length, 'D_G04 dedup by object_id');
    for (const b of E.dBodies()) assert.ok(b.shapes.length === 1 && b.shapes.length <= 4 && b.type === CANNON.Body.STATIC && b.mass === 0, 'D_G07 one static box, shape ceiling 4');
    for (const b of E.dBodies()) assert.ok(b.collisionFilterGroup === 65 && b.collisionFilterMask === -1, 'C-D6 filters 1|64 / -1');
    assert.equal(s.duplicateBodyCount, 0, 'D_G17 duplicate bodies 0');
}
checkOneBody();

// ---------- G09/G10/G11/G12 radii, union, invalid observations ----------
function checkRadii(d = dBlock) {
    const st = loadStack(d, ''), r = st.dApi.radii;
    for (const [v, e] of [[0, 140], [76, 140], [76.5, 140.5], [100, 164], [167.36, 231.36], [400, 464]]) { assert.ok(Math.abs(r(v).enter - e) < 1e-9 && Math.abs(r(v).leave - e - 40) < 1e-9, `D_G10 radius v=${v}`); }
    assert.equal(r(1000).enter, 1064, 'D_G10 no upper clamp');
    // G09: footprint distance boundaries at rest (R_enter 140, R_leave 180)
    const E = mk(st, { objs: [obj('A', 140, -5), obj('B', 140.01, 100), obj('C', 179.99, 300)] }); E.ctl.start({ count: 40 });
    const p = probe(E.world, 0, 1, 0); E.frame(3);
    assert.equal(E.rec('A').state, 'ACTIVE', 'D_G09 required at exactly R_enter'); assert.equal(E.rec('B').required, false, 'D_G09 not required beyond R_enter');
    p.position.set(-40, 1, 0); E.frame(1); assert.equal(E.rec('A').state, 'ACTIVE', 'D_G09 retained at exactly R_leave (180)');
    p.position.set(-40.02, 1, 0); E.frame(4); assert.equal(E.rec('A').state, 'UNLOADED', 'D_G09 removed beyond R_leave');
    // speed widens the radius (3-D speed incl. vertical)
    p.position.set(30, 1, 295); p.velocity.set(0, 0, 0); E.frame(2); assert.equal(E.rec('C').required, false, 'D_G10 at rest C beyond 140');
    p.velocity.set(0, 100, 0); E.frame(1, { step: false }); assert.equal(E.rec('C').required, true, 'D_G10 3-D speed 100 m/s -> R_enter 164');
    // G11 union of two relevant bodies
    const E2 = mk(st, { objs: [obj('L', -500, 0), obj('R', 500, 0)] }); E2.ctl.start({ count: 40 });
    probe(E2.world, -550, 1, 5); probe(E2.world, 550, 1, 5); E2.frame(3);
    assert.ok(E2.rec('L').state === 'ACTIVE' && E2.rec('R').state === 'ACTIVE', 'D_G11 union over relevant bodies');
    // NC30 counterpart: a sleeping dynamic body is relevant
    const E3 = mk(st, { objs: [obj('S', 50, 0)] }); E3.ctl.start({ count: 40 });
    const sl = probe(E3.world, 0, 1, 5); sl.allowSleep = true; sl.sleep(); E3.frame(3);
    assert.ok(sl.sleepState === CANNON.Body.SLEEPING && E3.rec('S').state === 'ACTIVE', 'D_G11 sleeping vehicle counts as relevant (NC30)');
    // G12 invalid observation: keep previous required set, count, protect
    const E4 = mk(st, { objs: [obj('N', 50, 0)] }); E4.ctl.start({ count: 40 });
    const pn = probe(E4.world, 0, 1, 5); E4.frame(3); const bad = probe(E4.world, 5000, 1, 0);
    bad.position.x = NaN; pn.position.set(9000, 1, 0); E4.frame(5);
    const s4 = E4.snap();
    assert.ok(E4.rec('N').state === 'ACTIVE' && s4.stats.invalidObservations === 5 && s4.protection.MISSING_DATA === 1, 'D_G12 invalid observation keeps set, counted, protected');
}
checkRadii();

// ---------- G13/G33/G34/G35/G36 readiness and physical blocking (real 120 fixture) ----------
function traverse(st, { v, dt = 1 / 60, tReady, delay, count = 120 } = {}) {
    const E = mk(st, { preset: 'TABLET_MED', tReady, delay }), objs = st.c2Api.getCanonicalObjects(count), t = objs.find((o) => o.id === 'SYN_B1_R08_004');
    E.ctl.start({ count });
    const box = E.ctl.inspect().records.find((r) => r.id === t.id).desc, z = box.pos[2], face = box.pos[0] - box.he[0];
    const start = st.dApi.radii(v).leave + 100, pr = probe(E.world, face - start, 1, z); // starts beyond R_leave: the box streams in during approach
    let k = 0; while ((E.snap().missingRequiredCount || !E.snap().stats.frames) && k++ < 400) E.frame(1); // D-G33 initial preparation first
    const initial = E.snap();
    pr.velocity.set(v, 0, 0);
    let maxX = -Infinity, touched = false, minVx = v;
    const hit = () => E.world.contacts.some((c) => (c.bi === pr || c.bj === pr) && E.created.includes(c.bi === pr ? c.bj : c.bi));
    for (let i = 0; i < Math.ceil((start / v + 3) / dt); i++) { E.frame(1, { dt }); maxX = Math.max(maxX, pr.position.x); if (hit()) touched = true; minVx = Math.min(minVx, pr.velocity.x); if (pr.position.x > face + 60) break; }
    return { E, initial, s: E.snap(), maxX, face, touched, minVx, blocked: maxX < face && pr.position.x < face };
}
function checkReadiness(d = dBlock) {
    const st = loadStack(d, '');
    for (const [v, dt] of [[20, 1 / 60], [82, 1 / 60], [167.36, 1 / 60], [167.36, 0.05]]) {
        const r = traverse(st, { v, dt }), s = r.s;
        assert.ok(r.initial.missingRequiredCount === 0 && r.initial.stats.frames > 0, 'D_G33 initial readiness before traversal');
        assert.ok(r.blocked && r.touched && r.minVx < v * 0.5, `D_G35 probe at ${v} m/s blocked by a streamed box with contacts (maxX ${r.maxX.toFixed(2)} face ${r.face})`);
        assert.equal(s.stats.readinessMisses, 0, `D_G34 WS13 readiness misses 0 at ${v} m/s`);
        assert.ok(s.latency.samples > 0 && s.latency.maxS <= P.T_READY_S && s.calibration === 'CALIBRATED', `D_G34 latency <= T_ready in simulated time (${s.latency.maxS})`);
        assert.ok(s.readiness === 'READY' || s.readiness === 'NOT_READY', 'D_G34 readiness reported');
        if (d === dBlock) report.traverse.push({ v, dt: +dt.toFixed(4), maxLatencyS: +s.latency.maxS.toFixed(4), samples: s.latency.samples, initialMaxS: +s.latency.initialMaxS.toFixed(4), maxOwned: s.stats.maxOwnedBodies, maxFrameMsNode: +s.stats.maxFrameMs.toFixed(3), observerSweeps: s.stats.observerSweeps, observerMeanMs: +(s.stats.observerMs / Math.max(1, s.stats.observerSweeps)).toFixed(4), observerMaxMs: +s.stats.observerMaxMs.toFixed(3), stopX: +(r.maxX - r.face).toFixed(2) });
    }
    // tunnelling with an already resident box, reported separately (C-D14)
    { const E = mk(st, { objs: [obj('T', 0, -9)] }); E.ctl.start({ count: 40 }); const pr = probe(E.world, -40, 1, 0); E.frame(3); pr.velocity.set(167.36, 0, 0); let mx = -Infinity; for (let i = 0; i < 60; i++) { E.frame(1, { dt: 0.05 }); mx = Math.max(mx, pr.position.x); }
        if (d === dBlock) report.residentTunnel = mx > 0 ? 'TUNNELLED' : 'BLOCKED'; assert.equal(report.residentTunnel, 'BLOCKED', 'C-D14 resident box at 167.36 m/s'); }
    // G13 / NC09: an uncalibrated T_ready never reports READY
    const u = traverse(st, { v: 167.36, tReady: 0.001 });
    assert.ok(u.s.calibration === 'UNCALIBRATED' && u.s.readiness === 'UNCALIBRATED', 'D_G13 latency above T_ready -> UNCALIBRATED');
    { const E = mk(st, { objs: [obj('Q', 5000, 0)] }); E.ctl.start({ count: 40 }); E.frame(5); assert.equal(E.snap().readiness, 'UNCALIBRATED', 'D_G13 no measurement -> UNCALIBRATED'); }
    // G36 / NC23: a necessary collider delayed past physical arrival is a readiness miss
    const m = traverse(st, { v: 82, delay: (id) => (id === 'SYN_B1_R08_004' ? 1e9 : 0) });
    assert.ok(m.s.stats.readinessMisses >= 1 && m.s.calibration === 'UNCALIBRATED' && !m.blocked, 'D_G36 delayed collider detected as readiness miss');
}
const report = { traverse: [] };
checkReadiness();

// ---------- G14/G15/G16 safe points, G18..G23 protection ----------
function setupOne(st, o = {}) { const E = mk(st, { objs: [obj('X', 0, -9)], ...o }); E.ctl.start({ count: 40 }); const pr = probe(E.world, -60, 1, 0); E.frame(3); assert.equal(E.rec('X').state, 'ACTIVE', 'setup ACTIVE'); return { E, pr, b: E.bodyOf('X') }; }
function checkProtection(d = dBlock) {
    const st = loadStack(d, '');
    { // G14/G15: every D add/remove happens outside step and leaves exact membership
        const { E, pr, b } = setupOne(st);
        assert.ok(E.world.bodies.includes(b) && b.world === E.world, 'D_G14 membership after insertion');
        pr.position.set(5000, 1, 0); E.frame(4);
        assert.ok(!E.world.bodies.includes(b) && E.rec('X').state === 'UNLOADED' && E.world.__m.mid === 0, 'D_G15 safe removal');
    }
    { // G18 contact (synthetic contact data, no relevant body near): removal waits until three clear completed steps
        const { E, pr, b } = setupOne(st), anchor = new CANNON.Body({ mass: 0 }); let inject = true;
        E.world.addBody(anchor); E.before = () => { if (inject) contact(E.world, b, anchor); };
        pr.position.set(5000, 1, 0); E.frame(10);
        assert.ok(E.rec('X').state === 'REMOVE_PENDING' && E.rec('X').reason === 'CONTACT' && E.world.bodies.includes(b), 'D_G18 contact protects');
        inject = false; E.frame(2); assert.ok(E.world.bodies.includes(b), 'D_G18 kept for the previous two steps');
        E.frame(1); assert.ok(!E.world.bodies.includes(b), 'D_G18 removed after 3 clear completed steps');
    }
    { // G18 real contact during teardown
        const { E, pr, b } = setupOne(st); pr.velocity.set(30, 0, 0); E.after = () => { if (pr.position.x < 0) pr.velocity.set(30, 0, 0); }; E.frame(150);
        E.ctl.teardown('T'); E.frame(30);
        assert.ok(E.snap().state === 'TEARDOWN_PENDING' && E.world.bodies.includes(b) && ['CONTACT', 'SWEPT'].includes(E.rec('X').reason), 'D_G18/G37 real contact keeps body in teardown');
        assert.ok(E.world.contacts.some((c) => c.bi === b || c.bj === b), 'D_G18 real contact in world.contacts');
        E.after = null; pr.position.set(5000, 1, 0); pr.velocity.set(0, 0, 0); E.frame(4);
        assert.ok(E.snap().state === 'OFF' && !E.world.bodies.includes(b) && E.ctl.teardown().state === 'OFF', 'D_G37 teardown completes once clear');
    }
    { // G19 constraint (isolated world only: the game has no constraints)
        const { E, pr, b } = setupOne(st), far = new CANNON.Body({ mass: 1 }); far.position.set(0, 1, 8000); E.world.addBody(far);
        const k = new CANNON.DistanceConstraint(b, far); E.world.addConstraint(k);
        pr.position.set(5000, 1, 0); E.frame(10);
        assert.ok(E.world.bodies.includes(b) && E.rec('X').reason === 'CONSTRAINT', 'D_G19 constraint protects');
        E.world.removeConstraint(k); E.frame(3); assert.ok(!E.world.bodies.includes(b), 'D_G19 removed after constraint gone');
    }
    { // G20 swept: a fast body outside the box AABB but inside the swept margin protects during teardown
        const { E, pr, b } = setupOne(st); pr.position.set(-(2 * pr.boundingRadius + 3), 1, 0); pr.velocity.set(-60, 0, 0); E.frame(1, { step: false });
        E.before = () => { pr.position.set(-(2 * pr.boundingRadius + 3), 1, 0); pr.velocity.set(-60, 0, 0); };
        E.ctl.teardown('T'); E.frame(6);
        assert.ok(E.world.bodies.includes(b) && E.rec('X').reason === 'SWEPT' && !E.world.contacts.length, 'D_G20 swept protection');
        E.before = null; pr.position.set(5000, 1, 0); E.frame(3); assert.ok(!E.world.bodies.includes(b), 'D_G20 removed when clear');
    }
    { // G21 missing contact data
        const { E, pr, b } = setupOne(st); let kept = null;
        E.before = () => { kept = E.world.contacts; E.world.contacts = null; }; E.after = () => { E.world.contacts = kept; };
        pr.position.set(5000, 1, 0); E.frame(6);
        assert.ok(E.world.bodies.includes(b) && E.rec('X').reason === 'MISSING_DATA', 'D_G21 missing contact data protects');
        E.after = null; E.before = () => { const c = new CANNON.ContactEquation(b, b); c.bi = null; E.world.contacts.push(c); }; // real equation: cannon-es pools old contacts module-wide E.frame(5); assert.ok(E.world.bodies.includes(b), 'D_G21 malformed contact protects');
        E.before = null; E.frame(3); assert.ok(!E.world.bodies.includes(b), 'D_G21 removed when data present and clear');
    }
    { // G22 final recheck immediately before removal (no step between the last protection update and removal)
        const { E, pr, b } = setupOne(st), anchor = new CANNON.Body({ mass: 0 }); E.world.addBody(anchor); E.frame(5);
        pr.position.set(-130, 1, 0); E.frame(5); assert.equal(E.rec('X').state, 'ACTIVE', 'retained');
        pr.position.set(5000, 1, 0); contact(E.world, b, anchor); E.frame(1, { step: false });
        assert.ok(E.world.bodies.includes(b) && E.rec('X').reason === 'CONTACT', 'D_G22 protection rechecked at the removal tick blocks removal');
    }
    { // G23 pending removal cancelled on re-entry: same body object, no remove/add
        const { E, pr, b } = setupOne(st), anchor = new CANNON.Body({ mass: 0 }); E.world.addBody(anchor);
        pr.position.set(5000, 1, 0); E.before = () => contact(E.world, b, anchor); E.frame(2); assert.equal(E.rec('X').state, 'REMOVE_PENDING', 'pending');
        E.before = null; pr.position.set(-60, 1, 0); const r0 = E.world.__m.removes.length; E.frame(5);
        assert.ok(E.rec('X').state === 'ACTIVE' && E.bodyOf('X') === b && E.world.__m.removes.length === r0, 'D_G23 re-entry keeps the same body');
    }
    { // F1: a contact only in substep 1 or 2 of a 3-substep frame (gone in the last) still blocks removal for three completed steps
        for (const sub of [1, 2]) {
            const { E, pr, b } = setupOne(st), anchor = new CANNON.Body({ mass: 0 }); E.world.addBody(anchor);
            pr.position.set(-3, 1, 0); E.frame(1, { step: false }); // swept-protected at this step
            pr.position.set(5000, 1, 0); E.frame(1); assert.equal(E.rec('X').state, 'REMOVE_PENDING', 'pending');
            let k = 0; const inj = () => { k += 1; if (k === sub) contact(E.world, b, anchor); }; // in postStep of substep `sub`; the next substep clears world.contacts
            E.world.addEventListener('postStep', inj); E.world.removeEventListener('postStep', inj); E.world.addEventListener('postStep', inj);
            const ev = E.world._listeners.postStep; ev.unshift(ev.pop()); // injected before D's observer reads the step
            const s0 = E.world.stepnumber; E.frame(1, { dt: 0.05 }); E.world.removeEventListener('postStep', inj);
            assert.ok(E.world.stepnumber - s0 === 3 && !E.world.contacts.some((c) => c.bi === b || c.bj === b), 'F1 setup: 3 substeps, contact gone in the last');
            assert.ok(E.world.bodies.includes(b) && E.rec('X').reason === 'CONTACT', `D_G18_F1 substep-${sub} contact blocks removal`);
            E.frame(1); assert.equal(E.world.bodies.includes(b), sub === 2, `D_G18_F1 removal only after three clear completed steps (substep ${sub})`);
            E.frame(2); assert.ok(!E.world.bodies.includes(b), 'D_G18_F1 removed once clear');
        }
        for (const sub of [1, 2]) { // swept margin only in substep `sub` of a 3-substep frame; far and slow at the frame end
            const { E, pr, b } = setupOne(st), near = -(2 * pr.boundingRadius + 3);
            pr.position.set(-3, 1, 0); E.frame(1, { step: false }); pr.position.set(5000, 1, 0); E.frame(1); assert.equal(E.rec('X').state, 'REMOVE_PENDING', 'pending');
            let k = 0; const mv = () => { k += 1; if (k === sub) { pr.position.set(near, 1, 0); pr.velocity.set(-60, 0, 0); } else { pr.position.set(5000, 1, 0); pr.velocity.set(0, 0, 0); } };
            E.world.addEventListener('postStep', mv); const ev = E.world._listeners.postStep; ev.unshift(ev.pop()); // moves before D's observer reads the step
            E.frame(1, { dt: 0.05 }); E.world.removeEventListener('postStep', mv);
            assert.ok(pr.position.x === 5000 && pr.velocity.x === 0 && E.world.bodies.includes(b) && E.rec('X').reason === 'SWEPT', `D_G20_F1 substep-${sub} swept body blocks removal`);
            E.frame(1); assert.equal(E.world.bodies.includes(b), sub === 2, `D_G20_F1 removal only after three clear completed steps (substep ${sub})`);
            E.frame(2); assert.ok(!E.world.bodies.includes(b), 'D_G20_F1 removed once clear');
            if (d === dBlock) report.observer = { sweeps: E.snap().stats.observerSweeps, meanMs: +(E.snap().stats.observerMs / Math.max(1, E.snap().stats.observerSweeps)).toFixed(4) };
        }
        for (const path of ['RECONCILE', 'TEARDOWN']) for (const sub of [1, 2]) { // swept only in substep `sub` while still ACTIVE; ACTIVE -> REMOVE_PENDING at that frame / by teardown
            const { E, pr, b } = setupOne(st), near = -(2 * pr.boundingRadius + 3), end = path === 'RECONCILE' ? 5000 : -60;
            let k = 0; const mv = () => { k += 1; if (k === sub) { pr.position.set(near, 1, 0); pr.velocity.set(-60, 0, 0); } else { pr.position.set(end, 1, 0); pr.velocity.set(0, 0, 0); } };
            E.world.addEventListener('postStep', mv); const ev = E.world._listeners.postStep; ev.unshift(ev.pop());
            E.frame(1, { dt: 0.05 }); E.world.removeEventListener('postStep', mv);
            const kept = [E.world.bodies.includes(b)]; // RECONCILE: turned REMOVE_PENDING in this frame's tick; TEARDOWN: still ACTIVE, teardown now
            if (path === 'TEARDOWN') { assert.equal(E.rec('X').state, 'ACTIVE', 'still ACTIVE'); E.ctl.teardown('T'); }
            for (let i = 0; i < 3; i++) { E.frame(1); kept.push(E.world.bodies.includes(b)); }
            assert.deepEqual(kept, [true, true, true, false], `D_G20_F1B ${path} substep-${sub}: removal only after three later observed steps`);
        }
        const { E, pr, b } = setupOne(st); pr.position.set(-3, 1, 0); E.frame(1, { step: false }); pr.position.set(5000, 1, 0); E.frame(1);
        const fn = E.world._listeners.postStep.find((f) => f !== undefined); E.world.removeEventListener('postStep', fn); // observer blind for a step
        E.frame(1); E.world.addEventListener('postStep', fn); E.frame(2);
        assert.ok(E.world.bodies.includes(b) && E.rec('X').reason === 'MISSING_DATA', 'D_G21_F1 an unobserved step protects');
        E.frame(1); assert.ok(!E.world.bodies.includes(b), 'D_G21_F1 removed after three observed clear steps');
    }
    { // F2: an owned body removed externally is missing, never READY, and is re-added through a new generation
        const w = mkWorld(), E = mk(st, { world: w, objs: [obj('A', 30, 0), obj('C', 2000, 0)] }); E.ctl.start({ count: 40 });
        const pr = probe(w, 0, 1, 5); E.frame(3); pr.position.set(1970, 1, 5); E.frame(3); pr.position.set(0, 1, 5); E.frame(3);
        const b = E.bodyOf('A'), g = E.rec('A').gen; assert.equal(E.snap().readiness, 'READY', 'F2 setup READY');
        w.removeBody(b); const s1 = E.snap();
        assert.ok(s1.readiness === 'NOT_READY' && s1.missingRequiredCount >= 1 && s1.readyCount === 0, 'D_G30_F2 lost body is missing, not READY');
        E.frame(1); const s2 = E.snap(), nb = E.bodyOf('A');
        assert.ok(s2.stats.ownershipViolations === 1 && nb && nb !== b && w.bodies.includes(nb) && E.rec('A').gen > g && !w.__m.removes.slice(-1).includes(nb), 'D_G30_F2 violation counted, re-added in a later frame with a new generation');
        assert.equal(E.snap().readiness, 'READY', 'D_G30_F2 READY again');
    }
}
checkProtection();

// ---------- G24/G25/G26 generations, G27 ownership ----------
function checkGenerations(d = dBlock) {
    const st = loadStack(d, '');
    { // >= 100 stale completions: requests cancelled before their delayed completion
        const objs = Array.from({ length: 10 }, (_, i) => obj('G' + String(i).padStart(2, '0'), 30 + 25 * i, 0)), E = mk(st, { objs, delay: () => 400 });
        E.ctl.start({ count: 40 }); const pr = probe(E.world, 0, 1, 5);
        for (let c = 0; c < 40; c++) { pr.position.set(0, 1, 5); E.frame(12); pr.position.set(9000, 1, 5); E.frame(12); }
        const s = E.snap();
        assert.ok(s.stats.staleCompletions >= 100 && E.stale === 0 && s.stats.additions === 0 && E.dBodies().length === 0, `D_G24 >= 100 stale completions, none inserted (${s.stats.staleCompletions})`);
        pr.position.set(0, 1, 5); E.frame(40);
        assert.ok(E.snap().byState.ACTIVE === s.requiredCount || E.snap().byState.ACTIVE === E.snap().requiredCount, 'D_G24 current generation inserted');
        assert.equal(E.stale, 0, 'D_G24 no stale insertion'); report.stale = s.stats.staleCompletions;
    }
    { // G25 stale completion after session restart (same world)
        const objs = [obj('R1', 30, 0), obj('R2', 60, 0)], w = mkWorld(), dl = 300;
        const E = mk(st, { objs, world: w, delay: () => dl }); E.ctl.start({ count: 40 }); probe(w, 0, 1, 5); E.frame(2);
        assert.equal(E.snap().preparingCount, 2, 'preparing');
        assert.equal(E.ctl.teardown('RESTART').state, 'OFF', 'nothing owned: OFF'); E.ctl.start({ count: 40 }); E.frame(40); // new requests in flight when the old ones complete
        const s = E.snap();
        assert.ok(s.lifetime.staleSessionCompletions === 2 && E.stale === 0 && s.byState.ACTIVE === 2 && E.dBodies().length === 2, 'D_G25 previous-session completions dropped');
        assert.ok(E.dBodies().every((b) => [...E.latest.values()].includes(b)), 'D_G25 only current-session bodies');
    }
    { // G26 stale completion after eviction and re-entry
        const E = mk(st, { objs: [obj('V', 30, 0)], delay: (id, a) => (a === 1 ? 200 : 600) }); E.ctl.start({ count: 40 }); const pr = probe(E.world, 0, 1, 5);
        E.frame(2); const first = E.latest.get('V'); pr.position.set(9000, 1, 5); E.frame(2); pr.position.set(0, 1, 5); E.frame(60);
        assert.ok(E.snap().stats.staleCompletions >= 1 && E.bodyOf('V') !== first && E.bodyOf('V') === E.latest.get('V') && E.stale === 0 && E.dBodies().length === 1, 'D_G26 evicted generation never inserted');
    }
    { // G27 foreign body never mutated; externally removed D body is an ownership violation, never re-removed
        const objs = [obj('F', 0, -9)], w = mkWorld(), E = mk(st, { objs, world: w }); E.ctl.start({ count: 40 });
        const foreign = new CANNON.Body({ mass: 0, collisionFilterGroup: 65, collisionFilterMask: -1 }); foreign.addShape(new CANNON.Box(new CANNON.Vec3(9.3, 4.7, 9)));
        const dsc = E.rec('F').desc; foreign.position.set(...dsc.pos); w.addBody(foreign);
        probe(w, -60, 1, 0); E.frame(3); const mine = E.bodyOf('F');
        assert.ok(mine && mine !== foreign, 'own body');
        E.ctl.teardown('T'); E.frame(5);
        assert.ok(w.bodies.includes(foreign) && !w.bodies.includes(mine) && E.snap().state === 'OFF' && !w.__m.removes.includes(foreign), 'D_G27 foreign body untouched');
        const E2 = mk(st, { objs, world: w }); E2.ctl.start({ count: 40 }); E2.frame(3); const b2 = E2.bodyOf('F'); w.removeBody(b2); const r0 = w.__m.removes.length;
        E2.ctl.teardown('T'); E2.frame(5);
        assert.ok(E2.snap().state === 'OFF' && E2.snap().stats.ownershipViolations >= 1 && w.__m.removes.length === r0 && w.bodies.includes(foreign), 'D_G27 ownership violation, no foreign mutation');
    }
}
checkGenerations();

// ---------- G28/G29 scheduling, G30/G31/G32 failures ----------
function checkScheduling(d = dBlock) {
    const st = loadStack(d, '');
    { // bounded preparation/addition/removal per frame on a 120 burst
        const E = mk(st, { preset: 'DESKTOP_HIGH' }); E.ctl.start({ count: 120 }); const pr = probe(E.world, 0, 1, 1100); pr.velocity.set(0, 167.36, 0);
        E.before = () => pr.velocity.set(0, 167.36, 0); E.frame(1, { step: false }); const req = E.snap().requiredCount; E.frame(40, { step: false });
        const s = E.snap(); E.before = null;
        assert.ok(req > 8 && s.stats.maxPrepare === 4 && s.stats.maxAdd === 4 && E.maxAdds === 4 && s.byState.ACTIVE === req, `D_G28 <= 4 prepare/add per frame (${req} required)`);
        report.burst = { required120At167: req, maxOwned: s.stats.maxOwnedBodies, softExceeded: s.softBudget.exceeded };
        E.ctl.teardown('T'); pr.position.set(1e5, 1, 0); E.frame(40);
        assert.ok(E.maxRemoves === 4 && E.snap().stats.maxRemove === 4 && E.snap().state === 'OFF' && E.dBodies().length === 0, 'D_G28 <= 4 removals per frame');
    }
    { // G29 ordering (distance, then object_id) and 1,000 ms aging against a saturated queue
        const fd = (o, x) => Math.hypot(Math.max(o.b[0] - x, 0, x - o.b[2]), Math.max(o.b[1], 0, -o.b[3]));
        const early = Array.from({ length: 8 }, (_, i) => ({ id: `E${i}`, proto: 'R05', b: [-4 + i, 20, -3.5 + i, 20.5] })), grid = [];
        for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) grid.push({ id: `Q${String(i).padStart(2, '0')}${String(j).padStart(2, '0')}`, proto: 'R05', b: [141 + 0.9 * i, -5 + 0.5 * j, 141.4 + 0.9 * i, -4.6 + 0.5 * j] });
        const objs = [{ id: 'AGED', proto: 'R05', b: [-131, -0.5, -130, 0.5] }, ...early, ...grid], E = mk(st, { objs }); E.ctl.start({ count: 40 });
        const pr = probe(E.world, 0, 1, 0); E.frame(1, { step: false });
        const ids = E.preps.filter((p) => p.frame === 0).map((p) => p.id), exp = objs.map((o) => [fd(o, 0), o.id]).filter((x) => x[0] <= 140).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).slice(0, 4).map((x) => x[1]);
        assert.deepEqual(ids, exp, 'D_G29 nearest first, object_id tie-break');
        pr.position.set(20, 1, 0); const t0 = E.world.time; let at = null;
        for (let i = 0; i < 200 && at === null; i++) { E.frame(1); if (E.preps.some((p) => p.id === 'AGED')) at = E.world.time; }
        assert.ok(at !== null && (at - t0) * 1000 <= P.AGING_MS + 1000 / 60 + 1e-6 && E.snap().byState.QUEUED > 0, `D_G29 aged retained request served within 1,000 ms simulated (${at && ((at - t0) * 1000).toFixed(1)} ms)`);
    }
    { // G30 failed insertion never ACTIVE; NC22 readiness from membership
        const w = mkWorld(), E = mk(st, { world: w, objs: [obj('A', 30, 0), obj('C', 2000, 0), obj('B', 4000, 0)] }); E.ctl.start({ count: 40 });
        const pr = probe(w, 0, 1, 5); E.frame(3); pr.position.set(1970, 1, 5); E.frame(5);
        assert.equal(E.snap().calibration, 'CALIBRATED', 'calibrated');
        const ad = w.addBody; let fails = 1; w.addBody = (b) => { if (b.collisionFilterGroup === 65 && b.position.x > 3000 && fails > 0) { fails -= 1; return undefined; } return ad(b); };
        pr.position.set(3970, 1, 5); E.frame(1);
        let s = E.snap();
        assert.ok(E.rec('B').state === 'FAILED' && E.rec('B').failCode === 'INSERT_FAILED' && s.missingRequiredCount === 1 && s.readiness === 'NOT_READY' && E.dBodies().every((b) => b.position.x < 3000), 'D_G30 failed insertion not ACTIVE, readiness NOT_READY');
        E.frame(20); s = E.snap(); assert.ok(E.rec('B').state === 'ACTIVE' && s.stats.retries === 1 && s.readiness !== 'NOT_READY', 'D_G32 transient insertion failure retried');
        let thr = true; w.addBody = (b) => { if (b.collisionFilterGroup === 65 && thr) { thr = false; throw new Error('x'); } return ad(b); };
        pr.position.set(30, 1, 5); E.frame(1);
        assert.ok(E.rec('A').state === 'FAILED' && E.rec('A').failCode === 'INSERT_FAILED' && !E.dBodies().some((x) => x.position.x < 100), 'D_G30 throwing addBody: FAILED, not in world');
        E.frame(20); assert.equal(E.rec('A').state, 'ACTIVE', 'D_G32 retried after throw');
    }
    { // G31 non-retryable, G32 at most two retries at 250 / 1,000 ms simulated
        const E = mk(st, { objs: [obj('N', 30, 0)], fault: () => 'OWNERSHIP_REJECTED' }); E.ctl.start({ count: 40 }); probe(E.world, 0, 1, 5); E.frame(200);
        const s = E.snap(); assert.ok(E.preps.length === 1 && s.stats.nonRetryable === 1 && s.stats.retries === 0 && E.rec('N').state === 'FAILED' && s.readiness !== 'READY', 'D_G31 non-retryable never retried');
        const E2 = mk(st, { objs: [obj('T', 30, 0)], fault: () => 'PREPARE_FAILED' }); E2.ctl.start({ count: 40 }); probe(E2.world, 0, 1, 5);
        const times = []; E2.after = () => { if (E2.preps.length > times.length) times.push(E2.world.time); }; E2.frame(200);
        const s2 = E2.snap(), gaps = times.slice(1).map((t, i) => (t - times[i]) * 1000);
        assert.ok(E2.preps.length === 3 && s2.stats.retries === 2 && s2.stats.exhausted === 1 && gaps[0] >= 250 && gaps[0] < 270 && gaps[1] >= 1000 && gaps[1] < 1020, `D_G32 two retries at 250/1000 ms (${gaps})`);
    }
}
checkScheduling();

// ---------- G37/G38 teardown and repetition ----------
function checkTeardown(d = dBlock) {
    const st = loadStack(d, '');
    { // protected teardown never forced; preset change tears down the same way; no restart while pending
        const { E, pr, b } = setupOne(st), anchor = new CANNON.Body({ mass: 0 }); E.world.addBody(anchor); E.before = () => contact(E.world, b, anchor);
        E.preset = 'PHONE_LOW'; E.frame(10); pr.position.set(5000, 1, 0); E.frame(10);
        const s = E.snap();
        assert.ok(s.state === 'TEARDOWN_PENDING' && s.teardown === 'PRESET_CHANGE' && E.world.bodies.includes(b) && s.ownedBodyCount === 1, 'D_G37 protected body kept, TEARDOWN_PENDING');
        assert.equal(E.ctl.start({ count: 40 }).reason, 'TEARDOWN_PENDING', 'D_G37 no restart while pending');
        assert.equal(E.ctl.teardown('AGAIN').state, 'TEARDOWN_PENDING', 'D_G37 teardown never reports complete while owning a body');
        E.before = null; E.frame(3); assert.ok(E.snap().state === 'OFF' && !E.world.bodies.includes(b), 'D_G37 completes when removable');
    }
    { // 100 activation/teardown cycles in one world without growth
        const w = mkWorld(), n0 = w.bodies.length, objs = [obj('C1', 30, 0), obj('C2', 60, 0), obj('C3', -60, 0), obj('C4', 0, 60)], E = mk(st, { objs, world: w }), pr = probe(w, 0, 1, 5);
        const sizes = new Set();
        for (let c = 0; c < 100; c++) {
            assert.ok(E.ctl.start({ count: 40 }).accepted, 'cycle start'); pr.position.set(0, 1, 5); E.frame(3);
            assert.equal(E.snap().ownedBodyCount, 4, 'cycle resident'); pr.position.set(9000, 1, 5); E.ctl.teardown('CYCLE'); E.frame(4);
            const s = E.snap(); sizes.add([w.bodies.length, s.ownedBodyCount, s.registeredObjectCount, s.inflightCount, E.ctl.inspect().chunkReg.snapshot().objectIds.length].join());
            assert.equal(s.state, 'OFF', 'cycle OFF');
        }
        assert.deepEqual([...sizes], [`${n0 + 1},0,0,0,0`], 'D_G38 no growth over 100 cycles'); assert.equal(E.snap().lifetime.sessions, 100, '100 sessions');
    }
}
checkTeardown();

// ---------- G39/G40 visual-mode independence and production bodies unchanged; NC28 camera ----------
function checkIndependence(d = dBlock) {
    for (const lod of ['auto', '2']) {
        const a = loadStack(d, `?we03stream=40&we03slod=${lod}&we03collision=1`), b = loadStack(d, `?we03stream=40&we03slod=${lod}`);
        a.pump(60); b.pump(60);
        const strip = (x) => { const { stats, lifetime, lastCleanup, ...r } = x; return JSON.stringify(r); };
        assert.equal(strip(a.win.__VH.we03c3.snapshot()), strip(b.win.__VH.we03c3.snapshot()), `D_G39 C3 unaffected by D (slod=${lod})`);
        assert.equal(a.win.__VH.we03d.snapshot().state, 'RUNNING', 'D_G39 D runs in either visual mode');
    }
    const st = loadStack(d, `?we03stream=120&we03slod=2&we03sreplay=S6_high_speed_pass&we03collision=1`), w = st.world;
    const veh = probe(w, 7000, 1, 0, 3, 1); veh.collisionFilterGroup = 1; veh.collisionFilterMask = -1; const ground = new CANNON.Body({ mass: 0 }); ground.addShape(new CANNON.Plane()); w.addBody(ground);
    const fp = () => w.bodies.filter((x) => !st.created.includes(x)).map((x) => [x.id, x.type, x.collisionFilterGroup, x.collisionFilterMask, x.position.toArray(), x.velocity.toArray(), x.sleepState, x.shapes.length, x.material && x.material.id].join()).join(';');
    const f0 = fp(); st.pump(30, false); assert.equal(fp(), f0, 'D_G40 D never writes a production/foreign body');
    st.win.__VH.camera.position.set(54, 30, 1217); st.pump(30, false); // NC28: camera at a fixture is never a relevant body
    assert.ok(st.win.__VH.we03d.snapshot().requiredCount === 0 && st.win.__VH.we03d.snapshot().ownedBodyCount === 0, 'D_G40/NC28 camera pose is not collision evidence');
}
checkIndependence();

// ---------- WS12 / WS13 aggregate ----------
function finalWs(dSrcLabel = 'PR') { assert.equal(WS12.mid, 0, `D_G16 WS12 mid-step mutations 0 (${dSrcLabel})`); assert.equal(WS13.dup, 0, 'D_G17 WS13 duplicates 0'); }
finalWs();
// NC29 runtime: a D tick driven from inside step is caught by the instrumented step
{
    const st = loadStack(dBlock, ''), E = mk(st, { objs: [obj('M', 30, 0)] }); E.ctl.start({ count: 40 }); probe(E.world, 0, 1, 5);
    E.world.addEventListener('postStep', () => E.ctl.tick()); const m0 = WS12.mid; E.world.step(1 / 60, 1 / 60, 3);
    assert.ok(WS12.mid > m0, 'D_NC29 instrumented step catches a mutation inside step'); WS12.mid = m0;
}

// ---------- negative controls ----------
const NC = [];
function nc(name, src, fn, re) {
    const saved = { ...WS12 }, saved13 = { ...WS13 };
    try { assert.throws(() => fn(src), (e) => e instanceof assert.AssertionError && re.test(e.message), `${name} must fail ${re}`); }
    finally { Object.assign(WS12, saved); Object.assign(WS13, saved13); }
    NC.push(name);
}
function checkSafePoints(d = dBlock) { // D-G14/G15/G16: add and remove cycles; any add/remove while step runs is counted by the instrumented world
    const st = loadStack(d, ''), E = mk(st, { objs: [obj('W1', 30, 0), obj('W2', 60, 0)] }); E.ctl.start({ count: 40 }); const pr = probe(E.world, 0, 1, 5);
    for (let c = 0; c < 5; c++) { pr.position.set(0, 1, 5); E.frame(5); pr.position.set(9000, 1, 5); E.frame(5); }
    assert.equal(E.world.__m.mid, 0, 'D_G16 WS12 no add/remove during step');
}
checkSafePoints();
nc('NC01 active without flag', mut(dBlock, "if (!c.length) return out('NORMAL', null);", "if (!c.length) return out('COLLISION', null, 40);"), checkParse, /D_G02_PARSE/);
nc('NC02 unsupported preset', mut(dBlock, "if (!C.SUPPORTED_PRESETS.includes(preset)) return failStart('UNSUPPORTED_PRESET');", ''), checkPresets, /D_G03/);
nc('NC03 duplicate request for a resident object', mut(mut(dBlock, "if (s.byId.has(rec.id)) { fail(rec, 'DUPLICATE_BODY', t); return; }", ''), "if (rec.state === 'UNLOADED' && req) {", "if ((rec.state === 'UNLOADED' || rec.state === 'ACTIVE') && req) {"), checkOneBody, /D_G07|D_G04|D_G17/);
nc('NC04 invalid dimensions', mut(dBlock, '[p.w / 2, (p.h', '[p.w / 2 - 100, (p.h'), checkDescriptors, /D_G06/);
nc('NC05 shape ceiling', mut(dBlock, "if (b.shapes.length !== 1) throw new Error('SHAPE_CEILING');", 'for (let i = 0; i < 4; i++) b.addShape(new CANNON.Box(new CANNON.Vec3(1, 1, 1)));'), checkOneBody, /D_G07/);
nc('NC06 geometry on LOD switch', mut(dBlock, 'const p = protos[o.proto], cx', "const lk = /we03slod=0/.test(location.search) ? 1.1 : 1, p0 = protos[o.proto], p = p0 && { ...p0, w: p0.w * lk }, cx"), checkDescriptors, /D_G08|D_G06/);
nc('NC07 radius formula', mut(dBlock, 'v * tReady + PARAMS.R_PAD_M', 'v * tReady'), checkRadii, /D_G10/);
nc('NC08 ignore a relevant body', mut(dBlock, 's.relB.push(b); s.relV.push(sp);', 's.relB.push(b); s.relV.push(sp); break;'), checkRadii, /D_G11/);
nc('NC09 uncalibrated READY', mut(dBlock, 'L.samples > 0 && L.maxS <= T_READY && misses === 0', 'true'), checkReadiness, /D_G13|D_G36/);
nc('NC10 mutation during step (static)', mut(dBlock, "world.addEventListener('postStep', ss.onPost);", "world.addEventListener('postStep', ss.onPost); world.addEventListener('postStep', tick);"), staticCheck, /D_G01_STATIC/);
nc('NC11 remove an active-contact body', mut(dBlock, "if (s.cRef.has(b)) return 'CONTACT';", ''), checkProtection, /D_G18/);
nc('NC12 remove an active-constraint body', mut(mut(dBlock, "if (s.kRef.has(b)) return 'CONSTRAINT';", ''), "mark(k.bodyA, 'CONSTRAINT'); mark(k.bodyB, 'CONSTRAINT');", ''), checkProtection, /D_G19/);
nc('NC13 ignore swept volume', dBlock.split("Math.abs(p.z - pos[2]) <= he[2] + m) return 'SWEPT';").join("Math.abs(p.z - pos[2]) <= he[2] + m) return null;"), checkProtection, /D_G20|D_G18/); // tick-time and per-step tests
nc('NC14 skip final recheck', mut(mut(dBlock, 'const why = protectionOf(rec, b); // immediately before removal', 'const why = null;'), 'rec.reason = protectionOf(rec, b);', 'rec.reason = rec.clear > PARAMS.CLEAR_STEPS ? null : protectionOf(rec, b);'), checkProtection, /D_G22/);
nc('NC15 stale generation', mut(mut(dBlock, "rec.state !== 'PREPARING' || rec.gen !== c.gen ||", "rec.state !== 'PREPARING' ||"), 'if (rec.bodyGen !== rec.gen || !rec.retained)', 'if (!rec.retained)'), checkGenerations, /D_G26|D_G24/);
nc('NC16 stale session', mut(dBlock, 'const rec = c.sid === s.sid ? s.recs.get(c.id) : null;', 'const rec = s.recs.get(c.id);'), checkGenerations, /D_G25/);
nc('NC17 foreign body', mut(dBlock, 'const b = s.byId.get(id);\n', 'const b = world.bodies.find((x) => x.collisionFilterGroup === PARAMS.GROUP && x.position.x === s.recs.get(id).d.pos[0]); s.owned.add(b);\n'), checkGenerations, /D_G27/);
nc('NC18 exceed mutation limits', mut(dBlock, 'MAX_PREPARE: 4, MAX_ADD: 4', 'MAX_PREPARE: 8, MAX_ADD: 8'), checkScheduling, /D_G28/);
nc('NC19 starvation', mut(dBlock, 'AGING_MS: 1000', 'AGING_MS: 1e12'), checkScheduling, /D_G29/);
nc('NC20 failed insertion ACTIVE', mut(dBlock, 'if (!ok || b.world !== world || world.bodies.indexOf(b) < 0) {', 'if (!ok) {'), checkScheduling, /D_G30/);
nc('NC21 retry non-retryable', mut(dBlock, "const NON_RETRYABLE = frz(['INVALID_DESCRIPTOR', 'OWNERSHIP_REJECTED', 'FOREIGN_WORLD', 'DUPLICATE_BODY']);", 'const NON_RETRYABLE = frz([]);'), checkScheduling, /D_G31/);
nc('NC22 READY with missing bodies', mut(dBlock, "(missing ? 'NOT_READY' : 'READY')", "'READY'"), checkScheduling, /D_G30/);
nc('NC23 delayed collider not detected', mut(dBlock, 'rec.missed = true; s.st.readinessMisses += 1;', 'rec.missed = true;'), checkReadiness, /D_G36/);
nc('NC24 forced teardown', mut(mut(dBlock, 'if (why) { rec.reason = why;', 'if (why && !s.closing) { rec.reason = why;'), '.filter((r) => r.clear > PARAMS.CLEAR_STEPS)', '.filter((r) => s.closing || r.clear > PARAMS.CLEAR_STEPS)'), checkTeardown, /D_G37/);
nc('NC25 leak across sessions', mut(dBlock, 'if (!s.owned.size) finishTeardown();\n                    return', 's.owned.clear(); s.byId.clear(); finishTeardown();\n                    return'), checkTeardown, /D_G38|D_G37|cycle/);
nc('NC26 frozen visual section', null, () => outsideCheck(html.replace('COOLDOWN_MS: 500', 'COOLDOWN_MS: 400')), /D_G41_OUTSIDE/); // C4 (strictly frozen); C3 edits are bounded by the frozen-sections check since D-102
nc('NC27 production collision behaviour', mut(dBlock, 'if (b.type === STATIC || s.owned.has(b)) continue;', 'if (b.type === STATIC || s.owned.has(b)) continue; b.collisionFilterMask = 1;'), checkIndependence, /D_G40/);
nc('NC28 camera as collision evidence', mut(dBlock, 'for (const b of world.bodies) {\n                        if (b.type', "for (const b of [...world.bodies, ...(window.__VH && window.__VH.camera ? [{ type: 1, position: window.__VH.camera.position, velocity: { x: 0, y: 0, z: 0 }, boundingRadius: 1 }] : [])]) {\n                        if (b.type"), checkIndependence, /NC28/);
nc('NC29 mutation inside step (runtime)', mut(dBlock, 's.rafId = raf(cb);\n                    }', "s.rafId = raf(cb);\n                    }\n                    world.addEventListener('postStep', tick);"), checkSafePoints, /D_G16/);
nc('NC30 sleeping vehicle ignored', mut(dBlock, 'if (b.type === STATIC || s.owned.has(b)) continue;', 'if (b.type === STATIC || s.owned.has(b) || b.sleepState === 2) continue;'), checkRadii, /NC30/);
nc('NC31 per-frame protection history (F1)', mut(mut(dBlock, "world.addEventListener('postStep', ss.onPost);", ''), 'if (step !== s.seenStep) { s.gapStep = step; s.seenStep = step; }', ''), checkProtection, /D_G18_F1|D_G21_F1/);
nc('NC33 per-step swept test dropped (F1)', mut(dBlock, 'const why = sweptAt(ss.recs.get(id).d); if (why) mark(b, why);', ''), checkProtection, /D_G20_F1/);
nc('NC34 no protection restart on REMOVE_PENDING (F1)', mut(mut(dBlock, "rec.state = 'REMOVE_PENDING'; rec.protStep = world.stepnumber; } // per-step history starts now", "rec.state = 'REMOVE_PENDING'; }"), "rec.state = 'REMOVE_PENDING'; rec.protStep = world.stepnumber; } // three observed steps from here", "rec.state = 'REMOVE_PENDING'; }"), checkProtection, /D_G20_F1B/);
nc('NC32 state-only readiness (F2)', mut(dBlock, 'const isReady = (rec) => RESIDENT.includes(rec.state) && inWorld(s.byId.get(rec.id));', 'const isReady = (rec) => RESIDENT.includes(rec.state);'), checkProtection, /D_G30_F2/);
assert.equal(NC.length, 34, 'NC01..NC30 + F1 (3) / F2 negative controls');
console.log('T_READY / traversal (simulated time):', JSON.stringify(report));
console.log(`RESULT: PASS (WE-03D D-G01..G42 Node checks in real cannon-es isolated worlds; WS12 mid-step mutations 0 over ${WS12.worlds} worlds; WS13 duplicates 0 over ${WS13.checks} frame checks; ${NC.length} negative controls (NC01..NC30 + F1/F2) fail as intended)`);
