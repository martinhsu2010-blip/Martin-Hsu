import * as THREE from 'three';
import { ROADS2, CROSS, JUNCTIONS, DECKS } from '../../js/world2/roads.js';
import { planRails } from '../../js/world2/rails.js';
import { Orbit } from './orbit.js';
// VICE HORIZON VI — merged island preview v0.3: old v0.2 layout + new land (S2e-2 relief). Art blockout only, not game code.
// Terrain comes from the game's own heightmap (island_s2e2.bin, 16 m) instead of the old simplified height().
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = (x, z, cx, cz, r, k = 1.6) => { const d = Math.hypot(x - cx, z - cz) / r; return Math.exp(-d * d * k); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---- proposal data ----
const LAND = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const MOUNT = { x: -1120, z: 720, r: 420, h: 230 };          // Mount Cresta (summit)
const HILLPARK = { x: -620, z: 560, r: 170, h: 45 };         // old hill -> Hill Park + cable car base
const PALMWOOD = { x: -470, z: -780, r: 340, h: 32 };        // Palmwood Heights (old town on a hill)
const RIVER = [[-1080,380],[-990,350],[-900,360],[-820,368],[-740,375],[-660,400],[-560,450],[-440,455],[-330,410],[-210,415],[-90,460],[30,470],[150,440],[260,455],[360,470],[480,482]];
const AVX = [-600, -420, -240, -120, 0, 110], CZ = []; for (let z = -880; z <= 880; z += 120) CZ.push(z);

function inPoly(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function segNear(x, z, P, closed) { let best = { d: 1e9, px: 0, pz: 0 }; const n = closed ? P.length : P.length - 1;
  for (let i = 0; i < n; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length]; const dx = bx - ax, dz = bz - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(x - px, z - pz); if (d < best.d) best = { d, px, pz }; } return best; }
// river: bed falls 52 -> 44 m, 18 m waterfall at x -880, then 26 -> 4 m at the city edge, then to -2.5 at the mouth
function river(x, z) { const n = segNear(x, z, RIVER, false), px = n.px;
  const bed = px < -880 ? lerp(52, 44, (px + 1080) / 200) : px < -700 ? lerp(26, 4, (px + 880) / 180) : lerp(4, -2.5, (px + 700) / 1180);
  const W = px < -700 ? 12 : lerp(26, 40, clamp((px - 200) / 280, 0, 1)); return { d: n.d, px, bed, water: bed + 2, W, valley: px < -700 ? 45 : 95 }; }
const cityMask = (x, z) => sstep(-820, -700, x) * (1 - sstep(262, 330, x)) * sstep(-1060, -940, z) * (1 - sstep(900, 1020, z));
function cityH(x, z) { return 3 + clamp((260 - x) / 960, 0, 1) * 9 + PALMWOOD.h * bump(x, z, PALMWOOD.x, PALMWOOD.z, PALMWOOD.r) + HILLPARK.h * bump(x, z, HILLPARK.x, HILLPARK.z, HILLPARK.r) + 10 * bump(x, z, -250, 780, 260) + 6 * bump(x, z, -300, -150, 350); }
function natH(x, z) { const d = segNear(x, z, LAND, true).d; let h = Math.min(d, 60) / 60 * 2.2;
  const ma = Math.atan2(z - MOUNT.z, x - MOUNT.x), mb = bump(x, z, MOUNT.x, MOUNT.z, MOUNT.r, 2.2); h += MOUNT.h * mb * (1 + 0.14 * Math.sin(ma * 5 + 0.7) * (1 - mb)) + 40 * bump(x, z, -1330, 980, 240) + 30 * bump(x, z, -900, 1060, 200);
  h += 70 * Math.max(0, 1 - Math.abs(z + 1300) / 220) * (x > -1400 && x < 200 ? 1 : 0);
  h += 60 * Math.max(0, 1 - Math.abs(x + 1480) / 160) * (z > -600 && z < 1000 ? 1 : 0);
  if (x > -20 && x < 560 && z > 830 && z < 1330) h += 16 * Math.min(1, (z - 830) / 120);
  return h; }
function heightOld(x, z) {
  if (!inPoly(x, z, LAND)) return -Math.min(segNear(x, z, LAND, true).d, 220) * 0.12 - 3;
  const m = cityMask(x, z); let h = m > 0 ? lerp(natH(x, z), cityH(x, z), m) : natH(x, z);
  const r = river(x, z); if (r.d < r.W) h = r.bed; else if (r.d < r.W + r.valley) h = Math.min(h, lerp(r.bed + 3, h, sstep(r.W, r.W + r.valley, r.d)));
  return h; }
const HG = { x0: -1760, z0: -2900, step: 16, nx: 285, nz: 395 };
const HM = new Int16Array(await (await fetch('./island_s2e2.bin')).arrayBuffer());
function height(x, z) { const a = clamp((x - HG.x0) / HG.step, 0, HG.nx - 1.001), b = clamp((z - HG.z0) / HG.step, 0, HG.nz - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * HG.nx + i;
  return ((1 - v) * ((1 - u) * HM[k] + u * HM[k + 1]) + v * ((1 - u) * HM[k + HG.nx] + u * HM[k + HG.nx + 1])) / 10; }
// road surface: follows terrain, lifts onto a bridge deck over the river
function roadH(x, z) { const h = height(x, z), r = river(x, z); if (r.d > r.W + 110) return h; return Math.max(h, lerp(r.water + 7, h, sstep(r.W + 5, r.W + 100, r.d))); }

// ---- scene ----
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd3ea); scene.fog = new THREE.Fog(0x9fd3ea, 7000, 20000);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 5, 40000);
const controls = new Orbit(camera, renderer.domElement);
const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 1.8); sun.position.set(-800, 1200, 600); scene.add(sun);
const groups = { lab: new THREE.Group(), neu: new THREE.Group() }; scene.add(groups.lab, groups.neu);
const mat = c => new THREE.MeshLambertMaterial({ color: c });
// terrain (whole island, 16 m heightmap)
{ const { nx, nz, step, x0, z0 } = HG, pos = new Float32Array(nx * nz * 3), cs = new Float32Array(nx * nz * 3), idx = [], c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = x0 + i * step, z = z0 + j * step, h = HM[k] / 10; pos.set([x, Math.max(h, -6), z], k * 3);
    if (h < -0.5) c.set(0x2b86b9); else if (h < 1.75) c.set(0xf0dca0); else if (h > 150) c.set(0xd7d2c8); else if (h > 90) c.set(0x8f8a78); else if (h > 45) c.set(0x7f8a52); else if (h > 12) c.set(0x7da24c); else c.set(0xa7c47a);
    if (h >= 1.6 && cityMask(x, z) > 0.6) { const r = river(x, z); c.set(r.d < r.W + 45 || (x < -340 && z > 300) ? 0x8fbf6a : 0xb9bdb0); }
    cs.set([c.r, c.g, c.b], k * 3); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; idx.push(a, d, b, b, d, e); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cs, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }))); }
const water = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3aa0d6 })); water.position.y = 0.2; scene.add(water);
// helpers
function ribbon(pts, w, color, { lift = 0.6, parent = scene, hf = roadH } = {}) { if (pts.length < 2) return; const v = [], idx = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    for (const s of [-1, 1]) { const x = pts[i][0] - dz * w / 2 * s, z = pts[i][1] + dx * w / 2 * s; v.push(x, (pts[i].length > 2 ? pts[i][2] : hf(x, z)) + lift, z); } }
  for (let i = 0; i < pts.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); parent.add(m); return m; }
function sample(a, b, step = 20) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }
const path = (P, step = 20) => P.flatMap((p, i) => i ? sample(P[i - 1], p, step).slice(i > 1 ? 1 : 0) : []);
function label(text, x, y, z, size = 1) { const cv = document.createElement('canvas'); cv.width = 640; cv.height = 128; const g = cv.getContext('2d'); g.font = 'bold 50px sans-serif'; const w = Math.min(620, g.measureText(text).width + 40);
  g.fillStyle = '#000a'; g.fillRect(320 - w / 2, 22, w, 84); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, 320, 80);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, sizeAttenuation: false })); const k = 0.04 * size; s.scale.set(k * 5, k, 1); s.position.set(x, y, z); groups.lab.add(s); }
const bm = new THREE.Object3D();
function instBoxes(list, color) { if (!list.length) return; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(color), list.length);
  list.forEach((b, i) => { bm.position.set(b[0], b[5] + b[4] / 2, b[1]); bm.rotation.set(0, b[6] || 0, 0); bm.scale.set(b[2], b[4], b[3]); bm.updateMatrix(); m.setMatrixAt(i, bm.matrix); }); scene.add(m); return m; }
const box = (x, z, w, d, h, y = null, ry = 0) => [x, z, w, d, h, y ?? (Math.min(height(x - w / 2, z - d / 2), height(x + w / 2, z + d / 2), height(x, z)) - 1.5), ry];

// ---- river, waterfall, marina ----
{ const pts = path(RIVER, 12); const v = [], idx = [];
  pts.forEach((p, i) => { const r = river(p[0], p[1]); const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz); dx /= L; dz /= L;
    for (const s of [-1, 1]) v.push(p[0] - dz * (r.W + 4) * s, r.water, p[1] + dx * (r.W + 4) * s); });
  for (let i = 0; i < pts.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x3f9fd8, side: THREE.DoubleSide }))); }
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, side: THREE.DoubleSide })); f.position.set(-880, 36, 364); f.rotation.y = Math.PI / 2; scene.add(f); }
const marina = []; for (let x = 290; x <= 430; x += 35) { marina.push(box(x, 500, 5, 34, 1.2, 1)); marina.push(box(x + 12, 492, 6, 14, 3, 0.4)); } instBoxes(marina, 0xf4f1ea);

// ---- city streets on the new terrain: one connected network, varied blocks (curved old town, diagonal, roundabout, superblock, river boulevards, stadium ring) ----
const ROAD = 0x555a63, OX = -1700, OZ = -1600, RES = 4, NX = 650, NZ = 800, OCC = new Uint8Array(NX * NZ), ANG = new Float32Array(NX * NZ).fill(NaN), girders = [];
function stamp(x, z, r, th, occ) { const i0 = Math.floor((x - r - OX) / RES), i1 = Math.ceil((x + r - OX) / RES), j0 = Math.floor((z - r - OZ) / RES), j1 = Math.ceil((z + r - OZ) / RES);
  for (let i = Math.max(0, i0); i <= Math.min(NX - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(NZ - 1, j1); j++) { const cx = OX + i * RES, cz = OZ + j * RES; if ((cx - x) ** 2 + (cz - z) ** 2 > r * r) continue; const k = j * NX + i; if (occ) OCC[k] = 1; else if (isNaN(ANG[k])) ANG[k] = th; } }
const cell = (x, z) => { const i = Math.round((x - OX) / RES), j = Math.round((z - OZ) / RES); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
const occAt = (x, z) => { const k = cell(x, z); return k >= 0 && OCC[k] === 1; }, angAt = (x, z) => { const k = cell(x, z); return k >= 0 && !isNaN(ANG[k]) ? ANG[k] : 0; };
// road(): draws, marks occupancy, splits at the river unless bridge, adds a girder under each river crossing
function road(pts, w, { bridge = false, color = ROAD, parent = scene, lift = 0.8 } = {}) {
  let seg = [], inR = null; const flush = () => { if (seg.length > 1) ribbon(seg, w, color, { lift, parent }); seg = []; };
  pts.forEach((p, i) => { const r = river(p[0], p[1]), wet = r.d < r.W + 3;
    if (wet && !bridge) { flush(); return; }
    if (wet && !inR) inR = p; if (!wet && inR) { const dx = p[0] - inR[0], dz = p[1] - inR[1], th = Math.atan2(dz, dx); girders.push(box((p[0] + inR[0]) / 2, (p[1] + inR[1]) / 2, Math.hypot(dx, dz) + 26, w + 2, 3, r.water + 4.6, -th)); inR = null; }
    seg.push(p); });
  flush();
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], th = Math.atan2(bz - az, bx - ax), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; stamp(x, z, w / 2 + 3, th, true); if (k % 4 === 0) stamp(x, z, w / 2 + 36, th, false); } } }
const oldW = z => 1 - sstep(-520, -400, z);                                   // old town weight (curved streets)
const STAD = { x: -100, z: 760, a: 125, b: 95 }, inStad = (x, z, k = 1) => ((x - STAD.x) / (STAD.a * k)) ** 2 + ((z - STAD.z) / (STAD.b * k)) ** 2 < 1;
const cut = (pts, f) => { const out = [[]]; pts.forEach(p => f(p) ? (out[out.length - 1].length && out.push([])) : out[out.length - 1].push(p)); return out.filter(s => s.length > 1); };
// avenues (curved in the old town, extended to the South Boulevard, cut by the stadium ring)
for (const x of AVX) { const z1 = x < -340 ? 300 : 930; const pts = []; for (let z = -880; z <= z1; z += 12) pts.push([x + 22 * Math.sin(z / 140 + x) * oldW(z), z]);
  cut(pts, p => inStad(p[0], p[1], 0.92)).forEach(s => road(s, 20, { bridge: true })); }
