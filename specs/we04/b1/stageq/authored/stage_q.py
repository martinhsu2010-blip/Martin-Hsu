"""NOT_FOR_RUNTIME. Stage Q observations/options only; no policy or gate approval."""
import collections
import hashlib
import itertools
import json
import math
import re
import subprocess
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'evidence'
REPO = ROOT.parent / 'review205'
RAW = ROOT.parent / 'we04b1_source/raw'
BASE = '9ca593ee8353a8f91cc04c3a2efbaa2e0609292b'
OLD = '2549a5066fee52f8ed8a00b75237844fca501511'
TAG = 'NOT_FOR_RUNTIME'
PRESETS = sorted(['PHONE_LOW', 'PHONE_MED', 'TABLET_LOW', 'TABLET_MED', 'TABLET_HIGH', 'IGPU_LOW', 'IGPU_MED', 'IGPU_HIGH', 'DESKTOP_MED', 'DESKTOP_HIGH', 'DESKTOP_ULTRA'])
BUILDINGS = ['CITY_ORIGINAL', 'CITY_INFILL', 'SUBURB_HOUSES', 'SITE_A']
FIELDS = ['height_m', 'semantic_type', 'precision', 'l_candidate']
ledger = {}
commands = []

def canon(x):
    return json.dumps(x, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()

def sha(b):
    return hashlib.sha256(b).hexdigest()

def git(*args):
    commands.append(['git', '-C', str(REPO), *args])
    return subprocess.check_output(commands[-1])

def source(path):
    b = git('show', BASE + ':' + path)
    ledger[path] = {'sha256': sha(b), 'bytes': len(b), 'revision': BASE}
    return b

def save(name, x):
    obj = {'label': TAG, 'schema_version': 'we04b1-q-observations-1.0', 'namespace': 'PRODUCTION_OBSERVATIONS', **x}
    (OUT / name).write_bytes(canon(obj) + b'\n')

def text(name, s):
    (OUT / name).write_text(TAG + '\n\n' + s + '\n')

def mm(v):
    return math.floor(v * 1000 + 0.5)

def key(r):
    k = list(r['match_key'])
    if r['family'] == 'CITY_INFILL':
        k[1] = 'city_infill'
    return tuple(k)

def ref(load, r):
    return load + '#' + r['audit_id']

def bounds(r):
    f = r['footprint']
    if isinstance(f, list) and len(f) == 4:
        return f
    if isinstance(f, dict):
        return f.get('aabb', f.get('padded_aabb', f.get('aabb_xz')))
    return None

def chunk(r):
    b = bounds(r)
    if b is None:
        return {'state': 'UNKNOWN', 'reason': 'no explicit footprint AABB'}
    x0, z0, x1, z1 = map(mm, b)
    if x0 >= x1 or z0 >= z1:
        return {'state': 'BLOCKED', 'reason': 'no explicitly intentional point/line evidence'}
    owner = [(x0 + x1) // 256000, (z0 + z1) // 256000]
    return {'state': 'CANDIDATE', 'owner': owner, 'parent': [k // 2 for k in owner], 'coverage_ranges_inclusive': [[x0 // 128000, -(-x1 // 128000) - 1], [z0 // 128000, -(-z1 // 128000) - 1]], 'precision': r['precision']}

def groups(rows):
    g = collections.defaultdict(list)
    for r in rows:
        g[key(r)].append(r)
    return g

def compare(la, lb, load_a, load_b, full=False):
    out, detail = {}, []
    for fam in sorted({r['family'] for r in la + lb} - {'DYNAMIC'}):
        aa, bb = [r for r in la if r['family'] == fam], [r for r in lb if r['family'] == fam]
        ga, gb = groups(aa), groups(bb)
        used_a, used_b, counts, diffs = set(), set(), collections.Counter(), collections.Counter()
        def emit(status, ar, br, mismatch=None):
            counts[status] += 1
            counts['ACCOUNTED_A'] += len(ar)
            counts['ACCOUNTED_B'] += len(br)
            for f in mismatch or []:
                diffs[f] += 1
            if full and fam in BUILDINGS:
                detail.append({'family': fam, 'status': status, 'identity_state': 'AMBIGUOUS' if status == 'AMBIGUOUS' else 'CANDIDATE', 'a': [ref(load_a, r) for r in ar], 'b': [ref(load_b, r) for r in br], 'mismatch_fields': mismatch or [], 'candidate_keys': [list(key(r)) for r in ar + br], 'selected_values': None, 'unknown_fields': sorted({u for r in ar + br for u in r['unknowns']}), 'logical_merge_authorized': False})
        for k in sorted(set(ga) | set(gb)):
            if len(ga.get(k, [])) > 1 or len(gb.get(k, [])) > 1:
                emit('AMBIGUOUS', ga.get(k, []), gb.get(k, []))
                used_a.add(k)
                used_b.add(k)
            elif k in ga and k in gb:
                a, b = ga[k][0], gb[k][0]
                mismatch = [f for f in FIELDS if a[f] != b[f]]
                emit('SAME_BUT_ATTRS_DIFFER' if mismatch else 'SAME', [a], [b], mismatch)
                used_a.add(k)
                used_b.add(k)
        pa, pb = collections.defaultdict(list), collections.defaultdict(list)
        for k in ga.keys() - used_a:
            pa[k[1:4]].append(k)
        for k in gb.keys() - used_b:
            pb[k[1:4]].append(k)
        for pos in sorted(pa.keys() & pb.keys()):
            ar = [r for k in pa[pos] for r in ga[k]]
            br = [r for k in pb[pos] for r in gb[k]]
            emit('CHANGED' if len(ar) == len(br) == 1 else 'AMBIGUOUS', ar, br)
            used_a.update(pa[pos])
            used_b.update(pb[pos])
        for k in sorted(ga.keys() - used_a):
            emit('PRESET_ONLY_A', ga[k], [])
        for k in sorted(gb.keys() - used_b):
            emit('PRESET_ONLY_B', [], gb[k])
        out[fam] = {s: counts[s] for s in ['SAME', 'SAME_BUT_ATTRS_DIFFER', 'CHANGED', 'PRESET_ONLY_A', 'PRESET_ONLY_B', 'AMBIGUOUS', 'ACCOUNTED_A', 'ACCOUNTED_B']}
        out[fam].update(denominator_a=len(aa), denominator_b=len(bb), differing_fields=dict(diffs), UNKNOWN_precision_observations=sum(r['precision'] == 'UNKNOWN' for r in aa + bb), unknown_height_observations=sum(r['height_m'] is None for r in aa + bb))
        assert counts['ACCOUNTED_A'] == len(aa) and counts['ACCOUNTED_B'] == len(bb)
    return out, detail

OUT.mkdir(exist_ok=True)
archive = ROOT.parent / 'we04b1_source/we04a2_stage1_raw_evidence.tar.xz'
assert archive.stat().st_size == 1012304
assert sha(archive.read_bytes()) == '74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded'
manifest = json.loads((RAW / 'audit_manifest.json').read_text())
for f in manifest['evidence_files_excluding_self']:
    b = (RAW / f['path']).read_bytes()
    assert len(b) == f['bytes'] and sha(b) == f['sha256']
assert manifest['execution_sha'] == OLD
required = ['COLLAB.md', 'AGENTS.md', 'TASKS.md', 'DECISIONS.md', 'HANDOFF.md', 'specs/TEMPLATE.md', 'specs/WE-04B1-spec-v1.1.md', 'specs/WE-04B1-g0-review-v1.0.md', 'specs/we04/b1/prestart_audit.md', 'specs/WE-04-Master-Spec-v1.0.md', 'specs/WE-04-g0-review-v1.0.md', 'specs/WE-03-series-spec-v1.0.md', 'specs/WE-03-budget-governance-v1.0.md', 'specs/WE-04A2-spec-v1.0.md', 'specs/WE-04A2-g0-review-v1.0.md']
required += ['specs/we04/a2/' + p for p in ['claude_verification.md', 'stage1/layout_comparison.md', 'stage1/canonical_world_gap_report.md', 'stage1/preset_world_diff.json', 'stage1/collision_links.json', 'stage1/canonical_mapping_candidates.json', 'stage3/b1_input_requirements.md', 'stage3/unresolved_register.json', 'handoffs/stage1_freeze.md']]
required += ['specs/we04/a1/stage1/road_inventory.json', 'specs/we04/a1/claude_verification.md', 'specs/we02/masterplan.md', 'specs/we02/district_plan.json', 'specs/we02/dependency_matrix.md', 'tools/fixtures/we01/e_formal/inputs_manifest.json']
sources = {p: source(p) for p in required}
formal = json.loads(sources['tools/fixtures/we01/e_formal/inputs_manifest.json'])
for p, expected in formal['files'].items():
    path = 'tools/fixtures/we01/e_formal/' + p
    sources[path] = source(path)
    assert sha(sources[path]) == expected
runtime = {}
for p, expected in [('index.html', manifest['index_html_sha256']), ('sw.js', manifest['sw_js_sha256'])]:
    b = source(p)
    assert sha(b) == expected and b == git('show', OLD + ':' + p), 'STOP runtime mismatch'
    runtime[p] = ledger[p]
index = git('show', BASE + ':index.html').decode().splitlines()
changed = git('diff', '--name-only', OLD, BASE).decode().splitlines()
assert all(p.startswith('specs/') or p in ['TASKS.md', 'DECISIONS.md', 'HANDOFF.md', 'LOG.md'] for p in changed), 'STOP runtime tree differs'
assert 'vh-2026-12-02-02' in git('show', BASE + ':sw.js').decode()
loads, records, by_ref = {}, {}, {}
for preset in PRESETS:
    for run in (1, 2, 3):
        lid = f'LOAD_{preset}_r{run}'
        d = json.loads((RAW / 'world_inventory' / (lid + '.json')).read_text())
        assert d['execution_sha'] == OLD and d['effective_preset'] == preset
        assert not d['we03_states']['syntheticGroupPresent']
        loads[lid], records[lid] = d, d['records']
        for r in d['records']:
            by_ref[ref(lid, r)] = r

pairs, conflicts = [], []
for a, b in itertools.combinations(PRESETS, 2):
    rounds = []
    for run in (1, 2, 3):
        la, lb = f'LOAD_{a}_r{run}', f'LOAD_{b}_r{run}'
        summary, detail = compare(records[la], records[lb], la, lb, run == 1)
        rounds.append({'load_a': la, 'load_b': lb, 'families': summary})
        conflicts.extend(detail)
    pairs.append({'presets': [a, b], 'same_numbered_runs': rounds, 'summary_equal_across_three': all(x['families'] == rounds[0]['families'] for x in rounds)})
target_summary, target = compare(records['LOAD_PHONE_LOW_r1'], records['LOAD_DESKTOP_HIGH_r1'], 'LOAD_PHONE_LOW_r1', 'LOAD_DESKTOP_HIGH_r1', True)
special = [r for r in target if r['family'] == 'CITY_INFILL' and r['status'] == 'SAME_BUT_ATTRS_DIFFER']
assert len(special) == 173 and target_summary['CITY_INFILL']['differing_fields'] == {'height_m': 172, 'semantic_type': 5}
for i, pair in enumerate(special):
    pair['conflict_ref'] = 'Q1-CONFLICT-' + sha(canon(pair['candidate_keys']))[:24]
    pair['source_observations'] = [by_ref[x] for x in pair['a'] + pair['b']]
save('identity_conflict_register.json', {'issue': 'UR-A2-015', 'state': 'OPEN', 'match_rule': 'A2 candidate match_key; CITY_INFILL slot-type normalized; never permanent identity', 'attribute_comparison_scope': FIELDS, 'unknowns_are_separate_from_same_observed_fields': True, 'target_summary': target_summary, 'target_pairs': target, 'all_55_building_pair_records': conflicts, 'full_observations': {k: v for k, v in by_ref.items() if v['family'] in BUILDINGS}, 'unknown_precision_refs': [k for k, v in by_ref.items() if v['precision'] == 'UNKNOWN']})
recon, mappings, collision, district = {}, {}, {}, {}
for lid, rows in records.items():
    counts = collections.Counter(r['family'] for r in rows)
    sc = [r for r in rows if r['family'] == 'STATIC_COLLISION']
    trees = [r for r in rows if r['family'] == 'TREES']
    g = groups([r for r in rows if r['family'] != 'DYNAMIC'])
    recon[lid] = {'source_schema': loads[lid]['schema_version'], 'denominator_raw_records': len(rows), 'family_counts_recomputed': dict(counts), 'logical_buildings': sum(counts[f] for f in BUILDINGS), 'roof_aliases_do_not_add_buildings': counts['CITY_ORIGINAL'] + counts['CITY_INFILL'], 'static_shape_rows': len(sc), 'runtime_static_bodies': len({b for r in sc for b in r['runtime_body_refs']}), 'tree_definitions': sum(bool(r['collision_definition_refs']) for r in trees), 'inactive_tree_definitions': sum('POOLED_INACTIVE' in r['runtime_body_refs'] for r in trees)}
    mappings[lid] = [{'source_ref': ref(lid, r), 'family': r['family'], 'candidate_key': list(key(r)), 'candidate_group': 'candidate:' + sha(canon(key(r))), 'state': 'EXCLUDED_DYNAMIC' if r['family'] == 'DYNAMIC' else ('AMBIGUOUS' if len(g[key(r)]) > 1 else 'CANDIDATE'), 'confirmed_object_id': None, 'visual_aliases': r['visual_refs'], 'chunk_candidate': chunk(r) if r['family'] in BUILDINGS else None} for r in rows]
    collision[lid] = {'accounting': recon[lid], 'shape_observations': sc, 'object_observations': [r for r in rows if r['family'] in BUILDINGS + ['TREES', 'TERRAIN', 'LANDMARKS']], 'observed_shape_links': []}
    shape_lookup = collections.defaultdict(list)
    for c in sc:
        for token in c['collision_definition_refs']:
            shape_lookup[token.split(':n=')[0]].append(c)
    for r in rows:
        for link in r['runtime_body_refs']:
            found = shape_lookup.get(link, []) if ':shape:' in link else []
            if found:
                collision[lid]['observed_shape_links'].append({'object_ref': ref(lid, r), 'shape_refs': [ref(lid, c) for c in found], 'method': 'same-load explicit body:shape ref, not proximity', 'exclusive_owner': None, 'ownership_status': 'OPEN'})
    district[lid] = {'denominator': len(rows), 'conflict_refs': [ref(lid, r) for r in rows if r['districts']['hud'] != r['districts']['districtName']], 'labels': [{'source_ref': ref(lid, r), **r['districts']} for r in rows]}
save('legacy_mapping_candidates.json', {'identity_authority': None, 'all_load_mappings': mappings, 'aliases_policy': 'visual refs and body shapes never add logical buildings; all candidate groups unconfirmed'})
save('preset_reconciliation.json', {'load_denominator': 33, 'preset_denominator': 11, 'pair_denominator': 55, 'loads': recon, 'pairs': pairs, 'repeat_claim_scope': 'same numbered raw loads; FREEZE only; no extrapolation', 'missing_family': {'STREET_FIXTURES': 'not expanded into per-instance source records'}})
save('collision_mapping_candidates.json', {'issue': 'UR-A2-016', 'state': 'OPEN', 'by_load': collision, 'definition_ids': None, 'desired_policy': None, 'unknowns': ['compound suburb shape membership not directly exposed', 'local shape transform and dimensions missing for some records', 'runtime_body_refs are load-local observations only', 'SITEA_PROTECT is protection evidence, not a shape ID', 'no ownership handover or physical readiness established']})

metric_names = ['Observation and mapping coverage', 'Logical identity effect', 'Height and vertical extent', 'Footprint and geometry', 'Collision consequences', 'Gameplay/protection consequences', 'Data and migration consequences', 'Evidence and eligibility']
options = ['H-A/' + p for p in PRESETS] + ['H-B', 'H-C', 'Q1/OTHER', 'Q1/DEFER', 'C-A', 'C-B', 'C-C', 'Q2/OTHER', 'Q2/DEFER']
grouped = {p: groups(records['LOAD_' + p + '_r1']) for p in PRESETS}
link_index = {lid: {v['object_ref']: v['shape_refs'] for v in obj['observed_shape_links']} for lid, obj in collision.items()}

def area(b):
    return max(0, b[2] - b[0]) * max(0, b[3] - b[1])

def overlap(a, b):
    return area([max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])])

matrix = []
for pair in special:
    refs = pair['a'] + pair['b']
    a, b = [by_ref[r] for r in refs]
    boxes = [bounds(a), bounds(b)]
    shapes = [link_index[r.split('#')[0]].get(r, []) for r in refs]
    observed = {'refs': refs, 'heights_m': [a['height_m'], b['height_m']], 'origins_m': [0, 0], 'intervals_m': [[0, a['height_m']], [0, b['height_m']]], 'origin_evidence': 'index.html:5113 producer box centered at h/2 with vertical scale h; retained source excerpt', 'footprints_xmin_zmin_xmax_zmax': boxes, 'yaw': [a['transform']['yaw'], b['transform']['yaw']], 'shape_refs': shapes}
    for option in options:
        authority = option.split('/')[1] if option.startswith('H-A/') else None
        candidate_rows = grouped[authority].get(key(a), []) if authority else []
        hypothetical = candidate_rows[0]['height_m'] if len(candidate_rows) == 1 else None
        deferred = option in ['H-C', 'Q1/DEFER', 'Q2/DEFER']
        unspecified = option in ['H-B', 'Q1/OTHER', 'Q2/OTHER']
        payload = {'schema_version': 'we04b1-q-comparison-payload-1.0', 'label': TAG, 'conflict_ref': pair['conflict_ref'], 'option': option, 'observations': refs, 'hypothetical_height_m': hypothetical, 'definition_records': [], 'confirmed_links': [], 'state': 'OPEN'}
        metrics = {
            metric_names[0]: {'evaluated_pairs': 1, 'denominator_pairs': 173, 'source_observations': 2, 'linked_candidate_pairs': 1, 'ambiguous_candidate_pairs': 0, 'unknown_authoritative_identity_pairs': 1, 'deferred_pairs': int(deferred), 'source_locators': refs},
            metric_names[1]: {'unchanged': None, 'revised': None, 'proposed_split': None, 'proposed_merge': None, 'unresolved_pairs': 1, 'reason': 'candidate match is not independently confirmed identity; no selected policy'},
            metric_names[2]: {'old_height_m': observed['heights_m'], 'old_origin_m': [0, 0], 'old_interval_m': observed['intervals_m'], 'hypothetical_height_m': hypothetical, 'hypothetical_origin_m': 0 if hypothetical is not None else None, 'signed_delta_to_sources_m': [hypothetical - r['height_m'] for r in [a, b]] if hypothetical is not None else None, 'affected_source_observations': sum(hypothetical != r['height_m'] for r in [a, b]) if hypothetical is not None else None, 'denominator_source_observations': 2, 'hypothetical_authority': authority, 'authority_observation_refs': [ref('LOAD_' + authority + '_r1', r) for r in candidate_rows] if authority else []},
            metric_names[3]: {'observed_overlap_m2': overlap(*boxes), 'observed_symmetric_difference_m2': area(boxes[0]) + area(boxes[1]) - 2 * overlap(*boxes), 'precision': [a['precision'], b['precision']], 'footprint_mismatch_pairs': int(boxes[0] != boxes[1]), 'roof_geometry_mismatch_pairs': None, 'hypothetical_change_m2': None, 'reason': 'no selected geometry; roof refs are aliases, not measured roof extents'},
            metric_names[4]: {'required_definitions': None, 'mapped_definitions': None, 'missing_definitions': None, 'unknown_definition_observations': 2, 'required_shapes': None, 'mapped_observed_shapes': sum(map(len, shapes)), 'missing_shapes': None, 'unknown_shape_link_observations': sum(not x for x in shapes), 'compound_membership': 'UNKNOWN', 'shared_ownership': 'OPEN', 'inactive_pool_retention': 'required by any future policy; not relevant to these infill records', 'vertical_mismatch_count': None, 'definition_scope_reason': 'Q2 policy and required inventory OPEN; observed body-shape link is not persistent ownership'},
            metric_names[5]: {'anchor_link_changes': None, 'nav_link_changes': None, 'mission_link_changes': None, 'observed_anchor_refs': [a['anchor_refs'], b['anchor_refs']], 'known_SiteA_overlap_observations': sum(overlap(x, [-561, -831, -441, -753]) > 0 for x in boxes), 'known_SiteA_overlap_m2_by_source': [overlap(x, [-561, -831, -441, -753]) for x in boxes], 'other_mask_overlap_m2': None, 'unresolved_dependency_count': 4, 'dependencies': ['Q1', 'Q2', 'Q3', 'complete gameplay/protection membership'], 'denominator_observations': 2, 'clearance': None},
            metric_names[6]: {'comparison_payload_schema': payload['schema_version'], 'encoded_candidate_records': 1, 'encoded_definition_records': 0, 'encoded_confirmed_link_records': 0, 'encoded_utf8_bytes': len(canon(payload)), 'count_scope': 'comparison payload only; empty definition/link arrays mean no proposal encoded, not zero required definitions', 'legacy_retained_observations': 2, 'ownership_handover_obligations': None, 'rollback_obligations': None, 'future_definition_storage_bytes': None},
            metric_names[7]: {'evidence_class': 'RUNTIME_OBSERVED/A2_FREEZE', 'policy_evaluation': 'NOT_EVALUABLE' if unspecified else 'CONDITIONAL', 'verified_authoritative_pairs': 0, 'unresolved_pairs': 1, 'not_evaluable_pairs': int(unspecified), 'missing_inputs': ['Martin Q1/Q2 decision and scoped authority', 'confirmed identity and collision membership', 'Q3/protection mapping'], 'blocking_reasons': ['all decisions OPEN; legacy remains authoritative', 'comparison is not migration authorization']}}
        matrix.append({'conflict_ref': pair['conflict_ref'], 'option': option, 'observations': observed, 'metrics': metrics, 'encoded_comparison_payload': payload, 'coupled_effects': 'conditional on separately approved other policies; no H/C combination selected'})
aggregates = {}
for option in options:
    rows = [r for r in matrix if r['option'] == option]
    aggregates[option] = {'denominator_pairs': 173, 'denominator_source_observations': 346, 'metric_coverage': {name: {'rows_present': len(rows), 'denominator_pairs': 173, 'null_field_occurrences': sum(v is None for r in rows for v in r['metrics'][name].values()), 'null_count_unit': 'metric fields; not objects'} for name in metric_names}}
    for name, field in [(metric_names[0], 'deferred_pairs'), (metric_names[2], 'affected_source_observations'), (metric_names[3], 'observed_overlap_m2'), (metric_names[4], 'mapped_observed_shapes'), (metric_names[5], 'known_SiteA_overlap_observations'), (metric_names[6], 'encoded_utf8_bytes'), (metric_names[7], 'not_evaluable_pairs')]:
        values = [r['metrics'][name][field] for r in rows]
        known = [v for v in values if v is not None]
        aggregates[option][field] = {'sum_known': sum(known) if known else None, 'known_pair_denominator': len(known), 'unknown_pair_count': len(values) - len(known), 'total_pair_denominator': 173}
    aggregates[option]['all_scalar_metrics'] = {}
    for name in metric_names:
        aggregates[option]['all_scalar_metrics'][name] = {}
        for field in rows[0]['metrics'][name]:
            values = [r['metrics'][name][field] for r in rows]
            if all(v is None or type(v) in (int, float) for v in values):
                known = [v for v in values if v is not None]
                aggregates[option]['all_scalar_metrics'][name][field] = {'sum_known': sum(known) if known else None, 'known_pair_count': len(known), 'unknown_pair_count': len(values) - len(known), 'denominator_pairs': 173, 'note': 'sum is accounting only, never a height policy or comparison across unequal coverage'}
questions = [{'id': q, 'status': 'OPEN', 'Martin_decision_id': None, 'options_non_exhaustive': opts, 'selected_option': None} for q, opts in [('Q1', ['H-A', 'H-B', 'H-C', 'OTHER', 'DEFER']), ('Q2', ['C-A', 'C-B', 'C-C', 'OTHER', 'DEFER']), ('Q3', ['separate reviewed taxonomy/polygons', 'explicit legacy mapping policy', 'OTHER', 'DEFER'])]]
issues = json.loads(sources['specs/we04/a2/stage3/unresolved_register.json'])['entries']
issues += [{'id': 'UR-A2-024', 'missing_observation': 'dynamic triangles differ up to 7% across hosts/cells; static counts 12/12 equal; no backend equivalence', 'evidence': 'specs/we04/a2/claude_verification.md'}, {'id': 'UR-A2-025', 'missing_observation': 'white OCEAN noon and terrain-occluded CHILIAD are not art evidence', 'evidence': 'specs/we04/a2/claude_verification.md'}]
for issue in issues:
    issue.update(status='OPEN', Martin_decision_id=None)
disc = [{'id': 'DISC-0' + str(i), 'status': 'OPEN', 'Martin_decision_id': None, 'topic': s} for i, s in enumerate(['original building layout/counts', 'infill height/identity', 'suburb caps and unknown heights', 'collision definitions/ownership', 'district predicate conflict'], 1)]
save('decision_register.json', {'questions': questions, 'DISC': disc, 'inherited_unresolved': issues, 'A1_open': ['UR-A2-017 raw archive absent', 'R04 rule-table review; 70/30 not demonstrated', 'R05 mechanical top three not siting approval', 'NC-A1-07', 'NC-A1-08', 'NC-A1-09'], 'Q3_scope_exclusion': 'district/protection contract and mapping excluded from any freeze; observations only; no dependent migration/clearance', 'common_metric_names': metric_names, 'option_denominator': len(options), 'matrix': matrix, 'aggregate_per_option': aggregates, 'B2_ready': False, 'B3_ready': False, 'C1_authorized': False})
save('protection_district_mapping.json', {'Q3': 'OPEN', 'scope': 'OBSERVATION_ONLY; district/protection contract/mapping excluded from freeze', 'by_load': district, 'HUD_predicate_source': {'path': 'index.html', 'line_start': 9624, 'text': '\n'.join(index[9623:9636])}, 'districtName_predicate_source': {'path': 'index.html', 'line_start': 10251, 'text': '\n'.join(index[10250:10262])}, 'unchanged_protection_sources': {p: v for p, v in ledger.items() if '/we01/' in p or '/we02/' in p}, 'SiteA_bounds_xmin_zmin_xmax_zmax': [-561, -831, -441, -753], 'SiteA_area_m2': 9360, 'source_snapshots': 'source_snapshots.json', 'road_CROSS': {'count_reported_by_A1': 33, 'denominator': 45, 'raw_recomputed': False, 'length_mm_reported': 34158515}, 'retained_constraints': ['B1 beach/promenade', 'B2 mountain silhouette', 'B3 grid and selected parcels', 'B1 phase1 zero R01 margin', 'C02 224m2 phase2 only', 'H01 infeasible', 'X01/H02 conditional/unbuilt 362.908/597.306m'], 'clearance': None})
save('source_snapshots.json', {'sources': {p: {'ledger': ledger[p], 'contents_utf8': b.decode()} for p, b in sources.items()}, 'runtime_excerpts': {'infill_vertical_origin': '\n'.join(index[5098:5125])}, 'notice': 'immutable source copies; historical assertions do not select B1 policy'})

fixtures = []

def nc(number, assertion, control, mutation, source_refs, valid_reason):
    fixtures.append({'id': f'NC-B1-{number:02}', 'namespace': 'TEST_FIXTURE', 'label': TAG, 'status': 'PROPOSED_NOT_EXECUTED', 'named_assertion': assertion, 'control': control, 'control_sha256': sha(canon(control)), 'mutation_fields': mutation, 'source_refs': source_refs, 'valid_control_reason': valid_reason, 'actual_result': None, 'Claude_execution_required': True})

original_ref = next(k for k, r in by_ref.items() if r['family'] == 'CITY_ORIGINAL' and any('roofs' in v for v in r['visual_refs']))
unknown_ref = next(k for k, r in by_ref.items() if r['family'] == 'SUBURB_HOUSES' and r['height_m'] is None)
inactive_ref = next(k for k, r in by_ref.items() if r['family'] == 'TREES' and 'POOLED_INACTIVE' in r['runtime_body_refs'])
height_pair = next(p for p in special if 'height_m' in p['mismatch_fields'])
compound = {'body_ref': 'TEST_FIXTURE:compound', 'shapes': ['TEST_FIXTURE:s1', 'TEST_FIXTURE:s2'], 'membership': {'TEST_FIXTURE:s1': ['TEST_FIXTURE:house1'], 'TEST_FIXTURE:s2': ['TEST_FIXTURE:house2']}, 'body_count': 1, 'shape_count': 2}
required_def = {'definition_ref': 'TEST_FIXTURE:required1', 'required': True, 'exclusive_owners': ['TEST_FIXTURE:house1'], 'object_definition_refs': ['TEST_FIXTURE:required1'], 'decorative': False}
nc(1, 'B1-01 BASE_INTEGRITY', {'execution_sha': OLD, 'summary_execution_sha': OLD, 'expected_external_sha': OLD}, {'execution_sha': '0' * 40, 'summary_execution_sha': '0' * 40}, ['raw/audit_manifest.json'], 'source and external revision initially agree')
nc(2, 'B1-02 OBSERVATION_COVERAGE', {'load_refs': sorted(loads), 'claimed_total': 33}, {'remove_load_refs_value': 'LOAD_IGPU_MED_r1', 'claimed_total': 32}, ['33 raw LOAD files'], 'all 11 presets have r1/r2/r3 before mutation')
nc(3, 'B1-02 PRODUCTION_ISOLATION', {'records': [{'id': 'TEST_FIXTURE:WE03_TEST:1', 'origin': 'WE03_TEST', 'namespace': 'WE03_TEST'}], 'total': 1}, {'records/0/namespace': 'PRODUCTION_OBSERVATIONS'}, [], 'isolated synthetic row retains its WE03_TEST namespace; no production synthetic record exists')
roof = {'logical': [{'id': 'TEST_FIXTURE:original', 'source_ref': original_ref}], 'aliases': [{'visual_ref': next(v for v in by_ref[original_ref]['visual_refs'] if 'roofs' in v), 'logical_ref': 'TEST_FIXTURE:original'}], 'logical_count': 1, 'summary_count': 1}
nc(4, 'B1-03 IDENTITY_CONSERVATION', roof, {'append_logical': {'id': 'TEST_FIXTURE:roof-as-building', 'derived_from_visual_ref': roof['aliases'][0]['visual_ref']}, 'logical_count': 2, 'summary_count': 2}, [original_ref], 'roof visual alias remains attached to one logical building; no separate production roof row assumed')
nc(5, 'B1-03 IDENTITY_UNIQUENESS', {'candidates': [{'source_lineage': 'TEST_FIXTURE:parcel-A', 'candidate_key': [1, 2], 'confirmed_id': 'TEST_FIXTURE:A'}, {'source_lineage': 'TEST_FIXTURE:parcel-B', 'candidate_key': [1, 2], 'confirmed_id': 'TEST_FIXTURE:B'}], 'mock_decision': 'TEST_FIXTURE:two-distinct-objects'}, {'candidates/1/confirmed_id': 'TEST_FIXTURE:A'}, [], 'distinct mock reviewed source lineages share a non-authoritative key but retain distinct identities')
nc(6, 'B1-03 IDENTITY_STABILITY', {'source_lineage': 'TEST_FIXTURE:infill-1', 'before': {'slot': 'city_infill', 'id': 'TEST_FIXTURE:I'}, 'after': {'slot': 'city_infill', 'id': 'TEST_FIXTURE:I'}, 'mock_decision': 'TEST_FIXTURE:identity-confirmation'}, {'after/slot': 'city_infill_coverage', 'after/id': 'TEST_FIXTURE:NEW'}, height_pair['a'] + height_pair['b'], 'same mock confirmed lineage and ID; slot binding is not identity')
nc(7, 'B1-04 HEIGHT_EVIDENCE', {'pair': height_pair, 'counts': {'SAME': 53, 'SAME_BUT_ATTRS_DIFFER': 173}}, {'pair/mismatch_fields/remove': 'height_m', 'pair/status': 'SAME', 'counts/SAME': 54, 'counts/SAME_BUT_ATTRS_DIFFER': 172}, height_pair['a'] + height_pair['b'], 'two raw heights differ and the control explicitly retains discrepancy')
nc(8, 'B1-04 HEIGHT_AUTHORITY', {'source_ref': unknown_ref, 'height_m': None, 'source_height_m': None, 'policy_decision': None}, {'height_m': 12}, [unknown_ref], 'unknown source height is null without invented authority')
nc(9, 'B1-04 DECISION_AUTHORITY', {'conflict_ref': height_pair['conflict_ref'], 'status': 'OPEN', 'Martin_decision_id': None}, {'status': 'RESOLVED'}, height_pair['a'], 'OPEN requires no fabricated resolution')
nc(10, 'B1-05 DEFINITION_PERSISTENCE', {'source_ref': inactive_ref, 'definitions': by_ref[inactive_ref]['collision_definition_refs'], 'runtime': 'POOLED_INACTIVE'}, {'definitions': []}, [inactive_ref], 'raw inactive tree retains persistent definition reference')
nc(11, 'B1-05 SHAPE_MEMBERSHIP', compound, {'delete_membership_key': 'TEST_FIXTURE:s2'}, [unknown_ref], 'derived TEST_FIXTURE membership explicitly accounts for both shapes; no inferred production membership')
nc(12, 'B1-05 EXCLUSIVE_OWNERSHIP', required_def, {'exclusive_owners': ['TEST_FIXTURE:house1', 'TEST_FIXTURE:house2']}, [], 'derived TEST_FIXTURE required definition has exactly one exclusive owner')
nc(13, 'B1-05 REQUIRED_COLLISION', required_def, {'object_definition_refs': [], 'decorative': True}, [], 'required flag is unchanged; derived control includes its required definition')
nc(14, 'B1-06 PROTECTION_INDEPENDENCE', {'bounds_xmin_zmin_xmax_zmax': [-560, -830, -550, -820], 'mask': [-561, -831, -441, -753], 'overlap_m2': 100, 'protection_refs': ['TEST_FIXTURE:SITEA_PROTECT'], 'HUD': 'midtown', 'ready': False}, {'protection_refs': [], 'overlap_m2': 0, 'derived_from': 'HUD'}, [], 'isolated geometric overlap is independent of district label; Q3 production contract excluded')
nc(15, 'B1-07 CHUNK_HALF_OPEN', {'bounds': [-128, 0, 0, 128], 'coverage': [[-1, 0]], 'owner': [-1, 0]}, {'coverage': [[-1, 0], [0, 0]]}, [], 'max x=0 excluded from half-open coverage')
nc(16, 'B1-07 NEGATIVE_PARENT', {'owner': [-1, 0], 'parent': [-1, 0]}, {'parent': [0, 0]}, [], 'floor(-1/2) is -1')
nc(17, 'B1-07 DETERMINISM', {'stable_payload': {'definition': 'TEST_FIXTURE:D1', 'height_mm': 12000}, 'repeat_runtime_uuid': ['TEST_FIXTURE:runtimeA', 'TEST_FIXTURE:runtimeB'], 'hash_fields': ['definition', 'height_mm']}, {'hash_fields': ['definition', 'height_mm', 'runtime_uuid']}, [], 'repeat observations differ only in excluded ephemeral UUID; no production identity chosen')
nc(18, 'B1-08 AUTHORIZATION', {'Q2': 'OPEN', 'B2_ready': False}, {'B2_ready': True}, ['decision_register.json#questions'], 'OPEN Q2 cannot grant readiness')
nc(19, 'B1-10 INHERITED_ISSUES', {'issues': issues, 'total': 25}, {'remove_id': 'UR-A2-024', 'total': 24}, ['decision_register.json#inherited_unresolved'], 'all 23 original and two Claude-added IDs retained')
nc(20, 'B1-09 INDEPENDENT_SOURCE_PARITY', {'source_ref': height_pair['a'][0], 'height_m': by_ref[height_pair['a'][0]]['height_m'], 'accepted_archive_sha256': sha(archive.read_bytes()), 'external_ledger': 'Claude-held immutable pre-output ledger required'}, {'height_m': by_ref[height_pair['a'][0]]['height_m'] + 1, 'candidate_hash_and_summary': 'recompute from modified scratch bytes; do not change external ledger'}, height_pair['a'], 'accepted source bytes must initially match Claude-held external oracle; actual oracle is not provided by Codex')
assert len(fixtures) == 20
save('nc_fixture_proposal.json', {'namespace': 'TEST_FIXTURE', 'fixtures': fixtures, 'control_validity': 'construction rationale only; Claude must execute and establish valid control/expected assertion; no PASS claimed', 'degenerate_positive_examples': [{'extent': [128, 128, 128, 128], 'intentional_point': True, 'coverage': [[1, 1]]}, {'extent': [-128, 0, -128, 0], 'intentional_point': True, 'coverage': [[-1, 0]]}, {'extent': [128, -128, 128, 128], 'intentional_line': True, 'coverage': [[1, -1], [1, 0]]}, {'extent': [128, 0, 128, 128], 'required_solid': True, 'state': 'BLOCKED'}]})
text('collision_definition_options.md', '''UR-A2-016 / Q2 remains OPEN. Non-exhaustive, unselected options: C-A, C-B, C-C, OTHER, DEFER.

| Option | Conditional representation | Unresolved obligations |
|---|---|---|
| C-A | Object-keyed independent shape definitions; later compound packing may reference many objects | Reviewed object IDs; shape-local transforms; explicit shared ownership; packing is not identity |
| C-B | Stable spatial/aggregate definitions, explicit shape-to-object membership, independent logical ownership | Reviewed spatial partition and stable aggregate lineage; multi-object membership and partial residency |
| C-C | Object definitions plus explicitly shared/system/terrain/aggregate definitions | Reviewed classification boundaries and a single exclusive runtime authority where required |
| OTHER | Separately specified policy | NOT_EVALUABLE until specified |
| DEFER | Keep legacy authority and existing definitions | Q2 unresolved; no migration readiness |

All three specified alternatives must retain inactive pooled tree definitions independent of active bodies. Compound suburban bodies require each shape's membership and local transform; their body count is not a house count. Terrain may need system/shared definitions; Site A protection is not a collision shape. Decorative status requires source evidence, not an absent active body. Collision geometry, definition identity, membership, residency, and exclusive runtime authority are different facts.

Observed counts and explicit same-load body:shape links are in collision_mapping_candidates.json. These links do not establish persistent ownership. No proximity assignment or inferred suburb membership is used. Unknown geometry, transforms, required links, handover and rollback remain blocking. Runtime representation is unchanged. Future B3 lifecycle/rollback complexity cannot be quantified before policy and scope decisions. No body-cost or performance claim.

The identical eight-metric matrix for every one of the 173 pairs and every option, plus aggregates with denominators, is in decision_register.json. H-A is evaluated separately for all 11 preset authorities; coupled effects remain conditional. Payload sizes describe the fixed comparison schema only, not a canonical definition storage estimate.''')
text('b1_decision_questions.md', '''Q1 (UR-A2-015), Q2 (UR-A2-016), Q3 and DISC-01..05 remain OPEN; all Martin decision IDs are null.

Q1: For a separately approved scope, what deterministic authority, version, units, exception handling and lineage should own height and identity? Non-exhaustive options H-A (each of 11 explicitly identified preset authorities), H-B (unspecified independent rule; NOT_EVALUABLE), H-C (observation variants retained on legacy), OTHER (NOT_EVALUABLE until specified), DEFER. No geometry/layout is selected by comparing a policy.

Q2: How should definitions, shape membership and ownership remain stable while bodies stream? Non-exhaustive C-A/C-B/C-C/OTHER/DEFER; see collision_definition_options.md. All three require inactive definitions, compound membership and required-link completeness, plus reviewed handover/rollback. Raw bodies and slots are not identities.

Q3: Separate reviewed taxonomy/polygons, explicit legacy mapping, OTHER, or DEFER are non-exhaustive options. Boundary/tie/unknown precedence is undecided. Preserve both legacy labels and CROSS memberships; no majority overwrite. With Q3 OPEN, district/protection contract and mapping are excluded from freeze, all existing masks remain constraining, and district/protection-dependent migration/clearance is prohibited.

DISC-01 original layout/counts, DISC-02 infill identity/height, DISC-03 suburb caps/heights, DISC-04 collision, DISC-05 district predicates remain separate unresolved decisions. No D-019 cap change, new placement or smaller ready scope is implied. All 25 inherited UR entries and A1 review/NC notes are retained in decision_register.json.

The matrix evaluates six alternatives individually; OTHER and DEFER rows remain explicit. Missing values are null, never zero. Observational overlap is not engineering clearance; encoded payload size is not future runtime cost. Claude reviews evidence; Martin's separately recorded decisions are required before any freeze. Stage D/V, runtime or B2/B3/C1 work has not begun.''')

source_files = sorted((ROOT / 'authored').glob('*'))
source_counts = {p.name: len(p.read_bytes().splitlines()) for p in source_files if p.is_file()}
assert sum(source_counts.values()) < 600, 'STOP authored file line cap'
unavailable = ['A1 external raw archive (UR-A2-017)', 'A2 Stage2/3 raw archives: provenance only; no new conclusion derived from missing records', 'Claude-held independent NC20 ledger and private sample: reviewer-owned', 'complete retained transcript/physical-line count of early one-off inspection snippets']
commands += [['python3', str(Path(__file__).resolve())], ['git', '-C', str(REPO), 'status', '--short']]
assert subprocess.check_output(commands[-1]) == b'', 'STOP tracked worktree changed'
save('input_manifest.json', {'B1_execution_BASE': BASE, 'design_reference': '31e559ed4d4b2d4ec659a81d3e223ad303559a90', 'historical_A2_BASE': OLD, 'source_archive': {'filename': archive.name, 'bytes': archive.stat().st_size, 'sha256': sha(archive.read_bytes()), 'inner_manifest_sha256': sha((RAW / 'audit_manifest.json').read_bytes()), 'verified_inner_entries': len(manifest['evidence_files_excluding_self'])}, 'required_source_ledger': ledger, 'runtime_hash_ledger': runtime, 'runtime_diff_paths_A2_to_B1': changed, 'CACHE': 'vh-2026-12-02-02', 'load_files': [{'path': f'world_inventory/{lid}.json', 'sha256': sha((RAW / 'world_inventory' / (lid + '.json')).read_bytes()), 'schema_version': loads[lid]['schema_version']} for lid in sorted(loads)], 'source_schemas': {'archive': manifest['schema_version'], 'output': 'we04b1-q-observations-1.0', 'comparison_payload': 'we04b1-q-comparison-payload-1.0'}, 'exact_evidence_build_commands': commands, 'command_ledger_scope': 'exact reproducible build and source reads; early exploratory command transcript is incomplete, no complete-session claim', 'unavailable_files_or_audit_material': unavailable, 'authored_file_lines': source_counts, 'prior_inline_source_lines': None, 'total_authored_line_count_certified': False, 'line_accounting_blocker': 'retained files counted exactly; early inline extraction/inspection source was not retained in full; cannot certify total cap or provide complete exact command transcript', 'canonical_audit': {'serialization': 'sorted-key compact UTF-8 JSON, allow_nan false; output includes final LF, payload byte count excludes LF', 'raw_precision': 'unchanged; A2 candidate match_key preserved except collider slot normalization', 'length_quantization_for_chunk': 'floor(m*1000+0.5), integer mm, exact midpoint', 'yaw_quaternion_definition_fingerprint': 'not produced in Stage Q; no authoritative definition hash or freeze', 'array_order': 'source observation arrays retain raw semantic order; pair/options/load traversal sorted'}, 'stage_result': 'BLOCKED', 'independent_verification': 'NOT_PERFORMED'})
text('authored_source_listing.md', '\n'.join(['| File | Physical lines |', '|---|---:|'] + [f'| authored/{name} | {count} |' for name, count in source_counts.items()]) + '\n\nRetained-file counts are exact. Earlier inline extraction/inspection snippets are not fully retained, so the complete Stage Q physical-line total and exact exploratory command transcript cannot be certified. This is an unresolved delivery-audit limitation, not a cap compliance claim. Unchanged supplied A2 source is excluded from authored counts.')
text('audit_summary.md', '''階段結果：BLOCKED。這是 Codex 的 Stage Q 候選證據包，等待 Claude 審查；不是獨立驗證、gate PASS、contract freeze 或 readiness 宣告。

原始 archive 的大小、SHA-256、內部 manifest，以及 11 presets × 3 次的 33 份 LOAD 均經本次建置核對。BASE runtime 與歷史 A2 blob 位元組一致；未修改 repo 的 tracked files。

從 33 份 raw LOAD 重算 55 個無序 preset 配對（每組三個同序 run）。PHONE_LOW／DESKTOP_HIGH 的 CITY_INFILL 為 226 matched = 53 SAME + 173 differing；height_m 172、semantic_type 5；CHANGED 2、PRESET_ONLY 548/326。原市區與郊區分開列示。所有 match key 只作候選，沒有確認身份或選定數值。

173 組衝突各有同一套八類 metrics；H-A 分別列出全部 11 個 preset authority，H-B/H-C/C-A/C-B/C-C、兩題 OTHER/DEFER 各保留資料列。未指定規則的 H-B/OTHER 為 NOT_EVALUABLE；null 不等於 0，aggregate 附已知與未知分母。比較 payload bytes 只量測這份證據格式，不是 future definition/runtime cost。所有碰撞 ownership、缺乏 producer linkage 的 shape/height、完整 protection/gameplay membership 仍未解。

NC-B1-01..20 提供隔離的控制資料、變動欄位、來源與具體 named assertion，未執行 Stage V。NC03/14 隔離 TEST_FIXTURE；NC04 從 roof visual_ref 新增錯誤邏輯列；NC11/12/13 使用衍生 TEST_FIXTURE membership/ownership。NC20 必須由 Claude 使用其事先持有的獨立 ledger，不能用此包自證。

尚未解決：Q1/Q2/Q3、DISC-01..05、完整 25 項 UR-A2（逐項在 decision_register.json）、A1 R04/R05、NC-A1-07/08/09；A1 raw archive 不在交付輸入。Q3 OPEN 排除 district/protection contract/mapping freeze，既有保護遮罩及路網限制保留，沒有 clearance。

交付稽核限制：早期一次性 extraction/inspection 命令未完整保存，因此無法認證整個 Stage Q authored source 總行數或列出完整探索命令逐字紀錄。input_manifest 列出可重現建置的實際 argv、精確 retained source 行數及缺項；此缺項保持 OPEN，不宣稱符合完整 line-budget gate。沒有以估計值代替精確計數。

未執行：Stage D/V、canonical layout 選擇、policy 裁定、runtime/live instrumentation、效能量測、B2/B3/C1、PR、commit、docs 修改、CACHE/release。Martin 決策 ID 全為 null。

HANDOFF Codex -> Claude
請先驗 archive 外部 SHA 與 audit_manifest；本包為 BLOCKED 候選證據，需審查資料完整性、NC control 可構造性及未完整保存的命令／行數稽核問題。不要視為 Stage Q PASS。''')
print(json.dumps({'stage_result': 'BLOCKED', 'pairs': len(pairs), 'conflicts': len(special), 'matrix_rows': len(matrix), 'nc_proposals': len(fixtures), 'retained_source_lines': source_counts}, ensure_ascii=False))
