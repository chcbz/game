import { createHash } from "node:crypto";
import { bindStopwatch, seconds } from "./public/ten.js";
import { hit, newRun, rate } from "./public/cps.js";
import { bindTrial } from "./public/reaction.js";

// Bundled into one static file. The frame does not import the main app or its analytics.
function miniTest() {
  const zh = location.hash === "#zh";
  const L = (en, cn) => (zh ? cn : en);
  document.documentElement.lang = L("en", "zh-CN");
  document.title = L("Reaction test", "反应速度测试") + " · Hugh Games";
  const area = document.querySelector("main");
  const status = document.querySelector("output");
  const link = document.querySelector("a");
  link.href = L("/", "/zh/") + "reaction-time-test/#widget";
  link.textContent = L(
    "Play 5 rounds & challenge a friend ↗",
    "测 5 次，挑战好友 ↗",
  );
  const times = [];
  function button(text, focus = true) {
    const pad = document.createElement("button");
    // Touch browsers can retarget the trailing click to a replacement button.
    // Only activate it if the press started here, or it came from the keyboard.
    let pressedHere = false;
    pad.addEventListener("pointerdown", () => {
      pressedHere = true;
    });
    pad.addEventListener("click", (e) => {
      if (e.detail && !pressedHere) e.stopImmediatePropagation();
      pressedHere = false;
    });
    pad.textContent = text;
    area.replaceChildren(pad);
    if (focus) pad.focus({ preventScroll: true });
    return pad;
  }
  function trial() {
    status.textContent =
      times.length +
      1 +
      " / 3 · " +
      L("Tap or press Space on GO", "看到 GO 点按或按空格");
    const pad = button(L("Wait for GO…", "等待 GO…"));
    pad.className = "wait";
    bindTrial(
      pad,
      area,
      L("GO! Tap now", "GO！快按"),
      (early) => {
        status.textContent = early
          ? L("Too soon! No score.", "抢跑！本次不计分")
          : L("Interrupted", "本次中断");
        button(L("Retry", "重测本次")).onclick = trial;
      },
      (ms) => {
        times.push(ms);
        if (times.length < 3) {
          status.textContent = times.join(" · ") + " ms";
          button(L("Next trial →", "下一次 →")).onclick = trial;
          return;
        }
        const median = [...times].sort((a, b) => a - b)[1];
        status.textContent = L("Median: ", "中位数：") + median + " ms";
        button(L("Try again", "再测一次")).onclick = () => {
          times.length = 0;
          trial();
        };
      },
    );
  }
  status.textContent = L(
    "How fast are you? · 3 trials",
    "你的反应有多快？· 测 3 次",
  );
  button(L("Test my reaction →", "开始测反应 →"), false).onclick = trial;
}

function miniCps() {
  const config = /^#(zh|en)(?:\/(1|5|10|30|60))?$/.exec(location.hash);
  const L = (en, cn) => (config?.[1] === "zh" ? cn : en);
  const duration = Number(config?.[2] || 5);
  const path = L("/", "/zh/") + "cps-test/#widget";
  document.documentElement.lang = L("en", "zh-CN");
  document.title = L("Click speed test", "手速测试") + " · Hugh Games";
  document.querySelector("header span").textContent = duration + " s · CPS";
  const main = document.querySelector("main"),
    status = document.querySelector("output"),
    link = document.querySelector("a");
  const pad = document.createElement("button");
  main.replaceChildren(pad);
  let run, frame, stopped;
  const labels = {
    mouse: L("Left", "左键"),
    right: L("Right", "右键"),
    touch: L("Touch", "触屏"),
    pen: L("Pen", "笔"),
    space: L("Space", "空格"),
  };
  function ready() {
    stopped = false;
    run = newRun(duration);
    status.textContent = L("Click, tap or press Space", "点击、触屏或按空格键");
    pad.className = "";
    pad.textContent = L("Tap to start", "点按开始");
    link.href = path;
    link.textContent = L(
      "Full test & 2 player battle ↗",
      "完整测速与双人手速赛 ↗",
    );
  }
  function stop(interrupted) {
    cancelAnimationFrame(frame);
    stopped = true;
    pad.className = "";
    pad.textContent = L("Try again", "再测一次");
    pad.disabled = true;
    setTimeout(() => (pad.disabled = false), 500);
    if (interrupted) {
      status.textContent = L("Interrupted · No score", "已中断，不计分");
      return;
    }
    status.textContent =
      run.taps + L(" taps", " 次") + " · " + rate(run) + " CPS";
    link.href = path + "/cps/" + duration + "/" + run.input + "/" + run.taps;
    link.textContent =
      L("Open with my target", "用本次成绩发起挑战") +
      " · " +
      labels[run.input] +
      " ↗";
  }
  function tick() {
    if (document.hidden) return stop(true);
    const left = run.start + duration * 1000 - performance.now();
    if (left <= 0) return stop(false);
    const text =
      labels[run.input] +
      " · " +
      (Math.ceil(left / 100) / 10).toFixed(1) +
      " s";
    if (text !== status.textContent) status.textContent = text;
    frame = requestAnimationFrame(tick);
  }
  function press(kind, e) {
    if (pad.disabled || !Object.hasOwn(labels, kind)) return;
    if (stopped) {
      ready();
      return;
    }
    if (!hit(run, kind, e.timeStamp)) return;
    pad.textContent = run.taps;
    if (run.taps === 1) {
      pad.className = "running";
      frame = requestAnimationFrame(tick);
    }
  }
  pad.onpointerdown = (e) => {
    const right = e.pointerType === "mouse" && e.button === 2;
    if (!e.isPrimary || (!right && e.button !== 0)) return;
    e.preventDefault();
    pad.focus({ preventScroll: true });
    press(right ? "right" : e.pointerType, e);
  };
  pad.oncontextmenu = (e) => e.preventDefault();
  pad.onkeydown = (e) => {
    if (e.code !== "Space") return;
    e.preventDefault();
    if (!e.repeat) press("space", e);
  };
  const interrupt = () => {
    if (!stopped && run.start !== null) stop(true);
  };
  window.addEventListener("blur", interrupt);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) interrupt();
  });
  ready();
}

