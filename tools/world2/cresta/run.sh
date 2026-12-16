#!/usr/bin/env bash
# Mount Cresta S2a-1 prototype: reproduces the verified gate run (D-315).
# Usage: tools/world2/cresta/run.sh [outdir]   (outdir default: /tmp/cresta-proto)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../../.." && pwd)"; OUT="${1:-/tmp/cresta-proto}"; mkdir -p "$OUT"
export TLAM=${TLAM:-0.35} RAMP=${RAMP:-16} PADBOX=${PADBOX:-115} FLAGR=${FLAGR:-24} FREED=${FREED:-60} TAUT=${TAUT:-2000} SIG=${SIG:-8}
export BENCH="${BENCH:--1045,750,158;-1250,1050,245}" ZE=${ZE:-900} OX=${OX:--1365} OZ=${OZ:-985} ENTRY="${ENTRY:-[0,-40,0]}"
export TURTLE="$(cat "${TURT:-$HERE/turtle.json}")"
cd "$ROOT"; node tools/world2/cresta_proto.mjs H1 > "$OUT/full.out" 2>&1 || { tail -20 "$OUT/full.out"; exit 1; }
mv -f tools/world2/horseshoe*-H1.png "$OUT/" 2>/dev/null || true
node "$HERE/summary.cjs" "$OUT/full.out"
