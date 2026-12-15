import * as T from '../../libs/three/build/three.module.js';
import { street } from './street.js';

const form = document.querySelector('form');
const params = new URLSearchParams(location.search);
for (const field of form.elements) {
  if ([...field.options].some(o => o.value===params.get(field.name))) field.value = params.get(field.name);
}
form.onchange = () => form.requestSubmit();
const {tier,pose,time,tone,mode} = Object.fromEntries(new FormData(form));
const [width,height,dpr] = {
  PHONE_LOW:[640,360,1], PHONE_MED:[640,360,1.5],
  TABLET_MED:[800,480,1.5], DESKTOP_HIGH:[960,540,2]
}[tier];
const views = {
  drive:[2,2,19, 0,1,-8],
  detail:[4,1.55,10, 2,0,5],
  coast:[57,12,32, 110,0,43],
  ridge:[-42,22,55, -113,5,100]
};
const renderer = new T.WebGLRenderer({canvas:document.querySelector('canvas'),preserveDrawingBuffer:true});
renderer.setPixelRatio(dpr);
renderer.setSize(width,height,false);
renderer.toneMapping = T.ACESFilmicToneMapping;
const camera = new T.PerspectiveCamera(62,width/height,.1,550);
camera.position.fromArray(views[pose]);
camera.lookAt(...views[pose].slice(3));
const scene = street(renderer,camera,mode,time==='night',tone==='cool');

// Count unique resident textures from actual dimensions, including every mip.
function bytes(texture) {
  let {width:w,height:h} = texture.image;
  let pixels = w*h;
  while (texture.generateMipmaps && (w>1 || h>1)) {
    w = Math.max(1,w>>1);
    h = Math.max(1,h>>1);
    pixels += w*h;
  }
  return pixels*4*(texture.type===T.HalfFloatType ? 2 : 1);
}
const textures = new Set();
if (scene.environment) textures.add(scene.environment);
scene.traverse(obj => {
  for (const value of Object.values(obj.material || {})) if (value?.isTexture) textures.add(value);
});
const mib = [...textures].reduce((sum,t)=>sum+bytes(t),0)/1048576;
const start = performance.now();
await renderer.compileAsync(scene,camera);
const compile = performance.now()-start;
const gl = renderer.getContext();
const pixel = new Uint8Array(4);
function frame() {
  renderer.render(scene,camera);
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
}
frame();
const samples = [];
for (let i=0; i<7; i++) {
  const t = performance.now();
  frame();
  samples.push(performance.now()-t);
}
if (gl.getError()!==gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure');
const {calls,triangles} = renderer.info.render;
const median = samples.sort((a,b)=>a-b)[3];
const result = [renderer.domElement.width+'×'+renderer.domElement.height,calls,triangles,
  mib.toFixed(3),compile.toFixed(1),median.toFixed(1)];
document.querySelector('output').value = result.map((n,i)=>n+['',' calls',' triangles',' MiB',' ms compile',' ms/frame'][i]).join('  ·  ');
window.result = result;
