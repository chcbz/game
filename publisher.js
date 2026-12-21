import { widgets, shortcode, frameCode, durations } from "./public/widget-code.js";
export function publisher({ origin, base, lang, L }) {
  const slug = "embed-games/",
    path = base + slug,
    url = origin + path;
  const locale = lang.slice(0, 2);
  const title = L(
    "Free Games to Embed on Your Website – HTML iframe Generator",
    "免费网页小游戏嵌入代码 · HTML iframe 生成器",
  );
  const name = L("Game embed builder", "小游戏嵌入工具");
  const description = L(
    "Choose a playable stopwatch, reaction test or click counter. Preview the game, copy HTML or generate a WordPress shortcode with our free plugin.",
    "为博客、教学网页或个人网站选择秒表挑战、反应速度或手速测试。在线试玩，切换语言和宽度，复制自适应 HTML 或使用免费 WordPress 插件生成短代码。",
  );
  const image = origin + "/covers/" + locale + "-embed-games.png";
  const info = {
    ten: L(
      "Stop the timer at 10.000. Good for a quick break. Readers can open their time as a target.",
      "尝试停在 10.000 秒，适合课间挑战。可带着本次时间去挑战。",
    ),
    reaction: L(
      "Tap on GO three times and compare the median. Early presses are retried. The full test has five trials.",
      "看到 GO 再按，测 3 次取中位数，抢跑重测。完整版可测 5 次。",
    ),
    cps: L(
      "Choose 1–60 seconds. The first input locks the test to one mouse button, touch, pen or Space.",
      "选择 1–60 秒。首次按下锁定鼠标左键、右键、触屏、触控笔或空格键。",
    ),
  };
  const meta = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url,
    image,
    inLanguage: lang,
    isAccessibleForFree: true,
    operatingSystem: "Web",
    applicationCategory: "DeveloperApplication",
    isPartOf: {
      "@type": "WebSite",
      "@id": origin + "/#website",
      name: "Hugh Games",
      url: origin + "/",
    },
  };
  return {
    path,
    html: `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Hugh Games</title>
<meta name="description" content="${description}"><meta name="robots" content="max-image-preview:large"><meta name="theme-color" content="#fffaf1">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${origin}/${slug}"><link rel="alternate" hreflang="zh-CN" href="${origin}/zh/${slug}"><link rel="alternate" hreflang="x-default" href="${origin}/${slug}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Hugh Games"><meta property="og:locale" content="${L("en_US", "zh_CN")}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(meta)}</script>
<link rel="icon" href="/arena.svg"><link rel="manifest" href="${base}app.json"><link rel="stylesheet" href="/arena.css"><link rel="stylesheet" href="/builder.css"><link rel="modulepreload" href="/widget-code.js"><script type="module" src="/builder.js"></script></head>
<body><header><a class="logo" href="${base}"><img src="/arena.svg" width="34" height="34" alt="">Hugh <span>Games</span></a><a href="${L("/zh/", "/") + slug}" id="language">${L("中文", "English")}</a></header>
<main><h1>${name}</h1><p>${description}</p>
<section class="builder"><div class="controls"><h2>${L("Choose a game", "选择游戏")}</h2>
<div class="games">${Object.entries(widgets)
      .map(
        ([key, w]) =>
          `<button data-widget="${key}" aria-pressed="${key === "ten"}">${L(...w)}</button>`,
      )
      .join("")}</div>
<div class="options">
<label>${L("Game language", "游戏语言")}<select id="locale"><option value="en">English</option><option value="zh" ${locale === "zh" ? "selected" : ""}>中文</option></select></label>
<label>${L("Max width", "最大宽度")}<select id="width"><option value="520">520 px</option><option value="320">320 px</option></select></label>
<label hidden id="time-option">${L("Duration", "时长")}<select id="duration">${durations.map((n) => `<option value="${n}" ${n === 5 ? "selected" : ""}>${n} s</option>`).join("")}</select></label>
</div>
<label for="snippet">HTML</label><textarea readonly id="snippet" rows="5">${frameCode("ten", locale).html.replaceAll("<", "&lt;")}</textarea>
<div class="buttons"><button class="btn dark" id="copy">${L("Copy code", "复制代码")}</button><button class="btn" id="example">${L("Download example", "下载示例网页")}</button><button class="btn" id="wp-jump">WordPress ↓</button></div><output id="status"></output></div>
<div class="demo"><h2>${L("Play the preview", "试玩预览")}</h2><div id="stage"></div><p>${L("Changing the game, duration or language resets the preview.", "切换游戏、时长或语言会重置试玩。")}</p><button id="copy-link">${L("Copy setup link", "复制配置链接")} ↗</button> <output id="link-status"></output></div></section>
<noscript>${L("Enable JavaScript to change games or preview.", "请启用 JavaScript 切换游戏和试玩。")}</noscript>
<section class="info" id="wordpress"><h2>${L("WordPress game plugin & shortcode", "WordPress 小游戏插件与短代码")}</h2>
<p><a href="https://github.com/chcbz/game/releases/download/wordpress-v1/hugh-games.zip">${L("Download the free plugin (ZIP)", "下载免费插件（ZIP）")} ↗</a> · ${L("Requires plugin installation rights and a theme that calls wp_footer().", "需要安装插件的权限，主题须调用 wp_footer()。")}</p>
<p>${L("Go to Plugins → Add Plugin → Upload Plugin. Install the ZIP and activate it. Paste the code below into a Shortcode block, then preview the post outside the editor.", "在「插件 → 安装插件 → 上传插件」中安装 ZIP 并启用。把下方代码粘贴到文章的「短代码」区块，再到编辑器外预览文章。")}</p>
<label for="wp-code">${L("Shortcode for your settings above", "根据上方设置生成的短代码")}</label>
<textarea readonly id="wp-code" rows="2">${shortcode("ten", locale, 5, 520)}</textarea>
<div class="buttons"><button class="btn dark" id="wp-copy">${L("Copy shortcode", "复制短代码")}</button><output id="wp-status"></output></div>
<p>${L("Unlike the HTML embed, the plugin waits for a click before loading the game from game.chcbz.net. The request includes the visitor’s IP address. Scores are not sent to WordPress.", "和直接嵌入 HTML 不同，插件会等读者点击试玩后才从 game.chcbz.net 加载游戏。请求包含访客 IP 地址，成绩不会回传 WordPress。")}</p></section>
<section class="info"><h2>${L("Which free game should I embed?", "哪款游戏适合我的网站？")}</h2>
${Object.entries(widgets)
  .map(
    ([key, w]) =>
      `<p><a href="${base + w[2]}/">${L(...w)} ↗</a>　${info[key]}</p>`,
  )
  .join("")}
<h2>${L("How to add the game to a website", "如何在网页中添加小游戏？")}</h2>
<p>${L("Paste the iframe into a custom HTML block, not a text or code-display block. Publish a test page and try both touch and keyboard. The frame is 300 px high and shrinks to fit its column.", "把 iframe 粘贴到自定义 HTML 区块，而不是纯文本或代码展示区。先用测试页检查触屏和键盘操作。组件高度为 300 像素，宽度随栏宽缩小。")}</p>
<p>${L("The downloaded example is a complete HTML page. Serve it over HTTP or HTTPS with internet access. Local file previews may be blocked. If your editor removes iframes, link to the game instead. If your site has a content security policy, its frame-src must permit https://game.chcbz.net.", "下载的示例是完整 HTML 页面，请联网并通过 HTTP 或 HTTPS 网站预览，直接双击本地文件可能无法加载游戏。如果编辑器会移除 iframe，请改用游戏链接。若网站有内容安全策略，frame-src 需要允许 https://game.chcbz.net。")}</p>
<h2>${L("What does the widget load?", "组件会加载什么？")}</h2><p>${L("One HTML file served by Hugh Games, without analytics, cookies or local storage. Scores are not sent to your page. Readers can choose to open the full game in a new tab. Keep the sandbox settings in the snippet.", "每次加载一个由 Hugh Games 提供的 HTML 文件，组件不做统计、不设置 Cookie、不读写本地存储，也不会将成绩发送给你的页面。读者可主动打开完整版。请保留代码中的沙箱设置。")}</p>
</section></main><footer><a href="${base}">← Hugh Games</a><a href="https://github.com/chcbz/game">GitHub ↗</a></footer></body></html>`,
  };
}
