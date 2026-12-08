#!/usr/bin/env python3
"""Reviewer-side: C1c fixtures (TEST_FIXTURE). Writes fixtures/c1c_fixtures.json. Every mutation is a single fault; deepcopy per bundle."""
import copy, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_ref
from c1c_oracle import canon_hash, SCH
M = {}
def rehash(b):
    for n, sid in SCH['dispatch'].items():
        if n != 'manifest.json' and n in b['artifacts']: b['artifacts'][n]['semantic_hash'] = canon_hash(b['artifacts'][n], sid)
    return b
def mut(k, primary, fn, rh=True, also=()):
    b = copy.deepcopy(gen_ref.build()); fn(b); M[k] = {'primary': primary, 'allowed_also': sorted(also), 'bundle': rehash(b) if rh else b}
A = lambda b, n: b['artifacts'][n]; S = lambda b: A(b, 'production_standard.json'); P = lambda b: A(b, 'prototype_seed_plan.json')
fld = lambda b, i: [f for f in S(b)['fields'] if f['field_id'] == i][0]
slot = lambda b, i: [s for s in P(b)['slots'] if s['slot_id'] == i][0]
def dup(b): P(b)['slots'] = [s for s in P(b)['slots'] if s['slot_id'] != 'RAL03-02'] + [copy.deepcopy(slot(b, 'RAL03-01'))]
def grade(b):
    slot(b, 'RAL01-01')['grade'] = 'P'; p = P(b); p['grade_counts'] = {'S': 31, 'P': 20, 'H': 3}; p['family_grade_counts']['RAL01'] = {'S': 4, 'P': 4, 'H': 0}
