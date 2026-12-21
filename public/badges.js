import { durations } from "./widget-code.js";
// The badge is the same for everyone. Values live in the Markdown text
// and challenge fragment, never in a per-player image request.
export const badges = {
  duet: ["Rhythm duet", "双人合拍", "2-player-rhythm-game", "duet", "#b9a6ff"],
  memory: [
    "Picture recall",
    "看图记忆",
    "visual-memory-test",
    "pic",
    "#bc9aff",
  ],
  choice: [
    "Choice reflex",
    "选择反应",
    "choice-reaction-time-test",
    "choice",
    "#a1e0c3",
  ],
  ten: ["10s timer", "10 秒挑战", "10-second-challenge", "ten", "#ffda58"],
  blind3: [
    "Blind timer ×3",
    "盲计时三连",
    "10-second-challenge",
    "blind3",
    "#ffda58",
  ],
  reaction: [
    "Reaction time",
    "视觉反应",
    "reaction-time-test",
    "rt5",
    "#a1e0c3",
  ],
  sound: [
    "Sound reaction",
    "听觉反应",
    "reaction-time-test",
    "sound",
    "#a1e0c3",
  ],
  cps: ["Click speed", "手速测试", "cps-test", "cps", "#c3adff"],
  hundred: ["100 clicks", "百次挑战", "cps-test", "hundred", "#c3adff"],
};
export function badge(kind, lang, hash, label) {
  if (!Object.hasOwn(badges, kind) || !["en", "zh"].includes(lang))
    throw new RangeError("Unknown badge");
  const [en, cn, slug, prefix] = badges[kind];
  if (
    !hash.startsWith("#" + prefix + "/") ||
    !/^#[a-z0-9]+(?:\/[a-z0-9]+)+$/.test(hash) ||
    /[\r\n\[\]<>\\]/.test(label)
  )
    throw new RangeError("Invalid badge target");
  const title = lang === "zh" ? cn : en;
  const src = "/badges/" + lang + "-" + kind + ".svg";
  const origin = "https://game.chcbz.net";
  const href = (lang === "zh" ? "/zh/" : "/") + slug + "/" + hash;
  return {
    src,
    title,
    href,
    label,
    markdown: `[![${title}](${origin + src}) ${label}](${origin + href})`,
  };
}
export function presetBadge(kind, lang, seconds = 5, level = 1) {
  if (![0, 1, 2].includes(level)) throw new RangeError("Invalid level");
  const zh = lang === "zh";
  if (kind === "ten") {
    const ms = [9500, 9900, 9990][level];
    return badge(
      kind,
      lang,
      "#ten/visible/" + ms,
      (ms / 1000).toFixed(3) + " s · " + (zh ? "看表" : "Visible"),
    );
  }
  if (kind === "reaction") {
    const ms = [400, 300, 220][level];
    return badge(
      kind,
      lang,
      "#rt5/" + ms,
      ms + " ms · " + (zh ? "5 次中位数" : "Median of 5"),
    );
  }
  if (kind !== "cps" || !durations.includes(seconds))
    throw new RangeError("Invalid game");
  const taps = seconds * [4, 6, 8][level];
  return badge(
    kind,
    lang,
    "#cps/" + seconds + "/space/" + taps,
    (zh ? "空格键 " + taps + " 次 / " : "Space × " + taps + " / ") +
      seconds +
      " s",
  );
}
export async function copyCode(field, status, L) {
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = L("Copied", "已复制");
  } catch {
    field.focus();
    field.select();
    status.textContent = L(
      "Selected. Copy the code manually.",
      "已选中，请手动复制。",
    );
  }
}
