export const errorMs = (ms) => Math.abs(ms - 10000);
export function readTarget(hash) {
  const m = /^#ten\/(visible|half|blind)\/(0|[1-9]\d{0,4})$/.exec(hash);
  return m && +m[2] <= 30000 ? { mode: m[1], ms: +m[2] } : null;
}
export function seconds(ms) {
  return (ms / 1000).toFixed(3);
}

export function readTriple(hash) {
  const match = /^#blind3(?:\/(0|[1-9]\d{0,4}))?$/.exec(hash);
  if (!match || Number(match[1]) > 60000) return null;
  return { goal: match[1] === undefined ? null : Number(match[1]) };
}
export function totalError(times) {
  return times.reduce((sum, ms) => sum + errorMs(ms), 0);
}

// Median signed offset keeps a single accidental stop from dominating practice feedback.
export function timingBias(times) {
  if (times.length < 3) return null;
  const offsets = times
    .slice(-5)
    .map((ms) => ms - 10000)
    .sort((a, b) => a - b);
  const i = Math.floor(offsets.length / 2);
  return offsets.length % 2 ? offsets[i] : (offsets[i - 1] + offsets[i]) / 2;
}

export function installTen(ui) {
  const { $, box, btn, L, count, share, data, save } = ui;
  const lang = $("#language"),
    base = lang.href,
    goal = $("#ten-goal");
  const recent = { visible: [], half: [], blind: [] };
  const names = {
    half: L("Hide at 5s", "5 秒后隐藏"),
    visible: L("Visible", "看表"),
    blind: L("Blind", "盲计时"),
  };
  const metric = (event) => count(event, "solo", "none");
  const choices = document.querySelectorAll("[data-ten]");
  let mode = "visible",
    target;
  function choose(next) {
    mode = next;
    for (const b of choices)
      b.setAttribute("aria-pressed", String(b.dataset.ten === mode));
    const best = data.ten?.[mode];
    $("#ten-best").textContent = Number.isFinite(best)
      ? L("Best miss here: ", "本机最小误差：") + best + " ms"
      : "";
  }
  function load() {
    target = readTarget(location.hash.replace(/^#widget\/ten\//, "#ten/"));
    lang.href =
      base +
      (target ||
      readTriple(location.hash) ||
      location.hash === "#half" ||
      location.hash === "#embed" ||
      location.hash === "#pause"
        ? location.hash
        : "");
    goal.hidden = !target;
    choose(target?.mode ?? (location.hash === "#half" ? "half" : mode));
    if (!target) return;
    const clear = document.createElement("button");
    clear.textContent = L("Clear target", "取消挑战");
    clear.onclick = reset;
    goal.replaceChildren(
      L("Target: ", "挑战目标：") +
        seconds(target.ms) +
        " s · ±" +
        errorMs(target.ms) +
        " ms · ",
      clear,
    );
  }
  function reset() {
    history.replaceState(null, "", location.pathname + location.search);
    load();
  }
  for (const b of choices)
    b.onclick = () => {
      if ((target || location.hash === "#half") && mode !== b.dataset.ten)
        reset();
      choose(b.dataset.ten);
    };
  load();
  window.addEventListener("hashchange", load);
  const clip = $("#pause video");
  if (clip) {
    const toggle = $("#pause-toggle"),
      blind = $("#pause-blind"),
      result = $("#pause-score");
    clip.controls = false;
    const send = $("#pause-share");
    toggle.hidden = blind.hidden = send.hidden = false;
    send.onclick = () =>
      share(
        location.origin + location.pathname + "#pause",
        L("Can you pause at 10.000 seconds?", "你能刚好停在 10.000 秒吗？") +
          " · Hugh Games",
        $("#pause-link"),
        true,
      );
    const stop = bindClip({ clip, toggle, result, L });
    new MutationObserver(() => {
      if ($("#panel").open) stop();
    }).observe($("#panel"), { attributes: true, attributeFilter: ["open"] });
    blind.onclick = () => {
      stop();
      if (target) reset();
      choose("blind");
      play();
    };
  }
  $("#practice-half").disabled = false;
  $("#practice-half").onclick = () => {
    if (target) reset();
    choose("half");
    play();
  };
  $("#ten").onclick = play;
  $("#ten").disabled = false;
  if ($("#ten-triple")) installTriple(ui, reset);

  function play() {
    const kind = mode,
      rival = target;
    metric("setup");
    box(`<strong>${names[kind]} · 10.000 s</strong>
    <button id="ten-pad"><b aria-hidden="true">0.000</b><span>${L("Start", "开始")}</span></button>
    <p>${L("Tap the pad or press Space to start and stop.", "点按上方区域或按空格键开始和停表。")}</p>`);
    const pad = $("#ten-pad");
    bindStopwatch(
      pad,
      $("#panel"),
      kind,
      L,
      () => metric("start"),
      () => {
        box(
          `<h2>${L("Attempt interrupted", "本局已中断")}</h2><p>${L("Stay on this screen and stop within 30 seconds.", "请留在此页面并在 30 秒内停表。")}</p>${btn("ten-retry", L("Retry", "重新开始"))}`,
        );
        $("#ten-retry").onclick = play;
      },
      (ms) => finish(ms, kind, rival),
    );
    pad.focus({ preventScroll: true });
  }
  function finish(ms, kind, rival) {
    metric("complete");
    const miss = errorMs(ms);
    data.ten ??= {};
    data.ten[kind] = Math.min(data.ten[kind] ?? Infinity, miss);
    save();
    choose(mode);
    const attempts = recent[kind];
    attempts.push(ms);
    if (attempts.length > 5) attempts.shift();
    const bias = timingBias(attempts);
    const hint =
      bias === null
        ? ""
        : L(
            "Last " +
              attempts.length +
              " this session · Median: " +
              (bias === 0
                ? "on target"
                : Math.abs(bias) +
                  " ms " +
                  (bias < 0
                    ? "early. Wait a little longer."
                    : "late. Stop a little sooner.")),
            "本次练习最近 " +
              attempts.length +
              " 局中位数：" +
              (bias === 0
                ? "正中目标"
                : (bias < 0 ? "提前 " : "晚了 ") +
                  Math.abs(bias) +
                  (bias < 0
                    ? " 毫秒。下局稍晚停表。"
                    : " 毫秒。下局稍早停表。")),
          );
    const next = kind === "visible" ? "half" : kind === "half" ? "blind" : null;
    const delta = rival ? errorMs(rival.ms) - miss : 0;
    const diff =
      delta === 0
        ? L("Draw", "平局")
        : (delta > 0 ? L("Closer by ", "领先 ") : L("Behind by ", "落后 ")) +
          Math.abs(delta) +
          " ms";
    const result =
      ms === 10000
        ? L("Exactly on target!", "正中目标！")
        : (ms < 10000 ? L("Early by ", "提前 ") : L("Late by ", "晚了 ")) +
          miss +
          " ms";
    const link =
      location.origin + location.pathname + "#ten/" + kind + "/" + ms;
    box(`<small>${names[kind]} · 10.000 s</small><h2 id="ten-result">${seconds(ms)} s</h2>
      <strong id="ten-error">${result}</strong>
      ${rival ? `<p id="ten-compare">${diff}</p>` : ""}
      <p>${L("Best error here", "本机最小误差")} · ${data.ten[kind]} ms</p>
      ${hint ? '<small id="ten-bias">' + hint + "</small>" : ""}
      ${btn("ten-retry", L("Play again", "再来一次"))}
      ${btn("ten-share", L("Challenge friends", "挑战好友"), "")}
      ${next ? btn("ten-next", L("Try: ", "试试：") + names[next], "") : ""}
      <p><output id="ten-link"></output></p>`);
    const out = $("#ten-link");
    $("#ten-retry").onclick = () => {
      metric("rematch");
      play();
    };
    if (next)
      $("#ten-next").onclick = () => {
        reset();
        choose(next);
        play();
      };
    $("#ten-share").onclick = () =>
      share(
        link,
        names[kind] +
          " · " +
          seconds(ms) +
          " s · " +
          L("Can you get closer to 10 seconds?", "你能更接近 10 秒吗？"),
        out,
        true,
      );
    import("./score-card.js")
      .then(({ offerCard }) =>
        offerCard(out, link, L, {
          title: L("10 second challenge", "10 秒挑战"),
          score: seconds(ms) + " s",
          detail: names[kind] + " / " + result,
          prompt: L("Aim for 10.000 s", "目标 10.000 秒"),
          file: "ten",
        }),
      )
      .catch(() => {});
  }
}

// Shared with the sandboxed blogger widget: no storage or network dependencies.
export function bindStopwatch(
  pad,
  container,
  kind,
  L,
  onStart,
  onInterrupt,
  onFinish,
) {
  const digits = pad.querySelector("b"),
    label = pad.querySelector("span");
  let start = null,
    frame;
  const active = () =>
    pad.isConnected && (container.tagName !== "DIALOG" || container.open);
  const observer = new MutationObserver(() => {
    if (!active()) cleanup();
  });
  observer.observe(container, { childList: true });
  function cleanup() {
    cancelAnimationFrame(frame);
    window.removeEventListener("blur", interrupt);
    document.removeEventListener("visibilitychange", visibility);
    observer.disconnect();
  }
  function interrupt() {
    if (start === null && active()) return;
    cleanup();
    if (!active()) return;
    onInterrupt();
  }
  function visibility() {
    if (document.hidden) interrupt();
  }
  window.addEventListener("blur", interrupt);
  document.addEventListener("visibilitychange", visibility);
  function tick() {
    if (!active()) return cleanup();
    const elapsed = performance.now() - start;
    if (document.hidden || elapsed > 30000) return interrupt();
    if (kind === "half" && elapsed >= 5000) {
      if (digits.textContent !== "?.???") digits.textContent = "?.???";
    } else if (kind !== "blind") {
      digits.textContent = seconds(Math.floor(Math.max(0, elapsed)));
    }
    frame = requestAnimationFrame(tick);
  }
  function press(e) {
    if (!active()) return;
    if (document.hidden) return;
    if (start === null) {
      start = e.timeStamp;
      onStart();
      pad.classList.add("running");
      label.textContent = L("Stop", "停表");
      if (kind === "blind") digits.textContent = "?.???";
      tick();
      return;
    }
    // Use the actual input timestamps, never the last painted frame.
    const elapsed = e.timeStamp - start;
    if (elapsed < 0 || elapsed > 30000) return interrupt();
    cleanup();
    onFinish(Math.round(elapsed));
  }
  pad.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    pad.focus({ preventScroll: true });
    press(e);
  };
  pad.onkeydown = (e) => {
    if (!["Space", "Enter"].includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat) press(e);
  };
  pad.onclick = (e) => {
    if (e.detail === 0) press(e);
  };
  pad.oncontextmenu = (e) => e.preventDefault();
}

// Three independent stops. Only the best completed total persists on this device.
function installTriple({ $, box, btn, L, count, share, data, save }, reset) {
  const trigger = $("#ten-triple");
  const panel = $("#panel");
  const best = $("#triple-best");
  const title = L("10 seconds blind ×3", "10 秒盲计时三连");
  const metric = (event) => count(event, "solo", "clock");
  function refresh() {
    best.hidden = !Number.isFinite(data.tenTriple);
    if (!best.hidden)
      best.textContent =
        L("Best total error here: ", "本机最小总误差：") +
        data.tenTriple +
        " ms";
  }
  refresh();
  function begin(goal = null) {
    const times = [];
    let started = false;
    const targetLine =
      goal == null
        ? ""
        : `<p>${L("Target total error: ", "目标总误差：")}${goal} ms</p>`;
    metric("setup");
    function attempt() {
      box(`<strong>${title} · ${times.length + 1} / 3</strong>
       ${targetLine}
       <button id="ten-pad"><b aria-hidden="true">0.000</b><span>${L("Start", "开始")}</span></button>
       <p>${L("Tap twice or press Space twice, 10 seconds apart. The three errors add up.", "点两次或按两次空格，间隔 10 秒。三次误差相加，越小越好。")}</p>`);
      const pad = $("#ten-pad");
      bindStopwatch(
        pad,
        panel,
        "blind",
        L,
        () => {
          if (!started) metric("start");
          started = true;
        },
        () => {
          box(
            `<h2>${L("Round interrupted", "本轮已中断")}</h2><p>${L("Stay here and stop within 30 seconds. Your earlier rounds still count.", "请留在页面内，30 秒内停表。已完成的轮次保留。")}</p>${btn("triple-resume", L("Retry round", "重试本轮"))}`,
          );
          $("#triple-resume").onclick = attempt;
        },
        finish,
      );
      pad.focus({ preventScroll: true });
    }
    function finish(ms) {
      times.push(ms);
      const total = totalError(times);
      const cells = times
        .map(
          (t) =>
            `<div class="${t === 10000 ? "hit" : t < 10000 ? "early" : "late"}"><b>${seconds(t)}</b><small>${t > 10000 ? "+" : ""}${t - 10000} ms</small></div>`,
        )
        .join("");
      const table = `<div id="triple-times">${cells}</div>`;
      if (times.length < 3) {
        box(
          `<strong>${title} · ${times.length} / 3</strong>${table}<p>${L("Error so far: ", "累计误差：")}${total} ms</p>${targetLine}${btn("triple-next", L("Next round", "下一轮"))}`,
        );
        $("#triple-next").onclick = attempt;
        return;
      }
      metric("complete");
      data.tenTriple = Math.min(
        total,
        Number.isFinite(data.tenTriple) ? data.tenTriple : Infinity,
      );
      save();
      refresh();
      const comparison =
        goal === null
          ? ""
          : goal === total
            ? L("Draw", "平局")
            : (goal > total
                ? L("Closer by ", "领先 ")
                : L("Behind by ", "落后 ")) +
              Math.abs(goal - total) +
              " ms";
      box(`<small>${title} · ${L("Total error", "总误差")}</small><h2 id="triple-total">${total} ms</h2>
       ${comparison ? `<strong id="triple-compare">${comparison}</strong>` : ""}
       ${table}<p>${best.textContent}</p>
       ${btn("triple-swap", L("Pass to a friend", "换人挑战"))}
       ${btn("triple-again", L("Try again", "再来一次"), "")}
       ${btn("triple-share", L("Share target", "分享目标"), "")}
       <p><output id="triple-link"></output></p>`);
      $("#triple-swap").onclick = () => {
        metric("rematch");
        begin(total);
      };
      $("#triple-again").onclick = () => {
        metric("rematch");
        begin(goal);
      };
      const link = location.origin + location.pathname + "#blind3/" + total;
      const out = $("#triple-link");
      $("#triple-share").onclick = () =>
        share(
          link,
          title +
            L(" · Total error: ", " · 总误差：") +
            total +
            " ms · Hugh Games",
          out,
          true,
        );
      import("./score-card.js")
        .then(({ offerCard }) =>
          offerCard(out, link, L, {
            score: total + " ms",
            title,
            detail: L("Total error · 3 rounds", "三轮总误差"),
            prompt: L("Can you get closer?", "你能更准吗？"),
            file: "blind3",
          }),
        )
        .catch(() => {});
    }
    attempt();
  }
  function launch() {
    const invite = readTriple(location.hash);
    if (invite && !panel.open) begin(invite.goal);
  }
  panel.addEventListener("close", () => {
    if (!panel.open && readTriple(location.hash)) reset();
  });
  trigger.disabled = false;
  trigger.onclick = () => begin();
  window.addEventListener("hashchange", launch);
  launch();
}

export function bindClip({
  clip,
  toggle,
  result,
  L,
  scored = () => {},
  starting = () => {},
}) {
  const again = L("Replay", "再试一次");
  function stop(showResult = false) {
    if (clip.paused) return;
    // Seek to the middle of the selected 30 fps frame. A timestamp exactly
    // on the boundary can present the previous frame on some decoders.
    const frame = Math.floor(clip.currentTime * 30);
    clip.pause();
    toggle.textContent = again;
    if (!showResult || frame >= 360) {
      result.textContent = showResult ? L("Timer finished", "计时已结束") : "";
      return;
    }
    clip.currentTime = (frame + 0.5) / 30;
    const ms = Math.round((frame * 1000) / 30);
    result.textContent =
      seconds(ms) +
      " s · " +
      (ms === 10000
        ? L("On target!", "正中目标！")
        : (ms < 10000 ? L("Early by ", "提前 ") : L("Late by ", "晚了 ")) +
          errorMs(ms) +
          " ms");
    scored(frame);
  }
  const togglePlayback = async () => {
    if (!clip.paused) return stop(true);
    starting();
    result.textContent = "";
    toggle.textContent = L("Pause", "暂停");
    try {
      if (clip.error) clip.load();
      clip.currentTime = 0;
      await clip.play();
    } catch (e) {
      if (e.name === "AbortError") return;
      result.textContent = L(
        "Video unavailable. Try the stopwatch instead.",
        "视频加载失败，可直接玩秒表。",
      );
      toggle.textContent = again;
    }
  };
  clip.onclick = toggle.onclick = togglePlayback;
  clip.onended = () => {
    toggle.textContent = again;
    result.textContent = L(
      "Try pausing before 12 seconds.",
      "请在 12 秒前暂停。",
    );
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return stop;
}
