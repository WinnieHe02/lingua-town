// The town map (M, or the 🗺️ Map button): every place labelled in the language you're learning
// with your own language underneath, where you are, and where your current task is. Tapping a name
// in task text opens it with that place highlighted.
// Wayfinding: "🧭 I'm lost" (on the task list and the map), and when a task has a place and you
// haven't got any closer for a minute, a small arrow at your feet points the way. Both are logged
// for the research (way:lost → "lost_help").
import { request } from "../net.js";
import { loc } from "../i18n.js";
import { showToast, onState } from "./hud.js";
import { isTouch } from "../touch.js";
import { iso } from "../isoKit.js";
import { WORLD, BUILDINGS, PLAZA, PARK, POND, CAMPUS, STREET, STATION_ROAD, MAPLE_LANE, FOUNTAIN, placeOf, regionAt } from "/shared/world.js";
import { STATIONS } from "/shared/subway.js";
import { CHARACTERS, DISTRICTS, PLACES, characterAt } from "/shared/places.js";
import { TOWN_PLACES, townPlace, placeIcon } from "/shared/townNames.js";
import { missionStatus } from "./missions.js";
import { wt } from "./wayText.js";

const $ = id => document.getElementById(id);
const STUCK_MS = 60_000;   // no progress towards the task's place for this long: show the arrow
const PROGRESS_PX = 40;    // getting this much closer counts as progress
const ARRIVE_PX = 110;

let profile = null;
let getScene = () => null;
let state = null;
let pinned = null;          // a task the player tapped: { npc, place, task }
let highlight = null;       // { npc } | { place }, shown on the map
let arrowOn = null;         // "button" | "auto" | "map" while the arrow is showing
let progress = { key: null, best: Infinity, since: 0, hinted: false };
let open = false;
let viewRegion = "main";    // which part of the map is showing: the town, or a subway-only district (the tabs)

// ---------------------------------------------------------------- where you're going
function npcNow(id) {
  const n = getScene()?.npcs?.find(x => x.id === id);
  const c = CHARACTERS.find(x => x.id === id);
  return n && !n.hidden ? { x: n.x, y: n.y } : c ? { x: c.x, y: c.y } : null;
}

/** The current task's destination: { key, x, y, place, npc, task } or null. */
export function destination() {
  // Mango in your arms: home to Mrs. Park
  if (missionStatus("lostcat") === "caught") return dest({ npc: "landlord", task: "lostcat" });
  // First Week: the walk to the university
  if (state?.firstWeek?.status === "active" && state.firstWeek.phase === "walk") return dest({ place: "campus", task: "fw-campus" });
  const tasks = state?.tasks || [];
  const tapped = pinned && tasks.find(t => t.id === pinned.taskId);
  const t = tapped || tasks.find(x => x.quest) || tasks[0];
  if (!t) return null;
  return dest({ npc: t.npcId || characterAt(t.scene), place: t.scene, task: t.template || t.id });
}

function dest({ npc, place, task }) {
  const p = townPlace(place) || townPlace(CHARACTERS.find(c => c.id === npc)?.scene);
  const at = (npc && npcNow(npc)) || p;
  if (!at) return null;
  return { key: `${task}:${npc || place}`, x: at.x, y: at.y, place: p?.id || place, npc, task, name: p?.name || null };
}

const placeLabel = d => (d?.name ? `${d.name[profile.target]}${profile.target !== profile.native ? ` (${loc(d.name)})` : ""}` : "");

// ---------------------------------------------------------------- the map
// The map shows one region: the town (with K-Town), or a district you only reach by subway.
function boundsOf(region) {
  const rects = region === "main"
    ? [{ x: 0, y: 0, w: WORLD.width, h: WORLD.height }, ...Object.values(DISTRICTS).filter(d => d.area && !d.arrive).map(d => d.area)]
    : [DISTRICTS[region].area];
  const pts = rects.flatMap(r => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]).map(([x, y]) => iso(x, y));
  return { minX: Math.min(...pts.map(q => q.x)), maxX: Math.max(...pts.map(q => q.x)), minY: Math.min(...pts.map(q => q.y)), maxY: Math.max(...pts.map(q => q.y)) };
}
const inRegion = (region, x, y) => regionAt(x, y).id === region;

