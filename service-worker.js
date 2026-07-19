const CACHE_NAME = "v4"

self.addEventListener("activate", function (event) {

    self.clients.claim()
})

self.addEventListener("fetch", function (event) {
    if (event.request.method != "GET") {
        return
    }

    event.respondWith(
        caches.open(CACHE_NAME)
            .then(async (cache) => {
                try {
                    const networkResponse = await fetch(event.request)
                    cache.put(event.request, networkResponse.clone())
                    console.log('SW serving from network', event.request.url)
                    return networkResponse

                } catch (error) {
                    const cachedResponse = await cache.match(event.request)
                    if (cachedResponse) {
                        console.log('SW serving from cache', event.request.url)
                        return cachedResponse
                    }

                }

            })
    )

})
