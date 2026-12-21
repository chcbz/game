// Only a preset ID is saved. No key history, layout lookup or server calls.
export const pairs = {
  AL: ["KeyA", "KeyL"],
  FJ: ["KeyF", "KeyJ"],
  QP: ["KeyQ", "KeyP"],
  ZM: ["KeyZ", "KeyM"],
  arrows: ["ArrowLeft", "ArrowRight"],
  split: ["KeyW", "ArrowUp"],
};
function labels(id) {
  const arrows = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑" };
  return pairs[id].map((code) => arrows[code] || code.slice(3));
}
export function controls(L, storageKey) {
  let id = "AL";
  try {
    const saved = localStorage.getItem(storageKey);
    if (Object.hasOwn(pairs, saved)) id = saved;
  } catch {}
  function refresh() {
    const keys = labels(id);
    document
      .querySelectorAll(".hint kbd")
      .forEach((el, i) => (el.textContent = keys[i]));
    for (const el of document.querySelectorAll("[data-key-side]"))
      el.textContent = keys[el.dataset.keySide];
  }
  refresh();
  function open() {
    if (document.querySelector("#key-dialog")) return;
    const box = document.createElement("dialog");
    box.id = "key-dialog";
    box.setAttribute("aria-labelledby", "key-title");
    box.innerHTML = `<div class="room">
    <button class="exit" aria-label="${L("Cancel", "取消")}">×</button>
    <h2 id="key-title">${L("Two-key test", "双键同按测试")}</h2>
    <p>${L("Pick a pair. Hold the first key and press the second. Try the other way around too. Letters use QWERTY positions.", "选一组键，按住第一个再按第二个，也试试反过来。字母按标准 QWERTY 键位。")}</p>
    <div class="key-options">${Object.keys(pairs)
      .map(
        (key) =>
          `<button data-pair="${key}">${labels(key).join(" + ")}</button>`,
      )
      .join("")}</div>
    <div class="pair"><b></b><b></b></div>
    <output aria-live="polite"></output>
    <button id="apply-keys" class="btn dark">${L("Use these keys", "使用这组键")}</button>
    <small>${L("For arena games on this device only. A + L restores defaults.", "仅用于本机擂台游戏。选择 A + L 恢复默认。")}</small></div>`;
    document.body.append(box);
    let selected, tested;
    const buttons = box.querySelectorAll("[data-pair]");
    const pads = box.querySelectorAll(".pair b");
    const down = new Set();
    function paint() {
      const names = labels(selected);
      pads.forEach((pad, i) => {
        pad.textContent = names[i] + (down.has(i) ? " ✓" : "");
        pad.classList.toggle("pressed", down.has(i));
      });
      if (down.size === 2) tested = true;
      box.querySelector("output").textContent =
        down.size === 2
          ? L("Both keys down!", "两键同时按下！")
          : tested
            ? L("Both detected together ✓", "已识别双键同按 ✓")
            : down.size === 1
              ? L("Hold it and press the other key", "按住不放，再按另一个键")
              : L("Waiting for both keys", "等待两键同时按下");
    }
    const clear = () => {
      down.clear();
      paint();
    };
    function select(pair) {
      selected = pair;
      tested = false;
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.pair === pair)),
      );
      clear();
    }
    buttons.forEach((b) => (b.onclick = () => select(b.dataset.pair)));
    select(id);
    box.onkeydown = (e) => {
      const side = pairs[selected].indexOf(e.code);
      if (side < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat) return;
      down.add(side);
      paint();
    };
    box.onkeyup = (e) => {
      if (down.delete(pairs[selected].indexOf(e.code))) paint();
    };
    window.addEventListener("blur", clear);
    box.querySelector(".exit").onclick = () => box.close();
    box.querySelector("#apply-keys").onclick = () => {
      id = selected;
      try {
        localStorage.setItem(storageKey, id);
      } catch {}
      refresh();
      box.close();
    };
    box.onclose = () => {
      window.removeEventListener("blur", clear);
      box.remove();
    };
    box.showModal();
    box.querySelector('[aria-pressed="true"]').focus();
  }
  return {
    open,
    side: (code) => pairs[id].indexOf(code),
    name: (i) => labels(id)[i],
  };
}
