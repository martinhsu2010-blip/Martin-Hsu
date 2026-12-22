// T-032 L3-1 town placement (offline, deterministic). For each town node it scans offsets in the
// town's own frame (step 20 m, +-300 m), tries them in order of distance from the node (ties: scan
// order, a-major), and keeps the first plan that passes every TD1 rule (tools/world2/town_rules.mjs)
// and stays clear of the towns placed before it (Capeside first, then the order below). It writes
// js/world2/towns/<id>.js (definition: node, offset, template, seed, palette, specials) and
// js/world2/towns/maps.js (ids, nodes, hubs and the minimap layers of all towns).
//   node tools/world2/town_place.mjs            place and write
//   node tools/world2/town_place.mjs --check    re-plan the stored definitions; exit 1 if a file would change
//   node tools/world2/town_place.mjs --rewrite  re-plan the stored definitions and rewrite the files (no search)
//   node tools/world2/town_place.mjs --why "West Rise"   scan one town and count every failing rule (writes nothing)
// The runtime never searches: it plans the stored offset.
// T-032 L3-2: PLACEMENT options per town: range (scan half-width, default 300 m) and yaws (degrees the
// town frame is turned by: every template, lane axis, yaw and offset is scanned and the first
// feasible one by distance from the node wins). The scans run in worker threads (same result).
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bakeTerrain } from '../../js/world2/terrain.js';
import { createWaterData } from '../../js/world2/water.js';
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';
import { planTown, mapOf } from '../../js/world2/town.js';
import { CAPESIDE } from '../../js/world2/towns/capeside.js';
import { roadEnv, checkTown, townPolys, polyDist, RULES } from './town_rules.mjs';

// Template values: 'full' is Capeside's; 'village' the small template (D-358 facts).
export const TEMPLATES = {
    full: { main: { length: 220, half: 5.5, walk: 2.5 }, parallel: { gap: 36, half: 4.5, walk: 1.5, length: 220 },
        cross: { count: 3, spacing: 55, half: 4.0, walk: 1.5, reach: 26 }, shops: 12, boats: 3 },
    // gap 36 (not 30): with 30 no shop or house lot fits between the main and a parallel street
    // (street 8 m + setback 3 + shop 13 + clearance 3 + parallel street 6 > 30).
    village: { main: { length: 140, half: 5.5, walk: 2.5 }, parallel: { gap: 36, half: 4.5, walk: 1.5, length: 140 },
        cross: { count: 2, spacing: 45, half: 4.0, walk: 1.5, reach: 24 }, shops: 6, boats: 0, max: 45, church: 'chapel', market: false },
    // T-032 L3-2: one parallel street (north side) and one cross street, for the pockets a village does not fit.
    hamlet: { main: { length: 90, half: 5.5, walk: 2.5 }, parallel: { gap: 36, half: 4.5, walk: 1.5, length: 90, side: 1 },
        cross: { count: 1, spacing: 45, half: 4.0, walk: 1.5, reach: 24 }, shops: 3, boats: 0, max: 28, church: 'chapel', market: false }
};
const SHARED = { centre: [0, 0], join: 70, bulb: 8, lot: { front: [10, 14], deep: [16, 22], setback: [3, 5], gap: 2 },
    stream: { load: 450, unload: 650 }, green: { w: 30, d: 40 }, fenceShare: 0.35, shedShare: 0.3 };
const BASE_PAL = { trim: 0xf8f6f0, wood: 0x8a6a4a, foliage: 0x4f7a3a, trunk: 0x6b4f37, green: 0x6f9a4c, stone: 0x9a958c,
    barn: 0xa8402f, silo: 0xc9c6bd, hangar: 0xaeb6bf };
