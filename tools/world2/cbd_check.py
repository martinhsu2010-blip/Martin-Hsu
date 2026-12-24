"""T-032 L3a browser gates of the ?cbd=1 downtown. Run at the repository root, Playwright 1.55.0.

CB1 every near archetype (kit parts decoded by the game's own loader) and every block mesh with its
    kit parts: finite, unit normals; the packed instances in use: finite.
CB2 no black or non-finite frame through the game's own EffectComposer. `cb2`: the L3a-1 gate at the
    demo block (64 fixed views, a 60 s walk and drive loop); `cb2city`: 88 views over the whole city and
    a 120 s drive across it at 25 m/s, day to night (--span splits either for parallel runs).
CB5 budgets (PHONE_MED, worst of 28 views, aerial ones included; PHONE_LOW triangles), build slices,
    first show, retained heap; `cost`: frame time against the L3a-1 demo block (the code of BASE, served
    to a second page of the same run).
    hitch = the slowest frame of the first show minus the steady frame of the same view (median of three
    shows; software GPU, readback included); mainThread = the script part of the slowest frame.
CB6 flag off: the same requests, draw calls and heap as BASE (main when the task started).
CB7 the player and a car cannot enter a building, do not stick to walls, drive every street, and the
    follow camera stays outside the buildings. `cb7`: the demo block; `cb7city`: samples of every ring;
    `cb7solid` (L3a-3): fences and walls of every style (L3a-4: outside the parks, which have none), parked cars
    and street furniture stop both.
CB8 three leave/return cycles: bodies, geometries, textures exact, heap within 0.25 MiB
    of the same three trips without the city (moving about grows the game's own heap a little).
CB11 (L3a-3, `cb11`; the plan is checked in cbd_check.mjs) the lamps drawn follow signalState() second by second.
CB9 a drive from the south-west to the north-east edge at 25 m/s, 30 updates a second (and again with
    the CPU slowed four times): every block within 150 m is in full detail, nothing disappears.
Usage: python3 tools/world2/cbd_check.py [--only cb2,cb7] [--span 0-30] [--baseline] [PROFILE ...]
--baseline serves BASE's js/world2/index.js and cbd/ files: the city gates must fail there.
"""
import argparse
import http.server
import json
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright
import town_check as tc
import town_black_check as tb   # also keeps a handle on animate()
from expand_check import heap
from hw2_check import Quiet

BASE = '98b78ee838f42d43df11a951e91ce0d0f532042c'
OLD = {f'js/world2/{f}.js': BASE for f in ('index', 'cbd/index', 'cbd/plan', 'cbd/geometry', 'cbd/material', 'cbd/paint')}
# The flag-off comparison is against the main branch this work started from.
MAIN = {f'js/world2/{f}.js': '1714067d43d5c0adc363b03549069f157a3239d7' for f in ('index', 'cbd/index')}
MIB = 2 ** 20
FLAG = '?world=2&cbd=1'
# x, y, z -> look at. Street, corner, lane, plaza, roof and skyline views of the block.
VIEWS = [[-56, 4.6, -58, -60, 14, -29], [-14, 4, -44, -90, 16, -24], [-128, 4.2, -52, -98, 20, -20], [-12, 4, 20, -80, 8, 20],
         [-50, 4, 76, -52, 16, 40], [-6, 4.5, 88, -70, 30, 56], [-20, 75, -60, -40, 50, -10], [60, 70, -150, -60, 60, 20]]
# The whole city: from 250 m, over the river, the avenues, the roundabout, suburbs, and the four worst
# views of a scan of 432 (18 places, 3 heights, 8 headings).
CITY_VIEWS = [[-180, 250, 330, -180, 20, -220], [-180, 250, -60, -180, 0, -240], [-820, 120, 240, -300, 20, -160], [-150, 5, 470, -180, 60, -100], [-240, 4, -105, -180, 25, -220], [-300, 4, -283, -200, 14, -240],
              [-560, 4, -282, -400, 10, -290], [-468, 4, 72, -300, 20, -100], [-420, 4, -640, -420, 6, -560], [100, 4, 322, -100, 10, 260],
              # L3a-3: Lantern Square, the central park, the wealthy district, the view of Martin's screenshot 2, two of the worst of a scan of 960.
              [-300, 4, -283, -300, 14, -340], [-360, 40, -100, -420, 4, -220], [300, 6, -330, 300, 6, -420], [22, 3.6, -420, -38, 16, -330], [-120, 60, -40, -162, 42, -83], [-120, 4, -40, -60, 8, -40],
              [-120, 3.8, 80, -120, 6.8, -20], [-240, 60, -100, -169, 63, -29], [-60, 60, -49, -131, 63, 22], [-240, 3.8, 80, -169, 6.8, 9],
              # L3a-4: into the central park, Founders Park from above, the shopping street, the closed court of the wealthy district.
              [-424, 4, -172, -420, 3, -215], [180, 40, -395, 180, 0, -462], [-10, 4, -645, 30, 8, -680], [300, 30, -540, 300, 0, -580]]

HELP = """(() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams} = __VH, C = window.C = {};
    if (!w.cbd) throw Error('no CBD block (world2.cbd is ' + w.cbd + ')');
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.view = (v, updates = 2) => {
        const set = () => { PLAYER.body.position.set(v[0], v[1] - 1.55, v[2]); camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
        for (let i = 0; i < updates || !old && i < 9000 && !w.cbd.settled; i++) { set(); w.update(v[0], v[2], 1 / 60); }
        set();
    };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    // Inside a building (any tier's walls moved in by m)?
    const old = !w.cbd.CITY, B = w.cbd.plan.buildings;
    C.solid = (x, y, z, m = 0) => B.find(b => x > b.r[0] && x < b.r[1] && z > b.r[2] && z < b.r[3] || m < 0 ? b.tiers.some(t => y < w.cbd.base + (b.lift || 0) + t.y1 && (!t.y0 || y > w.cbd.base + (b.lift || 0) + t.y0) && t.runs.every(r => (x - r.a[0]) * r.n[0] + (z - r.a[1]) * r.n[1] < -m)) : false);
    C.settled = () => w.cbd.stats.ready && (old || w.cbd.settled);
    C.until = async test => { for (let i = 0; i < 4000 && !test(); i++) { const p = PLAYER.body.position; w.update(p.x, p.z, 1 / 60); S.draw(); await new Promise(r => setTimeout(r, 1)); } if (!test()) throw Error('timeout, block ' + w.cbd.state); };
    // Far away until disposed; back until shown.
    C.leave = async () => { const p = PLAYER.body.position; p.set(1800, w.heightAt(1800, -900) + 1.22, -900); camera.position.set(1800, 60, -900); w.prime(1800, -900); await C.until(() => w.cbd.state === 'idle'); S.draw(); };
    C.enter = async (x = -60, z = old ? -700 : -45) => { const p = PLAYER.body.position; p.set(x, w.heightAt(x, z) + 1.22, z); camera.position.set(x, 40, z); await C.until(C.settled); S.draw(); };
    C.leak = async () => { renderer.getContext().finish(); await new Promise(r => setTimeout(r, 60)); gc(); gc(); const m = renderer.info.memory;
        return {bodies: __VH.physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures, programs: renderer.info.programs.length, state: w.cbd.state}; };
})()"""

