// T-032 L3-1 town placement (offline, deterministic). For each town node it scans offsets in the
// town's own frame (step 20 m, +-300 m), tries them in order of distance from the node (ties: scan
// order, a-major), and keeps the first plan that passes every TD1 rule (tools/world2/town_rules.mjs)
// and stays clear of the towns placed before it (Capeside first, then the order below). It writes
// js/world2/towns/<id>.js (definition: node, offset, template, seed, palette, specials) and
// js/world2/towns/maps.js (ids, nodes, hubs and the minimap layers of all towns).
//   node tools/world2/town_place.mjs            place and write
//   node tools/world2/town_place.mjs --check    re-plan the stored definitions; exit 1 if a file would change
//   node tools/world2/town_place.mjs --rewrite  re-plan the stored definitions and rewrite the files (no search)
// The runtime never searches: it plans the stored offset.
import { readFileSync, writeFileSync } from 'node:fs';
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
        cross: { count: 2, spacing: 45, half: 4.0, walk: 1.5, reach: 24 }, shops: 6, boats: 0, max: 45, church: 'chapel', market: false }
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
// name, junction, template, palette, special (the order is the placement order).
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
    ['West Rise', 'village', 'hill'],
    ['Southgate', 'village', 'coastal']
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

const hex = v => '0x' + v.toString(16).padStart(6, '0');
function source(def, map) {
    const pal = Object.entries(def.palette).map(([k, v]) => `        ${k}: ${Array.isArray(v) ? '[' + v.map(hex).join(', ') + ']' : hex(v)}`).join(',\n');
    const { palette, ...rest } = def;
    const body = Object.entries(rest).map(([k, v]) => `    ${/^[a-z]\w*$/i.test(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
    return `// T-032 L3-1: ${def.name} (${def.template} template). Generated by tools/world2/town_place.mjs: do not edit.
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

const isMain = import.meta.url === new URL(process.argv[1], 'file://').href;
if (isMain) {
    const rewrite = process.argv.includes('--rewrite'), check = rewrite || process.argv.includes('--check');
    const terrain = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }), H = terrain.heightAt, waterAt = createWaterData(terrain).waterAt;
    const ctx = { roads: ROADS2, heightAt: H, waterAt }, env = roadEnv(ROADS2, H, waterAt);
    const cape = planTown(CAPESIDE, ctx), capePolys = { id: CAPESIDE.id, polys: townPolys(cape) };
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
        const cands = PLACEMENT.map(([name, template, palette, special]) => {
            const out = [], why = {}, lanes = JUNCTIONS.find(j => j.id === name).roads.length;
            let tried = 0;
            for (let axis = 0; axis < lanes && out.length < 60; axis++) for (const off of offsets()) {
                tried++;
                const d = definition(name, template, palette, special, off);
                if (axis) d.axis = axis;
                let p;
                try { p = planTown(d, ctx); } catch { continue; }
                const e = Math.hypot(p.origin[0] - SPAWN[0], p.origin[1] - SPAWN[1]) < SPAWN_CLEAR ? ['hub near the spawn']
                    : checkTown(p, d, { ...env, others: [capePolys] }, true).errors;
                if (e.length) { const k = e[0].replace(/[-\d.]+/g, '#'); why[k] = (why[k] || 0) + 1; continue; }
                out.push({ name, def: d, plan: p, polys: { id: d.id, polys: townPolys(p) }, tried });
                if (out.length >= 60) break;
            }
            console.log(name, 'candidates', out.length, 'tried', tried, out.length ? '' : JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 5)));
            return out;
        });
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
            const key = a.def.id + a.def.offset + a.def.axis + '|' + b.def.id + b.def.offset + b.def.axis;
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
        const row = { name, template: def.template, axis: def.axis || 0, offset: def.offset, fromNode: +Math.hypot(...def.offset).toFixed(1),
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
