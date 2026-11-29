T-018B — Chunk Registry Spec v1.0

Project: VICE HORIZON VI

Series: WE-03 C+ Hybrid World Streaming Architecture

Author: ChatGPT

Status: DRAFT — Pending Claude G0 review and Martin final approval

Owner: Gemini

Implementer: Gemini / Antigravity Stage 3

Reviewer: Claude

Design reviewer: ChatGPT

Risk: HIGH

Volume: SMALL

Priority: P1

1. Baseline and authority

Repository: martinhsu2010-blip/Martin-Hsu

Design BASE:

9658ebf6aee42164f99b3802365bd386c5f242fa

Current CACHE:

vh-2026-11-29-01

Engineering BASE:

e8d5250fce0ea5f07f68840481cb95d2eca803fb

正式開工前由 Claude 重新確認完整 origin/main SHA。

若遊戲原始碼與量測基準不同，必須重新建立對應 baseline，不得直接沿用歷史數值作為驗收證據。

Required reading:

- COLLAB.md v3.6
- AGENTS.md
- TASKS.md
- DECISIONS.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/we03/a1_findings.md
- specs/we03/fixture_plan.json
- specs/we02/district_plan.json

Binding decisions:

D-013、D-021、D-026、D-027、D-065 至 D-074。

A1、A2 已完成驗收。

A2 的一組實機證據不代表其他八組實機矩陣已通過。

2. Implementer selection

Martin 依 D-071 選擇方案 B：Gemini。

選擇理由：

本任務雖屬 HIGH risk，但範圍集中於確定性空間索引、資料所有權與生命週期狀態契約，具有明確數學規則及獨立自動化測試條件。

使用 Gemini 可分散 Codex 的額度消耗。

本次改派僅限 T-018B。

不修改其他 WE-03 子任務的實作者，不放寬任何 Stage 3 閘門。

Claude 必須在 G0 進行測試完備性評估，確認 COLLAB §4.3 所有前置條件。

若無法建立可靠的獨立物理及渲染量測流程，Gemini 不得開工。

不得自行改派 Codex。

3. Objective

建立可供後續世界串流系統共用的 Chunk Registry。

交付：

1. 128 m 空間網格。
2. 確定性區塊 ID。
3. 唯一物件所有權。
4. 跨區塊 bounds 覆蓋索引。
5. 確定性空間查詢。
6. 視覺及碰撞狀態資料契約。
7. 生命週期狀態轉移驗證。
8. Generation token 與過期完成拒絕。
9. 未來 HLOD 父區塊推導。
10. 獨立回歸測試。

4. Non-goals

T-018B 不得：

- 啟用正式世界串流。
- 建立、載入或卸載正式建築。
- 遷移既有世界物件。
- 建立任何 Three.js Mesh。
- 建立或移除任何 physics body。
- 建立或移除 collision shape。
- 修改道路、地形、交通、車輛或任務。
- 實作 Asset Registry。
- 實作 LOD 控制器。
- 實作碰撞串流。
- 實作預測式載入。
- 實作快速旅行目的地準備。
- 實作 HLOD runtime。
- 修改 WE-01／WE-02 成品或裁定。
- 修改 A2 診斷功能。
- 新增正式地圖內容。

本任務不得提前實作 C1、C2、C3、C4、D、E1、E2。

5. File allowlist and size ceilings

允許修改：

- index.html
- tools/test/we03_b_chunk_registry_check.mjs（新增）
- tools/test/we03_b_browser_check.py（新增）

index.html：

新增及修改行數合計 ≤350。

測試程式：

兩個測試檔合計 ≤650 行。

650 行為本規格提出的新任務測試上限，須經 Claude G0 確認及 Martin 正式批准。

約180行 production change 時回報完整實作預估。

約450行測試程式時回報完整測試預估。

預估超過350／650行即 STOP。

不得以壓縮程式碼、刪除測試、合併無關邏輯規避上限。

禁止修改：

- sw.js
- manifest.webmanifest
- COLLAB.md
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- LOG.md
- specs/
- .github/
- tools/we01/
- tools/we02/
- tools/we03/
- 既有測試檔
- 任何二進位素材

不得新增 runtime JavaScript 檔案。

6. Runtime isolation

核心模組放置於 index.html 獨立區段：

WE03B-CHUNK-REGISTRY BEGIN

