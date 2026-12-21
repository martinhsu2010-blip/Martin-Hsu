// T-032 L2a-3b: physics-only deck rails. Static Cannon boxes along both slab edges of
// every bridge, causeway and overpass span and around the I15/I16 platform rims
// (outside the leg openings). The visual parapet in roadmesh.js stays as it is.
// planRails is pure (Node tests import it); installRails streams a fixed pool of bodies.

export const RAIL = {
    thick: 1.0,      // outer face at slab edge + 0.5 m
    top: 1.15,       // above the deck top
    bottom: 0.3,     // below the deck top
    curve: 6,        // longest box on a curved run (m)
    straight: 24,    // longest box on a straight run (m)
    tol: 0.05,       // chord deviation that still counts as straight (m)
    load: 120,       // stream-in radius (m)
    hysteresis: 20,
    max: 100,        // live body cap
    group: 16,       // box shapes per compound body
    span: 72,        // longest run one body covers (m)
    friction: 0.1,
    quantum: 0.05,   // box half-length step (shared shapes)
    platform: 42, near: 250,
    slab: 0.8        // slab edge = half + 0.8 (roadmesh buildStructures W)
};

// Slab-edge polyline exactly as the parapet rows in roadmesh buildStructures: offset W along
// the normal of the neighbouring points (no mitre), y from the deck profile.
function edge(d, sign) {
    const W = d.half + RAIL.slab, n = d.pts.length, out = [];
    for (let i = 0; i < n; i++) {
        const a = d.pts[Math.max(0, i - 1)], b = d.pts[Math.min(n - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / l, nz = (b[0] - a[0]) / l;
        out.push([d.pts[i][0] + sign * W * nx, d.y[i], d.pts[i][1] + sign * W * nz]);
    }
    return out;
}

// Greedy chord simplification of a 3D run; straight chords up to RAIL.straight,
// a chord that spans a single source segment is split to <= RAIL.curve.
function chords(run, boxes) {
    let i = 0;
    while (i < run.length - 1) {
        let j = i + 1;
        while (j + 1 < run.length) {
            const a = run[i], b = run[j + 1];
            const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
            if (L > RAIL.straight) break;
            let ok = true;
            for (let k = i + 1; k <= j && ok; k++) {
                const p = run[k], t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[2]) * (b[2] - a[2])) / (L * L);
                const lat = Math.abs((p[0] - a[0]) * (b[2] - a[2]) - (p[2] - a[2]) * (b[0] - a[0])) / L;
                const ver = Math.abs(p[1] - (a[1] + t * (b[1] - a[1])));
                ok = lat <= RAIL.tol && ver <= RAIL.tol;
            }
            if (!ok) break;
            j++;
        }
        const a = run[i], b = run[j], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
        const parts = Math.ceil(L / (j === i + 1 ? RAIL.curve : RAIL.straight) - 1e-9);
        for (let k = 0; k < parts; k++) {
            const f = k / parts, g = (k + 1) / parts;
            boxes.push([[0, 1, 2].map(c => a[c] + f * (b[c] - a[c])), [0, 1, 2].map(c => a[c] + g * (b[c] - a[c]))]);
        }
        i = j;
    }
}

