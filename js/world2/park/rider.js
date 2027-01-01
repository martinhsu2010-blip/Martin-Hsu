// T-060 stage B: the player's own body in a seat. The figure of the game (PLAYER.group, hero.glb) sits down: hips on the cushion, feet on
// the floor, hands round a bar, a wheel or a pole, or up in the air. No clip for it: the bones start from the pose the skin was bound in
// and are turned towards where hands and feet belong (two bones and an elbow each), every frame, after the game's own animation.
//
// All places are those of the vehicle: +x to the left, +y up, +z ahead, metres. Without the bones it knows, the figure stays hidden.
const NAMES = { pelvis: ['Bip01_Pelvis', 'mixamorigHips'], spine: ['Bip01_Spine', 'mixamorigSpine'], chest: ['Bip01_Spine2', 'mixamorigSpine2'], neck: ['Bip01_Neck', 'mixamorigNeck'], head: ['Bip01_Head', 'mixamorigHead'],
    thigh: ['Bip01_#_Thigh', 'mixamorig#UpLeg'], calf: ['Bip01_#_Calf', 'mixamorig#Leg'], foot: ['Bip01_#_Foot', 'mixamorig#Foot'], toe: ['Bip01_#_Toe0', 'mixamorig#ToeBase'],
    collar: ['Bip01_#_Clavicle', 'mixamorig#Shoulder'], upper: ['Bip01_#_UpperArm', 'mixamorig#Arm'], fore: ['Bip01_#_Forearm', 'mixamorig#ForeArm'], hand: ['Bip01_#_Hand', 'mixamorig#Hand'] };
const SIDES = [['L', 0, 1], ['R', 1, -1]], CLOSE = [1.02, 1.28, 0.72], STRAIGHT = [0, -0.35, 1], FINGERS = [[0, 'Thumb'], [1, 'Index'], [2, 'Middle'], [3, 'Ring'], [4, 'Pinky']];

