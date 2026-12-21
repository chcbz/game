// Render the classroom handout independently of the static site build.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import qr from "./public/qr.js";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright",
);
const browser = await chromium.launch();
try {
  mkdirSync("public/print", { recursive: true });
  for (const zh of [false, true]) {
    const page = await browser.newPage();
    const lang = zh ? "zh" : "en";
    const L = (en, cn) => (zh ? cn : en);
    const link =
      "https://game.chcbz.net/" +
      L("", "zh/") +
      "choice-reaction-time-test/#experiment";
    const matrix = qr(0, "M");
    matrix.addData(link);
    matrix.make();
    const title = L("Choice reaction time experiment", "选择反应时实验记录单");
    const blocks = Array.from(
      { length: 4 },
      (_, i) =>
        "<tr><th>" + (i + 1) + "</th><td></td><td></td><td></td><td></td></tr>",
    ).join("");
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${title} · Hugh Games</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{margin:0;color:#201c30;font:14px/1.35 Arial,sans-serif}
header{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid;padding-bottom:12px}
header a{line-height:0}svg{width:112px;height:112px}
b{font-weight:800}h1{margin:5px 0;font-size:29px}h2{font-size:19px;margin:14px 0 6px}
label{display:inline-block;font-weight:bold;background:#ffdb5b;border:1.5px solid;border-radius:9px;padding:3px 9px;font-size:13px}
ol{padding-left:22px;margin:6px 0}li{margin-bottom:5px}a{color:inherit}header div a{font-size:13px}
p{margin:8px 0}table{border-collapse:collapse;width:100%;text-align:center;margin:12px 0}
th,td{border:1.2px solid;padding:8px 4px}td{min-width:55px;height:37px}
th{background:#fff4c3}thead th{background:#e9e1ff}tr:nth-child(3)>*{border-top-width:2px}
aside{padding:10px 12px;border:1.5px solid;border-radius:10px;background:#e7faf2}
.line{border-bottom:1px solid;height:29px}
footer{margin-top:20px;border-top:2px solid;padding-top:10px;font-size:13px}
</style>
<header><div><label>HUGH GAMES　/　${L("CLASSROOM LAB", "课堂实验")}</label>
<h1>${title}</h1>
<a href="${link}">${link}</a></div><a href="${link}">${matrix.createSvgTag({ scalable: true, margin: 8, cellSize: 2 })}</a></header>
<h2>01　${L("Prediction · Will more choices slow you down?", "预测 · 选项越多，反应越慢吗？")}</h2>
<p>${L("I predict ________________________ because ______________________________.", "我的预测：________________________，因为 __________________________________。")}</p>
<p>${L("Device: __________________　Input: ______________　Order: 2442 / 4224", "设备：________________　操作方式：________________　圈选顺序：2442 / 4224")}</p>
<ol>
<li>${L("Scan the code. Practise both modes first. Press F or J in the two-choice test, D, F, J or K for four choices. On a phone tap the tile marked GO. Keep your device and input the same.", "扫码进入。先练习两种模式。二选一按 F、J，四选一按 D、F、J、K，手机点出现 GO 的方块。全程用相同的设备和操作方式。")}</li>
<li>${L("Under Hick’s law experiment, start one order. A partner can start the other on a separate sheet. Complete four blocks of 12 trials. Early, wrong and late responses count as errors.", "在希克定律实验区选一种顺序，同伴另拿一张表选相反顺序。完成四局，每局 12 次，抢跑、按错和超时均记失误。")}</li>
</ol>
<h2>02　${L("Record each block · Save CSV before exiting", "逐局记录 · 退出前下载 CSV")}</h2>
<table><thead><tr><th>${L("Block", "局次")}</th><th>${L("Choices", "选项数")}</th><th>${L("Hits / 12", "答对 / 12")}</th><th>${L("Median (ms)", "中位数（毫秒）")}</th><th>${L("Notes", "备注")}</th></tr></thead><tbody>${blocks}</tbody></table>
<aside>${L("For each mode, pool the correct times from both blocks. Take the middle value after sorting, or average the middle pair. Do not average block medians. No hits? Mark the median N/A.", "每种模式合并两局答对的用时，排序取中间值，偶数个取中间两个值的平均数，不要直接平均两局中位数。没有答对则填「无」。")}</aside>
<p>${L("2 choices: ____ / 24, ______ ms　　 4 choices: ____ / 24, ______ ms", "二选一：____ / 24，______ 毫秒　　 四选一：____ / 24，______ 毫秒")}</p>
<p>${L("Four minus two: __________ ms. Positive means slower with four choices.", "四选一减二选一：__________ 毫秒。正数表示四选一更慢。")}</p>
<h2>03　${L("Interpret your result", "解释结果")}</h2>
<p>${L("Which mode was faster? Was it also more accurate? Cite both hit counts.", "哪种模式更快？它的正确率也更高吗？请用两组答对次数说明。")}</p><div class="line"></div>
<p>${L("How might practice, block order or finger movement explain the difference?", "练习、局次顺序或手指动作可能怎样影响差值？")}</p><div class="line"></div>
<footer>${L("Hick’s law predicts a trend, not a guaranteed result. Two conditions do not establish a logarithmic curve. This is not a medical test. Do not include personal details when sharing.", "希克定律描述趋势，不保证每次结果。两种条件不足以证明对数曲线。本游戏不作医学评估，分享时请勿填写个人信息。")}</footer></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: "public/print/choice-lab-" + lang + ".pdf",
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
