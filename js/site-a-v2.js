// Optional Site A replacement. Build off scene before switching visibility.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function installHouses(options) {
    const { site, scene, STATE } = options;
    if (site.v2) return site.v2;
    const group = new THREE.Group();
    group.name = 'showcase_site_a_v2';
    group.userData.noBatch = true;
    const previous = scene.onBeforeRender;
    const setVisible = site.setVisible;
    const originals = ['buildingAShell', 'buildingARoof', 'buildingBShell', 'buildingBRoof'].map(k => site.meshes[k]);
    const near = site.near?.group;
    const resources = new Set();
    function own(resource) {
        resources.add(resource);
        return resource;
    }
    function hideOriginals() {
        for (const mesh of originals) mesh.visible = false;
        if (near) near.visible = false;
    }
    try {
        const sync = build(options, group, own);
        sync(STATE.night);
        group.visible = site.group.visible;
        scene.add(group);
        scene.onBeforeRender = function(renderer, world, camera, target) {
            previous.call(this, renderer, world, camera, target);
            sync(STATE.night);
        };
        site.setVisible = function(on) {
            group.visible = setVisible.call(site, on);
            hideOriginals();
            return group.visible;
        };
        site.v2 = { group, show: site.setVisible };
        hideOriginals();
        site.v2State = 'ready';
        return site.v2;
    } catch (error) {
        group.removeFromParent();
        scene.onBeforeRender = previous;
        site.setVisible = setVisible;
        delete site.v2;
        for (const resource of resources) resource.dispose();
        throw error;
    }
}

