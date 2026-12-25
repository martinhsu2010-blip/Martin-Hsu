// T-040: mesh builder and materials of the west-coast city: those of the city in the north-east with this city's own layers.
// Frame of a building: x along its street front, y up from its floor, front at z = 0 facing +z, the house behind it.
import { part, Kit as Base } from '../tokyo/geo.js';
import { Geo } from '../cbd/geometry.js';
import { L, S, DETAIL } from './paint.js';
export { tile, mapped, dyed, light, shine, wall, pane, curtain, sign, screen, road, decal, room, size, QUAD, part, random, pick, triangulate, lin, geometry } from '../tokyo/geo.js';
export { L, S, DETAIL };
export const detail = id => part(DETAIL[id] % 4, DETAIL[id] >> 2, 4, 4, 0.006);
// With a slope: while `lean` = [x, z, dy/dx, dy/dz] is set, everything is sheared upwards along it (cars, benches and boats that
// stand on a hill).
export class Kit extends Base {
    constructor(n) { super(n); this.lean = null; }
    // A quad with two corners in one place becomes a triangle, one without area nothing.
    quad(a, b, c, d, m, uv) { const e = b[0] - a[0], f = b[1] - a[1], g = b[2] - a[2], h = d[0] - a[0], i = d[1] - a[1], j = d[2] - a[2], x = f * j - g * i, y = g * h - e * j, z = e * i - f * h; if (x * x + y * y + z * z > 1e-11) super.quad(a, b, c, d, m, uv); else uv ? this.panel(a, b, c, d, m, uv) : this.panel(a, b, c, d, m); }
    vertex(p, nx, ny, nz, u, v, m) {
        const [c, s, ox, oy, oz] = this.of.f, q = AT, l = this.of.lean, x = q[0] = ox + p[0] * c + p[2] * s, z = q[2] = oz - p[0] * s + p[2] * c; q[1] = l ? oy + p[1] + (x - l[0]) * l[2] + (z - l[1]) * l[3] : oy + p[1];
        RAW.call(this, q, nx * c + nz * s, ny, nz * c - nx * s, u, v, m);
    }
}
const AT = [0, 0, 0], RAW = Geo.prototype.vertex;
