// Serve dist on loopback. Build bilingual, ready-to-play post images from
// the site's own canvas renderer. No account or third-party QR service.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { mkdir, writeFile } = require("node:fs/promises");
const assert = require("node:assert/strict");
const decode = require("jsqr");
const { PNG } = require("pngjs");
const jpeg = require("jpeg-js");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:18817/visual-memory-test/");
    await mkdir("docs/memory", { recursive: true });
    for (const lang of ["en", "zh"])
      for (const seed of [513, 914, 628]) {
        const path = (lang === "zh" ? "/zh/" : "/") + "visual-memory-test/";
        const link = "https://game.chcbz.net" + path + "#card/" + seed;
        const [png, thumbnail] = await page.evaluate(
          async ({ lang, seed, link }) => {
            const { makeCard } = await import("/picture-card.js");
            const canvas = makeCard(seed, lang === "zh", link);
            const small = document.createElement("canvas");
            small.width = 540;
            small.height = 675;
            small.getContext("2d").drawImage(canvas, 0, 0, 540, 675);
            return [canvas.toDataURL(), small.toDataURL("image/jpeg", 0.75)];
          },
          { lang, seed, link },
        );
        const bytes = (url) => Buffer.from(url.split(",")[1], "base64");
        for (const image of [
          PNG.sync.read(bytes(png)),
          jpeg.decode(bytes(thumbnail), { useTArray: true }),
        ]) {
          assert.equal(
            decode(image.data, image.width, image.height)?.data,
            link,
          );
        }
        await writeFile(
          seed === 513
            ? "public/rounds/" + lang + "-memory.png"
            : "docs/memory/" + lang + "-" + seed + ".png",
          bytes(png),
        );
        console.log("verified PNG and half-size JPEG:", link);
      }
  } finally {
    await browser.close();
  }
})();