function build({ site, PROFILE, DETAIL_LAYER, showcaseFacadeAnisotropy }, group, own) {
    const anisotropy = showcaseFacadeAnisotropy();
    let baseY = 0;

    const panes = [], signs = [], spills = [];
    const col = new THREE.Color();
    let rnd = 7;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;

    // Stream repeated boxes into packed buffers using a single cube template.
    const cube = own(expand(new THREE.BoxGeometry()));
    const matrix = new THREE.Matrix4(), rotation = new THREE.Matrix4();
    const v = new THREE.Vector3();
    const packed = {};
    for (const key of ['wall', 'metal', 'glow']) {
        packed[key] = { used: 0, position: new Float32Array(4096), normal: new Float32Array(4096), color: new Float32Array(4096) };
    }
    function put(bucket, geo, hex, jitter = 0.05) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        const { position, normal } = g.attributes;
        const data = packed[bucket], end = data.used + position.count * 3;
        if (end > data.position.length) {
            for (const key of ['position', 'normal', 'color']) {
                const larger = new Float32Array(end * 2);
                larger.set(data[key]);
                data[key] = larger;
            }
        }
        col.setHex(hex).multiplyScalar(1 + (rand() - 0.5) * jitter);
        for (let i = 0, j = data.used; i < position.count; i++, j += 3) {
            v.fromBufferAttribute(position, i);
            if (geo === cube) v.applyMatrix4(matrix);
            const ao = bucket === 'glow' ? 1 : 0.68 + 0.32 * Math.min(1, Math.max(0, v.y / 2.2));
            v.y += baseY;
            v.toArray(data.position, j);
            v.fromBufferAttribute(normal, i);
            if (geo === cube) v.transformDirection(matrix);
            v.toArray(data.normal, j);
            data.color[j] = col.r * ao;
            data.color[j + 1] = col.g * ao;
            data.color[j + 2] = col.b * ao;
        }
        data.used = end;
        if (g !== geo) g.dispose();
        if (geo !== cube) geo.dispose();
    }
    function box(bucket, hex, x, y, z, sx, sy, sz, ry = 0, tilt = 0, jitter) {
        matrix.makeRotationY(ry);
        if (tilt) matrix.multiply(rotation.makeRotationX(tilt));
        matrix.scale(v.set(sx, sy, sz)).setPosition(x, y, z);
        put(bucket, cube, hex, jitter);
    }
    const cyl = (bucket, hex, x, y, z, r, h, seg = 10, top = r) => put(bucket, new THREE.CylinderGeometry(top, r, h, seg).translate(x, y, z), hex);

    function edgesOf(poly) {
        const area = poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
        return poly.map((p, i) => {
            const q = poly[(i + 1) % poly.length];
            const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), s = area > 0 ? 1 : -1;
            const n = [s * dz / len, -s * dx / len];
            return { len, n, t: [n[1], -n[0]], mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ry: Math.atan2(n[0], n[1]) };
        }).filter(e => e.len > 0.05);
    }
    // u runs along the facade, out is distance in front of the wall plane.
    const at = (e, u, out) => [e.mid[0] + e.t[0] * u + e.n[0] * out, e.mid[1] + e.t[1] * u + e.n[1] * out];
    function face(bucket, hex, e, u, y, out, w, h, d, tilt = 0, jitter) {
        const [x, z] = at(e, u, out);
        box(bucket, hex, x, y, z, w, h, d, e.ry, tilt, jitter);
    }
    // A band that follows the whole outline (cornices, sills, floor slabs).
    const band = (bucket, hex, edges, y, h, out, depth = 0.5) =>
        edges.forEach(e => face(bucket, hex, e, 0, y, out - depth / 2, e.len + (e.len > 1.5 ? out * 2 : out * 0.6), h, depth, 0, 0));

    function expand(source) {
        const result = source.toNonIndexed();
        source.dispose();
        return result;
    }
    function pane(e, u, y, out, w, h, kind) {
        const g = expand(new THREE.PlaneGeometry(w, h));
        const [x, z] = at(e, u, out);
        g.rotateY(e.ry);
        g.translate(x, y + baseY, z);
        const n = g.attributes.position.count;
        g.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(n).fill(kind * 1000 + Math.floor(rand() * 900)), 1));
        const size = new THREE.BufferAttribute(new Float32Array(n * 2), 2);
        for (let i = 0; i < n; i++) size.setXY(i, w, h);
        g.setAttribute('size', size);
        panes.push(g);
    }

    const NAMES = ['CORAL CRUMB BAKERY', 'HERON & HARBOR BOOKS', 'MOONTIDE CAFE', 'SEAGRASS PHARMACY',
        'VICE NORTHPOINT', 'PALMLEAF FLORIST', 'NEON TIDE RECORDS', 'SALT & STEEL BARBERS'];
    let signAt = 0;
    function sign(e, u, y, out, w) {
        const row = signAt++ % 8, h = w / 8;
        const g = expand(new THREE.PlaneGeometry(w, h));
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / 8);
        const [x, z] = at(e, u, out);
        g.rotateY(e.ry);
        g.translate(x, y + baseY, z);
        signs.push(g);
    }
    function spill(e, u, w, hex) {
        const g = expand(new THREE.PlaneGeometry(w, 2.4));
        g.rotateX(-Math.PI / 2);
        const [x, z] = at(e, u, 1.25);
        g.rotateY(e.ry);
        g.translate(x, 0.215 + baseY, z);
        col.setHex(hex);
        const colors = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
        for (let i = 0; i < colors.count; i++) colors.setXYZ(i, col.r, col.g, col.b);
        g.setAttribute('color', colors);
        spills.push(g);
    }

    function roofDeck(poly, y, hex) {
        const shape = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], -p[1])));
        put('wall', new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0), hex, 0);
    }
    function acUnit(x, y, z) {
        box('metal', 0xaeb4b8, x, y + 0.45, z, 1.5, 0.9, 1.1);
        cyl('metal', 0x3c4247, x, y + 0.93, z, 0.4, 0.08);
        box('metal', 0x6d7479, x + 1.3, y + 0.15, z, 1.2, 0.22, 0.25);
    }

    // Shopfront for one ground-floor bay.
    function shop(e, u, bayW, h, frame, accent, isDoor, withSign) {
        const w = bayW - 0.5;
        face('wall', frame, e, u, 0.45, -0.12, w, 0.5, 0.24);
        if (isDoor) {
            pane(e, u, 1.75, -0.3, Math.min(w, 2.0), 2.9, 2);
            for (const d of [-1, 0, 1]) face('metal', frame, e, u + d * Math.min(w, 2.0) / 2, 1.75, -0.26, 0.09, 2.95, 0.1);
            for (const d of [-0.14, 0.14]) face('metal', 0xc9a45c, e, u + d, 1.4, -0.18, 0.05, 0.7, 0.05);
            for (const s of [-1, 1]) face('wall', frame, e, u + s * (Math.min(w, 2.0) / 2 + (w - Math.min(w, 2.0)) / 4), 1.75, -0.2, Math.max(0.01, (w - Math.min(w, 2.0)) / 2), 2.95, 0.2);
        } else {
            pane(e, u, 1.95, -0.3, w, 2.5, 2);
            for (let k = 0; k <= 3; k++) face('metal', frame, e, u - w / 2 + w * k / 3, 1.95, -0.26, 0.07, 2.55, 0.08);
            face('metal', frame, e, u, 2.62, -0.26, w, 0.07, 0.08);
        }
        face('wall', frame, e, u, h - 0.62, -0.1, bayW - 0.35, 0.72, 0.28);
        if (withSign) {
            sign(e, u, h - 0.62, 0.06, Math.min(w, 4.2));
            for (const s of [-1, 1]) {
                face('metal', 0x2b2f33, e, u + s * Math.min(w, 4.2) * 0.32, h - 0.14, 0.22, 0.04, 0.04, 0.42);
                face('glow', 0xffdca0, e, u + s * Math.min(w, 4.2) * 0.32, h - 0.19, 0.42, 0.16, 0.08, 0.12);
            }
            const stripes = Math.max(3, Math.round(w / 0.42));
            for (let k = 0; k < stripes; k++) {
                const su = u - w / 2 + (k + 0.5) * w / stripes;
                face('wall', k % 2 ? 0xf3ece0 : accent, e, su, h - 1.22, 0.5, w / stripes, 0.05, 1.15, 0.34, 0);
                face('wall', k % 2 ? 0xf3ece0 : accent, e, su, h - 1.53, 1.04, w / stripes, 0.2, 0.03, 0, 0);
            }
        }
        spill(e, u, bayW, 0xffc680);
    }

    // ---- Building A: stone apartments over shops ----
    function apartments(fp) {
        const E = edgesOf(fp.polygon), G = 4.3, F = 3.25, floors = 5, top = G + floors * F;
        const stone = 0xe4d3b4, stoneDark = 0xc9b391, trim = 0xf6efe0, frame = 0x2f3b45, iron = 0x24282c;
        const awn = [0x1f6f73, 0x9c3d33, 0x2f4a7a, 0x4a6b3a];
        let shopNo = 0;
        E.forEach((e, ei) => {
            const bays = Math.max(1, Math.round(e.len / 3.6)), bw = e.len / bays;
            for (let b = 0; b <= bays; b++) {
                const u = -e.len / 2 + b * bw, pw = (b === 0 || b === bays) ? 0.5 : 0.62;
                const uu = b === 0 ? u + pw / 2 : b === bays ? u - pw / 2 : u;
                face('wall', stone, e, uu, G + floors * F / 2, -0.25, pw, floors * F, 0.5);
                face('wall', trim, e, uu, G / 2, -0.17, pw, G, 0.44);
                face('wall', stoneDark, e, uu, 0.45, -0.1, pw + 0.12, 0.9, 0.44);
                face('wall', stoneDark, e, uu, G - 0.22, -0.05, pw + 0.14, 0.2, 0.44);
            }
            for (let b = 0; b < bays; b++) {
                const u = -e.len / 2 + (b + 0.5) * bw, ow = bw - 0.62;
                const door = ei === 0 && b === Math.floor(bays / 2);
                shop(e, u, bw, G, frame, awn[shopNo % 4], door, !door && b % 2 === 0 && e.len > 6);
                shopNo += b % 2 === 0 ? 1 : 0;
                for (let f = 0; f < floors; f++) {
                    const y0 = G + f * F, ww = Math.min(1.9, ow - 0.2), wy = y0 + 1.62, side = (ow - ww) / 2;
                    face('wall', stone, e, u, y0 + 0.36, -0.25, ow, 0.72, 0.5);
                    face('wall', stone, e, u, y0 + F - 0.36, -0.25, ow, 0.72, 0.5);
                    for (const s of [-1, 1]) if (side > 0.01) face('wall', stone, e, u + s * (ww + side) / 2, wy, -0.25, side, F - 1.44, 0.5);
                    pane(e, u, wy, -0.26, ww, F - 1.44, 0);
                    for (const s of [-1, 0, 1]) face('metal', s ? frame : trim, e, u + s * ww / 2, wy, -0.22, s ? 0.09 : 0.05, F - 1.44, 0.07);
                    face('metal', trim, e, u, wy + 0.42, -0.22, ww, 0.05, 0.06);
                    face('wall', trim, e, u, y0 + 0.69, 0.03, ww + 0.3, 0.12, 0.3);
                    face('wall', trim, e, u, y0 + F - 0.6, 0.02, ww + 0.34, 0.2, 0.22);
                    if (f % 2 === 0) face('wall', trim, e, u, y0 + F - 0.46, 0.07, ww + 0.46, 0.08, 0.32);
                    const balcony = e.len > 6 && (f === 1 || f === 3) && b % 2 === 1;
                    if (balcony) {
                        face('wall', trim, e, u, y0 + 0.62, 0.42, ow + 0.1, 0.14, 1.0);
                        for (const s of [-1, 1]) face('wall', stoneDark, e, u + s * ow * 0.34, y0 + 0.4, 0.17, 0.16, 0.34, 0.4, 0, 0);
                        face('metal', iron, e, u, y0 + 1.6, 0.88, ow + 0.1, 0.06, 0.06);
                        for (const s of [-1, 1]) face('metal', iron, e, u + s * (ow + 0.04) / 2, y0 + 1.6, 0.45, 0.06, 0.06, 0.92);
                        for (let k = 0; k <= 10; k++) face('metal', iron, e, u - ow / 2 + ow * k / 10, y0 + 1.14, 0.88, 0.035, 0.9, 0.035);
                        face('wall', 0xa35b3d, e, u - ow * 0.3, y0 + 0.86, 0.55, 0.6, 0.34, 0.3);
                        for (let k = 0; k < 3; k++) { const [x, z] = at(e, u - ow * 0.3 + (k - 1) * 0.18, 0.55); put('wall', new THREE.IcosahedronGeometry(0.17, 0).translate(x, y0 + 1.14 + rand() * 0.1, z), 0x4f8a45, 0.25); }
                    } else if (rand() < 0.12) {
                        face('metal', 0xc8cdd0, e, u + ww * 0.18, y0 + 0.9, 0.14, 0.75, 0.42, 0.34);
                        face('metal', 0x4a5055, e, u + ww * 0.18, y0 + 0.9, 0.32, 0.55, 0.28, 0.02);
                    }
                }
            }
            // Downpipe near one corner of the long facades
            if (e.len > 8) face('metal', 0x6d675c, e, e.len / 2 - 0.55, top / 2, 0.08, 0.14, top, 0.14);
        });
        band('wall', trim, E, G + 0.1, 0.24, 0.22);
        band('wall', stoneDark, E, G - 0.06, 0.1, 0.12);
        band('wall', trim, E, G + 2 * F, 0.16, 0.12);
        band('wall', stoneDark, E, top + 0.05, 0.22, 0.12);
        E.forEach(e => { for (let u = -e.len / 2 + 0.3; u < e.len / 2 - 0.2; u += 0.55) face('wall', trim, e, u, top + 0.26, 0.14, 0.22, 0.2, 0.36); });
        band('wall', trim, E, top + 0.48, 0.24, 0.55, 0.8);
        band('wall', 0x4b5560, E, top + 0.66, 0.12, 0.62, 0.9);
        band('wall', stone, E, top + 1.15, 0.9, -0.05, 0.3);
        band('wall', trim, E, top + 1.66, 0.12, 0.06, 0.45);
        roofDeck(fp.polygon, top + 0.72, 0x6a6660);
        // Roof: stair house, timber water tank, plant
        const y = top + 0.72;
        box('wall', stoneDark, -522, y + 1.4, -767, 3.4, 2.8, 3);
        box('wall', 0x4b5560, -522, y + 2.9, -767, 3.8, 0.2, 3.4);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box('metal', iron, -534 + dx, y + 0.9, -774 + dz, 0.14, 1.8, 0.14);
        cyl('wall', 0x8a6244, -534, y + 3.0, -774, 1.5, 2.4, 14);
        for (const h of [2.0, 3.0, 4.0]) cyl('metal', iron, -534, y + h, -774, 1.53, 0.07, 14);
        cyl('wall', 0x5d4433, -534, y + 4.6, -774, 1.65, 0.8, 14, 0.1);
        acUnit(-528, y, -774); acUnit(-525, y, -774); acUnit(-521, y, -773);
    }

    // ---- Building B: curtain-wall offices with a rounded corner ----
    function offices(fp) {
        const E = edgesOf(fp.polygon), G = 4.8, F = 3.45, floors = 6, top = G + floors * F;
        const stone = 0x2c333b, metal = 0x6f7f8c, fin = 0xb08a52, slab = 0xc9ced1;
        E.forEach((e, ei) => {
            const curve = e.len < 1.5;
            const bays = curve ? 1 : Math.max(1, Math.round(e.len / 1.55)), bw = e.len / bays;
            for (let f = 0; f < floors; f++) {
                const y0 = G + f * F;
                for (let b = 0; b < bays; b++) {
                    const u = -e.len / 2 + (b + 0.5) * bw;
                    pane(e, u, y0 + 0.55 + (F - 0.55) / 2, -0.14, bw + (curve ? 0.02 : 0), F - 0.55, 1);
                }
                face('metal', stone, e, 0, y0 + 0.27, -0.2, e.len + (curve ? 0.05 : 0), 0.54, 0.3, 0, 0);
                face('metal', metal, e, 0, y0 + 1.35, -0.1, e.len + (curve ? 0.05 : 0), 0.05, 0.08, 0, 0);
            }
            for (let b = 0; b <= (curve ? 0 : bays); b++) {
                const u = -e.len / 2 + b * bw;
                face('metal', metal, e, u, G + floors * F / 2, -0.07, 0.07, floors * F, 0.14, 0, 0);
                if (!curve && b % 3 === 0) face('metal', fin, e, u, G + floors * F / 2, 0.13, 0.09, floors * F, 0.42, 0, 0);
            }
            // Lobby and shops
            const lobby = curve ? 1 : Math.max(1, Math.round(e.len / 4)), lw = e.len / lobby;
            for (let b = 0; b <= (curve ? 0 : lobby); b++) {
                const u = -e.len / 2 + b * lw, uu = b === 0 ? u + 0.2 : b === lobby ? u - 0.2 : u;
                face('wall', stone, e, curve ? u : uu, G / 2, -0.22, curve ? 0.08 : 0.4, G, 0.44);
            }
            for (let b = 0; b < lobby; b++) {
                const u = -e.len / 2 + (b + 0.5) * lw;
                if (curve) {
                    pane(e, u, 2.15, -0.3, lw + 0.02, 3.3, 2);
                    face('wall', stone, e, u, G - 0.55, -0.2, lw + 0.04, 1.0, 0.3);
                    face('wall', 0x3a424a, e, u, 0.28, -0.18, lw + 0.04, 0.5, 0.3);
                    continue;
                }
                const door = e.len > 8 && b === Math.floor(lobby / 2);
                shop(e, u, lw, G, stone, 0x2b3f55, door, !door && e.len > 8 && b % 2 === 0 && ei % 2 === 0);
                if (door) {
                    face('metal', stone, e, u, 3.55, 0.9, lw + 1.2, 0.18, 2.2);
                    face('glow', 0xfff0cc, e, u, 3.45, 1.6, lw + 0.8, 0.04, 0.1);
                    for (const s of [-1, 1]) face('metal', fin, e, u + s * (lw / 2 + 0.3), 3.95, 0.9, 0.04, 0.04, 2.0, -0.38, 0);
                }
            }
        });
        band('wall', slab, E, G, 0.3, 0.35);
        for (let f = 1; f < floors; f++) band('metal', slab, E, G + f * F + 0.02, 0.09, 0.16, 0.3);
        band('wall', slab, E, top + 0.15, 0.4, 0.45, 0.8);
        band('metal', stone, E, top + 0.85, 1.0, 0.02, 0.2);
        band('metal', metal, E, top + 1.4, 0.08, 0.1, 0.3);
        roofDeck(fp.polygon, top + 0.34, 0x596066);
        // Set-back penthouse with terrace planting, plant room and mast
        const y = top + 0.34, c = fp.polygon.reduce((a, p) => [a[0] + p[0] / fp.polygon.length, a[1] + p[1] / fp.polygon.length], [0, 0]);
        const inner = fp.polygon.map(p => [c[0] + (p[0] - c[0]) * 0.68, c[1] + (p[1] - c[1]) * 0.68]);
        const IE = edgesOf(inner);
        IE.forEach(e => {
            const bays = Math.max(1, Math.round(e.len / 1.5)), bw = e.len / bays;
            for (let b = 0; b < bays; b++) pane(e, -e.len / 2 + (b + 0.5) * bw, y + 1.55, -0.1, bw + 0.02, 2.9, 1);
            for (let b = 0; b <= (e.len < 1.5 ? 0 : bays); b++) face('metal', metal, e, -e.len / 2 + b * bw, y + 1.55, -0.05, 0.07, 3.0, 0.12, 0, 0);
        });
        band('wall', slab, IE, y + 3.15, 0.28, 0.7, 1.2);
        roofDeck(inner, y + 3.3, 0x4c5358);
        E.forEach(e => {
            for (let u = -e.len / 2 + 1; u < e.len / 2 - 1; u += 3.4) {
                face('wall', 0x3b434a, e, u, y + 0.35, -1.1, 1.4, 0.55, 0.7);
                const [x, z] = at(e, u, -1.1);
                for (let k = 0; k < 3; k++) put('wall', new THREE.IcosahedronGeometry(0.34, 0).translate(x + (k - 1) * 0.3, y + 0.85, z), 0x4c8547, 0.3);
            }
        });
        acUnit(c[0] - 2, y + 3.3, c[1]); acUnit(c[0] + 1, y + 3.3, c[1] + 1);
        cyl('metal', metal, c[0] + 3, y + 6.3, c[1] - 2, 0.09, 6, 6, 0.03);
        box('glow', 0xff4438, c[0] + 3, y + 9.35, c[1] - 2, 0.18, 0.18, 0.18);
    }

    baseY = site.footprints.buildingA.baseY;
    apartments(site.footprints.buildingA);
    baseY = site.footprints.buildingB.baseY;
    offices(site.footprints.buildingB);

    baseY = 0;
    // ---- Street dressing between the buildings and the road ----
    function tree(x, z) {
        box('wall', 0x8f8a80, x, 0.45, z, 1.6, 0.5, 1.6);
        box('wall', 0x4a3728, x, 0.72, z, 1.35, 0.06, 1.35);
        cyl('wall', 0x6b4f38, x, 2.0, z, 0.16, 2.8, 7, 0.1);
        for (const [dx, dy, dz, r] of [[0, 3.9, 0, 1.25], [0.7, 3.4, 0.3, 0.85], [-0.6, 3.5, -0.4, 0.9], [0.1, 4.7, -0.2, 0.8]])
            put('wall', new THREE.IcosahedronGeometry(r, 1).translate(x + dx, dy, z + dz), 0x4f8a3f, 0.22);
    }
    function lamp(x, z, dir) {
        cyl('metal', 0x2c3236, x, 2.6, z, 0.11, 5, 8, 0.07);
        box('metal', 0x2c3236, x, 5.05, z + dir * 0.45, 0.1, 0.1, 1.0);
        box('metal', 0x2c3236, x, 4.98, z + dir * 0.95, 0.42, 0.16, 0.55);
        box('glow', 0xffe3ae, x, 4.89, z + dir * 0.95, 0.34, 0.03, 0.45);
    }
    function bench(x, z) {
        box('wall', 0x9a6b45, x, 0.65, z, 1.8, 0.09, 0.5);
        box('wall', 0x9a6b45, x, 1.02, z - 0.27, 1.8, 0.42, 0.08);
        for (const s of [-0.75, 0.75]) box('metal', 0x2c3236, x + s, 0.42, z, 0.09, 0.45, 0.45);
    }
    for (const x of [-546, -534, -512, -501, -490, -456]) tree(x, -782.6);
    for (const x of [-540, -516, -494, -470]) lamp(x, -784.2, -1);
    for (const x of [-540, -516, -494, -470]) lamp(x, -795.8, 1);
    bench(-507, -781.9); bench(-485, -781.9);
    for (let x = -548; x <= -454; x += 3.1) cyl('metal', 0x41484d, x, 0.6, -784.7, 0.07, 0.8, 8);
    for (const x of [-528.5, -479]) { cyl('metal', 0x2f4f47, x, 0.7, -782.4, 0.28, 0.95, 10); cyl('metal', 0x1f2f2b, x, 1.22, -782.4, 0.31, 0.1, 10); }

    // Paved forecourts so the buildings no longer stand on bare ground.
    cube.dispose();
    function texture(canvas) {
        const map = own(new THREE.CanvasTexture(canvas));
        map.anisotropy = anisotropy;
        return map;
    }
    function merged(list) {
        const geometry = mergeGeometries(list);
        for (const part of list) part.dispose();
        list.length = 0;
        if (!geometry) throw new Error('Invalid Site A geometry');
        return geometry;
    }
    function add(name, geometry, material, shadow = false) {
        const mesh = new THREE.Mesh(own(geometry), own(material));
        mesh.name = name;
        mesh.userData.noBatch = true;
        mesh.castShadow = shadow && PROFILE === 'DESKTOP';
        mesh.receiveShadow = true;
        if (name === 'glow' || name === 'signs' || name === 'spills') mesh.layers.set(DETAIL_LAYER);
        group.add(mesh);
        return mesh;
    }
    const paving = [];
    const pc = document.createElement('canvas');
    pc.width = pc.height = 256;
    const p = pc.getContext('2d');
    p.fillStyle = '#b9b2a6'; p.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++) { p.fillStyle = `rgba(${i % 2 ? 255 : 60},${i % 2 ? 250 : 50},${i % 2 ? 235 : 40},${0.04 + (i * 37 % 11) / 130})`; p.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32); }
    p.strokeStyle = 'rgba(70,62,52,.45)'; p.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { p.strokeRect(i * 32, -2, 0.1, 260); p.strokeRect(-2, i * 32, 260, 0.1); }
    const ptex = texture(pc);
    ptex.colorSpace = THREE.SRGBColorSpace;
    ptex.wrapS = ptex.wrapT = THREE.RepeatWrapping;
    const paveMat = new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.9, envMapIntensity: 0.3 });
    for (const [x0, x1, z0, z1] of [[-552, -450, -781, -756], [-552, -450, -826, -799]]) {
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 5, uv.getY(i) * (z1 - z0) / 5);
        paving.push(g.translate((x0 + x1) / 2, 0.19, (z0 + z1) / 2));
    }
    add('paving', merged(paving), paveMat);
    function solid(name, material) {
        const geometry = new THREE.BufferGeometry(), data = packed[name];
        for (const key of ['position', 'normal', 'color'])
            geometry.setAttribute(key, new THREE.BufferAttribute(data[key].slice(0, data.used), 3));
        add(name, geometry, material, name !== 'glow');
    }
    solid('wall', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.35 }));
    solid('metal', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55, envMapIntensity: 0.8 }));
    const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    solid('glow', glowMat);

    const sc = document.createElement('canvas');
    sc.width = 1024; sc.height = 1024;
    const s = sc.getContext('2d');
    const boards = ['#7a3b2e', '#1f3a5f', '#2f4a3a', '#e9dfc8', '#22272b', '#47603a', '#3b2a55', '#8a6a2f'];
    NAMES.forEach((name, i) => {
        const y = i * 128;
        s.fillStyle = boards[i]; s.fillRect(0, y, 1024, 128);
        s.strokeStyle = 'rgba(255,235,190,.75)'; s.lineWidth = 5; s.strokeRect(12, y + 12, 1000, 104);
        s.fillStyle = i === 3 ? '#27323a' : '#fbf1da';
        s.font = `700 ${i % 2 ? 64 : 70}px Georgia, serif`;
        s.textAlign = 'center'; s.textBaseline = 'middle';
        s.fillText(name, 512, y + 68, 940);
    });
    const stex = texture(sc);
    stex.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshBasicMaterial({ map: stex });
    add('signs', merged(signs), signMat);

    const gc = document.createElement('canvas');
    gc.width = gc.height = 64;
    const gg = gc.getContext('2d'), grad = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#fff'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    gg.fillStyle = grad; gg.fillRect(0, 0, 64, 64);
    const spillMat = new THREE.MeshBasicMaterial({ map: texture(gc), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
    const lights = add('spills', merged(spills), spillMat);

    // Glass with a fake room behind it (interior mapping) and a fake sky/skyline reflection.
    const glass = new THREE.ShaderMaterial({
        precision: 'highp', fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uNight: { value: 0 } }]),
        vertexShader: `
            attribute float seed; attribute vec2 size;
            varying vec2 vUv, vSize; varying float vSeed; varying vec3 vPos, vN;
            #include <fog_pars_vertex>
            void main() {
                vUv = uv; vSize = size; vSeed = seed;
                vPos = (modelMatrix * vec4(position, 1.0)).xyz;
                vN = normalize(mat3(modelMatrix) * normal);
                vec4 mvPosition = viewMatrix * vec4(vPos, 1.0);
                gl_Position = projectionMatrix * mvPosition;
                #include <fog_vertex>
            }`,
        fragmentShader: `
            uniform float uNight;
            varying vec2 vUv, vSize; varying float vSeed; varying vec3 vPos, vN;
            #include <fog_pars_fragment>
            float h(float n) { return fract(sin(mod(n, 251.0) * 7.13) * 103.7); }
            void main() {
                float kind = floor((vSeed + 0.5) / 1000.0), id = floor(vSeed - kind * 1000.0 + 0.5);
                vec3 n = normalize(vN);
                vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), n));
                vec3 view = normalize(vPos - cameraPosition);
                vec3 rd = vec3(dot(view, t), view.y, max(-dot(view, n), 0.001));
                rd.x = abs(rd.x) < 0.001 ? 0.001 : rd.x;
                rd.y = abs(rd.y) < 0.001 ? 0.001 : rd.y;
                vec3 room = vec3(vSize, kind > 0.5 && kind < 1.5 ? 4.0 : 2.8);
                vec3 ro = vec3(vUv * vSize, 0.0);
                vec3 k = (step(vec3(0.0), rd) * room - ro) / rd;
                float d = min(min(k.x, k.y), k.z);
                vec3 p = ro + rd * d;
                vec3 tint = kind < 0.5 ? mix(vec3(0.62, 0.48, 0.36), vec3(0.42, 0.5, 0.52), h(id))
                          : kind < 1.5 ? vec3(0.2, 0.27, 0.34) : mix(vec3(0.86, 0.7, 0.48), vec3(0.55, 0.7, 0.68), h(id));
                vec3 col = tint * 0.7;
                if (k.z <= d) {
                    col = tint;
                    vec2 q = p.xy / room.xy;
                    if (kind < 0.5) {
                        if (q.y < 0.4 && abs(q.x - h(id + 2.0)) < 0.28) col = tint * 0.4;
                        if (q.y > 0.5 && q.y < 0.76 && abs(q.x - h(id + 5.0)) < 0.11) col = vec3(0.8, 0.7, 0.5);
                    } else if (kind > 1.5) {
                        vec2 m = vec2(p.x * 2.8, p.y * 1.6), cell = floor(m), f = fract(m);
                        float pick = h(cell.x + cell.y * 17.0 + id);
                        if (p.y > 0.7 && p.y < 2.4) {
                            if (f.y < 0.1) col = vec3(0.26, 0.17, 0.1);
                            else if (abs(f.x - 0.5) < 0.16 + 0.22 * h(pick + 1.0) && f.y < 0.35 + 0.5 * h(pick + 2.0) && pick > 0.2)
                                col = 0.22 + 0.65 * vec3(h(pick + 3.0), h(pick + 4.0), h(pick + 5.0));
                        }
                        if (p.y < 0.7) col = vec3(0.32, 0.2, 0.13);
                    }
                } else if (k.y <= d) {
                    col = rd.y > 0.0 ? vec3(0.74, 0.72, 0.68) : vec3(0.24, 0.18, 0.13);
                    if (kind > 0.5 && rd.y > 0.0 && fract(p.z * 0.9) < 0.22 && abs(fract(p.x * 0.55) - 0.5) < 0.32) col = vec3(0.82, 0.82, 0.76);
                }
                col *= 1.0 - 0.42 * p.z / room.z;
                float shop = step(1.5, kind);
                float office = step(0.5, kind) * (1.0 - shop);
                float lit = max(shop, step(0.5 - 0.15 * office, h(id + 9.0)));
                col *= mix(mix(0.6, 1.0, shop), mix(0.07, mix(1.6, 1.2, shop), lit), uNight);
                col += vec3(0.22, 0.13, 0.05) * uNight * lit * (1.0 - 0.7 * shop) * (1.0 - office * 0.7);
                // Curtains at home, blinds at the office
                float side = abs(vUv.x - 0.5);
                float curtain = (1.0 - step(0.5, kind)) * step(0.5, h(id + 3.0)) * step(0.5 - 0.25 * h(id + 4.0), side);
                col = mix(col, vec3(0.84, 0.77, 0.66) * (0.62 + 0.14 * sin(vUv.x * 80.0)) * mix(1.0, 0.45 + lit, uNight), curtain);
                float blind = office * step(1.0 - 0.6 * h(id + 6.0), vUv.y) * step(0.45, h(id + 7.0));
                col = mix(col, vec3(0.74, 0.76, 0.76) * (1.0 - 0.35 * office) * (0.75 + 0.2 * step(0.5, fract(vUv.y * 22.0))) * mix(1.0, 0.25 + lit, uNight), blind);
                // Reflection: sky gradient above, a dark skyline below the horizon
                vec3 r = reflect(view, n);
                float az = dot(r.xz, r.xz) < 1e-8 ? 0.0 : atan(r.z, r.x);
                float skyline = 0.04 + 0.16 * h(floor(az * 14.0)) * h(floor(az * 14.0) + 3.0);
                vec3 sky = mix(vec3(0.66, 0.68, 0.68), vec3(0.2, 0.38, 0.66), smoothstep(0.0, 0.45, r.y));
                vec3 refl = r.y < skyline ? mix(vec3(0.16, 0.19, 0.23), vec3(0.34, 0.33, 0.33), h(floor(az * 14.0) + floor(r.y * 30.0) * 7.0)) : sky;
                float fres = pow(1.0 - clamp(dot(-view, n), 0.0, 1.0), 3.0);
                float amount = mix(mix(0.2, 0.42, office), 0.08, shop) + mix(0.55, 0.4, shop) * fres;
                col = mix(col, refl * mix(vec3(1.0), vec3(0.55, 0.76, 0.92), office), amount * (1.0 - 0.85 * uNight));
                gl_FragColor = vec4(col, 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                #include <fog_fragment>
            }`,
    });
    add('glass', merged(panes), glass);

    let lastNight;
    return function sync(night = 0) {
        if (lastNight === night) return;
        lastNight = night;
        glass.uniforms.uNight.value = night;
        glowMat.color.setScalar(0.55 + night * 1.3);
        signMat.color.setScalar(0.85 + night * 0.35);
        lights.visible = night > 0.01;
        spillMat.opacity = night * 0.5;
    };
}
