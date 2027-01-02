import * as THREE from 'three';
import { Orbit } from './orbit.js';
import { MAPS as TOWN_MAPS } from '../../js/world2/towns/maps.js';
import { CBD } from '../../js/world2/cbd/plan.js';
import { CITY, planCity } from '../../js/world2/cbd/city.js';
import { planCity as planBay, PALETTE as BAY_COLOURS } from '../../js/world2/bay/plan.js';
import { landY as bayLand, at as bayAt, curve as bayCurve, lakeEdge, ringAt, RING, LAKE, CANAL, ENDS, BRIDGES, ARCHES, SOUTH, EDGE, GROUND } from '../../js/world2/bay/land.js';
import { grow as GROW } from '../../js/world2/grow/index.js';
import { onMap as stadiumMap, CENTRE as STADIUM } from '../../js/world2/grow/stadium.js';
import * as RIVER from '../../js/world2/river/plan.js';
import { planCity as planOld } from '../../js/world2/oldtown/plan.js';
import { STREETS as OLD_STREETS, SQ as OLD_SQ, HEADS as OLD_HEADS, inside as inOld, ground as oldGround } from '../../js/world2/oldtown/land.js';
import { town as planResort, LANDMARKS as RESORT_MARKS, STACKS } from '../../js/world2/resort/plan.js';
import { highway, ground as resortGround, inZone as inResort } from '../../js/world2/resort/land.js';
import { WALLS as RESORT_WALLS } from '../../js/world2/resort/types.js';
import * as TOKYO from '../../js/world2/tokyo/land.js';
import * as TNET from '../../js/world2/tokyo/net.js';
import { loadPlan as planTokyo, cornersOf } from '../../js/world2/tokyo/plan.js';
import { KITS as TOKYO_KITS } from '../../js/world2/tokyo/kits.js';
import { units as tokyoUnits, BIG as TOKYO_WHEEL } from '../../js/world2/tokyo/landmarks.js';
import * as WEST from '../../js/world2/westcoast/land.js';
import * as SHORE from '../../js/world2/coast/frame.js';
import * as WNET from '../../js/world2/westcoast/net.js';
import { loadPlan as planWest, cornersOf as westCorners } from '../../js/world2/westcoast/plan.js';
import { KITS as WEST_KITS } from '../../js/world2/westcoast/kits.js';
import * as EAST from '../../js/world2/east/land.js';
import * as ENET from '../../js/world2/east/net.js';
import { loadPlan as planEast, topOf as eastTop, heightOf as eastFloor, styleOf as eastStyle } from '../../js/world2/east/plan.js';
import { BIG as WEST_WHEEL } from '../../js/world2/westcoast/landmarks.js';
import * as FOREST from '../../js/world2/forest/land.js';
import * as FNET from '../../js/world2/forest/net.js';
import { trees as forestTrees, TREE } from '../../js/world2/forest/plan.js';
import { VARIANTS as FOREST_KINDS } from '../../js/world2/forest/trees.js';
import { LAKE as RESERVOIR, SUMMIT } from '../../js/world2/forest/data.js';
import * as NORTH from '../../js/world2/north/land.js';
import { along as northAlong } from '../../js/world2/north/net.js';
import { plan as planNorth, PORT, CRANES, GANTRIES, SHIP, TUG } from '../../js/world2/north/plan.js';
import { bakeTerrain } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS, DECKS } from '../../js/world2/roads.js';
// World 2 island preview: the current terrain and the S2e-2 relief, from 16 m heightmaps (Int16, decimetres).
const G = { x0: -1760, z0: -2900, step: 16, nx: 285, nz: 395 };
const OLD = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const RIVER2 = [[1650,-380],[1820,-300],[1990,-160],[2150,-20],[2300,120],[2430,230]];
const HILLS = [['Mount Sol 97 m',1450,-420,97],['South-east Down 84 m',1980,1780,84],['Southern Rise 65 m',-120,2458,65],['Lighthouse Cape 26 m',2250,-1516,26],['南灣',900,3100,0],['North Knoll 78 m',-250,-2080,78],['Ridge End 57 m',1750,-1700,57],['North Ridge 48 m',408,-2132,48]];
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd3ea); scene.fog = new THREE.Fog(0x9fd3ea, 6000, 16000);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 5, 30000);
const controls = new Orbit(camera, renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.85));
const sun = new THREE.DirectionalLight(0xfff1d0, 1.9); sun.position.set(-1500, 1800, 900); scene.add(sun);
const world = new THREE.Group(); scene.add(world);
const water = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2f8fc4, transparent: true, opacity: 1 })); water.position.y = 0.25; scene.add(water);
const labels = new THREE.Group(); scene.add(labels);
function label(text, x, y, z) { const cv = document.createElement('canvas'); cv.width = 640; cv.height = 128; const g = cv.getContext('2d'); g.font = 'bold 50px sans-serif'; const w = Math.min(620, g.measureText(text).width + 30);
  g.fillStyle = '#000a'; g.fillRect(320 - w / 2, 22, w, 84); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, 320, 80);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, sizeAttenuation: false })); s.scale.set(0.2, 0.04, 1); s.position.set(x, y, z); labels.add(s); }
const col = new THREE.Color();
function colourOf(h) { // sand, grass, dry grass, rock, high rock
    if (h < -0.5) return col.setHex(0x2b86b9);
    if (h < 1.75) return col.setHex(0xe9d9a2);
    if (h < 12) return col.setRGB(0.40 + 0.10 * Math.min(1, (h - 2) / 10), 0.62, 0.34);
    if (h < 45) { const t = Math.min(1, (h - 12) / 33); return col.setRGB(0.50 + 0.18 * t, 0.58 - 0.08 * t, 0.34 + 0.06 * t); }
    if (h < 120) { const t = Math.min(1, (h - 45) / 75); return col.setRGB(0.68 - 0.1 * t, 0.50 + 0.1 * t, 0.40 + 0.2 * t); }
    return col.setHex(0xd7d2c8);
}
const EXAG = () => document.getElementById('ex').checked ? 2.5 : 1;
let mesh = null, maps = {};
function build(arr) {
    if (mesh) { world.remove(mesh); mesh.geometry.dispose(); }
    const { nx, nz, step, x0, z0 } = G, pos = new Float32Array(nx * nz * 3), cs = new Float32Array(nx * nz * 3), idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, h = arr[k] / 10; pos.set([x0 + i * step, h, z0 + j * step], k * 3); colourOf(h); cs.set([col.r, col.g, col.b], k * 3); }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); g.setIndex(idx); g.computeVertexNormals();
    mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); world.add(mesh); applyEx();
}
function line(pts, colour, y) { const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], y, p[1]))); return new THREE.Line(g, new THREE.LineBasicMaterial({ color: colour })); }
world.add(line([...OLD, OLD[0]], 0xffffff, 6));
{ const c = new THREE.CatmullRomCurve3(RIVER2.map(p => new THREE.Vector3(p[0], 0, p[1]))); const pts = c.getPoints(60); const L = line([], 0x3f9fd8, 0); L.geometry.setFromPoints(pts.map(p => new THREE.Vector3(p.x, 0, p.z))); L.userData.river = pts; world.add(L); world.userData.river = L; }
function applyEx() { world.scale.y = EXAG(); palace.scale.y = 1 / EXAG(); palace.position.y = palace.userData.base * (1 - 1 / EXAG());      // the halls are never stretched
    water.position.y = 0.25 * EXAG(); labels.position.y = 0; for (const s of labels.children) s.position.y = s.userData.true ? s.userData.base * EXAG() + s.userData.h - s.userData.base + 6 : s.userData.h * EXAG() + 60; }
function riverY() { const L = world.userData.river, r = L.userData.river; const g = L.geometry, p = g.attributes.position; if (!mesh) return; const h = (x, z) => { const i = Math.round((x - G.x0) / G.step), j = Math.round((z - G.z0) / G.step); return maps.cur[j * G.nx + i] / 10; }; for (let k = 0; k < p.count; k++) p.setY(k, Math.max(0.5, h(p.getX(k), p.getZ(k)) + 1.5)); p.needsUpdate = true; }
for (const [t, x, z, h] of HILLS) { label(t, x, h, z); labels.children.at(-1).userData.h = h; }
label('東灣', 2480, 0, 300); labels.children.at(-1).userData.h = 0; label('第二條河', 1990, 0, -160); labels.children.at(-1).userData.h = 8;
label('舊島（不變）', -300, 0, 200); labels.children.at(-1).userData.h = 20;
// T-032 L3-1 towns (js/world2/towns/maps.js): footprints as white boxes on the relief, a label per town.
const towns = new THREE.Group(); world.add(towns);
{
    const list = Object.values(TOWN_MAPS), n = list.reduce((s, t) => s + t.map.buildings.length, 0);
    const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xf4efe6 }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    let k = 0;
    for (const t of list) for (const [x, z, ry, w, d] of t.map.buildings) box.setMatrixAt(k++, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, ry), new THREE.Vector3(w, 8, d)));
    towns.add(box); towns.userData.box = box; towns.userData.list = list;
}
function townY() { if (!maps.cur) return; const box = towns.userData.box, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    const h = (x, z) => { const i = Math.round((x - G.x0) / G.step), j = Math.round((z - G.z0) / G.step); return maps.cur[j * G.nx + i] / 10; };
    for (let k = 0; k < box.count; k++) { box.getMatrixAt(k, m); m.decompose(p, q, s); p.y = h(p.x, p.z); box.setMatrixAt(k, m.compose(p, q, s)); }
    box.instanceMatrix.needsUpdate = true; }
