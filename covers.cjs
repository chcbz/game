// Render the site's own HTML headings and existing SVG at social-preview size.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
    });
    fs.mkdirSync("public/covers", { recursive: true });
    const art = fs.readFileSync("public/duo.svg", "utf8");
    const leagueOnly=process.argv.includes("--league");
    const {fixtures}=await import("./public/round-robin.js");
    function leagueArt(zh){
      const list=fixtures(4,2);
      return `<svg viewBox="0 0 500 350" xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="12" width="476" height="326" rx="30" fill="#211e2c"/>
      ${[0,6].map((offset,i)=>`<g transform="translate(${30+225*i} 35)">
        <text x="106" y="39" font-size="30" text-anchor="middle" fill="#ffda58">${zh?("第 "+list[offset].round+" 轮"):("Round "+list[offset].round)}</text>
        ${list.slice(offset,offset+2).map(({a,b},j)=>`<g transform="translate(0 ${70+j*100})">
        <rect width="213" height="86" rx="14" fill="#fffaf1"/>
        <circle cx="45" cy="43" r="33" fill="#ff966f"/><circle cx="168" cy="43" r="33" fill="#c3adff"/>
        <g font-size="28" text-anchor="middle" fill="#211e2c"><text x="45" y="53">P${a}</text><text x="106" y="52" font-size="22">vs</text><text x="168" y="53">P${b}</text></g></g>`).join("")}
      </g>`).join("")}</svg>`;
    }
    const mouseOnly=process.argv.includes("--mouse");
    const mouseArt=`<svg viewBox="0 0 500 350" xmlns="http://www.w3.org/2000/svg">
    <g stroke="#211e2c" stroke-width="8">
    <rect x="54" y="14" width="212" height="310" rx="103" fill="#fffaf1"/>
    <path d="M160 14 A106 106 0 0 0 54 120V143H160Z" fill="#ffda58"/>
    <path d="M160 14 A106 106 0 0 1 266 120V143H160Z" fill="#b299ff"/>
    <rect x="143" y="60" width="34" height="65" rx="17" fill="#fffaf1"/>
    <rect x="207" y="176" width="272" height="124" rx="21" fill="#211e2c"/>
    <path d="M230 232H270V196H291V232H390V196H411V232H455" fill="none" stroke="#ffda58"/></g>
    <text x="342" y="278" font-size="35" text-anchor="middle" fill="#fffaf1">23 ms</text></svg>`;
    const touchOnly=process.argv.includes("--touch");
    const touchArt=`<svg viewBox="0 0 500 380" xmlns="http://www.w3.org/2000/svg">
    <rect x="30" y="16" width="440" height="342" rx="36" fill="#211e2c"/>
    ${Array.from({length:24},(_,i)=>`<rect x="${48+i%6*68}" y="${32+Math.floor(i/6)*78}" width="64" height="74" rx="12" fill="${[2,3,4,10,16,17,18,19,13,7].includes(i)?"#236453":"#463c59"}"/>`).join("")}
    ${[7,17].map((k,i)=>`<circle cx="${80+k%6*68}" cy="${69+Math.floor(k/6)*78}" r="57" stroke="#211e2c" stroke-width="6" fill="${i?"#b299ff":"#ff835c"}"/><text x="${80+k%6*68}" y="${87+Math.floor(k/6)*78}" text-anchor="middle" font-size="52">${i?"B":"A"}</text>`).join("")}</svg>`;
    const rolloverOnly=process.argv.includes("--rollover");
    const rolloverArt=`<svg viewBox="0 0 500 340" xmlns="http://www.w3.org/2000/svg">
    <rect x="8" y="12" width="484" height="312" rx="30" fill="#211e2c"/>
    ${["QWERT","ASDFG","ZXCVB"].map((row,r)=>[...row].map((k,i)=>`<g transform="translate(${30+i*88} ${32+r*66})"><rect width="80" height="59" rx="10" fill="${"WD".includes(k)?"#ffda58":"#fffaf1"}"/><text x="40" y="42" font-size="34" text-anchor="middle">${k}</text></g>`).join("")).join("")}
    <rect x="85" y="232" width="330" height="68" rx="14" fill="#ffda58"/><text x="250" y="276" font-size="32" text-anchor="middle">SPACE</text></svg>`;
    const duetOnly=process.argv.includes("--duet");
    const duetArt=`<svg viewBox="0 0 500 360" xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="14" width="474" height="330" rx="35" fill="#211e2c"/>
      ${["#ff835c","#b299ff"].map((color,i)=>`<g transform="translate(${33+i*222} 34)">
      <rect width="206" height="288" rx="22" fill="#403550"/>
      ${[i?12:79,166].map(y=>`<rect x="18" y="${y}" width="170" height="36" rx="14" fill="${color}" stroke="#211e2c" stroke-width="5"/>`).join("")}
      <path d="M0 184H206" stroke="white" stroke-width="6"/>
      <rect x="10" y="211" width="186" height="68" fill="${color}" rx="15"/>
      <text x="103" y="263" font-size="50" text-anchor="middle" fill="#211e2c">${i?"L":"A"}</text></g>`).join("")}</svg>`;
    const memoryOnly = process.argv.includes("--memory");
    const { boards, boardArt } = await import("./public/picture-rules.js");
    const choiceOnly = process.argv.includes("--choice");
    const choiceArt = `<svg viewBox="0 0 500 340" xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="14" width="474" height="306" rx="35" fill="#211e2c"/>
      <rect x="7" y="6" width="474" height="306" rx="35" fill="#e5defd" stroke="#211e2c" stroke-width="6"/>
      <text x="244" y="80" text-anchor="middle" font-size="40" fill="#211e2c">07 / 12</text>
      ${Array.from("DFJK", (key, i) => `<g transform="translate(${34 + i * 108} 108)"><rect width="96" height="152" rx="16" fill="${i === 2 ? "#ffda58" : "#fffaf1"}" stroke="#211e2c" stroke-width="5"/><text x="48" y="90" font-size="58" text-anchor="middle" fill="#211e2c">${key}</text>${i === 2 ? '<text x="48" y="131" font-size="28" text-anchor="middle" fill="#211e2c">GO</text>' : ""}</g>`).join("")}
    </svg>`;
    const pickerOnly = process.argv.includes("--picker");
    const { wheelSVG, selection } = await import("./public/wheel.js");
    for (const size of pickerOnly || choiceOnly || memoryOnly || duetOnly || rolloverOnly || touchOnly || mouseOnly || leagueOnly
      ? []
      : [192, 512]) {
      const icon = fs.readFileSync("public/arena.svg", "utf8");
      await page.setContent(
        `<style>body{margin:0}svg{width:${size}px;display:block}</style>${icon}`,
      );
      await page.locator("svg").screenshot({ path: `public/app-${size}.png` });
    }
    const urls = Array.from(
      fs
        .readFileSync("dist/sitemap.xml", "utf8")
        .matchAll(/<loc>([^<]+)<\/loc>/g),
      (m) => new URL(m[1]).pathname,
    );
    let rendered = 0;
    for (const u of urls) {
      const league=u.endsWith("/team-building-games/");
      if(leagueOnly&&!league)continue;
      const mouse=u.endsWith("/mouse-double-click-test/");
      if(mouseOnly&&!mouse)continue;
      const touch = u.endsWith("/multi-touch-test/");
      if (touchOnly && !touch) continue;
      const rollover = u.endsWith("/keyboard-ghosting-test/");
      if (rolloverOnly && !rollover) continue;
      const duet = u.endsWith("/2-player-rhythm-game/");
      if (duetOnly && !duet) continue;
      const memory = u.endsWith("/visual-memory-test/");
      if (memoryOnly && !memory) continue;
      const picker = u.endsWith("/random-game-picker/");
      const choice = u.endsWith("/choice-reaction-time-test/");
      if (choiceOnly && !choice) continue;
      if (pickerOnly && !picker) continue;
      rendered++;
      const html = fs.readFileSync("dist" + u + "index.html", "utf8");
      const pick = (re) => html.match(re)[1];
      const file = path.basename(pick(/property="og:image" content="([^"]+)"/));
      const title = pick(/<h1>(.*?)<\/h1>/),
        zh = u.startsWith("/zh/");
      const caption =
        pick(/<title>(.*?) \| Hugh Games/).split(/ – | · /)[1] ||
        pick(/<div class="tag">(.*?)<\/div>/);
      await page.setContent(
        `<!doctype html><html lang="${zh ? "zh" : "en"}"><style>body{color:#211e2c;margin:0;padding:56px;box-sizing:border-box;background:${html.includes('data-deck=""') ? "#ffda58" : "#a1e0c3"};border:14px solid;height:630px;font:800 36px system-ui}svg{position:absolute;right:22px;top:${picker || memory ? 50 : 140}px;width:535px;transform:rotate(-5deg)}h1{font-size:${title.length > 23 ? 57 : 74}px;line-height:1.02;letter-spacing:-.045em;margin:0;width:590px;text-wrap:balance}main{height:355px;display:flex;flex-direction:column;justify-content:center;gap:26px}small{font-size:29px;max-width:550px}b{display:inline-block;background:#211e2c;color:white;border-radius:18px;padding:14px 28px;font-size:26px}</style>⚡ Hugh Games<main><h1>${title}</h1><small>${caption}</small></main>${league ? leagueArt(zh) : mouse ? mouseArt : touch ? touchArt : rollover ? rolloverArt : duet ? duetArt : picker ? wheelSVG(selection(4095), zh) : choice ? choiceArt : memory ? boardArt(boards(17)[0].cells) : art}<b>${zh ? "即点即玩" : "Play free"} ↗ game.chcbz.net</b></html>`,
      );
      await page.evaluate(() => document.fonts.ready);
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector("h1").getBoundingClientRect().top > 105 &&
            document.querySelector("small").getBoundingClientRect().bottom <
              480,
        ),
        file,
      );
      await page.screenshot({ path: "public/covers/" + file });
    }
    console.log("Rendered", rendered, "cards");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
