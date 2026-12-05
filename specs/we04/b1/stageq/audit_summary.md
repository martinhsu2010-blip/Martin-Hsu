NOT_FOR_RUNTIME

階段結果：BLOCKED。這是 Codex 的 Stage Q 候選證據包，等待 Claude 審查；不是獨立驗證、gate PASS、contract freeze 或 readiness 宣告。

原始 archive 的大小、SHA-256、內部 manifest，以及 11 presets × 3 次的 33 份 LOAD 均經本次建置核對。BASE runtime 與歷史 A2 blob 位元組一致；未修改 repo 的 tracked files。

從 33 份 raw LOAD 重算 55 個無序 preset 配對（每組三個同序 run）。PHONE_LOW／DESKTOP_HIGH 的 CITY_INFILL 為 226 matched = 53 SAME + 173 differing；height_m 172、semantic_type 5；CHANGED 2、PRESET_ONLY 548/326。原市區與郊區分開列示。所有 match key 只作候選，沒有確認身份或選定數值。

173 組衝突各有同一套八類 metrics；H-A 分別列出全部 11 個 preset authority，H-B/H-C/C-A/C-B/C-C、兩題 OTHER/DEFER 各保留資料列。未指定規則的 H-B/OTHER 為 NOT_EVALUABLE；null 不等於 0，aggregate 附已知與未知分母。比較 payload bytes 只量測這份證據格式，不是 future definition/runtime cost。所有碰撞 ownership、缺乏 producer linkage 的 shape/height、完整 protection/gameplay membership 仍未解。

NC-B1-01..20 提供隔離的控制資料、變動欄位、來源與具體 named assertion，未執行 Stage V。NC03/14 隔離 TEST_FIXTURE；NC04 從 roof visual_ref 新增錯誤邏輯列；NC11/12/13 使用衍生 TEST_FIXTURE membership/ownership。NC20 必須由 Claude 使用其事先持有的獨立 ledger，不能用此包自證。

尚未解決：Q1/Q2/Q3、DISC-01..05、完整 25 項 UR-A2（逐項在 decision_register.json）、A1 R04/R05、NC-A1-07/08/09；A1 raw archive 不在交付輸入。Q3 OPEN 排除 district/protection contract/mapping freeze，既有保護遮罩及路網限制保留，沒有 clearance。

交付稽核限制：早期一次性 extraction/inspection 命令未完整保存，因此無法認證整個 Stage Q authored source 總行數或列出完整探索命令逐字紀錄。input_manifest 列出可重現建置的實際 argv、精確 retained source 行數及缺項；此缺項保持 OPEN，不宣稱符合完整 line-budget gate。沒有以估計值代替精確計數。

未執行：Stage D/V、canonical layout 選擇、policy 裁定、runtime/live instrumentation、效能量測、B2/B3/C1、PR、commit、docs 修改、CACHE/release。Martin 決策 ID 全為 null。

HANDOFF Codex -> Claude
請先驗 archive 外部 SHA 與 audit_manifest；本包為 BLOCKED 候選證據，需審查資料完整性、NC control 可構造性及未完整保存的命令／行數稽核問題。不要視為 Stage Q PASS。
