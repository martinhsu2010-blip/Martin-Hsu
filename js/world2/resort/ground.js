// T-037: the ground of the cliff town between its streets: a raster of smooth heights with a terrace factor, read
// as flat steps with upright dry-stone walls between them. The same function gives the picture, the floors and the
// planner's checks. Pure numbers, no three.js.
export const ZONE = { x0: -1760, z0: -660, step: 4, nx: 137, nz: 267 };        // nodes lie on nodes of the World 2 grid
export const TERRACE = 2.4, TREAD = 0.42;                                        // step of the terraces; where a tread lies in its step
export const DEEP = -7;                                                         // below this the sea bed is the World 2 terrain itself
const Q = 20, LOW = 40;                                                         // 5 cm levels above -40 m, 4 bits of terrace factor

export function encode(h, m) {
    const b = new Uint8Array(h.length * 2);
    for (let i = 0; i < h.length; i++) { const v = Math.max(0, Math.min(4095, Math.round((h[i] + LOW) * Q))) << 4 | Math.max(0, Math.min(15, Math.round(m[i] * 15))); b[2 * i] = v & 255; b[2 * i + 1] = v >> 8; }
    let s = ''; for (let i = 0; i < b.length; i += 8190) s += String.fromCharCode(...b.subarray(i, i + 8190));
    return btoa(s);
}
export function decode(text) {
    const s = atob(text), n = s.length / 2, h = new Float32Array(n), m = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8; h[i] = (v >> 4) / Q - LOW; m[i] = (v & 15) / 15; }
    return { h, m };
}
export const tread = k => (k + TREAD) * TERRACE;
// Height of a terraced point from its smooth height and terrace factor.
export const terraced = (h, m) => m > 0 ? h + m * (tread(Math.floor(h / TERRACE)) - h) : h;

export function createGround({ h, m }) {
    const { x0, z0, step, nx, nz } = ZONE;
    const inside = (x, z) => x >= x0 && z >= z0 && x < x0 + (nx - 1) * step && z < z0 + (nz - 1) * step;
    // Triangles (0,0)-(1,1) of every cell, as the mesh is cut.
    function read(a, x, z) {
        const u = (x - x0) / step, v = (z - z0) / step, i = Math.min(nx - 2, Math.max(0, Math.floor(u))), j = Math.min(nz - 2, Math.max(0, Math.floor(v))), p = Math.min(1, Math.max(0, u - i)), q = Math.min(1, Math.max(0, v - j)), k = j * nx + i;
        const A = a[k], D = a[k + nx + 1];
        return p >= q ? A + (a[k + 1] - A) * p + (D - a[k + 1]) * q : A + (a[k + nx] - A) * q + (D - a[k + nx]) * p;
    }
    return { h, m, inside, smooth: (x, z) => read(h, x, z), factor: (x, z) => read(m, x, z), at: (x, z) => terraced(read(h, x, z), read(m, x, z)) };
}
// Low wooded hills east of the town, on the empty plain: added to the natural heights with the flag on.
const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function hills(x, z) {
    if (x < -1330 || x > -990 || z < -640 || z > 130) return 0;
    const c = -1158 + 14 * Math.sin(z * 0.013 + 1), a = (25 + 4 * Math.sin(z * 0.021) + 2 * Math.sin(z * 0.057 + 2)) * ss((z + 640) / 130) * ss((130 - z) / 120);
    return a * Math.exp(-(((x - c) / (x < c ? 62 : 70)) ** 2)) * ss((x + 1330) / 60) * ss((-990 - x) / 60);
}
