export function summary(times) {
  const sorted = times.slice().sort((a, b) => a - b);
  return {
    median: sorted[2],
    mean: Math.round(times.reduce((total, x) => total + x, 0) / 5),
    best: sorted[0],
  };
}

export function recentTests(rows) {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter(
      (r) =>
        typeof r?.day === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.day) &&
        Number.isInteger(r.ms) &&
        r.ms >= 0 &&
        r.ms <= 60000,
    )
    .slice(-10);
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

export function groupSummary(runs) {
  if (!runs.length) return null;
  const gaps = runs.map((r) => r.audio - r.visual).sort((a, b) => a - b);
  const middle = Math.floor(gaps.length / 2);
  return {
    gap: (gaps[middle] + gaps[Math.floor((gaps.length - 1) / 2)]) / 2,
    audio: gaps.filter((d) => d < 0).length,
    visual: gaps.filter((d) => d > 0).length,
    ties: gaps.filter((d) => !d).length,
  };
}
function downloadCSV(csv, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv.map((row) => row.join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function installTest({
  $,
  box,
  btn,
  L,
  count,
  share,
  data,
  save,
  publicPage = location.origin + location.pathname,
  standalone = false,
}) {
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
  if (!standalone) start.parentElement.before(targetBox);
  // The last touch can emit a click over the newly rendered result buttons.
  // Only suppress the trailing click from a press that started on the pad.
  const panel = $("#panel");
  let padPress = false;
  panel.addEventListener(
    "pointerdown",
    (e) => {
      padPress = e.target.id === "reaction-pad";
    },
    true,
  );
  panel.addEventListener(
    "click",
    (e) => {
      if (padPress && e.detail && e.target.id !== "reaction-pad") {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      padPress = false;
    },
    true,
  );
  function refreshTarget() {
    const audioGoal = soundTarget(location.hash);
    const selected = audioGoal !== null || location.hash === "#sound";
    listen.classList.toggle("dark", selected);
    start.classList.toggle("dark", !selected);
    const goal = audioGoal ?? readTarget(location.hash);
    targetBox.hidden = goal === null;
    language.href =
      plain +
      (goal !== null ||
      selected ||
      ["#embed", "#compare", "#progress"].includes(location.hash)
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
  function change(ms, last) {
    const delta = ms - last;
    return delta === 0
      ? L("Same as last test", "与上次相同")
      : (delta < 0
          ? L("Faster than last test by ", "比上次快 ")
          : L("Slower than last test by ", "比上次慢 ")) +
          Math.abs(delta) +
          " ms";
  }
  function charts() {
    // Keep the scale shared: a shorter time must never look longer in the other mode.
    const max = Math.max(
      1,
      ...recentTests(data.visualTrend).map((r) => r.ms),
      ...recentTests(data.audioTrend).map((r) => r.ms),
    );
    chart(false, max);
    chart(true, max);
  }
  function chart(audio, max) {
    const id = audio ? "audio" : "visual";
    const key = id + "Trend";
    const root = $("#trend-" + id);
    if (!root) return;
    const rows = recentTests(data[key]).reverse();
    const title = audio ? L("Sound", "听觉") : L("Visual", "视觉");
    const startTest = audio ? listen : start;
    root.innerHTML = `<h3 tabindex="-1">${title} · ${rows.length}/10</h3>`;
    if (!rows.length) {
      root.insertAdjacentHTML(
        "beforeend",
        btn(
          id + "-practice",
          L("Start " + title.toLowerCase() + " test", "开始" + title + "测试"),
          "",
        ),
      );
      $("#" + id + "-practice").onclick = () => startTest.click();
      return;
    }
    const values = rows.map((r) => r.ms);
    const best = Math.min(...values);
    root.insertAdjacentHTML(
      "beforeend",
      `
      ${rows.length > 1 ? `<b>${change(values[0], values[1])}</b>` : ""}
      ${rows.map((r) => `<div class="trend-row"><time>${r.day}</time><progress aria-hidden="true" value="${r.ms}" max="${max}"></progress><b>${r.ms} ms</b></div>`).join("")}
      ${btn(id + "-beat", L("Beat ", "挑战 ") + best + " ms")}
      ${btn(id + "-csv", L("Export CSV", "导出 CSV"), "")}
      ${btn(id + "-clear", L("Clear chart", "清空图表"), "")}`,
    );
    $("#" + id + "-beat").onclick = () => {
      window.history.replaceState(
        null,
        "",
        (audio ? "#sound/" : "#rt5/") + best,
      );
      refreshTarget();
      startTest.click();
    };
    $("#" + id + "-csv").onclick = () =>
      downloadCSV(
        [
          ["local_date", "mode", "median_ms"],
          ...rows.map((r) => [r.day, id, r.ms]),
        ],
        "reaction-" + id + ".csv",
      );
    $("#" + id + "-clear").onclick = () => {
      if (!window.confirm(L("Clear this chart? ", "清空这张图表？ ") + title))
        return;
      delete data[key];
      save();
      charts();
      root.querySelector("h3").focus();
    };
  }
  if (!standalone) {
    charts();
    refreshTarget();
    window.addEventListener("hashchange", refreshTarget);
  }
  let target,
    paired = null;
  const cueLabel = (audio) => (audio ? L("Sound", "听觉") : L("Sight", "视觉"));
  const group = [];
  function showGroup() {
    const stats = groupSummary(group);
    $("#group-actions").hidden = !stats;
    $("#group-summary").textContent = stats
      ? L(
          group.length +
            " runs · Faster: sight " +
            stats.visual +
            ", sound " +
            stats.audio +
            " · Ties " +
            stats.ties +
            " · Median of differences (sound − sight): " +
            stats.gap +
            " ms",
          "共 " +
            group.length +
            " 轮 · 视觉更快 " +
            stats.visual +
            " 轮，听觉更快 " +
            stats.audio +
            " 轮，平局 " +
            stats.ties +
            " 轮 · 各轮差值中位数（听觉 − 视觉）：" +
            stats.gap +
            " 毫秒",
        )
      : L("No runs added yet.", "暂未加入成绩。");
  }
  showGroup();
  $("#group-undo").onclick = () => {
    group.pop();
    showGroup();
  };
  $("#group-clear").onclick = () => {
    if (!confirm(L("Clear all group results?", "清空全部小组成绩？"))) return;
    group.length = 0;
    showGroup();
  };
  $("#group-csv").onclick = () =>
    downloadCSV(
      [
        [
          L("Run", "轮次"),
          L("First cue", "起始信号"),
          L("Sight median (ms)", "视觉中位数 (ms)"),
          L("Sound median (ms)", "听觉中位数 (ms)"),
          L("Sound minus sight (ms)", "听觉减视觉 (ms)"),
        ],
        ...group.map((r, i) => [
          i + 1,
          cueLabel(r.audioFirst),
          r.visual,
          r.audio,
          r.audio - r.visual,
        ]),
      ],
      "hugh-reaction-group.csv",
    );
  function compare(audioFirst, previous = null) {
    paired = { audioFirst, previous, first: null };
    sound = audioFirst;
    if (sound) preview();
    else begin();
  }
  for (const audioFirst of [true, false]) {
    const button = $(audioFirst ? "#sound-first" : "#visual-first");
    button.disabled = false;
    button.onclick = () => compare(audioFirst);
  }
  function nextBlock() {
    if (!paired.first) {
      paired.first = times.slice();
      box(`<small>1 / 2 · ${cueLabel(sound)}</small>
        <h2>${L("Median", "中位数")} · ${summary(times).median} ms</h2>
        <p>${history()}</p>
        <p>${L("Keep the same hand and input.", "保持同一只手和相同按法。")}</p>
        ${btn("next-block", L("Next: ", "下一组：") + cueLabel(!sound))}`);
      $("#next-block").onclick = () => {
        sound = !sound;
        if (sound) preview();
        else begin();
      };
      return;
    }
    const run = {
      audioFirst: paired.audioFirst,
      visual: sound ? paired.first : times.slice(),
      audio: sound ? times.slice() : paired.first,
    };
    const runs = paired.previous ? [paired.previous, run] : [run];
    const gap = (r) => summary(r.audio).median - summary(r.visual).median;
    const diff = gap(run);
    const signed = (d) => (d > 0 ? "+" : "") + d + " ms";
    const order = (r) =>
      cueLabel(r.audioFirst) + " → " + cueLabel(!r.audioFirst);
    const verdict =
      diff === 0
        ? L("Same median", "两组中位数相同")
        : cueLabel(diff < 0) +
          L(" faster by ", "快了 ") +
          Math.abs(diff) +
          " ms";
    const rows = [false, true]
      .map((a) => {
        const values = a ? run.audio : run.visual;
        return `<p><strong>${cueLabel(a)} · ${summary(values).median} ms</strong><br><small>${values.join(" · ")} ms</small></p>`;
      })
      .join("");
    box(`<small>${order(run)} · ${L("Medians", "中位数")}</small>
    <h2 id="pair-verdict">${verdict}</h2>${rows}
    <p>${L("Sound − Sight", "听觉 − 视觉")} · <b id="pair-gap">${signed(diff)}</b></p>
    ${paired.previous ? `<p id="prior-gap">${L("Previous", "上轮")} · ${order(paired.previous)} · ${signed(gap(paired.previous))}</p>` : ""}
    <small>${L("Device delays affect the result. CSV includes up to two runs.", "设备延迟会影响结果。CSV 最多保留最近两轮。")}</small>
    <p>${btn("reverse-run", L("Reverse order", "反向复测"))}${btn("pair-csv", L("Save CSV", "下载 CSV"), "")}</p>
    <p>${btn("add-group", L("Add this run to group", "本轮加入小组"), "")}<br><small id="group-note" role="status">${L("Adds both medians and order for others on this device to view and export.", "同设备上的人可查看、导出本轮两项中位数与顺序。")}</small></p>
    ${btn("share-pair", L("Share test without scores", "分享测试，不含成绩"), "")}
    <output id="pair-link"></output>`);
    $("#reverse-run").onclick = () => compare(!run.audioFirst, run);
    $("#add-group").onclick = () => {
      if ($("#add-group").disabled) return;
      group.push({
        audioFirst: run.audioFirst,
        visual: summary(run.visual).median,
        audio: summary(run.audio).median,
      });
      showGroup();
      $("#add-group").disabled = true;
      $("#group-note").textContent =
        L("Added · Group total: ", "已加入 · 总轮数：") + group.length;
    };
    const url = publicPage + "#compare";
    $("#share-pair").onclick = () =>
      share(
        url,
        L(
          "Do you react faster to sight or sound?",
          "你对画面和声音哪个反应更快？",
        ),
        $("#pair-link"),
        true,
      );
    $("#pair-csv").onclick = () => {
      const csv = [
        [
          L("Run", "轮次"),
          L("Block", "组次"),
          L("Cue", "信号"),
          1,
          2,
          3,
          4,
          5,
          L("Median (ms)", "中位数 (ms)"),
          L("Sound minus sight (ms)", "听觉减视觉 (ms)"),
        ],
      ];
      runs.forEach((r, i) =>
        [r.audioFirst, !r.audioFirst].forEach((a, j) => {
          const values = a ? r.audio : r.visual;
          csv.push([
            i + 1,
            j + 1,
            cueLabel(a),
            ...values,
            summary(values).median,
            gap(r),
          ]);
        }),
      );
      downloadCSV(csv, "hugh-reaction-lab.csv");
    };
  }
  const metric = (event) => count(event, "solo", "flash");
  const times = [];
  const history = () => times.map((t) => t + " ms").join(" · ");
  const signal = L("GO! Tap now", "GO！快按");
  const retry = L("Try this one again", "重测本次");
  const interrupted = L("Trial interrupted", "本次中断");
  function begin() {
    times.length = 0;
    target =
      paired || standalone
        ? null
        : sound
          ? soundTarget(location.hash)
          : readTarget(location.hash);
    metric("setup");
    trial();
  }
  start.onclick = () => {
    paired = null;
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
  listen.onclick = () => {
    paired = null;
    preview();
  };
  $("#panel").addEventListener("close", () => {
    if (!$("#panel").open) {
      paired = null;
      times.length = 0;
    }
    if (!$("#panel").open && ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  });
  function trial() {
    box(`<b>${paired ? cueLabel(sound) + " · " : ""}${times.length + 1} / 5</b>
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
    if (paired) return nextBlock();
    const { median, mean, best } = summary(times);
    const key = sound ? "audioTrend" : "visualTrend";
    const recent = recentTests(data[key]);
    const date = new Date();
    const day = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    if (!standalone) {
      data[key] = [...recent.slice(-9), { day, ms: median }];
      charts();
    }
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
      ${recent.length ? `<small id="vs-last">${change(median, recent.at(-1).ms)}</small>` : ""}
      ${btn("repeat-test", L("Test again", "再测一次"))}
      ${btn("switch-test", sound ? L("Try visual", "测视觉") : L("Try sound", "测听觉"), "")}
      ${btn("send-score", L("Share result", "分享成绩"), "")}
      <p>${btn("send-target", L("Challenge friends", "挑战好友"), "")}</p>
      <small>${L("Challenge links include your median only.", "挑战链接仅附带本次中位数。")}</small>
      <p><output id="result-link"></output></p>
      ${standalone ? "" : btn("see-trend", L("View my progress", "查看我的趋势"), "")}`);
    if (!standalone)
      $("#see-trend").onclick = () => {
        panel.close();
        $(sound ? "#trend-audio h3" : "#trend-visual h3")?.focus();
      };
    $("#switch-test").onclick = () => (sound ? start.onclick() : preview());
    const link = publicPage + (sound ? "#sound/" : "#rt5/") + median;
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
        publicPage + (sound ? "#sound" : "#shared"),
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
