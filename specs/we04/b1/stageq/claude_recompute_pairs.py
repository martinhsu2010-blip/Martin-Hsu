import json,itertools,collections,sys
R='/home/claude/a2s1r2/x/world_inventory/'
P=['PHONE_LOW','PHONE_MED','TABLET_LOW','TABLET_MED','TABLET_HIGH','DESKTOP_MED','DESKTOP_HIGH','DESKTOP_ULTRA','IGPU_LOW','IGPU_MED','IGPU_HIGH']
FAM=['CITY_ORIGINAL','CITY_INFILL','SUBURB_HOUSES','SITE_A']
def load(p,r):
    d=json.load(open(f'{R}LOAD_{p}_r{r}.json'));return d
def fams(d):
    o=collections.defaultdict(list)
    for x in d['records']: o[x['family']].append(x)
    return o
data={}
for p in P:
    d=load(p,1);data[p]=fams(d)
print({f:len(data['PHONE_LOW'].get(f,[])) for f in ['CITY_ORIGINAL','CITY_INFILL','SUBURB_HOUSES','SITE_A','SITE_A_SHOWCASE','LANDMARKS']})
print(sorted({x['family'] for x in load('PHONE_LOW',1)['records']}))
ATT=['height_m','semantic_type','precision','l_candidate']
def key(x):
    k=list(x['match_key'])
    if k[1]=='city_infill_coverage': k[1]='city_infill'
    return json.dumps(k)
ic=json.load(open('/home/claude/b1q/x/evidence/identity_conflict_register.json'))
codex=collections.Counter()
for r in ic['all_55_building_pair_records']:
    codex[(r['family'],r['status'])]+=1
mine=collections.Counter(); diff_fields=collections.Counter(); pairs173=set()
for a,b in itertools.combinations(P,2):
    for f in FAM:
        A=collections.defaultdict(list);B=collections.defaultdict(list)
        for x in data[a].get(f,[]): A[key(x)].append(x)
        for x in data[b].get(f,[]): B[key(x)].append(x)
        for k in set(A)|set(B):
            if k in A and k in B:
                if len(A[k])>1 or len(B[k])>1: mine[(f,'AMBIGUOUS')]+=1;continue
                x,y=A[k][0],B[k][0]
                mf=[t for t in ATT if x.get(t)!=y.get(t)]
                if mf:
                    mine[(f,'SAME_BUT_ATTRS_DIFFER')]+=1
                    if (a,b,f)==('PHONE_LOW','DESKTOP_HIGH','CITY_INFILL'):
                        pairs173.add(k)
                        for t in mf: diff_fields[t]+=1
                else: mine[(f,'SAME')]+=1
            elif k in A: mine[(f,'ONLY_A')]+=1
            else: mine[(f,'ONLY_B')]+=1
        ua=[json.loads(k) for k in A if k not in B]; ub=[json.loads(k) for k in B if k not in A]
        pb=collections.Counter((k[2],k[3]) for k in ub); pa=collections.Counter((k[2],k[3]) for k in ua)
        ch=sum(1 for k in ua if pb[(k[2],k[3])]==1 and pa[(k[2],k[3])]==1)
        if ch: mine[(f,'CHANGED')]+=ch; mine[(f,'ONLY_A')]-=ch; mine[(f,'ONLY_B')]-=ch
        if (a,b,f)==('PHONE_LOW','DESKTOP_HIGH','CITY_INFILL'): print('PL/DH CHANGED',ch)
print('mine pl/dh infill differ',len(pairs173),dict(diff_fields))
print('codex statuses',sorted(codex.items()))
print('mine statuses',sorted(mine.items()))
tp=[r for r in ic['target_pairs'] if r['status']=='SAME_BUT_ATTRS_DIFFER']
print('codex target_pairs',len(ic['target_pairs']),len(tp))
ck={json.dumps(r['candidate_keys'][0]) for r in tp}
print('173 key set equal',ck==pairs173)
