export const U = 0xaaaa;
export const R = 0xcccc;
export const D = 0xf0f0;
export const L = 0xff00;
export const HIGH = 0xffff;
export const LOW = 0;
export type Direction = 0 | 1 | 2 | 3;
export type Functions = Record<"up" | "right" | "down" | "left", number>;

interface LutExports {
  compose_lut(up: number, right: number, down: number, left: number): bigint;
  extract_function(lut: bigint, direction: Direction): number;
  replace_function(lut: bigint, direction: Direction, bits: number): bigint;
  lookup(lut: bigint, input: number): number;
  replace_output(lut: bigint, input: number, output: number): bigint;
}

export async function loadLut() {
  const { default: bytes } = await import("./generated/lut.js");
  const { instance } = await WebAssembly.instantiate(bytes);
  const wasm = instance.exports as unknown as LutExports;
  return {
    composeLut({ up = 0, right = 0, down = 0, left = 0 }: Partial<Functions>) {
      return BigInt.asUintN(64, wasm.compose_lut(up, right, down, left));
    },
    decomposeLut(lut: bigint): Functions {
      return {
        up: wasm.extract_function(lut, 0),
        right: wasm.extract_function(lut, 1),
        down: wasm.extract_function(lut, 2),
        left: wasm.extract_function(lut, 3),
      };
    },
    extractFunction: wasm.extract_function,
    replaceFunction(lut: bigint, direction: Direction, bits: number) {
      return BigInt.asUintN(64, wasm.replace_function(lut, direction, bits));
    },
    lookup: wasm.lookup,
    replaceOutput(lut: bigint, input: number, output: number) {
      return BigInt.asUintN(64, wasm.replace_output(lut, input, output));
    },
  };
}
