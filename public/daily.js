import { dailyStreak, round } from "./engine.js";

export function week(today) {
  const date = new Date(today);
  return Array.from({ length: 7 }, () => {
    const iso = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() - 1);
    const seed = Number(iso.replaceAll("-", ""));
    return {
      iso,
      seed,
      opening: [0, 1, 2].map((turn) => round({ seed, turn }).id),
    };
  });
}

export function mountWeek({ $, data, L, day, title, start }) {
  let timer;
  const host = $("#week");
  function render() {
    clearTimeout(timer);
    const today = day();
    const dates = week(today);
    $("#today-lineup").textContent =
      today + " UTC · " + dates[0].opening.map(title).join(" → ");
    $("#daily-progress").textContent =
      L("Streak: ", "连续挑战：") +
      dailyStreak(data.days, today) +
      L(
        " days · Best score by date (you : CPU)",
        " 天 · 单日最佳比分（你 : 电脑）",
      );
    host.replaceChildren(
      ...dates.map(({ iso, seed, opening }, index) => {
        const button = document.createElement("button");
        button.dataset.date = iso;
        const stamp = document.createElement("time"),
          game = document.createElement("span"),
          status = document.createElement("b");
        stamp.dateTime = iso;
        stamp.textContent = index === 0 ? L("Today", "今天") : iso.slice(5);
        game.textContent = title(opening[0]);
        const best = data.dailyScores?.[iso];
        status.textContent = best
          ? best.join(" : ")
          : data.days.includes(iso)
            ? L("Played", "已完成")
            : index === 0
              ? L("Play", "开始")
              : L("Replay", "回放");
        button.append(stamp, game, status);
        button.onclick = () => {
          if (today !== day()) return render();
          start("daily", 2, seed);
        };
        return button;
      }),
    );
    timer = setTimeout(
      render,
      Math.max(100, Date.parse(today) + 86400000 - Date.now() + 100),
    );
  }
  window.addEventListener("pageshow", render);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) render();
  });
  render();
  return render;
}
