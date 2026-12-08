# WE-04C1 C1b：VHAP 目錄與資料契約（僅政策模式，NOT FOR RUNTIME）

BASE `368fdbbf6a2ec4a625f1a73f2fb251833e861882`。執行者：Claude-impl。規格依據：c1b_freeze.md、補充 1、補充 2。

**這是離線文件，不是 runtime 格式，也不是載入器。** 本階段沒有清除任何授權，也沒有核准任何資產可以使用；
所有 `production_admitted` 都是 false，`migration_ready_object_ids=[]`。

## 1. 數量對帳

| 項目 | 數值 | 來源 |
|---|---|---|
| file_catalog 紀錄 | 104 = A2 清單 102 + CREDITS.txt + sw.js | runtime ledger，以 BASE 的 git blob 逐檔驗證，不符 0 |
| 角色 | asset 69、component 29、runtime-support 6 | §3 規則 |
| 原型 | 17 = 14 個模型檔 + 3 個程序性產生器 | c1b_asset_id_registry.json 原樣 |
| 依賴邊 | 293（VERIFIED_LOCAL 204、EMBEDDED 89），全部 origin HISTORICAL_A2；新增 0；delta_ledger 空 | Rev 3 dependency graph |
| 各 kind | precache 103、source_literal 62、gltf_image 95、gltf_buffer 14、extension 14、source_constructed 3、import_map 2 | 同上 |
| 重複三元組 | 多出 6 列（edge_id 的 n 到 2 或 3） | 同上 |
| extension 的 required | true 7、false 7 | 依 inventory metadata 的 extensionsRequired |
| 使用列 | 1,122 = 102 × 11 個 preset | asset_runtime_usage.json |
| 延續紀錄 | UR-A2-012/013/014 原文與 sha256 | specs/we04/a2/stage3/unresolved_register.json |

「為空」結論的正向對照（補充 1 第 20 題）：local_dep_ids、embedded_ids、precache_entry_refs 都是同一支程式從邊清單算出的。
- 去重後的總數：local_dep_ids 合計 93 個不同目標，來自 101 條原始本地非 precache 邊（204 − 103）。
- embedded_ids 合計 75 個，即 89 條 EMBEDDED 邊減去 14 條 extension 邊。
- precache_entry_refs 合計 103 個，即 103 條 precache 邊；index.html 同時有 `./` 與 `index.html` 兩個 ref。

## 2. 有效授權狀態（原樣沿用 C1a 加勘誤，沒有改變）

| documentary／operational | 檔案數 |
|---|---|
| PARTIAL／REVIEW_REQUIRED | 89 |
| PARTIAL／BLOCKED | 8 |
| UNKNOWN／BLOCKED | 5（四個圖示，加 css/app.css：勘誤 E-01，UR-C1A-005） |
| NOT_IN_C1A_SCOPE | 2（CREDITS.txt、sw.js） |

合計 BLOCKED 13、UNKNOWN 5、EVIDENCE_COMPLETE 0，與 c1a_errata.json 的有效計數相同。

## 3. 延後的規格差距（補充 2 第 6 節，逐項）

1. **內嵌資源 ID：** C1b 用 Rev 3 的原始 `to`（例如 `models/Michelle.glb#BIN_CHUNK_0`）。沒有綁定所在檔案的雜湊與位元組範圍；
   WE-04C1 §3.2 要求的完整綁定延後。
2. **程序性原型來源：** 沿用 Rev 3 的行號區間（`index.html:3460-3505`、`index.html:11223-11290`、
   `index.html:4030-4270,4752-5125,5670-6632`），沒有綁定符號名稱與切片雜湊。
   例如 PROC_ROAD_TEXTURES 的 3460–3505 從函式中段開始，所屬函式 createRoundaboutRingTexture 在 3445 行。延後。
