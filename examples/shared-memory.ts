import { loadRuntime } from "@neknaj/ncg2dlut-wat";

const memory = new WebAssembly.Memory({ initial: 1, maximum: 1, shared: true });
const runtime = await loadRuntime(memory);
new DataView(memory.buffer).setBigUint64(0, 0xffffffffffffffffn, true);
runtime.next(1, 1, 0, 8, 17);
if (new Uint8Array(memory.buffer)[21] !== 15) throw new Error("Unexpected output");
