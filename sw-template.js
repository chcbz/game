// offline-build.js prefixes the cache key, text paths and four integrity checks.
const files = Object.keys(digests);
function fill(cache, paths) {
  // All or nothing: do not mix assets across a deployment or repair a
  // previous worker with files that belong to another release.
  return cache.addAll(
    paths.map((path) => new Request(path, { integrity: digests[path] })),
  );
}
const pack = "/offline.json";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(key).then((cache) => fill(cache, files)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("arena-") && k !== key)
            .map((k) => caches.delete(k)),
        ),
      )
      // Serve on-demand modules offline even on the first page, without a reload.
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data !== "check-offline" || !event.ports[0]) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(key);
      const paths = new Set(
        (await cache.keys()).map((req) => new URL(req.url).pathname),
      );
      const missing = files.filter((path) => !paths.has(path));
      try {
        if (missing.length) await fill(cache, missing);
        event.ports[0].postMessage(true);
      } catch {
        event.ports[0].postMessage(false);
      }
    })(),
  );
});
function offlineResponse(response, content, type) {
  const headers = new Headers({
    "Content-Type": type + "; charset=utf-8",
    "Cache-Control": "no-store",
  });
  for (const name of [
    "Content-Security-Policy",
    "Referrer-Policy",
    "X-Content-Type-Options",
  ]) {
    if (response.headers.has(name))
      headers.set(name, response.headers.get(name));
  }
  return new Response(content, { headers });
}
const types = {
  js: "application/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  json: "application/json",
  txt: "text/plain",
};
// Concurrent module requests share one parse. On eviction, the next worker
// instance reads the same immutable, integrity-checked bundle from Cache Storage.
let loaded;
async function loadAssets(cache) {
  const response = await cache.match(bundle);
  if (!response) throw Error("Offline bundle missing");
  return { response, data: await response.json() };
}
async function fallback(path) {
  const cache = await caches.open(key);
  if (files.includes(path))
    return (await cache.match(path)) || Response.error();
  if (assets.includes(path)) {
    loaded ??= loadAssets(cache).catch((e) => {
      loaded = undefined;
      throw e;
    });
    const { response, data } = await loaded;
    const type = types[path.split(".").pop()];
    if (!type || !Object.hasOwn(data, path)) return Response.error();
    return offlineResponse(response, data[path], type);
  }
  const response = await cache.match(pack);
  if (!response) return Response.error();
  const pages = await response.json();
  if (!Object.hasOwn(pages, path)) return Response.error();
  // Offline practice still has a textual clue if the optional still was never loaded.
  let html = pages[path];
  const still = html.match(/<img src="(\/rounds\/(?:en|zh)-[a-z]+\.png)"/);
  if (still && !(await cache.match(still[1]))) {
    html = html.replace(still[0], "<img hidden");
  }
  return offlineResponse(response, html, "text/html");
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (
    req.destination === "image" &&
    !url.search &&
    /^\/rounds\/(en|zh)-[a-z]+\.png$/.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(key);
        const saved = await cache.match(req);
        if (saved) return saved;
        const image = await fetch(req);
        if (
          image.status === 200 &&
          image.headers.get("Content-Type") === "image/png"
        )
          await cache.put(req, image.clone()).catch(() => {});
        return image;
      })(),
    );
    return;
  }
  if (
    files.includes(url.pathname) ||
    assets.includes(url.pathname) ||
    req.mode === "navigate"
  ) {
    event.respondWith(fetch(req).catch(() => fallback(url.pathname)));
  }
});
