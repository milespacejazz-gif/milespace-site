# MileSpace 官網

純靜態網站（HTML + CSS + JS），不需要建置流程，可直接用 GitHub Pages 部署。

## 檔案結構
```
index.html     主頁（含 SEO meta、結構化資料、FAQ）
style.css      樣式
main.js        演出行程（Google 日曆）、影像牆（Google 雲端硬碟）、燈箱、輪播
img/           網站圖片與 Logo
CNAME          自訂網域 milespace.co
robots.txt     搜尋引擎爬取設定
sitemap.xml    網站地圖
```

## 部署到 GitHub Pages
1. 將本資料夾所有檔案上傳到 repo 根目錄（main 分支）。
2. Repo → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main` / `(root)`。
3. Custom domain 填 `milespace.co`，勾選 Enforce HTTPS。

## 日常更新
- **演出行程**：直接在 Google 日曆新增活動，網站自動同步。
- **現場影像**：把照片放進 Google 雲端硬碟資料夾，依上傳時間排序、每頁 8 張。
  - 每頁張數：修改 `main.js` 的 `PER_PAGE`。
- **FAQ**：修改 `index.html` 內的 FAQ 區塊時，請同步修改 `<head>` 中 JSON-LD 的 FAQPage，兩者內容需一致。

## 上線後建議
- Google Cloud Console → 憑證 → API 金鑰 → 應用程式限制選「HTTP 參照網址」，加入 `https://milespace.co/*`。
- 到 Google Search Console 提交 `https://milespace.co/sitemap.xml`。
