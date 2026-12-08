# T-019C1 C1a result (stage archive review) - 2026-12-08

Executor archive `we04c1_a_NOT_FOR_RUNTIME.tar.xz` (64,496 B, sha256 c0e125cfafb5bdd542fc8d3bcc8e70bd25f4b6c8e3e68bf87636a85209838d90; HTML page 86,554 B sha256 39d35849425bbea1ec2d1324df1ab6b3ed2e08076ccddd6f347c8111c26405a1) is kept outside the repo. `executor_archive_extract/` holds the four JSON artifacts, the audit summary and the line/process evidence, byte-identical to the archive. `gemini_c1a_review.txt` is Gemini's review report. `c1a_errata.json` is the reviewer-authored correction that takes effect (more restrictive status prevails, c1a_freeze.md section 5).

## Verdict
C1a accepted by Martin with errata (D-163): evidence is partial, nothing is cleared, the line cap was exceeded and disclosed.

| Check | Claude-review | Gemini |
|---|---|---|
| Archive hash, 229 members, closed manifest | PASS | PASS |
| Independent assertion catalog, fixtures, real artifacts, NC-19/20 | PASS (oracle) | PASS WITH FINDINGS |
| 102 local sha256 against git at BASE | PASS | PASS |
| Status ceilings (Michelle, Ferrari, waternormals, Soldier, Xbot, cars) | PASS | PASS |
| Draco EVIDENCE_COMPLETE | accepted at first read, overturned after Gemini's L2 finding | FAIL |
| Content omissions (Tailwind in css/app.css, NVIDIA in FXAAShader.js, doc16, doc14, manifest.zh-TW origin) | missed on first read, all verified afterwards | found |
| Baseline regression 22 commands | 22/22 exit 0 | 21/22 (09_urban: timer quantization on its VM, environmental) |

Both reviewers' oracles are structural; neither detects a missing embedded notice. The executor's grep pattern for third-party markers omitted `tailwind`; the oracle cannot see that class of error.

## Line accounting (cap 510 = 400 + 80 + 30)
Frozen counter on src/*.py: 432. Replaced lines 49 (difflib) / 68 (upper). Inline programs: executor counted all 18 as 141 lines (622 / 641). Gemini classified 13 as counting, 105 lines (586 / 605; 566 lenient). All readings exceed 510. The executor disclosed the overrun and wrote no code after decision 2. Disclosure defects: inline_programs.txt #15 and #18 truncated at 900 characters, bash loops not captured, replaced versions not retained. Reserve ledger unchanged: C1a 110 of 200 allocated, 90 remain; no further draw for C1a.

## Not done
No Claude sample after Gemini freeze (D-139): the findings already require errata; the seed commitment c7538c3f...efeb97 was not revealed. Retrieval count unchanged at 35 of 36.
