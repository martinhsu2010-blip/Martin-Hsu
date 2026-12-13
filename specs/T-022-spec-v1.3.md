# T-022 Site A 房屋改良版（預設關閉的開關）— Spec v1.3

狀態：**已批准（Martin：「批准並登錄」，2026-12-13，D-275）；授權沿用 D-274。** v1.2 已批准並授權（D-274）；v1.3 只改 §6 與 §7.9 的量測口徑，見 §11。 v1.0 經 Antigravity 判定 REVISE（6 項），v1.1 逐項處理；v1.1 覆審判定 APPROVE WITH CONDITIONS（4 項），本版併入，不需再審。對照見 §10。
起草：Claude 設計對話（2026-12-13）。基準：main `ef8c3ac`。
風險：**high**（renderer／draw calls／世界幾何）。量：small。
Implementer：**Codex**（Martin 選定）。規格審查：**Antigravity**（唯讀）。

## 1. 實作者選項（D-071；已選 Codex）

| 選項 | 代價與好處 |
|---|---|
| **Codex（已選）** | §5.1 高風險少量的預設；規格審查交給 Antigravity |
| Antigravity | T-014B1～B3 原作者；規格審查改由 Codex |
| Claude Code（Claude-impl） | 參考原型由 Claude 寫，移植最快；程式審查須 Codex 加另一個全新 Claude 對話 |

## 2. 目標

網址加 `?house=1` 時，Site A 的兩棟展示建築換成改良版。不加時，遊戲和現在完全一樣。

參考程式：`specs/T-022-reference-house.js`（sha256 `41cdfb7d…27aa1`）。它只是**外觀**基準；§4.6 列出的寫法與效能問題必須改掉。

## 3. 範圍

**登錄前置（Claude 在登錄 PR 完成，Codex 不做）**
- 依 D-076／D-199／D-221 前例，在**全部 10 支** WE-03 外區鎖測試（`we03_a2`～`we03_e2`）放行 `T022-SITE-A-V2` 區塊：A2／B／C1／C2／C2B／C3 加進 `AUTHORIZED` 陣列；C4／D／E1／E2 加進各自的內聯 `strip()`。只放行此區塊，不改其他斷言；`we03_frozen_sections_check.mjs` 不變。登錄 PR 須證明放行後 10 支在 main 上仍通過，並另檢查 F1 測試是否也比對區塊外位元組。

**允許修改（Codex）**
- 新檔 `js/site-a-v2.js`
- `index.html`：**只能**在 `// === WE03E2-DESTINATION-READINESS END ===` 之後、緊接 `</script>` 之前，新增 `// === T022-SITE-A-V2 BEGIN ===`～`// === T022-SITE-A-V2 END ===` 區塊。區塊外一個位元組都不得改。
- 新檔 `tools/test/t022_site_a_v2_check.py`

**禁止**
- `WE03A2-DIAG` 區塊（含 `animate()` 與 `window.__VH`）、T-014B1／B2／B3 區塊與其 golden 雜湊、任何既有測試
- 物理、碰撞體、交通、存檔（`vh_save`）、傳送點、天空與光線、品質設定
- 新增圖片或模型檔、下載素材
- `sw.js` 與文件（Claude 在發布提交處理：`CACHE` 進版、`js/site-a-v2.js` 加入 `PRECACHE`、CI 接線）

## 4. 行為

1. 只有 `house` 參數等於字串 `1` 時才 `import('./js/site-a-v2.js')`。其他值或沒有參數時，不發出請求，也不在 `WORLD.showcaseSiteA` 新增任何欄位。
2. `?showcase=0` 優先：此時**連模組請求也不發出**。
3. 啟用時隱藏原四個建築 mesh（`buildingAShell`、`buildingARoof`、`buildingBShell`、`buildingBRoof`）與 `site.near.group`；街道與人行道 mesh 保留。原物件只隱藏、不刪除。
4. 佔地沿用 `footprints.buildingA`／`buildingB` 多邊形；Y 基準讀 `footprints.*.baseY`（目前為 0），不得寫死。建築構件最多外伸 2.5 m，且在 y < 4.8 m 的範圍不得進入車道（z −795 到 −785）。路燈懸臂與燈頭在 y ≥ 4.8 m 時可跨過車道邊緣。
5. 外觀內容（以參考程式為準）
   - A 公寓：內凹窗、窗框、陽台與花盆、冷氣、簷口、屋頂樓梯間與水塔、一樓店面、招牌、遮陽棚。
   - B 辦公樓：帷幕玻璃、直向鰭片、圓角、大廳雨遮、退縮頂樓、天線。
   - 街道：鋪面、行道樹、路燈、長椅、護柱、垃圾桶。
   - 玻璃以 shader 模擬室內與天空反射（interior mapping），不用即時反射。
