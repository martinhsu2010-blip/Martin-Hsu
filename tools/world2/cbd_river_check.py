"""T-032 L3b-1 browser gates of the great river of ?cbd=1. Run at the repository root, Playwright 1.55.0.
The static gates are in cbd_river_check.mjs.

R1  `off`: without the flag the same files, draw calls and minimap pixels as BASE (main when the task started).
R4  `walk`: along both embankments, round the island and over the piers from end to end; a body dropped on every
    kind of floor rests on it; swimmers pushed against the walls, the island and every hull stay outside.
    `climb`: from the water 7 m in front of every flight up to its walk, at both banks and the island.
    `drive`: cars along both walks, off the quay, onto weir, piers and island: nothing falls through, a car in deep
    water is towed back to a walk by the existing rule. `tour`: a swimmer and a car in the way of a tour boat.
R5  `flight`: no black, non-finite or flickering frame in a flight down the river, day and night (--span 0-15 and so on splits it).
R6  `colour`: in 6 fixed day views the mean water colour differs from the sky just above the horizon by at least 12 %
    luminance or 0.10 saturation.
    `budget`: draw calls and triangles of city and river, worst of 24 views (PHONE_LOW too).
    `build`: longest slice of a build (median of 15 builds) and hitch while the city appears (CB5's median of 3); run it alone.
    `memory`: retained heap, and heap after leaving.
    `load`: load time with the flag against BASE, median of interleaved loads (--rounds 7 on a busy machine).
    `cost`: frame time of water-filled views against the same views of COST_BASE (main before the south city), median of 3 interleaved rounds (--rounds 9 on a busy machine).
Usage: python3 tools/world2/cbd_river_check.py [--only walk,climb] [--span 0-20] [--baseline] [PROFILE ...]
--baseline serves the code of BASE: walk, climb, drive, tour and colour must fail there.
"""
import argparse
import http.server
import subprocess
import sys
import threading
import time

from playwright.sync_api import sync_playwright
import town_check as tc
import cbd_check as cc
from expand_check import heap
from hw2_check import Quiet

BASE = subprocess.check_output(['git', 'rev-parse', '2311851']).decode().strip()
FILES = ('index', 'terrain', 'water', 'swim', 'cbd/index')
OLD = {f'js/world2/{f}.js': BASE for f in FILES}
# `cost` compares with main before the south city (T-032 L3b-2) since 2026-12-24, decided by the owner: three of its four views
# look at that bank. All other gates keep the version before the river.
COST_BASE = subprocess.check_output(['git', 'rev-parse', '5783efe']).decode().strip()
COST_OLD = {f'js/world2/{f}.js': COST_BASE for f in FILES}

# Quay, south bank, from the water, aerial, weir: x, y, z -> look at. Eye height 1.6-3 m above the walks.
QUAY = [[-60, 3.9, 341, -140, 2, 440], [-250, 3.9, 342, -200, 2, 460], [-420, 3.9, 342, -520, 3, 440], [60, 3.9, 341, 200, 2, 420], [250, 3.9, 341, 120, 2, 420],
        [340, 3.9, 341, 420, 2, 470], [-120, 3.9, 342, -20, 2, 400], [-330, 3.9, 341, -250, 2, 440], [180, 4.2, 338, 40, 3, 350], [-490, 3.9, 341, -300, 2, 420]]
SOUTH = [[-200, 3.9, 583, -120, 10, 330], [100, 3.9, 587, -60, 20, 320], [-420, 3.9, 572, -300, 6, 420], [300, 3.9, 601, 120, 10, 330]]
SWIM = [[-120, 0.5, 440, -60, 14, 330], [150, 0.5, 470, 20, 20, 330], [-380, 0.6, 450, -250, 4, 455], [-470, 0.8, 440, -600, 4, 440]]
AIR = [[-180, 120, 700, -120, 0, 400], [-560, 90, 620, -250, 0, 430], [420, 70, 480, 0, 0, 440], [-60, 45, 560, -120, 10, 300]]
WEIR = [[-520, 3.4, 420, -610, 3, 440], [-552, 9, 505, -600, 2, 440]]
RIVER = QUAY + SOUTH + SWIM + AIR + WEIR

HELP = """(() => {
    const {world2: w, PLAYER, STATE, INPUT, CAM} = __VH, p = PLAYER.body.position, K = window.K = {plan: null};
    // On foot at a height, standing; walk = false: hands off the stick.
    K.foot = (x, y, z, heading = 0, walk = true) => { H.foot(x, z, heading); PLAYER.body.position.y = y + 1.22; PLAYER.body.previousPosition.copy(PLAYER.body.position); PLAYER.body.interpolatedPosition.copy(PLAYER.body.position); PLAYER.body.aabbNeedsUpdate = true; INPUT.joyY = walk ? -1 : 0; INPUT.shift = walk; w.prime(x, z); PLAYER.body.position.y = y + 1.22; };
    K.to = (x, z) => { CAM.yaw = Math.atan2(x - p.x, z - p.z); };
    K.car = (x, y, z, yaw, speed = 0) => { H.place(x, z, yaw, speed); H.b.position.y = y + 0.9; H.b.aabbNeedsUpdate = true; w.prime(x, z); };
    K.r = v => +v.toFixed(2);
})()"""

