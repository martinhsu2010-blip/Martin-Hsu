// T-032 L3a-3: the busy side of downtown, as data: art-deco towers, theatres, advertising, Lantern Square and
// the furniture of the pavements. Pure functions, called by city.js; geometry: signs.js and pieces.js.
import { CBD, rect, chamfer } from './plan.js';
import { tier, raise, masonry, block } from './city.js';
import { boxed } from './parks.js';

const E = Math.PI / 2, S = Math.PI;
export const SQUARE = { cell: '4,4', name: 'Lantern Square', x: -300, z: -323 };
const storeys = n => CBD.shop + n * CBD.floor;
// A stone or brick tower with three to five setbacks under a spire, a copper cap, a lantern or a clock.
export const CROWNS = ['spire', 'cap', 'lantern', 'clock'];
export function decoTower(rnd, f, r, h, front) {
    const floors = Math.round((h - CBD.shop) / CBD.floor), steps = Math.min(5, 2 + Math.round(floors / 9)), [x0, x1, z0, z1] = r, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, tiers = [], cut = rnd() < 0.4;
    let y = 0, done = 0;
    const share = [0.34, 0.27, 0.19, 0.12, 0.08].slice(0, steps), sum = share.reduce((a, b) => a + b), room = Math.min(hx, hz) - 4.8, first = [];
    for (let k = 0; k < steps; k++) {
        const n = k === steps - 1 ? floors - done : Math.max(2, Math.round(floors * share[k] / sum)), off = room * [0, 0.3, 0.55, 0.78, 1][k] * (steps < 4 ? 0.8 : 1);
        done += n; first.push(done);
        const y1 = storeys(done), q = [cx - hx + off, cx + hx - off, cz - hz + off, cz + hz - off];
        tiers.push(tier(y, y1, k && cut ? chamfer(...q, 1.8) : rect(...q))); y = y1;
    }
    return raise(masonry(f, { id: '', type: 'tower', use: 'office', floors: first[0], front, bay: Math.floor(rnd() * 6), shop: Math.floor(rnd() * 4), sign: Math.floor(rnd() * 16), deco: true, crown: CROWNS[Math.floor(rnd() * 4)] }), tiers);
}

// ---- Lantern Square: a theatre and houses on three sides, open to the south; screens on the walls.
export function square(c, rnd, used) {
    const [x0, x1, z0, z1] = c.slab, D = 27, out = [], put = (r, h, front, extra) => { const b = block(rnd, used, r, h, front, 'low'); delete b.roof; if (b.crown === 'hip') delete b.crown; Object.assign(b, extra); out.push(b); return b; };
    put([x0 + 4, x0 + 31, z0 + 4, z0 + 4 + D], 34, 2, { bill: 1 }); put([x0 + 33.5, x1 - 33.5, z0 + 4, z0 + 4 + D], 24, 0, { theatre: 'PALACE', use: 'theatre' }); put([x1 - 31, x1 - 4, z0 + 4, z0 + 4 + D], 38, 2, { bill: 3 });
    const Z = [z0 + 4 + D + 3, z1 - 4], m = (Z[0] + Z[1]) / 2;
    put([x0 + 4, x0 + 24, Z[0], m - 1.2], 27, 1, { screen: [4, 2] }); put([x0 + 4, x0 + 24, m + 1.2, Z[1]], 31, 1, { screen: [7, 1], bill: 5 });
    put([x1 - 24, x1 - 4, Z[0], m - 1.2], 31, 3, { screen: [0, 2] }); put([x1 - 24, x1 - 4, m + 1.2, Z[1]], 24, 3, { screen: [6, 1], theatre: 'ORPHION', use: 'theatre' });
    const x = c.cx, a = Z[0] + 2, b = z1 - 5, e = (kind, u, z, o = {}) => c.extras.push({ kind, x: x + u, z, ...o });
    c.paths.push([boxed(x, (a + b) / 2, 23, (b - a) / 2), 'setts', 0.012]);
    e('fountain', 0, a + 15); e('beacon', 0, b - 13, { n: [2, 5, 0, 7] });
    for (const s of [-1, 1]) {
        e('kiosk', s * 14, a + 6, { ry: 0 }); e('newsstand', s * 19.3, b - 5, { ry: s > 0 ? -E : E }); e('subway', s * 17, b - 16, { ry: s > 0 ? -E : E }); e('clock', s * 8.5, a + 28, {});
        for (let k = 0; k < 3; k++) e('table', s * (11 + k * 3.4), a + 13 + (k % 2) * 3.6); for (const d of [0, 1]) e('flag', s * (5 + d * 4), b - 2.5);
        for (const z of [a + 21, b - 22]) e('planter', s * 13, z, { hx: 1.5, hz: 1.5 });
        for (const z of [a + 9, a + 21]) c.fixed.push(['bench', x + s * 8.2, z, s > 0 ? -E : E, 1]); for (const z of [a + 3, (a + b) / 2, b - 1]) c.fixed.push(['lamp', x + s * 21.5, z, s > 0 ? -E : E, 1]);
    }
    return out;
}

