// 行间 offline cache.
// The page itself: network first (so a new version shows up right away), the saved copy when offline or slow.
// The Japanese dictionary (dict/*, ~17MB) and kuromoji.js never change: saved the first time they load, then read from the phone.
// Nothing from other sites (GitHub API, Youdao) is touched.
const PAGE = 'lb-page-v1';
const STATIC = 'lb-static-v1';
const BASE = new URL('./', self.location).pathname; // e.g. /lyricbook/

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(PAGE).then(c => c.add(BASE)).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== PAGE && k !== STATIC) await caches.delete(k);
    await self.clients.claim();
  })());
});

function isStatic(path) {
  return path === BASE + 'kuromoji.js' || (path.startsWith(BASE + 'dict/') && !path.endsWith('/'));
}

async function staticFirst(req, path) {
  const c = await caches.open(STATIC);
  const hit = await c.match(path);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(path, res.clone()).catch(() => {});
  return res;
}

async function pageNetworkFirst(req) {
  const c = await caches.open(PAGE);
  const net = fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) c.put(BASE, res.clone()).catch(() => {});
    return res;
  });
  const saved = await c.match(BASE);
  if (!saved) return net;
  // slow network: show the saved copy after 4s; the fresh one is still saved for next time
  const slow = new Promise(r => setTimeout(() => r(saved), 4000));
  try { return await Promise.race([net, slow]); } catch (e) { return saved; }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const path = url.pathname;
  if (isStatic(path)) { e.respondWith(staticFirst(req, path)); return; }
  if (req.mode === 'navigate' || path === BASE || path === BASE + 'index.html') { e.respondWith(pageNetworkFirst(req)); return; }
});
