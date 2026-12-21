// node counts-report.js [directory] [first YYYY-MM-DD] [--sources]
import { readdirSync, createReadStream } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
const bySource = process.argv.includes("--sources");
const [dir = "/var/log/hugh-games", since = ""] = process.argv
  .slice(2)
  .filter((arg) => arg !== "--sources");
const rows = new Map();
for (const f of readdirSync(dir).filter((f) =>
  /^counts\.log([.-]\d+)?(\.gz)?$/.test(f),
)) {
  const file = createReadStream(dir + "/" + f);
  const lines = createInterface({
    input: f.endsWith(".gz") ? file.pipe(createGunzip()) : file,
  });
  for await (const line of lines) {
    const [date, path] = line.split(" ");
    if (date < since || !path?.startsWith("/_counts/")) continue;
    const [, , lang, page, source, event] = path.split("/");
    const key = bySource ? source : [date, lang, page, source].join(",");
    if (!rows.has(key))
      rows.set(key, {
        view: 0,
        setup: 0,
        start: 0,
        complete: 0,
        rematch: 0,
        share: 0,
      });
    const row = rows.get(key);
    if (Object.hasOwn(row, event)) row[event]++;
  }
}
console.log(
  (bySource ? "" : "date,lang,page,") +
    "source,view,setup,start,complete,rematch,share",
);
for (const [key, row] of [...rows].sort())
  console.log(key + "," + Object.values(row).join(","));
