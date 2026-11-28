/* global Phaser */
// The town drawn in an isometric 3D-style view. The game logic (positions, collisions, the
// server) stays on the flat top-down map in shared/world.js; this module only projects that map
// onto the screen: logical x runs down-right, logical y runs down-left, and z goes straight up.
// Depth sorting: everything that stands in the world uses the screen y of its front base point.
//
// Performance: street furniture and trees are drawn once into textures and reused as images
// (one draw call each, shared GPU texture), instead of a vector drawing per object.
import {
  WORLD, BUILDINGS, STREET, SIDEWALK_TOP, SIDEWALK_BOTTOM, CAMPUS, MARKET, PLAZA, PARK, FOUNTAIN, POND,
  TERRACE, BUS_STOP, HOUSES, KTOWN, STATION_ROAD, STATION_WALKS, MAPLE_LANE, MAPLE_WALK,
  buildColliders, counterOf, doorOf, outdoorSolids,
} from "/shared/world.js";
import { TOWN_TEXT, OPEN } from "/shared/townText.js";
import {
  K, iso, isoDepth, P, poly, flat, box, longBox, pieces, shade, label, num, WALL, BACK_H, cylinder,
} from "./isoKit.js";
import { drawFloor, drawInterior } from "./isoInteriors.js";
import { placeById, DRIVE_THRU, PLACE_PROPS, PLACES, signLine, signLines, districtOfPlace, DISTRICTS } from "/shared/places.js";

export { K, iso, isoDepth };

const MARGIN = 320;   // decorative grass around the walkable map

// Things that turn see-through while the player stands in a given area (set by drawTown).
let fadeWhenInside = [];

/** Objects that fade (awnings), which must stay as they are when the town is baked. */
export const fadingObjects = () => new Set(fadeWhenInside.flatMap(f => f.objects));

/** Call every frame with the player's map position. */
export function updateFades(x, y) {
  for (const f of fadeWhenInside) {
    const inside = x >= f.area.x && x <= f.area.x + f.area.w && y >= f.area.y && y <= f.area.y + f.area.h;
    const alpha = inside ? 0.25 : 1;
    if (f.objects[0].alpha !== alpha) f.objects.forEach(o => o.setAlpha(alpha));
  }
}

/** Screen-space rectangle the camera may show. */
/** The camera's bounds for a subway-only district (its area plus a margin of greenery): you only see that district. */
export function regionBounds(r, m = 260) {
  const left = iso(r.x - m, r.y + r.h + m).x, right = iso(r.x + r.w + m, r.y - m).x;
  const top = iso(r.x - m, r.y - m).y - 160, bottom = iso(r.x + r.w + m, r.y + r.h + m).y;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function isoBounds() {
  const a = iso(-MARGIN / 2, WORLD.height + MARGIN / 2), b = iso(WORLD.width + MARGIN / 2, WORLD.top - MARGIN / 2);
  const top = iso(KTOWN.x, WORLD.top).y - 220, bottom = iso(WORLD.width, WORLD.height).y + 90;
  return { x: a.x, y: top, w: b.x - a.x, h: bottom - top };
}
const xy = (x, y) => { const p = iso(x, y); return [p.x, p.y]; };

// ---------------------------------------------------------------- reusable decoration textures
// Each texture is drawn around a base point (ox, oy) = the object's foot on the ground.
const TEX = {};
const rel = (ox, oy) => (dx, dy, z = 0) => ({ x: ox + (dx - dy) * K, y: oy + ((dx + dy) * K) / 2 - z });

/** A box drawn relative to a texture's base point (same faces as isoKit's box). */
function relBox(g, R, { x, y, w, h, z = 0, height, color, top, south, east }) {
  const z1 = z + height, pt = (a, b, c) => { const p = R(a, b, c); return new Phaser.Geom.Point(p.x, p.y); };
  poly(g, south ?? shade(color, -0.1), [pt(x, y + h, z), pt(x + w, y + h, z), pt(x + w, y + h, z1), pt(x, y + h, z1)]);
  poly(g, east ?? shade(color, -0.2), [pt(x + w, y, z), pt(x + w, y + h, z), pt(x + w, y + h, z1), pt(x + w, y, z1)]);
  poly(g, top ?? color, [pt(x, y, z1), pt(x + w, y, z1), pt(x + w, y + h, z1), pt(x, y + h, z1)]);
}

function makeTex(scene, key, w, h, ox, oy, draw) {
  TEX[key] = { w, h, ox, oy };
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g, rel(ox, oy), ox, oy);
  g.generateTexture(key, w, h);
  g.destroy();
}

/** Put a decoration texture at a map position; depth from its footprint's front corner. */
function place(scene, key, x, y, front = { dx: 0, dy: 0 }) {
  const t = TEX[key], p = iso(x, y);
  return scene.add.image(p.x, p.y, key).setOrigin(t.ox / t.w, t.oy / t.h).setDepth(isoDepth(x + front.dx, y + front.dy));
}

function makeTextures(scene) {
  for (const [key, colors] of [["tree", [0x5fa865, 0x75bd6f, 0x93d07f]], ["blossom", [0xec9bb4, 0xf6b8ca, 0xfdd6e1]], ["autumn", [0xd9732b, 0xe8a14b, 0xf2c84b]]]) {
    makeTex(scene, key, 70, 96, 35, 86, (g, R, ox, oy) => {
      const [dark, mid, light] = colors;
      g.fillStyle(0x000000, 0.13).fillEllipse(ox, oy, 44, 16);
      g.fillStyle(0x9a6b48).fillRoundedRect(ox - 5, oy - 30, 10, 30, 3);
      g.fillStyle(dark).fillCircle(ox - 12, oy - 42, 17).fillCircle(ox + 12, oy - 42, 17).fillCircle(ox, oy - 56, 20);
      g.fillStyle(mid).fillCircle(ox - 6, oy - 52, 15).fillCircle(ox + 9, oy - 47, 12);
      g.fillStyle(light).fillCircle(ox - 9, oy - 59, 7);
    });
  }
  makeTex(scene, "lamp", 34, 92, 17, 84, (g, R, ox, oy) => {
    relBox(g, R, { x: -3, y: -3, w: 6, h: 6, height: 62, color: 0x4a4e69 });
    const p = R(0, 0, 66);
    g.fillStyle(0xfff2b3, 0.35).fillCircle(p.x, p.y, 13);
    g.fillStyle(0xffe58a).fillCircle(p.x, p.y, 7);
    g.fillStyle(0x4a4e69).fillRect(p.x - 6, p.y - 9, 12, 3);
  });
  // All textures are centred on the object's middle, so colliders and pictures line up.
  makeTex(scene, "bench", 64, 58, 32, 42, (g, R) => { // 60 long along map x
    relBox(g, R, { x: -30, y: -7, w: 60, h: 14, height: 10, color: 0xc08a5a });
    relBox(g, R, { x: -30, y: -11, w: 60, h: 4, z: 10, height: 12, color: 0xb07d4f });
  });
  makeTex(scene, "benchY", 64, 58, 32, 42, (g, R) => { // 60 long along map y
    relBox(g, R, { x: -7, y: -30, w: 14, h: 60, height: 10, color: 0xc08a5a });
    relBox(g, R, { x: -11, y: -30, w: 4, h: 60, z: 10, height: 12, color: 0xb07d4f });
  });
  makeTex(scene, "bin", 26, 40, 13, 32, (g, R) => {
    relBox(g, R, { x: -6, y: -6, w: 12, h: 12, height: 22, color: 0x5f7d4a, top: 0x3d5a35 });
    relBox(g, R, { x: -7, y: -7, w: 14, h: 14, z: 22, height: 3, color: 0x4a6b3a });
  });
  makeTex(scene, "mailbox", 30, 52, 15, 44, (g, R) => {
    relBox(g, R, { x: -2, y: -2, w: 4, h: 4, height: 20, color: 0x3a3a48 });
    relBox(g, R, { x: -8, y: -6, w: 16, h: 12, z: 20, height: 18, color: 0x2f5d8a, top: 0x4a7fb0 });
  });
  makeTex(scene, "bikerack", 60, 44, 30, 30, (g, R) => {
    g.lineStyle(2.5, 0x8d99ae);
    for (let i = 0; i < 4; i++) {
      const a = R(i * 12 - 22, 0, 0), b = R(i * 12 - 22, 0, 16), c = R(i * 12 - 14, 0, 16), d = R(i * 12 - 14, 0, 0);
      g.strokePoints([a, b, c, d].map(p => new Phaser.Geom.Point(p.x, p.y)), false);
    }
    const w1 = R(-8, 3, 8);
    g.lineStyle(2, 0x3a3a48).strokeCircle(w1.x - 6, w1.y, 6).strokeCircle(w1.x + 8, w1.y + 4, 6);
    g.lineStyle(2, 0xe05d5d).lineBetween(w1.x - 6, w1.y, w1.x + 8, w1.y + 4);
  });
  makeTex(scene, "flowerbed", 50, 40, 25, 26, (g, R) => { // 40 × 20
    relBox(g, R, { x: -20, y: -10, w: 40, h: 20, height: 8, color: 0xc9a27e, top: 0x7a5a3a });
    [[-12, -4, 0xff8fa3], [0, 0, 0xffd166], [12, -4, 0xc39bff], [-6, 5, 0xff6b6b], [8, 5, 0xffffff]].forEach(([dx, dy, c]) => {
      const p = R(dx, dy, 12);
      g.fillStyle(0x6fb466).fillCircle(p.x, p.y + 2, 4.5);
      g.fillStyle(c).fillCircle(p.x, p.y - 1, 3.2);
    });
  });
  makeTex(scene, "bush", 40, 32, 20, 26, (g, R, ox, oy) => {
    g.fillStyle(0x5fa865).fillCircle(ox - 8, oy - 8, 9).fillCircle(ox + 8, oy - 8, 9).fillCircle(ox, oy - 14, 10);
    g.fillStyle(0x86c97a).fillCircle(ox - 3, oy - 16, 4);
  });
  makeTex(scene, "pot", 26, 40, 13, 32, (g, R, ox, oy) => {
    relBox(g, R, { x: -6, y: -6, w: 12, h: 12, height: 12, color: 0xd98d63 });
    g.fillStyle(0x5fa865).fillCircle(ox - 5, oy - 20, 7).fillCircle(ox + 5, oy - 20, 7).fillCircle(ox, oy - 27, 8);
  });
  makeTex(scene, "table", 70, 92, 35, 70, (g, R) => { // a café table with stools and a parasol
    for (const [dx, dy] of [[-20, 0], [20, 0]]) relBox(g, R, { x: dx - 5, y: dy - 5, w: 10, h: 10, height: 14, color: 0xd9b38c });
    relBox(g, R, { x: -2, y: -2, w: 4, h: 4, height: 22, color: 0x8b6b52 });
    relBox(g, R, { x: -14, y: -14, w: 28, h: 28, z: 22, height: 3, color: 0xffffff });
    relBox(g, R, { x: -1.5, y: -1.5, w: 3, h: 3, z: 25, height: 40, color: 0x8b6b52 });
    const c = R(0, 0, 64);
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
      const p0 = R(Math.cos(a0) * 30, Math.sin(a0) * 30, 54), p1 = R(Math.cos(a1) * 30, Math.sin(a1) * 30, 54);
      g.fillStyle(i % 2 ? 0xffffff : 0xe05d5d).fillTriangle(c.x, c.y, p0.x, p0.y, p1.x, p1.y);
    }
  });
  makeTex(scene, "aframe", 34, 44, 17, 38, (g, R, ox, oy) => {
    g.fillStyle(0xa8744c).fillRect(ox - 13, oy - 34, 26, 34);
    g.fillStyle(0x33493f).fillRect(ox - 10, oy - 31, 20, 22);
    [0xf2c84b, 0xf7a8bf, 0xffffff].forEach((c, i) => g.fillStyle(c).fillRect(ox - 7, oy - 27 + i * 6, 14 - i * 3, 2));
  });
  makeTex(scene, "noticeboard", 60, 96, 30, 70, (g, R) => {
    for (const dy of [-24, 20]) relBox(g, R, { x: -2, y: dy - 2, w: 4, h: 4, height: 70, color: 0x8b5e3c });
    relBox(g, R, { x: -3, y: -26, w: 4, h: 48, z: 24, height: 46, color: 0xa8744c, east: 0xd9b88a });
    [[-18, 56, 0xfff1b8], [-4, 40, 0xb6dcf5], [10, 60, 0xffc2cf], [-10, 30, 0xffffff]].forEach(([dy, z, c]) => {
      const a = R(2, dy, z), b = R(2, dy + 10, z), cc = R(2, dy + 10, z - 12), d = R(2, dy, z - 12);
      g.fillStyle(c).fillPoints([a, b, cc, d].map(p => new Phaser.Geom.Point(p.x, p.y)), true);
    });
  });
  makeTex(scene, "pigeon", 22, 18, 11, 15, (g, R, ox, oy) => {
    g.fillStyle(0x000000, 0.12).fillEllipse(ox, oy, 14, 4);
    g.fillStyle(0x8d93a8).fillEllipse(ox, oy - 6, 13, 8);
    g.fillStyle(0x6f7590).fillEllipse(ox - 2, oy - 6, 7, 5);
    g.fillStyle(0x9aa6b8).fillCircle(ox + 6, oy - 10, 3.6);
    g.fillStyle(0x7bc8a4).fillCircle(ox + 4, oy - 8, 1.6);
    g.fillStyle(0xf2a03d).fillTriangle(ox + 9, oy - 10, ox + 12, oy - 9, ox + 9, oy - 8);
    g.fillStyle(0x222222).fillCircle(ox + 7, oy - 11, 0.9);
  });
  makeTex(scene, "duck", 26, 20, 13, 14, (g, R, ox, oy) => {
    g.fillStyle(0xffffff).fillEllipse(ox, oy - 4, 18, 9);
    g.fillStyle(0xffffff).fillCircle(ox + 7, oy - 10, 4.5);
    g.fillStyle(0xf2a03d).fillTriangle(ox + 10, oy - 11, ox + 14, oy - 10, ox + 10, oy - 9);
    g.fillStyle(0x222222).fillCircle(ox + 8, oy - 11, 0.9);
  });
}

