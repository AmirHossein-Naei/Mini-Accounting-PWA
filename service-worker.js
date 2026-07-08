console.log('SW loaded')

self.addEventListener("install", function(event) {
  console.log('SW installing')
  self.skipWaiting()
})

self.addEventListener("activate", function(event) {
  console.log('SW activated')
})

self.addEventListener("fetch", function(event) {
  console.log('SW fetching', event.request.method, event.request.url)
})