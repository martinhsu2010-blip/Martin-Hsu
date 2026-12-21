// T-032 L2a-3b rail and drive gates RD2, RD3, RD4 and RD7 (PHONE_LOW physics).
// Run from the repo root with Playwright 1.55.0 and a local HTTP server:
//   node tools/world2/drive_all_check.mjs http://127.0.0.1:8080/
// The RD2 step ratio pairs this build with BASE_URL; without it the merge base with
// origin/main is checked out in a temporary worktree and served on port 8091.
import {createRequire} from 'node:module';
import {execFileSync, spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
assert.equal(require('playwright/package.json').version, '1.55.0');
const url = process.argv[2] || 'http://127.0.0.1:8080/';
let baseUrl = process.env.BASE_URL, server, tree;
if (!baseUrl) {
    const sha = execFileSync('git', ['merge-base', 'HEAD', 'origin/main']).toString().trim();
    tree = mkdtempSync(join(tmpdir(), 'rails-base-'));
    execFileSync('git', ['worktree', 'add', '--detach', tree, sha], {stdio: 'ignore'});
    server = spawn('python3', ['-m', 'http.server', '8091', '--bind', '127.0.0.1'], {cwd: tree, stdio: 'ignore'});
    await new Promise(r => setTimeout(r, 1500));
    baseUrl = 'http://127.0.0.1:8091/';
    console.log('RD2 base', sha);
}
const browser = await chromium.launch({executablePath: process.env.CHROMIUM,
    args: ['--js-flags=--expose-gc', '--enable-precise-memory-info', '--enable-unsafe-swiftshader', '--no-sandbox']});
const failures = [];
function gate(name, ok, detail) {
    console.log(name, ok ? 'PASS' : 'FAIL', detail ?? '');
    if (!ok) failures.push(name);
}
try {
    async function open(address) {
        const page = await browser.newPage({userAgent: 'Android Mobile', viewport: {width: 480, height: 270}, serviceWorkers: 'block'});
        page.on('pageerror', e => { console.error(e.message); failures.push('pageerror'); });
        await page.addInitScript(() => {
            localStorage.setItem('vh_settings', JSON.stringify({quality: 'LOW', qualityDevice: 'PHONE'}));
            const raf = requestAnimationFrame.bind(window);
            window.requestAnimationFrame = cb => cb.name === 'animate' ? 0 : raf(cb);
        });
        page.setDefaultTimeout(600000);
        await page.goto(address + '?world=2');
        await page.waitForFunction(() => window.__VH?.world2?.chunks > 0);
        await page.evaluate(HELPERS);
        return page;
    }
    // Shared in-page helpers: car placement, one fixed step, and an independent
    // deck surface (slab half+0.8, platform disc 42) that does not use deckHeightAt.
    const HELPERS = `(() => {
        const {STATE,WORLD,world2:w,physicsWorld,PLAYER} = __VH, dt = 1/60, car = WORLD.vehicles[0];
        const H = window.H = {dt, car, b: car.chassisBody};
        H.step = (n = 1) => { for (let i = 0; i < n; i++) {
            const p = STATE.mode === 'CAR' ? H.b.position : PLAYER.body.position;
            STATE.time += dt; w.update(p.x, p.z, dt); physicsWorld.step(dt);
            if (STATE.mode === 'CAR') car.update(dt); else PLAYER.updatePlayer(dt); } };
        H.place = (x, z, y, yaw, speed = 0) => {
            const b = H.b;
            STATE.mode = 'CAR'; STATE.currentVehicle = car;
            PLAYER.body.position.set(x, y + 40, z); PLAYER.body.velocity.setZero(); PLAYER.body.aabbNeedsUpdate = true; PLAYER.body.sleep();
            b.position.set(x, y + 0.9, z);
            b.quaternion.setFromEuler(0, yaw, 0);
            b.velocity.set(speed * Math.sin(yaw), 0, speed * Math.cos(yaw));
            b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; b.wakeUp();
            car.steerSmooth = 0; car.currentGear = 1; car.shiftTimer = 0;
            const I = __VH.INPUT; I.forward = I.backward = I.space = false; I.joyActive = true; I.joyX = 0;
            w.prime(x, z);
        };
        H.tire = () => { const q = car.vehicle.wheelInfos; let s = 0;
            for (const wh of q) s += wh.worldTransform.position.y - wh.radius; return s / q.length; };
        H.wet = (y0) => { const p = H.b.position, water = w.waterAt(p.x, p.z), R = w.swim.RULES;
            return !!(water && water.depth >= R.minDepth && p.y - R.carRest < water.level); };
        H.ready = import('/js/world2/roads.js').then(m => {
            H.DECKS = m.DECKS; H.ROADS2 = m.ROADS2;
            H.slab = (x, z, ref) => { let best = null;
                for (const d of m.DECKS) {
                    if (d.kind === 'platform') {
                        if (Math.hypot(x - d.pts[0][0], z - d.pts[0][1]) <= 42 && (best === null || Math.abs(d.y[0] - ref) < Math.abs(best - ref))) best = d.y[0];
                        continue;
                    }
                    const W = d.half + 0.8;
                    for (let i = 1; i < d.pts.length; i++) {
                        const [a, c] = d.pts[i - 1], dx = d.pts[i][0] - a, dz = d.pts[i][1] - c;
                        const t = ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz), tc = Math.max(0, Math.min(1, t));
                        if (Math.hypot(x - a - tc * dx, z - c - tc * dz) > W) continue;
                        if ((t < 0 && i === 1) || (t > 1 && i === d.pts.length - 1)) continue;
                        const y = d.y[i - 1] + tc * (d.y[i] - d.y[i - 1]);
                        if (best === null || Math.abs(y - ref) < Math.abs(best - ref)) best = y;
                    }
                }
                return best; };
            H.path = pts => { const s = [0];
                for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
                return {pts, s, length: s.at(-1), at(t) { let i = 1;
                    while (i < s.length - 1 && t > s[i]) i++;
                    const f = (t - s[i - 1]) / (s[i] - s[i - 1] || 1), a = pts[i - 1], c = pts[i];
                    return {x: a[0] + f * (c[0] - a[0]), z: a[1] + f * (c[1] - a[1]), i, f,
                        yaw: Math.atan2(c[0] - a[0], c[1] - a[1])}; }}; };
        });
    })()`;
    const page = await open(url);
    await page.evaluate(() => H.ready);

    // RD2 streaming: 20 poses (2 platforms, 18 spans), 3 far-field poses, independent coverage.
    // A build without rails (the base) fails RD2 and still runs RD3-RD7.
    const hasRails = await page.evaluate(() => !!__VH.world2.rails);
    if (!hasRails) gate('RD2 rails', false, 'world2.rails missing');
    if (hasRails) {
        const rd2 = await page.evaluate(() => {
            const {world2: w, CANNON} = __VH, rails = w.rails, B = rails.boxes, n = B.length / 11;
            const axis = (o, x, z) => { const px = x - B[o], pz = z - B[o + 2], s = px * B[o + 8] + pz * B[o + 9];
                const e = Math.max(0, Math.abs(s) - B[o + 10]), q = px * B[o + 9] - pz * B[o + 8]; return Math.hypot(q, e); };
            const spans = H.DECKS.filter(d => d.kind !== 'platform');
            const poses = H.DECKS.filter(d => d.kind === 'platform').map(d => [d.id, ...d.pts[0]]);
            for (let k = 0; k < 18; k++) { const d = spans[Math.floor(k * spans.length / 18)], p = H.path(d.pts).at(H.path(d.pts).length / 2);
                poses.push([d.id, p.x, p.z]); }
            const far = [];
            for (let x = -2500; x <= 3000 && far.length < 3; x += 500) for (let z = -2500; z <= 3000 && far.length < 3; z += 500) {
                let m = Infinity; for (let o = 0; o < B.length; o += 11) m = Math.min(m, axis(o, x, z));
                if (m > 300) far.push(['far', x, z]); }
            const rows = [], v = new CANNON.Vec3();
            for (const [id, x, z] of [...poses, ...far]) {
                rails.update(x, z, x, z, true);
                const shapes = [];
                for (const body of rails.liveBodies()) body.shapes.forEach((s, k) => { body.pointToWorldFrame(body.shapeOffsets[k], v); shapes.push([v.x, v.y, v.z, body]); });
                let missing = 0, needed = 0;
                const used = new Map();
                for (let o = 0; o < B.length; o += 11) {
                    const hit = shapes.find(s => Math.abs(s[0] - B[o]) < 0.05 && Math.abs(s[1] - B[o + 1]) < 0.05 && Math.abs(s[2] - B[o + 2]) < 0.05);
                    if (hit) used.set(hit[3], Math.min(used.get(hit[3]) ?? Infinity, axis(o, x, z)));
                    if (axis(o, x, z) < 120) { needed++; if (!hit) missing++; }
                }
                const farthest = Math.max(0, ...used.values());
                rows.push({id, x: Math.round(x), z: Math.round(z), live: rails.live, needed, missing, farthest, dropped: rails.dropped});
            }
            return {rows, peak: rails.peak, created: rails.created, n};
        });
        for (const r of rd2.rows) console.log('RD2 pose', JSON.stringify(r));
        const posed = rd2.rows.filter(r => r.id !== 'far'), farRows = rd2.rows.filter(r => r.id === 'far');
        gate('RD2 bodies', posed.length === 20 && posed.every(r => r.live <= 100 && r.missing === 0 && r.farthest <= 140 && r.dropped === 0) && rd2.created <= 100,
            `max live ${Math.max(...posed.map(r => r.live))}, created ${rd2.created}, missing ${posed.reduce((a, r) => a + r.missing, 0)}`);
        gate('RD2 far field', farRows.length === 3 && farRows.every(r => r.live === 0), farRows.map(r => r.live).join(','));

        // Rail churn at I15 over 600 frames; retained heap after GC.
        const heap = await page.evaluate(() => {
            const {world2: w} = __VH, I15 = H.DECKS.find(d => d.id === 'I15'), [x, z] = I15.pts[0];
            H.place(x + 20, z, I15.y[0], 0);
            const run = () => { for (let i = 0; i < 600; i++) { H.step(); if (i % 60 === 59) w.rails.update(x + 900, z + 900, x + 900, z + 900, true); } };
            run(); gc(); gc();
            const before = performance.memory.usedJSHeapSize;
            run(); gc(); gc();
            return performance.memory.usedJSHeapSize - before;
        });
        gate('RD2 heap', heap < 524288, `${heap} bytes retained over 600 frames`);

        // Paired step time against the base build (deck_drive D6 harness: physics and world
        // update only). Gate at the D6 spawn pose; the I15 rim (most rails live) is reported.
        async function frames([x, y, z]) {
            const {STATE, WORLD, world2: w, physicsWorld, PLAYER} = __VH;
            const car = WORLD.vehicles[0], b = car.chassisBody, dt = 1/60;
            STATE.mode = 'CAR'; STATE.currentVehicle = car;
            PLAYER.body.position.set(0, 500, 0); PLAYER.body.sleep();
            if (window.primed !== x) {
                if (y === null) { const s = w.PLACES.spawn; x = s.x + 5; z = s.z + 4; y = w.heightAt(x, z) + 1.15; }
                b.position.set(x, y, z);
                b.velocity.setZero(); b.angularVelocity.setZero(); b.quaternion.set(0, 0, 0, 1);
                b.aabbNeedsUpdate = true; b.wakeUp();
                w.prime(b.position.x, b.position.z);
                window.primed = arguments[0][0];
            }
            // 3000 frames (about 60 ms) per batch: 600-frame batches are only ~12 ms here and a
            // CI runner's timer jitter alone moves their ratio by several percent.
            const start = performance.now();
            for (let i = 0; i < 3000; i++) {
                STATE.time += dt; w.update(b.position.x, b.position.z, dt); physicsWorld.step(dt); car.update(dt);
            }
            return (performance.now() - start) / 3000;
        }
        for (const [name, pose] of [['spawn', [0, null, 0]], ['I15 rim', [1980, 5, 300]]]) {
            const pages = [await open(url), await open(baseUrl)], ratios = [], ms = [];
            for (let i = 0; i < 18; i++) {
                const order = i % 2 ? [pages[1], pages[0]] : pages, times = [];
                for (const p of order) times.push(await p.evaluate(frames, pose));
                if (i < 3) continue;
                if (i % 2) times.reverse();
                ratios.push(times[0] / times[1]);
                ms.push(times);
            }
            const live = await pages[0].evaluate(() => __VH.world2.rails.live);
            // Gate on the fastest batch of each side (pure CPU work: noise only adds time);
            // the paired median is printed beside it.
            const median = ratios.sort((a, b) => a - b)[7], fast = [0, 1].map(k => Math.min(...ms.map(t => t[k])) * 1000), ratio = fast[0] / fast[1];
            const detail = `fastest ${ratio.toFixed(3)} (${fast[0].toFixed(1)} vs ${fast[1].toFixed(1)} us/frame), paired median ${median.toFixed(3)}, ${live} rail bodies live`;
            if (name === 'spawn') gate('RD2 step ratio (D6 pose)', ratio <= 1.03, detail);
            else console.log('RD2 step ratio (I15 rim, reported)', detail);
            for (const p of pages) await p.close();
        }

    }

    // RD3 rail impacts: bridge, overpass and I15 rim; 25/40 m/s (and 45 for tunnelling), 20/45 degrees,
    // both sides; throttle off, brake from 0.5 s; on the deck within 0.6 m after 3 s. Player bodies too.
    const rd3 = await page.evaluate(() => {
        const {world2: w, STATE, PLAYER} = __VH, I = __VH.INPUT, rows = [];
        const I15 = H.DECKS.find(d => d.id === 'I15'), [cx, cz] = I15.pts[0];
        const legs = H.ROADS2.filter(r => r.from === 'I15' || r.to === 'I15').map(r => {
            const p = r.from === 'I15' ? r.pts[1] : r.pts.at(-2); return Math.atan2(p[0] - cx, p[1] - cz); });
        let phi = 0, best = -1;
        // Rim point farthest from the legs with no other deck beyond the rim (open drop).
        for (let a = 0; a < 2 * Math.PI; a += 0.05) {
            if ([45, 50, 60].some(r => H.slab(cx + r * Math.sin(a), cz + r * Math.cos(a), I15.y[0]) !== null)) continue;
            const gap = Math.min(...legs.map(l => Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l)))));
            if (gap > best) { best = gap; phi = a; } }
        function site(id, side) {
            const d = H.DECKS.find(d => d.id === id);
            if (d.kind === 'platform') {
                return {x: cx + 38 * Math.sin(phi), z: cz + 38 * Math.cos(phi), y: d.y[0], out: phi};
            }
            const P = H.path(d.pts), p = P.at(P.length / 2), y = d.y[p.i - 1] + p.f * (d.y[p.i] - d.y[p.i - 1]);
            const out = p.yaw + side * Math.PI / 2, off = d.half - 1.5;
            return {x: p.x + off * Math.sin(out), z: p.z + off * Math.cos(out), y, out};
        }
        for (const id of ['C20–C21#0', 'Airport Town–Hillcrest#67', 'I15'])
            for (const speed of [25, 40, 45]) for (const angle of [20, 45]) for (const side of [-1, 1]) {
                const s = site(id, side), a = angle * Math.PI / 180;
                // Heading: rotate the outward normal back towards the tangent by (90 - angle).
                const yaw = s.out - side * (Math.PI / 2 - a);
                const x = s.x - 6 * Math.sin(yaw), z = s.z - 6 * Math.cos(yaw);
                H.place(x, z, s.y, yaw, speed);
                let low = Infinity;
                for (let i = 0; i < 180; i++) {
                    if (i === 30) I.backward = true;
                    H.step();
                    const p = H.b.position, g = H.slab(p.x, p.z, s.y);
                    low = Math.min(low, g === null ? -99 : H.tire() - g);
                }
                I.backward = false;
                const p = H.b.position, g = H.slab(p.x, p.z, s.y), error = g === null ? null : H.tire() - g;
                rows.push({id, speed, angle, side, error, low, guards: w.rails?.guards, pass: error !== null && Math.abs(error) <= 0.6 && low > -0.6});
            }
        // The player walks and runs (4.2 / 8.8 m/s) into the rail for 3 s, through updatePlayer.
        for (const id of ['C20–C21#0', 'I15']) for (const run of [false, true]) for (const angle of [45, 90]) {
            const s = site(id, 1), yaw = s.out - (Math.PI / 2 - angle * Math.PI / 180);
            const x = s.x - 3 * Math.sin(yaw), z = s.z - 3 * Math.cos(yaw), body = PLAYER.body;
            H.place(x, z + 30, s.y + 60, 0);
            H.b.sleep();
            STATE.mode = 'FOOT'; STATE.currentVehicle = null;
            body.position.set(x, s.y + 1.22, z); body.velocity.setZero(); body.aabbNeedsUpdate = true; body.wakeUp();
            __VH.CAM.yaw = PLAYER.heading = yaw;
            Object.assign(I, {joyActive: true, joyX: 0, joyY: -1, shift: run});
            H.step(180);
            Object.assign(I, {joyActive: false, joyY: 0, shift: false});
            const p = body.position, g = H.slab(p.x, p.z, s.y), error = g === null ? null : p.y - 1.22 - g;
            rows.push({id, player: true, speed: run ? 8.8 : 4.2, angle, error, pass: error !== null && Math.abs(error) <= 0.6});
            STATE.mode = 'CAR';
        }
        return rows;
    });
    for (const r of rd3) console.log('RD3', JSON.stringify(r));
    gate('RD3 rails', rd3.length === 44 && rd3.every(r => r.pass), `${rd3.filter(r => r.pass).length}/${rd3.length}`);

    // RD4 seams: every deck end (outside platforms) and leg opening (platform rim), centre and
    // +-3 m, both directions, coasting at 20 m/s; speed loss over 3 m vs a flat control (I15 disc).
    const rd4 = await page.evaluate(() => {
        const {world2: w} = __VH, I = __VH.INPUT, same = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]) < 1e-3;
        // Local path through each seam: the deck towards its end, then the road that continues.
        const seams = [];
        for (const d of H.DECKS) {
            if (d.kind === 'platform') continue;
            for (const end of [0, -1]) {
                const p = d.pts.at(end), toward = end ? d.pts : [...d.pts].reverse();
                const hub = H.DECKS.find(h => h.kind === 'platform' && same(p, h.pts[0]));
                if (hub) { // leg opening: from 30 m across the disc, out along the leg
                    const out = [...toward].reverse(), [a, c] = out, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
                    const back = [a[0] - 30 * (c[0] - a[0]) / l, a[1] - 30 * (c[1] - a[1]) / l];
                    seams.push({id: d.id, kind: 'opening', pts: [back, ...out], at: 72, y: d.y.at(end)});
                    continue;
                }
                const next = H.ROADS2.find(r => r.id !== d.id && (same(r.pts[0], p) || same(r.pts.at(-1), p)));
                const more = !next ? [] : same(next.pts[0], p) ? next.pts : [...next.pts].reverse();
                const P = H.path(toward);
                seams.push({id: d.id, kind: 'end' + end, pts: [...toward, ...more.slice(1)], at: P.length, y: d.y.at(end)});
            }
        }
        // Offset polyline (neighbour normals, as the deck edges) and a coasting run at 20 m/s.
        const shift = (pts, off) => pts.map((q, i) => {
            const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
            return [q[0] + off * (a[1] - c[1]) / l, q[1] + off * (c[0] - a[0]) / l]; });
        function coast(pts, at, ref) {
            const P = H.path(pts), s0 = Math.max(0, at - 25), q = P.at(s0);
            H.place(q.x, q.z, w.deckHeightAt(q.x, q.z, ref) ?? w.heightAt(q.x, q.z), q.yaw, 20);
            const b = H.b, p = b.position;
            let s = s0, v1 = null, v2 = null;
            for (let i = 0; i < 240 && v2 === null; i++) {
                const t = P.at(s + 8);
                I.joyX = Math.max(-1, Math.min(1, -1.6 * Math.sin(Math.atan2(t.x - p.x, t.z - p.z) - H.car.getForwardHeading())));
                H.step();
                while (s < P.length) { const a = P.at(s), c = P.at(s + 0.1);
                    if (Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z)) s += 0.1; else break; }
                const v = Math.hypot(b.velocity.x, b.velocity.z);
                if (v1 === null && s >= at - 1.5) v1 = v;
                if (v1 !== null && s >= at + 1.5) v2 = v;
            }
            I.joyX = 0;
            return {loss: v1 && v2 ? (v1 - v2) / v1 : 1, s: +(s - at).toFixed(1)};
        }
        const I15 = H.DECKS.find(d => d.id === 'I15'), [cx, cz] = I15.pts[0];
        const controls = [0.3, 1.9, 3.5, 5.1].map(a => coast([[cx - 30 * Math.sin(a), cz - 30 * Math.cos(a)], [cx + 30 * Math.sin(a), cz + 30 * Math.cos(a)]], 30, 4).loss);
        const control = Math.max(...controls), rows = [];
        for (const seam of seams) for (const dir of ['fwd', 'back']) for (const off of [-3, 0, 3]) {
            const pts = dir === 'fwd' ? seam.pts : [...seam.pts].reverse(), at = dir === 'fwd' ? seam.at : H.path(seam.pts).length - seam.at;
            const r = coast(off ? shift(pts, off) : pts, at, seam.y);
            rows.push({id: seam.id, kind: seam.kind, dir, off, ...r, pass: r.loss - control <= 0.10});
        }
        return {control, controls, rows};
    });
    for (const r of rd4.rows.filter(r => !r.pass || r.loss - rd4.control > 0.03)) console.log('RD4', JSON.stringify(r));
    gate('RD4 seams', rd4.rows.length > 300 && rd4.rows.every(r => r.pass),
        `${rd4.rows.filter(r => r.pass).length}/${rd4.rows.length}, control loss ${rd4.control.toFixed(4)}, worst ${Math.max(...rd4.rows.map(r => r.loss)).toFixed(4)}`);

    // RD7 (a) slide test: every 50 m of every active road and deck, settle 1 s, within 0.4 m, dry.
    const slide = await page.evaluate(() => {
        const {world2: w} = __VH, rows = [];
        for (const r of H.ROADS2) {
            const d = H.DECKS.find(d => d.id === r.id);
            if (r.needsDeck && !d) continue;
            const P = H.path(r.pts);
            for (let s = 25; s < P.length; s += 50) {
                const p = P.at(s), ref = d ? d.y[p.i - 1] + p.f * (d.y[p.i] - d.y[p.i - 1]) : w.heightAt(p.x, p.z);
                const y = d ? w.deckHeightAt(p.x, p.z, ref) : ref;
                if (y === null) { rows.push({id: r.id, s, hole: true, pass: false}); continue; }
                H.place(p.x, p.z, y, p.yaw);
                let wet = false;
                for (let i = 0; i < 60; i++) { H.step(); wet ||= H.wet(); }
                const q = H.b.position, g = d ? w.deckHeightAt(q.x, q.z, ref) : w.heightAt(q.x, q.z);
                const error = g === null ? null : H.tire() - g, drift = Math.hypot(q.x - p.x, q.z - p.z);
                rows.push({id: r.id, s, error, drift, wet, pass: error !== null && Math.abs(error) <= 0.4 && !wet});
            }
        }
        for (const d of H.DECKS.filter(d => d.kind === 'platform')) for (const [r, a] of [[0, 0], [20, 1], [30, 3], [36, 5]]) {
            const x = d.pts[0][0] + r * Math.sin(a), z = d.pts[0][1] + r * Math.cos(a);
            H.place(x, z, d.y[0], a); H.step(60);
            const error = H.tire() - d.y[0];
            rows.push({id: d.id, s: r, error, drift: 0, wet: false, pass: Math.abs(error) <= 0.4});
        }
        return rows;
    });
    const bad = slide.filter(r => !r.pass);
    for (const r of bad) console.log('RD7a', JSON.stringify(r));
    const {ROADS2, DECKS} = await import('../../js/world2/roads.js');
    let expected = 8;
    for (const r of ROADS2) {
        if (r.needsDeck && !DECKS.some(d => d.id === r.id)) continue;
        let L = 0;
        for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
        for (let s = 25; s < L; s += 50) expected++;
    }
    gate('RD7 slide', slide.length === expected && !bad.length,
        `${slide.length - bad.length}/${slide.length} (expected ${expected}), worst ${Math.max(...slide.map(r => Math.abs(r.error ?? 99))).toFixed(3)} m, max drift ${Math.max(...slide.map(r => r.drift ?? 0)).toFixed(2)} m`);

    // RD7 (b) routes at full throttle; the driver brakes only where a corner ahead demands it.
    const routes = await page.evaluate(() => {
        const {world2: w, STATE} = __VH, I = __VH.INPUT;
        function chain(ids) {
            const roads = ids.map(id => H.ROADS2.find(r => r.id === id).pts), out = [];
            const same = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]) < 1e-3;
            let prev = same(roads[0][0], roads[1][0]) || same(roads[0][0], roads[1].at(-1)) ? [...roads[0]].reverse() : roads[0];
            out.push(...prev);
            for (const r of roads.slice(1)) {
                const pts = same(r[0], out.at(-1)) ? r : [...r].reverse();
                if (!same(pts[0], out.at(-1))) throw Error('route break at ' + JSON.stringify(out.at(-1)));
                out.push(...pts.slice(1));
            }
            return H.path(out);
        }
        function drive(name, ids, check) {
            const P = chain(ids), heading = t => P.at(t).yaw, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
            const start = P.at(0);
            H.place(start.x, start.z, w.deckHeightAt(start.x, start.z, w.heightAt(start.x, start.z)) ?? w.heightAt(start.x, start.z), start.yaw);
            const b = H.b, p = b.position;
            let s = 0, t = 0, peak = 0, stall = 0, maxStall = 0, worst = 0, off = 0, wet = false, surf = p.y - 0.9, brakes = 0;
            const passes = [];
            for (let i = 0; i < 60 * 600 && s < P.length - 2; i++) {
                const v = Math.hypot(b.velocity.x, b.velocity.z);
                // Corner speed: heading change over the next 25 m at each look-ahead distance.
                let brake = false;
                for (let d = 5; d < v * v / 12 + 30; d += 5) {
                    const turn = Math.abs(wrap(heading(s + d + 25) - heading(s + d)));
                    if (turn < 0.05) continue;
                    const limit = Math.sqrt(6 * 25 / turn + 12 * d);
                    if (v > limit) { brake = true; break; }
                }
                I.forward = !brake; I.backward = brake && v > 3; brakes += brake;
                const target = P.at(s + Math.max(7, 0.45 * v));
                I.joyX = Math.max(-1, Math.min(1, -1.6 * Math.sin(Math.atan2(target.x - p.x, target.z - p.z) - __VH.WORLD.vehicles[0].getForwardHeading())));
                H.step(); t += H.dt;
                while (s < P.length) { const a = P.at(s), c = P.at(s + 0.5);
                    if (Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z)) s += 0.5; else break; }
                const a = P.at(s);
                off = Math.max(off, Math.hypot(a.x - p.x, a.z - p.z));
                peak = Math.max(peak, v);
                stall = v < 0.5 ? stall + 1 : 0; maxStall = Math.max(maxStall, stall);
                surf = w.deckHeightAt(p.x, p.z, surf) ?? w.heightAt(p.x, p.z);
                worst = Math.max(worst, Math.abs(H.tire() - surf));
                wet ||= H.wet();
                if (check && Math.hypot(p.x - check[0], p.z - check[1]) < 4) passes.push(+(H.tire()).toFixed(2));
                if (maxStall > 180 || off > 25) break;
            }
            I.forward = I.backward = false; I.joyX = 0;
            return {name, length: Math.round(P.length), distance: Math.round(s), time: +t.toFixed(1), peak: +peak.toFixed(1),
                maxStall: +(maxStall / 60).toFixed(2), worst: +worst.toFixed(3), off: +off.toFixed(1), wet, brakeShare: +(brakes / (t * 60)).toFixed(2), passes,
                pass: s >= P.length - 3 && maxStall <= 180 && worst <= 0.5 && !wet};
        }
        // Crossing of Riverside–Solar Fields#36 over I12–I15#0 (for the over/under record).
        const lane = H.ROADS2.find(r => r.id === 'Riverside–Solar Fields#36').pts, fw = H.ROADS2.find(r => r.id === 'I12–I15#0').pts;
        let cross = null;
        for (let i = 1; i < lane.length; i++) for (let j = 1; j < fw.length; j++) {
            const [a, c] = lane[i - 1], ux = lane[i][0] - a, uz = lane[i][1] - c, [e, f] = fw[j - 1], vx = fw[j][0] - e, vz = fw[j][1] - f;
            const den = ux * vz - uz * vx, k = ((e - a) * vz - (f - c) * vx) / den, m = ((e - a) * uz - (f - c) * ux) / den;
            if (k >= 0 && k <= 1 && m >= 0 && m <= 1) cross = [a + k * ux, c + k * uz];
        }
        return [
            drive('freeway East-I12-I15-I17', ['East–I12#0', 'I12–I15#0', 'I12–I15#159', 'I15–I17#0', 'I15–I17#24']),
            drive('coast across I16', ['C4–C5#0', 'C5–C6#0', 'C5–C6#8', 'C6–I16#0', 'I16–C8#0', 'C8–C9#0', 'C8–C9#4', 'C9–C10#0']),
            drive('lane over Riverside overpass, back under on I12-I15', ['Riverside–Solar Fields#46', 'Riverside–Solar Fields#36', 'Riverside–Solar Fields#0',
                'Riverside–I15#0', 'Riverside–I15#55', 'I12–I15#159', 'I12–I15#0'], cross),
        ];
    });
    for (const r of routes) console.log('RD7 route', JSON.stringify(r));
    const lane = routes[2].passes;
    gate('RD7 routes', routes.every(r => r.pass) && lane.length && Math.max(...lane) - Math.min(...lane) > 4,
        routes.map(r => `${r.name}: ${r.distance}/${r.length} m ${r.time} s max ${r.peak} m/s`).join('; '));
} finally {
    await browser.close();
    if (server) server.kill();
    if (tree) { execFileSync('git', ['worktree', 'remove', '--force', tree]); rmSync(tree, {recursive: true, force: true}); }
}
console.log('RESULT', failures.length ? 'FAIL ' + failures.join(', ') : 'PASS');
if (failures.length) process.exitCode = 1;
