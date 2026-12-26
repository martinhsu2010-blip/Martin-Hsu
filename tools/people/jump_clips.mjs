// T-044: retarget CMU mocap BVH jumps (16_10 standing, 49_04 running) onto hero.glb's Rocketbox skeleton
// and append/replace the eight jump animation clips without touching meshes, textures, or existing clips.
import {readFileSync} from 'node:fs';
import {Matrix4, Quaternion, Vector3} from '../../libs/three/build/three.module.js';

export const JUMP_CLIP_NAMES = [
    'JumpStandStart', 'JumpStandAir', 'JumpStandLand',
    'JumpMoveStart', 'JumpMoveAir', 'JumpMoveLand',
    'JumpFall', 'JumpLandDeep',
];

const MAP = {
    'Bip01 Pelvis': 'Hips', 'Bip01 Spine': 'LowerBack', 'Bip01 Spine1': 'Spine', 'Bip01 Spine2': 'Spine1',
    'Bip01 Neck': 'Neck', 'Bip01 Head': 'Head',
    'Bip01 L Clavicle': 'LeftShoulder', 'Bip01 L UpperArm': 'LeftArm', 'Bip01 L Forearm': 'LeftForeArm',
    'Bip01 L Thigh': 'LeftUpLeg', 'Bip01 L Calf': 'LeftLeg', 'Bip01 L Foot': 'LeftFoot',
    'Bip01 R Clavicle': 'RightShoulder', 'Bip01 R UpperArm': 'RightArm', 'Bip01 R Forearm': 'RightForeArm',
    'Bip01 R Thigh': 'RightUpLeg', 'Bip01 R Calf': 'RightLeg', 'Bip01 R Foot': 'RightFoot',
};
const DIR = {
    'Bip01 L UpperArm': ['Bip01 L Forearm', 'LeftForeArm'], 'Bip01 L Forearm': ['Bip01 L Hand', 'LeftHand'],
    'Bip01 L Thigh': ['Bip01 L Calf', 'LeftLeg'], 'Bip01 L Calf': ['Bip01 L Foot', 'LeftFoot'],
    'Bip01 R UpperArm': ['Bip01 R Forearm', 'RightForeArm'], 'Bip01 R Forearm': ['Bip01 R Hand', 'RightHand'],
    'Bip01 R Thigh': ['Bip01 R Calf', 'RightLeg'], 'Bip01 R Calf': ['Bip01 R Foot', 'RightFoot'],
};
const HEADING_WINDOW = {'16_10': [290, 348], '49_04': [150, 230]};

function parseBVH(text) {
    const tok = text.split(/\s+/).filter(Boolean);
    let i = 0;
    const joints = [];
    const readNode = (name, par) => {
        const j = {name, par, off: new Vector3(), ch: [], kids: []};
        joints.push(j);
        i++; // '{'
        while (tok[i] !== '}') {
            const w = tok[i++];
            if (w === 'OFFSET') { j.off.set(+tok[i], +tok[i + 1], +tok[i + 2]); i += 3; }
            else if (w === 'CHANNELS') { const n = +tok[i++]; j.ch = tok.slice(i, i + n); i += n; }
            else if (w === 'JOINT') { j.kids.push(readNode(tok[i++], j)); }
            else if (w === 'End') { i += 3; j.end = new Vector3(+tok[i], +tok[i + 1], +tok[i + 2]); i += 4; }
        }
        i++;
        return j;
    };
    while (tok[i] !== 'ROOT') i++;
    i++;
    readNode(tok[i++], null);
    while (tok[i] !== 'Frames:') i++;
    const n = +tok[i + 1];
    i += 2;
    const dt = +tok[i + 2];
    i += 3;
    const frames = [];
    for (let f = 0; f < n; f++) {
        const F = {};
        for (const j of joints) {
            const q = new Quaternion(), p = new Vector3().copy(j.off);
            for (const c of j.ch) {
                const v = +tok[i++];
                if (c.endsWith('position')) p[c[0].toLowerCase()] = v;
                else {
                    const axis = new Vector3(c[0] === 'X' ? 1 : 0, c[0] === 'Y' ? 1 : 0, c[0] === 'Z' ? 1 : 0);
                    q.multiply(new Quaternion().setFromAxisAngle(axis, v * Math.PI / 180));
                }
            }
            const P = j.par ? F[j.par.name] : null;
            F[j.name] = {
                q: P ? P.q.clone().multiply(q) : q,
                p: P ? p.clone().applyQuaternion(P.q).add(P.p) : p,
            };
        }
        frames.push(F);
    }
    return {joints, frames, dt};
}

