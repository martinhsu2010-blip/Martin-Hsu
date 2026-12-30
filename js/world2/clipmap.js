import { GRID } from './grid.js';

// World 2 visual grid. Coordinates are exact multiples of the 4 m bake spacing.
const NX = GRID.nx, NZ = GRID.nz, SIDE = 65, TOP = SIDE * SIDE, COUNT = TOP + 256;
const OX = -GRID.x0 / GRID.step, OZ = -GRID.z0 / GRID.step;
const unit = x => Math.min(1, Math.max(0, x));
const nodeX = x => Math.min(NX - 1, Math.max(0, Math.round(x / GRID.step) + OX));
const nodeZ = z => Math.min(NZ - 1, Math.max(0, Math.round(z / GRID.step) + OZ));

function detail(T) {
    const pixels = new Uint8Array(256 * 256 * 4);
    let seed = 1024;
    for (let i = 0; i < pixels.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        pixels[i] = pixels[i+1] = pixels[i+2] = 172 + (seed >>> 26);
        pixels[i+3] = 255;
    }
    const map = new T.DataTexture(pixels, 256, 256);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
}

function ring(T, level, map) {
    const cell = 8 << level;
    const geometry = new T.BufferGeometry();
    const data = new T.InterleavedBuffer(new Float32Array(COUNT * 9), 9);
    data.setUsage(T.DynamicDrawUsage);
    for (const [name, offset] of [['position',0], ['normal',3], ['color',6]])
        geometry.setAttribute(name, new T.InterleavedBufferAttribute(data, 3, offset));
    const uv = new T.BufferAttribute(new Float32Array(COUNT * 2), 2);
    geometry.setAttribute('uv', uv);
    const indices = [], edge = new Uint16Array(256);
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
        const a = j * SIDE + i;
        uv.setXY(a, i * cell / 32, j * cell / 32);
        // A 30-cell hole leaves one coarse cell of overlap on each side.
        if (i === 64 || j === 64 || (level && i >= 17 && i < 47 && j >= 17 && j < 47)) continue;
        indices.push(a, a+SIDE, a+1, a+1, a+SIDE, a+SIDE+1);
    }
    for (let i = 0; i < 64; i++) {
        edge[i] = i;
        edge[64+i] = 64 + i*SIDE;
        edge[128+i] = TOP-1-i;
        edge[192+i] = (64-i)*SIDE;
    }
    for (let i = 0; i < 256; i++) {
        const j = (i+1) % 256, a = edge[i], b = edge[j];
        uv.copyAt(TOP+i, uv, a);
        indices.push(a,b,TOP+i, b,TOP+j,TOP+i);
    }
    geometry.setIndex(indices);
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({
        map, vertexColors: true, polygonOffset: true, polygonOffsetUnits: level
    }));
    mesh.name = 'W2 terrain ' + level;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    // T-032 MD: build() writes the next ring straight into data.array; the GPU copy only changes
    // when publish() flags all four rings together, so no separate staging array is kept.
    return {mesh, cell, edge, data};
}

// T-032 MD: the installed terrain's Int16 levels (node height = offset + quantum * level). An
// explicit grid argument (a Float32 node array, as tools pass) is read as heights directly.
let activeGrid = null, activeQuantum = 1, activeOffset = 0;

export function meshHeightAt(gridOrX, xOrZ, maybeZ) {
    if (typeof gridOrX === 'number') return meshH(activeGrid, activeQuantum, activeOffset, gridOrX, xOrZ);
    if (gridOrX.levels) return meshH(gridOrX.levels, gridOrX.quantum, gridOrX.offset, xOrZ, maybeZ);
    return meshH(gridOrX, 1, 0, xOrZ, maybeZ);
}

// A ring-0 height source for meshHeightAt(source, x, z): the terrain's Int16 levels (a light handle,
// no Float32 copy), or its grid when it has none.
export function meshGrid(terrain) {
    return terrain.heights ? { levels: terrain.heights, quantum: terrain.quantum, offset: terrain.offset } : terrain.grid;
}

// Node heights are fround(o + s * level): the Float32 values terrain.grid decodes to (s = 1, o = 0
// for a Float32 grid), interpolated exactly as before T-032 MD.
function meshH(g, s, o, x, z) {
    const fr = Math.fround;
    const gx = Math.floor(x / 8), gz = Math.floor(z / 8);
    const u = (x - gx * 8) * 0.125, v = (z - gz * 8) * 0.125;
    let i0 = gx * 2 + OX, i1 = i0 + 2, j0 = gz * 2 + OZ, j1 = j0 + 2;
    if (i0 < 0) i0 = 0; else if (i0 > NX - 1) i0 = NX - 1;
    if (i1 < 0) i1 = 0; else if (i1 > NX - 1) i1 = NX - 1;
    if (j0 < 0) j0 = 0; else if (j0 > NZ - 1) j0 = NZ - 1;
    if (j1 < 0) j1 = 0; else if (j1 > NZ - 1) j1 = NZ - 1;
    const h00 = fr(o + s * g[j0 * NX + i0]), h10 = fr(o + s * g[j0 * NX + i1]), h01 = fr(o + s * g[j1 * NX + i0]), h11 = fr(o + s * g[j1 * NX + i1]);
    return u + v <= 1 ? h00 + u * (h10 - h00) + v * (h01 - h00)
        : (1 - u) * h01 + (1 - v) * h10 + (u + v - 1) * h11;
}