function draw() {
  const canvas = $("map-canvas");
  const box = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const W = Math.max(200, box.width), H = Math.max(200, box.height);
  if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const region = viewRegion;
  const K_BOUNDS = boundsOf(region);
  const pad = 24;
  const s = Math.min((W - pad * 2) / (K_BOUNDS.maxX - K_BOUNDS.minX), (H - pad * 2) / (K_BOUNDS.maxY - K_BOUNDS.minY));
  const ox = (W - (K_BOUNDS.maxX - K_BOUNDS.minX) * s) / 2 - K_BOUNDS.minX * s;
  const oy = (H - (K_BOUNDS.maxY - K_BOUNDS.minY) * s) / 2 - K_BOUNDS.minY * s;
  const P = (x, y) => { const q = iso(x, y); return [ox + q.x * s, oy + q.y * s]; };
  const rect = (r, fill, stroke) => {
    ctx.beginPath();
    for (const [x, y] of [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]) ctx.lineTo(...P(x, y));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  };
  const now = performance.now();

  // ground, districts, streets, open spaces
  if (region !== "main") drawRegionBase(rect, region);
  else {
  rect({ x: 0, y: 0, w: WORLD.width, h: WORLD.height }, "#b9e09a", "#8fc070");
  for (const d of Object.values(DISTRICTS)) if (d.area && !d.arrive) rect(d.area, "#f3d3dc", "#d99aae");
  rect(PARK, "#9fd486");
  rect(PLAZA, "#efe3c8");
  rect(CAMPUS, "#d9a58c");
  ctx.beginPath(); { const [cx, cy] = P(POND.x, POND.y); ctx.ellipse(cx, cy, POND.rx * s * 0.75, POND.ry * s * 0.6, 0, 0, Math.PI * 2); } ctx.fillStyle = "#8fd0ea"; ctx.fill();
  ctx.beginPath(); { const [cx, cy] = P(FOUNTAIN.x, FOUNTAIN.y); ctx.ellipse(cx, cy, FOUNTAIN.r * s * 0.9, FOUNTAIN.r * s * 0.45, 0, 0, Math.PI * 2); } ctx.fillStyle = "#a8dcef"; ctx.fill();
  rect({ x: 0, y: STREET.y, w: WORLD.width, h: STREET.h }, "#9aa0ad");
  rect({ x: STATION_ROAD.x, y: WORLD.top, w: STATION_ROAD.w, h: WORLD.height - WORLD.top }, "#9aa0ad");
  rect(MAPLE_LANE, "#9aa0ad");
  // buildings and outdoor places
  for (const b of BUILDINGS) rect(b, b.wall || "#c9b79c", "#5a4a3a");
  for (const p of TOWN_PLACES) if (p.kind === "area" && p.rect && inRegion("main", p.x, p.y) && !["plaza", "park", "campus", "market"].includes(p.id)) rect(p.rect, "rgba(255,255,255,.35)", "#8a7a6a");
  }

  // the highlighted place (a tapped name) and the task's place
  const ring = (x, y, color, r = 22) => {
    const [cx, cy] = P(x, y);
    const k = 1 + 0.18 * Math.sin(now / 250);
    ctx.beginPath(); ctx.ellipse(cx, cy, r * k, r * k * 0.55, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  };
  const hl = highlight && (highlight.npc ? npcNow(highlight.npc) : townPlace(highlight.place));
  const hlPlace = highlight?.place || CHARACTERS.find(c => c.id === highlight?.npc)?.scene;
  if (hl) ring(hl.x, hl.y, "#ff6b9a", 26);
  const d = destination();

  // labels: the language you're learning, yours underneath
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const p of TOWN_PLACES) {
    if (!inRegion(region, p.x, p.y)) continue;
    const [cx, cy] = P(p.x, p.y);
    const top = p.name[profile.target], under = profile.native !== profile.target ? p.name[profile.native] : "";
    const big = p.kind === "district" ? 15 : p.kind === "street" ? 11 : 12;
    const lit = hlPlace === p.id || (d && d.place === p.id);
    const icon = p.kind === "street" ? "" : `${placeIcon(p.id)} `;
    ctx.font = `${p.kind === "street" ? "italic " : ""}800 ${big}px Nunito, 'PingFang SC', system-ui, sans-serif`;
    const w = Math.max(ctx.measureText(icon + top).width, (ctx.font = `600 ${big - 2}px Nunito, system-ui, sans-serif`, ctx.measureText(under).width)) + 10;
    const h = under ? big * 2 + 6 : big + 6;
    ctx.fillStyle = lit ? "rgba(255,236,170,.95)" : "rgba(255,253,248,.82)";
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 6); ctx.fill();
    if (lit) { ctx.strokeStyle = "#e0a400"; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = "#33304a";
    ctx.font = `${p.kind === "street" ? "italic " : ""}800 ${big}px Nunito, 'PingFang SC', system-ui, sans-serif`;
    ctx.fillText(icon + top, cx, under ? cy - big / 2 : cy);
    if (under) { ctx.fillStyle = "#7a7690"; ctx.font = `600 ${big - 2}px Nunito, 'PingFang SC', system-ui, sans-serif`; ctx.fillText(under, cx, cy + big / 2 + 1); }
  }

  // the task's place: a bouncing pin above its label
  if (d && inRegion(region, d.x, d.y)) {
    const [cx, cy] = P(d.x, d.y);
    ctx.font = "26px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.fillText("📍", cx, cy - 16 - Math.abs(Math.sin(now / 300)) * 6);
  }

  // you (if you're in the part of the map that's showing)
  const me = getScene()?.player;
  if (me && inRegion(region, me.x, me.y)) {
    const [cx, cy] = P(me.x, me.y);
    const k = 1 + 0.25 * Math.sin(now / 200);
    ctx.beginPath(); ctx.arc(cx, cy, 9 * k, 0, Math.PI * 2); ctx.fillStyle = "rgba(94,200,229,.35)"; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fillStyle = "#1f6f86"; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = "800 12px Nunito, system-ui, sans-serif"; ctx.fillStyle = "#1f6f86"; ctx.textBaseline = "bottom";
    ctx.fillText(wt("you"), cx, cy - 9);
  }
}

