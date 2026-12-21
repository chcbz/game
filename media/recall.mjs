// Own game illustrations. Five one-second countdown frames, then a six-second question.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { boards, boardArt, iconArt } from "../public/picture-rules.js";
import { cards, challenge } from "../public/recall.js";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const b = await chromium.launch();
const dir = mkdtempSync(tmpdir() + "/hugh-recall-");
try {
  const p = await b.newPage({ viewport: { width: 720, height: 300 } });
  for (const card of cards) {
    const { seed, slots } = card;
    const { cells, asks } = boards(seed)[0];
    const numbers = cells
      .map(
        (_, i) =>
          `<div class="tile" style="background:${slots.includes(i + 1) ? "#ffda58" : "#fffaf1"}">${i + 1}</div>`,
      )
      .join("");
    for (let i = 0; i < 6; i++) {
      await p.setContent(`<!doctype html><style>
 body{margin:0;color:#211e2c;background:#b299ff;font:900 29px system-ui;display:flex;align-items:center;gap:36px;height:300px}
 section{margin-left:16px;width:272px;height:272px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}
 section svg{width:100%;grid-area:1/1/4/4}
 .tile{margin:4px;display:grid;place-items:center;border:4px solid;border-radius:16px;box-shadow:0 3px;font-size:39px}
 main{width:354px}
 header{display:flex;justify-content:space-between}
 strong{display:flex;align-items:center;justify-content:center;font:900 110px/1 system-ui;letter-spacing:-5px;background:#211e2c;color:#ffda58;border-radius:26px;margin-top:16px;height:175px;gap:15px}
 strong svg{width:118px;background:#fffaf1;border-radius:22px}
 footer{display:flex;gap:8px;margin-top:16px}
 i{flex:1;height:14px;border-radius:9px;background:#211e2c}
 </style><section>${i < 5 ? boardArt(cells) : numbers}</section>
 <main><header>Hugh Games <span>#${seed}</span></header><strong>${i < 5 ? 5 - i + "s" : `<svg viewBox="0 0 80 80">${iconArt(asks[0])}</svg>?`}</strong>
 <footer>${Array.from({ length: 5 }, (_, n) => `<i style="background:${n < 5 - i ? "#ffda58" : "#211e2c"}"></i>`).join("")}</footer></main>`);
      await p.screenshot({ path: dir + "/" + i + ".png" });
    }
    execFileSync(process.env.FFMPEG || "ffmpeg", [
      "-v",
      "error",
      "-y",
      "-framerate",
      "1",
      "-i",
      dir + "/%d.png",
      "-filter_complex",
      "[0:v]split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none",
      "-loop",
      "0",
      "-final_delay",
      "600",
      "public" + challenge(card, false).src,
    ]);
  }
} finally {
  await b.close();
  rmSync(dir, { recursive: true, force: true });
}
