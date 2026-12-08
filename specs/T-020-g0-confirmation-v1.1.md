# T-020 Master Spec v1.1 — G0 confirmation review (Claude-review), 2026-12-08
Reviewed: ChatGPT "T-020 Master Spec v1.1" (Design BASE 9206fe19c4c1b6eec3903b55b8a81db2396fee68, still current origin/main at review time). Read-only; no source or measurement run.
## Verdict: APPROVE, with two binding G0 conditions (G1, G2) recorded at registration. No re-review needed.

## Confirmation of M1-M8
M1 D-151 supersession limited to runtime development priority (sections 1-2, 14): OK; asset restrictions and the B2/B3/C2 gates stay unchanged.
M2 Existing behaviour vs gap list and the gap-based rule (section 5, 5.6): OK; items match my findings (speed-sensitive steering, traffic route AI, visual-only signals, four camera modes, NPC animation skipping).
M3 Shared vehicle-class isolation with player-only/shared/AI/police/mission classification and regressions (section 6): OK.
M4 T-020C routing: Claude-impl, Gemini reviewer, fresh Claude-review (section 7): OK as a recorded Martin choice; the reviewer chain is complete.
M5 Dual device baseline as a hard precondition for A1 implementation; drafting and G0 may proceed (sections 8, 9.1): OK; headless FPS never counted as device evidence.
M6 Scripted behaviour metrics plus Martin's device feel acceptance for A/B (sections 7, 9.3): OK; the sentence that neither substitutes for the other is correct.
M7 30-minute session is a Martin device session (9.5): OK.
M8 Independent caps, splitting, no reserve without prior written approval (section 11): OK.
Other checks: asset/save/PWA/CACHE isolation (sections 4, 11-12): OK; A1 minimum baseline is bounded and is not a broad audit (section 8): sufficient; routing and reviewer requirements: consistent with COLLAB 155 and 4.3.

## Binding conditions
G1 Identifier collision. Child labels A1-A3, B1-B2, C1-C4 reuse labels of existing series (T-019A1/A2, WE-04 B2/B3 BLOCKED, WE-04 C1/C2/C3). The hard limits ("B2/B3 BLOCKED", "C2/C3 excluded") and the child tasks T-020B2, T-020C2, T-020C3 would be ambiguous. Rule: always use the full ID (T-020A1, T-020B2, T-020C2); a bare "B2", "C2" or "C3" in any T-020 document means the WE-04 gate, never a T-020 child; the hard-limit lines are read as WE-04 B2/B3 and C2/C3 only.
G2 Decision records. M-D1..M-D6 are stated as Martin's decisions but I have not seen his words or times in this repository. Claude-review will register them as D-171.. only with Martin's own confirmation (quote and time) in the registration conversation; nothing beyond the six items is inferred, and Master approval is not A1 implementation approval.

## Decisions for Martin
Explicitly approve the complete Master Spec v1.1 with G1 and G2, and confirm M-D1..M-D6 in your own words. Registration is then a docs-only PR (next free decision ID D-171), merged only on your word.
