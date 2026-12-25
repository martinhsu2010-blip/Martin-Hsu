"""T-032 L1 S2c-3 browser check: flowing lagoon, water depth look, full river on the minimap.

Run at the repo root with Playwright 1.55.0 and Chromium on PATH:
    python3 tools/world2/lagoon_depth_check.py [--base SHA] [--shots DIR] [--no-budgets] [PROFILE ...]

Every profile renders the same cameras twice: with the baseline js/world2/water.js, clipmap.js and index.js
(served from git, everything else from the working tree) and with the head. Gates apply to the head; the
baseline value is printed next to each one. Game default sun (the page as loaded) unless noted.
  1 lagoon flow: top-down over the lagoon at x = 150 and x = 380, two frames 1.0 s apart through
               world2.update(..., 1.0) (the shared uTime), 6 m strip along riverCenter(x), high-passed
               luminance profile in arc metres, 1-D normalised cross-correlation. x = 150: 0.55-0.95 m/s,
               x = 380: 0.20-0.50 m/s, downstream (+); again at uTime = 36000 s (10 h).
  2 no seam:   10 x 10 m patches on the centreline at x = -40 (river) and x = -10 (lagoon), top-down:
               luma difference <= 0.06 and hue difference <= 25 degrees.
  4 under water: lagoon top-down at x = 150 with and without a 2 x 4 x 0.5 m unlit red box on the deepest
               bed point within 60 m of the centreline: box pixels differ by >= 12 sRGB levels in red and
               stay tinted (mean R < 215).
  5 driving camera at (60, 420), y = surface + 3, looking east: "sand-like" pixels (hue 25-50, HSV sat
               0.2-0.6, luma > 0.5) among the pixels whose view ray meets the water plane y = 0 over
               ground below 0 within 400 m: <= 5 %.
  6 minimap:   drawLand at 8 m per pixel over the whole grid: river centreline points every 20 m from
               x = -1080 to 440 read water blue (B >= R + 40) for >= 98 %; land pixels farther than
               riverWidth + 24 m from the centreline stay (80,116,85); no transparent pixel in the grid.
               L2a-3b: probes within half a road stroke + 1 px of an active road (or a platform disc
               + 1 px) are road pixels: excluded from the blue/land counts and must read road-light
               (R >= 120, G >= 130); every other probe keeps the exact rule (river2: all 24 minus road).
  7 budgets:   PHONE_LOW and DESKTOP_HIGH, paired: draw calls, triangles, geometries, textures and water
               calls/triangles/textures identical at the water_check poses; world2.updateMs p95 <= 4 ms,
               max <= 8 ms (head).
Gate 3 (ring-0 depth tint) is in lagoon_depth_check.mjs. Luma = Rec. 709 weights on sRGB values (0..1).
"""
import argparse
import base64
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE
from water_check import BUDGET_EVAL, POSES, TIMING_EVAL

# main 0eb591e (code identical to release vh-2026-12-18-01, e7a8364): the last commit before S2c-3.
BASE_SHA = '0eb591eff083f2ab99ed95d5b08e47eb795716d3'
BASE_FILES = ('js/world2/water.js', 'js/world2/clipmap.js', 'js/world2/index.js')
QUERY = '?world=2&fps=1'
# T-034: budgets are paired without the sky, which the baseline does not have; sky=0 draws exactly what main draws
# (sky_check.py K7) and the sky's own budget is sky_check.py B1-B7.
BUDGET_QUERY = '?world=2&fps=1&city=1&house=1&kit=1&light=1&sky=0'
LONG_T = 36000.0

