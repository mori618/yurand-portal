#!/usr/bin/env python3
"""yurand.com のビルドスクリプト

  python3 scripts/build.py            # サイト + ゲームをすべてビルド
  python3 scripts/build.py --no-games # ゲームを取得せず、ページだけビルド（確認用）

出力先は dist/。Cloudflare Pages の設定は
  ビルドコマンド: python3 scripts/build.py
  出力ディレクトリ: dist
"""
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
PAGES = SITE / "pages"
DIST = ROOT / "dist"
WORK = ROOT / ".build"
BASE_URL = "https://yurand.com"

# ゲームの取得元。type=vite は npm ci && npm run build して dist/ を使う。
# type=static はリポジトリの中身をそのまま使う（exclude は公開しないもの）。
GAMES = [
    # puzzle-rogue は効果音のパスが "/sounds/..." の絶対パスなので、サブフォルダで動くよう置き換える
    # （ゲーム側の src/constants/sounds.js を相対パスに直したら patch は不要）
    {"id": "puzzle-rogue", "repo": "https://github.com/mori618/puzzle-rogue.git", "type": "vite",
     "patch": {"glob": "assets/*.js", "replace": [['"/sounds/', '"./sounds/'], ["'/sounds/", "'./sounds/"], ["`/sounds/", "`./sounds/"]]}},
    {"id": "ggdemon", "repo": "https://github.com/mori618/ggdemon.git", "type": "vite"},
    {"id": "fishing", "repo": "https://github.com/mori618/fishing.git", "type": "static"},
    {"id": "swing-jump", "repo": "https://github.com/mori618/swing-jump.git", "type": "static"},
    # たい焼きスロットは mori618/claude リポジトリの taiyaki-slot フォルダにある（dir でフォルダを指定）
    {"id": "taiyaki-slot", "repo": "https://github.com/mori618/claude.git", "type": "static", "dir": "taiyaki-slot"},
    {"id": "taiyaki-slot2", "repo": "https://github.com/mori618/claude.git", "type": "static", "dir": "taiyaki-slot2", "branch": "claude/slot2-cont-rate"},  # 確認用（マージしない）。取り込む版: eb9c9fc
    {"id": "taiyaki-slot2-before", "repo": "https://github.com/mori618/claude.git", "type": "static", "dir": "taiyaki-slot2"},  # 直す前との見比べ用
    {"id": "taiyaki-slide", "repo": "https://github.com/mori618/claude.git", "type": "static", "dir": "taiyaki-slide"},
    {"id": "taiyaki-run", "repo": "https://github.com/mori618/claude.git", "type": "static", "dir": "taiyaki-run"},
]
STATIC_EXCLUDE = {
    ".git", ".github", "node_modules", "tests", "tools", "game_data_csv",
    "package.json", "package-lock.json",
}
STATIC_EXCLUDE_SUFFIX = (".md", ".ps1", ".txt", ".csv")

META_RE = re.compile(r"^\s*<!--meta\s+(\{.*?\})\s*-->\s*", re.S)


def node_env():
    """ゲームのフォルダでも、サイトのトップと同じ Node を使わせる。

    Cloudflare Pages のビルド環境は asdf でフォルダごとに Node を切り替えるため、
    取ってきたゲームのフォルダではバージョンが決まらず npm が動かない。
    トップで実行した node のバージョンを ASDF_NODEJS_VERSION で渡す。
    """
    env = dict(os.environ)
    try:
        ver = subprocess.run(
            ["node", "--version"], cwd=ROOT, capture_output=True, text=True, check=True
        ).stdout.strip().lstrip("v")
        if ver:
            env["ASDF_NODEJS_VERSION"] = ver
            print(f"node {ver}", flush=True)
    except (OSError, subprocess.CalledProcessError):
        pass
    return env


ENV = None


def run(cmd, cwd=None):
    global ENV
    if ENV is None:
        ENV = node_env()
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=cwd, check=True, env=ENV)


IMG_EXTS = (".webp", ".png", ".jpg", ".jpeg", ".svg")
SLOT_RE = re.compile(r'<([a-zA-Z0-9]+)([^>]*?)\sdata-img="([^"]+)"([^>]*)>')
OPT_IMG_RE = re.compile(r'<img\s+data-optional\s+src="([^"]+)"([^>]*)>')


def find_asset(path):
    """/assets/img/x.webp を探す。拡張子が違っても（.png など）見つける。"""
    base = DIST / path.lstrip("/")
    stem = base.with_suffix("")
    for cand in [base] + [stem.with_suffix(e) for e in IMG_EXTS]:
        if cand.exists():
            return "/" + str(cand.relative_to(DIST)).replace("\\", "/")
    return None


