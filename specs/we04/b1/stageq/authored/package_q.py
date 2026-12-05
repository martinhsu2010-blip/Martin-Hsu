"""NOT_FOR_RUNTIME. Package candidate evidence; no independent gate verification."""
import hashlib
import json
import subprocess
import tarfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
evidence = root / 'evidence'
command = ['python3', str(root / 'authored/stage_q.py')]
result = subprocess.run(command, capture_output=True, text=True)
(evidence / 'build_stdout.log').write_text('NOT_FOR_RUNTIME\n' + result.stdout)
(evidence / 'build_stderr.log').write_text('NOT_FOR_RUNTIME\n' + result.stderr)
assert result.returncode == 0, result.stderr
manifest_path = evidence / 'input_manifest.json'
inputs = json.loads(manifest_path.read_text())
inputs['exact_evidence_build_commands'].append(['python3', str(Path(__file__).resolve())])
manifest_path.write_text(json.dumps(inputs, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n')
counts = inputs['authored_file_lines']
assert sum(counts.values()) < 600
mapping = [(p, 'evidence/' + p.name) for p in sorted(evidence.iterdir()) if p.is_file()]
mapping += [(p, 'authored/' + p.name) for p in sorted((root / 'authored').glob('*.py'))]
raw = root.parent / 'we04b1_source/we04a2_stage1_raw_evidence.tar.xz'
mapping.append((raw, 'immutable_input/' + raw.name))
entries = [{'path': name, 'bytes': p.stat().st_size, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p, name in mapping]
audit = {'label': 'NOT_FOR_RUNTIME', 'schema_version': 'we04b1-q-package-1.0', 'stage_result': 'BLOCKED', 'evidence_files_excluding_self': entries, 'source_line_counts_retained_files': counts, 'total_session_source_lines': None, 'independent_gate_verification': 'NOT_PERFORMED'}
audit_path = root / 'audit_manifest.json'
audit_path.write_text(json.dumps(audit, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n')
archive = root / 'we04b1_stage_q_NOT_FOR_RUNTIME.tar.xz'

def stable(info):
    info.mtime = 0
    info.uid = info.gid = 0
    info.uname = info.gname = ''
    return info

with tarfile.open(archive, 'w:xz', preset=6) as tar:
    for p, name in [(audit_path, 'audit_manifest.json')] + mapping:
        tar.add(p, arcname=name, recursive=False, filter=stable)
assert archive.stat().st_size <= 25 * 1024 * 1024
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
(root / 'SHA256SUMS.txt').write_text(f'{digest}  {archive.name}\n')
print(json.dumps({'stage_result': 'BLOCKED', 'archive': str(archive), 'bytes': archive.stat().st_size, 'sha256': digest, 'source_lines': counts}, ensure_ascii=False))
