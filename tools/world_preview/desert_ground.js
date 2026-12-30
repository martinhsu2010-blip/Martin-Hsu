// T-059: the ground of the desert of ?desert=1 as the game makes it: the island dug by every district, the desert last.
// For desert.js (the page), export_island.mjs --desert and ../world2/desert_check.mjs.
export async function desertGround() {
    globalThis.__DESERT = {};       // resort/plan.js then leaves the coast road north of the town to the desert, as in the game with the flag
    const { hillGround } = await import('./hill_ground.js'), at = n => import(`../../js/world2/${n}.js`), { terrain, resort } = await hillGround(true), before = Int16Array.from(terrain.heights);
    const [north, tokyo, west, roads, tokyoNet, desert] = await Promise.all(['north/land', 'tokyo/land', 'westcoast/land', 'roads', 'tokyo/net', 'desert/land'].map(at));
    const net = desert.cut(north.cut(west.cut(tokyo.cut(roads.ROADS2, roads.JUNCTIONS, roads.DECKS)), terrain), terrain);
    const others = [...net.roads.map(r => ({ id: r.id, half: r.half, pts: r.pts })), ...resort.streets.map(s => ({ id: s.n, half: s.w / 2, pts: s.p.map(p => [p[0], p[2]]) })), ...tokyoNet.streets.filter(s => s.id === 'windridge').map(s => ({ id: s.id, half: s.half0, pts: s.p }))];
    desert.dig(terrain, others, { coast: [...resort.DESERT.start, ...resort.streets.find(s => s.n === 'coastN').p], wind: [tokyoNet.streets.find(s => s.id === 'windridge'), tokyo.linkY] }); return { desert, terrain, before, others, resort, north, tokyo };
}
