export function summary(times) {
  const sorted = times.slice().sort((a, b) => a - b);
  return {
    median: sorted[2],
    mean: Math.round(times.reduce((total, x) => total + x, 0) / 5),
    best: sorted[0],
  };
}

export function readTarget(hash) {
  const match = /^#rt5\/(0|[1-9]\d{0,4})$/.exec(hash);
  return match && Number(match[1]) <= 60000 ? Number(match[1]) : null;
}

export function installTest({ $, box, btn, L, count, share, data, save }) {
  const start = $("#measure");
  if (!start) return;
  const kit = $("#embed");
  function preview() {
    if (!kit.open || kit.querySelector("iframe") || !navigator.onLine) return;
    const frame = kit
      .querySelector("template")
      .content.firstElementChild.cloneNode(true);
    kit.append(frame);
  }
  kit.ontoggle = preview;
  window.addEventListener("online", preview);
  const openKit = () => {
    if (location.hash === "#embed") kit.open = true;
  };
  openKit();
  window.addEventListener("hashchange", openKit);
  $("#copy-embed").onclick = async () => {
    const code = kit.querySelector("textarea");
    try {
      await navigator.clipboard.writeText(code.value);
      $("#embed-status").textContent = L("Copied", "已复制");
    } catch {
      code.focus();
      code.select();
      $("#embed-status").textContent = L(
        "Selected · copy manually",
        "已选中，请手动复制",
      );
    }
  };
  const language = $("#language");
  const plain = language.href;
  const targetBox = document.createElement("p");
  targetBox.id = "friend-target";
  start.parentElement.before(targetBox);
  function refreshTarget() {
    const goal = readTarget(location.hash);
    targetBox.hidden = goal === null;
    language.href = plain + (goal === null ? "" : location.hash);
    if (goal === null) return;
    const reset = document.createElement("button");
    reset.textContent = L("Clear target", "取消目标");
    reset.onclick = () => {
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
      refreshTarget();
    };
    targetBox.replaceChildren(
      L("Beat a median of ", "挑战中位数 ") + goal + " ms · ",
      reset,
    );
  }
  refreshTarget();
  window.addEventListener("hashchange", refreshTarget);
  let target;
  const metric = (event) => count(event, "solo", "flash");
  const times = [];
  const history = () => times.map((t) => t + " ms").join(" · ");
  const signal = L("GO! Tap now", "GO！快按");
  const retry = L("Try this one again", "重测本次");
  const interrupted = L("Trial interrupted", "本次中断");
  function begin() {
    times.length = 0;
    target = readTarget(location.hash);
    metric("setup");
    trial();
  }
  start.onclick = begin;
  function trial() {
    box(`<b>${times.length + 1} / 5</b>
      <button id="reaction-pad" aria-live="polite">${L("Wait for GO…", "等待 GO…")}</button>
      <p>${L("Tap the panel or press Space", "点按测试区或按空格键")}</p><small>${history()}</small>`);
    const pad = $("#reaction-pad");
    pad.focus({ preventScroll: true });
    function feedback(msg, label) {
      box(
        `<small>${times.length} / 5</small><h2>${msg}</h2><p>${history()}</p>${btn("trial-next", label)}`,
      );
      $("#trial-next").onclick = trial;
      $("#trial-next").focus({ preventScroll: true });
    }
    bindTrial(
      pad,
      $("#panel"),
      signal,
      (early) =>
        feedback(early ? L("Too early!", "抢跑！") : interrupted, retry),
      (elapsed) => {
        if (!times.length) metric("start");
        times.push(elapsed);
        if (times.length === 5) return finish();
        feedback(times.at(-1) + " ms", L("Next trial", "下一次"));
      },
    );
  }
  function finish() {
    metric("complete");
    const { median, mean, best } = summary(times);
    data.reactionMedian = Math.min(data.reactionMedian ?? Infinity, median);
    save();
    const diff = median - target;
    const comparison =
      diff === 0
        ? L("Tie", "平局")
        : diff < 0
          ? L("Faster by ", "快了 ") + -diff + " ms"
          : L("Slower by ", "慢了 ") + diff + " ms";
    box(`<small>${L("5 trials · Median", "5 次测试 · 中位数")}</small>
      <h2 id="median">${median} ms</h2>
      ${target === null ? "" : `<strong id="comparison">${L("Target", "目标")} ${target} ms · ${comparison}</strong>`}
      <p>${L("Average", "平均")} ${mean} ms · ${L("Fastest", "最快")} ${best} ms</p>
      <p>${L("Best median here", "本机最佳中位数")} ${Number(data.reactionMedian)} ms</p>
      <p><small>${history()}</small></p>
      ${btn("repeat-test", L("Test again", "再测一次"))}
      ${btn("send-score", L("Share result", "分享成绩"), "")}
      <p>${btn("send-target", L("Challenge friends", "挑战好友"), "")}</p>
      <small>${L("Challenge links include your median only.", "挑战链接仅附带本次中位数。")}</small>
      <p><output id="result-link"></output></p>`);
    const link = location.origin + location.pathname + "#rt5/" + median;
    const anchor = $("#result-link");
    import("./score-card.js")
      .then(({ offerCard }) =>
        offerCard(anchor, link, L, {
          score: median + " ms",
          title: L("Reaction time", "反应速度测试"),
          detail: L("Median of 5 trials", "5 次测试 · 中位数"),
          prompt: L("Can you react faster?", "你的反应能更快吗？"),
          file: "reaction",
        }),
      )
      .catch(() => {}); // Keep text sharing available with an incomplete cache.
    $("#send-target").onclick = () =>
      share(
        link,
        L("Can you beat my five-try median of ", "测 5 次，中位数能快过我的 ") +
          median +
          " ms" +
          L("?", " 吗？"),
        $("#result-link"),
        true,
      );
    $("#repeat-test").onclick = () => {
      metric("rematch");
      begin();
    };
    $("#send-score").onclick = () =>
      share(
        location.origin + location.pathname + "#shared",
        L("My median over 5 reaction trials: ", "我的 5 次反应测试中位数：") +
          median +
          " ms · Hugh Games",
        $("#result-link"),
        true,
      );
  }
}

// Shared by the full test and the standalone, storage-free embed.
export function bindTrial(pad, container, signal, fail, success) {
  let shown = null;
  const active = () =>
    pad.isConnected && (container.tagName !== "DIALOG" || container.open);
  const interrupt = () => {
    if (active()) fail(false);
  };
  const timer = setTimeout(
    () => {
      requestAnimationFrame(() => {
        if (!active()) return;
        if (document.hidden) return interrupt();
        pad.textContent = signal;
        pad.className = "go";
        shown = performance.now();
      });
    },
    1400 + Math.random() * 2600,
  );
  function hit(e) {
    if (!active()) return;
    const elapsed = e.timeStamp - shown;
    if (shown === null || elapsed < 0) return fail(true);
    if (document.hidden || elapsed > 60000) return interrupt();
    success(Math.round(elapsed));
  }
  pad.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0) {
      e.preventDefault();
      hit(e);
    }
  };
  pad.onkeydown = (e) => {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      if (!e.repeat) hit(e);
    }
  };
  pad.onclick = (e) => {
    if (e.detail === 0) hit(e);
  };
  const hidden = () => {
    if (document.hidden) interrupt();
  };
  document.addEventListener("visibilitychange", hidden);
  window.addEventListener("blur", interrupt);
  const observer = new MutationObserver(() => {
    if (pad.isConnected) return;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", hidden);
    window.removeEventListener("blur", interrupt);
    observer.disconnect();
  });
  observer.observe(container, { childList: true });
}
