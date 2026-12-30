// T-060: floors above the ground of the park: platforms, bridges over the lazy river, terraces. Each is a rectangle
// [x, z, half x, half z, turn, level over the ground of the park or absolute, ramp] or a disc. Filled by layout of the rides (tracks.js).
import { clamp } from './plan.js';
export const DECKS = [];      // { x, z, hx, hz, a, y, ramp, r }: y absolute; ramp: metres over which the rim rises from the ground
export function addDeck(d) { d.c = Math.cos(d.a || 0); d.s = Math.sin(d.a || 0); d.reach = d.r || Math.hypot(d.hx, d.hz); DECKS.push(d); return d; }
export function clearDecks() { DECKS.length = 0; }
export function floorOf(x, z, top, g) {
    let y = null; for (let i = 0; i < DECKS.length; i++) { const d = DECKS[i], u = x - d.x, v = z - d.z; if (Math.abs(u) > d.reach || Math.abs(v) > d.reach) continue; let e, lu = 0, lv = 0; if (d.r) e = d.r - Math.hypot(u, v); else { lu = u * d.c - v * d.s; lv = u * d.s + v * d.c; e = Math.min(d.hx - Math.abs(lu), d.hz - Math.abs(lv)); } if (e < 0) continue;
        let h = d.y; if (d.ends) { const q = (d.hx - Math.abs(lu)) / d.ends; if (q < 1) h = g + (d.y - g) * clamp(q, 0, 1); } if (h <= top && (y === null || h > y)) y = h; }
    return y;
}
