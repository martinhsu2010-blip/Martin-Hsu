"""Pictures of the fleet with the material the game will use: python tools/cars/fleet/view.py <fleet.glb> <out.jpg> [--cars sedan,suv] [--views q,rq,side,front,rear,top] [--night] [--lod near|mid|far] [--dist m] [--colour red]"""
import argparse, base64, io, json, os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
PAINT = dict(sedan='silver', hatch='red', suv='black', classic='sky', city='beige', estate='navy', pickup='grey', van='white', truck='green')
ROOT = Path(__file__).resolve().parents[3]
PAGE = """<!doctype html><body style="margin:0"><script type="importmap">{"imports":{"three":"/libs/three/build/three.module.js"}}</script><script type="module">
import * as THREE from 'three'; import {GLTFLoader} from '/LOADER'; import * as F from '/js/world2/cars/fleet.js';
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);document.body.append(R.domElement);R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const env=n=>{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({side:1,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;void main(){vec3 d=normalize(p);float n=${n?'1.':'0.'};vec3 c=mix(mix(vec3(.62,.72,.85),vec3(.16,.33,.66),smoothstep(.0,.8,d.y)),mix(vec3(.05,.05,.07),vec3(.006,.008,.018),smoothstep(.0,.5,d.y)),n);float b=step(d.y,.16+.10*sin(floor(atan(d.x,d.z)*7.)*12.9));c=mix(c,mix(vec3(.20,.19,.18),vec3(.02),n)*(1.+step(.6,fract(d.y*30.))*(1.+2.*n)),b*step(0.,d.y));c=d.y<0.?mix(vec3(.13),vec3(.012),n):c;gl_FragColor=vec4(c,1.);}`})));const g=new THREE.PMREMGenerator(R);return g.fromScene(s,.02).texture;};
const S=new THREE.Scene();S.environment=env(NIGHT);R.toneMappingExposure=NIGHT?1:.95;S.background=new THREE.Color(NIGHT?0x05060a:0xaab4c0);
const sun=new THREE.DirectionalLight(NIGHT?0x8899cc:0xfff1dd,NIGHT?.35:2.0);sun.position.set(6,9,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;S.add(sun);S.add(new THREE.HemisphereLight(0xbfd4ff,0x55504a,NIGHT?.12:.35));
const road=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x77787a,roughness:.9}));road.rotation.x=-Math.PI/2;road.receiveShadow=true;S.add(road);
const g=await new GLTFLoader().loadAsync('/fleet.glb'),{cars,source}=F.readFleet(THREE,g.scene),mat=Object.assign(F.fleetMaterial(THREE,source),{shadowSide:THREE.DoubleSide}),cam=new THREE.PerspectiveCamera(28,W/H,.1,300),A=Object.keys(cars);
window.cars=A;let on=[];window.show=(id,view,lod,colour,dist,rack,wheels)=>{for(const m of on)S.remove(m);on=[];const c=cars[id],rgb=colour?F.fleetRgb(colour):F.fleetColour(id,.0)[1],L=NIGHT?[1,.35,1,0]:[0,0,0,0],G=NIGHT?[1,1]:[0,0];const add=(g,Ms)=>{const m=F.fleetInstances(THREE,g,mat,Ms.length);Ms.forEach((x,i)=>m.put(i,x,F.FLEET_MODELS[id].length?rgb:[1,1,1],L,G));S.add(m);on.push(m);};
add(c[lod],[new THREE.Matrix4()]);if(lod==='near')add(wheels?cars[wheels].wheel:c.wheel,c.at);if(rack&&c.rack)add(c.rack,[new THREE.Matrix4()]);const l=c.size[2],h=c.size[1],k=dist?dist/9:Math.max(l,h*2)/7.4;const V={q:[4.2,1.75,7.2],rq:[-4.4,2.1,-7.2],side:[9,1.1,0],front:[0,1.1,9],rear:[0,1.1,-9],top:[.01,10,0],hi:[5,5,5.6],near:[2.2,1.4,4.6]}[view];cam.position.set(...V).multiplyScalar(k*1.12);cam.position.y=Math.max(.7,cam.position.y);cam.lookAt(0,h*.44,view==='q'?.1:0);R.render(S,cam);return R.info.render.calls;};window.ready=1;
</script>"""
def main():
    p = argparse.ArgumentParser(); p.add_argument('glb'); p.add_argument('out'); p.add_argument('--cars'); p.add_argument('--views', default='q,rq'); p.add_argument('--night', action='store_true'); p.add_argument('--lod', default='near'); p.add_argument('--dist', type=float, default=0); p.add_argument('--colour', default=''); p.add_argument('--size', default='760x430'); p.add_argument('--cols', type=int, default=2); p.add_argument('--rack', action='store_true'); p.add_argument('--wheels', default=''); p.add_argument('--sheet', default='', help='folder with the street pictures of tools/world2/fleet_check.py --only shots'); a = p.parse_args(); W, H = map(int, a.size.split('x')); loader = next(q for q in ('libs/three/examples/jsm/loaders/GLTFLoader.js',) if (ROOT/q).exists())
    def serve(r):
        u = r.request.url.split('test', 1)[1].split('?')[0]
        if u == '/': return r.fulfill(body=PAGE.replace('LOADER', loader).replace('NIGHT', str(a.night).lower()).replace('W,H', f'{W},{H}').replace('W/H', f'{W}/{H}'), content_type='text/html')
        f = Path(a.glb) if u == '/fleet.glb' else ROOT/u.lstrip('/'); r.fulfill(path=str(f), content_type='text/javascript' if u.endswith('.js') else 'model/gltf-binary') if f.exists() else r.fulfill(status=404)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']); g = b.new_page(viewport={'width': W, 'height': H}); g.on('console', lambda m: print('page:', m.text[:300]) if m.type == 'error' else None); g.on('pageerror', lambda e: print('page:', e)); g.route('**/*', serve); g.goto('http://fleet.test/'); g.wait_for_function('window.ready', timeout=25000); ids = a.cars.split(',') if a.cars else g.evaluate('cars'); I = []
        for i in ids:
            for v in a.views.split(','): n = g.evaluate('a => show(...a)', [i, v, a.lod, a.colour or (PAINT.get(i, '') if a.sheet else ''), a.dist, a.rack, a.wheels]); I.append((i, v, Image.open(io.BytesIO(g.locator('canvas').screenshot())).convert('RGB'), n))
        b.close()
    k = a.cols; o = Image.new('RGB', (W*k, H*((len(I)+k-1)//k))); d = ImageDraw.Draw(o); f = ImageFont.load_default(size=20)
    for j, (i, v, m, n) in enumerate(I): x, y = j % k*W, j//k*H; o.paste(m, (x, y)); d.text((x+10, y+8), f'{i}  {v}  {a.lod}', font=f, fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0))
    if a.sheet:                                                                      # the street under the single cars, day and night
        S = [Image.open(Path(a.sheet)/f'street-{n}-{t}.png').convert('RGB') for n in ('start', 'end') for t in ('day', 'night')]; w = o.width//2; h = w*9//16; q = Image.new('RGB', (o.width, o.height+2*h)); q.paste(o, (0, 0))
        for j, m in enumerate(S): q.paste(m.resize((w, h), Image.LANCZOS), (j % 2*w, o.height+j//2*h))
        o = q
    o.save(a.out, quality=88); print(a.out, o.size)
if __name__ == '__main__': main()
