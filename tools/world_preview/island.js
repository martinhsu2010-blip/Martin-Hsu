import * as THREE from 'three';
import { Orbit } from './orbit.js';
import { MAPS as TOWN_MAPS } from '../../js/world2/towns/maps.js';
import { CBD } from '../../js/world2/cbd/plan.js';
import { CITY, planCity } from '../../js/world2/cbd/city.js';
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
function applyEx() { world.scale.y = EXAG(); water.position.y = 0.25 * EXAG(); labels.position.y = 0; for (const s of labels.children) s.position.y = s.userData.h * EXAG() + 60; }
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
for (const t of towns.userData.list) { label(t.name, t.hub[0], 0, t.hub[1]); labels.children.at(-1).userData.h = 30; }
// T-032 L3a-2: the whole ?cbd=1 downtown at its real size, from the game's own plan (cbd/city.js):
// street, pavement, park and field surfaces, country roads and every building tier in its colour.
const cbd = new THREE.Group(); world.add(cbd);
{
    const plan = planCity(), pos = [], cs = [], c = new THREE.Color();
    const top = (poly, y, hex) => { c.setHex(hex); for (let k = 1; k < poly.length - 1; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) { pos.push(p[0], y, p[1]); cs.push(c.r, c.g, c.b); } };
    const wall = (a, b, y0, y1, hex, f) => { c.setHex(hex).multiplyScalar(f); for (const [p, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) { pos.push(p[0], y, p[1]); cs.push(c.r, c.g, c.b); } };
    for (const [x, z, hx, hz, , hex] of plan.plots) top([[x - hx, z + hz], [x + hx, z + hz], [x + hx, z - hz], [x - hx, z - hz]], 1, hex);
    for (const p of [...plan.asphalt, ...plan.lanes]) top(p, 1.2, 0x55585c);
    for (const r of plan.roads) for (let i = 1; i < r.path.length; i++) { const [a, b] = [r.path[i - 1], r.path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 4, (b[0] - a[0]) / l * 4]; top([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 1.2, 0x55585c); }
    const tone = { lawn: 0x78a552, water: 0x4f86a0, plaza: 0xe8d9b8, court: 0xd9cdb8, path: 0xd9c9a4 }, Q = CITY.quay;
    for (const q of plan.cells) for (const d of q.decks) top(d.poly, 1.6, tone[d.m] || 0xcfc8ba);
    top([[Q.x0, Q.z1], [Q.x1, Q.z1], [Q.x1, Q.z0], [Q.x0, Q.z0]], 1.6, 0xe6d8bc);
    for (const b of plan.buildings) for (const t of b.tiers) { const hex = b.glass || b.wall[1]; for (const r of t.runs) wall(r.a, r.b, t.y0, t.y1, hex, 0.8 + 0.2 * r.n[1]); top(t.poly, t.y1, b.roof || 0xb9b4aa); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.name = 'downtown';
    cbd.add(mesh); cbd.userData.count = plan.buildings.length;
    label('市中心 Downtown', CITY.core[0], 0, CITY.core[1]); labels.children.at(-1).userData.h = 230; cbd.userData.label = labels.children.at(-1);
}
function cbdY() { const [x, z] = CBD.hub; cbd.position.y = maps.cur[Math.round((z - G.z0) / G.step) * G.nx + Math.round((x - G.x0) / G.step)] / 10; }
async function load(name) { if (!maps[name]) maps[name] = new Int16Array(await (await fetch(`./island_${name}.bin`)).arrayBuffer()); return maps[name]; }
async function setMap(name) { const a = await load(name); maps.cur = a; build(a); riverY(); townY(); cbdY(); document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === name)); }
const V = { top: [[-700, 6600, 6000], [550, 0, 250]], sol: [[650, 420, 450], [1450, 60, -420]], river: [[1500, 480, 800], [2150, 20, -20]], bay: [[2100, 320, 900], [2480, 0, 300]], ridge: [[-300, 700, -1000], [500, 30, -2150]], beach: [[2250, 160, -480], [2650, 0, -800]],
    towns: [[1150, 3600, 2400], [1150, 0, 300]], cbd: [[-180, 1500, 1100], [-220, 60, -240]] };
function go(k) { controls.lookFrom(new THREE.Vector3(...V[k][0]), new THREE.Vector3(...V[k][1])); }
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMap(b.dataset.m));
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => go(b.dataset.v));
document.getElementById('lab').onchange = e => labels.visible = e.target.checked;
document.getElementById('ex').onchange = applyEx;
document.getElementById('cbd').onchange = e => { cbd.visible = cbd.userData.label.visible = e.target.checked; };
document.getElementById('towns').onchange = e => { towns.visible = e.target.checked; };
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
await setMap('s2e2'); go('top');
(function loop() { renderer.render(scene, camera); requestAnimationFrame(loop); })();
window.__preview = { setMap, go, ready: true, towns: towns.userData.list.length, townBuildings: towns.userData.box.count, cbdBuildings: cbd.userData.count };
