"""The WE-03 browser checks compare this build with an index.html of before World 2. T-042 changed the cars in both maps, so their
base gets the same car edits (the hunks marked V1 in hw2_lock_check.mjs, each found exactly once): what is compared stays the rest."""
import json
import re
from pathlib import Path

TEST = Path(__file__).resolve().parent


def with_cars(base):
    text = base.decode()
    ids = re.search(r"const ids = '([^']+)'", (TEST / 'hw2_lock_check.mjs').read_text()).group(1).split(' ')
    hunks = json.loads((TEST.parent / 'world2/hw2_hunks.json').read_text())
    assert len(ids) == len(hunks) and 'V1' in ids
    for name, (old, new) in zip(ids, hunks):
        if name == 'V1':
            assert text.count(old) == 1, 'car edit does not fit the base: ' + old[:120]
            text = text.replace(old, new)
    return text.encode()
