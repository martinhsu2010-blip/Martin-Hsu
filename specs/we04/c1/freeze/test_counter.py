#!/usr/bin/env python3
"""T-019C1 counter boundary test (Claude-review owned): cap, cap+1, >120 chars, semicolon chain, CRLF/tabs."""
import json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
def count(text, name='f.py'):
    d = tempfile.mkdtemp()
    raw = os.path.join(d, name)
    norm = os.path.join(d, 'n_' + name)
    open(raw, 'w', newline='').write(text)
    subprocess.run([sys.executable, os.path.join(HERE, 'normalize.py'), raw, norm], check=True)
    p = subprocess.run([sys.executable, os.path.join(HERE, 'line_count.py'), norm], capture_output=True, text=True)
    return p.returncode, json.loads(p.stdout)['files'][0]
fails = []
def check(label, ok):
    print(('PASS ' if ok else 'FAIL ') + label)
    if not ok:
        fails.append(label)
for cap in (400, 650, 300, 500):
    rc, r = count('x = 1\n' * cap)
    check(f'{cap} lines counted as {cap}, no violation', r['lines'] == cap and rc == 0)
    rc, r = count('x = 1\n' * (cap + 1))
    check(f'{cap}+1 lines counted as {cap + 1} (cap check is lines > cap)', r['lines'] == cap + 1)
rc, r = count('x = "' + 'a' * 130 + '"\n')
check('line over 120 chars flagged', rc == 1 and r['over120'] == [1])
rc, r = count('x = "' + 'a' * 114 + '"\n')
check('line of exactly 120 chars not flagged', len('x = "' + 'a' * 114 + '"') == 120 and rc == 0)
rc, r = count('a = 1; b = 2\n')
check('python semicolon chain flagged', rc == 1 and r['semicolon_chains'] == [1])
rc, r = count('s = "a;b"\n')
check('semicolon inside a python string not flagged', rc == 0)
rc, r = count('a = 1\r\nb = 2\r\n\r\n\r\n')
check('CRLF and trailing blank lines normalized to 2 lines', r['lines'] == 2)
rc, r = count('if x:\n\ty = 1\n')
check('tab expanded, 2 lines', r['lines'] == 2 and rc == 0)
rc, r = count('const a = 1; const b = 2\n', 'f.js')
check('js semicolon chain flagged', rc == 1 and r['semicolon_chains'] == [1])
rc, r = count('# comment\n\nx = 1\n')
check('comments and blank lines counted (3)', r['lines'] == 3)
print('RESULT: ' + ('PASS' if not fails else 'FAIL ' + str(fails)))
sys.exit(1 if fails else 0)
