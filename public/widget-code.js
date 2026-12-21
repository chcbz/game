export const widgets = {
  ten: ["10 second challenge", "10 秒挑战", "10-second-challenge"],
  reaction: ["Reaction time test", "反应速度测试", "reaction-time-test"],
  cps: ["Click speed test", "手速测试", "cps-test"],
};
export const durations = [1, 5, 10, 30, 60];
export function widgetConfig(hash) {
  const match =
    /^#(ten|reaction|cps)\/(en|zh)(?:\/(1|5|10|30|60))?\/(320|520)(?:\/badge\/(0|2))?$/.exec(
      hash,
    );
  if (!match || (match[1] === "cps") !== Boolean(match[3])) return null;
  return {
    kind: match[1],
    lang: match[2],
    seconds: Number(match[3] || 5),
    width: +match[4],
    ...(match[5] !== undefined ? { level: +match[5] } : {}),
  };
}
export function frameCode(kind, lang, seconds = 5, width = 520) {
  if (
    !Object.hasOwn(widgets, kind) ||
    !["en", "zh"].includes(lang) ||
    ![320, 520].includes(width) ||
    !durations.includes(seconds) ||
    (kind !== "cps" && seconds !== 5)
  )
    throw new RangeError("Invalid widget");
  const path =
    "/" + kind + "-widget.html#" + lang + (seconds === 5 ? "" : "/" + seconds);
  const title = widgets[kind][lang === "zh" ? 1 : 0] + " · Hugh Games";
  const sandbox = "allow-scripts allow-popups allow-popups-to-escape-sandbox";
  const html = `<iframe src="https://game.chcbz.net${path}" title="${title}" width="100%" height="300" loading="lazy" referrerpolicy="no-referrer" sandbox="${sandbox}" style="border:0;max-width:${width}px"></iframe>`;
  return { path, title, sandbox, html };
}

export function shortcode(kind, lang, seconds, width) {
  frameCode(kind, lang, seconds, width);
  return `[hugh_game game="${kind}" lang="${lang}" width="${width}"${kind === "cps" ? ` seconds="${seconds}"` : ""}]`;
}
