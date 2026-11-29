# T-018A2 PR #142 第二次獨立審查（Claude）

審查對象：commit `7e852dd47d4a6782250bd0fba2827f03cbb6954b`（Codex 修 R1）。

## 結論：**REQUEST CHANGES（一項阻擋 R2，修法兩行）**
R1 已修好：同一份 BASE 重跑現在每次一致（鏡像 939 mesh、333 calls），比對改為先校準 BASE 對 BASE 再比，行為正確。新的比對因此抓到一個真的 A2 缺陷。

## R2 診斷模式的渲染計數不是「整幀」
`finish.beforeRender` 在 `update()` 之後才呼叫 `info.reset()`，之前同一幀內任何渲染（外部量測的第 5 個回呼有一次額外 pass，34 次 draw call、408 triangles）都被清掉。結果：
- 診斷開啟（pr-True）calls/triangles 為 FAIL（兩種 PostFX 都是），只有第 5 個回呼不同：BASE 368 / 911,558，診斷 334 / 911,150；其餘 29 列相同。診斷關閉（pr-False）與 BASE 完全相同，沒有渲染回歸。
- 這違反 A2-C1（整幀、所有 pass）與 A2-G12（delta = 0）；快照 `drawCalls`/`triangles` 會漏算這類幀前 pass。
要求修正：把 `info.reset()` 移到 `begin()`（幀開始，`t0` 同處），`beforeRender` 只記 `t3`。我已在本機暫時修補驗證：計數、mesh、材質、貼圖、bodies、shapes 全 PASS，`RESULT: PASS`（證據見 `specs/we03/a2_pr142_r2_evidence/hypothesis_reset_at_frame_start/`，這只是驗證，不在 PR 內）。行數不變。Node 測試中描述 reset 位置的控制需同步更新，並加一個「幀前 pass 被計入」的對照。

## 其他
- A2-C16 仍 PASS（844×390）；行數：index.html 232（210+22，上限 250），測試 326 + 207 = 533（上限 700）。
- contacts：BASE 重複不一致 → INCONCLUSIVE，符合規格；bodies/shapes 為 PASS。
- 瀏覽器存檔、離線、HUD 檢查在修補版 `RESULT: PASS`。
- 未做：實機、CI 接線、CACHE。
