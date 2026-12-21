import { omitCounts } from "./standalone-counts.mjs";
// Rebuild the standalone release and the site's offline export template together.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { duet } from "./duet.js";
const read = (name) => readFileSync("public/" + name, "utf8");
const origin = "https://game.chcbz.net";
function page(lang) {
  const L = (en, zh) => (lang === "en" ? en : zh);
  const base = L("/", "/zh/");
  const { html } = duet({ origin, base, lang, L, portable: true });
  const content = html
    .match(/<main>[\s\S]*?<\/main>/)[0]
    .replaceAll('href="/', 'href="' + origin + "/");
  return `<template id="${lang.slice(0, 2)}"><header><strong class="logo">Hugh Games</strong><a id="language" href="#">${L("中文", "English")}</a></header>${content}</template>`;
}
const result = await build({
  stdin: {
    contents: `
 const route = location.hash.slice(1) || document.body.dataset.start;
 const lang = /^(en|zh)\\//.test(route) ? route.slice(0,2) : navigator.language.startsWith("zh") ? "zh":"en";
 document.documentElement.lang = lang==="zh"?"zh-CN":"en";
 document.body.dataset.challenge = "#"+route.slice(3);
 document.body.append(document.getElementById(lang).content.cloneNode(true));
 document.title = "Hugh Games · "+document.querySelector("h1").textContent;
 import("./duet.js");
 `,
    resolveDir: process.cwd() + "/public",
  },
  bundle: true,
  plugins: [omitCounts],
  define: { __DUET_FILE__: "true" },
  minify: true,
  format: "iife",
  target: "es2022",
  write: false,
});
const js = result.outputFiles[0].text;
const css = read("arena.css") + read("duet.css");
const hash = (s) =>
  "'sha256-" + createHash("sha256").update(s).digest("base64") + "'";
if (/<\/script/i.test(js) || /<\/style/i.test(css))
  throw Error("Inline delimiter");
const license = read("qr.js").split("*/")[0].slice(2);
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src ${hash(js)}; style-src ${hash(css)}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hugh Games · Offline rhythm duet</title>
<!-- ${license} -->
<style>${css}</style><body data-start="auto">
<noscript>Enable JavaScript to play · 请开启 JavaScript</noscript>
${page("en")}${page("zh-CN")}<script>${js}</script></body></html>`;
mkdirSync("portal-out", { recursive: true });
writeFileSync("portal-out/hugh-duet.html", html);
writeFileSync("public/duet-kit.txt", html);
