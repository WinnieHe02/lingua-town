/* global Phaser */
// What's inside each building: shelves full of jars and cups, wall lamps, string lights, glass
// display cases, plants, chalkboards and furniture, drawn in the isometric style of the town.
// Positions are in map units relative to the building's corner (r = b.x, t = b.y). The inside
// runs from 14 to b.w - 14 / b.h - 14; the counter sits at y 110–136 and the door is bottom-centre.
import {
  iso, isoDepth, P, poly, flat, box, longBox, cylinder, shade, num, INK, WALL, BACK_H,
} from "./isoKit.js";
import { counterOf } from "/shared/world.js";
import { placeById } from "/shared/places.js";

// ---------------------------------------------------------------- tiny sprites (screen space)
// Each draws a small object standing on point p (its base), into Graphics g.
const SPRITES = {
  jar(g, p, c) {
    g.fillStyle(0xffffff, 0.92).fillRoundedRect(p.x - 6, p.y - 16, 12, 16, 3);
    g.fillStyle(num(c)).fillRoundedRect(p.x - 5, p.y - 10, 10, 8, 2);
    g.fillStyle(shade(c, -0.2)).fillRoundedRect(p.x - 5, p.y - 20, 10, 5, 2);
    g.lineStyle(1.2, INK, 0.8).strokeRoundedRect(p.x - 6, p.y - 16, 12, 16, 3);
  },
  tin(g, p, c) {
    g.fillStyle(num(c)).fillRect(p.x - 5, p.y - 14, 10, 14);
    g.fillStyle(shade(c, 0.15)).fillEllipse(p.x, p.y - 14, 10, 4);
    g.fillStyle(0xfff6dc).fillRect(p.x - 4, p.y - 9, 8, 4);
    g.lineStyle(1.2, INK, 0.8).strokeRect(p.x - 5, p.y - 14, 10, 14);
  },
  cup(g, p, c) {
    g.fillStyle(0xffffff).fillRoundedRect(p.x - 5, p.y - 8, 10, 8, 2);
    g.fillStyle(num(c)).fillRect(p.x - 5, p.y - 5, 10, 2);
    g.lineStyle(1.2, INK, 0.8).strokeRoundedRect(p.x - 5, p.y - 8, 10, 8, 2).strokeCircle(p.x + 7, p.y - 4, 2.5);
  },
  stack(g, p, c) { // a stack of plates / folded cloth
    for (let i = 0; i < 4; i++) {
      g.fillStyle(i % 2 ? num(c) : shade(c, 0.12)).fillRoundedRect(p.x - 8, p.y - 4 - i * 4, 16, 4, 2);
    }
    g.lineStyle(1, INK, 0.6).strokeRoundedRect(p.x - 8, p.y - 16, 16, 16, 2);
  },
  bowl(g, p, c) {
    g.fillStyle(num(c)).slice(p.x, p.y - 6, 8, 0, Math.PI, false).fillPath();
    g.fillStyle(shade(c, 0.25)).fillEllipse(p.x, p.y - 6, 16, 4);
    g.lineStyle(1.2, INK, 0.7).strokeEllipse(p.x, p.y - 6, 16, 4);
  },
  plant(g, p) {
    g.fillStyle(0xe8a87c).fillRect(p.x - 5, p.y - 8, 10, 8);
    g.lineStyle(1.2, INK, 0.7).strokeRect(p.x - 5, p.y - 8, 10, 8);
    g.fillStyle(0x6fb466).fillCircle(p.x - 4, p.y - 12, 5).fillCircle(p.x + 4, p.y - 12, 5).fillCircle(p.x, p.y - 17, 5);
    g.fillStyle(0x93d07f).fillCircle(p.x - 2, p.y - 16, 2.5);
  },
  trailing(g, p) { // a plant with leaves hanging over the shelf edge
    SPRITES.plant(g, p);
    g.fillStyle(0x6fb466);
    for (let i = 0; i < 5; i++) g.fillCircle(p.x + 6 + (i % 2) * 3, p.y + i * 5, 3);
  },
  bottle(g, p, c) {
    g.fillStyle(num(c)).fillRoundedRect(p.x - 3, p.y - 16, 6, 16, 2).fillRect(p.x - 1.5, p.y - 21, 3, 6);
    g.fillStyle(0xfff6dc).fillRect(p.x - 3, p.y - 10, 6, 4);
    g.lineStyle(1, INK, 0.7).strokeRoundedRect(p.x - 3, p.y - 16, 6, 16, 2);
  },
  parcel(g, p, c = 0xd9a96b) {
    g.fillStyle(num(c)).fillRect(p.x - 8, p.y - 11, 16, 11);
    g.fillStyle(0xf6e3c0).fillRect(p.x - 1.5, p.y - 11, 3, 11);
    g.lineStyle(1.2, INK, 0.7).strokeRect(p.x - 8, p.y - 11, 16, 11);
  },
  bread(g, p) {
    g.fillStyle(0xc98f5c).fillEllipse(p.x, p.y - 5, 16, 9);
    g.fillStyle(0xe3b37a).fillEllipse(p.x - 1, p.y - 7, 12, 5);
    g.lineStyle(1, 0x8b5e3c).lineBetween(p.x - 4, p.y - 8, p.x - 2, p.y - 4).lineBetween(p.x + 1, p.y - 8, p.x + 3, p.y - 4);
  },
  basket(g, p) {
    g.fillStyle(0xd9b38c).fillRoundedRect(p.x - 9, p.y - 8, 18, 8, 3);
    g.lineStyle(1, 0xa8784f).lineBetween(p.x - 9, p.y - 4, p.x + 9, p.y - 4);
    g.fillStyle(0xc98f5c).fillEllipse(p.x - 3, p.y - 10, 9, 6).fillEllipse(p.x + 4, p.y - 11, 9, 6);
  },
  frame(g, p, c) {
    g.fillStyle(0xfff6e8).fillRoundedRect(p.x - 7, p.y - 16, 14, 16, 3);
    g.fillStyle(num(c)).fillRoundedRect(p.x - 4, p.y - 13, 8, 10, 2);
    g.lineStyle(1.2, INK, 0.8).strokeRoundedRect(p.x - 7, p.y - 16, 14, 16, 3);
  },
  hat(g, p, c) {
    g.fillStyle(num(c)).fillEllipse(p.x, p.y - 3, 18, 6).slice(p.x, p.y - 4, 6, Math.PI, 0, false).fillPath();
    g.lineStyle(1, INK, 0.6).strokeEllipse(p.x, p.y - 3, 18, 6);
  },
  mochi(g, p, c = 0xf7c6d4) {
    g.fillStyle(num(c)).fillEllipse(p.x, p.y - 4, 10, 8);
    g.fillStyle(0xffffff, 0.6).fillCircle(p.x - 2, p.y - 6, 1.5);
    g.lineStyle(1, INK, 0.5).strokeEllipse(p.x, p.y - 4, 10, 8);
  },
  sandwich(g, p) {
    g.fillStyle(0xf6deb1).fillTriangle(p.x - 8, p.y, p.x + 8, p.y, p.x, p.y - 10);
    g.fillStyle(0x8cc477).fillRect(p.x - 6, p.y - 4, 12, 2);
    g.fillStyle(0xe86a6a).fillRect(p.x - 5, p.y - 6, 10, 2);
  },
  cake(g, p) {
    g.fillStyle(0xfff6e8).fillRoundedRect(p.x - 7, p.y - 9, 14, 9, 2);
    g.fillStyle(0xf7a8bf).fillRect(p.x - 7, p.y - 6, 14, 2);
    g.fillStyle(0xe05d5d).fillCircle(p.x, p.y - 11, 2.5);
  },
};
const sprite = (g, kind, p, c) => SPRITES[kind]?.(g, p, c);

