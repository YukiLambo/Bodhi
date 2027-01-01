# 菩提 Bodhi · 當代佛學學習與日常覺察 PWA

結合「佛學經文導讀、佛學心理學、即時情緒轉念、修行覺察日記、日曆回顧」的響應式 Web App，優先適配手機，可安裝為 PWA 並離線使用。
核心理念：**學理 → 應用 → 內觀 → 回顧** 的閉環。

## 快速開始

```bash
npm install
npm run dev       # 開發模式 http://localhost:5173
npm run build     # 產出靜態檔至 dist/
npm run preview   # 預覽建置結果
```

技術棧：React 18 + Vite 5 + Tailwind CSS 3 + lucide-react + date-fns。

## 部署

- **Vercel**：匯入此儲存庫即可（`vercel.json` 已設定 `npm run build` → `dist`）。
- **GitHub Pages**（已啟用）：https://yukilambo.github.io/Bodhi/ 。每次推送到 `main`，`.github/workflows/deploy.yml` 會自動建置並發佈到 `gh-pages` 分支。`vite.config.js` 使用 `base: './'`，可部署於任何子路徑。

## 功能

| 頁面 | 內容 |
| --- | --- |
| 開場動畫 | 「晨光漸照」5 秒影片：由暗淡入 → 光自樹間灑落 → 照亮佛陀並浮現題字 → 淡出入頁；輕觸可略過；未能播放影片時改用靜態畫面 |
| 今日（含日記與月曆） | 每日一偈（365 則，附農曆、讚、留言、分享、收藏）、當下覺察（六十秒呼吸，可配合震動）、繼續讀經、臨近佛日、今日一問；「本週」分頁有微練習與進行中的計劃 |
| 經藏 | 一個搜尋框同時查找經文段落、CBETA 典籍、概念、短文、書目與我的典藏；書目可直接連到大藏經原典。閱讀時輕觸段落顯示工具列（白話、真諦、名詞、筆記、標示、收藏、複製、分享），可隱藏 |
| 計劃 | 九個修行計劃：持戒素食、讀誦、念佛禪修、禮佛發願；初一十五與六齋日計劃按農曆安排 |
| 探索 | 主題（焦慮、憤怒等）、正向佛學心理學與佛教文章（`src/data/articles.json`）、Podcast（Apple 官方播放器，`src/data/discover.js`）、計劃。封面插畫以 Higgsfield 製作（`public/covers`），題字由 App 排上 |
| 我的 | 修持統計、記錄、收藏、禮佛提醒（App 內通知及匯出 .ics 至手機日曆）、布施護持（示範，未開放）、設定與備份 |

外觀：暖金紙底、深棕文字、液態玻璃卡片與控制元件，每日一偈卡片以真實風景攝影作背景，每日一幅，350 日內不重複（`public/shan/`，來自 Unsplash，攝影師及相片編號見 `src/data/photos.json`）；系統字體，玻璃效果只用於浮動導覽與控制元件；經文用宋體，每日一偈用書法字（`scripts/fonts/brush.py`，取自 Yuji Boku，SIL OFL 1.1）。外觀可選暖金（預設）、夜金及跟隨系統，字體大小在「我的 → 個人」調整。

### 每年需要更新

- `src/lib/calendar.js`：農曆月表涵蓋至 2028-01-25；傳統法會見 `src/data/rites.js`，沒有固定日期者不標日子。
- `src/data/funds.js`：布施內容為示範。取得寺方資料後填寫，再把 `OPEN` 改為 `true`。

## Firebase

`src/data/firebase.json` 是公開的網頁設定。讚、分享用匿名登入，留言用 Google 登入；「同修」交流區的發表與回覆亦用 Google 登入，隨喜用匿名登入；權限由 `firestore.rules` 控制，修改後須在 Firebase 主控台重新發布。無法連線時，讚與留言只記在本機。日記與筆記不會上傳。

### 管理「同修」與留言