GEOMETRY = """async (low) => {
    const G = await import('/js/world2/cbd/geometry.js'), D = await import('/js/world2/cbd/pieces.js'), T = __VH.THREE, parts = await G.loadKit(), rows = {};
    const check = (name, geo) => {
        const g = geo.build(T), {position: p, normal: n, uv} = g.attributes, r = {triangles: g.index.count / 3, bad: 0, worst: 0};
        for (let i = 0; i < p.count; i++) {
            if (![p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)].every(Number.isFinite)) r.bad++;
            const e = Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1); r.worst = Math.max(r.worst, Number.isFinite(e) ? +e.toFixed(4) : 9);
        }
        for (let i = 0; i < g.index.count; i++) if (g.index.getX(i) >= p.count) r.bad++;
        rows[name] = r;
    };
    for (const id of G.ARCH) check(id, G.archetype(parts, id));
    const {plan: city, base, blocks, near} = __VH.world2.cbd;
    for (const c of city.cells) if (c.buildings.length || c.extras.length) { const g = new G.Geo(30000); for (const _ of G.shell(g, c.buildings, base, !low)); for (const _ of G.detail(g, c.buildings, base, low ? null : parts)); for (const e of c.extras) D.structure(g, e, base, !low); check('block ' + c.id, g); }
    const total = Object.entries(rows).filter(([k]) => k.startsWith('block')); rows.blocks = {meshes: total.length, triangles: total.reduce((n, [, r]) => n + r.triangles, 0), bad: total.reduce((n, [, r]) => n + r.bad, 0), worst: Math.max(...total.map(([, r]) => r.worst))}; for (const [k] of total) delete rows[k];
    // The packed instances of the facade bands round the spawn point.
    let instances = 0, badInstances = 0;
    if (near) for (const b of blocks) if (b.near) for (const d of b.near.data) { instances += d.length / 13; for (const v of d) if (!Number.isFinite(v)) badInstances++; }
    return {rows, instances, badInstances};
}"""

# The demo block's 16 points (L3a-1), and 16 across the city: core, mid-rise, shops, gardens, park, quay, country.
POINTS = [[-56, -49], [-108, -32], [-12, -32], [-60, 20], [-100, 20], [-20, 20], [-51, 40], [-51, 66], [-108, 72], [-12, 72], [-60, 78], [-80, -31], [-24, 71], [-120, 20], [0, 20], [-43, 25]]
CITY_POINTS = [[-180, -190], [-240, -300], [-120, -110], [-268, -190], [-360, -160], [-120, -400], [120, -150], [-300, 90], [-480, -200], [-600, 40], [240, -40], [-420, -640], [-660, -480], [-100, 335], [280, 200], [-880, -270],
               [-300, -312], [-420, -220], [300, -376], [180, -700], [-540, -560], [60, -280]]
STILLS = """(points) => {
    const out = {views: 0, nonFinite: 0, black: 0, worstBlack: 0, glErrors: 0, sample: []}, gl = __VH.renderer.getContext(), pts = [];
    // 16 points, four headings, day, dusk and night in turn.
    for (const [x, z] of points) for (let k = 0; k < 4; k++) pts.push([x, z, k]);
    pts.forEach(([x, z, k], i) => {
        C.hour([12, 17.6, 21.5, 6.6][(i + (i >> 2)) % 4]);
        const a = k * Math.PI / 2 + 0.5, y = 3.9 + (i % 5 === 4 ? 40 : 0);
        C.view([x, y, z, x + Math.sin(a) * 10, y + (k % 2 ? 3 : 0.5), z + Math.cos(a) * 10]);
        S.bad = 0; S.draw();
        const black = S.black(); out.views++; out.worstBlack = Math.max(out.worstBlack, black);
        if (S.bad) out.nonFinite++;
        // At night the unlit terrain and sky may be dark: only a mostly black frame counts.
        if (black >= 0.25) out.black++;
        if (gl.getError()) out.glErrors++;
        if ((S.bad || black >= 0.25) && out.sample.length < 5) out.sample.push([x, z, k, +black.toFixed(3), S.bad]);
    });
    out.worstBlack = +out.worstBlack.toFixed(3);
    return out;
}"""

# 0-30 s driving round the block and through the lane, 30-60 s walking the pavements, the lane and the plaza.
# City: a 3 km drive at 25 m/s, 120 s: up the west, through the core and the roundabout, along the shops,
# the demo lane, the diagonal, the garden streets, the quay street and out on the country road.
TOUR = [[-600, 200], [-600, -160], [-360, -160], [-360, -280], [-120, -280], [-120, -160], [0, -160], [0, 20], [-120, 20], [-120, -40], [-240, -40], [-240, -160], [-306, -94], [-600, 200], [-600, 320], [240, 320], [240, 80], [120, 80], [120, -280], [240, -280], [240, -640], [330, -716]]
LOOP = """([from, to, dtMs, tour]) => {
    const {world2: w, STATE, CAM, PLAYER, INPUT, renderer} = __VH, gl = renderer.getContext();
    const paths = [[[-120, -40], [0, -40], [0, 20], [-120, 20], [-120, 80], [0, 80], [0, -40], [-120, -40]], [[-70, -31.5], [-108.2, -31], [-108.2, 17.5], [-60, 18], [-51, 27], [-51, 68], [-12, 71.5], [-12, 18], [-64.6, 16.8], [-64.6, 20]]];
    const at = (P, d) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, Math.atan2(b[0] - a[0], b[1] - a[1])]; d -= l; } return at(P, d); };
    const out = {frames: 0, nonFinite: 0, black: 0, worstBlack: 0, empty: 0, glErrors: 0, maxMs: 0, p50: 0, calls: 0, cameraInside: 0, sample: []}, ms = [];
    C.hour(17.6); renderer.info.autoReset = false; while (gl.getError());
    let mode = '';
    for (let t = from; t < to; t += dtMs / 1000) {
        const car = !!tour || t < 30, [x, z, yaw] = tour ? at(tour, t * 25) : car ? at(paths[0], t * 21) : at(paths[1], (t - 30) * 8.5);
        C.hour(tour ? 15 + 7 * (t % 60) / 60 : 17.6 + 4.4 * (t % 30) / 30);
        if (car) {
            if (mode !== 'car') { H.place(x, z, yaw, 20); mode = 'car'; CAM.initialized = false; }
            const b = H.b; b.position.set(x, Math.max(w.heightAt(x, z), w.deckHeightAt(x, z) ?? -99) + 0.8, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.set(20 * Math.sin(yaw), 0, 20 * Math.cos(yaw)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true;
        } else {
            if (mode !== 'foot') { H.foot(x, z, yaw); mode = 'foot'; INPUT.joyActive = INPUT.shift = false; INPUT.joyY = 0; CAM.initialized = false; }
            PLAYER.body.position.set(x, Math.max(w.heightAt(x, z), w.deckHeightAt(x, z) ?? -99) + 1.4, z); PLAYER.body.velocity.setZero(); PLAYER.heading = yaw; PLAYER.body.aabbNeedsUpdate = true;
        }
        CAM.yaw = yaw + 1.3 * Math.sin(t * 0.9); CAM.lastInput = STATE.time;
        renderer.info.reset(); S.bad = 0;
        const a = performance.now(); S.tick(dtMs); const d = performance.now() - a, black = S.black(), i = renderer.info.render, p = __VH.camera.position;
        ms.push(d); out.frames++; out.calls = Math.max(out.calls, i.calls); out.worstBlack = Math.max(out.worstBlack, black);
        if (!i.calls || !i.triangles) out.empty++;
        if (gl.getError()) out.glErrors++;
        if (S.bad) out.nonFinite++;
        if (black >= 0.25) out.black++;
        const inside = C.solid(p.x, p.y, p.z);
        if (inside) out.cameraInside++;
        if ((S.bad || black >= 0.25 || inside) && out.sample.length < 5) out.sample.push([+t.toFixed(2), +black.toFixed(3), S.bad, inside?.id || '']);
    }
    renderer.info.autoReset = true;
    ms.sort((a, b) => a - b); out.p50 = +ms[ms.length >> 1].toFixed(1); out.maxMs = +ms.at(-1).toFixed(1); out.worstBlack = +out.worstBlack.toFixed(3);
    return out;
}"""