road(path([[-420, 300], [-430, 500], [-470, 600]], 12), 16, { bridge: true });                  // Hill Park bridge
// cross streets (curved in the old town; west ends reach the suburbs; superblock and stadium cuts)
const SUPER = { z: -280, x0: -420, x1: -240 };
for (const z of CZ) { const x0 = z >= 360 ? -340 : (z <= 200 ? -800 : -640); const pts = [];
  for (let x = x0; x <= 232; x += 12) pts.push([x, z + 26 * Math.sin((x + 600) / 170 + z / 300) * oldW(z)]);
  cut(pts, p => inStad(p[0], p[1], 0.92) || (z === SUPER.z && p[0] > SUPER.x0 + 12 && p[0] < SUPER.x1 - 12)).forEach(s => road(s, 14)); }
road(sample([-640, 320], [-742, 300], 12), 14);                                                  // to I4 / gorge road
// mid-block lanes (smaller blocks): x -330 north of the river, CBD alleys
road(sample([-330, -880], [-330, 380], 12), 9); for (const z of [-340, 20, 140]) road(sample([-180, z], [55, z], 12), 8);
// Palm Diagonal: Palmwood lookout -> City Hall roundabout -> pier, and the roundabout itself
road(path([[-430, -740], [-104, -134]], 12), 18); road(path([[-16, -66], [232, 120]], 12), 18);
{ const c = []; for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.1) c.push([-60 + Math.cos(a) * 48, -100 + Math.sin(a) * 48]); road(c, 14); }
// stadium ring
{ const c = []; for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.06) c.push([STAD.x + Math.cos(a) * STAD.a, STAD.z + Math.sin(a) * STAD.b]); road(c, 14); }
// river boulevards on both banks
for (const s of [-1, 1]) { const pts = []; const P = path(RIVER, 12).filter(p => p[0] > -560 && p[0] < 232);
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz); const r = river(p[0], p[1]); pts.push([p[0] - dz / L * (r.W + 40) * s, p[1] + dx / L * (r.W + 40) * s]); });
  road(pts, 14); }
// Ocean Drive (coast road, north old town -> marina bridge -> Heights), South Boulevard, Heights loop, old town -> north overlook
road(path([[180, -900], [180, 880], [190, 930], [230, 1000]], 12), 18, { bridge: true });
road(path([[-625, 965], [-600, 930], [232, 930]], 12), 18);
{ const c = []; for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) c.push([230 + Math.cos(a) * 190, 1090 + Math.sin(a) * 100]); road(c, 12); }
road(path([[-420, -880], [-470, -1000], [-560, -1120], [-640, -1180]], 12), 12);
// Hill Park road: South Town -> cable-car station -> I5
road(path([[-340, 560], [-470, 600], [-560, 640], [-680, 690], [-735, 700]], 12), 14);
// bridge girders + landmark cable-stayed bridge on Avenue 0 + footbridge on x -330
for (const x of [0, -330]) { let zb = 0, db = 1e9; for (let z = 300; z < 600; z += 2) { const r = river(x, z); if (r.d < db) { db = r.d; zb = z; } } const r = river(x, zb);
  if (x === -330) { ribbon(sample([x, zb - r.W - 30], [x, zb + r.W + 30], 6), 5, 0x47c6d9, { lift: 0.4 }); girders.push(box(x, zb, 6, r.W * 2 + 24, 3, r.water + 4.6)); continue; }
  for (const s of [-1, 1]) girders.push(box(x + 14 * s, zb, 4, 4, 70, r.water)); const top = r.water + 70;
  const lp = []; for (const s of [-1, 1]) for (let k = 1; k <= 5; k++) for (const e of [-1, 1]) lp.push(x + 14 * s, top - k * 6, zb, x + 11 * s, r.water + 8, zb + e * k * 11);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff }))); }
instBoxes(girders, 0x6c6f76);

// ---- mixed land use (each block has a lead use, parcels mix in others; avenue frontage gets shops) ----
const USE = { res: 0xe9cfa6, mix: 0xd49a5c, ret: 0xe07a5f, off: 0x6f9fc8, hot: 0xf2b6c8, civ: 0xf7f7f0, ind: 0x8f8f86 };
const MIXW = { old: { res: 40, mix: 25, ret: 8, off: 5, civ: 7, park: 15 }, cbd: { off: 48, res: 14, hot: 8, ret: 14, civ: 6, park: 10 },
  mid: { res: 34, mix: 18, ret: 10, off: 14, ind: 8, civ: 4, park: 12 }, ocean: { hot: 45, ret: 22, res: 20, mix: 5, park: 8 }, south: { res: 38, mix: 16, ret: 12, off: 6, ind: 6, civ: 8, park: 14 } };
const HGT = { off: { cbd: [60, 210], mid: [25, 70], south: [20, 50], old: [14, 24], ocean: [20, 40] }, res: { cbd: [40, 130], mid: [12, 36], old: [8, 18], south: [10, 30], ocean: [15, 40] },
  mix: [12, 28], ret: [6, 12], hot: { cbd: [40, 100], ocean: [25, 70], mid: [20, 45], south: [20, 40], old: [14, 22] }, civ: [12, 22], ind: [8, 14] };
const district = (x, z) => (z <= -420 && x <= 55) ? 'old' : (x > 120) ? 'ocean' : (x > -180 && x < 55 && z <= 300) ? 'cbd' : (z > 470) ? 'south' : 'mid';
const pick = w => { let t = rnd() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((t -= w[k]) <= 0) return k; return Object.keys(w)[0]; };
const blockUse = {}, parcels = {}; for (const k in USE) parcels[k] = []; const parkTrees = [], parkPads = [];
const SPECIAL = [[HILLPARK.x, HILLPARK.z, 150], [PALMWOOD.x, PALMWOOD.z, 60]];
// superblock: mall + plaza; city hall inside the roundabout
parcels.ret.push(box(-330, -280, 120, 70, 16)); parkPads.push(box(-330, -225, 120, 26, 0.6, height(-330, -225) + 0.2));
parcels.civ.push(box(-60, -100, 32, 32, 24)); for (const [x, z] of [[-60, -100]]) stamp(x, z, 40, 0, true);
stamp(-330, -275, 70, 0, true); for (let a = 0; a < 6.28; a += 0.3) stamp(STAD.x + Math.cos(a) * 60, STAD.z + Math.sin(a) * 45, 50, 0, true);
for (let x = -620; x <= 230; x += 28) for (let z = -880; z <= 1000; z += 28) {
  const jx = x + (rnd() - .5) * 8, jz = z + (rnd() - .5) * 8;
  if (x < -340 && z > 300) continue; if (z > 905) continue;
  const r = river(jx, jz); if (r.d < r.W + 30) { if (r.d > r.W + 8 && rnd() < 0.5 && !occAt(jx, jz)) parkTrees.push([jx, jz]); continue; }
  if (SPECIAL.some(s => Math.hypot(jx - s[0], jz - s[1]) < s[2])) { if (rnd() < 0.5) parkTrees.push([jx, jz]); continue; }
  const d = district(jx, jz), bk = `${Math.floor((jx + 640) / 120)},${Math.floor((jz + 900) / 120)}`;
  if (!blockUse[bk]) blockUse[bk] = pick(MIXW[d]);
  let u = rnd() < 0.7 ? blockUse[bk] : pick(MIXW[d]);
  if (u === 'res' && AVX.some(a => Math.abs(jx - a) < 40) && d !== 'cbd') u = 'mix';
  const fp = u === 'park' ? 28 : u === 'ret' || u === 'civ' || u === 'ind' ? 26 + rnd() * 4 : u === 'off' && d === 'cbd' ? 22 + rnd() * 6 : 15 + rnd() * 9;
  const h2 = fp * 0.4; if ([[0, 0], [h2, h2], [-h2, h2], [h2, -h2], [-h2, -h2]].some(([a, b]) => occAt(jx + a, jz + b))) continue;
  const ry = -angAt(jx, jz);
  if (u === 'park') { parkPads.push(box(jx, jz, 30, 30, 0.6, height(jx, jz) + 0.2, ry)); for (let k = 0; k < 2; k++) parkTrees.push([jx + (rnd() - .5) * 22, jz + (rnd() - .5) * 22]); stamp(jx, jz, 13, 0, true); continue; }
  const hr = Array.isArray(HGT[u]) ? HGT[u] : (HGT[u][d] || [12, 30]); const hh = lerp(hr[0], hr[1], rnd() * rnd());
  parcels[u].push(box(jx, jz, fp, u === 'ind' ? fp * 0.8 : fp * (0.8 + rnd() * 0.3), hh, null, ry)); stamp(jx, jz, fp * 0.42, 0, true);
}
// stadium
{ const y = height(STAD.x, STAD.z); const st = new THREE.Mesh(new THREE.CylinderGeometry(78, 70, 24, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide })); st.position.set(STAD.x, y + 12, STAD.z); st.scale.z = 0.72; scene.add(st);
  const pf = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 0.6, 32), mat(0x58a84a)); pf.position.set(STAD.x, y + 0.5, STAD.z); pf.scale.z = 0.72; scene.add(pf); }

// ---- suburbs redesigned: curved streets, neighbourhood centre, school + park ----
const SUBC = [[-1080, -480, 'ret'], [-1250, -20, 'civ'], [-930, 80, 'ret']];
for (let k = 0; k < 10; k++) { if (k === 6) continue; const z0 = -940 + k * 115; const pts = []; for (let x = -1360; x <= -800; x += 20) pts.push([x, z0 + 22 * Math.sin(x / 150 + k * 1.3)]);
  ribbon(pts, 10, 0x6a6e75, { lift: 0.5 });
  for (let i = 0; i < pts.length; i += 2) for (const s of [-1, 1]) { const [x, z] = pts[i], zz = z + 20 * s; if (rnd() < 0.15 || height(x, zz) > 30 || SUBC.some(c => Math.hypot(x - c[0], zz - c[1]) < 70)) continue; parcels.res.push(box(x + (rnd() - .5) * 6, zz, 14 + rnd() * 5, 11 + rnd() * 4, 6 + rnd() * 3)); } }
