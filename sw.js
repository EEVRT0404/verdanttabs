const CACHE_NAME = 'catbud-app-v1';
const APP_SHELL = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './firebase-auth.js',
    './manifest.json',
    './Logo.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key => key.startsWith('catbud-app-') && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const request = event.request;
    const requestUrl = new URL(request.url);

    if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) {
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        let response;

        try {
            response = await fetch(new Request(request, { cache: 'no-cache' }));
        } catch (error) {
            const cachedResponse = await cache.match(request);
            if (cachedResponse) {
                return cachedResponse;
            }

            if (request.mode === 'navigate') {
                const cachedPage = await cache.match('./index.html');
                if (cachedPage) {
                    return cachedPage;
                }
            }

            throw error;
        }

        if (response.ok) {
            try {
                await cache.put(request, response.clone());
            } catch (error) {
                console.error('Failed to update the Service Worker cache:', error);
            }
        }

        return response;
    })());
});
