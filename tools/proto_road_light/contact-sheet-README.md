# T-030 road, lamps and horizon study

From the repository root, use Node with Playwright and a local Chromium installation.

```sh
CHROMIUM=/usr/bin/chromium node tools/proto_road_light/measure.js
```

Omit CHROMIUM to use Playwright's installed Chromium. The runner serves local files through Playwright routing. It prints a temporary directory with one PNG per row named `tier-mode-pose-time-tone.png`. No images belong in Git. For manual A/B, serve the repository over HTTP and open `/tools/proto_road_light/`. Each selection reloads the page and keeps the other controls in the URL.

## Poses

Coordinates are metres in this synthetic intersection. The camera uses 62° vertical FOV.

| Pose | Eye XYZ | Target XYZ | Check |
|---|---|---|---|
| drive | 2, 2, 19 | 0, 1, -8 | Approach, puddles, both lamp colours |
| detail | 4, 1.55, 10 | 2, 0, 5 | Paint, cover, wear and kerb height |
| coast | 57, 12, 32 | 110, 0, 43 | Irregular shore and open sea |
| ridge | -42, 22, 55 | -113, 5, 100 | Grass, rock and layered skyline |

## Headless method

- Chromium 156.0.8078.79, local vendored Three.js, SwiftShader enabled. Standalone profiles use game pixel ratios 1, 1.5, 1.5 and 2 with chosen CSS sizes 640×360, 640×360, 800×480 and 960×540. Table sizes are drawing buffers. These profiles omit game simulation, shadows and post-processing.
- Calls and submitted triangles come from the last Three.js render. Texture MiB is calculated from unique scene texture dimensions including mip levels, RGBA8 maps and RGBA16F PMREM. It excludes transient PMREM work buffers, framebuffers, driver padding, geometry and CPU canvases. Actual GPU memory was unavailable.
- Compile is wall time awaiting `renderer.compileAsync` on a new page after scene creation. It excludes procedural generation and PMREM baking and can reflect shader caches and polling. Frame is the median of seven renders after one warmup, each synchronized by reading one pixel. Software rendering and readback make these timings unsuitable for predicting phone FPS.
- Compare like poses within a tier. Road includes dry materials and decals. Wet adds puddles and the neon environment. Lamps and edge each start from base. Full combines all three with no point lights. Dynamic adds up to two within 18 m of the camera as a player proxy. The runner checks every phone drive variant against the +30 call and +6 MiB limits.

## Measurements