for (const x of [-1300, -1050, -850]) ribbon(sample([x, -950], [x, x === -1050 ? 345 : 150], 20), 12, 0x6a6e75, { lift: 0.5 }); // -1050 reaches the gorge road
ribbon(sample([-1360, -600], [-1405, -600], 10), 12, 0x6a6e75, { lift: 0.5 }); ribbon(sample([-850, -880], [-800, -880], 10), 12, 0x6a6e75, { lift: 0.5 }); // to ridge road / old town streets
for (const [x, z, u] of SUBC) { for (let k = 0; k < 4; k++) parcels[u].push(box(x + (k % 2) * 40 - 20, z + (k >> 1) * 40 - 20, 30, 26, u === 'civ' ? 12 : 8)); parkPads.push(box(x + 70, z, 50, 70, 0.6, height(x + 70, z) + 0.2)); }
for (const u in USE) instBoxes(parcels[u], USE[u]); instBoxes(parkPads, 0x58a84a);
{ const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(5, 0), mat(0x3f8f3c), parkTrees.length); parkTrees.forEach((p, i) => { bm.position.set(p[0], height(p[0], p[1]) + 6, p[1]); bm.rotation.set(0, 0, 0); bm.scale.set(1, 1.2, 1); bm.updateMatrix(); m.setMatrixAt(i, bm.matrix); }); scene.add(m); }

// ---- freeway network: rebuilt ring + western N-S freeway + cross-island freeway + south spine + beach spur ----
const gN = groups.neu, FWY = 0xa0307c;
function freeway(P, w = 28, step = 25) { const pts = path(P, step); let y = pts.map(p => { const r = river(p[0], p[1]); return Math.max(height(p[0], p[1]) + 11, r.d < r.W + 40 ? r.water + 14 : -99); });
  for (let it = 0; it < 8; it++) y = y.map((v, i) => i && i < y.length - 1 ? (y[i - 1] + 2 * v + y[i + 1]) / 4 : v);
  y = y.map((v, i) => Math.max(v, height(pts[i][0], pts[i][1]) + 7));
  ribbon(pts.map((p, i) => [p[0], p[1], y[i]]), w, FWY, { lift: 0, parent: gN });
  const pil = []; pts.forEach((p, i) => { if (i % 3) return; const g = height(p[0], p[1]); pil.push([p[0], p[1], 3, 3, y[i] - g, g]); }); const m = instBoxes(pil, 0x8a8a90); scene.remove(m); gN.add(m); }
const R = 60, rx0 = -600, rx1 = 110, rz0 = -600, rz1 = 240;
const arc = (cx, cz, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; });
const RING = [...arc(rx1 - R, rz0 + R, -Math.PI / 2, 0), ...arc(rx1 - R, rz1 - R, 0, Math.PI / 2), ...arc(rx0 + R, rz1 - R, Math.PI / 2, Math.PI), ...arc(rx0 + R, rz0 + R, Math.PI, Math.PI * 1.5)]; RING.push(RING[0]);
freeway(RING);
freeway([[-640,-1180],[-700,-900],[-725,-600],[-732,-300],[-738,0],[-742,300],[-748,500],[-735,700],[-690,900],[-560,1020],[-300,1065],[-50,1065],[200,1000]]); // F2 western
freeway([[-1420,-200],[-1250,-230],[-1050,-262],[-880,-292],[-735,-300],[-600,-300]]); // F3 cross-island
freeway([[-245,240],[-250,420],[-255,600],[-262,820],[-285,1060]]); // F4 south spine
freeway([[110,-200],[170,-200],[225,-190]], 22); // E spur to Ocean Drive / beach
const IC = [[-600,-300,'I1'],[-735,-300,'I2'],[-700,-900,'I3'],[-742,300,'I4'],[-735,700,'I5'],[-285,1060,'I6'],[-245,240,'I7'],[110,-200,'I8'],[-1420,-200,'I9'],[-245,-600,'I10'],[-625,965,'I11']];
{ const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(16, 16, 3, 16), mat(0xffc400), IC.length); IC.forEach((p, i) => { bm.position.set(p[0], height(p[0], p[1]) + 16, p[1]); bm.rotation.set(0, 0, 0); bm.scale.set(1, 1, 1); bm.updateMatrix(); m.setMatrixAt(i, bm.matrix); }); gN.add(m); }

// ---- Mount Cresta: summit road (spiral, about 7 % grade), ridge road loop, gorge road, downhill trail ----
const MR = 0x8a5a2b, spiral = [];
for (let t = 0; t <= 1; t += 0.004) { const a = -0.05 + t * Math.PI * 2 * 2.2, r = lerp(400, 70, t); spiral.push([MOUNT.x + Math.cos(a) * r, MOUNT.z + Math.sin(a) * r]); }
ribbon([[-735, 700], ...sample([-735, 700], spiral[0], 20).slice(1), ...spiral], 12, MR, { lift: 1, parent: gN });
ribbon(path([[-1420,-200],[-1440,100],[-1450,400],[-1480,640],[-1500,720]], 20), 12, MR, { lift: 1, parent: gN });
ribbon(path([[-1420,-200],[-1380,-700],[-1150,-1150],[-900,-1260],[-640,-1180]], 20), 12, MR, { lift: 1, parent: gN });
ribbon(path([[-742,300],[-800,345],[-860,330],[-960,320],[-1040,350]], 15), 9, MR, { lift: 1, parent: gN });
ribbon(path([[MOUNT.x, MOUNT.z + 60],[-1040,900],[-980,1020],[-900,1120],[-820,1160]], 15), 5, 0xc08a4a, { lift: 1.2, parent: gN });
// summit: observatory, radio mast, lookout parking; cable car from Hill Park
{ const sy = height(MOUNT.x, MOUNT.z); const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff)); dome.position.set(MOUNT.x, sy + 8, MOUNT.z); scene.add(dome);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 9, 20), mat(0xe6e2da)); base.position.set(MOUNT.x, sy + 3.5, MOUNT.z); scene.add(base);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(2.5, 70, 2.5), mat(0xd0d0d0)); mast.position.set(MOUNT.x + 45, height(MOUNT.x + 45, MOUNT.z - 30) + 35, MOUNT.z - 30); scene.add(mast);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); tip.position.set(MOUNT.x + 45, mast.position.y + 36, MOUNT.z - 30); scene.add(tip);
  instBoxes([box(MOUNT.x + 40, MOUNT.z + 40, 50, 30, 0.8, height(MOUNT.x + 40, MOUNT.z + 40) + 0.2), box(MOUNT.x + 70, MOUNT.z + 10, 14, 10, 6)], 0x9a9a9a);
  const A = new THREE.Vector3(HILLPARK.x, height(HILLPARK.x, HILLPARK.z) + 14, HILLPARK.z), B = new THREE.Vector3(MOUNT.x + 30, sy + 14, MOUNT.z - 10);
  const lg = new THREE.BufferGeometry().setFromPoints([A, B]); scene.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x222222 })));
  const tw = [], cab = []; for (let k = 0; k <= 4; k++) { const p = A.clone().lerp(B, k / 4); tw.push([p.x, p.z, 3, 3, p.y - height(p.x, p.z), height(p.x, p.z)]); if (k < 4) { const q = A.clone().lerp(B, (k + 0.5) / 4); cab.push([q.x, q.z, 5, 4, 4, q.y - 5]); } }
  instBoxes(tw, 0x555555); instBoxes(cab, 0xd83b3b); }
// campground tents
{ const m = new THREE.InstancedMesh(new THREE.ConeGeometry(4, 5, 4), mat(0xf08a24), 14); for (let i = 0; i < 14; i++) { const x = -1320 + (rnd() - .5) * 90, z = 960 + (rnd() - .5) * 70; bm.position.set(x, height(x, z) + 2.5, z); bm.updateMatrix(); m.setMatrixAt(i, bm.matrix); } scene.add(m); }

// ---- coast: resort beach, pier + Ferris wheel, Heights towers, Vista villas, islands, forest ----
const pier = new THREE.Mesh(new THREE.BoxGeometry(420, 1.2, 14), mat(0x8b5a2b)); pier.position.set(440, 3, 120); scene.add(pier);
const wheel = new THREE.Mesh(new THREE.TorusGeometry(34, 1.6, 6, 28), mat(0xe74c3c)); wheel.position.set(610, 40, 120); wheel.rotation.y = Math.PI / 2; scene.add(wheel);
const stand = new THREE.Mesh(new THREE.BoxGeometry(2, 40, 24), mat(0x777777)); stand.position.set(610, 20, 120); scene.add(stand);
{ const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.5, 2.5, 1.4, 6), mat(0xffffff), 60); for (let i = 0; i < 60; i++) { bm.position.set(290 + rnd() * 80, 3.5, -300 + rnd() * 640); bm.updateMatrix(); m.setMatrixAt(i, bm.matrix); } scene.add(m); }
for (let i = 0; i < 9; i++) { const h = 40 + rnd() * 60, x = 40 + i * 45, z = 960 + Math.sin(i) * 40; const t = new THREE.Mesh(new THREE.CylinderGeometry(14, 18, h, 12), mat(0xf5e3c8)); t.position.set(x, h / 2 + height(x, z), z); scene.add(t); }
// Vista Hills (B2): terraced contour lanes round the mountain, switchback links, entrance from F2 (I11), link up to the summit road
{ const LANE = 0x6a6e75, v = [], pools = [], arcPts = (r, a0, a1) => { const o = []; for (let a = a0; a <= a1 + 1e-6; a += 0.02) o.push([MOUNT.x + Math.cos(a) * r, MOUNT.z + Math.sin(a) * r]); return o; };
  const RS = [600, 520, 450], A0 = 0.75, A1 = 1.35, P = (r, a) => [MOUNT.x + Math.cos(a) * r, MOUNT.z + Math.sin(a) * r];
  RS.forEach((r, k) => { const pts = arcPts(r, A0, A1); ribbon(pts, 10, LANE, { lift: 0.6, parent: gN });
    pts.forEach((p, i) => { if (i % 2 || i < 2) return; const a = A0 + i * 0.02; for (const s of [-1, 1]) { if (rnd() < 0.2) continue; const rr = r + s * 24, x = MOUNT.x + Math.cos(a) * rr, z = MOUNT.z + Math.sin(a) * rr; if (height(x, z) > 95 || height(x, z) < 3) continue;
      v.push(box(x, z, 20, 16, 8 + rnd() * 3, null, -a)); if (rnd() < 0.5) { const r2 = rr + s * 14; pools.push(box(MOUNT.x + Math.cos(a) * r2, MOUNT.z + Math.sin(a) * r2, 10, 5, 0.4, height(MOUNT.x + Math.cos(a) * r2, MOUNT.z + Math.sin(a) * r2) + 0.3, -a)); } } }); });
  const link = (a, b, c) => ribbon(path([a, b, c], 10), 10, LANE, { lift: 0.6, parent: gN });
  const m0 = (A0 + 0.0), m1 = A1; link(P(600, m0), P(575, m0 - 0.07), P(520, m0)); link(P(520, m1), P(490, m1 + 0.06), P(450, m1));
  link([-625, 965], [-650, 1050], P(600, A0)); // Vista Drive entrance from I11
  link(P(450, A0), P(420, A0 - 0.05), P(400, A0 + 0.05)); // up to the summit road
  ribbon(path([P(600, A1), [-1250, 1060], [-1320, 960], [-1430, 830], [-1500, 720]], 12), 10, LANE, { lift: 0.6, parent: gN }); // west end -> campground -> ridge road
  instBoxes(v, 0xf0e6d2); instBoxes(pools, 0x39c0e8);
  const look = P(450, A0 + 0.1); instBoxes([box(look[0], look[1], 30, 20, 0.6, height(look[0], look[1]) + 0.3)], 0x58a84a); label('山景別墅觀景台', look[0], height(look[0], look[1]) + 40, look[1], 0.6); }
{ const tr = new THREE.InstancedMesh(new THREE.ConeGeometry(6, 18, 6), mat(0x2f6b33), 2600); let ti = 0, guard = 0;
  while (ti < 2600 && guard++ < 60000) { const x = -1580 + rnd() * 1150, z = -1400 + rnd() * 2800, h = height(x, z); const r = river(x, z);
    if (h > 4 && h < 175 && inPoly(x, z, LAND) && cityMask(x, z) < 0.2 && r.d > r.W + 6 && !((() => { const dd = Math.hypot(x - MOUNT.x, z - MOUNT.z), aa = Math.atan2(z - MOUNT.z, x - MOUNT.x); return dd > 425 && dd < 630 && aa > 0.7 && aa < 1.4 && rnd() > 0.15; })()) && !(x > -1380 && x < -780 && z > -980 && z < 160)) { bm.position.set(x, h + 8, z); bm.scale.set(1, 0.8 + rnd() * .8, 1); bm.updateMatrix(); tr.setMatrixAt(ti++, bm.matrix); } }
  tr.count = ti; scene.add(tr); }