- 過濾：`src/data/blocked.json` 的字詞和連結不能發布。修改後執行 `node scripts/rules.mjs`，再發布 `firestore.rules`，App 和伺服器便會一致。
- 檢舉：寫入 `reports`。管理員在「同修」頁會看見「檢舉待處理」，可保留、移除，或移除並停止該帳戶發表（`bans`）。三個登入帳戶檢舉同一則內容，會先行隱藏。
- 管理員：在 Firebase 主控台的 `admins` 集合新增一份文件，文件編號為該帳戶的 uid（見 Authentication）。
- 封鎖：存於本機及 `blocks/{本人}/to/{對方}`，被封鎖的人不能回覆其分享。
- 公開聯絡電郵：填寫 `src/data/contact.json`，留空則不顯示。

## 專案結構

```
public/
  manifest.webmanifest  sw.js  icons/
src/
  main.jsx  App.jsx  index.css        # 進入點、頁面殼層、設計系統（色彩變數、玻璃、動畫）
  components/                          # BottomNav、Sheet（底部卡片）、Splash、ReadPanel（閱讀工具列）、Segmented、Toast…
  pages/                               # Home、Scriptures、Canon、Knowledge、Plans、Journal、Mine、Remind、Give、Settings
  store/
    AppStore.jsx                       # 全域狀態 + localStorage 持久化
    schema.js                          # 資料結構定義（預留 Firestore 路徑對應）
    libraryDb.js                       # 「我的典藏」IndexedDB 全文資料庫
  lib/                                 # 日期、農曆、提醒、計劃進度、Firebase、辭典、分享
  data/                                # 靜態 JSON 資料庫
    scriptures.json  glossary.json  concepts.json  emergencyKit.json
    articles.json  microPractices.json  dailyVerses.json  library.json
tailwind.config.js                     # 色彩 token 對應 CSS 變數、字體、圓角、動效
```

## 資料儲存

- **localStorage**（key `jz.v1`）：設定、收藏、日記（`entries[yyyy-MM-dd]`）、活動紀錄（`activity[yyyy-MM-dd]`：讀經、微練習、當下覺察）。
- **IndexedDB**（`jz-library`）：使用者自行匯入的經典文字檔全文，僅存在本機。
- 另有 `moods`、`marks`（筆記與標示）、`plans`、`reminders`、`gives`，同樣只存於本機。

## 大藏經資料庫（CBETA）

全文約 340 MB，不放進 git，由 `npm run cbeta` 產生至 `public/cbeta/`，部署流程會自動執行並快取：

1. 下載 `scripts/cbeta/source.env` 指定版本的 [CBETA XML P5](https://github.com/cbeta-org/xml-p5)（更新經文時改這個 commit）。
2. `build.py` 轉為每卷一檔，並依 CBETA 官方部類目錄 `bulei.txt` 分類。
3. `verify.py` 以另一套解析器重讀原始 XML，逐卷逐字比對，有任何一字不符即停止部署。

`npm run cbeta` 最後會執行 `scripts/concepts/build.py`，由大藏經內的《三藏法數》《法界次第初門》《法門名義集》《翻譯名義集》整理出概念索引（`concepts.bin`），並核對 `src/data/concepts.json` 所引經文與大藏經逐字相符。App 以 `src/lib/concepts.js` 把核心概念、常用名詞與這四部辭典同名合併；辭典原文即時讀取該卷，不另存一份。

正文採 CBETA 校訂用字，原書用字見校注；Unicode 未收字顯示組字式，悉曇字顯示羅馬轉寫，圖版連回 CBETA。

## 內容與版權說明

大藏經全文出自財團法人佛教電子佛典基金會（CBETA），依 CC BY-NC-SA 4.0 授權，**僅限非營利使用**。印順、太虛、演培、呂澂四部著作集不屬創用 CC，只收目錄並連回 CBETA 線上閱讀。

《心經》採玄奘譯本（公有領域）。白話翻譯、核心真諦、生活一問、概念地圖與佛學心理學短文為原創導讀文字，並註明參考書目。
受版權保護的講記與學術書籍僅收錄書目與摘要；持有原文者可於「知識庫 → 典藏資料庫 → 我的典藏」匯入本機閱讀與搜尋。

本 App 僅供學習與自我覺察參考，不能取代專業心理諮商或醫療。
