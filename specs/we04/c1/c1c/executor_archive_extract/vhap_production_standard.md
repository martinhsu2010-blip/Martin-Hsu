# VHAP 未來製作標準（C1c 政策提案，僅供規劃）

> 狀態：PROPOSAL_ONLY。本文件是 WE-04C1 spec §3.3 的政策提案，不是核准文件；它不核准任何資產、不清除任何授權、不授權取得或製作任何檔案，也不代表 C2 可以開始。所有「未來閘門」都要另外經 Martin／G0 決定。機器可讀版本見 `production_standard.json`（C1C_STD_V1）。

## 1. 總流程（pipeline）
- `PIPELINE_ORDER`：概念 → 正投影尺寸 → 模組化／客製原始檔 → 最佳化資產與 LOD → 目錄 → 場景組裝 → 實測驗證 → Claude cache/release。
- `RIGHTS_GATE_BEFORE_ACQUISITION`：任何取得或製作用途之前，必須先通過來源／授權閘門；授權與工程是兩個獨立的否決權。
- `REUSE_FIRST`：先評估既有候選（Poly Haven 立面／道具／材質、PROC_SITEA_ATLAS、PROC_CITY_GEOMETRY）。A2 把它們列為候選，不代表任何核准；每一個都要獨立評估確切授權與依賴。
- `INDEPENDENCE_C_BR_ART`：C+ 構圖、BR 等級、ART 評分與 S/P/H 等級彼此獨立；不新增地區對應或版面。
- `REGIONAL_SHARES_PLAN`（未決）：CBD 45/45/10、Midtown 50/43/7、Old Town 60/35/5、Suburbs 75/23/2、X01 55/40/5、H02 65/30/5 只是參考比例，不是目前分布，C1c 不做地區配置。
- `FINAL_BUILDING_DECISION`（未決）：建築製作 A/B/C 的最終決定與場址配置都延後到之後的決定。

## 2. 幾何（geometry）
- `FORMAT_GLTF2_GLB`：未來候選交付格式為本機 glTF 2.0／GLB；C1 期間不下載任何外部資產二進位檔。
- `UNIT_METRE`：單位為公尺。
- `AXIS_UP_Y_RIGHT_HANDED`：右手座標，資產本地 +Y 朝上；不更動既有執行期慣例。
- `AXIS_FRONT_Z_DECLARED`：有意義時以 +Z 宣告語意正面；各類別例外另行記錄。
- `PIVOT_NAMED_MEASURED`：樞紐點要命名並實測：獨立道具／建築用接地原點，道路／材質套件用磚塊／邊緣錨點；不得任意置中偏移。
- `AABB_MINMAX`：記錄本地 AABB 最小／最大值。
- `DIMENSIONS_EXACT`：記錄由檔案實測的確切尺寸；C1c 不發明任何尺寸。
- `ORIENTATION_ATTACHMENT_ANCHORS`：宣告方向與掛接錨點。
- `EXTENTS_NONNEGATIVE_FINITE`：所有範圍必須是非負且有限的數值。
- `BOUND_VS_CLEARANCE`：幾何邊界與碰撞／互動淨空要分開記錄。

## 3. 來源與相依（provenance）
- `SOURCE_NATIVE_FILE`：保留原生原始檔，作為未來准入證據。
- `EXPORT_SETTINGS_VERSION`：記錄可重現的匯出設定與工具版本。
- `FILE_HASH`：每個交付檔都記錄雜湊。
- `NO_HIDDEN_EXTERNAL_RESOURCES`：不得有隱藏的外部資源；相依必須是完整的本機閉包。
- `EXTENSION_SUPPORT_R160`：glTF 擴充功能要對照既有 r160 loader／decoder 驗證。
- `NO_NEW_DECODER_DEPENDENCY`：不新增 decoder 或壓縮相依；Draco／meshopt 只有在另行驗證來源與相容性之後才可考慮。
- `OFFLINE_CLOSURE`：未來的離線閘門需要確切的本機相依閉包、受控的暖安裝與 service worker 控制下的離線重新載入，且沒有失敗的必要請求。
- `TOOL_PROCUREMENT`：Blender 等工具名稱只是舉例，本提案不授權採購或安裝任何工具。
- `ADAPTER_EXCEPTION`：各類別的軸向／正面例外與遊戲 adapter 之後另行記錄；既有慣例不變。

