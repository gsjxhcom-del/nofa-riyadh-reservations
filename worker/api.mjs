const labels = { review: 'قيد المراجعة', approved: 'موافقة مبدئية', awaiting_payment: 'بانتظار الدفع', confirmed: 'تم تأكيد حجزك', rejected: 'مرفوض' };
// A preliminary approval is a dated decision during review.
const statusExpression = "CASE WHEN status = 'review' AND preliminary_approval_at IS NOT NULL THEN 'approved' ELSE status END";
const visibleStatus = statusExpression + " AS status";
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const digest = async value => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
// Opt in only on Sites, whose trusted ingress must strip client-supplied identity headers.
// Other deployments deny administrative access until an independently verified auth gateway is integrated.
const isAdmin = (request, env) => Boolean(env.ADMIN_AUTH_MODE === 'sites' && request.headers.get('oai-authenticated-user-id') && env.ADMIN_EMAIL && request.headers.get('oai-authenticated-user-email')?.toLowerCase() === env.ADMIN_EMAIL.toLowerCase());
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(id);
const validToken = token => typeof token === 'string' && /^[A-Za-z0-9_-]{40,100}$/.test(token);
class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const MAX_BODY_BYTES = 12000;

async function readBody(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new InputError('صيغة الطلب غير صحيحة.', 415);
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) throw new InputError('حجم الطلب أكبر من المسموح.', 413);
  const reader = request.body?.getReader();
  if (!reader) throw new InputError('تفاصيل الطلب مطلوبة.');
  let text = '', bytes = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) { await reader.cancel(); throw new InputError('حجم الطلب أكبر من المسموح.', 413); }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('تفاصيل الطلب غير صحيحة.');
    return body;
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('تعذر قراءة الطلب.');
  } finally { reader.releaseLock(); }
}

function normalizePhone(value) {
  if (typeof value !== 'string' || value.length > 25 || !/^\+?[0-9 ]+$/.test(value.trim())) return null;
  const phone = value.trim().replace(/ /g, '');
  return /^\+?[0-9]{8,15}$/.test(phone) ? phone : null;
}

function normalizedRequest(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) return null;
  const fields = {
    stay: ['unit','checkin','checkout','adults','kids'],
    activity: ['activity','activityDate','activityTime','participants','giraffe','elephant','ageConfirmed'],
    combined: ['unit','checkin','checkout','adults','kids','activity','activityDate','activityTime','participants','giraffe','elephant','ageConfirmed'],
    service: ['service','serviceDate','servicePeople','serviceHours','serviceTime','serviceFreeAge5']
  };
  if (!Object.hasOwn(fields, request.mode)) return null;
  return Object.fromEntries([['mode', request.mode], ...fields[request.mode].filter(key => Object.hasOwn(request,key)).map(key => [key,request[key]])]);
}

function safePushEndpoint(endpoint) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (url.hostname === 'fcm.googleapis.com' || url.hostname.endsWith('.push.apple.com') || url.hostname === 'web.push.apple.com' || url.hostname === 'updates.push.services.mozilla.com');
  } catch { return false; }
}

async function pushPing(env, endpoint) {
  const origin = new URL(endpoint).origin;
  const header = b64(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64(new TextEncoder().encode(JSON.stringify({ aud: origin, exp: Math.floor(Date.now()/1000) + 3600, sub: 'mailto:' + env.ADMIN_EMAIL })));
  const input = header + '.' + claims;
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const signature = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input)));
  const response = await fetch(endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Authorization: 'vapid t=' + input + '.' + signature + ', k=' + env.VAPID_PUBLIC_KEY }, body: null, redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (response.status === 404 || response.status === 410) {
    await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).run();
  } else {
    await env.DB.prepare('UPDATE push_subscriptions SET last_error = ? WHERE endpoint = ?').bind(response.ok ? null : 'HTTP ' + response.status, endpoint).run();
  }
}

