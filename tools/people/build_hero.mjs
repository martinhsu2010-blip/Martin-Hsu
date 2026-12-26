// T-041 stage 1: the player character. Male_Adult_07 of the Rocketbox `high` level (2048 px sources, 7,588 triangles) becomes
// models/people/hero.glb: two draws (body; head with alpha-tested hair), 1024 px textures, seven face shapes, seven clips.
//
//   cd tools/people && npm install && python3 -m pip install bpy==5.3.1
//   node build_hero.mjs [--cache DIR] [--out FILE]
//
// The file needs no decoder in the game: no meshopt, no Draco, only WebP textures and plain glTF accessors.
import {execFileSync} from 'node:child_process';
import {appendFileSync, copyFileSync, mkdirSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
import {Matrix4, Quaternion, Vector3} from '../../libs/three/build/three.module.js';
import {RELEASE, UPSTREAM, sources} from './sources.mjs';
import {appendJumpClips} from './jump_clips.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
const arg = (name, value) => { const i = process.argv.indexOf(name); return i < 0 ? value : process.argv[i + 1]; };
const cache = resolve(arg('--cache', join(tmpdir(), 'vh-people'))), OUT = resolve(arg('--out', join(root, 'models/people/hero.glb')));

const FPS = 30, SIZE = 1024;
const GAME_SCALE = 1.02;                         // attachGLTF() scales every character by this
const HEIGHT = 1.82;                             // metres in the game, standing
const WALK = 1.7, RUN = 6.6;                     // m/s at time scale 1, the numbers blendLocomotion() divides by
const SHAPES = ['AK_01_BrowDownLeft', 'AK_02_BrowDownRight', 'AK_03_BrowInnerUp', 'AK_04_BrowOuterUpLeft',
    'AK_05_BrowOuterUpRight', 'AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight'];
const BLINK = [5, 6];

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const src = sources(cache);
const avatar = await io.read(src['Male_Adult_07.high.glb']);
const clips = {};
const readClips = async file => { for (const a of (await io.read(file)).getRoot().listAnimations()) clips[a.getName()] = a; };
await readClips(src['rocketbox-anims-male.glb']);
for (const n of Object.keys(src)) if (n.startsWith('m_') && src[n].endsWith('.glb')) await readClips(src[n]);

// ------------------------------------------------------------------------------------------------ skeleton
const nodes = avatar.getRoot().listNodes(), byName = new Map(nodes.map(n => [n.getName(), n]));
const world = new Map(), worldOf = n => {
    if (!world.has(n)) {
        const p = n.getParentNode(), m = new Matrix4().fromArray(n.getMatrix());
        world.set(n, p ? worldOf(p).clone().multiply(m) : m);
    }
    return world.get(n);
};
const joints = avatar.getRoot().listSkins()[0].listJoints(), jointIndex = new Map(joints.map((j, i) => [j.getName(), i]));

// ------------------------------------------------------------------------------------------------ geometry
// The release folds each mesh's dequantisation into its inverse bind matrices: joint world × inverse bind is that one
// transform, the same for every joint. Taken out again, both meshes are in metres and share one skin.
function part(prim, skin) {
    const inv = skin.getInverseBindMatrices(), Q = new Matrix4(), m = new Matrix4(), e = [];
    skin.listJoints().forEach((j, i) => {
        m.multiplyMatrices(worldOf(j), m.fromArray(inv.getElement(i, e)));
        if (!i) Q.copy(m);
        else if (m.elements.some((v, k) => Math.abs(v - Q.elements[k]) > 2e-4)) throw Error('the rest pose is not the bind pose: ' + j.getName());
    });
    const s = Q.elements[0], p = new Vector3(), get = n => prim.getAttribute(n), count = get('POSITION').getCount();
    const out = {count, position: [], normal: [], uv: [], joints: [], weights: [], index: [...prim.getIndices().getArray()], shapes: []};
    const map = skin.listJoints().map(j => jointIndex.get(j.getName()));
    for (let i = 0; i < count; i++) {
        out.position.push(...p.fromArray(get('POSITION').getElement(i, e)).applyMatrix4(Q).toArray());
        out.normal.push(...p.fromArray(get('NORMAL').getElement(i, e)).normalize().toArray());
        out.uv.push(...get('TEXCOORD_0').getElement(i, e).slice(0, 2));
        const w = get('WEIGHTS_0').getElement(i, []), j = get('JOINTS_0').getElement(i, []), q = w.map(v => Math.round(v * 255));
        q[q.indexOf(Math.max(...q))] += 255 - q.reduce((a, b) => a + b);
        out.weights.push(...q); out.joints.push(...j.map((v, k) => q[k] ? map[v] : 0));
    }
    const names = prim.listTargets().length ? prim.listParents().find(x => x.propertyType === 'Mesh').getExtras().targetNames : [];
    for (const name of SHAPES) {
        const t = prim.listTargets()[names.indexOf(name)]?.getAttribute('POSITION');
        out.shapes.push(Array.from({length: count}, (_, i) => t ? t.getElement(i, e).slice(0, 3).map(v => v * s) : [0, 0, 0]).flat());
    }
    return out;
}
const found = {};
for (const n of nodes) for (const prim of n.getMesh()?.listPrimitives() || []) found[prim.getMaterial().getName().replace('m013_', '')] = part(prim, n.getSkin());
const {body, head, opacity: hair} = found;

// ------------------------------------------------------------------------------------------------ textures
const raw = async (name, ch = 3) => {
    const t = avatar.getRoot().listTextures().find(x => x.getName() === 'm013_' + name);
    const {data, info} = await sharp(t.getImage())[ch === 4 ? 'ensureAlpha' : 'removeAlpha']().raw().toBuffer({resolveWithObject: true});
    return {data, w: info.width, h: info.height, ch};
};
const img = t => sharp(t.data, {raw: {width: t.w, height: t.h, channels: t.ch}});
const smaller = async (t, w, h = w) => ({data: await img(t).resize(w, h, {kernel: 'lanczos3'}).raw().toBuffer(), w, h, ch: t.ch});

// Marks painted out, in pixels of the 2048 px source. Leather patch on the belt: its lettering ("Fashion by ..."). Both back
// pockets: the decorative stitching, which looks like a jeans maker's. The seams of the pockets stay.
function paintOut(t) {
    const at = (x, y) => (y * t.w + x) * 3, src = Buffer.from(t.data);
    const fill = (x0, y0, x1, y1, marked, r, down) => {
        const mask = new Set();
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (marked(src, at(x, y))) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
            if (x + a >= x0 && x + a < x1 && y + b >= y0 && y + b < y1) mask.add((y + b) * t.w + x + a);
        }
        const mean = (x, y) => {                 // the cloth around a point without the mark
            const c = [0, 0, 0]; let n = 0;
            for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
                if (mask.has((y + b) * t.w + x + a) || x + a < x0 || x + a >= x1 || y + b < y0 || y + b >= y1) continue;
                n++; for (let k = 0; k < 3; k++) c[k] += src[at(x + a, y + b) + k];
            }
            return n ? c.map(v => v / n) : null;
        };
        for (const i of mask) {
            const x = i % t.w, y = (i - x) / t.w, base = mean(x, y);
            if (!base) throw Error('paint-out: nothing to fill from');
            // The weave: what the clean cloth `down` rows below differs from its own mean.
            const plain = [0, 0, 0];
            for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) for (let k = 0; k < 3; k++) plain[k] += src[at(x + a, y + down + b) + k] / 81;
            const grain = plain.map((v, k) => down ? src[at(x, y + down) + k] - v : 0);
            for (let k = 0; k < 3; k++) t.data[at(x, y) + k] = Math.max(0, Math.min(255, Math.round(base[k] + grain[k])));
        }
        return mask.size;
    };
    const dark = (s, i) => s[i] < 59, thread = (s, i) => s[i] - s[i + 2] > -22;
    return {patch: fill(152, 34, 197, 56, dark, 12, 0), left: fill(122, 116, 221, 188, thread, 12, 210), right: fill(1816, 118, 1917, 192, thread, 12, 210)};
}

