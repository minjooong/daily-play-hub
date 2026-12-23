/* 하루놀이터 — 문의 접수 API (Cloudflare Pages Functions + D1)
   POST /api/contact  { category, message, reply_contact?, website? } */

const ALLOWED_CATEGORIES = ['idea', 'bug', 'ad', 'etc'];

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

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status,
    headers: JSON_HEADERS
  });
}

async function ensureTable(db) {
  await db.prepare(CREATE_TABLE_SQL).run();
}

export async function onRequestPost({ request, env }) {
  let body = null;
  try {
    body = await request.json();
  } catch (err) {
    return json({ ok: false, error: '잘못된 요청이에요. 새로고침 후 다시 시도해 주세요.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ ok: false, error: '잘못된 요청이에요. 새로고침 후 다시 시도해 주세요.' }, 400);
  }

  // 스팸 방지용 honeypot — 값이 채워져 있으면 저장하지 않고 성공으로 응답
  const honeypot = typeof body.website === 'string' ? body.website.trim() : '';
  if (honeypot !== '') {
    return json({ ok: true }, 200);
  }

  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const replyContact = typeof body.reply_contact === 'string' ? body.reply_contact.trim() : '';

  if (!ALLOWED_CATEGORIES.includes(category)) {
    return json({ ok: false, error: '유형을 다시 선택해 주세요.' }, 400);
  }
  if (message.length < 5 || message.length > 2000) {
    return json({ ok: false, error: '내용은 5자 이상 2000자 이하로 적어 주세요.' }, 400);
  }
  if (replyContact.length > 100) {
    return json({ ok: false, error: '답변받을 곳은 100자 이하로 적어 주세요.' }, 400);
  }

  if (!env || !env.DB) {
    return json({ ok: false, error: '지금은 문의를 받을 수 없어요. 잠시 후 다시 시도해 주세요.' }, 503);
  }

  try {
    await ensureTable(env.DB);
    const createdAt = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO inquiries (category, message, reply_contact, created_at, is_read) VALUES (?, ?, ?, ?, 0)'
    )
      .bind(category, message, replyContact, createdAt)
      .run();
    return json({ ok: true }, 201);
  } catch (err) {
    return json({ ok: false, error: '문의를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' }, 500);
  }
}

export async function onRequest(context) {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  }
  return json({ ok: false, error: 'Method Not Allowed' }, 405);
}
