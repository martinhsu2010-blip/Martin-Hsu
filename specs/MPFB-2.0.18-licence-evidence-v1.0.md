# MPFB 2.0.18 資料檔授權查核（2026-12-13，D-272）

批准：Martin 於 Claude Code 對話回覆「查」（開新的查核任務，與已結案的 D-270 分開），回覆「好，登錄」同意登錄。執行者：Claude。

## 來源
- Repo：`makehumancommunity/mpfb2`，tag `v2.0.18`，commit `d0a32e57a7f915cb2f2b95410e2117648c7bbb7e`
- 讀取方式：GitHub API（`gh api`），未 clone、未保存授權檔副本
- `LICENSE.md`：3,188 bytes，sha256 `5cefb60680cb9efd4550a2e65d719021cfbec9dad3658481d11d48ae863ce04d`
- `LICENSE.ASSETS.md`：6,962 bytes，sha256 `f6089cba01cb570a24712b41ab8a586ccd3cc5ef53dc266ca50b95c288956d2c`（CC0 1.0 全文）

## 原文重點
- §B：原始碼（python、shell、設定檔）為 GPLv3。
- §C：assets 定義為任何貢獻到輸出的資料，明列 base mesh、targets/modifiers、textures、clothes、rigs/poses/expressions、含網格資訊的 JSON；以 CC0 1.0 釋出。
- §D：MakeHuman 團隊對 MPFB 的輸出（匯出檔、腳本產生的圖形資料、算圖、截圖、存檔）不主張任何權利。

## 本機檔案比對
已安裝的 MPFB 2.0.18 `data/` 全部檔案的 git blob sha 與該 tag 的 `src/mpfb/data` 一致：targets 1477、rigs 18、uv_layers 13、textures 12、mesh_metadata 6、poses 5、node_trees 3、settings 2、3dobjs 1、expressions 1。沒有不同或多出的檔案。比對在 Martin 的電腦上執行，原始清單未收入 repo。

## 結論
- D-262 指出沒有套件內授權文字的檔案（macro targets、`macro.json`、`basemesh_vertex_groups.json`、`target.json`、detail targets）屬 §C 的 assets，官方以 CC0 釋出。
- §C 明列 rigs，回答 G1（骨架授權）。
- 只涵蓋 MPFB 2.0.18 `data/`；第三方衣服、頭髮等素材另需逐項授權紀錄。

## 這份紀錄沒有做的事
- 沒有解除 production BLOCKED，沒有授權任何匯入、程式 PR、CACHE 或發布。
- G2／G8（AI 實作工具的產出條款）未查、未 waive。
