// A separate video sitemap keeps watch URLs out of the daily game feed refresh.
export function videoMap(videos) {
  const esc = (s) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${videos
  .map(
    (v) => `<url><loc>${esc(v.url)}</loc><video:video>
<video:thumbnail_loc>${esc(v.thumbnailUrl)}</video:thumbnail_loc>
<video:title>${esc(v.name)}</video:title>
<video:description>${esc(v.description)}</video:description>
<video:content_loc>${esc(v.contentUrl)}</video:content_loc>
<video:duration>15</video:duration><video:publication_date>${v.uploadDate}</video:publication_date>
</video:video></url>`,
  )
  .join("\n")}
</urlset>`;
}

export function watchPage({ origin, base, lang, L, pause }) {
  const slug = "pause-at-10/",
    path = base + slug;
  const video = {
    "@context": "https://schema.org",
    ...pause,
    url: origin + path,
    name: L(
      "Pause at 10 Seconds: Video Challenge for Two",
      "暂停在 10 秒：双人视频挑战",
    ),
    description: L(
      "Watch a 15-second vertical timer and pause at exactly 10.000. Pass the screen to a friend and compare your distance from the target frame.",
      "播放 15 秒竖屏秒表视频，试着停在 10.000 秒。把屏幕交给朋友再播一次，看看谁离目标帧更近。",
    ),
    isAccessibleForFree: true,
    encodingFormat: "video/mp4",
  };
  const { name, description, url, thumbnailUrl, contentUrl } = video;
  return {
    path,
    video,
    html: `<!doctype html><html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} | Hugh Games</title><meta name="description" content="${description}">
<meta name="robots" content="max-image-preview:large,max-video-preview:-1">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${origin}/${slug}"><link rel="alternate" hreflang="zh-CN" href="${origin}/zh/${slug}"><link rel="alternate" hreflang="x-default" href="${origin}/${slug}">
<meta property="og:type" content="video.other"><meta property="og:title" content="${name}"><meta property="og:site_name" content="Hugh Games">
<meta property="og:description" content="${description}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${thumbnailUrl}"><meta property="og:video" content="${contentUrl}"><meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="1080"><meta property="og:video:height" content="1920">
<script type="application/ld+json">${JSON.stringify(video)}</script>
<link rel="icon" href="/arena.svg"><link rel="manifest" href="${base}app.json">
<link rel="preload" as="image" href="${new URL(thumbnailUrl).pathname}"><link rel="stylesheet" href="/arena.css"><link rel="stylesheet" href="/watch.css">
<script type="module" src="/watch.js"></script></head>
<body data-page="pause-at-10"><header><a class="logo" href="${base}"><img src="/arena.svg" width="32" height="32" alt="">Hugh <span>Games</span></a>
<a id="language" href="${L("/zh/", "/") + slug}">${L("中文", "English")}</a></header>
<main><section>
<video controls muted playsinline disablepictureinpicture disableremoteplayback preload="none" width="1080" height="1920" poster="${new URL(thumbnailUrl).pathname}" src="${new URL(contentUrl).pathname}" aria-label="${name}"></video>
<div><h1>${L("Pause at 10.000", "停在 10.000 秒")}</h1>
<p id="instructions">${L("Tap the video or press Space. Take turns on one screen.", "点视频或按空格键暂停，两人轮流玩。")}</p>
<button id="pause-toggle" class="btn dark" hidden>${L("P1 · Play video", "玩家 1 · 播放视频")}</button>
<div id="scores" aria-live="polite"><output id="pause-score"></output><b id="duel"></b></div>
<button class="btn" id="share" hidden>${L("Share challenge", "分享挑战")}</button>
<a class="btn" href="${base}10-second-challenge/#blind3">${L("Blind timer ×3", "盲计时三连")} ↗</a><output id="link"></output>
</div></section>
<article><h2>${L("How close were you?", "你差了几帧？")}</h2>
<p>${L("The clock runs for 12 seconds, then the clip reveals the target. At 30 frames per second, 9.967 and 10.033 are each one frame away: a draw. A closer frame wins. Playback delays can affect the result.", "秒表走到 12 秒后，视频会揭晓目标。原片每秒 30 帧，停在 9.967 和 10.033 都只差一帧，算平局。离目标帧越近越好，播放延迟可能影响结果。")}</p>
<a href="${base}10-second-challenge/">${L("Play with a live stopwatch", "改用实时秒表挑战")} ↗</a>
<a href="${new URL(contentUrl).pathname}" download>${L("Download clip", "下载视频")} · MP4 / 15s ↓</a>
<p>${L("After your first pause, send your frame difference to a friend. After two turns, the closer result becomes the target. A perfect pause can only be tied.", "暂停一次就能把相差帧数发给朋友。两人都玩过后，取更准的一次作为目标。正中目标时，好友只能追平。")}</p>
<a href="${base}visual-memory-test/#video">${L("Next video challenge: remember nine pictures in five seconds","下一个视频挑战：五秒记住九个图案")} ↗</a>
<a id="local" hidden href="${path}">${L("Switch to two players", "切回同屏双人")} ↗</a>
<details hidden id="privacy"><summary>${L("Anonymous counts", "匿名统计")}</summary>
<p>${L("Optional site-wide counts of views, plays, finishes and shares by day, language, page, mode and source category. No IDs, IPs, scores or full URLs in counts. Kept for up to five weeks. Browser privacy signals override your choice on this device.", "自愿开启全站统计，按天、语言、页面、玩法和来源类别统计浏览、开局、完赛、分享等操作，最多保留五周。统计不保存标识、IP、成绩或完整网址。本机浏览器隐私设置优先。")}</p>
<button id="consent" class="btn"></button></details></article>
</main></body></html>`,
  };
}