towns.userData.labels = towns.userData.list.map(t => { label(t.name, t.hub[0], 0, t.hub[1]); labels.children.at(-1).userData.h = 30; return labels.children.at(-1); });
// T-032 L3a-2: the whole ?cbd=1 downtown at its real size, from the game's own plan (cbd/city.js):
// street, pavement, park and court surfaces, country roads and every building tier in its colour.
// T-050: the same with ?grow=1, the quarter west of it (js/world2/grow); the box in the page changes from one to the other.
const cbd = new THREE.Group(); world.add(cbd);
function drawDowntown(plan) {
    const pos = [], cs = [], c = new THREE.Color();
    const top = (poly, y, hex) => { c.setHex(hex); for (let k = 1; k < poly.length - 1; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) { pos.push(p[0], y, p[1]); cs.push(c.r, c.g, c.b); } };
    const wall = (a, b, y0, y1, hex, f) => { c.setHex(hex).multiplyScalar(f); for (const [p, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) { pos.push(p[0], y, p[1]); cs.push(c.r, c.g, c.b); } };
    for (const p of [...plan.asphalt, ...plan.lanes]) top(p, 1.2, 0x55585c);
    for (const r of plan.roads) for (let i = 1; i < r.path.length; i++) { const [a, b] = [r.path[i - 1], r.path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 4, (b[0] - a[0]) / l * 4]; top([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 1.2, 0x55585c); }
    const tone = { cobble: 0xa39b90, lawn: 0x78a552, water: 0x4f86a0, plaza: 0xe8d9b8, court: 0xd9cdb8, path: 0xd9c9a4 }, Q = CITY.quay;
    for (const q of plan.cells) for (const d of q.decks) top(d.poly, 1.6, tone[d.m] || 0xcfc8ba);
    // T-032 L3a-3: paths, courts and drives, hedges and walls, trees and parked cars as flat marks, the lights.
    const flat = { lawn: 0x78a552, water: 0x4f86a0, setts: 0xcdbfa4, path: 0xd9c9a4, sand: 0xe2cf9c, rubber: 0xc9684a, court3: 0x4d8c8c, line: 0xf2f1ec, tar: 0x55585c, turf: 0x5f9444, pool: 0x55b7c8, edge: 0xefe8d8, slate: 0x96928b, flag: 0xdccba8, fines: 0xd6c6a2, plaza: 0xe8d9b8 };
    for (const q of plan.cells) { q.paths.forEach(([poly, m, y = 0]) => top(poly, 1.7 + y, flat[m] || 0xd9c9a4)); for (const d of q.drives) top([[d[0], d[3]], [d[1], d[3]], [d[1], d[2]], [d[0], d[2]]], 1.75, 0xd9c9a4); for (const e of q.extras) if (e.kind === 'fence') { const [a, b] = e.ry ? [0.5, e.hx] : [e.hx, 0.5], hex = { hedge: 0x3f6a34, iron: 0x3f5a3a, plank: 0x9a7650, picket: 0xf2f1ec }[e.style] || 0xc9bfa8, p = [[e.x - a, e.z + b], [e.x + a, e.z + b], [e.x + a, e.z - b], [e.x - a, e.z - b]]; top(p, 2.8, hex); p.forEach((k, i) => wall(k, p[(i + 1) % 4], 1, 2.8, hex, 0.8)); } }
    // L3a-4: trees in the colour of their kind (round, columnar, blossom, willow).
    const TREE = [0x4f8a3c, 0x4f8a3c, 0x3f7434, 0xe39ab0, 0x86a24a];
    for (const [kind, r, hex, y] of [['tree', 2, 0, 5.5], ['car', 1.5, 0x9a4038, 2.4], ['van', 1.7, 0xe2e0d8, 2.8], ['signal', 0.9, 0x2bbf6a, 6]]) { const { data } = plan.props[kind]; for (let i = 0; i < data.length; i += 5) { const [x, z] = [data[i], data[i + 2]]; top([[x - r, z + r], [x + r, z + r], [x + r, z - r], [x - r, z - r]], y, hex || TREE[data[i + 4]]); } }
    top([[Q.x0, Q.z1], [Q.x1, Q.z1], [Q.x1, Q.z0], [Q.x0, Q.z0]], 1.6, 0xe6d8bc);
    for (const b of plan.buildings) for (const t of b.tiers) { const hex = b.glass || b.wall[1]; for (const r of t.runs) wall(r.a, r.b, t.y0, t.y1, hex, 0.8 + 0.2 * r.n[1]); top(t.poly, t.y1, typeof b.roof === 'number' && b.roof || 0xb9b4aa); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.name = 'downtown';
    cbd.add(mesh); return mesh;
}
{
    const plan = planCity(), wide = planCity(null, GROW), mesh = drawDowntown(plan), more = drawDowntown(wide), c = new THREE.Color(), pos = [], cs = []; cbd.userData.plain = mesh; cbd.userData.grow = more; cbd.userData.growBuildings = wide.buildings.length;
    // The stadium: its ring, higher outside, and the pitch.
    const face = (P, hex, f = 1) => { c.setHex(hex).multiplyScalar(f); for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...P[k]); cs.push(c.r, c.g, c.b); } }, at = ([x, z, ry, w, d], u, v, y) => [x + Math.cos(ry) * u * w / 2 + Math.sin(ry) * v * d / 2, y, z - Math.sin(ry) * u * w / 2 + Math.cos(ry) * v * d / 2];
    const S = stadiumMap(); for (const b of S.boxes) { const p = (u, v, y) => at(b, u, v, y); face([p(-1, 1, 0), p(1, 1, 0), p(1, 1, 24), p(-1, 1, 24)], 0xa8553f, 0.85); face([p(-1, -1, 3), p(-1, 1, 24), p(1, 1, 24), p(1, -1, 3)], 0xa02c30); }
    { const p = (u, v) => at([STADIUM[0], STADIUM[1], 0, 62, 96], u, v, 2.2); face([p(-1, 1), p(1, 1), p(1, -1), p(-1, -1)], 0x5f9444); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); more.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    cbd.userData.growLabels = [['鑄造坊 Foundry Quarter', -960, -580, 70], ['聯合球場 Stadium', ...STADIUM, 70], ['市集廣場 Market Square', -900, 20, 45], ['西園 West Park', -1125, -60, 35]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; }); 
    cbd.userData.count = plan.buildings.length;
    label('市中心 Downtown', CITY.core[0], 0, CITY.core[1]); labels.children.at(-1).userData.h = 230; cbd.userData.label = labels.children.at(-1);
    cbd.userData.places = [['Meridian Gardens 中央公園', -420, -220, 60], ['Fountain Park 噴泉公園', -60, -460, 40], ['Founders Park 銅像公園', 180, -460, 40], ['Lantern Square 廣場', -300, -330, 90], ['豪宅街區 Mansion blocks', 300, -400, 50], ['連棟街屋 Townhouses', -420, -700, 40], ['運動場 Sports ground', 180, -700, 40], ['學校 School', -540, -580, 40]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-035-1: the ?bay=1 city at its real size, from the game's own plan (bay/): ground, streets, canal, lake with its ring
// walk, bridges, boats, palms and every tower. Its terrain (the dug canal and lake, the level ground) is the game's own function
// on the same 16 m heights; two towns make room for it.
const bay = new THREE.Group(); world.add(bay);
const BAY_TOWNS = ['southgate', 'airport-town'];
{
    const plan = planBay(), pos = [], cs = [], c = new THREE.Color();
    const tri = (a, b, d) => { for (const p of [a, b, d]) { pos.push(...p); cs.push(c.r, c.g, c.b); } };
    const top = (poly, y, hex) => { c.setHex(hex); const V = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []); for (const t of V) { const [a, b, d] = t.map(i => [poly[i][0], y, poly[i][1]]), up = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0; tri(a, ...(up ? [b, d] : [d, b])); } };
    const band = (P, Q, y, hex) => { for (let i = 1; i < P.length; i++) top([P[i - 1], P[i], Q[i], Q[i - 1]], y, hex); };
    const prism = (R, y0, y1, hex, k = 1) => { const n = R.length, m = R.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), U = R.map(p => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k]);
        for (let i = 0; i < n; i++) { const a = R[i], b = R[(i + 1) % n], u = U[i], v = U[(i + 1) % n]; c.setHex(hex).multiplyScalar(0.80 + 0.2 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); for (const t of [[[a[0], y0, a[1]], [b[0], y0, b[1]], [v[0], y1, v[1]]], [[a[0], y0, a[1]], [v[0], y1, v[1]], [u[0], y1, u[1]]]]) { tri(...t); tri(t[0], t[2], t[1]); } } top(U, y1, 0xd6d2c8); };
    const box = (b, w, q) => { const s = Math.sin(b.ry), k = Math.cos(b.ry); return [[-w, -q], [w, -q], [w, q], [-w, q]].map(([u, v]) => [b.x + u * k + v * s, b.z - u * s + v * k]); };
    const round = (b, w, q, n = 14) => { const s = Math.sin(b.ry), k = Math.cos(b.ry); return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, u = w * Math.cos(a), v = q * Math.sin(a); return [b.x + u * k + v * s, b.z - u * s + v * k]; }); };
    for (const g of GROUND) top(Array.from({ length: g.a.length / 2 }, (_, i) => [g.a[2 * i], g.a[2 * i + 1]]), 4.7, 0x5b5f63);
    for (const b of plan.blocks) top(b.ring, 5.0, 0xddcfb2);
    band(bayCurve(EDGE.corniche, ...SOUTH, 12), bayCurve(EDGE.shore, ...SOUTH, 12), 4.2, 0xecdcae);
    band(bayCurve(-CANAL.half, ...ENDS, 12), bayCurve(CANAL.half, ...ENDS, 12), 0.9, 0x2aa0ac);
    for (const q of [1, -1]) band(bayCurve(q * CANAL.half, ...ENDS, 12), bayCurve(q * CANAL.wall, ...ENDS, 12), 1.4, 0xe9e0cc);
    const Q = Array.from({ length: 49 }, (_, k) => k / 48 * Math.PI * 2);
    top(Q.slice(0, -1).map(a => lakeEdge(a)), 5.2, 0x2fb3bd); band(Q.map(a => ringAt(a, RING.half)), Q.map(a => ringAt(a, -RING.half)), RING.y, 0xb9824e);
    for (const b of [...BRIDGES, ...ARCHES]) { const w = b.half; top([bayAt(b.s - w, -26), bayAt(b.s + w, -26), bayAt(b.s + w, 26), bayAt(b.s - w, 26)].map(p => [...p]), 6.2, BRIDGES.includes(b) ? 0x5b5f63 : 0xf2efe8); }
    const opera = plan.low.find(b => b.kind === 'opera');
    for (const b of [...plan.buildings, ...plan.low]) {
        const hex = new THREE.Color(BAY_COLOURS[b.pal]?.[0] ?? 0xc9d2d6).lerp(new THREE.Color(0xffffff), 0.25).getHex(), base = 4.8, ph = b.podiumH || b.h; prism(b.podium, base, base + (b.kind ? Math.min(ph, 8) : ph), b.kind ? 0xf2efe8 : 0xd9d4c8);
        if (b.kind) { if (b.kind === 'opera') for (const k of [1, 0.72, 0.44]) prism(round(b, b.hx * k, b.hz * k), base, base + 32 * (1.3 - k), 0xf6f4ee, 0.35); continue; }
        const slim = b.id === 'needle' ? 0.22 : b.id === 'gold' ? 0.62 : 0.86, flat = ['stack', 'grid', 'pair', 'slab', 'step', 'facet', 'gate'].includes(b.form);
        if (b.id === 'gate') { for (const q of [-1, 1]) prism(box({ x: b.x + Math.cos(b.ry) * 17 * q, z: b.z - Math.sin(b.ry) * 17 * q, ry: b.ry }, 9, 12), base + ph, base + b.h, hex); prism(box(b, 26, 12), base + b.h - 34, base + b.h - 10, 0xe8e2d4); continue; }
        prism((flat ? box : round)(b, b.w / 2, b.q / 2), base + ph, base + b.h, hex, slim);
        if (b.landmark) prism(round(b, 1.6, 1.6, 6), base + b.h, base + b.h + 28, 0xf2efe8, 0.2);
    }
    for (const [kind, r, y, hex] of [['palm', 2.6, 9, 0x5fa04a], ['tree', 2.6, 8, 0x4f8a3c], ['car', 1.5, 6.2, 0xc8ccd0], ['cafe', 1.4, 7.2, 0xd8604a]]) for (const [x, z] of plan.props[kind] || []) top([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], y, hex);
    for (const [x, z, ry] of plan.boats || []) top(box({ x, z, ry }, 6, 2), 1.8, 0xffffff);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.name = 'bay city'; bay.add(mesh);
    bay.userData.count = plan.buildings.length + plan.low.length;
    bay.userData.labels = [['海灣城 Bay City', 905, 1960, 430], ['噴泉湖 Fountain lake', LAKE.x, LAKE.z, 40], ['運河 Canal', ...bayAt(230, 0), 30], ['濱海步道 Corniche', ...bayAt(60, -104), 20], ['貝殼歌劇院 Opera', opera.x, opera.z, 60], ['人工島橋頭（第二步）', 905, 2262, 20]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
function showBay(on) { // the ground, the two towns and the city itself
    bay.visible = on; for (const l of bay.userData.labels) l.visible = on;
    const list = towns.userData.list, ids = Object.keys(TOWN_MAPS), box = towns.userData.box, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); let k = 0;
    for (const t of list) for (const b of t.map.buildings) { box.getMatrixAt(k, m); m.decompose(p, q, s); s.set(b[3], on && BAY_TOWNS.includes(ids[list.indexOf(t)]) ? 0.001 : 8, b[4]); box.setMatrixAt(k++, m.compose(p, q, s)); }
    box.instanceMatrix.needsUpdate = true;
    for (const [i, t] of list.entries()) if (BAY_TOWNS.includes(ids[i])) towns.userData.labels[i].visible = !on;
}
function cbdY() { const [x, z] = CBD.hub; cbd.position.y = maps.cur[Math.round((z - G.z0) / G.step) * G.nx + Math.round((x - G.x0) / G.step)] / 10; }
// T-032 L3b-1: the great river of ?cbd=1 from the game's own plan (river/plan.js): level water, both walks with
// their steps, quays and piers, the island, the fan of the weir, moored boats, trees. Shown with its heightmap.
const great = new THREE.Group(); world.add(great);
{
    const R = RIVER, L = R.mapLayer(), pos = [], cs = [], c = new THREE.Color();
    const top = (P, y, hex) => { c.setHex(hex); for (const t of THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), [])) for (const i of t) { pos.push(P[i][0], Array.isArray(y) ? y[i] : y, P[i][1]); cs.push(c.r, c.g, c.b); } };
    const bank = (side, a, b, d0, d1, y, hex) => { for (let x = a; x < b; x += 16) { const p = R.frame(side, x), q = R.frame(side, Math.min(b, x + 16)), at = (f, d) => [f.x - f.nx * d, f.z - f.nz * d]; top([at(p, d0), at(q, d0), at(q, d1), at(p, d1)], y, hex); } };
    const { west, east, walk, lawn } = R.RIVER2S, disc = (x, z, r) => Array.from({ length: 20 }, (_, k) => [x + r * Math.sin(k * Math.PI / 10), z + r * Math.cos(k * Math.PI / 10)]);
    bank('N', west, -360, 0, walk, R.TOP, 0xe6d8bc); bank('N', -360, 372, 0, 1.2, R.TOP, 0xc9c0ae); bank('S', west, east, 0, walk, R.TOP, 0xe6d8bc); bank('S', west, east, walk, lawn, R.TOP, 0x78a552);
    for (const b of Object.values(R.BASTION)) top(disc(b.x, b.z, b.r), R.TOP + 0.1, 0xd9cdb8);
    for (const f of [...R.FEATURES, ...R.LANDINGS]) { if (f.kind === 'round') top(disc(f.x, f.z, R.ROUND), R.TOP + 0.1, 0xd9cdb8); for (const [u0, u1, v0, v1, a, b, along] of f.floors) top([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => R.world(f, u, v)), along ? [a, a, b, b] : [a, b, b, a], f.kind === 'pier' ? 0xa8835c : 0xcfc6b2); }
    top(L.island, R.ISLAND.top, 0x78a552); top(disc(R.ISLAND.x, R.ISLAND.z, 5), 6, 0x5fa08c);
    for (let k = 0; k < R.WEIR.steps; k++) { const r = R.WEIR.r0 + k * R.WEIR.tread, A = [], B = []; for (let i = 0; i <= 12; i++) { const a = R.WEIR.half * (i / 6 - 1); A.push(R.fan(r, a)); B.unshift(R.fan(r + R.WEIR.tread, a)); } top([...A, ...B], R.WEIR.lip - R.WEIR.rise * (k + 1) + 0.6, k % 2 ? 0xdfeeee : 0xa9ccd0); }
    for (const [kind, x, z, ry] of R.BOATS) { const [l, w, h] = R.HULL[kind], C = Math.cos(ry), S = Math.sin(ry); top([[-w, -l], [w, -l], [w, l * 0.7], [0, l], [-w, l * 0.7]].map(([u, v]) => [x + u * C + v * S, z - u * S + v * C]), h + 0.6, 0x7a4630); }
    for (const [kind, x, y, z, , size] of R.props(0, () => 2)) if (kind === 'tree') top([[x - 2, z + 2], [x + 2, z + 2], [x + 2, z - 2], [x - 2, z - 2]], 7, [0, 0x4f8a3c, 0x3f7434, 0xe39ab0, 0x86a24a][size]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); mesh.name = 'great river'; great.add(mesh);
    great.userData.labels = [['大河 River', 60, 460, 20], ['堰 Weir', R.WEIR.x + 60, R.WEIR.z + 20, 20], ['河心島 River island', R.ISLAND.x, R.ISLAND.z, 14]].map(([n, x, z, y]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = y; return l; });
}
// T-032 L3b-2: the old town on the south bank of ?cbd=1 from the game's own plan (oldtown/plan.js): every house with its
// roof, streets and lanes, squares, the market park with its stalls, trees, the places kept for bridges. Shown with the river.
const oldTown = new THREE.Group(); world.add(oldTown);
{
    const plan = planOld(), pos = [], cs = [], c = new THREE.Color(), tri = (a, b, d) => { pos.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) cs.push(c.r, c.g, c.b); };
    const flat = (P, y, hex) => { c.setHex(hex); const V = P.map(p => [p[0], y(p[0], p[1]), p[1]]); for (let i = 1; i < V.length - 1; i++) tri(V[0], V[i + 1], V[i]); }, disc = (x, z, r, n = 28) => Array.from({ length: n }, (_, k) => [x + r * Math.cos(k / n * 2 * Math.PI), z + r * Math.sin(k / n * 2 * Math.PI)]);
    for (let x = -640; x < 520; x += 16) for (let z = 560; z < 1340; z += 16) if (inOld(x + 8, z + 8) > 4) flat([[x, z], [x + 16, z], [x + 16, z + 16], [x, z + 16]], (u, v) => oldGround(u, v) + 0.4, 0xd9ceb8);
    for (const s of OLD_STREETS) for (let i = 0; i < s.line.length - (s.loop ? 0 : 1); i++) { const j = (i + 1) % s.line.length, a = s.line[i], b = s.line[j], p = s.n[i], q = s.n[j]; flat([[a[0] + p[0] * s.h, a[1] + p[1] * s.h], [b[0] + q[0] * s.h, b[1] + q[1] * s.h], [b[0] - q[0] * s.h, b[1] - q[1] * s.h], [a[0] - p[0] * s.h, a[1] - p[1] * s.h]], (u, v) => oldGround(u, v) + 0.8, s.kind === 'lane' ? 0xa8977e : 0x5d6066); }
    // Lawns in rings, so that they follow the slope.
    for (const [q, r] of [[OLD_SQ.park, 97], [OLD_SQ.circus, 22], [OLD_SQ.dome, 80]]) for (let k = 0; k < r / 12; k++) { const A = disc(q.x, q.z, r * k / Math.ceil(r / 12)), B = disc(q.x, q.z, r * (k + 1) / Math.ceil(r / 12)); A.forEach((p, i) => { const j = (i + 1) % A.length; flat([p, B[i], B[j], A[j]], (x, z) => oldGround(x, z) + 0.9, 0x78a552); }); }
    for (const h of plan.houses) {
        const y1 = h.y + h.h, m = [h.P.reduce((a, p) => a + p[0], 0) / h.P.length, h.P.reduce((a, p) => a + p[1], 0) / h.P.length], t = y1 + Math.max(0.01, h.rise);
        h.P.forEach((a, i) => { const b = h.P[(i + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, light = 0.72 + 0.28 * Math.max(0, ((b[1] - a[1]) * -0.6 - (b[0] - a[0]) * 0.8) / l); c.setHex(h.wall).multiplyScalar(light); tri([a[0], h.low, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]); tri([a[0], h.low, a[1]], [b[0], y1, b[1]], [b[0], h.low, b[1]]); c.setHex(h.form === 'flat' ? 0xb8ad9c : h.roof).multiplyScalar(light); tri([a[0], y1, a[1]], [m[0], t, m[1]], [b[0], y1, b[1]]); });
    }
    const post = (x, z, r, y0, y1, hex) => { c.setHex(hex); const P = disc(x, z, r, 8); P.forEach((a, i) => { const b = P[(i + 1) % 8]; tri([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]); tri([a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]); tri([a[0], y1, a[1]], [x, y1 + r * 0.8, z], [b[0], y1, b[1]]); }); };
    for (const o of plan.special) post(o.x, o.z, o.kind === 'dome' ? 17 : Math.min(o.hx, o.hz), oldGround(o.x, o.z), oldGround(o.x, o.z) + (o.kind === 'dome' ? 42 : o.h * 0.9), ['dome', 'clock'].includes(o.kind) ? 0x64a088 : 0xe9dfca);
    for (const [k, hex] of [['tree', 0x4f8a3c], ['blossom', 0xe39ab0]]) for (const [x, z] of plan.props[k]) post(x, z, 2, oldGround(x, z) + 2, oldGround(x, z) + 5, hex);
    for (const [i, [x, z]] of plan.props.stall.entries()) post(x, z, 1.4, oldGround(x, z), oldGround(x, z) + 2.2, [0xc8453c, 0x3f7fb5, 0x3f8f5c, 0xe0a63a][i % 4]);
    for (const h of OLD_HEADS) for (const [x, z] of [h.south, h.north]) flat([[x - h.half, z - 5], [x + h.half, z - 5], [x + h.half, z + 5], [x - h.half, z + 5]], () => 3.2, 0xe0703a);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.name = 'old town'; oldTown.add(mesh); oldTown.userData.houses = plan.houses.length;
    oldTown.userData.labels = [['河岸舊城 Old Town', OLD_SQ.river.x, OLD_SQ.river.z, 34], ['市集公園 Market park', OLD_SQ.park.x, OLD_SQ.park.z, 30], ['圓頂 Dome', OLD_SQ.dome.x, OLD_SQ.dome.z, 80], ['鐘塔廣場 Clock tower', OLD_SQ.church.x, OLD_SQ.church.z, 48], ...OLD_HEADS.map(h => [`橋位 ${h.id}`, (h.south[0] + h.north[0]) / 2, (h.south[1] + h.north[1]) / 2, 6])].map(([n, x, z, y]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = y; return l; });
}
// T-037: the cliff town of ?resort=1 from the game's own plan (js/world2/resort): its ground on an 8 m grid (harbour,
// coves, cliffs), streets, stairs, squares, all houses with their roofs, landmarks, moles, boats, rocks and trees.
const resort = new THREE.Group(); world.add(resort);
{
    const T = planResort(), K = RESORT_MARKS, pos = [], cs = [], c = new THREE.Color(), TAU = Math.PI * 2;
    const tri = (...P) => { for (const p of P) { pos.push(...p); cs.push(c.r, c.g, c.b); } };
    const fan = (R, y, hex) => { c.setHex(hex); for (let i = 1; i < R.length - 1; i++) tri([R[0][0], y, R[0][1]], [R[i][0], y, R[i][1]], [R[i + 1][0], y, R[i + 1][1]]); };
    const wall = (R, y0, y1, hex) => R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.84 + 0.16 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]); tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); });
    const spire = (R, y0, y1, hex) => { const m = [0, 1].map(k => R.reduce((s, p) => s + p[k], 0) / R.length); R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.84 + 0.16 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [m[0], y1, m[1]]); }); };
    const round = (x, z, r, n = 14) => Array.from({ length: n }, (_, k) => [x + r * Math.sin(k / n * TAU), z + r * Math.cos(k / n * TAU)]);
    const box = (x, z, ry, hx, hz) => [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => [x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry)]);
    const dome = (x, y, z, r, hex) => { for (let k = 0; k < 4; k++) { const a = k / 8 * Math.PI, b = (k + 1) / 8 * Math.PI, P = round(x, z, r * Math.cos(a)), Q = round(x, z, Math.max(0.01, r * Math.cos(b))); c.setHex(hex).multiplyScalar(0.8 + 0.06 * k); P.forEach((p, i) => { const j = (i + 1) % P.length, y0 = y + r * Math.sin(a), y1 = y + r * Math.sin(b); tri([p[0], y0, p[1]], [P[j][0], y0, P[j][1]], [Q[j][0], y1, Q[j][1]]); tri([p[0], y0, p[1]], [Q[j][0], y1, Q[j][1]], [Q[i][0], y1, Q[i][1]]); }); } };
    // ground
    const S = 8, at = (x, z) => { const h = resortGround.at(x, z); return h === h ? h : -9; };
    for (let x = -1784; x < -1160; x += S) for (let z = -712; z < 480; z += S) {
        if (![[x, z], [x + S, z], [x, z + S], [x + S, z + S]].every(p => inResort(...p))) continue;
        const h = [at(x, z), at(x + S, z), at(x + S, z + S), at(x, z + S)], steep = Math.max(...h) - Math.min(...h), m = (h[0] + h[1] + h[2] + h[3]) / 4;
        if (steep > 7 && m > 0) c.setHex(0xb9a78c); else c.copy(colourOf(m)); const l = Math.max(0.75, Math.min(1.1, 1 + 0.02 * (h[1] - h[0] + h[2] - h[3]))); c.multiplyScalar(l);
        tri([x, h[0], z], [x, h[3], z + S], [x + S, h[1], z]); tri([x + S, h[1], z], [x, h[3], z + S], [x + S, h[2], z + S]);
    }
    // streets, stairs, moles and jetties; squares with their fountains
    const PAVE = { main: 0x8d8478, coast: 0x5b5f63, lane: 0xb5a58c, step: 0xe6dcc6, prom: 0xe2d3b4, mole: 0xd3c7ae, pier: 0xa8835c };
    if (highway) {
        const { Mesh, geometry } = await import('../../js/world2/resort/geo.js');
        const { buildHighway } = await import('../../js/world2/resort/streets.js');
        const { chunks } = await import('../../js/world2/resort/highway.js');
        const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
        for (let i = 0; i < chunks; i++) {
            const g = new Mesh(30000);
            for (const _ of buildHighway(g, highway, i)) {}
            const geo = geometry(THREE, g.pack());
            const colors = geo.attributes.color;
            for (let j = 0; j < colors.count; j++) colors.setW(j,1);
            resort.add(new THREE.Mesh(geo,mat));
        }
    }
    for (const s of T.streets) { if (s === highway) continue; c.setHex(PAVE[s.n.startsWith('coast') ? 'coast' : s.k] || 0xb5a58c); for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, u = -(b[2] - a[2]) / l * s.w / 2, v = (b[0] - a[0]) / l * s.w / 2, y = 0.5; tri([a[0] + u, a[1] + y, a[2] + v], [b[0] + u, b[1] + y, b[2] + v], [b[0] - u, b[1] + y, b[2] - v]); tri([a[0] + u, a[1] + y, a[2] + v], [b[0] - u, b[1] + y, b[2] - v], [a[0] - u, a[1] + y, a[2] - v]); } }
    for (const q of T.squares) { fan(round(q.x, q.z, q.r, 24), q.y + 0.7, 0xeadfc6); fan(round(q.x, q.z, 2.4, 12), q.y + 1.4, 0x55b7c8); }
    // houses: walls in their own colour, roofs by their kind
    const TILE = [0xc9714d, 0xbd6443, 0xd17f58];
    for (const h of T.houses) { const col = RESORT_WALLS[h.zone][h.wall], red = TILE[h.seed % 3], R = h.q, r = h.t.roof; wall(R, h.foot, h.top, col); if (['gable', 'hip', 'front', 'shed', 'loggia', 'tower'].includes(r)) spire(R, h.top, h.top + 2.4, red); else fan(R, h.top, h.zone === 'w' ? 0xfbf7ee : 0xdca583); if (r === 'dome') dome(h.cx, h.top, h.cz, Math.min(h.w, h.d) * 0.36, h.seed % 3 ? 0x2f6fb5 : 0xf6f1e4); }
    // landmarks
    const C = K.cathedral, fwd = (o, d) => [o.x + Math.sin(o.ry) * d, o.z + Math.cos(o.ry) * d]; { const B = box(C.x, C.z, C.ry, 11, 25); wall(B, C.y - 4, C.y + 17, 0xf0e4cc); spire(B, C.y + 17, C.y + 22, 0xc9714d); const [x, z] = fwd(C, -10); wall(round(x, z, 9), C.y + 17, C.y + 25, 0xf0e4cc); dome(x, C.y + 25, z, 9.4, 0xb8563a); const [a, b] = fwd(C, 20), t = box(a + 14 * Math.cos(C.ry), b - 14 * Math.sin(C.ry), C.ry, 4, 4); wall(t, C.y - 4, C.y + 42, 0xf3e8d2); spire(t, C.y + 42, C.y + 52, 0xb8563a); }
    { const o = K.brick, B = box(o.x, o.z, o.ry, 7, 14); wall(B, o.y - 3, o.y + 13, 0xa85238); spire(B, o.y + 13, o.y + 19, 0x8f4a36); const t = box(...fwd(o, 11), o.ry, 3, 3); wall(t, o.y, o.y + 27, 0xa85238); spire(t, o.y + 27, o.y + 36, 0x5f7f72); }
    { const o = K.blue; wall(box(o.x, o.z, 0, 5, 7), o.y - 3, o.y + 8, 0xffffff); wall(round(o.x, o.z, 4.2), o.y + 8, o.y + 11, 0xffffff); dome(o.x, o.y + 11, o.z, 4.5, 0x2467b3); }
    for (const [x, z, y] of K.mills) { wall(round(x, z, 3), y - 3, y + 7.3, 0xffffff); spire(round(x, z, 3.2), y + 7.3, y + 10, 0x8a6a46); }
    { const o = K.fort, B = box(o.x, o.z, 0, 15, 10.5); wall(B, o.y - 6, o.y + 8.5, 0xe0cfae); fan(B, o.y + 8.5, 0xcfc0a2); }
    for (const [o, hex] of [[K.light, 0xd8483a], [K.horn, 0x3c9a63]]) { wall(round(o.x, o.z, 2.2), o.y, o.y + 13, 0xffffff); spire(round(o.x, o.z, 2.6), o.y + 13, o.y + 16, hex); }
    for (const o of [K.hotelN, K.hotelS]) { const B = box(o.x, o.z, o.ry, 13, 8); wall(B, o.y - 4, o.y + 13, 0xfaf4e6); fan(B, o.y + 13, 0xf2ead8); fan(box(...fwd(o, 8.2 + 3), o.ry, 5.4, 2.7), o.y + 0.9, 0x35b3cc); }
    for (const [x, z, r, h] of STACKS) spire(round(x, z, r, 7), -2, h * 1.15, 0xb39f82);
    for (const [x, z, ry] of T.boats) { const f = [x, z]; fan(box(...f, ry, 1.6, 4.4), 1.4, 0xffffff); }
    for (const [k, x, y, z] of T.trees) spire(round(x, z, k === 0 ? 1 : 2.1, 5), y + 0.6, y + (k === 0 ? 9 : 6), [0x355c33, 0x3f6d35, 0x8a9a63, 0x5f8f3f, 0x6e9a45, 0x587f3c][k] || 0x4f8a3c);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh.name = 'cliff resort'; resort.add(mesh);
    const north = T.streets.find(s => s.n === 'coastN').p, south = T.streets.find(s => s.n === 'coastS').p, half = P => P[Math.floor(P.length / 2)];
    resort.userData.count = T.houses.length; resort.userData.km = T.streets.reduce((s, q) => s + q.length, 0) / 1000;
    resort.userData.labels = [['西岸度假城 Cliff resort', -1590, -30, 95], ['港灣 Harbour', -1560, 60, 12], ['大教堂山城 Cathedral hill', C.x, C.z, C.y + 55], ['白色崖村 White village', -1490, -400, 60], ['藍頂教堂 Blue dome', K.blue.x, K.blue.z, 45], ['磚教堂 Brick church', K.brick.x, K.brick.z, 60], ['風車 Windmills', -1545, -230, 50], ['要塞 Harbour fort', K.fort.x, K.fort.z, 20], ['海岸旅館 Cliff hotel', K.hotelS.x, K.hotelS.z, 62], ['北海灘 North cove', -1606, -522, 10], ['南海灘 South cove', -1600, 314, 10], ['北海岸路 Coast road', half(north)[0], half(north)[2], half(north)[1] + 12], ['南海岸路 Coast road', half(south)[0], half(south)[2], half(south)[1] + 12]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-039: the north-east city of ?tokyo=1 from the game's own plan (js/world2/tokyo): ground on an 8 m grid (shrine hill,
// quays), carriageways, pavements and crossings, canal, paddies, every building in its colour and height, the landmarks.
const tokyo = new THREE.Group(); world.add(tokyo);
{
    const P = planTokyo(), pos = [], cs = [], c = new THREE.Color(), TAU = Math.PI * 2, at = TOKYO.withTown(() => -9);
    const tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(c.r, c.g, c.b); } };
    const up = (R, y, hex) => { c.setHex(hex); const h = R.map(p => typeof y === 'function' ? y(p[0], p[1]) : y); for (let i = 1; i < R.length - 1; i++) tri([R[0][0], h[0], R[0][1]], [R[i][0], h[i], R[i][1]], [R[i + 1][0], h[i + 1], R[i + 1][1]]); };
    const wall = (R, y0, y1, hex) => R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.82 + 0.18 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]); tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); });
    const roof = (R, y0, y1, hex) => { const m = [0, 1].map(k => R.reduce((s, p) => s + p[k], 0) / R.length); R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.8 + 0.2 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [m[0], y1, m[1]]); }); };
    const round = (x, z, r, n = 12) => Array.from({ length: n }, (_, k) => [x + r * Math.sin(k / n * TAU), z + r * Math.cos(k / n * TAU)]), box = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    const bar = (p, q, r, hex) => { c.setHex(hex); const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, u = -(q[2] - p[2]) / l * r, v = (q[0] - p[0]) / l * r; tri([p[0] - u, p[1], p[2] - v], [q[0] - u, q[1], q[2] - v], [q[0] + u, q[1], q[2] + v]); tri([p[0] - u, p[1], p[2] - v], [q[0] + u, q[1], q[2] + v], [p[0] + u, p[1], p[2] + v]); };
    const S = 8, [x0, z0, x1, z1] = TOKYO.REGION;
    for (let x = x0; x < x1; x += S) for (let z = z0; z < z1; z += S) {
        const Q = [[x, z], [x + S, z], [x + S, z + S], [x, z + S]]; if (!Q.every(p => TOKYO.inside(...p))) continue;
        const h = Q.map(p => TOKYO.hillY(...p) > 5.5 ? at(...p) : TOKYO.plane(...p)); if (Math.max(...h) > 7.5) c.copy(colourOf(h[0])); else c.setHex(0xb9b7ae); tri([x, h[0], z], [x, h[3], z + S], [x + S, h[1], z]); tri([x + S, h[1], z], [x, h[3], z + S], [x + S, h[2], z + S]);
    }
    for (const q of TNET.WALKWAYS) up(q, (x, z) => TOKYO.plane(x, z) + 0.7, 0xcfc6b4);
    for (const q of TNET.ROADS) up(q, (x, z) => TOKYO.plane(x, z) + 1, 0x54575c);
    for (let q = 0; q < TNET.canal.len; q += 8) { const a = TNET.along(TNET.canal, q), b = TNET.along(TNET.canal, Math.min(TNET.canal.len, q + 8)), h = TNET.WATER.half, e = (o, k, m) => [o.x + o.nx * k * m, o.z + o.nz * k * m]; up([e(a, 1, h), e(b, 1, h), e(b, -1, h), e(a, -1, h)], TOKYO.plane(a.x, a.z) + 0.35, 0x3d8fb8); for (const k of [1, -1]) { up([e(a, k, h), e(b, k, h), e(b, k, 19), e(a, k, 19)], TOKYO.plane(a.x, a.z) + 0.6, 0xd8cdb8); const t = e(a, k, 12.5); if (!TNET.onRoad(...t, 2)) roof(round(...t, 2.6, 6), TOKYO.plane(a.x, a.z) + 2, TOKYO.plane(a.x, a.z) + 7, 0xf0a8c0); } }
    for (const f of P.fields) up(cornersOf(f), f.y + 0.7, [0x6f9c4a, 0x5f8f6a, 0x86a552][f.kind % 3]);
    for (const f of P.lots) up(cornersOf(f), f.y + 0.7, 0x86a86a);
    for (const h of P.houses) { const K = TOKYO_KITS[h.kit], R = cornersOf(h), col = K.cols[h.col % K.cols.length], tiled = h.f === 'old' || h.f === 'low'; wall(R, h.y - 1, h.y + h.h, col); if (tiled) roof(R, h.y + h.h, h.y + h.h + 2.2, h.f === 'old' ? 0x53595c : 0x7a5148); else up(R, h.y + h.h, 0xa8a69f); }
    const M = P.marks, big = tokyoUnits(P), wheel = TOKYO_WHEEL;
    for (const u of big) if (/railway/.test(u.id)) up(box(u.cx, u.cz, 6), u.y + 9, 0x3f7a58);
    { const o = M.tower, y = o.y, H = [[23, 0], [15, 30], [9, 90], [6, 150], [4, 200], [2, 260], [0.6, 306]]; for (let i = 1; i < H.length; i++) for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const [r, a] = H[i - 1], [s, b] = H[i], p = [o.x + sx * r, y + a, o.z + sz * r], q = [o.x + sx * s, y + b, o.z + sz * s]; for (let k = 0; k < 4; k++) { const m = t => p.map((v, j) => v + (q[j] - v) * t); bar(m(k / 4), m((k + 1) / 4), Math.max(0.8, r * 0.1), (i * 4 + k) % 2 ? 0xf4f2ee : 0xd8432f); } } const R = round(o.x, o.z, 13); wall(R, y + 146, y + 156, 0xf4f2ee); up(R, y + 156, 0xd8432f); }
    { const n = 24; for (let k = 0; k < n; k++) { const p = t => { const a = t / n * TAU, u = wheel.R * Math.sin(a); return [wheel.x + u * Math.cos(wheel.ry), M.wheel.y + wheel.hub + wheel.R * Math.cos(a), wheel.z - u * Math.sin(wheel.ry)]; }; bar(p(k), p(k + 1), 1.2, k % 2 ? 0xe8507a : 0xf4f2ee); bar([wheel.x, M.wheel.y + wheel.hub, wheel.z], p(k), 0.3, 0xf4f2ee); } }
    { const o = M.temple; for (let k = 0; k < 7; k++) { const r = 5 - k * 0.45, y = o.y + 2 + k * 4.6; wall(box(o.x, o.z, r), y, y + 3.2, 0x9c3327); roof(box(o.x, o.z, r + 2), y + 3.2, y + 5.4, 0x3f5550); } }
    { const o = TOKYO.HILL; wall(box(o.x, o.z - 4, 8), o.top, o.top + 6, 0xb9432f); roof(box(o.x, o.z - 4, 11), o.top + 6, o.top + 12, 0x3f5550); }
    { const { a, b, half } = TOKYO.PIER, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * half, (b[0] - a[0]) / l * half]; up([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 4.6, 0xa8835c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.name = 'tokyo'; tokyo.add(mesh);
    tokyo.userData.count = P.houses.length; tokyo.userData.km = TNET.streets.reduce((s, q) => s + q.len, 0) / 1000;
    tokyo.userData.labels = [['東京城 Tokyo', 1200, -1180, 190], ['霓虹十字區 Neon crossing', 830, -1270, 75], ['水岸高樓 Finance waterfront', 1390, -1430, 235], ['展望塔 Observation tower', M.tower.x, M.tower.z, 325], ['胡同老街 Old lanes', 760, -920, 45], ['電器街 Electric street', 1340, -920, 60], ['港口 Harbour', 1844, -1031, 45], ['摩天輪 Ferris wheel', wheel.x, wheel.z, 70], ['櫻花運河 Cherry canal', 1080, -1315, 40], ['神社山 Shrine hill', 950, -1860, 50]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-040: the west-coast city of ?west=1 from the game's own plan (js/world2/westcoast): ground on an 8 m grid with its hills,
// carriageways, pavements and crossings, every building in its colour and height, lots, piers, letters and observatory.
const west = new THREE.Group(); world.add(west);
{
    const P = planWest(), pos = [], cs = [], c = new THREE.Color(), TAU = Math.PI * 2, at = WEST.groundY;
    const tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(c.r, c.g, c.b); } };
    const up = (R, y, hex) => { c.setHex(hex); const h = R.map(p => typeof y === 'function' ? y(p[0], p[1]) : y); for (let i = 1; i < R.length - 1; i++) tri([R[0][0], h[0], R[0][1]], [R[i][0], h[i], R[i][1]], [R[i + 1][0], h[i + 1], R[i + 1][1]]); };
    const wall = (R, y0, y1, hex) => R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.82 + 0.18 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]); tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); });
    const roof = (R, y0, y1, hex) => { const m = [0, 1].map(k => R.reduce((s, p) => s + p[k], 0) / R.length); R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.8 + 0.2 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [m[0], y1, m[1]]); }); };
    const box = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], round = (x, z, r, n = 12) => Array.from({ length: n }, (_, k) => [x + r * Math.sin(k / n * TAU), z + r * Math.cos(k / n * TAU)]);
    const bar = (p, q, r, hex) => { c.setHex(hex); const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, u = -(q[2] - p[2]) / l * r, v = (q[0] - p[0]) / l * r; tri([p[0] - u, p[1], p[2] - v], [q[0] - u, q[1], q[2] - v], [q[0] + u, q[1], q[2] + v]); tri([p[0] - u, p[1], p[2] - v], [q[0] + u, q[1], q[2] + v], [p[0] + u, p[1], p[2] + v]); };
    const S = 8, [x0, z0, x1, z1] = WEST.REGION;
    for (let x = Math.floor(x0 / S) * S; x < x1; x += S) for (let z = Math.floor(z0 / S) * S; z < z1; z += S) {
        const Q = [[x, z], [x + S, z], [x + S, z + S], [x, z + S]]; if (!Q.every(p => WEST.inside(...p))) continue;
        const h = Q.map(p => at(...p)); c.setHex(WEST.onSand(x + 4, z + 4) ? 0xe8d6a8 : h[0] > 22 ? 0x9a9a58 : 0xa3ad72); tri([x, h[0], z], [x, h[3], z + S], [x + S, h[1], z]); tri([x + S, h[1], z], [x, h[3], z + S], [x + S, h[2], z + S]);
    }
    for (const q of WNET.WALKWAYS) up(q, (x, z) => at(x, z) + 0.7, 0xd6ccb8);
    for (const q of WNET.ROADS) up(q, (x, z) => at(x, z) + 1, 0x55575b);
    for (const f of P.lots) up(westCorners(f), (x, z) => at(x, z) + 0.8, 0xbcae94);
    for (const h of P.houses) { const K = WEST_KITS[h.kit], R = westCorners(h), col = K.cols[h.col % K.cols.length][0], tops = K.roofs || [0xa8a69f], top = tops[h.roof % tops.length], pitched = ['vict', 'bung', 'span', 'cott'].includes(h.f); wall(R, h.y + h.low - 1, h.y + h.h, col); if (pitched) roof(R, h.y + h.h, h.y + h.h + 2.6, top); else up(R, h.y + h.h, h.f === 'tower' ? 0x9aa0a4 : top); }
    const M = P.marks, wheel = WEST_WHEEL;
    for (const p of WEST.PIERS) { const n = [-p.t[1] * p.half, p.t[0] * p.half]; up([[p.a[0] + n[0], p.a[1] + n[1]], [p.b[0] + n[0], p.b[1] + n[1]], [p.b[0] - n[0], p.b[1] - n[1]], [p.a[0] - n[0], p.a[1] - n[1]]], WEST.pierY(p) + 0.4, 0xa8835c); }
    { const n = 24, y = WEST.pierY(WEST.PIERS[0]) + wheel.hub; for (let k = 0; k < n; k++) { const p = t => { const a = t / n * TAU, u = wheel.R * Math.sin(a); return [wheel.x + u * Math.cos(wheel.ry), y + wheel.R * Math.cos(a), wheel.z - u * Math.sin(wheel.ry)]; }; bar(p(k), p(k + 1), 1.2, k % 2 ? 0xe8b23c : 0x2f8f9a); bar([wheel.x, y, wheel.z], p(k), 0.3, 0xf4f2ee); } }
    { const o = M.letters, u = [Math.cos(o.ry), -Math.sin(o.ry)]; for (let k = 0; k < 8; k++) { const q = (k - 3.5) * o.w / 8, x = o.x + u[0] * q, z = o.z + u[1] * q, y = at(x, z), e = 3.2; wall([[x - u[0] * e, z - u[1] * e], [x + u[0] * e, z + u[1] * e], [x + u[0] * e + 0.6, z + u[1] * e + 0.6], [x - u[0] * e + 0.6, z - u[1] * e + 0.6]], y, y + 10, 0xffffff); } }
    { const o = M.observatory, z = o.z - o.d / 2; wall(westCorners({ ...o, l: 0, r: 0 }), o.y - 6, o.y + 9, 0xefe6d2); up(westCorners(o), o.y + 9, 0xd8cdb6); const R = round(o.x, z, 7.5); wall(R, o.y + 9, o.y + 13, 0xefe6d2); roof(R, o.y + 13, o.y + 20, 0x6f9a8c); }
    { const o = M.fountain, R = round(o.x, o.z - o.d / 2, 6); wall(R, o.y, o.y + 1.6, 0xe6dcc6); up(R, o.y + 1.6, 0x49a7c4); }
    { const o = M.market; wall(westCorners(o), o.y, o.y + 4, 0xb5643c); roof(westCorners(o), o.y + 4, o.y + 7, 0x5d7f86); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.name = 'west'; west.add(mesh);
    const spire = P.houses[0]; west.userData.count = P.houses.length; west.userData.km = WNET.streets.reduce((s, q) => s + q.len, 0) / 1000;
    west.userData.labels = [['金岸城 Golden Shore', 1450, 760, 150], ['尖塔 The spire', spire.x, spire.z, 255], ['山坡大字 SUNCREST', M.letters.x, M.letters.z, 70], ['天文台 Observatory', M.observatory.x, M.observatory.z, 85], ['噴泉廣場 Fountain square', M.fountain.x, M.fountain.z, 45], ['遊樂碼頭 Pleasure pier', wheel.x, wheel.z, 65], ['漁人碼頭 Wharf', M.market.x, M.market.z, 35], ['海灘 Beach', 2010, 1380, 30]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-051: Palm Harbour of ?east=1 from the game's own plan (js/world2/east): ground, streets, promenade, plots, pools, and every
// house and block as its volumes.
const east = new THREE.Group(); world.add(east);
{
    const P = planEast(), pos = [], cs = [], c = new THREE.Color(), at = EAST.groundY, tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(c.r, c.g, c.b); } };
    const up = (R, y, hex) => { c.setHex(hex); const h = R.map(p => typeof y === 'function' ? y(p[0], p[1]) : y); for (let i = 1; i < R.length - 1; i++) tri([R[0][0], h[0], R[0][1]], [R[i][0], h[i], R[i][1]], [R[i + 1][0], h[i + 1], R[i + 1][1]]); };
    const wall = (R, y0, y1, hex) => R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.84 + 0.16 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]); tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); });
    const roof = (R, y0, y1, hex) => { const m = [0, 1].map(k => R.reduce((s, p) => s + p[k], 0) / R.length); R.forEach((a, i) => { const b = R[(i + 1) % R.length]; c.setHex(hex).multiplyScalar(0.82 + 0.18 * Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]))); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [m[0], y1, m[1]]); }); };
    const S = 8, [x0, z0, x1, z1] = EAST.BOX; for (let x = Math.floor(x0 / S) * S; x < x1; x += S) for (let z = Math.floor(z0 / S) * S; z < z1; z += S) { const Q = [[x, z], [x + S, z], [x + S, z + S], [x, z + S]]; if (!Q.every(p => EAST.inside(...p))) continue; const h = Q.map(p => at(...p)); c.setHex(0x8fb060); tri([x, h[0], z], [x, h[3], z + S], [x + S, h[1], z]); tri([x + S, h[1], z], [x, h[3], z + S], [x + S, h[2], z + S]); }
    const on = (L, d, hex) => { for (const q of L) up(q, (x, z) => at(x, z) + d, hex); }; for (const h of P.houses) up(P.solid[h.id], (x, z) => at(x, z) + 0.6, h.f === 'mid' ? 0xcfc4ae : 0x7fb54e); on(ENET.WALKWAYS, 0.8, 0xd9cfba); on(ENET.PROMS, 0.8, 0xe6d3ae); on(ENET.ROADS, 1, 0x55575b); on(ENET.ISLANDS.map(o => o.P), 1.3, 0x5f9a48);
    for (const h of P.houses) {
        const C = Math.cos(h.ry), s = Math.sin(h.ry), R = (a, b, p, q) => [[a, q], [b, q], [b, p], [a, p]].map(([u, v]) => [h.x + u * C + v * s, h.z - u * s + v * C]), mid = h.f === 'mid', white = eastStyle(h) !== 'tiled', W = mid ? [0xf0dcb4, 0xf6ead2, 0xe8cfa8, 0xf4e2d0][h.col % 4] : white ? 0xf8f5ee : 0xf6e8cc;
        for (const v of h.V) { const r = R(v.x0, v.x1, v.z0, v.z1), y0 = v.y ? h.y + eastFloor(h, v.y) : h.y + h.low - 1, y1 = h.y + eastTop(h, v); wall(r, y0, y1, W); if (v.roof === 'hip' || v.roof === 'tiles' || v.roof === 'crown') roof(r, y1, y1 + 2.2, 0xc0785a); else if (v.roof === 'metal') roof(r, y1, y1 + 1.8, 0x66747f); else up(r, y1, v.roof === 'vault' || v.roof === 'sail' ? 0x8a9caa : v.roof === 'garden' ? 0x8fae6a : 0xd8cdb8); }
        if (h.pool) { const p = h.pool; up(R(p.u - p.hx - 1.6, p.u + p.hx + 1.6, p.v - p.hz - 1.6, p.v + p.hz + 1.6), p.y + 0.8, 0xeadcc0); up(R(p.u - p.hx, p.u + p.hx, p.v - p.hz, p.v + p.hz), p.y + 1, 0x3fb8d4); } for (const { q, y } of h.basins || []) up(R(...q), h.y + y + 0.9, 0x58b4cc);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); mesh.name = 'east'; east.add(mesh);
    east.userData.count = P.houses.length; east.userData.km = ENET.streets.reduce((s, q) => s + q.len, 0) / 1000;
    east.userData.labels = [['棕櫚港 Palm Harbour', 1560, 1960, 120], ['泳池豪宅區 Villa shore', 1330, 1830, 45], ['中層街區 Mid-rise blocks', 1520, 2130, 55], ['海濱大道 Palm Harbour Boulevard', 1800, 2110, 35]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
async function load(name) { if (!maps[name]) maps[name] = new Int16Array(await (await fetch(`./island_${name}.bin`)).arrayBuffer()); return maps[name]; }
// The towns these cities replace: their boxes and labels go while it is shown.
function hideOldTowns() { const box = towns.userData.box, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); const ids = Object.keys(TOWN_MAPS); let k = 0; towns.userData.list.forEach((t, i) => { const off = tokyo.visible && TOKYO.REPLACES.includes(ids[i]) || west.visible && WEST.REPLACES.includes(ids[i]) || forest.visible && FOREST.REPLACES.includes(ids[i]) || north.visible && NORTH.REPLACES.includes(ids[i]); towns.userData.labels[i].visible = !off; for (const b of t.map.buildings) { box.getMatrixAt(k, m); m.decompose(p, q, s); box.setMatrixAt(k++, m.compose(p, q, s.set(b[3], off ? 0.001 : 8, b[4]))); } }); box.instanceMatrix.needsUpdate = true; }
// T-045: the forest of ?forest=1 from the game's own plan (js/world2/forest): its roads, one tree of three, reservoir and dam.
const forest = new THREE.Group(); world.add(forest);
{
    const n = WEST.cut(TOKYO.cut(ROADS2, JUNCTIONS, DECKS)), t = bakeTerrain({ roads: n.roads, junctions: n.junctions }); TOKYO.dig(t, n.roads); WEST.dig(t, n.roads);
    const land = FOREST.dig(t, { flags: { cbd: true, tokyo: true, west: true }, TOKYO, WEST, net: n, decks: n.decks }), pos = [], cs = [], c = new THREE.Color(), tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(c.r, c.g, c.b); } };
    for (const r of land.net.roads) { const at = (q, s) => { const a = FNET.along(r, q), h = FNET.halfAt(r, q) * s; return [a.x + a.nx * h, FOREST.heightOn(r, q) + 1, a.z + a.nz * h]; }; for (let q = 0; q < r.len; q += 8) { const e = Math.min(r.len, q + 8); c.setHex(0x5a5c5f); tri(at(q, -1), at(e, -1), at(e, 1)); tri(at(q, -1), at(e, 1), at(q, 1)); c.setHex(0xe0b83a); const y = p => [p[0], p[1] + 0.4, p[2]]; tri(y(at(q, -0.07)), y(at(e, -0.07)), y(at(e, 0.07))); tri(y(at(q, -0.07)), y(at(e, 0.07)), y(at(q, 0.07))); } }
    c.setHex(0x3f86a8); for (let k = 0; k < 64; k++) { const p = i => { const [x, z] = FOREST.shoreAt(i / 64 * Math.PI * 2); return [x, RESERVOIR.level, z]; }; tri([RESERVOIR.x, RESERVOIR.level, RESERVOIR.z], p(k), p(k + 1)); }
    c.setHex(0xb9b7ae); { const L = FOREST.damLine(20); for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], y = FOREST.DAM_TOP; tri([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y - 14, b[1]]); tri([a[0], y, a[1]], [b[0], y - 14, b[1]], [a[0], y - 14, a[1]]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); forest.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    const it = forestTrees({ others: FOREST.cut(n, land.flags).roads.map(r => ({ half: r.half, pts: r.pts })), links: [] }); let v; while (!(v = it.next()).done); const T = v.value.list, count = Math.ceil(T.length / TREE / 3), cone = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial(), count), m = new THREE.Matrix4(); for (let i = 0; i < count; i++) { const k = i * 3 * TREE, kind = FOREST_KINDS[T[k + 7]][0], gold = /aspen|birch/.test(kind), h = (gold ? 16 : kind === 'fir' ? 12 : 25) * T[k + 3]; m.makeScale(gold ? 5 : 4.4, h, gold ? 5 : 4.4).setPosition(T[k], T[k + 1], T[k + 2]); cone.setMatrixAt(i, m); cone.setColorAt(i, c.setHex(gold ? 0xe0a52a : kind === 'pine' ? 0x5c7440 : 0x3c5a36)); } forest.add(cone);
    forest.userData.trees = T.length / TREE; forest.userData.km = land.net.roads.reduce((s, r) => s + r.len, 0) / 1000;
    forest.userData.labels = [['森林公路 Forest Highway', 1130, -10, 60], ['水庫 Reservoir', RESERVOIR.x, RESERVOIR.z, 45], ['水壩 Dam', 1240, 140, 40], ['山頂 Summit', SUMMIT.x, SUMMIT.z, 110], ['東門 East Gate', 532, -305, 40]].map(([n, x, z, h]) => { label(n, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-046: the north coast of ?north=1 from the game's own plan (js/world2/north): quay, containers, cranes, ship, new roads.
const north = new THREE.Group(); world.add(north);
{
    const n = { roads: ROADS2, junctions: JUNCTIONS, decks: DECKS }; NORTH.dig(bakeTerrain(n), { net: n, flags: {} });
    const P = planNorth(), pos = [], cs = [], c = new THREE.Color(), tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(c.r, c.g, c.b); } }, quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); }, { x0, x1, face, back, level } = PORT;
    c.setHex(0xa9a69c); quad([x0, level + 0.6, face], [x1, level + 0.6, face], [x1, level + 0.6, back], [x0, level + 0.6, back]); c.setHex(0x7d7a72); quad([x0, level, face], [x1, level, face], [x1, -9, face], [x0, -9, face]);
    for (const L of NORTH.land.net.roads) { const at = (q, s, up = 1) => { const a = northAlong(L, q), x = a.x + a.nx * s, z = a.z + a.nz * s, i = Math.min(L.n - 1, Math.floor(q / L.len * L.n)); return [x, L.y[i] + up, z]; }; for (let q = 0; q < L.len; q += 8) { const e = Math.min(L.len, q + 8); c.setHex(0x4a4c50); quad(at(q, -L.half), at(e, -L.half), at(e, L.half), at(q, L.half)); c.setHex(0xe0b83a); quad(at(q, -0.6, 1.4), at(e, -0.6, 1.4), at(e, 0.6, 1.4), at(q, 0.6, 1.4)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); north.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    const B = [], add = (x, y, z, w, h, d, hex) => B.push([x, y, z, w, h, d, hex]), RED = 0xc4392c, YELLOW = 0xe2a81f, BOXES = [0x8f2f2f, 0x2c6b4f, 0x2f5c9a, 0xd07a2a, 0xe6e3d8, 0x3f8f94];
    P.boxes.forEach(([x, y, z, , livery]) => add(x, y + 1.3, z, 12.2, 2.6, 2.44, BOXES[livery % BOXES.length])); add(SHIP.x + SHIP.L / 2, SHIP.D / 2 - 2, SHIP.z, SHIP.L * 0.96, SHIP.D + 4, SHIP.B * 2, 0x24344a); add(SHIP.x + SHIP.L - 28, SHIP.D + 14, SHIP.z, 14, 28, SHIP.B * 1.8, 0xf0efe8); add(TUG.x, 3, TUG.z, 28, 6, 9, 0x26282c);
    for (const k of CRANES) { for (const s of [-1, 1]) for (const z of [face + 5, face + 30]) add(k.x + s * 8, level + 19, z, 1.8, 38, 1.8, RED); add(k.x, level + 39, face - 8, 7, 3, 86, RED); } for (const k of GANTRIES) { const [x, z] = [k.x, k.z]; for (const s of [-1, 1]) add(x, level + 9, z + s * 11, 9, 18, 1.5, YELLOW); add(x, level + 18.5, z, 4, 2, 24, YELLOW); }
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), B.length), m = new THREE.Matrix4(); B.forEach(([x, y, z, w, h, d, hex], i) => { m.makeScale(w, h, d).setPosition(x, y, z); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHex(hex)); }); north.add(mesh);
    north.userData.count = B.length; north.userData.km = NORTH.land.net.roads.reduce((s, L) => s + L.len, 0) / 1000;
    north.userData.labels = [['北岸港口 North Port', 170, -2030, 70], ['貨輪 Skua Express', 150, -2104, 60], ['港口幹道 Port Road', -100, -1990, 40], ['北岸三岔路 Knoll junction', -560, -1650, 40]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-050 stage 2: the uptown quarter, its vineyards and the brook park of ?uptown=1, drawn by uptown.js.
const uptown = new THREE.Group(); world.add(uptown);
{
    const w = new Worker(new URL('./uptown.js', import.meta.url), { type: 'module' }), r = await new Promise((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = e => no(Error(e.message || 'uptown.js')); }).catch(e => { console.error('uptown', e); return null; }); w.terminate();
    if (r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.cs, 3)); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.name = 'uptown'; uptown.add(mesh); Object.assign(uptown.userData, { houses: r.houses, villas: r.villas, vines: r.vines }); }
    uptown.userData.labels = [['上城區 Uptown', -640, 1010, 60], ['大教堂廣場 Minster', -606, 853, 75], ['蒙克萊酒莊 Montclair', -860, 1090, 80], ['葡萄園 Vineyards', -800, 900, 60], ['河谷公園 Brook Park', -690, 470, 30]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-059 stage A: the northwest desert of ?desert=1 with its canyon, roads and four gateways, drawn by desert.js.
const desert = new THREE.Group(); world.add(desert);
{
    const w = new Worker(new URL('./desert.js', import.meta.url), { type: 'module' }), r = await new Promise((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = e => no(Error(e.message || 'desert.js')); }).catch(e => { console.error('desert', e); return null; }); w.terminate();
    if (r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.cs, 3)); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.name = 'desert'; desert.add(mesh); desert.userData.km = r.km;
        const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(r.things, 3)); b.setAttribute('color', new THREE.BufferAttribute(r.tones, 3)); const things = desert.userData.places = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); things.name = 'desert places'; desert.add(things); desert.userData.count = r.count; }
    desert.userData.labels = [['西北沙漠 Dust Creek Desert', -520, -1130, 120], ['紅岩峽谷 Red Canyon', -900, -1255, 78], ['天然拱門 Stone Arch', -588, -1264, 62], ['平頂山觀景路 Mesa Overlook', -620, -1080, 75], ['塵溪鎮主街 Dust Creek Main Street', -430, -1514, 34], ['羅西餐館 Rosie’s Diner', -326, -1535, 20], ['加油站 Dusty Fuel', -230, -1530, 22], ['海市蜃樓旅館 Mirage Motel', -133, -1535, 26], ['水塔 Water Tower', -610, -1500, 34], ['露營地 Camp', 104, -1484, 18], ['廢車場 Junkyard', 249, -1500, 22], ['汽車電影院 Starlite Drive-In', -398, -1070, 34], ['廢棄礦坑 Old Mine', -699, -1018, 34], ['牧場 Ranch', -975, -998, 26], ['風車 Wind Turbines', -214, -1408, 78], ['沙漠南口 South Gate', -120, -905, 24], ['新町隧道 Shinmachi Tunnel', 309, -1370, 42], ['鹽灘 Salt Flat', 74, -1563, 30], ['紅門 Red Gate', -1340, -1190, 62], ['海景停車處 Ocean View', -1434, -1096, 26]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-057 stage A: the autumn mountain of ?hill=1 with its road, red bridge and waterfall, drawn by hill.js.
const hill = new THREE.Group(); world.add(hill);
{
    const w = new Worker(new URL('./hill.js', import.meta.url), { type: 'module' }), r = await new Promise((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = e => no(Error(e.message || 'hill.js')); }).catch(e => { console.error('hill', e); return null; }); w.terminate();
    if (r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.cs, 3)); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.name = 'hill'; hill.add(mesh); Object.assign(hill.userData, { km: r.km, trees: r.trees }); }
    hill.userData.labels = [['秋色山 Autumn Mountain', -1300, 900, 300], ['盤山公路 Mountain Road', -1000, 620, 150], ['瀑布落海 Sea Falls', -1356, 1225, 120], ['紅拱橋 Red Arch Bridge', -1337, 1119, 275], ['秋嶺城堡 Crest Castle', -1388, 1075, 335], ['纜車山頂站 Cable top', -1405, 925, 272], ['纜車海港站 Cable car', -1327, 425, 82], ['山城入口 Town Gate', -1308, 404, 66], ['葡萄園入口 Vineyard Gate', -920, 1121, 56]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-060 stage A: Starlight Park of ?park=1, drawn by park.js.
const park = new THREE.Group(); world.add(park);
{
    const w = new Worker(new URL('./park.js', import.meta.url), { type: 'module' }), r = await new Promise((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = e => no(Error(e.message || 'park.js')); }).catch(e => { console.error('park', e); return null; }); w.terminate();
    if (r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.cs, 3)); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.name = 'park'; park.add(mesh); Object.assign(park.userData, { items: r.items, trees: r.trees, rides: r.rides, small: r.small, food: r.food }); }
    // T-060 stage B: the places where one gets on (gold rings), and the two big wheels of the other cities.
    park.userData.labels = [...(r?.rides || []).map(([t, x, z, h]) => ['搭乘 ' + t, x, z, h]), ...(r?.plays || []), ['搭乘 海濱摩天輪 Seaside Wheel', 2125, 1152, 75], ['搭乘 港灣大摩天輪 Harbour Wheel', 1985, -792, 125], ['星光樂園 Starlight Park', -110, 1610, 95], ['星光城堡 Starlight Castle', -111, 1628, 90], ['夜間花車遊行 Night Parade', -106, 1525, 45], ['夜間煙火 Fireworks', -111, 1716, 130], ['大門・停車場 Main Gate', -100, 1400, 60], ['摩天輪 Starlight Wheel', 230, 1668, 125], ['雲霄飛車 Comet Tail', -180, 1935, 120], ['木造飛車 Wooden Coaster', 160, 2110, 55], ['卡丁車場 Speedway', -500, 1735, 40], ['水上樂園 Splash Lagoon', -385, 1920, 45], ['旋轉木馬 Carousel', -262, 1580, 35], ['自由落體塔 Drop Tower', -330, 1750, 110], ['鬼屋 Haunted Mansion', -84, 2160, 55], ['激流滑水道 Log Flume', 186, 1870, 50], ['樂園飯店 Park Hotel', 214, 1558, 65], ['海盜船 Pirate Ship', 335, 1880, 50], ['露天劇場 Amphitheatre', 344, 1768, 35], ['樹籬迷宮 Hedge Maze', -568, 1595, 25], ['童話大樹 Storybook Tree', -345, 1508, 42], ['起跑塔 Start Tower', -383, 1722, 42], ['瀑布岩 Lagoon Falls', -362, 1867, 38], ['紅岩礦車山 Red Rock Mine', 8, 2090, 48], ['激流勇進 Timber Flume', 154, 1757, 40], ['礦車站 Canyon Gold', -27, 2097, 30], ['銀色尖塔 Chrome Spire', 286, 1818, 66], ['玻璃花房 Glass House', 112, 1702, 32]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
// T-057 stage C: the halls inside the castle (?palace=1), drawn by palace.js the first time they are asked for.
const palace = new THREE.Group(); palace.userData.labels = []; palace.userData.base = 0; world.add(palace);
async function openPalace() {
    const box = document.getElementById('palace'); if (box.checked && !palace.userData.asked) { palace.userData.asked = true; const w = new Worker(new URL('./palace.js', import.meta.url), { type: 'module' }), r = await new Promise((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = e => no(Error(e.message || 'palace.js')); }).catch(e => { console.error('palace', e); return null; }); w.terminate(); if (!r) return;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.cs, 3)); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); mesh.name = 'palace'; palace.add(mesh); palace.userData.labels = r.names.map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); Object.assign(l.userData, { h, base: r.base, true: true }); return l; }); palace.userData.base = r.base; applyEx(); Object.assign(window.__preview, { palaceRooms: r.rooms, palaceTriangles: r.triangles }); }
    if (palace.userData.shown !== box.checked) { palace.userData.shown = box.checked; await setMap(maps.name); }
}
// T-052 stage 2: the other beaches of ?shores=1 from the game's own shore (js/world2/coast/ring.js): the sand between the land and
// the water, and the line where the waves break; at Palm Harbour only that line, there are rocks.
const shores = new THREE.Group(); world.add(shores);
{
    const pos = [], cs = [], c = new THREE.Color(), SAND = 0xe8d3a4, WET = 0xc2a878, FOAM = 0xffffff; let sand = 0;
    for (const s of SHORE.STRANDS) {
        const bands = [...(s.sand === false || s.id.startsWith('palm') ? [] : [[a => -SHORE.wideAt(a), () => -5, SAND, 2.2, 1.2], [() => -5, () => 1, WET, 1.2, 0.5]]), [() => 9, () => 11.5, FOAM, 0.6, 0.6]];
        for (const [s0, s1, hex, y0, y1] of bands) for (let a = s.a0; a < s.a1; a += 8) { const b = Math.min(s.a1, a + 8), P = [[s0(a), a, y0], [s1(a), a, y1], [s1(b), b, y1], [s0(b), b, y0]].map(([q, u, y]) => { const p = SHORE.place(q, u, [0, 0]); return [p[0], y, p[1]]; }); if (hex === SAND) sand += (s1(a) - s0(a)) * (b - a); c.setHex(hex); for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...P[k]); cs.push(c.r, c.g, c.b); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); mesh.name = 'shores'; shores.add(mesh); Object.assign(shores.userData, { beaches: SHORE.STRANDS.length, sand: Math.round(sand) });
    shores.userData.labels = [['東北海灘 North-east beach', 900, -2045, 25], ['東海灘 East beach', 2100, -300, 25], ['東南海灘 South-east beach', 2150, 600, 25], ['南海灘 South beach', -190, 2215, 25], ['西北海灘 North-west beach', -580, -2010, 25], ['海灣城沙灘 Bay City beach', 880, 2265, 20], ['棕櫚港外海 Palm Harbour surf', 1800, 2290, 15]].map(([t, x, z, h]) => { label(t, x, 0, z); const l = labels.children.at(-1); l.userData.h = h; return l; });
}
async function setMap(name) { let a = await load(name === 'river' && document.getElementById('old').checked ? 'oldtown' : name); const city = document.getElementById('bay').checked;
  if (city) { a = a.slice(); for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * G.step, z = G.z0 + j * G.step, k = j * G.nx + i; if (x > 330 && x < 1470 && z > 1790 && z < 2480) a[k] = Math.round(bayLand(x, z, a[k] / 10) * 10); } }
  if (resort.visible = document.getElementById('resort').checked) { const was = await load('s2e2'), now = await load('resort'); a = a.slice(); for (let k = 0; k < a.length; k++) { const x = G.x0 + k % G.nx * G.step, z = G.z0 + Math.floor(k / G.nx) * G.step; if ([-24, 24].every(d => inResort(x + d, z) && inResort(x, z + d))) a[k] = -400; else if (now[k] !== was[k]) a[k] = now[k]; } }
  if (resort.visible && highway) {
      for (const [x,y,z] of highway.p) {
          const i = Math.round((x-G.x0)/G.step), j = Math.round((z-G.z0)/G.step);
          for (let u = i-1; u <= i+1; u++) for (let v = j-1; v <= j+1; v++) {
              const k = v*G.nx+u;
              a[k] = Math.min(a[k],Math.floor(10*y)-6);
          }
      }
  }
  if (tokyo.visible = document.getElementById('tokyo').checked) { const was = await load('s2e2'), now = await load('tokyo'); a = a.slice(); for (let k = 0; k < a.length; k++) { const x = G.x0 + k % G.nx * G.step, z = G.z0 + Math.floor(k / G.nx) * G.step; if (x > 380 && x < 2140 && z > -1920 && z < -520 && [-24, 24].every(d => TOKYO.inside(x + d, z) && TOKYO.inside(x, z + d))) a[k] = -20; else if (now[k] !== was[k]) a[k] = now[k]; } }
  if (west.visible = document.getElementById('west').checked) { const was = await load('s2e2'), now = await load('west'), [bx, bz, ex, ez] = WEST.REGION; a = a.slice(); for (let k = 0; k < a.length; k++) { const x = G.x0 + k % G.nx * G.step, z = G.z0 + Math.floor(k / G.nx) * G.step; if (x > bx && x < ex && z > bz && z < ez && [-24, 24].every(d => WEST.inside(x + d, z) && WEST.inside(x, z + d))) a[k] = now[k] - 25; else if (now[k] !== was[k]) a[k] = now[k]; } }
  if (forest.visible = document.getElementById('forest').checked) { const now = await load('forest'); a = a.slice(); for (let k = 0; k < a.length; k++) { const x = G.x0 + k % G.nx * G.step, z = G.z0 + Math.floor(k / G.nx) * G.step; if (FOREST.maskAt(x, z) > 0) a[k] = now[k]; } } for (const l of forest.userData.labels) l.visible = forest.visible;
  if (north.visible = document.getElementById('north').checked) { const was = await load('s2e2'), now = await load('north'); a = a.slice(); for (let k = 0; k < a.length; k++) if (now[k] !== was[k]) a[k] = now[k]; } for (const l of north.userData.labels) l.visible = north.visible;
  if (east.visible = document.getElementById('east').checked) { const was = await load('s2e2'), now = await load('east'); a = a.slice(); for (let k = 0; k < a.length; k++) { const x = G.x0 + k % G.nx * G.step, z = G.z0 + Math.floor(k / G.nx) * G.step; if (z > 1600 && [-20, 0, 20].every(d => EAST.inside(x + d, z) && EAST.inside(x, z + d))) a[k] = now[k] - 25; else if (now[k] !== was[k]) a[k] = now[k]; } } for (const l of east.userData.labels) l.visible = east.visible;
  { const on = document.getElementById('grow').checked; if (on) { const was = await load('s2e2'), now = await load('grow'); a = a.slice(); for (let k = 0; k < a.length; k++) if (now[k] !== was[k]) a[k] = now[k]; } cbd.userData.grow.visible = on; cbd.userData.plain.visible = !on; for (const l of cbd.userData.growLabels) l.visible = on && cbd.visible; }
  { const on = uptown.visible = document.getElementById('uptown').checked; if (on) { const was = await load('s2e2'), now = await load('uptown'); a = a.slice(); for (let k = 0; k < a.length; k++) if (now[k] !== was[k]) a[k] = now[k]; } for (const l of uptown.userData.labels) l.visible = on; }
  // The coarse map keeps below the finer ground of desert.js and hill.js.
  { const on = desert.visible = document.getElementById('desert').checked; if (desert.userData.places) desert.userData.places.visible = document.getElementById('places').checked; if (on) { const was = await load('s2e2'), now = await load('desert'), own = k => now[k] !== was[k], ring = [-G.nx - 1, -G.nx, -G.nx + 1, -1, 0, 1, G.nx - 1, G.nx, G.nx + 1]; a = a.slice(); for (let k = G.nx + 1; k < a.length - G.nx - 1; k++) if (own(k)) a[k] = ring.every(d => own(k + d)) ? Math.min(...ring.map(d => now[k + d])) - 25 : now[k]; } for (const l of desert.userData.labels) l.visible = on; }
  { const on = hill.visible = document.getElementById('hill').checked; if (on) { const was = await load('s2e2'), now = await load('hill'), own = k => now[k] !== was[k], ring = [-G.nx - 1, -G.nx, -G.nx + 1, -1, 0, 1, G.nx - 1, G.nx, G.nx + 1]; a = a.slice(); for (let k = G.nx + 1; k < a.length - G.nx - 1; k++) if (own(k)) a[k] = ring.every(d => own(k + d)) ? Math.min(...ring.map(d => now[k + d])) - 15 : now[k]; } for (const l of hill.userData.labels) l.visible = on; palace.visible = on && document.getElementById('palace').checked; for (const l of palace.userData.labels) l.visible = palace.visible; }
  { const on = park.visible = document.getElementById('park').checked; if (on) { const was = await load('s2e2'), now = await load('park'), own = k => now[k] !== was[k], ring = [-G.nx - 1, -G.nx, -G.nx + 1, -1, 0, 1, G.nx - 1, G.nx, G.nx + 1]; a = a.slice(); for (let k = G.nx + 1; k < a.length - G.nx - 1; k++) if (own(k)) a[k] = ring.every(d => own(k + d)) ? Math.min(...ring.map(d => now[k + d])) - 15 : now[k]; } for (const l of park.userData.labels) l.visible = on; }
  for (const l of tokyo.userData.labels) l.visible = tokyo.visible; for (const l of west.userData.labels) l.visible = west.visible; hideOldTowns();
  for (const l of resort.userData.labels) l.visible = resort.visible;
  shores.visible = document.getElementById('shores').checked; for (const l of shores.userData.labels) l.visible = shores.visible;
  maps.name = name; showBay(city); maps.cur = a; build(a); riverY(); townY(); cbdY(); great.visible = name === 'river'; oldTown.visible = great.visible && document.getElementById('old').checked; for (const l of great.userData.labels) l.visible = great.visible; for (const l of oldTown.userData.labels) l.visible = oldTown.visible; document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === name)); }
