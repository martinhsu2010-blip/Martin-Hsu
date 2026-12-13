# T-022 Site A 房屋改良版（預設關閉的開關）— Spec v1.0 草案

狀態：**草案，未審查、未批准、未登錄、未授權。**
起草：Claude 設計對話（2026-12-13）。基準：main `ef8c3ac`。
風險：**high**（renderer／draw calls／世界幾何）。量：small。依 COLLAB v3.9 §1.2 需要非 Claude 的規格審查。
Implementer：**Codex**（Martin 於 2026-12-13 選定）。規格審查：**Antigravity**（唯讀）。

## 1. 實作者選項（D-071；已選 Codex）

| 選項 | 代價與好處 |
|---|---|
| **Codex（建議）** | §5.1 高風險少量的預設；規格審查可交給 Antigravity，分工清楚 |
| Antigravity | T-014B1～B3 的原作者，熟悉 Site A；規格審查改由 Codex |
| Claude Code（Claude-impl） | 參考原型本來就是 Claude 寫的，移植最快；但程式審查須 Codex 加另一個全新 Claude 對話，Claude 額度負擔較大 |

## 2. 目標

網址加 `?house=1` 時，Site A 的兩棟展示建築換成改良版。不加時，遊戲和現在完全一樣。

參考程式：`specs/T-022-reference-house.js`（本機原型原文）。它是外觀的基準，不是可直接合併的程式；§4 列出必須改的地方。

## 3. 範圍

**允許修改**
- 新檔 `js/site-a-v2.js`
- `index.html`：只加開關判斷、延遲載入，以及每幀更新夜間參數的掛鉤
- 新檔 `tools/test/t022_site_a_v2_check.py`

**禁止**
- 修改 T-014B1／B2／B3 的既有區塊、atlas／mask golden 雜湊、既有測試
- 物理、碰撞體、交通、存檔（`vh_save`）、傳送點、光線與天空、品質設定
- 新增圖片或模型檔、下載任何素材
- `sw.js` 與文件（由 Claude 在發布提交處理：`CACHE` 進版，`js/site-a-v2.js` 加入 `PRECACHE`）

## 4. 行為

1. 只有網址參數 `house` 等於 `1` 時才載入模組。其他值或沒有參數時，不發出該模組的請求。
2. `?showcase=0` 優先：展示建築隱藏時，改良版也不建立。
3. 啟用時隱藏原本四個建築 mesh（`buildingAShell`、`buildingARoof`、`buildingBShell`、`buildingBRoof`）和 Near group；街道與人行道 mesh 保留。原物件只隱藏、不刪除。
4. 佔地沿用 `footprints.buildingA`／`buildingB` 的多邊形。陽台、遮陽棚最多外伸 2.5 m，不得伸入車道（z −795 到 −785）。
5. 外觀內容（以參考程式為準）
   - A 公寓：內凹窗、窗框、陽台與花盆、冷氣、簷口、屋頂樓梯間與水塔、一樓店面、招牌、遮陽棚。
   - B 辦公樓：帷幕玻璃、直向鰭片、圓角、大廳雨遮、退縮頂樓、天線。
   - 街道：鋪面、行道樹、路燈、長椅、護柱、垃圾桶。
   - 玻璃以 shader 模擬室內與天空反射（interior mapping），不用即時反射。
6. 與參考程式的必要差異
   - 不得自行開 `requestAnimationFrame` 迴圈；由遊戲主迴圈更新夜間參數。
   - 不得用遍歷整個場景的方式找 Near group；直接用 `WORLD.showcaseSiteA` 持有的參照。
   - 隨機變化維持固定種子，重新整理後畫面相同。
   - 合併後的 mesh 設 `userData.noBatch = true`。
7. 模組載入或建立失敗時，原建築維持顯示，只在 console 記一次警告，遊戲不中斷。
8. 招牌店名全部是虛構名稱，不得使用真實品牌。

## 5. 不做

- 不加碰撞體（和目前的 Site A 相同，可穿過）。
- 不推廣到其他街區。
- 不改預設值；要不要改成預設開啟，另行批准。

## 6. 預算

本機原型在桌機量到的值列在左欄，上限列在右欄。

| 項目 | 原型實測 | 上限 |
|---|---|---|
| 新增 mesh（draw call） | 8 | ≤ 10 |
| 新增三角形（單次通道） | 43,280 | ≤ 50,000 |
| 固定鏡位的 draw call 淨增（含陰影通道） | +8～+14 | ≤ +18 |
| 新增貼圖 | 3 張 canvas（1024²、256²、64²） | ≤ 3 張，含 mipmap ≤ 7 MB |
| 建立時間（headless 桌機） | 未量 | ≤ 150 ms |
| 物理 body／shape 淨增 | 0 | 0 |

實作者須實際量測並在 PR 寫出數字，不得抄本表。超過任一上限就停下回報，不自行放寬。

## 7. 測試

新測試用真實 Chromium，至少涵蓋 DESKTOP、TABLET_MED、PHONE_LOW：

1. 沒有參數：不請求 `js/site-a-v2.js`；場景物件數、可見 mesh 數、固定鏡位 draw call 與三角形和基準 commit 相同。
2. `?house=1`：四個原 mesh 與 Near group 不可見，新群組存在；§6 各項不超限。
3. `?house=1&showcase=0`：兩套建築都看不到。
4. `?house=0`、`?house=yes`：行為同沒有參數。
5. 模組請求被攔截時：原建築仍顯示，沒有未捕捉的例外。
6. 白天與夜間各截一張固定鏡位圖。
7. 物理 body／shape 數與基準相同；`vh_save` 內容不變。
8. 變異測試：拿掉開關判斷、或拿掉隱藏原 mesh 的步驟，測試必須失敗。

既有 T-014B1／B2／B3 測試和全部 CI 必須原樣通過。

## 8. 驗收

1. Codex 或 Antigravity 規格審查通過，Martin 批准並授權。
2. Claude 審查對話獨立量測 §6 並跑 §7；實作者為 Claude 時另加 Codex 程式審查。
3. 發布後 Martin 在手機與平板開 `?house=1&fps=1`，在同一位置和不加 `house` 比較：平均幀率下降不超過 10%（超過時由 Martin 決定接受或退回）。
4. 外觀由 Martin 判定。通過不代表授權推廣到其他街區。

## 9. 已知風險

- 手機與平板尚未實測原型。
- 玻璃用自訂 shader，需確認行動 GPU 的精度沒有閃爍或色帶。
- 公寓拿掉了原版的頂層退縮，輪廓和樓高與原版不同。
- 鋪面高 0.19 m 但沒有碰撞體，角色腳部會略微沒入。
