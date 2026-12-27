#!/usr/bin/env python3
"""T-051 stage 1 browser gates of Palm Harbour (?east=1). Numbers without a browser: east_check.mjs.

  off     without the flag no file of js/world2/east/ is loaded and the scene is the merge base's: state, floors, bodies, map, travel menu
  budget  draws and triangles of the scene at every view of east_views.json, day and night, without the player's car
  old     the same at places of the neighbouring cities, without and with the district, side by side
  drive   by car on every new street, both ways, and through every join to Golden Shore and the bay city
  walls   on foot and by car into the walls of the new buildings; the feet stay on the ground
  floors  the floor under feet and wheels is the ground one sees; pools can be left again
  heap    memory with the flag against without it, and after leaving; longest slice of work while arriving
  black   no black or non-finite picture at any view, day and night
  shots   pictures of every view, day and night, to --out
`python3 tools/world2/east_check.py --only drive,walls PHONE_MED` from the root of the repository; CHROMIUM names the browser."""
import json
import sys
from pathlib import Path

import grow_check as gc

HERE = Path(__file__).parent
gc.VIEWS = json.loads((HERE / 'east_views.json').read_text())
gc.FLAG, gc.WITHOUT = '?east=1', '?'
gc.session.__defaults__ = (gc.FLAG, *gc.session.__defaults__[1:])
gc.LIMIT = dict(PHONE_LOW=(110, 320000), PHONE_MED=(110, 700000), TABLET_MED=(110, 800000))
gc.SETUP = gc.SETUP.replace("'tokyo', 'west']", "'tokyo', 'west', 'east']")

if __name__ == '__main__':
    gc.main()
