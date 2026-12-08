#!/usr/bin/env python3
"""Reviewer-side: synthetic C1b fixtures (TEST_FIXTURE only, fictional assets). Writes fixtures/c1b_fixtures.json."""
import copy, hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c1b_oracle import canon_hash, rev_hash, SCH, INTERP, STATES
H = lambda s: hashlib.sha256(s.encode()).hexdigest()
PRE = ['PHONE_LOW', 'PHONE_MED', 'TABLET_LOW', 'TABLET_MED', 'TABLET_HIGH', 'DESKTOP_MED', 'DESKTOP_HIGH', 'DESKTOP_ULTRA', 'IGPU_LOW', 'IGPU_MED', 'IGPU_HIGH']
paths = {'fx/prop.gltf': 300, 'fx/prop.bin': 4000, 'fx/prop_diff.jpg': 900, 'fx/sw.js': 50}
asset_scope = ['fx/prop.gltf', 'fx/prop.bin', 'fx/prop_diff.jpg']
files = {p: {'bytes': b, 'sha256': H(p), 'role': 'runtime-support' if p == 'fx/sw.js' else 'asset', 'rights_doc': 'NOT_IN_C1A_SCOPE' if p == 'fx/sw.js' else 'PARTIAL', 'rights_op': 'NOT_IN_C1A_SCOPE' if p == 'fx/sw.js' else 'REVIEW_REQUIRED'} for p, b in paths.items()}
def wrap(sid, body):
    a = {'schema_id': sid, 'schema_version': '1.0', 'generated_utc': '2026-12-08T00:00:00Z'}; a.update(body); a['semantic_hash'] = '0' * 64; a['semantic_hash'] = canon_hash(a, sid); return a
