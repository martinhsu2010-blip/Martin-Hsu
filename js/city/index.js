// T-023. Visual replacement only. All base world data stays in place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const hash = (x, z, k) => { let n = (x * 73856093) ^ (z * 19349663) ^ (k * 83492791); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function assignType(b) {
    const x = Math.round(b.x), z = Math.round(b.z), r = hash(x, z, 1);
    if (!b.infill) return { CBD: 'A1', HOTEL: 'A2', OLD: 'A5' }[b.district] || (Math.round(x / 10 + z / 10) % 2 ? 'A3' : 'A4');
    if (b.h <= 12 && r < .45) return 'B1';
    if (b.district === 'CBD') return r < .12 ? 'B3' : (r < .2 ? 'B1' : 'B2');
    if (b.district === 'MID') return r < .08 ? 'B3' : (r < .14 ? 'B1' : (r < .34 ? 'B2' : 'B4'));
    return r < .12 ? 'B1' : 'B5';
}

const SHOPS = ['SUNRISE DINER', 'CORAL CAFE', 'BAYSIDE DELI', 'LIME & SALT', 'OCEAN PHARMACY', 'PIXEL RECORDS', 'SEAGULL SAVINGS', 'VERDE FLOWERS',
    'BLUE HERON BOOKS', 'MARISOL BAKERY', 'THE BARBER CO.', 'PALM LAUNDRY', 'CUBANO GRILL', 'NEON NOODLE', 'SURF & SKATE', 'VICE TAILORS',
    'LUCKY 7 MARKET', 'HARBOR HARDWARE', 'GELATO MIA', 'TACO PLAYA', 'DOWNTOWN DENTAL', 'CITY CLINIC', 'METRO OPTICS', 'MANGO JUICE',
    'BISCAYNE PIZZA', 'ART DECO GALLERY', 'SEA BREEZE HOTEL', 'THE FLAMINGO', 'ORCHID PLAZA', 'HORIZON TRUST',
    'THE PALMA THEATRE', 'CORAL MARKET HALL', 'BAYFRONT ARCADE', 'OCEAN DRIVE HOTEL'];

