#!/usr/bin/env python3
"""Claude-review independent oracle for C1c artifacts. check(bundle) -> sorted failing 'GATE/ASSERTION' list.
bundle = {archive_members, artifacts: {json name: obj}, texts: {md name: str}}; expected data comes from c1c_registry.json."""
import copy, hashlib, json, os, sys
from jsonschema import Draft202012Validator
HERE = os.path.dirname(os.path.abspath(__file__))
SCH = json.load(open(os.path.join(HERE, 'c1c_schemas.json'))); REG = json.load(open(os.path.join(HERE, 'c1c_registry.json')))
MD = {'vhap_production_standard.md': 'fields', 'asset_admission_checklist.md': 'steps', 'art_reference_policy.md': 'ai'}

def canon_hash(obj, sid):
    o = copy.deepcopy({k: v for k, v in obj.items() if k not in SCH['volatile_keys']})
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
            if all(isinstance(x, str) for x in v): o[k] = sorted(v)
    return hashlib.sha256(json.dumps(o, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()

def check(b):
    F = set(); A = b['artifacts']; disp = SCH['dispatch']; T = b.get('texts', {})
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
    for name, sid in disp.items():
        if name in A and (A[name].get('schema_id') != sid or A[name].get('schema_version') != '1.0'): F.add('C1-09/SCHEMA_HEADER')
    if A['c1c_schema.json']['schemas'] != SCH['schemas'] or A['c1c_dispatch.json']['dispatch'] != SCH['dispatch']: F.add('C1-09/SCHEMA_COPY')
    S, P = A['production_standard.json'], A['prototype_seed_plan.json']
    # C1-06
    rf = {f['field_id']: f for f in REG['fields']}; got = [f['field_id'] for f in S['fields']]
    if len(set(got)) != len(got) or set(got) != set(rf): F.add('C1-06/STD_FIELD_SET')
    for f in S['fields']:
        e = rf.get(f['field_id'])
        ur = f['unknown_reason']
        if not f['requirement'].strip() or len(f['requirement']) > REG['limits']['requirement_max_chars'] or not f['source_clause'].strip() or (e and (f['state'] != e['state'] or f['group'] != e['group'])) or \
           (f['state'] == 'UNKNOWN_DOCUMENTED' and not (ur or '').strip()) or (f['state'] == 'DEFINED' and ur is not None) or f['state'] not in ('DEFINED', 'UNKNOWN_DOCUMENTED') or not f['future_gate'].strip(): F.add('C1-06/STD_FIELD_DEFINITION')
    if S['standard_status'] != 'PROPOSAL_ONLY': F.add('C1-06/STD_READY_CLAIM')
    if sorted(S['collision_classes']) != sorted(REG['collision_classes']): F.add('C1-06/STD_COLLISION_CLASSES')
    ai = S['ai_reference']
    if ai['default_use'] != 'REFERENCE_ONLY' or not all(ai[k] for k in ('not_mesh', 'not_texture_ready', 'not_collision_proxy', 'not_ownership_proof')) or ai['grants_asset_permission'] or ai['grants_rights']: F.add('C1-06/AI_NOT_ASSET')
    if sorted(ai['provenance_fields']) != sorted(REG['ai_provenance_fields']): F.add('C1-06/AI_PROVENANCE_SET')
    st = sorted(S['admission_steps'], key=lambda s: s['step_id'])
    if [s['step_id'] for s in st] != REG['admission_steps'] or [s['order'] for s in st] != list(range(1, 7)) or any(s['grants_permission'] for s in st) or \
       [s['requires_prior'] for s in st] != [None] + REG['admission_steps'][:-1]: F.add('C1-06/ADM_STEPS')
    ids = {'fields': got, 'steps': [s['step_id'] for s in S['admission_steps']], 'ai': ai['provenance_fields']}
    for name, kind in MD.items():
        if name not in T or any(i not in T[name] for i in ids[kind]) or any(m not in b['archive_members'] for m in [name]): F.add('C1-06/MD_COVERAGE')
    if any(S['flags'].values()): F.add('C1-10/ISO_FLAGS')
    # C1-07
    sl = P['slots']; sid = [s['slot_id'] for s in sl]; rs = {s['slot_id']: s for s in REG['slots']}
    if len(set(sid)) != len(sid) or set(sid) != set(rs): F.add('C1-07/SEED_SLOT_SET')
    fc, gc = {}, {}
    for s in sl: fc[s['family']] = fc.get(s['family'], 0) + 1; gc[s['grade']] = gc.get(s['grade'], 0) + 1
    if P['family_counts'] != REG['family_counts'] or fc != REG['family_counts']: F.add('C1-07/SEED_FAMILY_COUNTS')
    if P['grade_counts'] != REG['grade_counts'] or gc != REG['grade_counts']: F.add('C1-07/SEED_GRADE_COUNTS')
    fg = {}
    for s in sl: d = fg.setdefault(s['family'], {'S': 0, 'P': 0, 'H': 0}); d[s['grade']] = d.get(s['grade'], 0) + 1
    if P['family_grade_counts'] != REG['family_grade_counts'] or fg != REG['family_grade_counts']: F.add('C1-07/SEED_FAMILY_GRADE')
    for s in sl:
        e = rs.get(s['slot_id'])
        if e and (s['family'] != e['family'] or s['grade'] != e['grade']): F.add('C1-07/SEED_SLOT_GRADE')
        if s['status'] != 'PLANNING_ONLY' or s['assigned_file'] is not None or s['budget'] is not None or s['approved'] or s['asset_id'] is not None: F.add('C1-07/SEED_PLANNING_ONLY')
        if any(v['state'] != 'UNKNOWN' or not (v['unknown_reason'] or '').strip() for v in s['target_inputs'].values()): F.add('C1-07/SEED_TARGET_INPUTS')
        r = s['candidate_route']
        ri = s['reuse_candidate_ids']
        if r not in REG['routes'] or not set(ri) <= set(REG['c1b_asset_ids']) or len(set(ri)) != len(ri) or (r == 'REUSE_CANDIDATE_UNVERIFIED') != bool(ri): F.add('C1-07/SEED_REUSE_REF')
        if sorted((x['asset_id'], x['c1b_status']) for x in s['reuse_status_refs']) != sorted((i, REG['c1b_reuse_status'].get(i)) for i in ri): F.add('C1-07/SEED_REUSE_STATUS')
        if s['collision_class'] not in REG['collision_classes']: F.add('C1-07/SEED_COLLISION_CLASS')
        vr = s['validation_requirements']
        if not vr or not set(vr) <= set(REG['validation_requirements']) or 'LICENSE' not in vr or len(set(vr)) != len(vr): F.add('C1-07/SEED_VALIDATION_REQ')
        if not s['intended_use'].strip(): F.add('C1-07/SEED_PLANNING_ONLY')
    # overclaim scan over JSON free text (policy md may legitimately negate)
    txt = [f['requirement'] + ' ' + (f['unknown_reason'] or '') + ' ' + f['future_gate'] for f in S['fields']] + [x['description'] for x in S['admission_steps']]
    for s in sl: txt += [s['intended_use']] + [v['unknown_reason'] or '' for v in s['target_inputs'].values()]
    if any(p in t.lower() for t in txt for p in REG['overclaim_phrases']): F.add('C1-10/OVERCLAIM_PHRASE')
    return sorted(F)

if __name__ == '__main__': print(json.dumps(check(json.load(open(sys.argv[1]))), indent=1))
