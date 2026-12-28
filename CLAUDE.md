# yurand-portal（yurand.com）

森さんの個人サイト yurand.com。自作のブラウザゲーム、ブログ、ツールを置き、AdSenseの承認を目指している。Cloudflare Pagesで配信している。

## 構成とビルド

- デフォルトブランチ `gh-pages` が本番。ここにマージすると本番ビルドが走る
- `site/pages/` 各ページの本文、`site/_layout.html` 共通のヘッダー・フッター、`site/assets/site.css` 共通スタイル
- トップページだけは `site/_layout-top.html` と `site/assets/top/`（top.css、top.js、img/）を使う。横にすべらせても縦に送っても、たい焼きがゲームごとの世界を進む
- ゲームを公開したらトップにも足す: `site/pages/index.html` に `<li>` を1つ、`site/assets/top/img/` に `ID.webp`（画面、640x960）と `i-ID.webp`（アイコン、112x112）。世界の絵は top.js の `WORLDS`（なければ行の色だけの世界になる）
- `docs/blog-post-template.html` ブログ記事のひな形
- ビルド: `python3 scripts/build.py`（ゲームも取得）、`python3 scripts/build.py --no-games`（ページだけ、確認用）。出力は `dist/`
- ゲームは `scripts/build.py` の `GAMES` に並んだ各リポジトリ（puzzle-rogue、ggdemon、fishing、swing-jump、claude の taiyaki-slot・taiyaki-slot2・taiyaki-slide）を取得して `/games/<id>/play/` に置く。紹介ページは `site/pages/games/`

## このリポジトリの決まり

- 本番ビルドのたびに各ゲームリポジトリの最新版を取り込む。紹介文だけのマージでも、ゲーム側に未公開の更新があればそのゲームの新版が公開される。マージ前に、各ゲームに前回の公開から更新がないか確かめ、あれば森さんに確認する
- `preview-` で始まる確認用ブランチと `claude/preview-puzzle-frame` はマージしない
- ブログ記事は、全文を森さんに見せて返事をもらってから公開する

## 共通の決まり（森さんとの約束）

- やりとりは日本語。ゲーム画面の文言も日本語にする
- UIに絵文字を使わない
- 画面の出来を報告する前に、iPhoneの幅（縦向き、幅390px前後）で実際の画面を開いて確かめる。見ていない画面を「できた」「クオリティを上げた」と報告しない
- 調べて分からなかったときは、作り方の案を出さない。分からなかったことと、探した場所だけを伝える
- 新しいゲームの公開や、ゲームを公開状態にする変更は、マージ前に必ず森さんに確認する
- 使用量を節約する。頼まれていない大きな検証やシミュレーションはしない。撮った画面や調べた結果は使い回す
