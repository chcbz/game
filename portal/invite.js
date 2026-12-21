// Project only the public game presets into the offline file. Never navigate
// to the pasted text, load a remote page or evaluate a player-supplied route.
export function inviteRoutes(games, collections) {
  const routes = {
    "": {
      titles: ["Party Arena", "聚会擂台"],
      modes: ["duel", "solo", "daily", "relay", "cup"],
    },
  };
  for (const [fixed, , en, zh] of games) {
    routes["play/" + fixed + "/"] = {
      fixed,
      titles: [en, zh],
      modes: ["duel", "solo"],
    };
  }
  for (const { slug, ids, modes, title } of collections) {
    routes[slug + "/"] = { titles: title, deck: ids.split(" "), modes };
  }
  return routes;
}

export function parseInvite(text, routes, zh) {
  // Share sheets can include a score and a newline before the actual link.
  if (text.length > 1024) return null;
  const links = text
    .trim()
    .split(/\s+/)
    .filter((s) => s.includes("://"));
  if (links.length !== 1) return null;
  const parts =
    /^https:\/\/game\.chcbz\.net\/(zh\/)?((?:play\/)?[a-z0-9-]+\/|)#v1\/(duel|solo|daily|relay|cup)\/([2-8])\/(0|[1-9]\d{0,9})$/.exec(
      links[0],
    );
  if (!parts) return null;
  const [, lang = "", path, mode, n, seed] = parts;
  const route = routes[path];
  if (!route?.modes.includes(mode) || +seed > 4294967295) return null;
  if (mode === "cup" || mode === "relay" ? +n < 3 : +n !== 2) return null;
  return {
    mode,
    n: +n,
    seed: +seed,
    fixed: route.fixed,
    deck: route.deck,
    name: route.titles[zh ? 1 : 0],
    page: "https://game.chcbz.net/" + lang + path,
  };
}

export function installImport(routes, zh, modes, start) {
  const L = (en, cn) => (zh ? cn : en);
  const ui = document.createElement("details");
  ui.id = "import-match";
  ui.innerHTML = `<summary>${L("Play a challenge link offline", "离线打开挑战链接")}</summary>
  <label for="invite-text">${L("Paste a Hugh Games match link with #v1/. No internet needed. Solo test targets are not supported.", "粘贴包含 #v1/ 的 Hugh Games 比赛链接。无需联网，不支持单人测速目标。")}</label>
  <textarea id="invite-text" rows="3" maxlength="1024" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://game.chcbz.net/…"></textarea>
  <output id="invite-preview"></output>
  <button id="import-play" class="btn dark" disabled>${L("Play this match", "按此链接开赛")}</button>`;
  document.querySelector(".hero").after(ui);
  const input = ui.querySelector("textarea"),
    preview = ui.querySelector("output"),
    play = ui.querySelector("button");
  const read = () => parseInvite(input.value, routes, zh);
  input.oninput = () => {
    const item = read();
    play.disabled = !item;
    preview.textContent = item
      ? [
          item.name,
          modes[item.mode][zh ? 1 : 0],
          ...(["cup", "relay"].includes(item.mode)
            ? [item.n + L(" players", " 人")]
            : []),
          "#" + item.seed,
        ].join(" · ")
      : input.value.trim()
        ? L(
            "Check the link. Paste one full #v1/ match link.",
            "链接不适用。请粘贴一条完整的 #v1/ 比赛链接。",
          )
        : "";
  };
  play.onclick = () => {
    const item = read();
    if (!item) return;
    input.value = "";
    input.oninput();
    ui.open = false;
    start(item.mode, item.n, item.seed, item);
  };
}
