import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { memorySheets } from "./public/memory-sheet.js";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright",
);
const browser = await chromium.launch();
try {
  for (const lang of ["en", "zh"]) {
    const page = await browser.newPage();
    const style = ["arena", "pictures"]
      .map((n) => readFileSync("public/" + n + ".css", "utf8"))
      .join("\n");
    await page.emulateMedia({ media: "print" });
    await page.setContent(
      `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${lang === "zh" ? "看图记忆游戏 · 图板、答题纸与答案" : "Picture memory game · Boards, worksheet and key"} | Hugh Games</title><style>${style}</style><body><div id="sheet-pages">${memorySheets(513, lang === "zh")}</div></body></html>`,
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const el of document.querySelectorAll(".ms-page")) {
        if (
          el.scrollHeight > el.clientHeight + 1 ||
          el.scrollWidth > el.clientWidth + 1
        )
          throw Error(
            "Worksheet overflow " +
              [
                el.firstElementChild.textContent,
                el.scrollHeight,
                el.clientHeight,
                el.scrollWidth,
                el.clientWidth,
              ],
          );
      }
    });
    await page.pdf({
      path: "public/print/memory-" + lang + ".pdf",
      preferCSSPageSize: true,
      printBackground: true,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
