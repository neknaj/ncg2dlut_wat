# ncg2dlut_wat

[動作仕様 v0.1.0](https://github.com/neknaj/ncg2dlut_spec/blob/v0.1.0/README.md) に対応する WAT ライブラリ。0.2.0 ではホストがメモリと回路状態を所有する。

```ts
import { loadRuntime, loadLut, U, L } from "@neknaj/ncg2dlut-wat";

const memory = new WebAssembly.Memory({ initial: 1 });
const runtime = await loadRuntime(memory);
const { composeLut } = await loadLut();
const lut = composeLut({ right: U | L, down: U | L });
new DataView(memory.buffer).setBigUint64(0, lut, true);
runtime.next(1, 1, 0, 8, 17);
```

0.1.0 の createRuntime / createCircuit を使っていた場合は、同梱の examples/circuit.ts を参照する。TS の next は寸法、メモリ範囲、領域の重複を検査し、違反時には書き込み前に RangeError を送出する。生の runtime.wasm は next と互換用 step を公開し、これらの検査は呼び出し元が行う。

Node.js 24 で `npm ci` と `npm test` を実行する。`mdbook build doc` で [API とサンプル](doc/src/SUMMARY.md) を HTML にまとめる。

大規模回路では先頭64バイトをヘッダーに割り当て、続く LUT 領域を実行用メモリとして共用できる。`loadBinary(memory)` の `validateInPlace(n)` は先頭 n バイトを検査し、幅と高さを返す。`sealInPlace(w, h)` はヘッダーと CRC を更新し、同じメモリのビューを返す。`runtime.indexLuts(luts, dest, count)` は非零 LUT を1、空セルを0として dest に1バイトずつ書き込み、非零セル数を返す。