for (const [x, z, r] of [[900, -700, 90], [1100, 300, 140], [800, 1000, 70]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, 34, 20), mat(0x7ba05a)); m.position.set(x, 15, z); scene.add(m); }

// ======================================================================================
// NEW LAND (S2e-2 relief): merged layout v0.3 — airport, South Bay waterfront city, Bayside resort,
// lighthouse + coastal highway, Mount Sol estates, farmland, northern wilds.   (art blockout only)
// ======================================================================================
const NEWLAND = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-958,-1800],[-550,-2000],[300,-2100],[1000,-2000],[1600,-1750],[1950,-1300],[2100,-700],[2050,-100],[2150,500],[2000,1200],[2150,1800],[1850,2250],[1300,2450],[600,2400],[-100,2250],[-645,1900],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const SOL = { x: 1236, z: -420 }, SBAYC = { x: 900, z: 2500, rx: 600, rz: 400 }, EBAY = { x: 2090, z: 300 }, CAPE = { x: 1740, z: -1560 };
const AIR = { x: 1050, z0: 500, z1: 1600 };
const oldIn = (x, z) => inPoly(x, z, LAND);
const NEWC = 0xd9a441, gA = groups.neu;
const roadN = (P, w = 12, col = 0x6a6e75, step = 25) => ribbon(path(P, step), w, col, { lift: 0.5, parent: gA });
const smooth = (pts, n = 2) => { let p = pts; for (let k = 0; k < n; k++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q); return p; };
const P_ = (cx, cz, rx, rz, a) => [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
const arcE = (cx, cz, rx, rz, a0, a1, st = 0.04) => { const o = []; for (let a = a0; a <= a1 + 1e-9; a += st) o.push(P_(cx, cz, rx, rz, a)); return o; };
const hard = [], runways = [], water_ = [];
const TOWNS = [ // name, x, z, radius, rotation
  ['北門鎮 Northgate', 560, -1900, 130, 0.1], ['原野村 Knoll', -560, -1650, 100, 0.4], ['岬角漁村 Capeside', 1650, -1280, 100, 1.0], ['嶺東鎮 Ridgeview', 1150, -1500, 110, -0.2],
  ['太陽村 Sol Village', 880, -620, 100, 0.5], ['中谷鎮 Midvale', 700, 300, 140, 0.0], ['河畔村 Riverside', 1560, -110, 95, 0.3], ['東野鎮 Eastfield', 1700, 900, 140, 0.2],
  ['坡下鎮 Downside', 1500, 1350, 110, 0.6], ['南門鎮 Southgate', 1650, 2000, 100, -0.3], ['西嶺村 West Rise', -350, 1700, 90, 0.2], ['機場城 Airport Town', 700, 1650, 120, 0.0],
  ['平野鎮 Plainview', 750, -1150, 110, 0.2], ['農門村 Farmgate', 1500, 520, 95, 0.1], ['丘腳村 Foothill', 1250, -950, 90, 0.4]];
const FILL = [['高爾夫鄉村俱樂部 Hillcrest', 460, 980, 330], ['東城新區・大學 East Gate', 500, -260, 340], ['東郊工業區 Eastside Works', 1860, -760, 230], ['海岸樂園 Vice Land', 2020, 1580, 260], ['風車嶺 Windridge', 140, -1420, 360],
  ['賽車場 Vice Speedway', -180, 2010, 330], ['太陽能田 Solar Fields', 1180, 220, 280], ['機場物流區 Cargo Park', 220, 1700, 230], ['北田新市鎮 Northfield', 500, -860, 300], ['果園 Orchards', 1060, -1180, 200]];
for(const town of [...TOWNS,...FILL]){
  const site=JUNCTIONS.find(j=>town[0].endsWith(j.id));
  if(site?.moved)[town[1],town[2]]=[site.x,site.z];
}
const inFill = (x, z) => FILL.some(f => Math.hypot(x - f[1], z - f[2]) < f[3]);
const nearTown = (x, z, pad = 0) => TOWNS.some(t => Math.hypot(x - t[1], z - t[2]) < t[3] + pad);

// ---- coastal highway: the whole new coast, 130 m inland (miter offset), gaps where the old island or the South Bay is ----
{ const A = NEWLAND.reduce((s, p, i) => { const q = NEWLAND[(i + 1) % NEWLAND.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  const n = NEWLAND.length, off = NEWLAND.map((p, i) => { const a = NEWLAND[(i + n - 1) % n], b = NEWLAND[(i + 1) % n];
    const n1 = (() => { const dx = p[0] - a[0], dz = p[1] - a[1], L = Math.hypot(dx, dz); return [-dz / L * A, dx / L * A]; })(), n2 = (() => { const dx = b[0] - p[0], dz = b[1] - p[1], L = Math.hypot(dx, dz); return [-dz / L * A, dx / L * A]; })();
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const L = Math.hypot(mx, mz) || 1; mx /= L; mz /= L; const c = Math.max(0.55, mx * n1[0] + mz * n1[1]);
    return [p[0] - mx * 150 / c, p[1] - mz * 150 / c]; });
  // pick the offset direction that lands on land
  const test = off.filter(p => height(p[0], p[1]) > 1.5).length, alt = NEWLAND.map((p, i) => { const q = off[i]; return [2 * p[0] - q[0], 2 * p[1] - q[1]]; });
  const ring = test >= alt.filter(p => height(p[0], p[1]) > 1.5).length ? off : alt;
  const dense = []; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; for (const q of sample(a, b, 40).slice(0, -1)) dense.push(q); }
  const sm = smooth(dense, 4); let run = [];
  const flush = () => { if (run.length > 3) { ribbon(run, 16, 0xe0c060, { lift: 0.6, parent: gA }); } run = []; };
  for (const p of sm) { if (oldIn(p[0], p[1]) || height(p[0], p[1]) < 1.8 || Math.hypot(p[0] - 900, p[1] - 3000) < 760 && p[1] > 2700) flush(); else run.push(p); }
  flush(); }

// ---- East Expressway (extends F-network east from the Ocean Drive spur) + branches ----
freeway([[330,1000],[600,1040],[760,1050],[800,1050]], 24);               // South-East Link -> airport terminal
roadN([[900,-40],[950,250],[990,440]], 12);                               // airport north entrance
for (const [x, z, id] of [[900,-40,'I12'],[800,1050,'I13'],[880,1830,'I14'],[1950,300,'I15']]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 3, 16), mat(0xffc400)); m.position.set(x, height(x, z) + 14, z); gA.add(m); label(id, x, height(x, z) + 40, z, 0.55); }

// ---- AIRPORT (flat 7 m platform): runway 1100 m, parallel taxiway, terminal, tower, hangars, apron, parking ----
{ const y = 7.06, zm = (AIR.z0 + AIR.z1) / 2, rw = box(AIR.x, zm, 50, AIR.z1 - AIR.z0, 0.3, y); runways.push(rw);
  runways.push(box(AIR.x - 95, zm, 22, AIR.z1 - AIR.z0 - 60, 0.3, y));
  for (let z = AIR.z0 + 60; z < AIR.z1 - 40; z += 50) hard.push(box(AIR.x, z, 2, 22, 0.2, y + 0.3));
  for (const z of [AIR.z0 + 60, zm, AIR.z1 - 60]) runways.push(box(AIR.x - 47, z, 50, 22, 0.3, y));
  instBoxes(runways, 0x3a3d42); instBoxes(hard, 0xffffff);
  instBoxes([box(AIR.x - 190, zm, 60, 220, 16, 7), box(AIR.x - 190, zm, 36, 290, 11, 7), box(AIR.x - 150, zm - 120, 18, 18, 38, 7)], 0xe6e8ec);
  instBoxes([box(AIR.x - 130, zm, 40, 330, 0.3, 7, 0)], 0x55585e);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 52, 12), mat(0xf4f1ea)); tw.position.set(AIR.x - 150, 7 + 26, zm - 120); gA.add(tw);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(13, 8, 9, 12), new THREE.MeshLambertMaterial({ color: 0x7bd0e8 })); cab.position.set(AIR.x - 150, 7 + 56, zm - 120); gA.add(cab);
  const hg = []; for (let k = 0; k < 4; k++) hg.push(box(AIR.x - 190, AIR.z0 + 40 + k * 60, 56, 46, 14, 7)); for (let k = 0; k < 3; k++) hg.push(box(AIR.x - 190, zm + 170 + k * 70, 56, 52, 18, 7)); instBoxes(hg, 0x9a9fa8);
  instBoxes([box(AIR.x - 255, zm, 70, 280, 0.4, 7)], 0x4a4d52);
  const jets = []; for (let k = 0; k < 5; k++) jets.push(box(AIR.x - 135, zm - 100 + k * 50, 32, 7, 6, 7.3, 1.5708)); instBoxes(jets, 0xf4f4f4);
  instBoxes([box(AIR.x - 255, AIR.z1 - 30, 100, 60, 14, 7)], 0x8f8f86);
  for (const z of [AIR.z0 - 20, AIR.z1 + 20]) { const l = new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, 3), new THREE.MeshBasicMaterial({ color: 0x66ff88 })); l.position.set(AIR.x, 8, z); gA.add(l); } }

// ---- SOUTH BAY: Dubai-style crescent waterfront city on the north shore of the bay ----
{ const C = SBAYC, tw = [], mid = [], low = [], res = [], park = [], hot = [];
  const arcs = [0.80, 0.86, 0.93, 1.02, 1.12, 1.24];   // radius factors (corniche, boulevard, avenues ...)
  const A0 = Math.PI * 1.07, A1 = Math.PI * 1.93;        // the north half of the ellipse (z smaller = north)
  const corniche = arcE(C.x, C.z, C.rx * 0.80, C.rz * 0.80, A0 - 0.05, A1 + 0.05, 0.03); ribbon(corniche, 10, 0xf2ead0, { lift: 0.7, parent: gA });
  arcs.slice(1).forEach((f, k) => ribbon(arcE(C.x, C.z, C.rx * f, C.rz * f, A0 - 0.05 + k * 0.01, A1 + 0.05 - k * 0.01, 0.03), k === 0 ? 30 : 18, 0x6a6e75, { lift: 0.5, parent: gA }));
  for (let a = A0; a <= A1 + 1e-6; a += 0.075) ribbon([P_(C.x, C.z, C.rx * 0.86, C.rz * 0.86, a), P_(C.x, C.z, C.rx * 1.24, C.rz * 1.24, a)], 10, 0x6a6e75, { lift: 0.5, parent: gA });
  // skyline: tallest at the middle of the crescent, falling to low-rise at both ends
  for (let a = A0 + 0.04; a < A1; a += 0.037) { const t = Math.abs((a - (A0 + A1) / 2) / ((A1 - A0) / 2)); // 0 centre .. 1 end
    const ring = (f, h0, h1, fp, list, jit = 8) => { const [x, z] = P_(C.x, C.z, C.rx * f, C.rz * f, a + (rnd() - .5) * 0.01); if (height(x, z) < 1.5 || height(x, z) > 9) return;
      const hh = lerp(h0, h1, rnd()) * (1 - 0.8 * t * t); list.push(box(x, z, fp * (0.8 + rnd() * 0.4), fp * (0.8 + rnd() * 0.4), Math.max(12, hh), null, -a + Math.PI / 2)); };
    ring(0.895, 120, 300, 26, tw);        // front-row towers on the boulevard
    ring(0.975, 70, 170, 28, tw);         // second row
    ring(1.07, 28, 90, 30, mid);          // office/residential blocks
    ring(1.18, 12, 34, 30, low); }
  instBoxes(tw, 0x6f9fc8); instBoxes(mid, 0xe9cfa6); instBoxes(low, 0xd49a5c);
  // beachfront hotels + palm-lined promenade bumps
  for (let a = A0 + 0.1; a < A1 - 0.1; a += 0.11) { const [x, z] = P_(C.x, C.z, C.rx * 0.82, C.rz * 0.82, a); if (height(x, z) > 1.2) hot.push(box(x, z, 16, 16, 26, null, -a + Math.PI / 2)); } instBoxes(hot, 0xf2b6c8);
  // marina canals (blue strips) + piers
  for (const dx of [-380, -120, 140, 400]) { const x = C.x + dx, z = C.z - C.rz * 0.80 * Math.sqrt(Math.max(0, 1 - (dx / (C.rx * 0.8)) ** 2)); const pier = box(x, z + 70, 12, 150, 1.2, 2.2); instBoxes([pier], 0xb8895a); }
  // second artificial island: "Crescent Pearl" resort chain to the east and west
  for (const dx of [-300, 300]) { const ix = C.x + dx, iz = C.z - 90; const d = new THREE.Mesh(new THREE.CylinderGeometry(48, 52, 3.4, 24), mat(0xf0dca0)); d.position.set(ix, 1.5, iz); gA.add(d);
    instBoxes([box(ix - 12, iz, 20, 20, 30, 3.2), box(ix + 14, iz + 4, 18, 18, 22, 3.2)], 0xf5e3c8); ribbon(sample([ix, iz - 48], [ix, C.z - C.rz * 0.80 * Math.sqrt(Math.max(0, 1 - ((dx) / (C.rx * 0.8)) ** 2)) + 8], 12).map(p => [p[0], p[1], 3.3]), 12, 0xf2ead0, { lift: 0, parent: gA }); }
  // park and stadium gardens behind the avenues
  for (const dx of [-500, 500]) park.push(box(C.x + dx, 1900, 120, 70, 0.6, null)); instBoxes(park, 0x58a84a); }