// The hair cards move into the empty lower right of the head's texture: one texture, one material, one draw.
const HAIR = {x: 380, y: 744, w: 640, h: 276};   // px of 1024
const box = [1, 1, 0, 0];
for (let i = 0; i < hair.count; i++) { const u = hair.uv[2 * i], v = hair.uv[2 * i + 1]; box[0] = Math.min(box[0], u); box[1] = Math.min(box[1], v); box[2] = Math.max(box[2], u); box[3] = Math.max(box[3], v); }
if (box[0] < -.001 || box[1] < -.001 || box[2] > 1.001 || box[3] > 1.001) throw Error('hair cards wrap: ' + box);
const PAD = 4;
for (let i = 0; i < hair.count; i++) for (let k = 0; k < 2; k++) {
    const o = [HAIR.x, HAIR.y][k] + PAD, s = [HAIR.w, HAIR.h][k] - 2 * PAD;
    hair.uv[2 * i + k] = (o + (hair.uv[2 * i + k] - box[k]) / (box[k + 2] - box[k]) * s) / SIZE;
}
for (let t = 0; t < head.index.length; t += 3) {  // no triangle of the head may reach into that place
    const q = [0, 1, 2].map(k => head.index[t + k]).map(i => [head.uv[2 * i] * SIZE, head.uv[2 * i + 1] * SIZE]);
    const lo = [0, 1].map(k => Math.min(...q.map(p => p[k]))), hi = [0, 1].map(k => Math.max(...q.map(p => p[k])));
    if (hi[0] > HAIR.x - 2 && lo[0] < HAIR.x + HAIR.w && hi[1] > HAIR.y - 2 && lo[1] < HAIR.y + HAIR.h) throw Error('the head uses the place of the hair: ' + lo + ' ' + hi);
}
async function hairImage() {
    const t = await raw('opacity_color', 4), W = t.w, H = t.h;
    // Colour under the transparent pixels, so that no edge or mip level mixes black or the background in.
    const c = [0, 0, 0]; let n = 0;
    for (let i = 0; i < W * H; i++) if (t.data[4 * i + 3] > 128) { n++; for (let k = 0; k < 3; k++) c[k] += t.data[4 * i + k]; }
    for (let i = 0; i < W * H; i++) { const a = t.data[4 * i + 3] / 255; for (let k = 0; k < 3; k++) t.data[4 * i + k] = Math.round(a > .5 ? t.data[4 * i + k] : t.data[4 * i + k] * a * 2 + c[k] / n * (1 - a * 2)); }
    const x = Math.round(box[0] * W), y = Math.round(box[1] * H), rgb = {data: Buffer.alloc(W * H * 3), w: W, h: H, ch: 3}, al = {data: Buffer.alloc(W * H), w: W, h: H, ch: 1};
    for (let i = 0; i < W * H; i++) { t.data.copy(rgb.data, 3 * i, 4 * i, 4 * i + 3); al.data[i] = t.data[4 * i + 3]; }
    const cut = async q => { const r = await img(q).extract({left: x, top: y, width: Math.min(W - x, Math.round((box[2] - box[0]) * W)), height: Math.round((box[3] - box[1]) * H)})
        .resize(HAIR.w - 2 * PAD, HAIR.h - 2 * PAD, {fit: 'fill'}).raw().toBuffer({resolveWithObject: true}); return {data: r.data, ch: r.info.channels}; };
    return {rgb: await cut(rgb), alpha: await cut(al), mean: c.map(v => Math.round(v / n))};
}
async function headColour() {
    const t = await smaller(await raw('head_color'), SIZE), h = await hairImage(), out = Buffer.alloc(SIZE * SIZE * 4);
    for (let i = 0; i < SIZE * SIZE; i++) {
        const x = i % SIZE - HAIR.x, y = Math.floor(i / SIZE) - HAIR.y, inside = x >= 0 && y >= 0 && x < HAIR.w && y < HAIR.h;
        const hx = x - PAD, hy = y - PAD, w = HAIR.w - 2 * PAD, on = inside && hx >= 0 && hy >= 0 && hx < w && hy < HAIR.h - 2 * PAD, j = hy * w + hx;
        for (let k = 0; k < 3; k++) out[4 * i + k] = on ? h.rgb.data[h.rgb.ch * j + k] : inside ? h.mean[k] : t.data[3 * i + k];
        out[4 * i + 3] = on ? h.alpha.data[h.alpha.ch * j] : inside ? 0 : 255;
    }
    return {data: out, w: SIZE, h: SIZE, ch: 4};
}
const bodyColour = await raw('body_color'), painted = paintOut(bodyColour);
if (arg('--maps')) await img(bodyColour).toFile(join(arg('--maps'), 'body_painted.png'));
const flat = (t, fill) => { for (let y = Math.floor(HAIR.y * t.h / SIZE); y < t.h; y++) for (let x = Math.floor(HAIR.x * t.w / SIZE); x < t.w; x++) for (let k = 0; k < 3; k++) t.data[(y * t.w + x) * 3 + k] = fill[k]; return t; };
const normals = async name => {                  // resized as vectors: length 1 again
    const t = await smaller(await raw(name), SIZE);
    for (let i = 0; i < t.data.length; i += 3) { const v = [0, 1, 2].map(k => t.data[i + k] / 127.5 - 1), l = Math.hypot(...v) || 1; v.forEach((c, k) => { t.data[i + k] = Math.round((c / l + 1) * 127.5); }); }
    return t;
};
const webp = async (t, quality, alphaQuality) => await img(t).webp({quality, effort: 6, smartSubsample: true, exact: true, ...(alphaQuality ? {alphaQuality} : {})}).toBuffer();
const maps = {
    body_colour: await webp(await smaller(bodyColour, SIZE), 95),
    body_normal: await webp(await normals('body_normal'), 94),
    body_rough: await webp(await smaller(await raw('body_roughness'), SIZE / 2), 80),
    head_colour: await webp(await headColour(), 96, 100),
    head_normal: await webp(flat(await normals('head_normal'), [128, 128, 255]), 94),
    head_rough: await webp(flat(await smaller(await raw('head_roughness'), SIZE / 2), [255, 190, 0]), 80),
};
if (arg('--maps')) for (const [k, b] of Object.entries(maps)) writeFileSync(join(arg('--maps'), k + '.webp'), b);