// ---------------------------------------------------------------- ground
function drawGround(scene) {
  const g = scene.add.graphics().setDepth(-10000);
  const m = MARGIN, W = WORLD.width, H = WORLD.height;
  flat(g, -m, WORLD.top - m, W + 2 * m, H - WORLD.top + 2 * m, 0xa9d98f);
  flat(g, 0, WORLD.top, W, H - WORLD.top, 0x9fd18b);
  const rnd = new Phaser.Math.RandomDataGenerator(["lingua"]);
  for (let i = 0; i < 380; i++) {
    const p = iso(rnd.between(-m, W + m), rnd.between(-m, H + m));
    g.fillStyle(rnd.pick([0x8cc477, 0xb5e09c, 0x92c97c]), 0.9).fillEllipse(p.x, p.y, rnd.between(6, 12), rnd.between(3, 5));
  }

  const s = scene.add.graphics().setDepth(-9000);
  const paving = (x, y, w, h, color = 0xf1e9da, line = 0xdcd2bf, step = 35) => {
    flat(s, x, y, w, h, color);
    s.lineStyle(1, line, 1);
    for (let a = x; a <= x + w; a += step) s.lineBetween(...xy(a, y), ...xy(a, y + h));
    for (let b = y + step; b < y + h; b += step) s.lineBetween(...xy(x, b), ...xy(x + w, b));
  };
  // the town square (warm stone in a pattern), the café terrace (wooden deck)
  paving(PLAZA.x, PLAZA.y, PLAZA.w, PLAZA.h, 0xeadcc4, 0xd8c6a6, 40);
  for (let r = 1; r <= 3; r++) { // rings of darker stone around the fountain
    s.lineStyle(3, 0xd2bd98, 0.8);
    const pts = [];
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(new Phaser.Geom.Point(...xy(FOUNTAIN.x + Math.cos(a) * (FOUNTAIN.r + 40 * r), FOUNTAIN.y + Math.sin(a) * (FOUNTAIN.r + 40 * r)))); }
    s.strokePoints(pts, false);
  }
  flat(s, TERRACE.x, TERRACE.y, TERRACE.w, TERRACE.h, 0xd9b38c);
  s.lineStyle(1, 0xc49a6e, 1);
  for (let y = TERRACE.y + 16; y < TERRACE.y + TERRACE.h; y += 16) s.lineBetween(...xy(TERRACE.x, y), ...xy(TERRACE.x + TERRACE.w, y));
  // park paths (gravel) around the pond
  flat(s, PARK.x + 30, PARK.y + 40, PARK.w - 70, 36, 0xe8dcc0);
  flat(s, PARK.x + 30, PARK.y + PARK.h - 70, PARK.w - 70, 36, 0xe8dcc0);
  flat(s, PARK.x + 30, PARK.y + 40, 36, PARK.h - 74, 0xe8dcc0);
  flat(s, PARK.x + PARK.w - 76, PARK.y + 40, 36, PARK.h - 74, 0xe8dcc0);

  // sidewalks along Main Street, Station Road and Maple Lane
  paving(-m, SIDEWALK_TOP.y, WORLD.width + 2 * m, SIDEWALK_TOP.h);
  paving(-m, SIDEWALK_BOTTOM.y, PLAZA.x + m, SIDEWALK_BOTTOM.h);
  paving(PLAZA.x, SIDEWALK_BOTTOM.y, W + m - PLAZA.x, SIDEWALK_BOTTOM.h);
  for (const w of STATION_WALKS) paving(w.x, -40, w.w, H + 80);
  paving(MAPLE_WALK.x - m, MAPLE_WALK.y, MAPLE_WALK.w + m, MAPLE_WALK.h);
  // curbs
  flat(s, -m, STREET.y - 6, W + 2 * m, 6, 0xcfc4b0);
  flat(s, -m, STREET.y + STREET.h, W + 2 * m, 6, 0xcfc4b0);
  // the roads
  const road = 0x6f7388, line = 0xf5efe0;
  flat(s, -m, STREET.y, W + 2 * m, STREET.h, road);
  for (let x = -m + 10; x < W + m; x += 70) if (x + 38 < STATION_ROAD.x || x > STATION_ROAD.x + STATION_ROAD.w) flat(s, x, STREET.y + STREET.h / 2 - 3, 38, 6, line);
  flat(s, STATION_ROAD.x, -40, STATION_ROAD.w, H + 80, road);
  for (let y = -30; y < H + 40; y += 70) if (y + 38 < STREET.y || y > STREET.y + STREET.h) flat(s, STATION_ROAD.x + STATION_ROAD.w / 2 - 3, y, 6, 38, line);
  flat(s, MAPLE_LANE.x - m, MAPLE_LANE.y, MAPLE_LANE.w + m, MAPLE_LANE.h, 0x8a8ea0);
  // zebra crossings on all four sides of the crossroads, and one to the square
  const zebraX = (x, y0, y1) => { for (let x0 = x; x0 < x + 96; x0 += 16) flat(s, x0, y0, 9, y1 - y0, line); };
  const zebraY = (y, x0, x1) => { for (let y0 = y; y0 < y + 96; y0 += 16) flat(s, x0, y0, x1 - x0, 9, line); };
  zebraX(STATION_ROAD.x - 104, STREET.y + 8, STREET.y + STREET.h - 8);
  zebraX(STATION_ROAD.x + STATION_ROAD.w + 8, STREET.y + 8, STREET.y + STREET.h - 8);
  zebraY(STREET.y - 104, STATION_ROAD.x + 8, STATION_ROAD.x + STATION_ROAD.w - 8);
  zebraY(SIDEWALK_BOTTOM.y + SIDEWALK_BOTTOM.h + 8, STATION_ROAD.x + 8, STATION_ROAD.x + STATION_ROAD.w - 8);
  zebraX(PLAZA.x + 462, STREET.y + 8, STREET.y + STREET.h - 8);
  // paths from each door to the nearest walkway
  for (const b of BUILDINGS.filter(b => districtOfPlace(b.id) === "main")) {
    const d = doorOf(b);
    if (d.side === "south") flat(s, d.x0, b.y + b.h, b.door, (b.y + b.h < SIDEWALK_TOP.y ? SIDEWALK_TOP.y : MAPLE_WALK.y) - (b.y + b.h), 0xe6d9c2);
    else flat(s, b.x + b.w, d.y0, STATION_WALKS[0].x - (b.x + b.w), b.door, 0xe6d9c2);
  }
  // the pond
  const pond = scene.add.graphics().setDepth(-8800);
  const ell = (rx, ry) => { const pts = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push(new Phaser.Geom.Point(...xy(POND.x + Math.cos(a) * rx, POND.y + Math.sin(a) * ry))); } return pts; };
  pond.fillStyle(0xb9a98a).fillPoints(ell(POND.rx + 10, POND.ry + 10), true);
  pond.fillStyle(0x7fb8d9).fillPoints(ell(POND.rx, POND.ry), true);
  pond.fillStyle(0x9fd0ea).fillPoints(ell(POND.rx * 0.6, POND.ry * 0.5), true);
  for (const [dx, dy] of [[-60, 20], [40, -30], [70, 40]]) { const p = iso(POND.x + dx, POND.y + dy); pond.fillStyle(0x6fb466).fillEllipse(p.x, p.y, 16, 7); }
}

// ---------------------------------------------------------------- buildings
const STYLE = {
  cafe: { wall: "#f7e7d0", trim: "#8b5e3c", roof: "#c98b5a", awning: ["#c98b5a", "#fff6e8"] },
  restaurant: { wall: "#fde3da", trim: "#b4473c", roof: "#e9806e", awning: ["#e9806e", "#ffffff"] },
  clothing: { wall: "#ebe8fb", trim: "#5c5a9e", roof: "#9b97d9", awning: ["#9b97d9", "#ffffff"] },
  matcha: { wall: "#f4ecd8", trim: "#6b4f2e", roof: "#7fa35b", awning: ["#7fa35b", "#fbf6ea"] },
  post: { wall: "#fdf3e1", trim: "#c8553d", roof: "#e07a5f", awning: ["#e07a5f", "#ffffff"] },
  apartments: { wall: "#f6efe6", trim: "#7b6a58", roof: "#a8876a", awning: ["#a8876a", "#fff6e6"] },
  bank: { wall: "#eef3f8", trim: "#2f5d8a", roof: "#5b8fc2", awning: ["#5b8fc2", "#ffffff"] },
};

/** A sign in the language the player is learning; tapping it opens it word by word (see ui/words.js),
 *  or, for a notice-board flyer, its poster and mission (ui/missions.js). */
function readable(scene, obj, text, mission = null) {
  (scene.signs ||= []).push(obj); // so name tags can keep clear of it (TownScene.declutterTags)
  obj.setInteractive({ useHandCursor: true }).on("pointerdown", (_p, _x, _y, ev) => {
    ev?.stopPropagation?.();
    scene.onSignTap?.(text, mission);
  });
  return obj;
}

