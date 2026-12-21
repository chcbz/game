import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

// Pack only UTF-8 resources. Keep the page snapshot and binary icons separate
// so refreshing a lost snapshot never requires unpacking all the JS again.
export function buildWorker(root, entries, shots) {
  const bundle = "/offline-assets.json";
  const assets = entries
    .filter(
      (f) =>
        f !== "sw.js" &&
        !f.endsWith("/lineup.svg") &&
        (/\.(js|css|svg)$/.test(f) || f.endsWith("app.json")),
    )
    .map((f) => "/" + f);
  assets.push("/duet-kit.txt");
  const read = (path) => readFileSync(root + path);
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const data = Object.fromEntries(
    assets.map((path) => [path, text.decode(read(path))]),
  );
  writeFileSync(root + bundle, JSON.stringify(data));
  const files = [
    bundle,
    "/offline.json",
    ...entries.filter((f) => /^app-\d+\.png$/.test(f)).map((f) => "/" + f),
  ];
  const digests = Object.fromEntries(
    files.map((path) => [
      path,
      "sha256-" + createHash("sha256").update(read(path)).digest("base64"),
    ]),
  );
  const worker = readFileSync("sw-template.js", "utf8");
  const manifest = JSON.stringify({ assets, bundle, digests });
  const hash = createHash("sha256").update(worker).update(manifest);
  for (const path of shots.values()) hash.update(read(new URL(path).pathname));
  const key = "arena-" + hash.digest("hex").slice(0, 16);
  writeFileSync(
    root + "/sw.js",
    `const key="${key}", {assets,bundle,digests}=${manifest};\n` + worker,
  );
}