async function notifyAdmin(env) {
  const subscriptions = await env.DB.prepare('SELECT endpoint FROM push_subscriptions').all();
  await Promise.allSettled(subscriptions.results.map(async ({ endpoint }) => {
    try { await pushPing(env, endpoint); }
    catch { await env.DB.prepare('UPDATE push_subscriptions SET last_error = ? WHERE endpoint = ?').bind('تعذر إرسال الإشعار. أعد تفعيل الإشعارات.', endpoint).run(); }
  }));
}

async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const admin = url.pathname.startsWith('/api/admin/');
  if (admin && !isAdmin(request, env)) return json({ error: 'سجّل الدخول بحساب مالك المنصة.' }, 403);
  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return json({ error: 'مصدر الطلب غير مسموح.' }, 403);
  if (request.method === 'GET' && url.pathname === '/api/admin/config') return json({ publicKey: env.VAPID_PUBLIC_KEY, labels });

  if (url.pathname === '/api/requests' && request.method === 'POST') {
    const body = await readBody(request);
    const phone = normalizePhone(body.phone);
    if (!validId(body.requestKey) || !validToken(body.token) || typeof body.name !== 'string' || !body.name.trim() || body.name.length > 80 || !phone) return json({ error: 'أدخل اسمك ورقم جوالك بشكل صحيح.' }, 400);
    if (body.email != null && typeof body.email !== 'string') return json({ error: 'أدخل بريدًا إلكترونيًا صحيحًا.' }, 400);
    if (body.carPlate != null && typeof body.carPlate !== 'string') return json({ error: 'أدخل رقم لوحة السيارة بشكل صحيح.' }, 400);
    const email = (body.email || '').trim();
    const carPlate = (body.carPlate || '').trim();
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return json({ error: 'أدخل بريدًا إلكترونيًا صحيحًا.' }, 400);
    if (carPlate && (carPlate.length > 30 || !/^[\p{L}\p{M}\p{N} -]+$/u.test(carPlate))) return json({ error: 'رقم اللوحة يقبل الأحرف والأرقام والمسافات والشرطة حتى 30 حرفًا.' }, 400);
    const tokenHash = await digest(body.token);
    const existing = await env.DB.prepare(`SELECT id, token_hash, ${visibleStatus} FROM booking_requests WHERE request_key = ?`).bind(body.requestKey).first();
    if (existing) {
      if (existing.token_hash !== tokenHash) return json({ error: 'تعذر استعادة الطلب.' }, 409);
      return json({ id: existing.id, status: existing.status });
    }
    const details = normalizedRequest(body.request);
    if (!details) return json({ error: 'تفاصيل الحجز مطلوبة.' }, 400);
    const quote = getQuote(details);
    if (quote.error) return json({ error: quote.error }, 400);
    const bucket = Math.floor(Date.now()/3600000);
    const ipHash = await digest((request.headers.get('CF-Connecting-IP') || 'unknown') + ':' + bucket);
    const rate = await env.DB.prepare('INSERT INTO booking_limits (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count').bind(ipHash).first();
    if (rate.count > 20) return json({ error: 'تم تجاوز عدد الطلبات. حاول لاحقًا.' }, 429);
    const id = crypto.randomUUID();
    const payload = { ...details, email, carPlate, notes: typeof body.notes === 'string' ? body.notes.slice(0,300) : '' };
    await env.DB.batch([
      env.DB.prepare('INSERT INTO booking_requests (id, request_key, token_hash, payload, quote, guest_name, phone) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(request_key) DO NOTHING').bind(id, body.requestKey, tokenHash, JSON.stringify(payload), JSON.stringify(quote), body.name.trim(), phone),
      env.DB.prepare("INSERT INTO booking_history (booking_id, status, actor) SELECT id, 'review', 'guest' FROM booking_requests WHERE id = ?").bind(id)
    ]);
    const saved = await env.DB.prepare(`SELECT id, ${visibleStatus} FROM booking_requests WHERE request_key = ? AND token_hash = ?`).bind(body.requestKey, tokenHash).first();
    if (!saved) return json({ error: 'تعذر حفظ الطلب. حاول مجددًا.' }, 409);
    if (saved.id === id) ctx.waitUntil(notifyAdmin(env));
    return json(saved, 201);
  }
  if (url.pathname.startsWith('/api/status/') && request.method === 'GET') {
    const id = url.pathname.split('/').at(-1);
    const token = request.headers.get('X-Booking-Token') || '';
    if (!validId(id) || !validToken(token)) return json({ error: 'بيانات المتابعة مطلوبة.' }, 404);
    const row = await env.DB.prepare(`SELECT id, ${visibleStatus}, updated_at FROM booking_requests WHERE id = ? AND token_hash = ?`).bind(id, await digest(token)).first();
    return row ? json(row) : json({ error: 'تعذر العثور على الطلب.' }, 404);
  }
  if (url.pathname === '/api/admin/requests' && request.method === 'GET') {
    const status = url.searchParams.get('status') || '';
    const search = (url.searchParams.get('q') || '').trim().slice(0,80);
    const page = Number(url.searchParams.get('page') || '1');
    const limit = 50;
    if ((status && !Object.hasOwn(labels,status)) || !Number.isSafeInteger(page) || page < 1 || page > 100000) return json({error:'خيارات البحث غير صحيحة.'},400);
    const where = [], args = [];
    if (status) { where.push(statusExpression + ' = ?'); args.push(status); }
    if (search) { where.push('(instr(lower(guest_name),lower(?)) > 0 OR instr(phone,?) > 0 OR instr(id,?) > 0)'); args.push(search,search.replace(/ /g,''),search); }
    const predicate = where.length ? ' WHERE ' + where.join(' AND ') : '';
    const count = await env.DB.prepare('SELECT COUNT(*) AS count FROM booking_requests'+predicate).bind(...args).first();
    const result = await env.DB.prepare(`SELECT b.id, b.guest_name, b.phone, b.payload, b.quote, ${visibleStatus}, b.revision, b.created_at, b.updated_at,
      CASE WHEN json_extract(b.payload,'$.mode') IN ('stay','combined') THEN (
        SELECT COUNT(*) FROM booking_requests other
        WHERE other.id != b.id AND other.status = 'confirmed'
          AND json_extract(other.payload,'$.mode') IN ('stay','combined')
          AND json_extract(other.payload,'$.unit') = json_extract(b.payload,'$.unit')
          AND json_extract(other.payload,'$.checkin') < json_extract(b.payload,'$.checkout')
          AND json_extract(other.payload,'$.checkout') > json_extract(b.payload,'$.checkin')
      ) ELSE 0 END AS overlappingConfirmed
      FROM booking_requests b${predicate} ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`).bind(...args,limit,(page-1)*limit).all();
    const rows = result.results.map(row=>({...row, payload:JSON.parse(row.payload), quote:JSON.parse(row.quote)}));
    return json({requests:rows,total:count.count,page,limit});
  }
  if (url.pathname.startsWith('/api/admin/requests/') && url.pathname.endsWith('/history') && request.method === 'GET') {
    const id = url.pathname.split('/').at(-2);
    if (!validId(id)) return json({error:'رقم الطلب غير صحيح.'},400);
    const booking = await env.DB.prepare('SELECT id FROM booking_requests WHERE id = ?').bind(id).first();
    if (!booking) return json({error:'الطلب غير موجود.'},404);
    const result = await env.DB.prepare('SELECT status, actor, created_at FROM booking_history WHERE booking_id = ? ORDER BY id DESC LIMIT 200').bind(id).all();
    return json({history:result.results});
  }
  if (url.pathname.startsWith('/api/admin/requests/') && request.method === 'PATCH') {
    const id = url.pathname.split('/').at(-1);
    const body = await readBody(request);
    if (!validId(id) || !Object.hasOwn(labels, body.status) || !Number.isInteger(body.revision)) return json({ error: 'الحالة غير صحيحة.' }, 400);
    const actor = request.headers.get('oai-authenticated-user-id');
    const results = await env.DB.batch([
      env.DB.prepare('INSERT INTO booking_history (booking_id, status, actor) SELECT id, ?, ? FROM booking_requests WHERE id = ? AND revision = ?').bind(body.status, actor, id, body.revision),
      env.DB.prepare('UPDATE booking_requests SET status = ?, preliminary_approval_at = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND revision = ?').bind(body.status === 'approved' ? 'review' : body.status, Number(body.status === 'approved'), id, body.revision)
    ]);
    if (results[1].meta.changes !== 1) return json({ error: 'تغير الطلب من جلسة أخرى. حدّث القائمة ثم حاول مجددًا.' }, 409);
    return json({ ok: true });
  }
  if (url.pathname === '/api/admin/push' && request.method === 'POST') {
    const body = await readBody(request);
    if (typeof body.endpoint !== 'string' || body.endpoint.length > 2000 || !safePushEndpoint(body.endpoint)) return json({ error: 'عنوان الإشعارات غير صالح.' }, 400);
    const owner = request.headers.get('oai-authenticated-user-id');
    await env.DB.prepare('INSERT INTO push_subscriptions (endpoint, owner_id) VALUES (?, ?) ON CONFLICT(endpoint) DO UPDATE SET owner_id = excluded.owner_id').bind(body.endpoint, owner).run();
    return json({ ok: true });
  }
  if (url.pathname === '/api/admin/push-test' && request.method === 'POST') {
    const body = await readBody(request);
    const row = await env.DB.prepare('SELECT endpoint FROM push_subscriptions WHERE endpoint = ?').bind(body.endpoint).first();
    if (!row) return json({ error: 'فعّل الإشعارات أولًا.' }, 400);
    await pushPing(env, row.endpoint);
    const state = await env.DB.prepare('SELECT last_error FROM push_subscriptions WHERE endpoint = ?').bind(row.endpoint).first();
    return state && !state.last_error ? json({ ok: true }) : json({ error: state?.last_error || 'انتهى اشتراك الإشعارات. أعد تفعيله.' }, 502);
  }
  return json({ error: 'المسار غير موجود.' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await handleApi(request, env, ctx); }
      catch (error) { if (error instanceof InputError) return json({error: error.message},error.status); console.error('Booking API failed', error.name); return json({ error: 'تعذر إتمام العملية. أعد المحاولة.' }, 500); }
    }
    let path;
    try { path = decodeURI(url.pathname); } catch { return new Response('مسار غير صالح', { status: 400 }); }
    if ((path === '/admin' || path.startsWith('/admin/')) && !isAdmin(request, env)) {
      if (env.ADMIN_AUTH_MODE === 'sites' && !request.headers.get('oai-authenticated-user-id')) return Response.redirect(url.origin + '/signin-with-chatgpt?return_to=%2Fadmin%2F', 302);
      return new Response('هذه الصفحة مخصصة لمالك المنصة.', { status: 403 });
    }
    if (path.endsWith('/')) path += 'index.html';
    const asset = ASSETS[path];
    if (!asset) return new Response('الصفحة غير موجودة', { status: 404 });
    const bytes = Uint8Array.from(atob(asset.data), char => char.charCodeAt(0));
    return new Response(request.method === 'HEAD' ? null : bytes, { headers: { 'Content-Type': asset.type, 'Cache-Control': path.startsWith('/admin') ? 'no-store' : 'public, max-age=60', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', ...(path === '/sw.js' ? { 'Service-Worker-Allowed': '/' } : {}) } });
  }
};
