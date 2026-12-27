/* Keeps a copy of the page so the calendar opens without internet. Newest version first; saved copy when the internet is slow or missing. */
const S = self.registration.scope, C = 'workcal-1|' + S;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.endsWith('|' + S) && k !== C) await caches.delete(k);
  await self.clients.claim();
  try { const c = await caches.open(C), r = await fetch(S, { cache: 'no-cache' }); if (r.ok) await c.put(S, r); } catch (_) {}
})()));
async function page(req) {
  const c = await caches.open(C), old = await c.match(S);
  const net = fetch(req.url, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(S, r.clone()); return r; });
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : old), new Promise(ok => setTimeout(() => ok(old), 3000))]).catch(() => old);
}
async function font(req) {
  const c = await caches.open(C), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate' && u.href.split(/[?#]/)[0].replace(/index\.html$/, '') === S) e.respondWith(page(e.request));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(font(e.request));
});
