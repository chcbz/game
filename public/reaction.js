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

export function soundTarget(hash) {
  return hash.startsWith("#sound/")
    ? readTarget("#rt5/" + hash.slice(7))
    : null;
}

// A soft 120 ms sine pulse. Use the scheduled onset, not the timer callback,
// as the reference. Output latency remains part of the measured time.
function beep(ctx) {
  if (ctx.state !== "running") throw new Error("audio paused");
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  const at = ctx.currentTime + 0.05;
  const reference = performance.now() + 50;
  osc.frequency.value = 620;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.09, at + 0.005);
  gain.gain.linearRampToValueAtTime(0, at + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.13);
  return { reference, cancel: () => gain.disconnect() };
}

export function installTest({ $, box, btn, L, count, share, data, save }) {
  const start = $("#measure");
  if (!start) return;
  const listen = $("#listen");
  listen.disabled = false;
  let ctx,
    sound = false;
  const language = $("#language");
  const plain = language.href;
  const targetBox = document.createElement("p");
  targetBox.id = "friend-target";
  start.parentElement.before(targetBox);
  function refreshTarget() {
    const audioGoal = soundTarget(location.hash);
    const selected = audioGoal !== null || location.hash === "#sound";
    listen.classList.toggle("dark", selected);
    start.classList.toggle("dark", !selected);
    const goal = audioGoal ?? readTarget(location.hash);
    targetBox.hidden = goal === null;
    language.href =
      plain +
      (goal !== null || selected || location.hash === "#embed"
        ? location.hash
        : "");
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
      (selected ? L("Sound · ", "听觉 · ") : L("Visual · ", "视觉 · ")) +
        L("Beat a median of ", "挑战中位数 ") +
        goal +
        " ms · ",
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
    target = sound ? soundTarget(location.hash) : readTarget(location.hash);
    metric("setup");
    trial();
  }
  start.onclick = () => {
    sound = false;
    begin();
  };
  function preview(resumeTrial = false) {
    box(`<h2>${L("Sound check", "试听提示音")}</h2>
    <p>${L("Lower the volume first. This test plays a beep even if game effects are muted.", "请先调低音量。即使游戏音效关闭，测试也会播放短音。")}</p>
    ${btn("sample", L("Play sample", "试听短音"))}
    <p id="sound-status" role="status"></p>
    ${btn("heard", L("I heard it · Start", "听清了，开始测试"))}`);
    const heard = $("#heard"),
      sample = $("#sample"),
      status = $("#sound-status");
    heard.disabled = true;
    sample.onclick = async () => {
      heard.disabled = true;
      sample.disabled = true;
      try {
        ctx ??= new AudioContext();
        if (ctx.state !== "running") await ctx.resume();
        if (!sample.isConnected || !$("#panel").open) return;
        beep(ctx);
        status.textContent = L(
          "Tap on the beep. There is no color change.",
          "听到提示音就按，画面不会变色。",
        );
        heard.disabled = false;
        heard.focus();
      } catch {
        status.textContent = L(
          "Audio unavailable. Check browser permissions or choose Visual test.",
          "无法播放声音，请检查浏览器权限或改用视觉测试。",
        );
      } finally {
        sample.disabled = false;
      }
    };
    heard.onclick = () => {
      sound = true;
      if (resumeTrial) trial();
      else begin();
    };
  }
  listen.onclick = () => preview();
  $("#panel").addEventListener("close", () => {
    if (!$("#panel").open && ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  });
  function trial() {
    box(`<b>${times.length + 1} / 5</b>
      <button id="reaction-pad" aria-live="polite">${sound ? L("Listen for the beep…", "等待提示音…") : L("Wait for GO…", "等待 GO…")}</button>
      <p>${L("Tap the panel or press Space", "点按测试区或按空格键")}</p><small>${history()}</small>`);
    const pad = $("#reaction-pad");
    pad.focus({ preventScroll: true });
    function feedback(msg, label) {
      box(
        `<small>${times.length} / 5</small><h2>${msg}</h2><p>${history()}</p>${btn("trial-next", label)}`,
      );
      $("#trial-next").onclick =
        sound && ctx?.state !== "running" ? () => preview(true) : trial;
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
      sound ? () => beep(ctx) : null,
    );
  }
  function finish() {
    metric("complete");
    const { median, mean, best } = summary(times);
    const record = sound ? "soundMedian" : "reactionMedian";
    data[record] = Math.min(data[record] ?? Infinity, median);
    const previous = sound ? data.lastVisual : data.lastSound;
    data[sound ? "lastSound" : "lastVisual"] = median;
    const mode = sound ? L("Sound", "听觉") : L("Visual", "视觉");
    save();
    const diff = median - target;
    const comparison =
      diff === 0
        ? L("Tie", "平局")
        : diff < 0
          ? L("Faster by ", "快了 ") + -diff + " ms"
          : L("Slower by ", "慢了 ") + diff + " ms";
    box(`<small>${mode} · ${L("5 trials · Median", "5 次测试 · 中位数")}</small>
      <h2 id="median">${median} ms</h2>
      ${target === null ? "" : `<strong id="comparison">${L("Target", "目标")} ${target} ms · ${comparison}</strong>`}
      <p>${L("Average", "平均")} ${mean} ms · ${L("Fastest", "最快")} ${best} ms</p>
      <p>${L("Best median here", "本机最佳中位数")} ${Number(data[record])} ms</p>
      ${Number.isFinite(previous) ? `<p id="other-mode">${sound ? L("Last visual", "上次视觉") : L("Last sound", "上次听觉")} · ${previous} ms</p>` : ""}
      <p><small>${history()}</small></p>
      ${btn("repeat-test", L("Test again", "再测一次"))}
      ${btn("switch-test", sound ? L("Try visual", "测视觉") : L("Try sound", "测听觉"), "")}
      ${btn("send-score", L("Share result", "分享成绩"), "")}
      <p>${btn("send-target", L("Challenge friends", "挑战好友"), "")}</p>
      <small>${L("Challenge links include your median only.", "挑战链接仅附带本次中位数。")}</small>
      <p><output id="result-link"></output></p>`);
    $("#switch-test").onclick = () => (sound ? start.onclick() : preview());
    const link =
      location.origin +
      location.pathname +
      (sound ? "#sound/" : "#rt5/") +
      median;
    const anchor = $("#result-link");
    import("./score-card.js")
      .then(({ offerCard }) =>
        offerCard(anchor, link, L, {
          score: median + " ms",
          title: sound
            ? L("Sound reaction", "听觉反应测试")
            : L("Reaction time", "反应速度测试"),
          detail: L("Median of 5 trials", "5 次测试 · 中位数"),
          prompt: L("Can you react faster?", "你的反应能更快吗？"),
          file: sound ? "sound" : "reaction",
        }),
      )
      .catch(() => {}); // Keep text sharing available with an incomplete cache.
    $("#send-target").onclick = () =>
      share(
        link,
        mode +
          " · " +
          L(
            "Can you beat my five-try median of ",
            "测 5 次，中位数能快过我的 ",
          ) +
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
        location.origin + location.pathname + (sound ? "#sound" : "#shared"),
        mode +
          " · " +
          L("My median over 5 reaction trials: ", "我的 5 次反应测试中位数：") +
          median +
          " ms · Hugh Games",
        $("#result-link"),
        true,
      );
  }
}

// Shared by the full test and the standalone, storage-free embed.
export function bindTrial(pad, container, signal, fail, success, playSound) {
  let cue, timeout;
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
        if (playSound) {
          try {
            cue = playSound();
            shown = cue.reference;
            timeout = setTimeout(interrupt, 8050);
          } catch {
            interrupt();
          }
          return;
        }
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
    if (document.hidden || elapsed > (playSound ? 8000 : 60000))
      return interrupt();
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
    clearTimeout(timeout);
    cue?.cancel();
    document.removeEventListener("visibilitychange", hidden);
    window.removeEventListener("blur", interrupt);
    observer.disconnect();
  });
  observer.observe(container, { childList: true });
}
