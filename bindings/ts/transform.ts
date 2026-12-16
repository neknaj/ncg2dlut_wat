import type { Direction } from "./lut.js";

export const Transform = {
  identity: 0, rotate90: 1, rotate180: 2, rotate270: 3,
  flipX: 4, flipY: 5, transpose: 6, antiTranspose: 7,
} as const;
export type Transform = typeof Transform[keyof typeof Transform];

interface TransformExports {
  transform_direction(dir: Direction, t: Transform): Direction;
  transform_signals(bits: number, t: Transform): number;
  transform_lut(lut: bigint, t: Transform): bigint;
  inverse_transform(t: Transform): Transform;
  compose_transform(first: Transform, second: Transform): Transform;
}

export async function loadTransform() {
  const { default: bytes } = await import("./generated/transform.js");
  const { instance } = await WebAssembly.instantiate(bytes);
  const wasm = instance.exports as unknown as TransformExports;
  return {
    transformDirection: wasm.transform_direction,
    transformSignals: wasm.transform_signals,
    transformLut(lut: bigint, t: Transform) {
      return BigInt.asUintN(64, wasm.transform_lut(lut, t));
    },
    inverseTransform: wasm.inverse_transform,
    composeTransform: wasm.compose_transform,
  };
}
