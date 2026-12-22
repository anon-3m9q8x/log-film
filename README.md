# log-film

年間100本を目標に、観た映画を記録するWebアプリ。本体は `index.html` 1ファイル、アイコンは `icons/` にあります。

- 公開ページ: https://log-film-app.pages.dev
- 記録表（100席の客席表）、鑑賞ログ、集計
- 記録は開いているブラウザの localStorage に保存。Google Apps Script 上で動かすとスプレッドシートに保存
- 「データ」→「端末間で共有」で、同期コードを使って自分の端末どうしの記録をそろえられる
- バックアップは「データ」メニューの JSONで保存 / JSONから復元

## 公開

Cloudflare Pages（プロジェクト名 `log-film-app`）とGitHubを連携済み。`main` にプッシュすると自動で公開されます。

- ビルドコマンド: `mkdir -p dist && cp -r index.html manifest.webmanifest icons dist/`
- 出力ディレクトリ: `dist`
- 共有API: `functions/api/sync.js`
- 共有データ: Cloudflare D1 `log-film`（バインディング名 `DB`、表の定義は `schema.sql`）。同期コードはハッシュだけを保存