// ---------------------------------------------------------------- a room's toolkit
function roomKit(scene, b, st) {
  const X0 = b.x + WALL, Y0 = b.y + WALL;
  // Everything painted flat on the walls; drawn just in front of the walls, behind the room.
  const wallDepth = isoDepth(X0, Y0) - 0.5;
  const wall = scene.add.graphics().setDepth(wallDepth);
  const at = (x, y, extra = 0) => scene.add.graphics().setDepth(isoDepth(x, y) + extra);
  const R = (dx, dy, z = 0) => iso(b.x + dx, b.y + dy, z);

  const kit = {
    X0, Y0, wall, wallDepth, at, R,
    /** A rectangle on the back wall (dx along the wall, z up). */
    back(dx0, dx1, z0, z1, color, alpha = 1) {
      poly(wall, color, [P(b.x + dx0, Y0, z0), P(b.x + dx1, Y0, z0), P(b.x + dx1, Y0, z1), P(b.x + dx0, Y0, z1)], alpha);
    },
    /** A rectangle on the left wall (dy along the wall, z up). */
    left(dy0, dy1, z0, z1, color, alpha = 1) {
      poly(wall, color, [P(X0, b.y + dy0, z0), P(X0, b.y + dy1, z0), P(X0, b.y + dy1, z1), P(X0, b.y + dy0, z1)], alpha);
    },
    /** A framed rectangle on the back / left wall. */
    framed(side, a0, a1, z0, z1, frame, inner, pad = 4) {
      kit[side](a0, a1, z0, z1, frame);
      kit[side](a0 + pad, a1 - pad, z0 + pad, z1 - pad, inner);
    },
    /** A window with a sky view on the back wall. */
    window(dx0, dx1, z0, z1) {
      kit.framed("back", dx0, dx1, z0, z1, st.trim, 0xcfeaf7);
      kit.back(dx0 + 4, dx1 - 4, z0 + 4, z0 + 14, 0xa8d88c);   // hills outside
      kit.back((dx0 + dx1) / 2 - 1.5, (dx0 + dx1) / 2 + 1.5, z0 + 4, z1 - 4, st.trim);
      kit.back(dx0 + 4, dx1 - 4, (z0 + z1) / 2 - 1.5, (z0 + z1) / 2 + 1.5, st.trim);
    },
    /** A shelf on the back wall with little things standing on it. */
    shelf(dx0, dx1, z, items, color = st.trim) {
      longBox(scene, { x: b.x + dx0, y: Y0, w: dx1 - dx0, h: 10, z, height: 4, color, depth: wallDepth + 0.1 });
      const g = scene.add.graphics().setDepth(wallDepth + 0.2);
      items.forEach(([kind, c], i) => sprite(g, kind, R(dx0 + ((i + 0.5) * (dx1 - dx0)) / items.length, WALL + 5, z + 4), c));
    },
    /** A shelf on the left wall. */
    shelfLeft(dy0, dy1, z, items, color = st.trim) {
      longBox(scene, { x: X0, y: b.y + dy0, w: 10, h: dy1 - dy0, z, height: 4, color, depth: wallDepth + 0.1 });
      const g = scene.add.graphics().setDepth(wallDepth + 0.2);
      items.forEach(([kind, c], i) => sprite(g, kind, R(WALL + 5, dy0 + ((i + 0.5) * (dy1 - dy0)) / items.length, z + 4), c));
    },
    /** A warm wall lamp with a glow. */
    lamp(dx, z, shadeColor = 0xf2c84b) {
      const g = scene.add.graphics().setDepth(wallDepth + 0.3);
      const p = R(dx, WALL + 6, z);
      g.fillStyle(0xfff1b8, 0.25).fillCircle(p.x, p.y + 8, 26);
      g.fillStyle(0xfff1b8, 0.35).fillCircle(p.x, p.y + 6, 14);
      g.lineStyle(2, INK).lineBetween(p.x - 6, p.y - 10, p.x, p.y - 4);
      g.fillStyle(num(shadeColor)).slice(p.x, p.y + 2, 8, Math.PI, 0, false).fillPath();
      g.fillStyle(0xfff6c8).fillCircle(p.x, p.y + 4, 3.5);
    },
    /** Fairy lights hanging along the top of the back and left walls. */
    stringLights(colors = [0xffe58a]) {
      const g = scene.add.graphics().setDepth(wallDepth + 0.4);
      const runs = [
        [[b.x + 20, Y0 + 4], [b.x + b.w - 20, Y0 + 4]],
        [[X0 + 4, b.y + 20], [X0 + 4, b.y + b.h - 30]],
      ];
      for (const [[x0, y0], [x1, y1]] of runs) {
        const n = 16, pts = [];
        for (let i = 0; i <= n; i++) {
          const k = i / n, sag = Math.sin(k * Math.PI * 3) ** 2 * 10;
          pts.push(iso(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, BACK_H - 10 - sag));
        }
        g.lineStyle(1.2, INK, 0.7).strokePoints(pts.map(p => new Phaser.Geom.Point(p.x, p.y)));
        pts.forEach((p, i) => {
          if (i % 2) return;
          const c = colors[(i / 2) % colors.length];
          g.fillStyle(c, 0.3).fillCircle(p.x, p.y + 3, 6);
          g.fillStyle(c).fillCircle(p.x, p.y + 3, 2.6);
        });
      }
    },
    /** A potted plant standing on the floor. */
    plant(dx, dy, size = 1, leaves = 0x6fb466) {
      const g = at(b.x + dx, b.y + dy, 0.1);
      cylinder(g, b.x + dx, b.y + dy, 9 * size, 0, 16 * size, 0xd98d63, 0xb86f4a);
      const p = R(dx, dy, 16 * size);
      g.fillStyle(shade(leaves, -0.08)).fillCircle(p.x - 9 * size, p.y - 6 * size, 9 * size).fillCircle(p.x + 9 * size, p.y - 6 * size, 9 * size);
      g.fillStyle(leaves).fillCircle(p.x, p.y - 14 * size, 11 * size).fillCircle(p.x - 5 * size, p.y - 4 * size, 8 * size);
      g.fillStyle(shade(leaves, 0.2)).fillCircle(p.x - 3 * size, p.y - 18 * size, 4 * size);
    },
    /** An A-frame chalkboard sign. */
    aFrame(dx, dy, lines = [0xf2c84b, 0xf7a8bf, 0xffffff]) {
      const g = at(b.x + dx + 10, b.y + dy + 6, 0.1);
      const p = R(dx, dy);
      g.fillStyle(0xa8744c).fillRect(p.x - 13, p.y - 34, 26, 34);
      g.fillStyle(0x33493f).fillRect(p.x - 10, p.y - 31, 20, 22);
      lines.forEach((c, i) => g.fillStyle(c).fillRect(p.x - 7, p.y - 27 + i * 6, 14 - i * 3, 2));
      g.lineStyle(2, INK).strokeRect(p.x - 13, p.y - 34, 26, 34).lineBetween(p.x - 11, p.y, p.x - 15, p.y + 4).lineBetween(p.x + 11, p.y, p.x + 15, p.y + 4);
    },
    /** A glass display case (on the floor, or on the counter with z = 30) with food inside. */
    display(dx, dy, w, h, z, items, frame = 0x8b5e3c) {
      if (z === 0) box(scene, { x: b.x + dx, y: b.y + dy, w, h, height: 24, color: frame });
      const zb = z || 24;
      const depth = isoDepth(b.x + dx + w, b.y + dy + h) + 0.4;
      const g = scene.add.graphics().setDepth(depth);
      items.forEach((item, i) => {
        const [kind, color] = Array.isArray(item) ? item : [item];
        sprite(g, kind, R(dx + ((i % 3) + 0.5) * (w / 3), dy + h / 2 + (i < 3 ? -4 : 6), zb + (i < 3 ? 16 : 2)), color);
      });
      box(scene, { x: b.x + dx, y: b.y + dy, w, h, z: zb, height: 32, color: 0xd6eef7, alpha: 0.3, depth: depth + 0.1 });
      const gl = scene.add.graphics().setDepth(depth + 0.2);
      gl.lineStyle(1.5, 0x8fb3e8, 0.9);
      gl.strokePoints([P(b.x + dx, b.y + dy + h, zb + 32), P(b.x + dx + w, b.y + dy + h, zb + 32), P(b.x + dx + w, b.y + dy, zb + 32)], false);
      gl.strokePoints([P(b.x + dx, b.y + dy + h, zb + 16), P(b.x + dx + w, b.y + dy + h, zb + 16), P(b.x + dx + w, b.y + dy, zb + 16)], false);
    },
    /** Things standing on top of the counter. */
    onCounter(items) {
      const c = counterOf(b);
      for (const [dxRel, kind, color] of items) {
        const x = c.x + dxRel;
        const g = scene.add.graphics().setDepth(isoDepth(x + 16, c.y + c.h) + 0.3);
        sprite(g, kind, iso(x, c.y + 13, 30), color);
      }
    },
    /** A rug on the floor. */
    rug(dx, dy, w, h, color, border) {
      const g = scene.add.graphics().setDepth(-7900);
      flat(g, b.x + dx, b.y + dy, w, h, border ?? shade(color, -0.12));
      flat(g, b.x + dx + 4, b.y + dy + 4, w - 8, h - 8, color);
    },
    /** A round table with stools. */
    cafeTable(dx, dy, top = 0xffffff) {
      for (const sx of [-26, 26]) cylinder(at(b.x + dx + sx, b.y + dy + 8), b.x + dx + sx, b.y + dy, 8, 0, 14, 0xb98a5e, 0xd9b38c);
      const g = at(b.x + dx, b.y + dy + 16);
      cylinder(g, b.x + dx, b.y + dy, 4, 0, 22, 0x8b6b52, 0x8b6b52);
      cylinder(g, b.x + dx, b.y + dy, 19, 22, 26, shade(top, -0.1), top);
      return g;
    },
    stool(dx, dy, color = 0xd9b38c) {
      cylinder(at(b.x + dx, b.y + dy + 8), b.x + dx, b.y + dy, 8, 0, 16, shade(color, -0.15), color);
    },
  };
  return kit;
}

