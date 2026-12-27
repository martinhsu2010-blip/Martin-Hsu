// T-050 stage 2: the files of the old town, set to work on the uptown quarter. They read the plan of the town when they are
// loaded, so they come after use(); a thread that has called quarter() builds the uptown quarter only.
import { use } from '../oldtown/land.js';
import { TOWN } from './town.js';
export async function quarter() {
    use(TOWN);
    const [open, plants] = await Promise.all([import('./open.js'), import('./plants.js')]); TOWN.trees = () => plants.PLANTS;
    const [{ JOBS }, { BUILD }, own, estate, { tile }, { L }] = await Promise.all([import('../oldtown/jobs.js'), import('../oldtown/squares.js'), import('./minster.js'), import('./estate.js'), import('../oldtown/mesh.js'), import('../oldtown/paint.js')]);
    Object.assign(BUILD, open.KINDS, own.KINDS, estate.KINDS); TOWN.dress({ tile, L }, open.furnish);
    // The texture of the leaves is the quarter's own.
    JOBS.leaves = function* ({ size }) { const value = yield* plants.paintLeaves(size); return { value, transfer: [value.buffer] }; };
    // All far sectors as one mesh, and where the triangles of each lie in it.
    // Pieces of less than 0.6 square metres are left out: this mesh is seen from 80 m and more, where they are a few pixels.
    const large = ({ pos: p, index: I }) => { let n = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2]; if (Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1.2) for (let k = 0; k < 3; k++) I[n++] = I[i + k]; } return I.subarray(0, n); };
    JOBS.whole = function* ({ ids, fine }) {
        const all = []; for (const id of ids) { const p = (yield* JOBS.far({ id, fine })).value; p.index = large(p); all.push(p); yield; }
        const join = (k, T = all[0][k].constructor) => { const out = new T(all.reduce((n, p) => n + p[k].length, 0)); let at = 0; for (const p of all) { out.set(p[k], at); at += p[k].length; } return out; };
        const value = { index: join('index', Uint32Array), ranges: [] }; for (const k of ['pos', 'nor', 'col', 'tex', 'mat']) value[k] = join(k);
        let at = 0, base = 0; for (const p of all) { for (let i = 0; i < p.index.length; i++) value.index[at + i] += base; value.ranges.push([at, p.index.length]); at += p.index.length; base += p.pos.length / 3; }
        return { value, transfer: ['index', 'pos', 'nor', 'col', 'tex', 'mat'].map(k => value[k].buffer) };
    };
    // Ten thousand plants cross over to the page as three arrays: x, z, turn, size, y, colour, set.
    const plan = JOBS.plan;
    JOBS.plan = function* (args) { const r = yield* plan(args), { props } = r.value; r.transfer = [...r.transfer || []]; for (const id of ['vine', 'cypress', 'shrub']) { const data = new Float32Array(props[id].length * 7); props[id].forEach((e, i) => { for (let k = 0; k < 7; k++) data[i * 7 + k] = e[k] ?? NaN; }); props[id] = { data }; r.transfer.push(data.buffer); } return r; };
    return JOBS;
}