// ---- advertising on the buildings of a block, after finish(): b.ads = [{ k, x, z, y, ry, w, h, n }]; y is the lower
// edge above the building's floor, ry faces the viewer. `down` = metres to the roof under a roof board.
const WORDS = { AURELIA: 0, ORPHION: 1, HOTEL: 2, JAZZ: 3, DINER: 4, RADIO: 5, BOWLING: 6, PALACE: 7 }, SOME = [0, 3, 4, 5, 6];
export function advertise(c, rnd) {
    const near = Math.hypot(c.cx - SQUARE.x, c.cz - SQUARE.z) < 190;
    c.buildings.forEach((b, k) => {
        if (b.type === 'house' || b.type === 'home' || b.civic || b.landmark) return;
        const e = b.entrance, front = b.tiers[0].runs.find(r => r.n[0] === e.n[0] && r.n[1] === e.n[1]), a = rnd(), q = rnd(), n = Math.floor(rnd() * 8), glass = b.type === 'glass', ads = b.ads = [];
        if (!front || front.hidden) return;
        const at = (r, s, off) => [r.a[0] + r.u[0] * s + r.n[0] * off, r.a[1] + r.u[1] * s + r.n[1] * off], top = b.tiers[0].y1, last = b.tiers.at(-1);
        if (b.theatre || !glass && near && a < 0.1 && front.len > 13 && b.floors > 3) {
            const word = b.theatre || (n % 2 ? 'AURELIA' : 'ORPHION'), h = Math.min(12, Math.floor(top - 8)), [x, z] = at(front, (e.x - front.a[0]) * front.u[0] + (e.z - front.a[1]) * front.u[1], 0);
            ads.push({ k: 'marquee', x, z, y: 3.74, ry: front.ry, w: 7, h: 1.75 }, { k: 'blade', x, z, y: 6.4, ry: front.ry, w: h / 4, h, n: WORDS[word] }); b.use = 'theatre';
        } else if (!glass && b.tiers[0].y1 > 14 && a < (near ? 0.75 : c.ring === 'low' ? 0.22 : 0.42)) {
            const h = Math.min(top - 8, 7 + 3 * q), s = q < 0.5 ? 0.7 : front.len - 0.7, [x, z] = at(front, s, 0);
            ads.push({ k: 'blade', x, z, y: 5.6, ry: front.ry, w: h / 4, h, n: b.use === 'hotel' ? 2 : SOME[n % 5] });
        }
        // Boards on the roofs of the lower houses, screens on the walls round the square.
        const edge = last.runs.find(r => r.n[0] === e.n[0] && r.n[1] === e.n[1]);
        if (!b.crown && !glass && edge && edge.len > 9 && (b.bill !== undefined || last.y1 < 45 && q < (near ? 0.55 : c.ring === 'low' ? 0.14 : 0.3))) { const w = Math.min(edge.len - 2.4, b.bill !== undefined ? 18 : 12), [x, z] = at(edge, edge.len / 2, -1.25); ads.push({ k: 'board', x, z, y: last.y1 + 2, ry: edge.ry, w, h: w / 2, n: b.bill ?? n, down: 1.97 }); }
        if (b.screen) { const w = Math.min(front.len - 3, 17), [x, z] = at(front, front.len / 2, 0); ads.push({ k: 'screen', x, z, y: Math.min(9.4, top - w / 2 - 1), ry: front.ry, w, h: w / 2, n: b.screen[0] }); }
        else if (near && !glass && !b.deco && k % 3 === 1 && front.len > 12 && top > 17) { const [x, z] = at(front, front.len * 0.5, 0); if (!ads.some(o => o.k === 'marquee')) ads.push({ k: 'screen', x, z, y: 8.1, ry: front.ry, w: 9, h: 4.5, n: (n + 3) % 8 }); }
    });
}
