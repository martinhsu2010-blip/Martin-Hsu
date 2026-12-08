import json, os, sys, glob
sys.path.insert(0, '/home/claude/c1b/f')
from c1b_oracle import check
from c1b_supp2 import check2
X = '/home/claude/c1b_rev/x'
ext = json.load(open('/home/claude/c1b/f/c1b_real_external_oracle.json'))
art = {n: json.load(open(os.path.join(X, n))) for n in sorted(os.listdir(X)) if n.endswith('.json')}
members = []
for r, d, fs in os.walk(X):
    for f in fs: members.append(os.path.relpath(os.path.join(r, f), X))
ext['asset_dir_paths'] = [p for p in ext['files'] if p.split('/')[0] in ('models', 'textures', 'libs', 'icons')]
inv = json.load(open(glob.glob('/home/claude/c1pre/rev3/**/asset_file_inventory.json', recursive=True)[0]))
req = {f['path']: f['metadata'].get('extensionsRequired', []) for f in inv['files'] if f.get('metadata')}
ext['ext_required'] = {e['edge_id']: (e['to'] in req.get(e['from'], [])) for e in art['dependency_graph.json']['edges'] if e['kind'] == 'extension'}
b = {'archive_members': sorted(members), 'artifacts': art, 'external': ext}
print('check', check(b)); print('check2', check2(b)); print(len(ext['asset_dir_paths']), len(ext['ext_required']), sum(ext['ext_required'].values()))
