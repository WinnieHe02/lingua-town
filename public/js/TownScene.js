/* global Phaser */
import {
  WORLD, NPCS, SPAWN, TALK_RANGE, CHAT_RANGE, PARTNER_RANGE, buildColliders, BUILDINGS, doorOf, placeOf, regionAt } from "/shared/world.js";
import { regionBounds, drawDistrict, drawEventDecor, drawMarket, drawTown, makePigeons, updatePigeons, fadingObjects, iso, isoDepth, isoBounds, updateFades, carTexture, CAR_ORIGIN } from "./isoTown.js";
import { dtPrompt, dtInteract, dtTick } from "./ui/driveThru.js";
import { fsPrompt, fsInteract } from "./ui/fanSign.js";
import { kmPrompt, kmInteract } from "./ui/kmart.js";
import { wayTick } from "./ui/townMap.js";
import { subwayPrompt, subwayInteract } from "./ui/subway.js";
import { ramenPrompt, ramenInteract } from "./ui/ramen.js";
import { gachaPrompt, gachaInteract } from "./ui/gacha.js";
import { districtOf } from "/shared/places.js";
import { markMet } from "./ui/names.js";
import { showBadgeInfo } from "./ui/badges.js";
import { badgeById } from "/shared/badges.js";
import { DRIVE_THRU } from "/shared/places.js";
import { bake, bakeScene } from "./bake.js";
import { joystick, isTouch } from "./touch.js";
import { t, loc, badgeLine } from "./i18n.js";
import { openDialogue, closeDialogue } from "./ui/dialogue.js";
import { initDm } from "./ui/dm.js";
import { openSign } from "./ui/words.js";
import { openPoster, missionsTick, catPrompt, catInteract } from "./ui/missions.js";
import { socket } from "./net.js";
import { avatarSpec, specKey, drawAvatar, AV_W, AV_H } from "./avatar.js";
import { npcSpec } from "./npcLooks.js";
import { NPC_ROUTES, WALKERS, routeAt, walkerAppearance } from "./wander.js";
import { onState, showToast } from "./ui/hud.js";
import { initCoopUI, coopActive } from "./ui/coop.js";
import {
  initChat, focusChat, setNearby, openPlayerCard, closePlayerCard, isHidden, onSocialChange, setBlockedList,
} from "./ui/social.js";

const SPEED = 210;
const VERTICAL_BOOST = 1.5; // in the isometric view, straight up/down looks slow, so it's a bit faster
const SEND_EVERY_MS = 80;     // how often our position is sent while moving
const BUBBLE_MS = 6000;       // how long chat bubbles stay above heads
const $ = id => document.getElementById(id);

// Avatars are drawn at 100 x 140 units and shown at this scale (about 45 x 63 px in the world).
const AV_SCALE = 0.45;
const AV_ORIGIN_Y = 131 / AV_H;                          // the image's feet land on its position
const STEP_MS = 140;                                     // walking frame length


// True when the keyboard belongs to an HTML control or a modal panel, not the game.
function uiHasFocus() {
  const el = document.activeElement;
  return (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) ||
    !$("onboarding").classList.contains("hidden") || !$("closet").classList.contains("hidden") ||
    ["notebook", "friends", "report", "guidelines"].some(id => !$(id).classList.contains("hidden"));
}

export class TownScene extends Phaser.Scene {
  constructor() {
    super("town");
    this.activeNpc = null;   // NPC currently in range
    this.talkingTo = null;   // NPC whose dialogue panel is open
    this.remotes = new Map(); // publicId -> other player
    this.myId = null;
    this.lastSent = { x: 0, y: 0, moving: false, at: 0 };
  }

  init(data) {
    this.profile = data.profile;
  }

