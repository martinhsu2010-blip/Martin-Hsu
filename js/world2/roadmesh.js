// Deterministic PRNG for procedural road textures.
function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// 512 x 512 shared surface atlas: 8 columns x 64 px, v repeats every 12 m (128 px dash / 384 px gap).
// Cols: 0 solidL+dashR, 1 dashL+dashR, 2 dashL+yellowR, 3 solidL+yellowR, 4 plain asphalt, 5 shoulder, 6 gravel verge, 7 concrete barrier.
function makeSurfaceMap(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rand = rng(20261219);
    const paintAsphalt = (col, base, worn, grain) => {
        const x0 = col * 64;
        ctx.fillStyle = base;
        ctx.fillRect(x0, 0, 64, 512);
        // Subtle tar patches
        for (let i = 0; i < 5; i++) {
            const px = x0 + rand() * 54, py = rand() * 480;
            const pw = 8 + rand() * 14, ph = 14 + rand() * 32;
            ctx.fillStyle = rand() > 0.5 ? 'rgba(42,45,49,0.13)' : 'rgba(98,102,108,0.10)';
            ctx.fillRect(px, py, pw, ph);
        }
        // Symmetrical tyre-wear bands so mirrored lanes match cleanly
        if (worn) {
            ctx.fillStyle = 'rgba(30,33,38,0.18)';
            ctx.fillRect(x0 + 13, 0, 10, 512);
            ctx.fillRect(x0 + 41, 0, 10, 512);
        }
        // Fine aggregate grain
        for (let i = 0; i < grain; i++) {
            const v = 64 + Math.floor(rand() * 56);
            ctx.fillStyle = `rgba(${v},${v},${v + 2},0.34)`;
            ctx.fillRect(x0 + rand() * 64, rand() * 512, 1.5, 1.5);
        }
        // Subtle hairline cracks
        ctx.strokeStyle = 'rgba(24,26,30,0.16)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            let cx = x0 + 8 + rand() * 48, cy = rand() * 512;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
                cx += (rand() - 0.5) * 7;
                cy += 6 + rand() * 12;
                ctx.lineTo(cx, cy % 512);
            }
            ctx.stroke();
        }
    };
    for (let c = 0; c < 4; c++) paintAsphalt(c, '#565a60', true, 1600);
    paintAsphalt(4, '#60646a', false, 1500);
    // Markings per column (128 px = 3 m dash, 384 px = 9 m gap)
    const white = '#f4f1e6', yellow = '#efb940';
    ctx.fillStyle = white;
    ctx.fillRect(0 * 64 + 2, 0, 3, 512);
    ctx.fillRect(0 * 64 + 62, 0, 2, 128);
    ctx.fillRect(1 * 64 + 0, 0, 2, 128);
    ctx.fillRect(1 * 64 + 62, 0, 2, 128);
    ctx.fillRect(2 * 64 + 0, 0, 2, 128);
    ctx.fillRect(3 * 64 + 2, 0, 3, 512);
    ctx.fillStyle = yellow;
    ctx.fillRect(2 * 64 + 58, 0, 3, 512);
    ctx.fillRect(3 * 64 + 58, 0, 3, 512);
    // Col 5: lighter, rougher asphalt/concrete shoulder
    ctx.fillStyle = '#929189';
    ctx.fillRect(5 * 64, 0, 64, 512);
    for (let i = 0; i < 1800; i++) {
        const v = 108 + Math.floor(rand() * 76);
        ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.42)`;
        ctx.fillRect(5 * 64 + rand() * 64, rand() * 512, 2, 2);
    }
    ctx.fillStyle = 'rgba(65,64,60,0.22)';
    for (let y = 0; y < 512; y += 171) ctx.fillRect(5 * 64, y, 64, 2);
    // Col 6: warm grey-brown gravel verge
    ctx.fillStyle = '#827766';
    ctx.fillRect(6 * 64, 0, 64, 512);
    for (let i = 0; i < 2400; i++) {
        const v = 90 + Math.floor(rand() * 88);
        ctx.fillStyle = `rgba(${v + 8},${v},${v - 14},0.55)`;
        const sz = 1 + rand() * 2.5;
        ctx.fillRect(6 * 64 + rand() * 64, rand() * 512, sz, sz);
    }
    // Col 7: pale weathered concrete barrier
    ctx.fillStyle = '#bebbb2';
    ctx.fillRect(7 * 64, 0, 64, 512);
    for (let i = 0; i < 900; i++) {
        const v = 156 + Math.floor(rand() * 54);
        ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.28)`;
        ctx.fillRect(7 * 64 + rand() * 64, rand() * 512, 2, 3);
    }
    ctx.fillStyle = 'rgba(90,88,82,0.28)';
    for (let y = 0; y < 512; y += 171) ctx.fillRect(7 * 64, y, 64, 2);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    map.wrapS = T.ClampToEdgeWrapping;
    map.wrapT = T.RepeatWrapping;
    return map;
}

// 512 x 512 RGBA transparent decals atlas:
// TL (0..255, 0..255): lighter paved junction apron disc (no centre lines)
// TR (256..511, 0..255): zebra crossing bars
// BL (0..255, 256..511): stop line bar
function makeMarkingsMap(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rand = rng(918273);
    ctx.clearRect(0, 0, 512, 512);
    // TL: paved platform apron disc with soft feathered edge
    const g = ctx.createRadialGradient(128, 128, 56, 128, 128, 122);
    g.addColorStop(0, 'rgba(136,138,136,0.72)');
    g.addColorStop(0.72, 'rgba(128,130,128,0.58)');
    g.addColorStop(1, 'rgba(124,126,124,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 1200; i++) {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 116;
        const v = 104 + Math.floor(rand() * 44);
        ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
        ctx.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2, 2);
    }
    // TR: zebra crossing bars (6 crisp stripes across width)
    ctx.fillStyle = 'rgba(244,242,232,0.95)';
    for (let i = 0; i < 6; i++) {
        const sx = 256 + 14 + i * 40;
        ctx.fillRect(sx, 22, 24, 212);
    }
    for (let i = 0; i < 500; i++) {
        ctx.clearRect(256 + 10 + rand() * 236, 22 + rand() * 212, 2, 2);
    }
    // BL: stop line bar (full width of approaching lane half)
    ctx.fillStyle = 'rgba(246,244,234,0.96)';
    ctx.fillRect(8, 344, 240, 84);
    for (let i = 0; i < 180; i++) {
        ctx.clearRect(8 + rand() * 240, 344 + rand() * 84, 2, 2);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
    return map;
}

