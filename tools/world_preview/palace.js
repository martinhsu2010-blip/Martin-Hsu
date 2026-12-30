// T-057 stage C: the halls inside the castle (?palace=1) for island.js, from the game's own plan: the rooms as they are built for a slow
// phone, all of them, lifted out over the roofs like a doll's house. Only their insides have a face, so from above one looks into them.
const { furnish } = await import('../../js/world2/hill/palace/rooms.js'), { CELLS, ROOMS, NAMES, OX, OY, OZ } = await import('../../js/world2/hill/palace/plan.js');
const LIFT = 84, TOWER = 9, FLOOR = [0.60, 0.50, 0.36], WOOD = [0.28, 0.14, 0.06], pos = [], cs = [], names = [];
for (const id of CELLS) {
    const b = furnish(id, 2), f = new Float32Array(b.data, 0, b.n * 8), u = new Uint8Array(b.data, 0, b.n * 32), s = new Int8Array(b.data, 0, b.n * 32), I = new Uint32Array(b.data, b.n * 32, b.m), up = LIFT + (id === 'tower' || id === 'turret' ? TOWER : 0) + (['library', 'steps', 'view', 'bridge'].includes(id) ? 16 : 0);
    for (let k = 0; k < b.m; k += 3) { const T = [I[k], I[k + 1], I[k + 2]], n = [0, 1, 2].map(e => s[T[0] * 32 + 12 + e] / 127), kind = u[T[0] * 32 + 28], sort = u[T[0] * 32 + 29], light = 0.70 + 0.22 * n[1] + 0.12 * n[0] - 0.08 * n[2], gold = kind === 1 || kind === 8 && u[T[0] * 32 + 30] || kind === 14;
        for (const v of T) { pos.push(OX + f[v * 8], OY + f[v * 8 + 1] + up, OZ + f[v * 8 + 2]); cs.push(...[0, 1, 2].map(e => { const c = kind === 2 ? (sort > 3.5 && sort < 6 ? WOOD : FLOOR)[e] : gold ? [0.62, 0.42, 0.13][e] : (u[v * 32 + 16 + e] / 255) ** 2; return Math.min(1, c * light); })); } }
    const R = ROOMS[id], r = R.r ? [R.x, R.z] : [(R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2]; if (!['passage', 'steps'].includes(id)) names.push([[...new Set(NAMES[id])].reverse().join(' '), OX + r[0], OZ + r[1], OY + up + R.y1 + 3]);
}
const P = new Float32Array(pos), C = new Float32Array(cs); postMessage({ pos: P, cs: C, names, rooms: CELLS.length, base: OY + 82, triangles: P.length / 9 }, [P.buffer, C.buffer]);
