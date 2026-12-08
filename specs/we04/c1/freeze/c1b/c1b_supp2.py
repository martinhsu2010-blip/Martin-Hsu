#!/usr/bin/env python3
"""Reviewer-side supplement 2: extra assertions + isolated-variant fixtures. Writes fixtures/c1b_fixtures_supp2.json."""
import copy, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_fixtures_b as B
from c1b_oracle import check, canon_hash, rev_hash, STATES, SCH

def check2(b):
    """Supplement 2 assertions; check() runs first (caller unions). Needs ext edges; ext_required / asset_dir_paths optional."""
    F = set(); ext = b['external']; A = b['artifacts']; FC = A['file_catalog.json']
    ex = ext['edges']; exp = {}
    for eid, e in ex.items():
        d = exp.setdefault(e['from'], {'l': set(), 'e': set()})
        if e['status'] == 'VERIFIED_LOCAL' and e['kind'] != 'precache': d['l'].add(e['to'])
        if e['status'] == 'EMBEDDED' and '#' in e['to']: d['e'].add(e['to'])
    pre = {}
    for eid, e in ex.items():
        if e['kind'] == 'precache': pre.setdefault('index.html' if e['to'] == './' else e['to'], set()).add(e['to'])
    for r in FC['records']:
        p = r['path']; d = exp.get(p, {'l': set(), 'e': set()})
        for got, want in ((r['local_dep_ids'], d['l']), (r['embedded_ids'], d['e']), (r['precache_entry_refs'], set(pre.get(p, [])))):
            if len(got) != len(set(got)) or set(got) != want: F.add('C1-04/CAT_EDGE_FIELDS')
    for e in A['dependency_graph.json']['edges']:
        if e['kind'] == 'extension' and 'ext_required' in ext and ext['ext_required'].get(e['edge_id']) != e['required']: F.add('C1-04/EXT_REQUIRED')
    if 'asset_dir_paths' in ext:
        ma = A['storage_accounting.json']['metric_a_file_bytes']; fr = {r['path']: r for r in FC['records']}
        if ma['asset_dir_file_count'] != len(ext['asset_dir_paths']) or ma['asset_dir_bytes'] != sum(fr[q]['bytes'] for q in ext['asset_dir_paths']): F.add('C1-05/STO_FILE_SUM')
    return sorted(F)

def build2():
    b = B.build(); b['external']['rows'] = copy.deepcopy(b['external']['rows']); A = lambda n: b['artifacts'][n]; ed = A('dependency_graph.json')['edges']
    t = copy.deepcopy(ed[1])
    d = dict(t, edge_id=t['edge_id'][:-1] + '2')                                    # duplicate triple n=2
    em = dict(t, edge_id='fx/prop.gltf|fx/prop.gltf#IMAGE_BV_0|gltf_image|1', to='fx/prop.gltf#IMAGE_BV_0', status='EMBEDDED')
    x = dict(t, edge_id='fx/prop.gltf|KHR_materials_specular|extension|1', to='KHR_materials_specular', kind='extension', status='EMBEDDED', required=False)
    ed += [d, em, x]
    g = A('dependency_graph.json'); g['counts_by_status'] = {'VERIFIED_LOCAL': 4, 'EMBEDDED': 2}; g['counts_by_origin'] = {'HISTORICAL_A2': 6}
    for r in A('file_catalog.json')['records']:
        if r['path'] == 'fx/prop.gltf': r['local_dep_ids'] = ['fx/prop.bin', 'fx/prop_diff.jpg']; r['embedded_ids'] = ['fx/prop.gltf#IMAGE_BV_0']; r['precache_entry_refs'] = ['fx/prop.gltf']
    ma = A('storage_accounting.json')['metric_a_file_bytes']; ma['asset_dir_file_count'] = 2; ma['asset_dir_bytes'] = 4300
    b['external']['storage']['metric_a'] = copy.deepcopy(ma)
    for e in (d, em, x): b['external']['edges'][e['edge_id']] = {k: e[k] for k in ('from', 'to', 'kind', 'status')}
    b['external']['ext_required'] = {x['edge_id']: False}; b['external']['asset_dir_paths'] = ['fx/prop.gltf', 'fx/prop.bin']
    return B.rehash(b)

M = {}
def mut(k, primary, fn, rh=True, also=()):
    b = build2(); fn(b); M[k] = {'primary': primary, 'allowed_also': sorted(also), 'bundle': B.rehash(b) if rh else b}
