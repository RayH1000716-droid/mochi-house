# 麻糬小屋

答對題目賺錢，買寵物、佈置 3D 房間的刷題小遊戲。

- `public/index.html`：網站本體，一個檔案就能玩
- `public/test/index.html`：測試區（網址後面加 `/test`），新版先放這裡，確認沒問題再換正式版
- `src/`：原始碼。改完跑 `npm install`、`node build.mjs`，把 `dist/test/index.html` 複製到 `public/test/`，確認後再把 `dist/index.html` 複製到 `public/`
- 進度存在玩的那台裝置，不會上傳
