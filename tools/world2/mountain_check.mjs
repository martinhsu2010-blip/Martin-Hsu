// D-315: share the solver, survey and gates. Only use the spline as a reference.
import {readFileSync} from 'node:fs';
import {heightFn,bakeTerrain} from '../../js/world2/terrain.js';
import {h,GX0,GZ0,NX,NZ,GN,corridor,routes,edges,measure,curvatureAt,survey,pads,gates,accuracy,
        cert,feasible,length,mean} from './cresta_proto.mjs';
import summary from './cresta/summary.cjs';

const {heightAt}=bakeTerrain();
let nodeError=0,gridError=0,worstNode;
for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++) {
  const x=GX0+i*GN,z=GZ0+j*GN,reference=h(x,z);
  const error=Math.abs(heightFn(x,z)-reference);
  gridError=Math.max(gridError,Math.abs(heightAt(x,z)-reference));
  if(!Number.isFinite(error)) throw Error(`Invalid node ${x},${z}`);
  if(error>nodeError) { nodeError=error; worstNode=[x,z]; }
}
console.log('max node error',nodeError,worstNode,'Float32 grid',gridError);
const surveyData=survey(heightFn,pads);
const checks=[];
for(const [name,r] of Object.entries(routes)) {
  edges(r.P,heightFn);
  r.metrics=measure(r.P,heightFn,name);
  checks.push({name,accuracy:accuracy(r.P,name,heightFn,heightAt)});
}
const results=gates(surveyData,routes);
const fixture=readFileSync(new URL('./summit.json',import.meta.url),'utf8');
results.fixture=fixture.trim()===JSON.stringify(corridor)?'PASS':'FAIL';
results.nodes=Math.max(nodeError,gridError)<=.01?'PASS':'FAIL';
for(const c of checks) results[c.name+'.accuracy']=c.accuracy.pass?'PASS':'FAIL';
const metrics=Object.values(routes).map(r=>r.metrics);
summary([{feasible,length,mean},{cert},{surveyData,metrics,gates:results},...checks].map(o=>JSON.stringify(o)));
if(Object.values(results).includes('FAIL')) {
  process.exitCode=1;
  const {peakX,peakZ,worstCurve}=surveyData;
  console.error('peak reference',h(peakX,peakZ));
  if(worstCurve) console.error('curvature reference',curvatureAt(h,...worstCurve));
}