A = lambda b, n: b['artifacts'][n]
rec = lambda b, p: [r for r in A(b, 'file_catalog.json')['records'] if r['path'] == p][0]
edg = lambda b, eid: [e for e in A(b, 'dependency_graph.json')['edges'] if e['edge_id'] == eid][0]
def agg(b):
    u = A(b, 'usage_crosswalk.json'); u['aggregates'] = {}
    for r in u['rows']:
        a = u['aggregates'].setdefault(r['preset'], {})
        for s in STATES: k = s + ':' + r['states'][s]; a[k] = a.get(k, 0) + 1
def row(b, rid): return [r for r in A(b, 'usage_crosswalk.json')['rows'] if r['row_id'] == rid][0]
def retarget(to, dep):
    def f(b):
        e = edg(b, 'fx/prop.gltf|fx/prop.bin|gltf_buffer|1'); e['to'] = to; e['edge_id'] = 'fx/prop.gltf|%s|gltf_buffer|1' % to
        b['external']['edges'].pop('fx/prop.gltf|fx/prop.bin|gltf_buffer|1'); b['external']['edges'][e['edge_id']] = {k: e[k] for k in ('from', 'to', 'kind', 'status')}
        rec(b, 'fx/prop.gltf')['local_dep_ids'] = sorted({to, 'fx/prop_diff.jpg'})
    return f
mut('S2-01_edge_list_missing_dep', 'C1-04/CAT_EDGE_FIELDS', lambda b: rec(b, 'fx/prop.gltf').__setitem__('local_dep_ids', ['fx/prop_diff.jpg']))
mut('S2-02_edge_list_duplicate', 'C1-04/CAT_EDGE_FIELDS', lambda b: rec(b, 'fx/prop.gltf').__setitem__('local_dep_ids', ['fx/prop.bin', 'fx/prop.bin', 'fx/prop_diff.jpg']))
mut('S2-03_embedded_ids_empty', 'C1-04/CAT_EDGE_FIELDS', lambda b: rec(b, 'fx/prop.gltf').__setitem__('embedded_ids', []))
mut('S2-04_precache_refs_empty', 'C1-04/CAT_EDGE_FIELDS', lambda b: rec(b, 'fx/prop.gltf').__setitem__('precache_entry_refs', []))
mut('S2-05_extension_required_flag', 'C1-04/EXT_REQUIRED', lambda b: edg(b, 'fx/prop.gltf|KHR_materials_specular|extension|1').__setitem__('required', True))
mut('S2-06_asset_dir_conflated_with_all_local', 'C1-05/STO_FILE_SUM', lambda b: A(b, 'storage_accounting.json')['metric_a_file_bytes'].update(asset_dir_file_count=3, asset_dir_bytes=5200))
mut('S2-07_counts_wrong', 'C1-04/DEP_COUNTS', lambda b: A(b, 'dependency_graph.json').__setitem__('counts_by_status', {'VERIFIED_LOCAL': 3, 'EMBEDDED': 2}))
mut('S2-08_required_rule', 'C1-04/DEP_REQUIRED_RULE', lambda b: edg(b, 'fx/prop.gltf|fx/prop.bin|gltf_buffer|1').__setitem__('required', False))
mut('S2-09_unresolved', 'C1-04/DEP_UNRESOLVED', retarget('fx/missing.bin', 0))
mut('S2-10_escape_leading_slash', 'C1-04/DEP_PATH_ESCAPE', retarget('/fx/prop.bin', 0))
mut('S2-11_escape_url', 'C1-04/DEP_PATH_ESCAPE', retarget('https://example.com/prop.bin', 0))
mut('S2-12_case', 'C1-04/DEP_CASE', retarget('FX/Prop.bin', 0))
mut('S2-13_grand_total', 'C1-05/STO_GRAND_TOTAL', lambda b: A(b, 'storage_accounting.json').__setitem__('grand_total_across_measures', 5200))
mut('S2-14_vram_flag_only', 'C1-05/STO_VRAM_CLAIM', lambda b: A(b, 'storage_accounting.json').__setitem__('measured_vram_claimed', True))
def gb(b): A(b, 'storage_accounting.json')['per_preset'][0]['gpu_basis'] = 'MEASURED_VRAM'
mut('S2-15_vram_basis_only', 'C1-05/STO_VRAM_CLAIM', gb, also=['C1-05/STO_PRESET'])
mut('S2-16_unobserved_to_UNUSED', 'C1-05/USE_INTERPRETATION', lambda b: row(b, 'fx/prop.bin|PHONE_LOW').__setitem__('interpretation', 'UNUSED'))
mut('S2-17_carried_hash', 'C1-05/USE_CARRIED', lambda b: A(b, 'usage_crosswalk.json')['carried_records'][0].__setitem__('verbatim_sha256', '0' * 64))
mut('S2-18_carried_locator', 'C1-05/USE_CARRIED', lambda b: A(b, 'usage_crosswalk.json')['carried_records'][0].__setitem__('evidence_locator', 'other'))
mut('S2-19_carried_omitted', 'C1-05/USE_CARRIED', lambda b: A(b, 'usage_crosswalk.json').__setitem__('carried_records', []))
def drop(b): u = A(b, 'usage_crosswalk.json'); u['rows'] = [r for r in u['rows'] if r['row_id'] != 'fx/prop.bin|PHONE_LOW']; agg(b)
mut('S2-20_row_dropped', 'C1-05/USE_ROW_SET', drop)
def ms(b): r = row(b, 'fx/prop.gltf|PHONE_LOW'); r['states']['SCENE_REFERENCED'] = 'UNKNOWN'; r['interpretation'] = 'UNKNOWN_NO_PATCHING'; agg(b)
mut('S2-21_row_state_mismatch', 'C1-05/USE_ROW_MISMATCH', ms)
def ag(b): A(b, 'usage_crosswalk.json')['aggregates']['PHONE_LOW']['FETCHED:TRUE'] += 1
mut('S2-22_aggregate', 'C1-05/USE_AGG', ag)
mut('S2-23_role', 'C1-03/CAT_ROLE', lambda b: rec(b, 'fx/prop.bin').__setitem__('role', 'component'))
mut('S2-24_bytes', 'C1-01/S1_LOCAL_BYTES', lambda b: rec(b, 'fx/prop.bin').__setitem__('bytes', 4001), also=['C1-05/STO_FILE_SUM'])
mut('S2-25_path_set', 'C1-01/S1_PATH_SET', lambda b: A(b, 'file_catalog.json').__setitem__('records', [r for r in A(b, 'file_catalog.json')['records'] if r['path'] != 'fx/sw.js']), also=['C1-05/STO_FILE_SUM', 'C1-04/CAT_EDGE_FIELDS'])
def ps(b): p = A(b, 'prototype_catalog.json')['prototypes'][0]; p['file_refs'] = p['file_refs'][:2]; p['revision_hash'] = rev_hash(p['file_refs'])
mut('S2-26_proto_refs_set', 'C1-03/CAT_PROTO_SET', ps)
def orp(b):
    p = A(b, 'prototype_catalog.json')['prototypes'][0]; p['file_refs'][0] = {'path': 'fx/ghost.bin', 'sha256': '1' * 64}; p['revision_hash'] = rev_hash(p['file_refs'])