function miniTen() {
  const zh = location.hash === "#zh";
  const L = (en, cn) => (zh ? cn : en);
  document.documentElement.lang = L("en", "zh-CN");
  document.title = L("10 second challenge", "10 秒挑战") + " · Hugh Games";
  const main = document.querySelector("main"),
    status = document.querySelector("output"),
    link = document.querySelector("a");
  const path = L("/", "/zh/") + "10-second-challenge/#widget";
  const play = (focus = false) => {
    link.href = path;
    link.textContent = L(
      "Play blind or with a friend ↗",
      "试试盲计时或双人模式 ↗",
    );
    status.textContent = L(
      "Stop at exactly 10 seconds",
      "能停在整整 10 秒吗？",
    );
    const pad = document.createElement("button");
    pad.innerHTML = '<b aria-hidden="true">0.000</b><span></span>';
    pad.querySelector("span").textContent = L("Start", "开始");
    main.replaceChildren(pad);
    if (focus) pad.focus({ preventScroll: true });
    bindStopwatch(
      pad,
      main,
      "visible",
      L,
      () => {
        status.textContent = L("Target: 10.000 s", "目标：10.000 秒");
      },
      () =>
        retry(L("Interrupted · try within 30 s", "已中断 · 请在 30 秒内停表")),
      (ms) => {
        link.href = path + "/ten/visible/" + ms;
        link.textContent = L(
          "Beat this time on Hugh Games ↗",
          "带着本次成绩去挑战 ↗",
        );
        const diff = Math.abs(ms - 10000);
        retry(
          seconds(ms) +
            " s · " +
            (diff === 0
              ? L("Exact!", "正中目标！")
              : (ms < 10000
                  ? L("Early by ", "提前 ")
                  : L("Late by ", "晚了 ")) +
                diff +
                " ms"),
        );
      },
    );
  };
  function retry(text) {
    status.textContent = text;
    const again = document.createElement("button");
    again.textContent = L("Try again", "再来一次");
    main.replaceChildren(again);
    again.focus({ preventScroll: true });
    // A touch may finish on the replacement button.
    let pressed = false;
    again.onpointerdown = () => {
      pressed = true;
    };
    again.onclick = (e) => {
      if (!e.detail || pressed) play(true);
    };
  }
  play();
}

const css = `
*{box-sizing:border-box}
body{margin:0;background:#fffaf1;color:#211e2c;font:700 16px/1.25 system-ui,sans-serif;text-align:center;border:2px solid;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:12px;min-height:100dvh}
header{display:flex;align-items:center;justify-content:space-between;font-size:17px;font-weight:900}
header span{background:#ffda58;border:2px solid;border-radius:12px;padding:4px 9px;font-size:13px}
output{font-size:clamp(15px,4.7vw,20px)}
main{display:grid;flex:1}
button{border:2px solid;border-radius:16px;color:inherit;background:#ffda58;box-shadow:3px 4px #211e2c;font:900 clamp(21px,6.6vw,32px) system-ui;min-height:108px;touch-action:manipulation;cursor:pointer;user-select:none}
.wait{background:#b299ff}button b{display:block;font:900 46px monospace}button span{font-size:20px}.running,.go{background:#a1e0c3}
a{color:inherit;font-size:14px;padding:5px}
:focus-visible{outline:3px solid #126eb4;outline-offset:2px}
@media(max-width:300px){body{padding:10px;gap:9px}header{font-size:14px}header span{font-size:12px;padding:4px 6px}a{font-size:13px}}
`;
const hash = (text) =>
  "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