// ------------------------------------------------------------------------------------------------ clips
// A clip here is one pose per frame at 30 fps: rot[bone][frame] and pel[frame], sampled from the source.
const REST = new Map(joints.map(j => [j.getName(), new Quaternion().fromArray(j.getRotation())]));
const FACE = /Eye|Jaw|Lip|Mouth|Cheek|Tongue|Brow|Nose|Masse|Caninus|Lid/i;
function sample(name) {
    const a = clips[name]; if (!a) throw Error('no clip ' + name);
    let end = 0; const at = {};
    for (const c of a.listChannels()) {
        const bone = c.getTargetNode().getName(), path = c.getTargetPath(), s = c.getSampler(), t = s.getInput().getArray();
        if (path === 'scale' || (path === 'translation' && bone !== 'Bip01 Pelvis') || !jointIndex.has(bone)) continue;
        (at[bone] ||= {})[path] = {t, v: s.getOutput()}; end = Math.max(end, t[t.length - 1]);
    }
    const N = Math.round(end * FPS), out = {n: N, rot: {}, pel: []};
    const look = (tr, f, cls, mix) => {
        const x = f / FPS, t = tr.t; let i = 0; while (i < t.length - 2 && t[i + 1] <= x) i++;
        const k = t.length < 2 ? 0 : Math.max(0, Math.min(1, (x - t[i]) / (t[i + 1] - t[i])));
        const p = new cls().fromArray(tr.v.getElement(i, [])), q = t.length < 2 ? p : new cls().fromArray(tr.v.getElement(i + 1, []));
        return p[mix](q, k);
    };
    for (const [bone, tr] of Object.entries(at)) {
        if (tr.rotation) out.rot[bone] = Array.from({length: N + 1}, (_, f) => look(tr.rotation, f, Quaternion, 'slerp').normalize());
        if (tr.translation) out.pel = Array.from({length: N + 1}, (_, f) => look(tr.translation, f, Vector3, 'lerp'));
    }
    for (const bone of Object.keys(out.rot)) if (FACE.test(bone) && !out.rot[bone].some(q => q.angleTo(out.rot[bone][0]) > .5 * Math.PI / 180)) delete out.rot[bone];
    return out;
}
const cut = (c, from, to) => ({n: to - from, pel: c.pel.slice(from, to + 1), rot: Object.fromEntries(Object.entries(c.rot).map(([b, q]) => [b, q.slice(from, to + 1)]))});
// The clips join in the same standing pose; `blend` frames of overlap take out what is left of a difference.
function join2(a, b, blend) {
    const n = a.n + b.n - blend, out = {n, rot: {}, pel: []};
    const w = f => { const k = Math.max(0, Math.min(1, (f - (a.n - blend)) / blend)); return k * k * (3 - 2 * k); };
    for (let f = 0; f <= n; f++) out.pel.push(a.pel[Math.min(f, a.n)].clone().lerp(b.pel[Math.max(0, f - a.n + blend)], w(f)));
    for (const bone of new Set([...Object.keys(a.rot), ...Object.keys(b.rot)])) {
        const p = f => a.rot[bone]?.[Math.min(f, a.n)] || REST.get(bone), q = f => b.rot[bone]?.[Math.max(0, f - a.n + blend)] || REST.get(bone);
        out.rot[bone] = Array.from({length: n + 1}, (_, f) => p(f).clone().slerp(q(f), w(f)));
    }
    return out;
}
// Last frame = first frame: the difference is spread over the last `over` frames.
function close(c, over = c.n) {
    const k = f => Math.max(0, (f - (c.n - over)) / over), I = new Quaternion();
    for (const q of Object.values(c.rot)) { const d = q[c.n].clone().invert().multiply(q[0]); q.forEach((v, f) => v.multiply(I.clone().slerp(d, k(f)))); }
    const d = c.pel[0].clone().sub(c.pel[c.n]); c.pel.forEach((v, f) => v.addScaledVector(d, k(f)));
    return c;
}
// Walk and run: the steady travel is taken out, the sway within a step stays, so the feet stand still under a body that moves
// at the clip's speed. The time is stretched to the speed the game expects.
// Toe joints of a pose, in the avatar's own metres (feet on 0, facing +Z).
const CHAIN = ['L', 'R'].map(s => { const out = []; for (let n = byName.get(`Bip01 ${s} Toe0`); n; n = n.getParentNode()) out.unshift(n); return out; });
const toes = (c, f) => CHAIN.map(chain => {
    const m = new Matrix4(), l = new Matrix4(), one = new Vector3(1, 1, 1);
    for (const n of chain) { const name = n.getName(); m.multiply(l.compose(name === 'Bip01 Pelvis' ? c.pel[f] : new Vector3().fromArray(n.getTranslation()), c.rot[name]?.[f] || REST.get(name) || new Quaternion().fromArray(n.getRotation()), one)); }
    return new Vector3().setFromMatrixPosition(m);
});
// The foot on the ground stays where it is: the hips give way by what it would slide (centimetres), back to zero over the cycle.
function plantFeet(c, step, stand) {
    for (let round = 0; round < 4; round++) {
        const P = Array.from({length: c.n + 1}, (_, f) => toes(c, f)), e = [];
        for (let f = 0; f < c.n; f++) {
            let x = 0, z = 0, w = 0;
            for (const k of [0, 1]) { const a = P[f][k], b = P[f + 1][k]; if (Math.max(a.y, b.y) > stand + .02) continue; w++; x += b.x - a.x; z += b.z - a.z + step; }
            e.push(w ? [x / w, z / w] : [0, 0]);
        }
        const mean = [0, 1].map(k => e.reduce((s, v) => s + v[k], 0) / c.n), at = [0, 0];
        const off = [[0, 0], ...e.map(v => [0, 1].map(k => at[k] += v[k] - mean[k]))], mid = [0, 1].map(k => off.slice(0, -1).reduce((s, v) => s + v[k], 0) / c.n);
        c.pel.forEach((p, f) => { p.x -= off[f][0] - mid[0]; p.z -= off[f][1] - mid[1]; });
    }
    return c;
}
function gait(name, speed, scale, plant) {
    const c = sample(name), first = c.pel[0].clone(), last = c.pel[c.n].clone(), travel = Math.hypot(last.x - first.x, last.z - first.z);
    const source = travel * scale / (c.n / FPS);
    c.pel.forEach((v, f) => { v.x -= first.x + (last.x - first.x) * f / c.n; v.z -= first.z + (last.z - first.z) * f / c.n; });
    const mean = ['x', 'z'].map(k => c.pel.slice(0, -1).reduce((s, v) => s + v[k], 0) / c.n);
    c.pel.forEach(v => { v.x -= mean[0]; v.z -= mean[1]; });
    close(c); if (plant) plantFeet(c, travel / c.n, Math.min(...toes(stand, 0).map(p => p.y)));
    c.time = source / speed; c.source = {name, speed: +source.toFixed(3), stretch: +c.time.toFixed(3)};
    return c;
}
// ---- standing height, for the scale
const bounds = p => { let lo = 1e9, hi = -1e9; for (const g of p) for (let i = 1; i < g.position.length; i += 3) { lo = Math.min(lo, g.position[i]); hi = Math.max(hi, g.position[i]); } return [lo, hi]; };
const [lo, hi] = bounds([body, head]), SCALE = HEIGHT / GAME_SCALE / (hi - lo), S = SCALE * GAME_SCALE;