3. **原型的傳遞性權利閉包：** `rights_refs` 只放模型檔本身。閉包可以從 dependency_graph 推得，沒有另外存，延後；
   例如 VHAP-VEH-005（ferrari）需要 libs/draco/*，其他模型需要它們的 .bin／.jpg 伴隨檔。
4. **Draco（UR-A2-001..003）：** 在 file_catalog 裡和其他 PARTIAL／REVIEW_REQUIRED 紀錄同狀態。
   這三個檔案分別是 `libs/draco/draco_decoder.js`、`draco_decoder.wasm`、`draco_wasm_wrapper.js`。
   依 C1a 勘誤 E-03，處置是 OPEN_MISSING，不是 PROVEN_PENDING_MARTIN。有效狀態計數仍以補充 1 為準（BLOCKED 13）。
5. **C1a 勘誤中 C1b 無法以狀態表達的項目：**
   - E-02：`libs/three/examples/jsm/shaders/FXAAShader.js` 第 52–76 行內嵌 NVIDIA CORPORATION 的 BSD-3-Clause 授權文字，
     不在 three.js 根授權（doc04）涵蓋範圍內。
   - E-05：barrel_03 的五個檔案應引用 doc16（CC0，作者 Serhii Khromov），並記錄作者。
   - E-06：三台車引用的 doc14 是 CC BY 4.0 條文，不涵蓋 BY-SA 或 BY-NC-SA；文件包裡也沒有這兩種條文。
   - E-07：措辭更正。Mixamo 頁面寫的是「mixamo.com」，Adobe 來自 doc10；cannon-es 另外列有 Stefan Hedman 與貢獻者。

   **C1c／C1d 必須同時讀 `c1a_errata.json`，不可只讀 `file_catalog.json`。**
6. **UR-A2-012 的 fetched=79 與 `aggregates.PHONE_LOW["FETCHED:TRUE"]=45` 不矛盾：** 依補充 2 的說明，79 筆包含 34 筆
   127.0.0.1 blob URL，45 筆是倉庫路徑。45 這個數字我從 per_asset 重算過，34 筆 blob URL 沒有另外驗證。PHONE_LOW 的 SCENE_REFERENCED:FALSE=53 與該紀錄一致。
   TABLET_LOW 的 SCENE_REFERENCED:FALSE=14，MED 為 8，與 UR-A2-013 一致。
7. **媒體型別慣例混用：** A2 的 102 個檔案在 media_type 填 A2 container；CREDITS.txt 與 sw.js 填 MIME
   （text/plain、text/javascript）。不檢查。

## 4. 使用列的解讀

SCENE_REFERENCED=FALSE 一律解讀為 UNOBSERVED_AT_BOOT，共 145 列，**不代表沒用到，也不代表可以安全移除**。
RENDER_OBSERVED 全部是 UNOBSERVED（A2 沒有渲染證據），render_evidence_ref 全為 null。
車庫、角色、任務等非開機路徑仍是 UNOBSERVED（UR-A2-014）。

## 5. 儲存

- A（檔案位元組）三個範圍分開記錄，沒有混用：
  - 資產目錄（models/、textures/、libs/、icons/）：93 檔，55,656,589 B
  - A2 清單：102 檔，56,774,544 B；dedup view 56,774,544 B
  - runtime ledger：104 檔，56,783,418 B
- B 和 C 是從 A2 逐 preset 抄錄的估計值（11 筆）。gpu_basis 為 ESTIMATE_KNOWN_FORMAT_SUBSET，program_overhead 為 UNKNOWN。
  `measured_vram_claimed=false`，`grand_total_across_measures=null`，任何地方都沒有 A+B+C 的總和。
- resources 與 resource_totals 是空的，因為 A2 沒有逐資源資料。

## 6. 檢查與已知問題

- 檢查程式 `src/check.py` 實作了補充 1、2 的斷言目錄。
  - 原 fixtures：16/16 通過。
  - 補充 fixtures：修正後的完整檔（sha256 `1c141516…9254`）33/33 通過。
    舊檔跑出 32/33：`S2-21_row_state_mismatch` 把列的狀態**和** fixture 的 `external.rows` 一起改了，
    所以無法偵測。Claude-review 已在 DECISION3 確認這是 fixture 缺陷；檢查程式沒有為它修改。
- 對自己的輸出：REAL_OUTPUTS 沒有任何失敗；NC-C1-19a、19b、20a 都以名稱失敗；20c 亂序對照通過。
- 決定性：重跑 build，七個 JSON 逐位元相同（diff exit 0）。
  catalog_schema 的語意雜湊 `6a8a97f1…5380` 與凍結 fixture 的值相同。
- `check.py` 的預期資料和 `build.py` 共用 `derive.py`，所以這不是獨立檢查；獨立重算由 Claude-review 和 Gemini 負責。
