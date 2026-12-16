import assert from "node:assert/strict";
import test from "node:test";
import { createCircuit } from "../examples/circuit.ts";

test("all input combinations, held inputs and reset", async () => {
  const c = await createCircuit(1, 1);
  const sides = ["up", "right", "down", "left"];
  c.setLut(1, 1, 0xfedcba9876543210n);
  for (let mask = 0; mask < 16; mask++) {
    sides.forEach((side, i) => c.setInput(side, 1, Boolean(mask & (1 << i))));
    c.stepN(3);
    assert.equal(c.getState(1, 1), mask);
    sides.forEach((side, i) => assert.equal(c.getOutput(side, 1), Boolean(mask & (1 << i))));
  }
  c.reset();
  assert.equal(c.getState(1, 1), 0);
  c.step();
  assert.equal(c.getState(1, 1), 0);
  assert.equal(c.getLut(1, 1), 0xfedcba9876543210n);
});

test("one column per tick on a rectangular circuit", async () => {
  const c = await createCircuit(3, 2);
  for (let x = 1; x <= 3; x++) c.setLut(x, 2, 0x2222222200000000n);
  c.setInput("left", 2, true);
  c.step();
  c.setInput("left", 2, false);
  c.step();
  assert.equal(c.getOutput("right", 2), false);
  c.step();
  assert.equal(c.getOutput("right", 2), true);
  assert.equal(c.getOutput("right", 1), false);
  c.step();
  assert.equal(c.getOutput("right", 2), false);
});

test("reject invalid arguments", async () => {
  const c = await createCircuit(1, 1);
  await assert.rejects(createCircuit(0, 1), RangeError);
  await assert.rejects(createCircuit(65536, 65536), RangeError);
  assert.throws(() => c.setLut(1, 1, 1n << 64n), RangeError);
  assert.throws(() => c.setInput("left", 2, true), RangeError);
  assert.throws(() => c.stepN(-1), RangeError);
});
