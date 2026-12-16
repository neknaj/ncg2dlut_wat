export interface Runtime {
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
  return {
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
