#!/usr/bin/env python3
"""Strip every physical line ending with //@@OBS-<id>. Usage: strip_obs.py IN OUT."""
import sys
lines = open(sys.argv[1], encoding='utf-8', newline='').read().splitlines(keepends=True)
keep = [l for l in lines if '//@@OBS-' not in l]
open(sys.argv[2], 'w', encoding='utf-8', newline='').write(''.join(keep))
print('removed', len(lines) - len(keep))
