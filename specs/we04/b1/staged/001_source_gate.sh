cd /workspace/scratch/5417fcaf09cf/we04b1_d
python3 source_gate.py > 001_source_gate.log 2>&1
gate_exit=$?
cat 001_source_gate.log
exit "$gate_exit"