const sec = s => Math.round(s * FPS), stand = sample('idle');
let idle = null;
const text = sample('phone_text'), talk = sample('talk'), shift = sample('m_idle_neutral_09');
const IDLE = [['stand', cut(stand, 0, sec(7))], ['look around', sample('idle_look_around')], ['shift weight', cut(shift, 0, sec(9))],
    ['phone', cut(text, 0, sec(5))], ['phone away', cut(text, text.n - sec(3), text.n)], ['stand', cut(shift, sec(9), shift.n)],
    ['shake a leg', sample('m_idle_shake_leg_01')], ['stand', cut(stand, sec(7), stand.n)]];
const plan = [];
for (const [what, c] of IDLE) { const from = idle ? idle.n - 12 : 0; idle = idle ? join2(idle, c, 12) : c; plan.push([what, +(from / FPS).toFixed(1), +(idle.n / FPS).toFixed(1)]); }
idle.blink = true;
const set = {
    Idle: close(idle, 6), Walk: gait('m_walk_neutral_02', WALK, S, true), Run: gait('m_run_fast_02', RUN, S),
    Phone: close(join2(cut(text, 0, sec(10)), cut(text, text.n - sec(4), text.n), 15), 6), Wave: close(sample('wave'), 6),
    Talk: close(join2(cut(talk, 0, sec(9)), cut(talk, talk.n - sec(3), talk.n), 15), 6), Look: close(sample('idle_look_around'), 6),
};

