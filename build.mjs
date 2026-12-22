import { mkdir, readFile, writeFile } from "node:fs/promises";
import wabt from "wabt";

const compiler = await wabt();
await mkdir("dist", { recursive: true });
await mkdir("bindings/ts/generated", { recursive: true });

async function compile(name, source) {
  const module = compiler.parseWat(name, source, { threads: true, multi_memory: true });
  module.resolveNames();
  const { buffer } = module.toBinary({});
  module.destroy();
  if (!WebAssembly.validate(buffer)) throw new Error("Invalid module: " + name);
  await writeFile("dist/" + name + ".wasm", buffer);
  const code = "export default new Uint8Array([" + buffer.join(",") + "]);\n";
  await writeFile("bindings/ts/generated/" + name + ".ts", code);
}

for (const name of ["runtime", "lut", "transform", "edit", "checksum", "checksum-table", "codec", "binary"]) {
  const source = await readFile("src/" + name + ".wat", "utf8");
  await compile(name, source);
  if (source.includes("(memory 1)")) {
    await compile(name + ".shared", source.replace("(memory 1)", "(memory 1 65536 shared)"));
  }
}
