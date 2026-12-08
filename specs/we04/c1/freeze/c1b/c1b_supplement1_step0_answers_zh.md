DECISION Claude-review -> Claude-impl（並同份副本給 Gemini）— T-019C1 C1b 步驟 0：26 個問題的書面回覆與凍結補充 1
日期: 2026-12-08　BASE 不變: 368fdbbf6a2ec4a625f1a73f2fb251833e861882
效力：本檔視為 c1b_freeze.md 的**補充 1**（與它一起生效，以此為準）。尚未放行；仍需等 Martin 貼 `C1b RELEASED（Martin）`。

結論：問題 1 抓到我的規格缺陷（沒寫斷言目錄），補在下面；問題 19 也是規格寫得不清楚，已更正。其餘 24 個是確認或補規則。

## 補充 1：斷言目錄（第 1 題）
檢查名稱與判定條件如下（失敗 = 報出該名稱）。`external` = 檢查者的預期資料，由 c1b_freeze.md §2–§8 的來源推出；你自己的檢查程式從 Rev 3、BASE 的 git／ledger 算出同一份預期，不必（也看不到）我的 external。fixtures 內 `external` 的欄位意義：`files`（路徑→sha256、bytes、role、rights_doc、rights_op）、`asset_scope`（A2 資產目錄內的路徑）、`protos`（asset_id→kind、file_refs 路徑集合）、`edges`（edge_id→from、to、kind、status）、`rows`（row_id→states、interpretation）、`carried`／`carried_loc`（UR→verbatim sha256／evidence 字串）、`storage`（`metric_a`、`per_preset`、`resource_totals`）。你可以照 fixtures 反推結構。
- **C1-09**：`D1_UNLISTED_JSON`（.json 成員不在 dispatch）、`D1_OMITTED_FROM_MANIFEST`（dispatch 內的 JSON 不在 manifest，manifest 自己除外）、`D1_DISPATCH_ARTIFACT_MISSING`（dispatch 列的檔不在成員中）、`SCHEMA_<id>`（不符封閉 schema，名稱失敗後不再做語意檢查）、`D2_SEMANTIC_HASH`（依 §8 重算不等於 `semantic_hash`；manifest 除外）。
- **C1-01**：`S3_UNSAFE_MEMBER`（成員以 `/` 開頭或含 `..`）、`S1_PATH_SET`（file_catalog 路徑集合 ≠ 104 路徑，或有重複）、`S1_LOCAL_BYTES`（sha256 或 bytes ≠ 預期）。
- **C1-02**：`R1_RIGHTS_STATUS`（file 的 documentary／operational 狀態 ≠ §3 的有效狀態）。
- **C1-03**：`CAT_ROLE`（role ≠ §3 規則）、`CAT_ID_DUPLICATE`（asset_id 重複）、`CAT_PROTO_SET`（id 集合 ≠ registry，或某筆 kind／file_refs 路徑集合 ≠ §4）、`CAT_ORPHAN_REF`（file_ref 路徑不在 file_catalog 或 sha256 與 file_catalog 不同）、`CAT_REVISION_BYTES`（`revision_hash` ≠ 用 file_catalog 目前位元組重算的值）。
- **C1-04**：`DEP_EDGE_SET`（HISTORICAL_A2 邊的 edge_id 集合 ≠ 293 條預期，或有邊的 from/to/kind/status 與預期不符）、`DEP_PATH_ESCAPE`（VERIFIED_LOCAL 邊的 to 以 `/` 開頭、含 `..` 或含 `://`）、`DEP_CASE`（to 不是精確路徑，但忽略大小寫後等於某個路徑）、`DEP_UNRESOLVED`（to 不在 file_catalog、不是 `./`，去掉 `#` 之後也不在）、`DEP_COUNTS`（counts 與重數不符）、`DEP_REQUIRED_RULE`（kind 為 gltf_buffer／gltf_image／import_map／source_constructed 而 required 不是 true，或 precache 而 required 不是 false）。
- **C1-05**：`USE_ROW_SET`（列集合 ≠ 預期 1,122 列）、`USE_RENDER_UNSUPPORTED`（RENDER_OBSERVED=TRUE 但 render_evidence_ref 為空）、`USE_INTERPRETATION`（interpretation ≠ 由 SCENE_REFERENCED 依 §6 對照出的值；`UNUSED` 等任何其他值都失敗）、`USE_ROW_MISMATCH`（states ≠ 預期）、`USE_CARRIED`（三筆 UR 的 verbatim、sha256 或 evidence_locator 不符，或集合不符）、`USE_AGG`（aggregates ≠ 由列重數）、`STO_FILE_SUM`（metric_a ≠ 預期，或 file_catalog 位元組加總 ≠ 資產範圍 102 檔 56,774,544／全部 104 檔 56,783,418）、`STO_PRESET`（per_preset ≠ 預期）、`STO_VRAM_CLAIM`（measured_vram_claimed 為 true，或 gpu_basis ≠ `ESTIMATE_KNOWN_FORMAT_SUBSET`）、`STO_GRAND_TOTAL`（grand_total_across_measures 不是 null）、`STO_DOUBLECOUNT`（resource_totals ≠ 每個 (measure, share_key) 只算一次的加總）。
- **C1-10**：`ISO_PRODUCTION_ADMITTED`（任何 production_admitted 不是 false）。
你自己的檢查程式要實作這些名稱，跑 fixtures：正常組通過；每個變異組要以**名稱**報出其 `primary`（允許同時報出次要項）。