def swap(b): a, c = slot(b, 'RAL01-01'), slot(b, 'RAL01-08'); a['grade'], c['grade'] = c['grade'], a['grade']
def sset(k, v): return lambda b: slot(b, 'RAL01-03').__setitem__(k, v)
mut('NC-C1-14a_pivot_field_absent', 'C1-06/STD_FIELD_SET', lambda b: S(b).__setitem__('fields', [f for f in S(b)['fields'] if f['field_id'] != 'PIVOT_NAMED_MEASURED']))
mut('NC-C1-14b_status_ready', 'C1-06/STD_READY_CLAIM', lambda b: S(b).__setitem__('standard_status', 'READY'))
mut('NC-C1-15a_ai_grants_permission', 'C1-06/AI_NOT_ASSET', lambda b: S(b)['ai_reference'].__setitem__('grants_asset_permission', True))
mut('NC-C1-15b_ai_is_mesh', 'C1-06/AI_NOT_ASSET', lambda b: S(b)['ai_reference'].__setitem__('not_mesh', False))
mut('NC-C1-16a_duplicate_slot', 'C1-07/SEED_SLOT_SET', dup)
mut('NC-C1-16b_grade_count_changed', 'C1-07/SEED_GRADE_COUNTS', grade, also=['C1-07/SEED_FAMILY_GRADE', 'C1-07/SEED_SLOT_GRADE'])
mut('X-STD-empty_requirement', 'C1-06/STD_FIELD_DEFINITION', lambda b: fld(b, 'UNIT_METRE').__setitem__('requirement', ' '))
mut('X-STD-unknown_without_reason', 'C1-06/STD_FIELD_DEFINITION', lambda b: fld(b, 'LOD_SWITCH_FUTURE').__setitem__('unknown_reason', None))
mut('X-STD-state_changed', 'C1-06/STD_FIELD_DEFINITION', lambda b: fld(b, 'FILE_HASH').update(state='UNKNOWN_DOCUMENTED', unknown_reason='x'))
mut('X-STD-collision_class_dropped', 'C1-06/STD_COLLISION_CLASSES', lambda b: S(b).__setitem__('collision_classes', S(b)['collision_classes'][:3]))
mut('X-AI-provenance_dropped', 'C1-06/AI_PROVENANCE_SET', lambda b: S(b)['ai_reference'].__setitem__('provenance_fields', S(b)['ai_reference']['provenance_fields'][:8]))
mut('X-ADM-grants_permission', 'C1-06/ADM_STEPS', lambda b: S(b)['admission_steps'][3].__setitem__('grants_permission', True))
mut('X-ADM-order_changed', 'C1-06/ADM_STEPS', lambda b: S(b)['admission_steps'][2].__setitem__('requires_prior', None))
mut('X-MD-field_missing', 'C1-06/MD_COVERAGE', lambda b: b['texts'].__setitem__('vhap_production_standard.md', b['texts']['vhap_production_standard.md'].replace('NORMAL_CONVENTION', 'x')))
mut('X-ISO-c2_ready', 'C1-10/ISO_FLAGS', lambda b: S(b)['flags'].__setitem__('c2_ready', True))
mut('X-SEED-family_counts_object', 'C1-07/SEED_FAMILY_COUNTS', lambda b: P(b)['family_counts'].__setitem__('RAL02', 11))
mut('X-SEED-slot_grade_swapped', 'C1-07/SEED_SLOT_GRADE', swap)
mut('X-SEED-assigned_file', 'C1-07/SEED_PLANNING_ONLY', sset('assigned_file', 'models/new.glb'))
mut('X-SEED-approved', 'C1-07/SEED_PLANNING_ONLY', sset('approved', True))
mut('X-SEED-budget', 'C1-07/SEED_PLANNING_ONLY', sset('budget', '5000 triangles'))
mut('X-SEED-target_input_estimated', 'C1-07/SEED_TARGET_INPUTS', lambda b: slot(b, 'RAL01-03')['target_inputs']['pivot'].update(state='ESTIMATED'))
mut('X-SEED-target_input_no_reason', 'C1-07/SEED_TARGET_INPUTS', lambda b: slot(b, 'RAL01-03')['target_inputs']['dimensions'].update(unknown_reason=''))
mut('X-SEED-reuse_route_without_ids', 'C1-07/SEED_REUSE_REF', sset('candidate_route', 'REUSE_CANDIDATE_UNVERIFIED'))
mut('X-SEED-reuse_unknown_id', 'C1-07/SEED_REUSE_REF', lambda b: (slot(b, 'RAL01-03').__setitem__('candidate_route', 'REUSE_CANDIDATE_UNVERIFIED'), slot(b, 'RAL01-03').__setitem__('reuse_candidate_ids', ['VHAP-PRP-099'])))
mut('X-SEED-route_approved', 'C1-07/SEED_REUSE_REF', sset('candidate_route', 'APPROVED_REUSE'))
mut('X-SEED-collision_class', 'C1-07/SEED_COLLISION_CLASS', sset('collision_class', 'NONE'))
mut('X-SEED-license_requirement_removed', 'C1-07/SEED_VALIDATION_REQ', sset('validation_requirements', ['GEOMETRY', 'UV', 'SCALE', 'PERFORMANCE']))
mut('NC-C1-19a_omit_from_manifest', 'C1-09/D1_OMITTED_FROM_MANIFEST', lambda b: A(b, 'manifest.json').__setitem__('members', [m for m in A(b, 'manifest.json')['members'] if m['path'] != 'prototype_seed_plan.json']), False)
mut('NC-C1-19b_unlisted_json', 'C1-09/D1_UNLISTED_JSON', lambda b: b['archive_members'].append('extra_unlisted.json'), False)
mut('NC-C1-20a_semantic_tamper', 'C1-09/D2_SEMANTIC_HASH', lambda b: slot(b, 'RAL01-03').__setitem__('intended_use', 'changed meaning'), False)
def shuf(b):
    S(b)['fields'].reverse(); S(b)['admission_steps'].reverse(); P(b)['slots'].reverse(); S(b)['collision_classes'].reverse(); b['archive_members'].reverse()
    for s in P(b)['slots']: s['validation_requirements'].reverse()
mut('NC-C1-20c_POSITIVE_CONTROL_shuffle', None, shuf, False)
mut('X-DISPATCH-artifact_missing', 'C1-09/D1_DISPATCH_ARTIFACT_MISSING', lambda b: b['archive_members'].remove('c1c_dispatch.json'), False)
mut('X-ZIP-unsafe_members', 'C1-01/S3_UNSAFE_MEMBER', lambda b: b['archive_members'].extend(['../evil.txt', '/abs.txt']), False)
mut('X-SCHEMA-missing_key', 'C1-09/SCHEMA_C1C_SEED_V1', lambda b: P(b)['slots'][0].pop('grade'), False)
os.makedirs('fixtures', exist_ok=True)
ks = sorted(M); v = gen_ref.build()
for i in range(5):
    json.dump({'note': 'TEST_FIXTURE only; registry-derived reference data, no external license assertion', 'part': i + 1, 'of': 5, 'valid': v, 'mutations': {k: M[k] for k in ks[i::5]}}, open('fixtures/c1c_fixtures_part%d.json' % (i + 1), 'w'), sort_keys=True)
if __name__ == '__main__':
    from c1c_oracle import check
    v = check(gen_ref.build()); bad = int(v != []); print('valid', v)
    for k, m in M.items():
        r = check(m['bundle']); pm = m['primary']
        ok = (r == []) if pm is None else (pm in r and set(r) - {pm} <= set(m['allowed_also']))
        bad += not ok; print('OK ' if ok else 'BAD', k, r)
    print('cases', len(M) + 1, 'bad', bad)
