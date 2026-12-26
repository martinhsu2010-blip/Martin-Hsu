// T-046: the port on its own, for looking at and measuring it. Only js/world2/north/ is the game's; sky and water belong to
// this page; land and roads are the game's (js/world2/terrain.js, js/world2/north/land.js), the ground coarser and plain. ?env=sample (default) is the light of specs/T-046-ref,
// ?env=game the sky, light, fog, bloom and colours of World 2 itself (game_light.js), at ?hour=8.5 or at midnight. ?night=1, ?profile=PHONE_MED, ?view=quay, ?worker=0.
import * as THREE from 'three';
import { Orbit } from '../../world_preview/orbit.js';
import { gameLight } from './game_light.js';
import { installNorth } from '../../../js/world2/north/index.js';
import { PORT, SHIP } from '../../../js/world2/north/plan.js';
import { bakeTerrain } from '../../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS, DECKS } from '../../../js/world2/roads.js';
import { dig, cut } from '../../../js/world2/north/land.js';

const Q = new URLSearchParams(location.search), opt = (k, d) => Q.get(k) ?? d;
let night = opt('night', '0') === '1'; const env = opt('env', 'sample'), profile = opt('profile', matchMedia('(pointer:coarse)').matches ? 'PHONE_MED' : 'DESKTOP_HIGH'); const VIEWS = await (await fetch(new URL('./views.json', import.meta.url))).json();
if (Q.has('clean')) document.body.classList.add('clean');
const phone = /PHONE/.test(profile), renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: Q.has('clean') }); renderer.setPixelRatio(Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio, phone ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 6000), sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); sun.castShadow = true; scene.add(sun, sun.target, hemi);
const SUN = new THREE.Vector3(), page = new THREE.Group(); page.name = 'page'; scene.add(page);

// ---- the sky of the reference sheet
const SHEET = new THREE.Vector3(0.78, 0.4, 0.52).normalize(), uSky = { s: { value: SHEET }, n: { value: 0 } }, dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uSky, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 s; uniform float n; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float v(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=0.,w=.5; for(int i=0;i<6;i++){ a+=w*v(p); p=p*2.03+7.1; w*=.5; } return a; }
    void main(){ vec3 e=normalize(d); float y=max(e.y,0.); vec3 c=mix(vec3(.62,.72,.78),vec3(.10,.27,.52),pow(smoothstep(0.,.75,y),.62)); float g=max(dot(e,s),0.); c+=vec3(1.,.62,.3)*(pow(g,6.)*.22+pow(g,60.)*.5)*(1.-.6*y); vec2 p=e.xz/(e.y+.16)*1.7; float k=smoothstep(.5,.78,fbm(p+3.))*smoothstep(.01,.14,e.y); float lit=fbm(p+s.xz*.18+3.);
      c=mix(c,mix(vec3(.60,.64,.70),vec3(1.05,1.,.94),clamp(1.35-lit*1.1+g*.3,0.,1.)),k*.85); c+=vec3(8.)*step(.9995,g)*(1.-n);
      if(n>.5){ c=mix(vec3(.075,.10,.15),vec3(.014,.026,.060),smoothstep(0.,.5,y))+vec3(.11,.065,.03)*pow(1.-y,10.)+k*.012; vec2 q=floor(e.xz/(e.y+.3)*260.); c+=step(.9982,h(q))*.35*smoothstep(.08,.3,y)*(1.-k); } gl_FragColor=vec4(c,1.); }` }));
dome.scale.z = -1; page.add(dome); const pmrem = new THREE.PMREMGenerator(renderer); let envMap = null;

// ---- water like the reference sheet's; the game brings its own
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function waves() { const n = 512, H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, w = 0.5, f = 8; for (let o = 0; o < 5; o++) { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, sp = p * p * (3 - 2 * p), sq = q * q * (3 - 2 * q), P = (a, b) => hash((i + a) % f, (j + b) % f, o + 5); a += w * ((P(0, 0) * (1 - sp) + P(1, 0) * sp) * (1 - sq) + (P(0, 1) * (1 - sp) + P(1, 1) * sp) * sq); w /= 2; f *= 2; } H[y * n + x] = a; }
    const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (H[y * n + (x + n - 1) % n] - H[y * n + (x + 1) % n]) * 9, dy = (H[(y + n - 1) % n * n + x] - H[(y + 1) % n * n + x]) * 9, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; d[i] = (dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
// The sky of the game changes three's fog before the first material is built, so this comes first; the other light needs a new page.
const GAME = env === 'game' ? await gameLight({ THREE, renderer, scene, camera, sun, hemi, sunVector: SUN, profile }) : null, HOUR = +opt('hour', 8.5);       // half past eight: the sun stands where the reference sheet has it
const NET = { roads: ROADS2, junctions: JUNCTIONS, decks: DECKS }, GROUND = bakeTerrain(NET); dig(GROUND, { net: NET, flags: {} }); cut(NET, GROUND);
const north = installNorth({ THREE, scene, profile, sunVector: SUN, worker: opt('worker', '1') === '1' });
const uWater = { WN: { value: waves() }, uN: { value: 0 }, LT: { value: null }, LQ: { value: new THREE.Vector4(-170, -2160, 680, 170) } }, water = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f3a48, roughness: 0.16, metalness: 0, envMapIntensity: 1.1 })); water.position.set(170, 0, PORT.face); water.receiveShadow = true; page.add(water);
water.material.onBeforeCompile = s => { Object.assign(s.uniforms, uWater); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <fog_vertex>', '#include <fog_vertex>\nwP = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
    const cx = (SHIP.x + SHIP.L / 2).toFixed(1), hx = (SHIP.L / 2 - 6).toFixed(1); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP; uniform sampler2D WN, LT; uniform vec4 LQ; uniform float uN;')
        .replace('#include <color_fragment>', `float dh = length( max( vec2( abs( wP.x - ${cx} ) - ${hx}, abs( wP.z - ${SHIP.z.toFixed(1)} ) - 15. ), 0. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .05, .17, .17 ), .18 * ( 1. - uN ) ); diffuseColor.rgb *= .35 + .65 * smoothstep( 0., 16., dh );`)
        .replace('#include <normal_fragment_maps>', 'vec3 w1 = texture2D(WN, wP.xz*.035).xyz*2.-1., w2 = texture2D(WN, wP.zx*.11+.37).xyz*2.-1., w3 = texture2D(WN, wP.xz*.009+.1).xyz*2.-1.; float far = 1./(1.+length(vViewPosition)*.0035); vec2 wv = (w1.xy*.5+w2.xy*.45+w3.xy*.6)*.34*far; normal = normalize((viewMatrix*vec4(wv.x,1.,wv.y,0.)).xyz);')
        .replace('#include <opaque_fragment>', `outgoingLight *= .3 + .7 * smoothstep( 0., 22., dh ); if ( uN > .01 ) { float out_ = ${PORT.face.toFixed(1)} - wP.z; vec2 u = ( vec2( wP.x, ${PORT.face.toFixed(1)} + min( out_ * .35, 60. ) + 4. ) - LQ.xy ) / LQ.zw; if ( u.x > 0. && u.x < 1. ) { vec3 l = texture2D( LT, u ).rgb; float gl = texture2D( WN, vec2( wP.x * .05, wP.z * .012 ) ).r; outgoingLight += uN * l * vec3( 1., .8, .55 ) * .13 * smoothstep( 130., 5., out_ ) * ( .25 + 1.6 * smoothstep( .42, .62, gl ) * ( .6 + .4 * smoothstep( -.05, .1, wv.y ) ) ); } }\n#include <opaque_fragment>`); };

