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

    self.clients.claim()
})

self.addEventListener("fetch", function (event) {
    if (event.request.method != "GET") {
        return
    }

    event.respondWith(
        caches.open(CACHE_NAME)
            .then(async (cache) => {
                const cachedResponse = await cache.match(event.request)

                const networkResponsePromise = fetch(event.request)
                    .then((networkResponse) => {
                    cache.put(event.request, networkResponse.clone())
                    return networkResponse
                })


                if (cachedResponse) {
                    console.log('SW serving from cache', event.request.url)
                    return cachedResponse
                } else {
                    console.log('SW fetching from network', event.request.url)
                   return networkResponsePromise
                }


            })
    )

})


self.addEventListener('message', function (event) {
    console.log('SW received message ', event.data)

    event.source.postMessage("ACK")
})