BUDGET = """(views) => {
    const {world2: w} = __VH, g = w.cbd.group, rows = [];
    C.hour(17.6);
    for (const v of views) {
        C.view(v, 3); C.count();
        const on = C.count(); g.visible = false; const off = C.count(); g.visible = true;
        rows.push({view: v.slice(0, 3), calls: on[0] - off[0], triangles: on[1] - off[1], near: w.cbd.stats.nearTriangles, blocks: w.cbd.stats.blocks});
    }
    const layers = new Set(); let textures = 0;
    g.traverse(o => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isDataArrayTexture && !layers.has(u.value)) { layers.add(u.value); textures = [u.value.image.width, u.value.image.height, u.value.image.depth]; } });
    return {rows, atlases: layers.size, atlas: textures, overflow: w.cbd.stats.overflow};
}"""

APPEAR = """async () => {
    const {world2: w, renderer, PLAYER, camera} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), P = PLAYER.body.position, out = [];
    let worst = [0], js = 0;
    const frame = () => { const a = performance.now(); w.update(P.x, P.z, 1 / 60); const u = performance.now(); S.draw(); js = Math.max(js, performance.now() - a); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - a; if (d > worst[0]) worst = [+d.toFixed(1), +(u - a).toFixed(1), w.cbd.state, w.cbd.group?.children.filter(o => o.shown).at(-1)?.name || '']; return d; };
    const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    S.scan = false;
    for (let k = 0; k < 3; k++) {
        await C.leave();
        const z = -45; P.set(1300, 45, z); w.prime(1300, z); const see = () => { camera.position.set(P.x, 40, z); camera.lookAt(-180, 40, -200); camera.updateMatrixWorld(true); }; see();
        const idle = []; for (let i = 0; i < 12; i++) idle.push(frame());
        P.x = 1250; see(); worst = [0]; js = 0; w.cbd.stats.maxSliceMs = 0; const ms = [];
        for (let i = 0; i < 2000 && !w.cbd.stats.ready; i++) { ms.push(frame()); await new Promise(r => setTimeout(r, 1)); }
        // The same view once the block is in: software rendering of the block itself is not a hitch.
        const after = []; for (let i = 0; i < 12; i++) after.push(frame());
        // Then into the middle of it: the blocks round the player are built and shown, one at a time.
        P.x = -60; see(); w.update(P.x, P.z, 1 / 60); const s0 = w.cbd.stats.blockBuilds, blocks = [];
        for (let i = 0; i < 4000 && !C.settled(); i++) { blocks.push(frame()); await new Promise(r => setTimeout(r, 1)); }
        const inside = []; for (let i = 0; i < 12; i++) inside.push(frame());
        out.push({frames: ms.length, idle: +median(idle).toFixed(1), after: +median(after).toFixed(1), hitch: +(Math.max(...ms) - median(after)).toFixed(1), worst: +Math.max(...ms).toFixed(1), at: worst, mainThread: +js.toFixed(1), slice: +w.cbd.stats.maxSliceMs.toFixed(2), ready: C.settled(), blocks: w.cbd.stats.blockBuilds - s0, blockFrames: blocks.length, blockHitch: +(Math.max(...blocks) - median(inside)).toFixed(1), top: ms.slice().sort((p, q) => q - p).slice(0, 5).map(Math.round)});
    }
    S.scan = true;
    const s = w.cbd.stats; return {rounds: out, maxSliceMs: median(out.map(r => r.slice)), hitchMs: median(out.map(r => r.hitch)), blockHitchMs: median(out.map(r => r.blockHitch)), mainThreadMs: Math.max(...out.map(r => r.mainThread)),   // median of three builds: one collector pause is not a slice
         maxStepMs: +s.maxStepMs.toFixed(2), maxStep: s.maxStep, compileMs: +s.showMs.toFixed(1), buildMs: +(s.buildMs / s.builds).toFixed(1), maxLodMs: +s.maxLodMs.toFixed(2)};
}"""

COST = """([poses, n]) => {
    const {camera, renderer, world2: w, PLAYER} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = [];
    S.scan = false;
    for (const [x, y, z, lx, ly, lz] of poses) {
        C.view([x, y, z, lx, ly, lz], 2); S.draw(); C.view([x, y, z, lx, ly, lz], 2); S.draw();
        const ms = [];
        for (let i = 0; i < n; i++) { const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
        out.push(+ms.sort((a, b) => a - b)[n >> 1].toFixed(1));
    }
    return out;
}"""