  create() {
    this.physics.world.setBounds(0, WORLD.top, WORLD.width, WORLD.height - WORLD.top); // (K-Town is north of y = 0)
    // The town is drawn isometrically; physics and positions stay on the flat map (invisible).
    // Signs are in the language you're learning; tapping one shows it in your own language.
    // a sign opens word by word; a flyer on the notice board opens its poster and mission
    this.onSignTap = (text, mission) => (mission ? openPoster(mission) : openSign(text, { place: placeOf(this.player.x, this.player.y).id }));
    const solids = drawTown(this);
    // Turn the ~1,500 static vector drawings into images once: same look, much faster frames.
    bakeScene(this, fadingObjects());
    this.pigeons = makePigeons(this);

    // invisible colliders, in map coordinates
    this.walls = this.physics.add.staticGroup();
    for (const r of [...buildColliders(), ...solids]) {
      const rect = this.add.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setVisible(false);
      this.walls.add(rect);
    }

    // NPCs
    // NPCs walk their routes (x / y below always hold the current position)
    this.clockOffset = 0;
    this.npcs = NPCS.map(n => {
      const spec = npcSpec(n.id);
      const sprite = this.makeAvatarImage(n.x, n.y, spec);
      const tag = this.makeTag();
      return { ...n, spec, sprite, tag, route: NPC_ROUTES[n.id], facingLeft: false };
    });
    this.setMarket(false); // the market vendor only appears while the evening market is open
    this.walkers = WALKERS.map(w => {
      const { look, outfit } = walkerAppearance(w.seed);
      const spec = avatarSpec(look, outfit);
      const p = routeAt(w.route, Date.now());
      return { ...w, spec, x: p.x, y: p.y, facingLeft: false, sprite: this.makeAvatarImage(p.x, p.y, spec) };
    });

    // player
    // The player is an invisible physics circle at the feet; the drawn avatar follows it.
    this.look = {};
    this.outfit = {};
    this.spec = avatarSpec(this.look, this.outfit);
    this.player = this.add.circle(SPAWN.x, SPAWN.y, 11).setVisible(false);
    this.physics.add.existing(this.player);
    this.player.body.setCircle(11).setCollideWorldBounds(true);
    this.facingLeft = false;
    this.playerSprite = this.makeAvatarImage(SPAWN.x, SPAWN.y, this.spec);
    this.physics.add.collider(this.player, this.walls);
    this.playerTag = this.makeTag();

    // camera
    const bounds = isoBounds();
    this.cameras.main.setBounds(bounds.x, bounds.y, bounds.w, bounds.h);
    this.cameras.main.startFollow(this.playerSprite, true, 0.12, 0.12, 0, 30);
    this.cameras.main.setRoundPixels(true);
    this.scale.on("resize", () => this.fitCamera());
    this.fitCamera();

    // input (capture disabled so typing in HTML inputs still works)
    this.keys = this.input.keyboard.addKeys({
      up: "W", down: "S", left: "A", right: "D",
      up2: "UP", down2: "DOWN", left2: "LEFT", right2: "RIGHT",
      talk: "E", close: "ESC", chat: "ENTER",
    }, false);
    this.keys.talk.on("down", () => { if (!uiHasFocus()) this.talk(); });
    // Enter opens the town chat (unless the key press came from a text box).
    this.keys.chat.on("down", (_key, event) => {
      const fromInput = event?.target?.tagName === "INPUT" || event?.target?.tagName === "TEXTAREA";
      if (!fromInput && !uiHasFocus() && !this.talkingTo) focusChat();
    });
    this.keys.close.on("down", () => { this.closeDialogue(); closePlayerCard(); });
    this.setupTapToWalk();
    $("prompt").onclick = () => this.talk(); // on touch screens the prompt is a button
    $("dialogue-close").onclick = () => this.closeDialogue();

    this.refreshTags();
    this.listenToWorld();
    onSocialChange(() => this.refreshRemoteBubbles());
    // Our outfit is part of the player state (bought / equipped clothes).
    onState(state => {
      this.setAppearance(state.look, state.equipped, (state.items || []).find(x => x.uid === state.holding)?.id || null);
      this.boost = state.boost || null; // a coffee makes you walk faster for a while
      if (this.myBadge !== (state.shownBadge || null)) { this.myBadge = state.shownBadge || null; this.refreshTags(); }
    });
  }

  // ------------------------------------------------------------------ multiplayer
  listenToWorld() {
    for (const ev of ["world:joined", "world:left", "world:updated", "world:moves", "world:correct", "world:kicked", "world:emote"]) socket.off(ev);
    socket.on("world:emote", ({ id, emoji, ms }) => this.showEmote(id, emoji, ms));
    socket.on("world:joined", info => this.addRemote(info));
    socket.on("world:updated", info => this.updateRemote(info));
    socket.on("world:left", ({ id }) => this.removeRemote(id));
    socket.on("world:moves", moves => {
      for (const [id, x, y, flip, moving] of moves) {
        const r = this.remotes.get(id);
        if (r) Object.assign(r, { tx: x, ty: y, flip: Boolean(flip), moving: Boolean(moving) });
      }
    });
    socket.on("world:correct", ({ x, y }) => this.player.setPosition(x, y));
    // "Go to friend": the server moved us.
    socket.off("world:teleport");
    socket.on("world:teleport", ({ x, y, quiet }) => {
      this.closeDialogue();
      if (this.inCar) this.setCarMode(false);
      this.loadDistrict(districtOf(x, y)); // (Little Tokyo is drawn the first time you go there)
      this.player.setPosition(x, y);
      this.applyRegion();
      this.lastSent.at = 0;
      if (quiet) { // the subway: the ride covers the move, so jump the camera there too
        const p = iso(x, y);
        this.playerSprite.setPosition(p.x, p.y);
        this.cameras.main.centerOn(p.x, p.y);
      } else this.cameras.main.flash(250, 255, 255, 255);
    });
    socket.on("world:kicked", () => {
      $("kicked-text").textContent = t("kicked");
      $("kicked").classList.remove("hidden");
      this.scene.pause();
    });
  }

  /** Draw a district that's drawn on first visit (Little Tokyo), with its colliders. */
  loadDistrict(id) {
    for (const r of drawDistrict(this, id)) this.walls.add(this.add.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setVisible(false));
  }

