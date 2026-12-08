#!/usr/bin/env python3
"""Reviewer-side: builds the real external oracle (c1b_real_external_oracle.json) and a reference conforming bundle (ref_out/)."""
import hashlib, json, os, sys, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c1b_oracle import canon_hash, rev_hash, SCH, INTERP, STATES
R3 = '/home/claude/c1pre/rev3/'; REPO = '/home/claude/martin-hsu/'; BASE = '7d1681e20db4fed0fd726ff860f136b19ef38814'
ld = lambda f: json.load(open(R3 + f))
inv, dep, use, sto, srcl = ld('asset_file_inventory.json'), ld('asset_dependency_graph.json'), ld('asset_runtime_usage.json'), ld('asset_storage_accounting.json'), ld('asset_source_ledger.json')
tsv = [l.rstrip('\n').split('\t') for l in open(REPO + 'specs/we04/c1/freeze/runtime_ledger_BASE_29b06306.tsv')]
ler = {r['path']: r for r in json.load(open('/home/claude/c1a_rev/x/license_evidence_register.json'))['records']}
ERR = {'css/app.css': ('UNKNOWN', 'BLOCKED'), 'libs/draco/draco_decoder.js': ('PARTIAL', 'REVIEW_REQUIRED'), 'libs/draco/draco_decoder.wasm': ('PARTIAL', 'REVIEW_REQUIRED'), 'libs/draco/draco_wasm_wrapper.js': ('PARTIAL', 'REVIEW_REQUIRED')}
def role(p): return 'asset' if p.startswith(('models/', 'textures/', 'fonts/', 'icons/')) else 'component' if p.startswith('libs/') else 'runtime-support'
def rights(p):
    if p in ERR: return ERR[p]
    r = ler.get(p); return (r['documentary_status'], r['operational_status']) if r else ('NOT_IN_C1A_SCOPE', 'NOT_IN_C1A_SCOPE')
files = {t[0]: {'bytes': int(t[1]), 'sha256': t[2], 'role': role(t[0]), 'rights_doc': rights(t[0])[0], 'rights_op': rights(t[0])[1]} for t in tsv}
assert len(files) == 104
for p, f in files.items():
    if p in ler: assert ler[p]['local_sha256'] == f['sha256']
# registry (reviewer-frozen)
models = sorted(x['path'] for x in inv['files'] if x['container'] in ('GLB', 'glTF'))
fam = {'CHR': [p for p in models if p.split('/')[-1] in ('Michelle.glb', 'Soldier.glb', 'Xbot.glb')],
       'VEH': [p for p in models if 'cars/' in p or p.endswith('ferrari.glb')], 'PRP': [p for p in models if '/polyhaven/' in p]}
assert sum(map(len, fam.values())) == 14
reg = {}
for k, ps in fam.items():
    for i, p in enumerate(sorted(ps), 1): reg[p] = 'VHAP-%s-%03d' % (k, i)
for i, pr in enumerate(sorted(srcl['procedural_producers'], key=lambda x: x['id']), 1): reg[pr['id']] = 'VHAP-PRC-%03d' % i
# edges
cnt = {}; edges = []
fm = {x['path']: x for x in inv['files']}
for e in dep['edges']:
    k = (e['from'], e['to'], e['kind']); cnt[k] = cnt.get(k, 0) + 1
    if e['kind'] in ('gltf_buffer', 'gltf_image', 'import_map', 'source_constructed'): req, ev = True, 'frozen kind rule: loader-required'
    elif e['kind'] == 'precache': req, ev = False, 'precache listing is not a boot requirement'
    elif e['kind'] == 'extension': req = e['to'] in fm.get(e['from'], {}).get('metadata', {}).get('extensionsRequired', []); ev = 'glTF extensionsRequired of the source file'
    else: req, ev = None, 'static reference only; boot requirement not observed per edge'
    edges.append({'edge_id': '%s|%s|%s|%d' % (k + (cnt[k],)), 'from': e['from'], 'to': e['to'], 'kind': e['kind'], 'status': e['status'], 'resolution_rule': e['resolution_rule'], 'required': req, 'required_evidence': ev, 'origin': 'HISTORICAL_A2', 'delta_note': None})
