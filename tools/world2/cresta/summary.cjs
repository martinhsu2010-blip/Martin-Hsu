// Summarizes cresta_proto.mjs output: failing gates, survey, metrics, certificate, accuracy.

function summary(L) {
for(const l of L){if(!l.startsWith("{")){if(l.trim())console.log("RAW",l.slice(0,300));continue;}let o;try{o=JSON.parse(l)}catch(e){continue}
 if(o.gates){const f=Object.entries(o.gates).filter(([k,v])=>v!=="PASS").map(([k])=>k);console.log("FAILS:",f.join(" ")||"none");
  const t=o.surveyData;console.log("survey",JSON.stringify({peak:t.peak,peakX:t.peakX,peakZ:t.peakZ,area:t.area,plateau:t.plateau,bench1:t.bench1,bench2:t.bench2,curve:t.curve,worstCurve:t.worstCurve,steps:t.steps,worst:t.worst,worstStep:t.worstStep,unchanged:t.unchanged,excess:t.excess,cliff:t.cliff,vista:t.vista,park:t.park,suburb:t.suburb,north:t.north,bleed:t.bleed}));
  for(const m of o.metrics)console.log("metric",JSON.stringify({exemptCross:m.exemptCross,worstExempt:m.worstExempt,len:m.length,grade:m.grade,avg:m.avg,left:m.left,right:m.right,padL:m.padLeft,padR:m.padRight,wall:m.wall,cross:m.cross,worstCross:m.worstCross,fall:m.fall,heading:m.heading,bends:m.bends,turns:m.turns,sin:m.sinuosity,radius:m.radius}));}
 else if(o.cert)console.log("cert",o.cert.physical,o.cert.nonempty);
 else if(o.name&&o.accuracy)console.log("acc",o.name,JSON.stringify(o.accuracy));
 else if(o.feasible!==undefined)console.log("feas",o.feasible,o.length,o.mean);
}
}
module.exports=summary;
if(require.main===module) summary(require("fs").readFileSync(process.argv[2],"utf8").split("\n"));
