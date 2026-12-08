"""C1b packer. Usage: manifest STAGE UTC | tar STAGE ARCHIVE HTML (archive + phone page, then decode the page)."""
import base64
import hashlib
import io
import json
import os
import re
import sys
import tarfile

PAGE = ('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        '<title>{n}</title></head><body><h3>{n}</h3><p>{b} bytes<br>sha256 {h}</p><a id="d">Download</a>'
        '<script>const s="{data}";const a=Uint8Array.from(atob(s),c=>c.charCodeAt(0));'
        'const e=document.getElementById("d");e.download="{n}";'
        'e.href=URL.createObjectURL(new Blob([a],{{type:"application/x-xz"}}));</script></body></html>')


def members(d):
    return sorted(os.path.relpath(os.path.join(r, n), d) for r, _, ns in os.walk(d) for n in ns)


def manifest(d, utc):
    rows = []
    for m in members(d):
        if m != "manifest.json":
            b = open(os.path.join(d, m), "rb").read()
            rows.append({"path": m, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()})
    body = {"schema_id": "C1B_MANIFEST_V1", "schema_version": "1.0", "generated_utc": utc, "members": rows}
    open(os.path.join(d, "manifest.json"), "w").write(json.dumps(body, indent=1) + "\n")
    print("manifest rows", len(rows))


def pack(d, arc, html):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:xz", format=tarfile.PAX_FORMAT) as t:
        for m in members(d):
            b = open(os.path.join(d, m), "rb").read()
            ti = tarfile.TarInfo(m)
            ti.size, ti.mtime, ti.mode = len(b), 0, 0o644
            t.addfile(ti, io.BytesIO(b))
    data = buf.getvalue()
    open(arc, "wb").write(data)
    h, n = hashlib.sha256(data).hexdigest(), os.path.basename(arc)
    open(html, "w").write(PAGE.format(n=n, b=len(data), h=h, data=base64.b64encode(data).decode()))
    back = base64.b64decode(re.search(r'const s="([^"]+)"', open(html).read()).group(1))
    size = sum(os.path.getsize(os.path.join(d, m)) for m in members(d))
    print(n, len(data), h, "html_decode_identical", back == data, "members", len(members(d)), "unpacked", size)


if __name__ == "__main__":
    manifest(*sys.argv[2:4]) if sys.argv[1] == "manifest" else pack(*sys.argv[2:5])
