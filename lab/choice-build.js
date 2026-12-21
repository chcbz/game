import { omitCounts } from "../standalone-counts.mjs";
// Bundle the same game and rules used online. No server or remote script required.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { choice } from "../choice.js";
const folder = "portal-out/choice";
mkdirSync(folder, { recursive: true });
const js = (
  await build({
    entryPoints: ["public/choice.js"],
    bundle: true,
    plugins: [omitCounts],
    write: false,
    minify: true,
    format: "iife",
    target: "es2022",
  })
).outputFiles[0].text;
const css = ["arena", "choice"]
  .map((n) => readFileSync("public/" + n + ".css", "utf8"))
  .join("\n");
const license = readFileSync("public/qr.js", "utf8").split("*/")[0].slice(2);
if (/<\/script/i.test(js) || /<\/style/i.test(css))
  throw Error("Unsafe inline delimiter");
const hash = (s) =>
  "'sha256-" + createHash("sha256").update(s).digest("base64") + "'";
const origin = "https://game.chcbz.net";
for (const zh of [true, false]) {
  const L = (en, cn) => (zh ? cn : en);
  const lang = L("en", "zh-CN"),
    code = lang.slice(0, 2);
  const base = L("/", "/zh/");
  const { html } = choice({ origin, base, lang, L, file: true });
  const pdf = "choice-lab-" + code + ".pdf";
  const data = readFileSync("public/print/" + pdf).toString("base64");
  const main = html
    .match(/<main>[\s\S]*?<\/main>/)[0]
    .replace(
      'href="/print/' + pdf + '" download',
      'href="data:application/pdf;base64,' + data + '" download="' + pdf + '"',
    )
    .replaceAll('href="/', 'href="' + origin + "/");
  const doc = `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src ${hash(js)}; style-src ${hash(css)}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hugh Games · ${L("Offline choice reaction lab", "选择反应时离线实验")}</title>
<!-- ${license} -->
<style>${css}</style><body>
<header><a href="${origin + base}choice-reaction-time-test/#experiment">Hugh Games ↗</a>
<a id="language" href="choice-${L("zh", "en")}.html">${L("中文", "English")}</a></header>
${main}<script>${js}</script></body></html>`;
  writeFileSync(folder + "/choice-" + code + ".html", doc);
}
const zip = execFileSync(
  "zip",
  ["-qX", "-", "choice-en.html", "choice-zh.html"],
  { cwd: folder, maxBuffer: 4 * 1024 * 1024 },
);
writeFileSync("portal-out/hugh-choice-lab.zip", zip);