WE03B-CHUNK-REGISTRY END

Node 測試使用既有 section() 擷取方式。

本階段僅提供可建立獨立 registry instance 的核心模組。

正常遊戲：

- 不建立 registry instance。
- 不登記既有世界物件。
- 不新增逐幀呼叫。
- 不新增背景計時器。
- 不新增事件監聽器。
- 不執行合成 fixture。
- 不建立場景或物理物件。

允許在既有 __VH.we03 命名空間提供受控的測試工廠及純函式。

不得新增 URL fixture loader。

合成遊戲載入器屬於 C2。

不得覆寫既有 __VH.diag 或其他 debug API。

7. Coordinate system

世界座標：

X/Z 平面，單位公尺。

Grid origin：

(0, 0)。

Base chunk size：

128 × 128 m。

X/Z 索引：

cx = floor(x / 128)

cz = floor(z / 128)

區塊範圍採半開區間：

[cx × 128, (cx + 1) × 128)

[cz × 128, (cz + 1) × 128)

禁止使用截斷整數、向零取整或32位元位元運算替代 floor。

必須正確處理負座標及跨越原點的物件。

-0 必須正規化為0。

8. Chunk ID contract

建議標準格式：

L0:cx:cz

例如：

L0:0:0

L0:-1:0

L0:-2:-3

L0:1:2

ID 必須：

- 唯一。
- 可確定性重建。
- 不依賴載入順序。
- 不依賴 Math.random()。
- 不依賴時間戳。
- 不依賴畫質 preset。

禁止將相同區塊因畫質不同分配不同 ID。

無效或非有限座標必須明確拒絕。

所有衍生索引須為安全整數。

9. Object record contract

每個物件資料紀錄至少包含：

- object_id
- chunk_id
- prototype_id
- bounds
- visual_state
- collision_state
- resource_handles
- generation_token

bounds 採固定具名欄位：

minX、minZ、maxX、maxZ。

不得將 WE-02 的 bounds_internal 與 bounds_spec 順序混用。

未來垂直範圍可使用成對的 minY、maxY。

T-018B 不使用 Y 軸決定區塊所有權。

object_id 由呼叫端提供穩定的唯一識別碼。

正式規劃 fixture 使用 parcel_id。

不得由登記順序產生物件 ID。

prototype_id 僅為資料識別碼，不在本任務載入原型。

resource_handles 初始為空。

本任務不建立或 dispose 實際資源。

10. Unique ownership

依 C-S03：

物件唯一 owner chunk 為 X/Z bounds 中心點所在區塊。

centerX = (minX + maxX) / 2

centerZ = (minZ + maxZ) / 2

ownerCX = floor(centerX / 128)

ownerCZ = floor(centerZ / 128)

每個 object_id 必須：

- 僅有一筆 canonical record。
- 僅有一個 owner chunk。
- 在 owner index 中恰好出現一次。

重複 object_id 登記必須拒絕。

不得靜默覆蓋既有紀錄。

拒絕後 registry 原有內容須保持不變。

11. Coverage indexing

跨區塊物件須建立完整 X/Z bounds 覆蓋索引。

覆蓋 X 範圍：

floor(minX / 128)

至

ceil(maxX / 128) - 1

覆蓋 Z 範圍使用相同規則。

上緣恰好位於區塊邊界時，不得額外索引下一區塊。

例如：

bounds X = [-128, 128)

覆蓋 X index = -1、0。

bounds X = [-128, 0)

覆蓋 X index = -1。

coverage index 僅保存 object_id 引用。

不得複製完整物件紀錄。

不得因物件覆蓋四個區塊而建立四個實體。

物件刪除時必須移除全部 owner 及 coverage 引用。

不得殘留 dangling references。

12. Input validation and mutation safety

拒絕：

- NaN。
- Infinity。
- 非數值座標。
- 缺失 bounds。
- minX ≥ maxX。
- minZ ≥ maxZ。
- 空白或無效 object_id。
- 重複 object_id。
- 不安全的衍生整數索引。

零面積 bounds 不在本任務支援範圍。

建議每筆物件 coverage 上限為256個區塊。

建議每次範圍查詢最多涵蓋4,096個區塊。

超過上限明確拒絕，不得截斷或產生部分索引。

上述兩個防止異常輸入造成無界迴圈的上限須由 Claude G0 確認。