const colU = (c, a = 0, b = 64) => [(c * 64 + a) / 512, (c * 64 + b) / 512];
function bandUV(cls, bands, idx, plain) {
    const b = bands[idx];
    if (b.kind === 'verge') return colU(6, 3, 61);
    if (plain || b.kind === 'median') return colU(4, 3, 61);
    if (b.kind === 'shoulder') return colU(5, 3, 61);
    const L = bands[idx - 1]?.kind, R = bands[idx + 1]?.kind;
    if (cls === 'mountain') {
        const [u0, u1] = colU(3);
        return b.dir < 0 ? [u0, u1] : [u1, u0];
    }
    if (cls === 'coast') {
        const c = (L === 'lane' && R === 'lane') ? ((b.dir < 0 && bands[idx + 1].dir > 0) || (b.dir > 0 && bands[idx - 1].dir < 0) ? 2 : 1) : 0;
        const [u0, u1] = colU(c);
        return b.dir < 0 ? [u0, u1] : [u1, u0];
    }
    if (cls === 'freeway') {
        const [u0, u1] = colU(L === 'lane' && R === 'lane' ? 1 : 0);
        return (L === 'lane' && R !== 'lane') ? [u1, u0] : [u0, u1];
    }
    const [u0, u1] = colU(0);
    return b.dir < 0 ? [u0, u1] : [u1, u0];
}

function stationsOf(pts) {
    const S = [0];
    for (let i = 1; i < pts.length; i++)
        S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return S;
}

// Pure planner shared by runtime geometry and Node RA8 tests (no DOM / Three.js dependency).
export function planRoadFeatures(roads, profiles, junctions, fills, cross) {
    const byId = new Map(roads.map(r => [r.id, r]));
    const platforms = new Map();
    for (const j of junctions) if (j.kind !== 'merge')
        platforms.set(j.id, 2 * Math.max(...j.roads.map(id => byId.get(id).half)) + 8);
    const median = [], rails = [];
    for (const r of roads) {
        if (r.needsDeck) continue;
        const S = stationsOf(r.pts), last = r.pts.length - 1, L = S[last];
        const pF = platforms.get(r.from) || 0, pT = platforms.get(r.to) || 0;
        const outside = i => { const mid = (S[i - 1] + S[i]) / 2; return mid >= pF && L - mid >= pT; };
        if (r.cls === 'freeway') {
            let start = 0, run = 0;
            for (let i = 1; i <= last; i++) {
                if (outside(i)) { if (!start) start = i; run += S[i] - S[i - 1]; }
                else if (start) { median.push({ roadId: r.id, startIdx: start, endIdx: i - 1, length: run }); start = 0; run = 0; }
            }
            if (start) median.push({ roadId: r.id, startIdx: start, endIdx: last, length: run });
        }
        if (r.cls !== 'lane' && fills && fills.has(r.id)) {
            const pair = fills.get(r.id);
            for (const [side, arr] of [[-1, pair[0]], [1, pair[1]]]) {
                let start = 0, run = 0;
                for (let i = 1; i <= last; i++) {
                    if (outside(i) && (arr[i - 1] + arr[i]) / 2 > 1.5) {
                        if (!start) start = i;
                        run += S[i] - S[i - 1];
                    } else if (start) {
                        rails.push({ roadId: r.id, cls: r.cls, side, startIdx: start, endIdx: i - 1, length: run, posts: Math.floor(run / 4) + 1 });
                        start = 0; run = 0;
                    }
                }
                if (start) rails.push({ roadId: r.id, cls: r.cls, side, startIdx: start, endIdx: last, length: run, posts: Math.floor(run / 4) + 1 });
            }
        }
    }
    const rank = { lane: 1, mountain: 2, coast: 3 };
    const decals = [];
    for (const j of junctions) {
        if (j.kind !== 'cross') continue;
        const all = j.roads.map(id => byId.get(id));
        if (!all.every(r => r && rank[r.cls])) continue;
        const maxHalf = Math.max(...all.map(r => r.half));
        const platR = 2 * maxHalf + 8, apronR = Math.min(platR - 10, maxHalf * 1.25);
        const active = all.filter(r => !r.needsDeck);
        const legs = active.map(r => {
            const fromJ = r.from === j.id, pts = r.pts, last = pts.length - 1;
            const p0 = pts[fromJ ? 0 : last], p1 = pts[fromJ ? Math.min(2, last) : Math.max(0, last - 2)];
            const dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz) || 1;
            const bands = cross && cross[r.cls];
            const vergeW = bands ? bands.filter(b => b.kind === 'verge').reduce((s, b) => s + b.w, 0) / 2 : 0;
            return { roadId: r.id, cls: r.cls, fromJ, dx: dx / l, dz: dz / l, half: r.half - vergeW, rank: rank[r.cls] };
        });
        const maxR = Math.max(0, ...legs.map(g => g.rank));
        const minorSet = new Set();
        if (legs.some(g => g.rank < maxR)) {
            for (const g of legs) if (g.rank < maxR) minorSet.add(g);
        } else if (legs.length >= 3) {
            let bestDot = Infinity, a = 0, b = 1;
            for (let i = 0; i < legs.length; i++) for (let k = i + 1; k < legs.length; k++) {
                const d = legs[i].dx * legs[k].dx + legs[i].dz * legs[k].dz;
                if (d < bestDot) { bestDot = d; a = i; b = k; }
            }
            for (let i = 0; i < legs.length; i++) if (i !== a && i !== b) minorSet.add(legs[i]);
        } else if (legs.length) {
            minorSet.add(legs[legs.length - 1]);
        }
        const hasLC = legs.some(g => g.cls === 'lane' || g.cls === 'coast');
        const zebras = hasLC ? legs.map(g => ({ roadId: g.roadId, fromJ: g.fromJ, s0: apronR + 4.8, s1: apronR + 7.3, half: g.half, dx: g.dx, dz: g.dz })) : [];
        for (const z of zebras) {
            const near=legs.some(g=>g.roadId!==z.roadId && g.dx*z.dx+g.dz*z.dz>Math.cos(50*Math.PI/180));
            if (near) { z.s0+=10; z.s1+=10; }
        }
        const stopLines = [...minorSet].map(g => ({ roadId: g.roadId, fromJ: g.fromJ, s0: apronR + 8.0, s1: apronR + 8.6, half: g.half, dx: g.dx, dz: g.dz }));
        for (const line of stopLines) {
            const z=zebras.find(mark=>mark.roadId===line.roadId);
            if (z) { line.s0=z.s1+.7; line.s1=line.s0+.6; }
        }
        decals.push({ id: j.id, x: j.x, z: j.z, platR, apronR, zebras, stopLines });
    }
    return { platforms, median, rails, decals };
}

