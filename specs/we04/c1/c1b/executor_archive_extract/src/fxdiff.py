#!/usr/bin/env python3
"""Print leaf differences between each fixture mutation bundle and the valid bundle. Usage: FIXTURES."""
import json
import sys


def leaves(o, p=""):
    if isinstance(o, dict):
        return {k: v for key, val in o.items() for k, v in leaves(val, p + "/" + key).items()}
    if isinstance(o, list):
        return {k: v for i, val in enumerate(o) for k, v in leaves(val, p + "[%d]" % i).items()}
    return {p: o}


fx = json.load(open(sys.argv[1]))
base = leaves(fx["valid"])
for name, m in fx["mutations"].items():
    cur = leaves(m["bundle"])
    d = sorted(k for k in set(base) | set(cur) if base.get(k, "<absent>") != cur.get(k, "<absent>"))
    print(name, m["primary"], len(d))
    for k in d[:14]:
        print("   ", k, json.dumps(base.get(k, "<absent>"))[:70], "->", json.dumps(cur.get(k, "<absent>"))[:70])
