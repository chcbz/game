// Offline production tool. Not run by the site or its daily timer.
// PROJECT is an external work directory. Preview first; pass --render for MP4.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const root = process.env.PROJECT;
if (!root) throw Error("Specify PROJECT");
for (const d of ["frames", "out", "audio"])
  fs.mkdirSync(path.join(root, d), { recursive: true });
const fps = 30,
  length = 15;
const ffmpeg = process.env.FFMPEG || "ffmpeg";

function sound() {
  // An original, quiet click track and a four-note outro; no speech or samples.
  const hz = 48000;
  const samples = new Float32Array(hz * length);
  function note(time, pitch, volume, duration) {
    for (let i = 0; i < duration * hz; i++) {
      const t = i / hz;
      const envelope =
        Math.min(1, t * 200) *
        Math.exp((-5 * t) / duration) *
        Math.min(1, (duration - t) * 100);
      samples[Math.round(hz * time) + i] +=
        volume *
        envelope *
        (Math.sin(2 * Math.PI * pitch * t) +
          0.16 * Math.sin(4 * Math.PI * pitch * t));
    }
  }
  for (let i = 0; i < 20; i++) {
    note(i / 2, i % 2 ? 880 : 660, i % 2 ? 0.085 : 0.16, 0.14);
    if (i % 2 === 0)
      note(i / 2, [220, 247, 294, 330, 294][(i / 2) % 5], 0.2, 0.55);
  }
  [523.25, 659.25, 784, 1046.5].forEach((f, i) =>
    note(10 + i * 0.09, f, 0.21, 0.75),
  );
  [330, 440, 494, 660].forEach((f, i) => note(12 + i * 0.42, f, 0.2, 1));
  const out = path.join(root, "audio/ticks.f32le");
  fs.writeFileSync(out, Buffer.from(samples.buffer));
  return out;
}