export const PALETTES = {
    coastal: { ...BASE_PAL, ...CAPESIDE.palette },
    farm: { ...BASE_PAL, walls: [0xf1dcae, 0xe8c27a, 0xd9a86a, 0xf3e6c8, 0xc9874f, 0xeed3a2, 0xf6efe0, 0xd8b98a],
        roofs: [0x9c3b2a, 0x8a3324, 0x6a5a48, 0x5a4a3c], accents: [0x2d5a3a, 0xc0392b], church: 0xf1ebdd, market: 0xd9cfb8 },
    hill: { ...BASE_PAL, walls: [0xd8d3c8, 0xc9c1b2, 0xe4ddd0, 0xbfb6a6, 0xd2cbbd, 0xe9e4da, 0xc4bdb0, 0xdcd6ca],
        roofs: [0x4d555e, 0x5b636c, 0x3f464e, 0x6b7179], accents: [0x6a2e2e, 0x3d5a73], church: 0xe2ddd2, market: 0xcfc8bb, stone: 0x8f8a80 },
    airport: { ...BASE_PAL, walls: [0xd5dbe2, 0xc3ccd6, 0xe6eaee, 0xb9c4d0, 0xdfe4ea, 0xcad3dc, 0xf0f2f4, 0xa9b6c4],
        roofs: [0x5d6670, 0x4b5560, 0x6b7179, 0x3e4650], accents: [0x2f5f9f, 0xe0a030], church: 0xeef0f2, market: 0xd0d5db, hangar: 0xb4bcc6 }
};
// name, template, palette, special, { range, yaws, fallback } (the order is the placement order).
export const PLACEMENT = [
    ['Sol Village', 'full', 'hill', 'chalet'],
    // Farmgate before Eastfield: Eastfield's nearest offset otherwise takes the only Farmgate sites.
    ['Farmgate', 'village', 'farm', 'farm'],
    ['Eastfield', 'full', 'farm'],
    ['Airport Town', 'full', 'airport', 'airport'],
    ['Plainview', 'full', 'farm'],
    ['Foothill', 'full', 'hill'],
    ['Ridgeview', 'village', 'hill'],
    ['Midvale', 'village', 'farm'],
    ['Riverside', 'village', 'coastal', 'river'],
    ['Downside', 'village', 'coastal'],
    ['Southgate', 'village', 'coastal'],
    // T-032 L3-2, after the 12 towns of L3-0/L3-1 so that their placements do not move.
    ['Northgate', 'village', 'hill', undefined, { range: 400 }],
    ['Knoll', 'hamlet', 'hill'],
    ['West Rise', 'village', 'hill', undefined, { range: 400, yaws: [0, -15, 15, -30, 30, -45, 45, -60, 60], fallback: 'hamlet' }]
];
export const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
// FNV-1a 32 of the id.
export const seedOf = id => { let h = 0x811c9dc5; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h; };

export function definition(name, template, palette, special, offset) {
    const id = slug(name), j = JUNCTIONS.find(j => j.id === name);
    const t = TEMPLATES[template];
    return { id, name, seed: seedOf(id), node: [j.x, j.z], template, ...SHARED, offset, ...structuredClone(t),
        ...(template === 'full' && special === 'airport' ? { market: false } : {}),
        ...(special ? { special } : {}), palette: { ...PALETTES[palette] } };
}

export function offsets(step = 20, range = 300) {
    const out = [];
    for (let a = -range; a <= range; a += step) for (let b = -range; b <= range; b += step) out.push([a, b]);
    return out.map((o, i) => [o, i]).sort((p, q) => Math.hypot(...p[0]) - Math.hypot(...q[0]) || p[1] - q[1]).map(p => p[0]);
}

