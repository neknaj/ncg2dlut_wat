# TypeScript からの利用

0.2.0 では呼び出し元が WebAssembly.Memory を確保し、各ローダーに渡す。ローダーは対応する Wasm を選び、関数を返す。共有メモリには maximum を指定する。ブラウザで Worker と共有する場合はクロスオリジン分離が必要である。

## 1 セルの OR

```ts
{{#include ../../examples/minimal.ts}}
```

## ダブルバッファ

```ts
{{#include ../../examples/double-buffer.ts}}
```

## 切り取りと回転貼り付け

```ts
{{#include ../../examples/clipboard.ts}}
```

## 共有メモリ

```ts
{{#include ../../examples/shared-memory.ts}}
```

### Worker 側

送信側は計算が完了するまで入力と出力バッファの変更を止め、完了通知を受けてから結果を読む。

```ts
{{#include ../../examples/worker.ts}}
```

## 回路管理のサンプル

0.1.0 の createCircuit に相当する処理をアプリケーション側で実装する例である。

```ts
{{#include ../../examples/circuit.ts}}
```
