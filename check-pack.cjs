// Run against a local HTTP/1.1 server only. Measure a first install, not page load.
// The fixed response delay makes queuing visible; it is not a mobile speed estimate.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { createServer } = require("node:http");
const { readFileSync, existsSync } = require("node:fs");
const { gzipSync } = require("node:zlib");
const { extname, resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(process.argv[2] || "dist");
const delay = Number(process.env.DELAY_MS || 80);
const types = {
  ".css": "text/css",
  ".js": "application/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".txt": "text/plain",
};
const requests = [],
  responses = new Map();
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/") {
    res.writeHead(200, { "Content-Type": "text/html" });
    return res.end('<link rel="icon" href="data:,">');
  }
  if (
    !/^\/[a-zA-Z0-9./-]+$/.test(path) ||
    path.includes("..") ||
    path.endsWith("/") ||
    !existsSync(root + path)
  ) {
    res.writeHead(404);
    return res.end();
  }
  const ext = extname(path);
  if (!responses.has(path)) {
    const bytes = readFileSync(root + path);
    responses.set(path, ext === ".png" ? bytes : gzipSync(bytes, { level: 6 }));
  }
  const payload = responses.get(path);
  requests.push({ path, size: payload.length });
  setTimeout(() => {
    res.writeHead(200, {
      "Content-Type": types[ext],
      "Content-Length": payload.length,
      ...(ext === ".png" ? {} : { "Content-Encoding": "gzip" }),
      "Cache-Control": "no-cache",
    });
    res.end(payload);
  }, delay);
});
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const durations = [];
    for (let n = 0; n < 3; n++) {
      const p = await b.newPage();
      await p.goto("http://127.0.0.1:" + server.address().port);
      requests.length = 0;
      const ms = await p.evaluate(async () => {
        const start = performance.now();
        await navigator.serviceWorker.register("/sw.js");
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) =>
            setTimeout(() => reject(Error("Install timeout")), 15000),
          ),
        ]);
        return performance.now() - start;
      });
      const assets = requests.filter((r) => r.path !== "/sw.js");
      const bytes = assets.reduce((sum, r) => sum + r.size, 0);
      console.log({
        delay,
        requests: assets.length,
        payloadBytes: bytes,
        installMs: Math.round(ms),
      });
      durations.push(ms);
      if (existsSync(root + "/offline-assets.json")) {
        assert.deepEqual(assets.map((r) => r.path).sort(), [
          "/app-192.png",
          "/app-512.png",
          "/offline-assets.json",
          "/offline.json",
        ]);
        if (n === 2) {
          // A deployment may switch between loading sw.js and fetching its assets.
          await p.evaluate(async () => {
            const key = (await caches.keys()).find((k) =>
              k.startsWith("arena-"),
            );
            const cache = await caches.open(key);
            await cache.delete("/offline-assets.json");
            await cache.delete("/offline.json");
          });
          const repair = () =>
            p.evaluate(async () => {
              const reg = await navigator.serviceWorker.ready;
              const channel = new MessageChannel();
              const result = new Promise((resolve, reject) => {
                channel.port1.onmessage = (e) => resolve(e.data);
                setTimeout(() => reject(Error("Repair timeout")), 5000);
              });
              reg.active.postMessage("check-offline", [channel.port2]);
              return result;
            });
          const saved = responses.get("/offline-assets.json");
          responses.set("/offline-assets.json", gzipSync("{}"));
          assert.equal(
            await repair(),
            false,
            "wrong revision must not be accepted",
          );
          assert.equal(
            await p.evaluate(
              async () => !!(await caches.match("/offline.json")),
            ),
            false,
            "failed repair must be atomic",
          );
          responses.set("/offline-assets.json", saved);
          assert.equal(await repair(), true);
          console.log("Mixed release rejected, complete retry passed");
        }
      }
      await p.close();
    }
    console.log(
      "Median registration to active (ms)",
      Math.round(durations.sort((a, b) => a - b)[1]),
    );
  } finally {
    await b.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