const strips = [];
// ---- the land behind
{ const H = (x, z) => GROUND.heightAt(x, z) - 0.1;
    const g = new THREE.PlaneGeometry(2600, 900, 325, 180).rotateX(-Math.PI / 2), P = g.attributes.position, col = [], a = new THREE.Color(0x6f7d47), b = new THREE.Color(0x4a5c34), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 170, z = P.getZ(i) + PORT.back + 450; P.setXYZ(i, x, H(x, z), z); c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.02) * Math.sin(z * 0.03 + x * 0.007)); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); land.receiveShadow = true; page.add(land);
}

// ---- light
function light() {
    uWater.uN.value = night ? 1 : 0; water.material.color.setHex(night ? 0x050d14 : 0x0f3a48); shadowed = null; for (const m of strips) m.emissive.copy(m.color).multiplyScalar(night && !GAME ? 0.42 : 0);
    if (GAME) { dome.visible = false; GAME.hour(night ? 0 : HOUR); return; }
    // The sun of the sheet, turned with the scene: it stands over the sea.
    { SUN.set(0.78, night ? 0.6 : 0.40, -0.52).normalize(); uSky.n.value = night ? 1 : 0; SHEET.set(SUN.x, SUN.y, -SUN.z); scene.fog = new THREE.Fog(night ? 0x0b1524 : 0xc3cfd6, night ? 200 : 350, night ? 1900 : 3600); sun.color.setHex(night ? 0x86a6da : 0xffc98c); sun.intensity = night ? 0.75 : 4.7; hemi.color.setHex(night ? 0x22344f : 0xbfd6ee); hemi.groundColor.setHex(night ? 0x14120f : 0x8b8172); hemi.intensity = night ? 1.5 : 0.3; renderer.toneMappingExposure = night ? 1.25 : 1; }
    const s = new THREE.Scene(), m = dome.clone(); m.position.set(0, 0, 0); s.add(m); envMap?.dispose(); envMap = pmrem.fromScene(s, 0, 1, 9000); scene.environment = envMap.texture; north.night = night ? 1 : undefined;
}
let shadowed = null;
function shadows(force) {      // game: 110 m round the focus; sheet: what the view needs
    const e = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d); if (GAME) { GAME.shadows(e.x + d.x * 60, e.z + d.z * 60, PORT.level); return; } const wide = e.y > 20, reach = wide ? 150 : 45, k = [Math.round((e.x + d.x * reach) / 4) * 4, Math.round((e.z + d.z * reach) / 4) * 4, wide, night].join(); if (k === shadowed && !force) return; shadowed = k;
    const r = wide ? 230 : 120, n = 4096, [x, z] = k.split(',').map(Number), c = sun.shadow.camera, at = SUN.y > 0.02 ? SUN : new THREE.Vector3(0.4, 0.8, -0.4).normalize(); if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.target.position.set(x, 0, z); sun.position.copy(at).multiplyScalar(700).add(sun.target.position); c.left = c.bottom = -r; c.right = c.top = r; c.near = 50; c.far = 1500; c.updateProjectionMatrix(); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12; sun.target.updateMatrixWorld();
}