// ---- BAYSIDE: resort town on the south and west shores of the east bay ----
{ const hot = [], res = [], ret = [], pools = []; roadN(smooth(arcE(EBAY.x, EBAY.z, 380, 260, 0.55, 3.0, 0.08).filter(p => height(p[0], p[1]) > 1.8), 2), 14);
  for (let a = 0.6; a < 3.0; a += 0.045) for (const f of [0.78, 0.95, 1.12]) { const [x, z] = P_(EBAY.x, EBAY.z, 380 * f, 260 * f, a + (rnd() - .5) * 0.02); const h = height(x, z);
    if (h < 2.4 || h > 14 || !inPoly(x, z, NEWLAND) || rnd() < 0.2) continue; const b = box(x, z, 18 + rnd() * 8, 18 + rnd() * 8, f < 0.85 ? 18 + rnd() * 34 : 6 + rnd() * 10, null, -a); (f < 0.85 ? hot : f < 1 ? ret : res).push(b); if (f > 1 && rnd() < 0.5) pools.push(box(x + 12, z + 8, 7, 4, 0.4, height(x, z) + 0.2)); }
  instBoxes(hot, 0xf2b6c8); instBoxes(ret, 0xe07a5f); instBoxes(res, 0xe9cfa6); instBoxes(pools, 0x39c0e8);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 200), mat(0x8b5a2b)); pier.position.set(EBAY.x - 100, 3, EBAY.z + 230); gA.add(pier); }

// ---- LIGHTHOUSE on the north-east cape + coast road spur ----
{ const y = height(CAPE.x, CAPE.z); const t = new THREE.Mesh(new THREE.CylinderGeometry(5, 8, 42, 14), mat(0xffffff)); t.position.set(CAPE.x, y + 21, CAPE.z); gA.add(t);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.9, 8, 14), mat(0xd83b3b)); band.position.set(CAPE.x, y + 20, CAPE.z); gA.add(band);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 })); lamp.position.set(CAPE.x, y + 46, CAPE.z); gA.add(lamp);
  instBoxes([box(CAPE.x + 28, CAPE.z + 14, 22, 14, 7)], 0xf4f1ea); roadN([[CAPE.x - 250, CAPE.z + 90], [CAPE.x - 100, CAPE.z + 40], [CAPE.x + 28, CAPE.z + 30]], 10); }

// ---- MOUNT SOL: hillside villa lanes (south face) + summit road ----
{ const v = [], pools = [], A0s = 0.35, A1s = 2.2; [250, 205, 160].forEach((r, k) => { const pts = arcE(SOL.x, SOL.z, r * 0.9, r * 0.9, A0s, A1s, 0.04); roadN(pts, 8, 0x6a6e75);
    pts.forEach((p, i) => { if (i % 2) return; for (const s of [-1, 1]) { if (rnd() < 0.25) continue; const a = A0s + i * 0.04, rr = r * 0.9 + s * 18; const x = SOL.x + Math.cos(a) * rr, z = SOL.z + Math.sin(a) * rr; v.push(box(x, z, 16, 13, 7 + rnd() * 3, null, -a)); if (rnd() < 0.5) pools.push(box(x + s * 10, z, 8, 4, 0.4, height(x, z) + 0.2)); } }); });
  instBoxes(v, 0xf0e6d2); instBoxes(pools, 0x39c0e8); roadN([[900,-40],[1000,-120],[1060,-260],[SOL.x - 200, SOL.z + 110]], 10);
  const sy = height(SOL.x, SOL.z); const chap = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 14), mat(0xf4f1ea)); chap.position.set(SOL.x, sy + 4, SOL.z); gA.add(chap); }

// ---- COUNTRYSIDE: farmland, farms, silos on the east plain; vineyards on South-east Down ----
{ const fields = [[], [], []], farms = [], silos = [];
  for (let k = 0; k < 380; k++) { const x = 1250 + rnd() * 800, z = 450 + rnd() * 1100, h = height(x, z); if (h < 3 || h > 22 || nearTown(x, z, 70) || Math.abs(x - AIR.x) < 280 && z > 400 && z < 1700 || Math.hypot(x - 1640, z - 1654) < 120 || Math.hypot(x - EBAY.x, z - EBAY.z) < 380) continue;
    const w = 70 + rnd() * 90, d = 60 + rnd() * 80, hs = [height(x - w / 2, z - d / 2), height(x + w / 2, z + d / 2), height(x - w / 2, z + d / 2), height(x + w / 2, z - d / 2)]; if (Math.max(...hs) - Math.min(...hs) > 3.2 || hs.some(q => q < 2.5)) continue;
    fields[(rnd() * 3) | 0].push(box(x, z, w, d, 1.2, Math.min(...hs) - 0.35, 0.18)); if (rnd() < 0.08) { farms.push(box(x + w / 2 + 14, z, 22, 14, 8, null, 0.18)); silos.push([x + w / 2 + 30, z + 8, 8, 8, 18, height(x + w / 2 + 30, z + 8) - 1]); } }
  instBoxes(fields[0], 0xc9c36a); instBoxes(fields[1], 0x7fae4a); instBoxes(fields[2], 0xb08a52); instBoxes(farms, 0xb04a3a); instBoxes(silos, 0xd7d7d2);
  roadN([[1250,1000],[1550,1100],[1850,1150],[2000,1100]], 9, 0x8a6a45); roadN([[1650,190],[1700,700],[1720,1150],[1700,1500]], 9, 0x8a6a45);
  label('農田與農場', 1650, 60, 850, 0.9);
  const vy = []; for (let k = 0; k < 40; k++) { const a = rnd() * 6.28, r = 40 + rnd() * 150, x = 1640 + Math.cos(a) * r, z = 1654 + Math.sin(a) * r; vy.push(box(x, z, 90, 5, 1.4, null, a)); } instBoxes(vy, 0x4c7a3a); }

// ---- NORTHERN WILDS: forest, trails, lookout (no roads except a loop track) ----
{ const tr = new THREE.InstancedMesh(new THREE.ConeGeometry(6, 18, 6), mat(0x2f6b33), 3200); let ti = 0, guard = 0;
  while (ti < 3200 && guard++ < 90000) { const x = -900 + rnd() * 2800, z = -2050 + rnd() * 600, h = height(x, z); if (h < 5 || !inPoly(x, z, NEWLAND) || oldIn(x, z) || inFill(x, z)) continue; if (Math.hypot(x - CAPE.x, z - CAPE.z) < 160) continue;
    bm.position.set(x, h + 8, z); bm.rotation.set(0, 0, 0); bm.scale.set(1 + rnd() * .6, 1 + rnd() * .7, 1 + rnd() * .6); bm.updateMatrix(); tr.setMatrixAt(ti++, bm.matrix); }
  tr.count = ti; scene.add(tr); roadN(smooth([[-300,-1450],[-300,-1600],[-100,-1750],[300,-1800],[700,-1850],[1100,-1800],[1450,-1700],[1650,-1590],[1740,-1560]], 2), 8, 0x8a6a45);
  instBoxes([box(-300, -1650, 24, 18, 6), box(1450, -1500, 18, 14, 5)], 0x9a9a9a); }
// general woodland on the new hills
{ const tr = new THREE.InstancedMesh(new THREE.ConeGeometry(6, 16, 6), mat(0x3a7a38), 2600); let ti = 0, guard = 0;
  while (ti < 2600 && guard++ < 90000) { const x = 400 + rnd() * 1800, z = -1300 + rnd() * 3600, h = height(x, z); if (h < 14 || !inPoly(x, z, NEWLAND) || oldIn(x, z) || inFill(x, z)) continue;
    bm.position.set(x, h + 7, z); bm.rotation.set(0, 0, 0); bm.scale.set(1, 0.9 + rnd() * .6, 1); bm.updateMatrix(); tr.setMatrixAt(ti++, bm.matrix); } tr.count = ti; scene.add(tr); }

// ---- second river (blue ribbon) ----
{ const R2 = [[1388,-380],[1517,-300],[1646,-160],[1768,-20],[1882,120],[1981,230]], c = new THREE.CatmullRomCurve3(R2.map(p => new THREE.Vector3(p[0], 0, p[1]))), pts = c.getPoints(70).map(p => [p.x, p.z]);
  ribbon(pts.map(p => [p[0], p[1], Math.max(0.6, height(p[0], p[1]) + 0.9)]), 14, 0x3f9fd8, { lift: 0, parent: gA }); }


