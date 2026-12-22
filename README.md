# log-film

年間100本を目標に、観た映画を記録するWebアプリ。`index.html` 1ファイルで動きます。

- 公開ページ: https://log-film-app.pages.dev
- 記録表（100席の客席表）、鑑賞ログ、集計
- 記録は開いているブラウザの localStorage に保存。Google Apps Script 上で動かすとスプレッドシートに保存
- 端末を移すときは「データ」メニューの JSONで保存 / JSONから復元 を使う

## 公開

```bash
mkdir -p dist && cp index.html dist/
npx wrangler pages deploy dist --project-name log-film-app --branch main
```
