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
      "https://game.chcbz.net/" + L("", "zh/") + "reaction-time-test/#compare";
    const matrix = qr(0, "M");
    matrix.addData(link);
    matrix.make();
    const title = L(
      "Sight vs sound: reaction time lab",
      "视觉与听觉反应时间实验",
    );
    const trials = [1, 2]
      .map(
        (i) =>
          `<tr><th rowspan="2">${i}</th>${[1, 2].map((j) => (j === 2 ? "<tr>" : "") + "<td>" + j + ". __________</td>" + "<td></td>".repeat(6) + "</tr>").join("")}`,
      )
      .join("");
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${title} · Hugh Games</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{margin:0;color:#201c30;font:15px/1.45 Arial,sans-serif}
header{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid;padding-bottom:12px}
header a{line-height:0}svg{width:112px;height:112px}
b{font-weight:800}h1{margin:5px 0;font-size:29px}h2{font-size:19px;margin:20px 0 6px}
label{display:inline-block;font-weight:bold;background:#ffdb5b;border:1.5px solid;border-radius:9px;padding:3px 9px;font-size:13px}
ol{padding-left:22px;margin:6px 0}li{margin-bottom:5px}a{color:inherit}header div a{font-size:13px}
p{margin:8px 0}table{border-collapse:collapse;width:100%;text-align:center;margin:12px 0}
th,td{border:1.2px solid;padding:8px 4px}td{min-width:55px;height:42px}
th{background:#fff4c3}thead th{background:#e9e1ff}tr:nth-child(3)>*{border-top-width:2px}
aside{padding:10px 12px;border:1.5px solid;border-radius:10px;background:#e7faf2}
.line{border-bottom:1px solid;height:29px}
footer{margin-top:20px;border-top:2px solid;padding-top:10px;font-size:13px}
</style>
<header><div><label>HUGH GAMES　/　${L("CLASSROOM LAB", "课堂实验")}</label>
<h1>${title}</h1>
<a href="${link}">${link}</a></div><a href="${link}">${matrix.createSvgTag({ scalable: true, margin: 8, cellSize: 2 })}</a></header>
<h2>01　${L("Predict and set up", "提出假设，准备设备")}</h2>
<p>${L("I expect a faster response to __________ because ____________________________.", "我预测对 __________ 的反应更快，因为 ________________________________________。")}</p>
<p>${L("Device: ______________　Input: ______________　Audio output: ______________", "设备：________________　按键或触屏：________________　音频输出：________________")}</p>
<ol>
<li>${L("Scan the code or follow the link. Use the same hand, device and input for every trial. Use low volume and speakers or wired headphones.", "扫码或点链接。全程用同一只手、同一设备和同一按法。调低音量，建议使用扬声器或有线耳机。")}</li>
<li>${L("Choose a starting cue. Tap or press Space on GO for sight, or on the beep for sound. Preview the beep first. Retry early presses; do not record them.", "选择起始信号。视觉组看到 GO 再按，听觉组听到短音再按。用触屏或空格键。先试听；抢跑重测，不记录。")}</li>
<li>${L("Record five valid trials per cue. Rest, then choose Reverse order. Have a partner start with the opposite cue on their own sheet.", "每组记下 5 次有效成绩。稍作休息，点「反向复测」。同伴另用一张表，从相反的信号开始。")}</li>
</ol>
<h2>02　${L("Record in milliseconds (ms)", "记录反应时间（毫秒）")}</h2>
<table><thead><tr><th>${L("Run", "轮次")}</th><th>${L("Cue in order", "按顺序填信号")}</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>${L("Median", "中位数")}</th></tr></thead><tbody>${trials}</tbody></table>
<aside>${L("Sort the five numbers and circle the middle value. Example: 201, 215, <b>220</b>, 224, 590. Subtract sight from sound: 214 − 239 = −25 ms means sound was 25 ms faster.", "把 5 个数从小到大排列，圈出中间值。例如：201、215、<b>220</b>、224、590。听觉中位数减视觉中位数，例如 214 − 239 = −25 毫秒，表示该轮听觉快了 25 毫秒。")}</aside>
<h2>03　${L("Compare and question the result", "比较结果，检查假设")}</h2>
<p>${L("Sound − sight　/　Run 1: __________ ms　　Run 2: __________ ms", "听觉 − 视觉　/　第 1 轮：__________ 毫秒　　第 2 轮：__________ 毫秒")}</p>
<p>${L("Did the faster cue change when you reversed the order? Use both differences.", "调换顺序后，更快的信号是否改变？用两轮差值说明。")}</p>
<div class="line"></div>
<p>${L("How might practice or audio delay affect the result? What would you change next time?", "练习或声音延迟可能怎样影响结果？下次如何改进？")}</p>
<div class="line"></div>
<footer>${L("This game measures responses on your device, including display and audio delays. It is not a medical test. Keep personal details off shared sheets.", "本游戏测量的是设备上的反应时间，包含屏幕及音频延迟，不用于医学评估。共享记录单时请勿填写个人信息。")}</footer></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: "public/print/reaction-lab-" + lang + ".pdf",
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
