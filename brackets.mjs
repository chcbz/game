import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { plan } from "./public/bracket.js";
import { sheet } from "./public/sheet.js";
import { newMatch } from "./public/engine.js";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright",
);
const browser = await chromium.launch();
try {
  mkdirSync("public/print", { recursive: true });
  for (const zh of [false, true]) {
    const page = await browser.newPage();
    const lang = zh ? "zh" : "en";
    const title = zh
      ? "3–8 人单败淘汰赛对阵表 · Hugh Games"
      : "Printable Single Elimination Brackets for 3–8 Players | Hugh Games";
    const html = [3, 4, 5, 6, 7, 8]
      .map((n) => {
        const link =
          "https://game.chcbz.net/" +
          (zh ? "zh/" : "") +
          "party-games/#v1/cup/" +
          n +
          "/513";
        return `<section>${sheet(plan(newMatch("cup", n, 513)), n, link, zh)}</section>`;
      })
      .join("");
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${title}</title>
    <style>@page{size:A4 landscape;margin:0}body{margin:0}section{break-after:page}section:last-child{break-after:auto}section>svg{width:296mm;height:auto;display:block}</style>${html}</html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: "public/print/brackets-" + lang + ".pdf",
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
