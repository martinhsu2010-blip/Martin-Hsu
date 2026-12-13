# COLLAB v3.9 草案：移除聊天框角色

狀態：**已由 Martin 批准（2026-12-13，「批准」）；D-271。**

名稱：本草案的 Antigravity 即現行文件裡的「Gemini／Antigravity」（分支仍用 `gemini/T-xxx-name`，階段制度不變）。

## 1. 改動原因

Martin（2026-12-13）：ChatGPT 與 Claude 的聊天框以後不再參與製作。
本草案解讀為：**網頁／App 聊天介面退出**；Claude Code、Codex、Antigravity等寫程式的代理保留。

## 2. 新角色

| 角色 | 誰擔任 | 負責 | 不可以 |
|---|---|---|---|
| Owner | Martin | 提需求、選實作者與審查者、批准規格、實機驗收、說「合併」 | — |
| 設計 | Claude Code「設計對話」 | 接手原 ChatGPT 的工作：功能設計、數值、規格、效能預算、bug 分析、任務路由建議、大任務分段 | 寫遊戲程式、審查或合併自己的任務 |
| 規格審查（只限高風險任務） | Codex 或 Antigravity（唯讀） | 查可行性、手機成本、存檔相容、任務範圍、測試是否可行 | 改檔案 |
| 實作 | Codex（預設）、Antigravity（依現行階段）、或另一個 Claude Code「實作對話」 | 一任務一實作者一 PR | 合併、改 `sw.js`／協作文件／`specs/`／`.github/` |
| 審查與發布 | 全新的 Claude Code「審查對話」 | 獨立量測、review、合併、`sw.js` CACHE、協作文件 | 沿用設計或實作對話的內容 |
| 交叉審查 | Codex 或 Antigravity（只在實作者是 Claude 時） | 同 v3.8 §1.1 | 改檔案 |

## 3. 獨立性規則（取代原本靠「不同 AI」達成的部分）

1. 同一任務的**設計、實作、審查是不同的對話**，彼此只透過 repo 交接，不讀對方對話。
2. **只有高風險任務做規格審查**，且因規格由 Claude 寫，一定要用非 Claude 模型（Codex 或 Antigravity）。低風險任務跳過規格審查，直接由 Martin 批准規格後登錄。
   - 高風險的定義沿用 §5.1 第 4 點：物理、碰撞、車輛、世界生成／地形／道路、交通／警察 AI、renderer／draw calls／效能關鍵路徑、存檔／`vh_save` schema。
   - 風險由設計對話在規格標註，Martin 批准；分不清就算高風險。實作中發現碰到高風險系統，停下來改標高風險並補審。
3. 實作者是 Claude 時，整條線有三個 Claude 對話，因此**程式審查仍一定要加 Codex 或 Antigravity**。
4. 規格審查者與該任務的實作者可以是同一工具，但要是不同對話。

## 4. 流程

| 階段 | 原 Owner | 新 Owner |
|---|---|---|
| 2. Design/spec | ChatGPT | Claude 設計對話 |
| 3. Spec review | Claude（每個任務） | Codex 或 Antigravity（只限高風險；低風險跳過） |
| 4. Register | Claude | Claude 審查對話 |
| 5–8 | 不變 | 不變 |

唯一放寬的閘門：低風險任務不做規格審查（原 §3「每個功能都必經」加此例外）。Martin 批准規格、程式審查、自動測試、實機驗收照舊。

不變：唯一程式 PR 鎖、一任務一實作者、Antigravity 階段制度、§4.3 測試閘門、D-013 `main` 保護、只有 Martin 明示才算批准。

## 5. 條文取代清單

- §1「ChatGPT（設計／分析）」→ 本草案「設計」列。
- §5.1、§5.2 的「由 ChatGPT 提出／拆分」→「由 Claude 設計對話提出／拆分」；D-071 的實作者選項由設計對話向 Martin 列出。
- §7 的 `HANDOFF … ChatGPT` 範本與 §11「ChatGPT 專案設定文字」停用。
- 「Martin 在 ChatGPT、Claude、Codex 與 Antigravity 間傳遞訊息」→「Martin 在 Claude Code、Codex 與 Antigravity 間傳遞訊息」。
- 已登記、由 ChatGPT 起草的規格仍有效，不追溯重審。

## 6. 代價與限制

- 設計與審查都用 Claude 額度；額度不足時，任務會排隊，不降低閘門。
- 少了一個非 Claude 的設計來源，盲點風險變高；靠 §3 第 2、3 點的非 Claude 審查補。
