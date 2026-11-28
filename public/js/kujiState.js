// The Ichiban Kuji box as last seen from the server ({ round, left, box, total }), shared by the store's
// conversation backdrop (sceneArt.js) and the gacha & kuji panel (ui/gacha.js).
let board = null;
const listeners = new Set();
export const kujiBoard = () => board;
export function setKujiBoard(b) { board = b; listeners.forEach(fn => fn(b)); }
export const onKujiBoard = fn => listeners.add(fn);
