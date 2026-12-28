# Claude-impl prompt — T-055: pedestrians with bodies, hit reactions and voices (ready for fighting later)

Martin 2026-12-28: "like GTA": pedestrians are solid, collisions have an effect, one hears people when passing a crowd; leave room for NPC-to-NPC and player fights and gunfights later. Step 2, after T-054 is merged. Implementer: **Claude-impl** (a new Claude Code conversation; follow the AGENTS.md Claude implementer section), one PR on `claude-impl/T-055-bodies`. Never merge, review or release; never touch `sw.js`, docs or `specs/`; no binary assets. `index.html` is H-W2 locked: at most 15 added lines inside `T032-WORLD2-INSTALL` (to hand over the audio context, sound setting and vehicles); `node tools/test/hw2_lock_check.mjs` must pass.

Behind `?bodies=1`, default off; without it the game is as main.

## Bodies and hits
- No cannon-es body per person. Within 40 m of the player, test circles against the player and against every moving vehicle (player's and any other), swept over the step so a fast car cannot tunnel.
- On foot: walking into someone moves both a little; they stagger and turn to look. Running into them can knock them down.
- Car: under 8 km/h they are pushed and step aside; 8-25 km/h they are knocked down and get up after a few seconds, then walk off angrily or run; faster, they are thrown along the direction of travel, fall, and lie for longer before fading out unseen. The car loses a little speed (at most 8 % per person), never stops dead and is never lifted or spun.
- Nobody ends inside a wall, under the ground or in the water; a fall respects solids.
- People within 12 m react: look, scream, run away from a fast car or a hit.
- Fall, get-up, stagger and run-away are made in code on the existing skeleton (`people/body.js`); no new clips. Far (simple) figures switch to the full rig when hit, or only fall as a whole.
- A thud, a car body knock and a small dust puff. **No blood, no gore, no dismemberment.** Sitting people get up first.
- At most 8 falling or lying people at once (4 on PHONE_LOW).

## Ready for fighting (build the interface, no fighting yet)
New `people/actor.js`: every person has `health`, `state` (walk, idle, sit, stagger, down, flee, angry, and reserved `fight`, `dead`), `attitude` (calm, timid, hostile) and one entry `hit({source, kind: 'push'|'vehicle'|'melee'|'shot', point, impulse, damage})`; events (`hit`, `down`, `flee`) on a small bus that others can subscribe to; `nearby(x, z, r)` and `raycast(origin, dir, max)` over people. The collision code above uses only this. Document it in the file head.

## Voices and crowd sound
- `js/world2/people/voice.js` on the game's Web Audio context, obeying its sound setting and the first-touch rule. Positional (distance and left/right).
- A quiet crowd bed whose level follows how many people are near; passing someone, now and then a short line or laugh; on a bump a protest, on a car hit a scream or shout. Voices by sex of the model. At most 4 voices at once, none repeated within 20 s, silent in the menu and when the page is hidden.
- Recordings come later from the maintainer. Read `audio/people/manifest.json` (`{"bed": [...], "chatter": {"m": [], "f": []}, "bump": {...}, "scream": {...}, "thud": []}`); with no manifest or a missing file: silent, no error, no console spam. Do not use speech synthesis. Test with tones generated inside the test. List the clips wanted (kind, count, length) and the PRECACHE size limit in the PR.

## Performance
PHONE_MED: collision and actor logic under 1 ms a frame on average in headless Chrome, no per-frame allocations, at most 2 more draw calls.

## Done when
`tools/world2/bodies_check.{mjs,py}`: flag off identical; each speed band gives its reaction, also at 150 km/h (no tunnelling); speed loss within the limit; nobody inside solids or under ground after 200 random hits; get-up and fade work; the `actor.js` interface; voice limits and the no-manifest case; performance. Existing checks and all GitHub CI jobs green (Playwright 1.55.0); list each job's result. Report SHA, screenshots of a knock-down sequence, numbers, and `https://martinhsu2010-blip.github.io/Martin-Hsu/?bodies=1&fps=1`. Do not stop to ask questions: decide, and write the decision in the PR.