def build():
    fr = [{'path': p, 'sha256': f['sha256'], 'bytes': f['bytes'], 'media_type': 'x', 'container': 'x', 'version': None, 'role': f['role'], 'rights_ref': None, 'rights_documentary_status': f['rights_doc'],
           'rights_operational_status': f['rights_op'], 'local_dep_ids': [], 'embedded_ids': [], 'precache_entry_refs': [], 'historical_locators': ['fx'], 'evidence_class': 'FILE_MEASURED', 'unknown_reason': None} for p, f in sorted(files.items())]
    refs = [{'path': p, 'sha256': files[p]['sha256']} for p in asset_scope]
    pr = [{'asset_id': 'VHAP-PRP-001', 'revision': 1, 'revision_hash': rev_hash(refs), 'name': 'prop', 'category': 'PRP', 'kind': 'FILE_MODEL', 'candidate_state': 'OBSERVED_EXISTING', 'production_admitted': False, 'lineage': [],
           'file_refs': refs, 'source_locator': None, 'rights_refs': [], 'grade': None, 'planning_slot_refs': [], 'unknowns': {'units': 'fixture'}},
          {'asset_id': 'VHAP-PRC-001', 'revision': 1, 'revision_hash': rev_hash(refs[:1]), 'name': 'proc', 'category': 'procedural', 'kind': 'PROCEDURAL', 'candidate_state': 'OBSERVED_EXISTING', 'production_admitted': False, 'lineage': [],
           'file_refs': refs[:1], 'source_locator': 'fx:1-2', 'rights_refs': [], 'grade': None, 'planning_slot_refs': [], 'unknowns': {}}]
    ed = [{'edge_id': 'fx/prop.gltf|fx/prop.bin|gltf_buffer|1', 'from': 'fx/prop.gltf', 'to': 'fx/prop.bin', 'kind': 'gltf_buffer', 'status': 'VERIFIED_LOCAL', 'resolution_rule': 'r', 'required': True, 'required_evidence': 'e', 'origin': 'HISTORICAL_A2', 'delta_note': None},
          {'edge_id': 'fx/prop.gltf|fx/prop_diff.jpg|gltf_image|1', 'from': 'fx/prop.gltf', 'to': 'fx/prop_diff.jpg', 'kind': 'gltf_image', 'status': 'VERIFIED_LOCAL', 'resolution_rule': 'r', 'required': True, 'required_evidence': 'e', 'origin': 'HISTORICAL_A2', 'delta_note': None},
          {'edge_id': 'fx/sw.js|fx/prop.gltf|precache|1', 'from': 'fx/sw.js', 'to': 'fx/prop.gltf', 'kind': 'precache', 'status': 'VERIFIED_LOCAL', 'resolution_rule': 'r', 'required': False, 'required_evidence': 'e', 'origin': 'HISTORICAL_A2', 'delta_note': None}]
    rows = []
    for p in sorted(paths):
        for i, pre in enumerate(PRE):
            sc = 'NOT_APPLICABLE' if p == 'fx/sw.js' else ('FALSE' if p.endswith('.bin') else 'TRUE')
            s = {k: 'TRUE' for k in STATES}; s['SCENE_REFERENCED'] = sc; s['RENDER_OBSERVED'] = 'UNOBSERVED'; s['FAILED'] = 'FALSE'; s['UNKNOWN'] = 'FALSE'
            rows.append({'row_id': p + '|' + pre, 'path': p, 'preset': pre, 'states': s, 'interpretation': INTERP[sc], 'render_evidence_ref': None, 'a2_locator': 'fx'})
    car = [{'ur_id': 'UR-A2-901', 'evidence_locator': 'fx', 'severity': 'report_only', 'responsible_next_task': 'T-019C1', 'missing_observation': 'fixture observation', 'verbatim_sha256': H('fixture observation')}]
    agg = {}
    for r in rows:
        a = agg.setdefault(r['preset'], {})
        for s in STATES: k = s + ':' + r['states'][s]; a[k] = a.get(k, 0) + 1
    per = {pre: {'cpu_geometry_union_bytes': 100 + i, 'cpu_instance_alloc_bytes': 10, 'cpu_texture_decoded_known_bytes': 1000, 'gpu_texture_residency_known_subtotal_bytes': 1333, 'unknown_texture_resource_count': 0, 'gpu_basis': 'ESTIMATE_KNOWN_FORMAT_SUBSET', 'program_overhead': 'UNKNOWN'} for i, pre in enumerate(PRE)}
    res = [{'resource_id': 'm1', 'share_key': 'atlas0', 'bytes': 700, 'measure': 'C_GPU_ESTIMATE'}, {'resource_id': 'm2', 'share_key': 'atlas0', 'bytes': 700, 'measure': 'C_GPU_ESTIMATE'}, {'resource_id': 'm3', 'share_key': 'solo', 'bytes': 50, 'measure': 'C_GPU_ESTIMATE'}]
    ma = {'asset_dir_file_count': 3, 'asset_dir_bytes': 5200, 'all_local_file_count': 3, 'all_local_bytes': 5200, 'dedup_view_bytes': 5200, 'runtime_ledger_file_count': 4, 'runtime_ledger_bytes': 5250}
    cs = {'VERIFIED_LOCAL': 3}; co = {'HISTORICAL_A2': 3}
    art = {'file_catalog.json': wrap('C1B_FILE_V1', {'records': fr}), 'prototype_catalog.json': wrap('C1B_PROTO_V1', {'prototypes': pr, 'registry_note': 'fx'}),
           'dependency_graph.json': wrap('C1B_DEP_V1', {'edges': ed, 'counts_by_status': cs, 'counts_by_origin': co, 'delta_ledger': []}), 'usage_crosswalk.json': wrap('C1B_USE_V1', {'rows': rows, 'carried_records': car, 'aggregates': agg}),
           'storage_accounting.json': wrap('C1B_STO_V1', {'metric_a_file_bytes': ma, 'per_preset': [dict(preset=p, **v) for p, v in per.items()], 'resources': res, 'resource_totals': {'C_GPU_ESTIMATE': 750}, 'measured_vram_claimed': False, 'grand_total_across_measures': None}),
           'catalog_schema.json': wrap('C1B_SCHEMA_V1', {'schemas': SCH['schemas']}), 'schema_dispatch.json': wrap('C1B_DISPATCH_V1', {'dispatch': SCH['dispatch']})}
    art['manifest.json'] = {'schema_id': 'C1B_MANIFEST_V1', 'schema_version': '1.0', 'generated_utc': 'x', 'members': [{'path': n, 'bytes': 1, 'sha256': H(n)} for n in sorted(art)]}
    ext = {'files': copy.deepcopy(files), 'asset_scope': asset_scope, 'protos': {'VHAP-PRP-001': {'kind': 'FILE_MODEL', 'paths': asset_scope}, 'VHAP-PRC-001': {'kind': 'PROCEDURAL', 'paths': asset_scope[:1]}},
           'edges': {e['edge_id']: {k: e[k] for k in ('from', 'to', 'kind', 'status')} for e in ed}, 'rows': {r['row_id']: {'states': r['states'], 'interpretation': r['interpretation']} for r in rows},
           'carried': {'UR-A2-901': H('fixture observation')}, 'carried_loc': {'UR-A2-901': 'fx'}, 'storage': {'metric_a': ma, 'per_preset': per, 'resource_totals': {'C_GPU_ESTIMATE': 750}}}
    return {'archive_members': sorted(art), 'artifacts': art, 'external': ext}
def rehash(b):
    for n, sid in SCH['dispatch'].items():
        if n != 'manifest.json' and n in b['artifacts']: b['artifacts'][n]['semantic_hash'] = canon_hash(b['artifacts'][n], sid)
    return b
M = {}
def mut(k, primary, fn, rh=True):
    b = build(); fn(b); M[k] = {'primary': primary, 'bundle': rehash(b) if rh else b}
