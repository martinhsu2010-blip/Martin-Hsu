// Base-specific lexical audit. Line numbers are checked against the source.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const groups = {
  declaration:[3121],
  build:[3271,3412,3413,3639,3709,3728,3730,3759,5204,5208,5610,5738,5838,5839,5856,9809,
    11136,11137,11138,11139,11150,11151,11160,11161,11162,11163,11170,11188],
  footFrame:[7534],
  vehicleFrame:[8497],
  trafficPlacement:[8395,10076],
  event:[9413,9837,10250,10443],
  fixtureOrDestination:[13886,14281,14775,15405,15412],
  comment:[14772],
  bindingOrForwarding:[12778,13796,13916,14021,14049,14060,14089,14111,14117,14182,14288,14634,
    14773,14785,14804,15138,15347,15348,15397,15411,15456,15532,15558,15577,15648,15687]
};
const rows=[];
readFileSync('index.html','utf8').split('\n').forEach((s,i)=>{
  const tokens=s.match(/\bterrainHeight\b/g)?.length;
  if(!tokens)return;
  const matches=Object.keys(groups).filter(k=>groups[k].includes(i+1));
  assert.equal(matches.length,1);
  const phase=matches[0];
  const direct=['declaration','comment'].includes(phase)?0:(s.match(/\bterrainHeight\(/g)||[]).length;
  rows.push({line:i+1,phase,tokens,direct});
});
assert.equal(rows.length,Object.values(groups).flat().length);
const sum=k=>rows.reduce((n,r)=>n+r[k],0);
console.log(JSON.stringify({lines:rows.length,tokens:sum('tokens'),direct:sum('direct'),rows},null,2));