// Footprints a rail must not cross: every other deck slab and platform disc at the same
// level (|dy| < 2.5 m) and the at-grade roads that continue from a deck end.
function bounds(pts, r) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of pts) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }
    return [x0, x1, z0, z1];
}
export function railSurfaces(decks, roads) {
    const out = [];
    for (const d of decks) {
        const disc = d.kind === 'platform', W = disc ? RAIL.platform : d.half + RAIL.slab;
        out.push({ id: d.id, pts: d.pts, ys: d.y, W, disc, box: bounds(d.pts, W) });
    }
    const deckEnds = decks.filter(d => d.kind !== 'platform').flatMap(d => [[d.pts[0], d.id], [d.pts.at(-1), d.id]]);
    for (const r of roads) {
        if (r.deck) continue;
        const hits = deckEnds.filter(([p]) => [r.pts[0], r.pts.at(-1)].some(q => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1e-3));
        if (!hits.length) continue;
        const joins = hits.map(h => h[1]);
        // Only the 80 m next to a shared end can meet a deck edge.
        const pts = r.pts.filter(([x, z]) => hits.some(([p]) => Math.hypot(x - p[0], z - p[1]) < 80));
        if (pts.length > 1) out.push({ id: r.id, pts, ys: null, W: r.half, joins, box: bounds(pts, r.half) });
    }
    return out;
}
// Is (x,y,z) on surface f (flat-ended slab or disc), 5 cm inside its edge?
export function onSurface(f, x, y, z) {
    if (f.disc) return Math.hypot(x - f.pts[0][0], z - f.pts[0][1]) < f.W - 0.05 && Math.abs(y - f.ys[0]) < 2.5;
    const pts = f.pts, w2 = (f.W - 0.05) ** 2;
    for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1], dx = pts[i][0] - a, dz = pts[i][1] - b;
        const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
        if (t < 0 || t > 1 || (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 >= w2) continue;
        if (!f.ys || Math.abs(y - f.ys[i - 1] - t * (f.ys[i] - f.ys[i - 1])) < 2.5) return true;
    }
    // The wedge outside a bend between two segments.
    for (let i = 1; i < pts.length - 1; i++)
        if ((x - pts[i][0]) ** 2 + (z - pts[i][1]) ** 2 < w2 && (!f.ys || Math.abs(y - f.ys[i]) < 2.5)) return true;
    return false;
}
// Segment hash (16 m cells) over all surfaces: entry = surface index * 65536 + segment (0 = disc).
function hashSurfaces(all) {
    const cells = new Map();
    const put = (x0, x1, z0, z1, v) => {
        for (let a = Math.floor(x0 / 16); a <= Math.floor(x1 / 16); a++)
            for (let b = Math.floor(z0 / 16); b <= Math.floor(z1 / 16); b++) {
                const k = a * 8192 + b;
                if (!cells.has(k)) cells.set(k, []);
                cells.get(k).push(v);
            }
    };
    all.forEach((f, n) => {
        if (f.disc) { const [x, z] = f.pts[0]; put(x - f.W, x + f.W, z - f.W, z + f.W, n * 65536); return; }
        for (let i = 1; i < f.pts.length; i++) {
            const [x, z] = f.pts[i - 1], [u, v] = f.pts[i];
            put(Math.min(x, u) - f.W, Math.max(x, u) + f.W, Math.min(z, v) - f.W, Math.max(z, v) + f.W, n * 65536 + i);
        }
    });
    return cells;
}
// Does (x,y,z) lie on segment i of surface f (or, for i < last, on the joint at its end)?
function onPiece(f, i, x, y, z) {
    if (f.disc) return Math.hypot(x - f.pts[0][0], z - f.pts[0][1]) < f.W - 0.05 && Math.abs(y - f.ys[0]) < 2.5;
    const pts = f.pts, w2 = (f.W - 0.05) ** 2, [a, b] = pts[i - 1], dx = pts[i][0] - a, dz = pts[i][1] - b;
    const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
    if (t >= 0 && t <= 1 && (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < w2 &&
        (!f.ys || Math.abs(y - f.ys[i - 1] - t * (f.ys[i] - f.ys[i - 1])) < 2.5)) return true;
    return i < pts.length - 1 && (x - pts[i][0]) ** 2 + (z - pts[i][1]) ** 2 < w2 && (!f.ys || Math.abs(y - f.ys[i]) < 2.5);
}
// Split a 3D edge polyline (sampled every <= 0.5 m) into the runs clear of other surfaces.
// A run keeps the source vertices it contains; its ends are bisected to 1 cm.
function clearRuns(line, all, cells, skip) {
    const out = [];
    const blocked = p => {
        const list = cells.get(Math.floor(p[0] / 16) * 8192 + Math.floor(p[2] / 16));
        if (list) for (const v of list) {
            const f = all[v >> 16];
            if (!skip(f) && onPiece(f, v & 65535, p[0], p[1], p[2])) return true;
        }
        return false;
    };
    const lerp = (a, b, t) => a.map((v, c) => v + t * (b[c] - v));
    // Boundary between clear point c and blocked point x.
    const edge = (c, x) => {
        for (let k = 0; k < 6 && Math.hypot(x[0] - c[0], x[2] - c[2]) > 0.01; k++) {
            const m = lerp(c, x, 0.5);
            if (blocked(m)) x = m; else c = m;
        }
        return c;
    };
    let run = null, prev = null;
    for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i];
        const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) {
            const p = k === n ? b : k === 0 ? a : lerp(a, b, k / n), hit = blocked(p);
            if (hit && run) { run.push(edge(prev, p)); run = null; }
            else if (!hit && !run) out.push(run = [prev ? edge(p, prev) : p]);
            else if (!hit && k === n) run.push(p);
            prev = p;
        }
    }
    if (run && run.at(-1) !== prev) run.push(prev);
    return out.filter(r => r.length > 1 && Math.hypot(r.at(-1)[0] - r[0][0], r.at(-1)[2] - r[0][2]) >= 0.5);
}

