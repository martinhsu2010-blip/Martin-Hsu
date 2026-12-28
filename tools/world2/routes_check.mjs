// Browser expression evaluated by routes_check.py. Map pixels are 2 m, coordinates in the inventories are metres.
async ([id, x, z, night, before]) => {
    const { W, P } = G, { renderer, camera } = __VH, city = W[id], hyp = Math.hypot;
    G.hour(night ? 0 : 12);
    G.put(x, z);
    const h = G.floor(x, z);
    G.look([x, h + 3, z - 6, x, h + 1, z]);
    if (id === 'line') {
        for (const town of [W.old, W.uptown]) {
            await town.load();
            for (let i = 0; i < 6000 && !town.settled; i++) {
                W.update(x, z, 1/30);
                town.attach(renderer, camera);
                await G.wait(3);
            }
            if (!town.settled) throw Error('Unsettled town');
        }
        const { STATE } = __VH, saved = STATE.mode, trips = [];
        const count = u => P.crowd.people.filter(p => hyp(p.x - u, p.z - z) < 80 && p.fade > 0.5).length;
        for (const target of [-700, -400]) {
            const start = -1100 - target, sign = Math.sign(target - start);
            async function arrive(u) {
                STATE.mode = 'FOOT';
                if (before) P.close(); else P.jump();
                G.put(u, z);
                G.look([u - sign * 5, G.floor(u, z) + 3, z, u + sign * 6, G.floor(u, z) + 1, z]);
                for (let i = 0; i < 4000; i++) {
                    G.tick();
                    if (P.city?.state === 'ready' && !P.city.order.length && (before || P.city.towns)) break;
                    await G.wait(3);
                }
                const k = P.city, C = P.crowd;
                for (let i = 0; i < 500 && !P.stats.inside; i++) P.update(u, z, u, z, 1/30);
                if (!C || !before && !k.towns) throw Error('Missing adjoining plan');
                while (!k.nav.work(50, u, z, 228)) await G.wait(0);
                C.me.x = u; C.me.z = z; C.setNight(night); C.clear(); C.fill(C.wanted(u, z));
                for (let i = 0; i < 30; i++) P.update(u, z, u, z, 1/30);
                return count(u);
            }
            const direct = await arrive(target);
            for (const speed of [2.4, 18]) {
                await arrive(start);
                const C = P.crowd;
                STATE.mode = speed === 18 ? 'CAR' : 'FOOT';
                let switchAt = null;
                for (let i = 1; i <= Math.ceil(3000 / speed); i++) {
                    const u = start + sign * Math.min(300, i * speed / 10), y = G.floor(u, z);
                    G.look([u - sign * 5, y + 3, z, u + sign * 6, y + 1, z]);
                    if (speed < 10) G.put(u, z);
                    P.update(G.at().x, z, u, z, 0.1);
                    P.attach(renderer, camera);
                    if (switchAt === null && P.city?.id === (sign < 0 ? 'uptown' : 'old')) switchAt = u;
                }
                const n = count(target);
                trips.push({target,speed,direct,n,switchAt,pops:C.stats.popped,
                    ok:direct > 0 && 2*n >= direct && Math.abs(switchAt+548) < 2 && !C.stats.popped && C === P.crowd});
            }
        }
        STATE.mode = saved;
        return {summary:{trips,ok:trips.every(t => t.ok)}};
    }
    if (!night) {
        P.close();
        await city.load?.();
        for (let i = 0; i < 6000 && !(city.settled && city.state === 'ready'); i++) {
            W.update(x, z, 1 / 30);
            city.attach(renderer, camera);
            await G.wait(3);
        }
        if (!city.settled) throw Error('Unsettled ' + id);
    }
    const load = f => import('/js/world2/' + f + '.js');
    const forest = id === 'forest', missing = forest && before;
    if (!missing) {
        for (let i = 0; i < 4000 && !(P.city?.id === id && P.city.state === 'ready' && !P.city.order.length); i++) {
            G.tick();
            await G.wait(3);
        }
        if (P.city?.id !== id || P.city.state !== 'ready') throw Error(id + ' got ' + P.city?.id);
    }
    const k = missing ? null : P.city, nav = k?.nav, place = k?.place, C = k?.crowd;
    let ms = 0, draws = 0;
    if (C) {
        C.me.x = x; C.me.z = z; C.setNight(night);
        while (!nav.work(50, x, z, 228)) await G.wait(0);
        C.clear();
        C.fill(C.wanted(x, z));
        for (let i = 0; i < 1800; i++) {
            const t = performance.now();
            P.update(x, z, x, z, 1 / 30);
            P.attach(renderer, camera);
            ms += performance.now() - t;
            draws = Math.max(draws, P.stats.draws);
        }
    }
    const nodes = C ? G.nodes() : [], people = C?.people || [], small = new Set(), visited = new Set();
    for (const n of nodes) {
        if (visited.has(n)) continue;
        const group = new Set([n]);
        let length = 0;
        for (const a of group) {
            visited.add(a);
            for (const b of nav.links(a)) { length += hyp(a.x - b.x, a.z - b.z) / 2; group.add(b); }
        }
        if (length < 30) for (const a of group) small.add(a);
    }
    const truth = forest ? null : await G.truth(id);
    let road = truth?.road;
    if (forest) {
        const N = await load('forest/net');
        road = (u, v) => N.near(city.net, u, v).some(a => a.d <= N.halfAt(a.r, a.q)) || city.net.junctions.some(j => N.paved(j, u, v));
    } else if (id === 'east') {
        const L = await load('east/net');
        road = (u, v) => L.onRoad(u, v) && !place.crossings.some(c => {
            const a = u - c.a[0], b = v - c.a[1], t = a * c.u[0] + b * c.u[1];
            return t >= -1 && t <= c.l + 1 && Math.abs(b * c.u[0] - a * c.u[1]) < c.half + 0.2;
        });
    }
    if (id === 'old' || id === 'uptown') {
        const west = await load('uptown/land'), east = await load('oldtown/land');
        road = (u, v) => (u < west.EDGE.east ? west : east).onRoad(u, v) && !place.crossings.some(c => {
            const a = u - c.a[0], b = v - c.a[1], t = a * c.u[0] + b * c.u[1];
            return t >= -1 && t <= c.l + 1 && Math.abs(b * c.u[0] - a * c.u[1]) < c.half + 0.2;
        });
    }
    const streets = [], walk = [];
    for (let j = -120; j < 120; j++) for (let i = -120; i < 120; i++) {
        const u = x + 2 * i, v = z + 2 * j, pixel = (j + 120) * 240 + i + 120;
        if (road(u, v)) streets.push(pixel);
        if (nav?.kindAt(u, v) === 1) walk.push(pixel);
    }
    const { ROUTES } = await load('people/places');
    const peaks = {}, bins = new Map();
    const counts = () => ({road: 0, water: 0, height: 0, solid: 0, pocket: 0, gap: 0, buried: 0});
    const net = counts(), live = counts(), density = {};
    function inspect(p, tally) {
        const {x: u, y, z: v} = p, seat = !!p.seat, f = place.floorAt(u, v, y);
        const bad = [];
        function flag(name) { tally[name]++; bad.push(name); }
        if (road(u, v)) flag('road');
        if (W.waterAt(u, v)?.level > y - 0.02) flag('water');
        if (f == null || y > f + 0.05 && !seat) flag('height');
        if (y < f - 0.05 && !seat) flag('buried');
        if (truth?.solid(u, y + (seat ? 0.8 : 0), v, 0.2) || forest && nav.touches(u, v)) flag('solid');
        if (tally === net ? small.has(p) : !p.cross && !nodes.some(n => !small.has(n) && (u-n.x)**2 + (v-n.z)**2 < 64 && (seat || nav.clear(u, v, n.x, n.z)))) flag('pocket');
        // Opposed walls. Sample chords of length just under 2 m, including off-centre walkers.
        for (let i = 0; !forest && i < 8; i++) {
            const a = Math.cos(i * Math.PI / 8), b = Math.sin(i * Math.PI / 8);
            const hit = d => nav.hidden(u, y + 1, v, u + a*d, y + 1, v + b*d);
            if (!hit(1.8) || !hit(-1.8)) continue;
            if ([0.3,0.5,0.7,0.9,1,1.1,1.3,1.5,1.7].some(d => hit(d) && hit(d-1.999))) { flag('gap'); break; }
        }
        const a = (Math.floor(u * 2) + 0.5) / 2, b = (Math.floor(v * 2) + 0.5) / 2;
        const type = place.route?.(a, b, nav.yAt(a, b)) || 'unclassified';
        if (tally === live) {
            const key = [type, Math.floor(u/10), Math.floor(v/10)].join(',');
            const n = (bins.get(key) || 0) + 1;
            bins.set(key, n);
            peaks[type] = Math.max(peaks[type] || 0, n);
        }
        if (tally === live) density[type] = (density[type] || 0) + 1;
        return [u, y, v, type, bad];
    }
    const points = nodes.map(n => inspect(n, net)), persons = people.map(p => inspect(p, live));
    const near = people.filter(p => hyp(p.x-x, p.z-z) < 80).length;
    const ring = id === 'bay' ? people.filter(p => p.y > 9 && hyp(p.x-x,p.z-z)<90).length : 0;
    return {x,z,streets,walk,points,persons,summary:{nodes:nodes.length,net,total:people.length,live,near,ring,density,peaks,
        ms:+(ms/1800).toFixed(3),draws,ok:near>0 && C.stats.popped === 0 && Object.entries(peaks).every(([t,n]) => !ROUTES || n <= ROUTES[t][1]) && !Object.values(live).some(Boolean)}};
}
