// T-057: the ground of the mountain of ?hill=1 as the game makes it: the baked island, dug by every district, the mountain last.
// For hill.js (the page), export_island.mjs --hill and ../world2/hill_check.mjs.
export async function hillGround(flag = true, more = () => []) {
    globalThis.__VH_EAST = true; if (flag) globalThis.__HILL = true;
    const at = n => import(`../../js/world2/${n}.js`), { bakeTerrain } = await at('terrain'), { ROADS2, JUNCTIONS, DECKS } = await at('roads');
    const river = await at('river/world'), [old, bay, resort, tokyo, west, east, forest, grow, uptown, north, hill] = await Promise.all(['oldtown', 'bay', 'resort', 'tokyo', 'westcoast', 'east', 'forest', 'grow', 'uptown', 'north', 'hill'].map(n => at(n + '/land')));
    old.join([...uptown.joints(), ...more(old)]); const flags = { cbd: true, tokyo: true, west: true }, n = west.cut(tokyo.cut(ROADS2, JUNCTIONS, DECKS)), terrain = bakeTerrain({ roads: n.roads, junctions: n.junctions });
    river.dig(terrain); old.dig(terrain, n.roads); bay.dig(terrain); resort.dig(terrain); tokyo.dig(terrain, n.roads); west.dig(terrain, n.roads); east.dig(terrain, east.cut(n).roads); forest.dig(terrain, { flags, TOKYO: tokyo, WEST: west, net: n, decks: n.decks }); grow.dig(terrain); uptown.dig(terrain); north.dig(terrain, { net: forest.cut(n, flags), flags });
    const before = Int16Array.from(terrain.heights); if (flag) hill.dig(terrain, resort.highway); return { hill, terrain, before, uptown, resort };
}
