const CACHE_NAME = "v4"

function cacheUrls() {
    return caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll([
                '/static/style.css',
                '/static/script.js',
                '/static/image/calculator-48.png',
                '/static/image/calculator-100.png',
            ])
        })
}

self.addEventListener("install", function (event) {

    event.waitUntil(
        cacheUrls()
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

                if (cachedResponse) {
                    console.log('SW serving from cache', event.request.url)
                    return cachedResponse
                }

                const networkResponse = await fetch(event.request)
                console.log('SW serving from network', event.request.url)
                return networkResponse
            })
    )

})


self.addEventListener('message', function (event) {
    console.log('SW received message ', event.data)

    if (event.data.type == 'CLEAR_CACHE') {

        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    return caches.delete(cacheName)
                })
            )
        }).finally(()=>{
            cacheUrls()
        })
        event.source.postMessage({
            type: 'CACHE_CLEARED',
        })
    }


})