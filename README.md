# MileSpace 官網

純靜態網站（HTML + CSS + JS），無建置流程，可直接用 GitHub Pages 部署。

## 網站結構（兩條主線）

```
/                        爵士現場首頁（演出節目表、現場影像、訂位）
/booking/                婚禮・商演入口（樂團安排總覽）
   /wedding-band/        台中婚禮樂團
   /american-wedding/    美式婚禮樂團
   /cocktail-party/      酒會音樂節目
   /corporate/           企業尾牙與商演
   /journal/             觀點文章（SEO 內容）
```

- **首頁只講現場演出**：節目表、現場環境、影像、關於、訂位。所有婚禮與商演的入口集中到 `/booking/`。
- **`/booking/` 是獨立的分流頁**：四種場合（婚禮、美式婚禮、酒會、尾牙）各自連到專屬頁面。
- 婚禮與商演相關頁面的導覽列會多一條次導覽（婚禮樂團／美式婚禮／酒會音樂／企業尾牙／觀點），並標示目前所在頁。

## 檔案結構

```
index.html                        首頁：爵士現場
booking/index.html                婚禮・商演入口
wedding-band/index.html           主題頁：台中婚禮樂團
american-wedding/index.html       主題頁：美式婚禮樂團
cocktail-party/index.html         主題頁：酒會音樂節目
corporate/index.html              主題頁：企業尾牙與活動
journal/index.html                文章索引
journal/*.html                    5 篇 SEO 文章
style.css / page.css              樣式
main.js                           首頁邏輯（Google 日曆、雲端硬碟影像牆、燈箱）
page.js                           其他頁面共用邏輯
img/                              圖片與 Logo
CNAME / robots.txt / sitemap.xml  部署與搜尋引擎設定
SEO-待辦清單.md                    上線後的外部連結與追蹤清單
```

## 部署

1. 將本資料夾所有檔案上傳到 repo 根目錄（main 分支）。
2. Settings → Pages → Source: `Deploy from a branch`，Branch `main` / `(root)`。
3. Custom domain 填 `milespace.co`，勾選 Enforce HTTPS。

## 中英文切換（首頁）

- 首頁右上角有 `中 / EN` 切換，選擇會記在瀏覽器，也會寫進網址（`?lang=en`），可直接分享英文連結給國外旅客。
- 第一次造訪若瀏覽器語言不是中文，會自動顯示英文版。
- 要改英文文案：在 `index.html` 裡找 `class="en"` 的區塊（中文是 `class="zh"`）。
- 演出節目表與影像牆的按鈕文字會跟著語言切換（`main.js` 的 `T` 對照表）。
- 演出名稱與場地名稱來自 Google 日曆，維持你輸入的原文。

## 日常更新

- **演出節目表**：Google 日曆新增活動即自動同步（首頁）。
- **現場影像**：照片放進 Google 雲端硬碟資料夾，依上傳時間排序、每頁 8 張（`main.js` 的 `PER_PAGE`）。
- **需要你填寫的內容**：搜尋 `class="ph"`，會找到婚禮案例的預留欄位。
- **新增一篇文章**：複製 `journal/wedding-band-price.html` 改內容，再把卡片加進 `journal/index.html` 與 `sitemap.xml`。

## 內容一致性（重要）

主題頁的 FAQ 在頁面上與 `<head>` 的 JSON-LD 各有一份，改動時**兩處都要改**，否則 Google 可能判定不一致。
