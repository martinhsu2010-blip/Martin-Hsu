# WE-04A2 總結報告（R08，僅列事實、不含建議或核准）

- **執行基底**：`2549a5066fee52f8ed8a00b75237844fca501511`（零追蹤檔變更、零程式碼/getter 修補、無 PR）。
- **授權邊界聲明**：WE-04A2 通過僅授權**提案（PROPOSE）B1**，**不授權開啟 B1 PR**，亦**未選定**任何標準版面（canonical layout）、建築方案、資產匯入、CACHE 變更、預算提升或發布。

## (a) 繼承自 WE-04A1（D-123）之已知限制與紀錄
- WE-04A1 R04/R05 路網與保護區分析、負向控制（NC-A1-01..09）與外部原始壓縮檔（A2-C11：倉庫內標記為 `SOURCE_UNAVAILABLE`，僅保留 `specs/we04/a1/` 經 Claude 驗證之摘要）。
- A1 時代的預設（preset）覆蓋假設未經 11 實測驗證，本階段（A2）已補齊 11 實測且不將未實測預設視為等價。

## (b) WE-04A2 新實測證據（Stages 1 / 2 / 3）
- **Stage 1（檔 `we04a2_stage1_raw_evidence.tar.xz`，SHA-256 `74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded`）**：完成 33 次乾淨冷啟動（11 實際 presets × 3 重複，0 錯誤，0 WE-03 合成物件）；證實 `PHONE_LOW` vs `DESKTOP_HIGH` `CITY_INFILL` 有 `173` 筆同位異屬性（`height_m` 隨 preset 變化）及碰撞槽位命名耦合。
- **Stage 2（檔 `we04a2_stage2_raw_evidence.tar.xz`，SHA-256 `13d37314b11efae12b0af3d839c8dbeba1dce6f90175c5115c5e932bf80a0e85`）**：資產目錄 `93` 檔（`55,656,589` B）、含字型/CSS/manifest/HTML 全部本地相依 `102` 檔（`56,774,544` B），`PRECACHE` `103` 項（`102` 實體檔 + `'./'`）；`293` 條相依邊（`MISSING=0`）；`11` 筆 `UNKNOWN` 授權 C1 阻斷項（`libs/draco/`、5 筆 three.js 範例、3 筆 Sketchfab 車模）；`STREET_FIXTURES` 98 支街燈關閉 F3；4 presets 離線重載全數 `PASS`（`102/102 CACHED_PRECACHE`）。
- **Stage 3（R07 48 格無頭基準，依 2026-12-05 Martin 核准範疇修訂 `n=30`）**：`48/48 COMPLETE`、`0/48 INCONCLUSIVE`，總耗時 `11478.7 s`；`DrawCalls`/`Triangles` 為 `FULL_FRAME_ALL_PASSES`；`gpuTime`/`gcTime`/`refreshRate`/`VRAM`/`MEASURED_DEVICE` 為 `UNAVAILABLE`；未做任何裝置 FPS 或預算宣稱。
- **未決登記冊（`unresolved_register.json`）**：共 `23` 筆（`{'blocking_for:C1': 11, 'report_only': 5, 'blocking_for:B1': 2, 'blocking_for:B4_device_gate': 5}`）。