export function widget(kind = "reaction") {
  const ten = kind === "ten",
    cps = kind === "cps";
  const js = cps
    ? '"use strict";\n' +
      newRun.toString() +
      "\n" +
      hit.toString() +
      "\nconst rate=" +
      rate.toString() +
      ";\n(" +
      miniCps.toString() +
      ")();"
    : ten
      ? '"use strict";\n' +
        seconds.toString() +
        "\n" +
        bindStopwatch.toString() +
        "\n(" +
        miniTen.toString() +
        ")();"
      : '"use strict";\n' +
        bindTrial.toString() +
        "\n(" +
        miniTest.toString() +
        ")();";
  const policy =
    "default-src 'none'; base-uri 'none'; form-action 'none'; style-src " +
    hash(css) +
    "; script-src " +
    hash(js);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hugh Games · ${cps ? "Click speed test" : ten ? "10 second challenge" : "Reaction test"}</title><style>${css}</style></head>
<body><header>⚡ Hugh Games <span>${cps ? "5 s · CPS" : ten ? "10.000 s" : "3 × ms"}</span></header><output></output>
<main><noscript>Enable JavaScript · 请开启 JavaScript</noscript></main>
<a href="/${cps ? "cps-test" : ten ? "10-second-challenge" : "reaction-time-test"}/#widget" rel="noopener noreferrer nofollow" target="_blank">Hugh Games ↗</a>
<script>${js}</script></body></html>`;
}

export function embedKit(origin, zh, kind) {
  const ten = kind === "ten",
    cps = kind === "cps";
  const L = (en, cn) => (zh ? cn : en);
  const path =
    (cps
      ? "/cps-widget.html"
      : ten
        ? "/ten-widget.html"
        : "/reaction-widget.html") + (zh ? "#zh" : "#en");
  const snippet = `<iframe src="${origin + path}" title="${cps ? L("Click speed test", "手速测试") : ten ? L("10 second challenge", "10 秒挑战") : L("Reaction time test", "反应速度测试")} · Hugh Games" width="100%" height="300" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" style="border:0;max-width:520px"></iframe>`;
  return `<details class="info" id="embed">
  <summary>${cps ? L("Embed a free CPS test on your website", "在你的网站嵌入免费手速测试") : ten ? L("Embed the free 10 second game on your site", "在你的网站嵌入免费 10 秒挑战") : L("Embed the free reaction test on your site", "在你的网站嵌入免费反应速度测试")}</summary>
  ${cps ? `<label>${L("Choose duration", "选择测试时长")} <select id="embed-duration">${[1, 5, 10, 30, 60].map((n) => `<option value="${n}" ${n === 5 ? "selected" : ""}>${n} s</option>`).join("")}</select></label>` : ""}
  <p>${cps ? L("Copy the iframe into a page that supports HTML. The first press starts the clock and locks the input: left or right click, touch, pen or Space. Readers can choose to open Hugh Games with their duration, input and count as a target.", "将 iframe 复制到支持 HTML 的网站。首次按下开始计时，锁定鼠标左键、右键、触屏、触控笔或空格键。读者可主动选择将时长、输入方式和次数带到 Hugh Games 发起挑战。") : ten ? L("Paste this iframe into a blog or classroom page that allows HTML. Readers can play the stopwatch here. After a round they can choose to open Hugh Games with their time as the target.", "将 iframe 粘贴到允许 HTML 的博客或教学网页。读者可以直接挑战 10 秒，结束后可以选择打开 Hugh Games，用本次成绩作为挑战目标。") : L("Paste this iframe into a blog post or website that supports HTML. Visitors get three timed trials and a median without leaving your page. The full five-trial test opens only if they follow the link.", "将下方 iframe 粘贴到支持 HTML 的博客或网站。读者无需离开页面就能测 3 次并查看中位数，只有主动点击链接才会打开完整版。")}</p>
  <p>${L("The widget loads one file from Hugh Games. It uses no analytics, cookies or local storage. Use the language switch above for Chinese.", "组件只从 Hugh Games 加载一个文件，不设置 Cookie、不读写本地存储，也不统计试玩。切换页面语言可获取英文版。")}</p>
  <textarea readonly aria-label="HTML" rows="5">${snippet.replaceAll("<", "&lt;")}</textarea>
  <button class="btn" id="copy-embed">${L("Copy HTML", "复制代码")}</button> <output id="embed-status"></output>
  <template>${snippet.replace(origin, "").replace(/ style="[^"]*"/, "")}</template>
  </details>`;
}
