// T-039: how far the walls of every building stand inside its plot at the height of a person: measured on the full model, so
// that nobody walks into the air in front of a recessed shop. Writes js/world2/tokyo/hulls.js.   --check: only compares.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = new URL('../../js/world2/tokyo/', import.meta.url), { Kit } = await import(new URL('geo.js', R)), { loadPlan } = await import(new URL('plan.js', R)), { build } = await import(new URL('jobs.js', R));
const plan = loadPlan(), out = new Uint8Array(plan.houses.length * 4), LOW = 0.35, TOP = 1.75;
plan.houses.forEach((h, n) => {
    const g = new Kit(12000), l = new Kit(3000); l.of = g; build(g, l, { ...h, x: 0, y: 0, z: 0, ry: 0 }, 2, true);
    // Upright faces by the side they look to: how much of it is covered from each depth on.
    const bins = [0, 1, 2, 3].map(() => new Float32Array(200)), P = g.pos;
    for (let i = 0; i < g.n; i += 3) {
        const [a, b, c] = [g.i[i], g.i[i + 1], g.i[i + 2]], q = a * 4, nx = g.nor[q] / 127, nz = g.nor[q + 2] / 127, ny = g.nor[q + 1] / 127; if (Math.abs(ny) > 0.3) continue;
        const ys = [P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]], y0 = Math.max(LOW, Math.min(...ys)), y1 = Math.min(TOP, Math.max(...ys)); if (y1 - y0 < 0.5) continue;
        const x = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3, side = Math.abs(nz) > Math.abs(nx) ? nz > 0 ? 0 : 1 : nx < 0 ? 2 : 3;
        const span = side < 2 ? Math.max(P[a * 3], P[b * 3], P[c * 3]) - Math.min(P[a * 3], P[b * 3], P[c * 3]) : Math.max(P[a * 3 + 2], P[b * 3 + 2], P[c * 3 + 2]) - Math.min(P[a * 3 + 2], P[b * 3 + 2], P[c * 3 + 2]), deep = side === 0 ? -z : side === 1 ? z + h.d : side === 2 ? x + h.w / 2 : h.w / 2 - x;
        const k = Math.round(Math.max(0, deep) / 0.05); if (k < 200) bins[side][k] += span * (y1 - y0) / (TOP - LOW) * 0.5;
    }
    bins.forEach((b, s) => { const need = (s < 2 ? h.w : h.d) * 0.3; let sum = 0, k = 0; for (; k < 200; k++) { sum += b[k]; if (sum >= need) break; } out[n * 4 + s] = k < 200 && k * 0.05 < (s < 2 ? h.d : h.w) * 0.4 ? k : 0; });
});
const text = `// Written by tools/world2/tokyo_hulls.mjs. Do not edit. Front, back, left, right of every building: 5 cm units inside its plot.\nexport const HULLS = '${Buffer.from(out).toString('base64')}';\n`, file = fileURLToPath(new URL('hulls.js', R));
if (process.argv.includes('--check')) { if (fs.readFileSync(file, 'utf8') !== text) { console.error('hulls.js is not what tokyo_hulls.mjs writes'); process.exit(1); } console.log('PASS hulls are reproduced'); } else fs.writeFileSync(file, text);
for (let s = 0; s < 4; s++) { const v = Array.from({ length: plan.houses.length }, (_, i) => out[i * 4 + s] * 0.05).sort((a, b) => a - b); console.log(['front', 'back', 'left', 'right'][s], v[v.length >> 1], v[Math.floor(v.length * 0.95)], v.at(-1)); }
