import json
F = [  # (field_id, group, state)
 ("PIPELINE_ORDER","pipeline","DEFINED"),("RIGHTS_GATE_BEFORE_ACQUISITION","pipeline","DEFINED"),("REUSE_FIRST","pipeline","DEFINED"),
 ("FORMAT_GLTF2_GLB","geometry","DEFINED"),("UNIT_METRE","geometry","DEFINED"),("AXIS_UP_Y_RIGHT_HANDED","geometry","DEFINED"),("AXIS_FRONT_Z_DECLARED","geometry","DEFINED"),
 ("PIVOT_NAMED_MEASURED","geometry","DEFINED"),("AABB_MINMAX","geometry","DEFINED"),("DIMENSIONS_EXACT","geometry","DEFINED"),("ORIENTATION_ATTACHMENT_ANCHORS","geometry","DEFINED"),
 ("EXTENTS_NONNEGATIVE_FINITE","geometry","DEFINED"),("BOUND_VS_CLEARANCE","geometry","DEFINED"),
 ("SOURCE_NATIVE_FILE","provenance","DEFINED"),("EXPORT_SETTINGS_VERSION","provenance","DEFINED"),("FILE_HASH","provenance","DEFINED"),("NO_HIDDEN_EXTERNAL_RESOURCES","provenance","DEFINED"),
 ("EXTENSION_SUPPORT_R160","provenance","DEFINED"),("NO_NEW_DECODER_DEPENDENCY","provenance","DEFINED"),
 ("UV_NORMALS_TANGENTS","surface","DEFINED"),("MATERIAL_SLOTS","surface","DEFINED"),("ALPHA_MODES","surface","DEFINED"),("TEXTURE_MAP_DECLARATION","surface","DEFINED"),
 ("COLORSPACE_BASECOLOR_SRGB","surface","DEFINED"),("COLORSPACE_DATA_MAPS_LINEAR","surface","DEFINED"),("NORMAL_CONVENTION","surface","DEFINED"),("CHANNEL_PACKING","surface","DEFINED"),
 ("TILING_SCALE_SEAMS","surface","DEFINED"),("ATLAS_PADDING_MIP_BLEED","surface","DEFINED"),("NO_BLANKET_CAP","surface","DEFINED"),
 ("NO_NEGATIVE_OR_ZERO_SCALE_LOD","lod","DEFINED"),("LOD_BOUNDS_PRESERVED","lod","DEFINED"),("LOD_VARIANT_MEASUREMENT","lod","DEFINED"),("LOD_SWITCH_FUTURE","lod","UNKNOWN_DOCUMENTED"),
 ("LOD_ALL_11_PRESETS_FUTURE","lod","UNKNOWN_DOCUMENTED"),
 ("COLLISION_CLASSIFICATION","collision","DEFINED"),("COLLISION_NAV_METADATA_PROTECTED","collision","DEFINED"),
 ("ROAD_KIT_ENGINEERING_PRESERVED","road","DEFINED"),("SITE_A_WE0102_PROTECTED","road","DEFINED"),
 ("GRADE_DEFINITIONS_SPH","grade","DEFINED"),("GRADE_TEXTURE_REFERENCE_POINTS","grade","DEFINED"),("GRADE_CANNOT_OVERRIDE_GATES","grade","DEFINED"),("DEVICE_BUDGETS_FUTURE","grade","UNKNOWN_DOCUMENTED"),("OFFLINE_CLOSURE","provenance","DEFINED"),("TOOL_PROCUREMENT","provenance","DEFINED"),("ADAPTER_EXCEPTION","provenance","DEFINED"),
 ("INDEPENDENCE_C_BR_ART","pipeline","DEFINED"),("REGIONAL_SHARES_PLAN","pipeline","UNKNOWN_DOCUMENTED"),("FINAL_BUILDING_DECISION","pipeline","UNKNOWN_DOCUMENTED"),("NO_AUTO_QUALITY_RESTORATION","grade","DEFINED")]
fam = {"RAL01": (8, 5, 3, 0), "RAL02": (12, 7, 4, 1), "RAL03": (10, 6, 4, 0), "RAL04": (8, 5, 3, 0), "RAL05": (10, 6, 3, 1), "RAL06": (6, 3, 2, 1)}
slots = []
for f, (n, s, p, h) in fam.items():
    gr = ["S"] * s + ["P"] * p + ["H"] * h
    slots += [{"slot_id": "%s-%02d" % (f, i + 1), "family": f, "grade": gr[i]} for i in range(n)]
c1b = json.load(open("c1b_asset_id_registry.json"))["registry"]
reg = {"id": "C1C_REGISTRY", "rule": "reviewer-frozen C1c planning registry; slot grades follow the spec 3.3 family table",
 "fields": [{"field_id": a, "group": b, "state": c} for a, b, c in F], "collision_classes": ["NONE_PROVEN_NON_GAMEPLAY", "REQUIRED", "SHARED_OR_EXTERNAL", "UNKNOWN"],
 "ai_provenance_fields": ["provider", "generation_date", "applicable_terms", "inputs", "source_rights", "permitted_use", "third_party_marks", "author_editor", "transformation_provenance", "anti_scrape_compliance", "brand_replica_check"],
 "admission_steps": ["ADM-0%d" % i for i in range(1, 7)], "slots": slots, "family_counts": {k: v[0] for k, v in fam.items()},
 "grade_counts": {"S": 32, "P": 19, "H": 3}, "family_grade_counts": {k: {"S": v[1], "P": v[2], "H": v[3]} for k, v in fam.items()},
 "routes": ["REUSE_CANDIDATE_UNVERIFIED", "NEW_CUSTOM_FUTURE", "UNKNOWN"], "validation_requirements": ["GEOMETRY", "UV", "LICENSE", "SCALE", "PERFORMANCE", "LOD", "COLLISION", "OFFLINE"],
 "c1b_asset_ids": sorted(c1b.values()),
 "c1b_reuse_status": json.load(open("/tmp/c1b_reuse_status.json")),
 "overclaim_phrases": ["production ready", "rights cleared", "cleared for use", "approved for use", "license verified", "safe to use", "fully licensed", "ready for c2"],
 "limits": {"requirement_max_chars": 200}}
json.dump(reg, open("c1c_registry.json", "w"), indent=1, sort_keys=True); print(len(slots), len(F))
