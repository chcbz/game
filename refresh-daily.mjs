// Only read the deployed game rules, never the working tree of a future release.
import {
  readFileSync,
  writeFileSync,
  renameSync,
  realpathSync,
  existsSync,
  rmSync,
} from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const origin = "https://game.chcbz.net";
const esc = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function replace(text, pattern, replacement) {
  if (!pattern.test(text))
    throw new Error("Missing daily template: " + pattern);
  return text.replace(pattern, replacement);
}
// Plain SVG presentation attributes work under the site's no-inline-style CSP.
// No remote fonts, scripts or per-reader identifiers.
function dailyCard({ iso, label, picks }, zh) {
  const colors = ["#ff966f", "#c3adff", "#8ae4bd"];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="196" viewBox="0 0 720 196" role="img" aria-labelledby="title">
<title id="title">Hugh Games · ${esc(label)}</title>
<rect width="720" height="196" rx="25" fill="#211e2c"/>
<g font-family="Arial, sans-serif" font-weight="bold" fill="#fffaf1">
<path d="M41 18H60L46 37H58L30 65L38 45H25Z" fill="#ffda58"/>
<text x="69" y="51" font-size="25">${zh ? "每日挑战" : "Daily games"}</text>
<text x="374" y="50" text-anchor="middle" font-size="22" fill="#fffaf1">${iso} UTC</text>
<rect x="508" y="17" width="192" height="49" rx="16" fill="#ffda58"/>
<text x="593" y="49" text-anchor="middle" font-size="21" fill="#211e2c">${zh ? "挑战电脑" : "Play vs CPU"}</text>
<path d="M672 32L687 42L672 52Z" fill="#211e2c"/>
${picks
  .map(
    (
      { title },
      i,
    ) => `<g transform="translate(${20 + 230 * i} 83)" fill="#211e2c">
<rect width="220" height="93" rx="16" fill="${colors[i]}"/>
<text x="110" y="31" text-anchor="middle" font-size="18">${zh ? "第 " + (i + 1) + " 局" : "ROUND 0" + (i + 1)}</text>
<text x="110" y="70" text-anchor="middle" font-size="${zh ? 30 : 24}">${esc(title)}</text>
</g>`,
  )
  .join("\n")}
</g></svg>\n`;
}

function rss(days, base, zh) {
  const page = origin + base + "daily-challenge/";
  const name = zh ? "Hugh Games 每日挑战" : "Hugh Games Daily Challenge";
  const description = zh
    ? "每日开局顺序与单项练习，北京时间早上 8 点更新。"
    : "A new opening lineup and practice games at 00:00 UTC.";
  const stamp = (iso) => new Date(iso).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${name}</title><link>${page}</link>
<atom:link href="${page}daily.rss" rel="self" type="application/rss+xml"/>
<language>${zh ? "zh-CN" : "en"}</language>
<description>${description}</description>
<lastBuildDate>${stamp(days[0].iso)}</lastBuildDate>
${days
  .map(({ iso, seed, label, picks }) => {
    const url = page + "#v1/daily/2/" + seed;
    const intro = zh
      ? "对战电脑，先赢两局。往期挑战只供练习。"
      : "First to two wins against the CPU. Past days are practice only.";
    const body = `<p><a href="${url}">${zh ? "开始挑战" : "Play this challenge"}</a> · ${intro}</p><ol>${picks.map(({ path, title, tip }) => `<li><a href="${origin + path}">${esc(title)}</a>: ${esc(tip)}</li>`).join("")}</ol>`;
    return `<item><title>${esc(label)}</title>
<link>${url}</link><guid isPermaLink="true">${url}</guid>
<pubDate>${stamp(iso)}</pubDate>
<description>${esc(body)}</description></item>`;
  })
  .join("\n")}
</channel></rss>
`;
}

export async function refresh(
  dir,
  today = new Date().toISOString().slice(0, 10),
) {
  const root = realpathSync(dir);
  const { week, preview } = await import(pathToFileURL(root + "/daily.js"));
  const changes = new Map();
  const read = (path) => readFileSync(root + path, "utf8");
  let sitemap = read("/sitemap.xml");
  for (const zh of [false, true]) {
    const base = zh ? "/zh/" : "/";
    const path = base + "daily-challenge/";
    const days = week(today).map((day) => preview(day, zh));
    const { label, picks } = days[0];
    const list = picks
      .map(
        ({ title, path, tip }) =>
          `<li><a href="${path}">${esc(title)}</a> · ${esc(tip)}</li>`,
      )
      .join("");
    let html = replace(
      read(path + "index.html"),
      /<strong id="today-lineup">.*?<\/strong>/,
      `<strong id="today-lineup">${esc(label)}</strong>`,
    );
    html = replace(
      html,
      /<ol id="warmup">.*?<\/ol>/,
      `<ol id="warmup">${list}</ol>`,
    );
    changes.set(path + "index.html", html);
    changes.set(path + "lineup.svg", dailyCard(days[0], zh));
    changes.set(path + "daily.rss", rss(days, base, zh));
    const loc = "<loc>" + origin + path + "</loc>";
    sitemap = replace(
      sitemap,
      new RegExp(loc.replaceAll(".", "\\.") + "(?:<lastmod>[^<]+</lastmod>)?"),
      loc + "<lastmod>" + today + "</lastmod>",
    );
  }
  changes.set("/sitemap.xml", sitemap);
  for (const [path, value] of changes) {
    const file = root + path;
    if (existsSync(file) && read(path) === value) continue;
    const temp = file + "." + process.pid + ".tmp";
    try {
      writeFileSync(temp, value, { flag: "wx", mode: 0o644 });
      renameSync(temp, file);
    } finally {
      rmSync(temp, { force: true });
    }
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  if (!process.argv[2]) throw new Error("Expected public directory");
  await refresh(process.argv[2]);
}
