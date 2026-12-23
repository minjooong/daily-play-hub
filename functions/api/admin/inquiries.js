/* 하루놀이터 — 문의 관리 API (Cloudflare Pages Functions + D1)
   Authorization: Bearer <ADMIN_TOKEN> 필요
     - env.ADMIN_TOKEN 이 있으면 원문 토큰과 직접 비교
     - env.ADMIN_TOKEN_SHA256 이 있으면 제시된 토큰의 SHA-256(hex)과 비교
       (Cloudflare 대시보드 입력칸이 여러 줄 textarea라 토큰 원문을 비밀 칸에
        주입할 수 없을 때를 위한 검증자(verifier) 저장 방식. 원문 토큰은 금고에만 있음)
     - 둘 다 없으면 503, 토큰 누락·불일치 시 401
   GET    /api/admin/inquiries              최신순 최대 200건 + 미확인 수
   PATCH  /api/admin/inquiries { id, is_read }
   DELETE /api/admin/inquiries?id=<id>  (또는 body { id }) */

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

const CREATE_TABLE_SQL =
  "CREATE TABLE IF NOT EXISTS inquiries (" +
  'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
  'category TEXT NOT NULL, ' +
  'message TEXT NOT NULL, ' +
  "reply_contact TEXT DEFAULT '', " +
  'created_at TEXT NOT NULL, ' +
  'is_read INTEGER NOT NULL DEFAULT 0' +
  ')';

function json(data, status, extraHeaders) {
  const headers = Object.assign({}, JSON_HEADERS, extraHeaders || {});
  return new Response(JSON.stringify(data), {
    status: status,
    headers: headers
  });
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0) {
    return false;
  }
  const enc = new TextEncoder();
  const ea = enc.encode(a);
  const eb = enc.encode(b);
  if (ea.length !== eb.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < ea.length; i++) {
    diff |= ea[i] ^ eb[i];
  }
  return diff === 0;
}

function getBearerToken(request) {
  const raw = request.headers.get('Authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return m ? m[1].trim() : '';
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function ensureTable(db) {
  await db.prepare(CREATE_TABLE_SQL).run();
}

async function getStats(db) {
  const row = await db
    .prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) AS unread FROM inquiries')
    .first();
  return {
    total: row && row.total != null ? Number(row.total) : 0,
    unread: row && row.unread != null ? Number(row.unread) : 0
  };
}

function parseId(value) {
  const n = typeof value === 'number' ? value : Number(String(value == null ? '' : value).trim());
  if (!Number.isInteger(n) || n <= 0) {
    return null;
  }
  return n;
}

async function readJsonBody(request) {
  try {
    const body = await request.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      return body;
    }
  } catch (err) {
    // 본문 없음/파싱 실패 → null
  }
  return null;
}

async function authorize(context) {
  const { request, env } = context;
  const rawToken = env && typeof env.ADMIN_TOKEN === 'string' ? env.ADMIN_TOKEN : '';
  const hashedToken = env && typeof env.ADMIN_TOKEN_SHA256 === 'string' ? env.ADMIN_TOKEN_SHA256.trim().toLowerCase() : '';
  if (!rawToken && !hashedToken) {
    return { error: json({ ok: false, error: '관리 기능이 아직 설정되지 않았어요.' }, 503) };
  }
  if (!env.DB) {
    return { error: json({ ok: false, error: '데이터베이스가 연결되지 않았어요.' }, 503) };
  }
  const token = getBearerToken(request);
  let allowed = false;
  if (token) {
    if (rawToken && safeEqual(token, rawToken)) {
      allowed = true;
    }
    if (!allowed && hashedToken) {
      try {
        const digest = await sha256Hex(token);
        allowed = safeEqual(digest, hashedToken);
      } catch (err) {
        allowed = false;
      }
    }
  }
  if (!allowed) {
    return {
      error: json({ ok: false, error: '인증이 필요해요.' }, 401, { 'WWW-Authenticate': 'Bearer' })
    };
  }
  return { env: env };
}

export async function onRequestGet(context) {
  const auth = await authorize(context);
  if (auth.error) {
    return auth.error;
  }
  try {
    await ensureTable(auth.env.DB);
    const result = await auth.env.DB.prepare(
      'SELECT id, category, message, reply_contact, created_at, is_read FROM inquiries ORDER BY id DESC LIMIT 200'
    ).all();
    const stats = await getStats(auth.env.DB);
    return json(
      {
        ok: true,
        inquiries: (result && result.results) || [],
        total: stats.total,
        unread: stats.unread
      },
      200
    );
  } catch (err) {
    return json({ ok: false, error: '문의 목록을 불러오지 못했어요.' }, 500);
  }
}

export async function onRequestPatch(context) {
  const auth = await authorize(context);
  if (auth.error) {
    return auth.error;
  }
  const body = await readJsonBody(context.request);
  const id = body ? parseId(body.id) : null;
  if (!id) {
    return json({ ok: false, error: '문의 번호가 올바르지 않아요.' }, 400);
  }
  let isRead;
  if (body && (body.is_read === true || body.is_read === 1 || body.is_read === '1')) {
    isRead = 1;
  } else if (body && (body.is_read === false || body.is_read === 0 || body.is_read === '0')) {
    isRead = 0;
  } else {
    return json({ ok: false, error: '읽음 상태 값이 올바르지 않아요.' }, 400);
  }
  try {
    await ensureTable(auth.env.DB);
    const result = await auth.env.DB.prepare('UPDATE inquiries SET is_read = ? WHERE id = ?')
      .bind(isRead, id)
      .run();
    const changes = result && result.meta ? Number(result.meta.changes || 0) : 0;
    if (changes === 0) {
      return json({ ok: false, error: '해당 문의를 찾을 수 없어요.' }, 404);
    }
    const stats = await getStats(auth.env.DB);
    return json({ ok: true, id: id, is_read: isRead, total: stats.total, unread: stats.unread }, 200);
  } catch (err) {
    return json({ ok: false, error: '읽음 상태를 바꾸지 못했어요.' }, 500);
  }
}

export async function onRequestDelete(context) {
  const auth = await authorize(context);
  if (auth.error) {
    return auth.error;
  }
  let id = null;
  try {
    const url = new URL(context.request.url);
    if (url.searchParams.has('id')) {
      id = parseId(url.searchParams.get('id'));
    }
  } catch (err) {
    id = null;
  }
  if (!id) {
    const body = await readJsonBody(context.request);
    if (body) {
      id = parseId(body.id);
    }
  }
  if (!id) {
    return json({ ok: false, error: '문의 번호가 올바르지 않아요.' }, 400);
  }
  try {
    await ensureTable(auth.env.DB);
    const result = await auth.env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run();
    const changes = result && result.meta ? Number(result.meta.changes || 0) : 0;
    if (changes === 0) {
      return json({ ok: false, error: '해당 문의를 찾을 수 없어요.' }, 404);
    }
    const stats = await getStats(auth.env.DB);
    return json({ ok: true, id: id, deleted: changes, total: stats.total, unread: stats.unread }, 200);
  } catch (err) {
    return json({ ok: false, error: '문의를 삭제하지 못했어요.' }, 500);
  }
}

export async function onRequest(context) {
  const method = context.request.method;
  if (method === 'GET') return onRequestGet(context);
  if (method === 'PATCH') return onRequestPatch(context);
  if (method === 'DELETE') return onRequestDelete(context);
  return json({ ok: false, error: 'Method Not Allowed' }, 405, { Allow: 'GET, PATCH, DELETE' });
}
