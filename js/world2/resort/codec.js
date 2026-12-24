// T-037: numbers of the plan as text: 16-bit integers in base64 (data.js is written by tools/world2/resort_plan.mjs).
export function toText(list) {
    const b = new Uint8Array(list.length * 2); list.forEach((v, i) => { if (!(v >= -32768 && v <= 65535)) throw Error('out of range ' + v); b[2 * i] = v & 255; b[2 * i + 1] = v >> 8 & 255; });
    let s = ''; for (let i = 0; i < b.length; i += 8190) s += String.fromCharCode(...b.subarray(i, i + 8190));
    return btoa(s);
}
export function fromText(text) { const s = atob(text), out = new Int16Array(s.length / 2); for (let i = 0; i < out.length; i++) out[i] = s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8; return out; }

const KINDS = ['main', 'prom', 'lane', 'step', 'mole', 'pier'], XZ = 16, Y = 100;
export const packStreets = list => ({ names: list.map(s => s.n).join(' '), points: toText(list.flatMap(s => [KINDS.indexOf(s.k), Math.round(s.w * 100), s.p.length, ...s.p.flatMap(p => [Math.round(p[0] * XZ), Math.round(p[1] * Y), Math.round(p[2] * XZ)])])) });
export function unpackStreets({ names, points }) {
    const a = fromText(points), out = []; let i = 0;
    for (const n of names.split(' ')) { const k = KINDS[a[i]], w = a[i + 1] / 100, m = a[i + 2], p = []; i += 3; for (let j = 0; j < m; j++, i += 3) p.push([a[i] / XZ, a[i + 1] / Y, a[i + 2] / XZ]); out.push({ n, k, w, p }); }
    return out;
}
// A house: outline (front left, front right, back right, back left), door height, lowest ground, highest ground, then bytes.
const N = 16;
export const packHouses = list => toText(list.flatMap(h => [...h.q.flatMap(p => [Math.round(p[0] * XZ), Math.round(p[1] * XZ)]), Math.round(h.y * Y), Math.round(h.lo * Y), Math.round(h.hi * Y), h.type | h.wall << 8, h.floors | h.party << 4 | 'hwo'.indexOf(h.zone) << 6 | h.shop << 8, h.seed, h.st, Math.round(h.lift * 100)]));
export function unpackHouses(text) {
    const a = fromText(text), out = [];
    for (let i = 0, id = 0; i < a.length; i += N, id++) {
        const q = [0, 2, 4, 6].map(k => [a[i + k] / XZ, a[i + k + 1] / XZ]);
        out.push({ id, q, y: a[i + 8] / Y, lo: a[i + 9] / Y, hi: a[i + 10] / Y, type: a[i + 11] & 255, wall: a[i + 11] >> 8 & 255, floors: a[i + 12] & 15, party: a[i + 12] >> 4 & 3, zone: 'hwo'[a[i + 12] >> 6 & 3], shop: a[i + 12] >> 8 & 255, seed: a[i + 13], st: a[i + 14], lift: a[i + 15] / 100,
            cx: (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cz: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4 });
    }
    return out;
}
