import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const palettes = {
    CBD: [.55,.78,1], HOTEL: [1,.88,.79], OLD: [.92,.54,.34], MID: [.87,.92,.76]
};
const styles = {
    A1: [4,1], A2: [3.6,0], A3: [3.6,5], A4: [4,4], A5: [3.2,3],
    B1: [3.4,0], B2: [3.6,4], B3: [3.8,2], B4: [3.6,5], B5: [3.2,3]
};
const cos = [1,0,-1,0], sin = [0,1,0,-1];

// One permanently sized dynamic buffer per material. No allocation per bay.
// Upload the used prefix only, and only when the membership changes.
function pool(material, layer, capacity) {
    const geometry = new THREE.BufferGeometry();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.layers.set(layer);
    mesh.userData.noBatch = mesh.userData.t025 = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = mesh.visible = false;
    const pos = new Float32Array(capacity*3), color = new Uint8Array(capacity*3);
    const normal = new Int8Array(capacity*3), indices = new Uint32Array(capacity*2);
    geometry.setAttribute('position', new THREE.BufferAttribute(pos,3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color,3,true));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal,3,true));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    const attributes = [...Object.values(geometry.attributes),geometry.index];
    for (const a of attributes) a.setUsage(THREE.DynamicDrawUsage);
    let vertices = 0, count = 0;
    function put(part, b, side, u, y, depth, sx=1, sy=1, sz=1, surround=false, tint=null) {
        const {p,n,rgb,index} = part, c = cos[side], s = sin[side];
        const red = tint ? tint[0] : 1, green = tint ? tint[1] : 1, blue = tint ? tint[2] : 1;
        if (vertices+p.length/3 > capacity || count+index.length > indices.length)
            throw Error('T-025 pool capacity '+capacity);
        for (let i=0, j=vertices*3; i<p.length; i+=3,j+=3) {
            // Only the outside edges of a surround stretch to the bay width.
            const x = u+p[i]*(surround && Math.abs(p[i])<1.79 ? 1 : sx), z = depth+p[i+2]*sz;
            pos[j] = b.x+c*x+s*z;
            pos[j+1] = y+p[i+1]*sy;
            pos[j+2] = b.z-s*x+c*z;
            normal[j] = c*n[i]+s*n[i+2];
            normal[j+1] = n[i+1];
            normal[j+2] = -s*n[i]+c*n[i+2];
            color[j] = rgb[i]*red;
            color[j+1] = rgb[i+1]*green;
            color[j+2] = rgb[i+2]*blue;
        }
        for (let k=0; k<index.length; k++) indices[count++] = vertices+index[k];
        vertices += p.length/3;
    }
    function flush() {
        mesh.visible = count>0;
        geometry.setDrawRange(0,count);
        if (count) for (const a of attributes) {
            a.clearUpdateRanges();
            a.addUpdateRange(0,a===geometry.index ? count : vertices*3);
            a.needsUpdate = true;
        }
        count = vertices = 0;
    }
    return { mesh, put, flush };
}

function layout(b, variant, {parcels,roadNear,sites}) {
    const [nominal,style] = styles[b.t];
    const front = (Math.round(b.ry*2/Math.PI)+4)%4;
    const faces = [];
    for (let side=0; side<4; side++) {
        const width = side%2 ? b.d : b.w, depth = (side%2 ? b.w : b.d)/2;
        let bays = Math.round(width/nominal);
        // For narrow infill use a 3.0 or 4.2 m module instead of stretching the opening.
        if (width/bays < 2.8) bays--;
        const step = width/bays;
        const bayW = THREE.MathUtils.clamp(step,3,4.2);
        if (Math.abs(step/bayW-1)>.15) throw Error('bay fit');
        faces.push({width,depth,bays,step,bayW});
    }
    // Reserve the whole projection envelope before placing any street furniture.
    const {width,depth} = faces[front], dx = sin[front], dz = cos[front];
    const x = b.x+dx*(depth+.72), z = b.z+dz*(depth+.72);
    const w = dx ? .72 : width/2, d = dz ? .72 : width/2;
    let clear = !parcels.some(q=>q!==b && Math.abs(q.x-x)<q.w/2+w && Math.abs(q.z-z)<q.d/2+d)
        && !sites.some(f=>x+w>=f.minX && x-w<=f.maxX && z+d>=f.minZ && z-d<=f.maxZ);
    for (let u=-width/2; clear && u<=width/2+.5; u+=.5)
        clear = roadNear(x+dx*.72+dz*u,z+dz*.72-dx*u).d>1.5;
    const hue = palettes[b.district] || palettes.MID;
    const tint = hue.map((v,i)=>v*(1-.09*((variant+i)%4)));
    return { b, variant, front, faces, clear, tint, style, distance:Infinity };
}

