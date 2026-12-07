# HANDOFF Claude-review -> Claude-impl (T-019B1.6 P1, scratch-only, 不開 PR)

你是 **Claude-impl**，只做 T-019B1.6 的 **P1**。依 `AGENTS.md` Claude implementer 章節；本任務**不開 PR、不合併、不動 sw.js/docs/specs/既有測試**。
Spec：`specs/WE-04B1.6-spec-v1.1.md`（sha256 f9d394ff89bbfbd9e0cf840e40514f33849ce67e75e56e0c7b1da4e7dfa957ed）；
凍結資料在 `specs/we04/b1_6/`（`freeze/`、`frozen_schema_ids.json`、`freeze_env_calibration.md`、`freeze_P1_line_estimate.md`）。

## 精確 BASE
- main = `{{BASE_MAIN_SHA}}`；`index.html` sha256 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`，
  `sw.js` `d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329`，CACHE `vh-2026-12-02-02`。
- runtime 帳本 104 檔，`freeze/runtime_ledger_BASE_b265efcb.tsv`（sha256 7d6b3cc228b27ff103073a511c576c06b1eecba7eec07c90b5065d5700ebce5f）。
  執行前後各重算一次；不符就 STOP。
- 工作目錄用乾淨唯讀 checkout；`git status` 必須全程無 tracked 變更。

## 輸入（Martin 會上傳，先驗 sha256 與大小再讀）
A2 `74c9e970…c18ded` 1,012,304 B；Q `a3ec46a6…aabb8` 4,106,176 B；D rev2 `8cc9c039…35ad` 14,641,856 B；V rev2 `fe533575…10152` 649,344 B；
B1.5 P1 `7dc0f58b…129e3` 47,876 B（完整 hash 見 spec §2.1）。逐一驗 xz、每個 member、內部 manifest。

## 你要做的（P1 範圍，只有這些）
1. 從 B1.5 P1 證據重建 12 個 CITY_ORIGINAL key 與 33 次載入對應表（歷史索引只是提示，不是 ID）。
2. 用 `freeze/apply_obs.py BASE_index.html OUT_index.html` 在 scratch 副本套上凍結的 9 個觀察補丁（共 27 行，每行以 `//@@OBS-<id>` 結尾）；
   記錄 diff 與 hash，用 `freeze/strip_obs.py` 還原並證明等於 BASE hash。**不得新增、移動或修改插入點（上限 12，已用 9）。**
3. 寫 harness（只用 import 重用 `tools/test/we03_e2_browser_check.py` 的 DEVICES、GPU_SPOOF、READY、serve()；**禁用** FREEZE、run()、SAVE_FIXTURE、main()）：
   環境文字、終止條件、有效 preset 指紋一律照 `freeze/env_frozen.json`；DESKTOP_* 才加 spoof，兩個 arm 用同一份位元組。
4. 跑 PHONE_LOW 與 DESKTOP_HIGH 各 3 對（對照組+觀察組，U/I、I/U、U/I 輪替，每次冷啟動新 context）＝12 次載入；
   每次記錄：有效 preset 指紋、終止條件結果、世界靜態指紋（兩 arm）、觀察事件（觀察組）、12 個候選的查詢結果。
5. 第一個 seed（排序最小的 key：`["CITY_ORIGINAL","city_original_building",-60000,420000,0,"45cc1f60b3fc54db",0]`）做完整的視覺與碰撞觀察路徑追蹤；
   做不到就 STOP，不要猜。
6. 輸出 JSON 一律符合 `frozen_schema_ids.json` 的封閉 dispatch；寫 `gate_report`（R01–R04 的 PASS/FAIL/BLOCKED/INCONCLUSIVE/NOT_RUN，附證據）與 `unresolved_register`。
7. 打包 `we04b16_p1_NOT_FOR_RUNTIME.tar.xz`（manifest 在最前面，列每個 member 的大小與 SHA；**不放** playable index.html、不放 runtime 二進位）。
   給 Martin 的是**手機能開的 HTML 下載頁**，每頁 < 1 MB（壓縮檔超過約 700,000 B 就預先分成編號 chunk，附 master manifest），標示大小與 SHA，下載後位元組必須相同。

## 硬規則（違反＝記入結果）
- 行數：P1 上限 **500 行**（正規化後的實體行，含註解與空行，每行 ≤120 字元、不可用分號串接陳述式，補丁 27 行也算）。到 450 行要回報，到 500 行就 STOP（EARLY_STOP 是有效的負面結果）。
  用 `freeze/line_count.py` 自檢；Claude-review 會用同一個工具重算。可重用 B1 Stage V `package.py`（sha256 前綴 c47b5bb4f289），需先驗介面與位元組一致才算 0 行。
- 每一個指令（含失敗、含行內程式）**單獨一個指令、不用 `;` 串接**，完整記入 `command_log`。
- 不重試到過、不調整門檻、不補數；缺什麼就標 BLOCKED/INCONCLUSIVE。
- 不寫真實存檔、不改任何 tracked 檔、不碰 `sw.js`/CACHE、不匯入資產、不做 P2/P3/P4、不產生 shortlist、不判斷可遷移。
- 所有 live ownership 維持 LEGACY；`migration_ready_object_ids = []`。
- 校準（C/C）由 Claude-review 另外做；你只要讓 harness 支援成對執行與記錄。

## 回報格式
`HANDOFF Claude-impl -> Claude-review`：結論一句、閘門表 R01–R04、行數（每檔）、archive 大小與 SHA、未解決項、違規與缺漏（不要用 PASS 掩蓋缺件）。
