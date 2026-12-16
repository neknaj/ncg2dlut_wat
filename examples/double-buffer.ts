import { loadRuntime } from "@neknaj/ncg2dlut-wat";

const memory = new WebAssembly.Memory({ initial: 1 });
const runtime = await loadRuntime(memory);
const luts = new DataView(memory.buffer, 0, 16);
for (const offset of [0, 8]) luts.setBigUint64(offset, 0x2222222200000000n, true);

let current = new Uint8Array(memory.buffer, 16, 12);
let next = new Uint8Array(memory.buffer, 28, 12);
for (let tick = 0; tick < 3; tick++) {
  current[4] = tick === 0 ? 2 : 0;
  runtime.next(2, 1, 0, current.byteOffset, next.byteOffset);
  [current, next] = [next, current];
  if (current[6] !== (tick === 1 ? 2 : 0)) throw new Error("Pulse timing mismatch");
}
