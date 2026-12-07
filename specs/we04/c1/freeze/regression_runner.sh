#!/bin/bash
cd /home/claude/martin-hsu
B=$(git rev-parse HEAD)
OUT=/home/claude/c1pre/reg
: > $OUT/summary.tsv
run() { n=$1; shift; s=$(date +%s); timeout 900 "$@" > $OUT/$n.log 2>&1; rc=$?; e=$(date +%s); echo -e "$n\t$rc\t$((e-s))s\t$*" >> $OUT/summary.tsv; }
run 01_syntax python3 tools/test/syntax_check.py
run 02_i18n_py python3 tools/test/i18n_check.py
run 03_i18n_mjs node tools/test/i18n_check.mjs
run 04_hud node tools/test/hud_check.mjs
run 05_camera node tools/test/camera_check.mjs $B
run 06_traffic node tools/test/traffic_check.mjs
run 07_collision node tools/test/collision_check.mjs
run 08_suburb node tools/test/suburb_check.mjs
run 09_urban node tools/test/urban_check.mjs
for t in we03_frozen_sections we03_a2_diagnostics we03_b_chunk_registry we03_c1_asset_registry we03_c2_fixture we03_c2b_replay we03_c3_visual_lifecycle we03_c4_lod_controller we03_d_collision_lifecycle we03_e1_predictive_scheduler we03_e2_destination_readiness we03_f1_stress we03_f1_report; do
  run 1_$t node tools/test/${t}_check.mjs
done
echo DONE >> $OUT/summary.tsv