function drawBuilding(scene, b) {
  const cfg = placeById(b.id)?.building || {};
  const st = STYLE[b.id] || cfg.style; // new places bring their own colours (places/<id>.js → building.style)
  const d = doorOf(b);
  drawFloor(scene, b);

  // walls: tall at the back (north and west), low at the front (south and east) so you can see
  // inside. The back walls sit behind everything in the room.
  const backDepth = isoDepth(b.x + WALL, b.y + WALL) - 1;
  const walls = buildColliders().filter(r => !r.counter && r.x >= b.x && r.x < b.x + b.w && r.y >= b.y && r.y < b.y + b.h);
  for (const r of walls) {
    const back = (r.y === b.y && r.w > r.h) || (r.x === b.x && r.h > r.w);
    for (const p of pieces(r)) {
      const height = back ? BACK_H : 20;
      box(scene, { ...p, height, color: st.wall, south: shade(st.wall, -0.03), east: shade(st.wall, -0.1), top: st.trim, edge: false,
        depth: back ? backDepth : undefined });
      if (back) box(scene, { ...p, z: height, height: 10, color: st.roof, edge: false, depth: backDepth });
    }
  }
  const wains = scene.add.graphics().setDepth(backDepth + 0.2);
  poly(wains, shade(st.wall, -0.07), [P(b.x + WALL, b.y + WALL, 0), P(b.x + b.w - WALL, b.y + WALL, 0), P(b.x + b.w - WALL, b.y + WALL, 26), P(b.x + WALL, b.y + WALL, 26)]);
  poly(wains, shade(st.wall, -0.12), [P(b.x + WALL, b.y + WALL, 0), P(b.x + WALL, b.y + b.h - WALL, 0), P(b.x + WALL, b.y + b.h - WALL, 26), P(b.x + WALL, b.y + WALL, 26)]);

  const c = counterOf(b);
  for (const p of pieces(c)) box(scene, { ...p, height: 30, color: shade(st.roof, 0.05), top: shade(st.roof, 0.22), edge: false });
  drawInterior(scene, b, st);

  // a striped awning over the door on two posts (fades while you're inside, so it never hides you)
  const awning = [];
  if (d.side === "south") {
    const fy = b.y + b.h;
    for (const x of [d.x0 - 12, d.x1 + 6]) awning.push(box(scene, { x, y: fy, w: 6, h: 6, height: 72, color: st.trim, edge: false }));
    const stripes = 8, sw = (b.door + 30) / stripes;
    for (let i = 0; i < stripes; i++) {
      awning.push(box(scene, { x: d.x0 - 15 + i * sw, y: fy - 10, w: sw, h: 34, z: 72, height: 6, color: st.awning[i % 2], edge: false,
        depth: isoDepth(d.x1 + 15, fy + 24) }));
    }
    fadeWhenInside.push({ area: { x: b.x, y: b.y, w: b.w, h: b.h + 30 }, objects: awning });
    if (cfg.decor !== false) {
      for (const dx of [-110, 130]) place(scene, "flowerbed", b.x + b.w / 2 + dx, fy + 16, { dx: 20, dy: 10 });
      for (const x of [d.x0 - 30, d.x1 + 22]) place(scene, "pot", x, fy + 12);
      readable(scene, label(scene, d.x0 - 4, fy + 2, 40, OPEN[scene.profile?.target || "en"], "#2f8f5b", isoDepth(d.x1 + 30, fy + 30), 10), OPEN);
    }
  } else {
    const fx = b.x + b.w;
    for (const y of [d.y0 - 12, d.y1 + 6]) awning.push(box(scene, { x: fx, y, w: 6, h: 6, height: 72, color: st.trim, edge: false }));
    const stripes = 8, sw = (b.door + 30) / stripes;
    for (let i = 0; i < stripes; i++) {
      awning.push(box(scene, { x: fx - 10, y: d.y0 - 15 + i * sw, w: 34, h: sw, z: 72, height: 6, color: st.awning[i % 2], edge: false,
        depth: isoDepth(fx + 24, d.y1 + 15) }));
    }
    fadeWhenInside.push({ area: { x: b.x, y: b.y, w: b.w + 30, h: b.h }, objects: awning });
    for (const y of [d.y0 - 30, d.y1 + 22]) place(scene, "pot", fx + 10, y);
    readable(scene, label(scene, fx + 2, d.y1 + 4, 40, OPEN[scene.profile?.target || "en"], "#2f8f5b", isoDepth(fx + 30, d.y1 + 30), 10), OPEN);
  }

  // the shop's name, high on the back wall: in the language you're learning (tap to translate)
  const { target = "en" } = scene.profile || {};
  const nameLine = signLine({ text: b.name, bilingual: true }, target, b.id); // e.g. "봄 레코드 · Bom Records" in K-Town
  const shown = signLines({ text: b.name, bilingual: true }, target, b.id).replace("\n", "\n   "); // (long ones on two lines)
  readable(scene, label(scene, b.x + b.w / 2, b.y + WALL, BACK_H + 34, `${b.sign} ${shown}`, st.trim, backDepth + 2, 15).setAlign("center"), { ...b.name, [target]: nameLine });
}

// ---------------------------------------------------------------- houses, gateways, the bus stop, the fountain
/** A closed little house with a pitched roof, windows and a door (decoration only). */
function house(scene, h) {
  const g = scene.add.graphics().setDepth(isoDepth(h.x + h.w, h.y + h.h));
  const wall = num(h.wall), roof = num(h.roof), Z = 64, R = 104;
  poly(g, shade(wall, -0.1), [P(h.x, h.y + h.h, 0), P(h.x + h.w, h.y + h.h, 0), P(h.x + h.w, h.y + h.h, Z), P(h.x, h.y + h.h, Z)]);
  poly(g, shade(wall, -0.2), [P(h.x + h.w, h.y, 0), P(h.x + h.w, h.y + h.h, 0), P(h.x + h.w, h.y + h.h, Z), P(h.x + h.w, h.y, Z)]);
  poly(g, shade(wall, -0.2), [P(h.x + h.w, h.y, Z), P(h.x + h.w, h.y + h.h, Z), P(h.x + h.w, h.y + h.h / 2, R)]); // gable
  poly(g, shade(roof, -0.12), [P(h.x, h.y, Z), P(h.x + h.w, h.y, Z), P(h.x + h.w, h.y + h.h / 2, R), P(h.x, h.y + h.h / 2, R)]);
  poly(g, roof, [P(h.x, h.y + h.h, Z), P(h.x + h.w, h.y + h.h, Z), P(h.x + h.w, h.y + h.h / 2, R), P(h.x, h.y + h.h / 2, R)]);
  // windows with a little flower box, and a door
  for (const dx of [0.18, 0.62]) {
    const x0 = h.x + h.w * dx;
    poly(g, 0xcfeaf7, [P(x0, h.y + h.h, 24), P(x0 + 26, h.y + h.h, 24), P(x0 + 26, h.y + h.h, 46), P(x0, h.y + h.h, 46)]);
    poly(g, 0xc9a27e, [P(x0 - 2, h.y + h.h, 18), P(x0 + 28, h.y + h.h, 18), P(x0 + 28, h.y + h.h, 24), P(x0 - 2, h.y + h.h, 24)]);
    [6, 13, 20].forEach((o, i) => { const p = iso(x0 + o, h.y + h.h, 27); g.fillStyle([0xff8fa3, 0xffd166, 0xff8fa3][i]).fillCircle(p.x, p.y, 2.6); });
  }
  const dx = h.x + h.w * 0.44;
  poly(g, 0x8b5e3c, [P(dx, h.y + h.h, 0), P(dx + 20, h.y + h.h, 0), P(dx + 20, h.y + h.h, 40), P(dx, h.y + h.h, 40)]);
  for (const y of [h.y + h.h * 0.3, h.y + h.h * 0.7]) poly(g, 0xcfeaf7, [P(h.x + h.w, y - 12, 26), P(h.x + h.w, y + 12, 26), P(h.x + h.w, y + 12, 46), P(h.x + h.w, y - 12, 46)]);
}

function campusGate(scene) {
  const brick = 0xb5553f, stone = 0xf1e4cc;
  const gx = CAMPUS.x + 20, y0 = SIDEWALK_TOP.y + 4, y1 = SIDEWALK_BOTTOM.y + SIDEWALK_BOTTOM.h - 30;
  const g = scene.add.graphics().setDepth(-8900);
  flat(g, gx + 20, -40, WORLD.width + 400 - gx, WORLD.height + 80, 0x9fd18b);
  flat(g, gx - 10, STREET.y - 6, WORLD.width + 400 - gx, STREET.h + 12, 0xc98f6b);
  for (let x = gx; x < WORLD.width + 380; x += 24) flat(g, x, STREET.y - 6, 2, STREET.h + 12, 0xb07a58);
  const pillars = [];
  for (const y of [y0, y1]) {
    box(scene, { x: gx, y, w: 26, h: 26, height: 120, color: brick, top: stone });
    box(scene, { x: gx - 3, y: y - 3, w: 32, h: 32, z: 120, height: 10, color: stone });
    pillars.push({ x: gx, y, w: 26, h: 26 });
  }
  const depth = isoDepth(gx + 26, y1 + 26) + 1;
  box(scene, { x: gx + 2, y: y0, w: 22, h: y1 - y0 + 26, z: 112, height: 22, color: brick, top: stone, depth });
  const c = iso(gx + 13, (y0 + y1 + 26) / 2, 150);
  const clock = scene.add.graphics().setDepth(depth + 0.2);
  clock.fillStyle(brick).fillRoundedRect(c.x - 20, c.y - 8, 40, 26, 6);
  clock.fillStyle(0xffffff).fillCircle(c.x, c.y - 10, 15);
  clock.lineStyle(2.5, 0x5b4038).strokeCircle(c.x, c.y - 10, 15).lineBetween(c.x, c.y - 10, c.x, c.y - 21).lineBetween(c.x, c.y - 10, c.x + 7, c.y - 7);
  const { target = "en" } = scene.profile || {};
  readable(scene, label(scene, gx + 13, (y0 + y1 + 26) / 2, 182, `🎓 ${CAMPUS.name[target]}`, "#8a2f2a", depth + 0.3, 14), CAMPUS.name);
  // a brick hall with a clock tower beyond the gate (just for the view)
  const hx = WORLD.width + 70, hy = 150;
  box(scene, { x: hx, y: hy, w: 200, h: 220, height: 110, color: 0xc96a52, top: 0xe8d3b0 });
  box(scene, { x: hx + 70, y: hy + 80, w: 60, h: 60, z: 110, height: 70, color: 0xc96a52, top: 0x7b4a3a });
  return pillars;
}


function busStop(scene) {
  const { x, y, w } = BUS_STOP;
  longBox(scene, { x, y, w, h: 8, height: 58, color: 0xbde0fe, alpha: 0.75 });
  for (const px of [x - 4, x + w]) box(scene, { x: px, y, w: 6, h: 30, height: 66, color: 0x3d5a80, edge: false });
  box(scene, { x: x - 10, y: y - 10, w: w + 16, h: 44, z: 66, height: 7, color: 0x5874a3, depth: isoDepth(x + w + 6, y + 34) });
  readable(scene, label(scene, x + 24, y + 12, 92, "🚏 12 · 5", "#3d5a80", isoDepth(x + w + 6, y + 34) + 0.1, 12), { en: "Bus 12 · Bus 5", zh: "12路 · 5路公交", ja: "12番・5番バス", ko: "12번 · 5번 버스", es: "Bus 12 · Bus 5" });
}

function fountain(scene) {
  const { x, y, r } = FOUNTAIN;
  const g = scene.add.graphics().setDepth(isoDepth(x + r, y + r));
  const ring = (rr, z) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(P(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z)); } return pts; };
  // stone basin: a wall from z 0 to 22, water inside, a pillar and three tiers of water
  for (let z = 0; z <= 22; z += 2) g.fillStyle(z === 22 ? 0xe9e1cf : 0xcfc3a8).fillPoints(ring(r, z), true);
  g.fillStyle(0x8fc7e8).fillPoints(ring(r - 8, 20), true);
  g.fillStyle(0xb6dcf5, 0.7).fillPoints(ring(r - 26, 21), true);
  const p0 = iso(x, y, 22), p1 = iso(x, y, 72);
  g.fillStyle(0xcfc3a8).fillRect(p0.x - 6, p1.y, 12, p0.y - p1.y);
  g.fillStyle(0xe9e1cf).fillEllipse(p1.x, p1.y, 40, 14);
  g.fillStyle(0x8fc7e8).fillEllipse(p1.x, p1.y - 1, 32, 10);
  // water falling from the top bowl
  g.lineStyle(2, 0xdff1fb, 0.9);
  for (const dx of [-14, -6, 6, 14]) g.beginPath().moveTo(p1.x + dx, p1.y + 2).lineTo(p1.x + dx * 1.6, p0.y - 4).strokePath();
  const top = iso(x, y, 92);
  g.fillStyle(0xdff1fb, 0.9).fillCircle(top.x, top.y + 8, 5);
  g.lineStyle(2, 0xdff1fb, 0.8).lineBetween(top.x, top.y + 8, p1.x, p1.y - 4);
}