mut('S2-27_orphan_ref', 'C1-03/CAT_ORPHAN_REF', orp, also=['C1-03/CAT_PROTO_SET'])
mut('S2-28_revision_hash_only', 'C1-03/CAT_REVISION_BYTES', lambda b: A(b, 'prototype_catalog.json')['prototypes'][0].__setitem__('revision_hash', '2' * 64))
mut('S2-29_schema_missing_key', 'C1-09/SCHEMA_C1B_FILE_V1', lambda b: A(b, 'file_catalog.json')['records'][0].pop('sha256'), rh=False, also=['C1-02/R1_RIGHTS_STATUS'][:0])
mut('S2-30_dispatch_artifact_missing', 'C1-09/D1_DISPATCH_ARTIFACT_MISSING', lambda b: b['archive_members'].remove('schema_dispatch.json'), rh=False)
mut('S2-31_unsafe_members', 'C1-01/S3_UNSAFE_MEMBER', lambda b: b['archive_members'].extend(['../evil.txt', '/abs.txt']), rh=False)
def shuf(b):
    for n, k in (('file_catalog.json', 'records'), ('dependency_graph.json', 'edges')): A(b, n)[k].reverse()
    r = rec(b, 'fx/prop.gltf'); r['local_dep_ids'].reverse()
    A(b, 'prototype_catalog.json')['prototypes'][0]['file_refs'].reverse()
mut('S2-32_POSITIVE_CONTROL_inner_shuffle', None, shuf, rh=False)

def run():
    out = {}; v = build2(); out['valid2'] = sorted(set(check(v)) | set(check2(v)))
    for k, m in M.items(): out[k] = sorted(set(check(m['bundle'])) | set(check2(m['bundle'])))
    return out
if __name__ == '__main__':
    os.makedirs('fixtures', exist_ok=True)
    json.dump({'note': 'TEST_FIXTURE supplement 2; isolated single-fault variants; fictional assets', 'valid': build2(), 'mutations': M}, open('fixtures/c1b_fixtures_supp2.json', 'w'), sort_keys=True)
    res = run(); bad = 0
    for k, r in res.items():
        if k == 'valid2' or 'POSITIVE' in k: ok = r == []
        else: pm = M[k]['primary']; ok = pm in r and set(r) - {pm} <= set(M[k]['allowed_also'])
        bad += not ok; print('OK ' if ok else 'BAD', k, r)
    print('bad', bad)
