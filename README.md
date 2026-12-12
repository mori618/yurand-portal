# yurand.com

個人制作のブラウザゲームとツールを置いているサイト。

## 構成

```
site/
  _layout.html      共通のヘッダー・フッター
  pages/            各ページの本文（先頭の <!--meta {...} --> でタイトルと説明を指定）
  assets/site.css   共通スタイル
  nickname/         ポケモンニックネームの種（そのままコピーされる）
  _redirects        旧URLからの転送（Cloudflare Pages）
scripts/build.py    dist/ を作るビルドスクリプト
tools/nickname/     ニックネームデータの生成スクリプト（公開されない）
docs/               仕様メモ
```

## ビルド

```
python3 scripts/build.py             # ゲームも取得してビルド
python3 scripts/build.py --no-games  # ページだけ（確認用）
```

ゲームは各リポジトリ（puzzle-rogue / ggdemon / fishing / swing-jump、たい焼きスロット1・2とたい焼きすべりは claude リポジトリの各フォルダ）を取得し、
`/games/<id>/play/` に配置する。追加するときは `scripts/build.py` の `GAMES` と
`site/pages/games/` に紹介ページを足す。

## Cloudflare Pages の設定

- ビルドコマンド: `python3 scripts/build.py`
- 出力ディレクトリ: `dist`
- Node のバージョンは `.node-version` で指定（22）
