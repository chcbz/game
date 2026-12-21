import { boards, pictures } from "./picture-rules.js";
import { paintPicture } from "./picture-card.js";
import { drawCode } from "./qr-code.js";
import { clipType, record } from "./clip.js";

export const lengthMs = 13000;
export function scene(seed, zh, path) {
  const [{ cells, asks }] = boards(seed);
  // Never reveal a square that the player will be asked to find on scan.
  const other = pictures.map((_, id) => id).filter((id) => !asks.includes(id));
  const icon = other[seed % other.length];
  const code = document.createElement("canvas");
  code.width = code.height = 460;
  drawCode(code, path + "#card/" + seed);
  return { cells, icon, seed, zh, code };
}
export function drawMemory(c, ms, { cells, icon, seed, zh, code }) {
  const L = (en, cn) => (zh ? cn : en);
  const ink = "#211e2c",
    paper = "#fffaf1",
    gold = "#ffda58",
    mint = "#98ecc2";
  const rect = (x, y, w, h, r, color) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  };
  const text = (s, y, size, color = ink, x = 350, max = 580) => {
    c.textAlign = "center";
    c.font = "900 " + size + "px system-ui,sans-serif";
    c.fillStyle = color;
    c.fillText(s, x, y, max);
  };
  const poster = ms < 0,
    study = ms < 5000,
    reveal = ms >= 8000;
  const pos = cells.indexOf(icon) + 1;
  const name = pictures[icon][zh ? 1 : 0];
  rect(0, 0, 720, 1280, 0, "#b9a6ff");
  rect(30, 54, 640, 1100, 42, ink);
  rect(30, 46, 640, 1098, 42, paper);
  text("Hugh Games    /    #" + seed, 120, 35);
  if (ms >= 10000) {
    text(L("Two more!", "还能找到两个吗？"), 237, 58);
    c.drawImage(code, 120, 300);
    text(L("Scan to answer", "扫码继续答题"), 850, 51);
    text("game.chcbz.net", 949, 42);
    text(L("Search #", "站内搜 #") + seed, 1044, 36);
    return;
  }
  if (study) {
    text(L("Remember all nine!", "记住九个位置！"), 217, 59);
  } else {
    paintPicture(c, icon, 75, 151, 1.1);
    text(
      reveal ? name + " → " + pos : L("Where was it?", "它在哪一格？"),
      220,
      54,
      ink,
      399,
      440,
    );
  }
  rect(78, 258, 544, 16, 8, ink);
  const fraction = study ? 1 - ms / 5000 : reveal ? 1 : 1 - (ms - 5000) / 3000;
  rect(78, 258, 544 * fraction, 16, 8, reveal ? mint : "#ff835c");
  cells.forEach((id, i) => {
    const x = 78 + 184 * (i % 3),
      y = 299 + 184 * Math.floor(i / 3);
    const hit = reveal && id === icon;
    rect(x, y, 176, 178, 28, ink);
    rect(x + 5, y + 5, 166, 164, 23, hit ? mint : study ? "white" : "#e6dfff");
    if ((study && !poster) || hit) paintPicture(c, id, x + 22, y + 22, 1.65);
    else text(String(i + 1), y + 116, 82, ink, x + 88);
  });
  if (!reveal) {
    rect(78, 886, 544, 122, 28, gold);
    const left = poster ? 5 : Math.ceil(((study ? 5000 : 8000) - ms) / 1000);
    text(
      (study ? L("Study", "看图") : L("Pick 1–9", "选 1–9")) +
        "   ·   " +
        left +
        "s",
      968,
      55,
    );
    text(L("One bonus question", "马上揭晓一道加分题"), 1082, 32);
  } else {
    rect(78, 886, 544, 122, 28, mint);
    text(L("Did you get it?", "你猜对了吗？"), 965, 52);
    text(L("Next: two more", "接下来再找两个"), 1082, 32);
  }
}

export function offerMemoryClip({ seed, zh, path, L, host }) {
  const type = clipType();
  if (!type || !host.isConnected) return;
  const b = document.createElement("button");
  b.id = "make-memory-clip";
  b.textContent = L("Make 13s video", "生成 13 秒竖屏视频");
  host.append(b);
  b.onclick = async () => {
    b.disabled = true;
    b.textContent = L("Making video… Keep this tab open", "生成中…请留在本页");
    try {
      const blob = await record(
        scene(seed, zh, path),
        b,
        type,
        drawMemory,
        lengthMs,
      );
      if (!b.isConnected) return;
      const ext = blob.type === "video/mp4" ? "mp4" : "webm";
      b.textContent = L("Save video", "保存视频") + " · " + ext.toUpperCase();
      const caption = document.createElement("button");
      caption.id = "clip-caption";
      caption.textContent = L("Copy video caption", "复制视频配文");
      const status = document.createElement("output");
      caption.onclick = async () => {
        const text =
          L(
            "Nine pictures, five seconds. Without rewinding, find two more after the video. Search Hugh Games for #",
            "九张图只看五秒，不回放还能找到另外两个吗？看完视频后在 Hugh Games 搜 #",
          ) +
          seed +
          "\n" +
          path +
          "#card/" +
          seed;
        try {
          await navigator.clipboard.writeText(text);
          status.textContent = L("Copied", "已复制");
        } catch {
          status.textContent = text;
        }
      };
      host.append(caption, status);
      b.onclick = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download =
          "hugh-memory-" + (zh ? "zh" : "en") + "-" + seed + "." + ext;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      };
    } catch {
      b.textContent = L("Retry video", "重试生成视频");
    } finally {
      b.disabled = false;
    }
  };
}
