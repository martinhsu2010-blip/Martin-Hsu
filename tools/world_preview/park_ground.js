// T-060: the ground of Starlight Park (?park=1) as the game makes it: the island dug by every district, the park last.
// For park.js (the page), export_island.mjs --park and ../world2/park_check.mjs.
import { hillGround } from './hill_ground.js';
export async function parkGround(flag = true) {
    globalThis.__HIGHWAY = true; const base = await hillGround(), park = await import('../../js/world2/park/land.js'), without = Int16Array.from(base.terrain.heights);
    if (flag) park.dig(base.terrain); return { ...base, park, without };
}
