import { badges } from "./public/badges.js";
export function badgeArt(kind, lang) {
  const [en, zh, , , color] = badges[kind];
  const title = lang === "zh" ? zh : en;
  const w = lang === "zh" ? 148 : 186;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30" viewBox="0 0 ${w} 30" role="img" aria-labelledby="title">
<title id="title">Hugh Games · ${title}</title>
<rect width="${w}" height="30" rx="8" fill="#211e2c"/>
<rect x="61" y="2" width="${w - 63}" height="26" rx="6" fill="${color}"/>
<path fill="#ffda58" d="M11 6h9l-6 7h5L8 25l3-9H6Z"/>
<g font-family="Arial,sans-serif" font-size="12" font-weight="bold">
<text x="24" y="19" fill="#fff">Hugh</text>
<text x="${(w + 48) / 2}" y="19" fill="#211e2c" text-anchor="middle">${title}</text>
</g>
<path fill="#211e2c" d="M${w - 15} 10l7 5-7 5z"/>
</svg>\n`;
}