# Buildings of the city sample: every landmark, then every n-th of each ring (the demo block has its own run).
# C.free: nothing solid within r of a start (a body put down inside a hedge or a car is thrown out of it).
SAMPLE = "C.free = (x, z, r) => !__VH.world2.cbd.spots.some(g => { if (Math.hypot(g.x - x, g.z - z) > g.r + r) return false; const a = g.items; for (let i = 0; i < a.length; i += 7) { const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), s = Math.sin(a[i + 6]), u = Math.max(0, Math.abs(dx * c - dz * s) - a[i + 3]), v = Math.max(0, Math.abs(dx * s + dz * c) - a[i + 5]); if (a[i + 1] + a[i + 4] > 0.4 && u * u + v * v < r * r) return true; } return false; }); C.sample = n => { const B = __VH.world2.cbd.plan.buildings, cells = __VH.world2.cbd.plan.cells, by = {}; for (const b of B) if (cells[b.cell].type !== 'D') (by[b.landmark ? 'landmark' : cells[b.cell].ring] ||= []).push(b); return Object.values(by).flatMap(l => l.filter((b, i) => l.length <= n || i % Math.floor(l.length / n) === 0).slice(0, n)); }; C.demo = () => __VH.world2.cbd.plan.buildings.filter(b => b.index < 14); C.runs = (b, city) => (city ? b.tiers.filter(t => !t.y0) : b.tiers.slice(0, 1)).flatMap(t => t.runs).filter(r => !city || [0.3, 0.6, 0.75].every(f => !C.solid(r.a[0] + r.u[0] * r.len * f + r.n[0] * 0.75, __VH.world2.cbd.base + (b.lift || 0) + 1, r.a[1] + r.u[1] * r.len * f + r.n[1] * 0.75))); 0"
WALK = """([city, part, parts]) => {
    const {world2: w, PLAYER, STATE, INPUT, CAM} = __VH, cbd = w.cbd, list = city ? C.sample(city).filter((b, i) => i % parts === part) : C.demo(), out = {walls: 0, entered: [], stuck: [], notReached: [], tight: 0, lane: null};
    const p = PLAYER.body.position;
    out.buildings = list.length;
    for (const b of list) C.runs(b, city).forEach((r, k) => {
        // At least one of two starts must reach the wall (a tree or lamp may block the other).
        let reached = false, best = 99;
        // Two starts 6 m in front of every wall run, 30 degrees off its normal, 2.5 s into the wall ...
        // A third one 1.2 m from the wall, where a hedge, a pond or a parked car is nearer than 6 m.
        for (const f of [0.3, 0.75, 0.5]) {
            if (f === 0.5 && reached) continue;
            const s = r.len * f, tx = r.a[0] + r.u[0] * s, tz = r.a[1] + r.u[1] * s; let o = f === 0.5 ? 1.2 : 6;
            while (o > 1.2 && C.solid(tx + r.n[0] * o, cbd.base + (b.lift || 0) + 1, tz + r.n[1] * o, -0.9) || o > 1.2 && !C.free(tx + r.n[0] * o, tz + r.n[1] * o, 0.5)) o -= 0.4;
            const x = tx + r.n[0] * o, z = tz + r.n[1] * o, side = f < 0.5 ? 1 : -1, a = Math.atan2(-r.n[0], -r.n[1]);
            // A gap between two houses that is narrower than the player: nothing to reach.
            if (f === 0.5 && C.solid(x, cbd.base + (b.lift || 0) + 1, z, -0.5)) { out.tight++; reached = true; continue; }
            H.foot(x, z, a); out.walls++;
            CAM.yaw = a + 0.35 * side; let inside = false, near = 99;
            for (let i = 0; i < 150; i++) { H.step(); if (C.solid(p.x, Math.max(cbd.base + (b.lift || 0) + 1, p.y - 0.6), p.z, 0.02)) inside = true; near = Math.min(near, Math.abs((p.x - r.a[0]) * r.n[0] + (p.z - r.a[1]) * r.n[1])); }
            if (inside) out.entered.push([b.id, k, f]);
            reached ||= near < (f === 0.5 ? 0.9 : 2.2); best = Math.min(best, near);
            // ... then away from it, straight or at 50 degrees when a post is in the way: 1 s must
            // give at least 1.2 m (no sticking).
            let gone = 0; for (const turn of [0, 0.9, -0.9]) if (gone < 1.2) { const x1 = p.x, z1 = p.z; CAM.yaw = Math.atan2(r.n[0], r.n[1]) + turn; for (let i = 0; i < 60; i++) H.step(); gone = Math.hypot(p.x - x1, p.z - z1); }
            if (gone < 1.2) out.stuck.push([b.id, k, f, +p.x.toFixed(1), +p.z.toFixed(1)]);
        }
        if (!reached) out.notReached.push([b.id, k, +best.toFixed(2)]);
    });
    if (city) { INPUT.joyActive = false; INPUT.shift = false; return out; }
    // Along the lane's north pavement and up the avenue pavement, from end to end.
    const run = (x0, z0, a, dist) => { H.foot(x0, z0, a); let n = 0; while (Math.hypot(p.x - x0, p.z - z0) < dist && n++ < 1500) H.step(); return +(n / 60).toFixed(1); };
    out.lane = [run(-104, 17.4, Math.PI / 2, 88), run(-107.6, -29, 0, 42), run(-104, -30.6, Math.PI / 2, 88)];
    // Feet on the pavement: the ground under the player is the paved level.
    H.foot(-96, -31, 0); INPUT.joyY = 0; for (let i = 0; i < 40; i++) H.step();
    out.feet = +(p.y - 1.22 - cbd.base).toFixed(3);
    INPUT.joyActive = false; INPUT.shift = false;
    return out;
}"""

