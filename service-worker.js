self.addEventListener("install", function (event) {

    event.waitUntil(
        caches.open("v1").then((cache) => {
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
    console.log('SW activated')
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
                        return networkResponse
                    })
                }
            }
        )
    )

})