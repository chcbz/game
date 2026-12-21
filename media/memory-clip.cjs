// Serve dist on loopback before running. Produce silent, captioned vertical MP4s.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const dir = process.env.CLIP_DIR;
const render = process.argv.includes("--render");
if (!dir) throw Error("Specify CLIP_DIR");
(async () => {
  const b = await chromium.launch();
  try {
    for (const lang of ["zh", "en"]) {
      const p = await b.newPage();
      await p.goto(
        "http://127.0.0.1:18817/" +
          (lang === "zh" ? "zh/" : "") +
          "visual-memory-test/",
      );
      const frames = await p.evaluate(async (zh) => {
        const { drawMemory, scene, lengthMs } = await import("/memory-clip.js");
        const card = scene(
          914,
          zh,
          "https://game.chcbz.net" + location.pathname,
        );
        const canvas = document.createElement("canvas");
        canvas.width = 720;
        canvas.height = 1280;
        const ctx = canvas.getContext("2d");
        window.frame = (n) => {
          drawMemory(ctx, (n * 1000) / 24, card);
          return canvas.toDataURL().split(",")[1];
        };
        return (lengthMs * 24) / 1000;
      }, lang === "zh");
      const frame = async (n) =>
        Buffer.from(await p.evaluate((n) => window.frame(n), n), "base64");
      for (const n of [-1, 0, 119, 120, 191, 192, 239, 240, 311])
        fs.writeFileSync(path.join(dir, lang + n + ".png"), await frame(n));
      if (render) {
        const enc = spawn(
          process.env.FFMPEG || "ffmpeg",
          [
            "-loglevel",
            "error",
            "-y",
            "-f",
            "image2pipe",
            "-framerate",
            "24",
            "-i",
            "pipe:0",
            "-an",
            "-c:v",
            "libx264",
            "-threads",
            "3",
            "-crf",
            "17",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path.join(dir, "memory-" + lang + "-914.mp4"),
          ],
          { stdio: ["pipe", "ignore", "inherit"] },
        );
        const done = once(enc, "close");
        try {
          for (let i = 0; i < frames; i++) {
            if (!enc.stdin.write(await frame(i)))
              await once(enc.stdin, "drain");
          }
        } finally {
          enc.stdin.end();
        }
        if ((await done)[0] !== 0) throw Error("Encoding failed");
      }
      console.log(lang, frames, render ? "encoded" : "previewed");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
