#!/usr/bin/env python3
"""Claude-review independent oracle for C1a artifacts (reviewer-authored, not executor code).
check(bundle) -> sorted list of 'GATE/ASSERTION' strings that FAIL. Empty list = pass."""
import hashlib, json, os, sys
from jsonschema import Draft202012Validator
HERE = os.path.dirname(os.path.abspath(__file__))
SCH = json.load(open(os.path.join(HERE, 'c1a_schemas.json')))
TAB = json.load(open(os.path.join(HERE, 'license_conditions_table.json')))['expressions']
ASSET_KINDS = {'model', 'texture', 'font', 'binary_lib'}

def canon_hash(obj, schema_id):
    o = {k: v for k, v in obj.items() if k not in SCH['volatile_keys']}
    key, sk = SCH['sort_keys_for_semantic_hash'][schema_id]
    o[key] = sorted(o[key], key=lambda r: r[sk])
    for r in o[key]:
        for k, v in list(r.items()):
            if isinstance(v, list) and all(isinstance(x, str) for x in v):
                r[k] = sorted(v)
    return hashlib.sha256(json.dumps(o, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()

def check(b):
    F = set(); ext = b['external']; A = b['artifacts']
    # D1 dispatch / manifest closure (C1-09)
    disp = SCH['dispatch']; man = A.get('manifest.json')
    jsons = {m for m in b['archive_members'] if m.endswith('.json')}
    listed = {m['path'] for m in man['members']} if man else set()
    for p in jsons:
        if p not in disp: F.add('C1-09/D1_UNLISTED_JSON')
        elif p != 'manifest.json' and p not in listed: F.add('C1-09/D1_OMITTED_FROM_MANIFEST')
    for p in disp:
        if p not in jsons: F.add('C1-09/D1_DISPATCH_ARTIFACT_MISSING')
    # S3 unsafe members (C1-01)
    for m in b['archive_members']:
        if m.startswith('/') or '..' in m.split('/'): F.add('C1-01/S3_UNSAFE_MEMBER')
    # schema (named, separate)
    for name, sid in disp.items():
        if name in A:
            errs = list(Draft202012Validator(SCH['schemas'][sid]).iter_errors(A[name]))
            if errs: F.add('C1-09/SCHEMA_' + sid)
    if any(f.startswith('C1-09/SCHEMA_') for f in F): return sorted(F)
    ler, sdl, dsp = A['license_evidence_register.json'], A['source_document_ledger.json'], A['issue_disposition.json']
    # D2 semantic hash
    for name, sid in disp.items():
        if name in A and name != 'manifest.json' and A[name]['semantic_hash'] != canon_hash(A[name], sid):
            F.add('C1-09/D2_SEMANTIC_HASH')
    # S1 source integrity against external reviewer ledger (C1-01)
    recs = {r['path']: r for r in ler['records']}
    if set(recs) != set(ext['files']) or len(ler['records']) != ext['expected_record_count']: F.add('C1-01/S1_PATH_SET')
    for p, r in recs.items():
        e = ext['files'].get(p)
        if e and (r['local_bytes'] != e['bytes'] or r['local_sha256'] != e['sha256']): F.add('C1-01/S1_LOCAL_BYTES')
    for d in sdl['documents']:
        e = ext['pack_ledger'].get(d['id'])
        if d['in_pack'] and e and not e.get('dynamic') and (d['bytes'] != e['bytes'] or d['sha256'] != e['sha256']): F.add('C1-01/S2_PACK_DOC')
    docs = {d['id']: d for d in sdl['documents']}
    # C1-02 license/provenance
    for p, r in recs.items():
        ev = [docs[x] for x in r['evidence_refs'] if x in docs]
        if len(ev) != len(r['evidence_refs']): F.add('C1-02/L0_DANGLING_EVIDENCE')
        ds = r['documentary_status']
        if ds == 'EVIDENCE_COMPLETE':
            if r['identity_binding']['strength'] != 'EXACT_BYTES' or not r['license_expression'] or not ev: F.add('C1-02/L1_UNBOUND_PROMOTION')
            if r['asset_kind'] in ASSET_KINDS and ev and all(d['scope'] == 'CODE_REPO' for d in ev): F.add('C1-02/L5_CODE_REPO_ONLY')
            for d in ev:
                if r['asset_revision'] and r['asset_revision'] not in d['applies_to']['revisions']: F.add('C1-02/L2_VERSION_MISMATCH')
            t = TAB.get(r['license_expression'] or '')
            if t is None and r['license_expression']: F.add('C1-02/L3_UNKNOWN_EXPRESSION')
            elif t:
                for c in t['must']:
                    if r['conditions'][c] is not True: F.add('C1-02/L3_CONDITION_OMITTED')
                if t.get('requires_other_nonempty') and not r['conditions']['other']: F.add('C1-02/L3_CONDITION_OMITTED')
        if ds == 'NOT_APPLICABLE_PROVEN' and not ev: F.add('C1-02/L7_NA_WITHOUT_EVIDENCE')
        if r['operational_status'] == 'ELIGIBLE_FOR_SEPARATE_ADMISSION_REVIEW' and ds != 'EVIDENCE_COMPLETE': F.add('C1-02/L8_ELIGIBLE_WITHOUT_EVIDENCE')
        if r['historical_status'] == 'UNKNOWN' and r['identity_binding']['strength'] in ('NONE', 'CANDIDATE') and ds == 'EVIDENCE_COMPLETE': F.add('C1-02/L1_UNBOUND_PROMOTION')
    # L4 disposition completeness and totals
    ids = [d['ur_id'] for d in dsp['dispositions']]
    if sorted(ids) != sorted(ext['required_ur_ids']) or len(set(ids)) != len(ids): F.add('C1-02/L4_DISPOSITION_SET')
    cnt = {}
    for d in dsp['dispositions']: cnt[d['disposition']] = cnt.get(d['disposition'], 0) + 1
    if dsp['totals']['total'] != len(ids) or dsp['totals']['by_disposition'] != cnt: F.add('C1-02/L4_TOTALS')
    for d in dsp['dispositions']:
        if d['disposition'] == 'RESOLVED_BY_RECORDED_DECISION' and not (d['evidence_refs'] or d['remediation_ref']): F.add('C1-02/L6_DECISION_WITHOUT_EVIDENCE')
        if d['disposition'] == 'CARRIED_REPORT_ONLY' and not (d['report_only'] and d['verbatim_sha256'] == ext['carried_verbatim'].get(d['ur_id'])): F.add('C1-02/L9_CARRIED_NOT_VERBATIM')
    return sorted(F)

if __name__ == '__main__':
    print(json.dumps(check(json.load(open(sys.argv[1]))), indent=1))