WALK = """async () => {
    const R = await import('/js/world2/river/plan.js'), {PLAYER, INPUT} = __VH, p = PLAYER.body.position, out = {metres: 0, falls: [], blocked: [], drops: 0, sunk: [], walls: 0, through: []};
    // Along a line of points; the way round a tree or bench is 1.2 m to either side.
    const along = (id, P, top, start = top) => {
        K.foot(P[0][0], start, P[0][1]);
        for (let i = 1; i < P.length; i++) {
            let n = 0, best = 1e9, still = 0;
            while (Math.hypot(P[i][0] - p.x, P[i][1] - p.z) > 1.2 && n++ < 900) {
                const d = Math.hypot(P[i][0] - p.x, P[i][1] - p.z); if (d < best - 0.05) { best = d; still = 0; } else still++;
                K.to(...P[i]); if (still > 20) CAMturn(still); H.step();
                if (p.y - 1.22 < top - 0.45) { out.falls.push([id, K.r(p.x), K.r(p.z), K.r(p.y - 1.22)]); K.foot(P[i][0], top, P[i][1]); break; }
            }
            if (n >= 900) { out.blocked.push([id, K.r(p.x), K.r(p.z)]); K.foot(P[i][0], top, P[i][1]); }
            out.metres += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        }
    };
    const CAMturn = k => { __VH.CAM.yaw += (k % 160 < 80 ? 1 : -1) * 1.1; };
    const line = (side, back) => { const P = []; for (let x = -516; x <= 366; x += 14) { const f = R.frame(side, x); P.push([f.x - f.nx * back, f.z - f.nz * back]); } return P; };
    along('north', line('N', 7), R.TOP); along('south', line('S', 6.8), R.TOP);
    const I = R.ISLAND, ring = []; for (const s of [1, -1]) for (let k = -44; k <= 44; k += 8) ring.push([I.x + k * s, I.z + s * (R.islandHalf(k) - 2.4)]); ring.push(ring[0]);
    along('island', ring, I.top);
    for (const f of R.FEATURES) if (f.kind === 'pier') { const o = R.PIER, P = [[0, -3], [0, 1], [0, o.ramp], [0, o.out + 1.5], [-5, o.out + o.head - 1], [5, o.out + o.head - 1], [0, o.out + 1.5], [0, 1], [0, -3]].map(([u, v]) => R.world(f, u, v)); along('pier', P, R.PIER.y, R.TOP); }
    // Dropped from 5 m on every kind of floor.
    INPUT.joyY = 0;
    const spots = []; for (const f of [...R.FEATURES, ...R.LANDINGS]) { if (f.kind === 'round') spots.push([f.kind, ...R.world(f, 3, 3.2)]); for (const r of f.floors) spots.push([f.kind, ...R.world(f, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2)]); }
    for (let k = 0; k < 6; k++) for (const a of [-0.4, 0, 0.4]) spots.push(['weir', ...R.fan(R.WEIR.r0 + (k + 0.5) * R.WEIR.tread, a)]);
    for (const b of Object.values(R.BASTION)) spots.push(['bastion', b.x + 5, b.z + 4]);
    for (const k of [-50, -30, 0, 30, 50]) spots.push(['island', I.x + k, I.z + (k ? 0 : 9)]);
    for (const [kind, x, z] of spots) {
        const y = R.floorAt(x, z); if (y === null) { out.sunk.push([kind, 'no floor', K.r(x), K.r(z)]); continue; }
        K.foot(x, Math.max(y, 0) + 5, z, 0, false); let low = 99; for (let i = 0; i < 130; i++) { H.step(); low = Math.min(low, p.y - 1.22); }
        out.drops++;
        const f = R.floorAt(p.x, p.z, p.y); if (low < Math.min(y, f ?? y) - 0.35) out.sunk.push([kind, K.r(x), K.r(z), K.r(y), K.r(low)]);
    }
    // Pushed 2.5 s against every wall and hull from the water.
    const inside = (x, z) => { for (const [kind, bx, bz, ry] of R.BOATS) { const [l, w] = R.HULL[kind], c = Math.cos(ry), s = Math.sin(ry), dx = x - bx, dz = z - bz; if (Math.abs(dx * c - dz * s) < w * 0.5 && Math.abs(dx * s + dz * c) < l * 0.75) return 'boat ' + kind; } return null; };
    const push = (id, x, z, tx, tz, test) => { K.foot(x, -1.6, z); INPUT.joyY = -1; INPUT.shift = true; out.walls++; for (let i = 0; i < 150; i++) { K.to(tx, tz); H.step(); if (p.y < 0.4) { const w = test(); if (w) { out.through.push([id, w, K.r(p.x), K.r(p.z), K.r(p.y)]); return; } } } };
    for (const side of ['N', 'S']) for (let x = -512; x < 368; x += 22) {
        const f = R.frame(side, x); if (R.floorAt(f.x + f.nx * 3, f.z + f.nz * 3) !== null || R.floorAt(f.x + f.nx * 1, f.z + f.nz * 1) !== null) continue;
        push(side, f.x + f.nx * 3, f.z + f.nz * 3, f.x - f.nx * 20, f.z - f.nz * 20, () => (p.x - f.x) * f.nx + (p.z - f.z) * f.nz < -0.5 && 'wall');
    }
    for (let k = -50; k <= 50; k += 20) for (const s of [-1, 1]) push('island', I.x + k, I.z + s * (R.islandHalf(k) + 3), I.x + k, I.z, () => R.onIsland(p.x, p.z) > 0.6 && 'rim');
    for (const [kind, bx, bz] of R.BOATS) for (let a = 0.4; a < 6.28; a += 1.57) { const d = R.HULL[kind][0] + 3, x = bx + d * Math.cos(a), z = bz + d * Math.sin(a); if (R.wet(x, z) && R.floorAt(x, z) === null && !inside(x, z)) push('hull', x, z, bx, bz, () => inside(p.x, p.z)); }
    INPUT.joyActive = INPUT.shift = false; out.metres = Math.round(out.metres);
    return out;
}"""

