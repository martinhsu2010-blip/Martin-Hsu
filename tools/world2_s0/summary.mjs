// Recompute paired measurements from the saved browser captures.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = name => JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'));
const data=read('browser');
const f=(x,d=2)=>x.toFixed(d);
for (const profile of ['DESKTOP_HIGH','TABLET_MED','PHONE_LOW']) {
  const {legacy:a,prototype:b}=data[profile];
  assert.equal(a.profile,profile);
  assert.equal(b.profile,profile);
  assert.equal(b.us.length,5);
  assert.equal(b.poses.length,3);
  assert.equal(b.calls,540);
  const change=100*(b.physicsMs/a.physicsMs-1);
  const median=[...b.us].sort((x,y)=>x-y)[2];
  console.log(profile,'install ms',f(b.install),'collider ms',f(b.coll),'height us',f(median,3),
    'step ms',f(a.physicsMs,3),f(b.physicsMs,3),'change %',f(change));
  for(const sample of [a,b]) {
    console.log('bodies',sample.bodies,'vehicles',sample.vehicles,'calls',sample.calls,
      'per sim s',f(sample.calls/3),'per wall s',f(1000*sample.calls/sample.elapsedMs));
    for(const p of sample.poses) console.log(p.x,p.z,p.fps===null?'unmeasured':f(p.fps,3),p.calls,p.triangles,
      p.geometries,p.textures,f(p.heap/1048576));
  }
  for (const test of b.drive) {
    assert.ok(test.contact>0);
    console.log('grade',test.g,'travel',f(test.dz),'contacts',test.contact,'falls',test.fall,
      'snags',test.snag,'max compression',f(test.max,5));
  }
}
const calls=read('calls');
assert.deepEqual([calls.lines,calls.tokens,calls.direct],[69,81,51]);
for(const row of read('grid'))console.log(row.grid,'m error >0.15 m %',f(row.over015*100/row.n,4));
