cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 005_sources.log) 2>&1
set -ex
repo=../review205
base=933cecdb950dfd3e497d9d6180bb150915df81bf
git -C "$repo" fetch origin
mkdir -p references original_sources
for name in COLLAB.md TASKS.md DECISIONS.md AGENTS.md HANDOFF.md specs/TEMPLATE.md \
    specs/WE-04B1-spec-v1.1.md specs/WE-04B1-spec-v1.2-addendum.md specs/WE-04B1-g0-review-v1.0.md
do
    git -C "$repo" show "$base:$name" > "references/$(basename "$name")"
done
git -C "$repo" show "$base:index.html" > references/index.html
git -C "$repo" show "$base:sw.js" > references/sw.js
sha256sum references/index.html references/sw.js
git -C "$repo" diff --name-only 9ca593ee8353a8f91cc04c3a2efbaa2e0609292b "$base"
git -C "$repo" status --short
cp source_gate.py original_sources/source_gate.py
python3 -m black --line-length 120 source_gate.py
wc -l source_gate.py *.sh
cat references/WE-04B1-spec-v1.2-addendum.md references/WE-04B1-g0-review-v1.0.md
