# T-018A2 PR #142 第五次審查（Claude）：R3 修正複審

審查對象：commit `b7cfa5a6544e97eb072d7d8ab4283470f8a7d3d8`。

## 結論：**Claude 審查通過（R1、R2、R3 已解決，無新阻擋）**
- 傳送（中斷）案例以 A2 夾具獨立重跑：30×34 ms + 500 ms → N=31、sortedSamples=31、P99=500；60×34 ms + 500 ms → N=61、sortedSamples=61、P99=500；`finalStatsUpdate=true`，與 ChatGPT 預期一致。
- 60 秒自然邊界：100×600 ms，最後 7 幀 physics 50 ms，凍結的 `physicsP95`=50，與獨立 nearest-rank 一致，N=sorted=100。「無新樣本不做多餘最終彙總」也成立（只有樣本計數改變才彙總）。
- Playwright（我親自執行）EXIT 0：兩種 PostFX 模式診斷開／關的 calls、triangles、meshes、materials、textures、bodies、shapes 全部 PASS，contacts INCONCLUSIVE；A2-C16 PASS（4 行，框 x 235 y 348 寬 374 高 40，無重疊）。所有必跑檢查與 Node 測試通過，CI 三項全綠。
- 行數：index.html 新增 213 刪除 22（235，上限 250）；測試 326 + 248 = 574（上限 700）。

## 更正我在 r4 的一個說法
r4 寫「同一缺陷也出現在 60 秒邊界關閉」是錯的：周期統計只做到 59 s，邊界關閉在 ≥ 60 s，兩者相隔至少 1 s，舊程式在邊界一定會重新彙總，所以邊界路徑沒有受影響（我用上一版 commit 重跑邊界案例也得到相同結果）。真正的缺陷只在「中斷」路徑；R3 修正與新增的邊界測試對邊界是回歸防護，不是修缺陷。

證據：`specs/we03/a2_pr142_r4_evidence/`。

## 仍待（這不是驗收）
ChatGPT 對 R3 修正的最後確認、Martin 同意合併；之後由我接 CI、更新 CACHE、提供實機操作單；實機 3×3 基準與驗收未進行；T-018B 及後續未授權。
