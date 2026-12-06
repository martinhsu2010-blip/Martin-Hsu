cd /workspace/scratch/5417fcaf09cf/we04b1_d
python3 -m black --check --line-length 120 build_d.py > 010_formatter.log 2>&1
python3 build_d.py > 010_build.log 2>&1
git -C ../review205 status --short > 010_worktree.log
python3 package_d.py