CLIMB = """async () => {
    const R = await import('/js/world2/river/plan.js'), {PLAYER, INPUT} = __VH, p = PLAYER.body.position, out = {exits: 0, up: 0, slowest: 0, failed: []};
    for (const e of R.EXITS) {
        out.exits++;
        // Start in open water: the first of eight headings at 7 m that is deep and clear.
        let s = null; for (let k = 0; k < 16 && !s; k++) { const a = Math.atan2(e.x - e.tx, e.z - e.tz) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.39, x = e.x + 7 * Math.sin(a), z = e.z + 7 * Math.cos(a), mid = [e.x + 3.5 * Math.sin(a), e.z + 3.5 * Math.cos(a)]; if (R.wet(x, z) && R.floorAt(x, z) === null && R.wet(...mid) && !R.BOATS.some(([k, bx, bz]) => Math.hypot(bx - x, bz - z) < R.HULL[k][0] + 1.5)) s = [x, z]; }
        if (!s) { out.failed.push([e.side, e.kind, 'no open water', K.r(e.x), K.r(e.z)]); continue; }
        K.foot(s[0], -1.7, s[1]); INPUT.joyY = -1; INPUT.shift = true;
        let i = 0, foot = false, wet = p.y < 0.5; for (; i < 1500; i++) { if (!foot && Math.hypot(p.x - e.x, p.z - e.z) < 0.9) foot = true; foot ? K.to(e.tx, e.tz) : K.to(e.x, e.z); H.step(); if (p.y - 1.22 > e.y - 0.35 && Math.hypot(p.x - e.tx, p.z - e.tz) < 1.5) break; }
        if (i < 1500 && wet) { out.up++; out.slowest = Math.max(out.slowest, K.r(i / 60)); } else out.failed.push([e.side, e.kind, K.r(e.x), K.r(e.z), 'at', K.r(p.x), K.r(p.y), K.r(p.z)]);
    }
    INPUT.joyActive = INPUT.shift = false;
    return out;
}"""

