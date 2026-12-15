// World-space footprints, built once. Never update a Cannon body's AABB or its transforms.
function obstacles({ WORLD, scene, parcels, lightHooks }) {
    const cells = new Map();
    const key = (x, z) => x * 4096 + z;
    function add(x, z, w, d, bottom = -Infinity, top = Infinity) {
        const box = { x, z, w: w + .16, d: d + .16, bottom, top };
        for (let i = Math.floor((x-box.w)/32); i <= (x+box.w)/32; i++)
            for (let j = Math.floor((z-box.d)/32); j <= (z+box.d)/32; j++) {
                const k = key(i,j);
                if (!cells.has(k)) cells.set(k, []);
                cells.get(k).push(box);
            }
    }
    for (const p of parcels) add(p.x, p.z, p.w/2, p.d/2);
    for (const t of lightHooks.TREES.list) add(t.x, t.z, t.scale, t.scale);
    for (const p of WORLD.props) {
        const { x, z } = p.body.initPosition;
        add(x, z, .85, .85);
    }
    const first = WORLD.suburbBodies[0];
    const pos = first.position.clone(), q = first.quaternion.clone();
    const lo = pos.clone(), hi = pos.clone();
    for (const body of first.world.bodies) {
        if (body.type !== body.constructor.STATIC) continue;
        for (let i = 0; i < body.shapes.length; i++) {
            const s = body.shapes[i];
            // Ground plane and terrain meshes support the poles.
            if (!s.halfExtents && !s.faces) continue;
            body.quaternion.vmult(body.shapeOffsets[i], pos);
            pos.vadd(body.position, pos);
            body.quaternion.mult(body.shapeOrientations[i], q);
            // Most static shapes are yaw-only boxes. Project their two axes
            // directly instead of transforming eight vertices per building.
            if (s.halfExtents && !q.x && !q.z) {
                const { x,y,z } = s.halfExtents;
                const c = Math.abs(1-2*q.y*q.y), t = Math.abs(2*q.y*q.w);
                add(pos.x,pos.z,c*x+t*z,t*x+c*z,pos.y-y,pos.y+y);
                continue;
            }
            s.calculateWorldAABB(pos, q, lo, hi);
            add((lo.x+hi.x)/2, (lo.z+hi.z)/2, (hi.x-lo.x)/2, (hi.z-lo.z)/2, lo.y, hi.y);
        }
    }
    // Original street furniture instances survive the asynchronous asset swap.
    scene.traverse(o => {
        if (!o.isInstancedMesh) return;
        const p = o.geometry.parameters;
        const radius = p?.width === 1.8 && p.height === .12 ? 1 :
            p?.radiusTop === .3 && p.height === .9 ? .35 :
            p?.radiusTop === .11 && p.height === 5.2 ? .25 : 0;
        if (!radius) return;
        const a = o.instanceMatrix.array;
        for (let i = 0; i < o.count*16; i += 16) add(a[i+12], a[i+14], radius, radius);
    });
    return (x,z,y) => cells.get(key(Math.floor(x/32), Math.floor(z/32)))?.some(b =>
        Math.abs(b.x-x) < b.w && Math.abs(b.z-z) < b.d && b.bottom < y+6.7 && b.top > y+.02);
}