// ------------------------------------------------------------------------------------------------ write
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('Hero');
doc.getRoot().getAsset().copyright = 'Copyright (c) 2020 Microsoft. Microsoft Rocketbox, MIT License';
doc.getRoot().getAsset().generator = 'VICE HORIZON VI tools/people/build_hero.mjs';
doc.getRoot().setDefaultScene(scene);
doc.createExtension(EXTTextureWebP).setRequired(true);
const acc = (type, array, normalized = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
// Faces -Z like Soldier.glb (Rocketbox faces +Z).
const hero = doc.createNode('Hero').setRotation([0, 1, 0, 0]).setScale([SCALE, SCALE, SCALE]).setTranslation([0, -lo * SCALE, 0]);
scene.addChild(hero);
const copies = new Map(), copy = n => { const c = doc.createNode(n.getName()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); copies.set(n.getName(), c); for (const k of n.listChildren()) c.addChild(copy(k)); return c; };
let top = joints[0]; while (top.getParentNode()) top = top.getParentNode();
hero.addChild(copy(top));
const skin = doc.createSkin('Hero').setSkeleton(copies.get(top.getName()));
joints.forEach(j => skin.addJoint(copies.get(j.getName())));
skin.setInverseBindMatrices(acc('MAT4', new Float32Array(joints.flatMap(j => worldOf(j).clone().invert().elements))));

// Hair cards are seen from both sides: a second set of triangles turned round, so that the head stays one-sided.
function merged(...parts) {
    const out = {count: 0, position: [], normal: [], uv: [], joints: [], weights: [], index: [], shapes: SHAPES.map(() => [])};
    for (const [p, back] of parts) {
        const base = out.count, push = (k, v) => { for (const x of v) out[k].push(x); };
        for (const k of ['position', 'uv', 'joints', 'weights']) push(k, p[k]);
        push('normal', back ? p.normal.map(v => -v) : p.normal);
        p.shapes.forEach((s, i) => { for (const x of s) out.shapes[i].push(x); });
        for (let i = 0; i < p.index.length; i += 3) push('index', (back ? [0, 2, 1] : [0, 1, 2]).map(k => base + p.index[i + k]));
        out.count += p.count;
    }
    return out;
}
function mesh(name, g, colour, normal, rough, shapes) {
    const tex = (n, data) => doc.createTexture(n).setImage(new Uint8Array(data)).setMimeType('image/webp');
    const mat = doc.createMaterial(name).setBaseColorTexture(tex(name + '_colour', colour)).setNormalTexture(tex(name + '_normal', normal))
        .setMetallicRoughnessTexture(tex(name + '_rough', rough)).setMetallicFactor(0).setRoughnessFactor(1);
    if (shapes) mat.setAlphaMode('MASK').setAlphaCutoff(.4);
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(g.index)))
        .setAttribute('POSITION', acc('VEC3', new Float32Array(g.position))).setAttribute('NORMAL', acc('VEC3', new Float32Array(g.normal)))
        .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(g.uv))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(g.joints)))
        .setAttribute('WEIGHTS_0', acc('VEC4', new Uint8Array(g.weights), true));
    const m = doc.createMesh(name).addPrimitive(prim), node = doc.createNode(name).setMesh(m).setSkin(skin);
    if (shapes) {
        g.shapes.forEach((s, i) => prim.addTarget(doc.createPrimitiveTarget(SHAPES[i]).setAttribute('POSITION', acc('VEC3', new Float32Array(s.map(v => Math.abs(v) < 1e-5 ? 0 : v))).setSparse(true))));
        m.setWeights(SHAPES.map(() => 0)).setExtras({targetNames: SHAPES});
        node.setWeights(SHAPES.map(() => 0));
    }
    hero.addChild(node);
    return node;
}
mesh('Body', body, maps.body_colour, maps.body_normal, maps.body_rough, false);
const face = mesh('Head', merged([head], [hair], [hair, true]), maps.head_colour, maps.head_normal, maps.head_rough, true);

