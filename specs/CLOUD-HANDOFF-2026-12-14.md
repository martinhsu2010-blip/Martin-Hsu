# 雲端 Claude Code 交接（2026-12-14）

## 0. 開新雲端對話時貼這段
> 你是 VICE HORIZON VI 的 **Claude 審查／整合／發布者**（CLAUDE.md、COLLAB v3.9）。請先讀 `specs/CLOUD-HANDOFF-2026-12-14.md`，再照第 3 節做第 1 步。用繁體中文簡短回覆，推送、合併、發布前先問我。

## 1. Martin 的偏好
- 回覆用繁體中文：簡短、結論先講、告訴他下一步要做什麼。他有時只用手機。
- 合併、發布、公開推送、下載檔案都要先得到他同意，每次分開算。
- 選實作者時，一定把 Claude Code（另一個新對話）和 Codex 一起列為選項。
- 別人報的數字（Codex、Antigravity）要自己驗證過才採信。
- Gemini 的規格／程式審查一律稱 Antigravity。Claude chat box／ChatGPT 對話不再是流程角色（D-271）。
- 不要引用他的 email 給外部服務。

## 2. 目前狀態
| 項目 | 狀態 |
|---|---|
| main | `623bd51`（寫本文件時） |
| T-022 Site A 兩棟新房子 | 已發布，預設關閉（`?house=1`），D-276 |
| T-023 全市 10 型建築 | 規格 v1.4 定稿（D-282）。Codex 實作完成，在 Draft PR #369，head `7e86340`（已併入 main） |
| D-283 計時規則 | 效能計時以 GitHub CI 為準；Codex／本機的計時僅供參考 |

### PR #369 審查進度（Claude，本機瀏覽器，低畫質）
通過：
- `index.html` 只多了規格 §7.1 那個區塊，逐字相同；變更檔只有 `index.html`、`js/city/index.js`、`tools/test/t023_city_check.py`。
- 舊建築殘留 0（關閉時約 30 萬舊三角形）；PolyHaven 完成後立即再藏，兩格後仍 0。
- 鏡頭擋物 16 個不變，2000 條射線 0 差異（94 / 267 hits）。
- 10 型數量符合規格（本機量到的是 lite 數量：A1 10、A2 12、A3 6、A4 6、A5 30、B1 160、B2 205、B3 42、B4 201、B5 168）。
- 空拍 −23 draw calls；兩個街景 +2、−17；三角形都減少。
- 固定視角截圖與原型一致。
- CI（head `7e86340`，T-023 job PASS）：安裝中位數 DESKTOP_HIGH 171 ms（≤400）、TABLET_MED 81 ms、PHONE_LOW 80 ms（≤250）；LOD 最大 2.4 ms；18 個突變全部被拒絕。head 上 15 項 CI 全部通過。

**尚未完成**：
- `we03_c3_browser_check.py` / `we03_c4_browser_check.py` 本機即時重播（CLAUDE.md 規定改到 `index.html` 就要跑；原電腦沒有 Python）。
- 逐段讀 `js/city/index.js` 全文與 `t023_city_check.py` 全文（目前只讀了安裝、隱藏、每格更新、回復這幾段）。
- 依 CLAUDE.md 檢查 `main` branch protection 與 rulesets（若當次流程需要）。
- 手機實機 FPS。

## 3. 兩步任務（Martin 2026-12-14 同意分兩步，交給雲端做）
### 第 1 步：收尾並發布 T-023（`?city=1`，預設關閉）
1. 完成上面「尚未完成」的審查項目，在 PR #369 留下審查結論。
2. 請 Martin 同意合併。#369 是 Draft：需要先按 GitHub 的「Ready for review」（本專案 GraphQL 被擋，REST 不能取消 Draft），再合併。
3. 發布 PR（Claude 做）：`sw.js` 升 `CACHE`、`js/city/index.js` 加進 PRECACHE（規格 §7.5）；更新 TASKS／LOG／DECISIONS（下一號 D-284）／HANDOFF。合併前再問。
4. 請 Martin 用手機開 `…/index.html?city=1` 在市區開車 5 分鐘（要看幀率可加 `&fps=1`）。

