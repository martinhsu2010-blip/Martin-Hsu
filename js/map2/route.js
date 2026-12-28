import {roadLines} from './layers.js';

const distance=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2);
function fraction(p,a,b) {
    const x=b.x-a.x,z=b.z-a.z;
    return Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z || 1)));
}
function mix(a,b,t) { return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}; }

// A neighbouring city can extend its street plan under a block. Test
// segments against the two rotated box axes and the segment normal.
function intersects(a,b,box) {
    const {x,z,c,s,w,d}=box;
    const u=a.x+b.x-2*x,v=a.z+b.z-2*z;
    const p=u*c-v*s,q=u*s+v*c;
    const dx=b.x-a.x,dz=b.z-a.z;
    const h=dx*c-dz*s,k=dx*s+dz*c;
    return Math.abs(p)<w+Math.abs(h) && Math.abs(q)<d+Math.abs(k)
        && Math.abs(p*k-q*h)<w*Math.abs(k)+d*Math.abs(h);
}
function* cellsFor(x0,z0,x1,z1) {
    for(let i=x0>>7;i<=x1>>7;i++)
        for(let j=z0>>7;j<=z1>>7;j++) yield i*128+j;
}
function store(grid,key,value) {
    if(!grid.has(key)) grid.set(key,[]);
    grid.get(key).push(value);
}

// Split true intersections, including T junctions in the middle of a long
// street. Bridges join at their mouths, never through the road underneath.
export function* buildGraph(sources) {
    const nodes=[],edges=[],points=new Map(),bins=new Map(),segments=[];
    function vertex(x,z) {
        const key=Math.round(x*1000)*1e7+Math.round(z*1000);
        let v=points.get(key);
        if(!v) {
            v={x,z,id:nodes.length,links:[]};
            points.set(key,v);
            nodes.push(v);
        }
        return v;
    }
    function split(s,r) {
        if(s.deck || r.deck || s.a===r.a || s.a===r.b || s.b===r.a || s.b===r.b) return;
        const d=s.dx*r.dz-s.dz*r.dx;
        if(Math.abs(d)<1e-8) return;
        const x=r.a.x-s.a.x,z=r.a.z-s.a.z;
        const t=(x*r.dz-z*r.dx)/d,u=(x*s.dz-z*s.dx)/d;
        if(t< -1e-7 || t>1.0000001 || u< -1e-7 || u>1.0000001) return;
        const v=vertex(s.a.x+t*s.dx,s.a.z+t*s.dz);
        v.stub=null;
        s.cuts.push(v); r.cuts.push(v);
    }
    function insert(a,b,deck,radius) {
        if(a===b) return;
        const s={a,b,dx:b.x-a.x,dz:b.z-a.z,cuts:[a,b],radius,deck,seen:null};
        segments.push(s);
        for(const v of [a,b]) v.stub=v.stub===undefined?s:null;
        for(let i=Math.floor(Math.min(a.x,b.x)/48);i<=Math.floor(Math.max(a.x,b.x)/48);i++)
            for(let j=Math.floor(Math.min(a.z,b.z)/48);j<=Math.floor(Math.max(a.z,b.z)/48);j++) {
                const key=i*512+j;
                if(!bins.has(key)) bins.set(key,[]);
                const group=bins.get(key);
                for(const r of group) if(r.seen!==s) { r.seen=s; split(s,r); }
                group.push(s);
            }
    }
    for(const row of [['island',sources],...sources.layers]) {
        for(const [line,w,,loop,,deck] of roadLines(...row)) {
            const start=vertex(...line[0]);
            let a=start;
            for(let i=1;i<line.length;i++) {
                const b=vertex(...line[i]);
                insert(a,b,deck,w/2);
                a=b;
                yield;
            }
            if(loop) insert(a,start,deck,w/2);
        }
    }
    // Rounded road ends sometimes stop at a kerb, or differ by a few cm
    // on either side of a city boundary. Join only overlapping road surfaces.
    const joins=[];
    for(const p of nodes) {
        const own=p.stub;
        if(!own) continue;
        const prev=p===own.a?own.b:own.a;
        let best=Infinity,hit;
        for(let i=Math.floor((p.x-24)/48);i<=Math.floor((p.x+24)/48);i++)
            for(let j=Math.floor((p.z-24)/48);j<=Math.floor((p.z+24)/48);j++)
                for(const s of bins.get(i*512+j) || []) {
                    if(s===own || s.a===prev || s.b===prev) continue;
                    const t=fraction(p,s.a,s.b),q=mix(s.a,s.b,t),d=distance(p,q);
                    if(d>=best || d>own.radius+s.radius || (s.deck && d>.1)) continue;
                    if(d>.1 && (p.x-prev.x)*(q.x-p.x)+(p.z-prev.z)*(q.z-p.z)<0) continue;
                    best=d; hit={s,q};
                }
        if(hit) {
            const v=vertex(hit.q.x,hit.q.z);
            hit.s.cuts.push(v);
            if(v!==p) joins.push({cuts:[p,v]});
        }
        yield;
    }
    for(const n of nodes) n.stub=null;
    const cells=new Map(),blocks=new Map();
    for(const [kind,map] of sources.layers) if(kind==='paint') {
        for(const [x,z,angle,w,d] of map.buildings) {
            const r=Math.hypot(w,d)/2,box={x,z,c:Math.cos(angle),s:Math.sin(angle),w,d};
            for(const key of cellsFor(x-r,z-r,x+r,z+r)) store(blocks,key,box);
            yield;
        }
    }
    for(const s of segments.concat(joins)) {
        const {cuts,dx,dz}=s;
        if(cuts.length>2) cuts.sort((a,b)=>(a.x-b.x)*dx+(a.z-b.z)*dz);
        for(let i=1;i<cuts.length;i++) {
            const a=cuts[i-1],b=cuts[i];
            if(a===b) continue;
            const keys=[...cellsFor(Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z))];
            if(!s.deck && keys.some(key=>blocks.get(key)?.some(box=>intersects(a,b,box)))) continue;
            const length=distance(a,b),edge={a,b};
            edges.push(edge);
            for(const key of keys) store(cells,key,edge);
            a.links.push({to:b,length});
            b.links.push({to:a,length});
        }
        yield;
    }
    return router(nodes,edges,cells);
}

