const CACHE_NAME = "v3"


self.addEventListener("install", function (event) {

    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll([
                '/static/style.css',
                '/static/script.js',
                '/static/image/calculator-48.png',
                '/static/image/calculator-100.png',
            ])
        })
    )

})

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('SW removing old cache', cacheName)
                        return caches.delete(cacheName)
                    }
                })
            )
        })
    )
})

self.addEventListener("fetch", function (event) {
    if (event.request.method != "GET") {
        return
    }

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
                if (cachedResponse) {
                    console.log('SW fetching from cache', event.request.method, event.request.url)
                    return cachedResponse
                } else {
                    return fetch(event.request).then((networkResponse) => {
                        console.log('SW fetching from network', event.request.method, event.request.url)

                        const url = new URL(event.request.url)
                        if (
                            url.pathname.startsWith("/static/") ||
                            url.pathname.endsWith(".png") ||
                            url.pathname.endsWith(".jpg")
                        ) {
                            const responseToCache = networkResponse.clone()
                            caches.open(CACHE_NAME).then((cache) => {
                                cache.put(event.request, responseToCache)
                            })
                        }

                        return networkResponse
                    })
                }
            }
        )
    )

})