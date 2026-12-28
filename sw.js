// Lets the app open with no internet. Shows the saved copy at once and
// fetches any update in the background for the next time it is opened.
const APP = 'reflux-tracker-app', FONTS = 'reflux-tracker-fonts';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    await (await caches.open(APP)).addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })));
    try { // the app still works without its font
      const fonts = await caches.open(FONTS), css = await fetch(FONT_CSS);
      await fonts.put(FONT_CSS, css.clone());
      await fonts.addAll(Array.from(new Set([...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))));
    } catch { /* offline or blocked */ }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!font && !url.href.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? './' : request;
  const update = async () => {
    const res = await fetch(request.mode === 'navigate' ? './' : request, font ? {} : { cache: 'no-cache' });
    if (res.ok) await (await caches.open(font ? FONTS : APP)).put(key, res.clone());
    return res;
  };
  const cached = caches.match(key);
  if (!font) e.waitUntil(update().catch(() => {}));
  e.respondWith(cached.then((hit) => hit || update()));
});
