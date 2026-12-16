// adaptive zigzag turtle generator
import {readFileSync} from 'node:fs';
const G=JSON.parse(readFileSync(new URL('./mfield-ze900.json',import.meta.url)));
const M=(x,z)=>{let i=(x+1480)/8,j=(z-380)/8;i=Math.min(Math.max(i,0),G[0].length-1.001);j=Math.min(Math.max(j,0),G.length-1.001);
 const i0=i|0,j0=j|0,fi=i-i0,fj=j-j0;return G[j0][i0]*(1-fi)*(1-fj)+G[j0][i0+1]*fi*(1-fj)+G[j0+1][i0]*(1-fi)*fj+G[j0+1][i0+1]*fi*fj;};
const o=JSON.parse(process.argv[2]);
const {tilt=14.5,xW=-1335,margin=12,g=0.115,padX=-1350,padZ=875,amp=12.9,c=115,xEmax=-960,y0=45,entry=[202,-94,89.1]}=o;
const D=Math.PI/180;let X=-735,Z=700,A=-1.8478,s=0;const cmd=[];
function step(ds,R){const am=A+ds/(2*R);X+=ds*Math.cos(am);Z+=ds*Math.sin(am);A+=ds/R;s+=ds;}
function arc(len,R){const n=Math.ceil(len);for(let i=0;i<n;i++)step(len/n,R);}
if(o.entryS){const {R0=-639.4,ec=115,eamp=12.9,phase=1,first=0.5}=o.entryS;const k0=1/R0,kw=2*eamp*D/ec;let sg=phase,len=ec*first;
  while(X>(o.entryS.xEnd??-905)){const k=k0+sg*kw;let L=0;while(L<len&&X>(o.entryS.xEnd??-905)){step(1,1/k);L+=1;}cmd.push(['arc',L,1/k]);sg=-sg;len=ec;}
  const lead=(A*180/Math.PI-(-195))*D*40;cmd.push(['arc',lead,-40]);arc(lead,-40);}
else if(o.circle){while(X>-905)step(1,-639.4);const lead=(A*180/Math.PI-(-195))*D*40; /* right turn to 165 */ cmd.push(['arc',lead,-40]);arc(lead,-40);}
else {arc(entry[0],1e7);arc(Math.abs(entry[1])*entry[2]*D,entry[1]);}
const s0=s;const yAt=()=>y0+g*(s-s0);
const R=c/2/(amp*D);
const save=()=>[X,Z,A,s];const load=v=>{[X,Z,A,s]=v;};
// leg: dir=-1 west, +1 east. returns when stop condition met (checked with lookahead half arc)
function leg(dir,stop){
  const st=save();let best=null;
  for(let k=2;k<=9&&!best;k++)for(let cc=95;cc<=140;cc+=1){
    load(st);const RR=cc/2/(amp*D);let sg=dir<0?1:-1;const cm=[['arc',cc/2,sg*RR]];arc(cc/2,sg*RR);
    for(let i=0;i<k-1;i++){sg=-sg;cm.push(['arc',cc,sg*RR]);arc(cc,sg*RR);}
    sg=-sg;cm.push(['arc',cc/2,sg*RR]);arc(cc/2,sg*RR);
    if(stop()){best=[cm,save()];break;}
  }
  if(!best)throw Error('leg runaway');
  cmd.push(...best[0]);load(best[1]);
}
const turn=180-2*tilt;
let legs=0;
// first heading: entry ends at 165 (west, tilt 15). generator assumes mean heading already set.
for(;legs<12;){
  // west leg
  const last=Z>padZ-120; // final leg?
  if(last){leg(-1,()=>X<=padX+20);break;}
  leg(-1,()=>X<=xW);legs++;
  cmd.push(['pin',turn,-15]);arc(15*turn*D,-15);
  // east leg: stop when lookahead M margin violated or x>=xEmax
  leg(1,()=>{ // check 60 m ahead along straight
    const y=yAt()+0.115*70, xa=X+70*Math.cos(A), za=Z+70*Math.sin(A);
    return xa>=xEmax || M(xa,za)<y+margin;});
  legs++;
  cmd.push(['pin',turn,15]);arc(15*turn*D,15);
}
console.log(JSON.stringify(cmd));
console.error('end',X.toFixed(0),Z.toFixed(0),'len',s.toFixed(0),'yEst',yAt().toFixed(0));
