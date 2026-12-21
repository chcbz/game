import { pairs } from "./keys.js";

export const presets = {
  move: ["KeyW", "KeyD", "Space"],
  race: ["KeyW", "KeyD", "ArrowUp", "ArrowLeft"],
  six: ["KeyA", "KeyS", "KeyD", "KeyJ", "KeyK", "KeyL"],
  ...pairs,
  free: [],
};
const rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
export const layout = [
  ...rows.map((row) =>
    Array.from(row, (k) => (/\d/.test(k) ? "Digit" : "Key") + k),
  ),
  [
    "ShiftLeft",
    "Space",
    "ArrowLeft",
    "ArrowUp",
    "ArrowDown",
    "ArrowRight",
    "ShiftRight",
  ],
];
const supported = new Set(layout.flat());
export const label = (code) =>
  ({
    ShiftLeft: "L⇧",
    ShiftRight: "R⇧",
    Space: "Space",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
  })[code] || code.at(-1);

// Keep only the currently depressed set and aggregate checks, never a typed sequence.
export function tester(id) {
  const target = presets[id];
  const down = new Set();
  let peak = 0,
    overlap = false,
    forward = false,
    reverse = false,
    clean = true;
  return {
    down,
    clear() {
      down.clear();
      clean = true;
    },
    release(code) {
      down.delete(code);
      if (!down.size) clean = true;
    },
    press(code) {
      if (!supported.has(code) || down.has(code)) return false;
      down.add(code);
      peak = Math.max(peak, down.size);
      if (!target.includes(code)) clean = false;
      if (clean && target.length && down.size === target.length) {
        overlap = true;
        if (target.length === 2) {
          if (code === target[1]) forward = true;
          else reverse = true;
        }
        clean = false;
      }
      return true;
    },
    get status() {
      return {
        peak,
        overlap,
        forward,
        reverse,
        passed: target.length === 2 ? forward && reverse : overlap,
      };
    },
  };
}
