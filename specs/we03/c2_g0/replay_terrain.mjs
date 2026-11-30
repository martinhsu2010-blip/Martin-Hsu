import { collisionHarness } from '/home/claude/martin-hsu/tools/test/collision_harness.mjs';
const h = await collisionHarness(); const r = [];
for (const [x, z] of [[-10,1024],[200,1024],[300,1024],[400,1024],[490,1024],[0,-880],[0,880],[240,1080],[-490,-710],[-700,945],[-740,-910],[-240,-510]]) r.push([x, z, +h.terrainHeight(x, z).toFixed(2)]);
console.log(JSON.stringify(r));
