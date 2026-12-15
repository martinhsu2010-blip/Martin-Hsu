// T-023. Visual replacement only. All base world data stays in place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const hash = (x, z, k) => { let n = (x * 73856093) ^ (z * 19349663) ^ (k * 83492791); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function assignType(b) {
    const x = Math.round(b.x), z = Math.round(b.z), r = hash(x, z, 1);
    if (!b.infill) return { CBD: 'A1', HOTEL: 'A2', OLD: 'A5' }[b.district] || (Math.round(x / 10 + z / 10) % 2 ? 'A3' : 'A4');
    if (b.h <= 12 && r < .45) return 'B1';
    if (b.district === 'CBD') return r < .12 ? 'B3' : (r < .2 ? 'B1' : 'B2');
    if (b.district === 'MID') return r < .08 ? 'B3' : (r < .14 ? 'B1' : (r < .34 ? 'B2' : 'B4'));
    return r < .12 ? 'B1' : 'B5';
}

const SHOPS = ['SUNRISE DINER', 'CORAL CAFE', 'BAYSIDE DELI', 'LIME & SALT', 'OCEAN PHARMACY', 'PIXEL RECORDS', 'SEAGULL SAVINGS', 'VERDE FLOWERS',
    'BLUE HERON BOOKS', 'MARISOL BAKERY', 'THE BARBER CO.', 'PALM LAUNDRY', 'CUBANO GRILL', 'NEON NOODLE', 'SURF & SKATE', 'VICE TAILORS',
    'LUCKY 7 MARKET', 'HARBOR HARDWARE', 'GELATO MIA', 'TACO PLAYA', 'DOWNTOWN DENTAL', 'CITY CLINIC', 'METRO OPTICS', 'MANGO JUICE',
    'BISCAYNE PIZZA', 'ART DECO GALLERY', 'SEA BREEZE HOTEL', 'THE FLAMINGO', 'ORCHID PLAZA', 'HORIZON TRUST'];

