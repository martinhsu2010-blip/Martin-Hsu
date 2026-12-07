# T-019C1 預檢：給 Claude-impl 的可連線測試（唯讀，貼給那個對話）

不要修改任何檔案、不要 push、不要下載模型或貼圖等資產、不要登入任何網站。只回報結果，不要做其他事。

1. 取得 repo 完整歷史：`git clone https://github.com/martinhsu2010-blip/Martin-Hsu`，然後執行 `git rev-parse --is-shallow-repository`，必須是 false。
2. 用 Martin 附上的 `Download_WE04A2_Stage2_Rev3.html` 解出壓縮檔，回報大小與 SHA-256（預期 47,216 位元組、`13d37314b11efae12b0af3d839c8dbeba1dce6f90175c5115c5e932bf80a0e85`）。
3. 對下列每個網址只回報 HTTP 狀態碼（`curl -s -o /dev/null -w '%{http_code}' -m 15 URL`，不要存內容）：
   - https://raw.githubusercontent.com/mrdoob/three.js/r160/LICENSE
   - https://raw.githubusercontent.com/google/draco/master/LICENSE
   - https://google.github.io/draco/
   - https://sketchfab.com/3d-models/ferrari-458-italia-57bf6cc56931426e87494f554df1dab6
   - https://sketchfab.com/licenses
   - https://polyhaven.com/license
   - https://raw.githubusercontent.com/fontsource/font-files/main/fonts/google/orbitron/LICENSE
   - https://raw.githubusercontent.com/pmndrs/cannon-es/master/LICENSE
   - https://raw.githubusercontent.com/zeux/meshoptimizer/master/LICENSE.md
   - https://kenney.nl/assets/car-kit
   - https://opengameart.org/content/car-kit
   - https://www.mixamo.com/
   - https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html
   - https://creativecommons.org/licenses/by/4.0/legalcode
   - https://registry.npmjs.org/three/0.160.0
4. 測試能否做不抓檔案內容的部分複製：`git clone --filter=blob:none --no-checkout --depth 1 --branch r160 https://github.com/mrdoob/three.js /tmp/t3 && git -C /tmp/t3 ls-tree -r HEAD | grep -c "examples/jsm/libs/draco/gltf/"`，回報輸出。注意：在這個複製裡絕對不要用 `git ls-tree -l`、`git grep`、或 `git show` 讀二進位檔（會下載檔案）。做不到就說做不到。
5. 回報 `python3 --version` 與 `node --version`。

最後一行寫「完成」，以及第 2 項是否與預期相符。
