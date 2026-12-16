import { shared } from "./runtime.js";
import type { Transform } from "./transform.js";

type Rect = [src: number, srcStride: number, dst: number, dstStride: number,
  width: number, height: number];
type Target = [dst: number, stride: number, width: number, height: number];

function checkRect(limit: number, [base, stride, width, height]: Target) {
  if (![base, stride, width, height].every(Number.isSafeInteger) ||
      base < 0 || base % 8 !== 0 || width < 1 || height < 1 ||
      stride < width || stride > 0xffffffff ||
      base + 8 * ((height - 1) * stride + width) > limit) {
    throw new RangeError("Invalid LUT rectangle");
  }
}

// Compare row intervals so disjoint selections in one grid remain valid.
function checkCopy(limit: number, rect: Rect, transpose: boolean) {
  const [src, ss, dst, ds, w, h] = rect;
  const dw = transpose ? h : w;
  const dh = transpose ? w : h;
  checkRect(limit, [src, ss, w, h]);
  checkRect(limit, [dst, ds, dw, dh]);
  let i = 0;
  let j = 0;
  while (i < h && j < dh) {
    const a = src + 8 * i * ss;
    const b = dst + 8 * j * ds;
    if (a + 8 * w <= b) i++;
    else if (b + 8 * dw <= a) j++;
    else throw new RangeError("Source and destination overlap");
  }
}

export async function loadEdit(memory: WebAssembly.Memory) {
  const bytes = shared(memory)
    ? await import("./generated/edit.shared.js")
    : await import("./generated/edit.js");
  const transform = await import("./generated/transform.js");
  const { instance: geometry } = await WebAssembly.instantiate(transform.default);
  const { instance } = await WebAssembly.instantiate(bytes.default, {
    env: { memory }, transform: geometry.exports,
  });
  const copy = instance.exports.copy_rect as (...args: Rect) => void;
  const apply = instance.exports.transform_rect as (...args: [...Rect, Transform]) => void;
  const fill = instance.exports.fill_rect as (...args: [...Target, bigint]) => void;

  function fillRect(dst: number, stride: number, width: number, height: number, lut: bigint) {
    checkRect(memory.buffer.byteLength, [dst, stride, width, height]);
    fill(dst, stride, width, height, lut);
  }

  return {
    copyRect(...rect: Rect) {
      checkCopy(memory.buffer.byteLength, rect, false);
      copy(...rect);
    },
    transformRect(src: number, ss: number, dst: number, ds: number,
                  width: number, height: number, t: Transform) {
      if (!Number.isInteger(t) || t < 0 || t > 7) throw new RangeError("Invalid transform");
      const rect: Rect = [src, ss, dst, ds, width, height];
      checkCopy(memory.buffer.byteLength, rect, t === 1 || t === 3 || t >= 6);
      apply(...rect, t);
    },
    fillRect,
    clearRect(...args: Target) { fillRect(...args, 0n); },
  };
}