6. 與參考程式的**必要差異**（逐項必改）
   1. **夜間更新**：不得自開 `requestAnimationFrame`，也不得改 `animate()`。安裝完成後串接 `scene.onBeforeRender`（保留並呼叫既有回呼），記住上次的 `night` 值，相同就不寫 uniform；安裝當下立即同步一次。
   2. **原子切換**：所有幾何、貼圖、材質建好並加入場景後，最後一步才隱藏原建築。建立途中失敗時，清除已建物件並維持原建築顯示。
   3. **不遍歷場景**：所有顯示／隱藏路徑（含參考程式的 `show(on)`）一律使用 `site.near?.group` 與 `site.meshes` 的直接參照。
   4. **可見性同步**：`?house=1` 時包裝 `site.setVisible`（不改 T-014B1～B3 原始碼），使 `setShowcaseSiteAVisible(false/true)` 同步控制新版群組，且開回時原建築與 Near group 仍保持隱藏，不得出現新舊重疊。
   5. **命名與批次**：群組命名 `showcase_site_a_v2`；群組與**每個子 mesh**（含鋪面、光暈）都設 `userData.noBatch = true`。兩片鋪面合併為一個 mesh。
   6. **冪等與狀態**：重複呼叫安裝不得重建。旗標開啟時才在 `WORLD.showcaseSiteA` 寫入 `v2State`（`'loading'`／`'ready'`／`'failed'`）與 `v2` 控制柄，供測試等待。
   7. **玻璃 shader**：以 `new THREE.ShaderMaterial({ precision: 'highp', ... })` 保證 highp；每片玻璃的 id 先 `floor(vSeed - kind * 1000.0 + 0.5)` 取整（或 WebGL2 用 `flat`），雜湊改用不會在大數或 FP16 下溢位的有界雜湊（先 `mod` 再運算）；`d == k.z`／`d == k.y` 改成 `<=` 比較；`atan(r.z, r.x)` 加近零保護。
   8. **陰影**：`castShadow` 只在 `PROFILE === 'DESKTOP'` 時為 true（比照現有樹木），`receiveShadow` 維持 true。
   9. **倒影通道**：`wall`／`metal` 保持合併、不拆出街道小物；只把 `signs`、`glow`、`spills` 三個 mesh 放到 `DETAIL_LAYER`（1），不進海面倒影。
   10. **光池**：`night <= 0.01` 時設 `visible = false`。
   11. **貼圖過濾**：`anisotropy` 改用 `showcaseFacadeAnisotropy()` 的值，不得寫死 8。
   12. **建立效能**：去除逐頂點的臨時陣列，合併後釋放暫存幾何（`.dispose()`），達到 §6 建立時間上限。
   13. 隨機變化維持固定種子，重新整理後畫面相同。
7. 模組載入或建立失敗時，原建築維持顯示，`v2State = 'failed'`，console 只記一次警告，遊戲不中斷。
8. 招牌店名改用以下 8 個明確虛構的名稱，不得自行增改：
   `CORAL CRUMB BAKERY`、`HERON & HARBOR BOOKS`、`MOONTIDE CAFE`、`SEAGRASS PHARMACY`、`VICE NORTHPOINT`、`PALMLEAF FLORIST`、`NEON TIDE RECORDS`、`SALT & STEEL BARBERS`。

## 5. 不做

- 不加碰撞體（和目前 Site A 相同）。
- 不推廣到其他街區。
- 不改預設值；改成預設開啟需另行批准。

## 6. 預算

