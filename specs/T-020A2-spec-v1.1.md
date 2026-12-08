# T-020A2 Spec v1.1 — Suspension, Traction, Braking & Vehicle Stability
## 設計修訂 / conditional S1 scope proposal

- Project: VICE HORIZON VI
- Date: 2026-12-09 (Asia/Taipei)
- Design BASE: `f4bc44c5e1ee928c061d9355cc4cf88a9bc2ad3c`（本次取得的 origin/main）
- Parent: `specs/T-020-spec-v1.1.md`; D-171/D-172; G1/G2; COLLAB v3.8
- Existing task: T-020A2 registered D-176; T-020A2-S0 accepted D-178 / PR #264; T-020A2-S0b accepted D-180 / PR #267
- Predecessor: T-020A1 steering law NO_CHANGE, G05 accepted existing behaviour (D-175)
- Design owner: ChatGPT; Owner: Claude-review
- Implementer: Claude-impl / Claude Code (Martin-selected); cross-model reviewer: Gemini; independent reviewer: fresh Claude-review; device acceptance: Martin
- Risk: HIGH for physics counterfactuals and runtime changes; SMALL per isolated implementation boundary
- Status: REVISED DESIGN DRAFT / G0 RE-REVIEW PENDING / NO NEW AUTHORITY
- Proposed repository path: `specs/T-020A2-spec-v1.1.md`

## 0. 修訂效力、目標與範圍

本文件是 T-020A2 v1.0 的設計修訂，僅替換受新證據影響的缺口判定、候選方案、後續單元、候選驗收、預算及下一步。v1.0 其他有效規則、A2-C1..A2-C8、已接受的 S0/S0b 方法及 D-178/D-180 errata 繼續適用；不重新批准、重開或覆寫歷史 S0/S0b。若條件有衝突，由 G0 複審確認書面修訂，不能由實作者自行選擇較寬規則。

目標一：在現有虛擬遊戲中，找到能消除已觀察到的放開油門／方向後持續偏航、同時保留正常駕駛手感的最小玩家專用物理變更。目標二：將 MONSTER 直線服務煞車的抬頭／翻覆作獨立缺口處理。正常踩油門轉彎、原有 DRIFT 手煞車及角色隔離優先保護。煞車時放開方向的旋轉是另一個 G03 項目；可記錄同一後輪抓地邊界帶來的附帶改善，但不能據此宣稱服務煞車項目全部結案。

本文件提出下一步的條件式測試範圍，不凍結任何 S1 量值，不授權測試、scratch、程式修改、任務登記、PR、合併或發布。D-180 的 SCOPE_NEEDS_DESIGN 不代表 READY_FOR_IMPLEMENTATION。Claude-review 應先複審本修訂；Martin 作出明確取捨，再逐單元批准方法與放行。所有建議 ID、預算、數值均需正式核准。G1：使用完整 T-020 子任務編號；單獨 B2、C2、C3 只代表 WE-04 閘門。G2：不推定 Martin 額外同意。

## 1. 依據、實測結論與證據限制

主要檔案（上述 Design BASE）：
- `COLLAB.md`, `TASKS.md`, `DECISIONS.md`, `specs/T-020-spec-v1.1.md`。
- `specs/T-020A2-spec-v1.0.md`, `specs/T-020A2-g0-review-v1.0.md` (A2-C1..A2-C8)。
- `specs/T-020A2-s0-acceptance-v1.0.md`, `specs/T-020A2-s0b-acceptance-v1.0.md`。
- `tools/test/t020a2_s0_results/`, `tools/test/t020a2_s0b_results/`：兩個 oracle_report.json、proc1 的 P0/P2/P3 與 Q0/Q1/Q2/Q3/Q4/Q5 原始資料，以及 S0b collateral harness 的相關邏輯。保留所有 proc1..3 原始資料，後續執行前綁定完整 ledger。
- `index.html`：既有玩家分支約 8514、8536–8537、8578–8589、8596–8637；AI 8405–8468、警察 8673–8707、停放 8711–8716；進出車 9139–9175、teleportTo 9379–9401、resetTrafficBody 9922–9940、12706–12714 物理／更新順序。行號只是定位，不是授權。

