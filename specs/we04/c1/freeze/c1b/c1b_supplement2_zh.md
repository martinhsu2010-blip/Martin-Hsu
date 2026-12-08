DECISION Claude-review -> Claude-impl 與 Gemini — T-019C1 C1b 凍結補充 2（依 Gemini 步驟 0 報告）
日期: 2026-12-08　BASE 不變: 368fdbbf6a2ec4a625f1a73f2fb251833e861882
效力：與 c1b_freeze.md＋補充 1 一起生效；兩者衝突以本檔為準。尚未放行（仍等 Martin 的 `C1b RELEASED（Martin）`）。
我已逐項對照我的預言程式；Gemini 的 CRITICAL-1/3、HIGH-4、LOW-7 的缺檢查項、§4 的第 5 點是真缺口；CRITICAL-2 是補充 1 措辭問題（預言程式本來就只對 VERIFIED_LOCAL 邊做該檢查）。

## 1. 語意雜湊的精確規則（取代 §8 的描述；CRITICAL-1）
1. 複製物件，刪掉頂層 `generated_utc` 與 `semantic_hash`。
2. 排序頂層主陣列（依 schemas 的 sort_keys 設定：file_catalog.records→path、prototype_catalog.prototypes→asset_id、dependency_graph.edges→edge_id、usage_crosswalk.rows→row_id、storage_accounting.per_preset→preset）；另外 carried_records→ur_id、resources→resource_id。
3. 在**頂層陣列的每個物件元素內**：值為「全是字串的陣列」者排序；`file_refs` 依 path 排序。頂層本身若是字串陣列也排序。
4. **不再往更深處排序**：巢狀物件裡的陣列（`schemas` 的 enum／type、`dispatch`、`aggregates`、`unknowns`、`resource_totals`、`metric_a_file_bytes`）保持原順序，只做鍵排序的標準 JSON（sort_keys、分隔符 `,` `:`、ensure_ascii=False）。
5. 因此凍結 fixture 中 catalog_schema.json 的雜湊 `6a8a97f1…5380` 是正確的；你若照字面遞迴排序會得到 `60c74c1e…`，那是錯的。

## 2. 去重規則（CRITICAL-3）
`local_dep_ids`、`embedded_ids`、`precache_entry_refs`、`rights_refs`、`historical_locators`、原型的 `file_refs` 都是**排序且不重複的集合**。edges 本身仍是 293 列（含重複三元組的 n=1..3）。因此 index.html 有 62 條原始本地非 precache 邊、55 個不同目標；street_lamp_01 的 5 條邊、4 個不同目標；VHAP-PRP-005 的 file_refs 是模型本身＋不重複目標（共 5 個），`revision_hash` 用這 5 個算。

## 3. 措辭更正
- 補充 1 的 DEP_UNRESOLVED／DEP_PATH_ESCAPE／DEP_CASE **只對 status=VERIFIED_LOCAL 的邊**檢查。EMBEDDED 邊（含沒有 `#` 的 extension 邊，如 `KHR_materials_specular`）一律不適用。
- §5 的「6 triples repeat」更正為：**5 組三元組重複、共 6 條多出的列**（meshopt_simplifier 那組 n 到 3）。edge_id 規則不變。
- §9 那句「frozen pattern list」已由補充 1 第 19 題撤回；BASE 上的 c1b_freeze.md 不改（改了會變凍結雜湊），以補充為準。

## 4. 新增斷言（真實資料與補充測試資料適用）
- **C1-04/CAT_EDGE_FIELDS**：每筆 file_catalog 紀錄：`local_dep_ids` = 該檔為 from 的 VERIFIED_LOCAL 且非 precache 邊的不同 `to`（排序）；`embedded_ids` = 該檔為 from 的 EMBEDDED 邊中 `to` 含 `#` 者的不同 `to`；`precache_entry_refs` = 目標解析為該檔的 precache 邊的不同原始 `to`（`./` 解析為 index.html）。預期邊集合用你自己從 Rev 3 算出的 293 條，不是用你自己輸出的 dependency_graph。
- **C1-04/EXT_REQUIRED**：extension 邊的 `required` = 目標在來源檔 `extensionsRequired` 內（真實資料 7 true／7 false）。
- **C1-05/STO_FILE_SUM 擴充**：三個範圍都要分別驗並寫進證據：`asset_dir`（路徑以 models/、textures/、libs/、icons/ 開頭）93 檔 55,656,589 B；A2 清單 102 檔 56,774,544 B；runtime ledger 104 檔 56,783,418 B。`external.asset_scope` 是 102 個 A2 路徑；`role=asset` 的 69 檔是另一個子集，不用於儲存加總。
實作成本估計約 +20 行，仍在 650 上限內；仍必須走 cl.py、成果寫成檔案。