// ---- HIGHWAY LOOP: every region joined by freeway (island ring road F5 + north link F6 + south loop F7) ----
freeway([[225,-190],[600,-150],[900,-40],[1250,70],[1650,190],[1950,300]], 26, 25);  // East Expressway
freeway([[-245,-600],[-200,-1100],[-100,-1450],[200,-1650],[700,-1700],[1200,-1650],[1550,-1600],[1740,-1560]], 26);          // F6 North Link
freeway([[1740,-1560],[1900,-1200],[1990,-700],[1960,-200],[1950,300]], 26);                                                  // F5 East Coast Highway (river 2 crossed by a viaduct)
freeway([[1950,300],[2020,800],[1900,1250],[2000,1750],[1750,2100],[1480,2200]], 26);                                          // F7 South-East Loop
freeway([[340,1990],[100,1950],[-250,1800],[-330,1450],[-285,1060]], 26);                                                     // F8 South-West Link to F4
freeway([[800,1050],[830,1400],[860,1650],[880,1830]], 24);                                                                 // Airport Road upgraded
freeway([[900,-40],[1000,-250],[1100,-330]], 20);                                                                              // Sol Village spur
for (const [x, z, id] of [[-245,-600,'I10'],[1740,-1560,'I16'],[1480,2200,'I17'],[340,1990,'I18'],[-285,1060,'I6']]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 3, 16), mat(0xffc400)); m.position.set(x, height(x, z) + 14, z); gA.add(m); }
// ---- SMALL TOWNS ----
const townBlds = { res: [], mix: [], ret: [] }, townPark = [], steeples = [];
function town(name, cx, cz, R, rot) { const c = Math.cos(rot), s = Math.sin(rot), T = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
  const line = (u0, v0, u1, v1, w) => roadN([T(u0, v0), T(u1, v1)], w, 0x7a7d84, 18);
  line(-R, 0, R, 0, 12); line(-R * 0.9, R * 0.38, R * 0.9, R * 0.38, 9); line(-R * 0.9, -R * 0.38, R * 0.9, -R * 0.38, 9);
  for (const u of [-R * 0.55, 0, R * 0.55]) line(u, -R * 0.7, u, R * 0.7, 9);
  for (let u = -R; u <= R; u += 26) for (let v = -R * 0.72; v <= R * 0.72; v += 26) { if (Math.abs(v) < 12 || Math.abs(Math.abs(v) - R * 0.38) < 10 || [-R * 0.55, 0, R * 0.55].some(q => Math.abs(u - q) < 10)) continue;
    if ((u / R) ** 2 + (v / (R * 0.72)) ** 2 > 1 + (rnd() - .5) * 0.25 || rnd() < 0.12) continue; const [x, z] = T(u + (rnd() - .5) * 4, v + (rnd() - .5) * 4), h = height(x, z); if (h < 2.5 || h > 26) continue;
    const core = Math.hypot(u, v) < R * 0.4, k = core ? (rnd() < 0.5 ? 'ret' : 'mix') : (rnd() < 0.8 ? 'res' : 'mix'); const fp = 13 + rnd() * 5;
    townBlds[k].push(box(x, z, fp, fp * (0.8 + rnd() * 0.3), core ? 9 + rnd() * 9 : 5 + rnd() * 5, null, -rot)); }
  const [px, pz] = T(R * 0.27, 20); townPark.push(box(px, pz, 40, 30, 0.6, height(px, pz) + 0.2, -rot)); const [kx, kz] = T(R * 0.27, 45); townBlds.civ = townBlds.civ || []; townBlds.civ.push(box(kx, kz, 14, 22, 12, null, -rot));
  const st = new THREE.Mesh(new THREE.ConeGeometry(4, 16, 4), mat(0x8a4a3a)); st.position.set(kx, height(kx, kz) + 12 + 8, kz); gA.add(st);
  label(name, cx, height(cx, cz) + 50, cz, 0.7); }
TOWNS.forEach(t => town(...t));
instBoxes(townBlds.res, 0xe9cfa6); instBoxes(townBlds.mix, 0xd49a5c); instBoxes(townBlds.ret, 0xe07a5f); instBoxes(townBlds.civ, 0xf7f7f0); instBoxes(townPark, 0x58a84a);
// ---- FILL DISTRICTS (plan for S2e-4): nine themed districts in the biggest empty gaps, each joined by a lane to the road network ----

const tanks = [], wheels = [], turbines = [];
{ const g = {}; const add = (k, b) => (g[k] = g[k] || []).push(b);
  const ok = (x, z, lo = 2.5, hi = 40) => { const h = height(x, z); return h > lo && h < hi && inPoly(x, z, NEWLAND) && !oldIn(x, z); };
  const ring = (cx, cz, rx, rz, w = 9, a0 = 0, a1 = 6.2832) => roadN(smooth(arcE(cx, cz, rx, rz, a0, a1, 0.1).filter(p => ok(p[0], p[1], 1.8)), 1), w);
  const tag = (n, x, z) => label(n, x, height(x, z) + 55, z, 0.7);
  // 1 Hillcrest golf: fairways (long light-green strips), greens, club house, villa ring
  { const [cx, cz] = [460, 980]; ring(cx, cz, 300, 250, 8);
    for (let k = 0; k < 12; k++) { const a = k * 0.5236 + 0.2, r = 150, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.85; if (ok(x, z, 3)) add('fair', box(x, z, 30, 170, 0.5, height(x, z) + 0.15, Math.PI / 2 - a)); }
    add('club', box(cx - 20, cz + 160, 46, 30, 12)); for (let a = 0; a < 6.28; a += 0.12) for (const f of [1.08, 1.2]) { const x = cx + Math.cos(a) * 300 * f, z = cz + Math.sin(a) * 250 * f; if (ok(x, z, 3) && rnd() > 0.2) add('vil', box(x, z, 18, 14, 7, null, a)); }
    tag('Hillcrest 高爾夫', cx, cz); }
  // 2 East Gate: grid blocks + university campus (courtyard buildings + central lawn) + stadium
  { const [cx, cz] = [500, -260]; for (let u = -300; u <= 300; u += 120) roadN([[cx + u, cz - 280], [cx + u, cz + 280]], 9); for (let v = -240; v <= 240; v += 120) roadN([[cx - 320, cz + v], [cx + 320, cz + v]], 9);
    for (let u = -300; u < 300; u += 120) for (let v = -240; v < 240; v += 120) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = cx + u + 22 + i * 30, z = cz + v + 22 + j * 30; if (!ok(x, z, 2.2)) continue; if (u >= 0 && v < 0) { if (i === 1 && j === 1) add('lawn', box(x, z, 80, 80, 0.5, height(x, z) + 0.2)); else if (i !== 1 || j !== 1) add('uni', box(x, z, 24, 24, 12 + rnd() * 10)); } else if (rnd() > 0.15) add(rnd() < 0.3 ? 'mix' : 'res', box(x, z, 22, 22, 9 + rnd() * 12)); }
    tag('東城新區・Vice University', cx, cz); }
  // 3 Eastport: container yard, warehouses, tank farm, cranes
  { const [cx, cz] = [1860, -760]; roadN([[cx - 380, cz], [cx + 60, cz]], 14); roadN([[cx - 240, cz - 300], [cx - 240, cz + 300]], 12);
    for (let u = -170; u < 70; u += 22) for (let v = -250; v < 250; v += 14) { const x = cx + u, z = cz + v; if (!ok(x, z, 2.4) || Math.abs(v) < 14) continue; add('cont' + ((Math.round(u / 22) + Math.round(v / 14) & 3)), box(x, z, 18, 11, 5, null)); }
    for (let v = -280; v < 280; v += 60) { const x = cx - 330, z = cz + v; if (ok(x, z, 2.4)) add('wh', box(x, z, 90, 44, 13)); }
    for (let k = 0; k < 6; k++) { const x = cx - 130 + (k % 3) * 55, z = cz + 330 + Math.floor(k / 3) * 55; if (ok(x, z, 2.4)) tanks.push([x, z]); }
    for (const z of [-120, 60, 200]) { const x = cx + 85; if (ok(x, cz + z, 2.2)) add('crane', box(x, cz + z, 8, 70, 38, null)); } tag('東郊工業區', cx, cz); }
  // 4 Vice Land theme park: ferris wheel, coaster loops, plaza, big car park
  { const [cx, cz] = [2020, 1580]; ring(cx - 40, cz, 230, 190, 10); add('park', box(cx + 160, cz + 150, 260, 120, 0.4, height(cx + 160, cz + 150) + 0.15));
    for (let k = 0; k < 26; k++) { const a = k * 0.55, r = 60 + (k % 5) * 28, x = cx - 40 + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8; if (ok(x, z, 2.4)) add(['ride', 'tent', 'plaza'][k % 3], box(x, z, 20, 20, 8 + (k % 4) * 6, null, a)); }
    wheels.push([cx - 40, cz - 20]); tag('海岸樂園 Vice Land', cx, cz); }
  // 5 Windridge: turbines along the north ridge
  { const [cx, cz] = [140, -1420]; for (let k = 0; k < 11; k++) { const x = cx - 420 + k * 85 + Math.sin(k) * 25, z = cz + Math.sin(k * 0.9) * 90; if (ok(x, z, 8, 90)) turbines.push([x, z]); }
    roadN(smooth(turbines.map(t => [t[0] + 14, t[1] + 20]), 1), 7, 0x8a6a45); tag('風車嶺 Windridge', cx, cz); }
  // 6 Vice Speedway: closed circuit + grandstand + paddock
  { const [cx, cz] = [-180, 2010]; const c = [[-200, -100], [110, -110], [220, -30], [170, 70], [40, 30], [-60, 100], [-220, 90], [-260, 0]]; const sm = smooth([...c, c[0], c[1]].map(p => [cx + p[0], cz + p[1]]), 3);
    ribbon(path(sm, 12).map(p => [p[0], p[1]]), 20, 0x2c2e33, { lift: 0.7, parent: gA }); add('stand', box(cx, cz - 140, 160, 22, 14)); add('pit', box(cx - 20, cz - 125, 150, 16, 6));
    add('park', box(cx + 40, cz + 170, 240, 70, 0.4, height(cx + 40, cz + 170) + 0.15)); tag('Vice Speedway', cx, cz); }
  // 7 Solar fields: tilted panel rows
  { const [cx, cz] = [1180, 220]; for (let u = -220; u <= 220; u += 22) for (let v = -160; v <= 160; v += 14) { const x = cx + u, z = cz + v; if (ok(x, z, 3.5) && ((u / 240) ** 2 + (v / 180) ** 2 < 1) && Math.hypot(x - 1380, z + 380) > 70) add('solar', box(x, z, 16, 8, 1.6, height(x, z) + 0.4)); } add('sub', box(cx + 250, cz, 24, 24, 8)); tag('太陽能田 Solar', cx, cz); }
  // 8 Cargo park: big sheds on a rail/road spine
  { const [cx, cz] = [220, 1700]; roadN([[cx - 250, cz], [cx + 250, cz]], 14); for (let u = -240; u < 240; u += 80) for (const s of [-1, 1]) { const x = cx + u, z = cz + s * 52; if (ok(x, z, 2.4)) add('wh', box(x, z, 66, 56, 12)); } ribbon(path([[cx - 260, cz + 130], [cx + 260, cz + 130]], 20), 5, 0x555555, { lift: 0.6, parent: gA }); tag('機場物流區', cx, cz); }
  // 9 Northfield: suburban cul-de-sacs
  { const [cx, cz] = [500, -860]; for (let k = 0; k < 4; k++) { const ox = cx - 150 + k * 100; roadN([[ox, cz - 200], [ox, cz + 200]], 8); for (let v = -190; v <= 190; v += 28) for (const s of [-1, 1]) { const x = ox + s * 17, z = cz + v; if (ok(x, z, 2.4) && rnd() > 0.1) add('res', box(x, z, 15, 17, 6 + rnd() * 3)); } } roadN([[cx - 160, cz - 200], [cx + 160, cz - 200]], 10); tag('Northfield 新市鎮', cx, cz); }
  // 10 Orchards: tree rows
  { const [cx, cz] = [1060, -1180]; for (let u = -150; u <= 150; u += 18) for (let v = -110; v <= 110; v += 16) { const x = cx + u, z = cz + v; if (ok(x, z, 3) && ((u / 160) ** 2 + (v / 120) ** 2 < 1)) add('tree', box(x, z, 6, 6, 7, null)); } tag('果園', cx, cz); }
  const C = { fair: 0x7ccf5a, lawn: 0x58a84a, club: 0xf4f1ea, vil: 0xf0e6d2, uni: 0xc87a5a, mix: 0xd49a5c, res: 0xe9cfa6, wh: 0x9aa0a6, crane: 0xd84a2a, park: 0x6a6e75, ride: 0xe84a8a, tent: 0xf2c94c, plaza: 0xdad3c0, stand: 0xbfc3c8, pit: 0x888d94, solar: 0x24395e, sub: 0xb8b8b0, tree: 0x4c8a3a, cont0: 0xd84a3a, cont1: 0x3a6ad8, cont2: 0xe8b83a, cont3: 0x5aa05a };
  for (const k in g) instBoxes(g[k], C[k] || 0xcccccc); }