登記前完成所有輸入驗證。

失敗不得留下部分登記資料。

外部傳入 bounds 不得成為可修改 registry 內部狀態的直接引用。

公開查詢及 snapshot 不得暴露可直接修改內部 Map／Set 的引用。

13. Query contract

至少支援：

- 依 object_id 取得物件資料。
- 依 chunk_id 查詢 owner objects。
- 依 chunk_id 查詢 coverage objects。
- 依 X/Z AABB 查詢相交物件。
- 登記物件。
- 移除物件。
- 取得唯讀診斷 snapshot。

實際函式名稱由 Gemini 在不改變語意的前提下決定，PR 必須列出 API。

範圍查詢必須：

1. 找出相關 coverage chunks。
2. 收集 object_id。
3. 去除重複 ID。
4. 使用完整 bounds 進行精確 AABB 相交判斷。
5. 回傳確定性排序結果。

僅邊界接觸、沒有正面積重疊時，不算相交。

不得僅使用 owner chunk 或中心點判斷物件是否與查詢範圍相交。

查詢結果不得因物件登記順序改變。

不得在 animate 迴圈呼叫本階段查詢。

14. Determinism

相同輸入、seed、座標必須得到：

- 相同 object_id。
- 相同 owner chunk。
- 相同 coverage 集合。
- 相同父區塊 ID。
- 相同正規化查詢結果。

以不同登記順序建立 registry 時，空間索引的正規化結果必須相同。

生命週期歷史與 generation token 不屬於空間索引順序不變性比較。

不得依賴 Map／Set 插入順序作為輸出順序。

排序使用明確且固定的比較規則。

15. Visual lifecycle contract

視覺狀態：

UNLOADED

QUEUED

LOADING

READY

ACTIVE

EVICTING

FAILED

初始狀態：

UNLOADED。

主要合法轉移：

UNLOADED → QUEUED

QUEUED → LOADING

LOADING → READY

READY → ACTIVE

ACTIVE → EVICTING

EVICTING → UNLOADED

取消與失敗路徑：

QUEUED → UNLOADED

LOADING → UNLOADED

READY → UNLOADED

LOADING → FAILED

FAILED → QUEUED

FAILED → UNLOADED

所有未列出的狀態轉移一律拒絕。

重複載入請求不得重複建立 loading operation。

本任務僅實作狀態資料及驗證，不實作真正載入、卸載、重試計時器或資源釋放。

C3 負責真正的視覺生命週期。

C3 若需新增合法狀態轉移，須經自己的 spec 審查，不得預先擴權。

16. Collision state contract

碰撞狀態與 visual_state 獨立。

初始狀態：

UNLOADED。

預留狀態：

UNLOADED、QUEUED、LOADING、READY、ACTIVE、EVICTING、FAILED。

T-018B 不實作實際碰撞生命週期。

不得由 visual_state 自動推導 collision_state。

不得在視覺物件卸載時自動移除碰撞。

碰撞狀態的正式轉移、安全點及接觸保護由 T-018D 定義。

17. Generation token

每次新的有效載入世代必須有不同 generation token。

取消、卸載、失敗失效或移除物件後，舊世代不得重新生效。

同一 object_id 移除後重新登記，不得重用先前仍可能有延遲完成的 token。

建議使用 registry instance 內單調遞增的安全整數 token。

禁止 token 回繞造成 ABA 問題。

完成事件必須驗證：

- object_id 仍存在。
- token 與當前世代相同。
- 當前狀態允許該完成事件。

任何條件不符：

拒絕完成事件。

不得修改有效物件狀態。

不得使已卸載物件重新啟用。

本任務使用可注入的延遲完成測試事件，不新增真實網路載入或 Promise 排程系統。

18. Future HLOD data contract

Level 0：

128 m。

Level 1：

256 m。

Level 2：

512 m。

父區塊索引：

parentCX = floor(cx / 2)

parentCZ = floor(cz / 2)

範例：

L0:-1:-1 → L1:-1:-1

L0:-2:-2 → L1:-1:-1

L0:-3:3 → L1:-2:1

L0:1:1 → L1:0:0

預留資料欄位：

- parent_chunk_id
- hierarchy_level
- aggregate_bounds
- representation_type

父區塊 ID 僅透過純函式推導。

