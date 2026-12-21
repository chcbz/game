// Only counts self-declared crawler requests, never user visits or indexed pages.
import { createReadStream, readdirSync, readFileSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";

const dir = process.argv[2] || "/var/log/hugh-games";
const since = process.argv[3] || "";
const maps = ["/sitemap.xml", "/video-sitemap.xml"];
const pages = maps.flatMap((map) =>
  [...readFileSync("dist" + map, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  ),
);
const paths = new Set([...pages, "/classic/", "/robots.txt", ...maps]);
const reports = {};
for (const file of readdirSync(dir).filter((name) =>
  /^crawl\.log([.-]\d+)?(\.gz)?$/.test(name),
)) {
  const stream = createReadStream(dir + "/" + file);
  const input = file.endsWith(".gz") ? stream.pipe(createGunzip()) : stream;
  for await (const line of createInterface({ input })) {
    const match =
      /^(\d{4}-\d\d-\d\d) (google|bing|baidu|duckduckgo|yandex) (\d{3}) (\/\S*)$/.exec(
        line,
      );
    if (!match) continue;
    const [, date, bot, status, path] = match;
    if (date < since || !paths.has(path)) continue;
    const report = (reports[bot] ??= {
      requests: 0,
      latest: date,
      statuses: {},
      successfulPaths: new Set(),
      errors: [],
    });
    report.requests++;
    if (date > report.latest) report.latest = date;
    report.statuses[status] = (report.statuses[status] || 0) + 1;
    if (status.startsWith("2") || status === "304")
      report.successfulPaths.add(path);
    if (Number(status) >= 400 && report.errors.length < 20)
      report.errors.push({ date, path, status });
  }
}
for (const report of Object.values(reports)) {
  const { successfulPaths } = report;
  report.robots = successfulPaths.has("/robots.txt");
  report.sitemap = successfulPaths.has("/sitemap.xml");
  report.videoSitemap = successfulPaths.has("/video-sitemap.xml");
  report.missingPages = pages.filter((p) => !successfulPaths.has(p));
  report.pagesFetched = pages.length - report.missingPages.length;
  delete report.successfulPaths;
}
console.log(
  JSON.stringify(
    { sitemapPages: pages.length, unverifiedCrawlerClaims: reports },
    null,
    2,
  ),
);
