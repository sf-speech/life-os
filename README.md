# Life OS｜極簡日系個人生活手帳

以「日系紙本手帳 × 午後木漏日（Classic Hobonichi & Komorebi）」為美學核心的個人生活管理儀表板（Personal Life Management Dashboard），支援桌面端與手機 PWA 流暢使用。

- **線上版（GitHub Pages）**：https://sf-speech.github.io/life-os/

## 核心特色

- **01 極簡日系溫潤手帳設計系統**：和紙暖白淺色主調＋「東京深夜咖啡館」深色護眼模式、舒適／緊湊密度切換、點陣／方格／純淨紙張微紋理、`tabular-nums` 等寬數字與全站 Undo 撤銷提示。
- **跨頁 Daily Pulse 狀態列**：每日定調句、每日一句、本地時區干支流日小卡＋個人五行喜用備註。
- **9 大核心生活模組**：
  1. 今日焦點｜Today's Focus（三時態焦點、拖放排序、逾期溫和順延）
  2. 目標追蹤｜Goal Tracking（終極與年度目標、每週挑戰、計時／計次與休息日習慣表）
  3. 日常洞察｜Insights（共用書庫、自動保存閱書後感、一鍵匯出 `.docx` / `.md`、探索與增值）
  4. 財務狀況｜Financial Status（動態總積蓄校準、分類預算超支提醒、近四月趨勢圖、快速記帳）
  5. 思緒碎片｜Quick Notes（微網誌時間軸、`#Hashtag` 解析、搜尋與釘選）
  6. 高光時刻｜Highlights（留白 Emoji 心情月曆、人生新嘗試篩選）
  7. 愛情｜Love（感恩／心底話／反思、小氣簿附釋懷歸檔開關、伴侶靈感連動）
  8. 友情｜Social Circle（1–12 月見面矩陣、>3 個月久未聯絡提醒、朋友小檔案）
  9. 靈感庫｜Ideas（貼文／禮物／餐廳／隨手記、強制狀態標籤、人物關聯）
- **Local-First ＋ BYOK GitHub Private Repo 同步**：即時儲存於本機瀏覽器，並可設定個人私人 Repo 與 Fine-grained PAT 作 1.5 秒 Debounce 自動同步、SHA／409 衝突解決、一鍵配對字串及離線 JSON 備份。

## 本地開發

```bash
npm install
npm run dev
npm run build
```

## 設定個人私人 Repo 雲端同步（BYOK）

1. 在 GitHub 建立一個全新 **Private** Repository（例如 `life-os-data`），用來存放你自己的 `data.json`。
2. 前往 GitHub `Settings → Developer settings → Personal access tokens → Fine-grained tokens` 建立新 Token：
   - Repository access 選擇該私人 Repo
   - Permissions 將 **Contents** 設為 **Read and write**
3. 打開 Life OS 右上角「設定」→「雲端同步」，填入用戶名、Repo 名稱、分支（`main`）、檔案路徑（`data.json`）及 PAT 並按「儲存並測試連線」即可。Token 只會保存在你的裝置 `localStorage` 內。
