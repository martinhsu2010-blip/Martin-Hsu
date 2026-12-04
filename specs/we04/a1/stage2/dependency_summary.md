# WE-04A1 Stage 2 — 既有道路相依地圖摘要（R03）

- **稽核基底**：`4f61a665bd8fc32cead1fa576bd79547fb51da78`（`index.html`、`sw.js`、`CACHE` 與 8 個 WE-01 fixture 雜湊均已複驗通過，零追蹤檔修改）
- **瀏覽器建置**：`Chromium 140.0.7339.16`（一般離線模式，無 WE-03 URL 旗標，共執行 9 次乾淨載入：`PHONE_LOW ×3`、`DESKTOP_HIGH ×3`、`TABLET_HIGH ×1`、`IGPU_HIGH ×1`、`DESKTOP_ULTRA ×1`）
- **涵蓋道路**：45 條實體道路（`NO_EVIDENCE` 道路：0 條；`ELEV_RING` 採與所有道路相同之 2D XZ 車道邊界 20 m 篩選規則，`ConvexPolyhedron` 採世界空間頂點凸包 `MEASURED_GEOMETRY` 計算）

## 各類相依連結計數（共用層）
- `adjacent_junction`：236
- `delivery_depot`：6
- `fast_travel_anchor`：14
- `grade_separated_crossing`：126
- `mission_anchor`：1
- `mission_generator`：17
- `pedestrian_sidewalk`：9
- `pedestrian_spawn`：2
- `protection_or_parcel_overlap`：17
- `reset_snap_target`：31
- `stunt_anchor`：8
- `surface_terrain`：45
- `traffic_route`：93

## 依 Preset 分開回報之靜態碰撞體與建築（不跨 Preset 正規化）
- **`PHONE_LOW`**（`buildings=840`，`static_colliders=4000`，動態剛體另計 `69`）：靜態碰撞體連結 `8125`（重疊 `3985`）；建築直接重疊 `0`、20 m 篩選候選 `1168`（僅供設計篩選，非淨空核准）。
- **`DESKTOP_HIGH`**（`buildings=704`，`static_colliders=4030`，動態剛體另計 `140`）：靜態碰撞體連結 `8025`（重疊 `3987`）；建築直接重疊 `5`、20 m 篩選候選 `1037`（僅供設計篩選，非淨空核准）。
- **`TABLET_HIGH`**（`buildings=840`，`static_colliders=4000`，動態剛體另計 `132`）：靜態碰撞體連結 `8125`（重疊 `3985`）；建築直接重疊 `0`、20 m 篩選候選 `1168`（僅供設計篩選，非淨空核准）。
- **`IGPU_HIGH`**（`buildings=840`，`static_colliders=4000`，動態剛體另計 `130`）：靜態碰撞體連結 `8125`（重疊 `3985`）；建築直接重疊 `0`、20 m 篩選候選 `1168`（僅供設計篩選，非淨空核准）。
- **`DESKTOP_ULTRA`**（`buildings=704`，`static_colliders=4030`，動態剛體另計 `164`）：靜態碰撞體連結 `8025`（重疊 `3987`）；建築直接重疊 `5`、20 m 篩選候選 `1037`（僅供設計篩選，非淨空核准）。

## 保護區與 WE-01 分區重疊清單
- `AVE_-600` ↔ `WE01_REGION_B3`（`WE01_REGION`，距車道邊界 `-12.0 m`）
- `AVE_-420` ↔ `WE01_REGION_B3`（`WE01_REGION`，距車道邊界 `-12.0 m`）
- `CRS_-720` ↔ `WE01_REGION_B3`（`WE01_REGION`，距車道邊界 `-11.0 m`）
- `CRS_-600` ↔ `WE01_REGION_B3`（`WE01_REGION`，距車道邊界 `-1.0 m`）
- `ELEV_SPUR_11_SOUTH_ON_NEG` ↔ `WE01_REGION_B3`（`WE01_REGION`，距車道邊界 `-3.8 m`）
