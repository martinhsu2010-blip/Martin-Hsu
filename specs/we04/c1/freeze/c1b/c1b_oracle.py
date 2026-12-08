#!/usr/bin/env python3
"""Claude-review independent oracle for C1b artifacts (reviewer-authored). check(bundle) -> sorted failing 'GATE/ASSERTION' list."""
import hashlib, json, os, sys
from jsonschema import Draft202012Validator
HERE = os.path.dirname(os.path.abspath(__file__))
SCH = json.load(open(os.path.join(HERE, 'c1b_schemas.json')))
REQ_TRUE = {'gltf_buffer', 'gltf_image', 'import_map', 'source_constructed'}
STATES = ['FILE_PRESENT', 'SOURCE_REFERENCED', 'PRECACHE_LISTED', 'FETCHED', 'DECODED_LOADED', 'SCENE_REFERENCED', 'RENDER_OBSERVED', 'FAILED', 'UNKNOWN']
INTERP = {'TRUE': 'OBSERVED_AT_BOOT', 'FALSE': 'UNOBSERVED_AT_BOOT', 'NOT_APPLICABLE': 'NOT_SCENE_ASSET', 'UNKNOWN': 'UNKNOWN_NO_PATCHING'}

def canon_hash(obj, sid):
    o = {k: v for k, v in obj.items() if k not in SCH['volatile_keys']}
    sk = SCH['sort_keys_for_semantic_hash'].get(sid)
    if sk: o[sk[0]] = sorted(o[sk[0]], key=lambda r: r[sk[1]])
    for key, fld in SCH['extra_sort_for_semantic_hash'].get(sid, []):
        if isinstance(o.get(key), list): o[key] = sorted(o[key], key=lambda r: r[fld])
    for k, v in list(o.items()):
        if isinstance(v, list):
            for r in v:
                if isinstance(r, dict):
                    for kk, vv in list(r.items()):
                        if isinstance(vv, list) and all(isinstance(x, str) for x in vv): r[kk] = sorted(vv)
                        if kk == 'file_refs': r[kk] = sorted(vv, key=lambda q: q['path'])
            if all(isinstance(x, str) for x in v): o[k] = sorted(v)
    return hashlib.sha256(json.dumps(o, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()

def rev_hash(refs): return hashlib.sha256('\n'.join(sorted('%s:%s' % (r['path'], r['sha256']) for r in refs)).encode()).hexdigest()

def check(b):
    F = set(); ext = b['external']; A = b['artifacts']; disp = SCH['dispatch']
    jsons = {m for m in b['archive_members'] if m.endswith('.json')}; man = A.get('manifest.json')
    listed = {m['path'] for m in man['members']} if man else set()
    for p in jsons:
        if p not in disp: F.add('C1-09/D1_UNLISTED_JSON')
        elif p != 'manifest.json' and p not in listed: F.add('C1-09/D1_OMITTED_FROM_MANIFEST')
    for p in disp:
        if p not in jsons: F.add('C1-09/D1_DISPATCH_ARTIFACT_MISSING')
    for m in b['archive_members']:
        if m.startswith('/') or '..' in m.split('/'): F.add('C1-01/S3_UNSAFE_MEMBER')
    for name, sid in disp.items():
        if name in A and list(Draft202012Validator(SCH['schemas'][sid]).iter_errors(A[name])): F.add('C1-09/SCHEMA_' + sid)
    if any(f.startswith('C1-09/SCHEMA_') for f in F): return sorted(F)
    for name, sid in disp.items():
        if name in A and name != 'manifest.json' and A[name]['semantic_hash'] != canon_hash(A[name], sid): F.add('C1-09/D2_SEMANTIC_HASH')
    FC, PC, DG, UC, SA = (A['file_catalog.json'], A['prototype_catalog.json'], A['dependency_graph.json'], A['usage_crosswalk.json'], A['storage_accounting.json'])
    # C1-01 / C1-02 files
    fr = {r['path']: r for r in FC['records']}
    if len(fr) != len(FC['records']) or set(fr) != set(ext['files']): F.add('C1-01/S1_PATH_SET')
    for p, r in fr.items():
        e = ext['files'].get(p)
        if e:
            if r['sha256'] != e['sha256'] or r['bytes'] != e['bytes']: F.add('C1-01/S1_LOCAL_BYTES')
            if r['role'] != e['role']: F.add('C1-03/CAT_ROLE')
            if (r['rights_documentary_status'], r['rights_operational_status']) != (e['rights_doc'], e['rights_op']): F.add('C1-02/R1_RIGHTS_STATUS')
    # C1-03 prototypes
    ids = [p['asset_id'] for p in PC['prototypes']]
    if len(set(ids)) != len(ids): F.add('C1-03/CAT_ID_DUPLICATE')
    if set(ids) != set(ext['protos']): F.add('C1-03/CAT_PROTO_SET')
    for p in PC['prototypes']:
        e = ext['protos'].get(p['asset_id'])
        if e and (p['kind'] != e['kind'] or sorted(r['path'] for r in p['file_refs']) != sorted(e['paths'])): F.add('C1-03/CAT_PROTO_SET')
        for r in p['file_refs']:
            f = fr.get(r['path'])
            if f is None or f['sha256'] != r['sha256']: F.add('C1-03/CAT_ORPHAN_REF')
        if p['revision_hash'] != rev_hash(p['file_refs']) or (p['file_refs'] and any(fr.get(r['path']) and fr[r['path']]['sha256'] != r['sha256'] for r in p['file_refs'])): F.add('C1-03/CAT_REVISION_BYTES')
        if p['file_refs'] and all(fr.get(r['path']) for r in p['file_refs']) and p['revision_hash'] != rev_hash([{'path': r['path'], 'sha256': fr[r['path']]['sha256']} for r in p['file_refs']]): F.add('C1-03/CAT_REVISION_BYTES')
        if p['production_admitted'] is not False: F.add('C1-10/ISO_PRODUCTION_ADMITTED')
    # C1-04 dependencies
    hist = sorted(e['edge_id'] for e in DG['edges'] if e['origin'] == 'HISTORICAL_A2')
    if hist != sorted(ext['edges']): F.add('C1-04/DEP_EDGE_SET')
    low = {p.lower(): p for p in fr}
    for e in DG['edges']:
        x = ext['edges'].get(e['edge_id'])
        if x and (x['from'], x['to'], x['kind'], x['status']) != (e['from'], e['to'], e['kind'], e['status']): F.add('C1-04/DEP_EDGE_SET')
        if e['status'] == 'VERIFIED_LOCAL':
            t = e['to']
            if t.startswith('/') or '..' in t.split('/') or '://' in t: F.add('C1-04/DEP_PATH_ESCAPE')
            elif t not in fr and t != './' and t.split('#')[0] not in fr:
                F.add('C1-04/DEP_CASE' if t.lower() in low else 'C1-04/DEP_UNRESOLVED')
        if e['kind'] in REQ_TRUE and e['required'] is not True: F.add('C1-04/DEP_REQUIRED_RULE')
        if e['kind'] == 'precache' and e['required'] is not False: F.add('C1-04/DEP_REQUIRED_RULE')
    for key, fld in (('counts_by_status', 'status'), ('counts_by_origin', 'origin')):
        c = {}
        for e in DG['edges']: c[e[fld]] = c.get(e[fld], 0) + 1
        if DG[key] != c: F.add('C1-04/DEP_COUNTS')
    # C1-05 usage
    rows = {r['row_id']: r for r in UC['rows']}
    if len(rows) != len(UC['rows']) or set(rows) != set(ext['rows']): F.add('C1-05/USE_ROW_SET')
    for k, r in rows.items():
        x = ext['rows'].get(k)
        if r['states']['RENDER_OBSERVED'] == 'TRUE' and not r['render_evidence_ref']: F.add('C1-05/USE_RENDER_UNSUPPORTED')
        exp = INTERP[r['states']['SCENE_REFERENCED']] if r['states']['SCENE_REFERENCED'] in INTERP else None
        if r['interpretation'] != exp: F.add('C1-05/USE_INTERPRETATION')
        if x and (r['states'] != x['states'] or r['interpretation'] != x['interpretation']) and not (r['states']['RENDER_OBSERVED'] == 'TRUE' and not r['render_evidence_ref']) and r['interpretation'] == exp: F.add('C1-05/USE_ROW_MISMATCH')
        if x and r['states'] != x['states'] and r['states']['RENDER_OBSERVED'] != 'TRUE': F.add('C1-05/USE_ROW_MISMATCH')
    car = {c['ur_id']: c for c in UC['carried_records']}
    if set(car) != set(ext['carried']) or any(hashlib.sha256(c['missing_observation'].encode()).hexdigest() != ext['carried'][u] or c['verbatim_sha256'] != ext['carried'][u] or c['evidence_locator'] != ext['carried_loc'][u] for u, c in car.items()): F.add('C1-05/USE_CARRIED')
    agg = {}
    for r in UC['rows']:
        a = agg.setdefault(r['preset'], {})
        for s in STATES:
            kk = s + ':' + r['states'][s]; a[kk] = a.get(kk, 0) + 1
    if UC['aggregates'] != agg: F.add('C1-05/USE_AGG')
    # C1-05 storage
    ma, em = SA['metric_a_file_bytes'], ext['storage']['metric_a']
    if ma != em: F.add('C1-05/STO_FILE_SUM')
    asset_sum = sum(r['bytes'] for r in FC['records'] if r['path'] in ext['asset_scope'])
    if asset_sum != em['all_local_bytes'] or sum(r['bytes'] for r in FC['records']) != em['runtime_ledger_bytes']: F.add('C1-05/STO_FILE_SUM')
    if {p['preset']: {k: v for k, v in p.items() if k != 'preset'} for p in SA['per_preset']} != ext['storage']['per_preset']: F.add('C1-05/STO_PRESET')
    if SA['measured_vram_claimed'] is not False or any(p['gpu_basis'] != 'ESTIMATE_KNOWN_FORMAT_SUBSET' for p in SA['per_preset']): F.add('C1-05/STO_VRAM_CLAIM')
    if SA['grand_total_across_measures'] is not None: F.add('C1-05/STO_GRAND_TOTAL')
    uniq = {}
    for r in SA['resources']: uniq.setdefault((r['measure'], r['share_key']), r['bytes'])
    tot = {}
    for (m, _), v in uniq.items(): tot[m] = tot.get(m, 0) + v
    if SA['resource_totals'] != tot or tot != ext['storage']['resource_totals']: F.add('C1-05/STO_DOUBLECOUNT')
    return sorted(F)

if __name__ == '__main__':
    print(json.dumps(check(json.load(open(sys.argv[1]))), indent=1))