RIDE = """([city, part, parts]) => {
    const {world2: w, INPUT} = __VH, cbd = w.cbd, list = city ? C.sample(city).filter((b, i) => i % parts === part) : C.demo(), out = {crashes: 0, entered: [], streets: [], kerb: null}, b = H.b.position;
    // 45 degrees into a street wall of every building at 15 and 25 m/s.
    for (const q of list) for (const v of [15, 25]) {
        const r = q.tiers[0].runs.find(r => r.side === q.front && !r.hidden) || q.tiers[0].runs.find(r => !r.hidden), s = r.len * 0.25, d = 9;
        const a = Math.atan2(-r.n[0], -r.n[1]) + Math.PI / 4, hx = Math.sin(a), hz = Math.cos(a);
        const tx = r.a[0] + r.u[0] * s, tz = r.a[1] + r.u[1] * s;
        H.place(tx - hx * d, tz - hz * d, a, v); out.crashes++;
        let inside = false; for (let i = 0; i < 100; i++) { INPUT.forward = true; H.step(); if (C.solid(b.x, cbd.base + (q.lift || 0) + 1, b.z, 0.05)) inside = true; }
        if (inside) out.entered.push([q.id, v]);
    }
    // Down every street in its lane, 4 m right of the centre line on the avenues, 2.3 m on the cross streets (cars
    // park at their kerbs since L3a-3), 1.5 m in the lane, full throttle from 12 m/s.
    // City (from 1 s on: the car is put down at the height of the terrain, 1.2 m under the quay street): whole avenues from edge to edge, both halves of the diagonal, two garden streets, the quay street.
    const streets = city ? [['x -240', -240, -880, -240, 320, 10], ['x 120', 120, 320, 120, -760, 10], ['z -280', -840, -280, 360, -280, 7], ['z 80', 360, 80, -720, 80, 7], ['diagonal-sw', -600, 200, -216, -184, 11], ['diagonal-ne', -144, -256, 240, -640, 11], ['x -600', -600, -760, -600, 200, 5], ['z 320', -480, 320, 360, 320, 5], ['x 360', 360, 320, 360, -640, 5]]
        .filter((q, i) => i % parts === part).map(([id, a, b, c, d, half]) => ({id, a: [a, b], b: [c, d], half})) : cbd.plan.demo.streets;
    for (const s of streets) {
        const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, side = s.half > 9 ? 4 : s.half > 5 ? 2.3 : 1.5, yaw = Math.atan2(ux, uz);
        H.place(s.a[0] + ux * 4 + uz * -side, s.a[1] + uz * 4 + ux * side, yaw, 12); let n = 0, slow = 99, maxY = 0, at = null, worst = null;
        while ((b.x - s.a[0]) * ux + (b.z - s.a[1]) * uz < l - 6 && n++ < 6000) { INPUT.forward = H.b.velocity.length() < 25; H.step();
            // Steered back to its lane; the tyres are at the height floorAt() reports.
            const off = (b.x - s.a[0]) * uz - (b.z - s.a[1]) * ux + side, turn = yaw - Math.max(-0.2, Math.min(0.2, off * 0.05)); if (city) { const v = H.b.velocity, k = Math.hypot(v.x, v.z); H.b.quaternion.setFromEuler(0, turn, 0); v.x = Math.sin(turn) * k; v.z = Math.cos(turn) * k; }
            if (n > (city ? 60 : 30)) { const v = H.b.velocity.length(), y = Math.abs(H.tire() - (w.deckHeightAt(b.x, b.z, b.y) ?? w.heightAt(b.x, b.z))); if (v < slow) { slow = v; at = [+b.x.toFixed(1), +b.z.toFixed(1)]; } if (y > maxY) { maxY = y; worst = [+b.x.toFixed(1), +b.z.toFixed(1)]; } } }
        out.streets.push([s.id, +(n / 60).toFixed(1), +slow.toFixed(1), +maxY.toFixed(3), ...(city ? [at, worst] : [])]);
    }
    if (city) { INPUT.forward = INPUT.joyActive = false; return out; }
    // Over a kerb into the plaza at 12 m/s: no jolt above 0.6 m, still moving.
    // (Between the cars parked in front of it.)
    const cars = ['car', 'van'].flatMap(k => { const {data} = cbd.plan.props[k], l = []; for (let i = 0; i < data.length; i += 5) if (Math.abs(data[i + 2] - 75) < 9) l.push(data[i]); return l; }), gap = [-56.4, -55, -53.6, -52.2, -50.8, -49.4, -48, -46.6].find(x => cars.every(c => Math.abs(c - x) > 3.6)) ?? -56.4;
    H.place(gap, 84, Math.PI, 12); let top = 0; for (let i = 0; i < 70; i++) { INPUT.forward = true; H.step(); top = Math.max(top, b.y - cbd.base); }
    out.kerb = {x: gap, z: +b.z.toFixed(1), top: +top.toFixed(2), speed: +H.b.velocity.length().toFixed(1)};
    INPUT.forward = INPUT.joyActive = false;
    return out;
}"""

FOLLOW = """([city, part, parts]) => {
    const {world2: w, CAM, PLAYER, STATE, INPUT, camera} = __VH, out = {poses: 0, inside: [], minDist: 99}, p = PLAYER.body.position, c = camera.position;
    // Backed against every street wall, the follow camera swung through eight headings.
    for (const q of city ? C.sample(city).filter((b, i) => i % parts === part) : C.demo()) for (const r of C.runs(q, city)) {
        if (r.hidden) continue;
        const s = r.len * 0.6, x = r.a[0] + r.u[0] * s + r.n[0] * 0.75, z = r.a[1] + r.u[1] * s + r.n[1] * 0.75;
        H.foot(x, z, 0); INPUT.joyActive = INPUT.shift = false; INPUT.joyY = 0; CAM.initialized = false;
        for (let k = 0; k < 8; k++) {
            CAM.yaw = k * Math.PI / 4;
            for (let i = 0; i < 2; i++) { p.x = x; p.z = z; CAM.lastInput = STATE.time; S.tick(34); }
            out.poses++; out.minDist = Math.min(out.minDist, Math.hypot(c.x - p.x, c.z - p.z, c.y - p.y - 1.55));
            if (C.solid(c.x, c.y, c.z)) out.inside.push([q.id, k]);
        }
    }
    out.minDist = +out.minDist.toFixed(2);
    return out;
}"""


def session(a, profile, query=FLAG, viewport=(480, 222), help=True, baseline=None, old=OLD):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=old if (a.baseline if baseline is None else baseline) else None)
    page.evaluate(tb.SETUP)
    if help:
        page.evaluate(HELP)
        page.evaluate(SAMPLE)
    return ctx, page, errors, cdp


def cb1(a, profile):
    ctx, page, errors, _ = session(a, profile)
    r = page.evaluate(GEOMETRY, profile == 'PHONE_LOW')
    ctx.close()
    ok = all(not v['bad'] and v['worst'] < 0.01 for v in r['rows'].values()) and not r['badInstances'] and bool(r['instances']) == (profile != 'PHONE_LOW') and not errors   # no near level on PHONE_LOW
    return ok, dict(**r, errors=errors[:3])


def cb2(a, profile, city=False):
    ctx, page, errors, _ = session(a, profile, viewport=(400, 185))
    lo, hi = map(float, (a.span or ('0-120' if city else '0-60')).split('-'))
    if city:
        page.evaluate("if (!__VH.world2.cbd.CITY) throw Error('only the demo block')")
    r = dict(stills=page.evaluate(STILLS, CITY_POINTS if city else POINTS) if lo == 0 else None, loop=page.evaluate(LOOP, [lo, hi, 1000 / a.fps, TOUR if city else None]), span=[lo, hi])
    ctx.close()
    ok = not errors and not any(v[k] for v in (r['stills'], r['loop']) if v for k in ('nonFinite', 'black', 'glErrors')) and not r['loop']['empty'] and not r['loop']['cameraInside']
    return ok, dict(**r, errors=errors[:3])


def cb2city(a, profile):
    return cb2(a, profile, True)


def cb5(a, profile):
    low = profile == 'PHONE_LOW'
    ctx, page, errors, cdp = session(a, profile, viewport=(844, 390))
    page.evaluate("if (!__VH.world2.cbd.CITY) throw Error('only the demo block')")
    r = page.evaluate(BUDGET, VIEWS + CITY_VIEWS)
    worst = dict(calls=max(v['calls'] for v in r['rows']), triangles=max(v['triangles'] for v in r['rows']))
    page.evaluate('C.leave()')
    for _ in range(3):
        page.evaluate('C.enter()')
        page.evaluate('C.leave()')
    before = heap(page, cdp)['total']
    page.evaluate('C.enter()')
    resident = heap(page, cdp)['total']
    page.evaluate('C.leave()')
    after = heap(page, cdp)['total']
    # The plan (streets, buildings, planting) is made at startup and stays: the page without the flag as the reference.
    ctx0, page0, _, cdp0 = session(a, profile, '?world=2', viewport=(844, 390), help=False)
    plan = heap(page, cdp)['total'] - heap(page0, cdp0)['total']
    ctx0.close()
    mem = dict(planMiB=round(plan / MIB, 2), residentMiB=round((resident - before) / MIB, 2), afterMiB=round((after - before) / MIB, 3))
    show = page.evaluate(APPEAR)
    ctx.close()
    size = r['atlas'][0] * 4 if r['atlas'][2] == 34 else 9999   # 32 layers = two atlases of 4 x 4, and the two that T-036 allows for the shops
    ok = (worst['calls'] <= 80 and worst['triangles'] <= (240000 if low else 500000) and not r['overflow'] and max(v['blocks'] for v in r['rows']) > 1 and r['atlases'] <= 2 and size <= (512 if low else 1024) and mem['residentMiB'] + mem['planMiB'] <= 32
          and mem['afterMiB'] <= 0.25 and show['maxSliceMs'] <= 4 and show['hitchMs'] <= 100 and show['blockHitchMs'] <= 100 and show['mainThreadMs'] <= 100 and all(v['ready'] for v in show['rounds']) and not errors)
    return ok, dict(worst=worst, views=r['rows'], atlas=r['atlas'], heap=mem, show=show, errors=errors[:3])


