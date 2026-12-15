# Mercer corner · T-029

Run `node tools/proto_materials/measure.mjs` from the repository with Playwright and Chromium installed. Set `CHROMIUM=/usr/bin/chromium` to use system Chromium as in this run. The runner serves only the prototype and vendored Three on loopback. It prints Markdown and writes `<profile>-<mode>.png` into the temporary directory printed on stderr. Keep PNGs out of git.

For manual comparison serve the repository root over HTTP and open `/tools/proto_materials/`. A resets to flat geometry and B enables all groups. Toggle individual groups in either direction. Night keeps the same pose and changes the sky, ambient and key lights, sign emission and room colours. Reloading releases the preceding WebGL context and isolates material variants.

## Pose and measurement

- Fixed corner view from (12, 4, 16) towards (0, 4.45, 0), 49° vertical FOV. Both visible walls have four bays on three floors. At night 4/16 upper rooms and 8/8 shop bays are lit. Compare the left and right facades for angular reflection, window recesses and letter contrast.
- Headless Chromium 156.0.8078.79 with SwiftShader. Profile names refer to render scale only. Phone viewports are 844×390, tablet 1024×768 and desktop 960×540 CSS pixels. The canvas takes 76% of viewport height. DPR 2 is capped at 1, 1.5, 1.5 and 2 respectively. No game postprocessing, gameplay, hardware emulation or device FPS.
- Each profile uses a fresh page and each mode a new document. Base uses the same building, pavement and flat opaque panes. Glass adds the PMREM to the scene, so it also changes lighting on other standard materials. Single groups and the combined day and night rows are compared to the same day base. Counts come from renderer.info after a scene render.
- MiB estimates retained texture payload from actual dimensions. Count every unique RGBA8 canvas including all mip levels and the packed RGBA16F sky target once. Excludes driver padding, buffers, transient PMREM input and scratch targets. No GPU memory counter was available.
- Compile is elapsed renderer.compileAsync time after scene and PMREM setup. It includes driver polling and can benefit from shader caches. Frame is the mean of ten renders after three warmups, each synchronized by a one-pixel readback. It includes synchronization overhead. Shared CPU contention and cache state affect these single runs. Use calls and texture deltas for the lite gate, not timing rankings.

## Recommendations for the kit

1. Keep the five shared 128² tiles, vertex AO, grime and silhouette bands on lite (+5 calls, +0.417 MiB). Bake colour into existing vertices where possible. Avoid subdividing narrow mullions for AO.
2. Share the two 512×64 shop maps (+2 calls, +0.333 MiB). Atlas additional lettering before scaling to more shops. Check the small awning text at driving distance.
3. Use the existing game sky for the standard material's Fresnel reflection. This prototype charges for its own PMREM plus a 128² room card (+2 calls, +0.740 MiB). Keep transparent panes and deep frames near the player. Test opaque distant windows because blended coverage and shading are expensive in this software renderer.
4. All three together fit the +30 call and +6 MiB limits for this corner (+9 calls, +1.490 MiB). Batch by material across multiple facades. Recheck a full block for transparent sorting, overdraw, visible repetition and real phone frame time before adoption.

## Headless results

| Profile | Buffer | Mode | Calls | Tris | MiB | Compile ms | Frame ms | Δ calls | Δ MiB | Fits |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| PHONE_LOW | 844×296 | base | 1 | 348 | 0.000 | 197.4 | 19.6 | 0 | 0.000 | yes |
| PHONE_LOW | 844×296 | glass | 3 | 2076 | 0.740 | 53.4 | 121.8 | 2 | 0.740 | yes |
| PHONE_LOW | 844×296 | shop | 3 | 396 | 0.333 | 46.6 | 19.2 | 2 | 0.333 | yes |
| PHONE_LOW | 844×296 | surface | 6 | 648 | 0.417 | 22.0 | 29.8 | 5 | 0.417 | yes |
| PHONE_LOW | 844×296 | all | 10 | 2424 | 1.490 | 21.7 | 274.2 | 9 | 1.490 | yes |
| PHONE_LOW | 844×296 | all-night | 10 | 2424 | 1.490 | 42.5 | 272.5 | 9 | 1.490 | yes |
| PHONE_MED | 1266×444 | base | 1 | 348 | 0.000 | 65.6 | 49.0 | 0 | 0.000 | yes |
| PHONE_MED | 1266×444 | glass | 3 | 2076 | 0.740 | 60.8 | 335.2 | 2 | 0.740 | yes |
| PHONE_MED | 1266×444 | shop | 3 | 396 | 0.333 | 22.1 | 54.0 | 2 | 0.333 | yes |
| PHONE_MED | 1266×444 | surface | 6 | 648 | 0.417 | 21.7 | 53.3 | 5 | 0.417 | yes |
| PHONE_MED | 1266×444 | all | 10 | 2424 | 1.490 | 52.0 | 358.6 | 9 | 1.490 | yes |
| PHONE_MED | 1266×444 | all-night | 10 | 2424 | 1.490 | 29.2 | 396.8 | 9 | 1.490 | yes |
| TABLET_MED | 1536×876 | base | 1 | 348 | 0.000 | 210.3 | 129.6 | 0 | 0.000 | yes |
| TABLET_MED | 1536×876 | glass | 3 | 2076 | 0.740 | 129.3 | 919.5 | 2 | 0.740 | yes |
| TABLET_MED | 1536×876 | shop | 3 | 396 | 0.333 | 22.2 | 170.7 | 2 | 0.333 | yes |
| TABLET_MED | 1536×876 | surface | 6 | 648 | 0.417 | 27.7 | 280.3 | 5 | 0.417 | yes |
| TABLET_MED | 1536×876 | all | 10 | 2424 | 1.490 | 72.9 | 1691.6 | 9 | 1.490 | yes |
| TABLET_MED | 1536×876 | all-night | 10 | 2424 | 1.490 | 61.5 | 935.3 | 9 | 1.490 | yes |
| DESKTOP_HIGH | 1920×820 | base | 1 | 348 | 0.000 | 24.2 | 96.8 | 0 | 0.000 | yes |
| DESKTOP_HIGH | 1920×820 | glass | 3 | 2076 | 0.740 | 41.2 | 598.7 | 2 | 0.740 | yes |
| DESKTOP_HIGH | 1920×820 | shop | 3 | 396 | 0.333 | 20.8 | 93.7 | 2 | 0.333 | yes |
| DESKTOP_HIGH | 1920×820 | surface | 6 | 648 | 0.417 | 20.9 | 149.1 | 5 | 0.417 | yes |
| DESKTOP_HIGH | 1920×820 | all | 10 | 2424 | 1.490 | 48.0 | 974.0 | 9 | 1.490 | yes |
| DESKTOP_HIGH | 1920×820 | all-night | 10 | 2424 | 1.490 | 29.6 | 1011.6 | 9 | 1.490 | yes |