/** The ground of a subway-only district (Little Tokyo): its paving, streets, shops and places; the labels come after. */
function drawRegionBase(rect, region) {
  rect(DISTRICTS[region].area, "#f6e3e8", "#d99aae");
  for (const p of PLACES.filter(p => p.district === region && p.streets?.main)) rect(p.streets.main, "#d8c9b0");
  for (const p of TOWN_PLACES) if (p.rect && inRegion(region, p.x, p.y) && p.kind === "area") rect(p.rect, p.id === "shrine" ? "#e8e2d4" : "#f4e4cc", "#8a7a6a");
}

function frame() {
  if (!open) return;
  draw();
  requestAnimationFrame(frame);
}

const REGIONS = ["main", ...Object.values(DISTRICTS).filter(d => d.arrive && d.area).map(d => d.id)];
const myRegion = () => { const me = getScene()?.player; return me ? regionAt(me.x, me.y).id : "main"; };

function renderInfo() {
  const d = destination();
  $("map-goal").textContent = d ? wt("goal", { place: placeLabel(d) }) : wt("noGoal");
  // the tabs: the town (with K-Town), and each district you only reach by subway
  $("map-tabs").replaceChildren(...REGIONS.map(id => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `nb-tab${id === viewRegion ? " active" : ""}`;
    const name = DISTRICTS[id].name;
    b.textContent = `${id === "main" ? "🏘️" : "🚇"} ${name[profile.target]}${profile.native !== profile.target ? ` · ${name[profile.native]}` : ""}`;
    b.onclick = () => { viewRegion = id; renderInfo(); draw(); };
    return b;
  }));
  const away = viewRegion !== myRegion();
  $("map-note").textContent = away ? wt(viewRegion === "main" ? "mapAwayTown" : "mapAway", { place: loc(DISTRICTS[viewRegion].name) })
    : isTouch() ? wt("mapNoteTouch") : wt("mapNote");
}

export function openMap(what = null) {
  highlight = what;
  // show the part of the map with the place you tapped, otherwise the one you're in
  const hl = what && (what.npc ? npcNow(what.npc) : townPlace(what.place));
  viewRegion = hl ? regionAt(hl.x, hl.y).id : myRegion();
  open = true;
  $("town-map").classList.remove("hidden");
  renderInfo();
  requestAnimationFrame(frame);
  request("way:map", { source: what ? "name" : "button" }).catch(() => {});
}
export function closeMap() { open = false; highlight = null; $("town-map").classList.add("hidden"); }

// ---------------------------------------------------------------- "I'm lost" and the arrow
function lost(source) {
  const d = destination();
  const me = getScene()?.player;
  const distance = d && me ? Math.hypot(d.x - me.x, d.y - me.y) : null;
  request("way:lost", { source, dest: d?.place || d?.npc || null, task: d?.task || null, distance }).catch(() => {});
  if (!d) { showToast(wt("lostNoGoal"), 6000); return; }
  arrowOn = source;
  showToast(wt("lostShown", { place: placeLabel(d) }), 7000);
}