function assemble(row, parts, pools) {
    const {b,variant:v,front,faces,clear,tint,style,crown} = row;
    const [wall,glass,light,prop,card] = pools;
    const bay = 'Bay'+((style+v)%6), shop = 'Shop'+v;
    const balcony = 'Balcony'+(v%3);
    const garage = b.t==='B3', tower = b.t==='A1' || b.t==='A4';
    const base = 4.5, upper = base+3.3, height = b.h-upper;
    const floors = Math.max(1,Math.round(height/(tower?3.9:3.3))), floor = height/floors;
    for (let side=0; side<4; side++) {
        const {width,depth,bays,step} = faces[side], street = side===front;
        wall.put(parts.Corner,b,side,width/2-.066,0,depth-.066,1,b.h);
        for (let j=0; j<bays; j++) {
            const u = (j+.5)*step-width/2;
            const door = street && j===Math.floor(bays/2);
            wall.put(parts[shop+'Wall'],b,side,u,0,depth,step/3.6,1,1,true,tint);
            wall.put(parts[shop+'Frame'],b,side,u,0,depth);
            glass.put(parts[shop+'Glass'],b,side,u,0,depth);
            if (door) {
                prop.put(parts.Door,b,side,u,0,depth);
                prop.put(parts.Portal,b,side,u,0,depth);
            }
            if (street && clear) {
                if (door) prop.put(parts.Porch,b,side,u,0,depth);
                prop.put(parts['Shade'+v],b,side,u,0,depth);
            }
            light.put(parts.Light,b,side,u,3.94,depth+.012,step-.24,.13);
            wall.put(parts[bay+'Wall'],b,side,u,base,depth,step/3.6,1,1,true,tint);
            wall.put(parts[bay+'Frame'],b,side,u,base,depth);
            glass.put(parts[bay+'Glass'],b,side,u,base,depth);
            if (clear && street) wall.put(parts[bay+'Sill'],b,side,u,base,depth);
            if (clear && street && !tower && !garage && (j+v)%2===0)
                prop.put(parts[balcony],b,side,u,base,depth);
        }
        // Continuous mullions and spandrels bound each upper pane, including
        // the final storey. No wall plane runs behind the recessed windows.
        const pier = garage ? .24 : tower ? .18 : b.t==='B5' || b.t==='A5' ? 1.02 : .52+.1*v;
        const band = floor*(garage ? .56 : tower ? .18 : .32);
        for (let j=0; j<=bays; j++) {
            const edge = j===0 || j===bays;
            const u = j*step-width/2+(j===0 ? pier/4 : j===bays ? -pier/4 : 0);
            wall.put(parts.Pier,b,side,u,upper,depth,edge?pier/2:pier,height,1,false,tint);
        }
        for (let k=0; k<floors; k++) {
            const y = upper+k*floor;
            wall.put(parts.Pier,b,side,0,y,depth-.004,width,band,1,false,tint);
            for (let j=0;j<bays;j++) {
                const u = (j+.5)*step-width/2;
                const pane = !garage && (j*17+k*7+v)%11<3 ? light : glass;
                pane.put(parts.Ribbon,b,side,u,y+band,depth-.025,step-pier,floor-band);
            }
        }
        card.put(parts.Card,b,side,0,0,depth-.34,width,b.h);
        wall.put(parts['Cap'+v],b,side,0,b.h,depth,width);
        if (tower) light.put(parts.Light,b,side,0,b.h+.13,depth+.01,width,.09);
    }
    wall.put(parts.Deck,b,0,0,b.h,0,b.w,1,b.d);
    if (!b.noRoof) {
        if (crown!==undefined) wall.put(parts['Crown'+crown],b,front,0,b.h,0);
        else prop.put(parts['Roof'+((v+style)%6)],b,front,0,b.h,0);
    }
}

