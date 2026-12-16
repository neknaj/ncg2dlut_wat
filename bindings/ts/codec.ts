import { shared } from "./runtime.js";

export async function loadChecksum(memory: WebAssembly.Memory) {
  const bytes = shared(memory)
    ? await import("./generated/checksum.shared.js")
    : await import("./generated/checksum.js");
  const { instance } = await WebAssembly.instantiate(bytes.default, { env: { memory } });
  const update = instance.exports.crc64_update as (previous: bigint, ptr: number, length: number) => bigint;
  return {
    crc64(ptr: number, length: number, previous = 0n) {
      if (!Number.isInteger(ptr) || !Number.isInteger(length) || ptr < 0 || length < 0 ||
          ptr > 0xffffffff || length > 0xffffffff || ptr + length > memory.buffer.byteLength) {
        throw new RangeError("Invalid checksum range");
      }
      return BigInt.asUintN(64, update(previous, ptr, length));
    },
  };
}

export async function loadCodec() {
  const { default: bytes } = await import("./generated/codec.js");
  const { instance } = await WebAssembly.instantiate(bytes);
  const check = instance.exports.valid_size as (bytes: bigint, w: bigint, h: bigint) => number;
  return {
    validSize(bytes: bigint, width: bigint, height: bigint) {
      return [bytes, width, height].every(n => BigInt.asUintN(64, n) === n)
        && Boolean(check(bytes, width, height));
    },
  };
}
