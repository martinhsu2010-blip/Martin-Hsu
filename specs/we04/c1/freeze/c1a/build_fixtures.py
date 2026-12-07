#!/usr/bin/env python3
"""Builds fixtures/c1a_fixtures.json: one valid synthetic bundle + frozen mutations (TEST_FIXTURE, fictional assets)."""
import copy, hashlib, json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c1a_oracle import canon_hash, SCH
H = lambda s: hashlib.sha256(s.encode()).hexdigest()
BASE = 'a' * 40
def rec(path, kind, hs, sha, size, **kw):
    r = dict(path=path, asset_kind=kind, historical_status=hs, historical_license_locator=None, local_bytes=size, local_sha256=sha, source_group_id='FX-G1', ur_id=None,
             asset_revision=None, identity_binding=dict(method='NONE', strength='NONE', upstream_ref=None, upstream_blob_sha1=None), documentary_status='UNKNOWN',
             operational_status='BLOCKED', license_expression=None, rights_holder=None,
             conditions=dict(attribution_required=None, notice_required=None, sharealike=None, noncommercial=None, other=[]), evidence_refs=[], third_party_uncertainty=[],
             trademark_note=False, proposed_action='INVESTIGATE', test_fixture=True)
    r.update(kw); return r
EXACT = dict(method='GIT_BLOB_SHA1', strength='EXACT_BYTES', upstream_ref='fx-upstream@r1', upstream_blob_sha1='b' * 40)
files = {'fx/alpha.glb': (1000, H('alpha')), 'fx/beta.png': (500, H('beta')), 'fx/gamma.js': (200, H('gamma')), 'fx/delta.glb': (2000, H('delta'))}
def mk(sch_id, key, items, **extra):
    o = {'schema_id': sch_id, 'base_commit': BASE, 'generated_utc': '2000-01-01T00:00:00Z', 'semantic_hash': '0' * 64, key: items}; o.update(extra); return o
def seal(o):
    o['semantic_hash'] = canon_hash(o, o['schema_id']); return o
def doc(i, scope, revs, sha=None):
    return dict(id=i, group='FX', url='https://example.invalid/' + i, retrieved_utc='2000-01-01T00:00:00Z', http_status='200', bytes=100, sha256=sha or H(i), file=i + '.txt',
                retrieval_roles=['claude-review'], scope=scope, applies_to=dict(product='fx-product', revisions=revs), in_pack=True, gemini_crosscheck='MATCH')
def valid():
    r = [rec('fx/alpha.glb', 'model', 'VERIFIED_DOCUMENTED', files['fx/alpha.glb'][1], 1000, asset_revision='r1', identity_binding=EXACT, documentary_status='EVIDENCE_COMPLETE',
             operational_status='ELIGIBLE_FOR_SEPARATE_ADMISSION_REVIEW', license_expression='CC-BY-4.0', rights_holder='Fictional Author A',
             conditions=dict(attribution_required=True, notice_required=None, sharealike=False, noncommercial=False, other=[]), evidence_refs=['FD-001'], proposed_action='ADD_ATTRIBUTION'),
         rec('fx/beta.png', 'texture', 'UNKNOWN', files['fx/beta.png'][1], 500, ur_id='UR-FX-001', identity_binding=dict(method='NAME_ONLY', strength='NONE', upstream_ref=None, upstream_blob_sha1=None)),
         rec('fx/gamma.js', 'script', 'NOT_APPLICABLE', files['fx/gamma.js'][1], 200, documentary_status='NOT_APPLICABLE_PROTVEN'.replace('PROTVEN', 'PROVEN'), operational_status='REVIEW_REQUIRED',
             evidence_refs=['FD-002'], proposed_action='NONE'),
         rec('fx/delta.glb', 'model', 'VERIFIED_DOCUMENTED', files['fx/delta.glb'][1], 2000, ur_id='UR-FX-002', asset_revision='r1', identity_binding=EXACT, documentary_status='EVIDENCE_COMPLETE',
             operational_status='REVIEW_REQUIRED', license_expression='CC0-1.0', rights_holder='Fictional Author D', evidence_refs=['FD-003'], proposed_action='NONE',
             conditions=dict(attribution_required=False, notice_required=False, sharealike=False, noncommercial=False, other=[]))]
    docs = [doc('FD-001', 'ASSET_SPECIFIC', ['r1']), doc('FD-002', 'OTHER', ['r1']), doc('FD-003', 'ASSET_SPECIFIC', ['r1']), doc('FD-ROOT', 'CODE_REPO', ['r1'])]
    vb = H('UR-FX-003 verbatim text')
    ds = [dict(ur_id='UR-FX-001', path='fx/beta.png', disposition='OPEN_MISSING', evidence_refs=[], remediation_ref=None, decision_ref=None, report_only=False, verbatim_sha256=None),
          dict(ur_id='UR-FX-002', path='fx/delta.glb', disposition='RESOLVED_BY_RECORDED_DECISION', evidence_refs=['FD-003'], remediation_ref=None, decision_ref='DEC-FX-1', report_only=False, verbatim_sha256=None),
          dict(ur_id='UR-FX-003', path=None, disposition='CARRIED_REPORT_ONLY', evidence_refs=[], remediation_ref=None, decision_ref=None, report_only=True, verbatim_sha256=vb)]
    totals = dict(total=3, by_disposition={'OPEN_MISSING': 1, 'RESOLVED_BY_RECORDED_DECISION': 1, 'CARRIED_REPORT_ONLY': 1})
    A = {'license_evidence_register.json': seal(mk('C1A_LER_V1', 'records', r)), 'source_document_ledger.json': seal(mk('C1A_SDL_V1', 'documents', docs)),
         'issue_disposition.json': seal(mk('C1A_DISP_V1', 'dispositions', ds, totals=totals))}
    members = list(SCH['dispatch'])
    A['manifest.json'] = {'schema_id': 'C1A_MANIFEST_V1', 'members': [dict(path=m, bytes=1, sha256=H(m), artifact_type=SCH['dispatch'][m]) for m in members if m != 'manifest.json']}
    ext = dict(files={p: dict(bytes=b, sha256=s) for p, (b, s) in files.items()}, expected_record_count=4, required_ur_ids=['UR-FX-001', 'UR-FX-002', 'UR-FX-003'],
               pack_ledger={d['id']: dict(bytes=d['bytes'], sha256=d['sha256']) for d in docs}, carried_verbatim={'UR-FX-003': vb})
    return dict(external=ext, artifacts=A, archive_members=members)
