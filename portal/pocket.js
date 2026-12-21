// Package the very same portal pages and game logic as a single file:// document.
// Run after portal/build.js. No runtime libraries, module requests or web server.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { inviteRoutes } from "./invite.js";
import { collections } from "../content.js";
import { games, modes } from "../public/catalog.js";
const read = (name) => readFileSync("portal-out/" + name, "utf8");
const pages = {};
for (const lang of ["en", "zh"]) {
  for (const id of ["", ...games.map((g) => g[0])]) {
    const slug = id ? lang + "-" + id : lang === "en" ? "index" : "zh";
    const html = read(slug + ".html");
    const body = html.match(
      /<body data-portable="([^"]+)" data-game="[^"]*">([\s\S]+)<\/body>/,
    );
    pages[slug] = {
      lang: lang === "zh" ? "zh-CN" : "en",
      id,
      path: body[1],
      html: body[2]
        .replaceAll(/href="([a-z-]+)\.html"/g, 'href="#$1"')
        .replaceAll(/src="(arena|duo)\.svg"/g, 'data-art="$1"'),
    };
  }
}
const images = Object.fromEntries(
  ["arena", "duo"].map((name) => [
    name,
    "data:image/svg+xml;base64," +
      Buffer.from(read(name + ".svg")).toString("base64"),
  ]),
);
const output = await build({
  stdin: {
    contents: `
    const pages=${JSON.stringify(pages)};
    const art=${JSON.stringify(images)};
    const route=location.hash.slice(1);
    const key=Object.hasOwn(pages,route)?route:navigator.language.startsWith("zh")?"zh":"index";
    const page=pages[key];
    document.documentElement.lang=page.lang;
    document.body.dataset.portable=page.path;
    document.body.dataset.game=page.id;
    document.body.dataset.pocket="true";
    document.body.innerHTML=page.html;
    document.title="Hugh Games · "+document.querySelector("h1").textContent;
    for(const img of document.querySelectorAll("[data-art]"))img.src=art[img.dataset.art];
    const games=document.querySelector('a[href="#games"]');
    if(games)games.onclick=e=>{e.preventDefault();document.querySelector("#games").scrollIntoView()};
    addEventListener("hashchange",()=>location.reload());
    import("./arena.js").then(({start})=>{
      if(!page.id) import("../portal/invite.js").then(({installImport})=>
        installImport(${JSON.stringify(inviteRoutes(games,collections))},page.lang==="zh-CN",${JSON.stringify(modes)},start));
    });
    `,
    resolveDir: process.cwd() + "/portal-out",
  },
  bundle: true,
  write: false,
  format: "esm",
  target: "es2022",
  minify: true,
  // These optional website modules have no entry point in the portal UI.
  plugins: [
    {
      name: "site-only",
      setup(b) {
        b.onResolve({ filter: /^\.\/(find|cps|ten|daily)\.js$/ }, (args) => ({
          path: args.path,
          namespace: "site-only",
        }));
        b.onLoad({ filter: /.*/, namespace: "site-only" }, () => ({
          contents: "export {};",
        }));
      },
    },
  ],
});
const js = output.outputFiles[0].text;
const css = read("arena.css") + "\n" + read("portal.css");
if (/<\/script/i.test(js) || /<\/style/i.test(css))
  throw new Error("Unsafe inline delimiter");
const hash = (text) =>
  "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
const policy = `default-src 'none'; img-src data:; base-uri 'none'; form-action 'none'; script-src ${hash(js)}; style-src ${hash(css)}`;
const license = read("qr.js").split("*/")[0].slice(2);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Hugh Games · Party Arena</title>
<!-- ${license} -->
<style>${css}</style></head>
<body><noscript>Open this file in a browser with JavaScript enabled. 请用支持 JavaScript 的浏览器打开此文件。</noscript>
<script type="module">${js}</script></body></html>`;
writeFileSync("portal-out/hugh-games.html", html);
console.log(
  "Single file:",
  Object.keys(pages).length,
  "screens,",
  Buffer.byteLength(html),
  "bytes",
);
