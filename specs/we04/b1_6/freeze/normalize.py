#!/usr/bin/env python3
"""T-019B1.6 normalizer (Claude-review owned). LF, no tabs, no trailing blanks, one final newline. Usage: normalize.py IN OUT."""
import sys
text = open(sys.argv[1], encoding='utf-8', newline='').read()
lines = [ln.rstrip().expandtabs(4) for ln in text.replace('\r\n', '\n').replace('\r', '\n').split('\n')]
while lines and lines[-1] == '':
    lines.pop()
open(sys.argv[2], 'w', encoding='utf-8', newline='').write('\n'.join(lines) + '\n')
