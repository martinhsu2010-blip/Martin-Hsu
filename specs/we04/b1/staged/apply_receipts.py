import json
import os
from pathlib import Path

path = Path(__file__).resolve().parent.parent / "we04b1_d_delivery_receipts.json"
for entry in json.loads(path.read_text()):
    for key, value in entry["xattrs"].items():
        os.setxattr(entry["path"], key, value.encode())
        assert os.getxattr(entry["path"], key) == value.encode()