aggregate_bounds 及 representation_type 在本階段可為明確的未實作值。

不得建立完整 Quadtree。

不得建立 HLOD mesh、shader 或合併資產。

19. Diagnostics

在測試 instance 的 snapshot 提供：

- objectCount
- ownerChunkCount
- coverageChunkCount
- ownerReferenceCount
- coverageReferenceCount
- duplicateRegistrationRejected
- invalidTransitionRejected
- staleCompletionRejected

snapshot 不得修改 registry。

正常遊戲不執行統計更新。

不得修改 A2 FPS HUD。

不得增加新的畫面 UI。

20. WE-02 fixture

測試工具唯讀載入：

specs/we02/district_plan.json

使用 parcels 中57筆正式規劃地塊。

使用 parcel_id 作為 object_id。

使用 prototype_id 作為原型識別碼。

bounds_internal 格式：

[xmin, zmin, xmax, zmax]

必須轉換成 §9 的具名 bounds。

已由 ChatGPT 重新計算的 fixture 預期：

- 57個 canonical records。
- 57個 owner references。
- 16個不同 owner chunks。
- 34個跨區塊物件。
- 單一物件最多覆蓋4個區塊。

測試不得只檢查總數。

須逐筆與獨立數學 oracle 比較 owner 及 coverage。

所有 fixture 僅為空間資料。

不得將57筆規劃資料建立成遊戲內建築。

不得寫回 district_plan.json。

21. Automated acceptance gates

WS01 — Determinism

相同固定 seed 及輸入重跑至少3次。

至少5種確定性登記順序。

正規化空間索引及查詢結果一致。

WS02 — Spatial correctness

至少10,000筆有效合成 AABB。

每筆使用獨立 oracle 比較 owner 及 coverage。

錯誤 owner = 0。

錯誤 coverage = 0。

固定邊界向量必須包含：

-128.0001、-128、-3、-2、-1、0、127.9999、128。

另外包含：

-256、-256.0001、256、-0。

覆蓋：

負座標、原點、整數邊界、跨界、非整數座標。

WS03 — Unique ownership

使用全部57筆 WE-02 fixture。

另以至少1,000次固定 seed 範圍查詢，比較全表 brute-force AABB oracle。

重複 object_id = 0。

查詢漏失 = 0。

錯誤相交 = 0。

重複 canonical record = 0。

刪除後殘留索引 = 0。

本階段的重複生成測試為資料層契約。

真正 Mesh／body 生成的整合測試仍須由 C2/C3/D 完成。

WS04 — Lifecycle

至少1,000次固定 seed 合成生命週期事件。

獨立狀態轉移表作為 oracle。

非法狀態轉移成功次數 = 0。

重複請求造成新世代錯誤建立次數 = 0。

視覺狀態變更造成碰撞狀態變更次數 = 0。

WS05 — Stale completion

至少100次過期完成事件。

涵蓋：

- 載入取消。
- 卸載後完成。
- 重新請求後舊完成。
- 移除後完成。
- 相同 object_id 重新登記。
- 完成事件重複送達。

錯誤重新啟用 = 0。

本階段驗證 token 與狀態契約。

C3 仍須重測真實延遲載入流程。

WS25 — HLOD parent contract

至少1,000組正負索引。

驗證 L0 → L1 → L2。

驗證負奇數索引。

驗證大於32位元整數範圍但仍為安全整數的索引。

錯誤父區塊 = 0。

新增 HLOD runtime = 0。

22. Negative controls

至少包含以下12種獨立 mutation：

NC01：floor 改為 trunc。

NC02：負座標錯誤正規化。

NC03：coverage 上緣使用 floor(max / 128)。

NC04：owner 改用 bounds 最小角。

NC05：允許重複 object_id。

NC06：跨區塊查詢不去重。

NC07：範圍查詢只檢查 owner。

NC08：刪除後保留 coverage reference。

NC09：允許非法生命週期轉移。

NC10：不驗證 generation token。

NC11：移除後重新登記重用 token。

NC12：父區塊使用向零取整。

每個 mutation 必須觸發可辨識的目標 assertion。

環境錯誤、語法錯誤或測試工具崩潰不算有效負向控制。

測試不得使用 production helper 計算自己的 expected result。

23. Structural regression gates

BASE 與 PR 使用相同場景及配置。

