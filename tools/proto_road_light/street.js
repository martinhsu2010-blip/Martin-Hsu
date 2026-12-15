import * as T from '../../libs/three/build/three.module.js';
import { surfaces } from './surface.js';

function batch(scene, geometry, material, rows) {
  const mesh = new T.InstancedMesh(geometry, material, rows.length);
  rows.forEach(([x,y,z,w,h,d,color],i) => {
    mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    if (color) mesh.setColorAt(i,new T.Color(color));
  });
  scene.add(mesh);
}

function environment(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#182343';
  ctx.fillRect(0,0,256,128);
  for (let x=0; x<256; x+=16) {
    ctx.fillStyle = x%32 ? '#ff3982' : '#36cfff';
    ctx.fillRect(x,49+(x%5),x%3+2,15);
  }
  const sky = new T.CanvasTexture(canvas);
  sky.colorSpace = T.SRGBColorSpace;
  const pmrem = new T.PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(sky);
  pmrem.dispose();
  sky.dispose();
  return target.texture;
}

function terrain(scene) {
  const geo = new T.PlaneGeometry(340,340,100,100).rotateX(-Math.PI/2);
  const pos = geo.attributes.position, colors = [];
  const sand = new T.Color(0xdabd87), rock = new T.Color(0x766a62);
  for (let i=0; i<pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const noise = Math.sin(x*.12)+Math.sin(z*.21+x*.05)+.45*Math.cos(x*.6-z*.4);
    const shore = x+noise*6;
    const hill = T.MathUtils.smoothstep(Math.abs(z)-x*.16+noise*3,85,130);
    pos.setY(i,-.12 + hill*(11+noise*4) - T.MathUtils.smoothstep(shore,90,125)*6);
    const c = new T.Color(0x647646).multiplyScalar(1+noise*.1)
      .lerp(sand,T.MathUtils.smoothstep(shore,64,87)).lerp(rock,hill);
    colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true})));
  const sea = new T.Mesh(new T.CircleGeometry(390,96).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x367d96}));
  sea.position.y = -1;
  scene.add(sea);
  // Two irregular ridge profiles fade into the fog colour above the sea.
  for (const radius of [155,220]) {
    const ring = new T.CylinderGeometry(radius,radius,1,128,1,true);
    const p = ring.attributes.position;
    for (let i=0; i<p.count; i++) {
      const t = Math.atan2(p.getZ(i),p.getX(i));
      const crest = 31+9*Math.sin(7*t+radius)+6*Math.sin(17*t)+4*Math.cos(37*t);
      p.setY(i,p.getY(i)<0 ? -8 : -2+crest*T.MathUtils.smoothstep(Math.abs(t),.45,1.35));
    }
    scene.add(new T.Mesh(ring,new T.MeshBasicMaterial({side:T.BackSide,color:0x455773})));
  }
}

function lamps(scene, night, cool, dynamic, camera) {
  const poles = [], heads = [], pools = [], sites = [];
  for (const a of [-1,1]) for (const b of [-1,1]) {
    sites.push([7*a,7*b]);
    for (let i=1; i<=2; i++) sites.push([7*a,(7+35*i)*b]);
    for (let i=1; i<=3; i++) sites.push([(7+22*i)*a,7*b]);
  }
  for (const [x,z] of sites) {
    const dx = Math.abs(x)===7 ? -Math.sign(x) : 0;
    const dz = dx ? 0 : -Math.sign(z);
    poles.push([x,3,z,.13,6,.13],[x+dx*.65,6,z+dz*.65,.14+Math.abs(dx)*1.3,.13,.14+Math.abs(dz)*1.3]);
    heads.push([x+1.3*dx,5.88,z+1.3*dz,.85,.19,.65]);
    // Separate horizontal footprints meet at the raised pavement boundary.
    const corner = Math.abs(x)===7 && Math.abs(z)===7;
    pools.push([x+3.5*dx,.018,z+3.5*dz,dx?5:10,1,dx?10:5],
      [x-dx,.198,corner ? z*9/7 : z-dz,dx?4:10,1,corner ? 6 : dx?10:4]);
  }
  const hue = cool ? 0x99dfff : 0xffb255;
  batch(scene,new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x465064}),poles);
  batch(scene,new T.BoxGeometry(),new T.MeshStandardMaterial({
    color:0xddddcc,emissive:hue,emissiveIntensity:night?3:0}),heads);
  if (!night) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'white');
  grad.addColorStop(1,'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,128,128);
  batch(scene,new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),color:hue,transparent:true,opacity:.48,
    blending:T.AdditiveBlending,depthWrite:false
  }),pools);
  if (dynamic) {
    const distance = ([x,,z]) => Math.hypot(x-camera.position.x,z-camera.position.z);
    for (const head of heads.sort((a,b)=>distance(a)-distance(b)).slice(0,2)) {
      if (distance(head)>18) break;
      const light = new T.PointLight(hue,48,13);
      light.position.fromArray(head);
      scene.add(light);
    }
  }
}

