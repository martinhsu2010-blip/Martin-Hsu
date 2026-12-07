#!/usr/bin/env python3
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c1a_oracle import check
fx = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures/c1a_fixtures.json')))
bad = 0
v = check(fx['valid']); print('VALID', 'PASS' if not v else 'FAIL ' + str(v)); bad += bool(v)
for k, m in sorted(fx['mutations'].items()):
    got = check(m['bundle'])
    ok = (not got) if m['primary'] is None else (m['primary'] in got)
    print(k, 'PASS' if ok else 'FAIL', 'expected', m['primary'], 'got', got); bad += (not ok)
print('RESULT', 'ALL PASS' if not bad else str(bad) + ' FAIL'); sys.exit(bool(bad))