// Project to edge interiors (including the same-edge case). A* uses straight
// distance as a lower bound. No temporary nodes are inserted into the graph.
function router(nodes,edges,cells) {
    const cost=new Float64Array(nodes.length),parent=new Int32Array(nodes.length);
    function snap(p) {
        let best=Infinity,hit;
        function test(group) {
            if(!group) return;
            for(const edge of group) {
                const {a,b}=edge,t=fraction(p,a,b);
                const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
                const d=(p.x-x)**2+(p.z-z)**2;
                if(d<best) { best=d; hit={x,z,edge}; }
            }
        }
        const cell=(p.x>>7)*128+(p.z>>7);
        for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) test(cells.get(cell+128*i+j));
        // Everything outside these nine cells is at least 128 m away.
        if(best>=128**2) test(edges);
        return hit;
    }
    function path(from,to) {
        const start=snap(from),end=snap(to);
        if(!start || !end) return [];
        if(start.edge===end.edge) return [start,end];
        const heap=[];
        cost.fill(Infinity);
        function visit(v,prev,g) {
            if(g>=cost[v.id]) return;
            cost[v.id]=g; parent[v.id]=prev;
            const entry={v,g,f:g+distance(v,end)};
            let i=heap.length;
            while(i && heap[(i-1)>>1].f>entry.f) {
                heap[i]=heap[(i-1)>>1];
                i=(i-1)>>1;
            }
            heap[i]=entry;
        }
        visit(start.edge.a,-1,distance(start,start.edge.a));
        visit(start.edge.b,-1,distance(start,start.edge.b));
        while(heap.length) {
            const {v,g}=heap[0],tail=heap.pop();
            if(heap.length) {
                let i=0;
                while(2*i+1<heap.length) {
                    let j=2*i+1;
                    if(j+1<heap.length && heap[j+1].f<heap[j].f) j++;
                    if(heap[j].f>=tail.f) break;
                    heap[i]=heap[j]; i=j;
                }
                heap[i]=tail;
            }
            if(g>cost[v.id]) continue;
            if(v===end.edge.a || v===end.edge.b) {
                const result=[end];
                for(let i=v.id;i!==-1;i=parent[i]) result.push(nodes[i]);
                result.push(start);
                return result.reverse();
            }
            for(const link of v.links) visit(link.to,v.id,g+link.length);
        }
        return [];
    }
    return {path,snap,nodes,edges};
}

