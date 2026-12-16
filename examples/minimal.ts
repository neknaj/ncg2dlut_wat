import { loadRuntime, loadLut, U, L } from "@neknaj/ncg2dlut-wat";

const memory = new WebAssembly.Memory({ initial: 1 });
const runtime = await loadRuntime(memory);
const { composeLut } = await loadLut();
const lut = composeLut({ right: U | L, down: U | L });
new DataView(memory.buffer).setBigUint64(0, lut, true);

// A 1 × 1 circuit uses a 3 × 3 state buffer including the border.
const current = new Uint8Array(memory.buffer, 8, 9);
const next = new Uint8Array(memory.buffer, 17, 9);
current[1] = 4;
runtime.next(1, 1, 0, current.byteOffset, next.byteOffset);
if (next[4] !== 6) throw new Error("Expected right and down");