// Keys that a straight line between their neighbours replaces within `tol` are left out.
function keys(n, off, tol) {
    const keep = new Set([0, n]), stack = [[0, n]];
    while (stack.length) {
        const [a, b] = stack.pop(); let worst = tol, at = -1;
        for (let f = a + 1; f < b; f++) { const d = off(a, b, f); if (d > worst) { worst = d; at = f; } }
        if (at > 0) { keep.add(at); stack.push([a, at], [at, b]); }
    }
    return [...keep].sort((x, y) => x - y);
}
const RAD = Math.PI / 180, report = {};
const times = new Map(), input = t => { const k = t.join(); if (!times.has(k)) times.set(k, acc('SCALAR', new Float32Array(t))); return times.get(k); };
for (const [name, c] of Object.entries(set)) {
    const anim = doc.createAnimation(name), time = c.time || 1, q = new Quaternion(), v = new Vector3(); let kept = 0;
    const add = (node, path, frames, out) => {
        const s = doc.createAnimationSampler().setInput(input(frames.map(f => +(f / FPS * time).toFixed(5)))).setOutput(out).setInterpolation('LINEAR');
        anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s)); kept += frames.length;
    };
    for (const [bone, r] of Object.entries(c.rot)) {
        for (let f = 1; f <= c.n; f++) if (r[f].dot(r[f - 1]) < 0) r[f].set(-r[f].x, -r[f].y, -r[f].z, -r[f].w);
        const tol = (/Pelvis|Thigh|Calf|Foot|Toe|Spine/.test(bone) ? .06 : /Finger/.test(bone) ? .5 : .15) * RAD;
        let fr = keys(c.n, (a, b, f) => q.copy(r[a]).slerp(r[b], (f - a) / (b - a)).angleTo(r[f]), tol);
        if (fr.length === 2 && r[0].angleTo(r[c.n]) < 1e-4) fr = [0];
        add(copies.get(bone), 'rotation', fr, acc('VEC4', new Int16Array(fr.flatMap(f => r[f].normalize().toArray().map(x => Math.round(x * 32767)))), true));
    }
    const fr = keys(c.n, (a, b, f) => v.copy(c.pel[a]).lerp(c.pel[b], (f - a) / (b - a)).distanceTo(c.pel[f]), 5e-4);
    add(copies.get('Bip01 Pelvis'), 'translation', fr, acc('VEC3', new Float32Array(fr.flatMap(f => c.pel[f].toArray()))));
    if (c.blink) {                               // eyes shut within 0.1 s, open again within 0.17 s, every 2.5 to 5.5 s
        const at = [], shut = []; let t = 1.4, s = 7;
        while (t < c.n / FPS - 1) { const f = sec(t); at.push(f, f + 3, f + 4, f + 9); shut.push(0, 1, 1, 0); s = s * 16807 % 2147483647; t += 2.5 + 3 * s / 2147483647; }
        at.unshift(0); shut.unshift(0); at.push(c.n); shut.push(0);
        add(face, 'weights', at, acc('SCALAR', new Float32Array(shut.flatMap(w => SHAPES.map((_, i) => BLINK.includes(i) ? w : 0)))));
    }
    report[name] = {seconds: +(c.n / FPS * time).toFixed(3), keys: kept, ...(c.source ? {from: c.source} : {})};
}
report.Idle.plan = plan;
Object.assign(report, appendJumpClips(doc, src));
mkdirSync(dirname(OUT), {recursive: true});
await new NodeIO().registerExtensions([EXTTextureWebP]).write(OUT, doc);
if (OUT.startsWith(join(root, 'models'))) {
    for (const f of ['LICENSE-ROCKETBOX.md', 'CREDITS.md']) {
        execFileSync('unzip', ['-oq', src['high.zip'], f, '-d', cache]); copyFileSync(join(cache, f), join(dirname(OUT), f));
    }
    appendFileSync(join(dirname(OUT), 'CREDITS.md'), '\nMotion capture data from mocap.cs.cmu.edu; the database was created with funding from NSF EIA-0196217.\n');
}
console.log(JSON.stringify({release: RELEASE, upstream: UPSTREAM, bytes: statSync(OUT).size, scale: +SCALE.toFixed(5), sourceHeight: +(hi - lo).toFixed(4), lowest: +lo.toFixed(4),
    painted, triangles: (body.index.length + head.index.length + 2 * hair.index.length) / 3, vertices: body.count + head.count + 2 * hair.count,
    maps: Object.fromEntries(Object.entries(maps).map(([k, b]) => [k, b.length])), clips: report}, null, 1));

