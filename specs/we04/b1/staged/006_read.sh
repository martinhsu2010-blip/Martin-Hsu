cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 006_read.log) 2>&1
cat references/WE-04B1-spec-v1.1.md
rg -n -A 26 'D-12[6789]|T-019B1' references/DECISIONS.md references/TASKS.md
cat references/AGENTS.md references/TEMPLATE.md
