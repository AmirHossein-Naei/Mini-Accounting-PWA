const CACHE_NAME = "v4"

function openDB() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open("myDatabase", 1)
        request.onupgradeneeded = function (event) {
            const db = event.target.result
            if (!db.objectStoreNames.contains('requests')) {
                db.createObjectStore("requests",
                    {
                        keyPath: "id",
                        autoIncrement: true
                    })
            }
        }
        request.onsuccess = function (event) {
            resolve(event.target.result)
        }
        request.onerror = function (event) {
            reject(event.target.error)
        }

    })
}

self.addEventListener("activate", function (event) {

    self.clients.claim()
})

self.addEventListener("fetch", function (event) {
    const RequestClone = event.request.clone()

    if (event.request.method == "POST" || event.request.method == "DELETE") {
        if (event.request.url.includes('/records')) {

            event.respondWith(
                fetch(event.request).then((response) => {
                    return response
                }).catch((async error => {

                    const body = await RequestClone.json()
                    const headers = {}
                    for (const [key, value] of event.request.headers.entries()) {
                        headers[key] = value
                    }

                    const db = await openDB()
                    const tx = db.transaction("requests", "readwrite")
                    tx.objectStore("requests").add({
                        url: event.request.url,
                        method: event.request.method,
                        body: body,
                        headers: headers
                    })

                    self.registration.sync.register('sync-requests')


                    return new Response(
                        JSON.stringify({
                            offline: true
                        }),
                        {
                            status: 400,
                        }
                    )

                }))
            )

        }
    }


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
self.addEventListener("sync", function (event) {
    console.log("SW sync event", event.tag)

    if (event.tag == "sync-requests") {

        event.waitUntil(
            new Promise(async (resolve, reject) => {
                const db = await openDB()
                const tx = db.transaction("requests", "readwrite")
                const dbrequest = tx.objectStore("requests").getAll()
                dbrequest.onsuccess = async function (event) {
                    const requests = event.target.result

                    const promises = []
                    for (const req of requests) {
                        const fetchPromise = fetch(req.url, {
                            method: req.method,
                            body: JSON.stringify(req.body),
                            headers: req.headers
                        }).then(async () => {

                            await new Promise((resolve, reject) => {
                                const tx = db.transaction("requests", "readwrite")
                                tx.objectStore("requests").delete(req.id)
                                tx.oncomplete = function (event) {
                                    resolve()
                                }
                                tx.onerror = function (event) {
                                    reject(event.target.error)
                                }
                            })

                        }).catch((error) => {
                            self.registration.sync.register('sync-requests')
                        })
                        promises.push(fetchPromise)
                    }
                    await Promise.all(promises)
                    resolve()

                }
                dbrequest.onerror = function (event) {
                    reject(event.target.error)
                    self.registration.sync.register('sync-requests')
                }

            })
        )


    }
})

self.addEventListener('push', function (event) {

    const data = event.data.json()
    console.log(data)


    event.waitUntil(
        self.registration.showNotification(
            data.title, {
                body:data.body,
                icon:data.icon,

                data: {
                    url:"https://naei.ir/"
                }

            }
        )
    )

})
self.addEventListener("notificationclick", function (event) {

    const data = event.notification.data
    console.log("notificationclick", data)


    event.waitUntil(
        clients.openWindow(data.url)
    )


})