COMMON = """
    const { camera, renderer, scene, world2: w, THREE: T } = __VH;
    const W = await import(new URL('js/world2/water.js', location.href).href);
    const gl = renderer.getContext();
    const sea = scene.children.find(m => m.name === 'W2 water sea');
    const mist = scene.children.find(m => m.name === 'W2 water mist');
    const uTime = sea.material.uniforms.uTime;
    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    const surf = (x, z) => { const r = w.waterAt(x, z, out); return r ? (r.kind === 'sea' ? 0 : r.level) : w.heightAt(x, z); };
    function topDown(x0, z0, height) {
        w.prime(x0, z0);
        camera.position.set(x0, surf(x0, z0) + height, z0);
        camera.rotation.set(-Math.PI / 2, 0, 0);
        camera.updateMatrixWorld(true);
        w.update(x0, z0, 0);
    }
    function grab() {
        renderer.render(scene, camera);
        const W_ = gl.drawingBufferWidth, H_ = gl.drawingBufferHeight, px = new Uint8Array(W_ * H_ * 4);
        gl.readPixels(0, 0, W_, H_, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return { W: W_, H: H_, px };
    }
    const luma = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    function hsv(r, g, b) {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        let h = 0;
        if (mx > mn) {
            if (mx === r) h = 60 * (((g - b) / (mx - mn)) % 6);
            else if (mx === g) h = 60 * ((b - r) / (mx - mn) + 2);
            else h = 60 * ((r - g) / (mx - mn) + 4);
        }
        return { h: h < 0 ? h + 360 : h, s: mx > 0 ? (mx - mn) / mx : 0 };
    }
    const v3 = new T.Vector3();
    function toPixel(x, y, z) {
        v3.set(x, y, z).project(camera);
        return [(v3.x + 1) / 2, (v3.y + 1) / 2, Math.abs(v3.x) <= 1 && Math.abs(v3.y) <= 1 && v3.z < 1];
    }
"""