export async function installCity({
    WORLD, scene, camera, renderer, ROAD_NET, STATE, PROFILE, DETAIL_LAYER, sunLight,
    cityDistrict, showcaseFacadeAnisotropy, siteA
}) {
    // Needs WebGL2 and highp fragment precision (WebGL2 guarantees it); otherwise refuse before touching
    // anything, so the caller keeps the base city.
    { const cap = renderer.capabilities; if (!cap.isWebGL2 || cap.precision !== 'highp') throw Object.assign(new Error('T-023 needs WebGL2 with highp'), { t023Refused: true }); }
    const q = new URLSearchParams(location.search).get('citylite');
    const lite = q === '1' || (q !== '0' && PROFILE !== 'DESKTOP');
    const house = new URLSearchParams(location.search).get('house') === '1';
    const start = performance.now();
    while (house && siteA?.v2State === 'loading') {
        if (performance.now() - start >= 10000) throw new Error('Site A timeout');
        await new Promise(resolve => setTimeout(resolve, 16));
    }
    const sites = house && siteA ? [siteA.footprints.buildingA, siteA.footprints.buildingB] : [];
    const outsideSite = r => !sites.some(f => r.x + r.w / 2 >= f.minX && r.x - r.w / 2 <= f.maxX &&
        r.z + r.d / 2 >= f.minZ && r.z - r.d / 2 <= f.maxZ);
    // Parcels = WORLD.roofs (one entry per city building; main buildings first, then infill). WORLD.roofs
    // has no district: infill takes it from WORLD.cityInfill (same x, z), a main building from its block
    // centre (the blockX/blockZ grid of the main-building loop), exactly as the game assigned it.
    const BLOCK_X = [-510, -330, -180, -60, 55, 165], BLOCK_Z = [-660, -540, -420, -300, -180, -60, 60, 180, 300, 420, 540, 660];
    const snap = (v, a) => a.reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b, a[0]);
    const infillAt = new Map((WORLD.cityInfill || []).map(b => [b.x + ',' + b.z, b]));
    const parcels = WORLD.roofs.filter(outsideSite).map(r => r.infill
        ? { x: r.x, z: r.z, w: r.w, d: r.d, h: r.h, district: infillAt.get(r.x + ',' + r.z).district, infill: true }
        : { x: r.x, z: r.z, w: r.w, d: r.d, h: r.h, district: cityDistrict(snap(r.x, BLOCK_X), snap(r.z, BLOCK_Z)), infill: false });
    // The 4 parcels that carry the game's rooftop billboards get no roof equipment (spec s3).
    for (const r of (WORLD.roofs || []).filter(r => !r.penthouse).sort((a, b) => b.h - a.h).slice(0, 4)) for (const b of parcels) if (!b.infill && Math.abs(b.x - r.x) < 0.5 && Math.abs(b.z - r.z) < 0.5) b.noRoof = true;
    for (const b of parcels) b.t = assignType(b);

    const group = new THREE.Group();
    group.name = 'T023-city';
    group.userData.noBatch = true;

    // ---------- geometry kit (local frame: footprint centred at origin, y = 0 at ground) ----------
    let K, rnd = 1;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    const col = new THREE.Color();
    const newKit = () => ({ wall: [], glass: [], glow: [], sign: [], buf: SCR.reset() });
    // Shared scratch buffers (grown on demand) for one kit's detail vertices.
    const SCR = { cap: 0, n: 0, pos: null, nor: null, col: null, uv: null,
        reset() { this.n = 0; return this; },
        need(k) { if (this.n + k <= this.cap) return; const c = Math.max(65536, (this.n + k) * 2), g = (a, w) => { const b = new Float32Array(c * w); if (a) b.set(a.subarray(0, this.n * w)); return b; }; this.pos = g(this.pos, 3); this.nor = g(this.nor, 3); this.col = g(this.col, 3); this.uv = g(this.uv, 2); this.cap = c; },
        v(px, py, pz, nx, ny, nz, r, gg, b, u) { const i = this.n++, j = i * 3; this.pos[j] = px; this.pos[j + 1] = py; this.pos[j + 2] = pz; this.nor[j] = nx; this.nor[j + 1] = ny; this.nor[j + 2] = nz; this.col[j] = r; this.col[j + 1] = gg; this.col[j + 2] = b; this.uv[i * 2] = u; this.uv[i * 2 + 1] = 0.0625; } };
    // Detail geometry is written straight into flat arrays (one per kit); finishKit turns them into a
    // single BufferGeometry. Much faster than one three.js geometry per box.
    // Unit box (36 vertices, three.js winding) used for every detail box; tilt = rotation about x first.
    const UB = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), UP = UB.attributes.position.array, UN = UB.attributes.normal.array;
    function emitBox(x, y, z, sx, sy, sz, ry, cr, cg, cb, glowing, tilt = 0) {
        const B = K.buf, c = Math.cos(ry), sn = Math.sin(ry), ct = Math.cos(tilt), st = Math.sin(tilt), u = glowing ? 0.9375 : 0.6875;
        B.need(36);
        for (let i = 0; i < 108; i += 3) {
            let lx = UP[i] * sx, ly = UP[i + 1] * sy, lz = UP[i + 2] * sz, nx = UN[i], ny = UN[i + 1], nz = UN[i + 2];
            if (tilt) { const y1 = ly * ct - lz * st, z1 = ly * st + lz * ct; ly = y1; lz = z1; const n1 = ny * ct - nz * st, n2 = ny * st + nz * ct; ny = n1; nz = n2; }
            const wy = y + ly, ao = glowing ? 1 : 0.72 + 0.28 * Math.min(1, Math.max(0, wy / 2.5));
            B.v(x + c * lx + sn * lz, wy, z - sn * lx + c * lz, c * nx + sn * nz, ny, -sn * nx + c * nz, cr * ao, cg * ao, cb * ao, u);
        }
    }
    function finishKit() {
        const B = K.buf;
        if (B.n) {
            const g = new THREE.BufferGeometry(), n = B.n;
            g.setAttribute('position', new THREE.BufferAttribute(B.pos.slice(0, n * 3), 3));
            g.setAttribute('normal', new THREE.BufferAttribute(B.nor.slice(0, n * 3), 3));
            g.setAttribute('color', new THREE.BufferAttribute(B.col.slice(0, n * 3), 3));
            g.setAttribute('uv', new THREE.BufferAttribute(B.uv.slice(0, n * 2), 2));
            K.wall.push(g);
        }
        K.buf = null;
    }
    // facadeOnly kits skip every 3D detail but consume rand() the same way, so a later full
    // build of the same building produces identical facades and matching details.
    // Kit modes: 'full' everything as geometry (infill); 'facade' facades only; 'boxes' facades + detail
    // boxes as instance records (large buildings, at load); 'geo' only the non-box detail geometry.
    // Every mode consumes rand() identically, so all passes over one building agree.
    const skipGeo = () => K.mode === 'facade' || K.mode === 'boxes', skipBox = () => K.mode === 'facade' || K.mode === 'geo';
    function boxOut(x, y, z, sx, sy, sz, ry, glowing, tilt = 0) {
        if (y + sy / 2 > K.roofCut + 1.2) return; // billboard parcel: nothing rises > 1.2 m above the roof
        if (K.mode === 'boxes') K.sink.push(x, y, z, sx, sy, sz, ry, tilt, col.r, col.g, col.b, glowing ? 1 : 0);
        else emitBox(x, y, z, sx, sy, sz, ry, col.r, col.g, col.b, glowing, tilt);
    }
    function box(bucket, hex, x, y, z, sx, sy, sz, ry = 0, jitter) {
        if (skipBox() && (bucket === 'wall' || bucket === 'glow' || bucket === 'sign')) { rand(); return; }
        if (K.mode === 'facade') { rand(); return; }
        if (bucket === 'wall' || bucket === 'glow' || bucket === 'sign') {
            const glowing = bucket === 'glow';
            col.setHex(hex).multiplyScalar(1 + (rand() - 0.5) * (jitter === undefined ? 0.04 : jitter));
            boxOut(x, y, z, sx, sy, sz, ry || 0, glowing);
            return;
        }
    }
    function rectEdges(w, d, cx = 0, cz = 0) {
        return [
            { len: w, n: [0, 1], t: [1, 0], mid: [cx, cz + d / 2], ry: 0 },
            { len: d, n: [1, 0], t: [0, -1], mid: [cx + w / 2, cz], ry: Math.PI / 2 },
            { len: w, n: [0, -1], t: [-1, 0], mid: [cx, cz - d / 2], ry: Math.PI },
            { len: d, n: [-1, 0], t: [0, 1], mid: [cx - w / 2, cz], ry: -Math.PI / 2 },
        ];
    }
    const at = (e, u, out) => [e.mid[0] + e.t[0] * u + e.n[0] * out, e.mid[1] + e.t[1] * u + e.n[1] * out];
    function face(bucket, hex, e, u, y, out, w, h, d, jitter) { const [x, z] = at(e, u, out); box(bucket, hex, x, y, z, w, h, d, e.ry, jitter); }
    // Facade quad drawn by the shader. kind: 0 punched windows, 1 curtain wall, 2 shopfront, 3 brick, 4 parking deck.
    function facade(e, u, y0, w, h, out, kind, cellW, cellH, wallHex, winW = 0.55, winH = 0.6, flat = false) {
        if (K.mode === 'geo') { rand(); return; }
        const [x, z] = at(e, u, out);
        col.setHex(wallHex);
        K.glass.push({ x, z, y0, w, h, ry: e.ry, flat, kind, cellW, cellH, winW, winH,
            seed: Math.floor(rand() * 900), r: col.r, g: col.g, b: col.b });
    }

    // Write directly into the two final vertex buffers. No PlaneGeometry per window wall
    // and no per-parcel copy of an infill template.
    function addFacades(records) {
        const geometry = new THREE.BufferGeometry();
        const n = records.reduce((sum, r) => sum + 6 * r.quads.length, 0);
        const attribute = (name, width) => {
            const a = new THREE.BufferAttribute(new Float32Array(n * width), width);
            geometry.setAttribute(name, a);
            return a;
        };
        const position = attribute('position', 3), normal = attribute('normal', 3), uv = attribute('uv', 2);
        const size = attribute('size', 2), cell = attribute('cell', 2), win = attribute('win', 2);
        const depth = attribute('roomDepth', 1), kind = attribute('kind', 2), wall = attribute('wallc', 3);
        const districtColors = { CBD:[.79,.92,1.06], HOTEL:[1.12,.94,.91], OLD:[1.06,.84,.69], MID:[1,1,.96] };
        const corners = [[0, 1], [0, 0], [1, 1], [0, 0], [1, 0], [1, 1]];
        let i = 0;
        for (const { b, quads, G = 0, sy = 1, tint } of records) {
            const c = Math.cos(b.ry), sn = Math.sin(b.ry);
            const swap = Math.abs(sn) > 0.5;
            const sx = b.infill ? (swap ? b.d : b.w) / 10 : 1;
            const sz = b.infill ? (swap ? b.w : b.d) / 10 : 1;
            const stretch = y => y > G + 0.01 ? G + (y - G) * sy : y;
            for (const q of quads) {
                const ca = Math.cos(q.ry), sa = Math.sin(q.ry);
                const bottom = stretch(q.y0), height = q.flat ? q.h : stretch(q.y0 + q.h) - bottom;
                for (const [u, v] of corners) {
                    const dx = (u - 0.5) * q.w;
                    const x = (q.x + ca * dx) * sx;
                    const z = (q.z - sa * dx - (q.flat ? (v - 0.5) * q.h : 0)) * sz;
                    position.setXYZ(i, b.x + c*x + sn*z, bottom + (q.flat ? 0 : height*v), b.z - sn*x + c*z);
                    if (q.flat) normal.setXYZ(i, 0, 1, 0);
                    else normal.setXYZ(i, c*sa + sn*ca, 0, c*ca - sn*sa);
                    uv.setXY(i, u, v);
                    const across = Math.abs(c*sa + sn*ca) > .5;
                    const span = across ? b.d : b.w;
                    size.setXY(i, q.flat ? q.w : span, height);
                    depth.setX(i, Math.min(q.kind===4 ? 6 : q.kind===2 ? 5 : 3.6, (across ? b.w : b.d)-.5));
                    cell.setXY(i, q.cellW, q.cellH * height / q.h);
                    win.setXY(i, q.winW, q.winH);
                    kind.setXY(i, q.kind, (q.seed+seedOf(b))%900);
                    const districtTint = districtColors[b.district];
                    const shade=.82+.18*((b.palette*37)%211)/210;
                    wall.setXYZ(i, q.r*districtTint[0]*shade*(tint?.r??1), q.g*districtTint[1]*(tint?.g??1), q.b*districtTint[2]*(tint?.b??1));
                    i++;
                }
            }
        }
        addMesh([geometry], facadeMat);
        records.length = 0;
    }
    const SIGN_COLS = 4, SIGN_ROWS = 9; // last cell is plain white for glowing parts
    function sign(e, u, y, out, w, idx) {
        if (skipGeo()) return;
        const h = w / 5.2;
        if (y + h / 2 > K.roofCut + 1.2) return; // billboard parcel: no roof sign
        const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv;
        idx = idx % SHOPS.length; const c = idx % SIGN_COLS, r = Math.floor(idx / SIGN_COLS);
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (c + uv.getX(i)) / SIGN_COLS, 1 - (r + 1 - uv.getY(i)) / SIGN_ROWS);
        const [x, z] = at(e, u, out);
        g.rotateY(e.ry); g.translate(x, y, z);
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
        K.wall.push(g);
    }
    // A continuous shell per parcel. Keep the ground line exact under iStretch.
    const traits = {
        A1: [6, 2, 1, 0x91acbb], A2: [6, 2, 0, 0xffeadb],
        A3: [5, 2, 0, 0xf2c6c2], A4: [13, 4, 1, 0xabbaba],
        A5: [4.4, 2, 3, 0xb76649], B1: [4.4, 2, 0, 0xffdead],
        B2: [4.6, 2, 1, 0xb2cdd4], B3: [0, 4, 4, 0xbdb7ac],
        B4: [4, 0, 0, 0xc4e2d6], B5: [4.2, 3, 3, 0x99503b]
    };
    function shell(t, w, d, h, s) {
        const v=K.variant, grid=[2.4,3.1,3.9,4.5][v];
        const [G, base, upper, paint] = traits[t], E = rectEdges(w, d);
        const color = new THREE.Color(paint).lerp(new THREE.Color([0xffffff,0xeeb095,0x79c9cf,0x524d79][v]),.32).getHex();
        const rows = Math.max(1, Math.round((h-G)/3.3)), floor = (h-G)/rows;
        for (const e of E) {
            if (G) facade(e, 0, 0, e.len, G, 0, base, 3.5, base===4 ? G/4 : G, color);
            facade(e, 0, G, e.len, h-G, 0, upper, grid, floor, color);
        }
        facade({mid:[0,0], n:[0,0], t:[1,0], ry:0}, 0, h, w, d, 0, 0, w, d, 0x696562, 0, 0, true);
        const front=E[0], trim=[0xffedcd,0xf5fffe,0xdba77b,0xe6f1f6][v], dark=0x33424b;
        const part=(tag,e,x,y,width,height,depth,hex=trim,out=0,lit=false)=>{
            K.tags.add(tag);
            face(lit?'glow':'wall',hex,e,x,y,out+depth/2,width,height,depth,0);
        };
        const roof=(tag,x,z,a,b,height,hex=dark,y=0,lit=false)=>{
            K.tags.add(tag);
            box(lit?'glow':'wall',hex,x,h+y+height/2,z,a,height,b);
        };
        const hotel=t==='A2', garage=t==='B3', tower=t==='A1';
        const deck=garage?h:t==='A4'?G:0;
        const limited=Number.isFinite(K.roofCut);
        const mark=K.parcel?.landmark;
        const cap=limited?.7:K.parcel?(K.parcel.high?3.2:.78)+v*.045:[.65,2.4,.85,2.9][v];
        K.cap=cap;
        // Roof profiles, trim, grid and ornament set all change with the variant.
        if (mark) {
            // A separate stepped profile per landmark. Dimensions are fractions
            // of the actual parcel. These closed tiers share the main facade draw.
            const crowns = [
                [[.48,.44,4],[.32,.3,4],[.065,.07,9]],
                [[.56,.32,6],[.24,.24,5],[.1,.1,5]],
                [[.52,.26,2],[.44,.22,3],[.27,.18,3],[.16,.14,2]],
                [[.27,.45,7],[.24,.32,1],[.16,.2,5]],
                [[.5,.5,3],[.24,.24,4],[.07,.07,3]],
                [[.58,.26,3],[.48,.18,2],[.38,.12,2]],
                [[.48,.35,1],[.32,.32,2],[.25,.25,2],[.11,.11,6]],
                [[.55,.23,5],[.17,.17,4]]
            ];
            let y=h;
            for(const [a,b,rise] of crowns[mark-1]){
                const edges=rectEdges(a*w,b*d);
                for(const e of edges)facade(e,0,y,e.len,rise,0,4+mark,2,rise,trim);
                y+=rise;
                facade({mid:[0,0],n:[0,0],t:[1,0],ry:0},0,y,a*w,b*d,0,0,a*w,b*d,dark,0,0,true);
            }
            K.cap=y-h;
            K.tags.add(tower?'plant screen':hotel?'pool':t==='A3'?'stepped crown':'plant');
            K.tags.add('crown');
        } else roof(tower?'plant screen':hotel?'pool':t==='B5'?'tank base':'plant',0,0,
            w*(.26+.04*v),d*(.35+.05*v),cap,hotel?0x58cccc:color);
        if(tower&&!mark)roof('crown',0,0,w*.45,d*.6,.18,0xb4fbff,cap,true);
        if(hotel&&mark)roof('pool',0,d*.34,w*.3,d*.14,.12,0x58cccc);
        if(hotel)for(const side of [-1,1])roof('lounger',w*side*.34,0,.8,1.9,.32,trim);
        if(t==='A3'&&!mark)roof('stepped crown',0,0,w*.18,d*.22,.36,trim,cap);
        if(t==='A4'||t==='B1'){
            for(const side of [-1,1])roof('sign frame',side*1.6,d*.39,.14,.16,.8);
            roof('sign frame',0,d*.39,3.4,.16,.15,trim,.8);
        }
        if(t==='B5'){
            const shape=new THREE.CylinderGeometry(1.05,1.05,1.8,lite?8:16);
            K.tags.add('tank');
            shape.translate(0,h+cap+.9,0);
            const tank=shape.toNonIndexed();shape.dispose();
            tank.setAttribute('color',new THREE.BufferAttribute(new Float32Array(tank.attributes.position.count*3).fill(.35),3));
            for(let i=0;i<tank.attributes.uv.count;i++)tank.attributes.uv.setXY(i,.6875,.0625);
            K.wall.push(tank);
        }
        const width=Math.min(w*.72,6);
        if(base===2){
            part(t==='B1'?'awning':'canopy',front,0,G-1.2,width,.18,hotel?2.8:.84,0x266776);
            K.tags.add('sign');
            sign(front,0,G-1.11+3.8/10.4,.4,3.8,mark?30+(mark-1)%4:s%30);
            for(const side of [-1,1])part('shop frame',front,side*width*.45,(G-1.29)/2,.14,G-1.29,.16);
            part('door',front,0,1.24,1.55,2.48,.075,dark);
        }
        if(t==='B1')part('side door',E[1],0,1.2,1.4,2.4,.09,dark);
        if(t==='B4'||t==='B5'){
            part('steps',front,0,.13,2.8,.26,1.38);
            part('steps',front,0,.39,2.5,.26,.85);
            part('door',front,0,1.78,1.45,2.52,.12,dark);
        }
        if(t==='A4')part('canopy',front,0,4.9,5,.24,1.15);
        if(deck){
            K.tags.add('core');
            const levels=garage?rows:4;
            for(const e of E)for(let i=0;i<levels;i++){
                const step=deck/levels;
                part('beam',e,0,i*step+.16,e.len-.08,.32,.26);
                for(const side of [-1,1])part('column',e,side*e.len*.39,i*step+step/2+.16,.32,step-.32,.22);
            }
            if(garage){
                part('stair tower',E[2],0,h/2,2.2,h,1,trim,.26);
                for(let k=0;k<10;k++)part('ramp',front,0,.025*(k+1),2,.05*(k+1),.085,dark,.26+.085*(9-k));
                part('P sign',front,0,1.47,1.3,1.45,.13,0x1d5194);
                for(const [x,y,a,b] of [[-.24,1.47,.12,1],[.05,1.91,.46,.12],[.05,1.48,.46,.12],[.22,1.695,.12,.31]])
                    part('P',front,x,y,a,b,.06,trim,.13,true);
            }
        }
        if(!garage){
            const bays=Math.max(2,Math.round(w/grid)), pitch=w/bays;
            for(let j=0;j<rows;j++){
                const y=G+j*floor;
                if(tower||upper===1){
                    part(tower?'spandrel':'ribbon frame',front,0,y+.18,w-.2,.36,.1,dark);
                    for(let k=1;k<bays;k++)part('mullion',front,-w/2+k*pitch,y+floor/2+.18,.08,floor-.36,.085);
                }
                if(hotel||t==='A5'||t==='A3'||t==='B5'){
                    const n=hotel?bays:t==='A3'?2:1;
                    for(let k=0;k<n;k++){
                        const x=hotel?(k+.5)*pitch-w/2:t==='A3'?(k?1:-1)*(w/2-1.6):0;
                        const length=hotel?pitch-.12:t==='A3'?3:3.8;
                        const reach=t==='B5'?.9:1.2;
                        part(t==='B5'?'fire escape':'balcony',front,x,y+.09,length,.18,reach);
                        part('rail',front,x,y+.66,length-.08,.96,.055,dark,reach-.08);
                        if(t==='B5')for(const dx of [1.55,1.78])part('ladder',front,dx,y+floor/2+.09,.055,floor-.18,.06,dark,.6);
                    }
                }
                if(t==='B4'||t==='B5'){
                    for(const x of [-w*.31,w*.31]){
                        for(const side of [-1,1])part('frame',front,x+side*.81,y+floor*.52,.09,floor*.54,.08,dark);
                        for(const side of [-1,1])part(side>0?'lintel':'sill',front,x,y+floor*(.52+side*.27)+side*.06,1.85,.12,.11);
                    }
                }
                if(t==='B4'||t==='A3')part('eyebrow',front,0,y+floor-.16,w-.16,.13,.38);
                if(t==='A5')for(const side of [-1,1])part('shutter',front,side*2.5,y+floor*.56,.5,floor*.46,.1,dark);
            }
        }
        if(['A2','A3','B2','B4'].includes(t)){
            const x=t==='B4'?0:d*.28;
            part('fin',E[1],x,h*.53,.34,h*.78,.6,trim,0,hotel);
            if(t==='A2'||t==='B4'){
                K.tags.add('name');
                sign(E[1],x,h*.92+2/10.4,.4,2,s%30);
            }
            if(t==='A3')part('neon',E[1],x,h*.53,.16,h*.72,.08,0xff91b8,.6,true);
        }
        if(t==='A5')for(const side of [-1,1])part('pilaster',front,side*(w/2-.4),h/2-.15,.35,h-.3,.19);
        if(!garage)part('cornice',E[2],0,h-.14,w-.1,.28,.15);
        // Distinct rear ornaments, kept off the parking stair tower.
        const e=deck?E[3]:E[2];
        for(let k=0;k<=v;k++)part('pipe',e,-e.len*.34+k*.24,h*.45,.09,h*.9,.14,dark,deck?.26:0);
        roof('AC',-w*.37,-d*.32,.8,.65,.52);
    }

    // ---------- materials ----------

    const sc = document.createElement('canvas');
    const scale = 1;
    sc.width = 2048 * scale; sc.height = 1024 * scale;
    const sx = sc.getContext('2d'), boards = ['#7a3b2e', '#1f3a5f', '#2f4a3a', '#e9dfc8', '#22272b', '#47603a', '#3b2a55', '#8a6a2f', '#0f5f66', '#b23a48'];
    sx.scale(scale, scale * 8/9);
    SHOPS.forEach((name, i) => {
        const x = (i % SIGN_COLS) * 512, y = Math.floor(i / SIGN_COLS) * 128;
        sx.fillStyle = boards[i % boards.length]; sx.fillRect(x, y, 512, 128);
        sx.strokeStyle = 'rgba(255,235,190,.75)'; sx.lineWidth = 4; sx.strokeRect(x + 8, y + 8, 496, 112);
        sx.fillStyle = i % boards.length === 3 ? '#27323a' : '#fbf1da';
        sx.font = `700 ${i % 3 ? 50 : 56}px ${i % 2 ? 'Georgia, serif' : 'Arial Black, sans-serif'}`;
        sx.textAlign = 'center'; sx.textBaseline = 'middle';
        sx.fillText(name, x + 256, y + 68, 470);
    });
    sx.fillStyle = '#ffffff'; sx.fillRect(1024, 1024, 1024, 128);
    const stex = new THREE.CanvasTexture(sc);
    stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = showcaseFacadeAnisotropy();
    let etex = null;
    if (!lite) {
        const ec = document.createElement('canvas');
        ec.width = sc.width; ec.height = sc.height;
        const ex = ec.getContext('2d');
        ex.globalAlpha = 0.55; ex.drawImage(sc, 0, 0); ex.globalAlpha = 1;
        ex.scale(scale, scale * 8/9);
        ex.fillStyle = '#000'; ex.fillRect(1024, 1024, 512, 128);
        ex.fillStyle = '#fff'; ex.fillRect(1536, 1024, 512, 128);
        etex = new THREE.CanvasTexture(ec);
        etex.colorSpace = THREE.SRGBColorSpace; etex.anisotropy = stex.anisotropy;
    }

    // Facade: a lit MeshStandardMaterial (sun, shadows, fog) whose colour is drawn per window cell.
    // Walls get their albedo here; window glass gets a dark albedo plus an emissive "room behind the glass".
    const noiseData = new Uint8Array(64 * 64 * 4);
    { let q = 1234567; for (let i = 0; i < noiseData.length; i++) { q = Math.imul(q ^ (q >>> 15), 2246822507) + 0x9e3779b9 | 0; noiseData[i] = (q >>> 24) & 255; } }
    const noiseTex = new THREE.DataTexture(noiseData, 64, 64);
    noiseTex.magFilter = noiseTex.minFilter = THREE.NearestFilter; noiseTex.generateMipmaps = false; noiseTex.needsUpdate = true;
    const facadeMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0, envMapIntensity: 0.5 });
    const facadeU = { uNight: { value: 0 } };
    facadeMat.onBeforeCompile = (sh) => {
        sh.uniforms.uNight = facadeU.uNight; sh.uniforms.uNoise = { value: noiseTex };
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nattribute float roomDepth; attribute vec2 size, cell, win, kind; attribute vec3 wallc;\nvarying vec2 fUv, fSize, fCell, fWin, fKind; varying float fInst, fDepth; varying vec3 fView, fN, fWall;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                fDepth = roomDepth; fUv = uv; fSize = size; fCell = cell; fWin = win; fKind = kind; fWall = wallc;
                mat4 fm = modelMatrix;
                #ifdef USE_INSTANCING
                    fm = modelMatrix * instanceMatrix; fInst = float(gl_InstanceID);
                    #ifdef USE_INSTANCING_COLOR
                        fWall *= instanceColor;
                    #endif
                #else
                    fInst = 0.0;
                #endif
                fView = (fm * vec4(position, 1.0)).xyz - cameraPosition; fN = normalize(mat3(fm) * normal);`);
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uNight; uniform sampler2D uNoise;\nvarying vec2 fUv, fSize, fCell, fWin, fKind; varying float fInst, fDepth; varying vec3 fView, fN, fWall;\n// mediump-safe hash: a 64x64 noise texture, keys are small whole numbers (< 2048, exact in fp16).\nfloat fh(float n) { n = mod(floor(n), 2048.0); return texture2D(uNoise, (vec2(mod(n, 64.0), floor(n / 64.0)) + 0.5) / 64.0).r; }\nvec3 gGlow; float gGlass;')
            .replace('#include <color_fragment>', `
                {
                float kind = floor(fKind.x + 0.5), base = floor(fKind.y + 0.5), inst = floor(fInst + 0.5);
                vec2 m = fUv * fSize;
                vec2 cells = max(vec2(1.0), floor(fSize / fCell + 0.5));
                vec2 cs = fSize / cells, ci = min(floor(m / cs), cells - 1.0), f = (m - ci * cs) / cs;
                float id = mod(mod(base, 397.0) + mod(ci.x, 41.0) * 7.0 + mod(ci.y, 12.0) * 83.0 + mod(inst, 31.0) * 13.0, 2000.0);
                vec2 hw = fWin * 0.5;
                vec2 dw = abs(f - vec2(0.5, 0.52)) - hw;
                float glassy = (kind > 0.5 && kind < 2.5) || kind > 3.5 ? 1.0 : 0.0;
                float inWin = max(glassy, step(max(dw.x, dw.y), 0.0));
                vec3 wall = fWall;
                if (kind > 2.5 && kind < 3.5) { // brick, faded to its average colour when smaller than a few pixels
                    // local brick coordinates: 20 bricks x 40 courses per tile, so values stay small (fp16-safe) and tiles join seamlessly
                    vec2 b = vec2(mod(m.x, 4.8) / 0.24, mod(m.y, 3.0) / 0.075); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
                    vec2 bf = fract(b);
                    float px = length(fwidth(m) / vec2(0.24, 0.075));
                    float mortar = min(step(bf.x, 0.06) + step(bf.y, 0.14), 1.0);
                    float detail = 1.0 - smoothstep(0.18, 0.45, px);
                    vec3 brick = fWall * (0.88 + 0.24 * fh(mod(floor(b.x), 31.0) + mod(floor(b.y), 61.0) * 31.0));
                    wall = mix(mix(fWall * 0.97, vec3(0.7, 0.66, 0.6), 0.16), mix(brick, vec3(0.7, 0.66, 0.6), mortar), detail);
                } else {
                    wall *= 0.95 + 0.05 * fh(mod(floor(m.y / 0.4), 997.0) + mod(base, 997.0));
                }
                vec3 glow = vec3(0.0);
                // Floor seams and pilasters stay visible at middle distances.
                float joint = max(step(f.y,.055),step(abs(f.x-.5),.5)*step(f.x,.045));
                vec3 alb = wall * mix(.91+.14*fh(id),1.16,joint);
                if(m.y>fSize.y-.18)alb*=1.18;
                if(kind>4.5) {
                    float rim=max(step(.78,f.y),step(.42,abs(f.x-.5)));
                    alb=fWall*(.35+.55*rim);
                    glow=uNight*mix(vec3(.45,.88,1.),vec3(1.,.51,.26),step(6.5,kind))*(.92+rim);
                    gGlass=0.;
                } else if (inWin > 0.5) {
                    vec3 n = normalize(fN), t = normalize(cross(vec3(0.0, 1.0, 0.0), n));
                    vec3 view = normalize(fView);
                    vec2 wsz = glassy > 0.5 ? cs : cs * fWin;
                    vec2 wf = glassy > 0.5 ? f : (f - vec2(0.5, 0.52) + hw) / fWin;
                    float depth = fDepth;
                    vec3 rd = vec3(dot(view, t), view.y, max(-dot(view, n), 0.001));
                    rd.x = abs(rd.x) < 0.001 ? 0.001 : rd.x; rd.y = abs(rd.y) < 0.001 ? 0.001 : rd.y;
                    vec3 room = vec3(wsz, depth), ro = vec3(wf * wsz, 0.0);
                    vec3 k = (step(vec3(0.0), rd) * room - ro) / rd;
                    vec2 reveal = wf + rd.xy / rd.z * .21 / wsz;
                    float jamb = step(.5,max(abs(reveal.x-.5),abs(reveal.y-.5)));
                    float dd = min(min(k.x, k.y), k.z);
                    vec3 p = ro + rd * dd;
                    float home = (kind < 0.5 || (kind > 2.5 && kind < 3.5)) ? 1.0 : 0.0;
                    float shop = (kind > 1.5 && kind < 2.5) ? 1.0 : 0.0;
                    float office = (kind > 0.5 && kind < 1.5) ? 1.0 : 0.0;
                    float park = kind > 3.5 ? 1.0 : 0.0;
                    vec3 tint = park > 0.5 ? vec3(0.3) : home > 0.5 ? mix(vec3(0.62, 0.48, 0.36), vec3(0.42, 0.5, 0.52), fh(id)) : shop > 0.5 ? mix(vec3(0.86, 0.7, 0.48), vec3(0.55, 0.7, 0.68), fh(id)) : vec3(0.3, 0.36, 0.42);
                    vec3 c = tint * 0.65;
                    if (k.z <= min(k.x, k.y) + 1e-4) {
                        c = tint;
                        vec2 q = p.xy / room.xy;
                        if (park > 0.5) {
                            if (q.y < 0.35 && abs(fract(q.x * 2.0) - 0.5) < 0.32 && fh(id + floor(q.x * 2.0)) > 0.35) c = 0.25 + 0.6 * vec3(fh(id + 1.0), fh(id + 2.0), fh(id + 3.0));
                        } else if (shop > 0.5) {
                            vec2 g = vec2(p.x * 2.6, p.y * 1.6), gc = floor(g), gf = fract(g);
                            float pk = mod(gc.x, 23.0) + mod(gc.y, 7.0) * 23.0 + mod(id, 1800.0), pick = fh(pk);
                            if (p.y > 0.6 && p.y < 2.4 && gf.y > 0.1 && abs(gf.x - 0.5) < 0.18 + 0.2 * fh(pk + 1.0) && gf.y < 0.35 + 0.5 * fh(pk + 2.0) && pick > 0.2) c = 0.22 + 0.65 * vec3(fh(pk + 3.0), fh(pk + 4.0), fh(pk + 5.0));
                            if (p.y < 0.95) c = vec3(.28,.13,.075);
                            if (p.y>.86 && p.y<1.0) c=vec3(.9,.78,.56);
                            if (gf.y<.12 && p.y>1.0) c=vec3(.18,.12,.08);
                        } else if (home > 0.5) {
                            if (q.y < 0.4 && abs(q.x - fh(id + 2.0)) < 0.28) c = tint * 0.4;
                            if (q.y > 0.5 && q.y < 0.76 && abs(q.x - fh(id + 5.0)) < 0.11) c = vec3(0.8, 0.7, 0.5);
                        }
                    } else if (k.y <= k.x + 1e-4) {
                        c = rd.y > 0.0 ? vec3(0.74, 0.72, 0.68) : vec3(0.24, 0.18, 0.13);
                    }
                    c *= 1.0 - 0.45 * p.z / room.z;
                    float lit = max(max(shop, park), step(0.6 - 0.22 * office - 0.03 * home, fh(id + 9.0)));
                    float curtain = home * step(0.5, fh(id + 3.0)) * step(0.5 - 0.25 * fh(id + 4.0), abs(wf.x - 0.5));
                    c = mix(c, vec3(0.84, 0.77, 0.66) * (0.62 + 0.14 * sin(wf.x * 80.0)), curtain);
                    float blind = office * step(1.0 - 0.6 * fh(id + 6.0), wf.y) * step(0.45, fh(id + 7.0));
                    c = mix(c, vec3(0.74, 0.76, 0.76) * (0.75 + 0.2 * step(0.5, fract(wf.y * 22.0))), blind);
                    // Day: the room is seen through glass (dimmer); night: lit rooms glow warm, the rest go dark.
                    float day = 1.0 - uNight;
                    glow = c * (day * mix(0.32, 0.5, shop) + uNight * lit * mix(1.25, 1.5, shop)) + vec3(0.22, 0.12, 0.04) * uNight * lit * home;
                    // Sky / skyline reflection (day only, Fresnel weighted).
                    vec3 r = reflect(view, n);
                    float az = atan(r.z, abs(r.x) < 1e-4 ? 1e-4 : r.x);
                    float skyline = 0.04 + 0.16 * fh(floor(az * 14.0) + 50.0) * fh(floor(az * 14.0) + 90.0);
                    vec3 skyc = mix(vec3(0.66, 0.68, 0.68), vec3(0.2, 0.38, 0.66), smoothstep(0.0, 0.45, r.y));
                    vec3 refl = r.y < skyline ? vec3(0.2, 0.22, 0.25) : skyc;
                    float fres = pow(1.0 - clamp(dot(-view, n), 0.0, 1.0), 3.0);
                    float amount = (mix(mix(0.18, 0.42, office), 0.08, shop) + mix(0.5, 0.35, shop) * fres) * (1.0 - park);
                    glow = mix(glow, refl * mix(vec3(1.0), vec3(0.6, 0.78, 0.92), office) * 0.75, amount * day);
                    alb = vec3(0.03);
                    // Frames, mullions, spandrels and transoms are wall-coloured and lit.
                    float fr = 0.0;
                    if (office > 0.5) fr = max(step(0.47, abs(f.x - 0.5)), step(f.y, (1.0 - fWin.y) * 0.9));
                    else if (shop > 0.5) fr = min(step(0.48, abs(f.x - 0.5)) + step(abs(f.y - 0.78), 0.015), 1.0);
                    else if (park > 0.5) fr = step(0.47, abs(f.x - 0.5)) + step(f.y, 0.06);
                    else fr = 1.0 - step(max(dw.x, dw.y), -0.035);
                    float ledge=step(reveal.y,.0);
                    fr = clamp(max(fr,jamb*.95),0.0,1.0);
                    alb*=mix(1.,.52+.75*ledge,jamb);
                    alb = mix(alb, (home > 0.5 ? fWall * 0.35 : fWall), fr);
                    glow *= 1.0 - fr;
                    gGlass = (1.0 - fr);
                } else gGlass = 0.0;
                diffuseColor.rgb = alb;
                gGlow = glow;
                }
            `)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, gGlass);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;');
    };
    // Walls, signs and glowing parts share one material: the atlas has a plain cell for walls and an emissive map.
    const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.4, map: stex, emissive: 0xffffff, emissiveMap: etex, emissiveIntensity: 0.4 });
    const boxMat = wallMat.clone();
    // Solid atlas cells have constant UVs. Some anisotropic samplers return
    // NaNs for their zero gradients, which bloom spreads across the frame.
    // Use their exact colours directly. Signs retain normal atlas filtering.
    function solidCells(sh) {
        if (lite) {
            // The last atlas row reserves two solid cells. UV is constant over
            // each box. Signs use the rest of the atlas at reduced emission.
            sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `
                float mask = vMapUv.y < 0.111111 && vMapUv.x > 0.5 ? step(.75, vMapUv.x) : .55;
                totalEmissiveRadiance *= mask * diffuseColor.rgb;`);
        }
        for (const [chunk, map, uv, solid] of [
            ['map_fragment', 'map', 'vMapUv', 'vec4(1.0)'],
            ['emissivemap_fragment', 'emissiveMap', 'vEmissiveMapUv', 'vec4(vec3(step(0.75, vEmissiveMapUv.x)), 1.0)']
        ]) {
            const sample = `texture2D( ${map}, ${uv} )`;
            const color = `(${uv}.y < 0.111111 && ${uv}.x > 0.5 ? ${solid} : ${sample})`;
            sh.fragmentShader = sh.fragmentShader.replace(`#include <${chunk}>`,
                THREE.ShaderChunk[chunk].replace(sample, color));
        }
    }
    boxMat.onBeforeCompile = (sh) => {
        solidCells(sh);
        sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING\nvColor.rgb *= 0.72 + 0.28 * clamp((modelMatrix * instanceMatrix * vec4(position, 1.0)).y / 2.5, 0.0, 1.0);\n#endif');
    };
    wallMat.onBeforeCompile = (sh) => {
        solidCells(sh);
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\n#ifdef USE_INSTANCING\nattribute vec4 iStretch;\n#endif')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nif(transformed.y > iStretch.z) transformed.y=iStretch.x+(iStretch.z-iStretch.x)*iStretch.y+(transformed.y-iStretch.z)*iStretch.w; else if (iStretch.y > 0.0 && transformed.y > iStretch.x + 0.01) transformed.y = iStretch.x + (transformed.y - iStretch.x) * iStretch.y;\n#endif');
    };
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9fc6d0, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.3, depthWrite: false });

    // ---------- build ----------
    const shadow = !lite;
    function buildKit(t, w, d, h, s, mode = 'full', roofCut = Infinity, variant = 0, parcel = null) {
        K = newKit(); K.tags=new Set(); K.variant=variant; K.parcel=parcel; K.glass_rail = []; K.mode = mode; K.sink = []; K.roofCut = roofCut; rnd = 1 + (s * 9973) % 2147483646;
        shell(t, w, d, h, s);
        finishKit();
        return K;
    }
    const meshes = { calls: 0, tris: 0 };
    // Layer 1 = the game's DETAIL_LAYER (main camera and shadows only, not the sea reflection);
    // layer 2 = sun shadow camera only.
    const PROXY_LAYER = 2;
    function mergeParts(parts) {
        try {
            const result = mergeGeometries(parts);
            if (!result) throw new Error('Incompatible city geometry');
            return result;
        } finally {
            for (const part of parts) part.dispose();
            parts.length = 0;
        }
    }
    function addMesh(geos, mat, { inst, count, shadowOn } = {}) {
        if (!geos.length) return null;
        const g = geos.length === 1 ? geos.pop() : mergeParts(geos);
        const m = inst ? new THREE.InstancedMesh(g, mat, count) : new THREE.Mesh(g, mat);
        m.castShadow = !!shadowOn; m.receiveShadow = true;
        m.userData.noBatch = true; m.frustumCulled = !inst;
        if (mat !== facadeMat) m.layers.set(DETAIL_LAYER);
        group.add(m);
        meshes.calls++;
        meshes.tris += (g.attributes.position.count / 3) * (inst ? count : 1);
        return m;
    }

    // LOD: facades (shader quads, a few triangles per face) are always drawn; the 3D details
    // (wall bucket, signs, railings) only within NEAR metres of the camera, re-packed every 0.25 s.
    const NEAR = lite ? 40 : 60;
    // Front faces the nearest real road (game ROAD_NET): N-S avenues, E-W cross streets, and the
    // three ribbon roads (coastal highway and the two diagonals) as polylines.
    const RN = ROAD_NET;
    const roadNear = (x, z) => {
        let best = 1e9, dx = 0, dz = 1, street, along;
        const take = (d, vx, vz, id, u) => { if (d < best) { street=id; along=u; best = d; dx = vx; dz = vz; } };
        for (const ax of RN.avenuesX) take(Math.abs(ax - x) - RN.avenueHalf, ax - x, 0, 'x'+ax, z);
        if (x >= RN.crossX0 && x <= RN.crossX1) for (const cz of RN.crossZ) take(Math.abs(cz - z) - RN.crossHalf, 0, cz - z, 'z'+cz, x);
        for (const r of RN.ribbons) {
            const p = r.pts;
            for (let i = 0; i < p.length - 1; i++) {
                const ax = p[i].x, az = p[i].z, bx = p[i + 1].x - ax, bz = p[i + 1].z - az, L = bx * bx + bz * bz || 1;
                const range = best + r.half;
                if (Math.abs(x - ax) > Math.abs(bx) + range || Math.abs(z - az) > Math.abs(bz) + range) continue;
                const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L)), qx = ax + bx * t, qz = az + bz * t;
                take(Math.hypot(qx - x, qz - z) - r.half, qx - x, qz - z, 'r'+RN.ribbons.indexOf(r), i+t);
            }
        }
        return { d: best, dx, dz, street, along };
    };
    const frontOf = (b) => {
        if (b.ry !== undefined) return b.ry;
        const r = roadNear(b.x, b.z);
        return (b.ry = Math.abs(r.dx) > Math.abs(r.dz) ? (r.dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (r.dz > 0 ? 0 : Math.PI));
    };
    // Street paint. Sample only asphalt under 1 m, excluding bridges. Use a
    // projected triangle containment test for corners so each intersection
    // needs only one centre ray and two rays per candidate approach.
    function streetPaint() {
        const roads = [], asphalt = new Set(WORLD.roadMaterials);
        scene.traverse(m => {
            if (m.isMesh && asphalt.has(m.material)) {
                m.updateWorldMatrix(true,false);
                roads.push(m);
            }
        });
        const local = [], hit = new THREE.Vector3();
        const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0,-1,0));
        function height(x,z) {
            ray.origin.set(x,1,z);
            let top;
            for(const t of local) {
                if(ray.intersectTriangle(t.a,t.b,t.c,true,hit) && hit.y<1 && (top===undefined||hit.y>top)) top=hit.y;
            }
            return top;
        }
        const triangles = [];
        for(const mesh of roads) {
            const {index,attributes:{position}}=mesh.geometry;
            const point=i=>new THREE.Vector3().fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
            for(let i=0;i<(index?.count??position.count);i+=3) {
                const a=point(i), b=point(i+1), c=point(i+2);
                if(Math.min(a.y,b.y,c.y)>=1)continue;
                const normal=new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a));
                if(normal.y<=0)continue;
                triangles.push({a,b,c,normal,minX:Math.min(a.x,b.x,c.x),maxX:Math.max(a.x,b.x,c.x),
                    minZ:Math.min(a.z,b.z,c.z),maxZ:Math.max(a.z,b.z,c.z)});
            }
        }
        const edge=(a,b,x,z)=>(b.z-a.z)*(x-a.x)-(b.x-a.x)*(z-a.z);
        function pavement(x,z) {
            let top=-Infinity;
            for(const t of local) {
                if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)continue;
                const {a,b,c,normal:n}=t;
                if(edge(a,b,x,z)<-1e-7||edge(b,c,x,z)<-1e-7||edge(c,a,x,z)<-1e-7)continue;
                const h=a.y-((x-a.x)*n.x+(z-a.z)*n.z)/n.y;
                if(h<1)top=Math.max(top,h);
            }
            return top;
        }
        const positions=[],colors=[],junctions=[];
        const vertex=(p,c)=>{positions.push(...p);colors.push(c,c,c)};
        for(const x of [-240,-120,0,110])for(const z of RN.crossZ) {
            if((x===-120&&Math.abs(z)<150)||(z===-360&&(x===-120||x===0))||
                RN.roundabouts.some(r=>Math.hypot(x-r.x,z-r.z)<40))continue;
            // Every corner is within 18 m of the centre on both axes.
            local.length=0;
            for(const t of triangles) if(t.minX<=x+18 && t.maxX>=x-18 && t.minZ<=z+18 && t.maxZ>=z-18) local.push(t);
            const h=height(x,z);
            if(h===undefined)throw Error('Missing road at '+x+','+z);
            const center=[x,h+.01,z], approaches=[];
            junctions.push({x,z,approaches});
            for(let j=0;j<16;j++){
                const rim=k=>[x+.37*Math.cos(k*Math.PI/8),h+.01,z-.37*Math.sin(k*Math.PI/8)];
                vertex(center,.07); vertex(rim(j),.13); vertex(rim(j+1),.13);
            }
            for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]) {
                // Right-hand traffic. Right of the inbound direction (-dx,-dz).
                const xy=(u,v)=>[x+dx*v+dz*u,z+dz*v-dx*u];
                const half=dx?RN.crossHalf:RN.avenueHalf;
                const cross=height(...xy(0,14)), stop=height(...xy(half/2,17));
                if(cross===undefined||stop===undefined)continue;
                const paint=[];
                function band(u,v,width,length,y){
                    const corner=(a,b)=>{
                        const [px,pz]=xy(u+a*width/2,v+b*length/2);
                        // At a ribbon seam the centre and the corner may land
                        // on different pieces of asphalt. Follow both surfaces.
                        const surface=pavement(px,pz);
                        return [px,(Math.abs(surface-y)<1e-6?y:surface)+.01,pz];
                    };
                    const a=corner(-1,-1),b=corner(-1,1),c=corner(1,1),d=corner(1,-1);
                    paint.push(a,b,c,a,c,d);
                }
                for(let k=0;k<8;k++)band((k-3.5)*2.6,14,1.6,2.8,cross);
                band(half/2,17,half-1,.44,stop);
                if(!paint.every(p=>Number.isFinite(p[1])))continue;
                for(const p of paint)vertex(p,.85);
                approaches.push([dx,dz]);
            }
        }
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
        g.computeVertexNormals();
        const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,
            polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
        const mesh=addMesh([g],material);
        mesh.name='T024-paint';
        mesh.userData.junctions=junctions;
        return material;
    }
    const paintMat=streetPaint();

    const seedOf = (b) => Math.abs(Math.round(b.x * 7 + b.z * 13 + b.h * 3)) % 997;

    // Large buildings: facades merged into one mesh; details one mesh per building (shown when near).
    // Large buildings. At load: facades (merged, always drawn) and every detail box as an instance
    // record (one shared InstancedMesh pair, re-packed with the nearest LIVE_MAX buildings). The few
    // non-box details (signs, tanks, rails, awning fronts) are built on demand, BUILD_PER_TICK per
    // LOD update, and released when far and the cache is full.
    // Stable ties follow the original parcel order. The centroid includes infill.
    const districts = ['CBD', 'HOTEL', 'OLD', 'MID'];
    for (const [index, district] of districts.entries()) {
        const all = parcels.filter(b => b.district === district);
        const mean = key => all.reduce((sum, b) => sum + b[key], 0) / all.length;
        const x = mean('x'), z = mean('z');
        const distance = b => (b.x-x)**2 + (b.z-z)**2;
        const eligible = all.filter(b => !b.infill && !b.noRoof);
        const nearest = eligible.reduce((a,b) => distance(b)<distance(a) ? b : a);
        eligible.sort((a,b) => b.h-a.h);
        eligible[0].landmark = 2*index+1;
        (nearest===eligible[0] ? eligible[1] : nearest).landmark = 2*index+2;
    }

    const fronts = new Map();
    for (const b of parcels) {
        const road = roadNear(b.x,b.z);
        b.street = road.street + '/' + frontOf(b);
        b.along = road.along;
        if (!fronts.has(b.street)) fronts.set(b.street, []);
        fronts.get(b.street).push(b);
    }
    for (const row of fronts.values()) {
        row.sort((a,b) => a.along-b.along);
        let high = false;
        for (const b of row) {
            b.high = !!b.landmark || (high && !b.noRoof);
            high = !b.high;
        }
    }
    // Distribute the four variants independently within each type. Give
    // nearby repeats different facade tints, including across district borders.
    const sequence = new Map();
    for (const b of parcels) {
        const key=b.landmark?'landmarks':b.t;
        const n=sequence.get(key)||0;
        sequence.set(key,n+1);
        b.variant=n%4;
        b.palette=n+(b.landmark?190:0);
        frontOf(b);
    }
    const bigFacades = [], bigNear = [];
    const kitFor = (b, mode) => {
        const ry = frontOf(b), swap = Math.abs(Math.sin(ry)) > 0.5;
        const kit = buildKit(b.t, swap ? b.d : b.w, swap ? b.w : b.d, b.h, seedOf(b), mode, b.noRoof ? b.h : Infinity, b.variant, b);
        for (const k of ['wall', 'glass_rail']) for (const g of kit[k]) { g.rotateY(ry); g.translate(b.x, 0, b.z); }
        b.elements=kit.tags; b.top=b.landmark?kit.cap:Math.max(b.t==='A4'?.95:0,kit.cap+(b.t==='A1'?.18:b.t==='A3'?.36:0));
        kit.ry = ry;
        return kit;
    };
    // The box transforms are rotation Y * rotation X followed by local scaling.
    for (const b of parcels.filter(p => !p.infill)) {
        const kit = kitFor(b, 'boxes'), S = kit.sink, n = S.length / 12, c = Math.cos(kit.ry), sn = Math.sin(kit.ry);
        bigFacades.push({ b, quads: kit.glass });
        let glow = 0;
        for (let i = 11; i < S.length; i += 12) glow += S[i];
        const sizes = [n - glow, glow], cnt = [0, 0];
        const mats = sizes.map(n => new Float32Array(n * 16));
        const cols = sizes.map(n => new Float32Array(n * 3));
        for (let i = 0; i < S.length; i += 12) {
            const g = S[i + 11], j = cnt[g]++, m = mats[g], k = j * 16;
            const cy = Math.cos(kit.ry + S[i + 6]), sy = Math.sin(kit.ry + S[i + 6]);
            const cx = Math.cos(S[i + 7]), sx = Math.sin(S[i + 7]);
            m[k] = cy * S[i+3]; m[k+2] = -sy * S[i+3];
            m[k+4] = sy * sx * S[i+4]; m[k+5] = cx * S[i+4]; m[k+6] = cy * sx * S[i+4];
            m[k+8] = sy * cx * S[i+5]; m[k+9] = -sx * S[i+5]; m[k+10] = cy * cx * S[i+5];
            m[k+12] = b.x + c * S[i] + sn * S[i+2];
            m[k+13] = S[i+1];
            m[k+14] = b.z - sn * S[i] + c * S[i+2];
            m[k+15] = 1;
            cols[g][j*3] = S[i+8]; cols[g][j*3+1] = S[i+9]; cols[g][j*3+2] = S[i+10];
        }
        bigNear.push({ b, parts: null, r: Math.hypot(b.w, b.d) / 2, used: 0, mats, cols, cnt });
    }
    addFacades(bigFacades);
    const BUILD_PER_TICK = 1, LIVE_MAX = lite ? 8 : 16, CACHE_MAX = lite ? 16 : 32, detailStats = { built: 0, freed: 0, live: 0, maxLive: 0, boxes: 0 };
    // Shared instanced unit boxes: [0] wall cell, [1] glow cell of the atlas.
    const boxMeshes = [0, 1].map(g => {
        const geo = new THREE.BoxGeometry(1, 1, 1);
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
        const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, g ? 0.9375 : 0.6875, 0.0625);
        const cap = [...bigNear].map(B => B.cnt[g]).sort((p, q) => q - p).slice(0, LIVE_MAX).reduce((p, q) => p + q, 0) || 1;
        const m = new THREE.InstancedMesh(geo, boxMat, cap);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1));
        m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.noBatch = true; m.layers.set(DETAIL_LAYER);
        group.add(m); meshes.calls++;
        return m;
    });
    // A city-wide InstancedMesh cannot be culled by Three per building. Keep
    // distance selection independent of the camera direction. Only omit detail
    // batches whose conservative envelope lies wholly outside the main view.
    const view = new THREE.Frustum(), projectionView = new THREE.Matrix4();
    const boundsOf = new Map();
    for (const b of parcels) {
        // Includes the 3.2 m entrance canopy, rooftop equipment and signs.
        const x = b.w / 2 + 6, z = b.d / 2 + 6;
        boundsOf.set(b, new THREE.Box3(
            new THREE.Vector3(b.x - x, -2, b.z - z),
            new THREE.Vector3(b.x + x, b.h + 16, b.z + z)));
    }
    const fill = [0, 0], nearest = new Array(LIVE_MAX);
    function selectNear(c) {
        let count=0;
        for(const b of parcels){
            b.near=false;
            const x=Math.max(0,Math.abs(c.x-b.x)-b.w/2);
            const z=Math.max(0,Math.abs(c.z-b.z)-b.d/2);
            const y=Math.max(0,c.y-b.h);
            b.distance=x*x+y*y+z*z;
            if (b.distance>NEAR*NEAR)continue;
            let k=count;
            while(k>0&&nearest[k-1].distance>b.distance){
                if(k<LIVE_MAX)nearest[k]=nearest[k-1];
                k--;
            }
            if(k<LIVE_MAX)nearest[k]=b;
            if(count<LIVE_MAX)count++;
        }
        for(let k=0;k<count;k++)nearest[k].near=true;
    }
    function bigDetails(now) {
        let budget = BUILD_PER_TICK;
        for (const B of bigNear) {
            const on = B.live = B.b.near;
            if (on && !B.parts && budget > 0) {
                budget--;
                const kit = kitFor(B.b, 'geo');
                B.parts = [addMesh(kit.wall, wallMat), addMesh(kit.glass_rail, railMat)].filter(Boolean);
                detailStats.built++; detailStats.live++;
            }
            if (B.parts) { for (const m of B.parts) m.visible = on; if (on) B.used = now; }
        }
        if (detailStats.live > CACHE_MAX) {
            const old = bigNear.filter(B => B.parts && !B.parts[0]?.visible).sort((p, q) => p.used - q.used);
            for (const B of old.slice(0, detailStats.live - CACHE_MAX)) {
                for (const m of B.parts) { group.remove(m); m.geometry.dispose(); meshes.calls--; meshes.tris -= m.geometry.attributes.position.count / 3; }
                B.parts = null; detailStats.live--; detailStats.freed++;
            }
        }
        detailStats.maxLive = Math.max(detailStats.maxLive, detailStats.live);
    }

    // Infill: instanced per (type, height bucket, variant); y scale fits the exact height.
    // Infill groups: (type, floor count, variant). The ground floor keeps its real height; only the
    // part above it is stretched (<= ~10%) to the exact building height, windows and sills together.
    const GROUND = { B1: 4.4, B2: 4.6, B3: 0, B4: 4.0, B5: 4.2 };
    const floorsOf = (b) => Math.max(1, Math.round((b.h - GROUND[b.t] - 1.2) / 3.3));
    const combos = new Map();
    for (const b of parcels.filter(p => p.infill)) {
        const v = b.variant, key = `${b.t}|${floorsOf(b)}|${v}`;
        if (!combos.has(key)) combos.set(key, []);
        combos.get(key).push(b);
    }
    const dm = new THREE.Object3D(), lods = [], infillFacades = [];
    for (const [key, list] of combos) {
        const [t, , v] = key.split('|');
        const hs = list.map(b => b.h).sort((p, q) => p - q), h = hs[hs.length >> 1], G = GROUND[t];
        const kit = buildKit(t, 10, 10, h, +v * 37 + 5, 'full', Infinity, +v);
        const near = [addMesh(kit.wall, wallMat, { inst: true, count: list.length }), addMesh(kit.glass_rail, railMat, { inst: true, count: list.length })].filter(Boolean);
        const mats = [], tints = [], stretch = [];
        list.forEach((b, i) => {
            const sy = (b.h - G) / (h - G);
            dm.position.set(b.x, 0, b.z); dm.rotation.set(0, frontOf(b), 0); const swap = Math.abs(Math.sin(b.ry)) > 0.5;
            dm.scale.set((swap ? b.d : b.w) / 10, 1, (swap ? b.w : b.d) / 10); dm.updateMatrix();
            const top=Math.max(kit.cap+(t==='B5'?1.8:0),t==='B1'?.95:0);
            b.top=(b.high?3.6:1.1)+b.variant*.08;
            stretch.push([G,sy,h,b.top/top]);
            b.elements=kit.tags;
            const sh = seedOf(b), tint = new THREE.Color(0.86 + 0.14 * ((sh * 7) % 10) / 9, 0.86 + 0.14 * ((sh * 3) % 10) / 9, 0.86 + 0.14 * ((sh * 11) % 10) / 9);
            mats.push(dm.matrix.clone()); tints.push(tint);
            infillFacades.push({ b, quads: kit.glass, G, sy, tint });
        });
        for (const m of near) m.geometry.setAttribute('iStretch', new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4));
        lods.push({ list, near, mats, tints, stretch, live: new Uint8Array(list.length) });
    }
    addFacades(infillFacades); // every infill facade in one draw call
    // A4/B3 exception to the outward-only rule. Use world dimensions, independent
    // of the infill stretch. The box sits on grade and ends at the deck roof.
    const decks = parcels.filter(b => b.t === 'B3' || b.t === 'A4');
    const coreGeo = new THREE.BoxGeometry();
    coreGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(.28), 3));
    for (let i=0; i<24; i++) coreGeo.attributes.uv.setXY(i, .6875, .0625);
    const cores = new THREE.InstancedMesh(coreGeo, boxMat, decks.length);
    cores.layers.set(DETAIL_LAYER);
    cores.frustumCulled = false;
    cores.userData.noBatch = true;
    cores.name = 'T024-core';
    group.add(cores);
    const coreMatrix = new THREE.Matrix4();
    for (const b of decks) {
        const alongX = b.w >= b.d;
        const height = b.t === 'B3' ? b.h : 13;
        b.core = new THREE.Box3().setFromCenterAndSize(
            new THREE.Vector3(b.x, height/2, b.z),
            new THREE.Vector3(alongX ? b.w-.602 : .4, height, alongX ? .4 : b.d-.602));
    }
    function updateCores() {
        let count = 0;
        for (const b of decks) {
            if (!b.near) continue;
            const {min, max} = b.core;
            coreMatrix.makeScale(max.x-min.x, max.y, max.z-min.z);
            coreMatrix.setPosition(b.x, max.y/2, b.z);
            cores.setMatrixAt(count++, coreMatrix);
        }
        cores.count = count;
        cores.visible = count > 0;
        cores.instanceMatrix.needsUpdate = true;
    }
    const last = new THREE.Vector3(1e9, 0, 0);
    function updateLod(force) {
        const c = camera.position;
        if (!force && c.equals(last) && !bigNear.some(B => B.live && !B.parts)) return;
        last.copy(c);
        selectNear(c);
        for (const L of lods) for(let i=0;i<L.list.length;i++)L.live[i]=+L.list[i].near;
        bigDetails(performance.now());
        updateCores();
        camera.updateWorldMatrix(true, false);
        packVisible(true);
    }

    // Turning in place changes visibility without a LOD update. Repack only
    // when the set changes, using the same matrices, colours and stretch data.
    const nextView = new THREE.Matrix4();
    function packVisible(force) {
        nextView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        if (!force && nextView.equals(projectionView)) return;
        projectionView.copy(nextView);
        view.setFromProjectionMatrix(projectionView);
        let changed = force;
        for (const B of bigNear) {
            const visible = B.live && view.intersectsBox(boundsOf.get(B.b));
            if (B.packed !== visible) changed = true;
            B.packed = visible;
        }
        if (changed) {
            fill.fill(0);
            for (const B of bigNear) {
                if (!B.packed) continue;
                for (let g = 0; g < 2; g++) {
                    const m = boxMeshes[g];
                    m.instanceMatrix.array.set(B.mats[g], fill[g] * 16);
                    m.instanceColor.array.set(B.cols[g], fill[g] * 3);
                    fill[g] += B.cnt[g];
                }
            }
            for (let g = 0; g < 2; g++) {
                const m = boxMeshes[g];
                m.count = fill[g];
                m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
            }
            detailStats.boxes = fill[0] + fill[1];
        }
        for (const L of lods) {
            let dirty = force;
            for (let i = 0; i < L.list.length; i++) {
                if (!L.live[i]) continue;
                const visible = view.intersectsBox(boundsOf.get(L.list[i])) ? 2 : 1;
                if (L.live[i] !== visible) dirty = true;
                L.live[i] = visible;
            }
            if (!dirty) continue;
            let j = 0;
            for (let i = 0; i < L.list.length; i++) {
                if (L.live[i] !== 2) continue;
                for (const m of L.near) {
                    m.setMatrixAt(j, L.mats[i]);
                    m.setColorAt(j, L.tints[i]);
                    m.geometry.attributes.iStretch.setXYZW(j, L.stretch[i][0], L.stretch[i][1], L.stretch[i][2], L.stretch[i][3]);
                }
                j++;
            }
            for (const m of L.near) {
                m.count = j;
                m.visible = j > 0;
                m.instanceMatrix.needsUpdate = true;
                if (m.instanceColor) m.instanceColor.needsUpdate = true;
                m.geometry.attributes.iStretch.needsUpdate = true;
            }
        }
    }

    if (shadow) {
        const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
        const proxy = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), proxyMat, parcels.length);
        parcels.forEach((b, i) => { dm.position.set(b.x, b.h / 2, b.z); dm.rotation.set(0, 0, 0); dm.scale.set(b.w, b.h, b.d); dm.updateMatrix(); proxy.setMatrixAt(i, dm.matrix); });
        proxy.castShadow = true; proxy.frustumCulled = false; proxy.layers.set(PROXY_LAYER); group.add(proxy);
    }

    // ---------- hide the old city (visual only), triangle by triangle and instance by instance ----------
    // batchStaticMeshes has already merged the old buildings into city-wide meshes (some shared with
    // things outside the city, e.g. the airport tower glass), so ownership is decided per triangle
    // (non-instanced) or per instance (instanced), never per mesh bounding box.
    // An original mesh is never edited: it is hidden (camera blockers: visible = false, which raycasts
    // ignore; everything else: moved to HIDE_LAYER, which no camera renders, so the game's own
    // visible toggles keep working) and, if part of it lies outside the parcels, a "remnant" mesh that
    // shares its vertex buffers and draws only the outside part takes its place.
    const HIDE_LAYER = 31, cellSize = 32, grid = new Map();
    for (const b of parcels) {
        for (let gx = Math.floor((b.x - b.w / 2 - 2) / cellSize); gx <= Math.floor((b.x + b.w / 2 + 2) / cellSize); gx++)
            for (let gz = Math.floor((b.z - b.d / 2 - 2) / cellSize); gz <= Math.floor((b.z + b.d / 2 + 2) / cellSize); gz++) {
                const k = (gx + 2048) * 4096 + gz + 2048; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
            }
    }
    // Margins: 0.3 m everywhere, except triangles of non-instanced meshes around main buildings: 1.9 m,
    // because the old main buildings have parts outside their footprint (cornice +0.75 m, doors +0.4 m,
    // awnings +1.8 m, PolyHaven facade objects +0.5..1 m). Instanced street props (trees, lamps, benches)
    // keep the 0.3 m margin.
    const MAIN_MARGIN = 1.9, BASE_MARGIN = 0.3;
    function inFoot(x, z, wide) {
        const list = grid.get((Math.floor(x / cellSize) + 2048) * 4096 + Math.floor(z / cellSize) + 2048);
        if (!list) return false;
        for (const b of list) {
            const m = wide && !b.infill ? MAIN_MARGIN : BASE_MARGIN;
            if (Math.abs(x - b.x) <= b.w / 2 + m && Math.abs(z - b.z) <= b.d / 2 + m) return true;
        }
        return false;
    }
    // The game's 4 rooftop billboards (buildCityDetails: board at roof + 4.2 m, back 0.2 m behind, two legs)
    // stay: anything above the roof inside each board's own box is kept.
    const boardRoofs = (WORLD.roofs || []).filter(r => !r.penthouse).sort((a, b) => b.h - a.h).slice(0, 4);
    const boardBoxes = boardRoofs.map(r => { const bw = Math.min(r.w - 4, 18); return { x0: r.x - bw / 2 - 0.6, x1: r.x + bw / 2 + 0.6, z0: r.z + r.d / 2 - 3, z1: r.z + r.d / 2 - 1, y0: r.h - 0.5 }; });
    const onBoard = (x, y, z) => boardBoxes.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0);
    const isOld = (x, y, z) => y > 0.35 && y < 400 && inFoot(x, z, false) && !onBoard(x, y, z);
    const remnants = new THREE.Group(); remnants.name = 'T023-remnants';
    const state = new Map();           // original mesh -> { blocker, vis, mask, remnant }
    let scanned = new WeakMap();     // original mesh -> key of the data it was last scanned with
    function unchanged(o) {
        const prev = scanned.get(o), g = o.geometry;
        if (prev && prev.g === g && prev.index === g.index && prev.version === g.index?.version &&
            prev.matrix === o.instanceMatrix && prev.mv === o.instanceMatrix?.version && prev.count === o.count) return true;
        scanned.set(o, { g, index: g.index, version: g.index?.version, matrix: o.instanceMatrix,
            mv: o.instanceMatrix?.version, count: o.count });
        return false;
    }
    const bounds = new THREE.Box3(), P = new THREE.Vector3(), C3 = new THREE.Vector3(), mtx = new THREE.Matrix4();
    let showing = true;
    function hideMesh(o) {
        let st = state.get(o);
        if (st) return st;
        const blocker = WORLD.cameraBlockers.includes(o);
        st = { blocker, vis: o.visible, mask: o.layers.mask, remnant: null };
        if (blocker) o.visible = false; else o.layers.set(HIDE_LAYER);
        state.set(o, st);
        return st;
    }
    function dropRemnant(st) {
        const r = st.remnant;
        if (!r) return;
        remnants.remove(r);
        if (r.isInstancedMesh) r.dispose();
        else {
            // Keep the original's shared GPU attributes alive when disposing our index.
            r.geometry.attributes = {};
            r.geometry.dispose();
        }
        st.remnant = null;
    }
    function restoreMesh(o) {
        const st = state.get(o); if (!st) return;
        if (st.blocker) o.visible = st.vis; else o.layers.mask = st.mask;
        dropRemnant(st); state.delete(o); scanned.delete(o);
    }
    function remnantBase(o, r, st) {
        r.matrixAutoUpdate = false; r.matrix.copy(o.matrixWorld); r.matrixWorld.copy(o.matrixWorld);
        r.castShadow = o.castShadow; r.receiveShadow = o.receiveShadow; r.layers.mask = st.mask; r.renderOrder = o.renderOrder;
        r.frustumCulled = o.frustumCulled; r.userData.noBatch = true; r.userData.t023Remnant = o;
        remnants.add(r); st.remnant = r;
    }
    function scanPlain(o) {
        const g = o.geometry, pos = g.attributes.position, idx = g.index, e = o.matrixWorld.elements;
        if (pos.itemSize !== 3) return;
        const n = idx ? idx.count : pos.count, A = pos.isInterleavedBufferAttribute ? pos.clone().array : pos.array, I = idx ? idx.array : null, flag = new Uint8Array(n / 3);
        let old = 0;
        for (let t = 0; t < n; t += 3) {
            const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2;
            const x = (A[a * 3] + A[b * 3] + A[c * 3]) / 3, y = (A[a * 3 + 1] + A[b * 3 + 1] + A[c * 3 + 1]) / 3, z = (A[a * 3 + 2] + A[b * 3 + 2] + A[c * 3 + 2]) / 3;
            const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
            if (wy > 0.35 && wy < 400 && inFoot(wx, wz, true) && !onBoard(wx, wy, wz)) { old++; flag[t / 3] = 1; }
        }
        if (!old) { restoreMesh(o); return; }
        const st = hideMesh(o); dropRemnant(st);
        if (old === n / 3) return;
        const keep = new (pos.count > 65535 ? Uint32Array : Uint16Array)(n - old * 3);
        for (let t = 0, j = 0; t < n; t += 3) if (!flag[t / 3]) { keep[j++] = I ? I[t] : t; keep[j++] = I ? I[t + 1] : t + 1; keep[j++] = I ? I[t + 2] : t + 2; }
        const rg = new THREE.BufferGeometry();
        for (const [k, a] of Object.entries(g.attributes)) rg.setAttribute(k, a);
        rg.setIndex(new THREE.BufferAttribute(keep, 1));
        remnantBase(o, new THREE.Mesh(rg, o.material), st);
    }
    function scanInstanced(o) {
        (o.geometry.boundingBox || bounds.setFromBufferAttribute(o.geometry.attributes.position)).getCenter(C3);
        const keep = [];
        let old = 0;
        for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, mtx);
            if (mtx.determinant() === 0) { keep.push(i); continue; }
            P.copy(C3).applyMatrix4(mtx).applyMatrix4(o.matrixWorld);
            if (isOld(P.x, P.y, P.z)) old++; else keep.push(i);
        }
        if (!old) { restoreMesh(o); return; }
        const st = hideMesh(o); dropRemnant(st);
        if (!keep.length) return;
        const r = new THREE.InstancedMesh(o.geometry, o.material, keep.length);
        keep.forEach((i, j) => { o.getMatrixAt(i, mtx); r.setMatrixAt(j, mtx); });
        if (o.instanceColor) { const cl = new THREE.Color(); keep.forEach((i, j) => { o.getColorAt(i, cl); r.setColorAt(j, cl); }); }
        remnantBase(o, r, st);
    }
    // Scans new meshes and meshes whose data changed since their last scan (the game rebuilds some
    // instanced meshes after load: PolyHaven facade pass, window lists). Runs at install and every 2 s.
    function hideOld() {
        if (!showing) return;
        scene.traverse(o => {
            if (!o.isMesh || o.isSkinnedMesh || o.userData.t023Remnant || o.userData.showcaseSiteA) return;
            for (let p = o.parent; p; p = p.parent) if (p === group || p === remnants || p === siteA?.group || p === siteA?.v2?.group) return;
            if (unchanged(o)) return;
            o.updateWorldMatrix(true, false);
            if (o.isInstancedMesh) scanInstanced(o); else scanPlain(o);
        });
    }
    function syncRemnants() {
        for (let i = 0; i < remnants.children.length; i++) {
            const r = remnants.children[i], o = r.userData.t023Remnant, st = state.get(o);
            let visible = st.blocker ? st.vis : o.visible;
            for (let p = o.parent; visible && p; p = p.parent) visible = p.visible;
            r.visible = visible;
        }
    }
    function show(on) {
        group.visible = showing = on;
        if (!on) {
            for (const o of state.keys()) restoreMesh(o);
            scanned = new WeakMap();
        } else {
            hideOld();
            syncRemnants();
        }
    }
    const previous = scene.onBeforeRender;
    const layers = sunLight.shadow.camera.layers, originalMask = layers.mask;
    function rollback(error) {
        scene.onBeforeRender = previous;
        layers.mask = originalMask;
        show(false);
        scene.remove(group, remnants);
        for (const m of group.children) {
            m.geometry.dispose();
            if (m.isInstancedMesh) m.dispose();
            if (m.castShadow) m.material.dispose();
        }
        for (const resource of [paintMat, facadeMat, wallMat, boxMat, railMat, stex, etex, noiseTex]) resource?.dispose();
        WORLD.cityV2State = 'failed';
        console.warn('[T-023] reverted city', error);
    }
    let lodT = performance.now(), hideT = lodT, phSeen = !!window.__phDone;
    function beforeRender(renderer, sc, cam) {
        previous.apply(this, arguments);
        if (cam !== camera || !showing) return;
        try {
            const t = performance.now(), night = STATE.night || 0;
            facadeU.uNight.value = night;
            wallMat.emissiveIntensity = boxMat.emissiveIntensity = 0.12 + night * 1.1;
            if (t - lodT >= 250) { lodT = t; updateLod(); }
            packVisible(false);
            if ((!phSeen && window.__phDone) || t - hideT >= 2000) {
                phSeen ||= !!window.__phDone;
                hideT = t;
                hideOld();
            }
            syncRemnants();
        } catch (error) { rollback(error); }
    }
    try {
        updateLod(true);
        scene.updateMatrixWorld(true);
        hideOld();
        syncRemnants();
        if (shadow) layers.enable(PROXY_LAYER);
        scene.add(group, remnants);
        scene.onBeforeRender = beforeRender;
        return {
            parcels, group, lite, updateLod, show, hideOld,
            stats: () => ({ ...meshes, ...detailStats, hidden: state.size, remnants: remnants.children.length })
        };
    } catch (error) {
        rollback(error);
        throw error;
    }
}