export async function installCity({
    WORLD, scene, camera, renderer, ROAD_NET, STATE, PROFILE, DETAIL_LAYER, sunLight,
    cityDistrict, showcaseFacadeAnisotropy, siteA, lightHooks
}) {
    // Needs WebGL2 and highp fragment precision (WebGL2 guarantees it); otherwise refuse before touching
    // anything, so the caller keeps the base city.
    { const cap = renderer.capabilities; if (!cap.isWebGL2 || cap.precision !== 'highp') throw Object.assign(new Error('T-023 needs WebGL2 with highp'), { t023Refused: true }); }
    const q = new URLSearchParams(location.search).get('citylite');
    const lite = q === '1' || (q !== '0' && PROFILE !== 'DESKTOP');
    const ranges = new URLSearchParams(location.search).get('kit') === '1' ? new Map() : null;
    const kit = { state: ranges ? 'loading' : 'refused', counts: {} };
    let swap;
    function failKit(error) {
        swap?.dispose();
        swap = null;
        kit.state = 'failed';
        console.warn('[T-025] restored city', error);
    }
    const house = new URLSearchParams(location.search).get('house') === '1';
    const start = performance.now();
    while (house && siteA?.v2State === 'loading') {
        if (performance.now() - start >= 10000) throw new Error('Site A timeout');
        await new Promise(resolve => setTimeout(resolve, 16));
    }
    const sites = house && siteA ? [siteA.footprints.buildingA, siteA.footprints.buildingB] : [];
    const outsideSite = r => !sites.some(f => r.x + r.w / 2 >= f.minX && r.x - r.w / 2 <= f.maxX &&
        r.z + r.d / 2 >= f.minZ && r.z - r.d / 2 <= f.maxZ);
    // Parcels = WORLD.roofs (one entry per city building; main buildings first, then infill). WORLD.roofs
    // has no district: infill takes it from WORLD.cityInfill (same x, z), a main building from its block
    // centre (the blockX/blockZ grid of the main-building loop), exactly as the game assigned it.
    const BLOCK_X = [-510, -330, -180, -60, 55, 165], BLOCK_Z = [-660, -540, -420, -300, -180, -60, 60, 180, 300, 420, 540, 660];
    const snap = (v, a) => a.reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b, a[0]);
    const infillAt = new Map((WORLD.cityInfill || []).map(b => [b.x + ',' + b.z, b]));
    const parcels = WORLD.roofs.filter(outsideSite).map(r => r.infill
        ? { x: r.x, z: r.z, w: r.w, d: r.d, h: r.h, district: infillAt.get(r.x + ',' + r.z).district, infill: true }
        : { x: r.x, z: r.z, w: r.w, d: r.d, h: r.h, district: cityDistrict(snap(r.x, BLOCK_X), snap(r.z, BLOCK_Z)), infill: false });
    // The 4 parcels that carry the game's rooftop billboards get no roof equipment (spec s3).
    for (const r of (WORLD.roofs || []).filter(r => !r.penthouse).sort((a, b) => b.h - a.h).slice(0, 4)) for (const b of parcels) if (!b.infill && Math.abs(b.x - r.x) < 0.5 && Math.abs(b.z - r.z) < 0.5) b.noRoof = true;
    for (const b of parcels) b.t = assignType(b);

    const group = new THREE.Group();
    group.name = 'T023-city';
    group.userData.noBatch = true;

    // ---------- geometry kit (local frame: footprint centred at origin, y = 0 at ground) ----------
    let K, rnd = 1;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    const col = new THREE.Color();
    const newKit = () => ({ wall: [], glass: [], glow: [], sign: [], buf: SCR.reset() });
    // Shared scratch buffers (grown on demand) for one kit's detail vertices.
    const SCR = { cap: 0, n: 0, pos: null, nor: null, col: null, uv: null,
        reset() { this.n = 0; return this; },
        need(k) { if (this.n + k <= this.cap) return; const c = Math.max(65536, (this.n + k) * 2), g = (a, w) => { const b = new Float32Array(c * w); if (a) b.set(a.subarray(0, this.n * w)); return b; }; this.pos = g(this.pos, 3); this.nor = g(this.nor, 3); this.col = g(this.col, 3); this.uv = g(this.uv, 2); this.cap = c; },
        v(px, py, pz, nx, ny, nz, r, gg, b, u) { const i = this.n++, j = i * 3; this.pos[j] = px; this.pos[j + 1] = py; this.pos[j + 2] = pz; this.nor[j] = nx; this.nor[j + 1] = ny; this.nor[j + 2] = nz; this.col[j] = r; this.col[j + 1] = gg; this.col[j + 2] = b; this.uv[i * 2] = u; this.uv[i * 2 + 1] = 0.0625; } };
    // Detail geometry is written straight into flat arrays (one per kit); finishKit turns them into a
    // single BufferGeometry. Much faster than one three.js geometry per box.
    function emitGeo(g, cr, cg, cb, glowing) {
        const B = K.buf, p = g.attributes.position, n = g.attributes.normal, u = glowing ? 0.9375 : 0.6875;
        B.need(p.count);
        for (let i = 0; i < p.count; i++) {
            const y = p.getY(i), ao = glowing ? 1 : 0.72 + 0.28 * Math.min(1, Math.max(0, y / 2.5));
            B.v(p.getX(i), y, p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), cr * ao, cg * ao, cb * ao, u);
        }
    }
    // Unit box (36 vertices, three.js winding) used for every detail box; tilt = rotation about x first.
    const UB = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), UP = UB.attributes.position.array, UN = UB.attributes.normal.array;
    function emitBox(x, y, z, sx, sy, sz, ry, cr, cg, cb, glowing, tilt = 0) {
        const B = K.buf, c = Math.cos(ry), sn = Math.sin(ry), ct = Math.cos(tilt), st = Math.sin(tilt), u = glowing ? 0.9375 : 0.6875;
        B.need(36);
        for (let i = 0; i < 108; i += 3) {
            let lx = UP[i] * sx, ly = UP[i + 1] * sy, lz = UP[i + 2] * sz, nx = UN[i], ny = UN[i + 1], nz = UN[i + 2];
            if (tilt) { const y1 = ly * ct - lz * st, z1 = ly * st + lz * ct; ly = y1; lz = z1; const n1 = ny * ct - nz * st, n2 = ny * st + nz * ct; ny = n1; nz = n2; }
            const wy = y + ly, ao = glowing ? 1 : 0.72 + 0.28 * Math.min(1, Math.max(0, wy / 2.5));
            B.v(x + c * lx + sn * lz, wy, z - sn * lx + c * lz, c * nx + sn * nz, ny, -sn * nx + c * nz, cr * ao, cg * ao, cb * ao, u);
        }
    }
    function finishKit() {
        const B = K.buf;
        if (B.n) {
            const g = new THREE.BufferGeometry(), n = B.n;
            g.setAttribute('position', new THREE.BufferAttribute(B.pos.slice(0, n * 3), 3));
            g.setAttribute('normal', new THREE.BufferAttribute(B.nor.slice(0, n * 3), 3));
            g.setAttribute('color', new THREE.BufferAttribute(B.col.slice(0, n * 3), 3));
            g.setAttribute('uv', new THREE.BufferAttribute(B.uv.slice(0, n * 2), 2));
            K.wall.push(g);
        }
        K.buf = null;
    }
    // facadeOnly kits skip every 3D detail but consume rand() the same way, so a later full
    // build of the same building produces identical facades and matching details.
    // Kit modes: 'full' everything as geometry (infill); 'facade' facades only; 'boxes' facades + detail
    // boxes as instance records (large buildings, at load); 'geo' only the non-box detail geometry.
    // Every mode consumes rand() identically, so all passes over one building agree.
    const skipGeo = () => K.mode === 'facade' || K.mode === 'boxes', skipBox = () => K.mode === 'facade' || K.mode === 'geo';
    function boxOut(x, y, z, sx, sy, sz, ry, glowing, tilt = 0) {
        if (y + sy / 2 > K.roofCut + 1.2) return; // billboard parcel: nothing rises > 1.2 m above the roof
        if (K.mode === 'boxes') K.sink.push(x, y, z, sx, sy, sz, ry, tilt, col.r, col.g, col.b, glowing ? 1 : 0);
        else emitBox(x, y, z, sx, sy, sz, ry, col.r, col.g, col.b, glowing, tilt);
    }
    function put(bucket, g, hex, jitter = 0.04) {
        if (skipGeo()) { g.dispose(); rand(); return; }
        if (g.index) { const src = g; g = src.toNonIndexed(); src.dispose(); }
        const glowing = bucket === 'glow';
        { const uv = g.attributes.uv, cx = glowing ? 0.875 + 0.0625 : 0.625 + 0.0625; for (let i = 0; i < uv.count; i++) uv.setXY(i, cx, 0.0625); }
        if (glowing || bucket === 'sign') bucket = 'wall';
        col.setHex(hex).multiplyScalar(1 + (rand() - 0.5) * jitter);
        if (K.roofCut < 1e9) { g.computeBoundingBox(); if (g.boundingBox.max.y > K.roofCut + 1.2) { g.dispose(); return; } }
        if (bucket === 'wall') { emitGeo(g, col.r, col.g, col.b, glowing); g.dispose(); return; }
        const p = g.attributes.position, c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
            const ao = glowing ? 1 : 0.72 + 0.28 * Math.min(1, Math.max(0, p.getY(i) / 2.5));
            c[i * 3] = col.r * ao; c[i * 3 + 1] = col.g * ao; c[i * 3 + 2] = col.b * ao;
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        K[bucket].push(g);
    }
    function box(bucket, hex, x, y, z, sx, sy, sz, ry = 0, jitter) {
        if (skipBox() && (bucket === 'wall' || bucket === 'glow' || bucket === 'sign')) { rand(); return; }
        if (K.mode === 'facade') { rand(); return; }
        if (bucket === 'wall' || bucket === 'glow' || bucket === 'sign') {
            const glowing = bucket === 'glow';
            col.setHex(hex).multiplyScalar(1 + (rand() - 0.5) * (jitter === undefined ? 0.04 : jitter));
            boxOut(x, y, z, sx, sy, sz, ry || 0, glowing);
            return;
        }
        if (skipGeo()) { rand(); return; }
        const g = new THREE.BoxGeometry(sx, sy, sz);
        if (ry) g.rotateY(ry);
        put(bucket, g.translate(x, y, z), hex, jitter);
    }
    const cyl = (bucket, hex, x, y, z, r, h, seg = 10, top = r) => skipGeo() ? void rand() : put(bucket, new THREE.CylinderGeometry(top, r, h, seg).translate(x, y, z), hex);
    // Rectangle edges, front (+z) first.
    function rectEdges(w, d, cx = 0, cz = 0) {
        return [
            { len: w, n: [0, 1], t: [1, 0], mid: [cx, cz + d / 2], ry: 0 },
            { len: d, n: [1, 0], t: [0, -1], mid: [cx + w / 2, cz], ry: Math.PI / 2 },
            { len: w, n: [0, -1], t: [-1, 0], mid: [cx, cz - d / 2], ry: Math.PI },
            { len: d, n: [-1, 0], t: [0, 1], mid: [cx - w / 2, cz], ry: -Math.PI / 2 },
        ];
    }
    const at = (e, u, out) => [e.mid[0] + e.t[0] * u + e.n[0] * out, e.mid[1] + e.t[1] * u + e.n[1] * out];
    function face(bucket, hex, e, u, y, out, w, h, d, jitter) { const [x, z] = at(e, u, out); box(bucket, hex, x, y, z, w, h, d, e.ry, jitter); }
    const band = (bucket, hex, E, y, h, out, depth = 0.4) => E.forEach(e => face(bucket, hex, e, 0, y, out - depth / 2, e.len + out * 2, h, depth, 0));
    // Facade quad drawn by the shader. kind: 0 punched windows, 1 curtain wall, 2 shopfront, 3 brick, 4 parking deck.
    function facade(e, u, y0, w, h, out, kind, cellW, cellH, wallHex, winW = 0.55, winH = 0.6, flat = false) {
        if (K.mode === 'geo') { rand(); return; }
        const [x, z] = at(e, u, out);
        col.setHex(wallHex);
        K.glass.push({ x, z, y0, w, h, ry: e.ry, flat, kind, cellW, cellH, winW, winH,
            seed: Math.floor(rand() * 900), r: col.r, g: col.g, b: col.b });
    }

    // Write directly into the two final vertex buffers. No PlaneGeometry per window wall
    // and no per-parcel copy of an infill template.
    function addFacades(records) {
        const geometry = new THREE.BufferGeometry();
        const n = records.reduce((sum, r) => sum + 6 * r.quads.length, 0);
        const attribute = (name, width) => {
            const a = new THREE.BufferAttribute(new Float32Array(n * width), width);
            geometry.setAttribute(name, a);
            return a;
        };
        const position = attribute('position', 3), normal = attribute('normal', 3), uv = attribute('uv', 2);
        const size = attribute('size', 2), cell = attribute('cell', 2), win = attribute('win', 2);
        const kind = attribute('kind', 2), wall = attribute('wallc', 3);
        const corners = [[0, 1], [0, 0], [1, 1], [0, 0], [1, 0], [1, 1]];
        let i = 0;
        for (const { b, quads, G = 0, sy = 1, tint } of records) {
            if (ranges) ranges.set(b, { position, start: i * 3, length: quads.length * 18 });
            const c = Math.cos(b.ry), sn = Math.sin(b.ry);
            const swap = Math.abs(sn) > 0.5;
            const sx = b.infill ? (swap ? b.d : b.w) / 10 : 1;
            const sz = b.infill ? (swap ? b.w : b.d) / 10 : 1;
            const stretch = y => y > G + 0.01 ? G + (y - G) * sy : y;
            for (const q of quads) {
                const ca = Math.cos(q.ry), sa = Math.sin(q.ry);
                const bottom = stretch(q.y0), height = q.flat ? q.h : stretch(q.y0 + q.h) - bottom;
                for (const [u, v] of corners) {
                    const dx = (u - 0.5) * q.w;
                    const x = (q.x + ca * dx) * sx;
                    const z = (q.z - sa * dx - (q.flat ? (v - 0.5) * q.h : 0)) * sz;
                    position.setXYZ(i, b.x + c*x + sn*z, bottom + (q.flat ? 0 : height*v), b.z - sn*x + c*z);
                    if (q.flat) normal.setXYZ(i, 0, 1, 0);
                    else normal.setXYZ(i, c*sa + sn*ca, 0, c*ca - sn*sa);
                    uv.setXY(i, u, v);
                    size.setXY(i, q.w, height);
                    cell.setXY(i, q.cellW, q.cellH * height / q.h);
                    win.setXY(i, q.winW, q.winH);
                    kind.setXY(i, q.kind, q.seed);
                    if (tint) wall.setXYZ(i, q.r*tint.r, q.g*tint.g, q.b*tint.b);
                    else wall.setXYZ(i, q.r, q.g, q.b);
                    i++;
                }
            }
        }
        addMesh([geometry], facadeMat);
        records.length = 0;
    }
    const SIGN_COLS = 4, SIGN_ROWS = 8; // last cell is plain white for glowing parts
    function sign(e, u, y, out, w, idx) {
        if (skipGeo()) return;
        const h = w / 5.2;
        if (y + h / 2 > K.roofCut + 1.2) return; // billboard parcel: no roof sign
        const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv;
        idx = idx % 30; const c = idx % SIGN_COLS, r = Math.floor(idx / SIGN_COLS);
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (c + uv.getX(i)) / SIGN_COLS, 1 - (r + 1 - uv.getY(i)) / SIGN_ROWS);
        const [x, z] = at(e, u, out);
        g.rotateY(e.ry); g.translate(x, y, z);
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
        K.wall.push(g);
    }
    function awning(e, u, y, w, hex) {
        const stripes = lite ? 1 : Math.max(3, Math.round(w / 0.5));
        for (let k = 0; k < stripes; k++) {
            const su = u - w / 2 + (k + 0.5) * w / stripes, c = lite || k % 2 ? hex : 0xf3ece0;
            const [x, z] = at(e, su, 0.6);
            if (skipBox()) { rand(); continue; }
            col.setHex(c).multiplyScalar(1 + (rand() - 0.5) * 0); boxOut(x, y, z, w / stripes, 0.05, 1.3, e.ry, false, 0.32);
        }
        face('wall', hex, e, u, y - 0.32, 1.22, w, 0.26, 0.03, 0);
    }
    function acUnits(x0, y, z0, n) { for (let i = 0; i < n; i++) { box('wall', 0xaeb4b8, x0 + i * 1.8, y + 0.45, z0, 1.4, 0.9, 1.1); if (!lite) box('wall', 0x3c4247, x0 + i * 1.8, y + 0.92, z0, 0.8, 0.06, 0.8); } }
    function waterTank(x, y, z) {
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box('wall', 0x24282c, x + dx, y + 0.9, z + dz, 0.14, 1.8, 0.14);
        cyl('wall', 0x8a6244, x, y + 3.0, z, 1.5, 2.4, lite ? 8 : 14);
        cyl('wall', 0x5d4433, x, y + 4.6, z, 1.65, 0.8, lite ? 8 : 14, 0.1);
    }
    function parapet(E, top, hex, capHex, h = 1.0) {
        band('wall', hex, E, top + h / 2, h, 0.02, 0.3);
        band('wall', capHex, E, top + h + 0.06, 0.12, 0.1, 0.5);
        const [w, d] = [E[0].len, E[1].len];
        const roof = { len: w, n: [0, 0], t: [1, 0], mid: [E[3].mid[0] + w / 2, E[2].mid[1] + d / 2], ry: 0 };
        facade(roof, 0, top + 0.05, w, d, 0, 0, w, d, 0x6a6660, 0, 0, true);
    }
    // Shopfront row along one edge (ground floor).
    function shopRow(e, G, frameHex, awnHex, signBase, every = 1) {
        const bays = Math.max(1, Math.round(e.len / 4.2)), bw = e.len / bays;
        facade(e, 0, 0.5, e.len - 0.3, G - 1.5, 0.04, 2, bw, G - 1.5, frameHex, 0.92, 0.95);
        for (let b = 0; b <= bays; b++) face('wall', frameHex, e, -e.len / 2 + b * bw, G / 2, 0.1, 0.45, G, 0.3);
        face('wall', frameHex, e, 0, 0.25, 0.12, e.len, 0.5, 0.3, 0);
        face('wall', frameHex, e, 0, G - 0.5, 0.12, e.len, 1.0, 0.3, 0);
        for (let b = 0; b < bays; b++) {
            const u = -e.len / 2 + (b + 0.5) * bw;
            if (b % every === 0) { sign(e, u, G - 0.5, 0.3, Math.min(bw - 0.6, 3.6), signBase + b); awning(e, u, G - 1.25, bw - 0.5, awnHex); }
        }
    }
    // Punched-window floors with sills (and optional eyebrow ledges for Art Deco).
    function windowFloors(E, y0, floors, F, wallHex, cellW, opts = {}) {
        E.forEach((e, ei) => {
            facade(e, 0, y0, e.len, floors * F, 0.02, opts.kind ?? 0, cellW, F, wallHex, opts.winW ?? 0.55, opts.winH ?? 0.58);
            if (lite && !opts.always) return;
            const cells = Math.max(1, Math.round(e.len / cellW)), cw = e.len / cells;
            for (let f = 0; f < floors; f++) {
                const y = y0 + f * F;
                if (opts.sills !== false) for (let c = 0; c < cells; c++) face('wall', opts.sillHex ?? 0xf1ebdf, e, -e.len / 2 + (c + 0.5) * cw, y + F * (0.5 - (opts.winH ?? 0.58) / 2) - 0.06, 0.1, cw * (opts.winW ?? 0.55) + 0.25, 0.1, 0.22, 0);
                if (opts.eyebrow) face('wall', opts.eyebrow, e, 0, y + F * 0.86, 0.45, e.len + 0.6, 0.12, 0.9, 0);
                if (opts.floorBand) face('wall', opts.floorBand, e, 0, y + 0.08, 0.05, e.len + 0.1, 0.16, 0.12, 0);
            }
        });
    }

    // ---------- the ten types; each fills K for one building of footprint w x d, height h ----------
    const PASTEL = [0xf2c6c2, 0xbfe3dc, 0xf6e2b3, 0xc9d7f0, 0xe9d3ec, 0xf7d2b0];
    const BRICK = [0x9b4f3a, 0x8a5a44, 0xa8644a, 0x7d4a3a];
    const helpers = { rectEdges, at, box, put, cyl, face, facade, band, sign, shopRow, acUnits, waterTank, windowFloors, parapet, lite, THREE };
    const gen = {
        // Corner shop or diner: 1-2 storeys, shopfronts on the two street faces, sign, awnings, rooftop sign.
        B1(kit, w, d, h, s) {
            const { rectEdges, box, facade, sign, shopRow, acUnits, windowFloors, parapet, lite } = kit;
            const E = rectEdges(w, d), G = 4.4, wall = PASTEL[s % 6], frame = [0x2f3b45, 0xf1ebdf, 0x1f3a5f][s % 3];
            const awn = [0x1f6f73, 0x9c3d33, 0x2f4a7a, 0xd28a2f, 0x4a6b3a][s % 5];
            shopRow(E[0], G, frame, awn, s * 3, 1);
            shopRow(E[1], G, frame, awn, s * 3 + 2, 2);
            for (const e of [E[2], E[3]]) facade(e, 0, 0, e.len, G, 0.02, 0, 3, G, wall, 0.2, 0.3);
            const top = Math.max(h - 1, G + 0.5);
            if (top - G > 2.5) windowFloors(E, G, 1, top - G, wall, 3.3, { eyebrow: lite ? 0 : 0xffffff });
            else E.forEach(e => facade(e, 0, G, e.len, top - G, 0.02, 0, 3, top - G, wall, 0.01, 0.01));
            parapet(E, top, wall, 0xffffff, 1.0);
            if (s % 3 === 0) { // rooftop pole sign (diner)
                box('wall', 0x2b2f33, w * 0.25, top + 2.2, d * 0.2, 0.25, 4.4, 0.25);
                box('glow', [0xff4f7b, 0x4fd6ff, 0xffd24f][s % 3 === 0 ? (s >> 2) % 3 : 0], w * 0.25, top + 4.6, d * 0.2, 3.2, 1.2, 0.3);
            } else acUnits(-w * 0.25, top, -d * 0.2, 2);
        },
        // Small office or clinic: lobby, ribbon windows, vertical fins, roof plant.
        B2(kit, w, d, h, s) {
            const { rectEdges, at, box, face, facade, sign, acUnits, parapet, lite } = kit;
            const E = rectEdges(w, d), G = 4.6, floors = Math.max(1, Math.round((h - G - 1) / 3.6)), F = (h - G - 1) / floors;
            const clinic = s % 4 === 0, wall = [0xd9d6cf, 0xc3ccd3, 0xe7e1d6, 0x9aa5ad][s % 4];
            facade(E[0], 0, 0.3, w - 1, G - 0.9, 0.03, 2, 2.5, G - 0.9, 0x2a3138, 0.95, 0.95);
            for (const e of E.slice(1)) facade(e, 0, 0, e.len, G, 0.02, 1, 1.6, G, wall, 0.9, 0.7);
            box('wall', 0x30363c, 0, G - 0.3, d / 2 + 1.2, w * 0.55, 0.25, 2.4);
            if (!lite) for (const x of [-w * 0.25, w * 0.25]) box('wall', 0x7b858c, x, (G - 0.4) / 2, d / 2 + 2.2, 0.15, G - 0.4, 0.15);
            E.forEach(e => {
                facade(e, 0, G, e.len, floors * F, 0.02, 1, 1.6, F, wall, 0.92, 0.62);
                if (!lite) for (let k = 0; k <= 4; k++) face('wall', s % 2 ? 0xb08a52 : 0x5c6670, e, -e.len / 2 + 0.3 + k * (e.len - 0.6) / 4, G + floors * F / 2, 0.25, 0.14, floors * F, 0.5, 0);
            });
            parapet(E, h - 1, wall, 0x5c6670, 1.0);
            if (clinic) { const [x, z] = at(E[0], -w * 0.3, 0.3); box('glow', 0x3fe08a, x, G + 1.4, z, 1.6, 0.5, 0.15); box('glow', 0x3fe08a, x, G + 1.4, z, 0.5, 1.6, 0.15); sign(E[0], w * 0.15, G - 0.6, 1.35, 3.6, 21 + (s % 3)); }
            else sign(E[0], 0, G - 0.6, 1.35, 4, 6 + (s % 4) * 5);
            acUnits(-w * 0.3, h - 1, -d * 0.1, lite ? 1 : 3);
            if (!lite) box('wall', 0x9aa0a4, w * 0.3, h + 2, d * 0.25, 0.1, 6, 0.1);
        },
        // Parking garage: open decks, stair tower, blue P sign, light poles on the roof.
        B3(kit, w, d, h, s) {
            const { rectEdges, at, box, face, facade, lite } = kit;
            const E = rectEdges(w, d), floors = Math.max(2, Math.round(h / 3.1)), F = h / floors;
            E.forEach(e => {
                facade(e, 0, 0, e.len, h, 0.0, 4, 3.2, F, 0xc7c3ba, 0.95, 0.62);
                for (let f = 0; f <= floors; f++) face('wall', 0xc9c5bc, e, 0, f * F + 0.1, 0.12, e.len + 0.2, f === 0 ? 0.2 : 0.95, 0.3, 0);
            });
            box('wall', 0xb9b4aa, w / 2 - 1.4, h / 2 + 0.8, -d / 2 + 1.4, 2.8, h + 1.6, 2.8);
            facade(rectEdges(2.8, 2.8, w / 2 - 1.4, -d / 2 + 1.4)[1], 0, 1, 0.9, h - 1, 0.01, 1, 0.9, 3, 0xb9b4aa, 0.9, 0.95);
            const [x, z] = at(E[0], -w * 0.3, 0.3);
            box('glow', 0x2f7dff, x, 3.2, z, 1.4, 1.4, 0.2); box('glow', 0xffffff, x, 3.2, z + 0.06, 0.5, 0.9, 0.12);
            if (!lite) for (const [px, pz] of [[-w * 0.3, -d * 0.3], [w * 0.1, d * 0.3]]) { box('wall', 0x5c6266, px, h + 2.6, pz, 0.15, 5, 0.15); box('glow', 0xfff1c9, px, h + 5.1, pz, 0.8, 0.15, 0.35); }
        },
        // Pastel Art Deco walk-up: eyebrow ledges, centre fin with name, stepped parapet, porch.
        B4(kit, w, d, h, s) {
            const { rectEdges, at, box, facade, band, shopRow, acUnits, windowFloors, parapet, lite } = kit;
            const E = rectEdges(w, d), G = 4.0, floors = Math.max(1, Math.round((h - G - 1.5) / 3.3)), F = (h - G - 1.5) / floors, wall = PASTEL[s % 6], trim = 0xfbf7ef;
            const shop = s % 3 === 0;
            if (shop) shopRow(E[0], G, trim, [0x1f6f73, 0xd28a2f, 0x9c3d33][s % 3], s * 5 + 1, 1);
            else { facade(E[0], 0, 0, w, G, 0.02, 0, 3.3, G, wall, 0.5, 0.55); box('wall', trim, 0, 0.3, d / 2 + 1.2, 3, 0.6, 1.6); box('wall', trim, 0, G - 0.4, d / 2 + 1, 3.6, 0.2, 2); }
            for (const e of E.slice(1)) facade(e, 0, 0, e.len, G, 0.02, 0, 3.3, G, wall, 0.5, 0.55);
            windowFloors(E, G, floors, F, wall, 3.3, { eyebrow: trim, sillHex: trim, winW: 0.62 });
            const top = h - 1.5;
            band('wall', trim, E, G - 0.1, 0.25, 0.08);
            parapet(E, top, wall, trim, 1.2);
            // centre fin and stepped crown on the front
            const [fx, fz] = at(E[0], 0, 0.4);
            box('wall', trim, fx, (G + top) / 2 + 1.5, fz, 1.1, top - G + 3, 0.8);
            box('wall', wall, fx, top + 2.2, fz - 0.6, 3.4, 1.6, 0.6);
            if (!lite) for (let k = 0; k < 3; k++) box('wall', [0x2bb3a3, 0xf28aa0, 0xf6c15b][s % 3], fx, G + 1.5 + k * 1.6, fz + 0.45, 0.6, 0.9, 0.12);
            acUnits(-w * 0.25, top, -d * 0.25, 1);
        },
        // Brick walk-up with front fire escape and water tank; every fourth one is a loft with big windows.
        B5(kit, w, d, h, s) {
            const { rectEdges, at, box, put, face, facade, band, sign, shopRow, acUnits, waterTank, windowFloors, lite, THREE } = kit;
            const E = rectEdges(w, d), G = 4.2, floors = Math.max(1, Math.round((h - G - 1.2) / 3.2)), F = (h - G - 1.2) / floors;
            const brick = BRICK[s % 4], loft = s % 4 === 3, stone = 0xd8c8a8;
            if (s % 2 === 0) shopRow(E[0], G, 0x2b2f33, [0x2f4a3a, 0x7a3b2e, 0x1f3a5f][s % 3], s * 7 + 2, 1);
            else { facade(E[0], 0, 0, w, G, 0.02, 3, 3.2, G, brick, 0.45, 0.6); box('wall', stone, 0, 0.45, d / 2 + 1, 2.4, 0.9, 2); }
            for (const e of E.slice(1)) facade(e, 0, 0, e.len, G, 0.02, 3, 3.2, G, brick, 0.45, 0.6);
            windowFloors(E, G, floors, F, brick, loft ? 4.8 : 2.5, { kind: 3, sillHex: stone, winW: loft ? 0.8 : 0.5, winH: loft ? 0.7 : 0.62 });
            const top = h - 1.2;
            band('wall', stone, E, G, 0.3, 0.1);
            band('wall', stone, E, top + 0.2, 0.5, 0.35, 0.7);
            band('wall', brick, E, top + 0.8, 0.8, 0.0, 0.3);
            if (!loft && !lite) { // fire escape on the front
                const e = E[0], fw = w * 0.5;
                for (let f = 0; f < floors; f++) {
                    const y = G + f * F + 0.1;
                    face('wall', 0x22262a, e, 0, y, 0.75, fw, 0.06, 1.2, 0);
                    face('wall', 0x22262a, e, 0, y + 0.95, 1.33, fw, 0.05, 0.05, 0);
                    for (let k = 0; k <= 6; k++) face('wall', 0x22262a, e, -fw / 2 + k * fw / 6, y + 0.48, 1.33, 0.04, 0.9, 0.04, 0);
                    const [lx, lz] = at(e, fw * 0.3, 0.9);
                    const g = new THREE.BoxGeometry(0.5, F * 1.1, 0.05).rotateX(-0.5).rotateY(e.ry).translate(lx, y + F / 2, lz);
                    put('wall', g, 0x22262a, 0);
                }
            }
            if (loft) { const [x, z] = at(E[0], w * 0.25, 0.05); box('wall', 0x55606a, x, 1.8, z, 3, 3.6, 0.1); sign(E[0], -w * 0.15, G - 0.5, 0.25, 3.6, 25); }
            if (s % 3 !== 2) waterTank(w * 0.2, top + 0.1, -d * 0.2); else acUnits(-w * 0.3, top, 0, 2);
        },
        // CBD tower: podium, curtain wall with fins, setback, lit crown and mast.
        A1(kit, w, d, h, s) {
            const { rectEdges, box, cyl, face, facade, sign, lite } = kit;
            const E = rectEdges(w, d), G = 8, podium = 14, wall = [0x2c3a48, 0x1f4a4a, 0x4a3a28, 0x2a3346][s % 4];
            E.forEach(e => facade(e, 0, 0.4, e.len - 1, G - 0.8, 0.5, 2, 3.5, G - 0.8, 0x1a1f24, 0.96, 0.97));
            box('wall', 0x3a4148, 0, G + 0.4, 0, w + 1.6, 0.8, d + 1.6);
            E.forEach(e => facade(e, 0, G + 0.8, e.len, podium - G - 0.8, 0.02, 1, 1.5, 3.6, 0xb8bec4, 0.92, 0.7));
            const sw = w * 0.82, sd = d * 0.82, mid = podium + (h - podium) * 0.68;
            const T1 = rectEdges(sw, sd);
            box('wall', 0x3a4148, 0, podium + 0.2, 0, w, 0.4, d);
            T1.forEach(e => {
                facade(e, 0, podium + 0.4, e.len, mid - podium - 0.4, 0.02, 1, 1.5, 3.8, wall, 0.94, 0.78);
                if (!lite) for (let k = 0; k <= Math.round(e.len / 3); k++) face('wall', 0x9aa5ad, e, -e.len / 2 + k * e.len / Math.round(e.len / 3), (podium + mid) / 2, 0.18, 0.12, mid - podium, 0.35, 0);
            });
            const T2 = rectEdges(sw * 0.78, sd * 0.78);
            box('wall', 0xc9ced1, 0, mid + 0.3, 0, sw + 0.4, 0.6, sd + 0.4);
            T2.forEach(e => facade(e, 0, mid + 0.6, e.len, h - mid - 0.6, 0.02, 1, 1.5, 3.8, wall, 0.94, 0.78));
            box('glow', [0xbfe8ff, 0xffe6b0, 0xc9ffd9, 0xffc9e6][s % 4], 0, h + 0.6, 0, sw * 0.78 + 0.3, 1.2, sd * 0.78 + 0.3);
            box('wall', 0x2c3236, 0, h + 2, 0, sw * 0.6, 2.4, sd * 0.6);
            if (s % 2 === 0) { cyl('wall', 0xc9ced1, 0, h + 12, 0, 0.35, 18, 8, 0.08); box('glow', 0xff3b3b, 0, h + 21.2, 0, 0.5, 0.5, 0.5); }
            sign(E[0], 0, podium - 2.2, 0.6, Math.min(w * 0.5, 14), 28 + (s % 2));
        },
        // Resort hotel: white slab, balconies on every bay, porte-cochere, rooftop name sign, pool deck.
        A2(kit, w, d, h, s) {
            const { rectEdges, box, put, cyl, face, facade, sign, parapet, lite, THREE } = kit;
            const E = rectEdges(w, d), G = 6, floors = Math.max(3, Math.round((h - G - 1.5) / 3.2)), F = (h - G - 1.5) / floors;
            const wall = [0xf5f1e8, 0xf2e6d8, 0xe8f0ef][s % 3], accent = [0x2bb3a3, 0xf28aa0, 0x3b7bd8][s % 3];
            E.forEach(e => facade(e, 0, 0.3, e.len - 1, G - 0.6, 0.3, 2, 3.6, G - 0.6, 0x1c2a30, 0.96, 0.96));
            E.forEach((e, ei) => {
                facade(e, 0, G, e.len, floors * F, 0.02, 0, 3.6, F, wall, 0.62, 0.72);
                if (lite && ei > 1) return;
                const bays = Math.max(1, Math.round(e.len / 3.6)), bw = e.len / bays;
                for (let f = 0; f < floors; f++) {
                    const y = G + f * F;
                    face('wall', wall, e, 0, y + 0.1, 0.7, e.len, 0.2, 1.4, 0);
                    if (!lite) face('glass_rail', 0, e, 0, y + 0.7, 1.38, e.len, 0.9, 0.04, 0);
                    if (!lite) for (let b = 0; b <= bays; b++) face('wall', wall, e, -e.len / 2 + b * bw, y + F / 2, 0.7, 0.18, F, 1.4, 0);
                }
            });
            // Entrance canopy: modest, white with a thin accent fascia.
            box('wall', 0xf5f1e8, 0, G - 0.55, d / 2 + 1.6, Math.min(w * 0.28, 9), 0.35, 3);
            box('wall', accent, 0, G - 0.55, d / 2 + 3.1, Math.min(w * 0.28, 9) + 0.1, 0.42, 0.12);
            for (const x of [-1, 1]) cyl('wall', 0xf5f1e8, x * Math.min(w * 0.12, 3.8), (G - 0.75) / 2, d / 2 + 2.8, 0.18, G - 0.75, 10);
            const top = h - 1.5;
            parapet(E, top, wall, accent, 1.2);
            put('glow', new THREE.PlaneGeometry(w * 0.4, d * 0.3).rotateX(-Math.PI / 2).translate(-w * 0.15, top + 0.12, 0), 0x2fb8d8, 0);
            box('wall', 0x2b2f33, w * 0.2, top + 2.5, -d * 0.3, w * 0.45, 0.2, 0.2);
            sign(E[0], 0, top + 2.6, 0.2, w * 0.55, 26 + (s % 3));
        },
        // Art Deco residential mid-rise: banded pastel facade, corner balconies, stepped central tower.
        A3(kit, w, d, h, s) {
            const { rectEdges, box, face, facade, shopRow, windowFloors, parapet, lite } = kit;
            const E = rectEdges(w, d), G = 5, top = h - 2, floors = Math.max(3, Math.round((top - G) / 3.3)), F = (top - G) / floors;
            const wall = PASTEL[(s + 2) % 6], trim = 0xfbf7ef;
            E.forEach((e, ei) => ei === 0 ? shopRow(e, G, trim, [0x1f6f73, 0xd28a2f][s % 2], s * 4 + 9, 2) : facade(e, 0, 0, e.len, G, 0.02, 2, 3.6, G, 0x1c2a30, 0.9, 0.7));
            windowFloors(E, G, floors, F, wall, 3.4, { eyebrow: trim, sillHex: trim, winW: 0.6 });
            if (!lite) E.forEach(e => { for (let f = 1; f < floors; f += 2) face('wall', trim, e, e.len / 2 - 2, G + f * F + 0.1, 0.9, 4, 1.0, 1.8, 0); });
            parapet(E, top, wall, trim, 1.4);
            for (let k = 0; k < 3; k++) box('wall', k % 2 ? trim : wall, 0, top + 1.6 + k * 2.2, 0, w * (0.42 - k * 0.1), 2.2, d * (0.42 - k * 0.1));
            box('glow', [0x4fd6ff, 0xff7bd5][s % 2], 0, top + 8.3, 0, w * 0.12, 0.4, d * 0.12);
        },
        // Office slab over a parking podium, corporate sign on top.
        A4(kit, w, d, h, s) {
            const { rectEdges, box, face, facade, sign, parapet, lite } = kit;
            const E = rectEdges(w, d), podium = 13, wall = [0x9aa5ad, 0xc3ccd3][s % 2];
            E.forEach(e => facade(e, 0, 0, e.len, podium, 0.02, 4, 3.4, podium / 4, 0xc7c3ba, 0.95, 0.6));
            E.forEach(e => { for (let f = 0; f <= 4; f++) face('wall', 0xc9c5bc, e, 0, f * podium / 4 + 0.1, 0.12, e.len + 0.2, f === 0 ? 0.2 : 0.9, 0.3, 0); });
            const T = rectEdges(w * 0.9, d * 0.6, 0, -d * 0.15), top = h - 1;
            box('wall', 0x5c6670, 0, podium + 0.3, -d * 0.15, w * 0.9 + 0.4, 0.6, d * 0.6 + 0.4);
            T.forEach(e => {
                facade(e, 0, podium + 0.6, e.len, top - podium - 0.6, 0.02, 1, 1.6, 3.7, wall, 0.9, 0.6);
                if (!lite) for (let y = podium + 4; y < top; y += 3.7) face('wall', 0xdfe3e6, e, 0, y, 0.35, e.len, 0.15, 0.7, 0);
            });
            parapet(T, top, wall, 0x5c6670, 1.0);
            sign(T[0], 0, top + 2.4, 0.1, w * 0.45, 28 + (s % 2));
            box('glow', 0x2f7dff, -w * 0.35, 3.4, d / 2 + 0.3, 1.4, 1.4, 0.2);
        },
        // Old-town shophouse block: shops all round, stone and brick upper floors, balconies, cornice, tank.
        A5(kit, w, d, h, s) {
            const { rectEdges, face, band, shopRow, acUnits, waterTank, windowFloors, parapet, lite } = kit;
            const E = rectEdges(w, d), G = 4.4, top = h - 1.4, floors = Math.max(2, Math.round((top - G) / 3.25)), F = (top - G) / floors;
            const stone = [0xe4d3b4, 0xd9c2a0, 0xcfb79a][s % 3], brick = BRICK[s % 4], wall = s % 2 ? brick : stone, trim = 0xf6efe0;
            E.forEach((e, ei) => shopRow(e, G, ei % 2 ? 0x2f3b45 : trim, [0x1f6f73, 0x9c3d33, 0x2f4a7a, 0x4a6b3a][(s + ei) % 4], s * 11 + ei * 3, ei % 2 + 1));
            windowFloors(E, G, floors, F, wall, 3.4, { kind: s % 2 ? 3 : 0, sillHex: trim, winW: 0.52, winH: 0.6 });
            if (!lite) E.forEach(e => { const bays = Math.round(e.len / 3.4), bw = e.len / bays; for (let f = 1; f < floors; f += 2) for (let b = 1; b < bays; b += 2) { const u = -e.len / 2 + (b + 0.5) * bw; face('wall', trim, e, u, G + f * F + 0.15, 0.5, bw * 0.8, 0.14, 1.0, 0); face('wall', 0x24282c, e, u, G + f * F + 1.0, 0.95, bw * 0.8, 0.06, 0.06, 0); for (let k = 0; k <= 6; k++) face('wall', 0x24282c, e, u - bw * 0.4 + k * bw * 0.8 / 6, G + f * F + 0.6, 0.95, 0.035, 0.85, 0.035, 0); } });
            band('wall', trim, E, G + 0.1, 0.24, 0.2);
            band('wall', trim, E, top + 0.4, 0.4, 0.5, 0.8);
            parapet(E, top + 0.6, wall, trim, 0.8);
            waterTank(-w * 0.25, top + 0.7, -d * 0.2);
            acUnits(w * 0.1, top + 0.7, d * 0.2, 2);
        },
    };

    // ---------- materials ----------

    const sc = document.createElement('canvas');
    const scale = lite ? 0.5 : 1;
    sc.width = 2048 * scale; sc.height = 1024 * scale;
    const sx = sc.getContext('2d'), boards = ['#7a3b2e', '#1f3a5f', '#2f4a3a', '#e9dfc8', '#22272b', '#47603a', '#3b2a55', '#8a6a2f', '#0f5f66', '#b23a48'];
    sx.scale(scale, scale);
    SHOPS.forEach((name, i) => {
        const x = (i % SIGN_COLS) * 512, y = Math.floor(i / SIGN_COLS) * 128;
        sx.fillStyle = boards[i % boards.length]; sx.fillRect(x, y, 512, 128);
        sx.strokeStyle = 'rgba(255,235,190,.75)'; sx.lineWidth = 4; sx.strokeRect(x + 8, y + 8, 496, 112);
        sx.fillStyle = i % boards.length === 3 ? '#27323a' : '#fbf1da';
        sx.font = `700 ${i % 3 ? 50 : 56}px ${i % 2 ? 'Georgia, serif' : 'Arial Black, sans-serif'}`;
        sx.textAlign = 'center'; sx.textBaseline = 'middle';
        sx.fillText(name, x + 256, y + 68, 470);
    });
    sx.fillStyle = '#ffffff'; sx.fillRect(1024, 1024 - 128, 1024, 128);
    const stex = new THREE.CanvasTexture(sc);
    stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = showcaseFacadeAnisotropy();
    const ec = document.createElement('canvas');
    ec.width = sc.width; ec.height = sc.height;
    const ex = ec.getContext('2d');
    ex.globalAlpha = 0.55; ex.drawImage(sc, 0, 0); ex.globalAlpha = 1;
    ex.scale(scale, scale);
    ex.fillStyle = '#000'; ex.fillRect(1024, 896, 512, 128);
    ex.fillStyle = '#fff'; ex.fillRect(1536, 896, 512, 128);
    const etex = new THREE.CanvasTexture(ec);
    etex.colorSpace = THREE.SRGBColorSpace; etex.anisotropy = stex.anisotropy;

    // Facade: a lit MeshStandardMaterial (sun, shadows, fog) whose colour is drawn per window cell.
    // Walls get their albedo here; window glass gets a dark albedo plus an emissive "room behind the glass".
    const noiseData = new Uint8Array(64 * 64 * 4);
    { let q = 1234567; for (let i = 0; i < noiseData.length; i++) { q = Math.imul(q ^ (q >>> 15), 2246822507) + 0x9e3779b9 | 0; noiseData[i] = (q >>> 24) & 255; } }
    const noiseTex = new THREE.DataTexture(noiseData, 64, 64);
    noiseTex.magFilter = noiseTex.minFilter = THREE.NearestFilter; noiseTex.generateMipmaps = false; noiseTex.needsUpdate = true;
    const facadeMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0, envMapIntensity: 0.5 });
    const facadeU = { uNight: { value: 0 } };
    facadeMat.onBeforeCompile = (sh) => {
        sh.uniforms.uNight = facadeU.uNight; sh.uniforms.uNoise = { value: noiseTex };
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec2 size, cell, win, kind; attribute vec3 wallc;\nvarying vec2 fUv, fSize, fCell, fWin, fKind; varying float fInst; varying vec3 fView, fN, fWall;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                fUv = uv; fSize = size; fCell = cell; fWin = win; fKind = kind; fWall = wallc;
                mat4 fm = modelMatrix;
                #ifdef USE_INSTANCING
                    fm = modelMatrix * instanceMatrix; fInst = float(gl_InstanceID);
                    #ifdef USE_INSTANCING_COLOR
                        fWall *= instanceColor;
                    #endif
                #else
                    fInst = 0.0;
                #endif
                fView = (fm * vec4(position, 1.0)).xyz - cameraPosition; fN = normalize(mat3(fm) * normal);`);
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uNight; uniform sampler2D uNoise;\nvarying vec2 fUv, fSize, fCell, fWin, fKind; varying float fInst; varying vec3 fView, fN, fWall;\n// mediump-safe hash: a 64x64 noise texture, keys are small whole numbers (< 2048, exact in fp16).\nfloat fh(float n) { n = mod(floor(n), 2048.0); return texture2D(uNoise, (vec2(mod(n, 64.0), floor(n / 64.0)) + 0.5) / 64.0).r; }\nvec3 gGlow; float gGlass;')
            .replace('#include <color_fragment>', `
                {
                float kind = floor(fKind.x + 0.5), base = floor(fKind.y + 0.5), inst = floor(fInst + 0.5);
                vec2 m = fUv * fSize;
                vec2 cells = max(vec2(1.0), floor(fSize / fCell + 0.5));
                vec2 cs = fSize / cells, ci = min(floor(m / cs), cells - 1.0), f = (m - ci * cs) / cs;
                float id = mod(mod(base, 397.0) + mod(ci.x, 41.0) * 7.0 + mod(ci.y, 12.0) * 83.0 + mod(inst, 31.0) * 13.0, 2000.0);
                vec2 hw = fWin * 0.5;
                vec2 dw = abs(f - vec2(0.5, 0.52)) - hw;
                float glassy = (kind > 0.5 && kind < 2.5) || kind > 3.5 ? 1.0 : 0.0;
                float inWin = max(glassy, step(max(dw.x, dw.y), 0.0));
                vec3 wall = fWall;
                if (kind > 2.5 && kind < 3.5) { // brick, faded to its average colour when smaller than a few pixels
                    // local brick coordinates: 20 bricks x 40 courses per tile, so values stay small (fp16-safe) and tiles join seamlessly
                    vec2 b = vec2(mod(m.x, 4.8) / 0.24, mod(m.y, 3.0) / 0.075); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
                    vec2 bf = fract(b);
                    float px = length(fwidth(m) / vec2(0.24, 0.075));
                    float mortar = min(step(bf.x, 0.06) + step(bf.y, 0.14), 1.0);
                    float detail = 1.0 - smoothstep(0.18, 0.45, px);
                    vec3 brick = fWall * (0.88 + 0.24 * fh(mod(floor(b.x), 31.0) + mod(floor(b.y), 61.0) * 31.0));
                    wall = mix(mix(fWall * 0.97, vec3(0.7, 0.66, 0.6), 0.16), mix(brick, vec3(0.7, 0.66, 0.6), mortar), detail);
                } else {
                    wall *= 0.95 + 0.05 * fh(mod(floor(m.y / 0.4), 997.0) + mod(base, 997.0));
                }
                vec3 glow = vec3(0.0);
                vec3 alb = wall;
                if (inWin > 0.5) {
                    vec3 n = normalize(fN), t = normalize(cross(vec3(0.0, 1.0, 0.0), n));
                    vec3 view = normalize(fView);
                    vec2 wsz = glassy > 0.5 ? cs : cs * fWin;
                    vec2 wf = glassy > 0.5 ? f : (f - vec2(0.5, 0.52) + hw) / fWin;
                    float depth = kind > 1.5 && kind < 2.5 ? 5.0 : (kind > 3.5 ? 6.0 : 3.6);
                    vec3 rd = vec3(dot(view, t), view.y, max(-dot(view, n), 0.001));
                    rd.x = abs(rd.x) < 0.001 ? 0.001 : rd.x; rd.y = abs(rd.y) < 0.001 ? 0.001 : rd.y;
                    vec3 room = vec3(wsz, depth), ro = vec3(wf * wsz, 0.0);
                    vec3 k = (step(vec3(0.0), rd) * room - ro) / rd;
                    float dd = min(min(k.x, k.y), k.z);
                    vec3 p = ro + rd * dd;
                    float home = (kind < 0.5 || (kind > 2.5 && kind < 3.5)) ? 1.0 : 0.0;
                    float shop = (kind > 1.5 && kind < 2.5) ? 1.0 : 0.0;
                    float office = (kind > 0.5 && kind < 1.5) ? 1.0 : 0.0;
                    float park = kind > 3.5 ? 1.0 : 0.0;
                    vec3 tint = park > 0.5 ? vec3(0.3) : home > 0.5 ? mix(vec3(0.62, 0.48, 0.36), vec3(0.42, 0.5, 0.52), fh(id)) : shop > 0.5 ? mix(vec3(0.86, 0.7, 0.48), vec3(0.55, 0.7, 0.68), fh(id)) : vec3(0.3, 0.36, 0.42);
                    vec3 c = tint * 0.65;
                    if (k.z <= min(k.x, k.y) + 1e-4) {
                        c = tint;
                        vec2 q = p.xy / room.xy;
                        if (park > 0.5) {
                            if (q.y < 0.35 && abs(fract(q.x * 2.0) - 0.5) < 0.32 && fh(id + floor(q.x * 2.0)) > 0.35) c = 0.25 + 0.6 * vec3(fh(id + 1.0), fh(id + 2.0), fh(id + 3.0));
                        } else if (shop > 0.5) {
                            vec2 g = vec2(p.x * 2.6, p.y * 1.6), gc = floor(g), gf = fract(g);
                            float pk = mod(gc.x, 23.0) + mod(gc.y, 7.0) * 23.0 + mod(id, 1800.0), pick = fh(pk);
                            if (p.y > 0.6 && p.y < 2.4 && gf.y > 0.1 && abs(gf.x - 0.5) < 0.18 + 0.2 * fh(pk + 1.0) && gf.y < 0.35 + 0.5 * fh(pk + 2.0) && pick > 0.2) c = 0.22 + 0.65 * vec3(fh(pk + 3.0), fh(pk + 4.0), fh(pk + 5.0));
                            if (p.y < 0.6) c = vec3(0.32, 0.2, 0.13);
                        } else if (home > 0.5) {
                            if (q.y < 0.4 && abs(q.x - fh(id + 2.0)) < 0.28) c = tint * 0.4;
                            if (q.y > 0.5 && q.y < 0.76 && abs(q.x - fh(id + 5.0)) < 0.11) c = vec3(0.8, 0.7, 0.5);
                        }
                    } else if (k.y <= k.x + 1e-4) {
                        c = rd.y > 0.0 ? vec3(0.74, 0.72, 0.68) : vec3(0.24, 0.18, 0.13);
                    }
                    c *= 1.0 - 0.45 * p.z / room.z;
                    float lit = max(max(shop, park), step(0.6 - 0.22 * office - 0.03 * home, fh(id + 9.0)));
                    float curtain = home * step(0.5, fh(id + 3.0)) * step(0.5 - 0.25 * fh(id + 4.0), abs(wf.x - 0.5));
                    c = mix(c, vec3(0.84, 0.77, 0.66) * (0.62 + 0.14 * sin(wf.x * 80.0)), curtain);
                    float blind = office * step(1.0 - 0.6 * fh(id + 6.0), wf.y) * step(0.45, fh(id + 7.0));
                    c = mix(c, vec3(0.74, 0.76, 0.76) * (0.75 + 0.2 * step(0.5, fract(wf.y * 22.0))), blind);
                    // Day: the room is seen through glass (dimmer); night: lit rooms glow warm, the rest go dark.
                    float day = 1.0 - uNight;
                    glow = c * (day * mix(0.32, 0.5, shop) + uNight * lit * mix(1.25, 1.5, shop)) + vec3(0.22, 0.12, 0.04) * uNight * lit * home;
                    // Sky / skyline reflection (day only, Fresnel weighted).
                    vec3 r = reflect(view, n);
                    float az = atan(r.z, abs(r.x) < 1e-4 ? 1e-4 : r.x);
                    float skyline = 0.04 + 0.16 * fh(floor(az * 14.0) + 50.0) * fh(floor(az * 14.0) + 90.0);
                    vec3 skyc = mix(vec3(0.66, 0.68, 0.68), vec3(0.2, 0.38, 0.66), smoothstep(0.0, 0.45, r.y));
                    vec3 refl = r.y < skyline ? vec3(0.2, 0.22, 0.25) : skyc;
                    float fres = pow(1.0 - clamp(dot(-view, n), 0.0, 1.0), 3.0);
                    float amount = (mix(mix(0.18, 0.42, office), 0.08, shop) + mix(0.5, 0.35, shop) * fres) * (1.0 - park);
                    glow = mix(glow, refl * mix(vec3(1.0), vec3(0.6, 0.78, 0.92), office) * 0.75, amount * day);
                    alb = vec3(0.03);
                    // Frames, mullions, spandrels and transoms are wall-coloured and lit.
                    float fr = 0.0;
                    if (office > 0.5) fr = max(step(0.47, abs(f.x - 0.5)), step(f.y, (1.0 - fWin.y) * 0.9));
                    else if (shop > 0.5) fr = min(step(0.48, abs(f.x - 0.5)) + step(abs(f.y - 0.78), 0.015), 1.0);
                    else if (park > 0.5) fr = step(0.47, abs(f.x - 0.5)) + step(f.y, 0.06);
                    else fr = 1.0 - step(max(dw.x, dw.y), -0.035);
                    fr = min(fr, 1.0);
                    alb = mix(alb, (home > 0.5 ? fWall * 0.35 : fWall), fr);
                    glow *= 1.0 - fr;
                    gGlass = (1.0 - fr);
                } else gGlass = 0.0;
                diffuseColor.rgb = alb;
                gGlow = glow;
                }
            `)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, gGlass);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;');
    };
    // Walls, signs and glowing parts share one material: the atlas has a plain cell for walls and an emissive map.
    const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.4, map: stex, emissive: 0xffffff, emissiveMap: etex, emissiveIntensity: 0.4 });
    const boxMat = wallMat.clone();
    // Solid atlas cells have constant UVs. Some anisotropic samplers return
    // NaNs for their zero gradients, which bloom spreads across the frame.
    // Use their exact colours directly. Signs retain normal atlas filtering.
    function solidCells(sh) {
        for (const [chunk, map, uv, solid] of [
            ['map_fragment', 'map', 'vMapUv', 'vec4(1.0)'],
            ['emissivemap_fragment', 'emissiveMap', 'vEmissiveMapUv', 'vec4(vec3(step(0.75, vEmissiveMapUv.x)), 1.0)']
        ]) {
            const sample = `texture2D( ${map}, ${uv} )`;
            const color = `(${uv}.y < 0.125 && ${uv}.x > 0.5 ? ${solid} : ${sample})`;
            sh.fragmentShader = sh.fragmentShader.replace(`#include <${chunk}>`,
                THREE.ShaderChunk[chunk].replace(sample, color));
        }
    }
    boxMat.onBeforeCompile = (sh) => {
        solidCells(sh);
        sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING\nvColor.rgb *= 0.72 + 0.28 * clamp((modelMatrix * instanceMatrix * vec4(position, 1.0)).y / 2.5, 0.0, 1.0);\n#endif');
    };
    wallMat.onBeforeCompile = (sh) => {
        solidCells(sh);
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\n#ifdef USE_INSTANCING\nattribute vec2 iStretch;\n#endif')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nif (iStretch.y > 0.0 && transformed.y > iStretch.x + 0.01) transformed.y = iStretch.x + (transformed.y - iStretch.x) * iStretch.y;\n#endif');
    };
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9fc6d0, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.3, depthWrite: false });

    // ---------- build ----------
    const shadow = !lite;
    function buildKit(t, w, d, h, s, mode = 'full', roofCut = Infinity) {
        K = newKit(); K.glass_rail = []; K.mode = mode; K.sink = []; K.roofCut = roofCut; rnd = 1 + (s * 9973) % 2147483646;
        gen[t](helpers, w, d, h, s);
        finishKit();
        return K;
    }
    const meshes = { calls: 0, tris: 0 };
    // Layer 1 = the game's DETAIL_LAYER (main camera and shadows only, not the sea reflection);
    // layer 2 = sun shadow camera only.
    const PROXY_LAYER = 2;
    function mergeParts(parts) {
        try {
            const result = mergeGeometries(parts);
            if (!result) throw new Error('Incompatible city geometry');
            return result;
        } finally {
            for (const part of parts) part.dispose();
            parts.length = 0;
        }
    }
    function addMesh(geos, mat, { inst, count, shadowOn } = {}) {
        if (!geos.length) return null;
        const g = geos.length === 1 ? geos.pop() : mergeParts(geos);
        const m = inst ? new THREE.InstancedMesh(g, mat, count) : new THREE.Mesh(g, mat);
        m.castShadow = !!shadowOn; m.receiveShadow = true;
        m.userData.noBatch = true; m.frustumCulled = !inst;
        if (mat !== facadeMat) m.layers.set(DETAIL_LAYER);
        group.add(m);
        meshes.calls++;
        meshes.tris += (g.attributes.position.count / 3) * (inst ? count : 1);
        return m;
    }

    // LOD: facades (shader quads, a few triangles per face) are always drawn; the 3D details
    // (wall bucket, signs, railings) only within NEAR metres of the camera, re-packed every 0.25 s.
    const NEAR = lite ? 130 : 230, NEAR_BIG = lite ? 200 : 340;
    // Front faces the nearest real road (game ROAD_NET): N-S avenues, E-W cross streets, and the
    // three ribbon roads (coastal highway and the two diagonals) as polylines.
    const RN = ROAD_NET;
    const roadNear = (x, z) => {
        let best = 1e9, dx = 0, dz = 1;
        const take = (d, vx, vz) => { if (d < best) { best = d; dx = vx; dz = vz; } };
        for (const ax of RN.avenuesX) take(Math.abs(ax - x) - RN.avenueHalf, ax - x, 0);
        if (x >= RN.crossX0 && x <= RN.crossX1) for (const cz of RN.crossZ) take(Math.abs(cz - z) - RN.crossHalf, 0, cz - z);
        for (const r of RN.ribbons) {
            const p = r.pts;
            for (let i = 0; i < p.length - 1; i++) {
                const ax = p[i].x, az = p[i].z, bx = p[i + 1].x - ax, bz = p[i + 1].z - az, L = bx * bx + bz * bz || 1;
                const range = best + r.half;
                if (Math.abs(x - ax) > Math.abs(bx) + range || Math.abs(z - az) > Math.abs(bz) + range) continue;
                const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L)), qx = ax + bx * t, qz = az + bz * t;
                take(Math.hypot(qx - x, qz - z) - r.half, qx - x, qz - z);
            }
        }
        return { d: best, dx, dz };
    };
    const frontOf = (b) => {
        if (b.ry !== undefined) return b.ry;
        const r = roadNear(b.x, b.z);
        return (b.ry = Math.abs(r.dx) > Math.abs(r.dz) ? (r.dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (r.dz > 0 ? 0 : Math.PI));
    };
    const seedOf = (b) => Math.abs(Math.round(b.x * 7 + b.z * 13 + b.h * 3)) % 997;

    // Large buildings: facades merged into one mesh; details one mesh per building (shown when near).
    // Large buildings. At load: facades (merged, always drawn) and every detail box as an instance
    // record (one shared InstancedMesh pair, re-packed with the nearest LIVE_MAX buildings). The few
    // non-box details (signs, tanks, rails, awning fronts) are built on demand, BUILD_PER_TICK per
    // LOD update, and released when far and the cache is full.
    const bigFacades = [], bigNear = [];
    const kitFor = (b, mode) => {
        const ry = frontOf(b), swap = Math.abs(Math.sin(ry)) > 0.5;
        const kit = buildKit(b.t, swap ? b.d : b.w, swap ? b.w : b.d, b.h, seedOf(b), mode, b.noRoof ? b.h : Infinity);
        for (const k of ['wall', 'glass_rail']) for (const g of kit[k]) { g.rotateY(ry); g.translate(b.x, 0, b.z); }
        kit.ry = ry;
        return kit;
    };
    // The box transforms are rotation Y * rotation X followed by local scaling.
    for (const b of parcels.filter(p => !p.infill)) {
        const kit = kitFor(b, 'boxes'), S = kit.sink, n = S.length / 12, c = Math.cos(kit.ry), sn = Math.sin(kit.ry);
        bigFacades.push({ b, quads: kit.glass });
        let glow = 0;
        for (let i = 11; i < S.length; i += 12) glow += S[i];
        const sizes = [n - glow, glow], cnt = [0, 0];
        const mats = sizes.map(n => new Float32Array(n * 16));
        const cols = sizes.map(n => new Float32Array(n * 3));
        for (let i = 0; i < S.length; i += 12) {
            const g = S[i + 11], j = cnt[g]++, m = mats[g], k = j * 16;
            const cy = Math.cos(kit.ry + S[i + 6]), sy = Math.sin(kit.ry + S[i + 6]);
            const cx = Math.cos(S[i + 7]), sx = Math.sin(S[i + 7]);
            m[k] = cy * S[i+3]; m[k+2] = -sy * S[i+3];
            m[k+4] = sy * sx * S[i+4]; m[k+5] = cx * S[i+4]; m[k+6] = cy * sx * S[i+4];
            m[k+8] = sy * cx * S[i+5]; m[k+9] = -sx * S[i+5]; m[k+10] = cy * cx * S[i+5];
            m[k+12] = b.x + c * S[i] + sn * S[i+2];
            m[k+13] = S[i+1];
            m[k+14] = b.z - sn * S[i] + c * S[i+2];
            m[k+15] = 1;
            cols[g][j*3] = S[i+8]; cols[g][j*3+1] = S[i+9]; cols[g][j*3+2] = S[i+10];
        }
        bigNear.push({ b, parts: null, r: Math.hypot(b.w, b.d) / 2, used: 0, mats, cols, cnt });
    }
    addFacades(bigFacades);
    const BUILD_PER_TICK = 1, LIVE_MAX = lite ? 12 : 24, CACHE_MAX = lite ? 16 : 32, detailStats = { built: 0, freed: 0, live: 0, maxLive: 0, boxes: 0 };
    // Shared instanced unit boxes: [0] wall cell, [1] glow cell of the atlas.
    const boxMeshes = [0, 1].map(g => {
        const geo = new THREE.BoxGeometry(1, 1, 1);
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
        const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, g ? 0.9375 : 0.6875, 0.0625);
        const cap = [...bigNear].map(B => B.cnt[g]).sort((p, q) => q - p).slice(0, LIVE_MAX).reduce((p, q) => p + q, 0) || 1;
        const m = new THREE.InstancedMesh(geo, boxMat, cap);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1));
        m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.noBatch = true; m.layers.set(DETAIL_LAYER);
        group.add(m); meshes.calls++;
        return m;
    });
    // A city-wide InstancedMesh cannot be culled by Three per building. Keep
    // distance selection independent of the camera direction. Only omit detail
    // batches whose conservative envelope lies wholly outside the main view.
    const view = new THREE.Frustum(), projectionView = new THREE.Matrix4();
    const boundsOf = new Map();
    for (const b of parcels) {
        // Includes the 3.2 m entrance canopy, rooftop equipment and signs.
        const x = b.w / 2 + 6, z = b.d / 2 + 6;
        boundsOf.set(b, new THREE.Box3(
            new THREE.Vector3(b.x - x, -2, b.z - z),
            new THREE.Vector3(b.x + x, b.h + 16, b.z + z)));
    }
    const fill = [0, 0], byDistance = (a, b) => a.distance - b.distance;
    function bigDetails(c, now) {
        let budget = BUILD_PER_TICK, rank = 0;
        for (const B of bigNear) B.distance = Math.hypot(B.b.x - c.x, B.b.z - c.z) - B.r;
        bigNear.sort(byDistance);
        for (const B of bigNear) {
            const on = B.distance < NEAR_BIG && rank++ < LIVE_MAX && !B.b.kitNear; // only the nearest LIVE_MAX large buildings show details
            B.live = on;
            if (on && !B.parts && budget > 0) {
                budget--;
                const kit = kitFor(B.b, 'geo');
                B.parts = [addMesh(kit.wall, wallMat), addMesh(kit.glass_rail, railMat)].filter(Boolean);
                detailStats.built++; detailStats.live++;
            }
            if (B.parts) { for (const m of B.parts) m.visible = on; if (on) B.used = now; }
        }
        if (detailStats.live > CACHE_MAX) {
            const old = bigNear.filter(B => B.parts && !B.parts[0]?.visible).sort((p, q) => p.used - q.used);
            for (const B of old.slice(0, detailStats.live - CACHE_MAX)) {
                for (const m of B.parts) { group.remove(m); m.geometry.dispose(); meshes.calls--; meshes.tris -= m.geometry.attributes.position.count / 3; }
                B.parts = null; detailStats.live--; detailStats.freed++;
            }
        }
        detailStats.maxLive = Math.max(detailStats.maxLive, detailStats.live);
    }

    // Infill: instanced per (type, height bucket, variant); y scale fits the exact height.
    // Infill groups: (type, floor count, variant). The ground floor keeps its real height; only the
    // part above it is stretched (<= ~10%) to the exact building height, windows and sills together.
    const VARIANTS = 2, GROUND = { B1: 4.4, B2: 4.6, B3: 0, B4: 4.0, B5: 4.2 };
    const floorsOf = (b) => Math.max(1, Math.round((b.h - GROUND[b.t] - 1.2) / 3.3));
    const combos = new Map();
    for (const b of parcels.filter(p => p.infill)) {
        const v = seedOf(b) % VARIANTS, key = `${b.t}|${floorsOf(b)}|${v}`;
        if (!combos.has(key)) combos.set(key, []);
        combos.get(key).push(b);
    }
    const dm = new THREE.Object3D(), lods = [], infillFacades = [];
    for (const [key, list] of combos) {
        const [t, , v] = key.split('|');
        const hs = list.map(b => b.h).sort((p, q) => p - q), h = hs[hs.length >> 1], G = GROUND[t];
        const kit = buildKit(t, 10, 10, h, +v * 37 + 5);
        const near = [addMesh(kit.wall, wallMat, { inst: true, count: list.length }), addMesh(kit.glass_rail, railMat, { inst: true, count: list.length })].filter(Boolean);
        const mats = [], tints = [], stretch = [];
        list.forEach((b, i) => {
            const sy = (b.h - G) / (h - G);
            dm.position.set(b.x, 0, b.z); dm.rotation.set(0, frontOf(b), 0); const swap = Math.abs(Math.sin(b.ry)) > 0.5;
            dm.scale.set((swap ? b.d : b.w) / 10, 1, (swap ? b.w : b.d) / 10); dm.updateMatrix();
            stretch.push([G, sy]);
            const sh = seedOf(b), tint = new THREE.Color(0.86 + 0.14 * ((sh * 7) % 10) / 9, 0.86 + 0.14 * ((sh * 3) % 10) / 9, 0.86 + 0.14 * ((sh * 11) % 10) / 9);
            mats.push(dm.matrix.clone()); tints.push(tint);
            infillFacades.push({ b, quads: kit.glass, G, sy, tint });
        });
        for (const m of near) m.geometry.setAttribute('iStretch', new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2));
        lods.push({ list, near, mats, tints, stretch, live: new Uint8Array(list.length) });
    }
    addFacades(infillFacades); // every infill facade in one draw call
    const last = new THREE.Vector3(1e9, 0, 0);
    function updateLod(force) {
        const c = camera.position;
        if (!force && c.distanceToSquared(last) < 64 && !bigNear.some(B => !B.parts && Math.hypot(B.b.x - c.x, B.b.z - c.z) - B.r < NEAR_BIG)) return;
        last.copy(c);
        if (swap) {
            try { swap.update(c); } catch (error) { failKit(error); }
        }
        for (const L of lods) {
            for (let i = 0; i < L.list.length; i++) {
                const b = L.list[i], dx = b.x - c.x, dz = b.z - c.z;
                L.live[i] = !b.kitNear && dx * dx + dz * dz <= NEAR * NEAR;
            }
        }
        bigDetails(c, performance.now());
        camera.updateWorldMatrix(true, false);
        packVisible(true);
    }

    // Turning in place changes visibility without a LOD update. Repack only
    // when the set changes, using the same matrices, colours and stretch data.
    const nextView = new THREE.Matrix4();
    function packVisible(force) {
        nextView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        if (!force && nextView.equals(projectionView)) return;
        projectionView.copy(nextView);
        view.setFromProjectionMatrix(projectionView);
        let changed = force;
        for (const B of bigNear) {
            const visible = B.live && view.intersectsBox(boundsOf.get(B.b));
            if (B.packed !== visible) changed = true;
            B.packed = visible;
        }
        if (changed) {
            fill.fill(0);
            for (const B of bigNear) {
                if (!B.packed) continue;
                for (let g = 0; g < 2; g++) {
                    const m = boxMeshes[g];
                    m.instanceMatrix.array.set(B.mats[g], fill[g] * 16);
                    m.instanceColor.array.set(B.cols[g], fill[g] * 3);
                    fill[g] += B.cnt[g];
                }
            }
            for (let g = 0; g < 2; g++) {
                const m = boxMeshes[g];
                m.count = fill[g];
                m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
            }
            detailStats.boxes = fill[0] + fill[1];
        }
        for (const L of lods) {
            let dirty = force;
            for (let i = 0; i < L.list.length; i++) {
                if (!L.live[i]) continue;
                const visible = view.intersectsBox(boundsOf.get(L.list[i])) ? 2 : 1;
                if (L.live[i] !== visible) dirty = true;
                L.live[i] = visible;
            }
            if (!dirty) continue;
            let j = 0;
            for (let i = 0; i < L.list.length; i++) {
                if (L.live[i] !== 2) continue;
                for (const m of L.near) {
                    m.setMatrixAt(j, L.mats[i]);
                    m.setColorAt(j, L.tints[i]);
                    m.geometry.attributes.iStretch.setXY(j, L.stretch[i][0], L.stretch[i][1]);
                }
                j++;
            }
            for (const m of L.near) {
                m.count = j;
                m.visible = j > 0;
                m.instanceMatrix.needsUpdate = true;
                if (m.instanceColor) m.instanceColor.needsUpdate = true;
                m.geometry.attributes.iStretch.needsUpdate = true;
            }
        }
    }

    if (shadow) {
        const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
        const proxy = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), proxyMat, parcels.length);
        parcels.forEach((b, i) => { dm.position.set(b.x, b.h / 2, b.z); dm.rotation.set(0, 0, 0); dm.scale.set(b.w, b.h, b.d); dm.updateMatrix(); proxy.setMatrixAt(i, dm.matrix); });
        proxy.castShadow = true; proxy.frustumCulled = false; proxy.layers.set(PROXY_LAYER); group.add(proxy);
    }

    // ---------- hide the old city (visual only), triangle by triangle and instance by instance ----------
    // batchStaticMeshes has already merged the old buildings into city-wide meshes (some shared with
    // things outside the city, e.g. the airport tower glass), so ownership is decided per triangle
    // (non-instanced) or per instance (instanced), never per mesh bounding box.
    // An original mesh is never edited: it is hidden (camera blockers: visible = false, which raycasts
    // ignore; everything else: moved to HIDE_LAYER, which no camera renders, so the game's own
    // visible toggles keep working) and, if part of it lies outside the parcels, a "remnant" mesh that
    // shares its vertex buffers and draws only the outside part takes its place.
    const HIDE_LAYER = 31, cellSize = 32, grid = new Map();
    for (const b of parcels) {
        for (let gx = Math.floor((b.x - b.w / 2 - 2) / cellSize); gx <= Math.floor((b.x + b.w / 2 + 2) / cellSize); gx++)
            for (let gz = Math.floor((b.z - b.d / 2 - 2) / cellSize); gz <= Math.floor((b.z + b.d / 2 + 2) / cellSize); gz++) {
                const k = (gx + 2048) * 4096 + gz + 2048; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
            }
    }
    // Margins: 0.3 m everywhere, except triangles of non-instanced meshes around main buildings: 1.9 m,
    // because the old main buildings have parts outside their footprint (cornice +0.75 m, doors +0.4 m,
    // awnings +1.8 m, PolyHaven facade objects +0.5..1 m). Instanced street props (trees, lamps, benches)
    // keep the 0.3 m margin.
    const MAIN_MARGIN = 1.9, BASE_MARGIN = 0.3;
    function inFoot(x, z, wide) {
        const list = grid.get((Math.floor(x / cellSize) + 2048) * 4096 + Math.floor(z / cellSize) + 2048);
        if (!list) return false;
        for (const b of list) {
            const m = wide && !b.infill ? MAIN_MARGIN : BASE_MARGIN;
            if (Math.abs(x - b.x) <= b.w / 2 + m && Math.abs(z - b.z) <= b.d / 2 + m) return true;
        }
        return false;
    }
    // The game's 4 rooftop billboards (buildCityDetails: board at roof + 4.2 m, back 0.2 m behind, two legs)
    // stay: anything above the roof inside each board's own box is kept.
    const boardRoofs = (WORLD.roofs || []).filter(r => !r.penthouse).sort((a, b) => b.h - a.h).slice(0, 4);
    const boardBoxes = boardRoofs.map(r => { const bw = Math.min(r.w - 4, 18); return { x0: r.x - bw / 2 - 0.6, x1: r.x + bw / 2 + 0.6, z0: r.z + r.d / 2 - 3, z1: r.z + r.d / 2 - 1, y0: r.h - 0.5 }; });
    const onBoard = (x, y, z) => boardBoxes.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0);
    const isOld = (x, y, z) => y > 0.35 && y < 400 && inFoot(x, z, false) && !onBoard(x, y, z);
    const remnants = new THREE.Group(); remnants.name = 'T023-remnants';
    const state = new Map();           // original mesh -> { blocker, vis, mask, remnant }
    let scanned = new WeakMap();     // original mesh -> key of the data it was last scanned with
    function unchanged(o) {
        const prev = scanned.get(o), g = o.geometry;
        if (prev && prev.g === g && prev.index === g.index && prev.version === g.index?.version &&
            prev.matrix === o.instanceMatrix && prev.mv === o.instanceMatrix?.version && prev.count === o.count) return true;
        scanned.set(o, { g, index: g.index, version: g.index?.version, matrix: o.instanceMatrix,
            mv: o.instanceMatrix?.version, count: o.count });
        return false;
    }
    const bounds = new THREE.Box3(), P = new THREE.Vector3(), C3 = new THREE.Vector3(), mtx = new THREE.Matrix4();
    let showing = true;
    function hideMesh(o) {
        let st = state.get(o);
        if (st) return st;
        const blocker = WORLD.cameraBlockers.includes(o);
        st = { blocker, vis: o.visible, mask: o.layers.mask, remnant: null };
        if (blocker) o.visible = false; else o.layers.set(HIDE_LAYER);
        state.set(o, st);
        return st;
    }
    function dropRemnant(st) {
        const r = st.remnant;
        if (!r) return;
        remnants.remove(r);
        if (r.isInstancedMesh) r.dispose();
        else {
            // Keep the original's shared GPU attributes alive when disposing our index.
            r.geometry.attributes = {};
            r.geometry.dispose();
        }
        st.remnant = null;
    }
    function restoreMesh(o) {
        const st = state.get(o); if (!st) return;
        if (st.blocker) o.visible = st.vis; else o.layers.mask = st.mask;
        dropRemnant(st); state.delete(o); scanned.delete(o);
    }
    function remnantBase(o, r, st) {
        r.matrixAutoUpdate = false; r.matrix.copy(o.matrixWorld); r.matrixWorld.copy(o.matrixWorld);
        r.castShadow = o.castShadow; r.receiveShadow = o.receiveShadow; r.layers.mask = st.mask; r.renderOrder = o.renderOrder;
        r.frustumCulled = o.frustumCulled; r.userData.noBatch = true; r.userData.t023Remnant = o;
        remnants.add(r); st.remnant = r;
    }
    function scanPlain(o) {
        const g = o.geometry, pos = g.attributes.position, idx = g.index, e = o.matrixWorld.elements;
        if (pos.itemSize !== 3) return;
        const n = idx ? idx.count : pos.count, A = pos.isInterleavedBufferAttribute ? pos.clone().array : pos.array, I = idx ? idx.array : null, flag = new Uint8Array(n / 3);
        let old = 0;
        for (let t = 0; t < n; t += 3) {
            const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2;
            const x = (A[a * 3] + A[b * 3] + A[c * 3]) / 3, y = (A[a * 3 + 1] + A[b * 3 + 1] + A[c * 3 + 1]) / 3, z = (A[a * 3 + 2] + A[b * 3 + 2] + A[c * 3 + 2]) / 3;
            const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
            if (wy > 0.35 && wy < 400 && inFoot(wx, wz, true) && !onBoard(wx, wy, wz)) { old++; flag[t / 3] = 1; }
        }
        if (!old) { restoreMesh(o); return; }
        const st = hideMesh(o); dropRemnant(st);
        if (old === n / 3) return;
        const keep = new (pos.count > 65535 ? Uint32Array : Uint16Array)(n - old * 3);
        for (let t = 0, j = 0; t < n; t += 3) if (!flag[t / 3]) { keep[j++] = I ? I[t] : t; keep[j++] = I ? I[t + 1] : t + 1; keep[j++] = I ? I[t + 2] : t + 2; }
        const rg = new THREE.BufferGeometry();
        for (const [k, a] of Object.entries(g.attributes)) rg.setAttribute(k, a);
        rg.setIndex(new THREE.BufferAttribute(keep, 1));
        remnantBase(o, new THREE.Mesh(rg, o.material), st);
    }
    function scanInstanced(o) {
        (o.geometry.boundingBox || bounds.setFromBufferAttribute(o.geometry.attributes.position)).getCenter(C3);
        const keep = [];
        let old = 0;
        for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, mtx);
            if (mtx.determinant() === 0) { keep.push(i); continue; }
            P.copy(C3).applyMatrix4(mtx).applyMatrix4(o.matrixWorld);
            if (isOld(P.x, P.y, P.z)) old++; else keep.push(i);
        }
        if (!old) { restoreMesh(o); return; }
        const st = hideMesh(o); dropRemnant(st);
        if (!keep.length) return;
        const r = new THREE.InstancedMesh(o.geometry, o.material, keep.length);
        keep.forEach((i, j) => { o.getMatrixAt(i, mtx); r.setMatrixAt(j, mtx); });
        if (o.instanceColor) { const cl = new THREE.Color(); keep.forEach((i, j) => { o.getColorAt(i, cl); r.setColorAt(j, cl); }); }
        remnantBase(o, r, st);
    }
    // Scans new meshes and meshes whose data changed since their last scan (the game rebuilds some
    // instanced meshes after load: PolyHaven facade pass, window lists). Runs at install and every 2 s.
    function hideOld() {
        if (!showing) return;
        scene.traverse(o => {
            if (!o.isMesh || o.isSkinnedMesh || o.userData.t023Remnant || o.userData.showcaseSiteA) return;
            for (let p = o.parent; p; p = p.parent) if (p === group || p === remnants || p === siteA?.group || p === siteA?.v2?.group) return;
            if (unchanged(o)) return;
            o.updateWorldMatrix(true, false);
            if (o.isInstancedMesh) scanInstanced(o); else scanPlain(o);
        });
    }
    function syncRemnants() {
        for (let i = 0; i < remnants.children.length; i++) {
            const r = remnants.children[i], o = r.userData.t023Remnant, st = state.get(o);
            let visible = st.blocker ? st.vis : o.visible;
            for (let p = o.parent; visible && p; p = p.parent) visible = p.visible;
            r.visible = visible;
        }
    }
    function show(on) {
        group.visible = showing = on;
        if (!on) {
            for (const o of state.keys()) restoreMesh(o);
            scanned = new WeakMap();
        } else {
            hideOld();
            syncRemnants();
        }
    }
    const previous = scene.onBeforeRender;
    const layers = sunLight.shadow.camera.layers, originalMask = layers.mask;
    function rollback(error) {
        if (swap) failKit(error);
        scene.onBeforeRender = previous;
        layers.mask = originalMask;
        show(false);
        scene.remove(group, remnants);
        for (const m of group.children) {
            m.geometry.dispose();
            if (m.isInstancedMesh) m.dispose();
            if (m.castShadow) m.material.dispose();
        }
        for (const resource of [facadeMat, wallMat, boxMat, railMat, stex, etex, noiseTex]) resource.dispose();
        WORLD.cityV2State = 'failed';
        console.warn('[T-023] reverted city', error);
    }
    let lodT = performance.now(), hideT = lodT, phSeen = !!window.__phDone;
    function beforeRender(renderer, sc, cam) {
        previous.apply(this, arguments);
        if (cam !== camera || !showing) return;
        try {
            const t = performance.now(), night = STATE.night || 0;
            facadeU.uNight.value = night;
            if (swap) swap.light.emissiveIntensity = 0.12 + night * 1.1;
            wallMat.emissiveIntensity = boxMat.emissiveIntensity = 0.12 + night * 1.1;
            if (t - lodT >= 250) { lodT = t; updateLod(); }
            packVisible(false);
            if ((!phSeen && window.__phDone) || t - hideT >= 2000) {
                phSeen ||= !!window.__phDone;
                hideT = t;
                hideOld();
                if (swap) {
                    try { swap.sync(); } catch (error) { failKit(error); updateLod(true); }
                }
            }
            syncRemnants();
        } catch (error) { rollback(error); }
    }
    try {
        updateLod(true);
        scene.updateMatrixWorld(true);
        hideOld();
        syncRemnants();
        if (shadow) layers.enable(PROXY_LAYER);
        scene.add(group, remnants);
        scene.onBeforeRender = beforeRender;
        const cityApi = {
            parcels, group, lite, updateLod, show, hideOld, kit,
            stats: () => ({ ...meshes, ...detailStats, hidden: state.size, remnants: remnants.children.length })
        };
        if (ranges) {
            const startKit = performance.now();
            const timing = kit.timing = {};
            try {
                // Both transfers count towards the same wall-clock install.
                const timed = (key, promise) => promise.then(value => {
                    timing[key] = performance.now() - startKit;
                    return value;
                });
                const [{ attach }, bytes] = await Promise.all([
                    timed('module', import('../kit/index.js')),
                    timed('download', new THREE.FileLoader().setResponseType('arraybuffer')
                        .loadAsync('./assets/kit/kit-near.glb'))
                ]);
                swap = await attach({ ...cityApi, ranges, roadNear, sites, DETAIL_LAYER,
                    remnants, windowMaterial: WORLD.windowShaderMat,
                    cellsAt: (x,z) => grid.get((Math.floor(x/cellSize)+2048)*4096+Math.floor(z/cellSize)+2048),
                    margin: b => b.infill ? BASE_MARGIN : MAIN_MARGIN,
                    lite: PROFILE !== 'DESKTOP' || lite }, bytes);
                // Keep T-023 visible until the next main-camera update, even at rest.
                last.setScalar(Infinity);
                lodT = -Infinity;
                kit.state = 'ready';
            } catch (error) { failKit(error); }
            kit.installMs = performance.now() - startKit;
        }
        if (new URLSearchParams(location.search).get('light') === '1') {
            try {
                const { installLight } = await import('../light/index.js');
                cityApi.light = installLight({ lightHooks, scene, renderer, camera, STATE, WORLD,
                    ROAD_NET, PROFILE, DETAIL_LAYER, cityDistrict, lite, parcels, hideOld });
            } catch (error) {
                cityApi.light = { state: 'failed' };
                console.warn('[T-031] lighting unavailable', error);
            }
        }
        return cityApi;
    } catch (error) {
        rollback(error);
        throw error;
    }
}
