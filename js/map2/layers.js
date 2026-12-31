import {left,top,width,depth,sea} from './terrain.js';

// Batch paths by style and locality. Bounds include the whole path, so a
// junction crossing a bin boundary still has round, continuous casings.
const park='#6d9885', pavement='#a5adb8', roof='#c3cad6';
export function* compile([kind,m], project) {
    const bins=new Map(), groups=Array.from({length:9},()=>[]);
    let roads=0,vertices=0;
    function path(points,order,colour,w=0,closed=false) {
        const [x,z]=points[0], key=[order,colour,w,x>>8,z>>8].join('/');
        let b=bins.get(key);
        if(!b) {
            b={p:new Path2D(),w,colour,x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity};
            groups[order].push(b);
            bins.set(key,b);
        }
        for(let i=0;i<points.length;i++) {
            const [x,z]=points[i], y=project(x,z);
            if(i) b.p.lineTo(x,y);
            else b.p.moveTo(x,y);
            b.x0=Math.min(b.x0,x); b.x1=Math.max(b.x1,x);
            b.y0=Math.min(b.y0,y); b.y1=Math.max(b.y1,y);
        }
        if(closed) b.p.closePath();
        vertices+=points.length;
    }
    function box([x,z,a,w,d],green=false) {
        const c=Math.cos(a)/2,s=Math.sin(a)/2;
        if(green) [w,d]=[d,w];
        path([[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]),green?2:6,green?park:roof,0,true);
    }
    function oval(x,z,r,d,order,colour) {
        path(Array.from({length:64},(_,i)=>[x+r*Math.cos(i*Math.PI/32),z+d*Math.sin(i*Math.PI/32)]),order,colour,0,true);
    }
    for(const [p,w,major,loop,urban] of roadLines(kind,m)) {
        if(urban) path(p,1,pavement,w+urban,loop);
        path(p,major?8:7,major?'#ece3ac':'#e6e8ec',Math.round(w*2)/2,loop);
        roads++;
        yield;
    }
    if(kind==='paint') {
        for(const g of m.greens || [m.green]) box(g,true);
        for(const b of m.buildings) { box(b); yield; }
    } else if(kind==='oldTown') {
        for(const [x,z,r] of m.greens) oval(x,z,r,r,2,park);
        for(const b of m.blocks) { path(b,6,roof,0,true); yield; }
    } else if(kind==='river') {
        path(m.water,3,sea,0,true);
        path(m.water,4,'#62b3c8',7,true);
        for(const p of m.walks) path(p,4,'#dfe3e8',4);
        path(m.island,5,park,0,true);
    } else if(kind==='island') {
        for(const d of m.decks) if(d.kind==='platform') oval(...d.pts[0].slice(0,2),d.half,d.half,5,'#ece3ac');
    } else {
        if(kind==='forest') {
            const [a,b,c,d]=m.tint.box;
            path([[a,c],[b,c],[b,d],[a,d]],0,'rgba(109,152,133,.58)',0,true);
            oval(...m.lake,3,sea);
        } else if(kind==='hill') {
            path(m.region,0,'rgba(196,132,62,.55)',0,true);
            // T-057: the castle, the squares before the cable car, its rope.
            for(const p of m.castle) path(p,3,pavement,0,true);
            for(const p of m.squares) path(p,3,pavement,0,true);
            for(const p of m.houses) path(p,6,roof,0,true);
            path(m.cable,8,'#b3342b',2);
        } else if(kind==='park') {
            // T-060: Starlight Park: lawns, water, squares and paths, the park railway, the race track, houses.
            path(m.region,0,'rgba(122,176,100,.6)',0,true);
            for(const p of m.lakes) path(p,3,sea,0,true);
            path(m.river,3,sea,11,true);
            for(const p of m.rails) path(p,4,'#8a6f58',2);
            for(const p of m.kart) path(p,4,'#7d828c',8);
            for(const p of m.squares) path(p,5,'#e9dcc0',0,true);
            for(const p of m.paths) path(p,5,'#e9dcc0',9);
            for(const p of m.rocks) path(p,6,'#b9805a',0,true);
            for(const p of m.houses) path(p,6,roof,0,true);
        }
        else for(const [p] of m.areas) path(p,3,pavement,0,true);
    }
    return {groups,roads,vertices};
}

export function paint(g,image,layers,x,y,s,tilt,w,h) {
    g.save();
    g.fillStyle=sea;
    g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);
    g.scale(s,s*tilt);
    g.translate(-x,-y);
    g.drawImage(image,left,top,width,depth);
    g.lineCap=g.lineJoin='round';
    const rx=w/(2*s)+64, ry=h/(2*s*tilt)+64;
    for(let pass=0;pass<11;pass++) {
        const order=pass<7?pass:pass<9?7:8, casing=pass===7 || pass===9;
        for(let i=0;i<layers.length;i++) {
            const list=layers[i].groups[order];
            for(let j=0;j<list.length;j++) {
                const b=list[j];
                if(b.x1<x-rx || b.x0>x+rx || b.y1<y-ry || b.y0>y+ry) continue;
                if(!b.w) {
                    g.fillStyle=b.colour; g.fill(b.p);
                    if(order===6 && s>.23) { g.lineWidth=1.2; g.strokeStyle='#8c95a8'; g.stroke(b.p); }
                } else {
                    g.strokeStyle=casing ? order===7?'#737d90':'#8f8a68' : b.colour;
                    g.lineWidth=order<7 ? b.w : Math.max(b.w,(b.w>=16?1.6:1)*Math.min(7,1.25/s))+
                        (casing?Math.min(4,1.2/s):0);
                    g.stroke(b.p);
                }
            }
        }
    }
    g.restore();
}

// Shared centre lines for both projections and navigation. Deck roads already
// carry their deck's polyline. A platform is the common end of its spokes.
export function* roadLines(kind,m) {
    if(kind==='paint') {
        for(const [x,z,u,v,r] of m.streets) yield [[[x,z],[u,v]],2*r,false,false,44];
    } else if(kind==='oldTown') {
        for(const [p,r,loop] of m.streets) yield [p,2*r,false,loop,34];
    } else if(kind==='island') {
        for(const r of m.roads) if(!r.needsDeck || r.deck)
            yield [r.pts,({freeway:24,coast:14,mountain:10})[r.cls] || 9,/freeway|coast/.test(r.cls),false,0,!!r.deck];
    } else if(m.roads) {
        for(const [c,p] of m.roads) yield [p,/high|free/.test(c)?18:11,/high|freeway|coast|port/.test(c)];
    }
}