for (const [x, z] of tanks) { const m = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 16, 18), mat(0xe8e8e2)); m.position.set(x, height(x, z) + 6, z); gA.add(m); }
for (const [x, z] of wheels) { const y = height(x, z); const m = new THREE.Mesh(new THREE.TorusGeometry(42, 2.2, 8, 36), mat(0xf2f2f2)); m.position.set(x, y + 46, z); gA.add(m); const hub = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 6, 8), mat(0xcccccc)); hub.rotation.x = Math.PI / 2; hub.position.set(x, y + 46, z); gA.add(hub); const leg = new THREE.Mesh(new THREE.BoxGeometry(4, 48, 4), mat(0xd84a2a)); leg.position.set(x, y + 22, z); gA.add(leg);
  const car = []; for (let a = 0; a < 6.28; a += 0.5) car.push(box(x + Math.cos(a) * 42, z, 6, 6, 6, y + 43 + Math.sin(a) * 42)); instBoxes(car, 0xf2c94c); }
for (const [x, z] of turbines) { const y = height(x, z); const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 62, 8), mat(0xf4f4f0)); t.position.set(x, y + 31, z); gA.add(t); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 34, 0.6), mat(0xf4f4f0)); const a = k * 2.094 + 0.4; b.position.set(x + 2, y + 62 + Math.cos(a) * 17, z + Math.sin(a) * 17); b.rotation.x = a; gA.add(b); } }


// ---- RURAL ROADS: every town to its two nearest neighbours / places, curved, split where they would touch water ----
{ const NODES = [...TOWNS.map(t => [t[1], t[2]]), ...FILL.map(t => [t[1], t[2]]), [800,1050], [1900,560], [CAPE.x - 100, CAPE.z + 40], [1000,-330], [900,-40], [1950,300], [880,1830], [1480,2200], [340,1990], [1740,-1560], [990,440], [600,1040], [-285,1060], [-245,-600]];
  const edges = new Set(); NODES.forEach((a, i) => { NODES.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).filter(q => q[1] !== i).sort((p, q) => p[0] - q[0]).slice(0, 2).forEach(q => edges.add(i < q[1] ? i + ',' + q[1] : q[1] + ',' + i)); });
  for (const e of edges) { const [i, j] = e.split(',').map(Number), a = NODES[i], b = NODES[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 1500) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, amp = L * 0.07 * (((i * 7 + j * 3) % 5) - 2) / 2;
    let run = []; const flush = () => { if (run.length > 3) ribbon(run, 7, 0x9a8f78, { lift: 0.45, parent: gA }); run = []; };
    for (let t = 0; t <= 1.0001; t += Math.min(0.5, 24 / L)) { const w = Math.sin(Math.PI * t) * amp, x = a[0] + (b[0] - a[0]) * t + nx * w, z = a[1] + (b[1] - a[1]) * t + nz * w; const h = height(x, z); if (h < 1.8 || oldIn(x, z) || h > 70) flush(); else run.push([x, z]); } flush(); } }

// ---- new-area labels ----
[['機場（跑道 1100 m・航廈・塔台）', AIR.x, 160, 1050], ['南灣濱海城（天際線＋人工島）', 900, 300, 1950], ['新月珍珠島', 600, 120, 2410], ['新月珍珠島', 1200, 120, 2410],
 ['海灣度假村 Bayside', 1950, 120, 520], ['燈塔・海岸公路', CAPE.x, 110, CAPE.z], ['Mount Sol 別墅區', SOL.x, 190, SOL.z], ['第二條河', 1646, 60, -160], ['東灣', 2090, 40, 300], ['南灣', 900, 40, 2650],
 ['北部原野（森林・步道）', 300, 190, -1950], ['東部快速道路', 1250, 90, 70], ['機場連絡道', 830, 90, 1400, .8], ['葡萄園丘陵', 1640, 130, 1654, .8], ['環島高速公路 F5–F8', 2000, 90, 1500, .8], ['北線高速 F6', 700, 90, -1700, .8]].forEach(a => label(a[0], a[1], a[2], a[3], a[4] || 1));

// ---- labels ----
[['山頂：天文台・纜車・觀景', MOUNT.x, 300, MOUNT.z], ['環山公路', -1300, 170, 420, .8], ['山脊公路', -1450, 130, -400, .8], ['瀑布・峽谷步道', -900, 110, 330, .8], ['露營地', -1320, 90, 960, .8], ['下坡越野步道', -950, 120, 1060, .8],
 ['棕櫚木高地（舊城，上坡街道）', PALMWOOD.x, 110, PALMWOOD.z], ['中央商務區', -60, 240, -60], ['市政圓環', -60, 60, -100, .7], ['購物中心（超級街區）', -330, 60, -280, .7], ['棕櫚斜向大道', -260, 60, -430, .7], ['沿河大道', -150, 50, 380, .7], ['南岸大道', -300, 50, 930, .7], ['海濱大道', 180, 60, 700, .7], ['山丘公園路', -560, 60, 640, .7], ['棕櫚河', -330, 40, 395], ['地標斜張橋', 0, 100, 470, .8], ['山丘公園・纜車站', HILLPARK.x, 120, HILLPARK.z, .8],
 ['河口遊艇港', 380, 40, 530, .8], ['海濱大道（飯店＋餐廳）', 175, 100, -320], ['度假海灘', 330, 40, -120], ['碼頭・摩天輪', 600, 100, 120], ['南城（住宅＋商店＋學校）', -380, 70, 700], ['體育場', -100, 70, 760, .8],
 ['濱海高地 B1', 260, 130, 1080], ['山景別墅 B2', -720, 130, 1020], ['郊區：曲線街道＋社區中心', -1080, 80, -560], ['北嶺觀景台', -640, 150, -1220, .8], ['外島', 1000, 80, -300, .8],
 ['環城高架', -600, 70, -120, .8], ['西部快速道路 F2', -760, 80, -700, .8], ['橫貫快速道路 F3', -1180, 80, -260, .8], ['南北快速道路 F4', -255, 80, 640, .8]
].forEach(a => label(a[0], a[1], a[2], a[3], a[4] || 1));
IC.forEach(p => label(p[2], p[0], height(p[0], p[1]) + 45, p[1], 0.55));

// ---- views / ui ----
const gameRoads = new THREE.Group();
for(const {id,x,z,origin,moved} of JUNCTIONS)if(moved){
  const shift=Math.round(Math.hypot(x-origin[0],z-origin[1]));
  label(id+' · moved '+shift+' m',x,height(x,z)+30,z,.65);
  gameRoads.add(groups.lab.children.at(-1));
  const line=ribbon([origin,[x,z]],1.5,0xffdd55,{parent:gameRoads,hf:height,lift:2});
  line.material.depthTest=false;
  line.renderOrder=22;
}
const roadColors = { freeway: 0x01ddff, coast: 0xffa613, lane: 0x61fc7f, mountain: 0xf755bc };
for (const road of ROADS2) {

  const width = CROSS[road.cls].reduce((s, b) => s + b.w, 0);
  const access=road.reason==='access';
  const pieces=access ? road.pts.flatMap((p,i)=>i%2?[road.pts.slice(i-1,i+1)]:[]) : [road.pts];
  for(const pts of pieces) {
  const strip = ribbon(pts, width, access?0xff5151:road.deck?0xce54ff:roadColors[road.cls], { parent: gameRoads, hf: height, lift: 1 });
  strip.material.depthTest = false;
  strip.renderOrder = 20;
  }
  if (road.deck) {
    const [x,z]=road.pts[road.pts.length>>1];
    label(road.over?'高架':road.kind==='causeway'?'低堤':'橋',x,height(x,z)+15,z,.5);
    gameRoads.add(groups.lab.children.at(-1));
  }
}
for(const {id,x,z} of JUNCTIONS.filter(n=>['I15','I16'].includes(n.id))){
label(id+' 平台',x,36,z,.7);
gameRoads.add(groups.lab.children.at(-1));
const platform=new THREE.Mesh(new THREE.CircleGeometry(42,48),new THREE.MeshBasicMaterial({color:0xce54ff,depthTest:false}));
platform.rotation.x=-Math.PI/2;
platform.position.set(x,id==='I15'?4:3.2,z);
platform.renderOrder=21;
gameRoads.add(platform);
}
// L2a-3b: physics-only deck rails (red; the game streams them within 120 m of the player or car)
// and the at-grade interchange surfaces (I14 shown) built from the leg mouths.
{ const pos = [];
  for (const { a, b } of planRails(DECKS, ROADS2).pieces) pos.push(a[0], a[1] + 0.6, a[2], b[0], b[1] + 0.6, b[2]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const rails = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xff2a2a, depthTest: false }));
  rails.renderOrder = 23;
  gameRoads.add(rails);
  label('護欄碰撞（物理）', 1950, 40, 360, .6); gameRoads.add(groups.lab.children.at(-1));
  const I14 = JUNCTIONS.find(j => j.id === 'I14');
  label('I14 交流道路面', I14.x, height(I14.x, I14.z) + 30, I14.z, .6); gameRoads.add(groups.lab.children.at(-1)); }
gameRoads.visible = false;
scene.add(gameRoads);
const roadToggle = document.createElement('label');
const roadInput = document.createElement('input');
roadInput.type = 'checkbox';
roadInput.onchange = () => { gameRoads.visible = roadInput.checked; };
roadToggle.append(roadInput, ' 遊戲道路資料 · 橋 / 高架 / I15 / I16 平台 · 待接路 (part C) · 護欄碰撞 / I14 路面 (L2a-3b)');
document.getElementById('ui').append(roadToggle);
const V = { top: [[-250, 4300, 4000], [350, 0, 150]], river: [[520, 150, 700], [-300, 0, 420]], city: [[-1000, 320, -1250], [-250, 20, -350]], mount: [[-450, 420, 1350], [-1120, 120, 720]], coast: [[900, 260, 700], [380, 0, 120]], south: [[-300, 300, 1900], [260, 20, 1100]], vista: [[-480, 230, 1420], [-860, 60, 1080]],
  air: [[500, 240, 1500], [1050, 0, 1050]], sbay: [[900, 380, 3300], [900, 60, 2100]], sbay2: [[250, 220, 2800], [900, 100, 2050]], bayside: [[1650, 220, 800], [2000, 10, 400]], light: [[1400, 120, -1100], [1740, 30, -1560]], sol: [[1236, 230, 150], [1236, 40, -420]], farm: [[900, 400, 200], [1650, 0, 950]], wild: [[300, 600, -1100], [300, 30, -1850]], town: [[500, 240, 650], [700, 10, 300]], east: [[800, 1300, 2300], [1600, 0, 600]] };
for(const [name,x,z] of [['I16',1740,-1560],['I15',1950,300],['C20-C21#0',952,2280],['Ridgeview-Orchards#12',1116,-1370],['I14',880,1830]]){
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>{
    roadInput.checked=gameRoads.visible=true;
    controls.lookFrom(new THREE.Vector3(x,360,z+230),new THREE.Vector3(x,0,z));
    window.__preview.deckView=name;
  };
  document.getElementById('ui').append(button);
}
// L3-0: Capeside demo town (D-353). The game's own deterministic plan (js/world2/town.js) on the
// game's baked terrain, built on first use: streets grey, shops red, houses tan, church white,
// market blue, sheds brown, the green; label and camera button "Capeside".
// L3-1: every town in js/world2/towns/maps.js the same way: toggle "Towns (L3)", a label and a
// camera button per town (chapels white, barns dark red, silos light grey, hangars blue-grey).
let bakedTowns = null;
const bakeTowns = () => bakedTowns || (bakedTowns = Promise.all([import('../../js/world2/terrain.js'), import('../../js/world2/water.js'),
  import('../../js/world2/town.js'), import('../../js/world2/towns/maps.js')]).then(([tm, wm, town, reg]) => {
  const t = tm.bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS });
  return { t, waterAt: wm.createWaterData(t).waterAt, town, maps: reg.MAPS };
}));
const TOWN_COLOURS = { shop: 0xe07a5f, house: 0xe9cfa6, church: 0xf7f7f0, chapel: 0xf7f7f0, tower: 0xf7f7f0, market: 0x6f9fc8, shed: 0x8a6a4a,
  barn: 0x9c3b2a, silo: 0xd8d6cf, hangar: 0x8a9bb0 };
