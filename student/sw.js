const CACHE_NAME = 'vocabridge-student-v11-8-4';
// 2026-12-26: 시험 정답 보호. 이 줄이 바뀌면 열려 있던 옛 화면이 새 화면으로 바뀐다.
const CORE_ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './data/toeic-pdf-pack.json', './data/corpus-tiers.json', './data/grammar-wordbook-pack.json', './data/toeic-122p-pack.json', './data/word-net.json', './data/lc-pack.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

// 음성 파일(vb-audio-*)과 발음 채점기(vb-pron-*) 저장분, 다른 앱의 저장분은 지우지 않는다.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('vocabridge-student-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // NEVER cache Supabase Auth, REST API, or private user endpoints
  if (url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/v1/') || url.hostname.endsWith('.supabase.co')) {
    return;
  }
  // Network-first for HTML so updates propagate immediately; fallback to cache offline
  if (req.mode === 'navigate' || (url.pathname.endsWith('.html') || url.pathname.endsWith('.json'))) {
    event.respondWith(
      fetch(req).then((res) => {
        // v10.2: 소셜 로그인 복귀 주소(?code=, ?error=)는 캐시에 남기지 않는다.
        if (res && res.ok && !url.searchParams.has('code') && !url.searchParams.has('error')) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() =>
        caches.match(req).then((cached) => cached || caches.match('./index.html'))
      )
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
