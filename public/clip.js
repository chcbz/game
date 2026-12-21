// Only the generated canvas is captured, never the display, microphone or camera.
const ink = "#211e2c",
  paper = "#fff9ef",
  gold = "#ffda58";
function draw(c, elapsed, { L, code, scores, cue, name, gap }) {
  const rect = (x, y, w, h, r, color) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.stroke();
  };
  const text = (s, y, size, color = ink, x = 360, max = 600) => {
    c.textAlign = "center";
    c.fillStyle = color;
    c.font = "900 " + size + "px system-ui,sans-serif";
    c.fillText(s, x, y, max);
  };
  c.fillStyle = paper;
  c.fillRect(0, 0, 720, 1280);
  const fastest = Math.min(...scores),
    slowest = Math.max(...scores);
  const clock = Math.floor((Math.max(0, elapsed - 1200) * slowest) / 1600);
  const done = elapsed >= 2800;
  const reveal = elapsed >= 1200;
  text("Hugh Games   /   " + name, 118, 36);
  rect(46, 168, 628, 230, 42, done ? gold : reveal ? "#80e6b8" : ink);
  text(
    done ? L("LAST ROUND", "最后一局") : L("TAP ON ", "看到再按 · ") + cue,
    229,
    32,
    reveal ? ink : paper,
  );
  text(
    done ? gap : reveal ? cue : cue === "GO" ? "···" : "GO",
    350,
    done ? 79 : 106,
    reveal ? ink : paper,
  );
  for (const [i, score] of scores.entries()) {
    const y = 438 + i * 161;
    const hit = reveal && (done || clock >= score);
    rect(46, y, 628, 134, 28, i ? "#b49cff" : "#ff855c");
    text(L("Player ", "玩家 ") + (i + 1), y + 83, 40, ink, 186, 225);
    text(
      reveal ? Math.min(score, done ? score : clock) + " ms" : "—",
      y + 86,
      56,
      ink,
      484,
      270,
    );
    if (reveal) {
      c.fillStyle = ink;
      c.fillRect(
        85,
        y + 107,
        (550 * Math.min(score, clock)) / Math.max(1, slowest),
        7,
      );
    }
    if (hit) text(score === fastest ? "★" : "✓", y + 81, 36, ink, 634);
  }
  if (!done) {
    text(L("Reaction replay", "反应回放"), 911, 56);
    text(L("Who taps first?", "谁先按下？"), 1000, 60);
  } else {
    c.drawImage(code, 220, 744, 280, 280);
    text(L("Scan to play this match", "扫码挑战同一场"), 1086, 42);
  }
  text("game.chcbz.net", 1154, 37);
}

export async function record(
  info,
  button,
  mimeType,
  paintFrame = draw,
  duration = 6000,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  const c = canvas.getContext("2d");
  const stream = canvas.captureStream(24);
  try {
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 3500000,
    });
    const parts = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data);
    };
    await new Promise((resolve, reject) => {
      let frame;
      const started = performance.now();
      const finish = (error) => {
        if (error) clearTimeout(limit);
        cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", hidden);
        if (recorder.state !== "inactive") recorder.stop();
        if (error) reject(error);
      };
      const hidden = () => {
        if (document.hidden) finish(new Error("Backgrounded"));
      };
      const limit = setTimeout(
        () => finish(new Error("Timeout")),
        duration + 6000,
      );
      const paint = () => {
        try {
          if (!button.isConnected) throw new Error("Closed");
          const t = performance.now() - started;
          paintFrame(c, t, info);
          if (t >= duration) finish();
          else frame = requestAnimationFrame(paint);
        } catch (e) {
          finish(e);
        }
      };
      recorder.onerror = (e) =>
        finish(e.error || new Error("Recording failed"));
      recorder.onstop = () => {
        clearTimeout(limit);
        parts.length ? resolve() : reject(new Error("Empty video"));
      };
      document.addEventListener("visibilitychange", hidden);
      try {
        recorder.start();
        paint();
      } catch (e) {
        finish(e);
      }
    });
    return new Blob(parts, { type: mimeType.split(";")[0] });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}

export function clipType() {
  if (
    !window.MediaRecorder?.isTypeSupported ||
    !HTMLCanvasElement.prototype.captureStream ||
    !CanvasRenderingContext2D.prototype.roundRect
  )
    return;
  return ["video/mp4;codecs=avc1.42001f", "video/webm;codecs=vp8"].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
}

export function offerClip(info, poster) {
  const { L } = info;
  const type = clipType();
  if (!type) return;
  const button = document.createElement("button");
  button.className = "btn";
  button.id = "clip";
  button.setAttribute("aria-live", "polite");
  button.textContent = L("Make 6s replay", "生成 6 秒竖屏回放");
  poster.after(button);
  button.onclick = async () => {
    button.disabled = true;
    button.textContent = L("Making replay… Stay here", "生成中…请留在本页");
    try {
      const blob = await record(info, button, type);
      const ext = blob.type === "video/mp4" ? "mp4" : "webm";
      button.textContent =
        L("Save replay", "下载回放") + " · " + ext.toUpperCase();
      button.onclick = () => {
        const link = document.createElement("a");
        link.download = "hugh-games-" + info.cue.toLowerCase() + "." + ext;
        link.href = URL.createObjectURL(blob);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      };
    } catch {
      button.textContent = L("Retry replay", "重试生成回放");
    } finally {
      button.disabled = false;
    }
  };
}
