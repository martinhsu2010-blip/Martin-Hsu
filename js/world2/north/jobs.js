// T-046: what is built for the port: geometry and pictures, each a job in steps (a worker runs them through; without one the
// main thread runs them in slices). A thing with two forms has a near one and one from a distance.
import { Mesh, buffersOf } from './geo.js';
import { plan, CRANES, GANTRIES, GATES } from './plan.js';
import * as cranes from './cranes.js';
import * as ship from './ship.js';
import * as quay from './quay.js';
import * as roads from './roads.js';
import { tree, woods } from './trees.js';
import { brush } from './brush.js';
import { containers, relief, signs, noise, light } from './paint.js';

const of = (detail, ...fns) => function* () { const g = new Mesh(detail); for (const f of fns) { f(g); yield; } return g.done(); };
const line = f => function* () { const g = new Mesh(2); yield* f(g); const v = g.done(); v.points = g.points; return v; };
export const SHAPES = {
    asphalt: of(2, roads.asphalt), ground: of(2, roads.ground, roads.walls, roads.stones), over: of(2, roads.patches), lines: of(2, roads.lines, quay.marks), overLines: of(2, roads.overLines), tree: () => tree(0), treeMid: () => tree(1), treeFar: () => tree(2), treeDot: () => tree(3), woods: line(woods), brush,
    rails: of(2, roads.rails, roads.lampPosts, roads.boards), railsFar: of(1, roads.rails, roads.lampPosts, roads.boards),
    base: of(2, quay.base), mast: of(2, quay.mast), body: of(2, cranes.body), boom: of(2, cranes.boom),
    shipA: of(2, g => ship.hull(g, 0, 0.3), ship.house), shipB: of(2, g => ship.hull(g, 0.3, 1), ship.marks, g => ship.cargoDeck(g, plan().cargo), ship.bow, ship.lines),
    shipFar: of(1, ship.hull, ship.marks, ship.house, g => ship.cargoDeck(g, plan().cargo), ship.bow, ship.lines), tug: of(2, ship.tug), tugFar: of(1, ship.tug) };
CRANES.forEach(c => { SHAPES['own' + c.id] = of(2, g => cranes.own(g, c)); SHAPES['crane' + c.id] = of(1, g => cranes.farCrane(g, c)); });
GANTRIES.forEach((c, i) => { SHAPES['gantry' + i] = of(2, g => cranes.gantry(g, c)); SHAPES['gantryFar' + i] = of(1, g => cranes.gantry(g, c)); });
GATES.forEach(c => { SHAPES['gate' + c.id] = of(2, g => quay.gate(g, c)); SHAPES['gateFar' + c.id] = of(1, g => quay.gate(g, c)); });
for (let i = 0; i < quay.SEGMENTS; i++) { SHAPES['edge' + i] = of(2, g => quay.edge(g, i)); SHAPES['edgeFar' + i] = of(1, g => quay.edge(g, i)); }

const picture = async c => c.transferToImageBitmap ? c.transferToImageBitmap() : typeof createImageBitmap === 'function' ? createImageBitmap(c) : c;
export const PICTURES = { containers, relief, signs, noise, light };
export function* run(name, args = {}) {
    if (PICTURES[name]) { const c = yield* PICTURES[name](args.size); return { picture: c }; }
    if (name === 'container0' || name === 'container1') return quay.container(+name.slice(-1));
    if (name === 'wire') return quay.mesh();
    return yield* SHAPES[name]();
}
export async function finish(v) { if (v.picture) { const p = await picture(v.picture); return { value: p, transfer: typeof ImageBitmap !== 'undefined' && p instanceof ImageBitmap ? [p] : [] }; } return { value: v, transfer: buffersOf(v).concat(v.skin ? [v.skin.buffer] : []) }; }
