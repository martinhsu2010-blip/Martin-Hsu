import json,sys,glob
K=65536
def slope(y):
    n=len(y); xm=(n-1)/2; ym=sum(y)/n
    return sum((i-xm)*(v-ym) for i,v in enumerate(y))/sum((i-xm)**2 for i in range(n))
print('| leak B/cycle | profile | run | variant | total Δ | old: inc10 | old gate | D-305 growth 30-60 −max step | LS slope×30 (30-60) | LS slope×10 (first 10) | new gate |')
print('|---|---|---|---|---|---|---|---|---|---|---|')
for f in sorted(glob.glob(sys.argv[1]+'/samples_*.json')):
    for d in json.load(open(f)):
        s=d['samples']; b=d['before']; tot=s[-1]-b
        inc=all(s[i]>s[i-1] for i in range(1,10)); old=d['exact'] and (s[9]-b)<=2*1024*1024 and not inc
        mx=max(s[i]-s[i-1] for i in range(30,60)); g=s[59]-s[29]-mx
        ls30=slope(s[30:60])*30; ls10=slope(s[:10])*10
        new=d['exact'] and tot<=2*1024*1024 and g<=K
        print(f"| {d['leak']} | {d['profile']} | {d['run']} | {d['variant']} | {tot} | {inc} | {'PASS' if old else 'FAIL'} | {g} | {ls30:.0f} | {ls10:.0f} | {'PASS' if new else 'FAIL'} |")