// Returns {pieces: [{a:[x,y,z], b:[x,y,z], deck, side}], groups: [[first, end)], length, perDeck}
export function planRails(decks, roads = []) {
    const job = planSteps(decks, roads);
    for (;;) {
        const r = job.next();
        if (r.done) return r.value;
    }
}

// The plan as a generator that yields after the surface hash and after each deck,
// so installRails can spread it over frames.
export function* planSteps(decks, roads = []) {
    const R = RAIL.platform, pieces = [], perDeck = {}, groups = [];
    // Consecutive pieces of one run share a compound body (<= group shapes, <= span m).
    const add = (deck, side, boxes) => {
        let g = null, len = 0;
        for (const [a, b] of boxes) {
            const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
            if (!g || g[1] - g[0] >= RAIL.group || len + L > RAIL.span + 1e-6) { groups.push(g = [pieces.length, pieces.length]); len = 0; }
            pieces.push({ a, b, deck, side });
            g[1]++;
            len += L;
            perDeck[deck] = (perDeck[deck] || 0) + L;
        }
    };
    const all = railSurfaces(decks, roads), cells = hashSurfaces(all);
    yield;
    for (const d of decks) {
        yield;
        const lines = [];
        if (d.kind === 'platform') {
            const [cx, cz] = d.pts[0], k = Math.ceil(2 * Math.PI * R / 0.5), ring = [];
            for (let i = 0; i <= k; i++) ring.push([cx + R * Math.cos(2 * Math.PI * i / k), d.y[0], cz + R * Math.sin(2 * Math.PI * i / k)]);
            lines.push([0, ring]);
        } else for (const sign of [-1, 1]) lines.push([sign, edge(d, sign)]);
        const skip = f => f.id === d.id || (f.joins && !f.joins.includes(d.id));
        for (const [side, line] of lines) {
            const found = clearRuns(line, all, cells, skip);
            // Ring: a run that reaches the seam continues the first run.
            if (side === 0 && found.length > 1 && found[0][0] === line[0] && found.at(-1).at(-1) === line.at(-1))
                found[0] = found.pop().concat(found[0].slice(1));
            for (const run of found) {
                const boxes = [];
                chords(run, boxes);
                add(d.id, side, boxes);
            }
        }
    }
    const length = Object.values(perDeck).reduce((s, v) => s + v, 0);
    return { pieces, groups, length, perDeck };
}