async function load(kit, bytes) {
    const timing = kit.timing;
    // Concurrent requests share a wall-clock interval. Include worker startup
    // and queued work once, without summing overlapping task durations.
    let firstDecode;
    class TimedDecoder extends DRACOLoader {
        async decodeGeometry(...args) {
            firstDecode ??= performance.now();
            const geometry = await super.decodeGeometry(...args);
            timing.draco = performance.now() - firstDecode;
            return geometry;
        }
    }
    const decoder = new TimedDecoder().setDecoderPath('./libs/draco/').setWorkerLimit(2);
    const parts = {};
    try {
        const parseStart = performance.now();
        const { scene } = await new GLTFLoader().setDRACOLoader(decoder).parseAsync(bytes,'./assets/kit/');
        scene.traverse(m=>{
            if (!m.isMesh) return;
            const {position:p,normal:n,color} = m.geometry.attributes;
            const rgb = new Uint8Array(p.count*3);
            for (let i=0;i<p.count;i++) {
                rgb[3*i] = Math.round(255*color.getX(i));
                rgb[3*i+1] = Math.round(255*color.getY(i));
                rgb[3*i+2] = Math.round(255*color.getZ(i));
            }
            parts[m.name] = {p:p.array,n:Int8Array.from(n.array,x=>Math.round(x*127)),rgb,index:m.geometry.index.array};
            kit.counts[m.name] = [p.count,m.geometry.index.count/3];
            m.material.dispose();
            m.geometry.dispose();
        });
        timing.parse = performance.now() - parseStart - timing.draco;
        return parts;
    } finally { decoder.dispose(); }
}

export async function attach(api, bytes) {
    const { parcels, group, lite, ranges, kit, DETAIL_LAYER } = api;
    const parts = await load(kit, bytes);
    const timing = kit.timing;
    kit.active = 0;
    kit.layout = [];
    // Only the first LOD needs this index. Preserve the released parcel order
    // for variants and the global height ranking for landmark crowns.
    let rows;
    function indexParcels() {
        const counts = {};
        rows = parcels.map((b,index)=>{
            const v = counts[b.t] || 0;
            counts[b.t] = v+1;
            return { b, index, variant:v%4, distance:Infinity, selected:false };
        });
        rows.filter(r=>r.b.t==='A1' && !r.b.noRoof).sort((a,b)=>b.b.h-a.b.h)
            .slice(0,8).forEach((r,i)=>r.crown=i);
    }
    function prepare(row) {
        const { b, variant, crown, index } = row;
        const r = ranges.get(b);
        const { faces, front, clear, tint, style } = layout(b,variant,api);
        const saved = r.position.array.slice(r.start,r.start+r.length);
        Object.assign(row,{r,saved,faces,front,clear,tint,style});
        kit.layout[index] = { variant,crown,faces,clear,front };
    }
    const scale = lite ? 1 : 2;
    function create(name, Material, options, layer, capacity) {
        const t = performance.now();
        const result = pool(new Material({vertexColors:true,...options}),layer,capacity*scale);
        timing[name] = performance.now() - t;
        return result;
    }
    const pools = [
        create('wall',THREE.MeshStandardMaterial,{},0,100000),
        create('glass',THREE.MeshStandardMaterial,{roughness:.22,metalness:.25},DETAIL_LAYER,65000),
        create('light',THREE.MeshStandardMaterial,{emissive:0xffbd77},DETAIL_LAYER,30000),
        create('prop',THREE.MeshStandardMaterial,{side:THREE.DoubleSide},DETAIL_LAYER,24000),
        create('card',THREE.MeshBasicMaterial,{},DETAIL_LAYER,400)
    ];
    const light = pools[2].mesh.material;
    for (const p of pools) group.add(p.mesh);
    function toggle({b,r,saved},on) {
        if (on) r.position.array.fill(0,r.start,r.start+r.length);
        else r.position.array.set(saved,r.start);
        r.position.needsUpdate = true;
        b.kitNear = on;
    }
    const candidates = [], byDistance = (a,b)=>a.distance-b.distance;
    const radius = lite ? 80 : 110, limit = lite ? 8 : 16;
    function update(c) {
        const cold = !rows;
        const start = cold ? performance.now() : 0;
        if (cold) indexParcels();
        candidates.length = 0;
        for (const row of rows) {
            const b = row.b, x = b.x-c.x, z = b.z-c.z, y = Math.max(0,c.y-b.h);
            row.distance = x*x+y*y+z*z;
            row.selected = false;
            if (row.distance<=radius*radius) candidates.push(row);
        }
        candidates.sort(byDistance);
        const active = Math.min(candidates.length,limit);
        for (let i=0;i<active;i++) {
            const row = candidates[i];
            if (!row.r) prepare(row);
            row.selected = true;
        }
        const prepared = cold ? performance.now() : 0;
        let changed = false;
        for (const row of rows) if (row.selected!==!!row.b.kitNear) {
            toggle(row,row.selected);
            changed = true;
        }
        kit.active = active;
        if (changed) {
            for (let i=0;i<active;i++) assemble(candidates[i],parts,pools);
            for (const p of pools) p.flush();
        }
        if (cold) kit.firstNear = { layout:prepared-start, assembly:performance.now()-prepared, active };
    }
    function dispose() {
        if (rows) for (const row of rows) if (row.b.kitNear) toggle(row,false);
        for (const {mesh} of pools) {
            group.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
    }
    return {update,dispose,light};
}