// What is near to the eye is drawn before all the rest: of what it hides nothing is shaded then (a quarter of the time of a frame in a cabin).
export const FIRST = -50;
export function createRider(T, hero) {
    const V = () => new T.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), f = V(), s0 = V(), n0 = V(), q = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m = new T.Matrix4(), m1 = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
    let rig = null, model = null, saved = null, seated = false, solved = null; const eye = V(), at = V(), scale = V(), seat = V();
    // ---- the bones, once the figure has come
    const order = n => { for (const k of rig.meshes) k.renderOrder = n; };
    function find() {
        const root = hero?.group?.children.find(o => o.children.length && !o.geometry && o !== hero.fallbackRig); if (!root) return null; if (model === root) return rig; model = root; rig = null;
        const meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); }); if (!meshes.length) return null; const bones = new Map(); for (const k of meshes) k.skeleton.bones.forEach((o, i) => { if (!bones.has(o)) bones.set(o, k.skeleton.boneInverses[i]); });
        const by = new Map([...bones.keys()].map(o => [o.name.replace(/[ :.]/g, '_').replace('mixamorig_', 'mixamorig'), o])), pick = (key, side) => by.get(NAMES[key][0].replace('#', side)) || by.get(NAMES[key][1].replace('#', side === 'L' ? 'Left' : 'Right')) || null, R = { bones, meshes, rest: new Map(), faces: meshes.filter(k => /head|hair|eye/i.test(k.name + k.material?.name) && !/body/i.test(k.name)), side: {} };
        for (const k of ['pelvis', 'spine', 'chest', 'neck', 'head']) if (!(R[k] = pick(k, ''))) return null;
        for (const s of ['L', 'R']) { const o = R.side[s] = {}; for (const k of ['thigh', 'calf', 'foot', 'toe', 'collar', 'upper', 'fore', 'hand']) if (!(o[k] = pick(k, s))) return null; o.fingers = FINGERS.map(([i, name]) => [0, 1, 2].map(j => by.get(`Bip01_${s}_Finger${i}${j || ''}`) || by.get(`mixamorig${s === 'L' ? 'Left' : 'Right'}Hand${name}${j + 1}`)).filter(Boolean)); }
        R.eyes = ['L', 'R'].map(s => by.get(`Bip01_${s}Eye`)).filter(Boolean);
        // The pose of the skin, as turns against the parent.
        root.updateMatrixWorld(true); const own = m1.copy(root.matrixWorld).invert(), bind = o => new T.Matrix4().copy(bones.get(o)).invert(); for (const o of bones.keys()) { const B = bind(o), P = bones.has(o.parent) ? bind(o.parent) : new T.Matrix4().multiplyMatrices(own, o.parent.matrixWorld), L = P.invert().multiply(B), p = V(), t = new T.Quaternion(); L.decompose(p, t, a); R.rest.set(o, [p, t]); }
        return rig = R;
    }
    // ---- turning bones in the axes of the vehicle
    const place = (o, out) => out.setFromMatrixPosition(o.matrixWorld), worldTurn = (o, out) => { o.matrixWorld.decompose(a, out, scale); return out; };
    function turnBy(o, by) { worldTurn(o.parent, q1); q2.copy(q1).invert().multiply(by).multiply(q1); o.quaternion.premultiply(q2); o.updateWorldMatrix(false, true); }
    const spin = (o, axis, angle) => turnBy(o, q.setFromAxisAngle(axis, angle));
    function aim(o, child, to) { place(o, b); place(child, c).sub(b).normalize(); d.copy(to).sub(b).normalize(); turnBy(o, q.setFromUnitVectors(c, d)); }
    const elbow = V(), goal = V(), dir = V(), pole = V();
    // Upper and lower bone so that the end is at `to`; the joint between them bends towards `bend`.
    function reach(up, low, end, to, bend) {
        place(up, e); const A = place(low, f).distanceTo(e), B = place(end, d).distanceTo(f); goal.copy(to); dir.copy(goal).sub(e); let l = dir.length(); const most = (A + B) * 0.9985; if (l > most) { goal.copy(e).addScaledVector(dir, most / l); l = most; } dir.normalize(); const x = (l * l + A * A - B * B) / (2 * l), h = Math.sqrt(Math.max(0, A * A - x * x)); pole.copy(bend).addScaledVector(dir, -bend.dot(dir)).normalize(); elbow.copy(e).addScaledVector(dir, x).addScaledVector(pole, h); const g = at.copy(goal); aim(up, low, elbow); aim(low, end, g); return most;
    }
    // ---- a hand. grip: p the middle of what it holds, thumb: where the thumb points along it, palm: where the palm looks, r its radius, curl 0 flat to 1 fist.
    const wrist = V(), along = V(), fx = V(), fy = V(), fz = V(), gx = V(), gy = V(), gz = V(), basis = new T.Matrix4(), to3 = new T.Matrix4(), by = new T.Quaternion(), is = new T.Quaternion(), half = new T.Quaternion(), axis = V(), back = V(), heel = V();
    function hold(side, g, bend) {
        const o = rig.side[side], left = side === 'L', thumb = gx.set(...g.thumb).normalize(), palm = gy.set(...g.palm); palm.addScaledVector(thumb, -palm.dot(thumb)).normalize(); const fingers = left ? gz.crossVectors(thumb, palm) : gz.crossVectors(palm, thumb), curl = g.curl ?? 1, r = g.r ?? 0.02;
        wrist.set(...g.p).addScaledVector(palm, -(r + 0.024) * Math.min(1, curl * 2)).addScaledVector(fingers, -0.085 * (0.35 + 0.65 * curl)); reach(o.upper, o.fore, o.hand, wrist, bend);
        // The hand itself: its fingers, its thumb side and its palm as they lie now, and as they should.
        const base = o.fingers; if (!base[1].length) return; place(o.hand, s0); along.copy(place(base[2][0] || base[1][0], n0)).sub(s0).normalize(); fz.copy(along); fx.copy(place(base[1][0], n0)).sub(place((base[4][0] || base[3][0]), d)); fx.addScaledVector(fz, -fx.dot(fz)).normalize(); if (left) fy.crossVectors(fz, fx); else fy.crossVectors(fx, fz);
        const way = left ? 1 : -1; basis.makeBasis(fx, fy, fz.multiplyScalar(way)); to3.makeBasis(thumb, palm, back.copy(fingers).multiplyScalar(way)); by.setFromRotationMatrix(to3).multiply(is.setFromRotationMatrix(basis).invert());
        // Half of the turn round the arm is the forearm's.
        place(o.fore, c); dir.copy(s0).sub(c).normalize(); const w = by.x * dir.x + by.y * dir.y + by.z * dir.z; let twist = 2 * Math.atan2(w, by.w); if (twist > Math.PI) twist -= 2 * Math.PI; if (twist < -Math.PI) twist += 2 * Math.PI; half.setFromAxisAngle(dir, twist * 0.55); turnBy(o.fore, half); turnBy(o.hand, by.multiply(half.invert()));
        // Fingers close round the bar: each joint turns from the way of the fingers towards the palm.
        axis.crossVectors(fingers, palm).normalize(); const tight = Math.min(1, 0.022 / Math.max(0.012, r)) * 0.25 + 0.75; for (let i = 1; i < 5; i++) for (let j = 0; j < base[i].length; j++) spin(base[i][j], axis, CLOSE[j] * curl * tight + 0.07 * (1 - curl));
        if (base[0].length) { spin(base[0][0], fingers, (left ? 1 : -1) * 0.55 * curl); for (let j = 1; j < base[0].length; j++) spin(base[0][j], axis, 0.42 * curl); }
    }
    return {
        get ready() { return !!find(); }, get rig() { return rig; }, eye, find,
        // In the seat. pose: { hip, lean (back), nod, feet: [[x, y, z] left, right], toe, knees, hands: { L, R }, elbows }. frame: matrix of the vehicle.
        // same: the pose is that of the last call; the bones are only put back to where they were found (the game's animation has moved them since).
        sit(pose, frame, same = false) {
            if (!find()) { if (hero?.group) hero.group.visible = false; eye.set(pose.hip[0], pose.hip[1] + 0.72, pose.hip[2] + 0.04); return false; }
            const g = hero.group; g.visible = true; if (!seated) { seated = true; same = false; order(FIRST); saved = [...rig.rest.keys()].map(o => [o, o.position.clone(), o.quaternion.clone()]); solved = saved.map(([o]) => [o, new T.Quaternion()]); }
            if (same) { for (let i = 0; i < solved.length; i++) solved[i][0].quaternion.copy(solved[i][1]); rig.pelvis.position.copy(rig.rest.get(rig.pelvis)[0]); g.position.copy(seat); g.quaternion.identity(); this.at(frame); return true; }
            for (let i = 0; i < saved.length; i++) { const o = saved[i][0], p = rig.rest.get(o); if (o === rig.pelvis) o.position.copy(p[0]); o.quaternion.copy(p[1]); }
            g.position.set(0, 0, 0); g.quaternion.identity(); g.updateMatrixWorld(true); place(rig.pelvis, b); g.position.set(pose.hip[0] - b.x, pose.hip[1] - b.y, pose.hip[2] - b.z); seat.copy(g.position); g.updateMatrixWorld(true);
            const X = n0.set(1, 0, 0), lean = pose.lean || 0; spin(rig.pelvis, X, -lean); spin(rig.spine, X.set(1, 0, 0), (pose.curl || 0) + (pose.sway || 0) * 0.3); if (pose.side) spin(rig.spine, X.set(0, 0, 1), pose.side); spin(rig.neck, X.set(1, 0, 0), lean * 0.5 - (pose.curl || 0) * 0.5 + (pose.nod || 0));
            for (const [s, i, x] of SIDES) { const o = rig.side[s], k = pose.feet[i], e = pose.elbows; if (pose.shrug) spin(o.collar, X.set(0, 0, 1), x * pose.shrug); reach(o.thigh, o.calf, o.foot, heel.set(k[0], k[1] + 0.085, k[2]), X.set(x * (pose.knees ?? 0.25), 1, pose.fold ?? 0.35)); place(o.foot, b); const t = pose.toe || STRAIGHT; aim(o.foot, o.toe, heel.set(b.x + t[0] + x * 0.12, b.y + t[1], b.z + t[2])); if (e) X.set(x * e[0], e[1], e[2]); else X.set(x * 0.7, -1, -0.35); hold(s, pose.hands[s], X); }
            // Between the eyes of the figure, or where they would be.
            if (rig.eyes.length === 2) { place(rig.eyes[0], eye).add(place(rig.eyes[1], a)).multiplyScalar(0.5); } else place(rig.head, eye).add(a.set(0, 0.11, 0.09)); eye.z += 0.03; eye.y += 0.015; for (let i = 0; i < solved.length; i++) solved[i][1].copy(solved[i][0].quaternion); this.at(frame); return true;
        },
        // The whole figure to where the vehicle is.
        at(frame) { const g = hero.group; if (!rig) return; m.compose(g.position, g.quaternion, one).premultiply(frame); m.decompose(g.position, g.quaternion, scale); g.updateMatrixWorld(true); },
        head(on) { if (rig) for (const k of rig.faces) k.visible = on; },
        rise() { if (rig) { this.head(true); order(0); if (saved) for (const [o, p, t] of saved) { o.position.copy(p); o.quaternion.copy(t); } } saved = null; seated = false; const g = hero?.group; if (g) { g.visible = true; g.rotation.set(0, (hero.heading || 0) + (hero.modelForwardOffset ?? Math.PI), 0); } },
        get seated() { return seated; }
    };
}
