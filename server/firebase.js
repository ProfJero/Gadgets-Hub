// Firebase helpers for Pages Functions: verify Firebase Auth ID tokens and read
// Firestore over REST. Reads go through Firestore security rules (with the caller's
// token, or anonymously), so a function can never see more than the caller could.
import { b64u } from './webpush.js';

export const PROJECT_ID = 'gadgets-hub-c4fac';
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

let jwksCache = { at: 0, keys: [] };
const getJwks = async () => {
  if (Date.now() - jwksCache.at < 3600_000 && jwksCache.keys.length) return jwksCache.keys;
  const res = await fetch(JWKS_URL, { cf: { cacheTtl: 3600 } });
  if (!res.ok) throw new Error('Could not load signing keys');
  jwksCache = { at: Date.now(), keys: (await res.json()).keys || [] };
  return jwksCache.keys;
};

const json = (bytes) => JSON.parse(new TextDecoder().decode(bytes));

/** Verifies a Firebase ID token (RS256, issuer, audience, expiry). Returns its claims. */
export async function verifyIdToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [h, p, s] = parts;
  const header = json(b64u.decode(h));
  const claims = json(b64u.decode(p));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Bad token header');
  const jwk = (await getJwks()).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Unknown signing key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u.decode(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error('Bad signature');
  const now = Math.floor(Date.now() / 1000);
  if (claims.aud !== PROJECT_ID || claims.iss !== `https://securetoken.google.com/${PROJECT_ID}`) throw new Error('Wrong project');
  if (!(claims.exp > now) || claims.iat > now + 300 || !claims.sub) throw new Error('Token expired');
  return { ...claims, uid: claims.sub };
}

/** Converts Firestore REST typed values into plain JS. */
export const fromFirestore = (v) => {
  if (!v || typeof v !== 'object') return v;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, fromFirestore(x)]));
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestore);
  return undefined;
};

/** Reads one document (subject to security rules). Returns null when missing or denied. */
export async function getDoc(path, idToken) {
  const res = await fetch(`${FS}/${path}`, { headers: idToken ? { Authorization: `Bearer ${idToken}` } : {} });
  if (!res.ok) return null;
  const d = await res.json();
  return { ...fromFirestore({ mapValue: { fields: d.fields || {} } }), _createTime: d.createTime, _updateTime: d.updateTime };
}

const STAFF = ['superadmin', 'admin', 'manager', 'staff'];

/** Verifies the bearer token and loads the caller's staff profile, or throws. */
export async function requireStaff(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const claims = await verifyIdToken(token);
  const profile = await getDoc(`users/${encodeURIComponent(claims.uid)}`, token);
  if (!profile || !STAFF.includes(profile.role) || profile.disabled === true) throw Object.assign(new Error('Staff only'), { status: 403 });
  const perms = profile.role === 'superadmin' ? ['orders', 'products', 'customers', 'marketing', 'reports', 'settings', 'staff'] : profile.permissions || [];
  return { uid: claims.uid, role: profile.role, perms, name: profile.name || '' };
}