| Preset | Variant | Pose | Time | Tone | Buffer | Calls | Triangles | Texture MiB | Compile ms | Frame ms |
|---|---|---|---|---|---|---:|---:|---:|---:|---:|
| PHONE_LOW | base | drive | night | warm | 640×360 | 15 | 422 | 0.000 | 103.4 | 14.8 |
| PHONE_LOW | road | drive | night | warm | 640×360 | 18 | 734 | 3.083 | 87.1 | 39.5 |
| PHONE_LOW | wet | drive | night | warm | 640×360 | 18 | 734 | 3.740 | 286.5 | 110.9 |
| PHONE_LOW | lamps | drive | night | warm | 640×360 | 18 | 1382 | 0.083 | 31.6 | 11.5 |
| PHONE_LOW | edge | drive | night | warm | 640×360 | 18 | 21018 | 0.000 | 78.4 | 24.8 |
| PHONE_LOW | full | drive | night | warm | 640×360 | 24 | 22290 | 3.823 | 321.9 | 157.4 |
| PHONE_LOW | dynamic | drive | night | warm | 640×360 | 24 | 22290 | 3.823 | 343.1 | 194.0 |
| PHONE_MED | base | drive | night | warm | 960×540 | 15 | 422 | 0.000 | 28.3 | 29.9 |
| PHONE_MED | road | drive | night | warm | 960×540 | 18 | 734 | 3.083 | 60.6 | 62.9 |
| PHONE_MED | wet | drive | night | warm | 960×540 | 18 | 734 | 3.740 | 110.6 | 247.5 |
| PHONE_MED | lamps | drive | night | warm | 960×540 | 18 | 1382 | 0.083 | 19.2 | 26.9 |
| PHONE_MED | edge | drive | night | warm | 960×540 | 18 | 21018 | 0.000 | 31.2 | 71.0 |
| PHONE_MED | full | drive | night | warm | 960×540 | 24 | 22290 | 3.823 | 116.2 | 293.7 |
| PHONE_MED | dynamic | drive | night | warm | 960×540 | 24 | 22290 | 3.823 | 93.5 | 326.8 |
| TABLET_MED | base | drive | night | warm | 1200×720 | 15 | 422 | 0.000 | 28.5 | 50.8 |
| TABLET_MED | road | drive | night | warm | 1200×720 | 18 | 734 | 3.083 | 54.0 | 120.4 |
| TABLET_MED | wet | drive | night | warm | 1200×720 | 18 | 734 | 3.740 | 101.7 | 427.7 |
| TABLET_MED | lamps | drive | night | warm | 1200×720 | 18 | 1382 | 0.083 | 32.5 | 37.9 |
| TABLET_MED | edge | drive | night | warm | 1200×720 | 18 | 21018 | 0.000 | 33.9 | 102.5 |
| TABLET_MED | full | drive | night | warm | 1200×720 | 24 | 22290 | 3.823 | 119.8 | 508.2 |
| TABLET_MED | dynamic | drive | night | warm | 1200×720 | 24 | 22290 | 3.823 | 94.7 | 548.4 |
| DESKTOP_HIGH | base | drive | night | warm | 1920×1080 | 15 | 422 | 0.000 | 31.5 | 124.0 |
| DESKTOP_HIGH | road | drive | night | warm | 1920×1080 | 18 | 734 | 3.083 | 55.6 | 271.1 |
| DESKTOP_HIGH | wet | drive | night | warm | 1920×1080 | 18 | 734 | 3.740 | 137.2 | 939.6 |
| DESKTOP_HIGH | lamps | drive | night | warm | 1920×1080 | 18 | 1382 | 0.083 | 51.6 | 140.3 |
| DESKTOP_HIGH | edge | drive | night | warm | 1920×1080 | 18 | 21018 | 0.000 | 44.6 | 229.1 |
| DESKTOP_HIGH | full | drive | night | warm | 1920×1080 | 24 | 22290 | 3.823 | 116.9 | 1171.7 |
| DESKTOP_HIGH | dynamic | drive | night | warm | 1920×1080 | 24 | 22290 | 3.823 | 115.0 | 1306.5 |
| PHONE_MED | base | detail | day | warm | 960×540 | 14 | 420 | 0.000 | 50.1 | 39.3 |
| PHONE_MED | full | detail | day | warm | 960×540 | 22 | 22192 | 3.083 | 75.5 | 149.6 |
| PHONE_MED | base | coast | day | warm | 960×540 | 5 | 402 | 0.000 | 29.4 | 10.9 |
| PHONE_MED | full | coast | day | warm | 960×540 | 11 | 22054 | 3.083 | 37.1 | 25.1 |
| PHONE_MED | base | ridge | day | warm | 960×540 | 2 | 396 | 0.000 | 29.9 | 8.8 |
| PHONE_MED | full | ridge | day | warm | 960×540 | 8 | 22048 | 3.083 | 37.7 | 29.3 |
| PHONE_MED | full | drive | night | cool | 960×540 | 24 | 22290 | 3.823 | 94.5 | 312.8 |

## Recommendations for the road and camera spec

1. Start lite with the dry road (+3 calls, +3.083 MiB) and instanced lamps (+3 calls, +0.083 MiB at night). Keep four corner posts, then 35 m spacing along both avenue sides and 22 m on cross streets. Use a district colour per batch. Avoid point lights by default. They change shader work even when call counts stay flat.
2. Keep the 0.18 m pavement step and 0.01 m paint offset visual only. Project each decal onto actual road geometry before integration, following T-024 §8. Check the low camera for kerb clipping, flicker and floating pools on grades. The fixture only covers level ground.
3. Test wet nights on tablet and desktop first. The synthetic neon PMREM adds 0.656 MiB over dry and needs no SSR. Reuse the game environment where possible. The repeated 12 m puddle pattern and fixed highlights are visible along long sightlines. Vary tile origins across blocks and compare moving-camera captures before adoption.
4. Budget terrain separately. Edge adds just three net calls but submits 20,596 more triangles in drive. Try a coarser far grid with the same two haze rings. Validate elevated and steeply pitched cameras around the whole world before choosing the ring radius. These two views only test a small synthetic coastline and ridge.
5. The combined night scene adds 9 calls and 3.823 MiB on both phone profiles. All tested combinations fit those two limits. Measure sustained device frame time, memory pressure and thermal behaviour with Martin before selecting defaults.
