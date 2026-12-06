# NOT_FOR_RUNTIME — WE-04B1 offline contract 1.2

Freeze scope: OFFLINE CONTRACT-ONLY, submitted to Claude for Stage D review.
Authority: BASE 933cecdb950dfd3e497d9d6180bb150915df81bf, D-126–129, spec v1.1 and v1.2 A1.
This fixes interfaces, evidence semantics and fixtures only. It is not a gate result or acceptance.
Migration eligibility is BLOCKED, migration_ready_object_ids is exactly [], count 0.
Every live authority is LEGACY. All downstream authorizations are false, including Stage V.
No production height, identity, transform, definition roster, layout or binding is selected.
District/protection contract and mapping are excluded. Evidence snapshots retain legacy constraints.

## Version, record separation and namespaces

Schema version: we04b1-offline-contract-1.2. JSON Schema dialect: 2020-12.
schema/records.json fixes structural types; this document fixes cross-record semantic invariants.
Unknown extension fields require a schema revision, never implicit authority.
Source observations retain A2's raw schema and precision; their source bytes remain in the supplied archive.
Nested raw evidence is deliberately extensible so unknown source fields cannot be discarded.
Namespaces are PRODUCTION_OBSERVATIONS, TEST_FIXTURE and WE03_TEST. They cannot cross by relabelling.
Every fixture is TEST_FIXTURE even when it quotes a production source locator.
No TEST_FIXTURE decision can authorize production. WE03_TEST origin remains synthetic.

O: immutable observations. A load carries execution_sha, source_hash of exact raw LOAD bytes, load_id,
effective_preset, A2_FREEZE profile and source_member. A row carries occurrence_ref, identity_state and raw.
Raw contains audit_id, family, slot, transform, footprint, height_m, precision, evidence_class,
collision_definition_refs, runtime_body_refs, anchor_refs, visual_refs, districts and unknowns.
Source ordinal may occur in audit_id. Occurrence references are scoped to one load, never persistent identity.
Null height is unknown, not 0. Absence, unknown, explicitly empty and false are distinct.
No default numeric geometry is supplied. Raw physical coordinates are never quantized in place.

I: logical identity is separate from source occurrence. Persistent object_id is nullable while unresolved.
identity_revision, reviewed lineage, family, observation_refs, competing_candidates, conflict_refs,
match_status and source_provenance are required for a full logical identity record.
This delivery contains unconfirmed I_candidates (occurrence mappings), not a confirmed object roster.
They have object_id null, an observation-scoped occurrence_ref, candidate_key, identity_state,
relation unresolved and LEGACY authority. Their full attributes and aliases remain in the referenced O row.
Candidate keys normalize CITY_INFILL collider slot labels only; raw semantic differences remain visible.
Candidate keys are not identity authority. Multiple same-key records remain AMBIGUOUS, never merged.
UNKNOWN precision is explicitly UNKNOWN. Other unknown fields remain individually listed in raw.unknowns.
Six match statuses: SAME, SAME_BUT_ATTRS_DIFFER, CHANGED, PRESET_ONLY, AMBIGUOUS, UNKNOWN.
SAME means equality of observed compared fields, never proof that unknown properties are known or equal.
Roofs, meshes and body shapes remain aliases/evidence, never additional logical buildings.
Split/merge proposals require explicit lineage and later reviewed decision, not a proximity heuristic.

D: definition candidates carry world_revision, object_id, category, layer, transform, footprint,
vertical origin/height/interval, legacy district evidence refs, protection evidence refs,
collision_definition_refs, asset reference/version/status, nav/mission/anchor refs,
source decision IDs and readiness false. Null geometry means unsupported and blocking.
No production D roster is frozen or promoted here. D_authoritative is empty in every delivered load.
Layer enum is L1/L2/L3/L4/DYNAMIC/UNKNOWN. Asset status UNKNOWN never implies licensed or importable.

Decision/conflict records retain issue_id, scope, alternatives, evidence refs, impacted IDs,
missing observations, severity, status, Claude verdict and Martin decision ID (nullable).
D-128 authorizes H-C/C-C policy only. It cannot resolve a conflict or select source attributes.
All 173 differing infill pairs are preserved for each of the three runs, including 172 height differences.
All 25 URs, DISC-01..05 and A1 notes stay OPEN. Q3 policy DEFER does not close the technical issue.

## C-C collision identity and lifecycle invariants

Persistent logical object_id, persistent collision definition_id and temporary binding_id are disjoint roles.
Neither body IDs, UUIDs, timestamps, array indices, active residency nor presets form persistent identities.
definition_revision changes geometry without silently replacing definition identity.
Each supported definition has exactly one non-null exclusive lifecycle_owner string.
Shared geometry/many object members never create two lifecycle owners.
An explicit shared_system_owner may represent terrain/system geometry independently of object membership.
Every shape_id is unique within its definition; each shape declares members or its explicit system owner.
All members resolve to existing logical objects in the same fixture/dataset namespace.
Object required_definitions must resolve to retained definitions with corresponding membership.
No shape is orphaned; every compound shape is accounted for even when one body packs several objects.
Removing one membership while keeping shape/body counts unchanged violates SHAPE_MEMBERSHIP.
Inactive residency retains definition_id, shape IDs, geometry and membership; only binding can be null.
Decorative objects have empty required_definitions only with explicit DECORATIVE source/fixture authority.
An absent active body is not evidence that an object is decorative or collision-free.
Unknown production membership, definition or local transform is BLOCKING_UNKNOWN, not complete coverage.
Raw compound/pool/static-shape records remain in O; family accounting is observation-only.

