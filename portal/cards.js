// Loaded only by the classroom build. A card is drawn when selected, not
// when the game finishes: pairs can trade places even if they exit early.
import { games } from "../portal-out/catalog.js";
import { start } from "../portal-out/arena.js";

const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang.startsWith("zh");
const L = (en, cn) => (zh ? cn : en);
const number = (i) => String(i + 1).padStart(2, "0");
const name = (i) => games[i][zh ? 3 : 2];
const used = [];
const host = document.createElement("section");
host.id = "card-host";
host.innerHTML = `
<div class="host-top"><h1>${L("Game cards", "游戏抽签卡")}</h1>
<select id="host-mode" aria-label="${L("Players", "对战模式")}"><option value="duel">${L("Play 2P", "双人开战")}</option><option value="solo">${L("vs CPU", "人机练习")}</option></select></div>
<p>${L("Pick the number on your paper card or draw at random. Press A and L, or tap opposite sides. Close the game to pass to the next pair.", "按纸卡编号选游戏，或随机抽一张。按 A 和 L 键或点屏幕两侧。关闭对局后换下一组。")}</p>
<div class="host-tools"><button class="btn dark" id="pick-random">${L("Draw a card", "随机抽卡")}</button>
<button id="take-back">${L("Undo draw", "撤销上次")}</button>
<button id="new-deck">${L("Reset", "重置")}</button></div>
<output id="host-progress" aria-live="polite"></output>
<div id="host-list">${games.map((game, i) => `<button><b>${number(i)}</b>${name(i)}</button>`).join("")}</div>
<small>${L("Reloading or changing language starts a fresh deck.", "刷新页面或切换语言会重新洗牌。")}</small>
<a href="https://game.chcbz.net${L("/", "/zh/")}random-game-picker/#cards" target="_blank" rel="noopener noreferrer">${L("Print cards online", "联网打印抽签卡")} ↗</a>`;
document.querySelector("main").prepend(host);
document.title = "Hugh Games · " + host.querySelector("h1").textContent;
const buttons = [...$("host-list").children];
function render() {
  const last = used.at(-1);
  $("host-progress").textContent =
    L("Remaining: ", "剩余：") +
    (games.length - used.length) +
    " / " +
    games.length +
    (last === undefined
      ? ""
      : L("  ·  Last draw: ", "  ·  上次抽到：") +
        number(last) +
        " " +
        name(last));
  $("take-back").disabled = $("new-deck").disabled = !used.length;
  $("pick-random").disabled = used.length === games.length;
  buttons.forEach((b, i) => {
    b.disabled = used.includes(i);
    b.querySelector("b").textContent = number(i) + (b.disabled ? " ✓" : "");
  });
}
function pick(i) {
  if ($("panel").open || used.includes(i)) return;
  used.push(i);
  render();
  const fixed = games[i][0];
  start(
    $("host-mode").value,
    2,
    crypto.getRandomValues(new Uint32Array(1))[0],
    {
      fixed,
      name: name(i),
      page: "https://game.chcbz.net" + L("/", "/zh/") + "play/" + fixed + "/",
    },
  );
}
buttons.forEach((b, i) => (b.onclick = () => pick(i)));
$("pick-random").onclick = () => {
  const remaining = buttons.map((b, i) => i).filter((i) => !used.includes(i));
  if (remaining.length)
    pick(remaining[Math.floor(Math.random() * remaining.length)]);
};
$("take-back").onclick = () => {
  used.pop();
  render();
};
$("new-deck").onclick = () => {
  if (
    used.length < games.length &&
    !confirm(L("Return all cards to the deck?", "将所有卡放回牌堆？"))
  )
    return;
  used.length = 0;
  render();
};
render();
