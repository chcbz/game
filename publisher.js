import {presetBadge} from "./public/badges.js";
import {toolPage} from "./tool-page.js";
import { widgets, shortcode, frameCode, durations } from "./public/widget-code.js";
export function publisher({ origin, base, lang, L }) {
  const slug = "embed-games/";
  const locale = lang.slice(0, 2);
  const example = presetBadge("ten",locale);
  const title = L(
    "Free Games to Embed on Your Website – HTML iframe Generator",
    "免费网页小游戏嵌入代码 · HTML iframe 生成器",
  );
  const name = L("Game embed builder", "小游戏嵌入工具");
  const description = L(
    "Embed a stopwatch, reaction test or click counter with HTML or a WordPress shortcode. Add a badge or a five-second memory GIF to your GitHub README.",
    "为博客、教学网页或个人网站选择秒表挑战、反应速度或手速测试。在线试玩，切换语言和宽度，复制 HTML、WordPress 短代码或 GitHub README 挑战徽章和五秒记忆动图题。",
  );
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
  return toolPage({origin,base,lang,L,slug,title,name,description,category:"DeveloperApplication",asset:"builder",preload:"widget-code",body:`<section class="builder"><div class="controls"><h2>${L("Choose a game", "选择游戏")}</h2>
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
<div class="buttons"><button class="btn dark" id="copy">${L("Copy code", "复制代码")}</button><button class="btn" id="example">${L("Download example", "下载示例网页")}</button><button class="btn" id="wp-jump">WordPress ↓</button><button class="btn" id="md-jump">GitHub ↓</button></div><output id="status"></output></div>
<div class="demo"><h2>${L("Play the preview", "试玩预览")}</h2><div id="stage"></div><p>${L("Changing the game, duration or language resets the preview.", "切换游戏、时长或语言会重置试玩。")}</p><button id="copy-link">${L("Copy setup link", "复制配置链接")} ↗</button> <output id="link-status"></output></div></section>
<noscript>${L("Enable JavaScript to change games or preview.", "请启用 JavaScript 切换游戏和试玩。")}</noscript>
<section class="info" id="readme">
<h2>${L("GitHub README game badge generator","GitHub README 游戏徽章生成器")}</h2>
<p>${L("Choose a game and language above, then set a target here. The click test uses the space bar and your selected duration. Preview the challenge by clicking the badge.", "在上方选择游戏和语言，再选择挑战目标。手速挑战使用空格键和上方所选时长。点击徽章可试玩。")}</p>
<label for="difficulty">${L("Target level","目标难度")}</label>
<select id="difficulty"><option value="0">${L("Warm-up","热身")}</option><option value="1" selected>${L("Standard","标准")}</option><option value="2">${L("Expert","进阶")}</option></select>
<p><a id="md-preview" href="${example.href}" target="_blank" rel="noopener"><img width="${locale==="zh"?148:186}" height="30" src="${example.src}" alt="${example.title}"> <span>${example.label}</span></a></p>
<p><a href="#memory-gif">${L("Make a five-second memory GIF puzzle","制作五秒记忆动图题")} ↓</a></p>
<label for="md-code">Markdown</label>
<textarea readonly id="md-code" rows="4">${example.markdown}</textarea>
<div class="buttons"><button class="btn dark" id="md-copy">${L("Copy Markdown","复制 Markdown")}</button><output id="md-status"></output></div>
<p>${L("Paste into README.md on a GitHub profile or a Markdown blog. The badge is a linked image, not a game running inside GitHub. No API key or GitHub Action needed. To use a personal result, finish a solo test and open the Markdown option under its score card.", "粘贴到 GitHub 个人主页的 README.md 或支持 Markdown 的博客。徽章是图片链接，点击后在本站开玩，不在 GitHub 内运行。无需密钥或 GitHub Actions。想用自己的成绩？完成单人测试后，在成绩卡下展开 Markdown 选项。")}</p>
</section>
<section class="info" id="memory-gif">
<h2>${L("Add a memory game to a GitHub README","给 GitHub README 加一道看图记忆题")}</h2>
<p>${L("Show nine pictures for five seconds. When the grid flips, readers choose a numbered link. Their pick opens on Hugh Games, where they can undo it and finish the same three rounds. No scripts or iframe in your post.","动图展示九张图五秒，翻面后读者点击数字链接，带着第一格选择到 Hugh Games 继续三轮挑战，可以撤销重选。文章中无需脚本或 iframe。")}</p>
<div class="options">
<label>${L("Puzzle","题号")}<select id="recall-set"></select></label>
<label>${L("Card language","卡片语言")}<select id="recall-lang"><option value="en">English</option><option value="zh" ${locale==="zh"?"selected":""}>中文</option></select></label>
<label>${L("Format","格式")}<select id="recall-format"><option value="markdown">Markdown</option><option value="html">HTML</option></select></label></div>
<div class="buttons"><button id="recall-preview">${L("Preview GIF","预览动图")} ▶</button></div>
<div id="recall-art"></div><strong id="recall-question"></strong><div class="routes" id="recall-links"></div>
<label for="recall-code">${L("Paste into your README or blog","粘贴到 README 或博客")}</label>
<textarea id="recall-code" readonly rows="6"></textarea>
<div class="buttons"><button class="btn dark" id="recall-copy">${L("Copy puzzle","复制题目代码")}</button><output id="recall-status"></output></div>
<p>${L("The GIF loops. If animations are paused, give yourself five seconds and count squares from the top left, 1 to 9. The image loads from game.chcbz.net unless your platform caches it. No results are attached or posted.","动图循环播放。如果平台暂停动图，可自行计时五秒，从左上到右下按 1 至 9 编号。图片由 game.chcbz.net 提供，部分平台会缓存。代码不含个人成绩，也不会自动发布。")}</p>
<a href="${base}visual-memory-test/">${L("Try a new visual memory test","换一组看图记忆题")} ↗</a>
</section>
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
</section>`});
}
