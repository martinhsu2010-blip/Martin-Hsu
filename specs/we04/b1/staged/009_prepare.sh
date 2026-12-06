cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 009_prepare.log) 2>&1
set -ex
cp package_d.py original_sources/package_d.py
python3 -m black --line-length 120 package_d.py
python3 -m black --check --line-length 120 source_gate.py build_d.py package_d.py
wc -l *.py *.sh download_template.html
wc -L *.py *.sh download_template.html
python3 build_d.py
