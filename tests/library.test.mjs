import assert from "node:assert/strict";
import test from "node:test";
import { loadRuntime, loadLut, loadTransform, loadEdit, loadChecksum, loadCodec,
  U, L, D, HIGH, Transform } from "@neknaj/ncg2dlut-wat";

const lut = await loadLut();
const transform = await loadTransform();
const asymmetric = lut.composeLut({ up: ~D, down: U, left: HIGH });

test("all signed and unsigned bit positions round-trip", () => {
  assert.equal(asymmetric, 0xc8c8d9d9c8c8d9d9n);
  assert.equal(lut.composeLut({ right: U | L, down: U | L }), 0x6666666660606060n);
  for (let i = 0; i < 64; i++) {
    const single = 1n << BigInt(i);
    assert.equal(lut.composeLut(lut.decomposeLut(single)), single);
    assert.equal(lut.replaceFunction(0n, i % 4, 1 << (i >> 2)), single);
    assert.equal(lut.replaceOutput(0n, i >> 2, 1 << (i % 4)), single);
  }
});

test("every LUT bit follows its input row and its output direction", () => {
  for (const t of Object.values(Transform)) {
    for (let bit = 0; bit < 64; bit++) {
      const row = transform.transformSignals(bit >> 2, t);
      const dir = transform.transformDirection(bit & 3, t);
      const expected = 1n << BigInt(row * 4 + dir);
      const input = 1n << BigInt(bit);
      assert.equal(transform.transformLut(input, t), expected);
      assert.equal(transform.transformLut(BigInt.asUintN(64, ~input), t), BigInt.asUintN(64, ~expected));
    }
  }
});

test("all eight symmetries commute with lookup and compose in order", () => {
  for (const t of Object.values(Transform)) {
    const rotated = transform.transformLut(asymmetric, t);
    assert.equal(transform.transformLut(rotated, transform.inverseTransform(t)), asymmetric);
    for (let i = 0; i < 16; i++) {
      assert.equal(lut.lookup(rotated, transform.transformSignals(i, t)),
        transform.transformSignals(lut.lookup(asymmetric, i), t));
    }
    for (const second of Object.values(Transform)) {
      for (let dir = 0; dir < 4; dir++) {
        assert.equal(transform.transformDirection(dir, transform.composeTransform(t, second)),
          transform.transformDirection(transform.transformDirection(dir, t), second));
      }
    }
  }
});

for (const shared of [false, true]) {
  test("caller-owned memory, shared=" + shared, async () => {
    const memory = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
    const runtime = await loadRuntime(memory);
    const edit = await loadEdit(memory);
    const data = new Uint8Array(memory.buffer);
    const words = new BigUint64Array(memory.buffer);
    words[1] = asymmetric;
    data.fill(255, 32, 41);
    const before = data.slice();
    for (const args of [
      [0, 1, 8, 16, 32], [1, 0, 8, 16, 32], [1.5, 1, 8, 16, 32],
      [1, 1, 8, 15, 32], [1, 1, 8, 32, 15], [1, 1, 8, 16, 24],
      [1, 1, 8, 16, 65528], [1, 1, 2 ** 32, 16, 32],
    ]) assert.throws(() => runtime.next(...args), RangeError);
    assert.deepEqual(data, before);
    runtime.next(1, 1, 8, 16, 32);
    before[36] = 9;
    assert.deepEqual(data, before);
    edit.fillRect(64, 4, 2, 3, asymmetric);
    edit.copyRect(64, 4, 80, 4, 2, 3);
    assert.equal(words[19], asymmetric);
    const original = data.slice();
    assert.throws(() => edit.transformRect(64, 4, 80, 4, 2, 3, 1), RangeError);
    assert.throws(() => edit.copyRect(64, 4, 96, 4, 2, 3), RangeError);
    assert.deepEqual(data, original);
    edit.transformRect(64, 4, 256, 3, 2, 3, 1);
    assert.deepEqual(data.slice(0, 256), original.slice(0, 256));
    assert.equal(words[37], transform.transformLut(asymmetric, 1));
    edit.clearRect(256, 3, 3, 2);
    assert.equal(words[37], 0n);
    const { crc64 } = await loadChecksum(memory);
    data.set(new TextEncoder().encode("123456789"));
    assert.equal(crc64(4, 5, crc64(0, 4)), 0x6c40df5f0b497347n);
  });
}

test("draft format size checks", async () => {
  const { validSize } = await loadCodec();
  assert.equal(validSize(72n, 1n, 1n), true);
  assert.equal(validSize(72n, (1n << 64n) + 1n, 1n), false);
  assert.equal(validSize(64n, 0n, 1n), false);
  assert.equal(validSize(73n, 1n, 1n), false);
});
