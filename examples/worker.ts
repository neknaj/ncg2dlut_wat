import { loadRuntime } from "@neknaj/ncg2dlut-wat";

// Browser worker. Send the memory once and wait for "done" before reusing buffers.
self.onmessage = async ({ data }: MessageEvent<WebAssembly.Memory>) => {
  if (!(data.buffer instanceof SharedArrayBuffer)) throw new Error("Shared memory required");
  const runtime = await loadRuntime(data);
  runtime.next(1, 1, 0, 8, 17);
  self.postMessage("done");
};
