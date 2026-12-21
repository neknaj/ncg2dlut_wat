export interface Runtime {
  indexLuts(luts: number, dest: number, count: number): number;
  next(width: number, height: number, luts: number, current: number, next: number): void;
}

export function shared(memory: WebAssembly.Memory) {
  return typeof SharedArrayBuffer !== "undefined" && memory.buffer instanceof SharedArrayBuffer;
}

export async function loadRuntime(memory: WebAssembly.Memory): Promise<Runtime> {
  const bytes = shared(memory)
    ? await import("./generated/runtime.shared.js")
    : await import("./generated/runtime.js");
  const { instance } = await WebAssembly.instantiate(bytes.default, { env: { memory } });
  const step = instance.exports.next as Runtime["next"];
  const index = instance.exports.index_luts as Runtime["indexLuts"];
  return {
    indexLuts(luts, dest, count) {
      const limit = memory.buffer.byteLength;
      if (![luts, dest, count].every(Number.isSafeInteger) || luts < 0 || dest < 0 || count < 1 ||
          luts + 8 * count > limit || dest + count > limit ||
          (luts < dest + count && dest < luts + 8 * count)) {
        throw new RangeError("Invalid LUT index buffers");
      }
      return index(luts, dest, count);
    },
    next(width, height, luts, current, next) {
      const limit = memory.buffer.byteLength;
      const size = (width + 2) * (height + 2);
      const end = luts + 8 * width * height;
      if (![width, height, luts, current, next].every(Number.isSafeInteger) ||
          width < 1 || height < 1 || luts < 0 || current < 0 || next < 0 ||
          end > limit || current + size > limit || next + size > limit ||
          (luts < current + size && current < end) ||
          (luts < next + size && next < end) ||
          Math.abs(current - next) < size) {
        throw new RangeError("Invalid circuit dimensions or buffer layout");
      }
      step(width, height, luts, current, next);
    },
  };
}