function pushQuad(pos, nrm, col, uv, p0, p1, p2, p3, nx, ny, nz, cr, cg, cb, u0, v0, u1, v1) {
    const base = pos.length / 3;
    pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
    for (let i = 0; i < 4; i++) { nrm.push(nx, ny, nz); col.push(cr, cg, cb); }
    uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
    return base;
}

function buildBoxBeam(out, pts, ys, S, startIdx, endIdx, offset, halfW, yLo, yHi, cr, cg, cb, uvRange) {
    const { pos, nrm, col, uv, idx } = out;
    const rows = [];
    for (let i = startIdx - 1; i <= endIdx; i++) {
        const [x, z] = pts[i], [a, b] = pts[i ? i - 1 : i], [u, v] = pts[i < pts.length - 1 ? i + 1 : i];
        const l = Math.hypot(u - a, v - b) || 1, rx = -(v - b) / l, rz = (u - a) / l;
        rows.push([x + rx * offset, z + rz * offset, ys[i], S[i], rx, rz]);
    }
    const [u0, u1] = uvRange;
    for (let k = 1; k < rows.length; k++) {
        const [x0, z0, y0, s0, rx0, rz0] = rows[k - 1], [x1, z1, y1, s1, rx1, rz1] = rows[k];
        const v0 = s0 / 12, v1 = s1 / 12;
        const l0 = [x0 - rx0 * halfW, y0 + yLo, z0 - rz0 * halfW], lt0 = [x0 - rx0 * halfW, y0 + yHi, z0 - rz0 * halfW];
        const r0 = [x0 + rx0 * halfW, y0 + yLo, z0 + rz0 * halfW], rt0 = [x0 + rx0 * halfW, y0 + yHi, z0 + rz0 * halfW];
        const l1 = [x1 - rx1 * halfW, y1 + yLo, z1 - rz1 * halfW], lt1 = [x1 - rx1 * halfW, y1 + yHi, z1 - rz1 * halfW];
        const r1 = [x1 + rx1 * halfW, y1 + yLo, z1 + rz1 * halfW], rt1 = [x1 + rx1 * halfW, y1 + yHi, z1 + rz1 * halfW];
        const b1 = pushQuad(pos, nrm, col, uv, l0, lt0, l1, lt1, -rx0, 0, -rz0, cr, cg, cb, u0, v0, u1, v1);
        idx.push(b1, b1 + 1, b1 + 2, b1 + 1, b1 + 3, b1 + 2);
        const b2 = pushQuad(pos, nrm, col, uv, rt0, r0, rt1, r1, rx0, 0, rz0, cr, cg, cb, u0, v0, u1, v1);
        idx.push(b2, b2 + 1, b2 + 2, b2 + 1, b2 + 3, b2 + 2);
        const b3 = pushQuad(pos, nrm, col, uv, lt0, rt0, lt1, rt1, 0, 1, 0, cr, cg, cb, u0, v0, u1, v1);
        idx.push(b3, b3 + 1, b3 + 2, b3 + 1, b3 + 3, b3 + 2);
    }
    const addCap = (row, sign) => {
        const [x, z, y, , rx, rz] = row;
        const p0 = [x - rx * halfW, y + yLo, z - rz * halfW], p1 = [x + rx * halfW, y + yLo, z + rz * halfW];
        const p2 = [x - rx * halfW, y + yHi, z - rz * halfW], p3 = [x + rx * halfW, y + yHi, z + rz * halfW];
        // Right vector r = (-dz, dx) = (rx, rz), so T = (rz, -rx).
        const base = pushQuad(pos, nrm, col, uv, p0, p1, p2, p3, rz * sign, 0, -rx * sign, cr, cg, cb, u0, 0, u1, 0.25);
        if (sign > 0) idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        else idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    };
    addCap(rows[0], -1);
    addCap(rows.at(-1), 1);
    return rows;
}

function finalizeGeometry(T, geometry, out) {
    geometry.setAttribute('position', new T.Float32BufferAttribute(out.pos, 3));
    geometry.setAttribute('normal', new T.Int8BufferAttribute(out.nrm.map(v => Math.round(Math.max(-1, Math.min(1, v)) * 127)), 3, true));
    geometry.setAttribute('color', new T.Uint8BufferAttribute(out.col.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)), 3, true));
    if (out.uv) geometry.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2));
    geometry.setIndex(out.idx);
}

// T-032 MD: a populated road layer is static; once its buffers are on the GPU the CPU copies
// (whole-island geometry per class) are dropped. Only index.count / position.count (kept by
// three) are read afterwards; bounds are computed before the first upload. restore() rebuilds
// released layers after a WebGL context restore (index.js listens for it).
function dropArray() { this.array = null; }
function releaseAfterUpload(geometry) {
    for (const a of Object.values(geometry.attributes)) a.onUpload(dropArray);
    if (geometry.index) geometry.index.onUpload(dropArray);
}

const tileKey = (x, z) => Math.floor(x / 64) * 4096 + Math.floor(z / 64);