const controls = new Orbit(camera, renderer.domElement); let last = '';
function go(name) { const v = VIEWS[name]; if (!v) return; last = name; camera.fov = v.fov; camera.position.set(...v.eye); controls.lookFrom(new THREE.Vector3(...v.eye), new THREE.Vector3(...v.to)); camera.updateProjectionMatrix(); camera.lookAt(...v.to); camera.updateMatrixWorld(); for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === name); }
function draw() {
    dome.position.copy(camera.position); camera.updateMatrixWorld(); shadows(); uWater.LT.value = north.kit?.mats.shared.LT.value || null; north.attach(camera); renderer.info.reset(); GAME ? GAME.draw() : renderer.render(scene, camera); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
}
// What the port alone costs in this view: the picture and the shadow map apart.
function measure() {
    const r = renderer.info.render, keep = page.visible, map = renderer.shadowMap; draw(); page.visible = false; const env0 = scene.environment; map.autoUpdate = false; map.needsUpdate = false; renderer.info.reset(); renderer.render(scene, camera); const picture = [r.calls, r.triangles]; map.needsUpdate = true; renderer.info.reset(); renderer.render(scene, camera); const both = [r.calls, r.triangles]; map.autoUpdate = true; page.visible = keep; scene.environment = env0; draw();
    return { calls: picture[0], triangles: picture[1], shadowCalls: both[0] - picture[0], shadowTriangles: both[1] - picture[1], near: north.stats.near, programs: renderer.info.programs.length, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries };
}
light(); go(opt('view', 'hero'));
const NAMES = { hero: '海上', quay: '碼頭', lane: '堆場', aerial: '空中', ship: '船尾', gate: '大門', gate_in: '進門', corner: '轉角', block: '貨櫃列', doors: '櫃門', crane_foot: '吊車腳', east: '東端', west: '西端', tug: '拖船', bridge: '駕駛台', bow: '船頭' }, bar = document.getElementById('bar'), info = document.getElementById('info');
const button = (t, f, d = {}) => { const b = Object.assign(document.createElement('button'), { textContent: t, onclick: f }); Object.assign(b.dataset, d); bar.append(b); return b; }; for (const k of Object.keys(VIEWS)) button(NAMES[k] || k, () => go(k), { view: k });
const nb = button(night ? '夜 Night' : '日 Day', () => { night = !night; nb.textContent = night ? '夜 Night' : '日 Day'; light(); }), reload = (k, v) => { Q.set(k, v); Q.set('night', night ? 1 : 0); Q.set('view', last); location.search = Q; }; button(GAME ? '遊戲光線' : '樣本光線', () => reload('env', GAME ? 'sample' : 'game'));
const sel = document.createElement('select'); for (const p of ['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH']) sel.append(new Option(p, p, false, p === profile)); sel.onchange = () => reload('profile', sel.value); bar.append(sel);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); GAME?.size(); });
let frames = 0, mark = performance.now(), run = !Q.has('clean');
function loop() { if (!run) return; requestAnimationFrame(loop); north.update(170, -2050); controls.update(); draw(); frames++; const t = performance.now(); if (t - mark > 1000) { const m = measure(); info.textContent = `港口本身：${m.calls} 次繪製、${m.triangles.toLocaleString()} 三角形（另加陰影 ${m.shadowCalls} 次、${m.shadowTriangles.toLocaleString()}）\n近距離貨櫃 ${m.near}、${Math.round(frames * 1000 / (t - mark))} fps、${profile}、${north.state}\n灰色道路、海、天空和後方山丘只是示意，不屬於這次的模型`; frames = 0; mark = performance.now(); } }
window.port = { north, renderer, scene, camera, THREE, go, draw, measure, views: VIEWS, light: n => { night = n; light(); }, async ready() { await north.settle(); for (let i = 0; i < 3; i++) draw(); return north.stats; } };
loop();
