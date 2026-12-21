const assert = require("node:assert/strict");
const fs = require("node:fs/promises");

module.exports = async (page, url, name) => {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#solo-card"),
  ]);
  assert.equal(download.suggestedFilename(), "hugh-" + name + ".png");
  const data = await fs.readFile(await download.path());
  assert.equal(data.readUInt32BE(16), 1080);
  assert.equal(data.readUInt32BE(20), 1350);
  if (name === "battle" || page.url().startsWith("file:")) {
    assert.equal(await page.locator("#score-markdown").count(), 0);
  } else {
    await page.click("#score-markdown summary");
    const md = await page.inputValue("#score-code");
    const lang = await page.evaluate(() =>
      document.documentElement.lang.slice(0, 2),
    );
    assert.ok(
      md.includes(
        "https://game.chcbz.net/badges/" + lang + "-" + name + ".svg",
      ),
    );
    const dest = new URL(url);
    assert.ok(
      md.endsWith("](https://game.chcbz.net" + dest.pathname + dest.hash + ")"),
      md,
    );
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
    await page.click("#score-copy");
    await page.waitForFunction(
      () =>
        document.querySelector("#score-markdown output").textContent.length > 0,
    );
    await page.click("#score-markdown summary");
  }
  if (process.env.VERIFY_QR) {
    const { PNG } = require("pngjs");
    const jsQR = require("jsqr");
    const png = PNG.sync.read(data);
    assert.equal(jsQR(png.data, png.width, png.height)?.data, url);
  }
  if (process.env.PREVIEW)
    await download.saveAs(
      process.env.PREVIEW +
        name +
        "-" +
        (await page.locator("html").getAttribute("lang")) +
        ".png",
    );
};