const V = { top: [[-700, 6600, 6000], [550, 0, 250]], sol: [[650, 420, 450], [1450, 60, -420]], river: [[1500, 480, 800], [2150, 20, -20]], bay: [[2100, 320, 900], [2480, 0, 300]], ridge: [[-300, 700, -1000], [500, 30, -2150]], beach: [[2250, 160, -480], [2650, 0, -800]],
    baycity: [[1330, 520, 2960], [880, 60, 2060]], baylake: [[1010, 130, 2330], [900, 60, 2010]], baycanal: [[560, 190, 2330], [905, 20, 2130]],
    highway: [[-1775, 115, 1040], [-1589, 38, 855]], resort: [[-2150, 420, 60], [-1450, 30, -40]], resorthill: [[-1720, 230, 420], [-1420, 90, 260]], resortwhite: [[-1840, 210, -330], [-1500, 70, -400]],
    tokyo: [[330, 1150, 60], [1240, 120, -1240]], tokyotower: [[1990, 560, -2080], [1570, 330, -1660]], tokyocanal: [[2160, 330, -780], [1460, 40, -1090]], tokyoharbour: [[2330, 420, -1120], [1880, 30, -960]],
    west: [[2700, 900, 2150], [1330, 40, 900]], westdown: [[1660, 420, 1330], [1200, 90, 860]], westbeach: [[2420, 240, 1720], [1960, 10, 1200]], westhills: [[1120, 330, 980], [690, 60, 560]], westwharf: [[2180, 200, 250], [1860, 10, 520]],
    forest: [[1250, 900, 1150], [1130, 20, -60]], reservoir: [[1330, 420, 560], [1100, 12, 190]], summit: [[880, 420, -40], [1225, 90, -430]],
    north: [[620, 420, -2560], [150, 10, -2010]], northquay: [[420, 90, -2230], [150, 20, -2070]], northknoll: [[-420, 260, -1380], [-600, 10, -1660]],
    towns: [[1150, 3600, 2400], [1150, 0, 300]], cbd: [[-180, 1500, 1100], [-220, 60, -240]], greatriver: [[-560, 330, 860], [-60, 0, 450]], weir: [[-430, 150, 560], [-600, 0, 430]], oldtown: [[-92, 460, 330], [-92, 20, 830]], marketpark: [[182, 190, 760], [182, 20, 985]],
    east: [[1980, 520, 2760], [1560, 10, 1990]], eastvillas: [[1420, 190, 2060], [1330, 10, 1800]], eastblocks: [[1500, 230, 2480], [1530, 10, 2110]], eastshore: [[2060, 150, 2250], [1780, 5, 2060]],
    grow: [[-560, 420, 330], [-960, 10, -230]], stadium: [[-790, 190, -90], [-973, 8, -280]], westpark: [[-1010, 170, 330], [-1120, 10, -80]], marketsquare: [[-800, 150, 170], [-900, 8, 10]],
    uptown: [[-250, 560, 1330], [-690, 40, 880]], minster: [[-440, 330, 1010], [-625, 60, 850]], montclair: [[-690, 330, 1230], [-862, 120, 1085]], vineyards: [[-560, 430, 1090], [-830, 110, 960]], brookpark: [[-470, 260, 640], [-700, 10, 460]],
    starlight: [[-110, 700, 1000], [-110, 20, 1780]], parkcastle: [[-30, 150, 1400], [-111, 45, 1628]], parkparade: [[-104, 105, 1478], [-104, 5, 1535]], parkmine: [[-60, 170, 1930], [8, 45, 2095]], parkflume: [[110, 110, 1640], [160, 10, 1800]], parkgate: [[-60, 90, 1270], [-100, 30, 1440]], parkwheel: [[60, 130, 1560], [230, 60, 1668]], parkcoaster: [[-420, 190, 1780], [-170, 60, 1900]], parkwater: [[-620, 150, 2060], [-385, 15, 1910]], parkwest: [[330, 180, 2330], [80, 25, 2110]], parkrides: [[-100, 420, 1380], [-90, 10, 1760]], parkplaza: [[-20, 120, 1830], [-160, 10, 1690]], parkkart: [[-360, 150, 1560], [-500, 12, 1710]], parkplay: [[-100, 330, 1360], [-90, 10, 1720]], parkgames: [[-112, 130, 1360], [-112, 8, 1492]], parkmanor: [[-75, 75, 2040], [-84, 20, 2150]], parkphoto: [[-118, 110, 1460], [-118, 10, 1590]], wheelsea: [[2010, 70, 1290], [2125, 30, 1152]], wheelharbour: [[1800, 90, -640], [1985, 50, -792]], desert: [[-480, 900, -120], [-480, 20, -1330]], desertcanyon: [[-250, 420, -1230], [-760, 60, -1290]], desertarch: [[-500, 170, -1180], [-588, 60, -1264]], desertsouth: [[-20, 190, -700], [-130, 10, -960]], deserttunnel: [[470, 190, -1230], [300, 30, -1375]], desertport: [[190, 230, -1790], [70, 30, -1580]], desertcoast: [[-1590, 230, -1060], [-1360, 50, -1190]], desertview: [[-1570, 120, -1010], [-1428, 14, -1100]], desertcape: [[-820, 190, -1650], [-712, 40, -1520]], desertmain: [[-590, 70, -1440], [-430, 22, -1516]], desertmotel: [[-60, 75, -1440], [-160, 22, -1530]], desertjunk: [[330, 80, -1440], [240, 16, -1506]], desertdrivein: [[-330, 62, -985], [-398, 14, -1066]], desertmine: [[-610, 70, -950], [-699, 20, -1024]],
    hill: [[-1750, 1350, 2300], [-1230, 260, 900]], hillroad: [[-420, 1000, 120], [-1130, 260, 760]], hillfalls: [[-1560, 420, 1960], [-1340, 330, 1180]], hillbridge: [[-1400, 760, 1290], [-1337, 590, 1105]], hillcastle: [[-1540, 900, 600], [-1392, 700, 1040]], hillhalls: [[-1452, 985, 985], [-1391, 872, 1070]], hillcable: [[-1120, 330, 230], [-1345, 270, 560]], hilltown: [[-1370, 400, 250], [-1306, 190, 385]], hillvines: [[-800, 300, 1230], [-905, 150, 1135]],
    shoreRN: [[-1790, 90, -600], [-1590, 5, -530]], shoreRS: [[-1790, 90, 390], [-1590, 5, 310]], shoreBay: [[880, 260, 2720], [880, 5, 2260]], shoreNE: [[900, 330, -2560], [900, 5, -2030]], shoreE: [[2560, 330, -300], [2060, 5, -300]], shoreES: [[2640, 280, 560], [2110, 5, 600]], shoreS: [[-240, 360, 2780], [-190, 5, 2190]], shoreNW: [[-760, 360, -2580], [-570, 5, -1990]], shorePalm: [[2250, 280, 2560], [1850, 5, 2130]],
    park: [[-470, 640, -100], [-420, 0, -220]], mansions: [[560, 260, -120], [290, 0, -400]], terraces: [[-430, 200, -500], [-420, 0, -700]], founders: [[180, 200, -330], [180, 0, -462]], square: [[-300, 330, -60], [-300, 20, -340]] };