function drawTown(parent, plan, t, title) {
  for (const s of plan.streets) {
    const strip = ribbon(sample(s.a, s.b, 8), 2 * (s.half + s.walk), 0x6b6f78, { parent, hf: t.heightAt, lift: 1.2 });
    strip.material.depthTest = false; strip.renderOrder = 24;
    s.bulb.forEach((b, e) => { if (!b) return; const [x, z] = e ? s.b : s.a, m = new THREE.Mesh(new THREE.CircleGeometry(plan.bulbR, 16), new THREE.MeshBasicMaterial({ color: 0x6b6f78, depthTest: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, t.heightAt(x, z) + 1.2, z); m.renderOrder = 24; parent.add(m); });
  }
  const g = plan.green, lawn = new THREE.Mesh(new THREE.PlaneGeometry(g.w, g.d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fbf5a, depthTest: false }));
  lawn.position.set(g.x, t.heightAt(g.x, g.z) + 1.3, g.z); lawn.rotation.y = g.ry - Math.PI / 2; lawn.renderOrder = 24; parent.add(lawn);
  for (const kind of Object.keys(TOWN_COLOURS)) {
    const m = instBoxes(plan.buildings.filter(b => b.kind === kind).map(b => [b.x, b.z, b.w, b.d, b.h, b.baseY, b.ry]), TOWN_COLOURS[kind]);
    if (m) { scene.remove(m); parent.add(m); }
  }
  label(title + ' · ' + plan.counts.buildings + ' 棟', g.x, t.heightAt(g.x, g.z) + 60, g.z, .7);
  parent.add(groups.lab.children.at(-1));
}
const capeside = new THREE.Group();
capeside.visible = false;
scene.add(capeside);
let capesideReady = null;
function buildCapeside() {
  return capesideReady || (capesideReady = Promise.all([bakeTowns(), import('../../js/world2/towns/capeside.js')]).then(([{ t, waterAt, town }, data]) => {
    const plan = town.planTown(data.CAPESIDE, { roads: ROADS2, heightAt: t.heightAt, waterAt });
    drawTown(capeside, plan, t, 'Capeside 示範小鎮 (L3-0)');
    window.__preview.capeside = plan.counts;
    return plan;
  }));
}
const capeToggle = document.createElement('label');
const capeInput = document.createElement('input');
capeInput.type = 'checkbox';
const showCapeside = on => { capeInput.checked = capeside.visible = on; return on ? buildCapeside() : Promise.resolve(); };
capeInput.onchange = () => showCapeside(capeInput.checked);
capeToggle.append(capeInput, ' Capeside (L3-0)');
document.getElementById('ui').append(capeToggle);
{ const button = document.createElement('button');
  button.textContent = 'Capeside';
  button.onclick = () => { showCapeside(true); controls.lookFrom(new THREE.Vector3(1450, 260, -900), new THREE.Vector3(1270, 10, -1110)); window.__preview.view = 'capeside'; };
  document.getElementById('ui').append(button); }
// L3-1 towns (the other towns of towns/maps.js; Capeside keeps its own layer above).
const towns = new THREE.Group();
towns.visible = false;
scene.add(towns);
let townsReady = null;
function buildTowns() {
  return townsReady || (townsReady = bakeTowns().then(async ({ t, waterAt, town, maps }) => {
    const counts = {};
    for (const id of Object.keys(maps)) {
      if (id === 'capeside') continue;
      const def = (await import('../../js/world2/towns/' + id + '.js')).TOWN;
      const plan = town.planTown(def, { roads: ROADS2, heightAt: t.heightAt, waterAt }), g = new THREE.Group();
      g.name = 'town ' + id;
      drawTown(g, plan, t, maps[id].name + (['northgate', 'knoll', 'west-rise'].includes(id) ? ' (L3-2 ' : ' (L3-1 ') + ({ village: '村', hamlet: '小村' }[def.template] || '鎮') + ')');
      towns.add(g);
      counts[id] = plan.counts;
    }
    window.__preview.towns = counts;
    return counts;
  }));
}
const townsToggle = document.createElement('label');
const townsInput = document.createElement('input');
townsInput.type = 'checkbox';
const showTowns = on => { townsInput.checked = towns.visible = on; showCapeside(on); return on ? buildTowns() : Promise.resolve(); };
townsInput.onchange = () => showTowns(townsInput.checked);
townsToggle.append(townsInput, ' Towns (L3)');
document.getElementById('ui').append(townsToggle);
import('../../js/world2/towns/maps.js').then(({ MAPS }) => {
  for (const [id, m] of Object.entries(MAPS)) {
    if (id === 'capeside') continue;
    const button = document.createElement('button');
    button.textContent = m.name;
    button.onclick = () => { showTowns(true); const [x, z] = m.hub; controls.lookFrom(new THREE.Vector3(x + 170, 260, z + 220), new THREE.Vector3(x, 10, z)); window.__preview.view = id; };
    document.getElementById('ui').append(button);
  }
});
function go(k) { controls.lookFrom(new THREE.Vector3(...V[k][0]), new THREE.Vector3(...V[k][1])); }
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => go(b.dataset.v)); go('top');
document.getElementById('lab').onchange = e => groups.lab.visible = e.target.checked;
document.getElementById('new').onchange = e => groups.neu.visible = e.target.checked;
document.getElementById('night').onchange = e => { const d = e.target.checked; scene.background.set(d ? 0xf3a86a : 0x9fd3ea); scene.fog.color.copy(scene.background); sun.color.set(d ? 0xff8f4a : 0xfff1d0); sun.intensity = d ? 1.2 : 1.8; sun.position.set(d ? 1500 : -800, d ? 220 : 1200, d ? -300 : 600); hemi.intensity = d ? 0.6 : 0.9; };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
renderer.setAnimationLoop(() => renderer.render(scene, camera));
// ---- T-032 L3a: the ?cbd=1 downtown, from the game's own plan and geometry (js/world2/cbd): the
// ground, every building with its roof and entrance, trees. While it is shown, the design-layout
// parcels and trees under it are hidden.
const cbdLayer = new THREE.Group(); cbdLayer.name = 'cbd'; cbdLayer.visible = false; scene.add(cbdLayer);
const cbdHidden = [];
async function buildCbd() {
  if (cbdLayer.userData.ready) return cbdLayer.userData.ready;
  return cbdLayer.userData.ready = Promise.all(['plan', 'city', 'geometry', 'far', 'pieces'].map(f => import(`../../js/world2/cbd/${f}.js`))).then(([P, C, G, R, S]) => {
    const [hx, hz] = P.CBD.hub, y = height(hx, hz) + 0.7, plan = C.planCity(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), paint = new THREE.MeshLambertMaterial({ vertexColors: true });
    plan.base = y;
    let r; const it = R.groundSteps(plan); while (!(r = it.next()).done); cbdLayer.add(new THREE.Mesh(r.value.build(THREE), paint));
    for (const c of plan.cells) if (c.buildings.length || c.extras.length) { const g = new G.Geo(20000); for (const _ of G.shell(g, c.buildings, y, true)); for (const _ of G.detail(g, c.buildings, y, null)); for (const e of c.extras) S.structure(g, e, y); cbdLayer.add(new THREE.Mesh(g.build(THREE), paint)); }
    // variant: the fifth number of a prop (L3a-4: lanterns and seats of the parks, four kinds of trees).
    for (const [kind, geo, variant] of [['tree', G.prop('trunk')], ['lamp', G.prop('lamp', false), 1], ['lamp', G.prop('lantern', false), 2], ['bench', G.prop('bench'), 1], ['bench', G.prop('seat', false), 2], ['rail', G.prop('rail')], ['car', G.prop('car', false)], ['van', G.prop('van', false)], ['signal', G.prop('signal', false)]]) {
      const { data, count } = plan.props[kind], m = new THREE.InstancedMesh(geo.build(THREE), paint, count);
      const none = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < count; i++) m.setMatrixAt(i, variant && data[i * 5 + 4] !== variant ? none : m4.makeRotationY(data[i * 5 + 3]).setPosition(data[i * 5], y + data[i * 5 + 1], data[i * 5 + 2])); cbdLayer.add(m);
      if (kind !== 'tree') continue;
      const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1), mat(0xffffff), count), KIND = [0, [0x5f8f45, 1, 1, 4.4], [0x3f7434, 0.65, 1.8, 5], [0xe39ab0, 1.15, 0.65, 3.9], [0x8fa84e, 1.25, 1, 4]], hue = new THREE.Color();
      for (let i = 0; i < count; i++) { const [hex, w, h, up] = KIND[data[i * 5 + 4]]; crowns.setMatrixAt(i, m4.makeScale(w, h, w).setPosition(data[i * 5], y + data[i * 5 + 1] + up, data[i * 5 + 2])); crowns.setColorAt(i, hue.set(hex)); } cbdLayer.add(crowns);
    }
    // Everything of the design layout that stands on the city.
    const { x0, z0, pitch, n } = C.CITY;
    scene.traverse(o => { if (!o.isInstancedMesh || o.parent === cbdLayer) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); v.setFromMatrixPosition(m4); if (v.x > x0 - 8 && v.x < x0 + n * pitch + 14 && v.z > z0 - 8 && v.z < C.CITY.quay.z1 && plan.pavedAt(v.x, v.z) !== null) cbdHidden.push([o, i, m4.clone()]); } });
    label('市中心 Downtown (L3a-4)', C.CITY.core[0], y + 250, C.CITY.core[1], 1.1); cbdLayer.userData.label = groups.lab.children.at(-1);
    window.__preview.cbd = { buildings: plan.buildings.length, props: Object.values(plan.props).reduce((s, p) => s + p.count, 0), hidden: cbdHidden.length };
  });
}
const cbdToggle = document.createElement('label');
cbdToggle.innerHTML = '<input type="checkbox" id="cbd"> 市中心 Downtown';
document.getElementById('ui').appendChild(cbdToggle);
async function showCbd(on) {
  cbdToggle.firstChild.checked = on;
  if (on) await buildCbd();
  cbdLayer.visible = on;
  if (cbdLayer.userData.label) cbdLayer.userData.label.visible = on;
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const [o, i, m] of cbdHidden) { o.setMatrixAt(i, on ? none : m); o.instanceMatrix.needsUpdate = true; }
}
cbdToggle.firstChild.onchange = e => showCbd(e.target.checked);
{ const button = document.createElement('button');
  button.textContent = '市中心 Downtown';
  button.onclick = () => { showCbd(true); controls.lookFrom(new THREE.Vector3(-180, 620, 620), new THREE.Vector3(-190, 30, -200)); window.__preview.view = 'cbd'; };
  document.getElementById('ui').appendChild(button);
  // T-032 L3a-3, L3a-4.
  for (const [text, from, to] of [['中央公園 Meridian Gardens', [-420, 130, -90], [-420, 5, -220]], ['燈籠廣場 Lantern Square', [-330, 170, -235], [-300, 5, -330]], ['銅像公園 Founders Park', [180, 110, -340], [180, 5, -462]], ['豪宅街區 Mansion blocks', [430, 130, -300], [300, 5, -440]], ['連棟街屋 Townhouses', [-420, 100, -580], [-420, 5, -700]]]) { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { showCbd(true); controls.lookFrom(new THREE.Vector3(...from), new THREE.Vector3(...to)); window.__preview.view = text; }; document.getElementById('ui').appendChild(b); } }

window.__preview = { go, ready: true, showCapeside, showTowns, showCbd, cam: (a, b, c, d, e, f) => controls.lookFrom(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)) };