// ---------------------------------------------------------------- holiday decorations
/**
 * Decorations for the events that are on (Lunar New Year, Thanksgiving, rain puddles).
 * Returns every object so they can be removed again when the event ends.
 */
export function drawEventDecor(scene, events) {
  const objs = [];
  const g = (x, y, extra = 0.2) => { const o = scene.add.graphics().setDepth(isoDepth(x, y) + extra); objs.push(o); return o; };
  const { target = "en" } = scene.profile || {};
  for (const b of BUILDINGS) {
    const d = doorOf(b);
    // the two awning posts and the spot just outside the door
    const posts = d.side === "south" ? [[d.x0 - 12, b.y + b.h], [d.x1 + 6, b.y + b.h]] : [[b.x + b.w, d.y0 - 12], [b.x + b.w, d.y1 + 6]];
    const mid = d.side === "south" ? [b.x + b.w / 2, b.y + b.h] : [b.x + b.w, (d.y0 + d.y1) / 2];
    if (events.includes("lunar_new_year")) {
      for (const [x, y] of posts) {
        const p = iso(x + 3, y + 3, 58), o = g(x + 6, y + 6, 0.4);
        o.lineStyle(1.5, 0x5b4038).lineBetween(p.x, p.y - 12, p.x, p.y - 6);
        o.fillStyle(0xfff1b8, 0.35).fillCircle(p.x, p.y + 3, 13);
        o.fillStyle(0xd62f2f).fillEllipse(p.x, p.y + 3, 16, 18);
        o.fillStyle(0xf2c84b).fillRect(p.x - 6, p.y - 7, 12, 3).fillRect(p.x - 6, p.y + 11, 12, 3);
        o.lineStyle(1.2, 0xf2c84b).lineBetween(p.x, p.y + 14, p.x, p.y + 22);
      }
      const c = g(b.x + b.w, b.y + b.h, 0.3);
      const strips = d.side === "south" ? [[d.x0 - 30, b.y + b.h], [d.x1 + 20, b.y + b.h]] : [[b.x + b.w, d.y0 - 30], [b.x + b.w, d.y1 + 20]];
      for (const [x, y] of strips) {
        const top = iso(x, y, 70), bottom = iso(x, y, 18);
        c.fillStyle(0xd62f2f).fillRect(top.x - 5, top.y, 10, bottom.y - top.y);
        c.lineStyle(1, 0xf2c84b).strokeRect(top.x - 5, top.y, 10, bottom.y - top.y);
      }
      const f = iso(mid[0], mid[1], 96);
      c.fillStyle(0xd62f2f).fillPoints([{ x: f.x, y: f.y - 11 }, { x: f.x + 11, y: f.y }, { x: f.x, y: f.y + 11 }, { x: f.x - 11, y: f.y }], true);
      objs.push(scene.add.text(f.x, f.y, "福", { fontFamily: "'PingFang SC', serif", fontSize: "12px", color: "#f2c84b", fontStyle: "bold" })
        .setOrigin(0.5).setDepth(isoDepth(b.x + b.w, b.y + b.h) + 0.35));
    }
    if (events.includes("thanksgiving")) {
      // pumpkins, a hay bale and corn beside the door (never in front of it)
      const [x0, y0] = d.side === "south" ? [d.x1 + 40, b.y + b.h + 4] : [b.x + b.w + 4, d.y1 + 34];
      objs.push(box(scene, { x: x0, y: y0, w: 26, h: 14, height: 14, color: 0xe2c16b, top: 0xf0d58a }));
      for (const [dx, dy, r, col] of [[-2, 20, 8, 0xe8852e], [30, 6, 7, 0xf2a03d], [34, 18, 5, 0xd9732b]]) {
        const p = iso(x0 + dx, y0 + dy, r), o = g(x0 + dx + r, y0 + dy + r, 0.3);
        o.fillStyle(0x000000, 0.12).fillEllipse(p.x, p.y + r, r * 2.4, r);
        o.fillStyle(col).fillEllipse(p.x, p.y, r * 2.4, r * 1.8);
        o.lineStyle(1, 0xb5561f, 0.7).strokeEllipse(p.x, p.y, r * 1.2, r * 1.8);
        o.fillStyle(0x6b8f3a).fillRect(p.x - 1, p.y - r * 0.9 - 3, 2.5, 4);
      }
    }
  }
  const rnd = new Phaser.Math.RandomDataGenerator(["events"]);
  if (events.includes("thanksgiving")) {
    // autumn leaves in the park and the square, and pumpkins around the fountain
    const leaves = scene.add.graphics().setDepth(-8800);
    objs.push(leaves);
    for (let i = 0; i < 320; i++) {
      const inPark = i % 3 !== 0;
      const r = inPark ? PARK : PLAZA;
      const p = iso(rnd.between(r.x, r.x + r.w), rnd.between(r.y, r.y + r.h));
      leaves.fillStyle(rnd.pick([0xe8852e, 0xd9534f, 0xf2c84b, 0xc9732b]), 0.9).fillEllipse(p.x, p.y, rnd.between(4, 7), rnd.between(2, 4));
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, x = FOUNTAIN.x + Math.cos(a) * (FOUNTAIN.r + 14), y = FOUNTAIN.y + Math.sin(a) * (FOUNTAIN.r + 14);
      const p = iso(x, y, 7), o = g(x + 7, y + 7, 0.3);
      o.fillStyle(0xe8852e).fillEllipse(p.x, p.y, 17, 12);
      o.fillStyle(0x6b8f3a).fillRect(p.x - 1, p.y - 9, 2.5, 4);
    }
  }
  if (events.includes("lunar_new_year")) {
    // strings of red lanterns across the square
    const o = g(PLAZA.x + PLAZA.w, PLAZA.y + PLAZA.h, 1);
    for (const y of [PLAZA.y + 120, PLAZA.y + 520]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(iso(PLAZA.x + 20 + (PLAZA.w - 40) * k, y, 100 - Math.sin(k * Math.PI) * 20)); }
      o.lineStyle(1.5, 0x5b4038, 0.8).strokePoints(pts.map(p => new Phaser.Geom.Point(p.x, p.y)));
      pts.forEach((p, i) => { if (i % 2) return; o.fillStyle(0xfff1b8, 0.35).fillCircle(p.x, p.y + 7, 10); o.fillStyle(0xd62f2f).fillEllipse(p.x, p.y + 7, 10, 12); });
    }
  }
  if (events.includes("rain")) {
    const pg = scene.add.graphics().setDepth(-8700);
    objs.push(pg);
    const areas = [
      { x: 0, y: SIDEWALK_TOP.y, w: CAMPUS.x, h: SIDEWALK_BOTTOM.y + SIDEWALK_BOTTOM.h - SIDEWALK_TOP.y },
      PLAZA, { x: STATION_ROAD.x, y: 0, w: STATION_ROAD.w, h: WORLD.height }, { ...MAPLE_LANE },
    ];
    for (let i = 0; i < 60; i++) {
      const r = areas[i % areas.length];
      const p = iso(rnd.between(r.x, r.x + r.w), rnd.between(r.y, r.y + r.h));
      const w = rnd.between(20, 46);
      pg.fillStyle(0x9fc3e0, 0.55).fillEllipse(p.x, p.y, w, w * 0.38);
      pg.fillStyle(0xffffff, 0.35).fillEllipse(p.x - w * 0.15, p.y - 2, w * 0.3, w * 0.08);
    }
  }
  // a holiday banner over the square (where the town celebrates)
  const banner = events.includes("lunar_new_year")
    ? { text: { en: "Happy Lunar New Year!", zh: "新春快乐！", ja: "春節おめでとう！", ko: "새해 복 많이 받으세요!", es: "¡Feliz Año Nuevo Lunar!" }, bg: "#c62828", emoji: "🧧" }
    : events.includes("thanksgiving")
      ? { text: { en: "Happy Thanksgiving!", zh: "感恩节快乐！", ja: "ハッピー・サンクスギビング！", ko: "추수감사절 잘 보내세요!", es: "¡Feliz Día de Acción de Gracias!" }, bg: "#b5561f", emoji: "🦃" }
      : null;
  if (banner) {
    objs.push(readable(scene, label(scene, FOUNTAIN.x, FOUNTAIN.y, 150, `${banner.emoji} ${banner.text[target]}`, banner.bg, isoDepth(FOUNTAIN.x + 200, FOUNTAIN.y + 200), 14), banner.text));
  }
  return objs;
}

// ---------------------------------------------------------------- the evening street market
/**
 * Stalls with striped canopies at the north side of the square, lanterns and a sign. Drawn only
 * while the market is open; returns { objects, solids } so they can be removed again.
 */
export function drawMarket(scene) {
  const objs = [], solids = [];
  const add = o => (Array.isArray(o) ? objs.push(...o) : objs.push(o), o);
  const y = MARKET.y + 56;
  const stalls = [
    { x: MARKET.x + 10, w: 80, color: 0xf28c8c, goods: [0xf2c84b, 0xe8a14b, 0xf2c84b] },
    { x: MARKET.x + 150, w: 100, color: 0xd1495b, goods: [0xe0303f, 0xc98a4b, 0xf3d9b1] },
    { x: MARKET.x + 310, w: 80, color: 0x7fb0d9, goods: [0x9ed8ab, 0xffc2cf, 0xffe08a] },
  ];
  for (const st of stalls) {
    add(longBox(scene, { x: st.x, y, w: st.w, h: 14, height: 26, color: 0xc08a5a, top: 0xe8c9a3 }));
    solids.push({ x: st.x, y, w: st.w, h: 14 });
    const g = add(scene.add.graphics().setDepth(isoDepth(st.x + st.w, y + 14) + 0.2));
    st.goods.forEach((c, i) => {
      const p = iso(st.x + 14 + i * (st.w - 20) / 2, y + 7, 26);
      g.fillStyle(c).fillCircle(p.x, p.y - 4, 5).fillCircle(p.x + 6, p.y - 2, 4);
    });
    for (const px of [st.x, st.x + st.w - 4]) add(box(scene, { x: px, y: y - 34, w: 4, h: 4, height: 70, color: 0x8b5e3c, edge: false }));
    const stripes = 6, sw = st.w / stripes;
    for (let i = 0; i < stripes; i++) {
      add(box(scene, { x: st.x + i * sw, y: y - 40, w: sw, h: 52, z: 70, height: 5, color: i % 2 ? 0xffffff : st.color, edge: false,
        depth: isoDepth(st.x + st.w, y + 14) + 0.3 }));
    }
  }
  const lanterns = add(scene.add.graphics().setDepth(isoDepth(PLAZA.x + PLAZA.w, PLAZA.y + 300)));
  for (const ly of [PLAZA.y + 200, PLAZA.y + 460]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(iso(PLAZA.x + 30 + (PLAZA.w - 60) * k, ly, 96 - Math.sin(k * Math.PI) * 18)); }
    lanterns.lineStyle(1.5, 0x5b4038, 0.8).strokePoints(pts.map(p => new Phaser.Geom.Point(p.x, p.y)));
    pts.forEach((p, i) => {
      if (i % 2) return;
      const c = [0xe0303f, 0xf2c84b, 0xf28c8c][i % 3];
      lanterns.fillStyle(0xfff1b8, 0.35).fillCircle(p.x, p.y + 7, 10);
      lanterns.fillStyle(c).fillEllipse(p.x, p.y + 7, 10, 12);
    });
  }
  const { target = "en" } = scene.profile || {};
  add(readable(scene, label(scene, MARKET.x + MARKET.w + 40, y + 4, 100, `🏮 ${MARKET.name[target]}`, "#b23a48", isoDepth(MARKET.x + MARKET.w, y + 20) + 2, 14), MARKET.name));
  return { objects: objs, solids };
}

