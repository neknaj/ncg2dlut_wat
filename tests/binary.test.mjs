import test from "node:test";
import assert from "node:assert/strict";
import { loadBinary, loadChecksum, loadRuntime } from "@neknaj/ncg2dlut-wat";

for (const shared of [false, true]) {
  test("NCG2DLUT 0.1.0 binary, shared=" + shared, async () => {
    const memory = new WebAssembly.Memory({ initial: 1, maximum: 1, shared });
    const { encode, decode, validateInPlace, sealInPlace } = await loadBinary(memory);
    const { crc64 } = await loadChecksum(memory);
    const grid = { width: 2, height: 2, luts: [0n, 1n, 1n << 63n, 0x0123456789abcdefn] };
    const bytes = encode(grid);
    assert.deepEqual(validateInPlace(bytes.length), {width:2,height:2});
    assert.throws(() => validateInPlace(64.5),RangeError);
    const data = new Uint8Array(memory.buffer);
    data[64] ^= 1;
    assert.throws(() => validateInPlace(bytes.length), /CRC/);
    data[64] ^= 1;
    assert.deepEqual(sealInPlace(2,2),bytes);
    const runtime = await loadRuntime(memory);
    assert.equal(runtime.indexLuts(64,96,4),3);
    assert.deepEqual(data.slice(96,100), Uint8Array.of(0,1,1,1));
    assert.throws(() => runtime.indexLuts(64,72,4),RangeError);
    assert.throws(() => runtime.indexLuts(64,96,0),RangeError);
    assert.equal(new DataView(bytes.buffer).getBigUint64(32, true), 0x654d895d268820c8n);
    assert.deepEqual(decode(bytes), grid);
    const large = { width: 128, height: 32, luts: Array(4096).fill(0xffffffffffffffffn) };
    assert.deepEqual(decode(encode(large)), large);
    assert.deepEqual(decode(bytes), grid);
    assert.throws(() => encode({ ...grid, luts: [1n << 64n, 0n, 0n, 0n] }), RangeError);
    assert.throws(() => decode(new Uint8Array(65537)), RangeError);
    assert.throws(() => decode(bytes.slice(0, 95)), RangeError);
    for (const i of [0, 10, 16, 24, 32, 40, 44, 63, 64, 95]) {
      const bad = bytes.slice();
      bad[i] ^= 1;
      assert.throws(() => decode(bad), RangeError);
    }
    function reseal(i) {
      const changed = bytes.slice();
      changed[i] ^= 1;
      changed.fill(0, 32, 40);
      new Uint8Array(memory.buffer).set(changed);
      new DataView(changed.buffer).setBigUint64(32, crc64(0, changed.length), true);
      return changed;
    }
    for (const i of [8, 12]) assert.deepEqual(decode(reseal(i)), grid);
    for (const i of [10, 14, 44]) assert.throws(() => decode(reseal(i)), RangeError);
  });
}
