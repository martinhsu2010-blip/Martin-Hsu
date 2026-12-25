# Antigravity (Gemini, Stage 3) prompt — T-044: a jump like GTA (risk HIGH: player physics, player animation)

What this is for: today the player floats 1.95 m up (1.78 m on the old map), hangs 1.2 s and has no jump pose. Martin approved the "faster fall" sample (2026-12-25): a human-sized jump that comes down hard, with real captured motion. Expected: one Antigravity run, one Claude review, a 10-minute phone test.

Read `AGENTS.md` first. Branch `gemini/T-044-jump` from the latest `main` (if the tool picks its own name, say which). One PR. Never merge it, never push to `main`, never touch `sw.js`, the docs, `specs/` or `.github/`. Files you may change: `index.html`, `tools/people/`, `tools/test/` (new jump check, the lock hash, the ph5 jump values in `tools/world2/people_check.py`), `tools/world2/hw2_hunks.json`, the pin in `tools/world2/town_check.mjs`, and, as an explicit exception to the no-binary rule, `models/people/hero.glb` with `models/people/CREDITS.md`. It may run beside open tasks; whoever merges second redoes the lock values.

Reference (read, do not ship): `specs/T-044-ref/jump_fall.mp4` (the lower row is approved), `poses.png`, `retarget.html` (the working retarget from the capture to our skeleton: parser, bone map, heading removal).

## Numbers (both maps; "rise" is the visible feet above their standing height)
| | Standing (speed <= 2.4 m/s at the press) | Running (faster) |
|---|---|---|
| press to take-off | 0.13 s (+-0.03) | 0.07 s (+-0.02) |
| rise | 0.55 m (+-0.05) | 0.55 m (+-0.05) |
| going up / coming down | 0.34 s / 0.215 s (+-0.03 each) | same |
| landing recovery | 0.28 s | 0.08 s, then straight back into the run |

- Up as today's gravity (9.82), down about 24 m/s2. The extra fall gravity is for the airborne player only (also off a ledge), capped near 20 m/s; nothing else in the physics world changes.
- One jump per press: holding the button does not jump again. No jump during a jump or a recovery.
- The new map draws the model 0.17 m lower while it stands (`sink`); the jump must not add that 0.17 m to the visible rise.
- Horizontal movement and steering in the air stay as today. During a standing recovery, moving cancels it after 0.1 s.

## Motion
- Capture: CMU mocap, BVH conversion `una-dinosauria/cmu-mocap` commit `09a07f54f3bbb58797325f009282d0b2048a2871`, downloaded at build time by `tools/people/build_hero.mjs` / `sources.mjs` and pinned:
  - standing `data/016/16_10.bvh` sha256 `b3227c54397c748bdfcf8e79e6e4fc39052d3a4232056566c09fd3b955fccebf`; frames 245-291 crouch, 291-348 flight, 348-450 landing.
  - running `data/049/49_04.bvh` sha256 `471a7a929f669ed68fad4e592369f4122e09f0ce7639ea7529dc4388795cfc5f`; frames 150-165 take-off, 165-222 flight, 222-236 landing.
- `models/people/hero.glb` gets the new clips, <= 2.0 MB; mesh, textures and the old clips unchanged (prove it by comparing them with `main`). The full build needs Python with `bpy==5.3.1`; a script in `tools/people/` that only appends the new clips to the committed file is just as good. Add to `models/people/CREDITS.md`: "Motion capture data from mocap.cs.cmu.edu; the database was created with funding from NSF EIA-0196217."
- Feet stay on the floor in the crouch and landing. Blend in and out of idle / walk / run over 0.08-0.15 s: no snap, no T-pose, no foot sliding through the floor.
- A fall longer than the jump holds the falling pose. A drop of more than 2.0 m (highest point to landing) gives a deep landing, 0.6 s, movement held for 0.35 s, no damage.
- Kerbs, stairs, slopes and uneven ground never play the fall or landing. Teleport, fast travel, respawn and getting into or out of a car reset the jump state.

## Code limits
- `index.html` only for the player's jump, fall and animation blend; keep the diff small. No change to NPCs, vehicles, camera, input mapping or the save. Update `tools/world2/hw2_hunks.json`, the hash in `tools/test/hw2_lock_check.mjs` and the `INDEX_HTML` pin in `tools/world2/town_check.mjs`.
- No per-frame allocations; draw calls, triangles and texture memory unchanged.

## Acceptance (`tools/test/jump_check.{mjs,py}`)
1. Every number in the table, measured for standing, walking and sprinting, both maps.
2. Keyboard, touch button: one press one jump; held button one jump.
3. 60 s of walking and sprinting over kerbs, stairs and slopes in every city: no fall or landing state.
4. Drops of 1 m, 3 m and 10 m: pose, recovery and lock as written; no passing through floors.
5. Car entry mid-air, teleport mid-air, menu open mid-air: no stuck pose or stuck movement.
6. Screenshot strips of both jumps (side view) and a short video from the game camera.
`people_check.py` ph5 may change its expected jump values only. All other checks stay green with unchanged limits (Playwright 1.55.0; wait for all CI jobs; list each result). Run `tools/test/we03_c3_browser_check.py` and `we03_c4_browser_check.py` locally too.

Envelope: you may choose clip layout and names, how the clip follows the flight, blend curves, airborne detection and the exact gravity or take-off speed that hits the table. Trimming or gently exaggerating a captured pose is fine.

Stop rules (only these): the work needs `sw.js`, `.github/` or a save change, or a table number cannot be met without changing other physics. Everything else is your choice or a reported residual, not a question.

Report once: SHA, each gate with measured values and the command that produced them (say plainly what you did not run), each CI job, strips and video, residuals, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1`.
