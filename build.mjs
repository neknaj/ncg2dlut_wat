import { mkdir, readFile, writeFile } from "node:fs/promises";
import wabt from "wabt";

const source = await readFile("src/runtime.wat", "utf8");
const module = (await wabt()).parseWat("runtime.wat", source);
module.validate();
const { buffer } = module.toBinary({});
await mkdir("dist", { recursive: true });
await writeFile("dist/runtime.wasm", buffer);
await writeFile("src/bytes.ts", "export default new Uint8Array([" + buffer.join(",") + "]);\n");
