cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 003_resume.log) 2>&1
set -x
cat 002_formatter.log
python3 -m black --version
