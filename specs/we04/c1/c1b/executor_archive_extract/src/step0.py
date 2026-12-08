#!/usr/bin/env python3
"""C1a step 0 (read-only): Rev 3 page -> embedded tar.xz, members, path safety, audit_manifest. Usage: PAGE."""
import base64
import hashlib
import io
import json
import sys
import tarfile

page = open(sys.argv[1], "rb").read()
sha = lambda b: hashlib.sha256(b).hexdigest()
print("page", len(page), sha(page))
txt = page.decode("utf-8")
b64 = txt.split('<script id="b64-payload" type="text/plain">', 1)[1].split("</script>", 1)[0]
arc = base64.b64decode("".join(b64.split()), validate=True)
if len(sys.argv) > 2:  # optional: write the decoded archive bytes for extraction
    open(sys.argv[2], "wb").write(arc)
print("archive", len(arc), sha(arc))
tf = tarfile.open(fileobj=io.BytesIO(arc), mode="r:xz")
mem = tf.getmembers()
bad = [m.name for m in mem if m.name.startswith("/") or ".." in m.name.split("/") or m.issym() or m.islnk()]
bad += [m.name for m in mem if not (m.isfile() or m.isdir())]
files = {m.name: tf.extractfile(m).read() for m in mem if m.isfile()}
print("members", len(mem), "regular", len(files), "unsafe", bad)
mp = [n for n in files if n.endswith("audit_manifest.json")]
man = json.loads(files[mp[0]])
pre = mp[0][: -len("audit_manifest.json")]
ev = man["evidence_files_excluding_self"]
print("manifest_keys", sorted(man), "evidence_type", type(ev).__name__, json.dumps(ev)[:300])
rows = [dict(v, path=k) for k, v in ev.items()] if isinstance(ev, dict) else ev
ok = 0
for r in rows:
    p = r.get("path")
    b = files.get(pre + p)
    good = b is not None and len(b) == r.get("size", r.get("bytes")) and sha(b) == r["sha256"]
    ok += good
    print(" ", "OK " if good else "BAD", p)
print("manifest", mp[0], "%d/%d" % (ok, len(rows)), "keys", sorted(man))
print("not_in_manifest", sorted(n for n in files if n[len(pre):] not in {r["path"] for r in rows}))
