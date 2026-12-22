"""T-032 L3a-1 browser gates of the ?cbd=1 downtown block. Run at the repository root, Playwright 1.55.0.

CB1 every near archetype (kit parts decoded by the game's own loader): finite, unit normals.
CB2 no black or non-finite frame through the game's own EffectComposer: 64 fixed views, and a 60 s
    walk and drive loop through the real animate() (--span splits it for parallel runs).
CB5 budgets (PHONE_MED, block resident, worst of 8 views; PHONE_LOW triangles), build slices, first
    show, retained heap, frame time against the worst existing town.
    hitch = the slowest frame of the first show minus the steady frame of the same view (median of three
    shows; software GPU, readback included); mainThread = the script part of the slowest frame.
CB6 flag off: the same requests, draw calls and heap as --base (main when the task started).
CB7 the player and a car cannot enter a building, do not stick to walls, drive every street, and the
    follow camera stays outside the buildings.
CB8 three leave/return cycles: bodies, geometries, textures exact, heap within 0.25 MiB
    of the same three trips on main (moving about grows the game's own heap by about 0.1 MiB a trip).
Usage: python3 tools/world2/cbd_check.py [--only cb2,cb7] [--span 0-30] [--baseline] [PROFILE ...]
--baseline serves the base commit's js/world2/index.js: every gate must fail there.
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

BASE = 'c0f5b8d14b0cbcc74ecc531a2e742f6ba2426c9d'
MIB = 2 ** 20
FLAG = '?world=2&cbd=1'
# x, y, z -> look at. Street, corner, lane, plaza, roof and skyline views of the block.
VIEWS = [[-56, 4.6, -58, -60, 14, -29], [-14, 4, -44, -90, 16, -24], [-128, 4.2, -52, -98, 20, -20], [-12, 4, 20, -80, 8, 20],
         [-50, 4, 76, -52, 16, 40], [-6, 4.5, 88, -70, 30, 56], [-20, 75, -60, -40, 50, -10], [60, 70, -150, -60, 60, 20]]

HELP = """(() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams} = __VH, C = window.C = {};
    if (!w.cbd) throw Error('no CBD block (world2.cbd is ' + w.cbd + ')');
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.view = (v, updates = 2) => {
        const set = () => { PLAYER.body.position.set(v[0], v[1] - 1.55, v[2]); camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
        for (let i = 0; i < updates; i++) { set(); w.update(v[0], v[2], 1 / 60); }
        set();
    };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    // Inside a solid (tier rectangle shrunk by m; the landmark's cut corner is open)?
    C.solid = (x, y, z, m = 0) => w.cbd.plan.buildings.find(b => b.tiers.some((t, i) => {
        const r = t.rect, top = w.cbd.base + t.y1;
        return x > r[0] + m && x < r[1] - m && z > r[2] + m && z < r[3] - m && y < top && (!i || y > w.cbd.base + t.y0) && (!b.corner || x - r[0] + z - r[2] > b.corner + m * 1.5);
    }));
    C.until = async test => { for (let i = 0; i < 4000 && !test(); i++) { const p = PLAYER.body.position; w.update(p.x, p.z, 1 / 60); S.draw(); await new Promise(r => setTimeout(r, 1)); } if (!test()) throw Error('timeout, block ' + w.cbd.state); };
    // Far away until disposed; back until shown.
    C.leave = async () => { const p = PLAYER.body.position; p.set(1800, w.heightAt(1800, -900) + 1.22, -900); camera.position.set(1800, 60, -900); w.prime(1800, -900); await C.until(() => w.cbd.state === 'idle'); S.draw(); };
    C.enter = async (x = -60, z = -700) => { const p = PLAYER.body.position; p.set(x, w.heightAt(x, z) + 1.22, z); camera.position.set(x, 40, z); await C.until(() => w.cbd.stats.ready); S.draw(); };
    C.leak = async () => { renderer.getContext().finish(); await new Promise(r => setTimeout(r, 60)); gc(); gc(); const m = renderer.info.memory;
        return {bodies: __VH.physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures, programs: renderer.info.programs.length, state: w.cbd.state}; };
})()"""

GEOMETRY = """async (low) => {
    const G = await import('/js/world2/cbd/geometry.js'), T = __VH.THREE, parts = await G.loadKit(), rows = {};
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
    const {planBlock} = await import('/js/world2/cbd/plan.js'), it = G.staticMeshes(planBlock(), 2.2, parts, true);
    let s; while (!(s = it.next()).done);
    for (const k in s.value) check(k, s.value[k]);
    // The arrays the block uploads for its instances.
    const near = __VH.world2.cbd.near; let instances = 0, badInstances = 0;
    if (near) for (const d of near.data) { instances += d.length / 13; for (const v of d) if (!Number.isFinite(v)) badInstances++; }
    return {rows, instances, badInstances};
}"""

STILLS = """() => {
    const out = {views: 0, nonFinite: 0, black: 0, worstBlack: 0, glErrors: 0, sample: []}, gl = __VH.renderer.getContext(), pts = [];
    // 16 points round and inside the block, four headings, day, dusk and night in turn.
    for (const [x, z] of [[-56, -49], [-108, -32], [-12, -32], [-60, 20], [-100, 20], [-20, 20], [-51, 40], [-51, 66], [-108, 72], [-12, 72], [-60, 78], [-80, -31], [-24, 71], [-120, 20], [0, 20], [-43, 25]]) for (let k = 0; k < 4; k++) pts.push([x, z, k]);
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
LOOP = """([from, to, dtMs]) => {
    const {world2: w, STATE, CAM, PLAYER, INPUT, renderer} = __VH, gl = renderer.getContext();
    const paths = [[[-120, -40], [0, -40], [0, 20], [-120, 20], [-120, 80], [0, 80], [0, -40], [-120, -40]], [[-70, -31.5], [-108.2, -31], [-108.2, 17.5], [-60, 18], [-51, 27], [-51, 68], [-12, 71.5], [-12, 18], [-64.6, 16.8], [-64.6, 20]]];
    const at = (P, d) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, Math.atan2(b[0] - a[0], b[1] - a[1])]; d -= l; } return at(P, d); };
    const out = {frames: 0, nonFinite: 0, black: 0, worstBlack: 0, empty: 0, glErrors: 0, maxMs: 0, p50: 0, calls: 0, cameraInside: 0, sample: []}, ms = [];
    C.hour(17.6); renderer.info.autoReset = false; while (gl.getError());
    let mode = '';
    for (let t = from; t < to; t += dtMs / 1000) {
        const car = t < 30, [x, z, yaw] = car ? at(paths[0], t * 21) : at(paths[1], (t - 30) * 8.5);
        C.hour(17.6 + 4.4 * (t % 30) / 30);
        if (car) {
            if (mode !== 'car') { H.place(x, z, yaw, 20); mode = 'car'; CAM.initialized = false; }
            const b = H.b; b.position.set(x, w.heightAt(x, z) + 0.8, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.set(20 * Math.sin(yaw), 0, 20 * Math.cos(yaw)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true;
        } else {
            if (mode !== 'foot') { H.foot(x, z, yaw); mode = 'foot'; INPUT.joyActive = INPUT.shift = false; INPUT.joyY = 0; CAM.initialized = false; }
            PLAYER.body.position.set(x, w.heightAt(x, z) + 1.4, z); PLAYER.body.velocity.setZero(); PLAYER.heading = yaw; PLAYER.body.aabbNeedsUpdate = true;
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
        rows.push({view: v.slice(0, 3), calls: on[0] - off[0], triangles: on[1] - off[1], near: w.cbd.stats.nearTriangles});
    }
    const layers = new Set(); let textures = 0;
    g.traverse(o => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isDataArrayTexture && !layers.has(u.value)) { layers.add(u.value); textures = [u.value.image.width, u.value.image.height, u.value.image.depth]; } });
    return {rows, atlases: layers.size, atlas: textures};
}"""

APPEAR = """async () => {
    const {world2: w, renderer, PLAYER, camera} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), P = PLAYER.body.position, out = [];
    let worst = [0], js = 0;
    const frame = () => { const a = performance.now(); w.update(P.x, P.z, 1 / 60); const u = performance.now(); S.draw(); js = Math.max(js, performance.now() - a); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - a; if (d > worst[0]) worst = [+d.toFixed(1), +(u - a).toFixed(1), w.cbd.state, w.cbd.group?.children.filter(o => o.shown).at(-1)?.name || '']; return d; };
    const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    S.scan = false;
    for (let k = 0; k < 3; k++) {
        await C.leave();
        const z = -960; P.set(-60, w.heightAt(-60, z) + 1.22, z); w.prime(-60, z); camera.position.set(-60, 40, z); camera.lookAt(-60, 40, 20); camera.updateMatrixWorld(true);
        const idle = []; for (let i = 0; i < 12; i++) idle.push(frame());
        P.z = -860; worst = [0]; js = 0; w.cbd.stats.maxSliceMs = 0; const ms = [];
        for (let i = 0; i < 2000 && !w.cbd.stats.ready; i++) { ms.push(frame()); await new Promise(r => setTimeout(r, 1)); }
        // The same view once the block is in: software rendering of the block itself is not a hitch.
        const after = []; for (let i = 0; i < 12; i++) after.push(frame());
        out.push({frames: ms.length, idle: +median(idle).toFixed(1), after: +median(after).toFixed(1), hitch: +(Math.max(...ms) - median(after)).toFixed(1), worst: +Math.max(...ms).toFixed(1), at: worst, mainThread: +js.toFixed(1), slice: +w.cbd.stats.maxSliceMs.toFixed(2), ready: w.cbd.stats.ready, top: ms.slice().sort((p, q) => q - p).slice(0, 5).map(Math.round)});
    }
    S.scan = true;
    const s = w.cbd.stats; return {rounds: out, maxSliceMs: median(out.map(r => r.slice)), hitchMs: median(out.map(r => r.hitch)), mainThreadMs: Math.max(...out.map(r => r.mainThread)),   // median of three builds: one collector pause is not a slice
         maxStepMs: +s.maxStepMs.toFixed(2), maxStep: s.maxStep, compileMs: +s.showMs.toFixed(1), buildMs: +(s.buildMs / s.builds).toFixed(1), maxLodMs: +s.maxLodMs.toFixed(2)};
}"""

COST = """([poses, n]) => {
    const {camera, renderer, world2: w, PLAYER} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = [];
    S.scan = false;
    for (const [x, y, z, lx, ly, lz] of poses) {
        w.prime(x, z); PLAYER.body.position.set(x, y - 1.55, z); camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(true);
        for (let i = 0; i < 2; i++) { w.update(x, z, 1 / 60); S.draw(); }
        const ms = [];
        for (let i = 0; i < n; i++) { const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
        out.push(+ms.sort((a, b) => a - b)[n >> 1].toFixed(1));
    }
    return out;
}"""

WALK = """() => {
    const {world2: w, PLAYER, STATE, INPUT, CAM} = __VH, cbd = w.cbd, out = {walls: 0, entered: [], stuck: [], notReached: [], lane: null};
    const p = PLAYER.body.position;
    for (const b of cbd.plan.buildings) b.tiers[0].runs.forEach((r, k) => {
        // At least one of two starts must reach the wall (a tree or lamp may block the other).
        let reached = false, best = 99;
        // Two starts 6 m in front of every wall run, 30 degrees off its normal, 2.5 s into the wall ...
        for (const f of [0.3, 0.75]) {
            const s = r.len * f, tx = r.a[0] + r.u[0] * s, tz = r.a[1] + r.u[1] * s; let o = 6;
            while (o > 1.2 && C.solid(tx + r.n[0] * o, 3, tz + r.n[1] * o, -0.9)) o -= 0.4;
            const x = tx + r.n[0] * o, z = tz + r.n[1] * o, side = f < 0.5 ? 1 : -1, a = Math.atan2(-r.n[0], -r.n[1]);
            H.foot(x, z, a); out.walls++;
            CAM.yaw = a + 0.35 * side; let inside = false, near = 99;
            for (let i = 0; i < 150; i++) { H.step(); if (C.solid(p.x, 3, p.z, 0.02)) inside = true; near = Math.min(near, Math.abs((p.x - r.a[0]) * r.n[0] + (p.z - r.a[1]) * r.n[1])); }
            if (inside) out.entered.push([b.id, k, f]);
            reached ||= near < 2.2; best = Math.min(best, near);
            // ... then away from it, straight or at 50 degrees when a post is in the way: 1 s must
            // give at least 1.2 m (no sticking).
            let gone = 0; for (const turn of [0, 0.9, -0.9]) if (gone < 1.2) { const x1 = p.x, z1 = p.z; CAM.yaw = Math.atan2(r.n[0], r.n[1]) + turn; for (let i = 0; i < 60; i++) H.step(); gone = Math.hypot(p.x - x1, p.z - z1); }
            if (gone < 1.2) out.stuck.push([b.id, k, f, +p.x.toFixed(1), +p.z.toFixed(1)]);
        }
        if (!reached) out.notReached.push([b.id, k, +best.toFixed(2)]);
    });
    // Along the lane's north pavement and up the avenue pavement, from end to end.
    const run = (x0, z0, a, dist) => { H.foot(x0, z0, a); let n = 0; while (Math.hypot(p.x - x0, p.z - z0) < dist && n++ < 1500) H.step(); return +(n / 60).toFixed(1); };
    out.lane = [run(-104, 17.4, Math.PI / 2, 88), run(-107.6, -29, 0, 42), run(-104, -30.6, Math.PI / 2, 88)];
    // Feet on the pavement: the ground under the player is the paved level.
    H.foot(-96, -31, 0); INPUT.joyY = 0; for (let i = 0; i < 40; i++) H.step();
    out.feet = +(p.y - 1.22 - cbd.base).toFixed(3);
    INPUT.joyActive = false; INPUT.shift = false;
    return out;
}"""

RIDE = """() => {
    const {world2: w, INPUT} = __VH, cbd = w.cbd, out = {crashes: 0, entered: [], streets: [], kerb: null}, b = H.b.position;
    // 45 degrees into a street wall of every building at 15 and 25 m/s.
    for (const q of cbd.plan.buildings) for (const v of [15, 25]) {
        const r = q.tiers[0].runs.find(r => r.side === q.front && !r.hidden) || q.tiers[0].runs.find(r => !r.hidden), s = r.len * 0.25, d = 9;
        const a = Math.atan2(-r.n[0], -r.n[1]) + Math.PI / 4, hx = Math.sin(a), hz = Math.cos(a);
        const tx = r.a[0] + r.u[0] * s, tz = r.a[1] + r.u[1] * s;
        H.place(tx - hx * d, tz - hz * d, a, v); out.crashes++;
        let inside = false; for (let i = 0; i < 100; i++) { INPUT.forward = true; H.step(); if (C.solid(b.x, 3, b.z, 0.05)) inside = true; }
        if (inside) out.entered.push([q.id, v]);
    }
    // Down every street, 4 m right of the centre line (the lane: 1.5 m), full throttle from 12 m/s.
    for (const s of cbd.plan.streets) {
        const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, side = s.half > 5 ? 4 : 1.5, yaw = Math.atan2(ux, uz);
        H.place(s.a[0] + ux * 4 + uz * -side, s.a[1] + uz * 4 + ux * side, yaw, 12); let n = 0, slow = 99, maxY = 0;
        while ((b.x - s.a[0]) * ux + (b.z - s.a[1]) * uz < l - 6 && n++ < 900) { INPUT.forward = true; H.step(); if (n > 30) { slow = Math.min(slow, H.b.velocity.length()); maxY = Math.max(maxY, Math.abs(H.tire() - cbd.base - 0.04)); } }
        out.streets.push([s.id, +(n / 60).toFixed(1), +slow.toFixed(1), +maxY.toFixed(3)]);
    }
    // Over a kerb into the plaza at 12 m/s: no jolt above 0.6 m, still moving.
    H.place(-56.4, 84, Math.PI, 12); let top = 0; for (let i = 0; i < 70; i++) { INPUT.forward = true; H.step(); top = Math.max(top, b.y - cbd.base); }
    out.kerb = {z: +b.z.toFixed(1), top: +top.toFixed(2), speed: +H.b.velocity.length().toFixed(1)};
    INPUT.forward = INPUT.joyActive = false;
    return out;
}"""

FOLLOW = """() => {
    const {world2: w, CAM, PLAYER, STATE, INPUT, camera} = __VH, out = {poses: 0, inside: [], minDist: 99}, p = PLAYER.body.position, c = camera.position;
    // Backed against every street wall, the follow camera swung through eight headings.
    for (const q of w.cbd.plan.buildings) for (const r of q.tiers[0].runs) {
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


def session(a, profile, query=FLAG, viewport=(480, 222), help=True, baseline=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve={'js/world2/index.js': BASE} if (a.baseline if baseline is None else baseline) else None)
    page.evaluate(tb.SETUP)
    if help:
        page.evaluate(HELP)
    return ctx, page, errors, cdp


def cb1(a, profile):
    ctx, page, errors, _ = session(a, profile)
    r = page.evaluate(GEOMETRY)
    ctx.close()
    ok = all(not v['bad'] and v['worst'] < 0.01 for v in r['rows'].values()) and not r['badInstances'] and bool(r['instances']) == (profile != 'PHONE_LOW') and not errors   # no near level on PHONE_LOW
    return ok, dict(**r, errors=errors[:3])


def cb2(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(400, 185))
    lo, hi = map(float, a.span.split('-'))
    r = dict(stills=page.evaluate(STILLS) if lo == 0 else None, loop=page.evaluate(LOOP, [lo, hi, 1000 / a.fps]), span=a.span)
    ctx.close()
    ok = not errors and not any(v[k] for v in (r['stills'], r['loop']) if v for k in ('nonFinite', 'black', 'glErrors')) and not r['loop']['empty'] and not r['loop']['cameraInside']
    return ok, dict(**r, errors=errors[:3])


def cb5(a, profile):
    low = profile == 'PHONE_LOW'
    ctx, page, errors, cdp = session(a, profile, viewport=(844, 390))
    r = page.evaluate(BUDGET, VIEWS)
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
    mem = dict(residentMiB=round((resident - before) / MIB, 2), afterMiB=round((after - before) / MIB, 3))
    show = page.evaluate(APPEAR)
    ctx.close()
    size = r['atlas'][0] * 4 if r['atlas'][2] == 16 else 9999
    ok = (worst['calls'] <= 40 and worst['triangles'] <= (90000 if low else 220000) and r['atlases'] <= 2 and size <= (512 if low else 1024) and mem['residentMiB'] <= 8
          and mem['afterMiB'] <= 0.25 and show['maxSliceMs'] <= 4 and show['hitchMs'] <= 100 and show['mainThreadMs'] <= 100 and all(v['ready'] for v in show['rounds']) and not errors)
    return ok, dict(worst=worst, views=r['rows'], atlas=r['atlas'], heap=mem, show=show, errors=errors[:3])


def cost(a, profile):
    """Frame time: the block's eight views against three views of every town (interleaved rounds)."""
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390))
    towns = page.evaluate("""async (id) => { const {world2: w} = __VH, {planTown} = await import('/js/world2/town.js'), {ROADS2} = await import('/js/world2/roads.js'), out = {};
        for (const t of w.TOWNS) { const m = await import('/js/world2/towns/' + t.id + '.js'), P = planTown({...(m.TOWN || m.CAPESIDE), hub: t.hub}, {roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt}), u = P.u, o = P.origin, h = (x, z) => w.heightAt(x, z);
            const v = (x, z, dy, lx, lz) => [x, h(x, z) + dy, z, lx, h(lx, lz) + 3, lz], g = P.green;
            out[t.id] = [v(g.x - u[0] * 22, g.z - u[1] * 22, 2.5, o[0] - u[0] * 120, o[1] - u[1] * 120), v(o[0] + u[0] * 120, o[1] + u[1] * 120, 3, o[0], o[1]), v(o[0] + u[1] * 210 + u[0] * 60, o[1] - u[0] * 210 + u[1] * 60, 90, o[0], o[1])]; }
        return out; }""")
    best = {}
    rows = {'cbd': [], **{k: [] for k in towns}}
    page.evaluate('C.hour(17.6)')
    for _ in range(a.rounds):
        for name, poses in [('cbd', VIEWS), *towns.items()]:
            if name != 'cbd':
                page.evaluate("([x, y, z]) => { __VH.PLAYER.body.position.set(x, y, z); __VH.world2.update(x, z, 1/60); }", poses[0][:3])
                page.evaluate(tc.READY, name)
            else:
                page.evaluate('C.enter(-60, -45)')
            rows[name].append(page.evaluate(COST, [poses, 5]))
    med = {k: [sorted(v[i] for v in r)[len(r) // 2] for i in range(len(r[0]))] for k, r in rows.items()}
    ctx.close()
    town = max((max(v), k) for k, v in med.items() if k != 'cbd')
    ratio = max(med['cbd']) / town[0]
    return ratio <= 1.3 and not errors, dict(ratio=round(ratio, 3), cbd=med['cbd'], worstTown=town, towns={k: max(v) for k, v in med.items() if k != 'cbd'}, errors=errors[:3])


def cb6(a, profile):
    rows = {}
    for side, query in (('head', '?world=2'), ('main', '?world=2'), ('cbd0', '?world=2&cbd=0'), ('world1', '?cbd=1'), ('world1main', '')):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        if side.startswith('world1'):
            ctx = patched(viewport={'width': 480, 'height': 222}, service_workers='block', user_agent='Android Mobile')
            page, errors = ctx.new_page(), []
            page.goto(a.url + (query or '?'), wait_until='load')
            page.wait_for_timeout(6000)
            rows[side] = dict(cbd=sum('/world2/' in u for u in seen))
        else:
            a.browser.new_context = patched
            try:
                ctx, page, errors, cdp = session(a, profile, query, help=False, baseline=side == 'main')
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


def cb7(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = dict(walk=page.evaluate(WALK), ride=page.evaluate(RIDE), camera=page.evaluate(FOLLOW))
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
        for (let i = 0; i < n || w.cbd && (n > 100 ? !w.cbd.stats.ready : w.cbd.state !== 'idle'); i++) { if (i > 4000) throw Error('timeout'); w.update(p.x, p.z, 1 / 60); S.draw(); await new Promise(r => setTimeout(r, 1)); }
        if (n > 100 && w.cbd) window.inside = [__VH.physicsWorld.bodies.length, __VH.renderer.info.memory.geometries, __VH.renderer.info.memory.textures, w.cbd.state];
    }
}"""
COUNTS = "(() => { const m = __VH.renderer.info.memory; return {bodies: __VH.physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures, programs: __VH.renderer.info.programs.length}; })()"


def cb8(a, profile):
    out = {}
    for side in ('block', 'main'):
        ctx, page, errors, cdp = session(a, profile, viewport=(320, 148), help=side == 'block', baseline=True if side == 'main' else None)
        for _ in range(3):   # warm up code and caches
            page.evaluate(TRIP)
        before, h0, rows = page.evaluate(COUNTS), heap(page, cdp)['total'], []
        for _ in range(a.cycles):
            page.evaluate(TRIP)
            rows.append(dict(after=page.evaluate(COUNTS), heapMiB=round((heap(page, cdp)['total'] - h0) / MIB, 3)))
        out[side] = dict(before=before, inside=page.evaluate('window.inside'), cycles=rows, errors=errors[:3])
        ctx.close()
    b, m = out['block'], out['main']
    net = [round(x['heapMiB'] - y['heapMiB'], 3) for x, y in zip(b['cycles'], m['cycles'])]
    ok = not b['errors'] and all(r['after'] == b['before'] for r in b['cycles']) and max(net) <= 0.25 and b['inside'][3] == 'ready' and b['inside'][1] > b['before']['geometries']
    return ok, dict(netHeapMiB=net, **out)


GATES = dict(cb1=cb1, cb2=cb2, cb5=cb5, cost=cost, cb6=cb6, cb7=cb7, cb8=cb8)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--span', default='0-60')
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
                label = {'cost': 'CB5 frame time'}.get(name, name.upper())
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