D-178/D-180 記錄的共同 runtime SHA256 為 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`；CACHE `vh-2026-12-02-02`。S0 審查 HEAD `a99d99c4`（短 SHA）；S0b 審查 HEAD `5fd00164ea01a13e211d7bfc8736435524c2c2cb`。此次無新執行或 runtime hash 量測；Claude-review 須在後續方法凍結時重新核對實際 runtime、部署與 evidence hashes。

| 證據 | 結論及界限 |
|---|---|
| T-020A2-S0，25/25 原 T-020A1 affected rows | 延伸至 tR+2.2s 仍 LOCKED；MONSTER 245 km/h 例約 0.57 rad/s、側向速度約 −10.7 km/h，四輪滑行，實際前輪指令已回零（tZ 在釋放後約 0.2s 內）。現象已重現，轉向指令殘留不能解釋這些零指令列。 |
| S0 油門對照 | imposed neutral 31/216 鎖死；driven neutral 46/216 LOCKED + 7 MARGINAL；gas held 0/432 LOCKED。MONSTER 最高速數位輸入及六配置 driven p90/top reversal 具有遊戲可達性。部分搖桿輸入是 carry-over 或 synthetic；CAR 模式搖桿隱藏，不能將矩陣比例當玩家事件發生率。踩油門仍可能因實際速度下降而再獲驅動力，故 gas 與 brake=0 的純滑行不是等價實驗。 |
| S0b Q1 V_F3a/V_F3b | 待機 brakeForce=6 改 0，剩 8 LOCKED+1 MARGINAL；改 3，剩 26 LOCKED+1 MARGINAL。兩者均非完整修復。部分真正未旋轉的煞車列退化（2、1）。 |
| S0b Q2/Q3 | BASE 於測試斜坡守住 5°、8° 溜動；6→3 只守 2°、6→0 只守 0°。已量地形道路 polyline 最大 9.09°，不是所有匝道／高架道路最大坡度。6→0 於 40s coast-down 未達 5 km/h。BASE 原有坡度缺口不能被宣稱已修復。 |
| S0b V_F1a | 非手煞車時後輪 frictionSlip 3.1×1.25=3.875；104 個 LOCKED 與 7 個 MARGINAL neutral row groups 全部轉 RECOVERED，沒有 residual；coast-down 與 BASE 相同，neutral steady-turn 差在 0.4% 內，斜坡無退化。這是已測單一 counterfactual，不是正式 runtime profile，也沒有測條件式 gas/neutral/brake gate。 |
| S0b Q4 | 全時段非手煞車 ×1.25：gas-held yaw rate 最大降 9.158%，radius 最大增 17.815%；54 配對中分別 35、42 超過 5%。本次以 proc1 Q4 數值獨立重算這四項；未重跑模擬。 |
| S0b brake-on-release erratum | D-180 更正原 terminal class：74 個表面 R/M→L 列的 V_BASE 已旋轉約 180°（abs unwrapped release yaw>3 rad），不是真正非旋轉 baseline。V_F1a 沒有讓 20 個真正非旋轉列退化，修復 274 個 spin-outs；這不表示全部煞車列或 MONSTER pitch-over 已修復。用驗收更正後的判定重算，不使用未更正 raw oracle 標籤作結論。 |
| S0b Q5 | MONSTER straight_stop：三種 dt 在 100 km/h 全為 PITCH_UP（proc1 min up.y 約 0.261–0.288，min contact 0），140/top 全為 FLIP（up.y 約 −0.824 至 −0.998，min contact 0）。以 proc1 兩個 Q5 檔確認九列。此為物理 chassis 姿態而非 bodyPivot 視覺效果；成因尚未隔離。Q5 其他車及其他姿態仍須保留對照。 |

上述證據由既有兩位 reviewer 獨立重現；本輪 ChatGPT 僅閱讀與局部數值重算，未完整重算每一個 seed/process/raw row 或重新執行原始試驗。S0b oracle 的已記錄限制（Q4 及 Q3-F1a parity 未由該 oracle 重算、nominal substep control、sign/unit controls 共用 endpoint check、imposed arming delay 等）不能視為已解決。現象支持在放開油門的滑行狀態下存在自持四輪滑行；neutral brake 6 和軸向 traction 是相關邊界，但未證明唯一根因是煞車、摩擦係數、質量分配或任何單一物理參數。frictionSlip 是引擎參數，不是實測真實輪胎摩擦係數。S0/S0b 是無瀏覽器元件模擬，不是全遊戲或裝置 FPS 證據。

## 2. 非目標與不可改動項目

保留 v1.0 §4/§6 所有禁區；尤其：
- 不重開 T-020A1 steering law、死區、平滑率、轉向角或速度係數，G05 仍為已接受現狀，不順手清除舊 steering state。不改共用 INPUT、DOM、HUD、鏡頭。
- 不改資產、車型外觀、模型使用權、CREDITS.txt、sw.js、CACHE、存檔結構/鍵、WE-03 frozen sections、cannon-es 或其他依賴；不改世界、道路、碰撞、品質、人口與預算。不涉及 C1d、B2/B3、C2/C3 或 production migration。live ownership LEGACY、migration_ready_object_ids=[]。
- 不降低 vmax 或其他速度上限，不施加人工偏航／歸零角速度、位置、速度、姿態或新增強制回正；不以額外煞車、速度遮蔽或取消測試製造 PASS。現有 auto-upright 不改；測試中必須辨認其觸發，不能算自然恢復。
- 不改一般待機 brakeForce=6、正常 service brake=100、反向行駛、引擎、齒輪、nitro、升級倍率、handbrake=0.85、手煞車制動值或 DRIFT 條件；只有在未來 T-020A2c 獨立批准的 service-brake 單一邊界例外。不得借用此次修訂作為該例外。
- 一次只准一個已驗證物理參數家族；生命週期還原僅服務所選 profile，不能附帶重寫進出車、reset/teleport、角色或物理時序。現有流程若需新寫入點，必須單獨列出受保護範圍的修訂及 G0/Martin 審批。

## 3. 缺口登記（Master §5.6；替換受影響的 v1.0 §5 條目）

| ID | 既有行為 | 已證實／待驗證缺口 | 擬議變更（未批准） | 預期可量測改善 | 基線保護 |
|---|---|---|---|---|---|
| T-020A2-G01 | 玩家非手煞車後輪=3.1、待機 brake=6，轉向規律已存在 | DEMONSTRATED：零轉向指令後 neutral 104 L+7 M 群；×1.25 diagnostic 有效；根因未證明 | T-020A2-S0c 比較條件式後輪 profile 和倍數；通過後才可 T-020A2a | 111 個 affected groups 全 RECOVERED，無新 L/M，絕對 yaw/lateral band、速度未遮蔽，詳 §7 | gas-held Q4、coast/slope、DRIFT、shared/AI/police、T-020A1、speed envelope |
| T-020A2-G03-R | 原服務煞車與 handbrake 分支 | DEMONSTRATED：brake-on-release spin；D-180 corrected V_F1a 治 274、保護 20；非全部治癒 | 比較 neutral-only 與 neutral+service-brake 同一 rear-grip 家族；若殘留獨立列入 OPEN | 真正非旋轉 BASE 列 20/20 不退化；新增候選報告改善數及 residual，不以 terminal class 代替完整 heading | brake 命令、stop/reverse、MONSTER 姿態、DRIFT |
| T-020A2-G03-M | MONSTER 使用現有 chassis/wheel family 及一般 service brake | DEMONSTRATED：Q5 100 PITCH_UP、140/top FLIP，各 dt 一致；根因 UNVERIFIED | T-020A2-S0d 單因素制動邊界診斷；若成立，T-020A2c 或更小單元 | 6 個高速度/dt FLIP groups 不再翻覆、100 的嚴重抬頭降低、保護煞停距離 | 其他車、AI/police、neutral 6、reverse、handbrake、G01 已接受結果 |
| T-020A2-G02 | 既有 suspension/roll/damping | 尚未證明獨立懸吊參數需要更改 | 不排入 T-020A2b | NO_CHANGE 或 OPEN，依獨立證據 | 共用 suspension/chassis 全保持 |
| T-020A2-G04 | 共用 chassis mass/inertia/axle geometry | 靜態前後負重比例不足以解釋 MONSTER 特有問題；未證明必要變更 | 不排入 T-020A2d | NO_CHANGE 或 OPEN | 無 chassis/geometry 變更 |

T-020A2-G03-R 與 T-020A2-G03-M 是本修訂的缺口子標籤，不是已登記任務。保留 T-020A1 G05 既有 steering lifecycle disposition；新增 grip lifecycle 是不同問題。已證實的缺陷若沒有可接受修復，應 OPEN/BLOCKED 或由 Martin 明確接受現狀；不得以 NO_CHANGE 抹除證據。未證實缺口可建議 NO_CHANGE；缺資料=INCONCLUSIVE。

## 4. 最小後輪抓地設計選項

現有玩家分支順序：gas 優先於 brk；手煞車覆蓋後輪 grip=0.85（及既有 brake commands）；其他情況後輪 grip=3.1。前輪 grip 與共用 wheelOptions 不動。以下 profile 僅在精確 isPlayer predicate 成立的當前玩家車內選擇，並保持原始輸入及 service-brake 判定。沒有程式碼實作授權。

| 選項 | 作用 | 證據、優點及代價 | 影響分類 |
|---|---|---|---|
| O-A：全時段非手煞車 ×1.25 | 3.875，包括 gas/neutral/service brake/reverse | 已測 neutral 全恢復，但 gas steady turn 35/54、42/54 超出 5%；不推薦直接 S1。若 Martin 想接受這種轉彎變化，必須另立並事先審查駕駛手感取捨、調整閾值，不可事後放寬。 | PLAYER_ONLY 直接；SHARED lifecycle/AI/POLICE 必須驗證無洩漏；MISSION_DEPENDENT 間接 |
| O-B0：neutral-only | gas=false、brk=false、非手煞車時提高後輪 grip，gas held/reverse/service brake 回到 BASE | 最小直接對準 G01，不碰服務煞車；可能不能改善 G03-R。仍需測 gas 重踩及轉換，不能假定同一效果。 | PLAYER_ONLY；SHARED lifecycle 需隔離；AI/POLICE 無直接改動；MISSION_DEPENDENT 驗證 |
| O-B1：neutral + forward service-brake | O-B0 加上 gas=false、brk=true 且原程式實際進入 forwardSpeed>2 m/s 的 service-brake 分支；反向推進保持 3.1 | 可能兼顧 G03-R，仍為同一 grip 家族；可能改變煞車方向穩定、姿態、stop distance。不得因附帶改善忽略 MONSTER 翻覆。 | 同 O-B0，且 MISSION_DEPENDENT/制動路徑間接範圍較大 |
| O-C：較小倍數 | 在 O-B0/O-B1 使用 ×1.05..×1.20 | 尚無有效最低倍數證據；較小偏差可能降低手感及切換風險，但系統有 bistability，不能二分搜尋或假定單調。 | 同所選 O-B profile |
| O-D：加速度條件（此處指車速門檻，不是 acceleration assist） | 在已選 profile 加上 actual signed forward speed 的連續速度權重，僅前進啟用 | 限制低速、停車及倒車影響；額外自由度、跨門檻回正途中失效風險。未測，非必需前置；先測無速度門檻。 | PLAYER_ONLY；SHARED lifecycle/AI/POLICE 無新修改；MISSION_DEPENDENT 需驗證 |
| O-E：neutral brake 6→0/3 | 原 brake boundary | D-180 已反證有效性及 collateral，不列入本次 sweep 或 S1。斜坡問題另案。 | PLAYER_ONLY，MISSION_DEPENDENT 間接；不動 SHARED/AI/POLICE |
| O-F：接受現狀 / 不改 runtime | 記錄既有 yaw 缺口 | 無新回歸或開發成本；保留可達的鎖死。可選擇只收集資料、延期，或明確接受現狀。 | 所有分類不變 |

推薦 O-B0 優先、O-C 一併驗證；O-B1 作對照和可能的較廣同族替代。若兩者皆通過 G01 且 O-B1 無額外 collateral、明顯改善 G03-R，才呈 Martin 選擇是否擴大至服務煞車。優先最少狀態、最小有效倍數、最少寫入點；不以最大改善值單獨排序。O-D 只在需要保護低速／切換或前進/倒車隔離時才考慮。不得將 neutral-only 意味成 gas=false 就必然可以提升 reverse grip；O-B0 的負速度是否排除應凍結，本稿推薦先保持倒車/負前向速度 BASE，並把零速/近零、滑行過零與雙按鍵狀態列入測試。若實驗要求不設任何速度門檻，必須明確區分方向條件與額外速度帶。

### 4.1 邏輯優先序與過渡契約（概念規格，不是程式碼）

1. 非玩家角色：不啟用新 profile；必須消除本次新增的 grip residue，不得改原有 handbrake residue 或其他 BASE 行為。
2. 當前玩家手煞車：0.85，保持 rear brake 65、front brake 0、raw steerInput/speed/mission predicate 及 dt×360；任何速度/油門條件不可覆蓋。
3. 玩家非手煞車且 gas held：3.1，包含 gas+brk、vmax engine cut、加速、倒車中 gas 制動；不得用 engineForce=0 判定 neutral，因為 vmax cut 並非放開油門。
4. 玩家非手煞車且符合所選 O-B0/O-B1：使用單一已凍結倍數；其他狀態（含 reverse propulsion、未選擇的 service brake）3.1。所有 brake/engine command 本身保持 BASE。
5. 先以立即切換的最小策略驗證，對油門重踩、鬆開、雙按鍵、handbrake 開/關、service brake 到 reverse、停車、上下坡及方向改變逐一記錄。若有明顯瞬間偏航/震盪，STOP；平滑或遲滯是額外策略，不得自行加入。若另經批准測試，保持 gas held 與 handbrake 覆蓋及角色還原硬條件，不能讓過渡殘值在 gas 穩態中繼續生效。

### 4.2 速度條件（不預設必要）

第一輪不增加速度帶門檻，只依所選輸入/方向狀態。測 0、20、40、60、100、140、約162 km/h、p90/top（各車實際可達），reverse 約−20 km/h，以及實際減速穿越各帶；這是虛擬遊戲測試矩陣。不得只在 tR 的名義速度做分類。若無速度帶 profile 已通過，保留簡單設計。

若低速/邊界失敗或 Martin 要求縮限，另行 G0 凍結一個有限 speed-weight 篩選：候選前進 onset 60/100/140 km/h，從 onset 起在 +40 km/h 的區間平順到已選倍數，以下為 1.0；用 actual forward speed（不是 total magnitude 或 vmax）並驗證跨越門檻、急速減速、反向轉換。數值僅為候選測試範圍，不是實測有效門檻；沒有證據支持一個固定高速門檻。若 recovery 在降速穿越帶時重新 LOCKED/MARGINAL、速度遮蔽或 chatter，拒絕該變體。不得改原 T-020A1 speedFactor 或速度上限。禁止同時增加速度、yaw feedback、轉向、煞車等多個調整自由度；未選出倍數前不做速度帶組合爆炸。

## 5. 生命週期與共享類別隔離（Master §6）

### 5.1 已查到的時間邊界

`RealisticRaycastVehicle.update(dt)` 先檢查 visibility/frozen 再判斷 isPlayer（8500–8514）；後輪 profile 寫在 player branch。非玩家 AI/police/parked branches 不會普遍恢復後輪 grip。`toggleEnterExitCar()` 會令 `STATE.mode='FOOT'`、清空 `STATE.currentVehicle`；從 AI 車上車會把 `car.isAI=false`；舊 exit flow 沒有 rear grip restore。`teleportTo()` 會重設位置/速度/姿態，但本修訂禁止更改該流程。`resetTrafficBody()` 重設引擎/煞車/steering 等 wheel states，不可假定它會還原 frictionSlip。現有主迴圈先 `updateTrafficPhysics()`、`physicsWorld.step(...,3)`，之後才 `WORLD.vehicles.forEach(v=>v.update(dt))`。因此在下一次 non-player update 才還原不保證首個非玩家 physics substep 正確，visibility/frozen 早退也會跳過還原。

### 5.2 還原方案與可行性閘門

- L1：最小 profile ownership 還原。將新 rear-grip 修改標記為本次 player-only 覆蓋，僅記錄本次修改的輪值與車輛身分；於解除 ownership 的有效邊界、任何下一個非玩家 physics substep 之前，恢復該 BASE-equivalent 值並清除本次標記。只還原本次覆蓋，不全域將所有車後輪寫成 3.1，不改原 handbrake residue（如 BASE 在 handbrake exit 為 0.85，保持原對照）。在已證實本次覆蓋的 normal branch 中 BASE 值是 3.1；如有其他寫入者／初始值，須以實際 source and baseline paired traces 核實，不猜測。不得加入 save key。
- L2：若只能使用 non-player update 內的還原，必須證明第一次非玩家 physics step 前就已還原且所有 early-return 路徑覆蓋；目前 source ordering 不支持直接宣稱這可行，故不推薦作唯一保障。
- L3：如需要觸及受保護的進出車、reset/teleport、共用 lifecycle 或新的 pre-physics hook，Claude-review 先提出完整 writer/reader/ownership transition inventory、exact symbol/line allowlist、執行順序與回歸；另立 scope review/addendum，由 Martin 明確批准。只允許必要還原寫入點，不能改既有 entry/exit semantics。不得自行更動 frame loop、WE-03 區段、共享物理回呼順序。若需要新的通用機制，另立單元與行數上限，不可當成本文件的默認權限。
- L4：無法在所有 transition 保證本次覆蓋不洩漏，則 T-020A2a BLOCKED；Martin 可選擇不實作並接受現狀。不得以「玩家下車後車輛通常不移動」豁免。

S0c 必須先取得 role transition 的測試方法及可行性判定；元件模型若不能執行真實 `toggleEnterExitCar`，可驗證 profile timing 假說但不算 full-game lifecycle PASS。正式 S1 需真實 lifecycle/browser coverage。檢查：player→parked、同車 re-entry、A→B 切換、former AI→player→parked、player-controlled police→autonomous/parked、hidden/frozen/sleep、teleport/respawn/reset、失焦／取消／模式切換、handbrake exit、gas 重踩及無 substep/多 substep 幀。須在角色轉換前後和第一個物理 substep 消費點記錄 front/rear grip、標記與 identity；不可用測試 harness 自行還原掩蓋 runtime 缺口。無需修復既有 G05 steering residue。比對原有 handbrake residue 對照，禁止新增未授權的非玩家修正。

| 使用者分類 | 許可／保護 |
|---|---|
| PLAYER_ONLY | T-020A2a 僅 normal rear frictionSlip 及其必要、獨立核准的 ownership restore；T-020A2c 僅被批准的 MONSTER forward service brake 邊界；精確 current vehicle 判斷，玩家 POLICE archetype 仍屬玩家 |
| SHARED | constructor、chassis、wheelOptions、前輪 grip、suspension、geometry、lifecycle、physics step、visual synchronization 均唯讀；profile 所有權還原若需共用寫入點須另審 |
| AI_SPECIFIC | route AI、brake/engine/steering commands、traffic population、activation/recycle 完全不改；formerly AI 車不得洩漏新 grip |
| POLICE_SPECIFIC | 自主警車 chase/standby 完全不改；玩家所開警車的 profile 不得洩漏回自主分支 |
| MISSION_DEPENDENT | DRIFT 原始 steerInput threshold、speed/handbrake predicate、dt×360、0.85 完全相同；STUNT/airtime、delivery、race 等間接行為做回歸 |
| INPUT_SHARED / T-020A1 | INPUT、joystick visibility、G05、keyboard/touch handlers、steering law 及既有 dt/order 不改 |

直接參數與命令相等須在匹配輸入、狀態、速度與 dt 時檢查；由不同車輛運動引起的間接遊戲交互不是直接參數改動，但仍需端到端回歸與 Martin 驗收。

## 6. 階段與範圍凍結

### 6.1 T-020A2-S0c（提案：rear-grip design discrimination，test-only）

需要新增 Martin 批准的方法 addendum；不繼承 D-177/D-179 執行許可。runtime 0。既有 S0/S0b/T-020A1 scripts/results/traffic_harness.mjs 唯讀。使用 real player branch/cannon-es 的受控診斷；候選 override 必須在實際 player update 寫入後、下一次 physics step 前應用，記錄 arm timing、input state、每個 wheel 的有效值。不得修改 index.html；不能直接進入 S1。複製 helper 算行數，非零成本；只使用明確許可的新測試檔。

凍結 exact row manifest、archetype/config/seed、dt=1/60,1/30,0.05、imposed/driven、speed at release/approach、reachability、conditions、validity、substeps、independent oracle、expected positive/negative controls。三個 seed/三個 fresh process 起步，保留原 D-180 row groups 與各 seed/process 實體數，不能把 group count 當獨立玩家事件。Claude-review 與 Gemini 重現必要的相同 immutable candidate ledger；如需縮減非目標矩陣須在執行前列明理由與後續驗證，全部 known adverse rows 不可抽掉。

1. R0 parity：核對 runtime/cache ledger、S0/S0b accepted anchors（25 S0、75 S0b 或完整已凍結 Q0 anchors）、BASE ×1.0、全時段 ×1.25 V_F1a 診斷陽性。重現 corrected brake labels 與 Q4 對照，不能將新 profile 使用前的歷史診斷當其結果。對各 dt/vehicle 使用原接受的 row keys，並分開 baseline vs diagnostic。
2. R1 bounded screening：O-B0 與 O-B1 各測 ×1.05, ×1.10, ×1.15, ×1.20, ×1.25（3.255、3.410、3.565、3.720、3.875），共同 ×1.0=3.1 control；至少所有 111 affected neutral groups、digital-reachable rows、原 gas-held、正常 recovery controls、Q4 gas/neutral、真正非旋轉 brake 20 groups 和 corrected adverse brake set、MONSTER Q5 sentinel。不得假定單調，不盲目二分或無限搜尋。先淘汰未清除 adverse rows 或造成新退化者。若 10 variants 之完整執行量不適合既有方法/預算，先以凍結的 affected rows 與 parity controls 篩選，再做 R2；不得跳過失敗列或事後改 screening 門檻。
3. R2 confirmation：對至多兩個通過的候選（優先 O-B0 最小倍數；O-B1 若另有煞車改善）執行完整凍結矩陣：S0b Q1 P1/P2/P3a/P3b neutral/gas/brake（含正常對照、已知 perturbation basin）、Q2 slope、Q3 coast、Q4 corner、Q5 orientation（六配置、三 dt）、正反向、所有新 state transitions 與手煞車。S0b 已測 ×1.25 為上限而非最低有效值；不自動上探 >×1.25。不允許用某候選只通過 screening 就做 S1。
4. R3 speed gate（條件提案）：若 R2 無速度帶 profile 無法保護正常手感但已證實 G01 可恢復，才由 Martin 批准速度帶專項；在本稿 500 行上限內可行性尚未證實，若需額外試驗須新 addendum/獨立上限。每次只改 speed-weight，固定已選倍數和 state policy；重跑所有 G01、跨帶、Q4、coast/slope、brake、role controls。若沒有完全合格候選，SCOPE_NEEDS_DESIGN/BLOCKED，不擅自增加參數。
5. R4 lifecycle feasibility：以真實來源及成對 BASE trace 證明所有權還原契約可滿足；若需 protected lifecycle 授權，列出 exact minimal proposed scope，不直接寫 runtime。元件結果不能充當瀏覽器首 substep/裝置驗收。

交付：immutable manifest、每列 raw trace、corrected terminal/full-yaw classification、validity/substep mismatch、reachability、候選矩陣、per-cell noise、Q4/Q2/Q3/Q5 結果、role/lifecycle feasibility、可接受候選排序及失敗明細、獨立 oracle/控制結果、line ledger、提議 frozen values/thresholds 或 NO_CHANGE/ACCEPT_EXISTING/INCONCLUSIVE/BLOCKED。只提供證據和 scope 候選，不自己決定 S1。

### 6.2 T-020A2a（條件式 S1：單一後輪抓地力邊界）

只有 T-020A2-S0c 接受後，Claude-review 才能用獨立確認的 evidence 推薦唯一一個倍數、state policy、是否需要 speed band 與必要 restore contract。Martin 選擇，另審 implementation-ready revision/addendum，註冊並明示放行。首選 production allowlist 僅 player normal rear-grip writes 約 8628–8629 的實際語意範圍與必要 narrowly authorized profile bookkeeping。任何受保護 lifecycle 寫入點必須獨立審查；現稿不許可。若無可行 restore，STOP。T-020A2a 不改 brakeForce、handbrake 或其他物理家族。

S2：同 exact BASE/HEAD，重新驗證完整 S0c 選定矩陣、full-game lifecycle、所有保護與 performance gates；Gemini 與全新 Claude-review 對同 HEAD 各自 approve，CI green、Martin「合併」、Claude-review 另行發布後由 Martin 兩台裝置主觀與客觀驗收。無自動後續 release。若無 S1，僅記錄 NO_CHANGE/接受現狀/OPEN，不宣稱 S2 或發布。

### 6.3 T-020A2-S0d（提案：MONSTER service-brake test-only）

在 T-020A2a 已驗收或明確接受現狀後再提方法，使用當時的 exact BASE；如果後輪 profile 已改，必須重現 Q5，不能直接沿用舊 BASE 的煞車數值。Runtime 0。首先重新執行直線 Q5（六車、100/140/top、三 dt，補 20/40/60、可達最高速及轉向煞車對照，保留原列）；確認實際 chassis pitch/roll、up.y、接地、pitch angular velocity、前後輪 suspensionForce/length、engine/brake commands、實際速度、有效 substep、stop time/distance，辨認 auto-upright，不能用視覺抬頭作代替。原 Q5 定義：FLIP = up.y<0 或 contact_min=0 且單畫格 heading jump>3 rad；PITCH_UP = 未 FLIP 且接觸輪少於4 或 peak abs pitch>=0.1 rad。保留原 class，另新增物理 pitch/接觸及 recovery duration 指標；原 class 較廣，不將所有 PITCH_UP 一律宣稱為同樣嚴重。100 km/h 的 MONSTER 原始幅度明顯且曾失去全部接觸。

先由 G0 選擇一個隔離的 MONSTER 玩家 forward service-brake command magnitude 家族做診斷（候選虛擬遊戲引擎參數 100 control、90、80、70；未測且不代表真正成因）。只在原 forward service brake 分支、精確 current-player 且 MONSTER、無 handbrake 的情境；非 MONSTER、gas、neutral 6、reverse propulsion、DRIFT、所有其他參數不改。固定 accepted rear profile，不同步改 grip、suspension、mass、damping 或 brake distribution。若沒有兼顧姿態和煞停的候選，不硬上；可提單獨的 brake onset/axle distribution 或懸吊假說方法（各自獨立物理邊界、新審查、不得疊加未接受變體），或接受現狀。此次不選定上述替代策略，也不認定制動量就是翻覆根因。

### 6.4 T-020A2c（條件式 S1：MONSTER service-brake；必要時更小 T-020A2c1）

只有 T-020A2-S0d 證明單一可接受邊界後，才可凍結 S1；若單純 brake magnitude 有效且不退化 stop metrics，候選位置為 player branch 約 8605–8609，精確行範圍另審。只針對 MONSTER forward service-brake 及其必要 profile，其他車 brakeForce=100、neutral=6、reverse、handbrake 既有語意不動。T-020A2a 的回復證據與 G03-R 不得退化。若需其他邊界，另立獨立子單元。NO_CHANGE 或接受現狀仍為可選結案，不以降低最高速/重設姿態掩蓋。

T-020A2-G03-R 的殘留 brake-on-release spins 可在 T-020A2a 後記錄；若需再處理，提獨立 T-020A2c2 或另經確認的完整 ID，先審是否為相同物理邊界，不能把已確認 MONSTER pitch-over 和所有車的煞車旋轉混為一個 S1。T-020A2b/T-020A2d 不排入本批；T-020A3 及其後任何任務未授權。

## 7. 候選量化驗收（沿用 v1.0 §9，尚未凍結）

| Gate | 候選標準 |
|---|---|
| Y0 reproducibility | 所有 accepted anchors 重現；各有效 row 有完整 identity、原 tR、實際 tZ、速度/接觸、原始 traces、validity。不能因新參數令測試 INVALID 而消除 adverse row；缺失/mismatch 必須依事先凍結規則處理。 |
| Y1 G01 class | 原 104 LOCKED + 7 MARGINAL neutral groups 全部 RECOVERED，全部有效重複亦須通過；其餘正常 BASE neutral/gas 不新增 LOCKED/MARGINAL；原 432 gas cases 全列復驗。不能只報平均。 |
| Y2 絕對與相對 recovery | 依原 0.8/2.2s tR origin：候選 abs yaw rate at 0.8s<=0.15 rad/s、2.2s terminal 0.20s peak abs yaw<=0.05 rad/s、max abs body-local lateral speed<=2 km/h；target primary yaw metric >=50% reduction 與 >3N（針對實際 deficient continuous metric，不能以 near-zero 分母濫用），settling sustained within 2.2s。0.8s 和相對門檻尚不能從單純 RECOVERED class 推得 PASS；在 S1 前確認每個 applicable row 可行性。對原 MARGINAL 列以預先凍結的相應 deficient metric/absolute gate，若不適用 50% 則必須事前書面確認，不事後豁免。 |
| Y3 speed validity | matched actual speed at release；禁止新增 speed cap/人工減速。候選額外前向/總速度損失<=5%（原 v1.0 候選，凍結 denominator、near-zero floor、對應時間窗）；速度遮蔽、foreign collision、airborne、auto-upright 或 invalid geometry 不能算自然恢復。gas 的既有 speed-masked observations 獨立標記，不重解讀為純 coasting。 |
| Q4 gas steady turn | 六車×三 dt×60/100/140=54 原 group，氣門保持，3s digital-left、最後1s 統計；保留 mirrored right 補測。abs yaw rate 與 radius 及其他已凍結 non-target metrics，各 cell 變動<=5%（near-zero 用凍結 absolute floor）。gas profile grip 與 BASE 3.1 必須直接相等；fresh gas-held setup 期望命令及有效物理參數 parity。不能只用平均或降低 yaw 代表改善；在 lift→gas 後物理 history 可能不同，另做 transition 指標，不強求不同 trajectory bit-identical。 |
| Q4 neutral / ordinary handling | 同原 Q4 neutral、straight/slalom、低速及 reverse，非目標 yaw/radius/path/response degradation<=5%。S0b 的 neutral 0.4% 是既有證據，不是新 profile 已通過。gas/neutral 反覆切換不得有新增異常 oscillation/overshoot、翻覆或 unintended recovery；候選 transition peak/RMS 指標相對 matched BASE 非退化 5%，低值 floor 事前凍結。 |
| Q2 slope | 原 Q2 所有正負坡度、車與 dt：至少保留 BASE 的 5° HOLD，8° 的既有 ROLL 不變成更大退化；比較位移與速度（<=5% 差，near-zero floor 事先定義）、不得降低每列 steepest hold。9.09° 及未測匝道不宣稱修好。 |
| Q3 coast | 40s t_half/d_half/t_5kmh/d_40 及 terminal speed：可比較的非目標量<=5% 退化，BASE 能達標者不變成未達 5 km/h；以原實際 dt/quantization 和 threshold first crossing 評估。neutral brake=6 exact parity。 |
| BR G03-R | D-180 erratum 修正：保護原20個真正 non-spinning group 20/20，另保護所有新 BASE genuine non-spin controls；full unwrapped yaw 判定，原 74 terminal mislabels 不視為退化；報告 corrected spin cure count、residual、speed-masked、invalid。O-B0 不強制治癒既有所有 brake spins，但不得新增；O-B1 若主張附帶改善，需 class change 及 valid >3N/一畫格條件；不能宣稱必然治癒274。保護停止距離／時間<=5% 退化，reverse transition 及 brake commands 不改。 |
| Q5 MONSTER G03-M | T-020A2a 不新增或惡化任何 Q5 orientation defect，不把既有 FLIP 當新 bug；T-020A2c 候選目標：140/top 六個 dt groups 0 FLIP、100 三 groups 無 FLIP、peak abs chassis pitch 對已量嚴重抬頭至少降15% 且 >3N；每個原 FLIP group 無新失控/auto-upright 掩蓋、無全輪離地（若原有效 BASE/道路對照有合法接地短暫變化，事前凍結量測與允許範圍；平地直線不得靠離地避開翻覆）。提議三速度均消除因 service brake 的 0-contact 事件，並報告 min up.y/contact duration；必要時 G0 依原始資料確認更嚴格的姿態 band。其他車和已接受 rear profile 不退化。 |
| MONSTER stop | 100/140/top 原始同速、同方向、同 surface；凍結 stop criterion（避免把低於2m/s後 reverse 行駛混入）、stopping distance/time<=5% 退化，測實際平面路徑與 signed speed，翻覆的 BASE stop time/distance 若不可作可靠非退化參照，不以該無效分母判定 PASS；先建立可比較穩定 control 或由 G0 凍結 absolute braking constraint。不得接受以大幅失去制動能力換取不翻覆而未經 Martin 新決策。 |
| LC role restore | 本次新增 grip 覆蓋 0 非玩家 step 洩漏；首次非玩家 substep 前完成 BASE-equivalent restore，所有 transition trace 有證據。無前輪/共用/AI/警察/DRIFT 直接參數與命令改動。G05 保持已接受現狀。 |
| DRIFT | handbrake rear=0.85、brake command 與 raw mission predicate/increment exact parity；相同輸入及初始條件之 drift dynamics、任務、釋放過渡符合凍結 non-regression。 |

Q4 的 radius 由實際 forward speed / abs yaw 計算，signed/reverse 或近零 yaw 不應以無效比值強行比較；凍結有效域，保留無效標記並另量 path/heading。Q5 原 class 規則須保留以作歷史對照，新增 pitch metric 不取代原始 class。舊 v1.0 中尚未證實之懸吊／質量數值不進本輪 S1。每一欄都是 G0 候選，S0c/S0d evidence 後才凍結 exact rows、閾值、判定方法及全數 raw output。任何 relaxation 要事前書面審查與 Martin 決策，不可在 S1 看見 HEAD 失敗後放寬。

### 7.1 雜訊、分類與時間量化

沿用 v1.0：per metric/cell N = max(BASE within-process/across-fresh-process max−min spread incl. independent host, applicable measurement resolution floor)。S0 report 已見 yaw 類 floor 0.00001、lat/speed 0.001 的量化尺度，不能移植成所有新 Q4/Q5/transition 指標的 N；須事前以實際精度與重複 BASE 建立。聲稱 continuous 改善需 strictly >3N 並達絕對／相對 gate。若結果接近門檻且 noise 可能改變判定，INCONCLUSIVE，不自行放寬5%。分類 bistability 要保留 perturbation controls、逐列及全重複 class；不能用低 N 取代 basin sensitivity。Hard invariants、scope、命令值 exact parity 不用 noise waiver。

以 exact dt=1/60、1/30、1/20 s 及整數 frame index 表示時間，記錄 tR(input release) 與 tZ(actual front wheel neutral) 分別，原 0.8/2.2 endpoint 採 first sample at/after target，終段0.20s 規則照已接受方法且凍結 sampling rounding。不得用 .01667/.03333 的序列 key 作精確物理時間；時間改善同時需 Δt>=一個 control frame（16⅔、33⅓、50 ms）且 >3N。記錄 control clock vs actual physics substeps/sim time vs wall time。角色切換還原要求首個非玩家 physics substep 前，不可套用一個 control-frame 容忍而允許洩漏。若 HEAD/variant step schedule 與 BASE 不可比較，STEP_MISMATCH/INCONCLUSIVE，依凍結重跑規則，不刪失敗、不修改 cannon-es、不事後擴容；保留所有失敗及 digest。

## 8. 獨立驗證、裝置與保護

沿用 v1.0 §10–11、A2-C8。任何 S1（包括 MONSTER 或獨立 lifecycle production unit）前，Martin 需完成並由 Claude-review 接受 S26 Ultra PHONE_MED、Tab S11 TABLET_MED 的 `?fps=1` 實機基準；若使用既有證據須證明 runtime/cache、場景、preset 等完全適用並明確取得接受。後續 BASE runtime 若改動，須另確認/更新對應裝置基準。凍結 actual runtime deployment/cache、refresh、cap、orientation、resScale、postFX、route、vehicle、upgrade、time/weather、traffic、warmup/measurement windows；使用既有 HUD 所能支援的數值（avg FPS / lowest1sFps 等），至少完整 60s 視窗的候選方法，不能把 incomplete/interrupted 當 PASS。不得使用元件或 headless FPS 代替裝置。裝置平均 FPS 目標>=30，BASE 若不足，事前經審查和 Martin 批准相對基線標準；不改畫質或 FPS cap 製造改善。虛擬遊戲中的比較主觀驗收在兩台裝置分別記錄，不能代替客觀 gate。

Claude-review 每個 S1 需至少五組 matched real Cannon step-time pairs / preset（PHONE_LOW、DESKTOP_HIGH、PHONE_MED、TABLET_MED），每配置 median HEAD/BASE<=1.10 候選，actual renderer.info.render.calls 無增加、相同場景與相機；報告個別數值與 resource counts。元件模擬不提供 renderer/FPS gate。依 AGENTS、COLLAB、v1.0 §11 執行全數必要 regression：syntax、i18n、HUD、camera、traffic、collision、suburb、urban、WE-03 frozen integrity、T-020A1 steering law/LC、相關 S0/S0b evidence check、mission、save、offline/PWA、browser、required CI；exact inventory/arguments 另凍結。已接受的歷史 scripts/results 不能修改；回歸對照需使用 corrected metric 或新增獨立驗證，不可偷偷修改歷史 oracle。

Negative/positive controls：沿用 v1.0，補 profile wrong role、stale restore after first step、gas+brk priority/engine-cut 誤判、handbrake overwrite、逆向 propulsion 誤判、×1.25 diagnostic 誤標 BASE、threshold crossing relock、原 Q4/Q3-F1a parity 漏驗、full-yaw/terminal-class 假通過、near-zero radius denominator、Q5 FLIP 被 auto-upright 遮蔽、STEP_MISMATCH、missing rows/seed、錯誤 frame rounding、速度限制遮蔽。新 oracle 應直接由獨立 numeric traces 重算關鍵 Q4/Q2/Q3/Q5，修補已記錄 oracle coverage 限制，不只是重讀 stored verdict；正對照含 known locked/normal recovery、原 ×1.25 efficacy 和 gas collateral、MONSTER known FLIP。故障只在獨立測試 fixture，禁止注入正式 runtime。保留已凍結 acceptance predicates。

## 9. 行數上限與單元順序（修訂 v1.0 §12）

| 單元 | Runtime | Test/diagnostic | Combined | 90% STOP |
|---|---:|---:|---:|---|
| T-020A2-S0 (歷史已接受) | 0 | 500 | 500 | 已記錄歷史偏差；不繼承 |
| T-020A2-S0b (歷史已接受) | 0 | 500 | 500 | D-179 另加 envelope；不繼承 |
| T-020A2-S0c (新提案) | 0 | 500 (380+120) | 500 | 342/108/450 |
| T-020A2a S1 (條件式) | 120 | 350 (250+100) | 470 | 108/225/90/315/423 |
| T-020A2a S2 | 0 | 0 new authored | 0 | 不允許新增程式 |
| T-020A2-S0d (新提案) | 0 | 500 (350+150) | 500 | 315/135/450 |
| T-020A2c S1 或一個更小獨立單元 (條件式) | 120 | 350 (250+100) | 470 | 108/225/90/315/423 |
| 對應 S2 | 0 | 0 new authored | 0 | 不允許新增程式 |
| Reserve | 0 | 0 | 0 | 無 |

T-020A2-S0c 候選新檔：`tools/test/t020a2_s0c_profiles.mjs` <=380、`tools/test/t020a2_s0c_check.mjs` <=120；T-020A2-S0d 候選新檔：`tools/test/t020a2_s0d_monster.mjs` <=350、`tools/test/t020a2_s0d_check.mjs` <=150；各自新 results dir。名稱、資料格式、cap 可行性、行數算法、source allowlist 均須 method addendum 凍結；尚未確認 500 行可容納完整矩陣、獨立 oracle 和真實 lifecycle feasibility，不能用偷渡 helper 或縮掉必要控制處理。S1 保留 v1.0 每單元 index.html 120 + 新 scoped Node test 250 + browser/other 100 的框架；若不可容納，不可借用 S0c/S0d 行數，先重新審查拆分。S2 僅驗證，不是補程式的額外 allowance。若需額外 browser/lifecycle harness、speed-gate 測試或 protected restore unit，另提 cap/明確決策，不在此表自動放行。

原 v1.0 2380 planning ceiling、D-179 另核 500 的歷史決策保留；本次建議改為只排兩個可能的 S1，若上述兩個新測試階段與兩個 S1 都各獲批准，選定路徑的 cap 算式=500+500+500+470+500+470=2940（runtime 240、test 2700；歷史 cap 1000 已使用，不可重用）。這是需 Martin 新決策的 route-specific planning ceiling，不是整個舊 2380+500 的未用餘額，也不授權額外第3/4個 S1；新增子單元須另行重算。本次沒有要求任何 reserve 或追認超限。所有作者/inline/generated/copied executable source/attempts 依凍結算法計入，cap 跨同單元嘗試累計。達任一 90% checkpoint 必須 STOP，reviewer 書面允許繼續才可在既定 cap 內完成；未授權 cap 擴張不得執行，舊 D-178 偏差不繼承。

建議順序：T-020A2-S0c → G0 evidence review → Martin 選唯一 profile 或接受現狀 → 雙裝置基線 gate → T-020A2a S1 → T-020A2a S2/發布/驗收（若未實作則明確 disposition）→ T-020A2-S0d → Martin scope decision → T-020A2c 或更小單元 S1/S2。任何一步失敗不自動釋出下一步；可由 Martin 重新安排獨立 MONSTER 診斷，但不得同時執行兩個 code PR 或用混合 profile 作因果結論。

## 10. 風險、STOP、允許結論

| 風險或事件 | 必要處置 |
|---|---|
| 111 neutral groups 未全部恢復、出現新 L/M 或 speed-masked | 候選淘汰/FAIL；無合格 profile 則 SCOPE_NEEDS_DESIGN 或 BLOCKED，不改 speed cap、轉向或 yaw |
| Q4 gas 任一必要 cell 超過凍結 5%、neutral/reverse/DRIFT 或 brake/slope/coast 退化 | FAIL；不得平均掩蓋、事後改門檻；Martin 如需另選手感取捨，先新 G0/獨立決策 |
| throttle switching、速度帶穿越、煞車切入 reverse 有新異常 | FAIL 或 INCONCLUSIVE；STOP，另審設計，不自行加複雜 feedback |
| 首個非玩家 physics substep 仍有新 grip residue，或 shared lifecycle 修改超出範圍 | STOP/BLOCKED；獨立 lifecycle review，保留 G05 不動 |
| MONSTER flip 看似消失但 brake distance/time 明顯退化、速度較低、auto-upright 遮蔽或接觸無效 | FAIL/INCONCLUSIVE；不得混入 traction/geometry 調參 |
| 無法建立 matched steps、baseline noise/near-zero metric、invalid/incomplete traces、未修正 raw class | INCONCLUSIVE；依事先凍結方法修正/重跑，不能把資料缺失作 PASS |
| 達90% cap、範圍/受保護檔案或任一 invariant 違反、缺 reviewer/雙裝置基準/授權 | STOP；不得擴權、隱藏執行或修改歷史 evidence |

可交付：READY_FOR_SCOPE_REVIEW（只指向證據支持的候選，尚未 S1 授權）、NO_CHANGE（無值得改動的未證實缺口）、ACCEPT_EXISTING（已知缺口、Martin 明確接受現狀）、SCOPE_NEEDS_DESIGN、INCONCLUSIVE/BLOCKED、FAIL。不可用 NO_CHANGE 偽稱已修復；保留原有發現。兩輪 correction limit、同 HEAD 雙審查、CI、Martin 合併與驗收均保留。所有新執行均未授權。

## 11. Martin 決策（複審後逐項確認）

| ID | 決策選項 | 建議 |
|---|---|---|
| A2-D1 | A：S0c 比較 O-B0/O-B1 並篩選倍數；B：只測 neutral-only；C：接受現狀/暫停 | A；最終 S1 優先最小有效 neutral-only，不預選倍數 |
| A2-D2 | A：維持每個 Q4 gas cell 5% 且直接 grip parity；B：另審可接受全時段轉彎變化；C：不實作 | A；已知 ×1.25 全時段無法滿足候選5% |
| A2-D3 | A：先無額外速度帶，必要時再另審 O-D；B：預先批准獨立速度帶診斷範圍；C：不加入速度條件 | A；不預設門檻，不等於批准額外測試 |
| A2-D4 | A：要求零新增 grip residue，若需 protected lifecycle 改動另審；B：無法無洩漏則接受現狀 | A 為硬要求，不提供容許洩漏方案；B 是不實作選項 |
| A2-D5 | A：先 T-020A2a，再獨立 T-020A2-S0d/T-020A2c；B：先獨立 MONSTER 診斷；C：MONSTER 留 OPEN／接受現狀 | A；若重排需重新確認 BASE 與完整對照 |
| A2-D6 | A：批准新測試 cap 提案與兩 S1 planning ceiling，按單元另行放行；B：先只批准 S0c 方法審查，延後後續 cap；C：暫停 | B；減少未來假設；若選 A 仍不等於執行放行 |
| A2-D7 | 每次有 evidence 後選唯一候選與 exact freeze、或者 NO_CHANGE/ACCEPT_EXISTING/OPEN；兩台裝置基線與主觀驗收仍必要 | 不預選實作；只在 evidence 後決定 |

## 12. TASKS.md-ready status amendment (proposal only)

T-020A2 — Suspension, Traction, Braking & Vehicle Stability; HIGH risk, SMALL per isolated S1 boundary. Owner Claude-review; Design ChatGPT; Implementer Claude-impl; cross-model Gemini; fresh Claude-review; Martin device acceptance. S0 ACCEPTED D-178; S0b ACCEPTED D-180 (SCOPE_NEEDS_DESIGN). Proposed spec `specs/T-020A2-spec-v1.1.md` + existing v1.0/G0 A2-C1..A2-C8 + acceptance notes and errata. Next: read-only G0 re-review, Martin decisions, separately approved T-020A2-S0c method and release if selected. No S1 scope yet; T-020A2a conditional on profile/restore evidence, exact reviewed source allowlist, both accepted device baselines and separate release. T-020A2-S0d/T-020A2c only independently reviewed later. T-020A2b/T-020A2d deferred; no successor authorization. No runtime, asset, governance, CACHE, deployment or budget promotion change.

## 13. Draft disclosures

已讀指定規格、G0、驗收、index.html 相關範圍和兩份 results 目錄清單、oracle summaries、代表性 raw data；本輪只從 proc1 Q4 重算54組 gas-held差值與 Q5 MONSTER九列、查看 Q2 slope/Q3 sample/P1-P3 evidence，未逐一重算每個原始檔、seed 或 process。沒有重新執行模擬、實機測試、驗證新的 profile、建立新的 runtime hash 或修改 Repo。候選倍數、速度帶、MONSTER 診斷值、stage labels、caps、new test files 與新增量化門檻均為 ChatGPT 設計提案，非既有已測值或已批准結果。條件式 grip、第一個 physics substep 前 restore 的可行性、完整矩陣所需工作量、MONSTER 原因與可接受煞停取捨尚未證明，均為 G0/S0c/S0d blockers。所有原實測結論以 D-178/D-180 更正後驗收為準。

---

HANDOFF ChatGPT -> Claude-review

Task: T-020A2 Spec v1.1 — design revision / conditional S1 scope proposal (G0 re-review)
Base commit: f4bc44c5e1ee928c061d9355cc4cf88a9bc2ad3c
Read: COLLAB.md v3.8, TASKS.md, DECISIONS.md D-171..D-180, AGENTS.md, Master v1.1/G1/G2, T-020A2 spec v1.0 and A2-C1..C8, S0/S0b method and acceptance files, PR #264/#267, both result directories and oracle errata, index.html, this complete revision.
Context: S0/S0b accepted; D-180 SCOPE_NEEDS_DESIGN. Neutral brake 6 boundary refuted. Global normal rear grip x1.25 clears 111 neutral affected groups but violates Q4 5% gas cornering proposal; corrected brake evidence and MONSTER Q5 are separate findings. Martin requests Claude-impl + Gemini + fresh Claude-review, no execution authorization.
Deliverable: Read-only G0 re-review APPROVE / APPROVE WITH CONDITIONS / CHANGES REQUESTED. Confirm evidence/errata, exact candidate row matrix, feasible diagnostic caps, proposed state priority and speed bands, noise and class/one-frame definitions, Q4/Q5/coast/slope controls, first-non-player-substep restoration feasibility and any separately required protected lifecycle scope, isolated MONSTER unit and stop-distance comparator, device baseline gate, and G1/G2. Present A2-D1..D7 to Martin. If selected, prepare only a separately reviewed S0c method addendum; no execution until Martin explicitly approves/releases it. Do not freeze S1 or register proposed subunits from this handoff alone. Preserve all previous accepted evidence and restrictions.
SPEC: Complete `T-020A2-spec-v1.1.md` design revision above, read with v1.0 and binding review/acceptance conditions.
NOT AUTHORIZED: new measurement, scratch, S1/S2, code/PR/registration, asset or CREDITS.txt edits, sw.js/CACHE, save schema, WE-03 frozen sections, cannon-es, deployment, migration, budget promotion, T-020A3+ or C1d/B2/B3/C2/C3. No implementation authority.