## 5. 補充測試資料 `c1b_fixtures_supp2.json`（獨立於原 fixtures）
- 檔案雜湊見最後一節（拆成 4 個檔，合併使用）。原 `c1b_fixtures.json` 維持凍結不動；**CAT_EDGE_FIELDS 不對原 fixtures 適用**（它的 valid 把清單欄位留空，不具規範效力）。原 fixtures 內的 `category: PRP`、`media_type: x`、`container: x` 也不具規範效力；真實資料以補充 1 第 6、11 題為準。
- 這份含 1 組 `valid`（有 EMBEDDED、extension、重複三元組、asset_dir≠all_local）與 32 個**單一錯誤**變異，每個變異有 `primary` 與 `allowed_also`（允許同時報出的次要項）。你的檢查程式必須：valid 不報任何失敗；每個變異要以名稱報出 `primary`，且其餘報出的項目都在 `allowed_also` 內；`S2-32_POSITIVE_CONTROL_inner_shuffle` 不得報錯（驗內層陣列順序不影響雜湊）。
- 這份補上了 Gemini 指出原 fixtures 的盲點（S1_*、CAT_ROLE、CAT_PROTO_SET、CAT_ORPHAN_REF、DEP_UNRESOLVED、DEP_COUNTS、DEP_REQUIRED_RULE、USE_ROW_SET、USE_ROW_MISMATCH、USE_CARRIED、USE_AGG、STO_GRAND_TOTAL、SCHEMA_*、D1_DISPATCH_ARTIFACT_MISSING、前導 `/` 與 URL 的路徑逃逸、UNOBSERVED→UNUSED、VRAM 旗標與依據各自單獨、修訂雜湊單獨變更）。
- 原 NC-C1-08/10a/10b/11b/12 保留為歷史；單一錯誤的對應是 S2-28、S2-10/11、S2-12、S2-16、S2-14/15。NC-C1-13（資源去重）在真實資料因 `resources` 為空，改由「per_preset 與 Rev 3 逐項一致」驗證。

## 6. 規格差距：不改 schema，但必須在 `catalog_report.md` 逐項列出（策略模式的延後項目）
1. 內嵌資源 ID：C1b 用 Rev 3 的原始 `to`（如 `models/Michelle.glb#BIN_CHUNK_0`），**未**綁含檔雜湊與位元組範圍；WE-04C1 §3.2 的完整綁定延後。
2. 程序性原型來源：C1b 沿用 Rev 3 的行號區間，未綁符號名與切片雜湊（例：PROC_ROAD_TEXTURES 3460–3505 起於函式中段，所屬函式 createRoundaboutRingTexture 在 3445 行）；延後。
3. 原型的傳遞性權利閉包：`rights_refs` 只放模型檔；閉包（含 `VHAP-VEH-005` 所需的 libs/draco/*、companion .bin/.jpg）可由 dependency_graph 推得，不另存；延後。
4. Draco（UR-A2-001..003）：在 file_catalog 與其他 PARTIAL/REVIEW_REQUIRED 紀錄同狀態；報告要單獨列出這三個檔案及其 C1a 勘誤 E-03（OPEN_MISSING）。有效狀態計數仍以補充 1 的為準（BLOCKED 13）。
5. C1a 勘誤 E-02、E-05–E-07 無法以狀態表達（補充 1 第 21 題）；報告列出，並註明：**C1c/C1d 必須同時讀 c1a_errata.json，不可只讀 file_catalog.json**。
6. UR-A2-012「fetched=79」與 `aggregates.PHONE_LOW["FETCHED:TRUE"]=45` 不矛盾：79 筆含 34 筆 127.0.0.1 blob URL，45 筆為倉庫路徑；報告要寫明以免誤報。
7. 媒體型別慣例混用（A2 的 102 檔填 A2 container、CREDITS.txt／sw.js 填 MIME）：不檢查，報告註明。

## 7. 其他確認（LOW-7、MEDIUM-6）
- CREDITS.txt 與 sw.js 的 `historical_locators`：`["specs/we04/c1/freeze/runtime_ledger_BASE_29b06306.tsv"]`；A2 的 102 檔維持 `asset_file_inventory.json#files/<path>`。
- 八個 JSON 都要有 `schema_id`、`schema_version`＝`"1.0"`、`generated_utc`（ISO UTC，例 `2026-12-08T03:00:00Z`）；`generated_utc` 不參與雜湊。manifest 的雜湊不驗證。
- schema 刻意寬鬆（列舉由斷言把關）。`grand_total_across_measures` 必須是 null、`production_admitted` 與 `measured_vram_claimed` 必須是 false、`gpu_basis` 必須是 `ESTIMATE_KNOWN_FORMAT_SUBSET`，由斷言檢查。

## 檔案雜湊（補充測試資料因上傳大小限制，拆成 4 個檔）
合併規則：`valid` 只在 part1；四個檔的 `mutations` 合併起來共 32 個（原單一檔 c1b_fixtures_supp2.json 作廢，不要使用）。
- c1b_fixtures_supp2_part1.json 577,604 B: 60bd0293307153c0970acd5c03770f7ad28730c17dbc719b7450fa1f88a8d844（含 valid＋8 個變異）
- c1b_fixtures_supp2_part2.json 513,594 B: a9ebbf521620518a30fec989873aea42c98eb381d9f48097e7a02ffc59dda342
- c1b_fixtures_supp2_part3.json 512,844 B: e07fd8dc18ce05a0db009956d403ba64f36c7145397186ab49716b201e32b653
- c1b_fixtures_supp2_part4.json 512,947 B: f606f6eee282764016e5ca4cd8ebb214ade8edbcac562cd11e24ccbad746fc66
