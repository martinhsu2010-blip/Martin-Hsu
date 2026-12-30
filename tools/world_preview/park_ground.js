// T-060: the ground of Starlight Park (?park=1) as the game makes it: the island dug by every district, the park last.
// For park.js (the page), export_island.mjs --park and ../world2/park_check.mjs.
import { hillGround } from './hill_ground.js';
export async function parkGround(flag = true) {
    globalThis.__HIGHWAY = true; const [park, old] = await Promise.all(['park', 'oldtown'].map(n => import(`../../js/world2/${n}/land.js`))), base = await hillGround(true, flag ? park.joints : undefined), without = Int16Array.from(base.terrain.heights);
    const townAt = (x, z) => old.ground(x, z) - old.KERB; if (flag) park.dig(base.terrain, townAt); return { ...base, park, without, townAt };
}
