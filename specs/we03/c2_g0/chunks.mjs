import fs from 'node:fs';
import { html, section } from '/home/claude/martin-hsu/tools/test/collision_harness.mjs';
const blk = section(html, '        // === WE03B-CHUNK-REGISTRY BEGIN ===', '        // === WE03B-CHUNK-REGISTRY END ===');
const api = new Function('window', `'use strict';\n${blk}\nreturn WE03B_API;`)({ __VH: {} });
const d = JSON.parse(fs.readFileSync('/home/claude/martin-hsu/specs/we03/fixture_plan.json', 'utf8'));
let ownBad = [], covBad = [];
for (const o of d.objects) {
  const b = api.boundsFromInternal(o.b);
  const own = api.computeOwnerChunk(b), cov = api.computeCoverageChunks(b);
  const exp = api.formatChunkId(o.owner_chunk_128[0], o.owner_chunk_128[1]);
  if (own.chunk_id !== exp) ownBad.push([o.id, own.chunk_id, exp]);
  const covIds = (Array.isArray(cov) ? cov : cov.chunk_ids || cov.chunks).map(c => typeof c === 'string' ? c : c.chunk_id).sort();
  const expCov = o.coverage_chunks_128.map(c => api.formatChunkId(c[0], c[1])).sort();
  if (JSON.stringify(covIds) !== JSON.stringify(expCov)) covBad.push([o.id, covIds, expCov]);
}
console.log(JSON.stringify({ n: d.objects.length, ownBad: ownBad.slice(0, 3), ownBadCount: ownBad.length, covBadCount: covBad.length, covBad: covBad.slice(0, 2) }));
