import { dailyStreak, readDailyTarget, round } from "./engine.js";

import { games } from "./catalog.js";

export function preview(day, zh) {
  const picks = day.opening.map((id) => {
    const game = games.find((g) => g[0] === id);
    return {
      title: game[zh ? 3 : 2],
      tip: game[zh ? 5 : 4],
      path: (zh ? "/zh/" : "/") + "play/" + id + "/",
    };
  });
  return {
    ...day,
    picks,
    label: day.iso + " UTC · " + picks.map((g) => g.title).join(" → "),
  };
}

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

export function mountWeek({ $, data, L, day, title, start, share, dailyPage }) {
  let timer;
  const host = $("#week");
  const copy = $("#copy-rss");
  if (copy && navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.onclick = async () => {
      const url = $("#feed").href;
      try {
        await navigator.clipboard.writeText(url);
        $("#rss-status").textContent = L(
          "Feed address copied",
          "已复制订阅地址",
        );
      } catch {
        $("#rss-status").textContent = url;
      }
    };
  }
  const kit = $("#daily-card");
  for (const button of kit?.querySelectorAll("[data-card-copy]") ?? []) {
    button.onclick = async () => {
      const code = button.previousElementSibling.querySelector("textarea");
      const status = button.nextElementSibling;
      try {
        await navigator.clipboard.writeText(code.value);
        status.textContent = L("Copied", "已复制");
      } catch {
        code.focus();
        code.select();
        status.textContent = L(
          "Selected · copy manually",
          "已选中，请手动复制",
        );
      }
    };
  }
  function openCard() {
    if (kit && location.hash === "#daily-card") kit.open = true;
    if (location.hash !== "#today" || $("#panel").open) return;
    // Resolve the viewer's UTC date, never a cached image date.
    history.replaceState(null, "", location.pathname + location.search);
    start("daily", 2, week(day())[0].seed);
  }
  window.addEventListener("hashchange", openCard);
  openCard();
  function render() {
    clearTimeout(timer);
    const today = day();
    const dates = week(today);
    const { label, picks } = preview(
      dates[0],
      document.documentElement.lang === "zh-CN",
    );
    $("#today-lineup").textContent = label;
    $("#warmup")?.replaceChildren(
      ...picks.map(({ path, title, tip }) => {
        const item = document.createElement("li");
        const a = document.createElement("a");
        a.href = path;
        a.textContent = title;
        item.append(a, " · " + tip);
        return item;
      }),
    );
    $("#daily-progress").textContent =
      L("Streak: ", "连续挑战：") +
      dailyStreak(data.days, today) +
      L(
        " days · Best score by date (you : CPU)",
        " 天 · 单日最佳比分（你 : 电脑）",
      );
    const best = data.dailyScores?.[today];
    const send = $("#send-best");
    const hash =
      "#v1/daily/2/" +
      dates[0].seed +
      "/" +
      (Array.isArray(best) ? best.join("-") : "");
    const result = readDailyTarget(hash);
    if (send.dataset.hash !== hash) $("#best-link").textContent = "";
    send.dataset.hash = hash;
    send.hidden = !result;
    if (result) {
      const score = result.target.join(":");
      send.textContent =
        L("Challenge a friend · Today’s best ", "用今日最佳比分挑战好友 · ") +
        score;
      send.onclick = () => {
        if (today !== day()) return render();
        share(
          dailyPage + hash,
          L("My best vs CPU ", "我对电脑的最佳比分 ") +
            score +
            " · Hugh Games · " +
            today,
          $("#best-link"),
          true,
        );
      };
    }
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
