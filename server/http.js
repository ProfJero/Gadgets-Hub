export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

/** Only accept browser calls from our own site (blocks cross-site form posts). */
export const sameOrigin = (request) => {
  const origin = request.headers.get('origin');
  if (!origin) return true; // non-browser clients; endpoints still authenticate / re-verify
  return origin === new URL(request.url).origin;
};

export const readJson = async (request, max = 8192) => {
  const text = await request.text();
  if (text.length > max) throw Object.assign(new Error('Payload too large'), { status: 413 });
  try { return JSON.parse(text || '{}'); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
};

export const fail = (e) => json({ error: e.status ? e.message : 'Not allowed' }, e.status || 401);

export const sha256 = async (s) => {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
};