// Flat box table: [cx,cy,cz, qx,qy,qz,qw, half, ux,uz, hLen] per piece (hLen = horizontal half length).
export function railBoxes(plan) {
    const n = plan.pieces.length, B = new Float64Array(n * 11);
    const mid = (RAIL.top - RAIL.bottom) / 2;
    plan.pieces.forEach(({ a, b }, i) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
        const h = Math.hypot(dx, dz), L = Math.hypot(h, dy);
        // Local x along the rail, local y up: yaw about Y then pitch about local Z.
        const yaw = Math.atan2(-dz, dx), pitch = Math.atan2(dy, h);
        const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2);
        const o = i * 11;
        B[o] = (a[0] + b[0]) / 2; B[o + 1] = (a[1] + b[1]) / 2 + mid; B[o + 2] = (a[2] + b[2]) / 2;
        B[o + 3] = sy * sp; B[o + 4] = sy * cp; B[o + 5] = cy * sp; B[o + 6] = cy * cp;
        B[o + 7] = Math.max(RAIL.quantum, Math.round(L / 2 / RAIL.quantum) * RAIL.quantum);
        B[o + 8] = dx / h; B[o + 9] = dz / h; B[o + 10] = h / 2;
    });
    return B;
}

// Packs a Map of cell key -> index list into one Int32Array: the Map keeps small-integer
// slots only (no typed array per cell). Cell k lists L[S[2s]] .. L[S[2s+1]-1], s = slot.get(k).
function packCells(grid) {
    let total = 0;
    for (const v of grid.values()) total += v.length;
    const slot = new Map(), S = new Int32Array(grid.size * 2), L = new Int32Array(total);
    let n = 0, at = 0;
    for (const [k, v] of grid) {
        slot.set(k, n);
        S[2 * n] = at;
        for (const i of v) L[at++] = i;
        S[2 * n++ + 1] = at;
    }
    return { slot, S, L };
}

