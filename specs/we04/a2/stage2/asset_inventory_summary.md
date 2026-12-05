# WE-04A2 Stage 2 Rev 2 — 既有資產與離線稽核總結（R04–R06，僅列事實）

- **執行基底**：`2549a5066fee52f8ed8a00b75237844fca501511`（零追蹤檔變更、零程式碼修改、無資產匯入或授權核准）。
- **R04 檔案清冊（雙總計）**：資產目錄（`models/textures/libs/icons`）`93` 檔、`55,656,589` B；含 `fonts/css/manifests/index.html` 全部本地相依共 `102` 檔、`56,774,544` B；`sw.js` `PRECACHE` `103` 項（`102` 實體檔 + `'./'`）；相依邊 `293` 條（`{'VERIFIED_LOCAL': 204, 'EMBEDDED': 89}`）。
- **R05 執行期資源、F1/F4 與 S2-A**：完成 11 presets + 2 次額外 `DESKTOP_MED` 重複獨立載入；`SCENE_REFERENCED` 明確區分 `True`（外部 `img.src`）與 `UNKNOWN`（GLB/glTF 無法無修補溯源）；`STREET_FIXTURES` 98 支街燈已關閉 Stage 1 F3。
- **R06 授權溯源（非法律核准）**：`{'NOT_APPLICABLE': 8, 'VERIFIED_DOCUMENTED': 83, 'UNKNOWN': 11}`，`C1` 阻斷缺口 `11` 項（`libs/draco/`、three.js 範例、Sketchfab 車模；`kenney_traffic.glb` 與 Orbitron/Rajdhani 字型已依 `CREDITS.txt` 歸類 `VERIFIED_DOCUMENTED`）。
- **R06 離線重載稽核（4 presets）**：`PHONE_LOW`=PASS (sw_ctrl=True, cached=103, CACHED_PRECACHE=102/102, fail_req=0)、`PHONE_MED`=PASS (sw_ctrl=True, cached=103, CACHED_PRECACHE=102/102, fail_req=0)、`TABLET_MED`=PASS (sw_ctrl=True, cached=103, CACHED_PRECACHE=102/102, fail_req=0)、`DESKTOP_HIGH`=PASS (sw_ctrl=True, cached=103, CACHED_PRECACHE=102/102, fail_req=0)