### 第 2 步：T-023B 改成預設開啟（`?city=0` 可關）
- Martin 手機確認順暢後才做；他希望不用加網址參數就看得到。
- 這會改到所有玩家看到的畫面，屬高風險：依 COLLAB v3.9 要寫規格、交 Codex 或 Antigravity 審、Martin 批准、再選實作者。**我先前跟 Martin 說是「很小的改動」，實際上舊測試可能也要調整，請先向他說明。**
- 可參考 `specs/T-022B-spec-v1.0-draft.md`（房子預設開啟的草稿，未登錄、未送審，Martin 曾說「改成預設開」並豁免手機測試，之後暫緩）。建議問 Martin 要不要把 T-022B 和 T-023B 併成一個任務。
- 預設開啟時要注意：舊測試若假設舊建築仍在，需比照 T-022B 草稿的做法處理；`t023-city.yml` 與 `t023_city_check.py` 的「關閉＝基準」檢查要改成 `?city=0`；安裝時間會影響每次載入。

## 4. 已知問題（不擋第 1 步）
- 低畫質下 B3（玻璃帷幕小樓）玻璃看起來透明，像空心骨架。原型就如此，是 Claude 的設計問題，可另開小任務改成不透明。
- 原版既有問題：填充小樓的擋鏡頭物件在 `DETAIL_LAYER`，鏡頭會直接穿過它們。
- T-022 手機實機 FPS 沒量（Martin 說不用測）。
- Antigravity 的 v1.3 審查有 3 條非阻擋的實作備忘，全文只在它的報告裡，這邊沒有。

## 5. 討論過的未來方向（僅供參考，尚未授權）
1. **擴建三區**：WE-02 的 B1 Oceanfront Heights、B2 Vista Hills、B3 Palmwood（約 60 棟，R01–R10 住宅原型，D-064）。Martin 2026-12-13：具體規格不用照，但是未來擴建的方向。順序是城市建築升級之後再做郊區；建築系統要能直接加入 R01–R10 類型。相關檔案在 `specs/` 的 we02 文件。
2. **城市品質**（Claude 提過、Martin 有興趣）：調曝光／霧／泛光 → 街道層（人行道、斑馬線、路燈、行道樹、停車、招牌）→ 分區風格 → 夜景（霓虹、車燈、濕路面）。
3. **畫面做法**（Martin 給的影片分析）：固定鏡位和參考圖並排比對、先在測試場景調光、用可重複的零件堆街區、假室內窗、地平線霧和漸層海水。
4. **角色**：MPFB 擬真主角＋路人原型（含走、跑、站動作）只在 Martin 電腦的美術實驗室，未進 repo。授權封鎖已依 D-273 解除（有條件）；下一步是 Claude 設計對話寫角色生產規格（高風險），Codex 或 Antigravity 審查。見 `HANDOFF.md` 2026-12-13 的 D-272／D-273。
5. **測試便利**：Martin 希望不在電腦旁也能測。已有的方式是直接用正式網址加 `?city=1`／`?house=1`。

## 6. 只在本機、雲端拿不到的東西
- 美術實驗室原型（`artlab/`，含角色模型與授權查證筆記的草稿）。T-023 需要的原型已複製到 `specs/T-023-reference/`。
- 原對話的記憶與截圖。重要結論都已寫在本文件。

## 7. 環境提醒
- 照 `CLAUDE.md`「Known environment facts」。
- Codex 的測試機很慢且不穩定：它的計時不能當停工理由（D-283）。
- 雲端主機沒有 Martin 的顯示卡：畫面好不好看以截圖＋Martin 實機為準。