// ---------------------------------------------------------------- pigeons in the square
/** A few pigeons that peck around the square and flutter away when someone comes close. */
export function makePigeons(scene, count = 7) {
  const rnd = new Phaser.Math.RandomDataGenerator(["pigeons"]);
  return Array.from({ length: count }, () => {
    const x = rnd.between(PLAZA.x + 60, PLAZA.x + PLAZA.w - 60), y = rnd.between(PLAZA.y + 160, PLAZA.y + PLAZA.h - 60);
    return { x, y, tx: x, ty: y, wait: rnd.between(500, 3000), fly: 0, img: place(scene, "pigeon", x, y) };
  });
}

const inFountain = (x, y) => Math.hypot(x - FOUNTAIN.x, (y - FOUNTAIN.y) / 0.8) < FOUNTAIN.r + 14;
export function updatePigeons(pigeons, dt, people) {
  for (const p of pigeons) {
    const near = people.find(q => Math.hypot(q.x - p.x, q.y - p.y) < 70);
    if (near && !p.fly) { // flutter away from them
      const a = Math.atan2(p.y - near.y, p.x - near.x);
      p.tx = Math.max(PLAZA.x + 30, Math.min(PLAZA.x + PLAZA.w - 30, p.x + Math.cos(a) * 160));
      p.ty = Math.max(PLAZA.y + 140, Math.min(PLAZA.y + PLAZA.h - 30, p.y + Math.sin(a) * 160));
      p.fly = 1;
    }
    const d = Math.hypot(p.tx - p.x, p.ty - p.y);
    if (d > 2) {
      const speed = p.fly ? 0.32 : 0.04;
      const k = Math.min(1, (speed * dt) / d);
      const nx = p.x + (p.tx - p.x) * k, ny = p.y + (p.ty - p.y) * k;
      if (!inFountain(nx, ny) || p.fly) { p.x = nx; p.y = ny; } else { p.tx = p.x; p.ty = p.y; }
      if (Math.abs(p.tx - p.x) > 0.5) p.img.setFlipX(p.tx < p.x !== (p.ty > p.y));
    } else {
      p.fly = 0;
      p.wait -= dt;
      if (p.wait < 0) { // peck around a little
        p.tx = Math.max(PLAZA.x + 30, Math.min(PLAZA.x + PLAZA.w - 30, p.x + (Math.random() - 0.5) * 60));
        p.ty = Math.max(PLAZA.y + 140, Math.min(PLAZA.y + PLAZA.h - 30, p.y + (Math.random() - 0.5) * 60));
        p.wait = 800 + Math.random() * 3000;
      }
    }
    const s = iso(p.x, p.y, p.fly ? 22 : 0);
    p.img.setPosition(s.x, s.y).setDepth(isoDepth(p.x, p.y));
  }
}

// ---------------------------------------------------------------- the drive-through
/** Where a car texture's base point is (for setOrigin). */
export const CAR_ORIGIN = [0.5, 62 / 84];

/** A little car, long along map x (flip it for map y), in the given colour. Returns the texture key. */
export function carTexture(scene, color = "#e05d5d") {
  const key = `car-${color}`;
  makeTex(scene, key, 96, 84, 48, 62, (g, R) => {
    const c = num(color);
    for (const [x, y] of [[-24, -18], [16, -18], [-24, 14], [16, 14]]) relBox(g, R, { x, y, w: 12, h: 4, height: 10, color: 0x3a3a48 });
    relBox(g, R, { x: -32, y: -16, w: 64, h: 32, z: 4, height: 14, color: c, top: shade(c, 0.08) });
    relBox(g, R, { x: -14, y: -14, w: 30, h: 28, z: 18, height: 13, color: 0xbfe3f2, south: 0x9fd0e6, east: 0x8cc4de, top: shade(c, 0.12) });
    relBox(g, R, { x: 30, y: -12, w: 3, h: 6, z: 9, height: 4, color: 0xfff3b0 });
    relBox(g, R, { x: 30, y: 6, w: 3, h: 6, z: 9, height: 4, color: 0xfff3b0 });
  });
  return key;
}

/** The drive-through lot: asphalt, the lane with arrows, the speaker post, the menu board and parking spots. */
function driveThruLot(scene) {
  const dt = DRIVE_THRU?.drive;
  if (!dt) return [];
  const { lot, lane, speaker, menu, parking } = dt;
  const g = scene.add.graphics().setDepth(-8900);
  flat(g, lot.x, lot.y, lot.w, lot.h, 0xb7b4ad);
  flat(g, lane.x, lane.y, lane.w, lane.h, 0x8d8b88);
  const xy = (x, y) => { const p = iso(x, y); return [p.x, p.y]; };
  g.lineStyle(2, 0xf7f3e8, 0.9);
  for (let x = lane.x; x < lane.x + lane.w; x += 40) { g.lineBetween(...xy(x, lane.y + 4), ...xy(x + 22, lane.y + 4)); g.lineBetween(...xy(x, lane.y + lane.h - 4), ...xy(x + 22, lane.y + lane.h - 4)); }
  for (const ax of [lane.x + 70, lane.x + 300, lane.x + 470]) { // arrows pointing along the lane (west)
    const y = lane.y + lane.h / 2;
    poly(g, 0xf7f3e8, [P(ax, y, 0), P(ax + 22, y - 12, 0), P(ax + 22, y - 4, 0), P(ax + 44, y - 4, 0), P(ax + 44, y + 4, 0), P(ax + 22, y + 4, 0), P(ax + 22, y + 12, 0)], 0.9);
  }
  for (const s of parking) { // parking bays
    g.lineStyle(2, 0xf7f3e8, 0.9);
    g.strokePoints([P(s.x - 40, s.y - 24, 0), P(s.x + 40, s.y - 24, 0)]);
    g.strokePoints([P(s.x - 40, s.y + 24, 0), P(s.x + 40, s.y + 24, 0)]);
  }
  const solids = [];
  // the speaker post with its little grille, on the north edge of the lane
  const sx = speaker.x, sy = lane.y - 10;
  box(scene, { x: sx - 4, y: sy - 4, w: 8, h: 8, height: 40, color: 0x5a5a66 });
  box(scene, { x: sx - 10, y: sy - 6, w: 20, h: 12, z: 40, height: 18, color: 0x2f6d5b, top: 0x3f8a72 });
  box(scene, { x: sx - 7, y: sy + 6, w: 14, h: 1, z: 44, height: 10, color: 0x22262c });
  solids.push({ x: sx - 8, y: sy - 8, w: 16, h: 16 });
  // the menu board
  box(scene, { x: menu.x - 30, y: menu.y - 6, w: 60, h: 8, z: 18, height: 52, color: 0x2f6d5b, south: 0x33493f, top: 0x3f8a72 });
  for (const x of [menu.x - 24, menu.x + 20]) box(scene, { x, y: menu.y - 4, w: 4, h: 4, height: 18, color: 0x5a5a66 });
  solids.push({ x: menu.x - 30, y: menu.y - 8, w: 60, h: 12 });
  // parked cars ready to borrow
  scene.parkedCars = parking.map((s, i) => {
    const key = carTexture(scene, ["#5ec8e5", "#ffb86b"][i % 2]);
    return place(scene, key, s.x, s.y, { dx: 32, dy: 16 });
  });
  return solids;
}

