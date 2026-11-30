# Claude G0 check: desired-set behaviour of enter 650 m / leave 750 m over the canonical replays (fixture_plan.json).
import json, math
d = json.load(open('specs/we03/fixture_plan.json'))
objs = {o['id']: o for o in d['objects']}
sets = {k: set(v) for k, v in d['sets'].items()}
def dist(o, x, z):
    b = o['b']; dx = max(b[0] - x, 0, x - b[2]); dz = max(b[1] - z, 0, z - b[3]); return math.hypot(dx, dz)
def pos(s, t):
    if s['kind'] != 'path':
        i = min(len(s['stops']) - 1, int(t // s['hold_seconds'])) if t < s['sim_seconds'] else len(s['stops']) - 1; return s['stops'][i]
    dd = s['speed_mps'] * min(t, s['sim_seconds']); w = s['waypoints']
    for i in range(len(w) - 1):
        L = math.dist(w[i], w[i + 1])
        if dd <= L or i == len(w) - 2:
            f = min(1, dd / L); return (w[i][0] + (w[i + 1][0] - w[i][0]) * f, w[i][1] + (w[i + 1][1] - w[i][1]) * f)
        dd -= L
out = {}
for setk in sorted(sets, key=lambda k: len(sets[k])):
    if len(sets[setk]) not in (57, 120): continue
    for s in d['replay_scenarios']:
        res = set(); enters = leaves = 0; mx = 0; mn = 10**9; ent_rate = 0
        for k in range(int(s['sim_seconds'] * 10) + 1):
            x, z = pos(s, k / 10); new = set()
            for i in sets[setk]:
                dd = dist(objs[i], x, z)
                if dd <= 650 or (i in res and dd <= 750): new.add(i)
            e = len(new - res); enters += e; leaves += len(res - new); ent_rate = max(ent_rate, e); res = new; mx = max(mx, len(res)); mn = min(mn, len(res))
        out[f"{len(sets[setk])}/{s['name']}"] = dict(resident_min=mn, resident_max=mx, enters=enters, leaves=leaves, max_enters_per_0_1s=ent_rate)
print(json.dumps(out, indent=0))
