# ncg2dlut_wat

ncg2dlut の同期更新コアを WebAssembly Text Format（WAT）で実装するリポジトリ。

対象仕様は [ncg2dlut_spec v0.1.0](https://github.com/neknaj/ncg2dlut_spec/blob/v0.1.0/README.md)。

# TypeScript から回路を実行する

```sh
npm install @neknaj/ncg2dlut-wat
```

ES モジュールに Wasm が同梱される。ブラウザや Node.js で `createRuntime()` を一度呼び出すと、同じランタイムから複数の独立した回路を作れる。

```ts
import { createRuntime } from "@neknaj/ncg2dlut-wat";

const runtime = await createRuntime();
const circuit = runtime.createCircuit(2, 1);
const wire = 0x2222222200000000n;
circuit.setLut(1, 1, wire);
circuit.setLut(2, 1, wire);
circuit.setInput("left", 1, true);
circuit.step();
circuit.setInput("left", 1, false);
circuit.step();
console.log(circuit.getOutput("right", 1)); // true
```

- 幅と高さ、座標、辺の端子番号は 1 以上の整数。上辺と下辺は左から、左辺と右辺は上から数える。辺の名前は `up`、`right`、`down`、`left`。
- `setLut(x, y, lut)` と `getLut(x, y)` は符号なし 64 ビットの値を bigint で扱う。初期値は 0n。設定変更は次の更新から効く。
- `getState(x, y)` は現在の 4 ビット出力を number で返す。初期出力は 0。
- `setInput` で設定した入力は次の変更まで保持される。`stepN(n)` は同期的に n 回更新する。0 回なら状態を維持する。
- `reset()` は LUT を保持し、内部出力と外部入力をすべて LOW に戻す。

生の Wasm は `@neknaj/ncg2dlut-wat/runtime.wasm` から参照できる。

## 利用・実装ガイド

[目次](doc/src/SUMMARY.md) から利用手順案と実装設計を参照できる。mdBook 0.5.4 を使い、リポジトリ直下で `mdbook build doc` を実行すると `doc/book/` に HTML が生成される。`mdbook serve doc` でローカルプレビューを起動できる。
