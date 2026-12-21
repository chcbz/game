export function readGoal(hash) {
  const match =
    /^#cps\/(1|5|10|30|60)\/(mouse|right|touch|pen|space)\/([1-9]\d{0,5})$/.exec(
      hash,
    );
  return match
    ? { seconds: +match[1], input: match[2], taps: +match[3] }
    : null;
}

export function newRun(seconds, input = null) {
  return { seconds, input, start: null, taps: 0, bins: Array(seconds).fill(0) };
}

// Count the first down event, then use a half-open time interval for every bin.
export function hit(run, input, now) {
  if (run.input && run.input !== input) return false;
  if (run.start === null) {
    run.start = now;
    run.input = input;
  }
  const i = Math.floor((now - run.start) / 1000);
  if (i < 0 || i >= run.seconds) return false;
  run.bins[i]++;
  run.taps++;
  return true;
}

export const rate = (run) => {
  const value = run.taps / run.seconds;
  return value.toFixed(value > 0 && value < 0.1 ? 2 : 1);
};

// Compare with an even pace, not an invented second-by-second friend replay.
export function paceAt(goal, elapsed) {
  const duration = goal.seconds * 1000;
  return Math.floor(
    (goal.taps * Math.min(duration, Math.max(0, elapsed))) / duration,
  );
}

export function intervals(run) {
  const width = run.seconds <= 10 ? 1 : run.seconds / 6;
  const groups = [];
  for (let i = 0; i < run.seconds; i += width) {
    const taps = run.bins.slice(i, i + width).reduce((sum, n) => sum + n, 0);
    groups.push({
      from: i,
      to: i + width,
      taps,
      cps: rate({ seconds: width, taps }),
    });
  }
  return groups;
}

