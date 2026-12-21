// A pace is five integer counts, never individual key or pointer events.
export function readPull(hash) {
  if (!/^#pull\/(?:0|[1-9]\d?)(?:-(?:0|[1-9]\d?)){4}$/.test(hash)) return null;
  const bins = hash.slice(6).split("-").map(Number);
  return bins.some(Boolean) ? bins : null;
}
export const total = (bins) => bins.reduce((sum, n) => sum + n, 0);
// Reproduce each second's total, without implying exact tap times.
export function schedule(bins) {
  return bins.flatMap((n, i) =>
    Array.from({ length: n }, (_, j) => i * 1000 + ((j + 0.5) * 1000) / n),
  );
}

export function showPull({ anchor, round, names, solo, L, share, zh }) {
  const block = document.createElement("section");
  block.className = "pull-report";
  block.innerHTML = `<table>
  <caption>${L("Taps per second · 5 s", "逐秒次数 · 5 秒")}</caption>
  <thead><tr><th scope="col">${L("Side", "对战")}</th>${[1, 2, 3, 4, 5].map((i) => `<th scope="col">${i}s</th>`).join("")}<th scope="col">CPS</th></tr></thead>
  <tbody>${round.p.map((p, i) => `<tr><th scope="row">${names[i]}</th>${p.bins.map((n, j) => `<td class="${n > round.p[1 - i].bins[j] ? "ahead" : ""}">${n}</td>`).join("")}<td>${(p.points / 5).toFixed(1)}</td></tr>`).join("")}</tbody></table>
  <details><summary>${L("Challenge a friend with your pace", "用本局节奏挑战好友")}</summary>
  <small>${L("Share just your five counts. Your friend races a replay, not a live player.", "只分享所选一方的五个逐秒次数。好友挑战节奏回放，不是实时联机。")}</small>
  <div></div><output></output></details>`;
  anchor.after(block);
  const actions = block.querySelector("div");
  round.p.forEach((p, i) => {
    if (i && solo) return;
    const hash = "#pull/" + p.bins.join("-");
    if (!readPull(hash)) return;
    const url =
      "https://game.chcbz.net/" + (zh ? "zh/" : "") + "play/tug/" + hash;
    const button = document.createElement("button");
    button.className = "btn";
    button.textContent = names[i] + " · " + p.points + L(" taps ↗", " 次 ↗");
    button.onclick = () =>
      share(
        url,
        L("Beat my five-second pace: ", "挑战我的五秒节奏：") +
          p.points +
          L(" taps", " 次") +
          " · Hugh Games",
        block.querySelector("output"),
        true,
      );
    actions.append(button);
  });
  if (!actions.childElementCount) block.querySelector("details").remove();
}