def cost(a, profile):
    """Frame time: the worst of the city's views against the worst of the L3a-1 block's own eight views
    with the code of BASE, in two pages of the same browser, rounds interleaved."""
    pages = {}
    for side, views in (('demo', VIEWS), ('city', VIEWS + CITY_VIEWS)):
        ctx, page, errors, _ = session(a, profile, viewport=(844, 390), baseline=side == 'demo')
        page.evaluate('C.enter(-60, -45)')
        page.evaluate('C.hour(17.6)')
        pages[side] = (ctx, page, errors, views, [])
    assert pages['city'][1].evaluate('!!__VH.world2.cbd.CITY') and not pages['demo'][1].evaluate('!!__VH.world2.cbd.CITY')
    for _ in range(a.rounds):
        for ctx, page, errors, views, rows in pages.values():
            rows.append(page.evaluate(COST, [views, 5]))
    med = {k: [sorted(v[i] for v in p[4])[len(p[4]) // 2] for i in range(len(p[3]))] for k, p in pages.items()}
    errors = [e for p in pages.values() for e in p[2]]
    for p in pages.values():
        p[0].close()
    ratio = max(med['city']) / max(med['demo'])
    return ratio <= 1.7 and not errors, dict(ratio=round(ratio, 3), worstDemo=max(med['demo']), worstCity=max(med['city']), demo=med['demo'], city=med['city'], errors=errors[:3])


def cb6(a, profile):
    rows = {}
    # T-034: the sky came after MAIN. The pages run without it (sky=0 draws exactly what main draws: sky_check.py K7) and
    # main's index.js imports its files too, so files, heap and draw calls are compared as strictly as before.
    index = 'js/world2/index.js'
    old = {**MAIN, index: subprocess.check_output(['git', 'show', f'{MAIN[index]}:{index}']) + b"\nimport './sky/index.js';\n"}
    for side, query in (('head', '?world=2&sky=0'), ('main', '?world=2'), ('cbd0', '?world=2&cbd=0&sky=0'), ('world1', '?world=1&cbd=1'), ('world1main', '?world=1')):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        if side.startswith('world1'):
            ctx = patched(viewport={'width': 480, 'height': 222}, service_workers='block', user_agent='Android Mobile')
            page, errors = ctx.new_page(), []
            page.goto(a.url + query, wait_until='load')
            page.wait_for_timeout(6000)
            rows[side] = dict(cbd=sum('/world2/' in u for u in seen))
        else:
            a.browser.new_context = patched
            try:
                ctx, page, errors, cdp = session(a, profile, query, help=False, baseline=side == 'main', old=old)
            finally:
                a.browser.new_context = new
            heaps = [heap(page, cdp)['total'] for _ in range(3)]
            views = page.evaluate("""(poses) => poses.map(([x, z]) => { const {world2: w, camera, renderer} = __VH, i = renderer.info; w.prime(x, z); camera.position.set(x, w.heightAt(x, z) + 4, z); camera.lookAt(x - 40, w.heightAt(x, z) + 6, z + 60);
                camera.updateMatrixWorld(true); S.draw(); i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; })""", [[96, 24], [-60, 20], *tc.FAR])
            rows[side] = dict(files=sorted(set(seen)), cbd=sum('/cbd/' in u for u in seen), heap=min(heaps), views=views, spawn=page.evaluate('[__VH.PLACES?.spawn || __VH.world2.PLACES.spawn].map(s => [s.x, s.z])[0]'), errors=errors[:2])
        ctx.close()
    h, m, z = rows['head'], rows['main'], rows['cbd0']
    extra = sorted(set(h['files']) ^ set(m['files'])) + sorted(set(z['files']) ^ set(m['files']))
    delta = round((h['heap'] - m['heap']) / MIB, 3)
    flagged = False
    if not a.baseline:
        ctx, page, errors, _ = session(a, profile)
        flagged = page.evaluate('!!__VH.world2.cbd')
        ctx.close()
    ok = (not extra and not any(r['cbd'] for r in rows.values()) and h['views'] == m['views'] == z['views'] and h['spawn'] == m['spawn'] == z['spawn'] and abs(delta) <= 0.05
          and flagged and not h['errors'] + z['errors'])
    return ok, dict(files=len(h['files']), differentFiles=extra[:6], cbdRequests={k: r['cbd'] for k, r in rows.items()}, callsHead=h['views'], callsMain=m['views'], heapDeltaMiB=delta, spawn=[h['spawn'], m['spawn']], flagLoads=flagged)


def cb7city(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate("if (!__VH.world2.cbd.CITY) throw Error('only the demo block')")
    q = [6, part, parts]
    r = dict(part=a.part, walk=page.evaluate(WALK, q), ride=page.evaluate(RIDE, q), camera=page.evaluate(FOLLOW, q))
    ctx.close()
    w, d, c = r['walk'], r['ride'], r['camera']
    ok = not w['entered'] and not w['stuck'] and not w['notReached'] and not d['entered'] and all(s[2] > 8 and s[3] < 0.12 for s in d['streets']) and not c['inside'] and not errors
    return ok, dict(**r, errors=errors[:3])


SOLID = """async ([part, parts]) => {
    const {world2: w, INPUT, PLAYER, CAM} = __VH, {solids} = await import('/js/world2/cbd/solids.js'), cbd = w.cbd, city = cbd.plan, by = {}, p = PLAYER.body.position, out = {kinds: {}, through: []};
    const add = (k, q) => (by[k] ||= []).push(q);
    for (const c of city.cells) if (c.slab) for (const e of c.extras) if (e.kind === 'fence' ? e.hx > 3 : ['kiosk', 'newsstand', 'busstop', 'subway', 'postbox', 'garages', 'shed', 'fountain', 'beacon', 'statue'].includes(e.kind)) { const [x, z, hu, hv, , top, ry] = solids(e)[0]; add(e.kind === 'fence' ? 'fence ' + e.style : e.kind, [x, z, hu, hv, ry, top]); }
    // Parked cars and vans: from the side (their own u axis is half the width), so turned by 90 degrees here.
    for (const [k, a, b] of [['car', 0.92, 2.2], ['van', 1, 2.5]]) { const {data} = city.props[k]; for (let i = 0; i < data.length; i += 5) add(k, [data[i], data[i + 2], b, a, data[i + 3] + Math.PI / 2, 1.4]); }
    for (const [k, r] of [['signal', 0.14], ['lamp', 0.13]]) { const {data} = city.props[k]; for (let i = 0; i < data.length; i += 5) add(k, [data[i], data[i + 2], r, r, data[i + 3], 5]); }
    // A style with few runs (L3a-4: the parks have none any more) is tried at three places along each run, not only in the middle.
    for (const k in by) if (k.startsWith('fence') && by[k].length < 6) by[k] = by[k].flatMap(([x, z, hu, hv, ry, top]) => [0, -1, 1].map(i => [x + Math.cos(ry) * i * hu * 2 / 3, z - Math.sin(ry) * i * hu * 2 / 3, hu / 3, hv, ry, top]));
    Object.entries(by).forEach(([kind, list], n) => {
        if (n % parts !== part) return;
        const o = out.kinds[kind] = {all: list.length, foot: 0, car: 0}, step = Math.max(1, Math.floor(list.length / 9));
        for (let i = 0; i < list.length && Math.min(o.foot, o.car) < 6; i += step) for (const side of [1, -1]) for (const [who, d, v] of [['foot', 3.5, 0], ['car', 8, 15], ['car', 8, 25]]) {
            const [x, z, hu, hv, ry, top] = list[i], s = Math.sin(ry), c = Math.cos(ry), sx = x + s * side * (hv + d), sz = z + c * side * (hv + d), a = Math.atan2(-s * side, -c * side), at = who === 'foot' ? p : H.b.position;
            if ([0.3, 0.6, 1].some(f => C.solid(x + s * side * (hv + d * f), cbd.base + 1, z + c * side * (hv + d * f), -1.5)) || !C.free(sx, sz, who === 'foot' ? 0.6 : 2.6)) continue;
            if (who === 'foot') { H.foot(sx, sz, a); CAM.yaw = a; } else H.place(sx, sz, a, v);
            let touched = false, through = false; const floor = (w.cbd.floorAt(x, z) ?? w.heightAt(x, z)) + top - (who === 'foot' ? 0.6 : 0.3);
            for (let k = 0; k < (who === 'foot' ? 110 : 80); k++) { if (who === 'car') INPUT.forward = true; H.step(); const dx = at.x - x, dz = at.z - z, u = dx * c - dz * s, q = (dx * s + dz * c) * side; if (Math.abs(u) < hu + 0.2 && q < hv + (who === 'foot' ? 0.9 : 3)) touched = true; 
                // Over its top (a low fence can be jumped, and a running player rolls over it) is not through it.
                if (Math.abs(u) < hu - 0.05 && q < 0 && q > -hv - 1 && at.y - (who === 'foot' ? 1.22 : 0.6) < floor) through = true; }
            // Something else may stand in the way: only runs that came close count.
            if (touched) o[who]++;
            if (through) out.through.push([kind, who, v, +x.toFixed(1), +z.toFixed(1), side]);
        }
    });
    INPUT.forward = INPUT.joyActive = INPUT.shift = false; INPUT.joyY = 0;
    return out;
}"""


def cb7solid(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(SOLID, [part, parts])
    ctx.close()
    kinds = r['kinds']
    ok = bool(kinds) and not r['through'] and all(k['foot'] >= 1 and (k['car'] >= 1 or not (n.startswith('fence') or n in ('car', 'van'))) for n, k in kinds.items()) and (parts > 1 or {'car', 'van', 'fence iron', 'fence hedge', 'fence wall', 'fence picket', 'fence plank', 'fence high'} <= set(kinds)) and not errors
    return ok, dict(part=a.part, **r, errors=errors[:3])


# The lamps round the camera over two cycles, one frame a second: iCell.x of the pool = the lit lens.
LAMPS = """() => {
    const cbd = __VH.world2.cbd, clock = cbd.signalClock, mesh = cbd.group.children.find(o => o.name.endsWith('signal')), {data} = cbd.plan.props.signal, S = cbd.signals, seen = {}, out = {junctions: S.length, lamps: 0, wrong: 0, changes: 0, both: 0};
    C.view([-240, 4, -280, -200, 8, -240], 3);
    const near = []; for (let i = 0; i < data.length; i += 5) for (let k = 0; k < mesh.count; k++) if (Math.hypot(mesh.instanceMatrix.array[k * 16 + 12] - data[i], mesh.instanceMatrix.array[k * 16 + 14] - data[i + 2]) < 0.05) near.push([k, S[data[i + 4] >> 2], ['NS', 'EW', 'D'][data[i + 4] & 3]]);
    out.lamps = near.length; const NAME = ['red', 'yellow', 'green'], start = clock.offset;
    for (let t = 0; t < 160; t++) {
        clock.offset = start + t; __VH.world2.update(-240, -280, 1 / 60);
        const now = clock.now(), go = {};
        for (const [k, s, group] of near) {
            const lit = NAME[mesh.geometry.attributes.iCell.array[k * 4]], a = cbd.signalState(s.id, now)[group], b = cbd.signalState(s.id, now - 0.4)[group], key = s.id + group;
            if (lit !== a && lit !== b) out.wrong++;
            if (seen[key] && seen[key] !== lit) out.changes++;
            seen[key] = lit; if (lit !== 'red') (go[s.id] ||= new Set()).add(group);
        }
        for (const g of Object.values(go)) if (g.size > 1) out.both++;
    }
    clock.offset = start;
    return out;
}"""


def cb11(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(LAMPS)
    ctx.close()
    return r['lamps'] >= 4 and r['junctions'] >= 40 and not r['wrong'] and not r['both'] and r['changes'] >= 6 and not errors, dict(**r, errors=errors[:3])


def cb7(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = dict(walk=page.evaluate(WALK, [0, 0, 1]), ride=page.evaluate(RIDE, [0, 0, 1]), camera=page.evaluate(FOLLOW, [0, 0, 1]))
    ctx.close()
    w, d, c = r['walk'], r['ride'], r['camera']
    ok = (not w['entered'] and not w['stuck'] and not w['notReached'] and max(w['lane']) < 24 and abs(w['feet'] - 0.16) < 0.03 and not d['entered']
          and all(s[2] > 8 for s in d['streets']) and d['kerb']['top'] < 1.6 and d['kerb']['speed'] > 5 and not c['inside'] and not errors)
    return ok, dict(**r, errors=errors[:3])


# The same trip with and without the block (main has none): 130 frames at the block, 20 far away.
TRIP = """async () => {
    const {world2: w, PLAYER, camera} = __VH, p = PLAYER.body.position;
    for (const [x, z, y, n] of [[-60, -45, 40, 130], [1800, -900, 60, 20]]) {
        p.set(x, w.heightAt(x, z) + 1.22, z); camera.position.set(x, y, z);
        if (n < 100) w.prime(x, z);
        for (let i = 0; i < n || w.cbd && (n > 100 ? !w.cbd.settled : w.cbd.state !== 'idle'); i++) { if (i > 4000) throw Error('timeout'); w.update(p.x, p.z, 1 / 60); S.draw(); await new Promise(r => setTimeout(r, 1)); }
        if (n > 100 && w.cbd) window.inside = [__VH.physicsWorld.bodies.length, __VH.renderer.info.memory.geometries, __VH.renderer.info.memory.textures, w.cbd.state];
    }
}"""
COUNTS = "(() => { const m = __VH.renderer.info.memory; return {bodies: __VH.physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures, programs: __VH.renderer.info.programs.length}; })()"


def cb8(a, profile):
    # WebGL wrappers go one or more collections later: one reading alone moves by up to 0.2 MiB, on main as well.
    # What is leaked stays in every reading, so the lowest of four is the heap.
    def settled(page, cdp):
        low = heap(page, cdp)['total']
        for _ in range(3):
            page.evaluate('new Promise(r => setTimeout(r, 100))')
            low = min(low, heap(page, cdp)['total'])
        return low
    out = {}
    for side in ('block', 'main'):
        ctx, page, errors, cdp = session(a, profile, FLAG if side == 'block' else '?world=2', viewport=(320, 148), help=side == 'block', baseline=True if side == 'main' else None)
        for _ in range(8):   # warm up code and caches
            page.evaluate(TRIP)
        before, h0, rows = page.evaluate(COUNTS), settled(page, cdp), []
        for _ in range(a.cycles):
            page.evaluate(TRIP)
            rows.append(dict(after=page.evaluate(COUNTS), heapMiB=round((settled(page, cdp) - h0) / MIB, 3)))
        out[side] = dict(before=before, inside=page.evaluate('window.inside'), cycles=rows, errors=errors[:3])
        ctx.close()
    b, m = out['block'], out['main']
    net = [round(x['heapMiB'] - y['heapMiB'], 3) for x, y in zip(b['cycles'], m['cycles'])]
    ok = not b['errors'] and all(r['after'] == b['before'] for r in b['cycles']) and max(net) <= 0.25 and b['inside'][3] == 'ready' and b['inside'][1] > b['before']['geometries']
    return ok, dict(netHeapMiB=net, **out)


DRIVE = """async ([fps, speed]) => {
    const {world2: w, PLAYER, camera} = __VH, cbd = w.cbd, P = PLAYER.body.position, sky = cbd.group.getObjectByName('W2 cbd skyline'), u = cbd.group.getObjectByName('W2 cbd ground');
    if (!cbd.CITY) throw Error('only the demo block');
    const from = [-642, 242], to = [300, -700], l = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l];
    const mask = sky.material.uniforms.uHidden.value, out = {frames: 0, seconds: +(l / speed).toFixed(1), late: 0, gone: 0, twice: 0, nearest: 1e9, colliderLate: 0, maxBlocks: 0, built: 0, maxUpdateMs: 0, pendingMax: 0, sample: []};
    const at = s => { const x = from[0] + d[0] * s, z = from[1] + d[1] * s; P.set(x, cbd.base + 1.4, z); camera.position.set(x - d[0] * 6, cbd.base + 3.4, z - d[1] * 6); camera.lookAt(x, cbd.base + 2, z); camera.updateMatrixWorld(true); return [x, z]; };
    let [x, z] = at(0); await C.until(C.settled); S.draw();
    const s0 = cbd.stats.blockBuilds;
    for (let s = 0; s < l; s += speed / fps) {
        [x, z] = at(s);
        const t = performance.now(); w.update(x, z, 1 / fps); out.maxUpdateMs = Math.max(out.maxUpdateMs, performance.now() - t); out.frames++;
        if (out.frames % 4 === 0) { S.draw(); await new Promise(r => setTimeout(r, 0)); }
        out.pendingMax = Math.max(out.pendingMax, cbd.stats.pending); out.maxBlocks = Math.max(out.maxBlocks, cbd.stats.blocks);
        if (!sky.visible || !u.visible || !cbd.group.parent) out.gone++;
        for (const b of cbd.blocks) {
            const c = camera.position, gap = Math.hypot(Math.max(b.x0 - c.x, 0, c.x - b.x1), Math.max(b.z0 - c.z, 0, c.z - b.z1)), shown = !!b.mesh && b.mesh.visible && b.mesh.parent === cbd.group, hidden = !!(mask[b.c.id >> 5] >>> (b.c.id & 31) & 1);
            // Every block is drawn exactly once: as its silhouette or as its own mesh.
            if (!shown && hidden) out.gone++; if (shown && !hidden) out.twice++;
            const full = shown && b.mesh.geometry.drawRange.count === Infinity;
            if (!full) out.nearest = Math.min(out.nearest, gap);
            if (gap < 150 && !full) { out.late++; if (out.sample.length < 5) out.sample.push([+s.toFixed(0), b.c.id, +gap.toFixed(0)]); }
        }
        for (let i = 0; i < cbd.spots.length; i++) { const q = cbd.spots[i]; if (Math.hypot(q.x - x, q.z - z) - q.r < 60 && !cbd.liveSet[i]) out.colliderLate++; }
    }
    out.built = cbd.stats.blockBuilds - s0; out.nearest = +out.nearest.toFixed(1); out.maxUpdateMs = +out.maxUpdateMs.toFixed(1); out.overflow = cbd.stats.overflow; out.dropped = cbd.stats.dropped; out.peakBodies = cbd.stats.peak;
    return out;
}"""


def cb9(a, profile):
    rows = {}
    for slow in (1, 4):
        ctx, page, errors, cdp = session(a, profile, viewport=(320, 148))
        cdp.send('Emulation.setCPUThrottlingRate', dict(rate=slow))
        rows[f'cpu/{slow}'] = dict(**page.evaluate(DRIVE, [30, 25]), errors=errors[:3])
        ctx.close()
    ok = all(not r['late'] and not r['gone'] and not r['twice'] and not r['colliderLate'] and not r['overflow'] and not r['dropped'] and r['built'] > 20 and not r['errors'] for r in rows.values())
    return ok, rows


GATES = dict(cb1=cb1, cb2=cb2, cb2city=cb2city, cb5=cb5, cost=cost, cb6=cb6, cb7=cb7, cb7city=cb7city, cb7solid=cb7solid, cb11=cb11, cb8=cb8, cb9=cb9)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--span', default='')
    p.add_argument('--part', default='0/1')
    p.add_argument('--rounds', type=int, default=3)
    p.add_argument('--fps', type=int, default=15)
    p.add_argument('--cycles', type=int, default=3)
    p.add_argument('--baseline', action='store_true')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        a.browser = tc.launch(pw)
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                label = {'cost': 'CB5 frame time', 'cb2city': 'CB2 city', 'cb7city': 'CB7 city', 'cb7solid': 'CB7 solid'}.get(name, name.upper())
                try:
                    good, detail = GATES[name](a, profile)
                except Exception as e:   # a gate that cannot run has failed
                    good, detail = False, dict(error=str(e).split('\n')[0][:300])
                ok &= tc.gate(label, bool(good), dict(profile=profile, **detail))
        a.browser.close()
    server.shutdown()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