MEASURE = """async ({longT}) => {
""" + COMMON + """
    function sampleLuma(img, sx, sy) {
        const x = Math.min(img.W - 1.001, Math.max(0, sx - 0.5)), y = Math.min(img.H - 1.001, Math.max(0, sy - 0.5));
        const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
        const L = (a, b) => { const k = (b * img.W + a) * 4; return luma(img.px[k], img.px[k + 1], img.px[k + 2]); };
        return (L(i, j) * (1 - fx) + L(i + 1, j) * fx) * (1 - fy) + (L(i, j + 1) * (1 - fx) + L(i + 1, j + 1) * fx) * fy;
    }
    function strip(xa, xb) {
        const pts = [];
        let arc = 0, prev = null;
        for (let x = xa; x <= xb + 1e-6; x += 0.05) {
            const zc = W.riverCenter(x);
            if (prev) arc += Math.hypot(x - prev[0], zc - prev[1]);
            prev = [x, zc];
            const dz = (W.riverCenter(x + 0.05) - W.riverCenter(x - 0.05)) / 0.1, n = Math.hypot(1, dz);
            const row = [];
            for (let o = -3; o <= 3.0001; o += 0.5) {
                const px = x - dz / n * o, pz = zc + o / n;
                const [u, v, ok] = toPixel(px, surf(px, pz), pz);
                if (ok && u > 0.01 && u < 0.99 && v > 0.01 && v < 0.99) row.push([u, v]);
            }
            pts.push({ arc, row });
        }
        return pts;
    }
    function profile(img, pts) {
        const s = [], l = [];
        for (const p of pts) {
            if (p.row.length < 8) continue;
            let sum = 0;
            for (const [u, v] of p.row) sum += sampleLuma(img, u * img.W, v * img.H);
            s.push(p.arc); l.push(sum / p.row.length);
        }
        const ds = 0.05, u = [];
        let j = 0;
        for (let a = s[0]; a <= s.at(-1); a += ds) {
            while (j < s.length - 2 && s[j + 1] < a) j++;
            const t = (a - s[j]) / Math.max(1e-9, s[j + 1] - s[j]);
            u.push(l[j] + (l[j + 1] - l[j]) * Math.min(1, Math.max(0, t)));
        }
        const half = 60, hp = new Array(u.length);
        let acc = 0, lo = 0, hi = -1;
        for (let i = 0; i < u.length; i++) {
            while (hi < Math.min(u.length - 1, i + half)) acc += u[++hi];
            while (lo < i - half) acc -= u[lo++];
            hp[i] = u[i] - acc / (hi - lo + 1);
        }
        return hp;
    }
    function xcorr(A, B, maxShift, minOverlap) {
        const ds = 0.05, K = Math.round(maxShift / ds), n = Math.min(A.length, B.length), r = new Map();
        for (let k = -K; k <= K; k++) {
            const i0 = Math.max(0, -k), i1 = Math.min(n, n - k);
            if ((i1 - i0) * ds < minOverlap) continue;
            let ma = 0, mb = 0;
            for (let i = i0; i < i1; i++) { ma += A[i]; mb += B[i + k]; }
            ma /= i1 - i0; mb /= i1 - i0;
            let sab = 0, saa = 0, sbb = 0;
            for (let i = i0; i < i1; i++) { const a = A[i] - ma, b = B[i + k] - mb; sab += a * b; saa += a * a; sbb += b * b; }
            r.set(k, sab / Math.sqrt(saa * sbb + 1e-12));
        }
        let best = -2, bk = 0;
        for (const [k, v] of r) if (v > best) { best = v; bk = k; }
        const rm = r.get(bk - 1), rp = r.get(bk + 1);
        let frac = 0;
        if (rm !== undefined && rp !== undefined) { const den = rm - 2 * best + rp; if (den < 0) frac = 0.5 * (rm - rp) / den; }
        return { shift: (bk + frac) * ds, peak: best };
    }
    function speedAt(x0, t0) {
        const zc = W.riverCenter(x0);
        topDown(x0, zc, 30);
        if (t0 !== undefined) uTime.value = t0;
        const pts = strip(x0 - 20, x0 + 20);
        const A = profile(grab(), pts);
        w.update(x0, zc, 1.0);
        const B = profile(grab(), pts);
        const c = xcorr(A, B, 6, 20);
        return { x0, speed: +c.shift.toFixed(3), peak: +c.peak.toFixed(3), samples: A.length, uTime: +uTime.value.toFixed(2) };
    }
    function patch(img, xc) {
        const zc = W.riverCenter(xc);
        let n = 0, R = 0, G = 0, B = 0;
        for (let x = xc - 5; x <= xc + 5.001; x += 0.5) for (let z = zc - 5; z <= zc + 5.001; z += 0.5) {
            const [u, v, ok] = toPixel(x, surf(x, z), z);
            if (!ok) continue;
            const k = (Math.floor(v * img.H) * img.W + Math.floor(u * img.W)) * 4;
            n++; R += img.px[k]; G += img.px[k + 1]; B += img.px[k + 2];
        }
        R /= n; G /= n; B /= n;
        const c = hsv(R, G, B);
        return { n, rgb: [+R.toFixed(1), +G.toFixed(1), +B.toFixed(1)], luma: +luma(R, G, B).toFixed(3), hue: +c.h.toFixed(1) };
    }
    function seam() {
        topDown(-25, W.riverCenter(-25), 30);
        const img = grab();
        const a = patch(img, -40), b = patch(img, -10);
        let dh = Math.abs(a.hue - b.hue); if (dh > 180) dh = 360 - dh;
        return { river: a, lagoon: b, dLuma: +Math.abs(a.luma - b.luma).toFixed(3), dHue: +dh.toFixed(1), dRgb: +Math.hypot(a.rgb[0]-b.rgb[0], a.rgb[1]-b.rgb[1], a.rgb[2]-b.rgb[2]).toFixed(1) };
    }
    function boxTest() {
        const x0 = 150, zc0 = W.riverCenter(x0);
        let zb = zc0, hb = 0;
        for (let z = zc0 - 60; z <= zc0 + 60; z += 1) { const h = w.heightAt(x0, z); if (h < hb) { hb = h; zb = z; } }
        topDown(x0, zb, 20);
        const plain = grab();
        const box = new T.Mesh(new T.BoxGeometry(4, 0.5, 2), new T.MeshBasicMaterial({ color: 0xff0000 }));
        box.position.set(x0, hb + 0.25, zb);
        scene.add(box);
        const withBox = grab();
        scene.remove(box); box.geometry.dispose(); box.material.dispose();
        let n = 0, dR = 0, R = 0;
        for (let x = x0 - 1.6; x <= x0 + 1.6001; x += 0.2) for (let z = zb - 0.8; z <= zb + 0.8001; z += 0.2) {
            const [u, v, ok] = toPixel(x, hb + 0.5, z);
            if (!ok) continue;
            const k = (Math.floor(v * plain.H) * plain.W + Math.floor(u * plain.W)) * 4;
            n++; dR += withBox.px[k] - plain.px[k]; R += withBox.px[k];
        }
        return { bed: +hb.toFixed(2), z: zb, n, dR: +(dR / n).toFixed(1), R: +(R / n).toFixed(1) };
    }
    function driving() {
        const x0 = 60, z0 = 420;
        w.prime(x0, z0);
        const y = Math.max(0, w.heightAt(x0, z0)) + 3;
        camera.position.set(x0, y, z0);
        camera.lookAt(x0 + 100, 0, z0 + 15);
        camera.updateMatrixWorld(true);
        w.update(x0, z0, 0);
        const img = grab();
        const inv = camera.projectionMatrixInverse, cw = camera.matrixWorld, o = camera.position;
        let n = 0, sand = 0;
        for (let j = 0; j < img.H; j += 2) for (let i = 0; i < img.W; i += 2) {
            v3.set((i + 0.5) / img.W * 2 - 1, (j + 0.5) / img.H * 2 - 1, 0.5).applyMatrix4(inv).applyMatrix4(cw).sub(o);
            if (v3.y >= -1e-4) continue;
            const t = -o.y / v3.y, x = o.x + v3.x * t, z = o.z + v3.z * t;
            if (t * Math.hypot(v3.x, v3.y, v3.z) > 400 || w.heightAt(x, z) >= 0) continue;
            const k = (j * img.W + i) * 4, r = img.px[k], g = img.px[k + 1], b = img.px[k + 2], c = hsv(r, g, b);
            n++;
            if (r > b + 10 && r >= g - 2) sand++;  // warm (sand/ground-like) pixel
        }
        return { pixels: n, sandFrac: +(sand / Math.max(1, n)).toFixed(4) };
    }
    async function minimap() {
        // L2a-3b draws the road network over land and river (spec widths in 8 m pixels). Pixels
        // within half a stroke + 1 px of an active road centre line (or a platform disc + 1 px)
        // are road pixels: they are excluded from the land/river probes and must read road-light.
        const { ROADS2, DECKS } = await import('/js/world2/roads.js');
        const WIDTH = { freeway: 3, coast: 2, lane: 1, mountain: 1.5 };
        const strokes = ROADS2.filter(r => !r.needsDeck || r.deck).map(r => {
            const reach = (WIDTH[r.cls] / 2 + 1) * 8;
            const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]);
            return { pts: r.pts, reach, box: [Math.min(...xs) - reach, Math.max(...xs) + reach, Math.min(...zs) - reach, Math.max(...zs) + reach] };
        });
        const discs = DECKS.filter(d => d.kind === 'platform').map(d => [d.pts[0][0], d.pts[0][1], d.half + 8]);
        const onRoad = (x, z) => discs.some(([u, v, r]) => Math.hypot(x - u, z - v) <= r) || strokes.some(({ pts, reach, box }) => {
            if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return false;
            for (let i = 1; i < pts.length; i++) {
                const [a, b] = pts[i - 1], dx = pts[i][0] - a, dz = pts[i][1] - b;
                const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
                if (Math.hypot(x - a - t * dx, z - b - t * dz) <= reach) return true;
            }
            return false;
        });
        const roadLight = p => p[0] >= 120 && p[1] >= 130 && p[3] === 255;
        // T-032 L3-0: the Capeside layer (footprints, streets, green) is baked into these pixels on
        // builds that have it. A pixel is a town pixel only if it is inside the town's extent
        // (+ 8 m) and has one of its three exact tones; every other land pixel is still checked.
        // T-032 L3-1: every town of the registry (js/world2/towns/maps.js) when the build has one.
        const town = await import('/js/world2/index.js').then(m => m.MAP_TOWN && import('/js/world2/towns/maps.js')
            .then(r => ({ tones: Object.values(m.MAP_TOWN), maps: Object.values(r.MAPS).map(t => t.map) }),
                () => import('/js/world2/towns/capeside.js').then(c => ({ tones: Object.values(m.MAP_TOWN), maps: [c.CAPESIDE.map] }))), () => null);
        const townBoxes = [];
        if (town) for (const map of town.maps) {
            const xs = [], zs = [];
            for (const s of map.streets) { xs.push(s[0], s[2]); zs.push(s[1], s[3]); }
            for (const b of map.buildings) { xs.push(b[0]); zs.push(b[1]); }
            townBoxes.push([Math.min(...xs) - 40, Math.max(...xs) + 40, Math.min(...zs) - 40, Math.max(...zs) + 40]);
        }
        const townTone = (x, z, k) => townBoxes.some(b => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) &&
            town.tones.some(t => d[k] === t[0] && d[k + 1] === t[1] && d[k + 2] === t[2]);
        const G = { x0: -1664, z0: -2820, step: 4, nx: 1122, nz: 1561 };
        const cw = Math.ceil(G.nx / 2), ch = Math.ceil(G.nz / 2), left = G.x0 - 4, top = G.z0 - 4;
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const g = c.getContext('2d');
        w.drawLand(g, left, top, 1 / 8);
        const d = g.getImageData(0, 0, cw, ch).data;
        const at = (x, z) => { const i = Math.floor((x - left) / 8), j = Math.floor((z - top) / 8); const k = (j * cw + i) * 4; return [d[k], d[k + 1], d[k + 2], d[k + 3]]; };
        let pts = 0, blue = 0, roadPts = 0, roadOk = 0; const misses = [];
        for (let x = -1080; x <= 440; x += 20) {
            const p = at(x, W.riverCenter(x));
            if (onRoad(x, W.riverCenter(x))) { roadPts++; if (roadLight(p)) roadOk++; continue; }
            pts++;
            if (p[2] >= p[0] + 40 && p[3] === 255) blue++; else misses.push([x, p]);
        }
        // S2e-3 adds a second ribbon on positive terrain. Keep the first 77 probes separate.
        let end2 = W.river2StartX, blue2 = 0, road2 = 0;
        if (W.river2Center) {
            while (end2 < 1981 && w.heightAt(end2, W.river2Center(end2)) >= .05) end2 += .5;
            for (let x = W.river2StartX + 12; x < end2; x += 20) {
                const p = at(x, W.river2Center(x));
                if (onRoad(x, W.river2Center(x))) { roadPts++; road2++; if (roadLight(p)) roadOk++; continue; }
                if (p[2] >= p[0] + 40 && p[3] === 255) blue2++;
            }
        }
        let landN = 0, landOk = 0, transparent = 0, roadLand = 0, townLand = 0;
        for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
            const k = (j * cw + i) * 4;
            if (d[k + 3] !== 255) transparent++;
            if (j % 3 || i % 3) continue;
            const x = left + (i + 0.5) * 8, z = top + (j + 0.5) * 8;
            if (w.heightAt(x, z) <= 0.5) continue;
            if (x > -1120 && x < 500 && Math.abs(z - W.riverCenter(x)) < W.riverWidth(x) + 24) continue;
            if (x >= W.river2StartX - 4 && x <= end2 + 24 + 4 &&
                Math.abs(z - W.river2Center(x)) < W.river2Width(x) + 24) continue;
            if (onRoad(x, z)) { roadLand++; continue; }
            if (townTone(x, z, k)) { townLand++; continue; }
            landN++;
            if (d[k] === 80 && d[k + 1] === 116 && d[k + 2] === 85) landOk++;
        }
        return { pts, blue, blue2, road2, roadPts, roadOk, roadLand, townLand, blueFrac: +(blue / pts).toFixed(4), misses: misses.slice(0, 6), landN, landFrac: +(landOk / landN).toFixed(4), transparent };
    }
    const saved = [camera.position.clone(), camera.quaternion.clone()];
    const res = {};
    res.minimap = await minimap();
    res.seam = seam();
    res.box = boxTest();
    res.driving = driving();
    mist.visible = false;
    res.flow150 = speedAt(150);
    res.flow380 = speedAt(380);
    res.flow150Long = speedAt(150, longT);
    res.flow380Long = speedAt(380, longT);
    mist.visible = true;
    camera.position.copy(saved[0]); camera.quaternion.copy(saved[1]); camera.updateMatrixWorld(true);
    return res;
}"""

