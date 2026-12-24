// T-037: mesh builder of the cliff town: that of the bay city, with the materials of this town's shaders (material.js).
import { Mesh, geometry, buffers, unit, cross, triangulate, tile, light, shine } from '../bay/geo.js';
import { lin } from '../cbd/geometry.js';
import { L } from './paint.js';
export { Mesh, geometry, buffers, unit, cross, triangulate, tile, light, shine, lin, L };
const rgb = c => typeof c === 'number' ? lin(c) : c;
// uv: mapped by uv, whole layer; glow: how much of the layer's alpha shines at night (0-255).
export const mapped = (l, c = 0xffffff, glow = 0) => ({ l, k: 1, t: 0, p: glow, c: rgb(c) });
// The layer's alpha says where the colour goes (shutters, doors, awnings).
export const dyed = (l, c) => ({ l, k: 5, t: 0, p: 0, c: rgb(c) });
// Window: glass where alpha is set; seed: who has the light on.
export const pane = (seed, c = 0xffffff) => ({ l: L.WINDOW, k: 3, t: seed & 255, p: 90, c: rgb(c) });
// Far wall with painted windows: uv = [bays, storeys]; style = window kind; p = colour of the shutters (index in HUES).
export const wall = (style, c, seed, hue) => ({ l: style, k: 2, t: seed & 255, p: hue, c: rgb(c) });
// Shop window: the room of a shop (shops.js) behind the pane from x0 to x1, y0 to y1; metres from the left end of the
// shop and from its floor. wide: width of the whole shop; c: colour of the bars. Gives material and uv.
export const room = (trade, variant, wide, x0, x1, y0, y1, c) => { const n = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.15)), u = 64 * trade; return [{ l: Math.min(255, Math.round(wide * 10)), k: 6, t: variant * 80 + Math.round(x0 % n * 40), p: Math.round(n * 100), c: rgb(c) }, [[u + x0, y0], [u + x1, y0], [u + x1, y1], [u + x0, y1]]]; };
export const QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]];
// Part (i, j) of an n x m atlas, picture rows from the top.
export const part = (i, j, n = 2, m = 2, e = 0.004) => { const u0 = i / n + e, u1 = (i + 1) / n - e, v0 = (j + 1) / m - e, v1 = j / m + e; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
