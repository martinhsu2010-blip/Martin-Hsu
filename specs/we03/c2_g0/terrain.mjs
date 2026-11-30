// Claude G0 check: fixture footprints vs current terrain, Site A, beach, mutual overlap.
import fs from 'node:fs';
import { collisionHarness } from '/home/claude/martin-hsu/tools/test/collision_harness.mjs';
const d = JSON.parse(fs.readFileSync('/home/claude/martin-hsu/specs/we03/fixture_plan.json', 'utf8'));
const h = await collisionHarness();
const rows = []; let bad = [];
for (const o of d.objects) {
  const [x0, z0, x1, z1] = o.b; let mn = Infinity, mx = -Infinity;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const y = h.terrainHeight(x0 + (x1 - x0) * i / 8, z0 + (z1 - z0) * j / 8); mn = Math.min(mn, y); mx = Math.max(mx, y); }
  const ov = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const siteA = ov(o.b, d.site_a_protection), beach = ov(o.b, [225, -1100, 465, 1100]);
  rows.push({ id: o.id, span: +(mx - mn).toFixed(3), min: +mn.toFixed(3) });
  if (mx - mn > 1.5 || mn < -0.1 || siteA || beach) bad.push({ id: o.id, span: mx - mn, min: mn, siteA, beach });
}
let overlaps = 0; for (let i = 0; i < d.objects.length; i++) for (let j = i + 1; j < d.objects.length; j++) { const a = d.objects[i].b, b = d.objects[j].b; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) overlaps++; }
rows.sort((a, b) => b.span - a.span);
console.log(JSON.stringify({ objects: rows.length, maxSpan: rows[0], minHeight: Math.min(...rows.map(r => r.min)), violations: bad, overlaps }));