assert len(edges) == 293
# usage
def st(v): return 'TRUE' if v is True else 'FALSE' if v is False else v
rows = []
for pr, pv in use['presets'].items():
    for p, a in pv['per_asset'].items():
        s = {k: st(a[k]) for k in STATES}
        s['FETCHED'] = st(a['FETCHED']['fetched']); s['RENDER_OBSERVED'] = 'UNOBSERVED' if a['RENDER_OBSERVED'] is None else st(a['RENDER_OBSERVED'])
        rows.append({'row_id': p + '|' + pr, 'path': p, 'preset': pr, 'states': s, 'interpretation': INTERP[s['SCENE_REFERENCED']], 'render_evidence_ref': None, 'a2_locator': 'asset_runtime_usage.json#presets/%s/per_asset/%s' % (pr, p)})
assert len(rows) == 1122
car = json.load(open(REPO + 'specs/we04/a2/stage3/unresolved_register.json'))
car = car if isinstance(car, list) else next(v for v in car.values() if isinstance(v, list))
carried = [{'ur_id': c['id'] if 'id' in c else c['ur_id'], 'evidence_locator': c['evidence'], 'severity': 'report_only', 'responsible_next_task': 'T-019C1', 'missing_observation': c['missing_observation'], 'verbatim_sha256': hashlib.sha256(c['missing_observation'].encode()).hexdigest()} for c in car if (c.get('id') or c.get('ur_id')) in ('UR-A2-012', 'UR-A2-013', 'UR-A2-014')]
assert len(carried) == 3
mp = sto['metric_2_3_runtime_estimates_by_preset']
per = {p: {'cpu_geometry_union_bytes': v['cpu_geometry_union_bytes'], 'cpu_instance_alloc_bytes': v['cpu_instance_alloc_bytes'], 'cpu_texture_decoded_known_bytes': v['cpu_texture_decoded_known_bytes'], 'gpu_texture_residency_known_subtotal_bytes': v['gpu_texture_residency_known_subtotal_bytes'], 'unknown_texture_resource_count': v['unknown_texture_resource_count'], 'gpu_basis': 'ESTIMATE_KNOWN_FORMAT_SUBSET', 'program_overhead': 'UNKNOWN'} for p, v in mp.items()}
t = inv['totals']
ma = {'asset_dir_file_count': t['tracked_file_count'], 'asset_dir_bytes': t['tracked_file_bytes_total'], 'all_local_file_count': t['all_local_dependency_file_count'], 'all_local_bytes': t['all_local_dependency_bytes_total'], 'dedup_view_bytes': t['all_local_dedup_view_bytes'], 'runtime_ledger_file_count': 104, 'runtime_ledger_bytes': sum(f['bytes'] for f in files.values())}
ext = {'config_id': 'C1B_REAL_EXTERNAL_V1', 'base': BASE, 'files': files, 'asset_scope': sorted(p for p in files if p in fm), 'registry': reg,
       'protos': {}, 'edges': {e['edge_id']: {k: e[k] for k in ('from', 'to', 'kind', 'status')} for e in edges},
       'rows': {r['row_id']: {'states': r['states'], 'interpretation': r['interpretation']} for r in rows},
       'carried': {c['ur_id']: c['verbatim_sha256'] for c in carried}, 'carried_loc': {c['ur_id']: c['evidence_locator'] for c in carried}, 'storage': {'metric_a': ma, 'per_preset': per, 'resource_totals': {}}}
# prototypes + artifacts
by_from = {}
for e in edges:
    if e['kind'] in ('gltf_buffer', 'gltf_image') and e['status'] == 'VERIFIED_LOCAL': by_from.setdefault(e['from'], set()).add(e['to'])
protos = []
for key, aid in sorted(reg.items(), key=lambda kv: kv[1]):
    if key.startswith('PROC_'):
        pr = next(x for x in srcl['procedural_producers'] if x['id'] == key); refs = [{'path': 'index.html', 'sha256': files['index.html']['sha256']}]
        kind, loc, nm, cat = 'PROCEDURAL', pr['source_locator'], key, 'procedural'
    else:
        ps = [key] + sorted(by_from.get(key, [])); refs = [{'path': q, 'sha256': files[q]['sha256']} for q in ps]
        kind, loc, nm, cat = 'FILE_MODEL', None, os.path.splitext(os.path.basename(key))[0], aid.split('-')[1]
    ext['protos'][aid] = {'kind': kind, 'paths': [r['path'] for r in refs]}
    protos.append({'asset_id': aid, 'revision': 1, 'revision_hash': rev_hash(refs), 'name': nm, 'category': cat, 'kind': kind, 'candidate_state': 'OBSERVED_EXISTING', 'production_admitted': False,
                   'lineage': [], 'file_refs': refs, 'source_locator': loc, 'rights_refs': [q for q in ([key] if kind == 'FILE_MODEL' else []) if q in ler], 'grade': None, 'planning_slot_refs': [],
                   'unknowns': {'units': 'not in A2 evidence', 'axis_pivot_bounds': 'not in A2 evidence', 'triangle_count': 'decoder not run in C1b', 'lod_variants': 'not in A2 evidence', 'collision_proxy': 'not in A2 evidence'}})
