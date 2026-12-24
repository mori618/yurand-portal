// オンラインの記録（ランキング）。Cloudflare Pages Functions + D1（変数名 SCORES）
// GET  /api/scores/top?board=…        上位10件
// POST /api/scores/start  {board}      遊びはじめに呼ぶ。札（token）を返す
// POST /api/scores/submit {token,name,score,look}  終わったら呼ぶ。順位と上位10件を返す
//
// ゲームを足すときは BOARDS に1行ずつ足す。
//   minSec / maxSec: 札をもらってから送るまでの秒数として、ありえる範囲
//   maxPerSec: 1秒あたりにありえる点数の上限（書きかえた点数をはじく目安）
//   maxScore: どれだけ時間をかけても超えられない点数があるゲームの上限（なくてもよい）
//   looks: 記録と一緒に残せる見た目の番号（すべりとスウィングジャンプで使ったたい焼き）。ここにない番号は残さない
const SLIDE_LOOKS = Array.from({ length: 39 }, (_, i) => i + 2).filter(i => ![25, 26, 27, 35].includes(i)).map(i => 't' + String(i).padStart(2, '0'));
const BOARDS = {
  'taiyaki-match:time:5': { minSec: 90, maxSec: 900, maxPerSec: 4000 },
  'taiyaki-match:time:4': { minSec: 90, maxSec: 900, maxPerSec: 4000 },
  'taiyaki-match:free:5': { minSec: 5, maxSec: 6 * 3600, maxPerSec: 4000 },
  'taiyaki-match:free:4': { minSec: 5, maxSec: 6 * 3600, maxPerSec: 4000 },
  // 点数は進んだ距離（m）。いちばん短い回で2.4秒、いちばん速い瞬間でも秒速115mほど（自動で滑らせて測った値）
  'taiyaki-slide:dist': { minSec: 2, maxSec: 3600, maxPerSec: 120, looks: SLIDE_LOOKS },
  // 点数は飛んだ距離（m）。回る速さの上限で飛んでも約8,650m（swing-jump の node tools/sim.js で出した値）
  'swing-jump:dist': { minSec: 2, maxSec: 3600, maxPerSec: 300, maxScore: 9000, looks: SLIDE_LOOKS },
};
// 本番のアドレス。これ以外（確認用ページなど）は記録を別にして、本番の表に混ぜない
const PROD_HOSTS = ['yurand.com', 'www.yurand.com', 'pokename-maker.pages.dev'];
const TOP_N = 10, NAME_MAX = 10;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

// 使ったたい焼きは、記録の表（scores）を変えずに別の表に置く。確認用は表も分ける
const looksTable = suffix => (suffix ? 'score_looks_preview' : 'score_looks');

async function setup(db, looks) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS score_tokens (token TEXT PRIMARY KEY, board TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY AUTOINCREMENT, board TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, created INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS scores_board_score ON scores (board, score DESC, created)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS ${looks} (score_id INTEGER PRIMARY KEY, look TEXT NOT NULL)`),
  ]);
}

function cleanName(s) {
  s = String(s ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim();
  s = [...s].slice(0, NAME_MAX).join('');
  return s || 'ななし';
}

const top = (db, board, looks) => db.prepare(`SELECT s.name, s.score, s.created, l.look FROM scores s LEFT JOIN ${looks} l ON l.score_id = s.id WHERE s.board = ? ORDER BY s.score DESC, s.created ASC LIMIT ?`).bind(board, TOP_N).all().then(r => r.results || []);

export async function onRequest({ request, env, params }) {
  const db = env.SCORES;
  if (!db) return json({ error: 'not_ready' }, 503);
  const url = new URL(request.url);
  const path = (params.path || []).join('/');
  const suffix = PROD_HOSTS.includes(url.hostname) ? '' : '@preview';
  const looks = looksTable(suffix);
  const boardOf = name => (BOARDS[name] ? name + suffix : null);
  try {
    await setup(db, looks);
    if (request.method === 'GET' && path === 'top') {
      const board = boardOf(url.searchParams.get('board'));
      if (!board) return json({ error: 'bad_board' }, 400);
      return json({ top: await top(db, board, looks) });
    }
    if (request.method !== 'POST') return json({ error: 'not_found' }, 404);
    const body = await request.json().catch(() => ({}));
    const now = Date.now();
    if (path === 'start') {
      const board = boardOf(body.board);
      if (!board) return json({ error: 'bad_board' }, 400);
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      const token = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
      await db.batch([
        db.prepare('DELETE FROM score_tokens WHERE created < ?').bind(now - 2 * 86400 * 1000),
        db.prepare('INSERT INTO score_tokens (token, board, created) VALUES (?, ?, ?)').bind(token, board, now),
      ]);
      return json({ token });
    }
    if (path === 'submit') {
      const token = String(body.token || '');
      const t = await db.prepare('SELECT board, created, used FROM score_tokens WHERE token = ?').bind(token).first();
      if (!t || t.used) return json({ error: 'bad_token' }, 400);
      const rule = BOARDS[t.board.replace(/@preview$/, '')];
      const sec = (now - t.created) / 1000, score = Number(body.score);
      if (!rule || sec < rule.minSec || sec > rule.maxSec) return json({ error: 'bad_time' }, 400);
      if (!Number.isInteger(score) || score < 0 || score > rule.maxPerSec * sec || score > (rule.maxScore || Infinity)) return json({ error: 'bad_score' }, 400);
      // 札を使ったことにする。同時に2回送られても1回しか通らないよう、used=0 のときだけ書きかえる
      const mark = await db.prepare('UPDATE score_tokens SET used = 1 WHERE token = ? AND used = 0').bind(token).run();
      if (!mark.meta || mark.meta.changes !== 1) return json({ error: 'bad_token' }, 400);
      const name = cleanName(body.name);
      const added = await db.prepare('INSERT INTO scores (board, name, score, created) VALUES (?, ?, ?, ?)').bind(t.board, name, score, now).run();
      if ((rule.looks || []).includes(body.look)) {
        await db.prepare(`INSERT INTO ${looks} (score_id, look) VALUES (?, ?)`).bind(added.meta.last_row_id, body.look).run();
      }
      const above = await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE board = ? AND score > ?').bind(t.board, score).first();
      return json({ rank: (above?.n || 0) + 1, name, top: await top(db, t.board, looks) });
    }
    return json({ error: 'not_found' }, 404);
  } catch (e) {
    return json({ error: 'server' }, 500);
  }
}