DRIVE = """async () => {
    const R = await import('/js/world2/river/plan.js'), {INPUT, world2: w, STATE} = __VH, b = H.b.position, out = {drops: 0, sunk: [], drives: [], towed: [], lost: []};
    const floor = () => Math.max(w.deckHeightAt(b.x, b.z, b.y + 1) ?? -99, w.heightAt(b.x, b.z));
    // Put down on every kind of floor a car fits on.
    const I = R.ISLAND, spots = [['island', I.x + 20, I.z - 2], ['island', I.x - 36, I.z]]; for (const f of R.FEATURES) if (['grand', 'lower', 'pier', 'round'].includes(f.kind)) spots.push([f.kind, ...R.world(f, f.kind === 'round' ? 4 : 0, { grand: 2, lower: 3, pier: R.PIER.out + 2, round: 3 }[f.kind])]);
    for (const a of [-0.35, 0, 0.35]) spots.push(['weir', ...R.fan(R.WEIR.r0 + 6, a)]); for (const q of Object.values(R.BASTION)) spots.push(['bastion', q.x + 6, q.z]);
    for (const [kind, x, z] of spots) { const y = R.floorAt(x, z); K.car(x, Math.max(y, 0) + 1, z, 0.3); let low = 99; for (let i = 0; i < 110; i++) { H.step(); low = Math.min(low, b.y - Math.min(floor(), y)); } out.drops++; if (low < 0) out.sunk.push([kind, K.r(x), K.r(z), K.r(low)]); }
    // Along both walks between trees and lamps, 9 m/s.
    for (const [side, back] of [['N', 6.6], ['S', 6.6]]) for (const x0 of [-505, -60, 230]) {
        const f = R.frame(side, x0); K.car(f.x - f.nx * back, R.TOP, f.z - f.nz * back, Math.PI / 2, 8); let n = 0, low = 99, far = x0, slow = 0;
        for (; n < 700 && b.x < x0 + 110; n++) { const g = R.frame(side, b.x + 8); INPUT.forward = H.b.velocity.length() < 9; const yaw = Math.atan2(g.x - g.nx * back - b.x, g.z - g.nz * back - b.z), v = H.b.velocity, k = Math.hypot(v.x, v.z); H.b.quaternion.setFromEuler(0, yaw, 0); v.x = Math.sin(yaw) * k; v.z = Math.cos(yaw) * k; H.step(); if (n > 30) low = Math.min(low, H.tire() - R.TOP); if (b.x > far + 0.05) { far = b.x; slow = 0; } else if (++slow > 90) break; }
        out.drives.push([side, x0, K.r(far - x0), K.r(low)]);
    }
    // Off the quay at 18 m/s (where no railing post holds it: over the grand steps), and dropped into the middle.
    const wet = [...R.FEATURES.filter(f => f.kind === 'grand').map(f => { const [x, z] = R.world(f, 0, -7), [tx, tz] = R.world(f, 0, 10); return [x, R.TOP, z, Math.atan2(tx - x, tz - z), 18]; }), [-120, 3, 430, 0, 0], [220, 3, 480, 1, 0], [-420, 3, 520, 2, 0], [-250, 3, 420, 0, 0], [100, 3, 560, 0, 0]];
    for (const [x, y, z, yaw, v] of wet) {
        K.car(x, y, z, yaw, v); const start = w.swim.stats.recoveries; let i = 0, low = 99, still = 0;
        for (; i < 2400 && w.swim.stats.recoveries === start; i++) { INPUT.forward = v > 0 && i < 60; H.step(); low = Math.min(low, b.y - w.heightAt(b.x, b.z)); if (H.b.velocity.length() < 0.1) still++; }
        if (w.swim.stats.recoveries === start) { const r = w.waterAt(b.x, b.z); out.lost.push([K.r(x), K.r(z), 'ends at', K.r(b.x), K.r(b.y), K.r(b.z), r ? K.r(r.depth) : null]); continue; }
        for (let k = 0; k < 90; k++) { INPUT.forward = false; H.step(); }
        out.towed.push([K.r(i / 60), K.r(b.x), K.r(b.z), K.r(H.tire() - floor()), K.r(low)]);
        if (Math.abs(H.tire() - floor()) > 0.3 || w.waterAt(b.x, b.z) !== null || low < -0.2) out.lost.push([K.r(x), K.r(z), 'towed badly', K.r(b.x), K.r(b.y), K.r(b.z)]);
    }
    INPUT.forward = INPUT.joyActive = false;
    return out;
}"""

