

2026-11-29: T-018B DONE (D-077, Martin accepted 23:13). Post-release S26 Ultra re-measure in `specs/we03/b_device_remeasure/`: Avg 63.2, P99 16.8/25.1 ms, CPU95 physics 8.7-10.1 ms (A2: 5.8-6.9), with update and render up by the same ~40%, so recorded INCONCLUSIVE (device state), not a regression. Next WE-03 step (T-018C1) needs its own ChatGPT spec, Claude G0 and Martin's approval; before it, extend the A2 `AUTHORIZED` list and rebase the B Node test BASE pin. The eight PENDING_EVIDENCE device cells are required before the first runtime-active task.

2026-11-29: T-018C1 Asset Registry approved and registered (D-078; G0 `specs/T-018C1-g0-review-v1.0.md`, APPROVE WITH CONDITIONS C1-C1..C1-C20; entry point `specs/T-018C1-spec-v1.1.md`). Implementer Gemini. Next: Claude test-lock PR (A2 AUTHORIZED + C1, B lock gets authorized list, pin f4e5782 kept), pre-start audit, start prompt. Eight device cells required before T-018C2.