// Draw frame n from its presentation time; no timer, random score or recording.
function scene({ zh, n, poster }) {
  const canvas = document.querySelector("canvas"),
    c = canvas.getContext("2d");
  const L = (a, b) => (zh ? b : a);
  const ink = "#211e2c",
    sun = "#ffda58",
    paper = "#fffaf1",
    mint = "#9fe1c5",
    coral = "#ff835c",
    violet = "#b299ff";
  const t = n / 30,
    end = t >= 12;
  const rect = (x, y, w, h, r, color, b = 0) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    if (b) {
      c.strokeStyle = ink;
      c.lineWidth = b;
      c.stroke();
    }
  };
  const card = (x, y, w, h, r, color) => {
    rect(x + 12, y + 16, w, h, r, ink);
    rect(x, y, w, h, r, color, 8);
  };
  const text = (
    value,
    y,
    size,
    color = ink,
    max = 860,
    face = "DejaVu Sans",
    x = 540,
  ) => {
    c.font = "900 " + size + 'px "' + face + '","Noto Sans SC",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(value, x, y, max);
  };
  c.fillStyle = paper;
  c.fillRect(0, 0, 1080, 1920);
  for (let i = 0; i < 1080; i += 48)
    for (let j = 0; j < 1920; j += 48) rect(i, j, 5, 5, 2, "#e2dacc");
  // Two corner game pieces
  for (const [x, y, a, col] of [
    [-30, 182, -0.22, mint],
    [1065, 1702, 0.25, violet],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    card(-210, -180, 420, 360, 72, col);
    rect(-104, -65, 208, 56, 28, ink);
    rect(-28, -141, 56, 208, 28, ink);
    c.restore();
  }
  c.drawImage(document.querySelector("img"), 306, 196, 84, 84);
  text("Hugh Games", 242, 52, ink, 376, "DejaVu Sans", 594);
  const top = end
    ? L("HOW CLOSE?", "你停在几秒？")
    : L("PAUSE AT", "你能刚好停在");
  text(top, 398, 85);
  text(
    end ? L("Try it blind", "再试盲计时") : L("10 SECONDS", "10 秒吗？"),
    542,
    146,
  );
  card(80, 705, 920, 508, 70, sun);
  rect(133, 767, 814, 289, 42, ink);
  const shown = poster ? "09.967" : (n / 30).toFixed(3).padStart(6, "0");
  if (end) {
    text("??.???", 919, 200, mint, 740, "DejaVu Sans Mono");
  } else {
    text(shown, 919, 200, n === 300 ? mint : paper, 746, "DejaVu Sans Mono");
  }
  for (let j = 0; j < 10; j++) {
    const lit = end || j < Math.floor(t);
    rect(139 + j * 81, 1106, 67, 52, 14, lit ? ink : paper, 5);
  }
  if (!end) {
    const offset = Math.min(1, Math.max(0, t / 10));
    rect(137, 1083, 10 + 800 * offset, 10, 5, ink);
  }
  const hint = poster
    ? L("ONE FRAME AWAY", "只差一帧")
    : end
      ? L("Play the stopwatch", "打开网页秒表")
      : L("Pause the video", "按暂停键挑战");
  card(200, 1312, 680, 129, 63, end ? mint : coral);
  if (!end) {
    for (const x of [267, 302]) rect(x, 1349, 22, 56, 8, ink);
  }
  text(hint, 1379, 60, ink, end ? 606 : 464, "DejaVu Sans", end ? 540 : 586);
  text("game.chcbz.net", 1554, 54, ink, 680);
  return canvas
    .toDataURL(poster ? "image/jpeg" : "image/png", 0.94)
    .split(",")[1];
}
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<canvas width="1080" height="1920"></canvas><img src="data:image/svg+xml;base64,' +
        fs.readFileSync("public/arena.svg").toString("base64") +
        '">',
    );
    await page.evaluate(() => document.images[0].decode());
    const audio = sound();
    for (const lang of ["zh", "en"]) {
      const zh = lang === "zh";
      const frame = async (n, poster = false) =>
        Buffer.from(await page.evaluate(scene, { n, poster, zh }), "base64");
      const basename = path.join(root, "out/pause-" + lang);
      fs.writeFileSync(basename + ".jpg", await frame(299, true));
      for (const n of [0, 299, 300, 301, 449])
        fs.writeFileSync(
          path.join(root, "frames/" + lang + n + ".png"),
          await frame(n),
        );
      const script = zh
        ? [
            "把视频暂停在 10 秒。",
            "你停在几秒？",
            "再试试盲计时：game.chcbz.net",
          ]
        : [
            "Pause the video at 10 seconds.",
            "How close were you?",
            "Try the blind stopwatch at game.chcbz.net",
          ];
      fs.writeFileSync(
        basename + ".srt",
        [
          "00:00:00,000 --> 00:00:11,966",
          "00:00:12,000 --> 00:00:13,166",
          "00:00:13,200 --> 00:00:14,966",
        ]
          .map((range, i) => [i + 1, range, script[i]].join("\n"))
          .join("\n\n") + "\n",
      );
      if (!process.argv.includes("--render")) continue;
      const cmd = spawn(
        ffmpeg,
        [
          "-loglevel",
          "error",
          "-y",
          "-framerate",
          "30",
          "-f",
          "image2pipe",
          "-vcodec",
          "png",
          "-i",
          "pipe:0",
          "-f",
          "f32le",
          "-ar",
          "48000",
          "-ac",
          "1",
          "-i",
          audio,
          "-c:v",
          "libx264",
          "-threads",
          "3",
          "-pix_fmt",
          "yuv420p",
          "-preset",
          "fast",
          "-crf",
          "18",
          "-g",
          "30",
          "-c:a",
          "aac",
          "-b:a",
          "128k",
          "-af",
          "volume=2.6,alimiter=limit=0.49:level=0:latency=1",
          "-ar",
          "48000",
          "-movflags",
          "+faststart",
          basename + ".mp4",
        ],
        { stdio: ["pipe", "inherit", "inherit"] },
      );
      const closed = once(cmd, "close");
      for (let n = 0; n < fps * length; n++) {
        if (!cmd.stdin.write(await frame(n))) await once(cmd.stdin, "drain");
      }
      cmd.stdin.end();
      if ((await closed)[0] !== 0) throw Error("ffmpeg failed");
      console.log("Rendered", basename);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