TOUR = """async () => {
    const R = await import('/js/world2/river/plan.js'), {world2: w, PLAYER, INPUT} = __VH, p = PLAYER.body.position, fleet = w.cbd.fleet, out = {cases: []};
    if (!fleet) return {error: 'no tour boats'};
    // The boats sail by the clock of the page: 60 simulated steps take the time the page gives them.
    const now = performance.now.bind(performance); let t = now(); performance.now = () => t;
    try {
        const b = fleet.boats[0], ahead = d => [b.x + Math.sin(b.ry) * d, b.z + Math.cos(b.ry) * d], step = () => { t += 1000 / 60; H.step(); };
        for (let i = 0; i < 2; i++) { w.update(b.x, b.z + 60, 1 / 60); t += 16; }
        const s0 = b.s; for (let i = 0; i < 600; i++) { t += 1000 / 60; w.cbd.fleet.update(0, 0, 0, 0); } out.metresPerSecond = K.r((b.s - s0) / 10);
        for (const [id, d, side, swim] of [['in the way', 40, 0, 0], ['beside', 30, 5, 0], ['swimming at it', 45, 0, 1], ['under the bow', 16.5, 0, 0]]) {
            const [x, z] = ahead(d), c = Math.cos(b.ry), s = Math.sin(b.ry); K.foot(x + c * side, -1.7, z - s * side, 0, false);
            let near = 99, moved = 0, inHull = false, x0 = p.x, z0 = p.z, pushed = 0;
            for (let i = 0; i < 1500; i++) { if (swim) { INPUT.joyY = -1; INPUT.shift = true; K.to(b.x, b.z); } const q = [p.x, p.z]; step(); const g = fleet.gap(b, p.x, p.z), dx = p.x - b.x, dz = p.z - b.z, C = Math.cos(b.ry), Q = Math.sin(b.ry), v = dx * Q + dz * C; near = Math.min(near, g); if (Math.abs(dx * C - dz * Q) < 2.6 && v > -14.3 && v < 13.3) inHull = true; pushed = Math.max(pushed, Math.hypot(p.x - q[0], p.z - q[1]) * 60); }
            out.cases.push([id, K.r(near), inHull, 'speed of the swimmer', K.r(pushed), 'drift', K.r(Math.hypot(p.x - x0, p.z - z0)), 'boat', K.r(b.way), 'y', K.r(p.y)]); INPUT.joyY = 0; INPUT.shift = false;
        }
        // Dropped onto the saloon roof: stands on it.
        K.foot(b.x + Math.sin(b.ry), 6, b.z + Math.cos(b.ry), 0, false); let low = 99; for (let i = 0; i < 200; i++) { step(); low = Math.min(low, p.y - 1.22); } out.roof = K.r(low);
    } finally { performance.now = now; }
    INPUT.joyActive = false;
    return out;
}"""

# Down the river from the weir to the lagoon and back, 3-26 m above the water; the camera only.
FLIGHT = """([from, to, dt]) => {
    const {world2: w, renderer, STATE} = __VH, gl = renderer.getContext(), out = {frames: 0, nonFinite: 0, black: 0, worstBlack: 0, flicker: 0, passed: 0, worstJump: 0, glErrors: 0, sample: []};
    const P = [[-600, 14, 440], [-540, 6, 450], [-440, 5, 440], [-330, 7, 420], [-250, 5, 405], [-150, 4, 425], [-40, 6, 460], [80, 3, 500], [200, 8, 470], [300, 5, 440], [380, 9, 470], [420, 18, 480], [340, 26, 560], [180, 12, 540], [20, 4, 550], [-120, 3, 530], [-240, 6, 520], [-360, 10, 500], [-480, 16, 480], [-560, 24, 520]];
    const at = t => { const s = (t / 60 * (P.length - 1)) % (P.length - 1), i = Math.floor(s), f = s - i, a = P[i], b = P[i + 1]; return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * f); };
    const mean = () => { let s = 0, n = 0; for (let i = 0; i < S.px.length; i += 16) { s += S.px[i] + S.px[i + 1] + S.px[i + 2]; n += 3; } return s / n; };
    const pose = (hour, t) => { C.hour(hour); const a = at(t), b = at(t + 1.5); C.view([...a, b[0], b[1] - 0.8, b[2]], 1); };
    const passing = (hour, t, was) => { out.passed++; return [0, -0.02, 0.02].every(d => { pose(hour, t + d); S.draw(); S.black(); return Math.abs(mean() - was) < 3; }); };
    while (gl.getError());
    let last = null, prev = null;
    for (const hour of [12.5, 21.5]) { last = prev = null; for (let t = from; t < to; t += dt) {
        pose(hour, t);
        S.bad = 0; S.draw(); const black = S.black(), m = mean(); out.frames++;
        out.worstBlack = Math.max(out.worstBlack, black); if (S.bad) out.nonFinite++; if (hour < 20 ? black > 0.02 : black >= 0.6) out.black++; if (gl.getError()) out.glErrors++;
        // Flicker: a frame that stands out from both its neighbours.
        // At 11 m per frame a pier 3 m away does so too: then the same place, drawn again and 0.02 s earlier and later, looks the same.
        if (prev !== null) { const jump = Math.min(Math.abs(last - prev), Math.abs(last - m)) * (Math.sign(last - prev) === Math.sign(last - m) ? 1 : 0); out.worstJump = Math.max(out.worstJump, jump); if (jump > 6 && !passing(hour, t - dt, last)) { out.flicker++; if (out.sample.length < 4) out.sample.push([hour, +t.toFixed(2), +jump.toFixed(1)]); } }
        prev = last; last = m;
        if ((S.bad || out.black) && out.sample.length < 4) out.sample.push([hour, +t.toFixed(2), +black.toFixed(3), S.bad]);
    } }
    out.worstJump = +out.worstJump.toFixed(2); out.worstBlack = +out.worstBlack.toFixed(3);
    return out;
}"""

