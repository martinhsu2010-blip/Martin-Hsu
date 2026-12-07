# HANDOFF Claude-review -> Claude-impl (T-019B1.6 P1 第二次嘗試，scratch-only，不開 PR)

只有在 Martin 批准 `revision_v2_P1_attempt2.md` 並且該 PR 合併之後才能使用。BASE = main `{{BASE_MAIN_SHA}}`（runtime 與第一次相同：
`index.html` d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082、`sw.js` d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329、104 檔帳本）。
先讀：`revision_v2_P1_attempt2.md`、`p1_review.md`、原本的 `handoff_P1_claude_impl.md`（除下列變更外全部仍然有效）。

## 這次與第一次不同的地方
1. **五個輸入檔都要有**（這次必須包含 Stage D rev2）。缺任何一個就先停下來告訴 Martin，不要在 R01 BLOCKED 的情況下繼續。
2. **補丁換成 v2**：`freeze_v2/apply_obs_v2.py`（sha256 前綴 6c73956a7dc1c6a9），9 個插入點不變，共 44 行；scratch 副本 sha256 必須是
   `4b7ad6b76d7e57fe27ef3ca9633ec2ac0163f07f6708d1b71a027c57203b1ae5`，用 `freeze/strip_obs.py` 還原後必須等於 BASE。**不得新增或移動插入點，也不得改 payload。**
3. **靜態世界指紋用凍結文字** `freeze_v2/static_fingerprint_v2.js`（sha256 前綴 d3687729c498fbd9），原封不動使用（0 行算你的）。比對規則：兩個 arm 各取 3 次快照（間隔 1 s）都必須相同，
   `instStatic` 先排序再比，兩個 arm 必須相等；否則 R03 標 INCONCLUSIVE，不要放寬。
4. **第一個 seed 的追蹤要做完**（seed key 與第一次相同）。v2 payload 在 S1/S2 已記錄：collider body（`body`、`bd0/bd1`）、夜間窗戶範圍（`nw0/nw1`）、HVAC 槽位（`hv0/hv1`）、
   `bGroup`、`bodyMesh`、遮擋物（`cb0/cb1`）、B1 批次群組成員；K3 記錄的是 `list`，每個 entry 的頂點/索引區段要從保留的 list 算出來。
   追蹤需涵蓋：窗戶範圍 -> winInstanced 槽位、夜窗範圍、HVAC 槽位、kit 區段、batch 群組、碰撞體 body/shape/半尺寸/mass。算不出來就標 UNKNOWN 並說明，不要猜。
5. 檢查 `window.__OBS.overflow` 必須是 false（每次載入都記錄）。
6. 可重用第一次的 `cl.py`、`inputs.py`、`manifests.py`、`roots.py`、`harness.py`（逐位元組相同才算 0 行，要記錄 sha256），修改過的才算新行。
7. **指令一律存成檔案**，不要用 `python3 -c`、`-e`、串接（`;`、`&&`、for 迴圈）；每個指令一個一個跑，全部記入 command log，包含失敗的。
8. **行數**：這次上限 500 行新增或修改（重用的相同檔案不算，但要列出）；第一次的 575 行留在累計；到 450 行要停下來回報，到 500 行 STOP。每跑完一個階段用 `freeze/line_count.py` 自己算一次並寫進回報。

## 不變
範圍仍是 PHONE_LOW + DESKTOP_HIGH 各 3 對（12 次載入）；不開 PR、不改 tracked 檔、不碰 sw.js/CACHE、不做 P2–P4、不產生 shortlist、不判斷可遷移；
所有 live ownership 為 LEGACY，`migration_ready_object_ids = []`；打包成 `we04b16_p1_attempt2_NOT_FOR_RUNTIME.tar.xz` + 手機可開的 HTML 下載頁（< 1 MB，必要時分 chunk）。
回報格式不變，另外加一欄「與第一次相比解決了什麼、仍未解決什麼」。
