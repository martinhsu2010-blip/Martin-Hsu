# T-021A G1/G3 rights follow-up acceptance (v1.0)

Executor: Claude-review. Retrieval executed under Martin's 授权 (2026-12-10 23:07 Asia/Taipei) from the frozen list `specs/T-021A-g1g3-terms-url-list-v3.json`: 2 of 2 slots used, no failure, no off-list fetch, no login, no download. Follow-up ledger now 0 remaining; initial slots and discovery were already exhausted. Evidence limits (G6): WebFetch returns processed text, not raw page bytes; both results are stored copies (G3 retrieved_at unknown; G1 stored copy 2026-09-25 04:58 UTC); not legal clearance. The SHA-256 below binds the condensed record kept by Claude-review of each processed answer, not the page's own bytes.

## Results
- G3 `https://extensions.blender.org/add-ons/mpfb/` (record sha256 `e1cb6ddaa6b0cf0f3f25a9fd315bf5ed18de52478d35d534fb07f6800bfab96b`): MPFB version 2.0.16 (What's New date June 13th, 2026; first published Dec. 19th, 2024); licence GPL-3.0-or-later; download 42.9 MB; Blender 4.2 LTS and newer (a user review reports 4.5 trouble, developer reply says it launches on 4.5.1); the page does NOT state whether assets are bundled or a separate pack is required, and states no additional usage restriction or attribution requirement.
- G1 `https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md` (record sha256 `1cb942c6f7b9311fa612e4cb4978f619f1d5aad9ed4803277dfb6f6f6839d092`): the file exists and contains the CC0 1.0 Universal text as the assets licence; it does NOT explicitly say it covers all bundled assets, does NOT mention the default skeleton/rig, mentions no non-CC0 or attribution-bearing assets, and does not address exported meshes/rigs in games.

## Gap status
- G3 package-internal licence/version: PARTIAL. Version (2.0.16), licence of the add-on (GPL-3.0-or-later, a code licence consistent with S0b's finding that output is claimed by no one) and size are recorded. Still open: whether the add-on contains or needs the system-assets pack, and the licence of anything inside the downloaded package (to be read from the package files themselves under a separate approved A1 step).
- G1 rig/skeleton licence: OPEN. CC0 evidence for assets generally is strengthened, but the skeleton/rig is not named, so rig clearance is not established.
- G2 (Codex-specific terms): no longer on the critical path (route 3, D-248); open and unretrieved. New gap G8: terms governing Claude-implementer output (Anthropic terms) were never retrieved; no slot remains, needs a reviewed refreeze with new slots or acceptance of the gap by Martin.
- G4, G5 (Codex operational proof is now PASS for offline, network BLOCKED), G6, G7 unchanged.

## Consequence
Readiness for production stays BLOCKED. For the A1 technical check only (scratch, no production admission), the rights position is: add-on GPL-3.0-or-later, assets CC0 (generally), rig unconfirmed. A1 may proceed to registration review ONLY if Martin accepts that A1 uses no asset pack and admits nothing; any later step that uses the rig, the asset pack, or ships output needs G1/G3/G8 closed first. Nothing is authorized by this document.
