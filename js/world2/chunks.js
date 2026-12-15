// Local vertices keep Cannon's bounding spheres centred near the chunk.
const indices=[];
for(let j=0;j<16;j++) for(let i=0;i<16;i++) {
  const a=17*j+i;
  indices.push(a,a+17,a+18,a,a+18,a+1);
}

// Cannon stores plane normals in Float32 and uses strict barycentric tests.
// Extend each face in its own plane by a few micrometres across shared edges
// so rounding cannot put a wheel ray outside both faces on a diagonal.
const faceIndices=Int16Array.from(indices,(_,i)=>i);
function overlap(points) {
  const vertices=new Float32Array(indices.length*3);
  for(let k=0;k<indices.length;k+=3) {
    for(let d=0;d<3;d++) {
      const a=points[3*indices[k]+d], b=points[3*indices[k+1]+d], c=points[3*indices[k+2]+d];
      const center=(a+b+c)/3;
      vertices[3*k+d]=a+(a-center)/65536;
      vertices[3*k+d+3]=b+(b-center)/65536;
      vertices[3*k+d+6]=c+(c-center)/65536;
    }
  }
  return vertices;
}

// Static, unscaled, axis-aligned grid. Query only intersected cell ranges
// instead of constructing an octree for 512 regularly spaced triangles.
function query(x0,z0,x1,z1,out) {
  const imin=Math.max(0,Math.ceil(x0/4+8)-1), imax=Math.min(15,Math.floor(x1/4+8));
  const jmin=Math.max(0,Math.ceil(z0/4+8)-1), jmax=Math.min(15,Math.floor(z1/4+8));
  for(let j=jmin;j<=jmax;j++) for(let i=imin;i<=imax;i++) {
    const t=(16*j+i)*2;
    out.push(t,t+1);
  }
  return out;
}
const gridIndex={
  aabbQuery({lowerBound:a,upperBound:b},out) {
    return query(a.x,a.z,b.x,b.z,out);
  },
  rayQuery({from:a,to:b},{position:p},out) {
    return query(Math.min(a.x,b.x)-p.x,Math.min(a.z,b.z)-p.z,
      Math.max(a.x,b.x)-p.x,Math.max(a.z,b.z)-p.z,out);
  }
};
const classes=new WeakMap();
function gridMesh(C,points) {
  if(!classes.has(C)) {
    let edges;
    classes.set(C,class extends C.Trimesh {
      updateTree() { this.tree=gridIndex; }
      updateEdges() {
        if(!edges) {super.updateEdges();edges=this.edges}
        this.edges=edges;
      }
    });
  }
  const Mesh=classes.get(C);
  return new Mesh(overlap(points),faceIndices);
}

export function chunk(C,heightAt,x,z,variant,material) {
  const body=new C.Body({mass:0,material});
  if(variant==='Trimesh') {
    const points=new Float32Array(17*17*3);
    const y=heightAt(x+32,z+32);
    let k=0;
    for(let j=0;j<=64;j+=4) for(let i=0;i<=64;i+=4) {
      points[k++]=i-32;
      points[k++]=heightAt(x+i,z+j)-y;
      points[k++]=j-32;
    }
    body.position.set(x+32,y,z+32);
    body.addShape(gridMesh(C,points));
  } else if(variant==='Heightfield') {
    const rows=[];
    for(let i=0;i<=64;i+=4) {
      const row=new Float32Array(17);
      for(let j=0;j<=16;j++) row[j]=heightAt(x+i,z+64-j*4);
      rows.push(row);
    }
    const field=new C.Heightfield(rows,{elementSize:4});
    // Cannon defaults to an infinite AABB. These static chunks never rotate again.
    field.calculateWorldAABB=fieldBounds;
    body.position.set(x,0,z+64);
    body.quaternion.setFromEuler(-Math.PI/2,0,0);
    body.addShape(field);
  } else throw Error('Unknown terrain collider');
  return body;
}
function fieldBounds(p,q,min,max) {
  min.set(p.x,this.minValue,p.z-64);
  max.set(p.x+64,this.maxValue,p.z);
}

function distance2(x,z,a,b) {
  return Math.max(0,Math.abs(x-a-32)-32)**2+Math.max(0,Math.abs(z-b-32)-32)**2;
}

// Call between world steps. Prime synchronously before moving a teleporting body.
// update returns false while any requested chunks are still pending.
export function stream(C,world,heightAt,profile,variant='Trimesh',material) {
  const load=profile==='DESKTOP_HIGH'?160:128, evict=load+64;
  const active=new Map();
  function occupied(a,b) {
    for(let i=0;i<world.bodies.length;i++) {
      const body=world.bodies[i];
      if(body.type===C.Body.STATIC || body.sleepState===C.Body.SLEEPING) continue;
      if(body.aabbNeedsUpdate) body.updateAABB();
      const {lowerBound:l,upperBound:u}=body.aabb;
      if(u.x>=a && l.x<=a+64 && u.z>=b && l.z<=b+64) return true;
    }
    return false;
  }
  function refresh(x,z,prime) {
    const deadline=prime?Infinity:performance.now()+3;
    if(!prime) for(let i=0;i<world.bodies.length;i++) {
      const b=world.bodies[i],p=b.position;
      if(b.type===C.Body.DYNAMIC && b.sleepState!==C.Body.SLEEPING &&
          (p.x-x)**2+(p.z-z)**2>load*load) b.sleep();
    }
    for(const [key,c] of active) {
      if(distance2(x,z,c.x,c.z)>evict*evict && !occupied(c.x,c.z)) {
        world.removeBody(c.body);
        active.delete(key);
        world.broadphase.dirty=true;
      }
    }
    for(let i=Math.ceil((x-load)/64)-1;i<=(x+load)/64;i++)
      for(let j=Math.ceil((z-load)/64)-1;j<=(z+load)/64;j++) {
        const a=i*64,b=j*64,key=i*65536+j;
        if(active.has(key)||distance2(x,z,a,b)>load*load) continue;
        if(!prime && performance.now()>=deadline) return false;
        const body=chunk(C,heightAt,a,b,variant,material);
        world.addBody(body);
        world.broadphase.dirty=true;
        active.set(key,{x:a,z:b,body});
      }
    return true;
  }
  return {load,evict,active,prime:(x,z)=>refresh(x,z,true),update:(x,z)=>refresh(x,z,false)};
}