// ---------------------------------------------------------------- the six places
const INTERIORS = {
  // Bom Records (K-Town): album shelves in pastel colours, posters, a display table of new releases.
  albumstore(k, scene, b) {
    k.back(24, 70, 40, 100, 0xf15bb5, 0.85);
    k.back(150, 196, 40, 100, 0x9b5de5, 0.85);
    k.shelf(80, 140, 84, [["frame", 0xf15bb5], ["frame", 0x00bbf9], ["frame", 0xfee440], ["frame", 0x9b5de5]]);
    k.shelf(80, 140, 56, [["frame", 0x00f5d4], ["frame", 0xf15bb5], ["frame", 0x9b5de5], ["frame", 0xfee440]]);
    k.shelfLeft(40, 190, 70, [["frame", 0xfee440], ["frame", 0xf15bb5], ["frame", 0x00bbf9], ["frame", 0x9b5de5], ["frame", 0x00f5d4]]);
    k.display(120, 150, 70, 34, 0, [["frame", 0xf15bb5], ["frame", 0x00bbf9], ["frame", 0xfee440], ["frame", 0x9b5de5]], 0x9b5de5);
    k.lamp(110, 104, 0xf7a8bf);
    // the fan-sign table (places/albumstore.js → fanSign): a pink tablecloth and two vases of flowers
    box(scene, { x: b.x + 20, y: b.y + 120, w: 60, h: 20, height: 26, color: 0xf7a8bf, top: 0xfde7f3 });
    for (const dx of [24, 70]) box(scene, { x: b.x + dx, y: b.y + 124, w: 6, h: 6, z: 26, height: 10, color: 0xf15bb5, edge: false });
    k.back(20, 84, 70, 96, 0xf15bb5, 0.9);
  },
  // Dalbit 24 (K-Town): drink fridges along the back, snack shelves, the window counter for ramyeon.
  kmart(k, scene, b) {
    for (let i = 0; i < 3; i++) {
      box(scene, { x: b.x + 24 + i * 44, y: b.y + 16, w: 40, h: 22, height: 72, color: 0xdfe8ee, top: 0xc9d4dc });
      box(scene, { x: b.x + 28 + i * 44, y: b.y + 38, w: 32, h: 1, z: 6, height: 60, color: 0x9fd0ea, south: 0xb9e0f2, edge: false });
    }
    for (const dy of [90, 140]) longBox(scene, { x: b.x + 26, y: b.y + dy, w: 100, h: 18, height: 34, color: 0xffb703, top: 0xffd166 });
    k.shelfLeft(60, 190, 60, [["jar", 0xe05d5d], ["jar", 0xffb703], ["stack", 0xf3ece2], ["jar", 0x00a6a6], ["jar", 0xe05d5d]]);
    // red 1+1 stickers on the shelves
    for (const dy of [90, 140]) for (const dx of [40, 90]) {
      const g = k.at(b.x + dx, b.y + dy + 18, 0.5), p = k.R(dx, dy + 18, 26);
      g.fillStyle(0xe63946).fillRoundedRect(p.x - 8, p.y - 5, 16, 9, 2);
      g.fillStyle(0xffffff).fillRect(p.x - 5, p.y - 1.5, 10, 2);
    }
    // the hot water & microwave corner (places/kmart.js → store.corner)
    box(scene, { x: b.x + 16, y: b.y + 160, w: 30, h: 40, height: 30, color: 0xc9d4dc, top: 0xeef2f5 });
    cylinder(k.at(b.x + 31, b.y + 172, 0.3), b.x + 31, b.y + 170, 7, 30, 52, 0xb7c3cc, 0xe8eef2); // hot water dispenser
    box(scene, { x: b.x + 20, y: b.y + 182, w: 22, h: 14, z: 30, height: 14, color: 0x3a3a48, top: 0x55556a }); // microwave
    { const g = k.at(b.x + 31, b.y + 172, 0.4), p = k.R(31, 170, 56); g.fillStyle(0xe63946).fillCircle(p.x, p.y, 2.5); }
    // the window counter where people eat ramyeon, with two stools
    longBox(scene, { x: b.x + 168, y: b.y + 192, w: 58, h: 12, height: 30, color: 0x00a6a6, top: 0xd9d6cf });
    k.stool(182, 182, 0xffb703);
    k.stool(210, 182, 0xffb703);
  },
  // Maple Drive Coffee's kiosk: a back counter with the espresso machine, cups and the order screen.
  drivethru(k, scene, b, st) {
    k.back(30, 150, 46, 74, 0x2f6d5b, 0.9);                          // the menu strip on the back wall
    k.shelf(30, 150, 84, [["cup", 0xffffff], ["cup", 0x2f6d5b], ["stack", 0xf3ece2], ["cup", 0xf2b84b], ["jar", 0x5a3d2b]]);
    longBox(scene, { x: b.x + 20, y: b.y + 18, w: 140, h: 16, height: 30, color: 0x9a9a9e, top: 0xd9d6cf });
    box(scene, { x: b.x + 36, y: b.y + 20, w: 34, h: 12, z: 30, height: 24, color: 0x5a5a66, top: 0x8a8a96 });   // espresso machine
    box(scene, { x: b.x + 112, y: b.y + 21, w: 22, h: 10, z: 30, height: 14, color: 0x22262c, top: 0x3d7fd9 });  // order screen
  },
  cafe(k, scene, b, st) {
    k.stringLights([0xffe58a, 0xffc2cf]);
    // chalkboard menu, shelves of jars and cups, a lamp and a window
    k.framed("back", 24, 112, 44, 100, 0xa8744c, 0x33493f, 5);
    [0.85, 0.7, 0.55].forEach((f, i) => k.back(34, 34 + 60 * f, 84 - i * 10, 86 - i * 10, 0xf4f1e6, 0.85));
    k.back(34, 70, 56, 58, 0xf7a8bf, 0.9);
    k.shelf(126, 250, 84, [["jar", 0x8b5e3c], ["jar", 0xe9d8b8], ["jar", 0x8b5e3c], ["trailing"], ["frame", 0xf7a8bf]]);
    k.shelf(126, 250, 56, [["stack", 0xf3ece2], ["cup", 0x8fc7e8], ["cup", 0xf28c8c], ["jar", 0x5a3d2b], ["basket"]]);
    k.lamp(268, 92);
    k.window(284, 356, 36, 96);
    k.shelfLeft(50, 110, 80, [["plant"], ["jar", 0xf2c84b], ["cup", 0x9ed8ab]]);
    k.framed("left", 150, 210, 46, 90, 0xa8744c, 0xfff3d6);
    k.left(166, 194, 58, 76, 0x8b5e3c, 0.8);
    // back counter with a big pot and bread, behind the barista
    longBox(scene, { x: b.x + 140, y: b.y + 16, w: 150, h: 26, height: 36, color: 0x8b5e3c, top: 0xf3e6d6 });
    const g = scene.add.graphics().setDepth(isoDepth(b.x + 290, b.y + 42) + 0.2);
    cylinder(g, b.x + 170, b.y + 29, 11, 36, 48, 0x3a3a48, 0x55556a);
    ["basket", "bread", "basket"].forEach((kind, i) => sprite(g, kind, iso(b.x + 210 + i * 26, b.y + 29, 36)));
    // the counter: espresso machine, a glass case of sandwiches and cakes, a till
    const c = counterOf(b);
    box(scene, { x: c.x + 20, y: c.y + 2, w: 30, h: 20, z: 30, height: 26, color: 0x55556a, depth: isoDepth(c.x + c.w, c.y + c.h) + 0.2 });
    k.display(c.x - b.x + 170, c.y - b.y + 2, 70, 22, 30, ["sandwich", "cake", "sandwich", "cake", "sandwich", "cake"]);
    k.onCounter([[80, "cup", 0xf2c84b], [98, "cup", 0x8fc7e8], [250, "jar", 0xf2c84b]]);
    // tables, a barrel table, a sign, plants
    k.cafeTable(85, 210);
    k.cafeTable(275, 222);
    const barrel = k.at(b.x + 40, b.y + 160, 0.1);
    cylinder(barrel, b.x + 36, b.y + 160, 15, 0, 34, 0xf3efe6, 0xd9b38c);
    [8, 24].forEach(z => { const p = iso(b.x + 36, b.y + 160, z); barrel.lineStyle(2, 0x9aa0ad).strokeEllipse(p.x, p.y, 32, 9); });
    sprite(barrel, "plant", iso(b.x + 36, b.y + 160, 34));
    k.aFrame(118, 246);
    k.plant(345, 245, 1.1);
    k.rug(140, 228, 100, 30, 0xf2c84b);
  },

  // Kumomaru Hobby (Little Tokyo): an otaku goods shop. Posters of the (fictional) series on the back
  // wall under a garland, shelves of plushies and acrylic stands with price tags, a lit figure case, the
  // Ichiban Kuji prize board on the left wall, and a fox standee by the door.
  animestore(k, scene, b) {
    const PAL = [0xf08a3e, 0xe05d5d, 0x7b6cf6, 0x8a6a4a, 0x5fd3b3];
    // posters: the fox under the moon, Mio with her lantern, Tsubaki with her umbrella
    k.framed("back", 20, 60, 42, 100, 0xf08a3e, 0x2b2f6b, 4); k.back(32, 48, 52, 68, 0xf08a3e); k.back(44, 52, 80, 88, 0xfff6c9);
    k.framed("back", 66, 100, 46, 96, 0xe05d5d, 0xfde2d8, 4); k.back(76, 90, 54, 76, 0xe05d5d); k.back(78, 88, 78, 88, 0xfcd9bd);
    k.framed("back", 160, 196, 46, 96, 0x7b6cf6, 0xebe8fb, 4); k.back(168, 188, 70, 82, 0xd63a2f); k.back(172, 184, 54, 70, 0x7b6cf6);
    // a garland of little flags along the top of the back wall
    { const g = scene.add.graphics().setDepth(k.wallDepth + 0.4);
      for (let i = 0; i < 18; i++) {
        const dx = 16 + i * 11, p = k.R(dx, 14, 108), q = k.R(dx + 9, 14, 108), m = k.R(dx + 4.5, 14, 98);
        g.fillStyle(PAL[i % 5]).fillTriangle(p.x, p.y, q.x, q.y, m.x, m.y);
      } }
    // shelves: plushies (soft and round) on top, acrylic stands (frames) below, with price tags
    k.shelf(106, 156, 84, PAL.slice(0, 3).map(c => ["mochi", c]));
    k.shelf(106, 156, 56, PAL.slice(2).map(c => ["frame", c]));
    { const g = scene.add.graphics().setDepth(k.wallDepth + 0.5);
      for (const [dx, z] of [[110, 80], [126, 80], [142, 80], [110, 52], [126, 52], [142, 52]]) { const p = k.R(dx, 16, z); g.fillStyle(dx % 32 ? 0xffd166 : 0xff9ecb).fillRect(p.x - 3, p.y - 2, 7, 4); } }
    // the Ichiban Kuji prize board on the left wall: a row per prize (A gold, B red, C purple, D mint, Last One)
    k.framed("left", 30, 104, 40, 100, 0xe05d5d, 0xfffbe8, 4);
    [0xd4a017, 0xe05d5d, 0x7b6cf6, 0x5fd3b3, 0x3a3048].forEach((c, i) => { k.left(38, 46, 84 - i * 9, 90 - i * 9, c); k.left(50, 96, 85 - i * 9, 89 - i * 9, 0xd9c9a8); });
    // a keychain pegboard under it
    k.left(112, 150, 40, 70, 0xdbe9ff);
    { const g = scene.add.graphics().setDepth(k.wallDepth + 0.5);
      for (let i = 0; i < 8; i++) { const p = k.R(16, 116 + (i % 4) * 9, 62 - Math.floor(i / 4) * 14); g.fillStyle(PAL[i % 5]).fillCircle(p.x, p.y + 4, 3); } }
    k.onCounter([[10, "stack", 0xf08a3e], [30, "stack", 0x7b6cf6], [96, "frame", 0xe05d5d]]);
    // the figure case in the middle of the shop, with three spotlights shining on the figures
    k.display(118, 100, 54, 26, 0, PAL.slice(0, 3).map(c => ["frame", c]), 0x3d6bb3);
    { const g = scene.add.graphics().setDepth(isoDepth(b.x + 172, b.y + 126) + 0.5);
      for (let i = 0; i < 3; i++) {
        const top = k.R(127 + i * 18, 108, 96), l = k.R(121 + i * 18, 113, 30), r = k.R(133 + i * 18, 113, 30);
        g.fillStyle(0xfff6c9, 0.28).fillTriangle(top.x, top.y, l.x, l.y, r.x, r.y);
        g.fillStyle(0xfff6c9, 0.9).fillCircle(top.x, top.y, 2.5);
      } }
    // a life-size standee of Akari (the fox) just inside the door
    box(scene, { x: b.x + 70, y: b.y + 132, w: 18, h: 3, height: 54, color: 0xe05d5d, edge: false });
    { const g = scene.add.graphics().setDepth(isoDepth(b.x + 88, b.y + 135) + 0.3), p = k.R(79, 133, 64);
      g.fillStyle(0xf08a3e).fillCircle(p.x, p.y, 9).fillTriangle(p.x - 9, p.y - 3, p.x - 5, p.y - 15, p.x - 1, p.y - 6).fillTriangle(p.x + 9, p.y - 3, p.x + 5, p.y - 15, p.x + 1, p.y - 6);
      g.fillStyle(0xfff6e8).fillCircle(p.x, p.y + 3, 4); }
    // (the gacha machines stand outside on the street: places/animestore.js → props, isoTown.js → gachaRow)
    k.rug(70, 96, 90, 26, 0x7ad7f0);
  },

  // Hoshimaru Ramen (Little Tokyo): wooden menu tags, a noren to the kitchen, stock pots on the stove,
  // and a counter with stools.
  ramen(k, scene, b) {
    for (let i = 0; i < 7; i++) {                                      // menu tags on the back wall
      k.back(18 + i * 13, 28 + i * 13, 52, 94, 0xf6deb1);
      k.back(21 + i * 13, 25 + i * 13, 60, 88, 0x3a3030, 0.4);
    }
    k.back(130, 206, 60, 98, 0xc0392b);                                // the noren to the kitchen
    for (let i = 1; i < 3; i++) k.back(130 + i * 25 - 1, 130 + i * 25 + 1, 60, 84, 0xf4e4cc);
    k.back(155, 181, 86, 94, 0xf4e4cc);
    const lanterns = scene.add.graphics().setDepth(k.wallDepth + 0.4);  // two red lanterns
    for (const dx of [110, 216]) {
      const p = k.R(dx, 14, 92);
      lanterns.fillStyle(0xfff1b8, 0.25).fillCircle(p.x, p.y, 13);
      lanterns.fillStyle(0xd63a2f).fillEllipse(p.x, p.y, 13, 16);
      lanterns.fillStyle(0x2b2238).fillRect(p.x - 4, p.y - 9, 8, 2).fillRect(p.x - 4, p.y + 7, 8, 2);
    }
    // the stove along the back with three big stock pots
    longBox(scene, { x: b.x + 40, y: b.y + 14, w: 150, h: 20, height: 26, color: 0x7d7f93, top: 0x55556a });
    const pots = scene.add.graphics().setDepth(isoDepth(b.x + 190, b.y + 34) + 0.2);
    for (const dx of [62, 112, 162]) cylinder(pots, b.x + dx, b.y + 24, 11, 26, 52, 0xb7c3cc, 0x8a6a3a);
    // things on the counter: water jug, cups, sauces, a stack of bowls
    k.onCounter([[14, "jar", 0x8fc7e8], [34, "cup", 0xffffff], [80, "bottle", 0x5a3d2b], [96, "bottle", 0xe05d5d], [140, "stack", 0xffffff]]);
    // stools along the counter
    for (let dx = 46; dx <= 190; dx += 28) k.stool(dx, 84, 0xc0392b);
    // (the meal-ticket machine stands outside, on the street left of the door: places/ramen.js → props)
  },

  restaurant(k, scene, b, st) {
    // red paper lanterns along the walls
    const lanterns = scene.add.graphics().setDepth(k.wallDepth + 0.4);
    for (const [dx, dy] of [[60, 22], [180, 22], [300, 22], [22, 90], [22, 180]]) {
      const p = k.R(dx, dy, 96);
      lanterns.lineStyle(1.5, INK).lineBetween(p.x, p.y - 22, p.x, p.y - 10);
      lanterns.fillStyle(0xfff1b8, 0.25).fillCircle(p.x, p.y, 16);
      lanterns.fillStyle(0xe05d5d).fillEllipse(p.x, p.y, 16, 18);
      lanterns.fillStyle(0xf2c84b).fillRect(p.x - 5, p.y - 11, 10, 3).fillRect(p.x - 5, p.y + 8, 10, 3);
      lanterns.lineStyle(1, 0xffffff, 0.5).strokeEllipse(p.x, p.y, 7, 18);
    }
    // a kitchen hatch with a noren curtain, a painting, a shelf of sauces and bowls
    k.framed("back", 140, 262, 36, 86, 0xa8583f, 0x5a3a30, 5);
    k.back(145, 257, 41, 56, 0xf0c9a8);
    for (let i = 0; i < 4; i++) k.back(145 + i * 28 + 2, 145 + i * 28 + 26, 64, 81, 0x3d5a80);
    k.framed("back", 30, 116, 46, 92, 0xa8744c, 0xfff3d6);
    k.back(38, 108, 52, 66, 0x9ed8ab);
    k.back(60, 90, 62, 80, 0x8cc477);
    k.shelf(276, 356, 70, [["bottle", 0x5a3d2b], ["bottle", 0xe05d5d], ["bowl", 0xffffff], ["bowl", 0x8fc7e8]]);
    k.shelf(276, 356, 44, [["stack", 0xffffff], ["jar", 0xf2c84b], ["plant"]]);
    // wooden menu tags on the left wall
    for (let i = 0; i < 6; i++) {
      k.left(120 + i * 16, 132 + i * 16, 48, 96, 0xf6deb1);
      k.left(122 + i * 16, 130 + i * 16, 60, 86, 0x8b5e3c, 0.35);
    }
    // tables with plates and chopsticks, stools, a fish tank and a big plant
    for (const [dx, dy] of [[85, 205], [295, 205]]) {
      const x = b.x + dx, y = b.y + dy;
      longBox(scene, { x: x - 44, y: y - 28, w: 16, h: 56, height: 16, color: 0xd9b38c });
      longBox(scene, { x: x - 22, y: y - 30, w: 44, h: 60, height: 24, color: 0xffffff, south: 0xf0d8d2, east: 0xe3c6bf });
      longBox(scene, { x: x + 28, y: y - 28, w: 16, h: 56, height: 16, color: 0xd9b38c });
      const g = k.at(x + 22, y + 31, 0.1);
      for (const ddy of [-14, 14]) {
        const p = iso(x, y + ddy, 24);
        g.fillStyle(0xffffff).fillEllipse(p.x, p.y, 16, 8);
        g.fillStyle(0xf2a65a).fillEllipse(p.x, p.y, 9, 4);
        g.lineStyle(1.5, 0x8b5e3c).lineBetween(p.x + 8, p.y - 2, p.x + 14, p.y - 6);
      }
      sprite(g, "bottle", iso(x - 10, y, 24), 0x5a3d2b);
    }
    const round = k.at(b.x + 205, b.y + 240, 0.1);
    cylinder(round, b.x + 190, b.y + 225, 14, 0, 26, 0xe3c6bf, 0xffffff);
    sprite(round, "bowl", iso(b.x + 190, b.y + 225, 26), 0xe05d5d);
    box(scene, { x: b.x + 18, y: b.y + 212, w: 30, h: 44, height: 22, color: 0x8b5e3c });
    box(scene, { x: b.x + 18, y: b.y + 212, w: 30, h: 44, z: 22, height: 30, color: 0x9fd3f2, alpha: 0.55 });
    const fish = k.at(b.x + 48, b.y + 256, 0.2);
    [[0, 30, 0xf2a65a], [12, 40, 0xffd166], [22, 34, 0xf28c8c]].forEach(([dy, z, c]) => {
      const p = iso(b.x + 40, b.y + 220 + dy, z);
      fish.fillStyle(c).fillEllipse(p.x, p.y, 8, 5).fillTriangle(p.x + 4, p.y, p.x + 8, p.y - 3, p.x + 8, p.y + 3);
    });
    k.plant(350, 250, 1.25, 0x5fa865);
    const c = counterOf(b);
    k.onCounter([[30, "bowl", 0xffffff], [52, "bowl", 0x8fc7e8], [200, "bottle", 0xe05d5d], [220, "bottle", 0x5a3d2b], [240, "plant"]]);
    k.rug(140, 228, 100, 30, 0xe9806e);
    void c;
  },

  clothing(k, scene, b, st) {
    k.stringLights([0xffc2cf, 0xffe58a, 0xb6dcf5]);
    // shelves of folded clothes and hats, a fashion poster, a lamp
    k.shelf(30, 170, 80, [["stack", 0xff8fa3], ["stack", 0xffd166], ["stack", 0x7bd389], ["stack", 0x5ec8e5], ["hat", 0xe8cf8f]]);
    k.shelf(30, 170, 50, [["stack", 0xc39bff], ["stack", 0xffffff], ["hat", 0xe05d5d], ["stack", 0x3a3a48], ["trailing"]]);
    k.framed("back", 196, 262, 44, 100, 0xffffff, 0xf7c6d4, 4);
    k.back(220, 238, 52, 88, 0x5c5a9e, 0.7);
    k.back(214, 244, 52, 58, 0x5c5a9e, 0.7);
    k.lamp(184, 92, 0xc39bff);
    // a tall mirror, a fitting-room curtain on the left wall
    box(scene, { x: b.x + b.w - 44, y: b.y + 24, w: 12, h: 44, height: 72, color: 0xd6eef7, top: st.trim });
    k.left(150, 236, 4, 100, 0xf7a8bf);
    for (let i = 0; i < 5; i++) k.left(156 + i * 16, 160 + i * 16, 4, 98, 0xe88aa6);
    k.left(146, 240, 98, 102, INK);
    // clothes racks with shirts on hangers
    const shirts = [0xff8fa3, 0xffd166, 0x7bd389, 0x5ec8e5, 0xc39bff, 0xffb86b];
    for (const ry of [b.y + 190, b.y + 240]) {
      for (const [x0, x1] of [[b.x + 40, b.x + 150], [b.x + 230, b.x + 340]]) {
        const g = k.at(x1, ry + 4);
        for (const x of [x0, x1]) { const a = iso(x, ry, 0), t = iso(x, ry, 46); g.lineStyle(3, num(st.trim)).lineBetween(a.x, a.y, t.x, t.y); }
        const a = iso(x0, ry, 46), t = iso(x1, ry, 46);
        g.lineStyle(3, num(st.trim)).lineBetween(a.x, a.y, t.x, t.y);
        shirts.forEach((col, i) => {
          const p = iso(x0 + 10 + i * 17, ry, 44);
          g.lineStyle(1.2, INK, 0.7).strokeCircle(p.x, p.y - 2, 2.5);
          g.fillStyle(col).fillRoundedRect(p.x - 6, p.y, 12, 18, 3);
          g.lineStyle(1, 0x000000, 0.12).strokeRoundedRect(p.x - 6, p.y, 12, 18, 3);
        });
      }
    }
    // a mannequin in a scarf, a hat stand, a round table of folded tees
    const m = k.at(b.x + 352, b.y + 246, 0.1);
    cylinder(m, b.x + 352, b.y + 240, 9, 0, 4, 0xa8a4c8, 0xc9c5e8);
    const mp = iso(b.x + 352, b.y + 240, 4);
    m.lineStyle(2, INK).lineBetween(mp.x, mp.y, mp.x, mp.y - 22);
    m.fillStyle(0xf3ece2).fillRoundedRect(mp.x - 9, mp.y - 52, 18, 30, 6);
    m.fillStyle(0x5fbf7a).fillRoundedRect(mp.x - 9, mp.y - 44, 18, 22, 4);
    m.fillStyle(0xf2c84b).fillRoundedRect(mp.x - 10, mp.y - 50, 20, 6, 3);
    m.fillStyle(0xf3ece2).fillCircle(mp.x, mp.y - 58, 7);
    m.lineStyle(1.2, INK, 0.7).strokeCircle(mp.x, mp.y - 58, 7).strokeRoundedRect(mp.x - 9, mp.y - 52, 18, 30, 6);
    const hs = k.at(b.x + 30, b.y + 250, 0.1);
    const hp = iso(b.x + 30, b.y + 246, 0);
    hs.lineStyle(3, INK).lineBetween(hp.x, hp.y, hp.x, hp.y - 50);
    sprite(hs, "hat", { x: hp.x - 7, y: hp.y - 40 }, 0xe05d5d);
    sprite(hs, "hat", { x: hp.x + 7, y: hp.y - 48 }, 0xe8cf8f);
    k.onCounter([[30, "stack", 0xffd166], [50, "stack", 0x7bd389], [210, "parcel", 0xc9c1f0], [235, "plant"]]);
    k.rug(140, 222, 100, 36, 0xf7c6d4);
  },

  matcha(k, scene, b, st) {
    // paper lanterns, a noren curtain, a round window, shelves of tea tins and bowls
    const lan = scene.add.graphics().setDepth(k.wallDepth + 0.4);
    for (const dx of [70, 190, 310]) {
      const p = k.R(dx, 22, 96);
      lan.lineStyle(1.5, INK).lineBetween(p.x, p.y - 22, p.x, p.y - 12);
      lan.fillStyle(0xfff1b8, 0.3).fillCircle(p.x, p.y, 18);
      lan.fillStyle(0xfff8ea).fillEllipse(p.x, p.y, 16, 20);
      lan.lineStyle(1, 0xd9c7a8).strokeEllipse(p.x, p.y, 16, 20).lineBetween(p.x - 8, p.y - 3, p.x + 8, p.y - 3).lineBetween(p.x - 8, p.y + 3, p.x + 8, p.y + 3);
      lan.fillStyle(0x3d3a33).fillRect(p.x - 4, p.y - 12, 8, 3).fillRect(p.x - 4, p.y + 9, 8, 3);
    }
    k.framed("back", 148, 232, 0, 96, 0x6b4f2e, 0x3d3a33, 4);
    for (let i = 0; i < 3; i++) k.back(152 + i * 26 + 1, 152 + i * 26 + 25, 52, 92, 0x3e5a3a);
    k.back(181, 199, 66, 80, 0xf4f1e6, 0.9);
    k.shelf(24, 136, 80, [["tin", 0x7fa35b], ["tin", 0x9cc27a], ["tin", 0x5f7d4a], ["bowl", 0x3d3a33]]);
    k.shelf(24, 136, 52, [["bowl", 0x9cc27a], ["bowl", 0xe8d8b8], ["trailing"], ["tin", 0xc98b5a]]);
    // a round window with bamboo outside
    const wg = scene.add.graphics().setDepth(k.wallDepth + 0.1);
    const ring = (rad, color) => {
      const pts = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(P(b.x + 300 + Math.cos(a) * rad, k.Y0, 66 + Math.sin(a) * rad)); }
      poly(wg, color, pts);
    };
    ring(34, 0x6b4f2e); ring(29, 0xdff0d8);
    for (const dx of [-14, 0, 14]) {
      const a = iso(b.x + 300 + dx, k.Y0, 40), t = iso(b.x + 300 + dx, k.Y0, 92);
      wg.lineStyle(4, 0x8cc477).lineBetween(a.x, a.y, t.x, t.y);
    }
    // a hanging scroll with an ink circle on the left wall
    k.left(120, 172, 26, 102, 0x6b4f2e);
    k.left(123, 169, 30, 98, 0xfbf6ea);
    const sg = scene.add.graphics().setDepth(k.wallDepth + 0.2);
    const sc = k.R(WALL, 146, 70);
    sg.lineStyle(4, 0x5f7d4a, 0.85).beginPath().arc(sc.x, sc.y, 11, 0.4, Math.PI * 1.85).strokePath();
    k.shelfLeft(200, 250, 64, [["plant"], ["bowl", 0x7fa35b]]);
    // the counter: an iron kettle, bowls with whisks, a case of wagashi sweets
    const c = counterOf(b);
    const kettle = scene.add.graphics().setDepth(isoDepth(c.x + 40, c.y + c.h) + 0.3);
    cylinder(kettle, c.x + 24, c.y + 13, 10, 30, 44, 0x3d3a33, 0x55524a);
    k.onCounter([[60, "bowl", 0x9cc27a], [80, "bowl", 0xe8d8b8], [100, "tin", 0x7fa35b]]);
    k.display(c.x - b.x + 165, c.y - b.y + 2, 76, 22, 30, [["mochi", 0xf7c6d4], ["mochi", 0x9cc27a], ["mochi", 0xfbf6ea], ["mochi", 0xc39bff], ["mochi", 0xf7c6d4], ["mochi", 0x9cc27a]]);
    // a raised tatami corner with a low table and cushions
    const tx = b.x + 20, ty = b.y + 160;
    box(scene, { x: tx, y: ty, w: 120, h: 92, height: 8, color: 0xc9b77a, top: 0xd9cf8f });
    const tg = k.at(tx + 120, ty + 92, 0.1);
    tg.lineStyle(1, 0x9b8f5a, 0.8);
    for (const dx of [40, 80]) { const a = iso(tx + dx, ty, 8), z = iso(tx + dx, ty + 92, 8); tg.lineBetween(a.x, a.y, z.x, z.y); }
    const mid = iso(tx, ty + 46, 8), mid2 = iso(tx + 120, ty + 46, 8);
    tg.lineBetween(mid.x, mid.y, mid2.x, mid2.y);
    box(scene, { x: tx + 34, y: ty + 30, w: 52, h: 32, z: 8, height: 14, color: 0x6b4f2e, top: 0x8b6b48 });
    for (const [cx, cy] of [[tx + 12, ty + 36], [tx + 92, ty + 36]]) box(scene, { x: cx, y: cy, w: 18, h: 20, z: 8, height: 4, color: 0x9b6fb0 });
    const tea = scene.add.graphics().setDepth(isoDepth(tx + 86, ty + 62) + 0.2);
    sprite(tea, "bowl", iso(tx + 52, ty + 46, 22), 0x9cc27a);
    sprite(tea, "mochi", iso(tx + 70, ty + 44, 22), 0xf7c6d4);
    k.plant(350, 246, 1.2, 0x7fa35b);
    k.aFrame(250, 246, [0x9cc27a, 0xffffff, 0xf7c6d4]);
    k.rug(150, 228, 80, 30, 0x9cc27a);
  },

  post(k, scene, b, st) {
    // a wall of brass P.O. boxes, a clock, a stamp poster, a shelf of parcels
    k.back(24, 170, 28, 100, 0x8b5e3c);
    for (let col = 0; col < 6; col++) {
      for (let row = 0; row < 4; row++) {
        const x0 = 30 + col * 23, z0 = 34 + row * 16;
        k.back(x0, x0 + 19, z0, z0 + 12, 0xe8c26b);
        k.back(x0 + 8, x0 + 11, z0 + 4, z0 + 7, 0x5a3d2b);
      }
    }
    const clock = scene.add.graphics().setDepth(k.wallDepth + 0.2);
    const cp = k.R(210, WALL, 86);
    clock.fillStyle(0xffffff).fillCircle(cp.x, cp.y, 12);
    clock.lineStyle(2.5, INK).strokeCircle(cp.x, cp.y, 12).lineBetween(cp.x, cp.y, cp.x, cp.y - 8).lineBetween(cp.x, cp.y, cp.x + 6, cp.y + 2);
    k.framed("back", 236, 296, 40, 96, 0x3d5a80, 0xb6dcf5, 4);
    k.back(248, 284, 58, 84, 0xffffff);
    k.back(256, 276, 64, 78, 0xe05d5d);
    k.shelf(304, 356, 64, [["parcel"], ["parcel", 0xc9a27e], ["parcel"]]);
    k.lamp(200, 60);
    // a notice board with colourful notes on the left wall
    k.framed("left", 110, 210, 44, 92, 0xa8744c, 0xd9a96b);
    [[120, 60, 0xfff1b8], [146, 70, 0xb6dcf5], [172, 56, 0xffc2cf], [188, 74, 0xb9e8c8], [130, 78, 0xffffff]].forEach(([dy, z, c]) => k.left(dy, dy + 16, z, z + 12, c));
    // the counter: a scale, a stack of parcels, a stamp book
    const c = counterOf(b);
    box(scene, { x: c.x + 30, y: c.y + 4, w: 26, h: 18, z: 30, height: 4, color: 0x9aa0ad, depth: isoDepth(c.x + c.w, c.y + c.h) + 0.2 });
    k.onCounter([[90, "parcel"], [108, "parcel", 0xc9a27e], [200, "frame", 0xe05d5d], [230, "plant"]]);
    // a red post box by the door, queue posts with a rope, mail sacks and parcels
    const pb = k.at(b.x + 70, b.y + 250, 0.1);
    cylinder(pb, b.x + 60, b.y + 240, 13, 0, 52, 0xd9534f, 0xe86a6a);
    const pt = iso(b.x + 60, b.y + 240, 52);
    pb.fillStyle(0xd9534f).fillEllipse(pt.x, pt.y - 2, 28, 16);
    pb.fillStyle(0x3a2a26).fillRect(pt.x - 7, pt.y + 10, 14, 3);
    pb.fillStyle(0xffffff).fillRect(pt.x - 5, pt.y + 20, 10, 6);
    const q = k.at(b.x + 240, b.y + 190, 0.1);
    const posts = [[150, 170], [195, 170], [240, 170]];
    posts.forEach(([dx, dy]) => cylinder(q, b.x + dx, b.y + dy, 3, 0, 32, 0xc9a227, 0xe8c26b));
    q.lineStyle(2.5, 0xe05d5d);
    for (let i = 0; i < posts.length - 1; i++) {
      const a = iso(b.x + posts[i][0], b.y + posts[i][1], 28), z = iso(b.x + posts[i + 1][0], b.y + posts[i + 1][1], 28);
      q.beginPath().moveTo(a.x, a.y).lineTo((a.x + z.x) / 2, (a.y + z.y) / 2 + 5).lineTo(z.x, z.y).strokePath();
    }
    // (the door is on the east wall, so the parcels and the mail sack stay on the west side)
    for (const [dx, dy, w, h, ht, col] of [[30, 190, 30, 26, 22, 0xd9a96b], [36, 194, 20, 18, 14, 0xc9a27e]]) {
      box(scene, { x: b.x + dx, y: b.y + dy, w, h, z: dx === 36 ? 22 : 0, height: ht, color: col });
    }
    const sack = k.at(b.x + 124, b.y + 260, 0.1);
    const sp = iso(b.x + 120, b.y + 252);
    sack.fillStyle(0xe3d3b0).fillEllipse(sp.x, sp.y - 12, 26, 26);
    sack.lineStyle(1.5, INK, 0.7).strokeEllipse(sp.x, sp.y - 12, 26, 26);
    sack.fillStyle(0x3d5a80).fillRect(sp.x - 6, sp.y - 16, 12, 6);
    k.plant(28, 160, 1, 0x6fb466);
    k.rug(140, 228, 100, 30, 0xf0a35e);
  },

  apartments(k, scene, b, st) {
    // two flat doors with number plates, a staircase going up, a notice board and a key rack
    for (const [dx, no] of [[30, "101"], [100, "102"]]) {
      k.framed("back", dx, dx + 50, 0, 84, 0x6b4f2e, 0xc98f5c, 4);
      k.back(dx + 8, dx + 42, 10, 40, 0xb87d4b);
      k.back(dx + 8, dx + 42, 46, 76, 0xb87d4b);
      const plate = k.R(dx + 25, WALL, 90);
      scene.add.text(plate.x, plate.y, no, { fontFamily: "Nunito, system-ui", fontSize: "10px", fontStyle: "bold", color: "#6b4a3a", backgroundColor: "#fff6e6", padding: { x: 3, y: 1 } })
        .setOrigin(0.5, 1).setDepth(k.wallDepth + 0.3);
      const knob = k.R(dx + 40, WALL, 40);
      k.wall.fillStyle(0xe8c26b).fillCircle(knob.x, knob.y, 2.5);
    }
    for (let i = 0; i < 7; i++) {
      box(scene, { x: b.x + 170 + i * 14, y: b.y + 16, w: 14, h: 40, height: 8 + i * 12, color: 0xc98f5c, top: 0xe8c9a3, depth: k.wallDepth + 0.1 + i * 0.01 });
    }
    k.framed("back", 278, 348, 50, 98, 0xa8744c, 0xd9a96b);
    [[284, 70, 0xfff1b8], [306, 80, 0xb6dcf5], [326, 62, 0xffc2cf], [300, 58, 0xffffff]].forEach(([dx, z, c]) => k.back(dx, dx + 16, z, z + 12, c));
    k.back(290, 346, 30, 33, INK);
    [0xf28c8c, 0x8fc7e8, 0xf2c84b, 0x9ed8ab].forEach((c, i) => {
      const p = k.R(298 + i * 13, WALL, 28);
      k.wall.fillStyle(num(c)).fillCircle(p.x, p.y + 3, 3);
    });
    k.lamp(160, 92);
    // shiny mailboxes on the left wall
    k.left(110, 226, 26, 86, 0x9aa0ad);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 3; row++) {
        const y0 = 114 + col * 28, z0 = 30 + row * 18;
        k.left(y0, y0 + 24, z0, z0 + 14, 0xd6dae3);
        k.left(y0 + 9, y0 + 15, z0 + 9, z0 + 11, INK);
      }
    }
    // the manager's desk: a bell, a laptop, a key tray
    const c = counterOf(b);
    k.onCounter([[16, "plant"], [40, "frame", 0x8fc7e8], [90, "cup", 0xf28c8c]]);
    const bell = scene.add.graphics().setDepth(isoDepth(c.x + c.w, c.y + c.h) + 0.4);
    const bp = iso(c.x + 110, c.y + 14, 30);
    bell.fillStyle(0xe8c26b).slice(bp.x, bp.y, 6, Math.PI, 0, false).fillPath();
    bell.fillStyle(0x9aa0ad).fillRect(bp.x - 7, bp.y, 14, 2);
    // a sofa, a coffee table, plants, an umbrella stand
    longBox(scene, { x: b.x + 30, y: b.y + 160, w: 110, h: 34, height: 14, color: 0x8fa8d8 });
    longBox(scene, { x: b.x + 30, y: b.y + 156, w: 110, h: 10, z: 14, height: 20, color: 0x7b93c8 });
    for (const dx of [26, 140]) box(scene, { x: b.x + dx, y: b.y + 158, w: 8, h: 36, height: 24, color: 0x7b93c8 });
    const cush = scene.add.graphics().setDepth(isoDepth(b.x + 140, b.y + 194) + 0.2);
    [[55, 0xf7c6d4], [110, 0xffe08a]].forEach(([dx, col]) => {
      const p = iso(b.x + dx, b.y + 172, 20);
      cush.fillStyle(col).fillRoundedRect(p.x - 9, p.y - 10, 18, 14, 5);
    });
    longBox(scene, { x: b.x + 50, y: b.y + 214, w: 70, h: 26, height: 14, color: 0xc98f5c, top: 0xe8c9a3 });
    const tt = scene.add.graphics().setDepth(isoDepth(b.x + 120, b.y + 240) + 0.2);
    sprite(tt, "cup", iso(b.x + 72, b.y + 226, 14), 0x8fc7e8);
    sprite(tt, "plant", iso(b.x + 98, b.y + 226, 14));
    k.rug(24, 150, 140, 100, 0xf3e1c4, 0xc9a27e);
    k.plant(350, 250, 1.3, 0x5fa865);
    k.plant(180, 250, 0.9);
    const um = k.at(b.x + 245, b.y + 255, 0.1);
    cylinder(um, b.x + 245, b.y + 250, 7, 0, 22, 0x5c5a9e, 0x7b78c0);
    const up = iso(b.x + 245, b.y + 250, 22);
    um.lineStyle(2, 0xe05d5d).lineBetween(up.x - 2, up.y, up.x - 6, up.y - 18);
    um.lineStyle(2, 0xf2c84b).lineBetween(up.x + 2, up.y, up.x + 5, up.y - 16);
  },

  bank(k, scene, b, st) {
    // left half: the bank (a logo, a clock, a rates board); right half: the phone shop (a wall of phones)
    k.framed("back", 30, 120, 44, 100, 0x2f5d8a, 0xeaf2fb, 4);
    k.back(52, 98, 62, 92, 0xe8c26b);                          // a gold coin logo
    k.back(60, 90, 70, 84, 0xf6d98a);
    k.back(73, 77, 66, 88, 0xc9a227);
    const clock = scene.add.graphics().setDepth(k.wallDepth + 0.2);
    const cp = k.R(150, WALL, 84);
    clock.fillStyle(0xffffff).fillCircle(cp.x, cp.y, 11);
    clock.lineStyle(2.5, INK).strokeCircle(cp.x, cp.y, 11).lineBetween(cp.x, cp.y, cp.x, cp.y - 7).lineBetween(cp.x, cp.y, cp.x + 5, cp.y + 2);
    k.framed("back", 175, 225, 40, 96, 0x3a3a48, 0x33493f, 3);   // a rates board
    [52, 62, 72, 82].forEach((z, i) => k.back(182, 218 - (i % 2) * 8, z, z + 3, [0x9ed8ab, 0xffe58a][i % 2]));
    // the phone wall: two rows of phones in different colours, and a SIM card poster
    k.back(236, 356, 30, 104, 0xdfe9f3);
    for (let row = 0; row < 2; row++) {
      k.shelf(240, 352, 36 + row * 32, [], 0x9aa0ad);
      for (let i = 0; i < 6; i++) {
        const x0 = 246 + i * 18, z0 = 42 + row * 32;
        k.back(x0, x0 + 11, z0, z0 + 20, 0x3a3a48);
        k.back(x0 + 1.5, x0 + 9.5, z0 + 3, z0 + 18, [0x8fc7e8, 0xffc2cf, 0xb9e8c8, 0xffe08a, 0xd9c6f2, 0xffffff][(i + row) % 6]);
      }
    }
    k.lamp(130, 58);
    k.lamp(300, 108, 0x8fc7e8);
    // the left wall: an ATM and a rack of leaflets
    k.framed("left", 60, 120, 20, 96, 0x6b7a8f, 0xc9d3e0, 4);
    k.left(72, 108, 60, 84, 0x2f5d8a);
    k.left(76, 104, 64, 80, 0x8fc7e8);
    k.left(78, 104, 34, 50, 0x9aa0ad);
    k.framed("left", 150, 220, 40, 86, 0xa8744c, 0xf1e4cc, 3);
    [[156, 0xffc2cf], [172, 0xb6dcf5], [188, 0xb9e8c8], [204, 0xfff1b8]].forEach(([dy, c]) => k.left(dy, dy + 13, 48, 78, c));
    // on the counter: a glass partition, a card machine, a pen on a chain, a bowl of sweets, a plant
    const c = counterOf(b);
    const gdepth = isoDepth(c.x + c.w, c.y + c.h) + 0.35;
    for (const dx of [0, c.w / 2]) box(scene, { x: c.x + dx + 10, y: c.y + 2, w: c.w / 2 - 30, h: 4, z: 30, height: 36, color: 0xd6eef7, alpha: 0.35, depth: gdepth, edge: false });
    box(scene, { x: c.x + 70, y: c.y + 8, w: 16, h: 12, z: 30, height: 8, color: 0x3a3a48, depth: gdepth + 0.1 });
    k.onCounter([[120, "bowl", 0xf7a8bf], [190, "jar", 0xffe08a], [236, "plant"]]);
    // a ticket machine, queue posts and a waiting bench
    box(scene, { x: b.x + 330, y: b.y + 140, w: 20, h: 14, height: 46, color: 0xe05d5d, top: 0xffffff });
    const q = k.at(b.x + 230, b.y + 190, 0.1);
    const posts = [[140, 172], [185, 172], [230, 172]];
    posts.forEach(([dx, dy]) => cylinder(q, b.x + dx, b.y + dy, 3, 0, 32, 0x9aa0ad, 0xd6dae3));
    q.lineStyle(2.5, 0x2f5d8a);
    for (let i = 0; i < posts.length - 1; i++) {
      const a = iso(b.x + posts[i][0], b.y + posts[i][1], 28), z = iso(b.x + posts[i + 1][0], b.y + posts[i + 1][1], 28);
      q.beginPath().moveTo(a.x, a.y).lineTo((a.x + z.x) / 2, (a.y + z.y) / 2 + 5).lineTo(z.x, z.y).strokePath();
    }
    longBox(scene, { x: b.x + 40, y: b.y + 236, w: 70, h: 22, height: 14, color: 0x5b8fc2, top: 0x7fb0d9 });
    longBox(scene, { x: b.x + 40, y: b.y + 232, w: 70, h: 5, z: 14, height: 14, color: 0x4a7fb0 });
    k.plant(340, 262, 0.9, 0x6fb466);
    k.plant(24, 196, 0.9, 0x86c97a);
    k.rug(130, 222, 120, 34, 0x7fb0d9);
  },
};