// ---------------------------------------------------------------- props from the place configs
/** How each kind of prop (places/<id>.js → props) is drawn. */
const PROP_ART = {
  // A bright taco truck with its serving hatch on the south side (the side you see), papel picado on top.
  tacoTruck(scene, { x, y, w, h }) {
    const body = 0xf6c445, trim = 0xe0533d, behind = isoDepth(x, y) - 1;
    for (const wx of [x + 14, x + w - 36]) box(scene, { x: wx, y: y + h - 6, w: 20, h: 8, height: 12, color: 0x3a3a48 });       // wheels
    box(scene, { x, y, w, h: 8, z: 8, height: 64, color: body, depth: behind });                                                // back wall
    box(scene, { x, y, w: 10, h, z: 8, height: 64, color: body, depth: behind + 0.5 });                                          // west end
    box(scene, { x: x + w - 30, y, w: 30, h, z: 8, height: 64, color: body, south: shade(body, -0.06) });                         // the cab (east)
    box(scene, { x: x + w - 28, y: y + h - 2, w: 24, h: 2, z: 44, height: 18, color: 0xbfe3f2 });                                  // cab window
    box(scene, { x: x + 10, y: y + h - 6, w: w - 40, h: 6, z: 8, height: 30, color: trim, top: shade(trim, 0.15) });             // under the hatch
    box(scene, { x: x + 10, y: y + h, w: w - 40, h: 7, z: 38, height: 3, color: 0xd9d6cf });                                     // the counter
    for (let i = 0; i < 6; i++) box(scene, { x: x + 14 + i * 12, y: y + h + 1, w: 6, h: 4, z: 41, height: 8, color: i % 2 ? 0x5fbf7a : 0xe05d5d }); // salsas
    box(scene, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, z: 72, height: 6, color: trim, top: shade(trim, 0.12), depth: isoDepth(x + w, y + h) + 2 }); // roof
    const flags = [0xe05d5d, 0xf2c84b, 0x5fbf7a, 0x5ec8e5, 0xf4a6d7];                                                             // papel picado
    for (let i = 0; i < 8; i++) box(scene, { x: x + 6 + i * ((w - 12) / 8), y: y + h + 4, w: 9, h: 1, z: 62, height: 8, color: flags[i % 5], edge: false, depth: isoDepth(x + w, y + h) + 3 });
    box(scene, { x: x + 10, y: y + h + 2, w: w - 40, h: 14, z: 66, height: 2, color: 0xffffff, top: 0xfff6e0, depth: isoDepth(x + w, y + h) + 2.5 }); // awning
  },
  // K-Town's arch over the road at the gateway: red pillars, a green beam and a tiled roof.
  ktownGate(scene, { x, y, w }) {
    for (const px of [x, x + w - 16]) box(scene, { x: px, y, w: 16, h: 16, height: 118, color: 0xc0392b, top: 0x8e2a20 });
    const d = isoDepth(x + w + 10, y + 26);
    box(scene, { x: x - 8, y: y - 2, w: w + 16, h: 20, z: 104, height: 12, color: 0x2e8b57, depth: d });
    box(scene, { x: x - 4, y: y + 2, w: w + 8, h: 12, z: 116, height: 6, color: 0x5ec8e5, depth: d + 0.1 });
    box(scene, { x: x - 14, y: y - 4, w: w + 28, h: 24, z: 122, height: 6, color: 0x2f7d6b, top: 0x3f9a84, depth: d + 0.2 });
    for (const ex of [x - 18, x + w + 8]) box(scene, { x: ex, y: y - 8, w: 10, h: 32, z: 126, height: 5, color: 0x2f7d6b, top: 0x3f9a84, depth: d + 0.3 });
  },
  // A shop you can't go into: a box with a dark roof, a lit window and a door.
  // `noren`: a split cloth curtain over the door (Little Tokyo).
  shopfront(scene, { x, y, w, h, wall = "#4a3b5c", roof = "#2b2238", noren = null }) {
    box(scene, { x, y, w, h, height: 64, color: num(wall), top: num(roof) });
    box(scene, { x: x + 12, y: y + h, w: w - 24, h: 1, z: 16, height: 32, color: 0xffe9a8, south: 0xffe9a8, edge: false, depth: isoDepth(x + w, y + h) + 0.5 });
    box(scene, { x: x + w / 2 - 12, y: y + h, w: 24, h: 2, height: 44, color: 0x5a4a6a, edge: false, depth: isoDepth(x + w, y + h) + 0.6 });
    if (noren) for (let i = 0; i < 3; i++) box(scene, { x: x + w / 2 - 15 + i * 10.5, y: y + h + 2, w: 9, h: 1, z: 30, height: 18, color: num(noren), south: num(noren), edge: false, depth: isoDepth(x + w, y + h) + 0.7 });
  },
  // A street-food cart with a pan of food and steam rising from it.
  foodCart(scene, { x, y, w, h, color = "#e05d5d", food = "#e8462e" }) {
    for (const wx of [x + 6, x + w - 14]) box(scene, { x: wx, y: y + h - 4, w: 8, h: 6, height: 10, color: 0x3a3a48 });
    box(scene, { x, y, w, h, z: 6, height: 30, color: num(color), top: 0xd9d6cf });
    box(scene, { x: x + 8, y: y + 5, w: w - 16, h: h - 10, z: 36, height: 4, color: num(food), edge: false });
    for (const px of [x + 2, x + w - 6]) box(scene, { x: px, y: y + 2, w: 4, h: 4, z: 36, height: 34, color: 0x8d99ae, edge: false });
    box(scene, { x: x - 6, y: y - 6, w: w + 12, h: h + 12, z: 70, height: 4, color: 0xfff6e0, top: num(color), depth: isoDepth(x + w, y + h) + 2 });
    steam(scene, x + w / 2, y + h / 2, 42);
  },
  // Paper lanterns on a wire across the street.
  // `palette: "red"`: Japanese red paper lanterns (chōchin); `dir: "y"`: strung north–south; `z`: the wire's height.
  lanterns(scene, { x, y, w, z = 92, dir = "x", palette }) {
    const at = (t, zz) => (dir === "y" ? iso(x, y + t, zz) : iso(x + t, y, zz));
    const g = scene.add.graphics().setDepth(dir === "y" ? isoDepth(x, y + w) + 4 : isoDepth(x + w, y) + 4);
    const a = at(0, z), b = at(w, z);
    g.lineStyle(1.5, 0x3a3a48, 0.8).lineBetween(a.x, a.y, b.x, b.y);
    for (let i = 1; i < 7; i++) {
      const p = at((w * i) / 7, z - 6 - Math.sin((i / 7) * Math.PI) * 10);
      g.fillStyle(0xfff1b8, 0.35).fillCircle(p.x, p.y + 4, 9);
      if (palette === "red") {
        g.fillStyle(0xd63a2f).fillEllipse(p.x, p.y + 4, 9, 12);
        g.fillStyle(0x2b2238).fillRect(p.x - 3.5, p.y - 2.5, 7, 2).fillRect(p.x - 3.5, p.y + 9, 7, 2);
      } else g.fillStyle([0xe05d5d, 0x5ec8e5, 0xf2c84b][i % 3]).fillEllipse(p.x, p.y + 4, 9, 11);
    }
  },
  // A torii-style gate: two vermilion pillars, the tie beam (nuki) and the top beam (kasagi) with upturned ends.
  // `dir: "y"`: built across a street that runs along map x (the pillars at its two edges).
  torii(scene, { x, y, w, dir = "x" }) {
    const red = 0xd9432f, black = 0x2b2238;
    const B = (a, b, aw, bw, o) => box(scene, dir === "y" ? { x: x + b, y: y + a, w: bw, h: aw, ...o } : { x: x + a, y: y + b, w: aw, h: bw, ...o }); // a: along the gate, b: across it
    for (const pa of [0, w - 12]) {
      B(pa - 2, -2, 16, 16, { height: 8, color: black });
      B(pa, 0, 12, 12, { z: 8, height: 100, color: red, top: shade(red, 0.1) });
    }
    const d = dir === "y" ? isoDepth(x + 20, y + w + 10) : isoDepth(x + w + 10, y + 20);
    B(-6, 2, w + 12, 8, { z: 82, height: 8, color: red, depth: d });
    B(-14, 0, w + 28, 12, { z: 102, height: 8, color: red, depth: d + 0.1 });
    B(-18, -1, w + 36, 14, { z: 110, height: 6, color: black, top: 0x3a3048, depth: d + 0.2 });
    for (const ea of [-22, w + 14]) B(ea, -1, 8, 14, { z: 113, height: 5, color: black, depth: d + 0.3 });
    B(w / 2 - 5, 3, 10, 6, { z: 90, height: 12, color: black, depth: d + 0.15 }); // the name plaque
  },
  // A small wooden shrine (hokora) on a stone base, with a rope, white paper streamers and an offering box.
  shrine(scene, { x, y, w, h }) {
    box(scene, { x: x - 6, y: y - 6, w: w + 12, h: h + 12, height: 10, color: 0xb7b4ad, top: 0xcfccc4 });
    box(scene, { x, y, w, h, z: 10, height: 40, color: 0xa8673a, top: 0x8a5230 });
    box(scene, { x: x + 6, y: y + h, w: w - 12, h: 1, z: 18, height: 26, color: 0x5a3a24, south: 0x5a3a24, edge: false, depth: isoDepth(x + w, y + h) + 0.4 });
    const d = isoDepth(x + w + 8, y + h + 8);
    box(scene, { x: x - 8, y: y - 8, w: w + 16, h: h + 16, z: 50, height: 6, color: 0x3a3048, top: 0x4a4058, depth: d });
    box(scene, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, z: 56, height: 8, color: 0x3a3048, top: 0x4a4058, depth: d + 0.1 });
    box(scene, { x: x + 2, y: y + h + 1, w: w - 4, h: 2, z: 44, height: 4, color: 0xe8d9a8, edge: false, depth: d + 0.2 });       // the rope
    for (const sx of [x + 12, x + w / 2 - 2, x + w - 16]) box(scene, { x: sx, y: y + h + 3, w: 4, h: 1, z: 34, height: 10, color: 0xffffff, south: 0xffffff, edge: false, depth: d + 0.3 });
    box(scene, { x: x + w / 2 - 12, y: y + h + 10, w: 24, h: 12, height: 16, color: 0x8a5230, top: 0x5a3a24 });               // offering box
  },
  // A stone lantern (tōrō).
  stoneLantern(scene, { x, y, w, h }) {
    const s = 0xb7b4ad;
    box(scene, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, height: 6, color: s });
    box(scene, { x: x + 3, y: y + 3, w: w - 6, h: h - 6, z: 6, height: 26, color: s });
    box(scene, { x, y, w, h, z: 32, height: 12, color: 0xfff1b8, top: s });
    box(scene, { x: x - 4, y: y - 4, w: w + 8, h: h + 8, z: 44, height: 5, color: 0x9a978f });
  },
  // A shopping street's arch (商店街のアーチ) over the street: two poles at its edges and a beam with lanterns.
  shoutengaiArch(scene, { x, y, w, h }) {
    for (const py of [y - 8, y + h]) box(scene, { x, y: py, w: 8, h: 8, height: 112, color: 0x8a5230, top: 0x5a3a24 });
    const d = isoDepth(x + 30, y + h + 12);
    box(scene, { x: x - 2, y: y - 12, w: 12, h: h + 24, z: 108, height: 18, color: 0xc0392b, top: 0xd94a3a, depth: d });
    box(scene, { x: x - 4, y: y - 16, w: 16, h: h + 32, z: 126, height: 5, color: 0x3a3030, top: 0x4a4048, depth: d + 0.1 });
    const g = scene.add.graphics().setDepth(d + 0.2);
    for (let i = 1; i < 6; i++) { const p = iso(x + 6, y - 8 + (h + 16) * i / 6, 100); g.fillStyle(0xfff1b8, 0.4).fillCircle(p.x, p.y, 7); g.fillStyle(0xe05d5d).fillEllipse(p.x, p.y, 7, 9); }
  },
  // A small shop on the near side of the street, seen from behind: a low building with a tiled roof, a
  // back window, and a striped awning over its street side (north), sloping out above the street.
  backShop(scene, { x, y, w, h, wall = "#f3e6cf", roof = "#5a4632", awning = ["#c0392b", "#ffffff"] }) {
    box(scene, { x, y, w, h, height: 40, color: num(wall), top: num(roof) });
    box(scene, { x: x + w / 2 - 12, y: y + h, w: 24, h: 1, z: 14, height: 14, color: 0xcfe3ee, south: 0xcfe3ee, edge: false, depth: isoDepth(x + w, y + h) + 0.5 });
    const d = isoDepth(x + w, y + h) + 1, sw = (w - 8) / 8;
    for (let i = 0; i < 8; i++) box(scene, { x: x + 4 + i * sw, y: y - 16, w: sw, h: 18, z: 42, height: 4, color: num(awning[i % 2]), edge: false, depth: d });
  },
  // のぼり: a tall, narrow shop banner on a pole.
  nobori(scene, { x, y, color = "#c0392b" }) {
    box(scene, { x, y, w: 3, h: 3, height: 84, color: 0x5a5a66, edge: false });
    box(scene, { x: x + 3, y: y + 1, w: 12, h: 1, z: 30, height: 50, color: num(color), south: num(color), edge: false, depth: isoDepth(x + 16, y + 4) + 0.3 });
    box(scene, { x: x + 3, y: y + 1, w: 12, h: 1, z: 72, height: 6, color: 0xffffff, south: 0xffffff, edge: false, depth: isoDepth(x + 16, y + 4) + 0.4 });
  },
  // A parked bicycle (along map x).
  bicycle(scene, { x, y, color = 0x3d6bb3 }) {
    const g = scene.add.graphics().setDepth(isoDepth(x + 22, y + 6));
    const a = iso(x + 3, y + 3, 7), b = iso(x + 19, y + 3, 7), seat = iso(x + 7, y + 3, 16), bar = iso(x + 17, y + 3, 18);
    g.lineStyle(2, 0x2b2238).strokeCircle(a.x, a.y, 6).strokeCircle(b.x, b.y, 6);
    g.lineStyle(2, color).lineBetween(a.x, a.y, seat.x, seat.y).lineBetween(seat.x, seat.y, bar.x, bar.y).lineBetween(bar.x, bar.y, b.x, b.y).lineBetween(a.x, a.y, b.x - 4, b.y);
    g.fillStyle(0x2b2238).fillRect(seat.x - 3, seat.y - 2, 6, 2);
  },
  bench(scene, { x, y }) { place(scene, "bench", x + 30, y + 7); },
  pot(scene, { x, y }) { place(scene, "pot", x + 5, y + 5); },
  // Gacha machines in a row on the street (Kumomaru Hobby; shared/gacha.js → GACHA_BOX): a clear dome
  // of capsules on a coloured body, a handle and the capsule flap.
  gachaRow(scene, { x, y, w, h }) {
    const each = (w - 8) / 3;
    [[0xe05d5d, 0xa8683a], [0xf08a3e, 0x7b6cf6], [0x7ad7f0, 0xf4a6c0]].forEach(([body, ball], i) => {
      const mx = x + i * (each + 4);
      box(scene, { x: mx, y, w: each, h, height: 30, color: body, top: shade(body, 0.1) });
      const g = scene.add.graphics().setDepth(isoDepth(mx + each, y + h) + 0.4);
      cylinder(g, mx + each / 2, y + h / 2, Math.min(each, h) / 2 - 1, 30, 52, 0xd6eef7, 0xe8f6ff);
      for (const [dx, dy, z, c] of [[-3, 2, 36, ball], [3, -1, 38, 0xffffff], [0, 3, 44, ball], [-2, -2, 46, 0xffd166]]) { const p = iso(mx + each / 2 + dx, y + h / 2 + dy, z); g.fillStyle(c).fillCircle(p.x, p.y, 2.5); }
      const hd = iso(mx + each / 2, y + h, 16); g.fillStyle(0x3a3048).fillCircle(hd.x, hd.y, 3);
    });
  },
  // A drink vending machine, lit up, with rows of bottles behind the glass and a slot at the bottom.
  vending(scene, { x, y, w, h, color = "#f5f5f5" }) {
    const c = num(color), d = isoDepth(x + w, y + h) + 0.5;
    box(scene, { x, y, w, h, height: 60, color: c, top: shade(c, -0.08) });
    box(scene, { x: x + 3, y: y + h, w: w - 6, h: 1, z: 22, height: 32, color: 0xeaf6ff, south: 0xeaf6ff, edge: false, depth: d });
    const drinks = [0x3d6bb3, 0xe05d5d, 0x5fbf7a, 0xf2b84b, 0x8a5230, 0xffffff];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) box(scene, { x: x + 5 + i * 4.5, y: y + h + 1, w: 3, h: 1, z: 25 + r * 10, height: 6, color: drinks[(r * 4 + i) % 6], south: drinks[(r * 4 + i) % 6], edge: false, depth: d + 0.1 });
    box(scene, { x: x + 5, y: y + h, w: w - 10, h: 1, z: 6, height: 7, color: 0x2b2238, south: 0x2b2238, edge: false, depth: d + 0.1 });
  },
  // A ramen shop's meal-ticket machine (食券機) on the street: white, rows of coloured buttons, a coin
  // slot and the ticket tray, and a little red 食券 plate on top (places/ramen.js, shared/ramen.js).
  ticketMachine(scene, { x, y, w, h }) {
    const d = isoDepth(x + w, y + h) + 0.5;
    box(scene, { x, y, w, h, height: 58, color: 0xf5f5f5, top: 0xdcdcdc });
    box(scene, { x: x + 2, y: y + h, w: w - 4, h: 1, z: 30, height: 22, color: 0xfffbe8, south: 0xfffbe8, edge: false, depth: d });
    const colors = [0x8a5230, 0xd9822b, 0xe8d9b8, 0xf2c84b, 0xf6deb1, 0xffffff, 0xb5651d, 0xc0392b, 0x5fbf7a];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) box(scene, { x: x + 4 + i * 6, y: y + h + 1, w: 4, h: 1, z: 33 + r * 6, height: 4, color: colors[r * 3 + i], south: colors[r * 3 + i], edge: false, depth: d + 0.1 });
    box(scene, { x: x + w - 7, y: y + h + 1, w: 3, h: 1, z: 22, height: 5, color: 0x2b2238, south: 0x2b2238, edge: false, depth: d + 0.1 });  // coin slot
    box(scene, { x: x + 4, y: y + h + 1, w: w - 12, h: 1, z: 8, height: 6, color: 0x2b2238, south: 0x2b2238, edge: false, depth: d + 0.1 }); // ticket tray
    box(scene, { x: x + 4, y: y + 4, w: w - 8, h: h - 8, z: 58, height: 8, color: 0xc0392b, top: 0xd94a3a, depth: d + 0.2 });          // 食券 plate
  },
  // Light gravel (a shrine's grounds).
  gravel(scene, { x, y, w, h }) {
    const g = scene.add.graphics().setDepth(-8990);
    flat(g, x, y, w, h, 0xd8d3c6);
    const r = new Phaser.Math.RandomDataGenerator(["gravel"]);
    for (let i = 0; i < 90; i++) flat(g, x + r.between(4, w - 8), y + r.between(4, h - 8), 3, 3, r.frac() < 0.5 ? 0xc4bfb2 : 0xe6e2d8);
  },
  // A cherry tree in bloom.
  sakura(scene, { x, y }) { place(scene, "blossom", x, y); },
  // Cherry petals drifting down over an area, forever.
  petals(scene, { x, y, w, h }) {
    if (!scene.textures.exists("petal")) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xf9c5d5, 1).fillEllipse(4, 3, 7, 4);
      g.generateTexture("petal", 8, 6);
      g.destroy();
    }
    const r = new Phaser.Math.RandomDataGenerator(["petals"]);
    for (let i = 0; i < 18; i++) {
      const px = x + r.between(0, w), py = y + r.between(0, h);
      const p0 = iso(px, py, 110), p1 = iso(px + 30, py + 50, 0);
      const petal = scene.add.image(p0.x, p0.y, "petal").setDepth(99000).setAlpha(0).setAngle(r.between(0, 360));
      scene.tweens.add({ targets: petal, x: p1.x + r.between(-20, 20), y: p1.y, angle: "+=240", alpha: { from: 0.9, to: 0 }, duration: r.between(5000, 8000), delay: r.between(0, 6000), repeat: -1 });
    }
  },
  // A subway entrance: stairs going down between low walls, a railing, and a tall Ⓜ sign post.
  subwayEntrance(scene, { x, y, w, h, line = "#e05d5d" }) {
    const wall = 0x9aa0ad, top = 0xc9ccd6;
    const steps = scene.add.graphics().setDepth(isoDepth(x, y) - 1);
    for (let i = 0; i < 5; i++) flat(steps, x + 8, y + 8 + i * ((h - 8) / 5), w - 16, (h - 8) / 5 - 1, i % 2 ? 0x6f7385 : 0x5f6378); // the stairs
    flat(steps, x + 8, y + 8, w - 16, 6, 0x2f3140); // the dark way down
    box(scene, { x, y, w, h: 8, height: 34, color: wall, top });                     // back wall
    box(scene, { x, y, w: 8, h, height: 34, color: wall, top });                     // west wall
    box(scene, { x: x + w - 8, y, w: 8, h, height: 34, color: wall, top });         // east wall
    for (const px of [x + 2, x + w - 6]) box(scene, { x: px, y: y + h - 4, w: 4, h: 4, z: 34, height: 12, color: 0xd9d6cf, edge: false }); // railing posts
    box(scene, { x: x - 18, y: y + h - 6, w: 8, h: 8, height: 86, color: 0x5a5a66 });   // the sign post
    box(scene, { x: x - 26, y: y + h - 8, w: 24, h: 12, z: 86, height: 22, color: num(line), top: shade(num(line), 0.15) });
  },
  // A ginkgo tree (golden in the autumn).
  ginkgo(scene, { x, y }) { place(scene, "autumn", x, y); },

  // A billboard on two posts in the flower beds by the crossroads: a fictional anime series.
  billboard(scene, { x, y, w }) {
    for (const px of [x + 8, x + w - 14]) box(scene, { x: px, y: y - 3, w: 6, h: 6, height: 58, color: 0x8d99ae });
    const key = "billboard-art";
    if (!scene.textures.exists(key)) scene.textures.addCanvas(key, billboardCanvas());
    const p = iso(x + w / 2, y, 58);
    scene.add.image(p.x, p.y, key).setOrigin(0.5, 1).setDepth(isoDepth(x + w, y + 4));
  },
};