量測條件見 §7.0。實作者須實測並在 PR 寫出數字，不得抄本表；超過任一上限就停下回報，不自行放寬。

| 項目 | 參考原型 | 上限 |
|---|---|---|
| 新增 mesh | 8（合併鋪面後 7） | ≤ 7 |
| 新增三角形（主通道） | 43,280 | ≤ 50,000 |
| 新增投影三角形，PHONE_LOW／TABLET_MED | 41,528 | **0** |
| 新增投影三角形，DESKTOP_HIGH | 41,528 | ≤ 45,000 |
| 固定鏡位 draw call 淨增（含陰影與倒影），每個 preset | +8～+14（桌機） | ≤ +18 |
| 新增貼圖 | 3 張 canvas | ≤ 3 張，含 mipmap ≤ 7 MB |
| 頂點緩衝 | 約 4.6 MB | ≤ 5 MB |
| 建立時間 | Node 實測中位數約 234 ms | ≤ 150 ms |
| 物理 body／shape，與 BASE 相同步驟相比 | 0 | 差 0 |

建立時間定義：真實 Chromium、DESKTOP_HIGH 模擬、從呼叫安裝函式到 `v2State = 'ready'`，含 canvas 繪製與幾何合併，不含網路下載；取 **5 次獨立頁面載入**的中位數，冪等短路的回傳不得計入樣本。

## 7. 測試

**7.0 量測條件**
- Preset：`DESKTOP_HIGH`、`TABLET_MED`、`PHONE_LOW`，比照 `t014b2_site_a_facade_check.py` 模擬顯卡與裝置，並斷言 `PROFILE + '_' + STATE.quality` 等於目標。
- 鏡位（固定三組）：街景 A `cam [-528, 6.0, -792] → look [-528, 5.5, -777]`；街景 B `cam [-494, 11.0, -786] → look [-475, 10.0, -807]`；俯視 `cam [-501, 24.0, -745] → look [-501, 8.0, -795]`。白天用天空 Preset 1，夜間用 Preset 3。
- 決定性：固定 `Math.random` 種子、暫停 `animate`、等候 PolyHaven 等非同步載入完成。
- Draw call：關閉 `renderer.info.autoReset`，單幀前後 `reset()`，分別計主通道、陰影、倒影；走 `composer` 的 preset 不得只讀最後一個通道。`composer` 未從 `window.__VH` 匯出：測試伺服器比照 `we03_a2_browser_check.py`，在記憶體中對 BASE 與 PR 做完全相同的 test-only 匯出，不改磁碟上的 `index.html`。
- 基準：以 `git show <BASE>:index.html` 與工作樹同一伺服器對照；腳本接受 `--base <SHA>`，CI 需 `fetch-depth: 0`。

**7.1 沒有參數（預設關閉）**：不請求 `js/site-a-v2.js`；場景物件數、可見 mesh 數、各通道 draw call 與三角形、`renderer.info.memory.geometries`／`textures`、`programs.length` 與基準相同；原四個 mesh 與 Near group `visible === true`；`WORLD.showcaseSiteA.v2` 不存在；無 console error 或 `pageerror`。
**7.2 `?house=1`**：等到 `v2State = 'ready'`；原四個 mesh 與 Near group 不可見；§6 各項不超限。
**7.3 `?house=1&showcase=0`**：不請求模組，兩套建築都看不到。
**7.4 `?house=0`、`?house=yes`**：結果同 7.1。
**7.5 失敗回退**：攔截模組請求、以及讓建立途中拋錯，兩種情況下原建築都顯示、`v2State = 'failed'`、沒有未捕捉例外。
**7.6 可見性同步**：`?house=1` 下 `setShowcaseSiteAVisible(false)` 再 `true`，只有新版可見，無重疊。
**7.7 玻璃 shader**：真實 Chromium 下編譯零警告零錯誤；白天與夜間玻璃取樣像素無 NaN、無整片全黑。
**7.8 截圖**：每個 preset 白天與夜間各一張固定鏡位圖。
**7.9 存檔與物理**：預先寫入含 `cash`、`owned`、`jumps`、`deliveries`、`upgrade`、`collectedCrates`、`rewardCooldowns`、`language` 的 `vh_save` fixture。BASE 與 PR 在同一 preset 下執行**完全相同的步驟**（載入完成 → 取樣 → 傳送到 Site A → 等到 `physicsWorld` body／shape 數連續 60 幀不變 → 取樣），無參數與 `?house=1` 各跑一次。每個取樣點，PR 的 body 數、shape 數與存檔位元組都必須和 BASE 相同。傳送前後數量會變是現有串流行為（Codex 在 main `1025315` 實測），不屬本任務，不要求傳送前後不變。
**7.10 變異測試**（用記憶體攔截或 HTTP 替換，不改磁碟）：拿掉開關判斷、拿掉隱藏四個 mesh、拿掉隱藏 Near group、把隱藏移到建立之前，各自都必須讓測試失敗。
**7.11 語法**：`node --check js/site-a-v2.js`。
**7.12**：既有 T-014B1／B2／B3 與全部 CI 原樣通過（外區鎖已在登錄 PR 放行新區塊）。