const L32 = new Set(['Northgate', 'Knoll', 'West Rise']);
const hex = v => '0x' + v.toString(16).padStart(6, '0');
function source(def, map) {
    const pal = Object.entries(def.palette).map(([k, v]) => `        ${k}: ${Array.isArray(v) ? '[' + v.map(hex).join(', ') + ']' : hex(v)}`).join(',\n');
    const { palette, ...rest } = def;
    const body = Object.entries(rest).map(([k, v]) => `    ${/^[a-z]\w*$/i.test(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
    return `// T-032 ${L32.has(def.name) ? 'L3-2' : 'L3-1'}: ${def.name} (${def.template} template). Generated by tools/world2/town_place.mjs: do not edit.
// The offset is the first feasible one nearest the node (tools/world2/town_rules.mjs); js/world2/town.js
// plans and renders it. Minimap layer: js/world2/towns/maps.js.
export const TOWN = {
${body},
    palette: {
${pal}
    }
};
`;
}

export function hubOf(plan) { return plan.origin.map(v => Math.round(v * 100) / 100); }

function mapsSource(entries) {
    const lines = entries.map(e => `    ${JSON.stringify(e.id)}: ${JSON.stringify({ name: e.name, node: e.node, hub: e.hub, map: e.map })}`);
    return `// T-032 L3-1: the minimap layers of all towns (mapOf(planTown(def)) rounded), their nodes and hubs
// (plan origin: towns stream around it). Generated by tools/world2/town_place.mjs: do not edit.
// The object literal is plain JSON (tools/world2/town_check.py reads it).
export const MAPS = {
${lines.join(',\n')}
};
`;
}

// The World 2 spawn (js/world2/index.js): every hub stays >= 700 m from it, so startup and the
// spawn-area poses stay town-free (index.js imports a town within 650 m of its hub).
export const SPAWN = [96, 24], SPAWN_CLEAR = 700;

// One scan: a town's offsets along the given lane axes at one yaw; the feasible ones (all rules,
// Capeside as the only other town) in scan order, at most `limit`. `why` counts the candidates each
// rule rejects: the first failing rule only, or every failing rule with `all` (--why; `single`: the
// candidates that fail that rule alone).
const RULE_NAMES = [[/within 12 m of water/, 'lot within 12 m of water'], [/ bulb/, 'lot too near a bulb'], [/m from a freeway/, 'lot within 110 m of a freeway'],
    [/m from a street/, 'lot too near a street'], [/^(main|north|south|cross\d) at /, 'street within 3 m of a road edge'], [/joint|neither joined/, 'street end not joined to a lane'],
    [/^no street joins/, 'no street joins a lane road'], [/^streets not/, 'streets not one component'], [/^street grade/, 'street grade > 8 %'], [/ slope /, 'lot slope > 8 %'],
    [/^overlaps/, 'overlaps another town'], [/ apart$/, 'footprints too close'], [/^(buildings|shops|chapel|tower|market|hub|plan)\b/, null]];
const ruleOf = e => { const m = RULE_NAMES.find(([re]) => re.test(e)); return m ? m[1] || e.match(/^[a-z]+/)[0] + (e.startsWith('hub') ? ' near the spawn' : e.startsWith('plan') ? ' throws' : ' count') : 'lot within 3 m of a road edge'; };
function scan({ entry: [name, template, palette, special], axes, yaw = 0, range = 300, limit = 60, all = false }, { ctx, env, capePolys }) {
    const out = [], why = {}, single = {};
    let tried = 0;
    for (let k = 0; k < axes.length && out.length < limit; k++) for (const off of offsets(20, range)) {
        tried++;
        const d = definition(name, template, palette, special, off);
        if (axes[k]) d.axis = axes[k];
        if (yaw) d.yaw = yaw;
        let e, p;
        try { p = planTown(d, ctx); } catch { e = ['plan throws']; }
        e ||= Math.hypot(p.origin[0] - SPAWN[0], p.origin[1] - SPAWN[1]) < SPAWN_CLEAR ? ['hub near the spawn']
            : checkTown(p, d, { ...env, others: [capePolys] }, !all).errors;
        if (e.length) {
            // 'streets not one component' repeats 'no street joins a lane road' when nothing joins.
            const rules = new Set(e.map(ruleOf));
            if (rules.has('no street joins a lane road')) rules.delete('streets not one component');
            for (const r of rules) why[r] = (why[r] || 0) + 1;
            if (all && rules.size === 1) single[[...rules][0]] = (single[[...rules][0]] || 0) + 1;
            continue;
        }
        out.push({ def: d, tried });
        if (out.length >= limit) break;
    }
    return { out, why, single, tried };
}
function world() {
    const terrain = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }), H = terrain.heightAt, waterAt = createWaterData(terrain).waterAt;
    const ctx = { roads: ROADS2, heightAt: H, waterAt }, cape = planTown(CAPESIDE, ctx);
    return { ctx, env: roadEnv(ROADS2, H, waterAt), cape, capePolys: { id: CAPESIDE.id, polys: townPolys(cape) } };
}
// Runs the jobs on a pool of workers; results in job order.
function scanAll(jobs) {
    const results = new Array(jobs.length);
    let next = 0;
    return Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise((done, failed) => {
        const w = new Worker(new URL(import.meta.url), { workerData: 'scan' });
        const give = () => { if (next < jobs.length) w.postMessage([next, jobs[next++]]); else { w.terminate(); done(); } };
        w.on('message', ([i, r]) => { results[i] = r; give(); });
        w.on('error', failed);
        give();
    }))).then(() => results);
}
if (!isMainThread && workerData === 'scan') {
    const W = world();
    parentPort.on('message', ([i, job]) => parentPort.postMessage([i, scan(job, W)]));
}

const isMain = isMainThread && import.meta.url === new URL(process.argv[1], 'file://').href;
if (isMain) {
    const whyTown = process.argv.includes('--why') ? process.argv[process.argv.indexOf('--why') + 1] : null;
    const towns = whyTown ? PLACEMENT.filter(p => p[0] === whyTown) : PLACEMENT;
    const rewrite = process.argv.includes('--rewrite'), check = rewrite || process.argv.includes('--check');
    const { ctx, env, cape, capePolys } = world();
    const entries = [{ id: CAPESIDE.id, name: 'Capeside', node: CAPESIDE.node, hub: hubOf(cape), map: mapOf(cape) }];
    const files = {}, table = [], chosen = [];
    if (check) {
        for (const [name] of PLACEMENT) {
            const id = slug(name), file = `js/world2/towns/${id}.js`;
            let def;
            try { def = (await import('../../' + file)).TOWN; } catch { console.log(name, 'not placed (no file)'); continue; }
            chosen.push({ name, def, plan: planTown(def, ctx), tried: 1 });
        }
    } else {
        // 1. Candidates per town: feasible alone (all rules, Capeside as the only other town), in
        //    order of distance from the node along the best incident lane (axis 0), then along the
        //    next lanes (axes 1, 2, ...). At most 60 per town.
        //    L3-2: a town with yaws is scanned at every template x axis x yaw, merged by distance
        //    (ties: job order); its fallback template only counts when the first one has none.
        const jobs = [], jobsOf = towns.map(entry => {
            const [name, template, , , opt = {}] = entry, axes = JUNCTIONS.find(j => j.id === name).roads.map((_, k) => k), mine = [];
            const add = job => mine.push(jobs.push({ ...job, range: opt.range, all: !!whyTown }) - 1);
            if (!opt.yaws) add({ entry, axes });
            else for (const t of [template, opt.fallback].filter(Boolean)) for (const axis of axes) for (const yaw of opt.yaws)
                add({ entry: [name, t, ...entry.slice(2)], axes: [axis], yaw });
            return mine;
        });
        const results = await scanAll(jobs);
        const cands = towns.map(([name, template, , , opt = {}], n) => {
            let list = [], tried = 0;
            for (const t of [template, opt.fallback].filter(Boolean)) {
                const why = {}, single = {};
                let count = 0;
                for (const j of jobsOf[n]) if (jobs[j].entry[1] === t) {
                    list.push(...results[j].out);
                    count += results[j].tried;
                    for (const [k, v] of Object.entries(results[j].why)) why[k] = (why[k] || 0) + v;
                    for (const [k, v] of Object.entries(results[j].single)) single[k] = (single[k] || 0) + v;
                }
                tried += count;
                if (opt.yaws) list = list.map((c, i) => [c, i]).sort((a, b) => Math.hypot(...a[0].def.offset) - Math.hypot(...b[0].def.offset) || a[1] - b[1]).map(c => c[0]).slice(0, 60);
                console.log(name, t, 'candidates', list.length, 'tried', count, list.length ? '' : (whyTown ? 'every failing rule ' : 'first failing rule ') + JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1])), whyTown ? 'the only failing rule ' + JSON.stringify(single) : '');
                if (list.length || !opt.yaws) break;
            }
            return list.map(c => { const plan = planTown(c.def, ctx); return { name, def: c.def, plan, polys: { id: c.def.id, polys: townPolys(plan) }, tried: opt.yaws ? tried : c.tried }; });
        });
        if (whyTown) process.exit(0);
        // 2. In PLACEMENT order, each town takes its first candidate clear of the towns already
        //    chosen; a town with none backtracks the previous town to its next candidate (depth-first,
        //    deterministic). When the whole search fails, the town that started it is skipped
        //    (reported) and the search restarts. A town without any candidate is skipped too.
        const pick = new Array(PLACEMENT.length).fill(-1);
        let origin = -1;
        // Two candidates conflict when any of their polygons come within RULES.townGap (memoized).
        const box = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
            for (const [x, z] of P) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); } return [x0, z0, x1, z1]; };
        for (const list of cands) for (const c of list) c.boxes = c.polys.polys.map(box);
        const memo = new Map();
        const conflict = (a, b) => {
            const key = a.def.id + a.def.offset + a.def.axis + a.def.yaw + a.def.template + '|' + b.def.id + b.def.offset + b.def.axis + b.def.yaw + b.def.template;
            if (memo.has(key)) return memo.get(key);
            let hit = false;
            const g = RULES.townGap;
            for (let p = 0; p < a.boxes.length && !hit; p++) for (let q = 0; q < b.boxes.length && !hit; q++) {
                const A = a.boxes[p], B = b.boxes[q];
                if (A[0] > B[2] + g || B[0] > A[2] + g || A[1] > B[3] + g || B[1] > A[3] + g) continue;
                hit = polyDist(a.polys.polys[p], b.polys.polys[q]) < g;
            }
            memo.set(key, hit);
            return hit;
        };
        const clear = (c, upto) => { for (let j = 0; j < upto; j++) if (pick[j] >= 0 && conflict(c, cands[j][pick[j]])) return false; return true; };
        let i = 0, steps = 0;
        while (i < PLACEMENT.length && steps < 2e6) {
            steps++;
            if (!cands[i].length) { i++; continue; }
            let k = pick[i] + 1;
            while (k < cands[i].length && !clear(cands[i][k], i)) k++;
            if (k < cands[i].length) { pick[i] = k; if (i === origin) origin = -1; i++; continue; }
            pick[i] = -1;
            if (origin < 0) origin = i;
            let j = i - 1;
            while (j >= 0 && !cands[j].length) j--;
            if (j < 0) {
                console.log(PLACEMENT[origin][0], 'no candidate clear of the others: skipped');
                cands[origin] = [];
                pick.fill(-1);
                origin = -1;
                i = 0;
                continue;
            }
            i = j;
        }
        PLACEMENT.forEach((_, n) => { if (pick[n] >= 0) chosen.push(cands[n][pick[n]]); else console.log(PLACEMENT[n][0], 'NOT PLACED'); });
    }
    const placed = [capePolys];
    for (const { name, def, plan, tried } of chosen) {
        const r = checkTown(plan, def, { ...env, others: placed });
        placed.push({ id: def.id, polys: townPolys(plan) });
        entries.push({ id: def.id, name, node: def.node, hub: hubOf(plan), map: mapOf(plan) });
        files[`js/world2/towns/${def.id}.js`] = source(def, plan);
        const row = { name, template: def.template, axis: def.axis || 0, ...(def.yaw ? { yaw: def.yaw } : {}), offset: def.offset, fromNode: +Math.hypot(...def.offset).toFixed(1),
            buildings: plan.counts.buildings, shops: plan.counts.shops, tried, errors: r.errors };
        table.push(row);
        console.log(JSON.stringify(row));
    }
    files['js/world2/towns/maps.js'] = mapsSource(entries);
    let stale = 0;
    for (const [f, src] of Object.entries(files)) {
        let old = null;
        try { old = readFileSync(f, 'utf8'); } catch {}
        if (rewrite) { if (old !== src) { writeFileSync(f, src); console.log('rewrote', f); } }
        else if (check) { if (old !== src) { stale++; console.log('STALE', f); } }
        else if (old !== src) { writeFileSync(f, src); console.log('wrote', f, src.length); }
    }
    if (check) { console.log('RESULT:', stale ? 'FAIL' : 'PASS'); process.exitCode = stale ? 1 : 0; }
}