export const metres=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
const dash=[6,6],solid=[];
export function navigation(graph,api,stats) {
    let target=null,route=null,last=-Infinity;
    function plan(from,to) {
        const begin=performance.now(),points=graph.path(from,to);
        const tail=new Float64Array(points.length);
        let length=0;
        for(let i=points.length-1;i>=0;i--) {
            length+=distance(points[i],points[i+1] || to);
            tail[i]=length;
        }
        length+=distance(from,points[0] || to);
        stats.routeMs=performance.now()-begin;
        return {points,tail,length,at:1,head:points.length?mix(points[0],points[0],0):null,
            origin:{x:from.x,z:from.z},direct:!points.length};
    }
    function track(now) {
        const wp=api.STATE.waypoint,p=api.getActivePosition();
        if(!wp) { target=route=null; return; }
        if(target!==wp) {
            target=wp; last=now;
            route=plan(p,wp);
            return;
        }
        const {points,tail,head}=route;
        // Include both dashed approaches when testing the deviation threshold.
        let best=Infinity,index=0,t=0;
        for(let i=route.at-1;i<=points.length;i++) {
            const a=points[i-1] || route.origin,b=points[i] || wp,u=fraction(p,a,b);
            const d=(a.x+(b.x-a.x)*u-p.x)**2+(a.z+(b.z-a.z)*u-p.z)**2;
            if(d<best) { best=d; index=i; t=u; }
        }
        if(best>900 && now-last>=1000) {
            last=now;
            route=plan(p,wp);
            stats.reroutes=(stats.reroutes || 0)+1;
        } else if(index===points.length) {
            route.at=points.length+1;
            route.length=distance(p,wp);
        } else if(!index) route.length=distance(p,head)+tail[0];
        else {
            const a=points[index-1],b=points[index];
            head.x=a.x+t*(b.x-a.x); head.z=a.z+t*(b.z-a.z);
            route.at=index;
            route.length=distance(p,head)+distance(head,b)+tail[index];
        }
    }
    let rounded=-1;
    function update(now) {
        track(now);
        if(!route) return;
        const m=Math.round(route.length);
        if(!route.label || m!==rounded) route.label=metres(rounded=m);
    }
    function draw(g,p,cx,cy,scale,tilt,project) {
        if(!route || !target) return;
        const {points,at,head}=route;
        g.save();
        g.lineCap=g.lineJoin='round';
        for(let pass=0;pass<2;pass++) {
            g.strokeStyle=pass?'#1f2a44':'white'; g.lineWidth=pass?5:8;
            g.setLineDash(dash);
            g.beginPath();
            g.moveTo((p.x-cx)*scale,(project(p.x,p.z)-cy)*scale*tilt);
            if(at<points.length) {
                g.lineTo((head.x-cx)*scale,(project(head.x,head.z)-cy)*scale*tilt);
                const end=points[points.length-1];
                g.moveTo((end.x-cx)*scale,(project(end.x,end.z)-cy)*scale*tilt);
            }
            g.lineTo((target.x-cx)*scale,(project(target.x,target.z)-cy)*scale*tilt);
            g.stroke();
            if(at>=points.length) continue;
            g.setLineDash(solid);
            g.beginPath();
            g.moveTo((head.x-cx)*scale,(project(head.x,head.z)-cy)*scale*tilt);
            for(let i=at;i<points.length;i++) {
                const v=points[i];
                g.lineTo((v.x-cx)*scale,(project(v.x,v.z)-cy)*scale*tilt);
            }
            g.stroke();
        }
        g.restore();
    }
    return {plan,update,draw,get current(){return route;}};
}