SHOT = """async ({name, dt}) => {
""" + COMMON + """
    const zc = W.riverCenter;
    let pos, look, rot = null, extra = null;
    if (name === 'mouth_bank') {
        const z = zc(-24) - 40; pos = [-24, Math.max(0, w.heightAt(-24, z)) + 1.7, z]; look = [-4, 0, zc(-4)];
    } else if (name === 'lagoon_drive') {
        pos = [60, Math.max(0, w.heightAt(60, 420)) + 3, 420]; look = [160, 0, 435];
    } else if (name === 'lagoon_box' || name === 'lagoon_a' || name === 'lagoon_b') {
        pos = [150, 20, zc(150)]; rot = [-Math.PI / 2, 0, 0];
        if (name === 'lagoon_box') {
            extra = new T.Mesh(new T.BoxGeometry(4, 0.5, 2), new T.MeshBasicMaterial({ color: 0xff0000 }));
            extra.position.set(150, w.heightAt(150, zc(150)) + 0.25, zc(150));
        }
    } else if (name === 'car_bed') {
        const z = zc(200) - 20, car = __VH.WORLD.vehicles[0];
        pos = [188, 4, z - 10]; look = [200, w.heightAt(200, z), z];
        if (car && car.chassisGroup) { car.chassisGroup.position.set(200, w.heightAt(200, z) + 0.6, z); car.chassisGroup.updateMatrixWorld(true); }
    }
    w.prime(pos[0], pos[2]);
    camera.position.set(...pos);
    if (rot) camera.rotation.set(...rot); else camera.lookAt(...look);
    camera.updateMatrixWorld(true);
    if (extra) scene.add(extra);
    w.update(pos[0], pos[2], dt);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    if (extra) scene.remove(extra);
    return url;
}"""

