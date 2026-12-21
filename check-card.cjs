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
