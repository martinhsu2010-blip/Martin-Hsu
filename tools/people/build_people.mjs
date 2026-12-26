// T-041 stage 2: the pedestrians. 40 adults of the Rocketbox `high` level (cast.mjs) and the clips of the release become
//   models/people/cast/<id>.bin    one mesh (three index lists over one vertex buffer), its skeleton, the feet of every clip
//   models/people/cast/<id>.webp   1024 px atlas: body, head, hair (alpha-tested)
//   models/people/cast/<id>.mask.webp   256 px: red = upper clothes, green = lower clothes; the game recolours only these
//   models/people/clips.bin        local rotations of 34 joints, both skeletons, root motion taken out
//
//   cd tools/people && npm install && node build_people.mjs [--cache DIR] [--out DIR] [--only id,id]
//
// Everything comes from the two files of the release that sources.mjs names with their hashes. No decoder is needed in the game.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {Matrix4, Quaternion, Vector3} from '../../libs/three/build/three.module.js';
import {fetchClip, fetchFile} from './sources.mjs';
import {CAST, ATLAS, JOINTS, PARENT, CLIPS, PHONE} from './cast.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
const arg = (name, value) => { const i = process.argv.indexOf(name); return i < 0 ? value : process.argv[i + 1]; };
const cache = resolve(arg('--cache', join(tmpdir(), 'vh-people'))), OUT = resolve(arg('--out', join(root, 'models/people'))), only = arg('--only')?.split(',');
const SIZE = ATLAS.size, POS = 2.4, FINE = 30, COARSE = 15;      // metres at full scale of the 16-bit positions; frames per second
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
mkdirSync(join(OUT, 'cast'), {recursive: true});
const member = (zip, name) => { const p = join(cache, name); if (!existsSync(p)) execFileSync('unzip', ['-oq', fetchFile(cache, zip), name, '-d', cache]); return p; };

// ------------------------------------------------------------------------------------------------ skeletons
// Every node's rest transform in the avatar's metres; the joints the game keeps, and which kept joint each of the 80 follows.
function skeleton(doc) {
    const world = new Map(), byName = new Map(doc.getRoot().listNodes().map(n => [n.getName(), n]));
    const worldOf = n => { if (!world.has(n)) { const p = n.getParentNode(), m = new Matrix4().fromArray(n.getMatrix()); world.set(n, p ? worldOf(p).clone().multiply(m) : m); } return world.get(n); };
    const follow = new Map(), kept = new Map(JOINTS.map((j, i) => [j, i]));
    const into = n => { if (!n) return 0; const name = n.getName(); if (follow.has(name)) return follow.get(name); let i = kept.get(name); if (i === undefined) { const f = /^(Bip01 [LR] Finger)([2-4])(\d?)$/.exec(name); i = f ? kept.get(f[1] + '2' + (f[3] ? '1' : '')) : into(n.getParentNode()); } follow.set(name, i); return i; };
    return {byName, worldOf, into};
}
const P = new Vector3(), Q = new Quaternion(), S = new Vector3();
// Rest pose of the kept joints: local translation and rotation against the kept parent (the pelvis: against the avatar).
function restOf(sk) {
    return JOINTS.map((name, i) => {
        const n = sk.byName.get(name); if (!n) throw Error('no joint ' + name);
        const w = sk.worldOf(n), m = PARENT[i] < 0 ? w.clone() : sk.worldOf(sk.byName.get(JOINTS[PARENT[i]])).clone().invert().multiply(w);
        m.decompose(P, Q, S); return {t: P.clone(), q: Q.clone(), w: w.clone()};
    });
}
// World matrices of a pose: rotations per joint, place of the pelvis.
function pose(rest, rot, pel) {
    const out = []; for (let i = 0; i < JOINTS.length; i++) { const m = new Matrix4().compose(i ? rest[i].t : pel, rot[i], new Vector3(1, 1, 1)); out.push(PARENT[i] < 0 ? m : out[PARENT[i]].clone().multiply(m)); } return out;
}