/** Floors: warm planks for the cosy places, tiles for the others (places/<id>.js → interior.floor). */
const interiorOf = b => placeById(b.id)?.interior || {};

export function drawFloor(scene, b) {
  const f = scene.add.graphics().setDepth(-8000);
  if (interiorOf(b).floor === "planks") {
    flat(f, b.x, b.y, b.w, b.h, b.floor);
    const rnd = new Phaser.Math.RandomDataGenerator([b.id]);
    for (let y = b.y; y < b.y + b.h; y += 20) {
      flat(f, b.x, y, b.w, 1.5, shade(b.floor, -0.08));
      for (let x = b.x + rnd.between(0, 60); x < b.x + b.w; x += 90 + rnd.between(0, 40)) flat(f, x, y, 1.5, 20, shade(b.floor, -0.06));
    }
  } else {
    const T = 38;
    for (let x = b.x; x < b.x + b.w; x += T) {
      for (let y = b.y; y < b.y + b.h; y += T) {
        const even = (((x - b.x) / T) + ((y - b.y) / T)) % 2 === 0;
        flat(f, x, y, Math.min(T, b.x + b.w - x), Math.min(T, b.y + b.h - y), even ? b.floor : shade(b.floor, -0.05));
      }
    }
  }
}

export function drawInterior(scene, b, st) {
  const k = roomKit(scene, b, st);
  INTERIORS[interiorOf(b).art || b.id]?.(k, scene, b, st);
}
