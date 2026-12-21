export function toolPage({
  origin,
  base,
  lang,
  L,
  slug,
  title,
  name,
  description,
  category,
  asset,
  preload,
  feedTitle,
  worksheet,
  archive,
  video,
  illustration,
  body,
}) {
  const path = base + slug,
    url = origin + path,
    image =
      origin + "/covers/" + lang.slice(0, 2) + "-" + slug.slice(0, -1) + ".png";
  const media = [
    illustration && {
      "@type": "ImageObject",
      caption: illustration.caption,
      contentUrl: origin + illustration.path,
      encodingFormat: "image/png",
      inLanguage: lang,
      width: illustration.width ?? 1080,
      height: illustration.height ?? 1350,
    },
    worksheet && {
      "@type": "MediaObject",
      name: worksheet.name,
      contentUrl: origin + worksheet.path,
      encodingFormat: "application/pdf",
      inLanguage: lang,
      isAccessibleForFree: true,
    },
    archive && {
      "@type": "MediaObject",
      name: archive.name,
      contentUrl: archive.url,
      encodingFormat: "application/zip",
      isAccessibleForFree: true,
      inLanguage: ["en", "zh-CN"],
    },
  ].filter(Boolean);
  const meta = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    ...(video && {video}),
    name,
    description,
    url,
    image,
    inLanguage: lang,
    isAccessibleForFree: true,
    operatingSystem: "Web",
    applicationCategory: category,
    ...(media.length
      ? { associatedMedia: media.length === 1 ? media[0] : media }
      : {}),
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
${feedTitle?`<link rel="alternate" type="application/rss+xml" title="${feedTitle}" href="${url}daily.rss">`:""}<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${origin}/${slug}"><link rel="alternate" hreflang="zh-CN" href="${origin}/zh/${slug}"><link rel="alternate" hreflang="x-default" href="${origin}/${slug}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Hugh Games"><meta property="og:locale" content="${L("en_US", "zh_CN")}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(meta)}</script>
<link rel="icon" href="/arena.svg"><link rel="manifest" href="${base}app.json"><link rel="stylesheet" href="/arena.css"><link rel="stylesheet" href="/${asset}.css"><link rel="modulepreload" href="/${preload}.js"><script type="module" src="/${asset}.js"></script></head>
<body data-page="${slug.slice(0,-1)}"><header><a class="logo" href="${base}"><img src="/arena.svg" width="34" height="34" alt="">Hugh <span>Games</span></a><a href="${L("/zh/", "/") + slug}" id="language">${L("中文", "English")}</a></header>
<main><h1>${name}</h1><p>${description}</p>
${body}</main><footer><a href="${base}">← Hugh Games</a><a href="https://github.com/chcbz/game">GitHub ↗</a></footer></body></html>`,
  };
}