// ------------------------------------------------------------------------------------------------ clips
const sexes = {};
for (const sex of ['m', 'f']) {
    const doc = await io.read(member('animations.zip', `rocketbox-anims-${sex === 'm' ? 'male' : 'female'}.glb`)), model = await io.read(member('high.zip', `${sex === 'm' ? 'Male' : 'Female'}_Adult_01.high.glb`));
    const sk = skeleton(model), rest = restOf(sk), anims = Object.fromEntries(doc.getRoot().listAnimations().map(a => [a.getName(), a]));
    const top = sk.worldOf(sk.byName.get('Bip01 Pelvis').getParentNode()), toTop = new Quaternion(); top.decompose(P, toTop, S);
    const height = rest[0].t.y, stand = Math.min(...['L', 'R'].map(s => rest[JOINTS.indexOf(`Bip01 ${s} Toe0`)].w.elements[13]));
    for (const how of Object.values(CLIPS)) if (how.file) anims[how.file] = (await io.read(fetchClip(cache, sex + how.file))).getRoot().listAnimations()[0];
    // One pose per frame at 30 fps: rot[joint][frame], pel[frame] in the avatar's metres.
    const sample = name => {
        const a = anims[name]; if (!a) throw Error('no clip ' + name); const at = {}; let end = 0;
        for (const c of a.listChannels()) { const p = c.getTargetPath(), s = c.getSampler(), t = s.getInput().getArray(); if (p === 'scale') continue; (at[c.getTargetNode().getName()] ||= {})[p] = {t, v: s.getOutput()}; end = Math.max(end, t[t.length - 1]); }
        const N = Math.round(end * FINE), look = (tr, f, cls, mix) => { const x = f / FINE, t = tr.t; let i = 0; while (i < t.length - 2 && t[i + 1] <= x) i++; const k = t.length < 2 ? 0 : Math.max(0, Math.min(1, (x - t[i]) / (t[i + 1] - t[i]))), p = new cls().fromArray(tr.v.getElement(i, [])); return t.length < 2 ? p : p[mix](new cls().fromArray(tr.v.getElement(i + 1, [])), k); };
        const out = {n: N, rot: JOINTS.map(() => []), pel: []};
        for (let f = 0; f <= N; f++) {
            JOINTS.forEach((j, i) => { const tr = at[j]?.rotation, q = tr ? look(tr, f, Quaternion, 'slerp').normalize() : null; out.rot[i].push(q ? i ? q : toTop.clone().multiply(q) : rest[i].q.clone()); });
            const tr = at['Bip01 Pelvis']?.translation; out.pel.push((tr ? look(tr, f, Vector3, 'lerp') : new Vector3().fromArray(sk.byName.get('Bip01 Pelvis').getTranslation())).applyMatrix4(top));
        }
        return out;
    };
    const cut = (c, a, b) => ({n: b - a, rot: c.rot.map(r => r.slice(a, b + 1).map(q => q.clone())), pel: c.pel.slice(a, b + 1).map(p => p.clone())});
    const gap = (c, a, b) => c.rot.reduce((s, r, i) => s + (i < 22 ? r[a].angleTo(r[b]) : 0), 0) + 8 * c.pel[a].distanceTo(c.pel[b]);
    const close = (c, over) => { const I = new Quaternion(), k = f => { const t = Math.max(0, (f - (c.n - over)) / over); return t * t * (3 - 2 * t); }; for (const r of c.rot) { if (r[c.n].dot(r[0]) < 0) for (const q of r) void q; const d = r[c.n].clone().invert().multiply(r[0]); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); r.forEach((q, f) => q.multiply(I.identity().slerp(d, k(f)))); } const d = c.pel[0].clone().sub(c.pel[c.n]); c.pel.forEach((v, f) => v.addScaledVector(d, k(f))); return c; };
    const toes = (c, f) => { const w = pose(rest, c.rot.map(r => r[f]), c.pel[f]); return ['L', 'R'].map(s => new Vector3().setFromMatrixPosition(w[JOINTS.indexOf(`Bip01 ${s} Toe0`)])); };
    // The foot on the ground (low and slow: the other one may swing low past it) stays where it is: the hips give way by what it would slide, back to zero over the cycle.
    const plant = (c, step) => { for (let round = 0; round < 4; round++) {
        const T = Array.from({length: c.n + 1}, (_, f) => toes(c, f)), e = [];
        for (let f = 0; f < c.n; f++) { let x = 0, z = 0, w = 0; for (const k of [0, 1]) { const a = T[f][k], b = T[f + 1][k]; if (Math.max(a.y, b.y) > stand + .02 || Math.hypot(b.x - a.x, b.z - a.z + step) > .45 * step) continue; w++; x += b.x - a.x; z += b.z - a.z + step; } e.push(w ? [x / w, z / w] : [0, 0]); }
        const mean = [0, 1].map(k => e.reduce((s, v) => s + v[k], 0) / c.n), at = [0, 0], off = [[0, 0], ...e.map(v => [0, 1].map(k => at[k] += v[k] - mean[k]))], mid = [0, 1].map(k => off.slice(0, -1).reduce((s, v) => s + v[k], 0) / c.n);
        c.pel.forEach((p, f) => { p.x -= off[f][0] - mid[0]; p.z -= off[f][1] - mid[1]; });
    } return c; };
    const clips = {};
    for (const [name, how] of Object.entries(CLIPS)) {
        let c = sample(how.from || how.file), travel = null, turn = null; const at0 = c.pel[0].clone();
        if (how.kind === 'loop') {               // the window whose ends fit best
            let best = [1e9]; const lo = Math.round(how.s[0] * FINE), hi = Math.round(how.s[1] * FINE); if (c.n > lo) for (let a = 0; a + lo <= c.n; a += 3) for (let b = a + lo; b <= Math.min(c.n, a + hi); b += 3) { const g = gap(c, a, b) + (how.near ? 1.5 * gap(c, a, 0) : 0); if (g < best[0]) best = [g, a, b]; }
            if (best[0] < 1e9) c = cut(c, best[1], best[2]); close(c, 14); const m = c.pel.slice(0, -1).reduce((s, v) => s.add(v), new Vector3()).divideScalar(c.n); if (how.sit) c.pel.forEach(v => { v.x -= m.x; v.z -= m.z; }); else c.pel.forEach(v => { v.x -= at0.x; v.z -= at0.z; });
        } else if (how.kind === 'gait') {
            const a = c.pel[0].clone(), b = c.pel[c.n].clone(), l = Math.hypot(b.x - a.x, b.z - a.z);
            c.pel.forEach((v, f) => { v.x -= a.x + (b.x - a.x) * f / c.n; v.z -= a.z + (b.z - a.z) * f / c.n; }); for (const k of ['x', 'z']) { const m = c.pel.slice(0, -1).reduce((s, v) => s + v[k], 0) / c.n; c.pel.forEach(v => { v[k] -= m; }); }
            close(c, c.n); plant(c, l / c.n); travel = Array.from({length: c.n + 1}, (_, f) => l * f / c.n);
        } else if (how.kind === 'go') {          // forward motion of the body, smooth and never backwards; what is left is sway
            const z = c.pel.map(p => p.z - at0.z), r = 5; travel = z.map((_, f) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.min(c.n, Math.max(0, f + k)); s += z[g]; w++; } return s / w; }); const t0 = travel[0]; travel = travel.map(v => v - t0); for (let f = 1; f <= c.n; f++) travel[f] = Math.max(travel[f], travel[f - 1]);
            c.pel.forEach((p, f) => { p.x -= at0.x; p.z = z[f] - travel[f]; });
        } else if (how.kind === 'turn') {        // the heading of the hips
            const F = new Vector3(), yaw = c.rot[0].map(q => { F.set(0, 0, 1).applyQuaternion(q.clone().multiply(rest[0].q.clone().invert())); return Math.atan2(F.x, F.z); }); for (let f = 1; f <= c.n; f++) { while (yaw[f] - yaw[f - 1] > Math.PI) yaw[f] -= 2 * Math.PI; while (yaw[f] - yaw[f - 1] < -Math.PI) yaw[f] += 2 * Math.PI; }
            const y0 = yaw[0]; turn = yaw.map((_, f) => { let s = 0; for (let k = -4; k <= 4; k++) s += yaw[Math.min(c.n, Math.max(0, f + k))]; return s / 9 - y0; }); const e = turn[c.n], a = turn[0]; turn = turn.map((v, f) => v - a * (1 - f / c.n) - 0 * e);
            c.pel.forEach((p, f) => { const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -turn[f]); p.x -= at0.x; p.z -= at0.z; p.applyQuaternion(q); c.rot[0][f].premultiply(q); });
        }
        const fps = how.fine ? FINE : COARSE, every = FINE / fps, n = Math.max(1, Math.round(c.n / every)), pick = f => Math.min(c.n, Math.round(f * c.n / n));
        clips[name] = {n, fps: n / (c.n / FINE), loop: how.kind === 'loop' || how.kind === 'gait', rot: c.rot, pel: c.pel, pick, travel: travel && Array.from({length: n + 1}, (_, f) => +travel[pick(f)].toFixed(4)), turn: turn && Array.from({length: n + 1}, (_, f) => +turn[pick(f)].toFixed(4))};
    }
    sexes[sex] = {clips, height, rest};
}
{   // file: u32 length of the JSON, JSON, then int16: per clip and frame 34 quaternions and the pelvis (metres / 2 at full scale)
    const head = {joints: JOINTS.length, parent: PARENT, sexes: {}}, parts = []; let at = 0;
    for (const [sex, s] of Object.entries(sexes)) {
        const H = head.sexes[sex] = {height: +s.height.toFixed(4), clips: {}};
        for (const [name, c] of Object.entries(s.clips)) {
            const W = JOINTS.length * 4 + 3, a = new Int16Array((c.n + 1) * W);
            for (let f = 0; f <= c.n; f++) { const g = c.pick(f); JOINTS.forEach((_, i) => { const q = c.rot[i][g].normalize(); if (f && q.dot(c.rot[i][c.pick(f - 1)]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray().forEach((v, k) => { a[f * W + i * 4 + k] = Math.round(v * 32767); }); }); c.pel[g].toArray().forEach((v, k) => { a[f * W + W - 3 + k] = Math.round(v / 2 * 32767); }); }
            H.clips[name] = {at, n: c.n, fps: +c.fps.toFixed(4), loop: c.loop, ...(c.travel ? {travel: c.travel} : {}), ...(c.turn ? {turn: c.turn} : {})}; at += a.length; parts.push(a);
        }
    }
    let json = JSON.stringify(head); while ((4 + json.length) % 4) json += ' ';
    writeFileSync(join(OUT, 'clips.bin'), Buffer.concat([Buffer.from(Uint32Array.of(json.length).buffer), Buffer.from(json), ...parts.map(p => Buffer.from(p.buffer))]));
    console.log('clips.bin', statSync(join(OUT, 'clips.bin')).size, JSON.stringify(Object.fromEntries(Object.entries(head.sexes).map(([k, s]) => [k, Object.fromEntries(Object.entries(s.clips).map(([n, c]) => [n, [+(c.n / c.fps).toFixed(2), c.travel ? +(c.travel.at(-1) / (c.n / c.fps)).toFixed(2) : c.turn ? +c.turn.at(-1).toFixed(2) : '']]))]))));
}

// ------------------------------------------------------------------------------------------------ people
const lum = (r, g, b) => .3 * r + .59 * g + .11 * b, median = a => { a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
for (const [id, who] of Object.entries(CAST)) {
    if (only && !only.includes(id)) continue;
    const doc = await io.read(member('high.zip', id + '.high.glb')), sk = skeleton(doc), rest = restOf(sk), e = [];
    const parts = [];
    for (const n of doc.getRoot().listNodes()) for (const prim of n.getMesh()?.listPrimitives() || []) {
        const name = prim.getMaterial().getName().replace(/^[mf]\d+_/, ''), kind = /body/.test(name) ? 'body' : /head/.test(name) ? 'head' : /opacity|keffiyeh|hat|helmet/.test(name) ? 'extra' : null;
        if (!kind || who.skip?.includes(name)) continue;
        parts.push({prim, skin: n.getSkin(), kind, name, tex: prim.getMaterial().getBaseColorTexture()});
    }
    parts.sort((a, b) => ['body', 'head', 'extra'].indexOf(a.kind) - ['body', 'head', 'extra'].indexOf(b.kind));
    if (parts.length > 3 || parts[0].kind !== 'body' || parts[1].kind !== 'head') throw Error(id + ' parts ' + parts.map(p => p.name));
    const rects = parts.map(p => ATLAS[p.kind === 'head' && parts.length < 3 ? 'wide' : p.kind]);

    // ---- geometry: one vertex buffer
    const V = {position: [], normal: [], uv: [], joints: [], weights: [], blink: []}, index = [], ranges = []; let lowest = 1e9, highest = -1e9;
    parts.forEach((p, pi) => {
        const {prim, skin} = p, inv = skin.getInverseBindMatrices(), W = new Matrix4(), m = new Matrix4(), base = V.position.length / 3, get = n => prim.getAttribute(n), count = get('POSITION').getCount();
        // The release folds the dequantisation of each mesh into its inverse bind matrices (see build_hero.mjs).
        skin.listJoints().forEach((j, i) => { m.multiplyMatrices(sk.worldOf(j), m.fromArray(inv.getElement(i, e))); if (!i) W.copy(m); });
        const map = skin.listJoints().map(j => sk.into(j)), names = prim.listTargets().length ? prim.listParents().find(x => x.propertyType === 'Mesh').getExtras().targetNames : [], lids = ['AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight'].map(n => prim.listTargets()[names.indexOf(n)]?.getAttribute('POSITION')).filter(Boolean);
        const [rx, ry, rw, rh] = rects[pi], pad = 3, v = new Vector3();
        for (let i = 0; i < count; i++) {
            v.fromArray(get('POSITION').getElement(i, e)).applyMatrix4(W); V.position.push(v.x, v.y, v.z); lowest = Math.min(lowest, v.y); highest = Math.max(highest, v.y);
            V.normal.push(...v.fromArray(get('NORMAL').getElement(i, e)).normalize().toArray());
            const uv = get('TEXCOORD_0').getElement(i, e); V.uv.push((rx + pad + Math.min(1, Math.max(0, uv[0])) * (rw - 2 * pad)) / SIZE, (ry + pad + Math.min(1, Math.max(0, uv[1])) * (rh - 2 * pad)) / SIZE);
            const w = get('WEIGHTS_0').getElement(i, []), j = get('JOINTS_0').getElement(i, []), sum = new Map(); w.forEach((x, k) => { if (x > 0) sum.set(map[j[k]], (sum.get(map[j[k]]) || 0) + x); });
            const l = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((s, x) => s + x[1], 0), q = l.map(x => Math.round(x[1] / t * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0);
            for (let k = 0; k < 4; k++) { V.joints.push(l[k] && q[k] ? l[k][0] : 0); V.weights.push(l[k] ? q[k] : 0); }
            V.blink.push(lids.reduce((s, t) => s + t.getElement(i, e)[1], 0) * W.elements[5]);
        }
        const from = index.length; for (const i of prim.getIndices().getArray()) index.push(base + i); ranges.push([from, index.length]);
    });
    let count = V.position.length / 3;
    // Lighter forms are index lists over the same vertices: hair apart from the rest, so that nobody goes bald.
    const attr = new Float32Array(count * 5); for (let i = 0; i < count; i++) { attr.set(V.normal.slice(3 * i, 3 * i + 3), 5 * i); attr.set(V.uv.slice(2 * i, 2 * i + 2), 5 * i + 3); }
    const pos = new Float32Array(V.position), thin = target => {
        const out = [], total = index.length / 3; ranges.forEach(([a, b], k) => { let list = index.slice(a, b); if (k === 1) list = list.filter((_, i) => { const v = list[i - i % 3], u = (V.uv[2 * v] * SIZE - rects[1][0]) / rects[1][2], w = (V.uv[2 * v + 1] * SIZE - rects[1][1]) / rects[1][3]; return !(u < .165 && w > .66); }); // no gums and teeth in the light forms: they came through the lips
            const src = new Uint32Array(list), share = (target < 2000 ? [.42, .43, .15] : [.52, .33, .15])[k] / (ranges.length < 3 ? .85 : 1), want = Math.min(src.length, 3 * Math.round(Math.max(target * share, k === 2 ? Math.min(src.length / 3, target * .12) : 0))); void total;
            const [r] = MeshoptSimplifier.simplifyWithAttributes(src, pos, 3, attr, 5, k === 1 ? [.4, .4, .4, 1.6, 1.6] : [.25, .25, .25, .6, .6], null, want, 1, []); out.push(...r); }); return out;
    };
    const lods = [index.length > 29400 ? thin(9800) : index, thin(3800), thin(1750)];
    // The telephone: a small box in the hand, the last 12 triangles of the first two lists, drawn only while somebody uses it.
    const dark = [0, 0], phone = (() => { const J = n => new Vector3().setFromMatrixPosition(rest[JOINTS.indexOf('Bip01 R ' + n)].w), h = J('Hand'), along = J('Finger2').sub(h).normalize(), thumb = J('Finger01').sub(h), out = new Vector3().crossVectors(along, thumb).normalize(), side = new Vector3().crossVectors(out, along).normalize(), palm = thumb.clone().sub(along.clone().multiplyScalar(thumb.dot(along))).dot(side) > 0 ? 1 : -1, from = V.position.length / 3, list = [];
        const mid = h.clone().addScaledVector(along, .085).addScaledVector(out, PHONE.out * (who.sex === 'm' ? 1 : .9)).addScaledVector(side, palm * .015), hand = JOINTS.indexOf('Bip01 R Hand');
        for (let f = 0; f < 6; f++) { const axis = [along, side, out], half = [.07, .035, .0045], a = f >> 1, sgn = f & 1 ? 1 : -1, b = (a + 1) % 3, c = (a + 2) % 3, at = V.position.length / 3; for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = mid.clone().addScaledVector(axis[a], half[a] * sgn).addScaledVector(axis[b], half[b] * u).addScaledVector(axis[c], half[c] * w); V.position.push(...p.toArray()); V.normal.push(...axis[a].clone().multiplyScalar(sgn).toArray()); V.uv.push(...dark); V.joints.push(hand, 0, 0, 0); V.weights.push(255, 0, 0, 0); V.blink.push(0); } list.push(at, at + 1, at + 2, at, at + 2, at + 3); } return {list, from}; })();

    // ---- textures
    const layers = [], raw = [];
    for (let k = 0; k < parts.length; k++) { const {data, info} = await sharp(parts[k].tex.getImage()).ensureAlpha().raw().toBuffer({resolveWithObject: true}); raw.push({data, w: info.width, h: info.height}); }
    for (const [part, x0, y0, x1, y1, dx, dy] of who.paint || []) { // brand marks: covered with the clean cloth (dx, dy) away, in thousandths of the source
        const t = raw[parts.findIndex(p => p.kind === part)], sx = t.w / 1000, sy = t.h / 1000, src = Buffer.from(t.data), X0 = Math.round(x0 * sx), X1 = Math.round(x1 * sx), Y0 = Math.round(y0 * sy), Y1 = Math.round(y1 * sy), soft = 10 * sx;
        for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const d = Math.min(x - X0, X1 - x, y - Y0, Y1 - y), a = Math.min(1, d / soft), i = (y * t.w + x) * 4, j = (Math.round(y + dy * sy) * t.w + Math.round(x + dx * sx)) * 4; for (let c = 0; c < 3; c++) t.data[i + c] = Math.round(src[i + c] * (1 - a) + src[j + c] * a); }
    }
    raw.forEach((t, k) => { if (parts[k].kind !== 'extra') { for (let i = 3; i < t.data.length; i += 4) t.data[i] = 255; return; }
        const c = [0, 0, 0]; let n = 0; for (let i = 0; i < t.data.length; i += 4) if (t.data[i + 3] > 128) { n++; for (let q = 0; q < 3; q++) c[q] += t.data[i + q]; }
        for (let i = 0; i < t.data.length; i += 4) { const a = t.data[i + 3] / 255; if (a < .5) for (let q = 0; q < 3; q++) t.data[i + q] = Math.round(t.data[i + q] * a * 2 + c[q] / n * (1 - a * 2)); } });
    const canvas = Buffer.alloc(SIZE * SIZE * 4, 255);
    for (let k = 0; k < parts.length; k++) { const t = raw[k], [x, y, w, h] = rects[k], plane = async ch => sharp(Buffer.from(ch === 4 ? t.data.filter((_, i) => i % 4 === 3) : t.data.filter((_, i) => i % 4 !== 3)), {raw: {width: t.w, height: t.h, channels: ch === 4 ? 1 : 3}}).resize(w, h, {fit: 'fill', kernel: 'lanczos3'}).raw().toBuffer({resolveWithObject: true}), rgb = await plane(3), al = await plane(4);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((y + j) * SIZE + x + i) * 4, s = j * w + i; for (let c = 0; c < 3; c++) canvas[o + c] = rgb.data[s * 3 + c]; canvas[o + 3] = al.data[s * al.info.channels]; } }
    layers.length = 0;

    { let best = 1e9; for (let y = 4; y < SIZE - 4; y += 4) for (let x = 4; x < SIZE - 4; x += 4) { let l = 0; for (const [i, j] of [[0, 0], [3, 0], [0, 3], [-3, 0], [0, -3]]) { const o = ((y + j) * SIZE + x + i) * 4; l += canvas[o + 3] < 250 ? 999 : Math.abs(lum(canvas[o], canvas[o + 1], canvas[o + 2]) - 14); } if (l < best) { best = l; dark[0] = (x + .5) / SIZE; dark[1] = (y + .5) / SIZE; } } for (let i = phone.from; i < V.position.length / 3; i++) { V.uv[2 * i] = dark[0]; V.uv[2 * i + 1] = dark[1]; } count = V.position.length / 3; for (const k of [0, 1]) lods[k].push(...phone.list); }

    // ---- masks: which texels are cloth. Every triangle of the body writes the region of its bones; the colour decides about skin.
    const M = SIZE / 2, region = new Uint8Array(M * M), px = (u, v) => { const x = Math.min(SIZE - 1, Math.round(u * SIZE)), y = Math.min(SIZE - 1, Math.round(v * SIZE)), o = (y * SIZE + x) * 4; return [canvas[o], canvas[o + 1], canvas[o + 2]]; };
    const group = JOINTS.map(j => /Hand|Finger/.test(j) ? 3 : /Head|Neck/.test(j) ? 4 : /Foot|Toe/.test(j) ? 5 : /Thigh|Calf/.test(j) ? 2 : /Pelvis/.test(j) ? 6 : 1), hipY = rest[0].w.elements[13], waist = hipY + (who.waist ?? .04);
    const paintTri = (a, b, c, r) => { const X = [a, b, c].map(i => V.uv[2 * i] * M), Y = [a, b, c].map(i => V.uv[2 * i + 1] * M), d = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (!d) return;
        for (let y = Math.floor(Math.min(...Y) - 1); y <= Math.max(...Y) + 1; y++) for (let x = Math.floor(Math.min(...X) - 1); x <= Math.max(...X) + 1; x++) { const u = ((x + .5 - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y + .5 - Y[0])) / d, v = ((X[1] - X[0]) * (y + .5 - Y[0]) - (x + .5 - X[0]) * (Y[1] - Y[0])) / d, m = -.12; if (u >= m && v >= m && u + v <= 1 - m && x >= 0 && y >= 0 && x < M && y < M) region[y * M + x] = r; } };
    // A patch of the texture (triangles that share texels) is one piece of clothing: most of its bones say which. 1 upper cloth, 2 lower, 9 never.
    const root1 = new Map(), find = i => { let r = i; while (root1.has(r) && root1.get(r) !== r) r = root1.get(r); return r; }, keyOf = i => Math.round(V.uv[2 * i] * 8192) * 16384 + Math.round(V.uv[2 * i + 1] * 8192), votes = new Map(), arms = JOINTS.map(j => /UpperArm|Forearm/.test(j)), tris = [];
    for (let t = ranges[0][0]; t < ranges[0][1]; t += 3) { const k = [0, 1, 2].map(q => { const v = keyOf(index[t + q]); if (!root1.has(v)) root1.set(v, v); return v; }); for (const q of [1, 2]) { const x = find(k[0]), y = find(k[q]); if (x !== y) root1.set(y, x); } tris.push([t, k[0]]); }
    const seen = t => { const T = [index[t], index[t + 1], index[t + 2]], y = T.reduce((s, i) => s + V.position[3 * i + 1], 0) / 3; return [T, V.joints[4 * T[0]], y]; };
    for (const [t, k] of tris) { const [, j, y] = seen(t), g = group[j], c = g === 3 ? 3 : g === 5 ? 4 : g === 1 || g === 4 || y > waist ? 1 : 2, r = find(k); if (!votes.has(r)) votes.set(r, [0, 0, 0, 0, 0]); votes.get(r)[c]++; }
    for (const [t, k] of tris) { const [T, j, y] = seen(t), v = votes.get(find(k)), c = v.indexOf(Math.max(...v)); paintTri(...T, c > 2 || who.hem && y < who.hem || who.top === false && y > waist || who.arms === false && arms[j] ? 9 : who.regions || c); }
    for (let round = 0; round < 6; round++) { const old = region.slice(); for (let y = 1; y < M - 1; y++) for (let x = 1; x < M - 1; x++) { const i = y * M + x; if (!old[i]) region[i] = old[i - 1] || old[i + 1] || old[i - M] || old[i + M]; } }
    const Y3 = (r, g, b) => { const l = lum(r, g, b); return [l, (b - l) * .56, (r - l) * .71]; }, tex = i => { const x = i % M, y = (i - x) / M, o = (y * 2 * SIZE + x * 2) * 4; return Y3(canvas[o], canvas[o + 1], canvas[o + 2]); };
    const far = (a, b) => Math.hypot((a[0] - b[0]) * .35, (a[1] - b[1]) * 1.6, (a[2] - b[2]) * 1.6), limit = who.skin ?? 11, handA = [[], [], []];
    for (let t = ranges[0][0]; t < ranges[0][1]; t += 3) if (group[V.joints[4 * index[t]]] === 3) { const u = [0, 1].map(q => (V.uv[2 * index[t] + q] + V.uv[2 * index[t + 1] + q] + V.uv[2 * index[t + 2] + q]) / 3); Y3(...px(...u)).forEach((v, k) => handA[k].push(v)); }
    const skin = handA.map(median), isSkin = c => limit && Math.hypot((c[1] - skin[1]) * 1.6, (c[2] - skin[2]) * 1.6) < limit && Math.abs(c[0] - skin[0]) < 75;
    const tone = r => { const a = [[], [], []]; for (let i = 0; i < region.length; i++) if (region[i] === r) { const c = tex(i); if (!isSkin(c)) c.forEach((v, k) => a[k].push(v)); } return a.map(median); };
    const cloth = [tone(1), tone(2)], mask = Buffer.alloc(M * M * 3), sum = [[0, 0, 0, 0], [0, 0, 0, 0]];
    for (let i = 0; i < region.length; i++) {
        const r = region[i]; if (r !== 1 && r !== 2) continue; const c = tex(i);
        if (isSkin(c) || !who.all && cloth[r - 1][0] < 80 && c[0] > cloth[r - 1][0] + 75) continue; // skin; the white shirt under a dark jacket
        mask[3 * i + r - 1] = 255; const x = i % M, y = (i - x) / M, o = (y * 2 * SIZE + x * 2) * 4, s = sum[r - 1]; for (let k = 0; k < 3; k++) s[k] += (canvas[o + k] / 255) ** 2.2; s[3]++;
    }
    // Specks out, edges soft: a median, then the resize.
    const clean = await sharp(mask, {raw: {width: M, height: M, channels: 3}}).median(5).resize(256, 256, {kernel: 'cubic'}).raw().toBuffer();
    writeFileSync(join(OUT, 'cast', id + '.mask.webp'), await sharp(clean, {raw: {width: 256, height: 256, channels: 3}}).webp({quality: 60, effort: 6}).toBuffer());
    writeFileSync(join(OUT, 'cast', id + '.webp'), await sharp(canvas, {raw: {width: SIZE, height: SIZE, channels: 4}}).webp({quality: 80, alphaQuality: 80, effort: 6, smartSubsample: true}).toBuffer());

    // ---- the soles in every clip: how far this body must be lifted (its legs differ from the skeleton of the clips)
    const set = sexes[who.sex], k = rest[0].t.y / set.height, inv = rest.map(r => r.w.clone().invert()), soles = [], seat = [];
    for (let i = 0; i < count; i++) { const g = group[V.joints[4 * i]]; if (g === 5) soles.push(i); else if (V.position[3 * i + 1] < hipY + .02 && V.position[3 * i + 1] > hipY - .25 && V.position[3 * i + 2] < 0) seat.push(i); }
    const lift = {}, sit = {}, v = new Vector3(), w = new Vector3(), at = (B, i) => { w.set(0, 0, 0); for (let q = 0; q < 4; q++) { const x = V.weights[4 * i + q] / 255; if (x) w.addScaledVector(v.fromArray(V.position, 3 * i).applyMatrix4(B[V.joints[4 * i + q]]), x); } return w; };
    for (const [name, c] of Object.entries(set.clips)) {
        const lows = [], seats = []; for (let f = 0; f <= c.n; f += CLIPS[name].fine ? 1 : 6) { const g = c.pick(f), B = pose(rest, c.rot.map(r => r[g]), c.pel[g].clone().multiplyScalar(k)).map((m, i) => m.multiply(inv[i])); let y = 1e9; for (const i of soles) y = Math.min(y, at(B, i).y); lows.push(y); if (CLIPS[name].sit) { let b = 1e9; for (const i of seat) b = Math.min(b, at(B, i).y); seats.push(b); } }
        lift[name] = +(-median(lows)).toFixed(4); if (seats.length) sit[name] = +median(seats).toFixed(4);
    }
    // ---- file: u32 length of the JSON, JSON, then the vertex arrays and the three index lists
    const A = [new Int16Array(count * 4), new Int8Array(count * 4), new Uint16Array(count * 2), new Uint8Array(V.joints), new Uint8Array(V.weights)];
    for (let i = 0; i < count; i++) { for (let q = 0; q < 3; q++) { A[0][4 * i + q] = Math.round(V.position[3 * i + q] / POS * 32767); A[1][4 * i + q] = Math.round(V.normal[3 * i + q] * 127); } A[0][4 * i + 3] = Math.round(V.blink[i] / POS * 32767); A[2][2 * i] = Math.round(V.uv[2 * i] * 65535); A[2][2 * i + 1] = Math.round(V.uv[2 * i + 1] * 65535); }
    const mean = sum.map(s => s[3] > 400 ? [0, 1, 2].map(q => +(s[q] / s[3]).toFixed(4)) : null), share = sum.map(s => +(s[3] / region.length).toFixed(3));
    const head = {id, sex: who.sex, count, lods: lods.map(l => l.length), phone: phone.list.length, height: +(highest - lowest).toFixed(3), scale: +k.toFixed(5), lift, sit, mean, joints: rest.map(r => [...r.t.toArray(), ...r.q.toArray()].map(x => +x.toFixed(5))), bind: rest.map(r => r.w.clone().invert().elements.map(x => +x.toFixed(5)))};
    let json = JSON.stringify(head); while ((4 + json.length) % 4) json += ' ';
    writeFileSync(join(OUT, 'cast', id + '.bin'), Buffer.concat([Buffer.from(Uint32Array.of(json.length).buffer), Buffer.from(json), ...A.map(a => Buffer.from(a.buffer)), ...lods.map(l => Buffer.from(new Uint16Array(l.length & 1 ? [...l, 0] : l).buffer))]));
    const size = x => statSync(join(OUT, 'cast', id + x)).size; console.log(id, size('.bin'), size('.webp'), size('.mask.webp'), 'tri', lods.map(l => l.length / 3).join('/'), 'v', count, 'h', head.height, 'lift', lift.walk, lift.idle, 'seat', sit.sit, 'cloth', share.join('/'));
}
