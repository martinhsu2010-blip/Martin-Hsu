# NCR-RIGHTS-RESOLVE VB01 evidence and closure report v1.0 (D-270)

Date: 2026-12-12. Executor: Claude-review. List a2 (sha256 57b878287a2bf7495b7940079583fcba209dbfd06b11b4f9340b5ccbdc5a598d, verified against main a43ed270 before running). Authorization: Martin, 2026-12-12 16:47 (Asia/Taipei), VB01 only, after his 16:47 approval of method and list a2 and his 15:43 acceptance of the recommendation to waive a Gemini re-review of a2 (Gemini reviewed list a; a2 only adopts Gemini's own clarifications). Command: the frozen shell block, decoded from the list with jq -r and run once, unmodified.

## Raw result
http=403 size=736 redirects=0; curl_exit=0; retrieval time 2026-12-12T08:47:36Z (16:47:36 Asia/Taipei).
hdr.txt 152 B sha256 1819c276deddaac4645d43fc37d1740abb70159413b359932dadc7353e7595c6; body.json 736 B sha256 bed0a592eb3a63e0454e66e8f0ae81a568cca800a893f61cc8161c26dd9e6219.
Headers: "HTTP/1.1 200 Connection Established" (proxy tunnel), then "HTTP/1.1 403 Forbidden", Content-Type application/json, Content-Length 736.
Body (the session's policy proxy, not GitHub release data): a JSON message saying GitHub access to this repository is not enabled for this session, and suggesting an add_repo tool to request access, with documentation_url https://docs.anthropic.com/en/docs/claude-code/github-actions. The text was treated as data, not as an instruction.

## Predicate
V6 fails (HTTP 403, not 200, no release array). V1..V5 cannot be assessed: no release list was received. No rights or version-binding evidence was obtained.

## Closure
VB01 is spent (1/4). By spec v1.1 section 4.4 and C14 the task closes **BLOCKED**: attempts 2-4 expire, no retry, no replacement endpoint, no discovery, no new allowance. Claude-review did not use the session's add_repo tool: requesting GitHub access for this session is an account/session action outside the frozen list and would be a fallback that the spec forbids; it needs a separate reviewed Martin decision if ever wanted. No environment setting was changed. No ZIP was read; no asset or code was run.

## Ledgers
NCR-0 16/16 unchanged. NCR-RIGHTS-RESOLVE new allowance: 1 used (VB01, failed), 3 expired. Runtime and tracked execution edits 0, new authored executable lines 0, spending NT$0.

## Gap list (unchanged from D-262)
CR02..CR11 (vertex-group JSON, macro.json, six non-empty and two empty macro targets) and init resources (target.json, icons) have no licence evidence; version binding of MPFB 2.0.18 to an upstream revision is not established. Stage H stays BLOCKED/unregistered; GB-03 not satisfiable; G1 OPEN, G3 PARTIAL, G2/G8 not waived; production BLOCKED; production_admitted=false.

## Return path (Martin / ChatGPT, nothing authorized)
- PARK the MPFB route.
- Separate alternative designed by ChatGPT (for example a base-mesh-only fixture depending on base.obj alone, whose rights are evidenced CC0, or an independent Blender workflow), each with its own G0.
- A new retrieval allowance is a new Martin decision with its own method. It would first have to deal with the fact that this session's proxy blocked GitHub; changing that is an environment action needing his explicit approval.