正常模式：

- 新增 scene meshes = 0。
- 新增 draw calls = 0。
- 新增 rendered triangles = 0。
- 新增 geometries = 0。
- 新增 textures = 0。
- 新增 materials = 0。
- 新增 physics bodies = 0。
- 新增 collision shapes = 0。
- 新增 localStorage keys = 0。
- 新增網路依賴 = 0。
- 新增逐幀配置 = 0。
- 新增逐幀 registry 呼叫 = 0。

建立獨立 registry 測試 instance 後，場景及物理資源計數仍須不變。

不得將 renderer.info.memory 稱為實測 VRAM。

24. Claude independent verification

適用 COLLAB §4.3。

最低 preset：

PHONE_LOW、TABLET_MED、DESKTOP_HIGH。

固定地點：

CBD (-60, 0)

Suburbs (-1060, -238)

Headless viewport：

800 × 450。

固定 headless timeOfDay：

12:00、23:00。

每個場景使用新頁面並等待既有載入完成訊號。

固定 seed、相機、畫質、載入狀態及量測方法。

24.1 Rendering

至少20幀暖機，記錄120幀。

外部 harness 讀取 renderer.info。

整幀計數包含所有 render passes。

BASE 與 PR 使用一致的 autoReset 設定。

不得使用 B 模組自己的數值作為外部驗收 oracle。

先確認 BASE/BASE 場景內容可重現。

不得將不同場景物件組成的數值直接比較。

同一匹配場景：

draw calls delta = 0。

triangles delta = 0。

24.2 Physics

每個必要 preset 至少5組 BASE/BASE control。

至少5組 BASE/PR paired measurements。

每組：

900步暖機。

360步記錄。

physicsWorld.step(1/60, 1/60, 3)。

每組使用新 session，交替量測順序。

公布每組絕對時間、比率及中位數。

建議 T-018B 專屬物理回歸上限：

median(PR / BASE) ≤1.25。

此為待批准的任務回歸門檻，不是正式串流物理預算。

BASE/BASE control 中位數有效範圍：

1/1.10 至1.10。

若 control 不穩定，標記 INCONCLUSIVE。

不得以數量一致取代必要的獨立物理量測。

若無法取得有效物理量測，不得依本草案直接放行 Gemini PR。

由 Claude 在 G0 確認方法可行性；必要時提出獨立校準方案。

24.3 Frame time

Headless frame time 僅供報告。

不得當作實機 FPS。

沿用 N8 的量測有效性判定。

A1 歷史物理 self-control 在四個 preset 均為 INCONCLUSIVE，不能直接當作本任務已通過的 baseline。

25. Device acceptance and B4

A2 已依 D-074 驗收。

現有證據僅涵蓋：

S26 Ultra / PHONE_MED / CBD day。

其餘八組 PENDING_EVIDENCE。

本任務不得自行豁免 B4。

G0 必須確認：

1. B4 對純資料層 B 的適用範圍。
2. B 開工前是否必須補齊其餘八組。
3. B 發布後的實機驗收矩陣。
4. 所需的可重現 BASE／PR 比較方式。

建議先補足 Claude 認定為必要的 baseline cells，再開啟 Gemini PR。

若需要改變 D-070 的 B4 適用範圍，必須由 Martin 明確批准並正式記錄。

必要裝置：

S26 Ultra、Tab S11。

必要 preset：

PHONE_LOW、PHONE_MED、TABLET_MED。

使用 ?fps=1。

固定畫質及 fpsCap。

平均 FPS ≥ fpsCap ×0.97。

P95、P99、最低1秒 FPS 及長幀比例依既有治理分類報告。

不得自動升級預算分類。

26. Mandatory regression commands

執行 AGENTS.md 全部既有檢查。

python3 tools/test/syntax_check.py

python3 tools/test/i18n_check.py

node tools/test/i18n_check.mjs

node tools/test/hud_check.mjs

node tools/test/camera_check.mjs BASE_SHA

node tools/test/traffic_check.mjs

node tools/test/collision_check.mjs

node tools/test/suburb_check.mjs

node tools/test/urban_check.mjs

另外執行：

node tools/test/we03_a2_diagnostics_check.mjs

python3 tools/test/we03_a2_browser_check.py

node tools/test/we03_b_chunk_registry_check.mjs

