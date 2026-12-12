# NCR-RIGHTS-RESOLVE FREEZE result v1.0 (D-265)

Date: 2026-12-12. Executor: Claude-review. No page was fetched, no zip was opened, nothing was run. Source: retained repo evidence only (specs, DECISIONS).

## Result: FREEZE INCOMPLETE, STOP per G0 condition C2 (returned to Martin)
The exact, version-bound URL list cannot be frozen from retained evidence.

What the retained evidence does hold (exact URLs, not version-bound):
- https://github.com/makehumancommunity/mpfb2 (repository page; NCR-CAP-C and A1 allowlists)
- https://api.github.com/repos/makehumancommunity/mpfb2/releases?per_page=5 and .../license (A1-0 allowlist v3; no recorded result with a tag name or commit for 2.0.18)
- https://extensions.blender.org/add-ons/mpfb/ and the pinned download link with sha256 c075b3e9...2dad (package identity, not a rights document)
- https://static.makehumancommunity.org/about/license.html, .../assets/assetpacks/makehuman_system_assets.html, https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md and LICENSE.ASSETS.md (MakeHuman core and system-asset statements already read in S0b/D-242; generic, on a mutable branch, for the main MakeHuman repository, not the MPFB 2.0.18 release)
- Manifest website of the pinned package: http://static.makehumancommunity.org/mpfb.html

What is missing: any tag name or commit that binds MPFB 2.0.18 to a repository revision. Without it, L01 (release licence), L02 (target/metadata provenance) and L03 (init resources) can only point at a mutable branch, which the spec and condition C4 do not accept as version binding. Finding the tag needs one retrieval (the releases list), and the later URLs depend on its result; the spec lets only L04 be refrozen after the start. Guessing a tag is forbidden.

## Options (Martin chooses; each needs ChatGPT to amend the spec where noted)
A. Amend the spec (ChatGPT, then a new G0): attempt 1 is a fixed, already-retained URL (the releases list) used for version binding; attempts 2 and 3 are refrozen once, after attempt 1, by a reviewed refreeze that Martin approves; attempt 4 stays reserved. Total stays 4. Method limits stay: a processed summary cannot alone close an exact-clause question (G6/B8), so a PARTIAL/UNKNOWN result is likely even so.
B. Freeze now with mutable-branch URLs and accept that the result can be at most PARTIAL (version binding would stay unproven). Not recommended; it spends the allowance on evidence that cannot meet C4.
C. PARK the investigation (stop at D-262 BLOCKED) and let ChatGPT design a separate alternative (for example a base-mesh-only fixture or an independent Blender workflow).

Claude-review recommendation: A if Martin wants to keep the genuine MPFB route; otherwise C. Nothing is authorized; Stage H stays BLOCKED and unregistered; production BLOCKED.
