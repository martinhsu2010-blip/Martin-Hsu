# NCR-RIGHTS-RESOLVE v1.1 G0 review (D-266)

Date: 2026-12-12. Reviewer: Claude-review. Spec: ChatGPT NCR-RIGHTS-RESOLVE v1.1 (45,837 B, sha256 de6e046caed3d717a9679b97911b9b67e0a88a680d6bea91faa3db9c4cc6f864, verified on receipt), design BASE d3a439fe. v1.0 file in the repo re-hashed unchanged (57baf4be...fc23). Verdict: **APPROVE WITH CONDITIONS**. v1.1 is stored but NOT adopted: it needs Martin's own-words approval of the text and confirmation that the existing unspent 3+1 allowance (D-264, 0/4) follows this staged method. Nothing is authorized; no request was made during this review.

## Answers
1. Limited staged reading of C2/C8: accepted, exactly one VB01 request, one joint refreeze for attempts 2-3, one reserved refreeze for attempt 4, nothing else. It does not relax C2 (no discovery) or C4.
2. VB01 fixed URL (https://api.github.com/repos/makehumancommunity/mpfb2/releases?per_page=5) from retained evidence (A1 allowlist v3): accepted, version binding only.
3. Predicate: frozen below (V1..V6).
4. Method: curl is installed here (8.5.0, jq present). The session reaches the internet only through a policy-enforcing egress proxy that re-terminates TLS. That has three consequences: reachability of api.github.com cannot be proven without a request, so a refusal or failure still consumes the slot and ends the task BLOCKED; "raw bytes" are what the proxy delivered, which must be stated in the evidence; and no environment setting may be changed to make it work (C10). See M1..M4.
5. Joint refreeze of attempts 2-3: accepted. Risk noted: upstream repository paths for the licence/provenance documents are not in retained evidence (the zip has package-relative paths only). If two grounded tag-pinned URLs cannot be built from retained evidence plus VB01 output, refreeze #1 stops BLOCKED (spec already says so).
6. Reserved attempt 4: accepted, only after a second reviewed refreeze.
7. Gemini read-only review or Martin's freeze-specific written waiver: accepted for lists a, b, c.
8. Hash-bound separate authorization per phase: accepted.
9. Unchanged 3+1 and fail-closed rules: accepted.
10. Dependency, provenance and GB-03/07/08 requirements preserved: yes.

## Conditions (added to C1..C10, which stay binding)
- C11 Version-binding predicate for VB01 (frozen now, not changeable after authorization). PASS only if, in the one received JSON array: (V1) exactly one release entry has a tag_name that is the version 2.0.18 as a whole token (with or without a leading "v"; no other version string such as 2.0.18-rc or 2.0.180 counts); (V2) draft is false; (V3) the entry's tag_name is recorded verbatim; (V4) target_commitish is recorded verbatim and is used as a commit only if it is a 40-hex string, never as a tag commit; (V5) any asset names, sizes and digests are recorded; (V6) the response was HTTP 200 with a complete body. A tag-level identification without a resolved commit is accepted for the limited refreeze gate only (G0 decision under 4.4); tag-pinned URLs are then treated as a version reference whose immutability is not proven, and that limit is stated in every later list and in the report. C4 provenance for the member bytes is still required before any rights closure.
- C12 Asset digest bonus: if an asset digest in the VB01 response equals c075b3e9...2dad (the pinned package), record it as identity evidence for the distributed package. It is identity, not permission.
- C13 Invocation frozen in list a (reviewer tooling, no authored script): one command, `curl` with anonymous GET, `--max-redirs 0` (default no redirect following, no -L), a timeout, a body size limit of at most 256 KiB, headers and body written to two scratch files, no token, no `gh`, no config files or netrc. Exit status, HTTP status, byte length and sha256 recorded. No second command to the network.
- C14 Counting: any attempt that reaches the egress proxy or origin counts, including a refusal by the proxy, a TLS or DNS failure, a truncated body or a non-200 status. A truncated or oversized body fails V6 and ends the task BLOCKED, with no second request for the rest.
- C15 Local reading of the received response uses only read-only standard tools on the saved files (reading, grep, or a single jq filter), with the exact commands copied into the report. This is the same reviewer tooling as D-261 R2 and is not an authored script or an executable-line cost.
- C16 Provenance caveat: because the response passes through the session's egress proxy, the report states that body bytes are as delivered through that proxy and that GitHub's own signature is not independently verified.
- C17 Release text or incidental licence words in the VB01 response are not rights evidence and are not quoted for rights purposes.
- C18 Adoption order: Martin approval of v1.1 (own words) and allowance confirmation, then an adoption docs PR, then FREEZE-0 (list a, Gemini review or written waiver), Martin's method/freeze approval, and a separate authorization quoting list a's sha256, VB01 only.

## Martin must
1. Approve v1.1 with C11..C18 (own words) and confirm that the existing 3+1 allowance (0/4 used) follows this method.
2. Later: method and freeze approval, Gemini review or written waiver, and the separate hash-bound authorization for VB01.
Stage H BLOCKED/unregistered; production BLOCKED; production_admitted=false.