const elevatedHub=id=>id==='I15'||id==='I16';
// Monotone-chain convex hull of [x,y,z] points in x/z (counter-clockwise in x/z).
function convexHull(points) {
    const p = [...points].sort((a, b) => a[0] - b[0] || a[2] - b[2]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[0] - o[0]);
    const lower = [], upper = [];
    for (const q of p) { while (lower.length > 1 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
    for (const q of p.reverse()) { while (upper.length > 1 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
    return lower.slice(0, -1).concat(upper.slice(0, -1));
}
export function installRoads(T, scene, roads, profiles, junctions, fills, cross, heightAt, decks) {
    const feat = planRoadFeatures(roads, profiles, junctions, fills, cross);
    const byId = new Map(roads.map(r => [r.id, r]));
    const lifts = { freeway: 0.045, coast: 0.043, lane: 0.039, mountain: 0.041 };
    const tints = { freeway: 0xffffff, coast: 0xf4f0ea, lane: 0xe6e0d6, mountain: 0xebe6dd };
    let surfaceMap = null, markingsMap = null;
    const getSurfaceMap = () => surfaceMap || (surfaceMap = makeSurfaceMap(T));
    const getMarkingsMap = () => markingsMap || (markingsMap = makeMarkingsMap(T));
    const staging = new Map(), layers = [];
    const markBox = (x0, z0, x1, z1, bit, seg) => {
        for (let a = Math.floor(x0 / 64); a * 64 <= x1; a++)
            for (let b = Math.floor(z0 / 64); b * 64 <= z1; b++) {
                const k = a * 4096 + b;
                let cell = staging.get(k);
                if (!cell) staging.set(k, cell = { mask: 0, segments: [] });
                cell.mask |= bit;
                if (seg !== undefined) cell.segments.push(seg);
            }
    };
    const classes = ['freeway', 'coast', 'lane', 'mountain'];
    for (const cls of classes) {
        const bit = 1 << layers.length;
        for (let index = 0; index < roads.length; index++) {
            const { pts, half, cls: type, needsDeck } = roads[index];
            if (type !== cls || needsDeck && !roads[index].deck) continue;
            for (let i = 1; i < pts.length; i++) {
                const [x, z] = pts[i - 1], [u, v] = pts[i];
                markBox(Math.min(x, u) - half, Math.min(z, v) - half, Math.max(x, u) + half, Math.max(z, v) + half, bit | (needsDeck ? 64 : 0), needsDeck ? undefined : index * 65536 + i);
            }
        }
        const mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({
            vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -2
        }));
        mesh.name = 'W2 road ' + cls;
        mesh.receiveShadow = true;
        mesh.visible = false;
        scene.add(mesh);
        layers.push({ mesh, bit, cls });
    }
    const railBit = 1 << layers.length;
    for (const st of feat.rails) {
        const r = byId.get(st.roadId);
        for (let i = st.startIdx; i <= st.endIdx; i++) {
            const [x, z] = r.pts[i - 1], [u, v] = r.pts[i];
            markBox(Math.min(x, u) - r.half, Math.min(z, v) - r.half, Math.max(x, u) + r.half, Math.max(z, v) + r.half, railBit);
        }
    }
    const railMesh = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ vertexColors: true }));
    railMesh.name = 'W2 road rails';
    railMesh.visible = false;
    scene.add(railMesh);
    layers.push({ mesh: railMesh, bit: railBit, cls: 'rails' });

    const decalBit = 1 << layers.length;
    for (const d of feat.decals) markBox(d.x - d.platR, d.z - d.platR, d.x + d.platR, d.z + d.platR, decalBit);
    // Isolate the two apron quads in the same batch. When no ground
    // junction is nearby, cull just the local quad against the camera.
    const aprons=decks.filter(d=>d.kind==='platform').map((d,i)=>{
        const [[x,z]]=d.pts,mask=128<<i;
        markBox(x-d.half,z-d.half,x+d.half,z+d.half,mask);
        return {mask,sphere:new T.Sphere(new T.Vector3(x,d.y[0],z),d.half)};
    });
    let decalBounds;
    const decalMesh = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({
        vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -4
    }));
    decalMesh.name = 'W2 road decals';
    decalMesh.renderOrder = 1;
    decalMesh.visible = false;
    scene.add(decalMesh);
    layers.push({ mesh: decalMesh, bit: decalBit, cls: 'decals' });

    const structure=new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    structure.name='W2 structures';
    structure.visible=false;
    scene.add(structure);
    layers.push({mesh:structure,bit:64,cls:'structures'});

    // A single normal at shared stations keeps the cut edges coincident.
    function joinFrame(r,first) {
        const p=r.pts.at(first?0:-1);
        const other=roads.find(o=>o.id!==r.id && o.cls===r.cls && (r.deck||o.deck) &&
            o.pts.at(first?-1:0)[0]===p[0] && o.pts.at(first?-1:0)[1]===p[1]);
        if (!other) return null;
        const a=(first?other:r).pts.at(-2),b=(first?r:other).pts[1];
        const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        return [(a[1]-b[1])/l,(b[0]-a[0])/l];
    }
    // At-grade interchanges whose legs meet in one node polygon (not the elevated I15/I16).
    const hubs = new Set(junctions.filter(j => j.kind === 'interchange' && !elevatedHub(j.id)).map(j => j.id));
    const polygons = new Map();
    function frameAt(rows, idx, count, edge = null) {
        const [x, z, y, s] = rows[idx], [a, b, ya] = rows[idx ? idx - 1 : idx], [u, v, yb] = rows[idx < count ? idx + 1 : idx];
        const l = Math.hypot(u - a, v - b) || 1, tx = (u - a) / l, tz = (v - b) / l;
        const slope = (yb - ya) / (rows[idx < count ? idx + 1 : idx][3] - rows[idx ? idx - 1 : idx][3] || 1);
        const nl = Math.hypot(slope, 1);
        return [x, y, z, edge?edge[0]:-tz, edge?edge[1]:tx, s, -tx * slope / nl, 1 / nl, -tz * slope / nl];
    }
    function roadRows(r) {
        const lift = lifts[r.cls];
        const ys = r.y || profiles.get(r.id), S = stationsOf(r.pts), L = S.at(-1);
        const from=joinFrame(r,true),to=joinFrame(r,false);
        // L2a-3b: a row exactly at each interchange mouth (the polygon edge).
        const mF = !r.deck && hubs.has(r.from) ? feat.platforms.get(r.from) : 0;
        const mT = !r.deck && hubs.has(r.to) ? L - feat.platforms.get(r.to) : 0;
        const n0 = r.deck ? S.length-1 : Math.ceil(L / 11.9);
        const st = [];
        for (let i = 0; i <= n0; i++) st.push(r.deck ? S[i] : i * L / n0);
        if (mF > 0 && mF < L) st.push(mF);
        if (mT > 0 && mT < L) st.push(mT);
        st.sort((a, b) => a - b);
        const count = st.length - 1, rows = [];
        for (let i = 0, j = 1; i <= count; i++) {
            let s = st[i];
            if (r.deck && elevatedHub(r.from)) s=Math.max(s,42);
            if (r.deck && elevatedHub(r.to)) s=Math.min(s,L-42);
            while (j < r.pts.length - 1 && S[j] < s) j++;
            const t = (s - S[j - 1]) / (S[j] - S[j - 1] || 1);
            const [x, z] = r.pts[j - 1], [u, v] = r.pts[j];
            rows.push([x + (u - x) * t, z + (v - z) * t, ys[j - 1] + (ys[j] - ys[j - 1]) * t + (r.deck || !i&&from || i===count&&to ? 0 : lift), s]);
        }
        return { rows, count, from, to, mF, mT, L };
    }
    function populateRoad(cls, mesh) {
        mesh.material.map = getSurfaceMap();
        mesh.material.needsUpdate = true;
        const out = { pos: [], nrm: [], col: [], uv: [], idx: [] };
        const color = new T.Color(tints[cls]), bands = cross[cls], lift = lifts[cls];
        const half = bands.reduce((s, b) => s + b.w, 0) / 2;
        const uvsPlain = bands.map((_, i) => bandUV(cls, bands, i, true));
        const uvsMark = bands.map((_, i) => bandUV(cls, bands, i, false));
        const offsets = [-half];
        for (const b of bands) offsets.push(offsets.at(-1) + b.w);
        for (const r of roads) {
            if (r.cls !== cls || r.needsDeck && !r.deck) continue;
            const { rows, count, from, to, mF, mT, L } = roadRows(r);
            const pF = feat.platforms.get(r.from) || 0, pT = feat.platforms.get(r.to) || 0;
            const emitSeg = (r0, r1, plain) => {
                const uvSet = plain ? uvsPlain : uvsMark;
                const getFrame = idx => frameAt(rows, idx, count, idx===0?from:idx===count?to:null);
                const f0 = getFrame(r0), f1 = getFrame(r1);
                const v0 = f0[5] / 12, v1 = f1[5] / 12;
                for (let b = 0; b < bands.length; b++) {
                    const oL = offsets[b], oR = offsets[b + 1], [u0, u1] = uvSet[b];
                    const base = out.pos.length / 3;
                    out.pos.push(
                        f0[0] + f0[3] * oL, f0[1], f0[2] + f0[4] * oL,
                        f0[0] + f0[3] * oR, f0[1], f0[2] + f0[4] * oR,
                        f1[0] + f1[3] * oL, f1[1], f1[2] + f1[4] * oL,
                        f1[0] + f1[3] * oR, f1[1], f1[2] + f1[4] * oR
                    );
                    out.nrm.push(f0[6], f0[7], f0[8], f0[6], f0[7], f0[8], f1[6], f1[7], f1[8], f1[6], f1[7], f1[8]);
                    const shade = bands[b].kind === 'shoulder' ? 0.96 : bands[b].kind === 'verge' ? 0.92 : 1.0;
                    for (let k = 0; k < 4; k++) out.col.push(color.r * shade, color.g * shade, color.b * shade);
                    out.uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
                    out.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
                }
            };
            for (let i = 1; i <= count; i++) {
                const mid = (rows[i - 1][3] + rows[i][3]) / 2;
                // Inside an interchange mouth the node polygon replaces the leg.
                if (mF > 0 && mid < mF || mT > 0 && mid > mT) continue;
                if (rows[i][3]>rows[i-1][3]) emitSeg(i - 1, i, mid < pF || L - mid < pT);
            }
        }
        // One convex plain-asphalt polygon per at-grade interchange: the hull of the leg
        // mouths (each perpendicular to its leg), fanned from the node.
        if (cls === 'freeway') for (const id of hubs) {
            const corners = [];
            for (const r of roads) {
                if (r.deck || r.needsDeck || r.from !== id && r.to !== id) continue;
                const { rows, count, mF, mT } = roadRows(r), w = cross[r.cls].reduce((a, b) => a + b.w, 0) / 2;
                for (const [m, node] of [[mF, r.from], [mT, r.to]]) {
                    if (!(m > 0) || node !== id) continue;
                    const f = frameAt(rows, rows.findIndex(row => row[3] === m), count);
                    corners.push([f[0] - f[3] * w, f[1], f[2] - f[4] * w], [f[0] + f[3] * w, f[1], f[2] + f[4] * w]);
                }
            }
            if (corners.length < 6) continue;
            const hull = convexHull(corners), [u0, u1] = colU(4), j = junctions.find(n => n.id === id);
            const cy = hull.reduce((a, p) => a + p[1], 0) / hull.length, base = out.pos.length / 3;
            out.pos.push(j.x, cy, j.z);
            out.nrm.push(0, 1, 0);
            out.col.push(color.r, color.g, color.b);
            out.uv.push((u0 + u1) / 2, 0);
            hull.forEach(([x, y, z]) => {
                out.pos.push(x, y, z);
                out.nrm.push(0, 1, 0);
                out.col.push(color.r, color.g, color.b);
                // Plain column; v by distance so the texture keeps its world scale.
                out.uv.push((u0 + u1) / 2 + (u1 - u0) * .4 * Math.sin((x - j.x) / 40), (z - j.z) / 12);
            });
            for (let i = 0; i < hull.length; i++) out.idx.push(base, base + 1 + (i + 1) % hull.length, base + 1 + i);
            polygons.set(id, hull);
        }
        if (cls === 'freeway') {
            let medianLen = 0;
            for (const m of feat.median) {
                const r = byId.get(m.roadId), ys = profiles.get(m.roadId), S = stationsOf(r.pts);
                buildBoxBeam(out, r.pts, ys, S, m.startIdx, m.endIdx, 0, 0.30, lift - 0.02, 0.90 + lift, 0.92, 0.91, 0.88, colU(7, 3, 61));
                medianLen += m.length;
            }
            mesh.userData = { medianStretches: feat.median.length, medianLength: medianLen };
        }
        finalizeGeometry(T, mesh.geometry, out);
    }

    function populateRails(mesh) {
        const out = { pos: [], nrm: [], col: [], uv: null, idx: [] };
        const byClass = { freeway: 0, coast: 0, mountain: 0 };
        let totalPosts = 0;
        const { pos, nrm, col, idx } = out;
        for (const st of feat.rails) {
            const r = byId.get(st.roadId), ys = profiles.get(st.roadId), S = stationsOf(r.pts);
            const offset = st.side * (r.cls === 'mountain' ? r.half - 1.5 + 0.25 : r.half - 0.35);
            const rows = [];
            for (let i = st.startIdx - 1; i <= st.endIdx; i++) {
                const [x, z] = r.pts[i], [a, b] = r.pts[i ? i - 1 : i], [u, v] = r.pts[i < r.pts.length - 1 ? i + 1 : i];
                const l = Math.hypot(u - a, v - b) || 1, rx = -(v - b) / l, rz = (u - a) / l;
                rows.push([x + rx * offset, z + rz * offset, ys[i], S[i], rx, rz]);
            }
            // Galvanized steel rail beam (0.30 m tall, 0.12 m thick at y+0.50..y+0.80)
            const hw = 0.06, y0 = 0.50, y1 = 0.80, br = 0.78, bg = 0.80, bb = 0.82;
            for (let k = 1; k < rows.length; k++) {
                const [x0, z0, h0, , rx0, rz0] = rows[k - 1], [x1, z1, h1, , rx1, rz1] = rows[k];
                const pushFace = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz) => {
                    const base = pos.length / 3;
                    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
                    for (let q = 0; q < 4; q++) { nrm.push(nx, ny, nz); col.push(br, bg, bb); }
                    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
                };
                pushFace(x0 - rx0 * hw, h0 + y0, z0 - rz0 * hw, x0 - rx0 * hw, h0 + y1, z0 - rz0 * hw, x1 - rx1 * hw, h1 + y0, z1 - rz1 * hw, x1 - rx1 * hw, h1 + y1, z1 - rz1 * hw, -rx0, 0, -rz0);
                pushFace(x0 + rx0 * hw, h0 + y1, z0 + rz0 * hw, x0 + rx0 * hw, h0 + y0, z0 + rz0 * hw, x1 + rx1 * hw, h1 + y1, z1 + rz1 * hw, x1 + rx1 * hw, h1 + y0, z1 + rz1 * hw, rx0, 0, rz0);
                pushFace(x0 - rx0 * hw, h0 + y1, z0 - rz0 * hw, x0 + rx0 * hw, h0 + y1, z0 + rz0 * hw, x1 - rx1 * hw, h1 + y1, z1 - rz1 * hw, x1 + rx1 * hw, h1 + y1, z1 + rz1 * hw, 0, 1, 0);
            }
            // Posts every 4 m along stretch (0.10 x 0.10 m, y-0.10..y+0.82)
            const sStart = rows[0][3], ph = 0.05;
            for (let p = 0, sIdx = 1; p < st.posts; p++) {
                const target = sStart + p * 4;
                while (sIdx < rows.length - 1 && rows[sIdx][3] < target) sIdx++;
                const a = rows[sIdx - 1], b = rows[sIdx], t = Math.max(0, Math.min(1, (target - a[3]) / (b[3] - a[3] || 1)));
                const px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t, py = a[2] + (b[2] - a[2]) * t;
                const c = [[px - ph, pz - ph], [px + ph, pz - ph], [px + ph, pz + ph], [px - ph, pz + ph]];
                const nlist = [[0, -1], [1, 0], [0, 1], [-1, 0]];
                for (let f = 0; f < 4; f++) {
                    const [ax, az] = c[f], [bx, bz] = c[(f + 1) % 4], [nx, nz] = nlist[f], base = pos.length / 3;
                    pos.push(ax, py - 0.10, az, bx, py - 0.10, bz, ax, py + 0.82, az, bx, py + 0.82, bz);
                    for (let q = 0; q < 4; q++) { nrm.push(nx, 0, nz); col.push(0.42, 0.44, 0.47); }
                    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
                }
            }
            byClass[r.cls]++;
            totalPosts += st.posts;
        }
        mesh.userData = { stretches: feat.rails.length, posts: totalPosts, laneStretches: 0, byClass };
        finalizeGeometry(T, mesh.geometry, out);
    }

    function populateDecals(mesh) {
        mesh.material.map = getMarkingsMap();
        mesh.material.needsUpdate = true;
        const out = { pos: [], nrm: [], col: [], uv: [], idx: [] };
        const { pos, nrm, col, uv, idx } = out;
        let zebras = 0, stopLines = 0;
        const sampleLeg = (r, fromJ, sDist) => {
            const pts = r.pts, ys = profiles.get(r.id), last = pts.length - 1;
            const S = stationsOf(pts), L = S[last];
            const target = fromJ ? Math.min(L, sDist) : Math.max(0, L - sDist);
            let i = 1;
            while (i < last && S[i] < target) i++;
            const t = (target - S[i - 1]) / (S[i] - S[i - 1] || 1);
            const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
            const l = Math.hypot(x1 - x0, z1 - z0) || 1;
            const tx = (x1 - x0) / l, tz = (z1 - z0) / l;
            const dx = fromJ ? tx : -tx, dz = fromJ ? tz : -tz;
            return [x0 + (x1 - x0) * t, ys[i - 1] + (ys[i] - ys[i - 1]) * t, z0 + (z1 - z0) * t, dx, dz];
        };
        const emitStrip = (leg, oL, oR, yOff, u0, u1, v0, v1) => {
            const r = byId.get(leg.roadId);
            const a = sampleLeg(r, leg.fromJ, leg.s0), b = sampleLeg(r, leg.fromJ, leg.s1);
            const arx = -a[4], arz = a[3], brx = -b[4], brz = b[3];
            const base = pos.length / 3;
            pos.push(
                a[0] + arx * oL, a[1] + yOff, a[2] + arz * oL,
                a[0] + arx * oR, a[1] + yOff, a[2] + arz * oR,
                b[0] + brx * oL, b[1] + yOff, b[2] + brz * oL,
                b[0] + brx * oR, b[1] + yOff, b[2] + brz * oR
            );
            for (let q = 0; q < 4; q++) { nrm.push(0, 1, 0); col.push(1, 1, 1); }
            uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
            idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
        };
        for (const d of feat.decals) {
            for (const z of d.zebras) { emitStrip(z, -z.half, z.half, 0.062, 0.52, 0.98, 0.54, 0.96); zebras++; }
            for (const s of d.stopLines) { emitStrip(s, -s.half, 0, 0.064, 0.02, 0.48, 0.17, 0.33); stopLines++; }
        }
        // L2a-3b: platforms get a crisp white edge line inside the rim (no centre patch),
        // sampled from a hole-free texel of the stop-line bar, skipped across the legs.
        decks.filter(d=>d.kind==='platform').forEach((d,n)=>{
            const [[cx,cz]]=d.pts,y=d.y[0]+.025,start=idx.length,tau=Math.PI*2;
            for(let k=0;k<96;k++){
                const a=tau*k/96,b=tau*(k+1)/96,m=(a+b)/2;
                const mx=cx+d.half*Math.cos(m),mz=cz+d.half*Math.sin(m);
                if(decks.some(o=>o!==d&&o.kind!=='platform'&&roadDistance(mx,mz,o)<o.half+2))continue;
                const i=pos.length/3;
                for(const [t,w] of [[a,1.05],[a,.72],[b,1.05],[b,.72]])pos.push(cx+(d.half-w)*Math.cos(t),y,cz+(d.half-w)*Math.sin(t));
                for(let q=0;q<4;q++){nrm.push(0,1,0);col.push(1,1,1);uv.push(.2305,.3066);}
                idx.push(i,i+2,i+1,i+1,i+2,i+3);
            }
            aprons[n].range=[start,idx.length-start];
        });
        mesh.userData = { junctions: feat.decals.length, zebras, stopLines };
        finalizeGeometry(T, mesh.geometry, out);
    }

    // Compact spatial lookup table shared by surface queries and camera culling.
    let size = 0;
    for (const cell of staging.values()) size += 2 + cell.segments.length;
    const data = new Uint32Array(size), offsets = new Map();
    let cursor = 0;
    for (const [tile, { mask, segments }] of staging) {
        offsets.set(tile, cursor);
        data[cursor++] = mask;
        data[cursor++] = segments.length;
        data.set(segments, cursor);
        cursor += segments.length;
    }
    staging.clear();

    let last;
    function update(x, z) {
        const tile = tileKey(x, z);
        if (last === tile) return;
        last = tile;
        let nearby = 0;
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
            const offset = offsets.get(tile + a * 4096 + b);
            if (offset !== undefined) nearby |= data[offset];
        }
        let apron=-1;
        if(!(nearby&decalBit))for(let i=0;i<aprons.length;i++)if(nearby&aprons[i].mask)apron=i;
        for (const { mesh, bit, cls } of layers) {
            mesh.visible = !!(nearby & bit)||cls==='decals'&&apron>=0;
            if (mesh.visible && !mesh.geometry.index) {
                if (cls === 'rails') populateRails(mesh);
                else if (cls === 'decals') populateDecals(mesh);
                else if (cls === 'structures') buildStructures(T,mesh.geometry,planStructures(decks,heightAt,roads),heightAt,joinFrame);
                else populateRoad(cls, mesh);
                releaseAfterUpload(mesh.geometry);
            }
            if(cls==='decals'&&mesh.visible){
                const g=mesh.geometry;
                if(!decalBounds){g.computeBoundingSphere();decalBounds=g.boundingSphere;}
                g.boundingSphere=apron<0?decalBounds:aprons[apron].sphere;
                if(apron<0)g.setDrawRange(0,g.index.count);
                else g.setDrawRange(...aprons[apron].range);
            }
        }
    }
    function roadAt(x, z) {
        const offset = offsets.get(tileKey(x, z));
        if (offset === undefined) return false;
        const end = offset + 2 + data[offset + 1];
        for (let i = offset + 2; i < end; i++) {
            const ref = data[i], road = roads[ref >>> 16], j = ref & 65535;
            const p = road.pts[j - 1], q = road.pts[j];
            const a = x - p[0], b = z - p[1], dx = q[0] - p[0], dz = q[1] - p[1];
            const t = Math.max(0, Math.min(1, (a * dx + b * dz) / (dx * dx + dz * dz)));
            if ((a - t * dx) ** 2 + (b - t * dz) ** 2 <= road.half * road.half) return true;
        }
        return false;
    }
    function restore() {
        for (const layer of layers) {
            if (!layer.mesh.geometry.index) continue;
            layer.mesh.geometry.dispose();
            layer.mesh.geometry = new T.BufferGeometry();
        }
        decalBounds = undefined;
        last = undefined;
    }
    return { update, roadAt, polygons, restore };
}

