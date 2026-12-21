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
test("jump checks wait for release, isolate steps and allow missed combinations to be retried", async () => {
  const { jumpGuide, jumpSteps } = await import("../public/rollover-rules.js");
  const guide = jumpGuide();
  guide.press("KeyW");
  guide.clear();
  guide.release("KeyW");
  assert.equal(guide.index, 0);
  guide.press("KeyX");
  guide.press("KeyW");
  guide.release("KeyX");
  guide.release("KeyW");
  assert.equal(guide.index, 0);
  jumpSteps.forEach((keys, i) => {
    if (i === 3) return guide.skip();
    for (const key of keys) guide.press(key);
    assert.equal(guide.index, i);
    assert.equal(guide.status.passed, true);
    guide.skip();
    assert.equal(guide.index, i);
    for (const key of keys) guide.release(key);
  });
  assert.equal(guide.index, -1);
  assert.equal(guide.results[3], false);
  assert.equal(guide.press("Space"), false);
  guide.retry(3);
  for (const key of jumpSteps[3]) guide.press(key);
  for (const key of jumpSteps[3]) guide.release(key);
  assert.deepEqual(guide.results, Array(7).fill(true));
});