# Mean colour of the water pixels (rays that meet the river's level 10-140 m away) and of the sky just above the
# horizon, on the finished picture.
COLOUR = """(views) => {
    const {camera, renderer, world2: w, THREE: T} = __VH, gl = renderer.getContext(), out = [], v = new T.Vector3();
    for (const [hour, ...pose] of views) {
        C.hour(hour); C.view(pose, 3); S.draw(); S.black(); const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, o = camera.position, mean = {water: [0, 0, 0, 0], sky: [0, 0, 0, 0]};
        for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) {
            v.set((x + 0.5) / W * 2 - 1, (y + 0.5) / H * 2 - 1, 0.5).unproject(camera).sub(o).normalize();
            let k = null;
            if (v.y < -0.004) { const d = -o.y / v.y, X = o.x + v.x * d, Z = o.z + v.z * d, l = d * Math.hypot(v.x, v.z); if (l > 10 && l < 140 && X > -500 && X < 380 && Z > 352 && Z < 545 && !(Math.hypot((X + 250) / 75, (Z - 461) / 32) < 1) && (o.z > 346 || o.y * (1 - (346 - o.z) / (Z - o.z)) > 2.5)) k = 'water'; }   // seen over the edge of the quay
            // Sky: 9 to 16 degrees up, away from buildings: only rays to the south or along the river.
            else if (v.y > 0.16 && v.y < 0.28 && (pose[5] > pose[2] || Math.abs(v.x) > 0.9)) k = 'sky';
            if (k) { const i = (y * W + x) * 4, m = mean[k]; m[0] += S.px[i]; m[1] += S.px[i + 1]; m[2] += S.px[i + 2]; m[3]++; }
        }
        const rgb = k => mean[k].slice(0, 3).map(c => c / mean[k][3]), lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255, sat = c => { const a = Math.max(...c), b = Math.min(...c); return a ? (a - b) / a : 0; };
        const a = rgb('water'), b = rgb('sky');
        out.push({view: pose, hour, water: a.map(Math.round), sky: b.map(Math.round), pixels: [mean.water[3], mean.sky[3]], luminance: +Math.abs(lum(a) - lum(b)).toFixed(3), saturation: +Math.abs(sat(a) - sat(b)).toFixed(3)});
    }
    return out;
}"""
MIB = 2 ** 20
COLOUR_VIEWS = [[12.5, -60, 3.9, 341, -140, 2, 460], [12.5, -330, 3.9, 341, -200, 2, 470], [10, 250, 3.9, 341, 130, 2, 460], [12.5, 100, 4, 440, 240, 2, 500], [15, -160, 12, 400, -60, 2, 500], [9, 60, 3.9, 341, 160, 2, 470]]

MINIMAP = """() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', {willReadFrequently: true}); __VH.world2.drawLand(g, -700, 180, 512 / 1240); const d = g.getImageData(0, 0, 512, 512).data; let h = 2166136261, blue = 0; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619); for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i] + 25) blue++; return [h >>> 0, blue]; }"""


def session(a, profile, viewport=(320, 148), baseline=None, query=cc.FLAG, help=True, old=OLD):
    ctx, page, errors, cdp = cc.session(a, profile, query=query, viewport=viewport, help=help, baseline=a.baseline if baseline is None else baseline, old=old)
    page.evaluate('__VH.STATE.qualityManual = true')   # no quality steps while measuring
    page.evaluate(HELP)
    return ctx, page, errors, cdp


def run(a, profile, script, arg=None, enter=(-60, 335), viewport=(320, 148)):
    ctx, page, errors, _ = session(a, profile, viewport)
    page.evaluate('([x, z]) => C.enter(x, z)', list(enter))
    r = page.evaluate(script, arg)
    ctx.close()
    return r, errors


def off(a, profile):
    rows = {}
    for side in ('head', 'main'):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = session(a, profile, query='?world=2', help=False, baseline=side == 'main')
        finally:
            a.browser.new_context = new
        rows[side] = dict(files=sorted(set(seen)), river=sum('/river/' in u for u in seen), minimap=page.evaluate(MINIMAP), errors=errors[:2], calls=page.evaluate(
            """(poses) => poses.map(([x, z]) => { const {world2: w, camera, renderer} = __VH, i = renderer.info; w.prime(x, z); camera.position.set(x, 6, z); camera.lookAt(x + 60, 0, z + 30); camera.updateMatrixWorld(true); S.draw(); i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; })""", [[96, 24], [100, 420], [-600, 430], [420, 470]]))
        ctx.close()
    h, m = rows['head'], rows['main']
    ctx, page, errors, _ = session(a, profile, help=False)
    flagged = page.evaluate(MINIMAP)
    ctx.close()
    ok = h['files'] == m['files'] and h['minimap'] == m['minimap'] and h['calls'] == m['calls'] and not h['river'] and not h['errors'] and flagged[0] != h['minimap'][0] and flagged[1] > h['minimap'][1] + 8000
    return ok, dict(files=len(h['files']), differentFiles=sorted(set(h['files']) ^ set(m['files']))[:4], minimap=[h['minimap'], m['minimap']], withFlag=flagged, calls=[h['calls'], m['calls']])


