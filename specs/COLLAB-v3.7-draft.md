# COLLAB v3.7 草案：新增 Claude Code 為第三實作者（選項）

> **狀態：已批准（Martin 2026-11-30 11:09「批准」，D-081），內容已併入 `COLLAB.md` v3.7；本檔保留為草案原文。** 起草：Claude（依 COLLAB v3.6 §6，協議修訂先以草案提出）。依據：Martin 2026-11-30 11:04「幫我加一個選項讓 claude code 加入成實作者」，以及他選定的兩點：**審查＝Codex＋另一個全新 Claude 對話**；**範圍＝所有任務**（與 Codex 同等）。Martin 說「批准」後，Claude 才把本草案寫進 `COLLAB.md`（升 v3.7）、`AGENTS.md`、`DECISIONS.md`（新決策編號）、`TASKS.md`、`HANDOFF.md`。

## 1. 為什麼需要特別規則

Claude 目前是**唯一的獨立審查／量測／發布者**（§1、§3 第 6–7 步、§4.3）。實作者不得審查或量測自己的程式（§1：「不得將自己的獨立效能驗證轉交實作者自證」）。因此 Claude 當實作者時，原本 Claude 負責的審查與量測必須交給**不是這次實作者**的人。

## 2. 新增角色（§1 增訂）

- **Claude 實作者（Claude-impl）**：Martin 逐案選定 `Implementer: Claude` 時，由一個 Claude Code 對話實作整項任務。範圍與 Codex 相同（不分階段，Martin 2026-11-30 選定）。分支 `claude-impl/T-xxx-name`，從最新 `main` 開。遵守 `AGENTS.md` 對實作者的全部限制：程式 PR 不得改 `sw.js`、協作文件、`specs/`、`.github/`、既有測試（除非規格允許），不得合併、不得直推 `main`，受唯一共享程式 PR 鎖約束。
- **Claude 審查者（Claude-review）**：**另一個全新的 Claude Code 對話**，由 Martin 開啟。只能拿到 repo、規格、PR 編號與 Codex 的審查結果，**不得讀取、引用或接續實作者對話**。負責原本 Claude 的獨立量測（D-029 物理、渲染、瀏覽器檢查、PWA、存檔）、對抗測試、審查文件、CI 接線、合併與發布（CACHE）。
- **Codex（審查者，僅限 Claude 實作的任務）**：唯讀審查 PR diff，跑 AGENTS 檢查與 Node 測試，回報 approve／changes-requested，附可重現的命令與結果。**不得推送到 Claude 的分支**，也不得修改任何檔案。
- ChatGPT 的設計審查角色不變。

## 3. 流程差異（§3 對照）

| 步驟 | Codex／Gemini 實作的任務 | Claude 實作的任務 |
|---|---|---|
| 1–4 規格、G0、批准、登記 | 不變 | 不變；G0 與登記由審查用的 Claude 對話做。若 G0 已由後來的實作者對話做過，Martin 要知道這一點，並在登記時記錄 |
| 5 實作 | Codex 或 Gemini | Claude-impl（新的、專門實作的對話） |
| 6 審查 | Claude | **Codex 程式審查 ＋ Claude-review 獨立量測與審查**，兩者都要 approve |
| 7 發布 | Claude | Claude-review（實作對話不發布自己的程式） |
| 驗收 | Martin | Martin（不變） |

- 修正回合仍最多兩輪，之後交 Martin 裁決（§3 第 6 步不變）。
- 實作者自己報的 PASS 與數據只能當參考（§4.3 獨立性規則同樣適用）。
- 合併條件：Codex approve ＋ Claude-review approve ＋ CI 綠燈 ＋ Martin 說「合併」。

## 4. 路由（§5.1 增訂）

- D-071 擴充：ChatGPT 定案 `Implementer` 前，向 Martin 列出 **Codex／Gemini／Claude** 三個選項、取捨與建議，由 Martin 選。
- 選 Claude 的取捨要寫在規格的選擇理由：
  - 好處：熟悉 repo、量測工具與既有測試；能自己跑瀏覽器與物理量測除錯。
  - 代價：Claude 的額度同時要負擔審查；一次會用到兩個 Claude 對話加上 Codex 審查。審查者和實作者是同一種模型，可能有相同盲點，所以 Codex 審查（不同模型）是必要條件，不是可選。
- 風險優先於量、分段規則（§5.2）與所有閘門不變；`Implementer: Claude` 不放寬任何閘門。

## 5. 標準訊息（§7 增訂）

- **Martin → Claude-impl（新對話，中文）**：任務編號、規格路徑、BASE SHA、分支名、檔案白名單與行數上限、STOP 條件；結尾「只開 PR，不合併，不改 `sw.js` 或文件」。由 Claude-review 起草，Martin 貼到新對話。
- **Martin → Codex（英文）**：「Review PR #N (Implementer: Claude) read-only against spec X; run the AGENTS checks and the task's Node tests; do not push or edit files; reply approve or changes-requested with commands and RESULT lines.」
- **Martin → Claude-review（新對話）**：「你是 T-xxx 的獨立審查者（實作者是另一個 Claude 對話）。不要讀實作者對話。PR #N，Codex 審查結果如下：…」

## 6. 文件變更（批准後）

- `COLLAB.md` 升 v3.7：§1 角色、§3 表格附註、§5.1、§7、§9（只有 Claude-review 可改 CACHE 與協作文件；Claude-impl 在程式 PR 中不可改）。
- `AGENTS.md`：新增 Claude 實作者段落（分支名、限制與 Codex 相同）。
- `DECISIONS.md`：新決策（D-081）。
- `TASKS.md`：`Implementer` 欄位允許 `Claude`。
- `CLAUDE.md`：加一段「你是實作者還是審查者」的判斷規則：對話開頭的交接寫明角色；沒寫就當審查者。

## 7. 不變的部分

唯一共享程式 PR 鎖；一個任務只有一個實作者；D-013 `main` 保護逐 PR 重驗；Gemini 階段制度；§4.3 高風險測試閘門與獨立量測；只有 Martin 說「批准／合併／驗收」才算數。
