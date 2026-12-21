export function readGoal(hash) {
  const match =
    /^#(?:widget\/)?cps\/(1|5|10|30|60)\/(mouse|right|touch|pen|space)\/([1-9]\d{0,5})$/.exec(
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

export function battleDuration(hash) {
  const match = /^#battle\/(1|5|10|30|60)$/.exec(hash);
  return match ? Number(match[1]) : null;
}

export function readHundred(hash) {
  const m = /^#hundred\/(mouse|right|touch|pen|space)\/([1-9]\d{0,8})$/.exec(
    hash,
  );
  return m ? { input: m[1], ms: Number(m[2]) } : null;
}

export function hundredRun(input = null) {
  return { input, start: null, taps: 0, splits: [] };
}

export function hundredHit(run, input, now) {
  if (
    run.taps >= 100 ||
    (run.input && run.input !== input) ||
    !Number.isFinite(now) ||
    (run.start !== null && now < run.start)
  )
    return false;
  run.start ??= now;
  run.input ??= input;
  run.taps++;
  if (run.taps % 25 === 0) run.splits.push(Math.round(now - run.start));
  return true;
}

const stamp = (ms) => (ms / 1000).toFixed(3) + " s";

export function installCps({ $, box, btn, L, count, share, data, save, keys }) {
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
  const sprint = $("#hundred-start");
  function loadGoal() {
    goal = readGoal(location.hash);
    const battle = battleDuration(location.hash);
    const hundred = readHundred(location.hash);
    goalText.hidden = !goal && !battle && !hundred;
    // Put the invitation above the unrelated timed controls, even on small screens.
    const duration = $("#cps-duration");
    if (hundred) duration.before(goalText, sprint);
    else if (sprint.nextElementSibling === duration) {
      duration.after(goalText);
      start.parentElement.after(sprint);
    }
    sprint.classList.toggle("dark", !!hundred);
    sprint.classList.toggle("btn", !!hundred);
    language.href =
      base +
      (goal ||
      battle ||
      hundred ||
      location.hash === "#hundred" ||
      location.hash === "#embed"
        ? location.hash
        : "");
    $("#battle").classList.toggle("dark", !!battle);
    start.classList.toggle("dark", !battle && !hundred);
    if (hundred) {
      const clear = document.createElement("button");
      clear.textContent = L("Clear target", "取消挑战");
      clear.onclick = reset;
      goalText.replaceChildren(
        L("100 presses · ", "100 次 · ") +
          names[hundred.input] +
          " · " +
          stamp(hundred.ms) +
          " · ",
        clear,
      );
      return;
    }
    if (battle) {
      choose(battle);
      goalText.textContent =
        L("2 player clicker battle · ", "双人手速赛 · ") + battle + " s";
    }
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
      if (
        readHundred(location.hash) ||
        ((goal || battleDuration(location.hash)) &&
          +b.dataset.seconds !== seconds)
      )
        reset();
      choose(+b.dataset.seconds);
    };
  $("#battle").disabled = false;
  $("#battle").onclick = () =>
    battleGame({ $, box, btn, L, count, share, keys }, seconds);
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
  for (const button of [sprint, $("#hundred-play")]) {
    button.disabled = false;
    button.onclick = () => play(true);
  }
  start.onclick = () => play();
  start.disabled = false;

  function play(hundred = false) {
    const target = hundred ? readHundred(location.hash) : goal;
    const run = hundred
      ? hundredRun(target?.input)
      : newRun(seconds, target?.input);
    count("setup", "solo", "none");
    box(`<strong id="cps-clock">${hundred ? "0" : seconds}.0 s</strong>
      <button id="cps-pad"><b>0</b><span>${L("Press to start", "按下开始")}</span></button>
      ${
        hundred
          ? `<progress id="hundred-bar" aria-label="${L("Presses", "次数")}" value="0" max="100"></progress><small>100 · ${target ? L("Beat ", "挑战 ") + stamp(target.ms) : L("First press starts the clock", "第一次按下开始计时")}</small>`
          : target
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
      $("#cps-retry").onclick = () => play(hundred);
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
        play(hundred);
      };
    }
    let lastTick = -1;
    function tick() {
      if (!active()) return cleanup();
      if (document.hidden) return cancel();
      if (hundred) {
        const tenths = Math.floor(
          Math.max(0, performance.now() - run.start) / 100,
        );
        if (tenths !== lastTick)
          timer.textContent = (tenths / 10).toFixed(1) + " s";
        lastTick = tenths;
        raf = requestAnimationFrame(tick);
        return;
      }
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
      if (!(hundred ? hundredHit : hit)(run, input, e.timeStamp)) return;
      if (hundred) {
        $("#hundred-bar").value = run.taps;
        if (run.taps === 100) {
          cleanup();
          finishHundred(run, target);
          return;
        }
      }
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
  function finishHundred(run, target) {
    count("complete", "solo", "none");
    const ms = run.splits.at(-1);
    const name = names[run.input];
    const title = L("100 clicks challenge", "100 次点击挑战");
    const valid = ms > 0 && ms < 1e9;
    const delta = target ? ms - target.ms : 0;
    const comparison =
      delta === 0
        ? L("Draw", "平局")
        : (delta < 0 ? L("Faster by ", "快了 ") : L("Slower by ", "慢了 ")) +
          stamp(Math.abs(delta));
    if (valid) {
      data.hundred ??= {};
      data.hundred[run.input] = Math.min(
        ms,
        Number(data.hundred[run.input]) || ms,
      );
      save();
    }
    box(`<small>${title} · ${name}</small>
      <h2 id="hundred-score">${stamp(ms)}</h2>
      ${valid && target ? `<strong id="hundred-diff">${stamp(target.ms)} · ${comparison}</strong>` : ""}
      ${valid ? `<p id="hundred-best">${L("Device best", "本机最佳")} · ${stamp(data.hundred[run.input])}</p>` : `<p>${L("Time out of range. Retry.", "计时超出范围，请重试。")}</p>`}
      <small>${L("Elapsed time at each checkpoint", "各节点累计用时")}</small>
      <div id="hundred-splits">${run.splits.map((t, i) => `<span>${(i + 1) * 25}<b>${stamp(t)}</b></span>`).join("")}</div>
      ${btn("hundred-retry", L("Race again", "再来一次"))}
      ${valid ? btn("hundred-share", L("Challenge friends", "挑战好友"), "") : ""}
      <p><output id="hundred-link"></output></p>`);
    for (const b of document.querySelectorAll(
      "#hundred-retry,#hundred-share",
    )) {
      b.disabled = true;
      setTimeout(() => {
        b.disabled = false;
      }, 500);
    }
    $("#hundred-retry").onclick = () => {
      count("rematch", "solo", "none");
      play(true);
    };
    if (!valid) return;
    const link =
      location.origin + location.pathname + "#hundred/" + run.input + "/" + ms;
    const output = $("#hundred-link");
    const prompt = L("Can you go faster?", "你能更快吗？");
    $("#hundred-share").onclick = () =>
      share(
        link,
        title + " · " + name + " · " + stamp(ms) + " · " + prompt,
        output,
        true,
      );
    import("./score-card.js")
      .then(({ offerCard }) =>
        offerCard(output, link, L, {
          title,
          score: stamp(ms),
          detail: name + " × 100",
          prompt,
          file: "hundred",
        }),
      )
      .catch(() => {});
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

// Both players see GO on the same frame, unlike solo tests which start on the
// first hit. Ignore events queued before that frame and at the deadline.
export function battleRound(seconds) {
  const runs = [newRun(seconds), newRun(seconds)];
  const ready = [false, false];
  let input = null,
    start = null;
  return {
    runs,
    ready,
    get input() {
      return input;
    },
    get start() {
      return start;
    },
    go(now) {
      if (start !== null || !ready.every(Boolean)) return;
      start = now;
      for (const run of runs) {
        run.input = input;
        run.start = now;
      }
    },
    press(side, kind, time) {
      if (input && input !== kind) return false;
      input = kind;
      if (start === null) {
        ready[side] = true;
        return false;
      }
      return hit(runs[side], kind, time);
    },
  };
}
function battleGame(ui, seconds) {
  const { $, box, btn, L, count, share, keys } = ui;
  const round = battleRound(seconds);
  const retry = () => battleGame(ui, seconds);
  count("setup", "duel", "none");
  box(`<strong id="battle-clock" tabindex="-1" aria-live="off">${seconds} s</strong>
  <progress id="battle-balance" aria-label="${L("P1 share of taps", "P1 点击占比")}" max="2" value="1"></progress>
  <div id="battle-pads">${[0, 1].map((i) => `<button type="button"><span>P${i + 1} · ${keys.name(i)}</span><b>0</b><small>${L("Ready?", "准备？")}</small></button>`).join("")}</div>
  <p id="battle-help" role="status">${L("Each press your key or tap your side to get ready.", "分别按自己的键或点触自己一侧准备。")}</p>`);
  const panel = $("#panel"),
    balance = $("#battle-balance"),
    area = $("#battle-pads"),
    pads = [...area.children],
    clock = $("#battle-clock"),
    help = $("#battle-help");
  const touches = [null, null];
  let countdown = null,
    frame;
  const active = () => panel.open && area.isConnected;
  const observer = new MutationObserver(() => {
    if (!active()) cleanup();
  });
  observer.observe(panel, { childList: true });
  const hidden = () => {
    if (document.hidden) interrupt();
  };
  function cleanup() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("blur", interrupt);
    document.removeEventListener("visibilitychange", hidden);
    panel.removeEventListener("keydown", keydown);
  }
  function interrupt() {
    cleanup();
    if (!active()) return;
    box(
      `<h2>${L("Race interrupted", "比赛中断")}</h2>${btn("battle-retry", L("Retry", "重开"))}`,
    );
    $("#battle-retry").onclick = retry;
  }
  function tick() {
    if (!active()) return cleanup();
    if (document.hidden) return interrupt();
    const now = performance.now();
    if (round.start === null) {
      const remaining = countdown - now;
      if (remaining <= 0) {
        round.go(now);
        area.classList.add("racing");
        help.textContent = L("GO! Tap now", "GO！快按");
        for (const p of pads) p.querySelector("small").textContent = "GO";
        count("start", "duel", "none");
      } else clock.textContent = Math.ceil(remaining / 1000);
    }
    if (round.start !== null) {
      const left = round.start + seconds * 1000 - now;
      if (left <= 0) {
        cleanup();
        finish();
        return;
      }
      const text = (Math.ceil(left / 100) / 10).toFixed(1) + " s";
      if (clock.textContent !== text) {
        clock.textContent = text;
        const elapsed = (now - round.start) / 1000;
        if (elapsed >= 0.5)
          pads.forEach((p, i) => {
            p.querySelector("small").textContent =
              rate({ seconds: elapsed, taps: round.runs[i].taps }) + " CPS";
          });
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function press(i, kind, time) {
    if (!active()) return;
    if (round.input && kind !== round.input) {
      if (countdown === null)
        help.textContent =
          round.input === "touch"
            ? L("Both use touch", "双方请用触屏")
            : L("Both use keys", "双方请用键盘");
      return;
    }
    if (round.press(i, kind, time)) {
      pads[i].querySelector("b").textContent = round.runs[i].taps;
      balance.max = round.runs[0].taps + round.runs[1].taps;
      balance.value = round.runs[0].taps;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pads[i].getAnimations().forEach((a) => a.cancel());
        pads[i].animate(
          [
            { boxShadow: "inset 0 0 0 7px #fff9" },
            { boxShadow: "inset 0 0 0 0 transparent" },
          ],
          { duration: 115 },
        );
      }
    } else if (countdown === null) {
      pads[i].querySelector("small").textContent = L("Ready ✓", "已准备 ✓");
      if (round.ready.every(Boolean)) {
        help.textContent = L("Wait for GO…", "等待 GO…");
        countdown = performance.now() + 2000;
        tick();
      } else
        help.textContent =
          L("Waiting for ", "等待 ") +
          "P" +
          (2 - i) +
          " · " +
          (kind === "touch" ? L("Touch", "触屏") : keys.name(1 - i));
    }
  }
  function keydown(e) {
    const side = keys.side(e.code);
    if (side < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) press(side, "key", e.timeStamp);
  }
  panel.addEventListener("keydown", keydown);
  window.addEventListener("blur", interrupt);
  document.addEventListener("visibilitychange", hidden);
  pads.forEach((pad, i) => {
    pad.oncontextmenu = (e) => e.preventDefault();
    pad.onpointerdown = (e) => {
      e.preventDefault();
      if (e.pointerType !== "touch") {
        if (!round.input)
          help.textContent = L(
            "Use a keyboard or multitouch screen",
            "请使用键盘或多点触屏",
          );
        return;
      }
      // The other player's touch is normally non-primary.
      if (touches[i] !== null) return;
      touches[i] = e.pointerId;
      press(i, "touch", e.timeStamp);
    };
    pad.onpointerup =
      pad.onpointercancel =
      pad.onlostpointercapture =
        (e) => {
          if (touches[i] === e.pointerId) touches[i] = null;
        };
  });
  clock.focus({ preventScroll: true });
  function finish() {
    const [a, b] = round.runs;
    const diff = a.taps - b.taps;
    const played = a.taps + b.taps > 0;
    if (played) count("complete", "duel", "none");
    const title = !played
      ? L("No taps", "无人点击")
      : !diff
        ? L("Draw", "平局")
        : (diff > 0 ? "P1" : "P2") +
          L(" wins by ", " 领先 ") +
          Math.abs(diff) +
          L(" taps", " 次");
    const [left, right] = round.runs.map(intervals);
    box(`<small>${seconds} s · ${round.input === "key" ? L("Keyboard", "键盘") : L("Touch", "触屏")}</small>
    <h2 id="battle-verdict">${title}</h2>
    <div class="battle-scores">${[a, b].map((run, i) => `<strong>P${i + 1} · ${run.taps}<br>${rate(run)} CPS</strong>`).join("")}</div>
    <p>${btn("battle-retry", L("Race again", "再比一次"))}${btn("battle-share", L("Share setup", "分享赛制"), "")}</p>
    <output id="battle-link"></output>
    <details id="battle-splits"><summary>${L("Tap counts by interval", "查看分段点击次数")}</summary>
    <table class="draw-table"><thead><tr><th>s</th><th>P1</th><th>P2</th></tr></thead><tbody>${left.map((g, i) => `<tr><td>${g.from}–${g.to}</td><td>${g.taps}</td><td>${right[i].taps}</td></tr>`).join("")}</tbody></table></details>`);
    const url = location.origin + location.pathname + "#battle/" + seconds;
    const label = L("2 player clicker battle", "双人手速赛");
    const anchor = $("#battle-link");
    for (const b of [$("#battle-share"), $("#battle-retry")]) {
      b.disabled = true;
      setTimeout(() => (b.disabled = false), 500);
    }
    $("#battle-share").onclick = () =>
      share(url, label + " · " + seconds + " s", anchor, true);
    $("#battle-retry").onclick = () => {
      count("rematch", "duel", "none");
      retry();
    };
    if (played)
      import("./score-card.js")
        .then(({ offerCard }) =>
          offerCard(anchor, url, L, {
            title: label,
            score: a.taps + " : " + b.taps,
            detail:
              seconds + " s  /  P1 " + rate(a) + "  /  P2 " + rate(b) + " CPS",
            prompt: L("Play on one screen", "扫码同屏对战"),
            file: "battle",
          }),
        )
        .catch(() => {});
  }
}