export function clipmap(T, scene, terrain) {
    const {heightAt, roadAt} = terrain;
    // Node reads go through the terrain's Int16 levels; no Float32 copy of the grid is kept.
    const grid = terrain.heights || terrain.grid, Q = terrain.heights ? terrain.quantum : 1, O = terrain.heights ? terrain.offset : 0;
    activeGrid = grid; activeQuantum = Q; activeOffset = O;
    const fr = Math.fround, node = k => fr(O + Q * grid[k]);
    const map = detail(T);
    const rings = [0,1,2,3].map(level => ring(T, level, map));
    const tints = [];
    const normal = new T.Vector3();
    const ringHeightAt = (x,z) => meshHeightAt(x,z);
    function normalAt(x,z) {
        const i = nodeX(x), j = nodeZ(z), k = j*NX+i;
        return normal.set((node(i ? k-1 : k) - node(i<NX-1 ? k+1 : k)) / 8, 1,
            (node(j ? k-NX : k) - node(j<NZ-1 ? k+NX : k)) / 8).normalize();
    }

    function surfaceAt(x,z) {
        if (roadAt && roadAt(x,z)) return "road";
        const h = heightAt(x,z);
        if (h < 0) return 'water';
        if (normalAt(x,z).y < .9025) return 'rock';
        if (h < 1.75) return 'sand'; // sand weight >= 0.5 (incl. wet-sand shore), matches the vertex colour
        return h > 105 ? 'forest' : h > 30 ? 'dryGrass' : 'grass';
    }

    function build({cell, edge, data: {array: a}}, cx, cz) {
        for (let j = 0, p = 0; j < SIDE; j++) {
            const z = cz + (j-32)*cell;
            for (let i = 0; i < SIDE; i++, p += 9) {
                const x = cx + (i-32)*cell; let h = node(nodeZ(z)*NX+nodeX(x));
                const n = normalAt(x,z);
                a[p] = x; a[p+1] = h; a[p+2] = z;
                a[p+3] = n.x; a[p+4] = n.y; a[p+5] = n.z;
                // T-059: the ground under the desert is lowered; its colour goes by the height it had.
                if (terrain.hueHeight) h = terrain.hueHeight(x, z, h);
                // Linear RGB. Steep slopes override the elevation bands at cliffs.
                const rock = unit((1-n.y-.035)*8);
                const sand = unit((2.5-h)/1.5)*(1-rock);
                const forest = unit((h-65)/80)*(1-rock-sand);
                const dry = unit((h-10)/40)*(1-rock-sand-forest);
                const grass = 1-rock-sand-forest-dry;
                let r = .17*grass+.39*dry+.32*rock+.73*sand+.12*forest;
                let g = .32*grass+.38*dry+.29*rock+.59*sand+.19*forest;
                let b = .09*grass+.13*dry+.26*rock+.34*sand+.075*forest;
                if (h >= -.8 && h <= .3) {
                    const wet = (1 - ((h - .08) / .22) ** 2);
                    if (wet > 0) {
                        const w = wet * .65 * (1 - rock);
                        r += (.38 - r) * w; g += (.30 - g) * w; b += (.17 - b) * w;
                    }
                    const surf = 1 - ((h + .24) / .56) ** 2;
                    if (surf > 0) {
                        const f = surf * .72 * (1 - .4 * rock);
                        r += (.88 - r) * f; g += (.92 - g) * f; b += (.93 - b) * f;
                    }
                }
                if (h < 0) {
                    // S2c-4: under the translucent sea the bed reads clear turquoise when shallow and is absorbed
                    // to dark blue with depth (luminance falls and blue dominates as h goes down).
                    const k = 1 - Math.exp(h / .3), deep = 1 - Math.exp(h / 2.5);
                    const tg = .26 + (.075 - .26) * deep, tb = .27 + (.19 - .27) * deep;
                    r -= r * k; g += (tg - g) * k; b += (tb - b) * k;
                }
                for (let t = 0; t < tints.length; t++) {
                    const m = tints[t], d = (x-m.x)**2+(z-m.z)**2;
                    if (d >= m.r2) continue;
                    const f = m.mix*(1-d/m.r2);
                    r += (m.color.r-r)*f; g += (m.color.g-g)*f; b += (m.color.b-b)*f;
                }
                a[p+6] = r; a[p+7] = g; a[p+8] = b;
            }
        }
        for (let i = 0; i < 256; i++) {
            const p = edge[i]*9, q = (TOP+i)*9;
            a.copyWithin(q,p,p+9);
            const slope = Math.sqrt(1/(a[p+4]**2)-1);
            a[q+1] -= Math.min(16, Math.max(2, cell*slope));
        }
    }

    // Publish together. A 64 m snap is wider than the innermost overlap.
    function publish() {
        for (let i = 0; i < 4; i++) {
            rings[i].data.needsUpdate = true;
        }
    }
    const snap = v => Math.round(v/64)*64;
    let cx, cz, next = 4;
    function prime(x,z) {
        cx = snap(x); cz = snap(z);
        for (const r of rings) build(r,cx,cz);
        publish();
        next = 4;
    }
    const stats = {level:-1, ms:0};
    function update(x,z,start) {
        stats.level = -1;
        stats.ms = 0;
        const now = performance.now();
        if (now-start > 1.5) return;
        if (next === 4) {
            if (cx === snap(x) && cz === snap(z)) return;
            cx = snap(x); cz = snap(z);
            next = 0;
        }
        stats.level = next;
        build(rings[next++],cx,cz);
        if (next === 4) publish();
        stats.ms = performance.now()-now;
    }
    function setTint(x,z,r,color,mix) {
        tints.push({x,z,r2:r*r,color:new T.Color(color),mix:unit(mix)});
        next = 0;
    }
    for (const r of rings) scene.add(r.mesh);
    return {prime, update, stats, surfaceAt, normalAt, setTint, meshHeightAt: ringHeightAt};
}