/** Little puffs of steam rising from (x, y, z), forever (street food). */
function steam(scene, x, y, z) {
  if (!scene.textures.exists("steam-puff")) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
    g.generateTexture("steam-puff", 16, 16);
    g.destroy();
  }
  const p = iso(x, y, z);
  for (let i = 0; i < 3; i++) {
    const puff = scene.add.image(p.x + (i - 1) * 6, p.y, "steam-puff").setAlpha(0).setScale(0.5).setDepth(isoDepth(x + 40, y + 40) + 5);
    scene.tweens.add({ targets: puff, y: p.y - 34, alpha: { from: 0.6, to: 0 }, scale: { from: 0.5, to: 1.4 }, duration: 1800, delay: i * 600, repeat: -1 });
  }
}

/** K-Town's streets: K-Town Road (continuing Station Road) and Seoul Street, with sidewalks and crossings. */
function ktownStreets(scene) {
  const kt = PLACES.find(p => p.streets && !lazyDistrict(p.id));
  if (!kt) return;
  const { road, cross } = kt.streets;
  const s = scene.add.graphics().setDepth(-9000);
  const walk = 0xe7dccb, asphalt = 0x5f6378, line = 0xf5efe0;
  flat(s, road.x - 40, road.y, road.w + 80, road.h, walk);
  flat(s, cross.x, cross.y - 40, cross.w, cross.h + 80, walk);
  s.lineStyle(1, 0xd6c8b2, 1);
  for (let yy = road.y; yy < 0; yy += 30) { s.lineBetween(...xy(road.x - 40, yy), ...xy(road.x, yy)); s.lineBetween(...xy(road.x + road.w, yy), ...xy(road.x + road.w + 40, yy)); }
  flat(s, road.x, road.y, road.w, road.h, asphalt);
  flat(s, cross.x, cross.y, cross.w, cross.h, asphalt);
  for (let yy = road.y + 10; yy < -20; yy += 60) if (yy + 30 < cross.y || yy > cross.y + cross.h) flat(s, road.x + road.w / 2 - 3, yy, 6, 30, line);
  for (let xx = cross.x + 10; xx < cross.x + cross.w; xx += 60) if (xx + 30 < road.x || xx > road.x + road.w) flat(s, xx, cross.y + cross.h / 2 - 3, 30, 6, line);
  for (let x0 = road.x - 96; x0 < road.x - 8; x0 += 16) flat(s, x0, cross.y + 8, 9, cross.h - 16, line);
  for (let x0 = road.x + road.w + 8; x0 < road.x + road.w + 96; x0 += 16) flat(s, x0, cross.y + 8, 9, cross.h - 16, line);
  // paths from the shop doors down to Seoul Street's sidewalk
  for (const b of BUILDINGS.filter(b => districtOfPlace(b.id) === kt.district)) {
    const d = doorOf(b);
    if (d.side === "south" && b.door) flat(s, d.x0, b.y + b.h, b.door, cross.y - 40 - (b.y + b.h), 0xd9cdb8);
  }
  // trees around the district's edges (the land outside it is closed)
  const A = KTOWN;
  for (let yy = A.y + 20; yy < -40; yy += 85) { place(scene, "tree", A.x - 30, yy); place(scene, "tree", A.x + A.w + 30, yy); }
  for (let xx = A.x - 20; xx < A.x + A.w + 40; xx += 80) place(scene, xx % 160 ? "blossom" : "tree", xx, A.y - 20);
}