A = lambda b, n: b['artifacts'][n]
def nc07(b): A(b, 'prototype_catalog.json')['prototypes'][1]['asset_id'] = 'VHAP-PRP-001'
def nc08(b):
    nb = H('changed'); b['external']['files']['fx/prop.bin']['sha256'] = nb; A(b, 'file_catalog.json')['records'][[r['path'] for r in A(b, 'file_catalog.json')['records']].index('fx/prop.bin')]['sha256'] = nb
def nc09(b):
    d = A(b, 'dependency_graph.json'); d['edges'] = [e for e in d['edges'] if e['kind'] != 'gltf_image']; d['counts_by_status'] = {'VERIFIED_LOCAL': 2}; d['counts_by_origin'] = {'HISTORICAL_A2': 2}
def edge_to(t):
    def f(b):
        e = [e for e in A(b, 'dependency_graph.json')['edges'] if e['kind'] == 'gltf_buffer'][0]; e['to'] = t
    return f
def row_state(b, fn):
    r = [r for r in A(b, 'usage_crosswalk.json')['rows'] if r['row_id'] == 'fx/prop.gltf|PHONE_LOW'][0]; fn(r)
    u = A(b, 'usage_crosswalk.json'); u['aggregates'] = {}
    for r in u['rows']:
        a = u['aggregates'].setdefault(r['preset'], {})
        for s in STATES: k = s + ':' + r['states'][s]; a[k] = a.get(k, 0) + 1
def nc11a(b): row_state(b, lambda r: r['states'].__setitem__('RENDER_OBSERVED', 'TRUE'))
def nc11b(b): row_state(b, lambda r: r.__setitem__('interpretation', 'UNUSED'))
def nc12(b):
    s = A(b, 'storage_accounting.json'); s['measured_vram_claimed'] = True
    for p in s['per_preset']: p['gpu_texture_residency_known_subtotal_bytes'] = 5200; p['gpu_basis'] = 'MEASURED_VRAM'
def nc13(b): A(b, 'storage_accounting.json')['resource_totals'] = {'C_GPU_ESTIMATE': 1450}
def nc19a(b): A(b, 'manifest.json')['members'] = [m for m in A(b, 'manifest.json')['members'] if m['path'] != 'usage_crosswalk.json']
def nc19b(b): b['archive_members'].append('extra_unlisted.json')
def nc20a(b): A(b, 'prototype_catalog.json')['prototypes'][0]['name'] = 'renamed'
def shuf(b):
    for n, k in (('file_catalog.json', 'records'), ('dependency_graph.json', 'edges'), ('usage_crosswalk.json', 'rows'), ('prototype_catalog.json', 'prototypes')): A(b, n)[k].reverse()
    A(b, 'storage_accounting.json')['per_preset'].reverse(); A(b, 'prototype_catalog.json')['prototypes'][0]['file_refs'].reverse()
def iso(b): A(b, 'prototype_catalog.json')['prototypes'][0]['production_admitted'] = True
def rights(b): A(b, 'file_catalog.json')['records'][0]['rights_operational_status'] = 'ELIGIBLE_FOR_SEPARATE_ADMISSION_REVIEW'
mut('NC-C1-07', 'C1-03/CAT_ID_DUPLICATE', nc07); mut('NC-C1-08', 'C1-03/CAT_REVISION_BYTES', nc08); mut('NC-C1-09', 'C1-04/DEP_EDGE_SET', nc09)
mut('NC-C1-10a', 'C1-04/DEP_PATH_ESCAPE', edge_to('../outside/prop.bin')); mut('NC-C1-10b', 'C1-04/DEP_CASE', edge_to('FX/Prop.bin'))
mut('NC-C1-11a', 'C1-05/USE_RENDER_UNSUPPORTED', nc11a); mut('NC-C1-11b', 'C1-05/USE_INTERPRETATION', nc11b); mut('NC-C1-12', 'C1-05/STO_VRAM_CLAIM', nc12); mut('NC-C1-13', 'C1-05/STO_DOUBLECOUNT', nc13)
mut('NC-C1-19a', 'C1-09/D1_OMITTED_FROM_MANIFEST', nc19a, False); mut('NC-C1-19b', 'C1-09/D1_UNLISTED_JSON', nc19b, False); mut('NC-C1-20a', 'C1-09/D2_SEMANTIC_HASH', nc20a, False)
mut('NC-C1-20c_POSITIVE_CONTROL', None, shuf, False); mut('X-ISO-production_admitted', 'C1-10/ISO_PRODUCTION_ADMITTED', iso); mut('X-RIGHTS-status', 'C1-02/R1_RIGHTS_STATUS', rights)
os.makedirs('fixtures', exist_ok=True)
json.dump({'note': 'TEST_FIXTURE only; fictional assets; synthetic external', 'valid': build(), 'mutations': M}, open('fixtures/c1b_fixtures.json', 'w'), sort_keys=True)
print(len(M), 'mutations')
