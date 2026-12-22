// 端末間の共有 API
//   PUT    共有を始める（同期コードの置き場を作る）
//   POST   変更を送り、前回以降の変更を受け取る
//   DELETE 共有データをすべて消す
const CODE = /^[0-9A-HJKMNP-TV-Z]{20}$/;
const MAX_BODY = 1_500_000; // 文字数
const MAX_CHANGES = 500;
const MAX_RECORDS = 5000;
const MAX_DATA = 18_000;
const NEW_SPACES_PER_DAY = 100; // いたずらによる大量作成の歯止め

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

async function spaceOf(request) {
  const code = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!CODE.test(code)) return null;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`log-film:${code}`));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

function cleanChange(c, now) {
  if (!c || typeof c.id !== 'string' || !c.id || c.id.length > 80) return null;
  if (!Number.isFinite(c.t) || c.t < 0) return null;
  // 時計が進んだ端末の変更が、いつまでも優先されないようにする
  const t = Math.min(Math.floor(c.t), now);
  if (c.x) return { id: c.id, t, x: 1, data: '' };
  if (typeof c.data !== 'string' || c.data.length > MAX_DATA) return null;
  try {
    const m = JSON.parse(c.data);
    if (!m || m.id !== c.id || typeof m.title !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(m.date)) return null;
  } catch {
    return null;
  }
  return { id: c.id, t, x: 0, data: c.data };
}

export async function onRequest({ request, env }) {
  const db = env.DB;
  if (!db) return json({ error: 'unavailable' }, 503);
  const space = await spaceOf(request);
  if (!space) return json({ error: 'bad_code' }, 401);
  const now = Date.now();

  if (request.method === 'PUT') {
    const made = await db.prepare(
      'INSERT INTO spaces (space, rev, created_at) SELECT ?1, 0, ?2 WHERE (SELECT COUNT(*) FROM spaces WHERE created_at > ?3) < ?4 ON CONFLICT DO NOTHING'
    ).bind(space, now, now - 86_400_000, NEW_SPACES_PER_DAY).run();
    return made.meta.changes ? json({ ok: true }, 201) : json({ error: 'busy' }, 429);
  }

  if (request.method === 'DELETE') {
    await db.batch([
      db.prepare('DELETE FROM records WHERE space = ?1').bind(space),
      db.prepare('DELETE FROM spaces WHERE space = ?1').bind(space)
    ]);
    return json({ ok: true });
  }

  if (request.method !== 'POST') return json({ error: 'method' }, 405);

  const text = await request.text();
  if (text.length > MAX_BODY) return json({ error: 'too_large' }, 413);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'bad_json' }, 400);
  }
  const since = Number.isInteger(body?.since) && body.since >= 0 ? body.since : 0;
  const raw = Array.isArray(body?.changes) ? body.changes : [];
  if (raw.length > MAX_CHANGES) return json({ error: 'too_large' }, 413);
  const changes = [];
  const rejected = [];
  raw.forEach(c => {
    const ok = cleanChange(c, now);
    if (ok) changes.push(ok);
    else rejected.push(String(c?.id ?? ''));
  });

  const row = await db.prepare('SELECT (SELECT COUNT(*) FROM records WHERE space = ?1) AS n FROM spaces WHERE space = ?1').bind(space).first();
  if (!row) return json({ error: 'not_found' }, 404);
  if (row.n + changes.length > MAX_RECORDS + MAX_CHANGES) return json({ error: 'full' }, 413);

  // batch は1つのトランザクション。版番号と中身がずれない
  const steps = [];
  if (changes.length) {
    steps.push(
      db.prepare('UPDATE spaces SET rev = rev + 1 WHERE space = ?1').bind(space),
      db.prepare(`
        INSERT INTO records (space, id, data, updated_at, deleted, rev)
        SELECT ?1, json_extract(value, '$.id'), json_extract(value, '$.data'), json_extract(value, '$.t'), json_extract(value, '$.x'), s.rev
        FROM json_each(?2) JOIN spaces s ON s.space = ?1
        WHERE true
        ON CONFLICT (space, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, deleted = excluded.deleted, rev = excluded.rev
        WHERE excluded.updated_at > records.updated_at`).bind(space, JSON.stringify(changes))
    );
  }
  steps.push(
    db.prepare('SELECT rev FROM spaces WHERE space = ?1').bind(space),
    db.prepare('SELECT id, data, updated_at AS t, deleted AS x FROM records WHERE space = ?1 AND rev > ?2 ORDER BY rev').bind(space, since)
  );
  const out = await db.batch(steps);
  const rev = out[out.length - 2].results[0]?.rev;
  if (rev === undefined) return json({ error: 'not_found' }, 404);
  return json({ rev, rejected, changes: out[out.length - 1].results });
}
