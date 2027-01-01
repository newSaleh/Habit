// عامل الخدمة: التطبيق يفتح من الجهاز فورًا (دون انتظار الشبكة)، ويعمل دون اتصال.
// مهم: ارفع رقم CACHE مع كل إصدار، وإلا فلن تصل التعديلات إلى المستخدمين.
const CACHE = 'adah-v16'; // ومعه APP_VERSION في app.js
const FONTS = ['arabic', 'latin'].flatMap((s) => [400, 500, 600, 700].map((w) => `fonts/plex-${s}-${w}.woff2`));
const SHELL = ['./', 'index.html', 'styles.css', 'vault.js', 'editor.js', 'sync.js', 'app.js', 'vendor/xlsx.core.min.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', ...FONTS];

self.addEventListener('install', (e) => {
  // cache: 'reload' يتجاوز ذاكرة المتصفح، فلا يختلط ملف قديم بإصدار جديد
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // النسخ حتى v12 لا تعرف كيف تحدّث نفسها، فنعيد فتحها نحن. الأحدث منها تتولى ذلك بهدوء (app.js)
    if (old.some((k) => Number(k.replace('adah-v', '')) <= 12)) {
      for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
    }
  })());
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('check')) return;
  const key = e.request.mode === 'navigate' ? 'index.html' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
