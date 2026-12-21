// Optional release tool. Browsers need none of these packages to play.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import qr from "./public/qr.js";
import { breakDeck, breakSlide } from "./public/break.js";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const PPTX = require("pptxgenjs"),
  zip = require("jszip"),
  { PDFDocument, PDFName } = require("pdf-lib");
const { PNG } = require("pngjs"),
  decode = require("jsqr");
const pdfium = await require("@hyzyla/pdfium").PDFiumLibrary.init();
const browser = await chromium.launch();
try {
  for (const zh of [false, true]) {
    const lang = zh ? "zh" : "en",
      name = "public/print/team-break-" + lang;
    const file = new PPTX();
    file.layout = "LAYOUT_WIDE";
    file.title = zh
      ? "团队破冰三连赛"
      : "Team building games · Brain break slides";
    file.author = "Hugh Games";
    const page = await browser.newPage({
      viewport: { width: 1440, height: 810 },
    });
    const deck = breakDeck(513, zh);
    const content = deck.map((s, i) => {
      if (!s.game) return breakSlide(s, i, zh);
      const code = qr(0, "M");
      code.addData(
        "https://game.chcbz.net/" + (zh ? "zh/" : "") + "play/" + s.game + "/",
      );
      code.make();
      return breakSlide(
        s,
        i,
        zh,
        '<img alt="QR" src="' + code.createDataURL(8, 32) + '">',
      );
    });
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${file.title} | Hugh Games</title>
 <style>${readFileSync("public/league.css", "utf8")}
 @page{size:1440px 810px;margin:0}body{margin:0}*{box-sizing:border-box}.break-slide{break-after:page}.break-slide:last-child{break-after:auto}
 </style><body>${content.join("")}`);
    await page.evaluate(() => document.fonts.ready);
    const urls = [];
    for (let i = 0; i < deck.length; i++) {
      const node = page.locator(".break-slide").nth(i);
      const slide = file.addSlide();
      const png = await node.screenshot();
      const img = PNG.sync.read(png);
      assert.equal(img.width, 1440);
      assert.equal(img.height, 810);
      assert.ok(
        await node.evaluate(
          (n) =>
            n.scrollHeight <= n.clientHeight && n.scrollWidth <= n.clientWidth,
        ),
      );
      const text = await node.innerText();
      slide.addImage({
        data: "data:image/png;base64," + png.toString("base64"),
        x: 0,
        y: 0,
        w: 40 / 3,
        h: 7.5,
        altText: text,
      });
      slide.addNotes(text);
      if (deck[i].game) {
        const link = node.locator("a");
        const url = await link.getAttribute("href");
        urls.push(url);
        const area = await link.evaluate((n) => {
          const r = n.getBoundingClientRect();
          return [
            r.left,
            r.top - n.closest(".break-slide").getBoundingClientRect().top,
            r.width,
            r.height,
          ];
        });
        const [x, y, w, h] = area.map((v) => v / 108);
        slide.addShape(file.ShapeType.rect, {
          x,
          y,
          w,
          h,
          fill: { color: "FFFFFF", transparency: 100 },
          line: { transparency: 100 },
          hyperlink: { url },
        });
      }
    }
    const bytes = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 8);
    const pdfLinks = new Set();
    for (const p of pdf.getPages()) {
      for (const a of p.node.Annots()?.asArray() || []) {
        const action = pdf.context.lookup(a).lookup(PDFName.of("A"));
        pdfLinks.add(action.lookup(PDFName.of("URI")).decodeText());
      }
    }
    assert.deepEqual([...pdfLinks], urls);
    // Render the exported PDF, not the HTML source, and scan each answer.
    const doc = await pdfium.loadDocument(bytes);
    try {
      for (const [j, i] of [2, 4, 7].entries()) {
        const answer = doc.getPage(i);
        const bmp = await answer.render({
          scale: 1,
          render: async ({ data }) => data,
        });
        assert.equal(decode(bmp.data, bmp.width, bmp.height)?.data, urls[j]);
        answer.close();
      }
    } finally {
      doc.destroy();
    }
    const ppt = await file.write({
      outputType: "nodebuffer",
      compression: true,
    });
    const archive = await zip.loadAsync(ppt, { checkCRC32: true });
    assert.equal(archive.file(/^ppt\/slides\/slide\d+.xml$/).length, 8);
    for (const [i, slide] of deck.entries()) {
      if (!slide.game) continue;
      const rels = await archive
        .file("ppt/slides/_rels/slide" + (i + 1) + ".xml.rels")
        .async("text");
      const xml = await archive
        .file("ppt/slides/slide" + (i + 1) + ".xml")
        .async("text");
      assert.ok(xml.includes("hlinkClick"));
      const path = rels.match(/Target="..\/media\/([^"]+\.png)"/)[1];
      const img = PNG.sync.read(
        await archive.file("ppt/media/" + path).async("nodebuffer"),
      );
      const link = decode(img.data, img.width, img.height)?.data;
      assert.ok(
        urls.includes(link) &&
          rels.includes('Target="' + link + '"') &&
          link.endsWith("/play/" + slide.game + "/"),
        link,
      );
    }
    writeFileSync(name + ".pptx", ppt);
    writeFileSync(name + ".pdf", bytes);
    await page.screenshot({
      path: "portal-out/team-break-" + lang + ".png",
      fullPage: true,
    });
    await page.close();
    console.log(name, "8 slides, 3 QR codes, PDF and PPTX link targets passed");
  }
} finally {
  pdfium.destroy();
  await browser.close();
}