document.getElementById('highway').hidden = !highway;
function go(k) { controls.lookFrom(new THREE.Vector3(...V[k][0]), new THREE.Vector3(...V[k][1])); }
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMap(b.dataset.m));
document.getElementById('palace').onchange = openPalace;
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (b.dataset.v === 'hillhalls') { for (const id of ['hill', 'palace']) document.getElementById(id).checked = true; openPalace(); } go(b.dataset.v); });
document.getElementById('lab').onchange = e => labels.visible = e.target.checked;
document.getElementById('ex').onchange = applyEx;
document.getElementById('cbd').onchange = e => { cbd.visible = cbd.userData.label.visible = e.target.checked; for (const l of cbd.userData.places) l.visible = e.target.checked; for (const l of cbd.userData.growLabels) l.visible = e.target.checked && cbd.userData.grow.visible; };
document.getElementById('bay').onchange = document.getElementById('old').onchange = document.getElementById('resort').onchange = document.getElementById('tokyo').onchange = document.getElementById('west').onchange = document.getElementById('forest').onchange = document.getElementById('north').onchange = document.getElementById('grow').onchange = document.getElementById('east').onchange = document.getElementById('uptown').onchange = document.getElementById('hill').onchange = document.getElementById('desert').onchange = document.getElementById('places').onchange = document.getElementById('park').onchange = document.getElementById('shores').onchange = () => setMap(maps.name);
document.getElementById('towns').onchange = e => { towns.visible = e.target.checked; };
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
await setMap('river'); go('top');
(function loop() { renderer.render(scene, camera); requestAnimationFrame(loop); })();
window.__preview = { desertPlaces: desert.userData.count, parkItems: park.userData.items, parkTrees: park.userData.trees, parkRides: park.userData.rides?.length, parkSmallRides: park.userData.small, beaches: shores.userData.beaches, sandM2: shores.userData.sand, eastHouses: east.userData.count, eastKm: +east.userData.km.toFixed(2), portThings: north.userData.count, portKm: +north.userData.km.toFixed(2), setMap, go, ready: true, towns: towns.userData.list.length, townBuildings: towns.userData.box.count, cbdBuildings: cbd.userData.count, growBuildings: cbd.userData.growBuildings, bayBuildings: bay.userData.count, places: cbd.userData.places.length, river: great.userData.labels.length, oldTownHouses: oldTown.userData.houses, uptownHouses: uptown.userData.houses, uptownVines: uptown.userData.vines, resortHouses: resort.userData.count, resortKm: +resort.userData.km.toFixed(2), tokyoHouses: tokyo.userData.count, tokyoKm: +tokyo.userData.km.toFixed(2), westHouses: west.userData.count, westKm: +west.userData.km.toFixed(2), hillKm: +(hill.userData.km ?? 0).toFixed(2), desertKm: +(desert.userData.km ?? 0).toFixed(2), hillTrees: hill.userData.trees, forestTrees: forest.userData.trees, forestKm: +forest.userData.km.toFixed(2) };