MINIMAP_SHOT = """() => {
    const { world2: w } = __VH;
    const c = document.createElement('canvas'); c.width = 240; c.height = 120;
    const g = c.getContext('2d'); g.fillStyle = '#1b2433'; g.fillRect(0, 0, 240, 120);
    w.drawLand(g, -1200, 160, 1 / 8);
    const big = document.createElement('canvas'); big.width = 960; big.height = 480;
    const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(c, 0, 0, 960, 480);
    return big.toDataURL('image/png');
}"""


def open_page(browser, url, profile, baseline, query=QUERY, viewport=(640, 360)):
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page = ctx.new_page()
    page.set_default_timeout(240000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    if baseline:
        for path in BASE_FILES:
            body = subprocess.check_output(['git', 'show', BASE_SHA + ':' + path])
            page.route('**/' + path + '*', lambda route, request=None, *, b=body: route.fulfill(
                body=b, content_type='text/javascript'))
    page.goto(url + query, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_load_state('networkidle')
    # The car model and its low-poly copy land later; measuring in between would compare two different cars.
    page.wait_for_function('!!__VH.PLAYER.mixer && !!__VH.STATE.ferrariLOD')
    page.evaluate('new Promise(requestAnimationFrame)')
    return ctx, page, errors


def gates(m):
    f = m
    return [
        ('1_lagoon_flow_x150', 0.55 <= f['flow150']['speed'] <= 0.95, f['flow150']),
        ('1_lagoon_flow_x380', 0.20 <= f['flow380']['speed'] <= 0.50, f['flow380']),
        ('1_lagoon_flow_x150_10h', 0.55 <= f['flow150Long']['speed'] <= 0.95, f['flow150Long']),
        ('1_lagoon_flow_x380_10h', 0.20 <= f['flow380Long']['speed'] <= 0.50, f['flow380Long']),
        ('2_no_seam', f['seam']['dLuma'] <= 0.06 and f['seam']['dRgb'] <= 30, f['seam']),
        ('4_under_water_visible_and_tinted', f['box']['dR'] >= 12 and f['box']['R'] < 215, f['box']),
        ('5_driving_warm_pixels_<=10%', f['driving']['sandFrac'] <= 0.10, f['driving']),
        ('6_minimap', f['minimap']['blueFrac'] >= 0.98 and f['minimap']['blue2'] + f['minimap']['road2'] == 24 and
         f['minimap']['blue2'] == 24 - f['minimap']['road2'] and f['minimap']['roadOk'] == f['minimap']['roadPts'] and
         f['minimap']['landFrac'] == 1 and
         f['minimap']['transparent'] == 0, f['minimap']),
    ]


def look(browser, url, profile):
    res = {}
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, profile, side == 'baseline')
        try:
            res[side] = page.evaluate(MEASURE, dict(longT=LONG_T))
        finally:
            res[side + 'Errors'] = list(errors)
            ctx.close()
    ok = not res['headErrors'] and not res['baselineErrors']
    if not ok:
        print(profile, 'errors', res['baselineErrors'], res['headErrors'], flush=True)
    for (name, hok, hv), (_, bok, bv) in zip(gates(res['head']), gates(res['baseline'])):
        print(f"{profile} [{'PASS' if hok else 'FAIL'}] {name}: head={json.dumps(hv)} baseline={json.dumps(bv)}"
              f" ({'baseline passes' if bok else 'baseline fails'})", flush=True)
        ok &= hok
    return ok


def budgets(browser, url, profile):
    out = {}
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, profile, side == 'baseline', query=BUDGET_QUERY, viewport=(480, 270))
        try:
            out[side] = dict(poses=page.evaluate(BUDGET_EVAL, POSES), timing=page.evaluate(TIMING_EVAL), errors=list(errors))
        finally:
            ctx.close()
    keys = ('totalCalls', 'totalTris', 'geometries', 'textures', 'waterCalls', 'waterTris', 'waterTextures')
    b, h = out['baseline'], out['head']
    same = all(hp[k] == bp[k] for hp, bp in zip(h['poses'], b['poses']) for k in keys)
    table = {k: [[p[k] for p in b['poses']], [p[k] for p in h['poses']]] for k in keys}
    table.update(poses=[p['id'] for p in h['poses']], updateP95=[b['timing']['p95'], h['timing']['p95']],
                 updateMax=[b['timing']['max'], h['timing']['max']])
    print(profile, 'PAIRED', json.dumps(table), flush=True)
    ok = same and h['timing']['p95'] <= 4 and h['timing']['max'] <= 8 and not h['errors'] and not b['errors']
    if profile == 'PHONE_LOW':
        ok &= all(p['waterTextures'] == 0 for p in h['poses'])
    print(f"{profile} [{'PASS' if ok else 'FAIL'}] 7_budgets_identical_and_updateMs", flush=True)
    return ok


def shots(browser, url, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, 'DESKTOP_HIGH', side == 'baseline', viewport=(1280, 720))
        for name, dt in (('mouth_bank', 0), ('lagoon_drive', 0), ('lagoon_box', 0), ('car_bed', 0),
                         ('lagoon_a', 0), ('lagoon_b', 1.0)):
            png = page.evaluate(SHOT, dict(name=name, dt=dt))
            (out / f'{side}_{name}.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
        png = page.evaluate(MINIMAP_SHOT)
        (out / f'{side}_minimap.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
        print('SHOTS', side, sorted(p.name for p in out.glob(side + '_*.png')), flush=True)
        assert not errors, errors
        ctx.close()


def main():
    global BASE_SHA
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=BASE_SHA)
    ap.add_argument('--shots')
    ap.add_argument('--no-budgets', action='store_true')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE_SHA = a.base
    profiles = a.profiles or PROFILES
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
                  '--disable-dev-shm-usage'])
        passed = True
        for profile in profiles:
            passed &= look(browser, url, profile)
            if profile in ('PHONE_LOW', 'DESKTOP_HIGH') and not a.no_budgets:
                passed &= budgets(browser, url, profile)
        if a.shots:
            shots(browser, url, a.shots)
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
