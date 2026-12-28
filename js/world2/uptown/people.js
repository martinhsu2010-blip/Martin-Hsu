// T-050 stage 2: the uptown quarter as ../people/places.js asks for it: streets with their zebras, squares, where one walks.
import { covers, bridgeAt, inside } from './land.js';
import { PATHS } from './map.js';
import { MINSTER, OUT, ROADS, STREETS as TOWN } from './land.js';
export { bridgeAt, EDGE, floorAt, inside, onRoad } from './land.js';
export { spans } from '../oldtown/land.js';
export const STREETS = [...TOWN, ...ROADS, ...OUT], SQUARES = [{ id: 'minster', x: MINSTER.x, z: MINSTER.z, r: 49 }];
export const onApron = () => false;
const near = (x, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - t * u, z - a[1] - t * v); };
// The walks of the park, its bridges, and the pavements of the park road.
export const onWalk = (x, z) => { if (inside(x, z) > 0 || covers(x, z) < 1 && !bridgeAt(x, z, -0.6)) return false; const b = bridgeAt(x, z, -0.6); if (b) return !b[0].street || Math.abs(b[2]) > b[0].street.h + 0.2; const s = ROADS[0]; for (let i = 1; i < s.line.length; i++) { const d = near(x, z, s.line[i - 1], s.line[i]); if (d < s.b - 0.3 && d > s.h + 0.2) return true; } return PATHS.some(l => l.some((p, i) => i && near(x, z, l[i - 1], p) < 1.2)); };
