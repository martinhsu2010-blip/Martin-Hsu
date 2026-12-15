# T-028 visual benchmark

Run from the repo root with Python 3.10+, Playwright, Pillow 9.1+ and Chromium.
The script uses `chromium` on PATH or Playwright's installed Chromium.
For a fresh environment run `python3 -m pip install playwright Pillow` and
`python3 -m playwright install chromium`.

```sh
python3 tools/visual_bench/capture.py --out /tmp/vh-bench
python3 tools/visual_bench/compare.py /tmp/vh-bench/report.json /tmp/vh-bench/report.json --flags city kit
```

The default run captures 432 PNGs across DESKTOP_HIGH, TABLET_MED, PHONE_LOW and
PHONE_MED, with base, city (`?city=1`) and kit (`?city=1&kit=1`) in separate
browser contexts. Each row of `contact-sheet.png` shows one preset, variant
and pose at 07:00, 14:00, 18:30 and 23:00. Keep generated files outside Git.
Software rendering can take a long time. To repeat just the daytime city comparison
as two independent runs, use

```sh
python3 tools/visual_bench/capture.py --out /tmp/city --presets PHONE_LOW --flags city --times 14:00
python3 tools/visual_bench/capture.py --out /tmp/kit --presets PHONE_LOW --flags kit --times 14:00
python3 tools/visual_bench/compare.py /tmp/city/report.json /tmp/kit/report.json --flags city kit
```

Use `--poses close-storefront close-tower-base` for the exposure check.
For comparisons across revisions, omit `--flags` on compare.py to pair identical
variants. The table gives left → right (change), with clipping changes in percentage
points. Compare the same selection and order on the same browser and GPU backend.
Geometry and texture counts include resources retained from earlier poses.

## Fixed camera manifest

Seed 5019, vertical FOV 62°, 480 × 270 drawing buffer, DPR 1.
Coordinates use game world units in x, y, z order.

| Pose | Camera | Target |
|---|---|---|
| far-skyline | 540, 48, 120 | -60, 50, -90 |
| mid-street | 0, 3, -105 | 8, 12, -235 |
| close-storefront | 120, 1.7, 70 | 165, 7, 60 |
| close-tower-base | 31.5, 2, -169 | 38, 5, -167 |
| intersection | 4, 2, -138 | -3, 0, -112 |
| beach | 351, 7, 445 | 383, 1, 335 |
| hill-road | -612, 63.3, 532.1 | -582, 67.5, 533.5 |
| suburb-street | -1023.5, 8.5, -235.6 | -1052, 6.3, -244.4 |
| aerial | 260, 180, -40 | -120, 0, -120 |

Playwright exposes the composer and lighting handles only in the intercepted
HTML response and sets `STATE.pauseRender` before animation. Desktop spoofs an
RTX 3080 renderer string for profile selection. The script verifies the selected
profile, waits for model swaps, applies `skyAtHour` through `applySkyParams`
with environment regeneration, settles city detail and warms up each view.
The measured draw includes reflections and enabled post-processing passes.
`renderer.info` supplies calls, triangles and resident geometry and texture counts.
`kitActive` records the active near set size.

Exposure uses the full canvas before HUD overlays or thumbnail resizing.
`meanLuminance` is display luma (0.2126 R + 0.7152 G + 0.0722 B on 8-bit sRGB).
`whitePct` and `blackPct` count pixels with all three channels exactly 255 or
exactly 0, respectively. These endpoints miss partial channel saturation.
Headless results cannot establish device FPS or physical screen brightness.

## Headless sample on d57c6f8

Chromium 156.0.8078.79 with SwiftShader, Playwright 1.62.0 and Pillow 13.0.0.
Each pair shows city → kit at 14:00. PHONE_LOW used all nine poses in manifest
order. DESKTOP_HIGH used only the storefront. Every sampled frame in this table
had 0% pure white and 0% pure black pixels.

| Preset | Pose | Calls | Triangles | Geometries | Textures | Mean luma | Active kit |
|---|---|---:|---:|---:|---:|---:|---:|
| PHONE_LOW | far-skyline | 846 → 846 | 1320303 → 1320303 | 326 → 326 | 101 → 101 | 213.36 → 213.36 | 0 |
| PHONE_LOW | mid-street | 308 → 312 | 867206 → 879738 | 343 → 346 | 101 → 101 | 157.98 → 159.22 | 8 |
| PHONE_LOW | close-storefront | 202 → 207 | 508710 → 526580 | 344 → 346 | 101 → 101 | 201.73 → 198.78 | 7 |
| PHONE_LOW | close-tower-base | 238 → 239 | 692314 → 712456 | 352 → 354 | 101 → 101 | 159.14 → 192.76 | 8 |
| PHONE_LOW | intersection | 568 → 574 | 1100793 → 1114607 | 370 → 372 | 106 → 106 | 178.70 → 178.70 | 8 |
| PHONE_LOW | beach | 319 → 319 | 683504 → 683504 | 370 → 372 | 106 → 106 | 230.44 → 230.44 | 0 |
| PHONE_LOW | hill-road | 577 → 577 | 1023699 → 1023699 | 370 → 372 | 106 → 106 | 129.21 → 129.21 | 0 |
| PHONE_LOW | suburb-street | 82 → 82 | 354346 → 354346 | 370 → 372 | 106 → 106 | 169.38 → 169.38 | 0 |
| PHONE_LOW | aerial | 718 → 718 | 1346285 → 1346285 | 370 → 373 | 106 → 106 | 191.43 → 191.43 | 0 |
| DESKTOP_HIGH | close-storefront | 836 → 840 | 5144993 → 5207617 | 237 → 238 | 85 → 85 | 192.86 → 200.47 | 16 |
