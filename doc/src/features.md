# 機能から実装を探す

0.2.0 の TypeScript API は [bindings/ts/index.ts](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/index.ts) から公開している。必要なローダーを `@neknaj/ncg2dlut-wat` から読み込み、初期化時に一度 `await` する。返された関数を繰り返し使用できる。

## 操作とソースの対応

| 操作 | ローダー | 関数 | 実装 |
|---|---|---|---|
| 回路を1 tick進める | loadRuntime(memory) | next | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/runtime.ts) / [runtime.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/runtime.wat) |
| 4方向の16ビット関数を64ビットLUTにまとめる・分解する | loadLut() | composeLut / decomposeLut | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/lut.ts) / [lut.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/lut.wat) |
| 出力1方向の関数を読む・差し替える | loadLut() | extractFunction / replaceFunction | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/lut.ts) / [lut.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/lut.wat) |
| 入力1パターンの4ビット出力を読む・差し替える | loadLut() | lookup / replaceOutput | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/lut.ts) / [lut.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/lut.wat) |
| 方向・信号・セルを回転または反転する | loadTransform() | transformDirection / transformSignals / transformLut | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/transform.ts) / [transform.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/transform.wat) |
| 逆変換を求める・2つの変換を合成する | loadTransform() | inverseTransform / composeTransform | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/transform.ts) / [transform.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/transform.wat) |
| 矩形の配置と各セルの向きをまとめて変換する | loadEdit(memory) | transformRect | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/edit.ts) / [edit.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/edit.wat) と [transform.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/transform.wat) |
| 矩形を複製・塗りつぶし・消去する | loadEdit(memory) | copyRect / fillRect / clearRect | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/edit.ts) / [edit.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/edit.wat) |
| メモリ範囲の CRC-64/ECMA-182 を計算する | loadChecksum(memory) | crc64 | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/codec.ts) / [checksum.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/checksum.wat) |
| ファイル形式草案の寸法とバイト数を照合する | loadCodec() | validSize | [TS](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/bindings/ts/codec.ts) / [codec.wat](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/src/codec.wat) |

## 呼び出し側で組み立てる操作

- **連続実行と境界入出力**　[examples/circuit.ts](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/examples/circuit.ts) はメモリ配置、境界入力の保持、出力の読み取り、バッファ交換、リセットを扱う。共有メモリでは呼び出し側が Worker 間の更新順序を決める。
- **セル編集**　`replaceFunction` は指定した出力方向について16通りの入力すべてを更新する。`replaceOutput` は特定の入力について4方向の出力をまとめて更新する。どちらも戻り値を呼び出し側でセルに書き戻す。
- **切り取りと貼り付け**　[examples/clipboard.ts](https://github.com/neknaj/ncg2dlut_wat/blob/e52403d26c1182b75184ea3ea31d0bdf4971327a/examples/clipboard.ts) のように、別領域へのコピーと元の矩形の消去を組み合わせる。回転して貼る場合は `transformRect` を使う。コピー元と宛先が重なる場合は一時領域を挟む。
- **ファイルの保存と読み込み**　公開版 0.2.0 はサイズ検査と CRC 計算を提供する。開発版の loadBinary は bindings/ts/codec.ts と src/binary.wat でヘッダの読み書き、版の確認、CRC の照合を行う。ファイル入出力は呼び出し側で行う。[検査](validation.md) に処理の順序を示す。

引数の単位と書き込み範囲は [API 一覧](index.md)、Wasm の直接呼び出しは [モジュールとメモリ配置](architecture.md) を参照。
