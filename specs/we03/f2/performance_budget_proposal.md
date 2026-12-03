# T-018F2 performance budget proposal (PROPOSAL ONLY, not approved)

No budget is promoted by this document. Classes follow D-068; all values are headless supporting evidence.

- HARD_GATE (proposed, already satisfied headless): violations 0 for A-VIS/A-RES/A-COL/A-SCH/A-LOD/A-DST/A-R02 over 56+15 dynamic runs; S05 tReady margin >= +5.8 s at 113.0 m/s; teardown wait >= 150 s with actual recorded (max 66.2 s).
- SOFT_TARGET (proposed): resident fixture meshes in the S1 sweep <= 32 (observed max 32, control 60); owned collision bodies at pop 60 <= 41 (observed, ambient dependent).
- PENDING_EVIDENCE: B4 run FPS >= 0.97 x fpsCap (29.1 at cap 30), draw-call reduction (none measured), combined streaming benefit, GPU memory, thermal. These need F2-C device runs (18) under the approved A2 method.
Martin decides whether any item is promoted and how a missed benefit reference is handled (M4).