// 32 m cells. Return the closest centre line among the vertically eligible
// spans, so the two levels of a crossing never compete for a wheel contact.
export function deckIndex(decks) {
    const cells=new Map(), segments=[];
    for (const d of decks) for (let i = d.kind==="platform"?0:1; i < d.pts.length; i++) {
        const j=i?i-1:0, [x,z] = d.pts[j], [u,v] = d.pts[i], r = d.half + (i?.5:0);
        const ref=segments.length;
        segments.push(x,z,u-x,v-z,i?1/((u-x)**2+(v-z)**2):0,r*r,d.y[j],d.y[i]-d.y[j]);
        for (let a=Math.floor((Math.min(x,u)-r)/32); a*32<=Math.max(x,u)+r; a++)
            for (let b=Math.floor((Math.min(z,v)-r)/32); b*32<=Math.max(z,v)+r; b++) {
                const k=a*4096+b;
                if (!cells.has(k)) cells.set(k,[]);
                cells.get(k).push(ref);
            }
    }
    // Store each segment only once even if it straddles several cells.
    const a=new Float64Array(segments), list=[];
    for (const [k,refs] of cells) {
        cells.set(k,list.length);
        list.push(refs.length,...refs);
    }
    const refs=new Uint32Array(list);
    // A nullable number return otherwise boxes a new double on each hit in
    // V8. Reuse 5 mm increments (at most 2.5 mm interpolation error).
    const units=200,top=Math.ceil(units*Math.max(...decks.flatMap(d=>d.y)));
    const heights=Array(top+1).fill(null);
    for (let i=0;i<=top;i++) heights[i]=i/units;
    return function deckHeightAt(x,z,yRef=NaN) {
        const start=cells.get(Math.floor(x/32)*4096+Math.floor(z/32));
        if (start===undefined) return null;
        let best=Infinity, value=NaN;
        const end=start+refs[start];
        for (let k=start+1;k<=end;k++) {
            const i=refs[k];
            const u=x-a[i],v=z-a[i+1],dx=a[i+2],dz=a[i+3];
            // A zero inverse length denotes a platform disc. Other spans end
            // at their section planes, without a semicircular extension.
            const dot=u*dx+v*dz;
            if (dot<0 || dot>dx*dx+dz*dz) continue;
            const t=dot*a[i+4];
            const d=(u-t*dx)**2+(v-t*dz)**2;
            if (d>=best || d>a[i+5]) continue;
            const y=a[i+6]+a[i+7]*t;
            if (Math.abs(yRef-y)>3) continue;
            best=d; value=y;
        }
        if (best===Infinity) return null;
        return heights[(value*units+.5)|0];
    };
}