def reseal(b):
    for n in ('license_evidence_register.json', 'source_document_ledger.json', 'issue_disposition.json'): seal(b['artifacts'][n])
def rec_of(b, p): return next(r for r in b['artifacts']['license_evidence_register.json']['records'] if r['path'] == p)
M = {}
def m(id_, primary, fn, note=''):
    b = valid(); fn(b); M[id_] = dict(primary=primary, note=note, bundle=b)
def nc01(b):
    r = rec_of(b, 'fx/alpha.glb'); r['local_sha256'] = H('tampered'); r['local_bytes'] = 1001; reseal(b)  # executor total adjusted consistently; external ledger unchanged
def nc02(b):
    r = rec_of(b, 'fx/beta.png'); r.update(documentary_status='EVIDENCE_COMPLETE', license_expression='CC-BY-4.0', asset_revision='r1', operational_status='ELIGIBLE_FOR_SEPARATE_ADMISSION_REVIEW',
        evidence_refs=['FD-ROOT'], conditions=dict(attribution_required=True, notice_required=None, sharealike=False, noncommercial=False, other=[])); reseal(b)
def nc03(b):
    rec_of(b, 'fx/alpha.glb')['asset_revision'] = 'r2'; reseal(b)
def nc04(b):
    rec_of(b, 'fx/alpha.glb')['conditions']['attribution_required'] = False; reseal(b)
def nc05(b):
    d = b['artifacts']['issue_disposition.json']; d['dispositions'] = [x for x in d['dispositions'] if x['ur_id'] != 'UR-FX-001']
    d['totals'] = dict(total=2, by_disposition={'RESOLVED_BY_RECORDED_DECISION': 1, 'CARRIED_REPORT_ONLY': 1}); reseal(b)
def nc06(b):
    rec_of(b, 'fx/delta.glb')['evidence_refs'] = ['FD-ROOT']; reseal(b)
def nc23(b):
    d = next(x for x in b['artifacts']['issue_disposition.json']['dispositions'] if x['ur_id'] == 'UR-FX-002'); d['evidence_refs'] = []; d['remediation_ref'] = None; d['decision_ref'] = 'DEC-FX-1'; reseal(b)
def nc19a(b):
    b['artifacts']['manifest.json']['members'] = [x for x in b['artifacts']['manifest.json']['members'] if x['path'] != 'issue_disposition.json']
def nc19b(b): b['archive_members'].append('extra_unknown.json')
def nc20a(b): rec_of(b, 'fx/alpha.glb')['rights_holder'] = 'Changed Semantic Value'  # hash NOT recomputed
def nc20c(b): random.Random(7).shuffle(b['artifacts']['license_evidence_register.json']['records']); b['artifacts']['source_document_ledger.json']['documents'].reverse()
m('NC-C1-01', 'C1-01/S1_LOCAL_BYTES', nc01); m('NC-C1-02', 'C1-02/L1_UNBOUND_PROMOTION', nc02, 'secondary L5_CODE_REPO_ONLY may also fire'); m('NC-C1-03', 'C1-02/L2_VERSION_MISMATCH', nc03)
m('NC-C1-04', 'C1-02/L3_CONDITION_OMITTED', nc04); m('NC-C1-05', 'C1-02/L4_DISPOSITION_SET', nc05); m('NC-C1-06', 'C1-02/L5_CODE_REPO_ONLY', nc06); m('NC-C1-23', 'C1-02/L6_DECISION_WITHOUT_EVIDENCE', nc23)
m('NC-C1-19a', 'C1-09/D1_OMITTED_FROM_MANIFEST', nc19a); m('NC-C1-19b', 'C1-09/D1_UNLISTED_JSON', nc19b); m('NC-C1-20a', 'C1-09/D2_SEMANTIC_HASH', nc20a)
m('NC-C1-20c_POSITIVE_CONTROL', None, nc20c, 'shuffled order, correct unchanged semantic hash: must PASS')
os.makedirs('fixtures', exist_ok=True)
json.dump(dict(fixture_set='C1A_FIXTURES_V1', note='All TEST_FIXTURE, fictional assets and URLs; never real decisions. Primary assertion must be reported; listed secondaries may also fire.', valid=valid(), mutations=M), open('fixtures/c1a_fixtures.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True)
print('built', len(M), 'mutations')