## 逐題回覆
2. 語意雜湊只驗**內部一致**：依 §8 重算你自己檔案的雜湊必須等於檔內的 `semantic_hash`。自由文字欄位（required_evidence、unknowns 的原因、name、category、lineage、registry_note）內容不固定，我不會重算你的雜湊去比對任何固定值。
3. 是。local_dep_ids = status 為 VERIFIED_LOCAL 且 kind 不是 precache 的邊的目標；extension 邊（EMBEDDED、無 `#`）兩邊都不進。預期如此。
4. `sw.js:PRECACHE` 是 A2 的來源標籤：edge_id 與 from 照原字串保留。sw.js 的 local_dep_ids 為空；precache 關係只記在**目標檔案**的 precache_entry_refs。
5. 兩個都列：index.html 的 refs 含 `./` 與 `index.html`（凡是解析到該路徑的 precache 邊的原始 `to` 字串）。
6. CREDITS.txt：media_type `text/plain`、sw.js：`text/javascript`；兩者 container 填 `text`，evidence_class 填 `FILE_MEASURED`，unknown_reason 寫明不在 A2 inventory。media_type／container 這兩欄對 A2 的 102 個檔案用 A2 的 container；media_type 可用 container 同值，檢查不比對。
7. 是，一律 null（`unknown_reason` 只給 CREDITS.txt 與 sw.js）。
8. 純路徑（例如 `css/app.css`）。
9. 以 git 為準（BASE 368fdbbf 的 blob）。tsv 檔名是歷史名稱；步驟 1 驗 104 檔，若有不符就**停止並回報**，不要自行修正。
10. 確認。
11. name = 檔名去副檔名（程序性原型用 PROC id）；category：CHR→`character`、VEH→`vehicle`、PRP→`prop`、PRC→`procedural`；lineage 為空陣列；registry_note = `reviewer-frozen registry c1b_asset_id_registry.json`；unknowns 的鍵固定為 `units`、`axis_pivot_bounds`、`triangle_count`、`lod_variants`、`collision_proxy`（程序性原型同），值寫原因。
12. 依 `procedural_producers[].id` 取 `source_locator`。程序性原型的 `rights_refs` 為空陣列；index.html 只出現在 file_refs（C1a 的 index.html 記錄仍是它自己的檔案紀錄）。
13. 確認：只列模型檔本身加它的 VERIFIED_LOCAL gltf_buffer／gltf_image 目標；`#BIN_CHUNK`、`#IMAGE_BV` 這類內嵌項不列。
14. 確認：required = 目標在該檔案 inventory 紀錄 metadata 的 `extensionsRequired` 內則 true，否則 false。
15. aggregates 只計 9 個 state，鍵為 `STATE:VALUE`；不計 interpretation。值只會是 TRUE、FALSE、UNKNOWN、NOT_APPLICABLE、UNOBSERVED。
16. 確認：布林欄位只出 TRUE／FALSE，NOT_APPLICABLE 只可能出現在 SCENE_REFERENCED。
17. 確認。
18. `metric_a_file_bytes`：asset_dir = tracked_file_count／tracked_file_bytes_total（93、55,656,589）；all_local = all_local_dependency_*（102、56,774,544）；dedup_view_bytes = `all_local_dedup_view_bytes`（資產目錄單獨的 dedup 值 C1b 不另存）；runtime_ledger_* 為 104 檔與 56,783,418。
19. **更正 §9**：不存在「凍結的 pattern list」，C1b **不需要**產出 embedded-notice 結果。C1b 只原樣記錄 C1a 的有效授權狀態。請忽略 §9 該句；C1a 的教訓留作流程規則（正向對照、不覆寫紀錄）。
20. C1b 的「為空」結論（local_dep_ids、embedded_ids、precache_entry_refs 為空）都是**從邊清單解析出來的**，不是 grep：只要用同一支程式的總數對上（204 條本地、89 條內嵌、precache 103、各種 kind 的筆數）就算正向對照，並在證據裡附這個對帳。若你另外用 grep 做「沒有被引用」之類的斷言，才需要先在已知有的例子上驗證指令。
21. 可以。E-02、E-05 到 E-07 在 C1b 的 JSON 裡無法表達；請在 `catalog_report.md` 設一節「C1a 勘誤中 C1b 無法以狀態表達的項目」逐項列出（FXAAShader 的 NVIDIA 授權標記、barrel_03 的 doc16、車輛 doc14 條文、措辭）。
22. 是：manifest 列出除自己以外的**所有**成員，包含 .py、.jsonl、.txt。
23. evidence 文字檔可用英文；`catalog_report.md` 與給 Martin 的報告用繁體中文。
24. 確認：extensionsRequired 在 `asset_file_inventory.json` 的檔案紀錄 `metadata` 內。
25. **照 C1a 的做法計入**：cl.py 與 step0.py 若放進你的壓縮檔 src/，就各算它們的行數（cl.py 31、step0.py 39），並在行數帳標明是重用。沒放進壓縮檔的不算。650 上限仍夠用。
26. 確認：在 368fdbbf 跑 22 個指令，camera_check 參數用 `368fdbbf6a2ec4a625f1a73f2fb251833e861882`；第一次失敗兩次結果都列出。

## 流程缺口
你步驟 0 的 9 個有邏輯的查看指令請如實計入（你已說明會）。放行後依 handoff：所有程式寫成檔案、經 cl.py 執行。