/** Where the arrow points: the destination, or a door on the way (walls are in between otherwise). */
function waypoint(me, d) {
  // the task is in the other region (Little Tokyo ↔ the town): to the subway first
  const mine = regionAt(me.x, me.y).id;
  if (regionAt(d.x, d.y).id !== mine) return Object.values(STATIONS).find(s => regionAt(s.entrance.x, s.entrance.y).id === mine)?.entrance || d;
  const inside = (b, x, y) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
  const from = BUILDINGS.find(b => inside(b, me.x, me.y));
  const to = BUILDINGS.find(b => inside(b, d.x, d.y));
  if (from === to) return d;
  if (from) return TOWN_PLACES.find(p => p.id === from.id)?.door || d;
  const door = TOWN_PLACES.find(p => p.id === to.id)?.door;
  return door && Math.hypot(door.x - me.x, door.y - me.y) > 30 ? door : d;
}

let arrow = null;
/** Called every frame by the town scene. */
export function wayTick(scene) {
  if (!profile || !scene.player) return;
  if (!arrow) arrow = scene.add.graphics().setDepth(99990);
  arrow.clear();
  const d = destination();
  const me = scene.player;
  const now = performance.now();
  if (!d) { arrowOn = null; progress.key = null; return; }
  const dist = Math.hypot(d.x - me.x, d.y - me.y);
  const there = dist < ARRIVE_PX || (d.place && placeOf(me.x, me.y).id === d.place && townPlace(d.place)?.kind === "building");
  if (progress.key !== d.key) progress = { key: d.key, best: dist, since: now, hinted: false };
  if (dist < progress.best - PROGRESS_PX || scene.talkingTo) { progress.best = Math.min(dist, progress.best); progress.since = now; }
  if (there) {
    if (arrowOn) showToast(wt("arrived", { place: placeLabel(d) }), 3500);
    arrowOn = null;
    progress.since = now; progress.best = dist;
    return;
  }
  if (!arrowOn && !progress.hinted && now - progress.since > STUCK_MS && !scene.talkingTo) {
    progress.hinted = true;
    arrowOn = "auto";
    showToast(wt("autoHint", { place: placeLabel(d) }), 6000);
    request("way:lost", { source: "auto", dest: d.place || d.npc, task: d.task, distance: dist }).catch(() => {});
  }
  if (!arrowOn || scene.talkingTo) return;
  // a small chevron circling your feet, pointing the way (on screen)
  const w = waypoint(me, d);
  const a = iso(me.x, me.y), b = iso(w.x, w.y);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const feet = scene.playerSprite;
  const cx = feet.x + Math.cos(ang) * 38, cy = feet.y + Math.sin(ang) * 19;
  const pulse = 0.6 + 0.3 * Math.sin(now / 220);
  const tri = [[18, 0], [-8, -12], [-2, 0], [-8, 12]].map(([x, y]) => ({ x: cx + x * Math.cos(ang) - y * Math.sin(ang), y: cy + (x * Math.sin(ang) + y * Math.cos(ang)) * 0.7 }));
  arrow.fillStyle(0xffd166, pulse).lineStyle(2, 0x8a5a00, pulse);
  arrow.fillPoints(tri, true).strokePoints(tri, true);
}

// ---------------------------------------------------------------- setup
export function initTownMap(p, sceneGetter) {
  profile = p;
  getScene = sceneGetter;
  $("hud-map").textContent = wt("map");
  $("map-title").textContent = wt("mapTitle");
  $("map-lost").textContent = wt("lost");
  $("tasks-lost").textContent = "🧭";
  $("tasks-lost").title = wt("lost");
}

onState(s => { state = s; if (open) renderInfo(); });
$("hud-map").addEventListener("click", () => { $("hud-map").blur(); open ? closeMap() : openMap(); });
$("map-close").addEventListener("click", closeMap);
$("town-map").addEventListener("click", e => { if (e.target.id === "town-map") closeMap(); });
$("map-lost").addEventListener("click", () => { closeMap(); lost("map"); });
$("tasks-lost").addEventListener("click", () => { $("tasks-lost").blur(); lost("button"); });
document.addEventListener("keydown", e => {
  const typing = ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);
  if (typing || !profile) return;
  if (e.key === "Escape" && open) closeMap();
  if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !getScene()?.talkingTo) open ? closeMap() : openMap();
});
window.addEventListener("map:show", e => openMap(e.detail));
// tapping a task: that's the one you're working on now
window.addEventListener("task:tap", e => {
  pinned = { taskId: e.detail.id };
  const t = e.detail;
  openMap(t.npcId ? { npc: t.npcId } : { place: t.scene });
});
window.addEventListener("resize", () => { if (open) draw(); });