def apply_slots(html):
    """画像スロット：ファイルがあれば表示、なければ色のまま（img は消す）。"""
    def slot(m):
        tag, before, path, after = m.groups()
        found = find_asset(path)
        attrs = before + after
        if not found:
            return f"<{tag}{attrs}>"
        if 'class="' in attrs:
            attrs = attrs.replace('class="', 'class="has-img ', 1)
        else:
            attrs += ' class="has-img"'
        bg = f"background-image:url('{found}')"
        if 'style="' in attrs:
            attrs = attrs.replace('style="', f'style="{bg};', 1)
            return f"<{tag}{attrs}>"
        return f'<{tag}{attrs} style="{bg}">'

    def opt_img(m):
        found = find_asset(m.group(1))
        return f'<img src="{found}"{m.group(2)}>' if found else ""

    html = SLOT_RE.sub(slot, html)
    html = OPT_IMG_RE.sub(opt_img, html)
    pattern = find_asset("/assets/img/bg/pattern.png")
    if pattern:
        html = html.replace(
            "</head>",
            f"<style>:root{{--bg-pattern:url('{pattern}');--bg-pattern-size:320px 320px}}</style>\n</head>",
            1,
        )
    return html



# ---------------------------------------------------------
# UIスキン：site/assets/img/ui/ などに画像を置くと、CSSの枠や部品が画像に置き換わる
#   nine：9スライス（四隅を保ったまま伸ばす）。slice＝元画像の角の幅(px)、w＝表示する枠の太さ(px)
#   fill=False のものは中央を透明にして、要素の背景（ゲーム画像など）を見せる
# ---------------------------------------------------------
NINE_RESET = "border-style:solid;border-radius:0;box-shadow:none;background:transparent;-webkit-mask:none;mask:none;"
SKIN = [
    # 枠・ボタン（9スライス）
    {"file": "ui/card", "sel": ".card", "nine": (48, 18), "extra": ".card:hover,.card:active{box-shadow:none}.card-art{border-radius:0}"},
    {"file": "ui/button", "sel": ".btn", "nine": (48, 16), "extra": ".btn:hover,.btn:active{box-shadow:none}.btn:active{transform:translateY(3px)}"},
    {"file": "ui/button-pressed", "sel": ".btn:active", "nine": (48, 16), "extra": ".btn:active{transform:none}"},
    {"file": "ui/button-sub", "sel": ".btn.btn-sub", "nine": (48, 16)},
    {"file": "ui/nav", "sel": ".site-nav a", "nine": (32, 10), "extra": ".site-nav a:hover,.site-nav a:active{box-shadow:none}"},
    {"file": "ui/nav-active", "sel": '.site-nav a[aria-current="page"]', "nine": (32, 10)},
    {"file": "ui/sign", "sel": ".sign", "nine": (40, 14)},
    {"file": "ui/heading", "sel": ".prose h2", "nine": (40, 14)},
    {"file": "ui/panel", "sel": ".facts li,.prose table", "nine": (32, 12)},
    {"file": "ui/note", "sel": ".note", "nine": (40, 14)},
    {"file": "ui/play-cta", "sel": ".play-cta", "nine": (64, 24), "extra": ".play-cta{background-image:none}"},
    {"file": "ui/tag", "sel": ".tag", "nine": (24, 8)},
    {"file": "ui/pill", "sel": ".eyebrow,.card-play,.cat", "nine": (30, 10), "extra": ".eyebrow,.cat{color:var(--ink)}"},
    {"file": "ui/art-frame", "sel": ".hero-art,.game-hero .card-art,.post-header .card-art", "nine": (48, 18), "fill": False,
     "extra": ".hero-art,.game-hero .card-art,.post-header .card-art{background-clip:padding-box}"},
    # 帯・背景
    {"file": "bg/header", "css": ".site-header{background:url('{u}') repeat-x center / auto 100%;border-bottom:0}"},
    {"file": "bg/footer", "css": ".site-footer{background:var(--ink) url('{u}') repeat center / 480px auto}"},
    {"file": "ui/marquee", "css": ".marquee-lights{height:18px;background:url('{u}') repeat-x 0 0 / auto 100%;animation:none}"},
    {"file": "ui/marquee-alt", "css": ".marquee-lights.alt{background:url('{u}') repeat-x 0 0 / auto 100%}"},
    {"file": "ui/table-head", "css": ".prose tr:first-child th{background:var(--ink) url('{u}') center / cover}"},
    # 小さな部品（アイコン）
    {"file": "ui/bullet", "css": ".prose h2::before{background:url('{u}') center / contain no-repeat;border:0;box-shadow:none;width:30px;height:30px}"},
    {"file": "ui/bullet-small", "css": ".prose h3::before{background:url('{u}') center / contain no-repeat;border:0;transform:none;width:18px;height:18px}"},
    {"file": "ui/note-icon", "css": ".note::before{content:'';background:url('{u}') center / contain no-repeat;border:0;width:28px;height:28px}"},
    {"file": "ui/play-icon", "css": ".btn-play::before{border:0;width:20px;height:20px;background:url('{u}') center / contain no-repeat}"},
    {"file": "ui/arrow", "css": ".link-more::after{border:0;transform:none;width:16px;height:16px;background:url('{u}') center / contain no-repeat}"},
    {"file": "ui/list-dot", "css": ".prose ul{list-style:none;padding-left:1.7em}.prose ul>li{position:relative}"
                                    ".prose ul>li::before{content:'';position:absolute;left:-1.35em;top:.5em;width:.85em;height:.85em;"
                                    "background:url('{u}') center / contain no-repeat}"},
]


