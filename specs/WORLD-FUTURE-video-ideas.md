# WORLD-FUTURE · Ideas from the "AI rebuilt a beach city" video (v0.1, 2026-12-19)

Status: **parked**. Source: Martin's notes (claude.ai doc 影片筆記) and the public prompts repo; the video itself was not watched. Nothing here is approved for implementation. Current work stays L2a-2 (roads).

## Parked, to do later
| ID | Idea | Where it fits | Notes |
|---|---|---|---|
| F-SEA | Sea waves: 6-8 Gerstner waves in `SEA_VERT` (3-4 on PHONE_LOW), wavelengths ~24 m down to ~3 m, directions within 45 deg of one swell, fade by depth so lagoon/river mouths stay calm, foam on crests, simple shore break from depth. Visual only: `waterAt` stays level 0 (swim, depth, tests unchanged); a shared wave-height function only when boats/buoyancy need it. | after L2a, own task S2f | Sea mesh already camera-following rings; no tiling needed. Gate: no extra draw call, frame time measured on PHONE_LOW/TABLET/DESKTOP before and after. Preview (D-332): swell direction and height range. |
| F-SAND | Sand/beach shader driven by height above sea level: wet < 10 cm, dry by 30 cm, seaweed band ~50 cm; relief detail fade 15-40 m. Footprints via a pressure render target, faded by waves. | with F-SEA | Needs F-SEA shore line first. |
| F-DEMO | One fully finished demo town first, then replicate the recipe to the other 14 towns. | L3 roadmap | |
| F-KIT | Building kit: wall pieces on a 3 m grid plus recipes; interior-mapping windows. | L3 spec drafts | Phone budgets decide window cost. |
| F-PLACE | Placement rules (at/row/scatter/near, ground ray, footprint circles). | L3 | |
| F-CROWD | Skeleton-less crowd via animation textures. | L5 | Phone budget. |
| F-LOOK | Tests that look at the picture (orientation/screenshot checks); reference sRGB look targets. | every visual task | |

## Applied now (no scope change)
Lessons that cost nothing and already shape L2a-2: measure first, then write numbers into the prompt; every visual gate includes screenshots with the same camera pose as the base build; frame time and heap are measured before/after; look targets in Part B (decks, bridges) are checked against screenshots, not only numbers.
