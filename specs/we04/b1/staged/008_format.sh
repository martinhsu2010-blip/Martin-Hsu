cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 008_format.log) 2>&1
set -ex
cp build_d.py original_sources/build_d.py
python3 -m black --line-length 120 build_d.py
wc -l *.py *.sh
wc -L *.py *.sh
sha256sum *.py original_sources/*.py
