# ch-krankenkasse 接手紀錄

## 專案定位與地區標記
- **產品名稱**：瑞士 KVG 健保 Franchise 損益點（CH KVG Franchise Optimizer）
- **Slug / Repo**：`ch-krankenkasse` / `peterkuo/ch-krankenkasse`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`CH`**（Switzerland，公開清單 `webApps` 標記 `data-region="CH"`）。
- **語系政策**：Beta 期支援德文（`de`）與英文（`en`）UI，其餘首選語系自動回退 `en`；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附瑞士（CH）地區標示。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 預覽編號與離線單檔
- 執行 `node tools/icons.mjs` 產生圖示、`node tools/prepare-preview.mjs` 確認 `v001` 並建置 `offline.html`。
- `offline.html` 為零 CDN 單檔離線包，僅保留精確白名單連結 `#moreApps`（`https://peterkuo.github.io/webApps/`，於「？」彈窗底部）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`），含完整 MIT License。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs ch-krankenkasse --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs ch-krankenkasse
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **目前狀態**：**已完成本機 `git init -b main` 與乾淨本機提交，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（依產線 GH 單線解耦規範，開發對話不自行執行 `gh repo create` 或 `git push`）。
- **預期遠端與網址**：`https://github.com/peterkuo/ch-krankenkasse`（Public，`main` `/` 根目錄部署）→ `https://peterkuo.github.io/ch-krankenkasse/`。
- **Local 測試清單**：已透過 `node C:\projects\webApp\webapp-kit\tools\catalog.mjs --add ch-krankenkasse "CH KVG Franchise Optimizer"` 登記。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`app-192.png`、`app-512.png`）
- `node tools/prepare-preview.mjs`：PASS（`v001`，同步產出零 CDN 單檔 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 KVG 6 檔 Franchise／10% Selbstbehalt／CHF 700 上限／損益點邊界測試、`de`+`en` 語系回退、18 語 `directory-names.json`、離線單檔與雙導流白名單、`sw.js` 一致性、孤兒控件檢查）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs ch-krankenkasse --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs ch-krankenkasse`（`concurrency-gate` 槽位保護下執行）：PASS（5/5 gates）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、`en`/`de`、`file://offline.html`、花費情境預設／自訂 500–2000 展開／Reset+Undo／`?` 彈窗與 `#moreApps`）：PASS（0 水平溢位、0 控件遮擋、手機按鈕全數 ≥ 44×44px）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／財務意見」。
- 法規依據（2025–2026）：瑞士強制基本健保（KVG / LAMal）成人法定 6 檔 Franchise（CHF 300 / 500 / 1,000 / 1,500 / 2,000 / 2,500，Art. 93 KVV）、10% 自負額 Selbstbehalt 上限 CHF 700/年（Art. 64 KVG、Art. 103 KVV）、法定最高 70% 保費折扣上限（Art. 95 KVV，CHF 1,540/年），資料來源 BAG / Priminfo（2025–2026）。

## 已知限制與下一步
- 不含補充保險（VVG）、各州保費補助（Prämienverbilligung）及有學名藥可用時原廠藥 40% 自負額（Art. 38a KLV）。
- 由「GH 發布員」接續單線建倉、推送、啟用 Pages 與投遞 `directory-queue`（`data-region="CH"`、`Beta` 標籤）。
- 日後轉正（移除 `Beta`）前可補齊完整 18 語系（或補充 `fr`/`it`）與 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T21:50:17.802Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ch-krankenkasse（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ch-krankenkasse/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ch-krankenkasse --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