def build_skin():
    rules = []
    for part in SKIN:
        u = find_asset(f"/assets/img/{part['file']}.png")
        if not u:
            continue
        if "nine" in part:
            s, w = part["nine"]
            fill = " fill" if part.get("fill", True) else ""
            reset = NINE_RESET if fill else NINE_RESET.replace("background:transparent;", "")
            rules.append(
                f"{part['sel']}{{{reset}border-width:{w}px;"
                f"border-image:url('{u}') {s}{fill} / {w}px / 0 stretch}}"
            )
        if "css" in part:
            rules.append(part["css"].replace("{u}", u))
        if "extra" in part:
            rules.append(part["extra"])
    if not rules:
        return False
    (DIST / "assets" / "skin.css").write_text(
        "/* site/assets/img/ の画像から自動生成。手で編集しない */\n" + "\n".join(rules) + "\n",
        encoding="utf-8",
    )
    return True


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def page_path(rel):
    if rel.name == "index.html":
        path = "/" + str(rel.parent).replace("\\", "/") + "/"
        return "/" if path == "/./" else path
    return "/" + str(rel).replace("\\", "/")


def post_thumb(post):
    return post.get("thumb") or f"/assets/img/blog/{post['slug']}.webp"


def post_card(post):
    return f"""        <a class="card c-blog" href="{post['path']}">
            <div class="card-art" data-img="{post_thumb(post)}"><span class="art-label">{esc(post.get('label', 'BLOG'))}</span></div>
            <div class="card-body">
                <div class="post-meta"><time datetime="{post['date']}">{post['date'].replace('-', '.')}</time><span class="cat">{esc(post.get('category', '開発日記'))}</span></div>
                <h3>{esc(post['title'])}</h3>
                <p>{esc(post.get('excerpt', post['description']))}</p>
            </div>
        </a>"""


def wrap_post(post, body, prev_post, next_post):
    nav = []
    nav.append(f'<a class="btn btn-sub" href="{prev_post["path"]}">前の記事</a>' if prev_post else "<span></span>")
    nav.append(f'<a class="btn btn-sub" href="{next_post["path"]}">次の記事</a>' if next_post else "<span></span>")
    return f"""<div class="narrow">
    <p class="breadcrumb"><a href="/">トップ</a> / <a href="/blog/">ブログ</a> / {esc(post['title'])}</p>
</div>
<header class="post-header narrow">
    <div class="post-meta"><time datetime="{post['date']}">{post['date'].replace('-', '.')}</time><span class="cat">{esc(post.get('category', '開発日記'))}</span></div>
    <h1>{esc(post['title'])}</h1>
    <div class="card-art c-blog" data-img="{post_thumb(post)}"><span class="art-label">{esc(post.get('label', 'BLOG'))}</span></div>
</header>
<article class="narrow prose c-blog">
{body}
    <nav class="post-nav" aria-label="記事の移動">{nav[0]}{nav[1]}</nav>
</article>
"""


def blog_index(posts):
    cards = "\n".join(post_card(p) for p in posts)
    return f"""<section class="page-hero wrap">
    <p class="eyebrow">BLOG</p>
    <h1>ブログ</h1>
    <p class="lead">ゲームを作りながら考えたこと、仕様の決め方、つまずいたところと直し方を書いています。遊ぶときの裏話としてどうぞ。</p>
</section>
<section class="section wrap">
    <div class="post-list">
{cards}
    </div>
</section>
"""


