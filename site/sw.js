// Network first, so a new version shows at once; the saved copy opens the page offline.
const C = "plan-2027";
const FILES = ["./", "config.js", "cloud.js", "brand.js", "fonts/instrument-serif.woff2", "papers.js", "music.js", "reads.js", "news.js", "lfc.js", "lfc.css", "deco.js", "deco.css", "fruit-data.js", "fruit.js", "fruit.css", "foods-data.js", "meals-data.js", "meals.js", "meals.css", "shop.js", "shop.css", "timer.js", "timer.css", "wide.css", "cards-data.js", "news.css", "reads-data.js", "reads.css", "dial.js", "papers.css", "moments.js", "moments.css", "vendor/supabase.js", "manifest.webmanifest", "meridian-m-192.png"];
addEventListener("install", e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); });
addEventListener("activate", e => e.waitUntil(clients.claim()));
addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method != "GET" || !(u.origin == location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(u.host))) return;
  // ask the host whether its files changed, instead of trusting a copy that may be minutes old
  e.respondWith((u.origin == location.origin ? fetch(e.request, { cache: "no-cache" }) : fetch(e.request)).then(r => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); }
    return r;
  }).catch(async () => (await caches.open(C).then(c => c.match(e.request, { ignoreSearch: true }))) || Response.error()));
});