  /** Called after joining the shared town: who's here and where we are. */
  // ------------------------------------------------------------------ the evening market
  /** Show or hide the market: stalls and lanterns, the vendor, and a dusk tint over the town. */
  setMarket(open) {
    if (this.marketOpen === open) return;
    this.marketOpen = open;
    for (const n of this.npcs) {
      if (n.event !== "market") continue;
      n.hidden = !open;
      n.sprite.setVisible(open); n.tag.name.setVisible(open); n.tag.sub.setVisible(open);
    }
    this.marketObjects?.forEach(o => o.destroy());
    this.marketWalls?.clear(true, true);
    const market = open ? drawMarket(this) : { objects: [], solids: [] };
    this.marketObjects = bake(this, market.objects);
    // the stall counters are solid while the market is open
    if (market.solids.length && !this.marketWalls) {
      this.marketWalls = this.physics.add.staticGroup();
      this.physics.add.collider(this.player, this.marketWalls);
    }
    for (const r of market.solids) this.marketWalls?.add(this.add.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setVisible(false));
    if (!this.dusk) {
      this.dusk = this.add.rectangle(0, 0, 10, 10, 0x5b3f8c, 0.16).setOrigin(0).setScrollFactor(0).setDepth(100000);
      const fit = () => this.dusk.setSize(this.scale.width, this.scale.height);
      fit(); this.scale.on("resize", fit);
    }
    this.dusk.setVisible(open);
    if (!open && this.talkingTo?.event === "market") this.closeDialogue();
  }

  // ------------------------------------------------------------------ town events
  /** Decorations and weather for the events that are on (rain, Lunar New Year, Thanksgiving). */
  setEvents(events = []) {
    const key = events.join(",");
    if (this.eventKey === key) return;
    this.eventKey = key;
    this.eventObjects?.forEach(o => o.destroy());
    this.eventObjects = bake(this, drawEventDecor(this, events));
    // Falling things, drawn in screen space every frame: rain streaks, or autumn leaves.
    this.weather = events.includes("rain") ? "rain" : events.includes("thanksgiving") ? "leaves" : null;
    if (!this.weatherG) this.weatherG = this.add.graphics().setScrollFactor(0).setDepth(100001);
    this.weatherG.clear();
    const n = this.weather === "rain" ? 140 : 26;
    this.particles = Array.from({ length: this.weather ? n : 0 }, () => ({
      x: Math.random() * this.scale.width, y: Math.random() * this.scale.height, s: 0.6 + Math.random() * 0.6, a: Math.random() * 6,
    }));
    if (!this.rainTint) {
      this.rainTint = this.add.rectangle(0, 0, 10, 10, 0x50627a, 0.14).setOrigin(0).setScrollFactor(0).setDepth(99999);
      const fit = () => this.rainTint.setSize(this.scale.width, this.scale.height);
      fit(); this.scale.on("resize", fit);
    }
    this.rainTint.setVisible(this.weather === "rain");
  }

