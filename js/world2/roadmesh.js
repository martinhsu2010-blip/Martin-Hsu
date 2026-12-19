// The two columns share the same 12 m repeat along the road.
function markings(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#53575b';
    ctx.fillRect(0, 0, 256, 256);
    for (const x of [0, 128]) {
        ctx.fillStyle = '#f8f7ed';
        for (const edge of [10, 116]) ctx.fillRect(x + edge, 0, 2, 256);
        if (!x) for (const lane of [36, 90]) ctx.fillRect(lane, 0, 2, 96);
        ctx.fillStyle = '#ffda79';
        if (x) ctx.fillRect(x + 62, 0, 4, 256);
        else for (const line of [61, 65]) ctx.fillRect(line, 0, 2, 256);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    map.wrapT = T.RepeatWrapping;
    return map;
}

const key = (x,z) => Math.floor(x/64)*4096 + Math.floor(z/64);

export function installRoads(T, scene, roads, profiles, junctions) {
    const platforms = new Map();
    const widths = new Map(roads.map(r=>[r.id,r.half]));
    for (const j of junctions) if (j.kind!=='merge')
        platforms.set(j.id, 2*Math.max(...j.roads.map(id=>widths.get(id)))+8);
    const map = markings(T), buckets = new Map();
    const layers = [];
    const tint = {freeway: 0xffffff, coast: 0xeee9e2, lane: 0xd5cec3, mountain: 0xddd7cd};
    for (const cls of Object.keys(tint)) {
        const tiles = new Set();
        const positions = [], colors = [], uv = [], indices = [];
        const color = new T.Color(tint[cls]);
        const column = cls === 'lane' || cls === 'mountain' ? .5 : 0;
        for (const {id,pts,half,cls:type,from,to,needsDeck} of roads) {
            if (type !== cls || needsDeck) continue;
            const ys = profiles.get(id), stations = [0];
            for (let i=1;i<pts.length;i++) {
                const [x,z]=pts[i-1], [u,v]=pts[i], dx=u-x, dz=v-z;
                const l2=dx*dx+dz*dz;
                stations.push(stations[i-1]+Math.sqrt(l2));
                const segment={x,z,dx,dz,l2,r2:half*half};
                for (let a=Math.floor((Math.min(x,u)-half)/64);a*64<=Math.max(x,u)+half;a++)
                    for (let b=Math.floor((Math.min(z,v)-half)/64);b*64<=Math.max(z,v)+half;b++) {
                        const k=a*4096+b;
                        tiles.add(k);
                        if (!buckets.has(k)) buckets.set(k,[]);
                        buckets.get(k).push(segment);
                    }
            }
            const length=stations.at(-1), count=Math.ceil(length/11.9);
            const rows=[];
            for (let i=0,j=1;i<=count;i++) {
                const s=i*length/count;
                while (j<pts.length-1 && stations[j]<s) j++;
                const t=(s-stations[j-1])/(stations[j]-stations[j-1]);
                const [x,z]=pts[j-1], [u,v]=pts[j];
                rows.push([x+(u-x)*t, z+(v-z)*t, ys[j-1]+(ys[j]-ys[j-1])*t+.04, s]);
            }
            // Duplicate the boundary row on a UV change. This leaves the
            // junction unmarked without stretching a stripe across it.
            function row(i,plain) {
                const [x,z,y,s]=rows[i], [a,b]=rows[i?i-1:i], [u,v]=rows[i<count?i+1:i];
                const scale=half/Math.hypot(u-a,v-b);
                for (const f of [-1,-.88,.88,1]) {
                    positions.push(x-(v-b)*scale*f,y,z+(u-a)*scale*f);
                    if (plain) {
                        colors.push(1,1,1);
                        uv.push(.63,.5);
                    } else {
                        const k=Math.abs(f)===1 ? .58 : 1;
                        colors.push(color.r*k,color.g*k,color.b*k);
                        uv.push(column+.25+f*.245,s/12);
                    }
                }
            }
            let previous;
            for (let i=1;i<=count;i++) {
                const mid=(rows[i-1][3]+rows[i][3])/2;
                const plain=mid<(platforms.get(from)||0) || length-mid<(platforms.get(to)||0);
                if (previous!==plain) row(i-1,plain);
                const offset=positions.length/3;
                row(i,plain);
                for (let k=offset;k<offset+3;k++) indices.push(k-4,k-3,k,k,k-3,k+1);
                previous=plain;
            }
        }
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geometry.setIndex(indices);
        const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
            map,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-2
        }));
        mesh.name='W2 road '+cls;
        scene.add(mesh);
        layers.push({mesh,tiles});
    }
    // A class-wide bounding sphere spans most of the island. Cull empty
    // neighbourhoods before uploading/drawing the merged geometry.
    let last;
    function update(x,z) {
        const tile=key(x,z);
        if (last===tile) return;
        last=tile;
        for (const {mesh,tiles} of layers) {
            mesh.visible=false;
            for (let a=-3;a<=3&&!mesh.visible;a++) for (let b=-3;b<=3;b++) {
                if (tiles.has(tile+a*4096+b)) { mesh.visible=true; break; }
            }
        }
    }
    return {update,roadAt};
    function roadAt(x,z) {
        const list=buckets.get(key(x,z));
        if (!list) return false;
        for (let i=0;i<list.length;i++) {
            const p=list[i], a=x-p.x,b=z-p.z;
            const t=Math.max(0,Math.min(1,(a*p.dx+b*p.dz)/p.l2));
            if ((a-t*p.dx)**2+(b-t*p.dz)**2<=p.r2) return true;
        }
        return false;
    }
}
