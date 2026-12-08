#!/usr/bin/env python3
"""T-019B1.6 P1 command logger. Usage: cl.py ATTEMPT_ID -- CMD ARGS... (no shell; one command per call)."""
import hashlib
import json
import os
import subprocess
import sys
import time

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out")
LOG = os.path.join(OUT, "command_log.jsonl")


def main():
    attempt, cmd = sys.argv[1], sys.argv[3:]
    seq = sum(1 for _ in open(LOG)) + 1 if os.path.exists(LOG) else 1
    start = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    p = subprocess.run(cmd, capture_output=True)
    for name, data in (("stdout", p.stdout), ("stderr", p.stderr)):
        open(os.path.join(OUT, "cmd", "%04d.%s" % (seq, name)), "wb").write(data)
    rec = {"seq": seq, "cmd": cmd, "start": start, "exit": p.returncode, "attempt_id": attempt}
    rec["stdout_sha256"] = hashlib.sha256(p.stdout).hexdigest()
    rec["stderr_sha256"] = hashlib.sha256(p.stderr).hexdigest()
    open(LOG, "a").write(json.dumps(rec, ensure_ascii=False) + "\n")
    sys.stdout.buffer.write(p.stdout[-6000:])
    sys.stderr.buffer.write(p.stderr[-3000:])
    print("[cl] seq=%d exit=%d" % (seq, p.returncode))
    sys.exit(p.returncode)


main()