frecs = []
emb = {}; pre = {}
for e in edges:
    if e['status'] == 'EMBEDDED' and '#' in e['to']: emb.setdefault(e['from'], set()).add(e['to'])
    if e['kind'] == 'precache': pre.setdefault('index.html' if e['to'] == './' else e['to'], set()).add(e['to'])
ldep = {}
for e in edges:
    if e['status'] == 'VERIFIED_LOCAL' and e['kind'] != 'precache': ldep.setdefault(e['from'], set()).add(e['to'])
for p, f in sorted(files.items()):
    m = fm.get(p, {})
    frecs.append({'path': p, 'sha256': f['sha256'], 'bytes': f['bytes'], 'media_type': m.get('container', 'text'), 'container': m.get('container', 'text'), 'version': m.get('version'), 'role': f['role'],
                  'rights_ref': p if p in ler else None, 'rights_documentary_status': f['rights_doc'], 'rights_operational_status': f['rights_op'],
                  'local_dep_ids': sorted(ldep.get(p, [])), 'embedded_ids': sorted(emb.get(p, [])), 'precache_entry_refs': sorted(pre.get(p, [])), 'historical_locators': ['asset_file_inventory.json#files/' + p] if p in fm else [],
                  'evidence_class': m.get('evidence_class', 'FILE_MEASURED'), 'unknown_reason': None if p in fm else 'outside the A2 asset inventory (runtime-support file)'})
def wrap(sid, body):
    a = {'schema_id': sid, 'schema_version': '1.0', 'generated_utc': '2026-12-08T00:00:00Z'}; a.update(body); a['semantic_hash'] = '0' * 64; a['semantic_hash'] = canon_hash(a, sid); return a
agg = {}
for r in rows:
    a = agg.setdefault(r['preset'], {})
    for s in STATES: kk = s + ':' + r['states'][s]; a[kk] = a.get(kk, 0) + 1
cs = {}; co = {}
for e in edges: cs[e['status']] = cs.get(e['status'], 0) + 1; co[e['origin']] = co.get(e['origin'], 0) + 1
art = {'file_catalog.json': wrap('C1B_FILE_V1', {'records': frecs}), 'prototype_catalog.json': wrap('C1B_PROTO_V1', {'prototypes': protos, 'registry_note': 'reviewer-frozen registry c1b_asset_id_registry.json'}),
       'dependency_graph.json': wrap('C1B_DEP_V1', {'edges': edges, 'counts_by_status': cs, 'counts_by_origin': co, 'delta_ledger': []}),
       'usage_crosswalk.json': wrap('C1B_USE_V1', {'rows': rows, 'carried_records': carried, 'aggregates': agg}),
       'storage_accounting.json': wrap('C1B_STO_V1', {'metric_a_file_bytes': ma, 'per_preset': [dict(preset=p, **v) for p, v in per.items()], 'resources': [], 'resource_totals': {}, 'measured_vram_claimed': False, 'grand_total_across_measures': None}),
       'catalog_schema.json': wrap('C1B_SCHEMA_V1', {'schemas': SCH['schemas']}), 'schema_dispatch.json': wrap('C1B_DISPATCH_V1', {'dispatch': SCH['dispatch']})}
os.makedirs('ref_out', exist_ok=True)
mem = []
for n, a in art.items():
    b = json.dumps(a, sort_keys=True, indent=1).encode(); open('ref_out/' + n, 'wb').write(b); mem.append({'path': n, 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()})
art['manifest.json'] = {'schema_id': 'C1B_MANIFEST_V1', 'schema_version': '1.0', 'generated_utc': '2026-12-08T00:00:00Z', 'members': mem}
json.dump(art['manifest.json'], open('ref_out/manifest.json', 'w'), indent=1)
json.dump(ext, open('c1b_real_external_oracle.json', 'w'), indent=1, sort_keys=True)
json.dump({'rule': 'asset_id registry (reviewer-frozen, no reuse after retirement)', 'registry': dict(sorted(reg.items()))}, open('c1b_asset_id_registry.json', 'w'), indent=1)
json.dump({'archive_members': sorted(list(art) ), 'artifacts': art, 'external': ext}, open('ref_bundle.json', 'w'))
print('ok', len(reg), len(frecs), len(edges), len(rows))