## 4. 表面與材質（surface）
- `UV_NORMALS_TANGENTS`：視需要提供 UV、法線與切線。
- `MATERIAL_SLOTS`：宣告材質槽。
- `ALPHA_MODES`：宣告 alpha 模式。
- `TEXTURE_MAP_DECLARATION`：宣告貼圖、通道與色彩空間。
- `COLORSPACE_BASECOLOR_SRGB`：候選 PBR：base color 為 sRGB。
- `COLORSPACE_DATA_MAPS_LINEAR`：normal／roughness／metalness／AO 等資料貼圖為線性。
- `NORMAL_CONVENTION`：明確宣告法線貼圖慣例。
- `CHANNEL_PACKING`：宣告通道打包；只在相容時採用 glTF ORM 慣例，不做任意 swizzle。
- `TILING_SCALE_SEAMS`：表面要寫明平鋪比例與接縫。
- `ATLAS_PADDING_MIP_BLEED`：圖集邊距與 mip 滲色留待未來測試評估。
- `NO_BLANKET_CAP`：這裡不設定任何一刀切的貼圖／三角形／draw call 上限。

## 5. LOD
- `NO_NEGATIVE_OR_ZERO_SCALE_LOD`：不得把負值或零縮放當成隱藏的製作 LOD 規則；既有執行期行為不變。
- `LOD_BOUNDS_PRESERVED`：各 LOD 變體保留語意邊界、掛接點與必要的遊戲輪廓；L1/L2 在核准的遷移區域內保持不變。
- `LOD_VARIANT_MEASUREMENT`：每個變體分別實測三角形、材質、貼圖尺寸與資源估計。
- `LOD_SWITCH_FUTURE`（未決）：切換方式、遲滯與距離都留待未來逐資產／逐場景決定，不發明任何 LOD 距離。
- `LOD_ALL_11_PRESETS_FUTURE`（未決）：全部 11 個 preset 都需要未來明確的視覺／LOD 對應或經核准的 fail-closed 行為。

## 6. 碰撞（collision）
- `COLLISION_CLASSIFICATION`：碰撞代理需求分類為 NONE_PROVEN_NON_GAMEPLAY、REQUIRED、SHARED_OR_EXTERNAL、UNKNOWN，並附理由；實際碰撞歸屬與物理不在此決定。C1c 的 54 格一律為 UNKNOWN。
- `COLLISION_NAV_METADATA_PROTECTED`：必要的碰撞定義與 nav／任務／攝影機 metadata 不得為了視覺最佳化而移除。

## 7. 道路與保護（road）
- `ROAD_KIT_ENGINEERING_PRESERVED`：未來道路套件保留已核准的工程尺寸、地形／坡度／nav 限制與獨立的道路工程閘門；Master 概念寬度只用於新道路概念，不套用到既有道路。
- `SITE_A_WE0102_PROTECTED`：Site A 與 WE-01/02 的保護不變。

## 8. 等級與裝置（grade）
- `GRADE_DEFINITIONS_SPH`：S = 可重複的支援資產；P = 選定的近距離高品質資產；H = 有限的視覺焦點資產。等級不是 LOD 層級、配置層級、工程類別或場景 ART PASS。
- `GRADE_TEXTURE_REFERENCE_POINTS`：512/1024/2048 px 只是候選等級參考點，不是上限也不是義務。
- `GRADE_CANNOT_OVERRIDE_GATES`：等級不能凌駕授權、離線、L1/L2 或效能閘門；不因等級而核准或升級。
- `DEVICE_BUDGETS_FUTURE`（未決）：Samsung Galaxy S26 Ultra／Tab S11、30 FPS 只是 Master 規劃脈絡；實際裝置預算與指標待未來實測與決定，C1 不宣稱任何裝置效能。
- `NO_AUTO_QUALITY_RESTORATION`：不自動恢復畫質；各 preset 需要明確對應或經核准的 fail-closed 行為。

## 9. 本文件不做的事
不核准、不清除授權、不取得或製作資產、不改 CREDITS.txt、不改執行期、不設定預算、不開始 C2。
