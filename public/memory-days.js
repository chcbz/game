import { dailyStreak } from "./engine.js";

export const today = () => new Date().toISOString().slice(0, 10);
export const daySeed = (iso) => Number(iso.replaceAll("-", ""));
const key = "hugh-memory-days-v1";
function valid(row) {
  return typeof row === "string" && /^[01]{9}$/.test(row);
}
function score(row) {
  return row.split("1").length - 1;
}

export function report(iso, row, path, L) {
  const points = score(row);
  const tiles = row.replaceAll("1", "🟩").replaceAll("0", "⬜").match(/./gu);
  return [
    L("Hugh Games · Picture Memory", "Hugh Games · 看图记忆") +
      " " +
      iso +
      " · " +
      points +
      "/9",
    ...[tiles.slice(0, 2), tiles.slice(2, 5), tiles.slice(5)].map((r) =>
      r.join(""),
    ),
    L("Try the same puzzle", "挑战同一组题") +
      " → " +
      path +
      "#pic/" +
      daySeed(iso) +
      "/" +
      points,
  ].join("\n");
}

export function showDays({ $, L, path, entry, shared }) {
  const iso = today();
  let days = {},
    stored = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    days = Object.fromEntries(
      Object.entries(saved).filter(
        ([date, row]) => /^\d{4}-\d\d-\d\d$/.test(date) && valid(row),
      ),
    );
    if (valid(entry) && !days[iso]) {
      days[iso] = entry;
      localStorage.setItem(key, JSON.stringify(days));
    }
  } catch {
    stored = false;
  }
  if (!stored && valid(entry)) days[iso] ??= entry;
  const streak = dailyStreak(Object.keys(days), iso);
  $("memory-streak").textContent = stored
    ? L(
        "Streak: " + streak + (streak === 1 ? " day" : " days"),
        "连续完成 " + streak + " 天",
      )
    : L(
        "Storage unavailable · Scores may not persist",
        "本机存储不可用，成绩可能无法保留",
      );
  const cursor = new Date(iso);
  const week = $("memory-week");
  week.replaceChildren();
  for (let i = 0; i < 7; i++) {
    const date = cursor.toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = i ? "#pic/" + daySeed(date) : path;
    link.textContent = i ? date.slice(5) : L("Today", "今天");
    const value = document.createElement("strong");
    value.textContent = days[date] ? score(days[date]) + "/9" : "—";
    link.append(value);
    week.append(link);
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  const copy = $("memory-copy");
  const output = $("memory-result");
  output.textContent = "";
  copy.hidden = !days[iso];
  copy.onclick = async () => {
    const text = report(iso, days[iso], path, L);
    try {
      await navigator.clipboard.writeText(text);
      output.textContent = L(
        "Copied with challenge link",
        "战报和挑战链接已复制",
      );
      shared();
    } catch {
      output.textContent = text;
    }
  };
}
