# T-020C3 S0a (static signal inventory) — acceptance and C3-C5 feasibility note (Claude-review, 2026-12-10)

Evidence: Codex plain-text report (sha256 438674f400df35fa4059d6580cd51cf1002cc40aa337f5b7fa92502df6dc3af7), scratch file t020c3_inventory.mjs (54 lines, cap 60, STOP 54 reached), runtime 0, no execution beyond static extraction (two identical runs). Disposition: **SCOPE_NEEDS_DESIGN** (accepted). S0b, counterfactual and S1 are not authorized.

## Independently re-checked by Claude-review
- Span hashes match: index.html 7124-7160 = 206cf8dc..., 7273-7298 = 3784219c... (my own sed|sha256sum on main c85930e4).
- Stop line / stop bar: no match in index.html (my own grep). Authoritative stop-line plane NOT_FOUND.
- Lamp geometry: bulb offset is (sin(rot), cos(rot)) * 0.21 in XZ, so rot 0 gives +0.21 z and rot pi gives -0.21 z. **Both lamps of every junction face along the Z axis (north-south traffic), in opposite directions; no lamp faces east-west traffic.** The second lamp (axis 1, rot pi) shows the EW phase colours, so a driver travelling +Z on the x<ax half sees the opposite colour to the NS phase. The visual signal semantics are inconsistent in the shipped game, not only unbound.
- STATE.time advances once per accepted frame by wall delta clamped to 0.001-0.05 s (12692): the phase is wall-clock driven and lags real time; it is not part of the physics clock. The traffic harness does not build CITY/lamps, so any dynamic phase there is synthetic.

## Result (accepted from the report)
54 signalised junctions, 106 lamp slots (two junctions have one pole, two have none); 66 ground-route passages (R0 13, R1 8, R2 14, R3 5, R4 8, R7 10, R8 8; R5/R6 and R9/R10 none eligible; 24 elevated ring overlaps are grade-separated); 28 ground approaches match an axis-0 lamp face by geometry only; all 53 axis-1 slots are ambiguous; EW has no yellow and the cycle has no all-red interval; route/lane binding, stop line, conflict polygons, queue storage and the C1 hook mask (not in the checkout) are NOT_FOUND. No city or control fixture proposed.

## C3-C5 feasibility note (brake law)
D-228: below 1.5 m/s at target zero the brake releases and the car coasts at 1.2-1.5 m/s with no resistance (5.2 m in 3.85 s). A red phase lasts 9 s, so a car that slows short of a line would roll about 11-13 m past it. A stop-and-hold at a signal is therefore **not reachable without a brake-law change**, which C3 and D-229 exclude. Together with the missing binding, missing stop line, inconsistent lamp semantics, a synthetic-only harness phase and the absent all-red interval, AI signal compliance needs several separate design decisions: (1) fix or define which lamp governs which approach (a visual change), (2) define stop lines, (3) a brake-release rule at target zero, (4) conflict/all-red policy. S0b would only re-measure item (3).

## Options for Martin (nothing authorized)
- **A. ACCEPT_EXISTING (recommended):** AI cars keep ignoring the lights (visual only); T-020C3 closes. The lamp-orientation inconsistency could be a separate tiny visual task later if wanted.
- **B. New spec by ChatGPT** covering semantics, stop lines and brake release as a multi-child programme; each child needs its own G0, approval and authorization.

## Martin's decision (2026-12-10)
PARKED: kept for the future, not closed and not rejected. Nothing authorized.
