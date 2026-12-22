import { shared } from "./runtime.js";

export interface Design {
  width: number;
  height: number;
  luts: bigint[];
}

// The table uses a private second memory. Keep the single-memory module
// available to hosts that only support the original Wasm memory model.
async function checksumBytes(useShared: boolean) {
  const table = useShared
    ? await import("./generated/checksum-table.shared.js")
    : await import("./generated/checksum-table.js");
  if (WebAssembly.validate(table.default)) return table;
  return useShared ? import("./generated/checksum.shared.js") : import("./generated/checksum.js");
}

/** Uses the first 64 + 8 * width * height bytes of memory as exclusive scratch. */
export async function loadBinary(memory: WebAssembly.Memory) {
  const useShared = shared(memory);
  const [binary, checksum, codec] = await Promise.all([
    useShared ? import("./generated/binary.shared.js") : import("./generated/binary.js"),
    checksumBytes(useShared),
    import("./generated/codec.js"),
  ]);
  const crc = await WebAssembly.instantiate(checksum.default, { env: { memory } });
  const size = await WebAssembly.instantiate(codec.default);
  const { instance } = await WebAssembly.instantiate(binary.default, {
    env: { memory }, checksum: crc.instance.exports, codec: size.instance.exports,
  });
  const seal = instance.exports.seal as (n: number, w: bigint, h: bigint) => number;
  const validate = instance.exports.validate as (n: number) => number;
  const errors = ["", "Invalid size", "Invalid magic", "Unsupported file format",
    "Invalid header", "CRC mismatch", "Unsupported circuit specification"];
  function scratch(n: number) {
    if (!Number.isSafeInteger(n) || n < 64 || n > memory.buffer.byteLength || n > 0xffffffff)
      throw new RangeError("Invalid size or insufficient scratch memory");
    return new Uint8Array(memory.buffer, 0, n);
  }
  // The caller owns [0, n). Use the same WAT codec for memory-backed boards.
  function validateInPlace(n: number) {
    scratch(n);
    const status = validate(n);
    if (status) throw new RangeError(errors[status]);
    const view = new DataView(memory.buffer);
    return {width: Number(view.getBigUint64(16, true)), height: Number(view.getBigUint64(24, true))};
  }
  function sealInPlace(width: number, height: number) {
    if (![width, height].every(n => Number.isSafeInteger(n) && n > 0))
      throw new RangeError("Invalid dimensions");
    const buf = scratch(64 + 8 * width * height);
    const status = seal(buf.length, BigInt(width), BigInt(height));
    if (status) throw new RangeError(errors[status]);
    return buf;
  }
  return {
    validateInPlace,
    sealInPlace,
    encode({ width, height, luts }: Design): Uint8Array<ArrayBuffer> {
      if (![width, height].every(n => Number.isSafeInteger(n) && n > 0) || width * height !== luts.length)
        throw new RangeError("Invalid dimensions");
      const buf = scratch(64 + 8 * luts.length);
      const view = new DataView(buf.buffer);
      for (let i = 0; i < luts.length; i++) {
        const value = luts[i];
        if (typeof value !== "bigint" || BigInt.asUintN(64, value) !== value)
          throw new RangeError("Invalid LUT");
        view.setBigUint64(64 + 8 * i, value, true);
      }
      return sealInPlace(width, height).slice();
    },
    decode(bytes: Uint8Array): Design {
      const buf = scratch(bytes.length);
      buf.set(bytes);
      const dimensions = validateInPlace(buf.length);
      const view = new DataView(buf.buffer);
      return {
        ...dimensions,
        luts: Array.from({ length: (buf.length - 64) / 8 }, (_, i) => view.getBigUint64(64 + 8 * i, true)),
      };
    },
  };
}

export async function loadChecksum(memory: WebAssembly.Memory) {
  const bytes = await checksumBytes(shared(memory));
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
