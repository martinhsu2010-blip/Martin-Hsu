import * as T from '../../libs/three/build/three.module.js';

// Periodic fields and wrapped strokes keep the 12 m asphalt tile seamless.
export function surfaces(wet) {
  let seed = 30;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  function canvas(size) {
    const el = document.createElement('canvas');
    el.width = el.height = size;
    return el.getContext('2d');
  }
  function texture(ctx, color = true) {
    const t = new T.CanvasTexture(ctx.canvas);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1/12, 1/12);
    t.anisotropy = 4;
    return t;
  }
  const paint = canvas(512), rough = canvas(512);
  const rgb = paint.createImageData(512,512), gloss = rough.createImageData(512,512);
  for (let y=0; y<512; y++) {
    for (let x=0; x<512; x++) {
      const i = 4*(512*y+x), u = x*Math.PI/256, v = y*Math.PI/256;
      const field = Math.sin(3*u+Math.sin(4*v)) + Math.cos(4*v+2*Math.sin(u))
        + .4*Math.sin(8*u-6*v) + .14*Math.cos(17*v+23*u);
      const grit = random()-.5;
      const pool = wet ? T.MathUtils.smoothstep(field+grit*.13,1,1.24) : 0;
      const track = Math.pow(Math.sin(4*u+.09*Math.sin(v)), 8);
      const a = 86+grit*43+field*5-track*11-pool*23;
      rgb.data.set([a,a+1,a+4,255],i);
      const r = (wet ? 125 : 230) + grit*32-track*57-field*8;
      gloss.data.set([0,r*(1-pool)+18*pool,0,255],i);
    }
  }
  paint.putImageData(rgb,0,0);
  rough.putImageData(gloss,0,0);
  paint.fillStyle = '#24252888';
  paint.fillRect(310,106,77,49);
  paint.fillRect(47,315,43,81);
  paint.strokeStyle = '#1b1c21cc';
  for (let n=0; n<9; n++) {
    let x = random()*512, y = random()*512;
    const path = new Path2D();
    path.moveTo(x,y);
    for (let k=0; k<17; k++) path.lineTo(x+=random()*11-4,y+=random()*8-2);
    for (const dx of [-512,0,512]) for (const dy of [-512,0,512]) {
      paint.setTransform(1,0,0,1,dx,dy);
      paint.stroke(path);
    }
  }
  paint.resetTransform();
  const stripe = canvas(128);
  stripe.fillStyle = '#f5dfa5';
  for (let i=0; i<128; i++) for (let j=0; j<128; j++) {
    if (random()>.15+.35*Math.pow((i-64)/64,4)) stripe.fillRect(i,j,1,1);
  }
  const divider = texture(stripe);
  divider.repeat.set(1,3);
  const tile = canvas(256);
  tile.fillStyle = '#63636a';
  tile.fillRect(0,0,256,256);
  for (let i=0; i<256; i+=64) for (let j=0; j<256; j+=64) {
    tile.fillStyle = 'hsl(35 8% '+(60+random()*13)+'%)';
    tile.fillRect(i+1,j+1,62,62);
  }
  const sidewalk = texture(tile);
  sidewalk.repeat.set(.25,.25);
  return {
    divider,
    road: new T.MeshStandardMaterial({map:texture(paint),roughnessMap:texture(rough,false)}),
    walk: new T.MeshStandardMaterial({map:sidewalk})
  };
}