/** The billboard picture: an original cartoon fox with a lantern under the moon (no text: the title is a readable sign). */
function billboardCanvas() {
  const c = document.createElement("canvas");
  c.width = 150; c.height = 96;
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, "#2b2f6b"); sky.addColorStop(1, "#6a4c93");
  g.fillStyle = "#3a3a48"; g.fillRect(0, 0, 150, 96);
  g.fillStyle = sky; g.fillRect(4, 4, 142, 88);
  g.fillStyle = "#fff6c9"; g.beginPath(); g.arc(118, 24, 12, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffffff"; for (const [sx, sy] of [[20, 14], [40, 30], [70, 12], [95, 40], [138, 50]]) g.fillRect(sx, sy, 2, 2);
  g.fillStyle = "#3f2a5c"; g.beginPath(); g.moveTo(4, 92); g.quadraticCurveTo(60, 64, 146, 80); g.lineTo(146, 92); g.closePath(); g.fill();
  // the fox: body, tail, head with ears, a lantern on a stick
  g.lineWidth = 2; g.strokeStyle = "#3a2318";
  g.fillStyle = "#f08a3e"; g.beginPath(); g.ellipse(58, 66, 14, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(40, 70, 12, 6, -0.6, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#fff6e8"; g.beginPath(); g.ellipse(32, 75, 5, 3.5, -0.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f08a3e"; g.beginPath(); g.moveTo(52, 44); g.lineTo(56, 32); g.lineTo(62, 44); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(68, 44); g.lineTo(74, 32); g.lineTo(78, 44); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(65, 50, 13, 10, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#fff6e8"; g.beginPath(); g.ellipse(65, 55, 7, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#3a2318"; g.beginPath(); g.arc(60, 49, 1.8, 0, Math.PI * 2); g.arc(70, 49, 1.8, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#6b4a3a"; g.beginPath(); g.moveTo(74, 62); g.lineTo(92, 44); g.stroke();
  g.fillStyle = "rgba(255, 214, 102, 0.35)"; g.beginPath(); g.arc(94, 54, 14, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e05d5d"; g.strokeStyle = "#3a2318"; g.beginPath(); g.ellipse(94, 54, 6, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#ffd666"; g.fillRect(91, 52, 6, 4);
  return c;
}

// Districts with `lazy: true` (Little Tokyo) are drawn the first time you go there (drawDistrict).
const lazyDistrict = placeId => Boolean(DISTRICTS[districtOfPlace(placeId)]?.lazy);

function drawProps(scene, only = null) {
  const solids = [];
  for (const pr of PLACE_PROPS) {
    if (only ? districtOfPlace(pr.place) !== only : lazyDistrict(pr.place)) continue;
    PROP_ART[pr.art]?.(scene, pr);
    if (pr.solid) solids.push({ x: pr.x, y: pr.y, w: pr.w, h: pr.h });
  }
  return solids;
}

// ---------------------------------------------------------------- the whole town
/**
 * Draw the whole town. Returns extra solid rectangles (trees, furniture, hedges, houses…) in map
 * coordinates, for the scene to add as colliders.
 */
export function drawTown(scene) {
  fadeWhenInside = [];
  makeTextures(scene);
  drawGround(scene);
  for (const b of BUILDINGS) drawBuilding(scene, b);
  for (const h of HOUSES) house(scene, h);
  busStop(scene);
  fountain(scene);
  ktownStreets(scene);
  const solids = [...outdoorSolids(), ...campusGate(scene), ...driveThruLot(scene), ...drawProps(scene)];
  const solid = (key, x, y, w, h, front) => { place(scene, key, x, y, front); solids.push({ x: x - w / 2, y: y - h / 2, w, h }); };

  // hedges and flower beds on the solid strips (behind tall walls, between buildings)
  for (const r of [{ x: 440, y: 100, w: 80, h: 280 }, { x: 1780, y: 100, w: 80, h: 280 }, { x: 690, y: 1066, w: 400, h: 48 }]) {
    longBox(scene, { x: r.x + 6, y: r.y + 6, w: r.w - 12, h: r.h - 12, height: 18, color: 0x6fb466, top: 0x86c97a });
  }
  const bed = (x, y) => place(scene, "flowerbed", x, y, { dx: 20, dy: 10 });
  for (let x = 720; x < 1080; x += 46) for (const y of [680, 724]) bed(x, y);
  for (let y = 130; y < 380; y += 40) for (const x of [1312, 1362]) bed(x, y);
  for (let x = 930; x < 1090; x += 46) bed(x, 160);
  for (const [x, y] of [[560, 830], [620, 900], [570, 980], [640, 1020]]) place(scene, "bush", x, y);

  // the café terrace: tables with parasols and the chalkboard
  for (const [x, y] of [[965, 245], [1055, 265], [1000, 340]]) solid("table", x, y, 30, 30);
  // streetlights (never in front of a door)
  for (const x of [150, 470, 960, 1300, 1820, 2280]) place(scene, "lamp", x, SIDEWALK_TOP.y + 8);
  for (const x of [150, 520, 1000]) place(scene, "lamp", x, SIDEWALK_BOTTOM.y + SIDEWALK_BOTTOM.h - 8);
  for (const y of [760, 1100, 1380]) place(scene, "lamp", STATION_WALKS[0].x + 6, y);
  for (const y of [900, 1250]) place(scene, "lamp", STATION_WALKS[1].x + 34, y);
  for (const [x, y] of [[PLAZA.x + PLAZA.w - 20, PLAZA.y + 20], [PLAZA.x + 20, PLAZA.y + PLAZA.h - 20], [PLAZA.x + PLAZA.w - 20, PLAZA.y + PLAZA.h - 20]]) place(scene, "lamp", x, y);
  for (const x of [120, 560, 900]) place(scene, "lamp", x, MAPLE_WALK.y + 4);
  // benches around the fountain and facing the pond
  for (const x of [FOUNTAIN.x - 80, FOUNTAIN.x + 80]) for (const y of [FOUNTAIN.y - 112, FOUNTAIN.y + 108]) solid("bench", x, y, 60, 14, { dx: 30, dy: 7 });
  for (const x of [POND.x - 60, POND.x + 60]) solid("bench", x, POND.y + POND.ry + 40, 60, 14, { dx: 30, dy: 7 });
  solid("benchY", POND.x - POND.rx - 50, POND.y, 14, 60, { dx: 7, dy: 30 });
  // bins, bike racks, the mailbox, the notice board, the café chalkboard
  for (const [x, y] of [[PLAZA.x + 20, PLAZA.y + 160], [PLAZA.x + PLAZA.w - 20, PLAZA.y + 400], [1085, SIDEWALK_TOP.y + 10], [PARK.x + 20, PARK.y + PARK.h - 20], [STATION_WALKS[1].x + 34, 1400]]) solid("bin", x, y, 14, 14);
  solid("bikerack", 900, SIDEWALK_TOP.y + 10, 46, 10);
  solid("bikerack", PLAZA.x + 26, PLAZA.y + 330, 46, 10);
  solid("mailbox", STATION_WALKS[0].x + 2, 902, 16, 14);
  solid("noticeboard", PLAZA.x + 34, PLAZA.y + 460, 10, 46, { dx: 4, dy: 23 });
  solid("aframe", 930, 214, 20, 10);
  // flower beds and bushes in the square and the park
  for (const [x, y] of [[PLAZA.x + 60, PLAZA.y + PLAZA.h - 35], [PLAZA.x + PLAZA.w - 100, PLAZA.y + PLAZA.h - 35], [PARK.x + 90, PARK.y + 110], [PARK.x + PARK.w - 150, PARK.y + 110], [PARK.x + 90, PARK.y + PARK.h - 130], [PARK.x + PARK.w - 150, PARK.y + PARK.h - 130]]) solid("flowerbed", x + 20, y + 10, 40, 20, { dx: 20, dy: 10 });
  for (const [x, y] of [[POND.x - 160, POND.y - 60], [POND.x + 150, POND.y + 40], [POND.x - 40, POND.y - 110]]) place(scene, "bush", x, y);
  // ducks on the pond
  for (const [dx, dy] of [[-40, 10], [30, -20]]) {
    const duck = place(scene, "duck", POND.x + dx, POND.y + dy);
    scene.tweens.add({ targets: duck, x: duck.x + 30, duration: 4000 + dx * 20, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  // trees: the park corners, the residential gardens, and only the outer border elsewhere
  const rnd = new Phaser.Math.RandomDataGenerator(["trees"]);
  const tree = (x, y, kind) => solid(kind || (rnd.frac() < 0.3 ? "blossom" : "tree"), x, y, 22, 16);
  for (const [x, y] of [[PARK.x + 150, PARK.y + 180], [PARK.x + PARK.w - 130, PARK.y + 190], [PARK.x + 160, PARK.y + PARK.h - 170], [PARK.x + PARK.w - 140, PARK.y + PARK.h - 160]]) tree(x, y);
  for (const [x, y] of [[250, 860], [470, 860], [230, 1060], [600, 1250], [40, 1060]]) tree(x, y);
  const lot = DRIVE_THRU?.drive.lot;
  for (let x = 1320; x < WORLD.width; x += 110) for (const y of [1370, 1480]) if (!lot || x < lot.x - 30 || x > lot.x + lot.w + 20) tree(x + rnd.between(-20, 20), y + rnd.between(-20, 20));
  for (const [x, y] of [[-120, 300], [-160, 900], [-110, 1400], [WORLD.width + 140, 900], [WORLD.width + 120, 1300], [400, WORLD.height + 90], [900, WORLD.height + 120], [1600, WORLD.height + 100], [2200, WORLD.height + 120]]) place(scene, rnd.frac() < 0.3 ? "blossom" : "tree", x, y);
  for (let x = 40; x < WORLD.width; x += 120) if (Math.abs(x - (STATION_ROAD.x + 50)) > 110) place(scene, rnd.frac() < 0.25 ? "blossom" : "tree", x + rnd.between(-20, 20), 30 + rnd.between(0, 30));
  for (let x = 40; x < STATION_ROAD.x - 60; x += 110) place(scene, rnd.frac() < 0.3 ? "blossom" : "tree", x, MAPLE_LANE.y + MAPLE_LANE.h + 30 + rnd.between(0, 20));

  drawSigns(scene, t => !t.place || !lazyDistrict(t.place));
  return solids;
}

/** Signs and posters in the language you're learning (tap one to see it in your own language). */
function drawSigns(scene, which) {
  const { target = "en" } = scene.profile || {};
  const STYLES = { street: ["#2f6f4f", 11], board: ["#5b4a8a", 10], chalk: ["#33493f", 10], sign: ["#7b6a58", 11], neon: ["#1d1b2e", 13] };
  for (const t of TOWN_TEXT.filter(which)) {
    const [bg, size] = STYLES[t.kind];
    const line = signLine(t, target); // K-Town: Korean, with the target language next to it (unless you're learning Korean)
    const obj = label(scene, t.x, t.y, t.z, signLines(t, target), bg, isoDepth(t.x + 30, t.y + 30 + (t.lift || 0)) + 1, size).setAlign("center"); // (`lift`: drawn later, e.g. over the roof of the shop it stands on) // (long bilingual signs on two lines)
    if (t.kind === "neon") obj.setColor(t.color || "#ff6ec7").setShadow(0, 0, t.color || "#ff6ec7", 10, true, true);
    readable(scene, obj, t.bilingual ? { ...t.text, [target]: line } : t.text, t.mission);
  }
}

const drawnDistricts = new Set();
/**
 * Draw a lazy district (its ground, props and signs) if it isn't drawn yet: called while the subway
 * ride covers the screen, or straight away if you start there. Returns new solid rectangles (or []).
 */
export function drawDistrict(scene, id) {
  const d = DISTRICTS[id];
  if (!d?.lazy || drawnDistricts.has(id)) return [];
  drawnDistricts.add(id);
  const A = d.area;
  // grass all round (the camera never shows past it), then paving over the whole district
  const grass = scene.add.graphics().setDepth(-10000);
  flat(grass, A.x - 420, A.y - 420, A.w + 840, A.h + 840, 0xa9d98f);
  const g = scene.add.graphics().setDepth(-9000);
  // paving: the whole district, or only `paved` (Little Tokyo: the street, the station forecourt and the
  // shrine grounds, with grass behind the shops, so it reads as a street, not a car park)
  for (const P of d.paved || [A]) {
    flat(g, P.x, P.y, P.w, P.h, 0xe9e1d3);
    g.lineStyle(1, 0xd8cdb9, 1);
    for (let a = P.x; a <= P.x + P.w; a += 40) g.lineBetween(...xy(a, P.y), ...xy(a, P.y + P.h));
    for (let b = P.y + 40; b < P.y + P.h; b += 40) g.lineBetween(...xy(P.x, b), ...xy(P.x + P.w, b));
  }
  // trees round the edges (the land outside is closed)
  for (let yy = A.y + 30; yy < A.y + A.h; yy += 85) { place(scene, "blossom", A.x - 30, yy); place(scene, "blossom", A.x + A.w + 30, yy); }
  for (let xx = A.x - 20; xx < A.x + A.w + 40; xx += 80) place(scene, xx % 160 ? "blossom" : "tree", xx, A.y - 20);
  // its paved streets (no cars): a stone-tiled main street with kerbs
  for (const p of PLACES.filter(p => p.streets?.paved && p.district === id)) {
    const r = p.streets.main;
    flat(g, r.x, r.y - 30, r.w, r.h + 60, 0xe3d6c0);
    flat(g, r.x, r.y, r.w, r.h, 0xcbbca4);
    g.lineStyle(1, 0xb8a88e, 1);
    for (let a = r.x; a <= r.x + r.w; a += 35) g.lineBetween(...xy(a, r.y), ...xy(a, r.y + r.h));
    g.lineBetween(...xy(r.x, r.y + r.h / 2), ...xy(r.x + r.w, r.y + r.h / 2));
    flat(g, r.x, r.y - 3, r.w, 3, 0x9a8d78);
    flat(g, r.x, r.y + r.h, r.w, 3, 0x9a8d78);
  }
  const solids = drawProps(scene, id);
  drawSigns(scene, t => t.place && districtOfPlace(t.place) === id);
  return solids;
}