export function appendJumpClips(doc, bvhPaths) {
    const root = doc.getRoot();
    const buffer = root.listBuffers()[0] || doc.createBuffer();
    const nodes = root.listNodes();
    const byName = new Map(nodes.map(n => [n.getName(), n]));
    const parent = new Map();
    for (const n of nodes) for (const c of n.listChildren()) parent.set(c, n);

    // Remove any previous jump clips before re-appending.
    for (const a of root.listAnimations()) {
        if (JUMP_CLIP_NAMES.includes(a.getName())) a.dispose();
    }

    // Build an in-memory FK rig matching the exact hierarchy of hero.glb.
    const localT = new Map(), localR = new Map(), localS = new Map(), restLocal = new Map();
    for (const n of nodes) {
        const t = new Vector3(...n.getTranslation()), r = new Quaternion(...n.getRotation()), s = new Vector3(...n.getScale());
        restLocal.set(n, [t.clone(), r.clone(), s.clone()]);
        localT.set(n, t); localR.set(n, r); localS.set(n, s);
    }
    const worldM = n => {
        const p = parent.get(n);
        const m = new Matrix4().compose(localT.get(n), localR.get(n), localS.get(n));
        return p ? worldM(p).multiply(m) : m;
    };
    const wp = n => new Vector3().setFromMatrixPosition(worldM(n));
    const wq = n => new Quaternion().setFromRotationMatrix(worldM(n));
    const bone = name => byName.get(name);

    // Traverse bones in strict parent-before-child order.
    const bones = [];
    const visit = n => {
        if (n.getName().startsWith('Bip01')) bones.push(n);
        for (const c of n.listChildren()) visit(c);
    };
    for (const n of nodes) if (!parent.has(n)) visit(n);

    const restW = {};
    for (const name in MAP) restW[name] = wq(bone(name));
    const mapNames = new Map(Object.keys(MAP).map(n => [bone(n), n]));
    const fwd = wp(bone('Bip01 L Toe0')).sub(wp(bone('Bip01 L Foot')))
        .add(wp(bone('Bip01 R Toe0')).sub(wp(bone('Bip01 R Foot'))));
    const YAW = Math.atan2(fwd.x, fwd.z);
    const heroScale = byName.get('Hero').getScale()[1];
    const pelvisNode = bone('Bip01 Pelvis');
    const pelvisRest = restLocal.get(pelvisNode)[0].clone();

    // Pre-collect lower-foot vertices on Body mesh for exact skinned sole grounding.
    const skin = root.listSkins()[0];
    const joints = skin.listJoints();
    const ibmAcc = skin.getInverseBindMatrices();
    const ibms = joints.map((_, i) => new Matrix4().fromArray(ibmAcc.getElement(i, [])));
    const bodyPrim = root.listMeshes().find(m => m.getName() === 'Body').listPrimitives()[0];
    const posAcc = bodyPrim.getAttribute('POSITION');
    const jAcc = bodyPrim.getAttribute('JOINTS_0');
    const wAcc = bodyPrim.getAttribute('WEIGHTS_0');
    const footVerts = [];
    for (let i = 0; i < posAcc.getCount(); i++) {
        const p = posAcc.getElement(i, []);
        if (p[1] < 0.25) footVerts.push({p, j: jAcc.getElement(i, []), w: wAcc.getElement(i, [])});
    }
    const minSoleY = () => {
        const mats = joints.map((j, i) => new Matrix4().multiplyMatrices(worldM(j), ibms[i]));
        const v = new Vector3();
        let lo = 1e9;
        for (const fv of footVerts) {
            let y = 0;
            for (let k = 0; k < 4; k++) if (fv.w[k]) y += fv.w[k] * v.set(...fv.p).applyMatrix4(mats[fv.j[k]]).y;
            if (y < lo) lo = y;
        }
        return lo;
    };

    const loadBVH = (key, path) => {
        const src = parseBVH(readFileSync(path, 'utf8'));
        const qy = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), YAW);
        const rest = {};
        for (const j of src.joints) rest[j.name] = j.par ? rest[j.par.name].clone().add(j.off) : new Vector3();
        const C = {};
        for (const n in DIR) {
            const dt = wp(bone(DIR[n][0])).sub(wp(bone(n))).normalize();
            const ds = rest[DIR[n][1]].clone().sub(rest[MAP[n]]).normalize().applyQuaternion(qy);
            C[n] = new Quaternion().setFromUnitVectors(dt, ds);
        }
        const [h0, h1] = HEADING_WINDOW[key];
        const d = src.frames[h1].Hips.p.clone().sub(src.frames[h0].Hips.p);
        const un = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.atan2(d.x, d.z));
        return {...src, C, qy, un, iq: qy.clone().invert()};
    };

    const S16 = loadBVH('16_10', bvhPaths['16_10.bvh']);
    const S49 = loadBVH('49_04', bvhPaths['49_04.bvh']);

    // Evaluate retargeted local bone rotations at a fractional BVH frame index.
    const retargetFrame = (S, fFloat) => {
        const f0 = Math.max(0, Math.min(S.frames.length - 1, Math.floor(fFloat)));
        const f1 = Math.max(0, Math.min(S.frames.length - 1, f0 + 1));
        const a = fFloat - f0;
        for (const b of bones) {
            const r = restLocal.get(b);
            localT.get(b).copy(r[0]);
            localR.get(b).copy(r[1]);
        }
        const rot = {};
        for (const b of bones) {
            const n = mapNames.get(b);
            if (!n) continue;
            const qSrc = S.frames[f0][MAP[n]].q.clone().slerp(S.frames[f1][MAP[n]].q, a);
            const ws = S.qy.clone().multiply(S.un.clone().multiply(qSrc)).multiply(S.iq);
            const w = ws.multiply(S.C[n] ? S.C[n].clone().multiply(restW[n]) : restW[n].clone());
            const lr = wq(parent.get(b)).invert().multiply(w).normalize();
            localR.get(b).copy(lr);
            rot[n] = lr;
        }
        return rot;
    };

    // Given local rotations for all mapped bones, compute pelvis translation placing lowest sole at targetSoleY.
    const solvePelvis = (rot, targetSoleY) => {
        for (const b of bones) {
            const r = restLocal.get(b);
            localT.get(b).copy(r[0]);
            localR.get(b).copy(r[1]);
        }
        for (const [n, q] of Object.entries(rot)) localR.get(bone(n)).copy(q);
        const sole = minSoleY();
        const pel = pelvisRest.clone();
        pel.y += (targetSoleY - sole) / heroScale;
        localT.get(pelvisNode).copy(pel);
        return {pel, soleAfter: minSoleY()};
    };

    const blendRot = (rotA, rotB, t) => {
        const out = {};
        for (const n in MAP) out[n] = rotA[n].clone().slerp(rotB[n], t).normalize();
        return out;
    };

    const buildRange = (S, fStart, fEnd, duration, fps, targetSoleFn) => {
        const steps = Math.max(2, Math.round(duration * fps));
        const times = [], pel = [], rot = {};
        for (const n in MAP) rot[n] = [];
        let maxErr = 0;
        for (let k = 0; k <= steps; k++) {
            const u = k / steps;
            times.push(+(u * duration).toFixed(5));
            const r = retargetFrame(S, fStart + (fEnd - fStart) * u);
            const target = targetSoleFn(u);
            const {pel: p, soleAfter} = solvePelvis(r, target);
            maxErr = Math.max(maxErr, Math.abs(soleAfter - target));
            pel.push(p);
            for (const n in MAP) rot[n].push(r[n]);
        }
        return {times, pel, rot, maxErr};
    };

    // Deep landing (> 2.0 m drop): touchdown (348) -> deep impact crouch (259/365 mix) -> hold -> stand up (450).
    const buildDeepLand = () => {
        const duration = 0.60, steps = 18;
        const times = [], pel = [], rot = {};
        for (const n in MAP) rot[n] = [];
        const rTouch = retargetFrame(S16, 348);
        const rDeepA = blendRot(retargetFrame(S16, 259), retargetFrame(S16, 365), 0.25);
        const rDeepB = blendRot(retargetFrame(S16, 266), retargetFrame(S16, 372), 0.35);
        let maxErr = 0;
        for (let k = 0; k <= steps; k++) {
            const u = k / steps, t = u * duration;
            times.push(+t.toFixed(5));
            let r;
            if (t <= 0.14) {
                const s = t / 0.14;
                r = blendRot(rTouch, rDeepA, s * s * (3 - 2 * s));
            } else if (t <= 0.28) {
                const s = (t - 0.14) / 0.14;
                r = blendRot(rDeepA, rDeepB, s * s * (3 - 2 * s));
            } else {
                const s = (t - 0.28) / 0.32;
                const f = 374 + (450 - 374) * (s * s * (3 - 2 * s));
                const rRise = retargetFrame(S16, f);
                r = s < 0.25 ? blendRot(rDeepB, rRise, s / 0.25) : rRise;
            }
            const {pel: p, soleAfter} = solvePelvis(r, 0);
            maxErr = Math.max(maxErr, Math.abs(soleAfter));
            pel.push(p);
            for (const n in MAP) rot[n].push(r[n]);
        }
        return {times, pel, rot, maxErr};
    };

    // Sustained fall loop: smooth ping-pong over descending frames 328..342 of 16_10.
    const buildFall = () => {
        const duration = 0.60, steps = 18;
        const times = [], pel = [], rot = {};
        for (const n in MAP) rot[n] = [];
        let maxErr = 0;
        for (let k = 0; k <= steps; k++) {
            const u = k / steps;
            times.push(+(u * duration).toFixed(5));
            const f = 328 + 14 * (0.5 - 0.5 * Math.cos(2 * Math.PI * u));
            const r = retargetFrame(S16, f);
            const {pel: p, soleAfter} = solvePelvis(r, 0);
            maxErr = Math.max(maxErr, Math.abs(soleAfter));
            pel.push(p);
            for (const n in MAP) rot[n].push(r[n]);
        }
        return {times, pel, rot, maxErr};
    };

    const airLift = u => 0.015 * Math.sin(Math.PI * u);
    const built = {
        JumpStandStart: buildRange(S16, 245, 291, 0.13, 60, () => 0),
        JumpStandAir: buildRange(S16, 291, 348, 0.56, 30, airLift),
        JumpStandLand: buildRange(S16, 348, 450, 0.28, 30, () => 0),
        JumpMoveStart: buildRange(S49, 150, 165, 0.07, 60, () => 0),
        JumpMoveAir: buildRange(S49, 165, 222, 0.56, 30, airLift),
        JumpMoveLand: buildRange(S49, 222, 236, 0.08, 60, () => 0),
        JumpFall: buildFall(),
        JumpLandDeep: buildDeepLand(),
    };

    const acc = (type, array, normalized = false) =>
        doc.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
    const timeCache = new Map();
    const getInput = t => {
        const k = t.join(',');
        if (!timeCache.has(k)) timeCache.set(k, acc('SCALAR', new Float32Array(t)));
        return timeCache.get(k);
    };

    const report = {};
    for (const [name, c] of Object.entries(built)) {
        const anim = doc.createAnimation(name);
        const inp = getInput(c.times);
        let keys = 0;
        for (const [boneName, quats] of Object.entries(c.rot)) {
            for (let f = 1; f < quats.length; f++) {
                if (quats[f].dot(quats[f - 1]) < 0) quats[f].set(-quats[f].x, -quats[f].y, -quats[f].z, -quats[f].w);
            }
            const out = acc('VEC4', new Int16Array(quats.flatMap(q => q.normalize().toArray().map(x => Math.round(x * 32767)))), true);
            const sampler = doc.createAnimationSampler().setInput(inp).setOutput(out).setInterpolation('LINEAR');
            anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(bone(boneName)).setTargetPath('rotation').setSampler(sampler));
            keys += quats.length;
        }
        const pelOut = acc('VEC3', new Float32Array(c.pel.flatMap(p => p.toArray())));
        const pelSampler = doc.createAnimationSampler().setInput(inp).setOutput(pelOut).setInterpolation('LINEAR');
        anim.addSampler(pelSampler).addChannel(doc.createAnimationChannel().setTargetNode(pelvisNode).setTargetPath('translation').setSampler(pelSampler));
        keys += c.pel.length;
        report[name] = {seconds: c.times[c.times.length - 1], samples: c.times.length, keys, maxSoleErrMm: +(c.maxErr * 1000).toFixed(2)};
    }
    return report;
}