def walk(a, profile):
    r, errors = run(a, profile, WALK)
    return not (r['falls'] or r['blocked'] or r['sunk'] or r['through'] or errors) and r['metres'] > 1900 and r['drops'] > 60 and r['walls'] > 60, dict(**r, errors=errors[:3])


def climb(a, profile):
    r, errors = run(a, profile, CLIMB)
    return r['exits'] > 30 and r['up'] == r['exits'] and not errors, dict(**r, errors=errors[:3])


def drive(a, profile):
    r, errors = run(a, profile, DRIVE)
    return not (r['sunk'] or r['lost'] or errors) and len(r['towed']) >= 7 and all(d[2] > 100 and d[3] > -0.35 for d in r['drives']), dict(**r, errors=errors[:3])


def tour(a, profile):
    r, errors = run(a, profile, TOUR, enter=(-60, 420))
    if profile == 'PHONE_LOW' and not a.baseline: return r.get('error') == 'no tour boats' and not errors, dict(dropped='PHONE_LOW has no tour boats', errors=errors[:3])
    ok = 'error' not in r and all(not c[2] and c[4] < 3.2 for c in r['cases']) and r['roof'] > 2.5 and 2 < r['metresPerSecond'] < 3
    return ok and not errors, dict(**r, errors=errors[:3])


def flight(a, profile):
    lo, hi = map(float, (a.span or '0-60').split('-'))
    lo = max(0, lo - 2 / a.fps)   # spans overlap: a frame is judged by both its neighbours
    r, errors = run(a, profile, FLIGHT, [lo, hi, 1 / a.fps], viewport=(400, 185))
    return not (r['nonFinite'] or r['black'] or r['flicker'] or r['glErrors'] or errors) and r['frames'] > 100, dict(span=[lo, hi], **r, errors=errors[:3])


def colour(a, profile):
    r, errors = run(a, profile, COLOUR, COLOUR_VIEWS, viewport=(640, 296))
    ok = all((v['luminance'] >= 0.12 or v['saturation'] >= 0.10) and min(v['pixels']) > 500 for v in r)
    return ok and not errors, dict(views=r, errors=errors[:3])


def budget(a, profile):
    low = profile == 'PHONE_LOW'
    ctx, page, errors, cdp = session(a, profile, (844, 390))
    page.evaluate('C.enter(-60, 335)')
    r = page.evaluate(cc.BUDGET, RIVER)
    out = dict(worst=dict(calls=max(v['calls'] for v in r['rows']), triangles=max(v['triangles'] for v in r['rows'])), views=[[v['view'][0], v['view'][2], v['calls'], v['triangles']] for v in r['rows']], overflow=r['overflow'])
    ctx.close()
    ok = out['worst']['calls'] <= 85 and out['worst']['triangles'] <= (250000 if low else 520000) and not r['overflow']
    return ok and not errors, dict(**out, errors=errors[:3])


def memory(a, profile):
    ctx, page, errors, cdp = session(a, profile, (844, 390))
    for _ in range(3):   # as in CB5: the first visits of a page fill caches, on main too (0.37, 0.21, 0.08 MiB)
        page.evaluate('C.enter()')
        page.evaluate('C.leave()')
    before = heap(page, cdp)['total']
    page.evaluate('C.enter()')
    resident = heap(page, cdp)['total']
    page.evaluate('C.leave()')
    after = heap(page, cdp)['total']
    ctx.close()
    r = dict(residentMiB=round((resident - before) / MIB, 2), afterMiB=round((after - before) / MIB, 3))
    return r['residentMiB'] <= 17 and r['afterMiB'] <= 0.25 and not errors, dict(r, errors=errors[:3])   # with the plan (17 MiB, CB5) 34 MiB


# The longest build slice of a whole build, many builds: with 3 builds one pause of the machine decides the median.
SLICES = """async rounds => {
    const {world2: w, PLAYER, camera} = __VH, P = PLAYER.body.position, s = w.cbd.stats, out = [];
    S.scan = false;
    for (let k = 0; k < rounds; k++) {
        await C.leave(); P.set(1250, 45, -45); w.prime(1250, -45); camera.position.set(1250, 40, -45); camera.lookAt(-180, 40, -200); camera.updateMatrixWorld(true);
        let worst = 0, step = '';
        for (let n = 0; n < 4000 && !s.ready; n++) {
            s.maxSliceMs = s.maxStepMs = 0; s.maxStep = ''; w.update(P.x, P.z, 1 / 60);
            if (s.maxSliceMs > worst) { worst = s.maxSliceMs; step = s.maxStep; }
            await new Promise(r => setTimeout(r, 2));
        }
        out.push([+worst.toFixed(1), step, s.ready]);
    }
    return out.sort((p, q) => p[0] - q[0]);
}"""


