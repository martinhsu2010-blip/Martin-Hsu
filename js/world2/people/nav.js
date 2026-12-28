// T-041 stage 2: where one can walk. Round the player the ground is sampled every half metre in tiles of 16 m, a little each
// frame: kind (1 pavement, 2 crossing), height, room to the next obstacle. Points in the middle of the free space, about 4 m apart, are the way net.
const TILE = 16, N = 32, STEP = TILE / N, FAT = 0.3, UP = 0.3, hyp = Math.hypot;
// Where one waits at a crossing: metres behind the kerb, metres beside its middle; the first that is free.
const ENDS = [1, 0.6, 1.5].flatMap(out => [0, 0.6, -0.6, 1.1, -1.1].map(off => [out, off]));
const key = (i, j) => (i + 512) * 1024 + j + 512, PAD = 6, M = N + 2 * PAD, field = new Uint8Array(M * M);

export function createNav(place) {
    const tiles = new Map(), solids = new Map(), stats = { tiles: 0, cells: 0, maxMs: 0 };
    let job = null, filed = false;
    const at = (map, k) => map.get(k) || (map.set(k, []), map.get(k));
    // ---- everything solid, filed by the tiles it touches: [x, z, half x, half z, cos, sin, y0, y1] or a ring
    function* file(place) {
        let n = 0; const put = (o, x0, z0, x1, z1) => { for (let i = Math.floor((x0 - 1) / TILE); i <= Math.floor((x1 + 1) / TILE); i++) for (let j = Math.floor((z0 - 1) / TILE); j <= Math.floor((z1 + 1) / TILE); j++) at(solids, key(i, j)).push(o); };
        for (const a of place.solids) for (let k = 0; k < a.length; k += 7) { const c = Math.cos(a[k + 6]), s = Math.sin(a[k + 6]), X = Math.abs(c * a[k + 3]) + Math.abs(s * a[k + 5]), Z = Math.abs(s * a[k + 3]) + Math.abs(c * a[k + 5]); put([a[k], a[k + 2], a[k + 3], a[k + 5], c, s, a[k + 1] - a[k + 4], a[k + 1] + a[k + 4]], a[k] - X, a[k + 2] - Z, a[k] + X, a[k + 2] + Z); if (++n % 60 === 0) yield; }
        for (const [q, y0, y1] of place.prisms) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < q.length; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); z0 = Math.min(z0, q[i + 1]); z1 = Math.max(z1, q[i + 1]); } put({ q, y0, y1, x0, x1, z0, z1 }, x0, z0, x1, z1); if (++n % 60 === 0) yield; }
        for (let i = 0; i < place.things.length; i += 3) { const x = place.things[i], z = place.things[i + 1], r = place.things[i + 2]; put([x, z, r, r, 1, 0, -1e9, 1e9, true], x - r, z - r, x + r, z + r); if (++n % 60 === 0) yield; }
        for (const c of place.crossings) { const [ax, az] = c.a, [bx, bz] = c.b; c.l = hyp(bx - ax, bz - az); c.u = [(bx - ax) / c.l, (bz - az) / c.l]; for (let q = 0; q <= c.l; q += 6) at(solids, key(Math.floor((ax + c.u[0] * q) / TILE), Math.floor((az + c.u[1] * q) / TILE))); const r = c.half + 1; for (let i = Math.floor((Math.min(ax, bx) - r) / TILE); i <= Math.floor((Math.max(ax, bx) + r) / TILE); i++) for (let j = Math.floor((Math.min(az, bz) - r) / TILE); j <= Math.floor((Math.max(az, bz) + r) / TILE); j++) at(solids, key(i, j)).push({ c }); if (++n % 60 === 0) yield; }
        filed = true;
    }
    function* build(t) {
        const list = solids.get(t.key) || [], zebra = list.filter(o => o.c).map(o => o.c);
        for (let j = 0; j < N; j++) {
            for (let i = 0; i < N; i++) {
                const x = t.x + (i + 0.5) * STEP, z = t.z + (j + 0.5) * STEP, k = j * N + i; stats.cells++;
                let kind = 0; const y = place.floorAt(x, z);
                if (y !== null) { t.y[k] = y; if (place.walkAt(x, z, y)) kind = 1; else for (const c of zebra) { const u = x - c.a[0], v = z - c.a[1], q = u * c.u[0] + v * c.u[1]; if (q > -0.8 && q < c.l + 0.8 && Math.abs(v * c.u[0] - u * c.u[1]) < c.half) { kind = 2; break; } } } else t.y[k] = -1e9;
                t.kind[k] = kind;
            }
            yield;
        }
        const e = STEP * 0.5; let n = 0;
        for (const o of list) {
            if (o.c) continue; if (++n % 25 === 0) yield;
            if (o.q) { const margin = o.y1 - o.y0 > 2 ? 1.05 : FAT + 0.05; for (let j = Math.max(0, Math.floor((o.z0 - margin - t.z) / STEP)); j < N && t.z + j * STEP < o.z1 + margin; j++) for (let i = Math.max(0, Math.floor((o.x0 - margin - t.x) / STEP)); i < N && t.x + i * STEP < o.x1 + margin; i++) { const x = t.x + i * STEP + e, z = t.z + j * STEP + e, d = ringGap(o.q, x, z); if (d < margin) mark(t, j * N + i, o.y0, o.y1); } continue; }
            const [ox, oz, hx, hz, c, s, y0, y1, low] = o;
            // Keep at least a metre from building faces. Opposite setbacks close
            // service slots under 2 m without sealing paths beside trees or rails.
            const margin = !low && y1 - y0 > 2 && Math.max(hx, hz) > 1 ? 1.05 : FAT + 0.08;
            const X = Math.abs(c * hx) + Math.abs(s * hz) + margin + e, Z = Math.abs(s * hx) + Math.abs(c * hz) + margin + e;
            for (let j = Math.max(0, Math.floor((oz - Z - t.z) / STEP)); j < N && t.z + j * STEP < oz + Z; j++) for (let i = Math.max(0, Math.floor((ox - X - t.x) / STEP)); i < N && t.x + i * STEP < ox + X; i++) {
                const a = t.x + i * STEP + e - ox, b = t.z + j * STEP + e - oz, u = Math.max(0, Math.abs(a * c - b * s) - hx), v = Math.max(0, Math.abs(a * s + b * c) - hz), d = Math.sqrt(u * u + v * v);
                if (low) { if (d < 0.2) t.kind[j * N + i] = 0; } else if (d < margin) mark(t, j * N + i, y0, y1);
            }
        }
        yield;
        for (let k = 0; k < N * N; k++) if (t.kind[k]) { const i = k % N, j = (k - i) / N; if (i + 1 < N && t.kind[k + 1] && Math.abs(t.y[k] - t.y[k + 1]) > UP) t.kind[k] = t.kind[k + 1] = 0; if (j + 1 < N && t.kind[k + N] && Math.abs(t.y[k] - t.y[k + N]) > UP) t.kind[k] = t.kind[k + N] = 0; }
        t.state = 1;
    }
    function mark(t, k, y0, y1) { const y = t.y[k]; if (y1 > y + 0.18 && y0 < y + 1.8) t.kind[k] = 0; }
    // Room to the next obstacle in half metres, 0..5, and the points of the way net. Needs the eight neighbours.
    function* link(t) {
        const O = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) O.push(tiles.get(key(t.i + a, t.j + b)));
        for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = i - PAD, b = j - PAD, q = O[(a < 0 ? 0 : a < N ? 1 : 2) + 3 * (b < 0 ? 0 : b < N ? 1 : 2)], k = ((b + N) % N) * N + (a + N) % N; field[j * M + i] = q && q.kind[k] === 1 ? 20 : 0; }
        // chamfer 2-3 in half cells
        for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) { const k = j * M + i; if (field[k]) field[k] = Math.min(field[k], field[k - 1] + 2, field[k - M] + 2, field[k - M - 1] + 3, field[k - M + 1] + 3); }
        for (let j = M - 2; j > 0; j--) for (let i = M - 2; i > 0; i--) { const k = j * M + i; if (field[k]) field[k] = Math.min(field[k], field[k + 1] + 2, field[k + M] + 2, field[k + M - 1] + 3, field[k + M + 1] + 3); }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) t.room[j * N + i] = field[(j + PAD) * M + i + PAD];
        // Level ground needs no question to the city later.
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = t.x + (i + 0.5) * STEP, z = t.z + (j + 0.5) * STEP, y = t.y[k]; t.flat[k] = t.room[k] >= 4 && Math.abs(yAt(x + STEP, z) - y) + Math.abs(yAt(x - STEP, z) - y) + Math.abs(yAt(x, z + STEP) - y) + Math.abs(yAt(x, z - STEP) - y) < 0.004 ? 1 : 0; }
        t.nodes = [];
        for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { let best = -1, v = 1; for (let j = b * 8; j < b * 8 + 8; j++) for (let i = a * 8; i < a * 8 + 8; i++) { const r = t.room[j * N + i], w = r - 0.05 * (Math.abs(i - a * 8 - 3.5) + Math.abs(j - b * 8 - 3.5)); if (r >= 2 && w > v) { v = w; best = j * N + i; } } if (best >= 0) t.nodes.push(node(t.x + (best % N + 0.5) * STEP, t.z + (Math.floor(best / N) + 0.5) * STEP, t.y[best], t.room[best])); }
        for (const o of solids.get(t.key) || []) if (o.c) for (const [e, d] of [[o.c.a, -1], [o.c.b, 1]]) if (Math.floor(e[0] / TILE) === t.i && Math.floor(e[1] / TILE) === t.j) for (const [out, off] of ENDS) { const [u, w] = o.c.u, side = off * Math.min(1, o.c.half / 1.4), x = e[0] + u * d * out - w * side, z = e[1] + w * d * out + u * side; if (kindAt(x, z) !== 1) continue; let free = true; for (let s = out; s > -2 && free; s -= 0.35) free = kindAt(x + u * d * (s - out), z + w * d * (s - out)) !== 0; if (!free) continue; const h = place.floorAt(x, z); if (h === null || Math.abs(h - yAt(x, z)) > UP) continue; const q = node(x, z, h, roomAt(x, z)); q.zebra = o.c; q.end = d; o.c[d < 0 ? 'from' : 'to'] = q; t.nodes.push(q); break; }
        t.state = 2; yield;
    }
    const node = (x, z, y, room) => ({ x, z, y, room, next: null, zebra: null, end: 0 });
    // ---- looking things up
    const get = (x, z) => tiles.get(key(Math.floor(x / TILE), Math.floor(z / TILE)));
    const cell = (t, x, z) => Math.min(N - 1, Math.floor((z - t.z) / STEP)) * N + Math.min(N - 1, Math.floor((x - t.x) / STEP));
    function kindAt(x, z) { const t = get(x, z); return t && t.state ? t.kind[cell(t, x, z)] : 0; }
    function yAt(x, z) { const t = get(x, z); return t && t.state ? t.y[cell(t, x, z)] : -1e9; }
    function roomAt(x, z) { const t = get(x, z); return t && t.state === 2 ? t.room[cell(t, x, z)] : 0; }
    // Exactly here, not only in the middle of the cell?
    function touches(x, z, lift = 0) {
        const y = yAt(x, z) + lift; for (const o of solids.get(key(Math.floor(x / TILE), Math.floor(z / TILE))) || []) {
            if (o.c || o[8]) continue; if (o.q) { if (o.y1 > y + 0.18 && o.y0 < y + 1.8 && x > o.x0 - 0.22 && x < o.x1 + 0.22 && z > o.z0 - 0.22 && z < o.z1 + 0.22 && ringGap(o.q, x, z) < 0.22) return true; continue; }
            if (o[7] < y + 0.18 || o[6] > y + 1.8) continue; const a = x - o[0], b = z - o[1], u = Math.max(0, Math.abs(a * o[4] - b * o[5]) - o[2]), v = Math.max(0, Math.abs(a * o[5] + b * o[4]) - o[3]); if (u * u + v * v < 0.0484) return true;
        }
        return false;
    }
    // T-055: anything solid within r metres of a point, furniture too, between a hand above y and the head of somebody there; on roads as well.
    function solidAt(x, z, y, r) {
        const list = solids.get(key(Math.floor(x / TILE), Math.floor(z / TILE))); if (!list) return false;
        for (let i = 0; i < list.length; i++) {
            const o = list[i]; if (o.c) continue; if (o.q) { if (o.y1 > y + 0.18 && o.y0 < y + 1.8 && x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r && ringGap(o.q, x, z) < r) return true; continue; }
            if (o[7] < y + 0.18 || o[6] > y + 1.8) continue; const a = x - o[0], b = z - o[1], m = o[8] ? r * 0.5 : r;
            if (o[8]) { if (a * a + b * b < (o[2] + m) ** 2) return true; continue; } const u = Math.max(0, Math.abs(a * o[4] - b * o[5]) - o[2]), v = Math.max(0, Math.abs(a * o[5] + b * o[4]) - o[3]); if (u * u + v * v < m * m) return true;
        }
        return false;
    }
    function fine(x, z, c) { if (roomAt(x, z) >= 4) return true; if (touches(x, z)) return false; if (place.walkAt(x, z)) return true; if (!c) return false; const u = x - c.a[0], v = z - c.a[1], q = u * c.u[0] + v * c.u[1]; return q > -1 && q < c.l + 1 && Math.abs(v * c.u[0] - u * c.u[1]) < c.half + 0.15; }
    const flatAt = (x, z) => { const t = get(x, z); return !!t && t.state === 2 && t.flat[cell(t, x, z)] === 1; };
    // Free way for one person in a straight line; crossings only where `zebra` allows.
    function clear(ax, az, bx, bz, zebra = false) {
        const l = hyp(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.35)); let y = yAt(ax, az);
        for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, k = kindAt(x, z); if (k !== 1 && !(zebra && k === 2)) return false; const h = yAt(x, z); if (Math.abs(h - y) > UP) return false; y = h; }
        return true;
    }
    function links(p) {
        if (p.next) return p.next; const out = []; let whole = true;
        for (let a = -7.5; a <= 7.5; a += 7.5) for (let b = -7.5; b <= 7.5; b += 7.5) { const t = get(p.x + a, p.z + b); if (!t || t.state < 2) { whole = false; continue; } for (const q of t.nodes) { if (q === p || out.includes(q)) continue; const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < 56 && d > 0.5 && clear(p.x, p.z, q.x, q.z)) out.push(q); } }
        if (whole) p.next = out; return out;
    }
    // A component is long enough once its distinct edges total 30 m. Only
    // positive results survive the arrival of new tiles on the rim.
    const queue = [];
    let search = 0;
    function connected(start) {
        if (start.connected) return true;
        queue.length = 0; queue.push(start); start.visit = ++search;
        let length = 0;
        for (let i = 0; i < queue.length; i++) {
            const p = queue[i];
            for (const q of links(p)) {
                if (q.visit !== search) { q.visit = search; queue.push(q); }
                if (q.done !== search) length += hyp(p.x - q.x, p.z - q.z);
                if (q.connected || length >= 30) {
                    for (const n of queue) n.connected = true;
                    return true;
                }
            }
            p.done = search;
        }
        return false;
    }
    function accessible(x, z, seat = false, walker = null) {
        const anchor = walker?.anchor;
        if (anchor && (x-anchor.x)**2 + (z-anchor.z)**2 < 16 && clear(x, z, anchor.x, anchor.z)) return true;
        for (let a = -8; a <= 8; a += 8) for (let b = -8; b <= 8; b += 8) {
            const t = get(x + a, z + b);
            if (t?.state !== 2) continue;
            for (const n of t.nodes) if ((x-n.x)**2 + (z-n.z)**2 < 64 && (seat || clear(x, z, n.x, n.z)) && connected(n)) { if (walker) walker.anchor = n; return true; }
        }
        return false;
    }
    function extend(other, line, west) {
        // Finish any partially sampled tile before indexing the adjoining plan.
        const pending = job || (!filed && file(place));
        job = (function* () {
            if (pending) yield* pending;
            yield* file(other);
            for (const [k, t] of tiles) {
                if (west ? t.x + TILE <= line + TILE : t.x + TILE > line) tiles.delete(k);
                else if (Math.abs(t.x - line) < 32) for (const n of t.nodes) n.next = null;
            }
        })();
    }
    // Whether something wide and tall (no post, rail, furniture) stands between the eye and a point.
    let stamp = 0;
    function hidden(ex, ey, ez, x, y, z) {
        const dx = x - ex, dy = y - ey, dz = z - ez, n = Math.ceil(hyp(dx, dz) / 6), id = ++stamp; let k0 = NaN;
        for (let k = 0; k <= n; k++) {
            const q = key(Math.floor((ex + dx * k / n) / TILE), Math.floor((ez + dz * k / n) / TILE)); if (q === k0) continue; k0 = q;
            for (const o of solids.get(q) || []) {
                if (o.c || o.stamp === id) continue; o.stamp = id;
                if (o.q) { const r = o.q; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const sx = r[i] - r[j], sz = r[i + 1] - r[j + 1], w = dx * sz - dz * sx; if (Math.abs(w) < 1e-9) continue; const ax = r[j] - ex, az = r[j + 1] - ez, t = (ax * sz - az * sx) / w, u = (ax * dz - az * dx) / w; if (t > 0 && t < 1 && u >= 0 && u <= 1 && ey + dy * t > o.y0 && ey + dy * t < o.y1) return true; } continue; }
                if (o[8] || Math.max(o[2], o[3]) < 0.7 || o[7] - o[6] < 1.6) continue;
                const ox = ex - o[0], oz = ez - o[1]; let t0 = 0, t1 = 1;
                for (let a = 0; a < 3 && t0 <= t1; a++) { const p = a === 0 ? ox * o[4] - oz * o[5] : a === 1 ? ox * o[5] + oz * o[4] : ey - (o[6] + o[7]) / 2, v = a === 0 ? dx * o[4] - dz * o[5] : a === 1 ? dx * o[5] + dz * o[4] : dy, h = a === 0 ? o[2] : a === 1 ? o[3] : (o[7] - o[6]) / 2; if (Math.abs(v) < 1e-9) { if (Math.abs(p) > h) t1 = -1; continue; } const c = (-h - p) / v, d = (h - p) / v; t0 = Math.max(t0, Math.min(c, d)); t1 = Math.min(t1, Math.max(c, d)); }
                if (t0 <= t1) return true;
            }
        }
        return false;
    }
    // ---- work: the nearest missing tile first
    let ring = []; { for (let a = -15; a <= 15; a++) for (let b = -15; b <= 15; b++) if (hyp(a, b) < 15.1) ring.push([a, b, hyp(a, b)]); ring.sort((a, b) => a[2] - b[2]); }      // 240 m: as far as people are seen
    function next(x, z, reach) {
        if (!filed) return file(place);
        const ci = Math.floor(x / TILE), cj = Math.floor(z / TILE), last = reach / TILE; let raw = null;
        for (const [a, b, d] of ring) {
            if (d > last) break; const i = ci + a, j = cj + b, k = key(i, j); let t = tiles.get(k);
            if (!t) { t = { key: k, i, j, x: i * TILE, z: j * TILE, state: 0, kind: new Uint8Array(N * N), room: new Uint8Array(N * N), flat: new Uint8Array(N * N), y: new Float32Array(N * N), nodes: [] }; tiles.set(k, t); stats.tiles++; return build(t); }
            if (t.state === 1) { let all = true; for (let q = -1; q < 2 && all; q++) for (let r = -1; r < 2 && all; r++) { const o = tiles.get(key(i + q, j + r)); if (!o) { all = false; const n = { key: key(i + q, j + r), i: i + q, j: j + r, x: (i + q) * TILE, z: (j + r) * TILE, state: 0, kind: new Uint8Array(N * N), room: new Uint8Array(N * N), flat: new Uint8Array(N * N), y: new Float32Array(N * N), nodes: [] }; tiles.set(n.key, n); stats.tiles++; raw = n; } } if (raw) return build(raw); return link(t); }
        }
        return null;
    }
    function work(ms, x, z, reach = 84) {
        const t0 = performance.now();
        let idle = false; do { if (!job) job = next(x, z, reach); if (!job) { idle = true; break; } if (job.next().done) job = null; } while (performance.now() - t0 < ms);
        const e = performance.now() - t0; if (e > stats.maxMs) stats.maxMs = e;
        return idle;
    }
    let trimmed = 0;
    function trim(x, z, far = 310) { if (tiles.size < 950 || ++trimmed % 60) return; for (const [k, t] of tiles) if (hyp(t.x + 8 - x, t.z + 8 - z) > far && t.state) { tiles.delete(k); for (const q of t.nodes) if (q.zebra) q.zebra[q.end < 0 ? 'from' : 'to'] = null; } for (const t of tiles.values()) for (const q of t.nodes) q.next = null; }
    return { work, trim, extend, connected, accessible, touches, solidAt, fine, flatAt, kindAt, yAt, roomAt, clear, links, hidden, tiles, stats, get ready() { return !job && filed; } };
}
function ringGap(q, x, z) { let inside = false, d = 1e9; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) { const ax = q[j], az = q[j + 1], dx = q[i] - ax, dz = q[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, hyp(x - ax - dx * t, z - az - dz * t)); if ((q[i + 1] > z) !== (q[j + 1] > z) && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) inside = !inside; } return inside ? 0 : d; }