export function installRails(C, world, decks, roads = []) {
    const material = new C.Material('railMaterial');
    material.restitution = 0;
    const known = new Set();
    let bodyCount = -1;
    // Shared shapes per quantised half length; created on first use and kept.
    const shapes = new Map(), hy = (RAIL.top + RAIL.bottom) / 2, hz = RAIL.thick / 2;
    const shapeFor = half => {
        const key = Math.round(half / RAIL.quantum);
        let s = shapes.get(key);
        if (!s) shapes.set(key, s = new C.Box(new C.Vec3(key * RAIL.quantum, hy, hz)));
        return s;
    };
    // The plan (about 10-30 ms) is not built at install: it starts when the player or the
    // car comes within about RAIL.near of a deck centreline and runs about 3 ms per update until
    // done (a car at 50 m/s covers ~20 m meanwhile, well inside the 120 m load radius); a
    // prime (teleport) that close builds it at once. Nothing is allocated for it before that.
    let summary = null, job = null, B, groups, n = 0, G, R, cells, bodies, owner, stamp;
    // 128 m cells within RAIL.near of a deck centreline (a Set lookup per update until built).
    const zone = new Set();
    for (const d of decks) {
        const near = RAIL.near + (d.kind === 'platform' ? RAIL.platform : d.half), p = d.pts;
        for (let i = 0; i < p.length; i++) {
            const a = p[i], b = p[Math.min(i + 1, p.length - 1)];
            for (let u = Math.floor((Math.min(a[0], b[0]) - near) / 128); u <= Math.floor((Math.max(a[0], b[0]) + near) / 128); u++)
                for (let v = Math.floor((Math.min(a[1], b[1]) - near) / 128); v <= Math.floor((Math.max(a[1], b[1]) + near) / 128); v++) zone.add(u * 4096 + v);
        }
    }
    const approaching = (x, z) => zone.has(Math.floor(x / 128) * 4096 + Math.floor(z / 128));
    function step(ms) {
        if (summary) return true;
        job = job || planSteps(decks, roads);
        const start = performance.now();
        for (;;) {
            const r = job.next();
            if (r.done) { finish(r.value); job = null; return true; }
            if (performance.now() - start > ms) return false;
        }
    }
    function build() { step(Infinity); }
    function finish(plan) {
        B = Float32Array.from(railBoxes(plan));
        n = plan.groups.length;
        groups = Int32Array.from(plan.groups.flat());
        summary = { length: plan.length, perDeck: plan.perDeck, pieces: plan.pieces.length, bodies: n };
        // Group centres and a coarse grid (32 m) of group indices.
        G = new Float32Array(n * 3);
        R = new Float32Array(n);
        const grid = new Map();
        for (let g = 0; g < n; g++) {
            const p0 = groups[2 * g], p1 = groups[2 * g + 1];
            let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, sx = 0, sy = 0, sz = 0;
            for (let i = p0; i < p1; i++) {
                const o = i * 11, r = B[o + 10] + 1;
                sx += B[o]; sy += B[o + 1]; sz += B[o + 2];
                x0 = Math.min(x0, B[o] - r); x1 = Math.max(x1, B[o] + r);
                z0 = Math.min(z0, B[o + 2] - r); z1 = Math.max(z1, B[o + 2] + r);
            }
            G[g * 3] = sx / (p1 - p0); G[g * 3 + 1] = sy / (p1 - p0); G[g * 3 + 2] = sz / (p1 - p0);
            // Horizontal reach of the body from its centre (for the city broadphase grid).
            for (let i = p0; i < p1; i++) {
                const o = i * 11;
                R[g] = Math.max(R[g], Math.hypot(B[o] - G[g * 3], B[o + 2] - G[g * 3 + 2]) + B[o + 10] + RAIL.thick);
            }
            for (let a = Math.floor(x0 / 32); a <= Math.floor(x1 / 32); a++)
                for (let b = Math.floor(z0 / 32); b <= Math.floor(z1 / 32); b++) {
                    const k = a * 4096 + b;
                    if (!grid.has(k)) grid.set(k, []);
                    grid.get(k).push(g);
                }
        }
        cells = packCells(grid);
        bodies = new Array(n).fill(null);
        owner = new Int32Array(n).fill(-1);
        stamp = new Uint32Array(n);
    }
    // Bodies are created on demand (never more than RAIL.max) and then pooled.
    const pool = [], live = new Int32Array(RAIL.max);
    let created = 0;
    function take() {
        if (pool.length) return pool.pop();
        if (created >= RAIL.max) return null;
        created++;
        const body = new C.Body({ mass: 0, type: C.Body.STATIC, material });
        for (let k = 0; k < RAIL.group; k++) body.addShape(shapeFor(1));
        body.railGroup = -1;
        return body;
    }
    let liveCount = 0, frame = 0, lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN, dropped = 0, peak = 0, shapeCount = 0;
    // Squared horizontal distance from (x,z) to the nearest piece axis of group g.
    function dist2(g, x, z) {
        let best = Infinity;
        for (let i = groups[2 * g]; i < groups[2 * g + 1]; i++) {
            const o = i * 11, px = x - B[o], pz = z - B[o + 2], ux = B[o + 8], uz = B[o + 9];
            const s = px * ux + pz * uz, e = Math.max(0, Math.abs(s) - B[o + 10]), q = px * uz - pz * ux;
            best = Math.min(best, q * q + e * e);
        }
        return best;
    }
    function acquire(g) {
        const body = take();
        if (!body) { dropped++; return; }
        const p0 = groups[2 * g], p1 = groups[2 * g + 1], cx = G[g * 3], cy = G[g * 3 + 1], cz = G[g * 3 + 2];
        body.shapes.length = p1 - p0;
        for (let i = p0; i < p1; i++) {
            const o = i * 11, k = i - p0;
            body.shapes[k] = shapeFor(B[o + 7]);
            body.shapeOffsets[k].set(B[o] - cx, B[o + 1] - cy, B[o + 2] - cz);
            body.shapeOrientations[k].set(B[o + 3], B[o + 4], B[o + 5], B[o + 6]);
        }
        body.updateBoundingRadius();
        body.position.set(cx, cy, cz);
        body.previousPosition.copy(body.position);
        body.interpolatedPosition.copy(body.position);
        body.aabbNeedsUpdate = true;
        body.railGroup = g;
        // Static bodies tagged as city blocks skip the sweep-and-prune list of the game's
        // broadphase: only moving bodies query them, by 120 m cell (index.html CitySweepBroadphase).
        const block = body.cityBlock || (body.cityBlock = { x: 0, z: 0, margin: 0 });
        block.x = Math.floor(cx / 120); block.z = Math.floor(cz / 120); block.margin = R[g];
        owner[g] = liveCount;
        if (!liveCount) listen(true);
        live[liveCount++] = g;
        shapeCount += p1 - p0;
        world.addBody(body);
        bodies[g] = body;
    }
    function release(slot) {
        const g = live[slot], body = bodies[g];
        world.removeBody(body);
        bodies[g] = null;
        body.railGroup = -1;
        shapeCount -= body.shapes.length;
        pool.push(body);
        owner[g] = -1;
        const last = live[--liveCount];
        if (!liveCount) listen(false);
        if (slot < liveCount) { live[slot] = last; owner[last] = slot; }
    }
    function materials() {
        // Low-friction contact with every dynamic material present (cars, player).
        if (world.bodies.length === bodyCount) return;
        bodyCount = world.bodies.length;
        for (let i = 0; i < world.bodies.length; i++) {
            const b = world.bodies[i], m = b.material;
            if (!m || m === material || known.has(m.id) || b.type === C.Body.STATIC) continue;
            known.add(m.id);
            world.addContactMaterial(new C.ContactMaterial(material, m, { friction: RAIL.friction, restitution: 0 }));
        }
    }
    // Swept guard for the focus body (driven car or player). Box-box SAT may pick a vertical
    // normal when a fast chassis corner bites into the 1.15 m rail and lift the car over it.
    // After the solver (preStep) remove the approach speed that would carry the body's
    // footprint into a rail face within this step; after integration (postStep) push out
    // any residual penetration. Only live rails, no allocation.
    let focus = null, guards = 0;
    // Horizontal half-width of body shape k projected on unit (nx,nz).
    function reach(body, nx, nz) {
        const Q = body.quaternion, x = Q.x, y = Q.y, z = Q.z, w = Q.w;
        // World images of local x and z axes.
        const ax = 1 - 2 * (y * y + z * z), az = 2 * (x * z - y * w);
        const bx = 2 * (x * z + y * w), bz = 1 - 2 * (x * x + y * y);
        let r = 0;
        for (let k = 0; k < body.shapes.length; k++) {
            const sh = body.shapes[k];
            if (sh.halfExtents) r = Math.max(r, Math.abs(ax * nx + az * nz) * sh.halfExtents.x + Math.abs(bx * nx + bz * nz) * sh.halfExtents.z);
            else if (sh.radius !== undefined) r = Math.max(r, sh.radius);
            else if (sh.radiusTop !== undefined) r = Math.max(r, sh.radiusTop);
        }
        return r;
    }
    function guard(dt, settle) {
        const body = focus;
        if (!body || body.type !== C.Body.DYNAMIC || !liveCount) return;
        const p = body.position, v = body.velocity;
        if (body.aabbNeedsUpdate) body.updateAABB();
        const lo = body.aabb.lowerBound.y, hi = body.aabb.upperBound.y;
        for (let s = 0; s < liveCount; s++) {
            const g = live[s];
            if ((p.x - G[g * 3]) ** 2 + (p.z - G[g * 3 + 2]) ** 2 > (R[g] + 8) ** 2) continue;
            for (let i = groups[2 * g]; i < groups[2 * g + 1]; i++) {
                const o = i * 11, ux = B[o + 8], uz = B[o + 9], nx = -uz, nz = ux;
                const dx = p.x - B[o], dz = p.z - B[o + 2];
                // Rail top/bottom at the body's station; skip a body above the top or below.
                const t = dx * ux + dz * uz;
                if (Math.abs(t) > B[o + 10] + 3) continue;
                const top = B[o + 1] + hy, bottom = B[o + 1] - hy;
                if (lo >= top - 0.02 || hi <= bottom) continue;
                const d = dx * nx + dz * nz, side = d < 0 ? -1 : 1, r = reach(body, nx, nz);
                // Past the rail end the body's own extent along the rail decides (not its reach to the face).
                if (Math.abs(t) > B[o + 10] + reach(body, ux, uz)) continue;
                const gap = Math.abs(d) - hz - r;
                if (gap > 3) continue;
                const vn = (v.x * nx + v.z * nz) * side; // > 0 moving away
                if (settle) {
                    if (gap >= 0) continue;
                    p.x -= gap * side * nx;
                    p.z -= gap * side * nz;
                    body.aabbNeedsUpdate = true;
                    if (vn < 0) { v.x -= vn * side * nx; v.z -= vn * side * nz; }
                    guards++;
                } else if (vn * dt < -Math.max(0, gap)) {
                    const cut = -Math.max(0, gap) / dt - vn;
                    v.x += cut * side * nx;
                    v.z += cut * side * nz;
                    guards++;
                }
            }
        }
    }
    // The guard listens only while bodies are live (no per-step cost away from decks).
    const pre = () => guard(world.dt, false), post = () => guard(world.dt, true);
    function listen(on) {
        world[on ? 'addEventListener' : 'removeEventListener']('preStep', pre);
        world[on ? 'addEventListener' : 'removeEventListener']('postStep', post);
    }
    const far = (RAIL.load + RAIL.hysteresis) ** 2, near = RAIL.load ** 2;
    function scan(x, z) {
        const r = RAIL.load;
        for (let a = Math.floor((x - r) / 32); a <= Math.floor((x + r) / 32); a++)
            for (let b = Math.floor((z - r) / 32); b <= Math.floor((z + r) / 32); b++) {
                const c = cells.slot.get(a * 4096 + b);
                if (c === undefined) continue;
                for (let k = cells.S[2 * c], end = cells.S[2 * c + 1]; k < end; k++) {
                    const g = cells.L[k];
                    if (stamp[g] === frame || owner[g] >= 0) continue;
                    stamp[g] = frame;
                    if (dist2(g, x, z) < near) acquire(g);
                }
            }
    }
    // Call between world steps with the player and (when driving) the car position.
    function update(x, z, u = x, v = z, force = false) {
        if (!summary) {
            if (force) build();
            else if (!job && !approaching(x, z) && !approaching(u, v)) return false;
            else if (!step(3)) return false;
        }
        materials();
        // Re-plan after 2 m of travel (well inside the 20 m hysteresis).
        if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 && (u - lastU) ** 2 + (v - lastV) ** 2 < 4) return false;
        lastX = x; lastZ = z; lastU = u; lastV = v;
        for (let s = liveCount - 1; s >= 0; s--) {
            const g = live[s];
            if (dist2(g, x, z) > far && dist2(g, u, v) > far) release(s);
        }
        frame++;
        scan(x, z);
        if (u !== x || v !== z) scan(u, v);
        if (liveCount > peak) peak = liveCount;
        return true;
    }
    return { get plan() { build(); return summary; }, get boxes() { build(); return B; }, update, set focus(b) { focus = b; }, get focus() { return focus; }, get guards() { return guards; }, prime: (x, z, u = x, v = z) => summary || approaching(x, z) || approaching(u, v) ? update(x, z, u, v, true) : false, material,
        get live() { return liveCount; }, get liveShapes() { return shapeCount; }, get dropped() { return dropped; },
        get peak() { return peak; }, get shapes() { return shapes.size; },
        liveBodies: () => Array.from(live.subarray(0, liveCount), g => bodies[g]), get created() { return created; } };
}

