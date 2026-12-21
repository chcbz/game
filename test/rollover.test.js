import test from "node:test";
import assert from "node:assert/strict";
import { tester, layout, presets } from "../public/rollover-rules.js";
import { pairs } from "../public/keys.js";

test("shared controls require both orders with a full release between tries", () => {
  for (const [id, [a, b]] of Object.entries(pairs)) {
    const t = tester(id);
    t.press(a);
    t.release(a);
    t.press(b);
    t.release(b);
    assert.equal(t.status.overlap, false);
    t.press(a);
    t.press(b);
    t.release(a);
    t.press(a);
    assert.equal(t.status.passed, false);
    assert.equal(t.status.forward, true);
    t.clear();
    t.press(b);
    t.press(a);
    assert.equal(t.status.passed, true);
  }
});
test("extra keys and repeats cannot satisfy an exact combination", () => {
  for (const id of ["move", "race", "six"]) {
    const t = tester(id);
    t.press("KeyQ");
    for (const k of presets[id]) {
      t.press(k);
      assert.equal(t.press(k), false);
    }
    t.release("KeyQ");
    assert.equal(t.status.passed, false);
    t.clear();
    for (const k of presets[id]) t.press(k);
    assert.ok(t.status.passed);
    assert.equal(t.status.peak, presets[id].length + 1);
  }
});
test("free test counts only supported physical positions and resets live state", () => {
  const t = tester("free");
  assert.equal(t.press("ControlLeft"), false);
  for (const k of layout.flat()) assert.ok(t.press(k));
  assert.equal(t.down.size, 43);
  t.clear();
  assert.equal(t.down.size, 0);
  assert.equal(t.status.peak, 43);
  assert.equal(t.status.passed, false);
});
