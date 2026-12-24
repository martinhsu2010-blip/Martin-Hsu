// T-037: the houses of the cliff town at three distances from one layout: 0 far (painted windows, about 25 triangles),
// 1 middle (real roofs, openings as pictures), 2 near (openings cut into the wall with reveals, frames, sills,
// shutters, surrounds, railings, awnings, tiles). A house is one or two upright prisms on its lot.
import { tile, mapped, dyed, pane, wall, part, light, lin, room, L } from './geo.js';
import { STYLES, hueOf } from './material.js';
import { WALLS, SHUTTERS, DOORS, TRADES } from './types.js';
import { T as TRADE } from '../shops.js';
import { net, surfaceAt } from './land.js';

const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, CREAM = 0xf0e4ca;
const roll = (h, k) => { const s = Math.sin(h.seed * 12.9898 + h.id * 4.137 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const BLUE = 0x1f5fae, GOLD = 0xd9a441, WHITE = 0xfaf7ef;
const PART = { tall: [0, 0], small: [1, 0], deep: [1, 0], french: [0, 1], round: [1, 0], gothic: [1, 1], brick: [0, 0], slit: [1, 1] };
const SIZE = { tall: [0.98, 1.62], small: [0.82, 1.12], deep: [0.80, 1.05], french: [1.10, 2.20], round: [0.86, 1.25], gothic: [1.04, 1.76], brick: [0.92, 1.50], slit: [0.48, 1.05] };
const SILL = { tall: 0.85, small: 1.05, deep: 1.0, french: 0.12, round: 0.95, gothic: 0.75, brick: 0.85, slit: 1.1 };

// Walls of a ring of corners, each with its left and right end as seen from outside.
// A brick is a little lighter than the plaster of its house: the joints darken it.
const paler = c => [16, 8, 0].reduce((v, s) => v | Math.round((c >> s & 255) + (255 - (c >> s & 255)) * 0.22) << s, 0);
export function sides(ring) {
    return ring.map((a, i) => { const b = ring[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-r[1], r[0]]; return { a, b, len, r, n, i, P: (s, y, o = 0) => [a[0] + r[0] * s + n[0] * o, y, a[1] + r[1] * s + n[1] * o] }; });
}
const lerp2 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
// The prisms of a house: ring (front left, front right, back right, back left), storeys k0..k1, foot and top.
export function prisms(h) {
    const R = h.turn < 0 ? [h.q[0], h.q[1], h.q[2], h.q[3]] : [h.q[1], h.q[0], h.q[3], h.q[2]], Y = k => k <= 0 ? h.base + k * h.fh : h.base + h.g0 + (k - 1) * h.fh, party = h.turn < 0 ? [0, h.right, 0, h.left] : [0, h.left, 0, h.right];
    const one = (ring, k0, k1, y0, y1, roof, extra) => ({ ring, k0, k1, y0, y1, roof, party, ...extra });
    if (h.t.roof === 'step' && h.floors > 1) { const c = 0.42, m = [lerp2(R[0], R[3], c), lerp2(R[1], R[2], c)], y = Y(h.floors - 1); return { Y, list: [one(R, 0, h.floors - 1, h.foot, y, 'flat', { low: 0.55 }), one([m[0], m[1], R[2], R[3]], h.floors - 1, h.floors, y, h.top, h.seed % 3 ? 'flat' : 'vault', { low: 0.35, set: 1 })] }; }
    if (h.t.jetty && h.floors > 1) { const o = 0.55, f = i => [R[i][0] + h.nx * o, R[i][1] + h.nz * o], y = Y(1); return { Y, list: [one(R, 0, 1, h.foot, y, 'none'), one([f(0), f(1), R[2], R[3]], 1, h.floors, y, h.top, 'front', { over: o })] }; }
    const roof = h.t.roof === 'step' ? 'flat' : h.t.roof;
    return { Y, list: [one(R, 0, h.floors, h.foot, h.top, roof, { low: h.zone === 'w' ? 0.45 : 0.9 })] };
}
const BAY = { h: 2.12, w: 2.7, o: 2.2 };
// Openings of one wall of a prism: { s, y, w, h, kind, ... }, s = middle, y = foot.
export function openings(h, p, W, Y, houseAt) {
    const out = [], style = h.t.win, front = W.i === 0, z = h.zone, party = p.party[W.i], slim = h.t.roof === 'tower';
    const mid = W.P(W.len / 2, 0, 1.3), o = !front && houseAt ? houseAt(mid[0], mid[2]) : null, blind = Math.max(party ? party + 0.4 : 0, o && o !== h ? o.top + 0.4 : 0);
    const n = Math.max(1, Math.min(6, Math.round(W.len / (slim ? 2.6 : BAY[z])))), bay = W.len / n, [w0, h0] = SIZE[style], w = Math.min(w0, bay * 0.47);
    W.bays = n;
    const land = s => { const q = W.P(s, 0, 0.7); return surfaceAt(q[0], q[2]) ?? -9; };
    const from = p.k0 === 0 ? -Math.ceil(Math.max(0, h.base - h.foot) / h.fh) : p.k0;
    for (let k = from; k < p.k1; k++) {
        if (front && k === 0) { street(); clearOf(); continue; }
        const y0 = Y(k), top = k === p.k1 - 1 && h.t.roof === 'loggia' && front;
        for (let b = 0; b < n; b++) {
            const s = (b + 0.5) * bay, r = roll(h, W.i * 31 + k * 7 + b), r2 = roll(h, W.i * 17 + k * 13 + b * 3);
            if (top) { out.push({ s, y: y0 + 0.95, w: bay - 0.42, h: 1.75, kind: 'loggia', head: 1, k }); continue; }
            if (z === 'w' && r < (front ? 0.12 : 0.34) || !front && r < 0.10 || slim && r < 0.25) continue;
            const y = y0 + SILL[style] * (k ? 1 : 1.05); if (y < blind || y + h0 > (k < p.k1 - 1 ? Y(k + 1) : p.y1) - 0.18 || y < land(s) + 0.45) continue;
            const french = style === 'french', bal = k > 0 && front && !p.over && r2 < h.t.bal, hh = bal && !french ? 2.1 : h0, yy = bal ? y0 + 0.12 : y, shut = z === 'w' && style !== 'french' ? r2 < 0.75 ? 1 : 0 : style === 'gothic' || style === 'slit' ? 0 : r < 0.24 ? 2 : r < 0.36 ? 3 : 1;
            out.push({ s, y: yy, w: bal ? Math.min(1.05, bay * 0.5) : w, h: hh, kind: 'win', cell: bal ? [0, 1] : PART[style], head: style === 'gothic' || style === 'round' || style === 'slit' ? 1 : 0, shut, bal, box: !bal && front && k > 0 && z !== 'w' && r2 > 0.76, seed: Math.floor(r * 255), k });
        }
    }
    return out;
    // Highest paving along w metres of the front, at s.
    function paving(s, w) { let y = -99; for (let i = -2; i <= 2; i++) { const q = W.P(Math.max(0, Math.min(W.len, s + i * w / 4)), 0, 0.5); y = Math.max(y, net.heightAt(q[0], q[2], null, 0.5) ?? -99); } return y; }
    // What the stairs beside the house would still cover starts above them; no window where less than a metre is left.
    function clearOf() {
        for (let i = out.length - 1; i >= 0; i--) {
            const o = out[i], y = paving(o.s, o.w), door = o.kind === 'door' || o.door; if (y - o.y < (o.kind === 'win' || o.kind === 'shop' ? -0.1 : 0.15)) continue;
            const top = o.y + o.h, foot = door ? y + 0.02 : y + 0.35; o.y = foot;
            if (door) o.h = Math.min(o.h, Math.max(2.0, h.base + h.g0 - 0.2 - foot)); else { o.h = top - foot; if (o.h < 1) out.splice(i, 1); }
        }
        const sign = out.find(o => o.kind === 'shop'); if (sign) sign.first = true;
        for (const o of out) if (o.kind === 'door' || o.door) { let lo = 99; for (const u of [-0.5, 0.5]) { const q = W.P(o.s + u * o.w, 0, 0.5); lo = Math.min(lo, net.heightAt(q[0], q[2], null, 0.5) ?? 99); } if (o.y - lo > 0.35) o.stoop = lo - 0.1; }
    }
    // Ground floor on the street side.
    function street() {
        const g = h.t.ground, y = h.base, H = h.g0, door = (s, w, hh, cell, head = 0) => out.push({ s, y, w, h: hh, kind: 'door', cell, head, k: 0 }), win = s => { const ww = Math.min(w, bay * 0.45), hh = Math.min(h0, 1.4); out.push({ s, y: y + (z === 'w' ? 1.0 : 1.15), w: ww, h: hh, kind: 'win', cell: PART[style === 'french' ? 'small' : style], head: style === 'round' || style === 'gothic' ? 1 : 0, shut: z === 'w' ? 1 : 0, seed: h.seed * 3 & 255, k: 0 }); };
        // The door is at the end where the street is nearer to the floor, or the stairs would run over it.
        const off = (s, w) => Math.max(0.3, Math.abs(paving(s, w) - y)), e0 = off(0.75, 1), e1 = off(W.len - 0.75, 1), flip = Math.abs(e0 - e1) > 0.05 ? +(e0 < e1) : h.seed % 2;
        if (g === 'shop') { const d = 1.0, at = flip ? 0.75 : W.len - 0.75, a = flip ? 1.55 : 0.4, b = flip ? W.len - 0.4 : W.len - 1.55, m = b - a > 3.6 ? 2 : 1; door(at, d, 2.35, [0, 1]); for (let i = 0; i < m; i++) { const s0 = mix(a, b, i / m) + 0.06, s1 = mix(a, b, (i + 1) / m) - 0.06; out.push({ s: (s0 + s1) / 2, y: y + 0.55, w: s1 - s0, h: 2.0, kind: 'shop', awn: h.seed % 5 < 3, first: !i, k: 0 }); } }
        else if (g === 'arcade') { const m = Math.max(2, Math.round(W.len / 2.9)), b = W.len / m; for (let i = 0; i < m; i++) out.push({ s: (i + 0.5) * b, y, w: b - 0.62, h: Math.min(3.0, H - 0.55), kind: 'arch', head: 1, door: i === (flip ? 0 : m - 1), k: 0 }); }
        else if (g === 'gate') { const s = W.len * (flip ? 0.36 : 0.64); door(s, 2.5, 3.0, [1, 1], 1); if (W.len > 6.2) win(flip ? W.len - 1.15 : 1.15); }
        else { let i = Math.floor(h.seed / 3) % n; for (let b = 0; b < n; b++) if (off((b + 0.5) * bay, 1.2) < off((i + 0.5) * bay, 1.2) - 0.05) i = b; for (let b = 0; b < n; b++) if (b === i) door((b + 0.5) * bay, z === 'w' ? 1.05 : 1.2, z === 'w' ? 2.2 : 2.55, z === 'w' ? [flip, 0] : [g === 'arch' ? 0 : flip, 0], g === 'door' && z !== 'w' && !flip ? 0 : 1); else win((b + 0.5) * bay); }
    }
}

// `bare`: the far level of slow phones, walls and roof alone.
export function buildHouse(g, h, lv, town, bare = false) {
    const z = h.zone, t = h.t, { Y, list } = prisms(h), first = g.count, hueI = hueOf(z, h.seed), hue = SHUTTERS[z][h.seed % SHUTTERS[z].length], doorHue = DOORS[z][h.seed % DOORS[z].length], base = WALLS[z][h.wall], brick = z === 'o' && h.seed % 4 !== 0, tone = lin(base);
    const M = brick ? tile(L.BRICK, paler(base), 18) : tile(L.STUCCO, base, z === 'w' ? 52 : 40), trim = tile(L.PLASTER, z === 'w' ? WHITE : z === 'o' ? 0xe0c9a2 : CREAM, 24), foot = z === 'w' ? M : z === 'o' ? tile(L.BRICK, base, 18, 0.72) : ['palazzo', 'quayLoggia'].includes(t.id) || h.seed % 3 === 0 ? tile(L.STONE, 0xe8dabc, 36) : tile(L.STUCCO, base, 40, 0.86), low = tile(L.RUBBLE, z === 'w' ? 0xf4eee2 : 0xe2d2b4, 32), dark = tile(L.PLASTER, 0x2a2c2c, 20);
    for (const p of list) {
        const S = sides(p.ring), last = p === list.at(-1);
        for (const W of S) {
            const party = p.party[W.i], front = W.i === 0, y0 = p.y0; W.top = p.y1; W.y0 = y0;
            const O = openings(h, p, W, Y, town && town.houseAt); W.O = O;
            if (p.y1 - y0 < 0.05) continue;
            if (lv === 0) {
                const st = STYLES.indexOf(party && p.y1 - party < 2 || !O.length ? 'none' : t.win), split = front && p.k0 === 0 && !bare ? Y(1) : y0, v = y => 1 + (y - Y(1)) / h.fh, q = (a, b, m, va, vb) => { if (b - a > 0.02) g.panel(W.P(0, a), W.P(W.len, a), W.P(W.len, b), W.P(0, b), m, [[0, va], [W.bays, va], [W.bays, vb], [0, vb]]); };
                if (split > y0) { q(y0, h.base, { ...low, l: L.PLASTER }, 0, 1); q(h.base, Math.min(split, p.y1), wall(st + 16, z === 'h' && h.seed % 3 === 0 ? 0xd9ccb0 : tone.map(v => v * 0.86), h.seed, hueI), 0, 0.999); }
                q(split > y0 ? Math.min(split, p.y1) : y0, p.y1, wall(st, base, h.seed + W.i * 40, hueI), v(split > y0 ? split : y0), v(p.y1));
                continue;
            }
            // Bands of the wall: below the door sill, ground floor, upper floors.
            const cuts = [y0]; for (let k = p.k0 === 0 ? Math.floor((y0 - h.base) / h.fh) : p.k0; k <= p.k1; k++) { const y = Y(k); if (y > cuts.at(-1) + 0.05 && y < p.y1 - 0.05) cuts.push(y); } cuts.push(p.y1);
            for (let i = 1; i < cuts.length; i++) {
                const a = cuts[i - 1], b = cuts[i], m = b <= h.base + 0.05 ? low : p.k0 === 0 && b <= Y(1) + 0.05 ? foot : M, inBand = O.filter(o => o.y >= a - 0.01 && o.y < b - 0.05);
                if (lv === 1 || !inBand.length) { if (lv === 1 && i < cuts.length - 1 && (cuts[i + 1] <= h.base + 0.05) === (b <= h.base + 0.05) && !(p.k0 === 0 && b <= Y(1) + 0.05) && !(a < h.base && b >= h.base)) { cuts.splice(i, 1); i--; continue; } g.panel(W.P(0, a), W.P(W.len, a), W.P(W.len, b), W.P(0, b), m); }
                else pierced(W, a, b, m, inBand);
            }
            for (const o of O) if (lv === 1) flatOpening(W, o); else opening(W, o);
            if (lv === 2 || lv === 1 && front) {
                // String courses, plinth and corner strips.
                if (t.band && front && p.k0 === 0) for (let k = 1; k <= (t.band > 1 || lv === 2 ? p.k1 - 1 : 1); k++) strip(W, 0, W.len, Y(k) - 0.10, Y(k) + 0.06, 0.06, trim, k === 1 || lv === 2);
                if (lv === 2 && front && z !== 'w' && p.k0 === 0 && p.y1 - h.base > 5) for (const s of [0.09, W.len - 0.09]) strip(W, s - 0.09, s + 0.09, Y(1), p.y1 - 0.1, 0.03, trim, false);
            }
        }
        if (last || p.roof !== 'none') roof(p, S);
        if (p.over) under(p, S[0]);
    }
    // Shade: walls are a little darker near the ground and just under the eaves.
    for (let k = first; k < g.count; k++) { const i = k * 4; if (g.mat[i + 1] !== 0 || Math.abs(g.nor[i + 1]) > 60) continue; const yy = g.pos[k * 3 + 1], f = 0.84 + 0.16 * Math.min(1, Math.max(0, (yy - h.base + 0.4) / 2.4)); if (f < 0.999) for (let c = 0; c < 3; c++) g.col[i + c] *= f; }
    if (lv === 0) for (let k = first; k < g.count; k++) g.col[k * 4 + 3] = h.cell;

    // ---- walls with holes
    function pierced(W, a, b, m, O) {
        O = [...O].sort((p, q) => p.s - q.s); let x = 0; const q = (s0, s1, y0, y1) => { if (s1 - s0 > 0.004 && y1 - y0 > 0.004) g.panel(W.P(s0, y0), W.P(s1, y0), W.P(s1, y1), W.P(s0, y1), m); };
        for (const o of O) {
            const l = o.s - o.w / 2, r = o.s + o.w / 2, top = Math.min(b, o.y + o.h); q(x, l, a, b); q(l, r, a, o.y); q(l, r, top, b);
            if (o.head) { const A = archOf(o), n = A.length - 1; for (let i = 0; i < n; i++) { const [s0, y0] = A[i], [s1, y1] = A[i + 1]; g.panel(W.P(s0, y0), W.P(s1, y1), W.P(s1, top), W.P(s0, top), m); } }
            x = r;
        }
        q(x, W.len, a, b);
    }
    function archOf(o) { const n = 6, rise = Math.min(o.w / 2, o.h * 0.4), y = o.y + o.h - rise; return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [o.s + Math.cos(a) * o.w / 2, y + Math.sin(a) * rise]; }); }
    function strip(W, s0, s1, y0, y1, o, m, under) {
        g.panel(W.P(s0, y0, o), W.P(s1, y0, o), W.P(s1, y1, o), W.P(s0, y1, o), m); g.panel(W.P(s0, y1, o), W.P(s1, y1, o), W.P(s1, y1, 0), W.P(s0, y1, 0), m);
        if (under) g.panel(W.P(s0, y0, 0), W.P(s1, y0, 0), W.P(s1, y0, o), W.P(s0, y0, o), m); g.panel(W.P(s1, y0, o), W.P(s1, y0, 0), W.P(s1, y1, 0), W.P(s1, y1, o), m); g.panel(W.P(s0, y0, 0), W.P(s0, y0, o), W.P(s0, y1, o), W.P(s0, y1, 0), m);
    }
    function face(W, s0, s1, y0, y1, o, m, uv) { g.panel(W.P(s0, y0, o), W.P(s1, y0, o), W.P(s1, y1, o), W.P(s0, y1, o), m, uv); }

    // ---- an opening, near: reveal, picture at its back, frame and what hangs round it
    function opening(W, o) {
        const l = o.s - o.w / 2, r = o.s + o.w / 2, y = o.y, top = y + o.h, deep = o.kind === 'arch' ? 1.15 : o.kind === 'loggia' ? 1.3 : o.kind === 'shop' ? 0.22 : z === 'w' ? 0.26 : 0.17, m = o.kind === 'arch' || o.k === 0 && z !== 'w' ? foot : M, jamb = { ...m, c: m.c.map(v => v * 0.82) }, A = o.head ? archOf(o) : [[l, top], [r, top]], spring = A[0][1];
        g.panel(W.P(l, y, 0), W.P(l, y, -deep), W.P(l, spring, -deep), W.P(l, spring, 0), jamb); g.panel(W.P(r, y, -deep), W.P(r, y, 0), W.P(r, spring, 0), W.P(r, spring, -deep), jamb);
        for (let i = 0; i < A.length - 1; i++) g.panel(W.P(A[i][0], A[i][1], -deep), W.P(A[i + 1][0], A[i + 1][1], -deep), W.P(A[i + 1][0], A[i + 1][1], 0), W.P(A[i][0], A[i][1], 0), { ...jamb, c: jamb.c.map(v => v * 0.8) });
        g.panel(W.P(l, y, 0), W.P(r, y, 0), W.P(r, y, -deep), W.P(l, y, -deep), o.kind === 'win' || o.kind === 'shop' ? trim : jamb);
        const back = -deep + 0.005;
        if (o.kind === 'win') {
            face(W, l, r, y, top, back, pane(o.seed), part(...o.cell)); 
            if (o.shut !== 2) { const b = 0.035; for (const [a, c] of [[l, l + b], [r - b, r], [o.s - b / 2, o.s + b / 2]]) face(W, a, c, y, spring, back + 0.03, trim); }
            const S = 0.05, sh = dyed(L.SHUTTER, hue), leaf = (a, c, out, q) => { g.panel(W.P(a, y + 0.02, out + S), W.P(c, y + 0.02, out + S), W.P(c, spring - 0.02, out + S), W.P(a, spring - 0.02, out + S), sh, q ? [[0.5, 1], [1, 1], [1, 0], [0.5, 0]] : [[0, 1], [0.5, 1], [0.5, 0], [0, 0]]); const e = tile(L.PLASTER, hue, 20, 0.7); g.panel(W.P(a, y + 0.02, 0), W.P(a, y + 0.02, out + S), W.P(a, spring - 0.02, out + S), W.P(a, spring - 0.02, 0), e); g.panel(W.P(c, y + 0.02, out + S), W.P(c, y + 0.02, 0), W.P(c, spring - 0.02, 0), W.P(c, spring - 0.02, out + S), e); g.panel(W.P(a, spring - 0.02, out + S), W.P(c, spring - 0.02, out + S), W.P(c, spring - 0.02, 0), W.P(a, spring - 0.02, 0), e); };
            const hw = o.w / 2; if (o.shut === 1 || o.shut === 3) { if (l - hw > 0.04) leaf(l - hw, l - 0.01, 0.02, 0); if (o.shut === 1 && r + hw < W.len - 0.04) leaf(r + 0.01, r + hw, 0.02, 1); }
            if (o.shut === 2) { leaf(l + 0.01, o.s - 0.005, -0.09, 0); leaf(o.s + 0.005, r - 0.01, -0.09, 1); } else if (o.shut === 3) leaf(o.s + 0.005, r - 0.01, -0.09, 1);
            if (!o.bal) strip(W, l - 0.1, r + 0.1, y - 0.09, y, 0.12, trim, true);
            if (z !== 'w' && !o.head) strip(W, l - 0.12, r + 0.12, top + 0.01, top + 0.14, 0.05, trim, true);
            if (o.head) hood(W, o, A, 0.11, 0.04);
            if (o.shut === 0 && z !== 'w') for (const [a, c] of [[l - 0.11, l], [r, r + 0.11]]) face(W, a, c, y, spring, 0.02, trim);
            if (o.bal) balcony(W, o); if (o.box) flowerBox(W, o);
        } else if (o.kind === 'door') {
            face(W, l, r, y, top, back, dyed(L.DOOR, doorHue), part(...o.cell));
            const w = z === 'w' ? 0.13 : 0.2, q = z === 'w' ? tile(L.PLASTER, h.seed % 3 ? 0xf0e2c0 : BLUE, 20) : trim; for (const [a, c] of [[l - w, l], [r, r + w]]) strip(W, a, c, y, spring, 0.05, q, false); if (o.head) hood(W, o, A, w, 0.05, q); else strip(W, l - w, r + w, top, top + 0.22, 0.09, q, true);
            strip(W, l - 0.1, r + 0.1, y - 0.12, y + 0.02, 0.18, trim, false); if (o.stoop) stoop(W, o);
        } else if (o.kind === 'shop') { shop(W, o, l, r, y, top, back); }
        else if (o.kind === 'arch') {
            if (o.stoop) stoop(W, o); if (o.door) face(W, o.s - 0.55, o.s + 0.55, y, y + 2.3, back + 0.01, dyed(L.DOOR, doorHue), part(0, 1)); face(W, l, r, y, top, back, ...(o.door ? [foot] : inside(W, o))); hood(W, o, A, 0.2, 0.05); if (o.door && h.shop) sign(W, 0.4, W.len - 0.4, h.base + 3.12, h.base + 3.12 + 0.42, 0.06);
        } else if (o.kind === 'loggia') { face(W, l, r, y, top, back, { ...M, c: M.c.map(v => v * 0.62) }); face(W, o.s - 0.45, o.s + 0.45, y, y + 1.6, back + 0.02, pane(h.seed + o.s * 9), part(0, 1)); hood(W, o, A, 0.12, 0.04); strip(W, l - 0.1, r + 0.1, y - 0.1, y, 0.1, trim, true); }
    }
    function hood(W, o, A, w, out, m = trim) { const c = [o.s, A[0][1]], up = p => { const dx = p[0] - c[0], dy = p[1] - c[1], k = Math.hypot(dx, dy) || 1; return [p[0] + dx / k * w, p[1] + dy / k * w]; }; for (let i = 0; i < A.length - 1; i++) { const a = A[i], b = A[i + 1], e = up(a), f = up(b); g.panel(W.P(a[0], a[1], out), W.P(b[0], b[1], out), W.P(f[0], f[1], out), W.P(e[0], e[1], out), m); g.panel(W.P(e[0], e[1], out), W.P(f[0], f[1], out), W.P(f[0], f[1], 0), W.P(e[0], e[1], 0), m); g.panel(W.P(a[0], a[1], -0.02), W.P(b[0], b[1], -0.02), W.P(b[0], b[1], out), W.P(a[0], a[1], out), m); } }
    function sign(W, s0, s1, y0, y1, o) { const i = h.shop - 1, r = i % 12, v0 = r / 12 + 0.004, v1 = (r + 1) / 12 - 0.004, long = Math.min(s1 - s0, (y1 - y0) * 9), c = (s0 + s1) / 2; face(W, c - long / 2, c + long / 2, y0, y1, o, { ...mapped(i < 12 ? L.SIGN : L.SIGN2, 0xffffff, 46) }, [[0, v1], [1, v1], [1, v0], [0, v0]]); return [c - long / 2, c + long / 2]; }
    // The room behind a shop window: one shop over the whole front of the house.
    function inside(W, o) { return room(TRADE[TRADES[Math.max(0, h.shop - 1)][0]], h.seed % 3, W.len - 0.3, o.s - o.w / 2 - 0.15, o.s + o.w / 2 - 0.15, o.y - h.base, o.y + o.h - h.base, doorHue); }
    function shop(W, o, l, r, y, top, back) {
        face(W, l, r, y, top, back, ...inside(W, o));
        strip(W, l - 0.06, r + 0.06, y - 0.08, y, 0.1, trim, true); strip(W, l - 0.06, r + 0.06, h.base, y - 0.08, 0.05, tile(L.PLASTER, doorHue, 24, 0.9), false);
        if (o.first && h.shop) { strip(W, 0.35, W.len - 0.35, h.base + 2.84, h.base + 3.34, 0.07, tile(L.PLASTER, doorHue, 24, 0.8), true); sign(W, 0.4, W.len - 0.4, h.base + 2.88, h.base + 3.30, 0.085); }
        if (o.awn) awning(W, l - 0.12, r + 0.12, h.base + 2.80, 1.05);
    }
    // Two steps of stone where a stair lane falls away before a door.
    function stoop(W, o) { const m = tile(L.STONE, 0xe2d6c0, 30), l = o.s - Math.min(0.75, o.w / 2 + 0.1), r = 2 * o.s - l, y = o.y - 0.02; box(W, l, r, o.stoop, y, 0, 0.34, m); if (y - o.stoop > 0.55) box(W, l, r, o.stoop, (y + o.stoop) / 2, 0.3, 0.62, m); }
    function awning(W, s0, s1, y, out) {
        const c = dyed(L.CLOTH, [0xc8372d, 0x2f6fae, 0xe0a030, 0x3b8055][h.seed % 4]), k = (s1 - s0) / 2.2, y1 = y - 0.52, P = [W.P(s0, y1, out), W.P(s1, y1, out), W.P(s1, y, 0.08), W.P(s0, y, 0.08)], uv = [[0, 1], [k, 1], [k, 0], [0, 0]]; g.panel(...P, c, uv);
        g.panel(P[1], P[0], P[3], P[2], { ...c, c: c.c.map(v => v * 0.6) }, [uv[1], uv[0], uv[3], uv[2]]); g.panel(W.P(s0, y1 - 0.2, out), W.P(s1, y1 - 0.2, out), P[1], P[0], c, uv); g.panel(W.P(s1, y1 - 0.2, out), W.P(s0, y1 - 0.2, out), P[0], P[1], c, uv);
        if (lv === 2) for (const s of [s0, s1]) g.beam(W.P(s, y1, out), W.P(s, y1 - 0.25, 0.04), 0.014, dark, 3);
    }
    function balcony(W, o) {
        const l = Math.max(0.05, o.s - o.w / 2 - 0.42), r = Math.min(W.len - 0.05, o.s + o.w / 2 + 0.42), y = o.y - 0.02, d = 0.78; strip(W, l, r, y - 0.13, y, d, trim, true);
        if (lv === 2) { for (const s of [l + 0.25, r - 0.25]) { g.panel(W.P(s + 0.05, y - 0.45, 0), W.P(s + 0.05, y - 0.13, 0), W.P(s + 0.05, y - 0.13, d * 0.75), W.P(s + 0.05, y - 0.2, d * 0.75), trim); g.panel(W.P(s - 0.05, y - 0.13, 0), W.P(s - 0.05, y - 0.45, 0), W.P(s - 0.05, y - 0.2, d * 0.75), W.P(s - 0.05, y - 0.13, d * 0.75), trim); g.panel(W.P(s - 0.05, y - 0.45, 0), W.P(s + 0.05, y - 0.45, 0), W.P(s + 0.05, y - 0.2, d * 0.75), W.P(s - 0.05, y - 0.2, d * 0.75), trim); } }
        const e = d - 0.05, C = [W.P(l + 0.03, 0, 0), W.P(l + 0.03, 0, e), W.P(r - 0.03, 0, e), W.P(r - 0.03, 0, 0)];
        for (let i = 0; i < 3; i++) {
            const a = C[i], b = C[i + 1], len = Math.hypot(b[0] - a[0], b[2] - a[2]), at = (t, yy) => [mix(a[0], b[0], t), yy, mix(a[2], b[2], t)];
            for (const yy of lv === 2 ? [0.1, 0.98] : [0.98]) g.tube([at(0, y + yy), at(1, y + yy)], lv === 2 ? yy > 0.5 ? 0.028 : 0.016 : 0.035, 4, dark);
            const n = lv === 2 ? Math.round(len / 0.125) : Math.round(len / 0.36); for (let k = 0; k < n; k++) { const p = at((k + 0.5) / n, y), w = lv === 2 ? 0.011 : 0.02, dx = (b[0] - a[0]) / len * w, dz = (b[2] - a[2]) / len * w, q = s => [[p[0] - dx * s, y, p[2] - dz * s], [p[0] + dx * s, y, p[2] + dz * s], [p[0] + dx * s, y + 0.98, p[2] + dz * s], [p[0] - dx * s, y + 0.98, p[2] - dz * s]]; g.panel(...q(1), dark); g.panel(...q(-1), dark); }
        }
        if (roll(h, o.k * 5 + o.s) < 0.62) { const m = tile(h.seed % 2 ? L.FLOWERS : L.BLOSSOM, 0xffffff, 9), pot = tile(L.STUCCO, 0xb5623c, 20); box(W, l + 0.15, r - 0.15, y + 0.62, y + 0.8, e + 0.03, e + 0.22, pot); box(W, l + 0.13, r - 0.13, y + 0.76, y + 1.0, e - 0.02, e + 0.27, m); }
    }
    function box(W, s0, s1, y0, y1, o0, o1, m) { face(W, s0, s1, y0, y1, o1, m); g.panel(W.P(s0, y1, o1), W.P(s1, y1, o1), W.P(s1, y1, o0), W.P(s0, y1, o0), m); g.panel(W.P(s1, y0, o1), W.P(s1, y0, o0), W.P(s1, y1, o0), W.P(s1, y1, o1), m); g.panel(W.P(s0, y0, o0), W.P(s0, y0, o1), W.P(s0, y1, o1), W.P(s0, y1, o0), m); if (lv === 2) g.panel(W.P(s0, y0, o0), W.P(s1, y0, o0), W.P(s1, y0, o1), W.P(s0, y0, o1), m); }
    function flowerBox(W, o) { const l = o.s - o.w / 2, r = o.s + o.w / 2; box(W, l, r, o.y - 0.02, o.y + 0.16, 0.04, 0.24, tile(L.STUCCO, 0xa9583a, 20)); box(W, l - 0.02, r + 0.02, o.y + 0.13, o.y + 0.34, 0.02, 0.3, tile(h.seed % 2 ? L.FLOWERS : L.BLOSSOM, 0xffffff, 9)); }
    // Openings of the middle level: pictures a little in front of the wall.
    function flatOpening(W, o) {
        const l = o.s - o.w / 2, r = o.s + o.w / 2, y = o.y, top = y + o.h;
        if (o.kind === 'win') {
            const sh = dyed(L.SHUTTER, hue), hw = o.w / 2, closed = o.shut === 2; face(W, l, r, y, top, 0.03, closed ? sh : pane(o.seed), closed ? [[0, 1], [1, 1], [1, 0], [0, 0]] : part(...o.cell));
            if (o.shut === 1 || o.shut === 3) { face(W, l - hw, l, y, top, 0.05, sh, [[0, 1], [0.5, 1], [0.5, 0], [0, 0]]); if (o.shut === 1) face(W, r, r + hw, y, top, 0.05, sh, [[0.5, 1], [1, 1], [1, 0], [0.5, 0]]); }
            if (!o.bal) face(W, l - 0.1, r + 0.1, y - 0.1, y, 0.06, trim); if (z !== 'w' && W.i === 0) face(W, l - 0.1, r + 0.1, top, top + 0.13, 0.05, trim);
            if (o.bal) balcony(W, o); if (o.box) face(W, l, r, y - 0.04, y + 0.3, 0.2, tile(L.FLOWERS, 0xffffff, 9));
        } else if (o.kind === 'door') { if (o.stoop) stoop(W, o); face(W, l - 0.15, r + 0.15, y, top + 0.18, 0.03, trim); face(W, l, r, y, top, 0.05, dyed(L.DOOR, doorHue), part(...o.cell)); }
        else if (o.kind === 'shop') { face(W, l, r, y, top, 0.03, ...inside(W, o)); if (o.first) sign(W, 0.4, W.len - 0.4, h.base + 2.88, h.base + 3.30, 0.06); if (o.awn) awning(W, l - 0.12, r + 0.12, h.base + 2.80, 1.05); }
        else { const A = archOf(o), base_ = [W.P(l, y, 0.03), W.P(r, y, 0.03)], [m, c] = o.kind === 'arch' && !o.door ? inside(W, o) : [{ ...dark, c: [0.09, 0.075, 0.06] }, part(0, 0)], u = (s, yy) => [mix(c[0][0], c[1][0], (s - l) / o.w), mix(c[0][1], c[2][1], (yy - y) / o.h)]; let q = base_[1], qu = u(r, y); for (const a of [...A].reverse()) { const e = W.P(a[0], a[1], 0.03), eu = u(...a); g.facet(base_[0], q, e, m, u(l, y), qu, eu); q = e; qu = eu; } }
    }
    // Under a storey that stands out over the street: floor and brackets.
    function under(p, W) { const y = p.y0, d = p.over, m = tile(L.TIMBER, 0x8a6440, 20); g.panel(W.P(0, y, -d), W.P(W.len, y, -d), W.P(W.len, y, 0), W.P(0, y, 0), m); if (lv === 2) for (let s = 0.35; s < W.len; s += 1.1) { const a = 0.07; g.panel(W.P(s - a, y - 0.5, -d), W.P(s + a, y - 0.5, -d), W.P(s + a, y - 0.06, -0.04), W.P(s - a, y - 0.06, -0.04), m); g.panel(W.P(s + a, y - 0.5, -d), W.P(s + a, y, -d), W.P(s + a, y, -0.04), W.P(s + a, y - 0.06, -0.04), m); g.panel(W.P(s - a, y, -d), W.P(s - a, y - 0.5, -d), W.P(s - a, y - 0.06, -0.04), W.P(s - a, y, -0.04), m); } }

    // ---- roofs
    function roof(p, S) {
        const T = p.y1, [A, B, C, D] = p.ring, nf = S[0].n, nb = S[2].n, depth = (S[1].len + S[3].len) / 2, wide = (S[0].len + S[2].len) / 2, left = p.party[3] > 0, right = p.party[1] > 0, tiles = mapped(L.TILES, z === 'o' ? 0xf2dcd0 : 0xffffff), V = (q, y) => [q[0], y, q[1]], off = (q, ...k) => k.reduce((a, [n, o]) => [a[0] + n[0] * o, a[1] + n[1] * o], q);
        const slope = (a, b, c, d) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), e = Math.hypot(c[0] - d[0], c[2] - d[2]), ux = (b[0] - a[0]) / (l || 1), uz = (b[2] - a[2]) / (l || 1), u = p => ((p[0] - a[0]) * ux + (p[2] - a[2]) * uz) / 1.76, up = Math.hypot((a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2, (a[2] + b[2] - c[2] - d[2]) / 2) / 2.16; void e; g.panel(a, b, c, d, tiles, [[u(a), up], [u(b), up], [u(c), 0], [u(d), 0]]); };
        // Edge of the tiles and the soffit behind it, from below.
        const eave = (a, b, wa, wb) => { if (lv === 0) return; const m = tile(L.STUCCO, 0xa4532f, 20), k = 0.09, d = q => [q[0], q[1] - k, q[2]]; g.panel(d(a), d(b), b, a, m); g.panel(wa, wb, d(b), d(a), tile(z === 'o' ? L.TIMBER : L.PLASTER, z === 'o' ? 0x8f6a48 : 0xe9dcc0, 22, 0.8)); if (lv === 2) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(l / 0.22), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l; for (let i = 0; i < n; i++) { const P = (t, y, o) => [mix(a[0], b[0], t) + nx * o, mix(a[1], b[1], t) + y, mix(a[2], b[2], t) + nz * o]; g.facet(P((i + 0.12) / n, -0.015, 0.012), P((i + 0.88) / n, -0.015, 0.012), P((i + 0.5) / n, 0.085, 0.012), m); } } };
        const ridge = (a, b) => { if (lv === 2) g.tube([[a[0], a[1] - 0.02, a[2]], [b[0], b[1] - 0.02, b[2]]], 0.12, 6, tile(L.STUCCO, 0xb0603a, 20)); };
        const rise = k => Math.min(2.6, k * 0.42), fo = lv === 0 ? 0.25 : 0.42;
        if (p.roof === 'gable' || p.roof === 'hip' || p.roof === 'loggia') {
            const H = rise(depth / 2) * (p.roof === 'loggia' ? 0.75 : 1), k = H / (depth / 2), sl = left ? 0 : 0.3, sr = right ? 0 : 0.3, hipL = p.roof !== 'gable' && !left, hipR = p.roof !== 'gable' && !right, ye = T - k * fo + 0.06, r = S[0].r, so = (q, o) => off(q, [r, o]);
            const E = [so(off(A, [nf, fo]), -sl), so(off(B, [nf, fo]), sr), so(off(C, [nb, fo]), sr), so(off(D, [nb, fo]), -sl)].map(q => V(q, ye)), M0 = lerp2(A, D, 0.5), M1 = lerp2(B, C, 0.5), in_ = Math.min(depth / 2, wide * 0.46), R0 = V(so(M0, hipL ? in_ : -sl), T + H + 0.06), R1 = V(so(M1, hipR ? -in_ : sr), T + H + 0.06);
            slope(E[0], E[1], R1, R0); slope(E[2], E[3], R0, R1); eave(E[0], E[1], V(A, T - 0.03), V(B, T - 0.03)); eave(E[2], E[3], V(C, T - 0.03), V(D, T - 0.03)); ridge(R0, R1);
            if (hipR) { slope(E[1], E[2], R1, R1); eave(E[1], E[2], V(B, T - 0.03), V(C, T - 0.03)); ridge(E[1], R1); ridge(E[2], R1); } else { g.facet(V(B, T), V(C, T), V(M1, T + H), M); verge(E[1], E[2], R1, 1); }
            if (hipL) { slope(E[3], E[0], R0, R0); eave(E[3], E[0], V(D, T - 0.03), V(A, T - 0.03)); ridge(E[3], R0); ridge(E[0], R0); } else { g.facet(V(D, T), V(A, T), V(M0, T + H), M); verge(E[3], E[0], R0, 1); }
            if (t.dormer && lv && h.seed % 3 && wide > 5) dormer(S[0], wide / 2 + (h.seed % 5 - 2) * 0.35, T, k, fo);
            chimney(p, T, H, 0.28 + 0.44 * roll(h, 3), 0.62); if (lv && h.seed % 4 === 1) chimney(p, T, H, 0.8, 0.36);
        } else if (p.roof === 'front') {
            const H = rise(wide / 2) * 1.15, k = H / (wide / 2), so = 0.0, bo = 0.3, r = S[0].r, ye = T + 0.06, L0 = left ? 0 : 0.3, R_ = right ? 0 : 0.3, F = [off(A, [nf, fo], [r, -L0]), off(B, [nf, fo], [r, R_]), off(C, [nb, bo], [r, R_]), off(D, [nb, bo], [r, -L0])], y = o => ye - k * o, E = [V(F[0], y(L0)), V(F[1], y(R_)), V(F[2], y(R_)), V(F[3], y(L0))], RF = V(off(lerp2(A, B, 0.5), [nf, fo]), T + H + 0.06), RB = V(off(lerp2(D, C, 0.5), [nb, bo]), T + H + 0.06); void so;
            slope(E[3], E[0], RF, RB); slope(E[1], E[2], RB, RF); ridge(RF, RB); if (!left) eave(E[3], E[0], V(D, T - 0.03), V(A, T - 0.03)); if (!right) eave(E[1], E[2], V(B, T - 0.03), V(C, T - 0.03));
            g.facet(V(A, T), V(B, T), V(lerp2(A, B, 0.5), T + H), M); g.facet(V(C, T), V(D, T), V(lerp2(C, D, 0.5), T + H), M); verge(E[0], E[1], RF, 1); verge(E[2], E[3], RB, 0);
            if (lv && H > 1.1) { const W = S[0], s = W.len / 2, q = [[-0.32, 0.25], [0.32, 0.25], [0.32, 0.78], [0, 1.02], [-0.32, 0.78]].map(([a, b]) => W.P(s + a, T + b * Math.min(1, H / 1.5), 0.03)); for (let i = 1; i < 4; i++) g.facet(q[0], q[i], q[i + 1], { ...dark, c: [0.05, 0.05, 0.05] }); }
            chimney(p, T, H * 0.5, 0.2 + 0.1 * roll(h, 3), 0.55);
        } else if (p.roof === 'shed') { const H = Math.min(2.2, depth * 0.24), k = H / depth, E = [V(off(A, [nf, fo]), T - k * fo + 0.06), V(off(B, [nf, fo]), T - k * fo + 0.06), V(off(C, [nb, 0.2]), T + H + 0.06), V(off(D, [nb, 0.2]), T + H + 0.06)]; slope(...E); eave(E[0], E[1], V(A, T - 0.03), V(B, T - 0.03)); g.facet(V(B, T), V(C, T), V(C, T + H), M); g.facet(V(D, T), V(A, T), V(D, T + H), M); g.panel(V(C, T), V(D, T), V(D, T + H), V(C, T + H), M); chimney(p, T, H * 0.7, 0.75, 0.6); }
        else if (p.roof === 'vault') {
            const n = lv === 2 ? 10 : lv === 1 ? 6 : 4, H = wide * 0.36, W = tile(L.STUCCO, WHITE, 52), at = (q0, q1, i, y = T) => { const a = Math.PI * (1 - i / n), u = 0.5 + Math.cos(a) / 2, q = lerp2(q0, q1, u); return [q[0], y + Math.sin(a) * H, q[1]]; };
            for (let i = 0; i < n; i++) { const f0 = at(A, B, i), f1 = at(A, B, i + 1), b0 = at(D, C, i), b1 = at(D, C, i + 1); g.panel(f0, f1, b1, b0, W); g.facet(V(lerp2(A, B, 0.5), T), f1, f0, M); g.facet(V(lerp2(D, C, 0.5), T), b0, b1, M); if (lv === 2) { const o = q => [q[0] + nf[0] * 0.05, q[1] + 0.05, q[2] + nf[1] * 0.05], u = q => [q[0] + nf[0] * 0.05, q[1] - 0.14, q[2] + nf[1] * 0.05]; g.panel(u(f0), u(f1), o(f1), o(f0), trim); g.panel(o(f0), o(f1), f1, f0, trim); } }
            if (lv) { const W0 = S[0], c = W0.len / 2, y = T + 0.12, r = Math.min(0.42, H * 0.34); for (let i = 0; i < 6; i++) { const P = k => W0.P(c + Math.cos(k / 6 * TAU) * r, y + r + Math.sin(k / 6 * TAU) * r, 0.04); g.facet(W0.P(c, y + r, 0.04), P(i), P(i + 1), pane(h.seed + 5), [0.62, 0.2], [0.7, 0.2], [0.7, 0.3]); } }
        } else flat(p, S, T);
        function verge(a, b, r, on) { if (lv < 1 || !on) return; const k = 0.1, d = q => [q[0], q[1] - k, q[2]], m = tile(L.STUCCO, 0xa4532f, 20); g.panel(d(a), d(r), r, a, m); g.panel(d(r), d(b), b, r, m); if (lv === 2) { const c = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], q = p => [p[0] - nx0(a, b) * 0.32, p[1] - k, p[2] - nz0(a, b) * 0.32]; void c; g.panel(q(a), q(r), d(r), d(a), m); g.panel(q(r), q(b), d(b), d(r), m); } }
        function nx0(a, b) { return -(b[2] - a[2]) / (Math.hypot(b[0] - a[0], b[2] - a[2]) || 1); } function nz0(a, b) { return (b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[2] - a[2]) || 1); }
    }
    function flat(p, S, T) {
        const H = p.low ?? 0.6, th = 0.22, W = p.ring, inner = inset(S, th), deck = tile(z === 'w' ? L.PLASTER : L.PAVING, z === 'w' ? 0xf0eadc : 0xd9a07c, 26), tower = t.roof === 'tower', cap = tower ? M : trim, V = (q, y) => [q[0], y, q[1]];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.panel(V(W[i], T), V(W[j], T), V(W[j], T + H), V(W[i], T + H), M); if (lv) g.panel(V(inner[j], T), V(inner[i], T), V(inner[i], T + H), V(inner[j], T + H), M); g.panel(V(W[i], T + H), V(W[j], T + H), V(inner[j], T + H), V(inner[i], T + H), cap); }
        g.panel(V(inner[0], T), V(inner[1], T), V(inner[2], T), V(inner[3], T), deck);
        if (lv === 2 && !tower) for (let i = 0; i < 4; i++) strip(S[i], -0.03, S[i].len + 0.03, T + H - 0.02, T + H + 0.07, 0.05, trim, true);
        if (tower) {        // corbelled head with merlons
            for (const s of S) { const n = Math.max(3, Math.round(s.len / 1.5)), w = s.len / n; if (lv) strip(s, -0.16, s.len + 0.16, T - 0.35, T - 0.05, 0.16, trim, true); for (let i = 0; i < n; i++) { const a = (i + 0.22) * w, b = (i + 0.78) * w; g.panel(s.P(a, T + H), s.P(b, T + H), s.P(b, T + H + 0.75), s.P(a, T + H + 0.75), M); g.panel(s.P(b, T + H, -th), s.P(a, T + H, -th), s.P(a, T + H + 0.75, -th), s.P(b, T + H + 0.75, -th), M); if (lv) { g.panel(s.P(a, T + H + 0.75), s.P(b, T + H + 0.75), s.P(b, T + H + 0.75, -th), s.P(a, T + H + 0.75, -th), trim); g.panel(s.P(b, T + H), s.P(b, T + H, -th), s.P(b, T + H + 0.75, -th), s.P(b, T + H + 0.75), M); g.panel(s.P(a, T + H, -th), s.P(a, T + H), s.P(a, T + H + 0.75), s.P(a, T + H + 0.75, -th), M); } } }
            return;
        }
        const w = (S[0].len + S[2].len) / 2, d = (S[1].len + S[3].len) / 2, c = [0, 1].map(i => (W[0][i] + W[1][i] + W[2][i] + W[3][i]) / 4), ry = Math.atan2(S[0].n[0], S[0].n[1]), at = (u, v) => [c[0] + S[0].r[0] * u + S[0].n[0] * v, c[1] + S[0].r[1] * u + S[0].n[1] * v];
        if (p.roof === 'dome') { const r = Math.min(w, d) * 0.36, q = roll(h, 8), col = q < 0.62 ? BLUE : q < 0.76 ? GOLD : WHITE, m = col === WHITE ? tile(L.STUCCO, WHITE, 52) : col === GOLD ? { ...tile(L.PLASTER, GOLD, 30) } : tile(L.PLASTER, BLUE, 30), n = lv === 2 ? 16 : lv ? 10 : 6; dome(g, c[0], T, c[1], r, 0.7, n, lv === 2 ? 6 : lv ? 4 : 2, m, tile(L.STUCCO, WHITE, 52), lv ? trim : null); return; }
        if (!lv) { if (t.pergola || h.seed % 3 === 0) { const [x, y] = at(w * 0.18, -d * 0.18); g.box(x, T + 1.1, y, w * 0.2, 1.1, d * 0.2, wall(STYLES.indexOf('none'), base, 0, 0), ry, 'frblt'); } return; }
        // Roof terrace: stair head, pergola with a vine, pots.
        const [sx, sz] = at(w * 0.24, -d * 0.24), rr = [ry]; g.box(sx, T + 1.15, sz, w * 0.18, 1.15, d * 0.16, M, rr[0], 'frblt'); g.box(sx, T + 2.34, sz, w * 0.18 + 0.1, 0.05, d * 0.16 + 0.1, trim, ry, 'frblt');
        { const [x, y] = at(w * 0.24, -d * 0.08); g.box(x, T + 1.0, y, 0.42, 1.0, 0.03, tile(L.TIMBER, doorHue, 12), ry, 'frlt'); }
        if (t.pergola) { const m = tile(L.TIMBER, z === 'w' ? 0xf4efe4 : 0xb48a5c, 14), pw = w * 0.34, pd = d * 0.26, [cx, cz] = at(-w * 0.1, d * 0.16), P = (u, v, y) => [cx + S[0].r[0] * u + S[0].n[0] * v, T + y, cz + S[0].r[1] * u + S[0].n[1] * v]; for (const u of [-1, 1]) for (const v of [-1, 1]) { const q = P(u * pw, v * pd, 0); g.box(q[0], T + 1.15, q[2], 0.06, 1.15, 0.06, m, ry, 'frbl'); } for (const v of [-1, 1]) g.beam(P(-pw - 0.3, v * pd, 2.33), P(pw + 0.3, v * pd, 2.33), 0.07, m); const n = lv === 2 ? 7 : 4; for (let i = 0; i < n; i++) { const u = mix(-pw, pw, i / (n - 1)); g.beam(P(u, -pd - 0.3, 2.44), P(u, pd + 0.3, 2.44), 0.045, m); } const v = tile(h.seed % 2 ? L.BLOSSOM : L.FLOWERS, 0xffffff, 14), q = P(-pw * 0.35, 0, 2.6); g.box(q[0], q[1], q[2], pw * 0.62, 0.14, pd * 0.9, v, ry, 'frbltu'); }
        for (let i = 0; i < (lv === 2 ? 3 : 1); i++) { const [x, y] = at((i - 1) * w * 0.3, d * 0.5 - 0.62); g.cylinder(x, T, y, 0.16, 0.22, 0.36, 7, tile(L.STUCCO, 0xb5623c, 20)); g.cylinder(x, T + 0.34, y, 0.3, 0.16, 0.5, 6, tile(i % 2 ? L.BLOSSOM : L.FLOWERS, 0xffffff, 10)); }
        if (z === 'w' && lv === 2 && h.seed % 3 === 0) vine(S[0]);
    }
    // Bougainvillea that climbs beside the door.
    function vine(W) { const m = tile(L.BLOSSOM, 0xffffff, 12), s = h.seed % 2 ? 0.35 : W.len - 0.35; for (let i = 0; i < 5; i++) { const y = h.base + 0.5 + i * 0.62, w = 0.32 + 0.12 * Math.sin(i * 2 + h.seed), c = s + 0.12 * Math.sin(i * 1.7); box(W, Math.max(0, c - w), Math.min(W.len, c + w), y - 0.36, y + 0.36, 0, 0.16 + 0.08 * (i % 2), m); } }
    function inset(S, t) { return S.map((s, i) => { const p = S[(i + 3) % 4], d = p.r[0] * s.r[1] - p.r[1] * s.r[0], k = Math.abs(d) < 0.2 ? 1 : 1 / Math.abs(d); return [s.a[0] - (s.n[0] + p.n[0]) * t * k * 1 + 0, s.a[1] - (s.n[1] + p.n[1]) * t * k]; }); }
    function dormer(W, s, T, k, fo) { const w = 0.62, o = -0.55, H = 1.25, y = T + k * -o + 0.02, back = o - H / k * 0.8, m = M, P = (a, b, c) => W.P(s + a, b, c); g.panel(P(-w, y, o), P(w, y, o), P(w, y + H, o), P(-w, y + H, o), m); g.facet(P(-w, y + H, o), P(w, y + H, o), P(0, y + H + 0.42, o), m); g.panel(P(w, y, o), P(w, y + H, back), P(w, y + H, back), P(w, y + H, o), m); g.panel(P(-w, y + H, back), P(-w, y, o), P(-w, y + H, o), P(-w, y + H, back), m); const e = 0.14, tl = mapped(L.TILES), f = o + 0.18; g.panel(P(-w - e, y + H - 0.06, back), P(-w - e, y + H - 0.06, f), P(0, y + H + 0.48, f), P(0, y + H + 0.48, back - 0.6), tl, [[0, 0.4], [1, 0.4], [1, 0], [0, 0]]); g.panel(P(w + e, y + H - 0.06, f), P(w + e, y + H - 0.06, back), P(0, y + H + 0.48, back - 0.6), P(0, y + H + 0.48, f), tl, [[0, 0.4], [1, 0.4], [1, 0], [0, 0]]); face(W, s - 0.42, s + 0.42, y + 0.12, y + H - 0.08, o + 0.02, pane(h.seed + 9), part(1, 0)); void fo; }
    function chimney(p, T, H, u, v) { if (lv === 0 && (bare || h.seed % 2)) return; const q = lerp2(lerp2(p.ring[0], p.ring[1], u), lerp2(p.ring[3], p.ring[2], u), v), ry = Math.atan2(h.nx, h.nz), y0 = T, top = T + H + 0.55, m = z === 'o' ? tile(L.BRICK, 0xc07a55, 16) : tile(L.STUCCO, 0xe9d2b0, 30); g.box(q[0], (y0 + top) / 2, q[1], 0.28, (top - y0) / 2, 0.4, m, ry, 'frblt'); if (lv === 2) { g.box(q[0], top + 0.04, q[1], 0.36, 0.05, 0.48, trim, ry, 'frbltu'); for (const o of [-0.18, 0.18]) g.cylinder(q[0] + Math.sin(ry) * o, top + 0.08, q[1] + Math.cos(ry) * o, 0.1, 0.12, 0.34, 7, tile(L.STUCCO, 0xb5623c, 20)); } }
}
// Drum and dome; `ring` colours the moulding between them.
export function dome(g, x, y, z, r, drum, n, seg, m, body, ring = null, tall = 1) {
    g.cylinder(x, y, z, r * 0.98, r * 0.98, drum, n, body, false); if (ring) { g.cylinder(x, y + drum - 0.06, z, r * 1.06, r * 1.06, 0.12, n, ring); }
    const R = Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * Math.PI / 2, q = r * Math.cos(a), h = y + drum + r * tall * Math.sin(a); return Array.from({ length: n }, (_, k) => { const b = -k / n * TAU; return [x + Math.cos(b) * Math.max(q, 0.02), h, z + Math.sin(b) * Math.max(q, 0.02)]; }); }); g.loft(R, m, { smooth: true });
    if (ring) { g.cylinder(x, y + drum + r * tall - 0.03, z, 0.09, 0.05, 0.28, 6, ring); g.cylinder(x, y + drum + r * tall + 0.22, z, 0.02, 0.09, 0.1, 6, ring); g.cylinder(x, y + drum + r * tall + 0.32, z, 0.09, 0.01, 0.12, 6, ring); }
}
