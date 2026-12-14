// Unit tests for server/webpush.js: encrypt as the server, decrypt as a browser would
// (RFC 8291), and check the VAPID JWT signature (RFC 8292). Run: node tests/webpush.test.mjs
import assert from 'node:assert/strict';
import { encryptPayload, vapidHeader, b64u } from '../server/webpush.js';
import { deriveGeneration } from '../src/lib/search.js';

const { subtle } = globalThis.crypto;
const enc = new TextEncoder();
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info },
  await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log('ok  ', name); };

// A fake browser subscription
const ua = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const uaPublic = new Uint8Array(await subtle.exportKey('raw', ua.publicKey));
const authSecret = crypto.getRandomValues(new Uint8Array(16));
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: b64u.encode(uaPublic), auth: b64u.encode(authSecret) } };

await t('payload decrypts back to the original (aes128gcm)', async () => {
  const msg = JSON.stringify({ title: 'New order GH-ABCDEFGH', body: 'Ama · GH₵6,200' });
  const body = await encryptPayload(sub, msg);
  const salt = body.slice(0, 16);
  const rs = new DataView(body.buffer, body.byteOffset).getUint32(16);
  const idlen = body[20];
  const asPublic = body.slice(21, 21 + idlen);
  assert.equal(rs, 4096); assert.equal(idlen, 65);
  const asKey = await subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
  const ikm = await hkdf(authSecret, ecdh, cat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const plain = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), body.slice(21 + idlen)));
  assert.equal(plain[plain.length - 1], 2);
  assert.equal(new TextDecoder().decode(plain.slice(0, -1)), msg);
});

await t('each push uses a fresh salt and key', async () => {
  const a = await encryptPayload(sub, 'x'); const b = await encryptPayload(sub, 'x');
  assert.notDeepEqual(a.slice(0, 86), b.slice(0, 86));
});

await t('rejects malformed subscription keys', async () => {
  await assert.rejects(encryptPayload({ ...sub, keys: { p256dh: 'AAAA', auth: sub.keys.auth } }, 'x'));
});

await t('VAPID JWT is ES256-signed with the right audience', async () => {
  const k = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = b64u.encode(new Uint8Array(await subtle.exportKey('raw', k.publicKey)));
  const privateJwk = await subtle.exportKey('jwk', k.privateKey);
  const h = await vapidHeader(sub.endpoint, { publicKey, privateJwk, subject: 'https://jatgadgets.pages.dev' });
  const [, jwt, key] = h.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.equal(key, publicKey);
  const [hd, pl, sg] = jwt.split('.');
  const claims = JSON.parse(new TextDecoder().decode(b64u.decode(pl)));
  assert.equal(claims.aud, 'https://fcm.googleapis.com');
  assert.ok(claims.exp > Date.now() / 1000 && claims.exp <= Date.now() / 1000 + 86400);
  const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, b64u.decode(sg), enc.encode(`${hd}.${pl}`));
  assert.ok(ok);
});

await t('laptop generation is detected from processor names', async () => {
  const cases = {
    'Intel Core i5-1135G7': '11th Gen Intel', 'Intel Core i7-12700H': '12th Gen Intel', 'Intel Core i5-10210U': '10th Gen Intel',
    'i7-8650U': '8th Gen Intel', 'Intel Core i3-1215U': '12th Gen Intel', 'Core i5 (11th Gen)': '11th Gen Intel',
    'Apple M2 8-core CPU': 'Apple M2', 'Apple M3 Pro 11-core': 'Apple M3', 'AMD Ryzen 5 PRO 5650U': 'Ryzen 5000 series',
    'Intel Core Ultra 7 155H': 'Intel Core Ultra Series 1', 'Intel Celeron N4020': '', '': '',
  };
  for (const [cpu, gen] of Object.entries(cases)) assert.equal(deriveGeneration(cpu), gen, cpu);
});

console.log(`\n${pass} passed`);