## 8. 驗收

1. Martin 批准本規格並授權；Claude 完成 §3 登錄前置。
2. Claude 審查對話獨立量測 §6 並跑 §7。
3. 發布後 Martin 在手機與平板開 `?house=1&fps=1`，在同一位置和不加 `house` 比較：平均幀率下降不超過 10%（超過時由 Martin 決定接受或退回）。
4. 外觀由 Martin 判定。通過不代表授權推廣到其他街區。

## 9. 已知風險

- 手機與平板尚未實測原型。
- 公寓拿掉了原版的頂層退縮，輪廓和樓高與原版不同。
- 鋪面高 0.19 m 但沒有碰撞體，角色腳部會略微沒入。
- 建立時間要從約 234 ms 降到 150 ms 以下，若做不到須停下回報。

## 10. v1.0 審查意見處理（Antigravity，VERDICT: REVISE）

| # | 意見 | 處理 |
|---|---|---|
| 1 | `index.html` 掛鉤會撞 WE-03 凍結區與外區鎖 | 採納：§3 專屬區塊、登錄前置放行；§4.6.1 改用 `scene.onBeforeRender` |
| 2 | 玻璃 shader 雜湊插值與 FP16 溢位 | 採納：§4.6.7 列為必改；§7.7 新增 |
| 3 | 陰影、倒影、anisotropy、建立時間 | 採納：§4.6.8～12；§6 拆開投影上限與建立時間定義 |
| 4 | 失敗回退、可見性、noBatch、冪等、`showcase=0` | 採納：§4.2、§4.6.2～6、§4.7；§7.5、§7.6 |
| 5 | 測試不具決定性、preset 名稱、`autoReset` | 採納：§7.0～7.11 |
| 6 | 路燈跨車道、`baseY`、店名 | 採納：§4.4；§4.8 改為明確虛構店名清單 |

**v1.1 覆審（Antigravity，VERDICT: APPROVE WITH CONDITIONS）**

| # | 條件 | 處理 |
|---|---|---|
| 1 | 外區鎖有 10 支，C4／D／E1／E2 用內聯 `strip()` | 採納：§3 改寫（Claude 已確認這 4 支沒有 `AUTHORIZED`） |
| 2 | 拆街道小物會推高 draw call | 採選項 A：§4.6.9；§6 mesh 上限改 ≤ 7 |
| 3 | 建立時間 5 次樣本會撞冪等短路 | 採納：§6 改為 5 次獨立頁面載入 |
| 4 | 鏡位未釘死、`composer` 未匯出 | 採納：§7.0 固定三組鏡位與記憶體匯出；§4.6.7 改用 `precision` 選項 |

## 11. v1.3 修正（2026-12-13）

Codex 依停工條件回報（Draft PR #365，0 檔案變更）：v1.2 §7.9 要求傳送前後物理數量不變，但未修改的 main 傳送到 Site A 時就會重載附近樹木碰撞體（DESKTOP_HIGH body 700→677、TABLET_MED 595→558、PHONE_LOW 564→527）。原意是「新版不增減物理」，因此 §6 與 §7.9 改為和 BASE 在相同步驟下比較，差值必須為 0。範圍、行為、預算其他項目都不變。
