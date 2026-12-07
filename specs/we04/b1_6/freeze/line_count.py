#!/usr/bin/env python3
"""T-019B1.6 line counter (Claude-review owned). Counts physical lines incl. comments/blanks after normalization.
Reports lines > 120 chars and semicolon chains (Python via tokenize, other files by regex). JSON to stdout, exit 1 on violation."""
import sys, json, io, re, tokenize
def chains_py(text):
    bad = set()
    for t in tokenize.generate_tokens(io.StringIO(text).readline):
        if t.type == tokenize.OP and t.string == ';':
            bad.add(t.start[0])
    return sorted(bad)
def chains_other(lines):
    return [i + 1 for i, ln in enumerate(lines) if re.search(r';\s*[^\s/;]', re.sub(r"'[^']*'|\"[^\"]*\"", '', ln.split('//')[0]))]
res, bad = [], False
for path in sys.argv[1:]:
    text = open(path, encoding='utf-8', newline='').read()
    lines = text.split('\n')
    if lines and lines[-1] == '':
        lines.pop()
    long_ = [i + 1 for i, ln in enumerate(lines) if len(ln) > 120]
    chain = chains_py(text) if path.endswith('.py') else chains_other(lines)
    bad |= bool(long_ or chain)
    res.append({'file': path, 'lines': len(lines), 'over120': long_, 'semicolon_chains': chain})
print(json.dumps({'files': res, 'total': sum(r['lines'] for r in res)}, indent=1))
sys.exit(1 if bad else 0)
