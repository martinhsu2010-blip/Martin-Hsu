# T-018A2 PR #142 獨立審查（Claude）

審查對象：PR #142，commit `0a94942fce8ca86dce9712a136ebc9d5b524d18d`，base `a08531a`。Codex 實作，Claude 以該 commit 親自執行。

## 結論：**REQUEST CHANGES（一項阻擋，與 A2 診斷程式無關）**
診斷程式本身我讀完 diff 沒有找到阻擋缺陷，A2-C16 手機橫向 HUD 通過；但 Codex 的瀏覽器檢查在我的環境會隨機失敗，閘門不可靠，不能接受為 A2-G12/G13 的證據。

## 已驗證（我自己跑的）
- 行數：`index.html` 新增 210 刪除 22（合計 232，上限 250）；測試 267 + 207 = 474（上限 700）；只改白名單三個檔案。
- A2-C16（844×390 手機橫向）：HUD 4 行、`white-space: pre` 不換行；框 x 235–609、y 348–388，貼底部中央；與所有觸控按鈕無重疊，也沒進入中央駕駛視野；截圖與 layout JSON 見 `specs/we03/a2_pr142_evidence/`。8 px 小字，可讀但很小。
- B4 欄位（Avg、60s、Low FPS、P50/95/99、>50/100、max、CPU95 P/U/R、B/S/C、Draw/Tri/Prog、preset、cap、CACHE、release）都在 HUD 上；快照含 `startTimeOfDay`、起訖 x/z；傳送使區段中斷並從 WARM_UP 重來（截圖為 `WARM_UP #2`）。
- 其餘回歸全數通過：語法、i18n（py/mjs）、hud、camera（a08531a）、traffic、collision、suburb、urban、route_legality、explore_picks、zone_arrival、midtown 五項、t014b3、WE-01 a–e、pwatest.py、`we03_a2_diagnostics_check.mjs`。`t014b1_site_a_check` 在我的沙箱被系統殺掉（137），CI 已通過。
- 程式讀碼（interval 與 cpu_(N-1) 對齊、跨界長幀歸屬起始區段、最舊樣本覆寫才算 overflow、nearest-rank、環形事件在產生幀記錄並由下一幀補 interval、正常模式只剩 `if (recordFps)` 判斷、無逐幀物件配置）：未發現缺陷。

## 阻擋項
**R1 瀏覽器比對閘門不穩定。** `comparison()` 的就緒條件（車輛已套用外觀）之後，場景內容仍會非同步載入：同一個 BASE 重跑，mesh 數 939 與 959 交替出現，calls 333/353、triangles 908,798/1,405,680 隨之改變。依 Codex 給的指令我得到 `calls 368 對 334` 的失敗，與診斷程式無關。內容狀態相同時，PR 與 BASE 的計數完全一致（pr-off 333/908,798 = base-off；pr-off 353/1,405,680 = base-off；pr-on 與 base-on 皆同），所以沒有證據顯示渲染回歸，但需要一個可靠的閘門。
要求修正：(1) 就緒條件改為場景內容穩定（例如 mesh 數與渲染計數連續數次不變，或等待所有非同步資產載入），(2) 對 calls/triangles/meshes 同樣先做 BASE 對 BASE 重複，不一致則該項標 INCONCLUSIVE（與 contacts 的規則一致，規格 §22.3 精神），(3) 比對只在內容狀態相同的組別之間進行。

## 非阻擋建議
- 傳送的守衛 `typeof recordFps!=="undefined" && recordFps` 的 `typeof` 沒必要（執行期已宣告），可簡化。
- 簽章變更時 `interrupt()` 也清空原有 FPS 分箱，使 Avg/Low 在解析度變更後重新累計；符合區段語意，但與舊 HUD 行為略有差異，請在 PR 說明。
- 程式密度偏高（新增行平均 71.5 字元，原檔 60.4；8 行超過 140 字元），仍在規則內；不要再以壓縮換行數。
- 取樣自耗時：無頭 SwiftShader 下快照 `samplingMeanMs` 為 1.53 ms（幀間隔數百毫秒的環境，N 很小）；Node harness 為 0.0015 ms/幀。軟目標，請以實機數據為準。

## 工具問題（不是 Codex 的錯）
CI 的 WE-02 步驟（MP14：index.html 必須等於 BASE）會讓任何遊戲程式 PR 失敗，A1 檢查（source/protected）也一樣。已在 PR #143 修正（只動 `tools/`），Codex 的 PR 需在 #143 合併後 rebase 才會綠。

## 未做／限制
未在實機執行；無頭 FPS 不當作裝置 FPS；CI 尚未接上 `we03_a2_*` 兩個檢查（驗收前由我接線）；D-072（改由 Claude 代跑 A2-C16 的瀏覽器部分）尚未登記，等 Martin 確認。
