"""C1c pack: manifest STAGE UTC | html ARCHIVE HTML (the tar itself is made by a separate logged tar command)."""
import base64
import hashlib
import json
import os
import sys
PAGE = ('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        '<title>{n}</title></head><body><h3>{n}</h3><p>{b} bytes<br>sha256 {h}</p><a id="d">Download</a>'
        '<script>const s="{data}";const a=Uint8Array.from(atob(s),c=>c.charCodeAt(0));'
        'const e=document.getElementById("d");e.download="{n}";'
        'e.href=URL.createObjectURL(new Blob([a]));</script></body></html>')
mode, a1, a2 = sys.argv[1:4]
if mode == "manifest":
    ms = sorted(os.path.relpath(os.path.join(r, n), a1) for r, _, ns in os.walk(a1) for n in ns)
    blobs = {m: open(os.path.join(a1, m), "rb").read() for m in ms if m != "manifest.json"}
    rows = [{"path": m, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()} for m, b in blobs.items()]
    body = {"schema_id": "C1C_MANIFEST_V1", "schema_version": "1.0", "generated_utc": a2, "members": rows}
    open(os.path.join(a1, "manifest.json"), "w").write(json.dumps(body, indent=1) + "\n")
    print("manifest rows", len(rows))
else:
    data = open(a1, "rb").read()
    h = hashlib.sha256(data).hexdigest()
    open(a2, "w").write(PAGE.format(n=os.path.basename(a1), b=len(data), h=h, data=base64.b64encode(data).decode()))
    back = base64.b64decode(open(a2).read().split('const s="')[1].split('"')[0])
    print(os.path.basename(a1), len(data), h, "html_decode_identical", back == data)
