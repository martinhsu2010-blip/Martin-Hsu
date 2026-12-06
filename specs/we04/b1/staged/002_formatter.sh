cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 002_formatter.log) 2>&1
set -x
python3 -m pip install --disable-pip-version-check black==24.10.0
install_exit=$?
if [ "$install_exit" -ne 0 ]
then
    exit "$install_exit"
fi
python3 -m black --version
mkdir -p original_sources
cp source_gate.py original_sources/source_gate.py
python3 -m black --line-length 120 source_gate.py
wc -l original_sources/source_gate.py source_gate.py 001_source_gate.sh 002_formatter.sh
sha256sum original_sources/source_gate.py source_gate.py
