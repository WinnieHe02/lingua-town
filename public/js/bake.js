/* global Phaser */
// Static vector drawings (Phaser Graphics) are re-drawn from their command lists every frame,
// which is slow when a town has ~1,500 of them. "Baking" renders each one once into a canvas
// texture and replaces it with a plain image at the same position and depth: same look, a tiny
// fraction of the cost. Only use it for things that never change shape (they may still move,
// fade or be destroyed: the image supports that).

const C = { ARC: 0, BEGIN_PATH: 1, CLOSE_PATH: 2, FILL_RECT: 3, LINE_TO: 4, MOVE_TO: 5, LINE_STYLE: 6, FILL_STYLE: 7,
  FILL_PATH: 8, STROKE_PATH: 9, FILL_TRIANGLE: 10, STROKE_TRIANGLE: 11, LINE_FX_TO: 12, MOVE_FX_TO: 13, SAVE: 14,
  RESTORE: 15, TRANSLATE: 16, SCALE: 17, ROTATE: 18, GRADIENT_FILL_STYLE: 21, GRADIENT_LINE_STYLE: 22 };

/** The area a Graphics object draws into (from its command list), or null if it can't tell. */
function boundsOf(g) {
  const cmd = g.commandBuffer;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, line = 0;
  const add = (x, y, r = 0) => {
    if (x - r < minX) minX = x - r; if (y - r < minY) minY = y - r;
    if (x + r > maxX) maxX = x + r; if (y + r > maxY) maxY = y + r;
  };
  for (let i = 0; i < cmd.length;) {
    const op = cmd[i++];
    switch (op) {
      case C.ARC: add(cmd[i], cmd[i + 1], cmd[i + 2]); i += 7; break;
      case C.FILL_RECT: add(cmd[i], cmd[i + 1]); add(cmd[i] + cmd[i + 2], cmd[i + 1] + cmd[i + 3]); i += 4; break;
      case C.LINE_TO: case C.MOVE_TO: add(cmd[i], cmd[i + 1], line); i += 2; break;
      case C.LINE_FX_TO: case C.MOVE_FX_TO: add(cmd[i], cmd[i + 1], line); i += 5; break;
      case C.LINE_STYLE: line = cmd[i] / 2 + 1; i += 3; break;
      case C.FILL_STYLE: i += 2; break;
      case C.FILL_TRIANGLE: case C.STROKE_TRIANGLE: for (let k = 0; k < 6; k += 2) add(cmd[i + k], cmd[i + k + 1], line); i += 6; break;
      case C.BEGIN_PATH: case C.CLOSE_PATH: case C.FILL_PATH: case C.STROKE_PATH: case C.SAVE: case C.RESTORE: break;
      case C.GRADIENT_FILL_STYLE: i += 5; break;
      case C.GRADIENT_LINE_STYLE: i += 6; break;
      default: return null; // transforms or something unknown: leave this one alone
    }
  }
  return minX < Infinity ? { minX: Math.floor(minX - 2), minY: Math.floor(minY - 2), maxX: Math.ceil(maxX + 2), maxY: Math.ceil(maxY + 2) } : null;
}

let counter = 0;
const TILE = 2048; // keep every texture well under GPU size limits

/** Replace one Graphics with image(s); returns the new objects (or [g] if it was left as is). */
function bakeOne(scene, g) {
  if (!g.commandBuffer?.length || g.x !== 0 || g.y !== 0 || g.scrollFactorX !== 1) return [g];
  const b = boundsOf(g);
  if (!b) return [g];
  const cam = Phaser.GameObjects.Graphics.TargetCamera;
  cam.setScene(scene);
  const alpha = g.alpha, visible = g.visible;
  g.alpha = 1;
  const out = [];
  for (let x0 = b.minX; x0 < b.maxX; x0 += TILE) {
    for (let y0 = b.minY; y0 < b.maxY; y0 += TILE) {
      const w = Math.min(TILE, b.maxX - x0), h = Math.min(TILE, b.maxY - y0);
      if (w < 1 || h < 1) continue;
      const key = `baked-${counter++}`;
      const tex = scene.textures.createCanvas(key, w, h);
      cam.setViewport(0, 0, w, h);
      cam.scrollX = x0; cam.scrollY = y0;
      g.renderCanvas(scene.sys.game.renderer, g, cam, null, tex.getContext(), false);
      tex.refresh();
      out.push(scene.add.image(x0, y0, key).setOrigin(0).setDepth(g.depth).setAlpha(alpha).setVisible(visible));
    }
  }
  g.destroy();
  return out;
}

/** Bake a list of objects (non-Graphics are kept as they are). Returns the new list. */
export function bake(scene, objects) {
  return objects.flatMap(o => (o instanceof Phaser.GameObjects.Graphics ? bakeOne(scene, o) : [o]));
}

/** Bake every Graphics currently in the scene, except the ones listed in `keep`. */
export function bakeScene(scene, keep = new Set()) {
  const list = scene.children.list.filter(o => o instanceof Phaser.GameObjects.Graphics && !keep.has(o));
  for (const g of list) bakeOne(scene, g);
  return list.length;
}