def latest_posts_section(posts):
    if not posts:
        return ""
    cards = "\n".join(post_card(p) for p in posts[:3])
    return f"""<section class="section wrap">
    <div class="section-head">
        <h2 class="sign"><span class="sign-icon" style="--c: var(--pink)" data-img="/assets/img/icons/blog.png"></span>新着ブログ</h2>
        <a class="link-more" href="/blog/">すべて見る</a>
    </div>
    <div class="post-list">
{cards}
    </div>
</section>"""


def render(layout, meta, body, path):
    page_title = meta["title"]
    full_title = page_title if meta.get("raw_title") else f"{page_title}｜yurand"
    og = find_asset(meta.get("og_image", "/assets/img/brand/og.png")) or find_asset("/assets/img/brand/og.png") or "/nickname/og-image.png"
    html = (
        layout.replace("{{title}}", esc(full_title))
        .replace("{{description}}", esc(meta["description"]))
        .replace("{{canonical}}", BASE_URL + path)
        .replace("{{og_type}}", meta.get("og_type", "article"))
        .replace("{{og_image}}", BASE_URL + og)
        .replace("{{nav_" + meta.get("nav", "") + "}}", ' aria-current="page"')
        .replace("{{content}}", body)
    )
    return re.sub(r"\{\{nav_[a-z]*\}\}", "", html)


def render_pages():
    layout = (SITE / "_layout.html").read_text(encoding="utf-8")
    skin = '<link rel="stylesheet" href="/assets/skin.css">' if build_skin() else ""
    layout = layout.replace("{{skin_css}}", skin)
    pages = []
    for src in sorted(PAGES.rglob("*.html")):
        text = src.read_text(encoding="utf-8")
        m = META_RE.match(text)
        if not m:
            raise SystemExit(f"meta がありません: {src}")
        meta = json.loads(m.group(1))
        rel = src.relative_to(PAGES)
        pages.append({"meta": meta, "body": text[m.end():], "rel": rel, "path": page_path(rel)})

    # ブログ記事（pages/blog/<slug>/index.html, meta に "type": "post"）
    posts = []
    for pg in pages:
        if pg["meta"].get("type") == "post" and not pg["meta"].get("draft"):
            post = dict(pg["meta"])
            post["slug"] = pg["rel"].parent.name
            post["path"] = pg["path"]
            posts.append(post)
    posts.sort(key=lambda p: p["date"], reverse=True)

    if posts:
        layout = layout.replace("{{nav_blog_item}}", '<a href="/blog/"{{nav_blog}}>ブログ</a>')
        layout = layout.replace("{{footer_blog_item}}", '<a href="/blog/">ブログ</a>')
    else:
        layout = layout.replace("{{nav_blog_item}}", "").replace("{{footer_blog_item}}", "")

    urls = []

    def emit(path, meta, body):
        out = DIST / path.lstrip("/")
        if path.endswith("/"):
            out = out / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(apply_slots(render(layout, meta, body, path)), encoding="utf-8")
        if not meta.get("noindex"):
            urls.append((path, meta.get("priority", "0.6")))

    by_path = {p["path"]: p for p in posts}
    for pg in pages:
        meta, body, path = pg["meta"], pg["body"], pg["path"]
        if meta.get("type") == "post":
            if meta.get("draft"):
                continue
            i = posts.index(by_path[path])
            older = posts[i + 1] if i + 1 < len(posts) else None
            newer = posts[i - 1] if i > 0 else None
            body = wrap_post(by_path[path], body, older, newer)
            meta = dict(meta, nav="blog", og_image=post_thumb(by_path[path]))
        body = body.replace("{{latest_posts}}", latest_posts_section(posts))
        emit(path, meta, body)

    if posts:
        emit("/blog/", {
            "title": "ブログ",
            "description": "yurand のブログ。自作ゲームの開発日記、仕様の決め方、遊び方の補足を書いています。",
            "nav": "blog", "og_type": "website", "priority": "0.7",
        }, blog_index(posts))
    return urls


def copy_static():
    for item in SITE.iterdir():
        if item.name in ("pages", "_layout.html"):
            continue
        dest = DIST / item.name
        if item.is_dir():
            shutil.copytree(item, dest, dirs_exist_ok=True,
                            ignore=shutil.ignore_patterns(".gitkeep", ".DS_Store"))
        else:
            shutil.copy2(item, dest)