python3 tools/test/we03_b_browser_check.py

python3 tools/test/pwatest.py

瀏覽器測試的實際環境及參數由 Claude 在 G0 確認。

既有 A2、WE-01、WE-02 CI 閘門不得放寬。

存檔相容性使用 BASE 產生的 vh_save fixture，在隔離 browser context 比較。

既有存檔不得因 B 發生變更。

27. CI and release

Gemini 不修改 CI。

Claude 負責：

- 將 B 的 Node 測試接入既有 CI。
- 瀏覽器測試使用既有 Playwright 1.55.0 方法。
- 確認 CI 實際執行新測試。
- 獨立執行非 CI 的效能量測。
- 核對 PWA 離線及存檔相容性。
- 合併後依 N10 更新 CACHE。
- 保持 PRECACHE 不變。

時間量測不得作為不穩定的 CI 硬閘門。

28. Risk controls

主要風險：

R01：負座標錯誤。

對應 WS02、NC01、NC02。

R02：邊界重複索引。

對應 WS02、NC03。

R03：跨區塊重複所有權或查詢漏失。

對應 WS03、NC04–NC08。

R04：非法生命週期轉移。

對應 WS04、NC09。

R05：過期非同步完成及 ABA。

對應 WS05、NC10–NC11。

R06：HLOD 父區塊錯誤。

對應 WS25、NC12。

R07：正常遊戲意外增加成本。

對應 §23、§24。

R08：既有功能、存檔及離線回歸。

對應 §26、§27。

R09：不可靠量測造成錯誤驗收。

對應 §24、§25。

29. Stop conditions

任何下列情況必須 STOP：

- 超出350／650行預估。
- 需要修改白名單外檔案。
- 需要修改現有世界生成。
- 需要修改 animate 或 physicsWorld.step。
- 需要修改 A2 診斷。
- 無法通過 Stage 3 前置條件。
- BASE/PR 比較不可重現。
- 出現無法解釋的效能超標。
- 無法維持唯一所有權。
- 負向控制無法抓到預期錯誤。
- B4 前置要求尚未解決。
- 另一個程式 PR 尚未關閉。
- 正式規格尚未批准及登記。

不得自行擴權、改派或放寬測試。

30. PR deliverables

Gemini PR 必須附上：

- 完整 BASE SHA。
- PR head SHA。
- 實際分支名稱。
- API contract。
- 修改檔案及行數。
- WS01–05、WS25 結果。
- NC01–NC12 結果。
- 57筆 fixture 驗證結果。
- 全部 AGENTS 回歸結果。
- 已執行及未執行測試。
- 效能量測原始結果。
- 尚未解決的限制。

不得將 NOT RUN 或 INCONCLUSIVE 報告為 PASS。

31. G0 review checklist

Claude 須確認：

B-G01：Gemini 改派符合 D-071。

B-G02：Stage 3 高風險測試完備性。

B-G03：BASE 及 CACHE 正確。

B-G04：128 m 網格及負座標。

B-G05：唯一所有權及 coverage。

B-G06：資料契約及輸入驗證。

B-G07：查詢去重及刪除完整性。

B-G08：生命週期狀態轉移。

B-G09：Generation token 與 ABA。

B-G10：HLOD 父區塊契約。

B-G11：57筆 WE-02 fixture。

B-G12：WS 與負向控制覆蓋率。

B-G13：正常遊戲零 registry instance。

B-G14：350／650行可行性。

B-G15：獨立渲染與物理量測。

B-G16：B4 適用範圍及缺失實機證據。

B-G17：離線、存檔及 CI。

B-G18：不提前實作後續子任務。

32. Approval and registration

本文件為 G0 草案。

Martin 已選擇 Gemini 作為本任務實作者。

該選擇不等於批准完整規格或授權開工。

Claude 須先完成 G0 審查，提出必要修正。

經 Martin 正式批准後：

- 更新 T-018B 實作者。
- 記錄改派理由。
- 登記正式 spec。
- 確認 D-013 分支保護。
- 確認 Stage 3 前置閘門。
- 確認唯一程式 PR 鎖。
- 確認最新完整 BASE SHA。

全部通過後，Gemini 才能開始。

T-018C1 及後續任務仍未授權。

WE-04..WE-09 仍未授權。

不批准任何新增正式串流效能預算。

END OF SPEC.