function section(d,S,s) {
    let i=1;
    while (i<S.length-1 && S[i]<s) i++;
    const [x,z]=d.pts[i-1],[u,v]=d.pts[i],l=S[i]-S[i-1],t=(s-S[i-1])/l;
    return {x:x+t*(u-x),z:z+t*(v-z),y:d.y[i-1]+t*(d.y[i]-d.y[i-1]),nx:(z-v)/l,nz:(u-x)/l};
}
const sidePoint=(p,w,h=0)=>[p.x+p.nx*w,p.y+h,p.z+p.nz*w];
function roadDistance(x,z,f) {
    let best=Infinity;
    for (let i=1;i<f.pts.length;i++) {
        const [a,b]=f.pts[i-1],dx=f.pts[i][0]-a,dz=f.pts[i][1]-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
        best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
    }
    return Math.sqrt(best);
}
export function planStructures(decks,H,roads) {
    return decks.map(d=>{
        const bents=[],S=stationsOf(d.pts),length=S.at(-1);
        const start=elevatedHub(d.from)?42:0,end=length-(elevatedHub(d.to)?42:0);
        function bent(p,w) {
            const feet=[-w,w].map(offset=>{
                const [x,,z]=sidePoint(p,offset);
                return [x,H(x,z)-.3,z];
            });
            bents.push({p,w,feet});
        }
        if (d.kind==='platform') {
            for (const x of [-24,-8,8,24]) for (const z of [-15,15]) bent({x:d.pts[0][0]+x,z:d.pts[0][1]+z,nx:0,nz:1,y:d.y[0]},7);
        } else {
            const count=Math.ceil((end-start)/(d.cls==='freeway'?30:24)),f=roads.find(r=>r.id===d.over);
            for (let k=1;k<count;k++) {
                const p=section(d,S,start+k*(end-start)/count);
                if (p.y-.9>H(p.x,p.z)+2 && (!f||roadDistance(p.x,p.z,f)>=f.half+3+d.half)) bent(p,d.half*.62);
            }
        }
        return {id:d.id,d,S,start,end,length,parapet:2*Math.max(0,end-start),bents};
    });
}

