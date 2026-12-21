// Standalone classroom edition. Embed both handouts; never fetch assets on open.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { groupKit } from "./section.js";

function template(lang) {
  const zh = lang === "zh",
    L = (en, cn) => (zh ? cn : en);
  const name = "reaction-lab-" + lang + ".pdf";
  const pdf = readFileSync("public/print/" + name).toString("base64");
  return `<template id="${lang}"><header><strong class="logo">Hugh Games</strong><a id="language" href="#${L("zh", "en")}">${L("中文", "English")}</a></header>
 <main>
 <section class="info" id="compare">
 <b>${L("OFFLINE LAB　/　10 TRIALS", "离线实验室　/　10 次测试")}</b>
 <h1>${L("Sight vs sound", "视觉与听觉反应对比")}</h1>
 <p>${L("Tap or press Space on GO for sight, or on the beep for sound. Use the same hand and input. Choose which set of five goes first. Retry early presses.", "看到 GO 或听到提示音时点按或按空格。保持同一只手、同一种按法。每组 5 次，任选顺序。抢跑可重测。")}</p>
 <div class="actions"><button class="btn dark" id="visual-first">${L("Sight → Sound", "先看 → 再听")}</button><button class="btn" id="sound-first">${L("Sound → Sight", "先听 → 再看")}</button></div>
 <a href="data:application/pdf;base64,${pdf}" id="lab-pdf" download="${name}">${L("Save A4 worksheet · PDF", "保存 A4 实验单 · PDF")} ↓</a>
 </section>
 <section class="info">
 <h2>${L("Practice one cue", "单项练习")}</h2>
 <div class="actions"><button class="btn dark" id="measure">${L("Visual test", "视觉测试")}</button><button class="btn" id="listen">${L("Sound test", "听觉测试")}</button></div>
 <p>${L("Keep the volume low. Sound timing starts at the scheduled beep, so output delay counts. Try speakers or wired headphones. These games are not medical tests.", "先调低音量。听觉计时从计划发声时刻开始，包含音频输出延迟，建议用扬声器或有线耳机。游戏不用于医学评估。")}</p>
 </section>
 ${groupKit(L, true)}
 <section class="info"><h2>${L("Reading the results", "如何看结果")}</h2>
 <p>${L("The median is the middle of five sorted times. Sound minus sight below zero means a faster response to sound. Reverse the order to check whether practice changes the result. The group summary uses the median of those differences, averaging the middle two for an even count.", "按时间排序后取中间值。听觉减视觉为负，表示这轮听觉更快。调换顺序复测，看看练习是否影响结果。全组汇总对各轮差值取中位数，偶数轮时取中间两项的平均。")}</p>
 <p>${L("No saved history. Download CSV before closing the results. Sharing creates a link to the online test. A solo challenge link includes your median.", "无持久历史，关闭结果前可下载 CSV。分享会生成官网链接，单项挑战链接含本次中位数。")}</p>
 <a id="online" href="https://game.chcbz.net/${L("", "zh/")}reaction-time-test/#compare" target="_blank" rel="noopener noreferrer">${L("Open online lab", "打开在线实验室")} ↗</a></section>
 </main>
 <dialog id="panel" aria-label="${L("Reaction lab", "反应实验室")}"></dialog></template>`;
}
const result = await build({
  entryPoints: ["lab/app.js"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  target: "es2022",
});
const js = result.outputFiles[0].text;
const css =
  readFileSync("public/arena.css", "utf8") +
  `
main,header{max-width:860px}
#compare{background:var(--sun);margin-top:0}
#compare h1{font-size:clamp(28px,6vw,50px);margin:10px 0}
#classroom{background:#e7faf2}
main{padding-bottom:40px}
`;
if (/<\/script/i.test(js) || /<\/style/i.test(css))
  throw Error("Inline delimiter");
const hash = (s) =>
  "'sha256-" + createHash("sha256").update(s).digest("base64") + "'";
// Keep the QR library license with the bundled code.
const license = readFileSync("public/qr.js", "utf8").split("*/")[0].slice(2);
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src ${hash(js)}; style-src ${hash(css)}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hugh Games · Offline reaction lab</title>
<!-- ${license} -->
<style>${css}</style><body>
<noscript>Enable JavaScript to play · 请开启 JavaScript</noscript>
${template("en")}${template("zh")}<script>${js}</script></body></html>`;
mkdirSync("portal-out", { recursive: true });
writeFileSync("portal-out/hugh-reaction-lab.html", html);
