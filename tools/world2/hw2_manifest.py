"""Regenerate after reviewing git diff -U0 against the approved hook sites."""
import json, re, subprocess, sys
from pathlib import Path

BASE = '496583bd55cfe38129514f5b771630eb0aba894d'
def git(*args):
    return subprocess.check_output(['git', *args]).decode()

sites = {
    3139:'H1', 7506:'H1', 7914:'H2', 8395:'H2', 8497:'H2', 9411:'H2',
    21:'F1', 355:'F1', 690:'A1', 694:'E1', 1321:'T1', 1675:'E2', 1678:'E2', 2031:'G1', 2901:'G14',
    2907:'G14', 2993:'G2', 3063:'G12', 3089:'G3', 3099:'G3', 3121:'G13',
    3142:'G4', 3228:'G5', 3406:'G6', 7535:'B3b', 7598:'G7', 7871:'C3',
    8491:'B4', 9004:'G8', 9103:'C4', 9172:'C3', 9199:'C3', 9305:'D3',
    9317:'C8', 9412:'C6', 9655:'D1', 9667:'D1', 9841:'C9', 9864:'C9',
    9872:'C9', 9972:'B1', 10134:'D2', 10197:'D2', 10261:'D4', 10282:'D1',
    10316:'D3', 10349:'D3', 10868:'T2', 12431:'G9', 12441:'G9', 12446:'A1', 12462:'A1',
}
head = sys.argv[1:2]
base = git('show', BASE+':index.html')
oldest = git('show', 'a08531a:index.html')
current = git('show', head[0]+':index.html') if head else Path('index.html').read_text()
lines = base.splitlines(True)
updated = current.splitlines(True)
diff = git('diff', '-U0', BASE, *head, '--', 'index.html')
manifest = []
for row in re.finditer(r'^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@', diff, re.M):
    n, count, m, size = [int(v or 1) for v in row.groups()]
    if n in (15663, 15678, 15696):
        continue
    hook = sites[n]
    offset = n - bool(count)
    for width in range(count, count + 10):
        found = False
        for left in range(width-count+1):
            right = width-count-left
            if n in (9412,12462) and (left,right) != ((1,1) if n==9412 else (2,0)):
                continue
            start,end = offset-left,offset+count+right
            old = ''.join(lines[start:end])
            if not old.strip() or base.count(old)!=1 or oldest.count(old)!=1:
                continue
            new = ''.join(lines[start:offset]+updated[m-1:m-1+size]+lines[offset+count:end])
            manifest.append([old,new])
            print(n,hook,file=sys.stderr)
            found = True
            break
        if found:
            break
    else:
        raise ValueError(n)
print(json.dumps(manifest, ensure_ascii=False, indent=2))
