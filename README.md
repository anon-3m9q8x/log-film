# log-film

年間100本を目標に、観た映画を記録するWebアプリ。本体は `index.html` 1ファイル、アイコンは `icons/` にあります。

- 公開ページ: https://log-film-app.pages.dev
- 記録表（100席の客席表）、鑑賞ログ、集計
- 記録は開いているブラウザの localStorage に保存。Google Apps Script 上で動かすとスプレッドシートに保存
- 端末を移すときは「データ」メニューの JSONで保存 / JSONから復元 を使う

## 公開

Cloudflare Pages（プロジェクト名 `log-film-app`）とGitHubを連携済み。`main` にプッシュすると自動で公開されます。

- ビルドコマンド: `mkdir -p dist && cp -r index.html manifest.webmanifest icons dist/`
- 出力ディレクトリ: `dist`
