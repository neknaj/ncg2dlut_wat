# ncg2dlut_wat 0.2.0

[機能から実装を探す](features.md) · [TypeScript の使用例](usage.md) · [npm パッケージ](https://www.npmjs.com/package/@neknaj/ncg2dlut-wat/v/0.2.0)

[動作仕様 v0.1.0](https://github.com/neknaj/ncg2dlut_spec/blob/v0.1.0/README.md) に基づく。API はメモリ上のバイトアドレスを受け取る。回路の保持、実行制御、バッファ交換はホストが行う。

## API

| ローダー | 操作 | 書き込み先 |
|---|---|---|
| loadRuntime(memory) | next(width, height, lut, curr, next) | next の内部セル |
| loadLut() | composeLut、decomposeLut、extractFunction、replaceFunction、lookup、replaceOutput | 戻り値のみ |
| loadTransform() | transformDirection、transformSignals、transformLut、composeTransform、inverseTransform | 戻り値のみ |
| loadEdit(memory) | copyRect、transformRect、fillRect、clearRect | 指定した宛先 |
| loadChecksum(memory) | crc64(ptr, length, previous = 0n) | 戻り値のみ |
| loadCodec() | validSize(bytes, width, height) | 戻り値のみ |

### LUT と方向

方向番号は上・右・下・左の順に 0〜3。lookup の入力と replaceOutput の出力は 0〜15。各出力の論理関数は下位 16 ビットを使う。U、R、D、L は入力の真理値表で、HIGH は 0xffff、LOW は 0。composeLut で省略した方向は LOW になる。

Transform の番号は 0 から順に恒等、時計回り 90・180・270 度、左右反転、上下反転、主対角線反転、副対角線反転。composeTransform(a,b) は a の後に b を適用する。

### 矩形操作

copyRect(src, srcStride, dst, dstStride, width, height) の先頭アドレスは 8 バイト単位に整列させる。stride はセル数で指定する。transformRect は末尾に変換番号を取る。90・270 度と対角線反転では宛先の幅と高さが入れ替わる。TypeScript 版は重複とメモリ範囲を検査し、違反時は書き込み前に RangeError を送出する。生の Wasm ではホストがこれらの前提を保証する。いずれも回路内の論理的な選択範囲はホストが検査する。

clearRect(dst,stride,width,height) は範囲をゼロで埋める。fillRect は最後に bigint の LUT を指定する。

### 回路ファイル

公開版 0.2.0 の validSize はファイル長と寸法の整合性だけを検査する。

開発版の `loadBinary(memory)` は形式 0.1.0 の読み書きに対応する。先頭からファイル長分のメモリを作業用に上書きするため、回路の実行用とは別のメモリを渡す。1 ページで最大 8184 セルを扱える。共有メモリの排他制御は呼び出し側が行う。

```ts
import { loadBinary } from "@neknaj/ncg2dlut-wat";
const binary = await loadBinary(new WebAssembly.Memory({ initial: 1 }));
const bytes = binary.encode({ width: 1, height: 1, luts: [0n] });
const design = binary.decode(bytes);
```

戻り値は作業用メモリと独立している。検査や容量の制約に違反すると RangeError を送出する。詳細は[ファイルの検査](validation.md)を参照。
