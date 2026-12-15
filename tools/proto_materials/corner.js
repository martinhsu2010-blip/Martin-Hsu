import * as T from '../../libs/three/build/three.module.js';
import { sky, tile, room, shop } from './textures.js';

const query = new URLSearchParams(location.search);
const mode = query.get('mode') || 'all';
const night = query.has('night');
const enabled = name => mode === 'all' || mode.split(',').includes(name);
const glass = enabled('glass'), surface = enabled('surface');
const groups = ['glass', 'shop', 'surface'];
function link(label, key, value, active) {
  const a = document.createElement('a');
  const params = new URLSearchParams(query);
  if (value) params.set(key, value);
  else params.delete(key);
  a.href = '?' + params;
  a.textContent = label;
  if (active) a.setAttribute('aria-current', 'true');
  document.querySelector('header').append(a);
}
link('A · Flat', 'mode', 'base', mode === 'base');
link('B · All', 'mode', 'all', mode === 'all');
for (const name of groups) {
  const next = groups.filter(g => g === name ? !enabled(g) : enabled(g));
  link(name, 'mode', next.length === 3 ? 'all' : next.join(',') || 'base', enabled(name));
}
link(night ? 'Show day' : 'Show night', 'night', night ? '' : '1', false);

const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas') });
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene();
scene.background = new T.Color(night ? '#142340' : '#a6d6e8');
if (glass) scene.environment = sky(renderer, night);
scene.add(new T.HemisphereLight(0xfffaff, 0x938a86, night ? .38 : 1.7));
const sun = new T.DirectionalLight(night ? 0x91bcff : 0xffe4c1, night ? .55 : 2.3);
sun.position.set(3, 6, 5);
scene.add(sun);
const camera = new T.PerspectiveCamera(49, 1, .1, 100);
camera.position.set(12, 4, 16);
camera.lookAt(0, 4.45, 0);

// Merge static boxes by material, keeping facade UV scale in metres.
const batches = new Map();
const standard = options => new T.MeshStandardMaterial({ vertexColors: true, ...options });
const flat = standard({});
const materials = {};
for (const [kind, roughness, metalness] of [
  ['brick', .88, 0], ['stone', .58, 0], ['plaster', .94, 0],
  ['concrete', .82, 0], ['metal', .31, .78]
]) {
  materials[kind] = surface ? standard({ map: tile(kind), roughness, metalness }) : flat;
}
const pane = glass ? standard({
  roughness: .12, metalness: .32, envMapIntensity: 3.2,
  transparent: true, opacity: .50, depthWrite: false
}) : flat;
const interior = glass && new T.MeshBasicMaterial({ map: room(), vertexColors: true });
const signs = enabled('shop') && [false, true].map(awning => {
  const map = shop(awning);
  return standard({ map, emissiveMap: map, emissive: 0xffffff,
    emissiveIntensity: night ? (awning ? .65 : 1.6) : .1 });
});

let side = false;
function box(type, tint, x, y, z, w, h, d) {
  const wall = typeof type === 'string';
  const material = wall ? materials[type] : type;
  if (!batches.has(material)) batches.set(material, { position: [], normal: [], uv: [], color: [] });
  const batch = batches.get(material);
  const shade = wall && surface;
  const grid = shade && type !== 'metal' ? 2 : 1;
  const geometry = new T.BoxGeometry(w, h, d, grid, grid, grid).toNonIndexed();
  const { position, normal, uv } = geometry.attributes;
  const color = new T.Color(tint);
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const height = y + position.getY(i);
    const ao = shade ? 1 - .16 * (Math.abs(u-.5) + Math.abs(v-.5)) : 1;
    const grime = shade ? .48 + .52 * T.MathUtils.smoothstep(height, 0, 1.5) : 1;
    const brightness = ao * grime;
    batch.color.push(color.r * brightness, color.g * brightness, color.b * brightness);
    batch.uv.push(shade ? u * (normal.getX(i) ? d : w) / 6 : u,
                  shade ? v * (normal.getY(i) ? d : h) / 4 : v);
  }
  geometry.translate(x, y, z);
  if (side) geometry.rotateY(Math.PI / 2);
  batch.position.push(...position.array);
  batch.normal.push(...normal.array);
}

