import { games } from "./catalog.js";
export function random(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
export function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function newMatch(mode, n, seed) {
  const order = shuffle(
    Array.from({ length: n }, (_, i) => i),
    random(seed),
  );
  const bye = mode === "cup" ? 2 ** Math.ceil(Math.log2(n)) - n : 0;
  return {
    mode,
    seed,
    score: Array(n).fill(0),
    queue:
      mode === "cup"
        ? order.slice(bye)
        : Array.from({ length: n }, (_, i) => i),
    waiting: order.slice(0, bye),
    champ: null,
    turn: 0,
  };
}
export function award(m, side) {
  const [a, b] = m.queue,
    w = side ? b : a,
    l = side ? a : b;
  m.turn++;
  if (side < 0) return;
  m.score[w]++;
  if (m.mode === "cup") {
    (m.advancers ??= []).push(w);
    m.queue.splice(0, 2);
    m.waiting.push(w);
    if (!m.queue.length) {
      m.queue = m.waiting;
      m.waiting = [];
    }
    if (m.queue.length === 1) m.champ = w;
  } else if (m.mode === "relay") {
    if (m.score[w] === Math.max(3, m.score.length - 1)) m.champ = w;
    else m.queue = [w, ...m.queue.slice(2), l];
  } else if (m.score[w] === 2) m.champ = w;
}
export function round(m, fixed, ids = games.map((g) => g[0])) {
  const id = fixed || shuffle(ids, random(m.seed))[m.turn % ids.length];
  const rng = random((m.seed ^ Math.imul(m.turn + 1, 2654435761)) >>> 0);
  const cue = 1300 + Math.floor(rng() * 2700),
    count = 3 + Math.floor(rng() * 5);
  const time = 2 + Math.floor(rng() * 4),
    target = 25 + Math.floor(rng() * 51);
  const values = shuffle([1, 2, 3, 4, 5, 6, 7, 8], rng);
  const duration =
    {
      flash: cue + 2200,
      reverse: cue + 2200,
      bank: cue + 650,
      echo: count * 420 + 3400,
      odd: 5600,
      match: 5600,
      guard: 6000,
      clock: time * 1000 + 2400,
      beat: 4800,
      dash: 7000,
    }[id] || 5000;
  return {
    id,
    cue,
    count,
    time,
    target,
    values,
    duration,
    p: [0, 1].map(() => ({
      points: 0,
      tap: null,
      shield: false,
      slot: -1,
      ...(id === "tug" && { bins: [0, 0, 0, 0, 0] }),
    })),
    tick: 0,
  };
}
export const dot = (t) => 100 - Math.abs(((t / 10) % 200) - 100);
// One beat at 100 BPM. Both markers meet at 300 ms, not at the slot boundary.
export function beatAt(t) {
  const offset = (t % 600) - 300;
  return {
    slot: Math.floor(t / 600),
    offset,
    hit: Math.abs(offset) <= 135,
    left: 50 - Math.abs(offset) / 6,
  };
}
export const lit = (r, i) => r.values[i] % 2 === 1;
export function advance(r, t) {
  if (r.id === "guard")
    while (r.tick < 6 && t >= (r.tick + 1) * 1000) {
      for (const p of r.p) if (p.shield === lit(r, r.tick)) p.points++;
      r.tick++;
    }
}
// Anchor the timed window to the frame that actually shows the signal.
// Keep the seeded game timeline (including bot moves) unchanged after that frame.
export function signalTime(r, origin, now, frame = false) {
  const t = now - origin;
  const clock = r.id === "clock" || r.id === "tug";
  if (!clock && r.id !== "flash" && r.id !== "reverse") return t;
  const cue = clock ? 0 : r.cue;
  if (r.shownAt == null) {
    if (t < cue) return t;
    if (!frame) return cue - 1; // still waiting: a reaction tap is a false start
    r.shownAt = now;
  }
  if (now < r.shownAt) return clock || t < 0 ? -1 : Math.min(t, cue - 1);
  return cue + (now - r.shownAt);
}
export function press(r, side, t) {
  if (t < 0 || t >= r.duration || r.end != null) return;
  advance(r, t);
  const p = r.p[side],
    slot = Math.floor(t / 700);
  if (p.tap !== null) return;
  switch (r.id) {
    case "flash":
    case "reverse":
      p.tap = t;
      p.points = t < r.cue ? -1 : 1;
      if (t < r.cue) r.end = 1 - side;
      else if (r.p[1 - side].tap != null) r.done = true;
      break;
    case "guard":
      p.shield = !p.shield;
      break;
    case "tug":
      p.bins[Math.floor(t / 1000)]++;
      p.points++;
      break;
    case "dash":
      p.points++;
      if (r.id === "dash" && p.points === 20) r.end = side;
      break;
    case "echo":
      if (t >= r.count * 420) p.points++;
      break;
    case "odd":
    case "match":
      if (p.slot !== slot) {
        p.slot = slot;
        p.points += lit(r, slot) ? 1 : -1;
      }
      break;
    case "beat": {
      const beat = beatAt(t);
      if (p.slot !== beat.slot) {
        p.slot = beat.slot;
        p.points += beat.hit ? 1 : -1;
        p.lastBeat = beat;
        p.hits = (p.hits || 0) + Number(beat.hit);
      }
      break;
    }
    default:
      p.tap = t;
      if (r.id === "stop")
        p.points = 1000 - Math.round(Math.abs(dot(t) - r.target) * 10);
      if (r.id === "bank") p.points = t < r.cue ? Math.floor(t) : 0;
      if (r.id === "clock") p.points = -Math.round(Math.abs(t - r.time * 1000));
      if (r.p.every((p) => p.tap !== null)) r.done = true;
  }
}
// Compare only human inputs, and only for games with comparable rounds.
export function deviceBest(r, solo, records) {
  const higher = r.id === "tug";
  const scores = [];
  for (const p of r.p.slice(0, solo ? 1 : 2)) {
    if (higher && p.points > 0) scores.push(p.points);
    if (p.tap == null) continue;
    if (["flash", "reverse"].includes(r.id) && p.tap >= r.cue)
      scores.push(Math.round(p.tap - r.cue));
    if (r.id === "clock") scores.push(Math.abs(p.points));
  }
  if (!scores.length) return false;
  const score = higher ? Math.max(...scores) : Math.min(...scores);
  const prev = records[r.id];
  if (prev != null && (higher ? score <= prev : score >= prev)) return false;
  records[r.id] = score;
  return true;
}
export function result(r) {
  if (r.end != null) return r.end;
  if (r.id === "flash" || r.id === "reverse") {
    const [a, b] = r.p.map((p) =>
      p.tap == null ? Infinity : Math.round(p.tap - r.cue),
    );
    return a === b ? -1 : a < b ? 0 : 1;
  }
  const [a, b] = r.p.map((p) =>
    r.id === "echo"
      ? -Math.abs(p.points - r.count)
      : r.id === "clock" && p.tap === null
        ? -Infinity
        : p.points,
  );
  return a === b ? -1 : a > b ? 0 : 1;
}
export function bot(r, seed) {
  const rng = random(seed),
    noise = () => rng() - 0.5;
  switch (r.id) {
    case "flash":
    case "reverse":
      return [r.cue + 260 + rng() * 260];
    case "tug":
    case "dash":
      return Array.from({ length: 35 }, (_, i) => 240 + i * 195 + noise() * 95);
    case "bank":
      return [1100 + rng() * 1650];
    case "clock":
      return [r.time * 1000 + noise() * 950];
    case "stop":
      return [r.target * 10 + noise() * 300];
    case "beat":
      return Array.from({ length: 8 }, (_, i) => i * 600 + 300 + noise() * 440);
    case "echo":
      return Array.from(
        { length: r.count + Math.round(noise() * 2) },
        (_, i) => r.count * 420 + 350 + i * 300,
      );
    case "guard": {
      let shield = false,
        actions = [];
      for (let i = 0; i < 6; i++)
        if (shield !== lit(r, i) && rng() < 0.78) {
          shield = !shield;
          actions.push(i * 1000 + 450);
        }
      return actions;
    }
    default:
      return r.values.flatMap((_, i) =>
        lit(r, i) === rng() < 0.83 ? [i * 700 + 360] : [],
      );
  }
}

// Date-only ISO strings and the v1 numeric seed always refer to UTC.
export function dailyStreak(days, today) {
  const completed = new Set(days);
  const cursor = new Date(today);
  if (!completed.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let length = 0;
  while (completed.has(cursor.toISOString().slice(0, 10))) {
    length++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return length;
}

export function recordDaily(data, match, today) {
  if (
    match.mode !== "daily" ||
    match.champ == null ||
    !match.started ||
    match.seed !== Number(today.replaceAll("-", ""))
  )
    return;
  if (!data.days.includes(today)) data.days.push(today);
  if (match.champ === 0 && data.lastDailyWin !== today) {
    data.dailyWins++;
    data.lastDailyWin = today;
  }
  // Keep the best score of the day, never replace a win with a later loss.
  const results = (data.dailyScores ??= {});
  const [you, cpu] = match.score;
  const previous = results[today];
  if (!previous || you - cpu > previous[0] - previous[1])
    results[today] = [you, cpu];
  for (const old of Object.keys(results).sort().slice(0, -7))
    delete results[old];
}

// Optional score suffix for the fixed UTC daily deck. Only terminal scores
// are meaningful. This is a friendly target, never a verified result.
export function readDailyTarget(hash) {
  const parts = /^#v1\/daily\/2\/(20\d{6})\/(2-[01]|[01]-2)$/.exec(hash);
  if (!parts) return null;
  const [, date, score] = parts;
  const iso = date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6);
  const time = Date.parse(iso);
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== iso
  )
    return null;
  return { seed: +date, target: score.split("-").map(Number) };
}

export function compareDaily(score, target) {
  return Math.sign(score[0] - score[1] - (target[0] - target[1]));
}