// One indexed draw. Generate only when a deck first enters the view tiles.
function buildStructures(T,geometry,plans,H,joinFrame) {
    const pos=[],idx=[],col=[];
    function quad(a,b,c,d,shade=.45) {
        const i=pos.length/3;
        pos.push(...a,...b,...c,...d);
        for (let k=0;k<4;k++) col.push(shade,shade*.98,shade*.93);
        idx.push(i,i+1,i+2,i+2,i+1,i+3);
    }
    function beam(p,q,l,r,lo,hi,shade,closed=false) {
        const face=(a,b,c,d)=>quad(sidePoint(p,a,b),sidePoint(p,c,d),sidePoint(q,a,b),sidePoint(q,c,d),shade);
        face(l,lo,l,hi);face(l,hi,r,hi);face(r,hi,r,lo);
        if (closed) {
            face(r,lo,l,lo);
            for (const f of [p,q]) quad(sidePoint(f,l,lo),sidePoint(f,r,lo),sidePoint(f,l,hi),sidePoint(f,r,hi),shade);
        }
    }
    const tau=Math.PI*2;
    for (const {d,S,start,end,bents} of plans) {
        for (const {p,w,feet} of bents) {
            for (const [x,y,z] of feet) {
                const point=(k,h)=>[x+.62*Math.cos(tau*k/8),h,z+.62*Math.sin(tau*k/8)];
                for (let k=0;k<8;k++) quad(point(k,y),point(k+1,y),point(k,p.y-1.3),point(k+1,p.y-1.3),.34);
            }
            const shift=t=>({...p,x:p.x+t*p.nz,z:p.z-t*p.nx});
            beam(shift(-.7),shift(.7),-w-1,w+1,-1.6,-.9,.41,true);
        }
        if (d.kind==='platform') {
            const [[cx,cz]]=d.pts,top=d.y[0];
            const rim=k=>{
                const nx=Math.cos(tau*k/96),nz=Math.sin(tau*k/96);
                return {x:cx+d.half*nx,z:cz+d.half*nz,nx,nz,y:top};
            };
            for (let k=0;k<96;k++) {
                const a=rim(k),b=rim(k+1),m=rim(k+.5);
                for (const h of [0,-.9]) {
                    const i=pos.length/3,c=h?.32:.113;
                    pos.push(cx,top+h,cz,...sidePoint(a,0,h),...sidePoint(b,0,h));
                    col.push(c,c,c,c,c,c,c,c,c);idx.push(i,i+2,i+1);
                }
                quad(sidePoint(a,0),sidePoint(b,0),sidePoint(a,0,-.9),sidePoint(b,0,-.9));
                if (!plans.some(s=>s.d!==d&&roadDistance(m.x,m.z,s.d)<s.d.half+2)) {
                    // The rim edge line is drawn crisp by the decal mesh (L2a-3b).
                    beam(a,b,-.5,0,0,1,.56);
                    if(top-H(m.x,m.z)<=2)quad(sidePoint(a,0,-.9),sidePoint(b,0,-.9),
                        [a.x,H(a.x,a.z)-.3,a.z],[b.x,H(b.x,b.z)-.3,b.z]);
                }
            }
            continue;
        }
        const W=d.half+.8;
        const rows=[start,...S.filter(s=>s>start&&s<end),end].map(s=>section(d,S,s));
        for (let i=1;i<rows.length-1;i++) {
            const a=rows[i-1],b=rows[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);
            rows[i].nx=(a.z-b.z)/l;rows[i].nz=(b.x-a.x)/l;
        }
        for (const first of [true,false]) {
            const p=rows.at(first?0:-1);
            if (first?start>0:end<S.at(-1)) {
                // Fill the crescent between the tangent end of a road and
                // the round platform. No asphalt faces overlap the disc.
                const edge=w=>sidePoint(p,w);
                const arc=w=>{
                    const [cx,cz]=d.pts.at(first?0:-1);
                    const [x,y,z]=edge(w),scale=42/Math.hypot(x-cx,z-cz);
                    return [cx+(x-cx)*scale,y,cz+(z-cz)*scale];
                };
                for(let k=-8;k<8;k++) {
                    const a=k*W/8,b=(k+1)*W/8;
                    quad(edge(a),edge(b),arc(a),arc(b),.113);
                }
            } else {
                const n=joinFrame(d,first);
                if (n) [p.nx,p.nz]=n;
            }
        }
        for (let i=1;i<rows.length;i++) {
            const p=rows[i-1],q=rows[i];
            quad(sidePoint(p,-W,-.9),sidePoint(p,W,-.9),sidePoint(q,-W,-.9),sidePoint(q,W,-.9),.3);
            for (const sign of [-1,1]) {
                const w=W*sign;
                quad(sidePoint(p,w),sidePoint(p,w,-.9),sidePoint(q,w),sidePoint(q,w,-.9));
                quad(sidePoint(p,w),sidePoint(p,w-sign*.85),sidePoint(q,w),sidePoint(q,w-sign*.85));
                beam(p,q,w-sign*.58,w,0,1,.55);
                if (d.kind==='causeway') {
                    const toe=f=>{
                        const [x,,z]=sidePoint(f,w+sign*3);
                        return [x,H(x,z)-.3,z];
                    };
                    quad(sidePoint(p,w,-.1),toe(p),sidePoint(q,w,-.1),toe(q),.22);
                }
            }
            if (d.cls==='freeway') beam(p,q,-.3,.3,0,.9,.52);
        }
        for (const p of [rows[0],rows.at(-1)]) {
            if (plans.some(s=>s.d!==d && roadDistance(p.x,p.z,s.d)<.1)||plans.some(s=>s.d.kind==='platform'&&Math.hypot(p.x-s.d.pts[0][0],p.z-s.d.pts[0][1])<42.1)) continue;
            const bottom=w=>{const [x,,z]=sidePoint(p,w);return [x,H(x,z)-.3,z];};
            quad(sidePoint(p,-W),sidePoint(p,W),bottom(-W),bottom(W),.38);
        }
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Uint8BufferAttribute(col.map(v=>Math.round(255*v)),3,true));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
}