  updateWeather(delta) {
    if (!this.weather || !this.weatherG) return;
    const g = this.weatherG, W = this.scale.width, H = this.scale.height, k = delta / 16;
    g.clear();
    for (const p of this.particles) {
      if (this.weather === "rain") {
        p.x -= 2.2 * p.s * k; p.y += 13 * p.s * k;
        g.lineStyle(1.3, 0xdbe9f5, 0.55).lineBetween(p.x, p.y, p.x + 3, p.y - 12 * p.s);
      } else {
        p.a += 0.03 * k; p.y += 0.9 * p.s * k; p.x += Math.sin(p.a) * 0.8 * k;
        g.fillStyle([0xe8852e, 0xd9534f, 0xf2c84b][Math.floor(p.s * 10) % 3], 0.9).fillEllipse(p.x, p.y, 7 * p.s, 4 * p.s);
      }
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * (W + 40); }
      if (p.x < -20) p.x = W + 10;
    }
  }

  setWorld(snapshot) {
    this.myId = snapshot.me.id;
    if (snapshot.now) this.clockOffset = snapshot.now - Date.now();
    if (!this.worldJoinedOnce) { this.loadDistrict(districtOf(snapshot.me.x, snapshot.me.y)); this.player.setPosition(snapshot.me.x, snapshot.me.y); }
    this.worldJoinedOnce = true;
    for (const id of [...this.remotes.keys()]) this.removeRemote(id);
    for (const info of snapshot.others) this.addRemote(info);
    setBlockedList(snapshot.blocked);
    initChat({ myId: () => this.myId, onMessage: msg => this.showBubble(msg.from, msg.text) });
    initDm(() => this.myId);
    initCoopUI({ myId: () => this.myId, showBubble: (id, text) => this.showBubble(id, text), onStart: () => this.closeDialogue() });
    this.lastSent.at = 0;
  }

  addRemote(info) {
    if (!info || info.id === this.myId) return;
    this.removeRemote(info.id);
    const spec = avatarSpec(info.look, info.outfit, info.holding);
    const sprite = this.makeAvatarImage(info.x, info.y, spec).setInteractive({ useHandCursor: true });
    sprite.on("pointerdown", () => {
      const r = this.remotes.get(info.id);
      if (r) openPlayerCard(r.info, { isPartner: this.isPartner(r.info) });
    });
    const ring = this.add.graphics().setDepth(-1);
    const tag = this.makeTag();
    // tap the badge on someone's name tag to see what it's for
    tag.name.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
      const now = this.remotes.get(info.id)?.info;
      if (now?.shownBadge) showBadgeInfo(now.shownBadge, now.name);
    });
    const r = { info, sprite, spec, ring, tag, lx: info.x, ly: info.y, tx: info.x, ty: info.y, flip: info.flip, moving: info.moving, bubble: null };
    this.remotes.set(info.id, r);
    this.refreshRemoteTag(r);
  }

  updateRemote(info) {
    if (info.id === this.myId) return;
    const r = this.remotes.get(info.id);
    if (!r) return this.addRemote(info);
    r.info = info;
    r.spec = avatarSpec(info.look, info.outfit, info.holding);
    this.dress(r.sprite, info.car ? info.color : null, () => this.avatarTexture(r.spec, 0));
    this.refreshRemoteTag(r);
  }

  removeRemote(id) {
    const r = this.remotes.get(id);
    if (!r) return;
    r.sprite.destroy(); r.ring.destroy(); r.tag.name.destroy(); r.tag.sub.destroy(); r.bubble?.destroy();
    this.remotes.delete(id);
  }

  // Their native language is what I'm learning, and they're learning mine.
  isPartner(info) {
    return info.native === this.profile.target && info.target === this.profile.native;
  }

  refreshRemoteTag(r) {
    r.tag.name.setText(this.withBadge(r.info.name, r.info.shownBadge));
    r.tag.sub.setText(r.info.native ? badgeLine(r.info) : "");
  }

  refreshRemoteBubbles() {
    for (const [id, r] of this.remotes) if (isHidden(id) && r.bubble) { r.bubble.destroy(); r.bubble = null; }
  }

  showBubble(id, text) {
    const mine = id === this.myId;
    const holder = mine ? this : this.remotes.get(id);
    if (!holder || (!mine && isHidden(id))) return;
    holder.bubble?.destroy();
    const bubble = this.add.text(0, 0, text, {
      fontFamily: "Nunito, 'PingFang SC', system-ui, sans-serif", fontSize: "13px", color: "#33304a",
      backgroundColor: "#ffffff", padding: { x: 8, y: 5 }, wordWrap: { width: 190, useAdvancedWrap: true },
    }).setOrigin(0.5, 1).setDepth(100001);
    holder.bubble = bubble;
    this.time.delayedCall(BUBBLE_MS, () => {
      if (holder.bubble === bubble) holder.bubble = null;
      this.tweens.add({ targets: bubble, alpha: 0, duration: 300, onComplete: () => bubble.destroy() });
    });
  }

  placeBubble(bubble, x, y, tag) {
    if (!bubble?.active) return;
    const top = tag.name.y - tag.name.height - 4;
    bubble.setPosition(Math.round(x), Math.round(Math.min(top, y - 80)));
  }

  sendPosition(moving) {
    const now = this.time.now;
    const p = this.player;
    const changed = Math.abs(p.x - this.lastSent.x) > 0.5 || Math.abs(p.y - this.lastSent.y) > 0.5 ||
      moving !== this.lastSent.moving || this.facingLeft !== this.lastSent.flip;
    if (!this.myId || !changed || now - this.lastSent.at < SEND_EVERY_MS) return;
    socket.emit("move", { x: Math.round(p.x), y: Math.round(p.y), flip: this.facingLeft, moving });
    this.lastSent = { x: p.x, y: p.y, moving, flip: this.facingLeft, at: now };
  }

  updateRemotes(delta) {
    const k = 1 - Math.pow(0.001, delta / 1000); // smooth toward the latest server position
    let nearby = 0;
    const partners = [];
    for (const [id, r] of this.remotes) {
      // smooth the map position, then project it onto the screen
      if (Math.hypot(r.tx - r.lx, r.ty - r.ly) > 200) { r.lx = r.tx; r.ly = r.ty; }
      else { r.lx += (r.tx - r.lx) * k; r.ly += (r.ty - r.ly) * k; }
      const s = r.sprite;
      const p = iso(r.lx, r.ly);
      s.setPosition(p.x, p.y).setFlipX(r.flip).setDepth(isoDepth(r.lx, r.ly));
      this.dress(s, r.info.car ? r.info.color : null, () => this.avatarTexture(r.spec, this.walkFrame(r.moving)));
      this.placeTag(r.tag, p.x, p.y);

      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, r.lx, r.ly);
      if (dist <= CHAT_RANGE && !isHidden(id)) nearby++;
      const partner = this.isPartner(r.info) && dist <= PARTNER_RANGE;
      if (partner) partners.push(r.info.name);
      r.ring.clear();
      if (partner) {
        const pulse = 0.5 + Math.sin(this.time.now / 300) * 0.2;
        r.ring.lineStyle(3, 0x47b36b, pulse).strokeEllipse(p.x, p.y, 50, 22);
        r.ring.setDepth(isoDepth(r.lx, r.ly) - 1);
      }
      const partnerLine = partner ? `${t("partnerTag")}\n` : "";
      const want = r.info.native ? `${partnerLine}${badgeLine(r.info)}` : "";
      if (r.tag.sub.text !== want) r.tag.sub.setText(want);
    }
    setNearby(nearby, partners);
  }

  /** Our own look or outfit changed (closet, or bought something). */
  setAppearance(look, equipped, held = this.held) {
    this.look = look || this.look;
    this.outfit = equipped || {};
    this.held = held;
    this.spec = avatarSpec(this.look, this.outfit, this.held);
    this.playerSprite?.setTexture(this.avatarTexture(this.spec, 0));
  }

  /** A floating emoji above someone's head (after eating or drinking something). */
  showEmote(id, emoji, ms = 6000) {
    const holder = id === this.myId ? { sprite: this.playerSprite } : this.remotes.get(id);
    if (!holder?.sprite) return;
    holder.emote?.destroy();
    const text = this.add.text(0, 0, emoji, { fontSize: "22px" }).setOrigin(0.5, 1).setDepth(100002);
    holder.emote = text;
    const follow = () => {
      if (!text.active) return;
      const bob = Math.sin(this.time.now / 250) * 3;
      text.setPosition(holder.sprite.x + 24, holder.sprite.y - 40 + bob);
    };
    this.events.on("update", follow);
    this.time.delayedCall(Math.min(ms, 30_000), () => {
      this.events.off("update", follow);
      this.tweens.add({ targets: text, alpha: 0, duration: 400, onComplete: () => text.destroy() });
    });
  }

  // Called when the player edits their profile.
  setProfile(profile) {
    this.profile = profile;
    this.refreshTags();
  }

  /**
   * The town, or a district you only reach by subway (Little Tokyo, off the edge of the map): you can
   * only walk, and the camera only shows, the region you're in.
   */
  applyRegion(force = false) {
    const r = regionAt(this.player.x, this.player.y);
    if (!force && r.id === this.region) return;
    this.region = r.id;
    this.physics.world.setBounds(r.x, r.y, r.w, r.h);
    const b = r.id === "main" ? isoBounds() : regionBounds(r);
    this.cameras.main.setBounds(b.x, b.y, b.w, b.h);
    this.fitCamera();
  }

  fitCamera() {
    const { width, height } = this.scale.gameSize;
    // Zoom in on large screens so the town never looks tiny; never show past the world edge.
    const b = this.region && this.region !== "main" ? regionBounds(regionAt(this.player.x, this.player.y)) : isoBounds();
    const zoom = Math.max(1.1, width / b.w, height / b.h);
    this.cameras.main.setZoom(Math.min(zoom, 1.6));
  }

  // ------------------------------------------------------------------ tap to walk (touch screens)
  /** Inverse of the isometric projection on the ground: screen (world) point → map point. */
  static toMap(wx, wy) {
    const a = wx / 0.75, b = (2 * wy) / 0.75; // a = x - y, b = x + y
    return { x: (a + b) / 2, y: (b - a) / 2 };
  }

  setupTapToWalk() {
    this.walkMarker = this.add.ellipse(0, 0, 26, 13).setStrokeStyle(3, 0xffffff, 0.9).setFillStyle(0x8fa8ff, 0.35).setVisible(false).setDepth(-7000);
    this.input.on("pointerup", (pointer, over) => {
      if (!(pointer.wasTouch || isTouch())) return;               // laptops keep the keyboard controls
      if (over.length || uiHasFocus() || this.talkingTo) return;  // a tap on a player or a sign, or a panel is open
      if (pointer.getDistance() > 14) return;                     // a drag, not a tap
      const p = TownScene.toMap(pointer.worldX, pointer.worldY);
      // Tapped near a character: walk up to them and start talking.
      const npc = this.npcs.find(n => !n.hidden && Math.hypot(n.x - p.x, n.y - p.y) < 55);
      const goal = { x: Math.max(0, Math.min(WORLD.width, p.x)), y: Math.max(WORLD.top, Math.min(WORLD.height, p.y)) };
      this.walkTarget = { ...goal, npc, path: this.routeVia(goal, npc), best: Infinity, since: performance.now() };
      const m = iso(this.walkTarget.x, this.walkTarget.y);
      this.walkMarker.setPosition(m.x, m.y).setVisible(true);
    });
  }

  /** Walls are in the way of going straight into (or out of) a building: go through its door. */
  routeVia(goal, npc) {
    const inside = (b, x, y) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
    const g = npc ? { x: npc.x, y: npc.y } : goal;
    const from = BUILDINGS.find(b => inside(b, this.player.x, this.player.y));
    const to = BUILDINGS.find(b => inside(b, g.x, g.y));
    if (from === to) return [];
    const doorway = b => {
      const d = doorOf(b);
      const inner = d.side === "south" ? { x: d.x0 + b.door / 2, y: b.y + b.h - 50 } : { x: b.x + b.w - 50, y: d.y0 + b.door / 2 };
      return [inner, d.outside];
    };
    const path = [];
    if (from) path.push(...doorway(from));                // out through this building's door
    if (to) path.push(...doorway(to).reverse());          // in through the other one's door
    return path;
  }

  /** Where tap-to-walk wants to go next (a map direction), or null when it's done or stuck. */
  stepToTarget() {
    const t = this.walkTarget;
    if (!t) return null;
    if (t.path.length) { // through a doorway first
      const w = t.path[0];
      const d = Math.hypot(w.x - this.player.x, w.y - this.player.y);
      if (d < 14) { t.path.shift(); t.best = Infinity; t.since = performance.now(); return this.stepToTarget(); }
      if (d < t.best - 4) { t.best = d; t.since = performance.now(); }
      else if (performance.now() - t.since > 900) { this.stopWalking(); return null; }
      return { mx: (w.x - this.player.x) / d, my: (w.y - this.player.y) / d };
    }
    const goal = t.npc ? { x: t.npc.x, y: t.npc.y } : t;
    const dx = goal.x - this.player.x, dy = goal.y - this.player.y, d = Math.hypot(dx, dy);
    let arrived = t.npc ? d < TALK_RANGE - 12 : d < 8;
    if (!arrived) {
      // Stuck behind something (e.g. the counter in front of a character): stop if we haven't got
      // closer for a moment — and if that's close enough to talk, talk.
      if (d < t.best - 4) { t.best = d; t.since = performance.now(); }
      else if (performance.now() - t.since > 700) {
        if (!(t.npc && d < TALK_RANGE)) { this.stopWalking(); return null; }
        arrived = true;
      }
      if (!arrived) return { mx: dx / d, my: dy / d };
    }
    const npc = t.npc, then = t.then;
    this.stopWalking();
    if (npc) { this.activeNpc = npc; this.talk(); }
    then?.(); // e.g. open the ticket machine you were walked to (public/js/ui/ramen.js)
    return null;
  }

  stopWalking() {
    this.walkTarget = null;
    this.walkMarker?.setVisible(false);
  }

  update(_time, _delta) {
    this.applyRegion();
    const body = this.player.body;
    const k = this.keys;
    // Keys move in screen directions; turn that into a direction on the map.
    let ix = 0, iy = 0, jx = 0, jy = 0;
    if (!uiHasFocus() && !this.talkingTo && !this.riding) { // (on the subway you sit still)
      ix = (k.right.isDown || k.right2.isDown) - (k.left.isDown || k.left2.isDown);
      iy = (k.down.isDown || k.down2.isDown) - (k.up.isDown || k.up2.isDown);
      if (!ix && !iy) ({ x: jx, y: jy } = joystick()); // the on-screen joystick (touch screens)
    } else if (this.walkTarget) {
      this.stopWalking();
    }
    let mx = 0, my = 0, amount = 0;
    if (ix || iy || jx || jy) {
      if (this.walkTarget) this.stopWalking();
      const sx = ix || jx, sy = iy || jy;
      mx = sx + sy; my = sy - sx;                     // screen right = map (+1, -1), screen down = map (+1, +1)
      amount = ix || iy ? 1 : Math.min(1, Math.hypot(jx, jy));
      if (Math.abs(sx) > 0.15) this.facingLeft = sx < 0;
    } else {
      const step = this.stepToTarget();
      if (step) {
        ({ mx, my } = step);
        amount = 1;
        if (Math.abs(mx - my) > 0.05) this.facingLeft = mx - my < 0;
      }
    }
    // In the isometric view, straight up/down on screen looks slow, so it's a bit faster.
    const sxv = mx - my, syv = (mx + my) / 2, sl = Math.hypot(sxv, syv) || 1;
    const vertical = (syv / sl) ** 2;
    const len = Math.hypot(mx, my) || 1;
    const boosted = this.boost && this.boost.until > Date.now() ? this.boost.speed : 1;
    const speed = this.inCar ? DRIVE_THRU.drive.carSpeed * amount * (1 + (VERTICAL_BOOST - 1) * vertical) * 0.9
      : SPEED * boosted * amount * (1 + (VERTICAL_BOOST - 1) * vertical);
    // A car points along the way it's driving: along map x (as drawn) or map y (mirrored).
    if (this.inCar && amount > 0) this.facingLeft = Math.abs(my) > Math.abs(mx);
    body.setVelocity((mx / len) * speed, (my / len) * speed);

    // the drawn avatar follows the physics body, with walking frames
    const walking = amount > 0;
    const me = iso(this.player.x, this.player.y);
    updateFades(this.player.x, this.player.y);
    this.isMoving = walking;
    this.playerSprite.setPosition(me.x, me.y).setDepth(isoDepth(this.player.x, this.player.y)).setFlipX(this.facingLeft);
    this.dress(this.playerSprite, this.inCar ? this.profile?.color || "#e05d5d" : null, () => this.avatarTexture(this.spec, this.walkFrame(walking)));

    this.updateWanderers(this.game.loop.delta);
    missionsTick(this); // Mango the lost cat, the notice board's pin
    wayTick(this);      // the "I'm lost" arrow towards the current task's place
    dtTick(this);       // the drive-through: parked cars, the queue behind you
    // pigeons flutter away from anyone who comes close (you, other players, characters)
    const people = [this.player, ...[...this.remotes.values()].map(r => ({ x: r.lx, y: r.ly })), ...this.npcs.filter(n => !n.hidden)];
    updatePigeons(this.pigeons, this.game.loop.delta, people);
    this.updateWeather(this.game.loop.delta);
    this.placeTag(this.playerTag, me.x, me.y);
    for (const n of this.npcs) this.placeTag(n.tag, n.sprite.x, n.sprite.y);

    this.sendPosition(Boolean(walking));
    this.updateRemotes(this.game.loop.delta);
    this.declutterTags();
    this.placeBubble(this.bubble, me.x, me.y, this.playerTag);
    for (const r of this.remotes.values()) this.placeBubble(r.bubble, r.sprite.x, r.sprite.y, r.tag);
    this.updateTalkPrompt();
  }

  // ------------------------------------------------------------------ wandering characters
  /** Move a character toward where its route says it should be (or keep it still). */
  stepWalker(w, target, still, delta) {
    const tx = still ? w.x : target.x, ty = still ? w.y : target.y;
    const dist = Math.hypot(tx - w.x, ty - w.y);
    const max = (90 * delta) / 1000; // catching up after a pause is a brisk walk, not a jump
    let moving = false;
    if (dist > 250) { w.x = tx; w.y = ty; }
    else if (dist > 0.5) {
      const k = Math.min(1, max / dist);
      const mx = (tx - w.x) * k, my = (ty - w.y) * k;
      w.x += mx; w.y += my;
      moving = true;
      if (Math.abs(mx - my) > 0.01) w.facingLeft = mx - my < 0; // screen x direction = map (x - y)
    }
    const p = iso(w.x, w.y);
    w.sprite.setPosition(p.x, p.y).setDepth(isoDepth(w.x, w.y)).setFlipX(w.facingLeft)
      .setTexture(this.avatarTexture(w.spec, this.walkFrame(moving)));
  }

  updateWanderers(delta) {
    const now = Date.now() + this.clockOffset;
    const me = this.player;
    for (const n of this.npcs) {
      // A character stops when you come close (or are talking to them) and turns to face you.
      const near = Math.hypot(me.x - n.x, me.y - n.y) < 140 || this.talkingTo?.id === n.id;
      this.stepWalker(n, routeAt(n.route, now), near, delta);
      if (near) {
        n.facingLeft = iso(me.x, me.y).x < n.sprite.x;
        n.sprite.setFlipX(n.facingLeft);
      }
    }
    for (const w of this.walkers) this.stepWalker(w, routeAt(w.route, now), false, delta);
  }

  // ------------------------------------------------------------------ talking
  updateTalkPrompt() {
    let nearest = null, best = TALK_RANGE;
    for (const n of this.npcs) {
      if (n.hidden || n.stations) continue; // the drive-through crew: only via the speaker or the window
      if (this.inCar) break;                // nobody to chat with from a car
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, n.x, n.y);
      if (d < best) { best = d; nearest = n; }
    }
    this.activeNpc = nearest;
    const prompt = $("prompt");
    const cat = !this.talkingTo && (catPrompt(this) || dtPrompt(this) || fsPrompt(this) || kmPrompt(this) || subwayPrompt(this) || ramenPrompt(this) || gachaPrompt(this)); // Mango within reach comes first, then the drive-through
    if (cat) {
      prompt.textContent = cat;
      prompt.classList.remove("hidden");
    } else if (nearest && !this.talkingTo) {
      prompt.innerHTML = isTouch() ? `💬 ${t("tapToTalk", { name: loc(nearest.name) })}` : t("talkTo", { name: loc(nearest.name) });
      prompt.classList.remove("hidden");
    } else {
      prompt.classList.add("hidden");
    }
    // close the panel if the player somehow ends up out of range
    if (this.talkingTo && Phaser.Math.Distance.Between(this.player.x, this.player.y,
      this.talkingTo.x, this.talkingTo.y) > TALK_RANGE * 1.5) this.closeDialogue();
  }

  talk() {
    if (!this.talkingTo && catInteract(this)) return; // pick up Mango instead of talking
    if (!this.talkingTo && dtInteract(this)) return;  // the drive-through: car, speaker box, window
    if (!this.talkingTo && fsInteract(this)) return;  // the fan-sign line at Bom Records
    if (!this.talkingTo && kmInteract(this)) return;  // Dalbit 24's shelves and hot-water corner
    if (!this.talkingTo && subwayInteract(this)) return; // a subway entrance: the ticket machine
    if (!this.talkingTo && ramenInteract(this)) return;  // Hoshimaru Ramen's meal-ticket machine
    if (!this.talkingTo && gachaInteract(this)) return;  // Kumomaru Hobby's gacha machines and kuji board
    if (this.talkingTo || !this.activeNpc) return;
    if (coopActive()) { showToast(t("coopFinishFirst")); return; }
    this.talkingTo = this.activeNpc;
    markMet(this.talkingTo.id); // (task text stops introducing them)
    openDialogue(this.talkingTo, this.profile, { npcName: loc(this.talkingTo.name) });
  }

  /** Get into a borrowed car (it can't leave the drive-through lot) or out of it. */
  setCarMode(on, spot = null) {
    const lot = DRIVE_THRU?.drive.lot;
    this.inCar = Boolean(on && lot);
    this.carSpot = this.inCar && spot ? DRIVE_THRU.drive.parking.findIndex(s => s.x === spot.x && s.y === spot.y) : -1;
    const body = this.player.body;
    body.setBoundsRectangle(this.inCar ? new Phaser.Geom.Rectangle(lot.x, lot.y, lot.w, lot.h) : null);
    if (this.inCar && spot) this.player.setPosition(spot.x, spot.y);
    this.facingLeft = false;
    this.lastSent.at = 0;
  }

  /** A person's sprite as a car (in this colour) or as their avatar. */
  dress(sprite, carColor, avatarTexture) {
    if (carColor) {
      const key = carTexture(this, carColor);
      if (sprite.texture.key !== key) sprite.setTexture(key).setOrigin(...CAR_ORIGIN).setScale(1);
    } else {
      if (sprite.scale !== AV_SCALE) sprite.setOrigin(0.5, AV_ORIGIN_Y).setScale(AV_SCALE);
      sprite.setTexture(avatarTexture());
    }
  }

  closeDialogue() {
    if (!this.talkingTo) return;
    this.talkingTo = null;
    closeDialogue();
  }

  // ------------------------------------------------------------------ name tags
  makeTag() {
    const style = { fontFamily: "Nunito, 'PingFang SC', system-ui, sans-serif", align: "center" };
    const name = this.add.text(0, 0, "", { ...style, fontSize: "14px", fontStyle: "bold", color: "#33304a",
      stroke: "#ffffff", strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(100000);
    const sub = this.add.text(0, 0, "", { ...style, fontSize: "11px", color: "#33304a",
      backgroundColor: "rgba(255,253,248,0.85)", padding: { x: 5, y: 2 } }).setOrigin(0.5, 1).setDepth(100000);
    return { name, sub };
  }

  /**
   * When avatars stand close together their name tags overlap. Keep our own tag in place and
   * nudge the others upward until they no longer overlap (closest players first).
   */
  declutterTags() {
    const me = this.playerSprite;
    const items = [
      { tag: this.playerTag, d: 0 },
      ...[...this.remotes.values()].map(r => ({ tag: r.tag, d: Phaser.Math.Distance.Between(me.x, me.y, r.sprite.x, r.sprite.y) })),
      ...this.npcs.map(n => ({ tag: n.tag, d: Phaser.Math.Distance.Between(me.x, me.y, n.sprite.x, n.sprite.y) })),
    ].filter(i => i.d < 400).sort((a, b) => a.d - b.d);
    const placed = [];
    const boxOf = tag => {
      const top = tag.name.y - tag.name.height;
      const w = Math.max(tag.name.width, tag.sub.text ? tag.sub.width : 0);
      return { left: tag.name.x - w / 2, right: tag.name.x + w / 2, top, bottom: tag.sub.text ? tag.sub.y : tag.name.y };
    };
    const hits = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    this.fadeSignsUnder([this.playerTag, ...[...this.remotes.values()].map(r => r.tag), ...this.npcs.map(n => n.tag)]);
    for (const { tag } of items) {
      for (let i = 0; i < 6; i++) {
        const box = boxOf(tag);
        const other = placed.find(p => hits(box, p));
        if (!other) break;
        const shift = box.bottom - other.top + 2;
        tag.name.y -= shift;
        tag.sub.y -= shift;
      }
      placed.push(boxOf(tag));
    }
  }

  /**
   * Name tags are always drawn above signs; a sign that a tag is passing over fades to 20% so both
   * stay readable (signs are static, so their bounds are measured once).
   */
  fadeSignsUnder(tags) {
    if (!this.signs?.length) return;
    this.signs = this.signs.filter(s => s.active);
    const boxes = tags.filter(t => t.name.visible && t.name.text).map(t => {
      const w = Math.max(t.name.width, t.sub.text ? t.sub.width : 0);
      return { l: t.name.x - w / 2, r: t.name.x + w / 2, t: t.name.y - t.name.height, b: t.sub.text ? t.sub.y : t.name.y };
    });
    for (const s of this.signs) {
      const b = s.__box || (s.__box = s.getBounds());
      const under = boxes.some(k => k.l < b.right && b.left < k.r && k.t < b.bottom && b.top < k.b);
      const alpha = under ? 0.2 : 1;
      if (s.alpha !== alpha) s.setAlpha(alpha);
    }
  }

  placeTag(tag, x, y) {
    tag.sub.setPosition(Math.round(x), Math.round(y - 66));
    tag.name.setPosition(Math.round(x), Math.round(y - 66 - (tag.sub.text ? tag.sub.height + 1 : 0)));
  }

  /** A name with the badge its player chose to show in front of it. */
  withBadge(name, badgeId) {
    const b = badgeById(badgeId);
    return b ? `${b.emoji} ${name}` : name;
  }

  refreshTags() {
    this.playerTag.name.setText(this.withBadge(this.profile.name, this.myBadge));
    this.playerTag.sub.setText(badgeLine(this.profile));
    for (const n of this.npcs) {
      // Characters' name tags: their name and job in the language you're learning, your own underneath.
      const line = lang => (n.person ? `${loc(n.person, lang)} · ${loc(n.name, lang)}` : loc(n.name, lang));
      n.tag.name.setText(line(this.profile.target));
      n.tag.sub.setText(`🤖 ${line(this.profile.native)}`);
    }
  }

  // ------------------------------------------------------------------ art
  /** A Phaser canvas texture for an avatar spec and walking frame (cached by look). */
  avatarTexture(spec, step = 0) {
    const key = specKey(spec, step);
    if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, AV_W, AV_H);
    drawAvatar(tex.getContext(), spec, { step });
    tex.refresh();
    return key;
  }

  /** An avatar image standing at map position (x, y). */
  makeAvatarImage(x, y, spec) {
    const p = iso(x, y);
    return this.add.image(p.x, p.y, this.avatarTexture(spec, 0)).setOrigin(0.5, AV_ORIGIN_Y).setScale(AV_SCALE)
      .setDepth(isoDepth(x, y));
  }

  walkFrame(moving) {
    return moving ? 1 + (Math.floor(this.time.now / STEP_MS) % 2) : 0;
  }
}