def copy_filtered(src: Path, dest: Path):
    def ignore(dirpath, names):
        at_root = Path(dirpath).resolve() == src.resolve()
        return [
            n for n in names
            if n in STATIC_EXCLUDE
            or n.endswith(STATIC_EXCLUDE_SUFFIX)
            or n.startswith(".")
            # リポジトリ直下の .js は開発用スクリプト（ゲーム本体は js/ と data/ にある）
            or (at_root and n.endswith(".js"))
        ]
    shutil.copytree(src, dest, ignore=ignore, dirs_exist_ok=True)


def build_games():
    WORK.mkdir(exist_ok=True)
    for g in GAMES:
        repo_dir = WORK / g["id"]
        if repo_dir.exists():
            shutil.rmtree(repo_dir)
        run(["git", "clone", "--depth", "1"] + (["--branch", g["branch"]] if g.get("branch") else []) + [g["repo"], str(repo_dir)])
        dest = DIST / "games" / g["id"] / "play"
        # dir があれば、リポジトリの中のそのフォルダをゲームとして使う
        src_dir = repo_dir / g["dir"] if g.get("dir") else repo_dir
        if g["type"] == "vite":
            run(["npm", "ci", "--no-audit", "--no-fund"], cwd=src_dir)
            run(["npm", "run", "build"], cwd=src_dir)
            shutil.copytree(src_dir / "dist", dest, dirs_exist_ok=True)
        else:
            copy_filtered(src_dir, dest)
        patch = g.get("patch")
        if patch:
            for f in dest.glob(patch["glob"]):
                s = f.read_text(encoding="utf-8")
                for a, b in patch["replace"]:
                    s = s.replace(a, b)
                f.write_text(s, encoding="utf-8")
        # ゲーム本体の画面は文章がほぼないので検索結果には出さず、紹介ページで評価してもらう
        index = dest / "index.html"
        html = index.read_text(encoding="utf-8")
        if 'name="robots"' not in html:
            html = re.sub(
                r"<head([^>]*)>",
                lambda m: f'<head{m.group(1)}>\n    <meta name="robots" content="noindex">',
                html,
                count=1,
            )
            index.write_text(html, encoding="utf-8")
    build_fever_check()


def build_fever_check():
    """確認用（マージしない）: スロット2の本体はそのままに、フィーバーから始まる fever.html を横に作る。"""
    play = DIST / "games" / "taiyaki-slot2" / "play"
    html = (play / "index.html").read_text(encoding="utf-8")
    head, tail = (ROOT / "scripts" / "fever-check.html").read_text(encoding="utf-8").split("<!--split-->")
    assert html.count("</head>") == 1 and html.count("</body>") == 1
    html = html.replace("</head>", head + "</head>").replace("</body>", tail + "</body>")
    (play / "fever.html").write_text(html, encoding="utf-8")
    # 継続チャレンジの点検用。残り回数を ?left= で変えられる。抽選のコードはそのまま
    old = "    await startFever(FEVER_SPINS);\n"
    assert html.count(old) == 1
    (play / "fever-cont.html").write_text(html.replace(old, """    const q=new URLSearchParams(location.search), left=+q.get('left')||1;
    await startFever(left);
    // 残りを短くしたぶん、省いた回の当たりは本体の抽選で数えておく
    for(let i=left;i<FEVER_SPINS;i++) if(!['lose','fake','koge'].includes(lottery())) S.feverHits++;
    // 点検ページ用。いま何回目のチャレンジか・当たりの数・確率を読むだけ
    window.contInfo=()=>({n:S.contNo,h:S.feverHits,p:CONT_RATE(S.contNo,S.feverHits)});
    // 継続したあとの残りを1回まで短くする。省いた回の当たりは本体の抽選で数える
    window.contShort=()=>{ while(S.fever>1){ S.fever--; if(!['lose','fake','koge'].includes(lottery())) S.feverHits++; } $('#sub').textContent=`FEVER 残り ${S.fever} 回`; };
"""), encoding="utf-8")


def write_sitemap(urls):
    today = date.today().isoformat()
    entries = "\n".join(
        f"  <url><loc>{BASE_URL}{p}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>"
        for p, pr in urls
    )
    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{entries}\n</urlset>\n",
        encoding="utf-8",
    )


def main():
    with_games = "--no-games" not in sys.argv
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    copy_static()
    urls = render_pages()
    urls.append(("/nickname/", "0.7"))
    if with_games:
        build_games()
    write_sitemap(urls)
    print(f"done: {len(urls)} pages in sitemap, games={'yes' if with_games else 'skipped'}")


if __name__ == "__main__":
    main()