Collision definitions require revision, shape list, explicit membership/system owner, local transforms,
world transform/interval, dimensions or geometry reference/hash, precision, required gameplay role,
source and policy decision provenance, verification_state and one exclusive lifecycle owner.
Supported geometry kinds are Box, Sphere, Cylinder, ConvexPolyhedron, Trimesh, UNKNOWN.
UNKNOWN geometry cannot authorize handover. Conservative geometry cannot establish engineering clearance.
Nonempty compound, inactive-tree, shared/terrain, exclusive-owner and decorative controls accompany schemas.
The terrain control is a synthetic box slab, not a measured production terrain approximation.

S: future bindings are declarative interfaces only. logical_owner, definition_owner, residency,
intended_runtime_owner, generation/token, binding refs and rollback condition are distinct fields.
Allowed intended-runtime vocabulary LEGACY/BRIDGE/NONE describes a future interface, not permission.
This revision permits only LEGACY in production and creates no bridge or active binding.
Any future transfer must first establish a single owner, then bind with generation/token checks;
rollback restores the previous authority without duplicate ownership or deletion of persistent definitions.
The procedure is a required future contract obligation, not executed runtime code.

## Canonical bytes, normalization and hash scopes

Audit integers: metres to integer mm via floor(x*1000+0.5), -0 to 0. Error <=0.5 mm per component.
Yaw: normalize to [-pi,pi), then floor(yaw*1e6+0.5). Quantization error <=0.5 microradian.
Unit quaternion xyzw: reject nonfinite/zero norm, normalize, sign so w>0; if w=0,
the first nonzero component in x,y,z,w order is positive. Quantize each component at 1e9 with same rounding.
Per-component rounding error <=0.5e-9 relative to the normalized quaternion. Rounded norm need not be 1.
Quaternion sign is chosen before integer rounding; do not flip based on a rounded-to-zero w.
Raw observations remain untouched. Quantized fields are explicit audit projections with units in names.
No JSON NaN/Infinity. Unknown nonfinite input must produce a blocked diagnostic, never a numeric default.
Strings use exact Unicode code points (no NFC rewrite); keys sorted by Unicode code point.
Canonical JSON is compact UTF-8, sorted object keys, no whitespace and no trailing newline in the hash payload.
Persisted JSON files may append LF; file hashes include that LF, payload hashes do not.
SHA-256 lower-case hex. Canonical integer fields use integer decimal spelling, with negative zero normalized.
General raw-observation numbers use Python 3.12 json finite-number spelling; consumers must reproduce that
serializer for raw O payload hashes. Normative definition projections contain integers, not binary floats.
Set-like arrays sort by their unique stable source/candidate keys; duplicate keys block definition hashing.
Ordered vertices, shape transforms and source observation arrays preserve semantic/source order.
Observation hash scope: version + source provenance + immutable raw record, including load-local evidence.
Definition hash scope: version + reviewed lineage/revision + integer geometry + persistent membership.
Exclude bindings, active body IDs, timestamps, residency and presets from definition identity/hash scope.
No authoritative production definition hash is emitted by this delivery. Raw file hashes are provenance only.
Two-run/shuffle/semantic-change hash validation remains Stage V and has not been executed here.

## C-S03 chunk/index

Bounds order is explicitly xmin,zmin,xmax,zmax. Units in delivered raw bounds are metres.
Normalize audit bounds to mm. Chunk width 128000 mm; intervals half-open.
Owner on each axis = floor(exact rational midpoint/128000), never mesh origin or rounded midpoint.
Coverage axis = floor(min/128000)..ceil(max/128000)-1. Parent = floor(owner/2), including negative owners.
For an independently intentional point/line degenerate axis min=max, coverage is {floor(min/128000)}.
Zero width of a required solid without intentional-degenerate evidence is BLOCKED.
Unknown, nonfinite or reversed extents have no owner/index. A blocked diagnostic is retained.
Coverage ranges are inclusive integer ranges; their Cartesian product denotes cells without duplicated objects.
Rotated/nonrectangular AABBs are conservative coverage, not proof of polygon intersection.
Point (128,128), point (-128,0), x=128 line z=[-128,128), exact edges, corners, spans across zero,
negative parents (-1 -> -1, -2 -> -1, -3 -> -2), invalid solid and reversed/unknown cases are fixtures.
Candidate indexes are NOT_FOR_RUNTIME. Road residency and activation thresholds remain unchanged.

## Controls and acceptance boundary

contract_fixtures.json retains all 20 Stage Q controls, exact mutations and named assertions.
NC09 additionally tests RESOLVED with D-128 only; NC18 additionally tests B2_ready in the D-128 empty scope.
These addendum variants do not replace original mutants. Controls/variants are not executed in Stage D.
NC20 requires Claude's independently held pre-output ledger; the candidate archive cannot self-authorize parity.
Fixture scope is its named assertion, not an invented universal schema for every historical control payload.
No validator, independent recomputation or NC result is claimed. Claude reviews D before authorizing V.
