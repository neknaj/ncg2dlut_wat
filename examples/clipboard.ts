import { loadEdit, Transform } from "@neknaj/ncg2dlut-wat";

const memory = new WebAssembly.Memory({ initial: 1 });
const edit = await loadEdit(memory);
const clipboard = 8 * 8 * 8; // after an 8 × 8 grid
edit.fillRect(0, 8, 3, 2, 0x2222222200000000n);
edit.copyRect(0, 8, clipboard, 3, 3, 2);
edit.clearRect(0, 8, 3, 2); // omit for copy instead of cut
edit.transformRect(clipboard, 3, 0, 8, 3, 2, Transform.rotate90);
