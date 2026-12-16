import {baseHeightFn} from '../../../js/world2/terrain.js';
import {writeFileSync} from 'node:fs';
const {hypot,min}=Math;const K=.48;
const VC=[-1120,720];const inVista=(x,z)=>{const r=hypot(x-VC[0],z-VC[1]),a=Math.atan2(z-VC[1],x-VC[0]);return r>=410&&r<=640&&a>=.66&&a<=1.44;};
const BS=[];for(let x=-1380;x<=-905;x+=4)BS.push([x,400,baseHeightFn(x,400)]);for(let z=404;z<=+(process.env.ZE??950);z+=4)if(!inVista(-905,z))BS.push([-905,z,baseHeightFn(-905,z)]);
const out=[];for(let z=380;z<=1300;z+=8){const row=[];for(let x=-1480;x<=-880;x+=8){let m=1e9;for(const [a,b,y] of BS)m=min(m,y+K*hypot(x-a,z-b));row.push(+min(m,300).toFixed(1));}out.push(row);}
writeFileSync(new URL('./mfield-ze'+(process.env.ZE??950)+'.json',import.meta.url),JSON.stringify(out));
console.log('E boundary base z=450..950:',[450,550,650,750,850,950].map(z=>baseHeightFn(-905,z).toFixed(0)).join(' '),' N boundary x:',[-1350,-1250,-1150,-1050,-950].map(x=>baseHeightFn(x,400).toFixed(0)).join(' '));