export function installCps({ $, box, btn, L, count, share, data, save }) {
  const names = {
    mouse: L("Left click", "鼠标左键"),
    right: L("Right click", "鼠标右键"),
    touch: L("Touch", "触屏"),
    pen: L("Pen", "触控笔"),
    space: L("Space bar", "空格键"),
  };
  const start = $("#cps"),
    language = $("#language"),
    base = language.href;
  const goalText = $("#cps-goal");
  const records = document.createElement("small");
  records.id = "cps-best";
  goalText.after(records);
  function showBest() {
    const list = Object.entries(names).flatMap(([key, name]) => {
      const taps = data.cps?.[key + seconds];
      return Number.isFinite(taps)
        ? [name + " " + rate({ taps, seconds }) + " CPS"]
        : [];
    });
    records.hidden = !list.length;
    records.textContent = L("Device best · ", "本机最佳 · ") + list.join(" / ");
  }
  let seconds = 5,
    goal;
  const choices = document.querySelectorAll("[data-seconds]");
  function choose(value) {
    seconds = value;
    showBest();
    for (const b of choices)
      b.setAttribute("aria-pressed", String(+b.dataset.seconds === seconds));
  }
  function loadGoal() {
    goal = readGoal(location.hash);
    goalText.hidden = !goal;
    language.href = base + (goal ? location.hash : "");
    if (!goal) return;
    choose(goal.seconds);
    const clear = document.createElement("button");
    clear.textContent = L("Clear target", "取消挑战");
    clear.onclick = reset;
    goalText.replaceChildren(
      names[goal.input] +
        L(" · Target: ", " · 目标 ") +
        goal.taps +
        L(" taps", " 次") +
        " · " +
        rate(goal) +
        " CPS · ",
      clear,
    );
  }
  function reset() {
    history.replaceState(null, "", location.pathname + location.search);
    loadGoal();
  }
  choose(seconds);
  loadGoal();
  window.addEventListener("hashchange", loadGoal);
  for (const b of choices)
    b.onclick = () => {
      if (goal && +b.dataset.seconds !== seconds) reset();
      choose(+b.dataset.seconds);
    };
  function raceTarget(hash) {
    history.replaceState(null, "", hash);
    loadGoal();
    play();
  }
  for (const preset of document.querySelectorAll("[data-pace]")) {
    preset.disabled = false;
    preset.onclick = () => raceTarget(preset.dataset.pace);
  }
  // Keep edits local until the player starts a challenge or explicitly shares.
  const maker = $("#make-pace");
  if (maker) {
    const input = $("#pace-input"),
      duration = $("#pace-time"),
      taps = $("#pace-taps");
    const go = $("#pace-go"),
      send = $("#pace-share"),
      output = $("#pace-link");
    for (const [key, label] of Object.entries(names))
      input.add(new Option(label, key));
    for (const b of choices)
      duration.add(new Option(b.dataset.seconds, b.dataset.seconds));
    duration.value = "10";
    const hash = () =>
      "#cps/" + duration.value + "/" + input.value + "/" + taps.value;
    function update() {
      const target = readGoal(hash());
      go.disabled = send.disabled = !target;
      output.textContent = "";
      $("#pace-rate").textContent = target
        ? rate(target) + " CPS"
        : L(
            "Enter a whole number from 1 to 999999.",
            "请输入 1 到 999999 之间的整数。",
          );
    }
    maker.oninput = update;
    update();
    go.onclick = () => raceTarget(hash());
    send.onclick = () => {
      const target = readGoal(hash());
      if (!target) return;
      share(
        location.origin + location.pathname + hash(),
        names[target.input] +
          " · " +
          target.taps +
          L(" presses in ", " 次 / ") +
          target.seconds +
          " s · Hugh Games",
        output,
        true,
      );
    };
  }
  start.onclick = play;
  start.disabled = false;

  function play() {
    const target = goal;
    const run = newRun(seconds, target?.input);
    count("setup", "solo", "none");
    box(`<strong id="cps-clock">${seconds}.0 s</strong>
      <button id="cps-pad"><b>0</b><span>${L("Press to start", "按下开始")}</span></button>
      ${
        target
          ? `<div id="cps-race">
        <progress aria-label="${L("Your presses", "实际次数")}" max="${target.taps}" value="0"></progress>
        <progress aria-label="${L("Even pace", "匀速目标")}" max="${target.taps}" value="0"></progress>
        <span>${L("Target: ", "目标：")}${target.taps} · ${rate(target)} CPS</span></div>`
          : ""
      }
      <p id="cps-help">${target ? L("Use ", "请使用 ") + names[target.input] : L("Left or right click, tap or press Space", "鼠标左键、右键、触屏或按空格")}</p>
      ${target ? btn("cps-practice", L("Switch input · practice only", "换输入方式 · 自由练习"), "") : ""}`);
    const pad = $("#cps-pad"),
      timer = $("#cps-clock"),
      help = $("#cps-help");
    const label = pad.querySelector("span"),
      score = pad.querySelector("b");
    const race = $("#cps-race");
    function pace(elapsed) {
      if (!race) return;
      const par = paceAt(target, elapsed);
      const delta = run.taps - par;
      const [actual, expected, status] = race.children;
      actual.value = run.taps;
      expected.value = par;
      status.textContent =
        L("Even pace: ", "匀速目标：") +
        par +
        " / " +
        target.taps +
        " · " +
        (delta > 0 ? "+" : "") +
        delta;
    }
    const active = () => pad.isConnected && $("#panel").open;
    let raf;
    const cleanup = () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("blur", cancel);
      observer.disconnect();
    };
    function cancel() {
      cleanup();
      if (!active()) return;
      box(
        `<h2>${L("Test interrupted", "测试已中断")}</h2><p>${L("Score not saved.", "本次成绩未保存。")}</p>${btn("cps-retry", L("Retry", "重新开始"))}`,
      );
      $("#cps-retry").onclick = play;
    }
    const hidden = () => {
      if (document.hidden) cancel();
    };
    const observer = new MutationObserver(() => {
      if (!active()) cleanup();
    });
    observer.observe($("#panel"), { childList: true });
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("blur", cancel);
    const practice = $("#cps-practice");
    if (practice) {
      practice.onclick = () => {
        cleanup();
        reset();
        play();
      };
    }
    let lastTick = -1;
    function tick() {
      if (!active()) return cleanup();
      if (document.hidden) return cancel();
      const left = run.start + run.seconds * 1000 - performance.now();
      if (left <= 0) {
        cleanup();
        finish(run, target);
        return;
      }
      const tenths = Math.ceil(left / 100);
      if (tenths !== lastTick) {
        lastTick = tenths;
        timer.textContent = (tenths / 10).toFixed(1) + " s";
        pace(run.seconds * 1000 - left);
      }
      raf = requestAnimationFrame(tick);
    }
    function press(input, e) {
      if (!active() || !Object.hasOwn(names, input)) return;
      if (input !== run.input && run.input) {
        help.textContent = L("Use only ", "本次仅计入 ") + names[run.input];
        return;
      }
      if (!hit(run, input, e.timeStamp)) return;
      if (run.taps === 1) {
        if (practice) practice.disabled = true;
        count("start", "solo", "none");
        label.textContent = names[input];

        raf = requestAnimationFrame(tick);
      }
      const message = L("Keep going!", "继续！");
      if (help.textContent !== message) help.textContent = message;
      score.textContent = run.taps;
      pace(e.timeStamp - run.start);
    }
    pad.onpointerdown = (e) => {
      const right = e.pointerType === "mouse" && e.button === 2;
      if ((!right && e.button !== 0) || !e.isPrimary) return;
      e.preventDefault();
      pad.focus({ preventScroll: true });
      press(right ? "right" : e.pointerType, e);
    };
    pad.onkeydown = (e) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      if (!e.repeat) press("space", e);
    };
    pad.oncontextmenu = (e) => e.preventDefault();
    pad.focus({ preventScroll: true });
  }
  function finish(run, target) {
    count("complete", "solo", "none");
    const key = run.input + run.seconds;
    data.cps ??= {};
    data.cps[key] = Math.max(run.taps, Number(data.cps[key]) || 0);
    save();
    showBest();
    const best = rate({ ...run, taps: data.cps[key] });
    const delta = target ? run.taps - target.taps : 0;
    const versus =
      delta === 0
        ? L("Draw", "平局")
        : delta > 0
          ? L("Ahead by ", "领先 ") + delta
          : L("Behind by ", "落后 ") + -delta;
    const groups = intervals(run);
    const peak = Math.max(...groups.map((g) => g.taps));
    const width = groups[0].to;
    const long = width > 1;
    const breakdown = long
      ? `<details id="cps-breakdown">
      <summary>${L("View every second", "查看逐秒次数")}</summary>
      ${groups.map((g) => `<p><strong>${g.from + 1}–${g.to} s</strong> · ${g.cps} CPS<br>${run.bins.slice(g.from, g.to).join(" · ")}</p>`).join("")}
      </details>`
      : "";
    box(`<small>${names[run.input]} · ${run.seconds} s · ${run.taps}${L(" taps", " 次")}</small>
      <h2 id="cps-score">${rate(run)} CPS</h2>
      ${target ? `<strong id="cps-comparison">${versus}</strong>` : ""}
      <p>${L("Device best", "本机最佳")} · ${best} CPS</p>
      <strong>${long ? L("CPS per " + width + " seconds", "每 " + width + " 秒的平均 CPS") : L("Taps each second", "每秒点击次数")}</strong>
      <div class="cps-bins">${groups.map((g) => `<span>${long ? g.cps : g.taps}<meter aria-label="${g.from + 1}–${g.to} s" min="0" max="${peak}" value="${g.taps}"></meter>${long ? `<small>${g.to}s</small>` : ""}</span>`).join("")}</div>
      ${breakdown}
      ${btn("cps-retry", L("Test again", "再测一次"))}
      ${btn("cps-share", L("Challenge friends", "挑战好友"), "")}
      <p><small>${L("Link includes input, time and tap count.", "链接包含输入方式、时长和次数。")}</small><output id="cps-link"></output></p>`);
    // Do not forward the last burst of clicks to the new share/retry controls.
    for (const button of [$("#cps-retry"), $("#cps-share")]) {
      button.disabled = true;
      setTimeout(() => {
        button.disabled = false;
      }, 500);
    }
    $("#cps-retry").onclick = () => {
      count("rematch", "solo", "none");
      play();
    };
    const link =
      location.origin +
      location.pathname +
      "#cps/" +
      run.seconds +
      "/" +
      run.input +
      "/" +
      run.taps;
    const anchor = $("#cps-link");
    import("./score-card.js")
      .then(({ offerCard }) =>
        offerCard(anchor, link, L, {
          score: rate(run) + " CPS",
          title: L("Click speed test", "手速测试"),
          detail:
            names[run.input] +
            "  /  " +
            run.seconds +
            " s  /  " +
            run.taps +
            L(" taps", " 次"),
          prompt: L("Can you beat my pace?", "你能点得更快吗？"),
          file: "cps",
        }),
      )
      .catch(() => {}); // Keep text sharing available with an incomplete cache.
    $("#cps-share").onclick = () =>
      share(
        link,
        names[run.input] +
          " · " +
          run.seconds +
          " s · " +
          rate(run) +
          " CPS · Hugh Games",
        $("#cps-link"),
        true,
      );
  }
}