// deckIndex treats each span segment as a flat-ended strip, which leaves a wedge with no
// deck on the outside of every polyline bend (about 1.7 % of the slab near vertices). A wheel
// that scrapes the rail can drop into it. Fill the joints with vertex discs (same radius
// half + 0.5 and 3 m level window as deckIndex). Returns the same quantised numbers.
export function deckJoints(decks, base) {
    // The wedge table is built on the first query inside a 256 m cell that holds a deck
    // bend: nothing but this small cell set is kept until a car or the player gets there.
    const near = new Set();
    for (const d of decks) {
        if (d.kind === 'platform') continue;
        const r = d.half + 0.5;
        for (let i = 1; i < d.pts.length - 1; i++) {
            const [x, z] = d.pts[i];
            for (let a = Math.floor((x - r) / 256); a <= Math.floor((x + r) / 256); a++)
                for (let b = Math.floor((z - r) / 256); b <= Math.floor((z + r) / 256); b++) near.add(a * 4096 + b);
        }
    }
    let table = null;
    function deckHeightAt(x, z, yRef = NaN) {
        const y = base(x, z, yRef);
        if (y !== null) return y;
        if (!table) {
            if (!near.has(Math.floor(x / 256) * 4096 + Math.floor(z / 256))) return null;
            table = joints(decks);
        }
        return table(x, z, yRef);
    }
    return deckHeightAt;
}