export function catalog(ctx) {
    const { ROAD_NET: r, lightHooks: h, lite, cityDistrict } = ctx;
    const blocked = obstacles(ctx), limit = lite ? 900 : 1500;
    const end = x => x < -340 ? r.hillAveZ : r.avenueZ;
    const start = r.pavedCrossWest;
    const sides = [-1, 1], lamps = [];
    const curves = [...r.ribbons, ...r.terrainRoads];
    // Spatial index avoids a full switchback scan for every curb candidate.
    const segments = new Map();
    for (const road of curves) {
        const w = road.half + .18;
        for (let i = 1; i < road.pts.length; i++) {
            const a = road.pts[i-1], b = road.pts[i];
            const seg = { a, u: b.x-a.x, v: b.z-a.z, w };
            for (let ix = Math.floor((Math.min(a.x,b.x)-w)/32); ix <= (Math.max(a.x,b.x)+w)/32; ix++)
                for (let iz = Math.floor((Math.min(a.z,b.z)-w)/32); iz <= (Math.max(a.z,b.z)+w)/32; iz++) {
                    const key = ix*4096+iz;
                    if (!segments.has(key)) segments.set(key,[]);
                    segments.get(key).push(seg);
                }
        }
    }
    function clear(x, z) {
        for (const a of r.avenuesX) {
            if (z < -r.avenueZ || z > end(a)) continue;
            const d = Math.abs(x-a);
            if (d < 12.16 || (d > 12.84 && d < 16.16)) return false;
        }
        for (const c of r.crossZ)
            if (x >= start(c) && x <= r.pavedCrossEast && Math.abs(z-c) < 13.86) return false;
        for (const b of r.roundabouts) if (Math.hypot(x-b.x,z-b.z) < b.rOut+.2) return false;
        const list = segments.get(Math.floor(x/32)*4096+Math.floor(z/32));
        if (list) for (const { a,u,v,w } of list) {
            const dx = x-a.x, dz = z-a.z;
            const t = Math.min(1,Math.max(0,(dx*u+dz*v)/(u*u+v*v || 1)));
            if ((dx-u*t)**2+(dz-v*t)**2 < w*w) return false;
        }
        return true;
    }
    const occupied = new Map();
    function place(id, x, z, dx, dz, slope = false, corner = false) {
        if (!clear(x,z)) return false;
        const y = slope ? h.terrainHeight(x,z) : .18;
        if (blocked(x,z,y)) return false;
        const cell = Math.floor(x/16)*4096+Math.floor(z/16);
        for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
            const nearby = occupied.get(cell+u*4096+v);
            if (!nearby) continue;
            for (const p of nearby) {
                const min = p.corner && !corner ? 12 : 3;
                if ((x-p.x)**2+(z-p.z)**2 < min*min) return false;
            }
        }
        const district = cityDistrict(x,z);
        const color = slope ? 0xffe8cb : x >= 110 ? 0xffc48a :
            district === 'OLD' ? 0xffa644 : district === 'CBD' ? 0xb6deff : 0xffe0be;
        const lamp = { id, x, y, z, dx, dz, color, slope, corner, cell, distance: Infinity };
        lamps.push(lamp);
        if (!occupied.has(cell)) occupied.set(cell,[]);
        occupied.get(cell).push(lamp);
        return true;
    }
    for (const a of r.avenuesX) for (const c of r.crossZ) {
        if (a < start(c) || c > end(a) || r.roundabouts.some(b => b.x === a && b.z === c)) continue;
        for (const i of sides) for (const j of sides) {
            const id = 'corner/'+[a,c,i,j].join('/');
            const x = a+i*12.5, z = c+j*14.15;
            let ok = false;
            for (let d = 0; d <= 55 && !ok; d += .25) {
                ok = place(id,x,z+j*d,-i,0,false,true) ||
                    place(id,x+i*d,z,0,-j,false,true);
            }
            if (!ok) throw Error('No clear curb for '+id);
        }
    }
    const corners = lamps.length;
    let scale = 1;
    do {
        while (lamps.length > corners) occupied.get(lamps.pop().cell).pop();
        for (const i of sides) {
            for (const a of r.avenuesX) {
                let n = 0;
                for (let z = -r.avenueZ; z <= end(a); z += (lite ? 50 : 40)*scale)
                    place('avenue/'+[a,i,n++].join('/'),a+i*12.5,z,-i,0);
            }
            for (const c of r.crossZ) {
                let n = 0;
                for (let x = start(c); x <= r.pavedCrossEast; x += (lite ? 40 : 30)*scale)
                    place('cross/'+[c,i,n++].join('/'),x,c+i*14.15,0,-i);
            }
        }
        for (const b of r.roundabouts) {
            const radius = b.rOut+.65, count = Math.ceil(2*Math.PI*radius/(45*scale));
            for (let i = 0; i < count; i++) {
                const angle = (i+.5)*2*Math.PI/count, u = Math.cos(angle), v = Math.sin(angle);
                place('circle/'+i,b.x+radius*u,b.z+radius*v,-u,-v);
            }
        }
        for (const [k,road] of curves.entries()) {
            const hill = road === r.hillRoad, slope = k >= r.ribbons.length;
            const step = (hill ? 60 : slope ? 40 : 45)*scale;
            const pts = road.pts;
            let next = step/2, length = 0, n = 0;
            for (let i = 1; i < pts.length; i++) {
                const a = pts[i-1], u = pts[i].x-a.x, v = pts[i].z-a.z, l = Math.hypot(u,v);
                if (l && next <= length+l) {
                    const t = (next-length)/l, x = a.x+t*u, z = a.z+t*v;
                    const side = hill ? Math.sign((r.hill.cx-x)*v-(r.hill.cz-z)*u) || 1 : 1;
                    const dx = side*v/l, dz = -side*u/l, offset = road.half+.65;
                    place('curve/'+k+'/'+n++,x+offset*dx,z+offset*dz,-dx,-dz,slope);
                    next += step;
                }
                length += l;
            }
        }
        if (lamps.length <= limit) break;
        scale *= 1.1;
        console.info('[T-031] widening all lamp spacing', scale);
    } while (true);
    return lamps;
}
