// The event URL consists only of categories. Never send the actual URL, seed or score.
const { page } = document.body.dataset;
const key = "hugh-counts";
const protectedBrowser =
  navigator.globalPrivacyControl || navigator.doNotTrack === "1";
export let allowed = false;
try {
  allowed = !protectedBrowser && localStorage.getItem(key) === "on";
} catch {}
window.addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  try {
    if (e.storageArea === localStorage)
      allowed = !protectedBrowser && localStorage.getItem(key) === "on";
  } catch {
    allowed = false;
  }
});
export function consent(yes) {
  allowed = !protectedBrowser && yes;
  try {
    localStorage.setItem(key, allowed ? "on" : "off");
  } catch {}
}
export function frameGoal(hash) {
  const m = /^#frames\/(0|[1-9]\d{0,2})$/.exec(hash);
  return m && +m[1] <= 300 ? +m[1] : null;
}
const source = () => {
  // Preset links from our own tools are practice, not external invitations.
  if (document.referrer) {
    const from = new URL(document.referrer);
    if (
      from.origin === location.origin &&
      ((location.hash.startsWith("#v1/") &&
        /^\/(zh\/)?random-game-picker\/$/.test(from.pathname)) ||
       (page === "cps-test" && location.hash.startsWith("#cps/") &&
        /^\/(zh\/)?(mouse-double-click-test|keyboard-ghosting-test)\/$/.test(from.pathname)))
    )
      return "internal";
  }
  if (
    location.hash === "#widget" ||
    location.hash.startsWith("#widget/ten/") ||
    (page === "cps-test" && location.hash.startsWith("#widget/cps/"))
  )
    return "widget";
  if (
    (page === "2-player-rhythm-game" &&
      /^#duet\/(80|100|120)\/(?:[lrb]{16}(?:\/(?:[0-9]|1[0-6]))?|[0-9]|1[0-6])$/.test(
        location.hash,
      )) ||
    (page === "5-second-memory-challenge" &&
      /^#score\/[0-8]$/.test(location.hash)) ||
    (page === "visual-memory-test" &&
      /^#(?:pair|card|pic)\/\d{1,10}(?:\/\d)?$/.test(location.hash)) ||
    (page === "choice-reaction-time-test" &&
      /^#choice\/[24]\/\d{1,2}\/\d{1,4}$/.test(location.hash)) ||
    (page === "team-building-games" &&
      /^#league\/(?:double\/)?[3-8](?:\/[1-9]\d?)?$/.test(location.hash)) ||
    (page === "team-building-games" &&
      /^#break\/[1-9]\d{0,5}$/.test(location.hash)) ||
    (page === "team-building-games" && /^#table\/v1\/[12]\/[3-8]\/[xabd]{3,56}$/.test(location.hash)) ||
    /^#cup\/[3-8]\/\d{1,10}\/\d{1,9}\/(?:-|[1-8]{1,7})$/.test(location.hash) ||
    location.hash.startsWith("#v1/") ||
    location.hash.startsWith("#ten/") ||
    location.hash.startsWith("#blind3/") ||
    (page === "pause-at-10" && frameGoal(location.hash) !== null) ||
    (page === "reaction-time-test" &&
      /^#sound\/\d{1,5}$/.test(location.hash)) ||
    location.hash.startsWith("#rt5/") ||
    (page === "tug" && location.hash.startsWith("#pull/")) ||
    (page === "cps-test" && /^#battle\/(1|5|10|30|60)$/.test(location.hash)) ||
    (page === "cps-test" && location.hash.startsWith("#hundred/")) ||
    location.hash.startsWith("#cps/")
  )
    return "invite";
  // README and blog quizzes keep the referring channel when available.
  if (
    !document.referrer &&
    page === "visual-memory-test" &&
    /^#recall\/(513|628|914)\/[1-9]$/.test(location.hash)
  )
    return "invite";
  if (location.hash === "#shared") return "share";
  if (!document.referrer) return "direct";
  const ref = new URL(document.referrer);
  if (ref.origin === location.origin) return "internal";
  if (ref.hostname === "github.com") return "github";
  return /(^|\.)(google|bing|duckduckgo|yahoo|baidu)\./.test(ref.hostname)
    ? "search"
    : "other";
};
const channel = source();
export function count(event, mode = "none", game = "none") {
  if (
    !allowed ||
    !navigator.onLine ||
    navigator.webdriver ||
    location.origin !== "https://game.chcbz.net"
  )
    return;
  const lang = document.documentElement.lang === "en" ? "en" : "zh";
  fetch("/_counts/" + [lang, page, channel, event, mode, game].join("/"), {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "origin",
    keepalive: true,
  }).catch(() => {});
}
count("view");