box(flat, 0x444d55, 0, -.32, 0, 80, .2, 80);
box('concrete', 0xbab5a7, 0, -.11, 0, 14, .22, 14);
box('stone', 0xbba58d, 0, 1.8, 0, 10, 3.6, 10);
box('brick', 0xba6650, 0, 5, 0, 10, 2.8, 10);
box('plaster', 0xffdba7, 0, 7.8, 0, 10, 2.8, 10);
if (surface) {
  for (const y of [.19, 3.6, 9.2]) box('stone', 0xe3caa5, 0, y, 0, 10.4, .32, 10.4);
  box('metal', 0x627584, 0, 9.42, 0, 10.55, .14, 10.55);
}
for (side of [false, true]) {
  for (let floor = 0; floor < 3; floor++) {
    const y = [1.48, 5, 7.8][floor];
    for (let col = 0; col < 4; col++) {
      const x = (col - 1.5) * 2.38;
      const id = floor * 4 + col + (side ? 12 : 0);
      if (glass) {
        const lit = !floor || id % 4 === (floor + Number(side)) % 4;
        box(interior, night ? (lit ? 0xffcd89 : 0x494755) : 0xb3a69a, x, y, 5.02, 2, 2, .02);
        for (const offset of [-1, 0, 1]) {
          box('metal', 0x435563, x+offset, y, 5.15, .08, 2, .3);
          if (offset) box('metal', 0x647782, x, y+offset, 5.15, 2.08, .1, .3);
        }
      }
      const tint = glass ? [0x5494ae, 0x689999, 0x47758e][(id * 7 + floor) % 3] : 0x385669;
      box(pane, tint, x, y, 5.19, 2, 2, .018);
    }
  }
  if (signs) {
    box(signs[0], 0xffffff, 0, 3.08, 5.13, 6, .68, .24);
    box(signs[1], 0xffffff, 0, 2.57, 5.64, 9.6, .38, 1.3);
  }
}
for (const [material, attributes] of batches) {
  const geometry = new T.BufferGeometry();
  for (const [key, data] of Object.entries(attributes))
    geometry.setAttribute(key, new T.Float32BufferAttribute(data, key === 'uv' ? 2 : 3));
  scene.add(new T.Mesh(geometry, material));
}

function resize() {
  const width = innerWidth, height = Math.round(innerHeight * .76);
  camera.aspect = width / height;
  camera.zoom = Math.min(1, camera.aspect / 1.55);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, Number(query.get('cap')) || 2));
  renderer.setSize(width, height, false);
}
resize();
const start = performance.now();
await renderer.compileAsync(scene, camera);
const compile = performance.now() - start;
const render = () => renderer.render(scene, camera);
render();
window.addEventListener('resize', () => { resize(); render(); });

// Count each retained RGBA8 map once, including mip levels, plus RGBA16F PMREM.
let bytes = scene.environment ? scene.environment.image.width * scene.environment.image.height * 8 : 0;
for (const { map } of batches.keys()) {
  if (!map) continue;
  let { width, height } = map.image;
  while (true) {
    bytes += width * height * 4;
    if (width === 1 && height === 1) break;
    width = Math.max(1, width >> 1);
    height = Math.max(1, height >> 1);
  }
}
const { calls, triangles } = renderer.info.render;
const mib = bytes / 1048576;
document.querySelector('output').value = `${calls} calls · ${triangles} tris · ${mib.toFixed(3)} MiB`;
window.measure = () => {
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  function frame() {
    render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  }
  for (let i = 0; i < 3; i++) frame();
  const t = performance.now();
  for (let i = 0; i < 10; i++) frame();
  const ms = (performance.now() - t) / 10;
  if (gl.getError() || gl.isContextLost()) throw Error('WebGL measurement failed');
  return { calls, triangles, mib, compile, ms, size: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
};
