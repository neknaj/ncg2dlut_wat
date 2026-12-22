import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadBinary, loadChecksum } from "@neknaj/ncg2dlut-wat";

for (const shared of [false, true]) {
  test("Single-memory fallback, shared=" + shared, async t => {
    const memory = new WebAssembly.Memory({ initial: 1, maximum: 1, shared });
    const validate = t.mock.method(WebAssembly, "validate", () => false);
    const { crc64 } = await loadChecksum(memory);
    new Uint8Array(memory.buffer).set(new TextEncoder().encode("123456789"));
    assert.equal(crc64(0, 9), 0x6c40df5f0b497347n);
    const { encode, decode } = await loadBinary(memory);
    const design = { width: 1, height: 1, luts: [0xaabbccddeeff0011n] };
    assert.deepEqual(decode(encode(design)), design);
    assert.equal(validate.mock.callCount(), 2);
  });

  test("CRC-64/ECMA-182 byte ranges, shared=" + shared, async () => {
    const memory = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
    const { crc64 } = await loadChecksum(memory);
    const data = new Uint8Array(memory.buffer);
    data.set(new TextEncoder().encode("123456789"));
    assert.equal(crc64(0, 9), 0x6c40df5f0b497347n);
    const modules = await Promise.all(["checksum", "checksum-table"].map(async name => {
      const suffix = shared ? ".shared.wasm" : ".wasm";
      const wasm = await readFile(new URL("../dist/" + name + suffix, import.meta.url));
      const { instance } = await WebAssembly.instantiate(wasm, { env: { memory } });
      return instance.exports.crc64_update;
    }));
    const [scalar, table] = modules;
    let seed = 0x2a914f07;
    for (let i = 0; i < data.length; i++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      data[i] = seed;
    }
    const before = data.slice();
    const check = (offset, n, previous) => {
      const expected = BigInt.asUintN(64, scalar(previous, offset, n));
      assert.equal(BigInt.asUintN(64, table(previous, offset, n)), expected);
      assert.equal(crc64(offset, n, previous), expected);
      const cut = n >>> 1;
      assert.equal(crc64(offset + cut, n - cut, crc64(offset, cut, previous)), expected);
    };
    for (let start = 0; start < 8; start++) {
      const previous = 0xfedcba9876543210n ^ BigInt(start);
      for (let n = 0; n < 40; n++) check(start, n, previous);
      for (const n of [63, 64, 65, 256, 2047, 2048, 4099, 8192]) check(start, n, previous);
    }
    for (let n = 0; n < 24; n++) check(data.length - n, n, 0n);
    check(0, data.length, 0n);
    assert.deepEqual(data, before);
    memory.grow(1);
    new Uint8Array(memory.buffer).set(before, 65536);
    check(65533, 65539, 0x8080808080808080n);
  });
}
