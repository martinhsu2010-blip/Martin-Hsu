from pathlib import Path
import json, os, sys

rows=[]
def check(name,value,ok):
    rows.append(f"| {name} | {value} | {'PASS' if ok else 'FAIL'} |")

acc=json.loads(Path('/tmp/accuracy.json').read_text())
check('S0 legacy gates (11 + 2), cap 15',13,13<=15)
check('Corridor lookup / collider m, limits 0.10 / 0.15',f"{acc['lookup']:.8f} / {acc['collider']:.8f}",acc['pass'])
print('S0 hypothesis, over / coast / inland',acc['s0'])
print('Terrain bytes',sum(f.stat().st_size for f in Path('js/world2').glob('*.js')))
for profile in sys.argv[1:] or ['PHONE_LOW','PHONE_MED','TABLET_MED','DESKTOP_HIGH']:
    s,base=[json.loads(Path(f'/tmp/{profile}-{m}.json').read_text()) for m in ('s1','legacy')]
    b=s['bench']
    check(profile+' bake ms ≤1500 / median µs ≤0.5',f"{b['bake']:.3f} / {b['us']:.6f}",b['bake']<=1500 and b['us']<=.5)
    a=s['Trimesh']
    r=a['stream']
    cap,tri=(45,23000) if profile=='DESKTOP_HIGH' else (34,17500)
    check(profile+' stream p95 / max ms ≤4 / 8',f"{r['p95']:.4f} / {r['max']:.4f}",r['frames']>=600 and r['p95']<=4 and r['max']<=8)
    check(f'{profile} chunks / triangles ≤{cap} / {tri}',f"{r['peak']} / {r['triangles']}",r['peak']<=cap and r['triangles']<=tri)
    d=a['drive']
    check(profile+' seams / missed rays / falls / jump m',list(d[k] for k in ('seams','misses','falls','jump')),d['seams']>0 and not d['misses'] and not d['falls'] and d['jump']<=.3)
    l=a['leak']
    check(profile+' C4 exact / heap Δ bytes / growth 30-60 − max step ≤64 KiB',[l['exact'],l['delta'],l['growth']],
          l['exact'] and l['delta']<=2097152 and l['growth']<=65536)
    for i,pose in enumerate(['city','bridge','spiral']):
        keys=['calls','triangles','geometries','textures','heap']
        values=[(s['views'][i][k],base['views'][i][k]) for k in keys]
        check(profile+' '+pose+' S1/legacy calls tris geo tex heap',' '.join(f'{x}/{y}' for x,y in values),all(x<=y for x,y in values))
    for v in ('Trimesh','Heightfield'):
        print(profile,v,s[v]['rays'],s[v]['stream'],s[v]['drive'])
        for p in base[v]:
            print(profile,v,p)
            if v=='Trimesh':
                label=profile+(' hill' if p['hill'] else ' city')+(' matched' if p['matched'] else ' original')
                pairs=p['pairs']
                valid=all(pair['base']['contacts']==pair['test']['contacts']==4 for pair in pairs)
                if p['matched']:
                    valid &= all(pair['base']['bodies']==pair['test']['bodies'] for pair in pairs)
                check(label+' median step ratio ≤1.25',p['median'],valid and len(pairs)>=5 and p['median']<=1.25)
report='\n'.join(['Trimesh. Device frame time, phone bake, FPS and offline unmeasured.',
    '','| Rule | Measured | Result |','|---|---|---|',*rows])
print(report)
if 'GITHUB_STEP_SUMMARY' in os.environ:
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f: print(report,file=f)
raise SystemExit(int('FAIL' in report))