function joints(decks) {
    const grid = new Map(), V = [], Y = [];
    for (const d of decks) {
        if (d.kind === 'platform') continue;
        const r = d.half + 0.5;
        for (let i = 1; i < d.pts.length - 1; i++) {
            const [x, z] = d.pts[i], ref = V.length, [a, b] = d.pts[i - 1], [u, v] = d.pts[i + 1];
            // Wedge only: beyond the end of the previous segment and before the next one.
            V.push(x, z, r * r, d.y[i], x - a, z - b, u - x, v - z);
            // Returned heights are quantised (1/200 m) and boxed once per vertex: no allocation per call.
            Y.push(Math.round(d.y[i] * 200) / 200);
            for (let a = Math.floor((x - r) / 32); a <= Math.floor((x + r) / 32); a++)
                for (let b = Math.floor((z - r) / 32); b <= Math.floor((z + r) / 32); b++) {
                    const k = a * 4096 + b;
                    if (!grid.has(k)) grid.set(k, []);
                    grid.get(k).push(ref);
                }
        }
    }
    const { slot, S, L } = packCells(grid);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < V.length; i += 8) {
        const r = Math.sqrt(V[i + 2]);
        x0 = Math.min(x0, V[i] - r); x1 = Math.max(x1, V[i] + r); z0 = Math.min(z0, V[i + 1] - r); z1 = Math.max(z1, V[i + 1] + r);
    }
    const A = new Float64Array(V);
    return (x, z, yRef) => {
        if (x < x0 || x > x1 || z < z0 || z > z1) return null;
        const c = slot.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32));
        if (c === undefined) return null;
        let best = Infinity, hit = -1;
        for (let k = S[2 * c], end = S[2 * c + 1]; k < end; k++) {
            const i = L[k], px = x - A[i], pz = z - A[i + 1], d = px * px + pz * pz;
            if (d >= best || d > A[i + 2] || Math.abs(yRef - A[i + 3]) > 3) continue;
            if (px * A[i + 4] + pz * A[i + 5] <= 0 || px * A[i + 6] + pz * A[i + 7] >= 0) continue;
            best = d; hit = i;
        }
        return hit < 0 ? null : Y[hit >> 3];
    };
}