export function street(renderer,camera,mode,night,cool) {
  const scene = new T.Scene();
  const full = ['full','dynamic'].includes(mode);
  const detail = full || ['road','wet'].includes(mode);
  const wet = night && (full || mode==='wet');
  const edge = full || mode==='edge';
  scene.background = new T.Color(night?0x15213a:0xb9d6ed);
  if (edge) {
    scene.fog = new T.FogExp2(scene.background,.008);
    terrain(scene);
  } else {
    batch(scene,new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x647646}),[[0,-.6,0,300,1,300]]);
  }
  scene.add(new T.HemisphereLight(0xdceaff,0x957872,night ? .65:1.55));
  const sun = new T.DirectionalLight(night?0x8bbaff:0xffebc9,night ? .38:2.15);
  sun.position.set(4,6,2);
  scene.add(sun);
  if (wet) scene.environment = environment(renderer);
  const {road,walk,divider} = detail ? surfaces(wet) : {
    road:new T.MeshStandardMaterial({color:0x55565a}),
    walk:new T.MeshStandardMaterial({color:0xaba59a})
  };
  road.envMapIntensity = 1.6;
  function slab(x,z,w,d,y,material,turn=false) {
    const geo = new T.PlaneGeometry(w,d).rotateX(-Math.PI/2);
    const uv = geo.attributes.uv, p = geo.attributes.position;
    for (let i=0; i<p.count; i++) {
      const u = p.getX(i)+x, v = p.getZ(i)+z;
      uv.setXY(i,(turn?v:u)+6,turn?u:v);
    }
    const mesh = new T.Mesh(geo,material);
    mesh.position.set(x,y,z);
    scene.add(mesh);
  }
  const boxes = [], stripes = [], dashes = [];
  slab(0,0,12,12,0,road);
  for (const a of [-1,1]) {
    slab(0,45*a,12,78,0,road);
    slab(45*a,0,78,12,0,road,true);
    for (let i=11; i<=81; i+=6) {
      dashes.push([0,.01,i*a,.14,1,3],[i*a,.01,0,3,1,.14]);
    }
    for (let i=-5; i<=5; i++) {
      stripes.push([i,.01,8*a,.52,1,2],[8*a,.01,i,2,1,.52]);
    }
    for (const b of [-1,1]) {
      slab(8*a,45*b,4,78,.18,walk);
      slab(47*a,8*b,74,4,.18,walk);
      if (detail) boxes.push([6*a,.09,45*b,.26,.2,78,0xccc5b8],[45*a,.09,6*b,78,.2,.26,0xccc5b8]);
      for (let i=0; i<4; i++) {
        const h = 7+((i*7+a*b+2)%11);
        boxes.push([(17+i*15)*a,h/2,16*b,13,h,12,0xb89989],
          [16*a,h/2,(31+i*14)*b,12,h,12,0x8896a4]);
      }
    }
  }
  batch(scene,new T.BoxGeometry(),new T.MeshStandardMaterial(),boxes);
  if (detail) {
    const offset = {polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1};
    batch(scene,new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshStandardMaterial({
      ...offset,color:0xe5e0ce}),stripes);
    batch(scene,new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshStandardMaterial({
      ...offset,map:divider,transparent:true,depthWrite:false}),dashes);
    batch(scene,new T.CircleGeometry(.48,32).rotateX(-Math.PI/2),
      new T.MeshStandardMaterial({...offset,color:0x353138,metalness:.6}),[[2,.01,4,1,1,1]]);
  }
  if (full || mode==='lamps') lamps(scene,night,cool,mode==='dynamic',camera);
  return scene;
}
