import {baseHeightFn} from './base.js';
import {x0,z0,nx,nz,data} from './cresta-data.js';
export {LAND,baseHeightFn} from './base.js';

const delta=new Int16Array(nx*nz);
{
  const bytes=atob(data);
  if(bytes.length!==delta.length*2) throw Error('Invalid Cresta grid');
  for(let i=0;i<delta.length;i++)
    delta[i]=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8);
}

// Catmull-Rom preserves node values and keeps slopes continuous across grid lines.
function cr(p0,p1,p2,p3,t) {
  return p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
}
function node(i,j) {
  return delta[Math.min(nz-1,Math.max(0,j))*nx+Math.min(nx-1,Math.max(0,i))];
}
function row(i,j,u) {
  return cr(node(i-1,j),node(i,j),node(i+1,j),node(i+2,j),u);
}

export function heightFn(x,z) {
  const base=baseHeightFn(x,z);
  const a=(x-x0)/4,b=(z-z0)/4;
  if(a<0||b<0||a>nx-1||b>nz-1) return base;
  const i=Math.min(nx-2,a|0),j=Math.min(nz-2,b|0);
  const u=a-i,v=b-j;
  const cm=cr(row(i,j-1,u),row(i,j,u),row(i,j+1,u),row(i,j+2,u),v);
  return Math.min(256,base+cm/100);
}

export function bakeTerrain({roads=[],junctions=[]}={}) {
  if(roads.length || junctions.length) throw new Error('S1 accepts empty road data only');
  const n=833, grid=new Float32Array(n*n);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++)
    grid[j*n+i]=heightFn(i*4-1664,j*4-1664);
  function heightAt(x,z) {
    const a=Math.min(n-1,Math.max(0,x*.25+416)), b=Math.min(n-1,Math.max(0,z*.25+416));
    const i=Math.min(n-2,a|0), j=Math.min(n-2,b|0), k=j*n+i;
    const u=a-i,v=b-j;
    return (1-v)*((1-u)*grid[k]+u*grid[k+1])+v*((1-u)*grid[k+n]+u*grid[k+n+1]);
  }
  function support(body,clearance) {
    const p=body.position, floor=heightAt(p.x,p.z)+clearance;
    if(p.y<floor) {
      p.y=floor;
      body.velocity.y=Math.max(0,body.velocity.y);
      body.aabbNeedsUpdate=true;
    }
  }
  return {grid,heightAt,support};
}
