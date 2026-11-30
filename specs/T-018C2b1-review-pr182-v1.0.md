# T-018C2b1 PR #182 review v1.0 (Claude)

PR #182 `gemini/T-018C2b1-replay-interrupt-fix`, head `1f9a6979c3763cefb84aabaa597dce401ad83f8b`, BASE `7998616a733a6455f12dddf08130d05dcad70bcd` (merge base confirmed). Spec `specs/T-018C2b1-spec-v1.0.md` (D-089). Date 2026-11-30.

## Verdict: ACCEPT (recommend merge)
- Diff: `index.html` +2/-2 inside `WE03C2B-REPLAY` only: `INTERRUPT_MS = 1000`; `st.lastClock = clk()` moved into the wrapper's `finally` (after the original render returns, only while a real-time run is RUNNING). Tests: `we03_c2b_replay_check.mjs` +15/-5 (T1 300 ms and 900 ms renders no interrupt, T3 900 ms pause no interrupt, T2 1,500 ms pause INTERRUPTED with the original render restored; NC24-NC26 RED on their tags); browser check unchanged; combined 508 <= 560.
- D-013 protection re-checked; open PRs #182 and Claude's docs PR #181 only.
- Claude's runs on head: C2b Node PASS (NC01-NC26 RED); A2, B, C1, C2a Node PASS.
- Real-time reproduction in the game page (`realtime.py`, PHONE_MED, `?we03test=120&we03lod=2&we03replay=S1_B1_border_sweep`, frames driven continuously for 26 s): auto-start 5 s after READY, state stays RUNNING, simTime 17.7 s at the end, camera advancing along z = 1024 (x 202.7), no interruption. Before the fix the same path stopped as INTERRUPTED (Martin's phone, D-089).
- Class A (D-087): inert in normal mode; normal-mode structure unchanged (the change is inside the real-time branch of the test-mode wrapper).

## Release plan
Merge #182, this review PR and #181; release PR: CACHE bump, docs (D-090). Then Martin's phone run must show the B1 route to its end; T-018C2b and T-018C2b1 are accepted together on Martin's "驗收".