def build(a, profile):
    ctx, page, errors, _ = session(a, profile, (844, 390))
    page.evaluate('C.enter()')
    slices = page.evaluate(SLICES, 15)
    r = page.evaluate(cc.APPEAR)
    ctx.close()
    r['slicesWhileDrawing'] = r.pop('maxSliceMs')
    return slices[7][0] <= 4 and all(x[2] for x in slices) and r['hitchMs'] <= 100 and r['blockHitchMs'] <= 100 and not errors, dict(sliceMs=slices[7][0], slices=[x[:2] for x in slices], **r, errors=errors[:3])


# At the first load the water waits for its programs (cbd/index.js, lateWater): it has to come by itself, and at once near the river.
LATE = """async near => {
    const {world2: w, PLAYER, camera} = __VH, p = PLAYER.body.position, river = w.cbd.river, shown = () => river.waters.filter(o => o.visible).length, before = shown(), t = performance.now();
    if (near) { p.set(-60, 4, 335); w.prime(-60, 335); }
    let frames = 0;
    if (!near) for (; frames < 2000 && shown() < river.waters.length; frames++) { w.update(p.x, p.z, 1 / 60); S.draw(); await new Promise(r => setTimeout(r, 1)); }
    return {distance: Math.round(river.away(p.x, p.z)), before, after: shown(), of: river.waters.length, frames, ms: Math.round(performance.now() - t)};
}"""


def load(a, profile):
    """Milliseconds from navigation to the first settled frame of the city, pages with the code of BASE and of the head in turn."""
    ms, late = dict(main=[], head=[]), []
    for k in range(max(5, a.rounds) * 2):
        side = ('main', 'head')[(k + k // 2) % 2]
        t = time.time()
        ctx, page, errors, _ = session(a, profile, (480, 222), baseline=side == 'main')
        ms[side].append(dict(total=round((time.time() - t) * 1000), install=page.evaluate('Math.round(__VH.world2.installMs)'), bake=page.evaluate('Math.round(__VH.world2.bakeMs)')))
        if side == 'head' and len(late) < 2:
            late.append(page.evaluate(LATE, len(late) == 1))
        ctx.close()
    med = {s: {k: sorted(r[k] for r in rows)[len(rows) // 2] for k in rows[0]} for s, rows in ms.items()}
    delta = med['head']['total'] - med['main']['total']
    return delta <= 400 and all(v['after'] == v['of'] and v['frames'] < 200 for v in late), dict(deltaMs=delta, late=late, median=med, runs=ms)


def cost(a, profile):
    views = [[-60, 3.9, 341, -140, 0, 460], [100, 1, 440, 240, 0.5, 500], [-120, 40, 540, -60, 0, 400], [250, 3.9, 341, 160, 0, 470]]
    pages = {}
    for side in ('main', 'head'):
        ctx, page, errors, _ = session(a, profile, (844, 390), baseline=side == 'main', old=COST_OLD)
        page.evaluate('C.enter(-60, 335)')
        page.evaluate('C.hour(12.5)')
        pages[side] = (ctx, page, errors, [])
    for _ in range(a.rounds):
        for ctx, page, errors, rows in pages.values():
            rows.append(page.evaluate(cc.COST, [views, 5]))
    med = {k: [sorted(r[i] for r in p[3])[len(p[3]) // 2] for i in range(len(views))] for k, p in pages.items()}
    errors = [e for p in pages.values() for e in p[2]]
    for p in pages.values():
        p[0].close()
    ratios = [round(h / m, 3) for h, m in zip(med['head'], med['main'])]
    return max(ratios) <= 1.25 and not errors, dict(ratios=ratios, main=med['main'], head=med['head'], errors=errors[:3])


GATES = dict(off=off, walk=walk, climb=climb, drive=drive, tour=tour, flight=flight, colour=colour, budget=budget, build=build, memory=memory, load=load, cost=cost)
LABEL = dict(off='R1 flag off', walk='R4 walk', climb='R4 climb', drive='R4 drive', tour='R4 tour boats', flight='R5', colour='R6', budget='budget', build='build', memory='memory', load='load time', cost='frame time')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--span', default='')
    p.add_argument('--rounds', type=int, default=3)
    p.add_argument('--fps', type=float, default=4)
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
                t = time.time()
                try:
                    good, detail = GATES[name](a, profile)
                except Exception as e:   # a gate that cannot run has failed
                    good, detail = False, dict(error=str(e).split('\n')[0][:300])
                ok &= tc.gate(LABEL[name], bool(good), dict(profile=profile, seconds=round(time.time() - t), **detail))
        a.browser.close()
    server.shutdown()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
