// The audio manager (Web Audio API): exactly ONE music channel and ONE ambience channel (plus a
// rain layer that belongs to the ambience). Each channel plays at most one track at a time:
// switching fades the current track out (~1 s), stops it, and only then starts the new one. If
// the wanted track changes again meanwhile, only the latest wish is played; asking for the track
// that's already playing does nothing. So re-entering an area, opening a conversation or coming
// back to the tab can never start a duplicate. Music ducks while a character is speaking.
// Browsers only allow sound after the first click or key press, so everything starts then.
import { AUDIO_FILES, PLACE_AUDIO, DEFAULT_SOUND, OUTDOOR_PLACES } from "./audioConfig.js";

const FADE_OUT = 1.0;   // seconds
const FADE_IN = 0.8;
let ctx = null, master, duckBus;
let settings = { ...DEFAULT_SOUND };
const buffers = new Map(); // url -> Promise<AudioBuffer|null>  (each file is decoded once)
let alive = 0;             // audio sources currently playing (for checking: never more than one per channel)

const curve = v => Math.max(0, Math.min(1, v)) ** 2; // sliders feel more even this way

/** One channel: a bus, at most one playing track, and the track it should be playing. */
function makeChannel(name, bus) {
  return { name, bus, current: null, want: null, level: 1, busy: false };
}
const channels = {};

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.connect(ctx.destination);
  const musicBus = ctx.createGain();
  duckBus = ctx.createGain();
  musicBus.connect(duckBus).connect(master);
  const ambienceBus = ctx.createGain();
  ambienceBus.connect(master);
  // the rain layer is part of the ambience channel; indoors it's muffled
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = "lowpass";
  rainFilter.frequency.value = 12000;
  rainFilter.connect(ambienceBus);
  channels.music = makeChannel("music", musicBus);
  channels.ambience = makeChannel("ambience", ambienceBus);
  channels.rain = makeChannel("rain", rainFilter);
  channels.rain.filter = rainFilter;
  applySettings();
  // Coming back to the tab: the context may have been suspended; resume it (nothing is restarted).
  document.addEventListener("visibilitychange", () => { if (!document.hidden) ctx.resume?.(); });
}

function load(url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
      .then(b => ctx.decodeAudioData(b))
      .catch(err => { console.warn("[audio] could not load", url, err.message); return null; }));
  }
  return buffers.get(url);
}

const wait = s => new Promise(r => setTimeout(r, s * 1000));

/** Fade a playing track out, then stop and disconnect it. */
async function fadeOutAndStop(track) {
  const g = track.gain.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(0, t + FADE_OUT);
  await wait(FADE_OUT + 0.05);
  try { track.src.stop(); alive--; } catch { /* already stopped */ }
  track.src.disconnect();
  track.gain.disconnect();
}

/**
 * Make a channel play `url` (or nothing) at `level`. Serialised per channel: while a switch is in
 * progress, newer requests only update `want`, and the loop picks up the latest one at the end.
 */
async function setChannel(ch, url, level = 1) {
  ch.want = url || null;
  ch.level = level;
  if (ch.busy) return;
  ch.busy = true;
  try {
    for (;;) {
      const want = ch.want;
      if (ch.current && ch.current.url === want) { // already playing: just adjust its volume
        ch.current.gain.gain.setTargetAtTime(ch.level, ctx.currentTime, 0.3);
        break;
      }
      if (ch.current) { // fade the old track out completely before anything new starts
        const old = ch.current;
        ch.current = null;
        await fadeOutAndStop(old);
        continue;
      }
      if (!want) break;
      const buf = await load(want);
      if (ch.want !== want) continue; // changed while loading
      if (!buf) break;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain).connect(ch.bus);
      src.start(0, Math.random() * buf.duration); alive++; // start somewhere in the loop, so places don't always sound the same
      gain.gain.setTargetAtTime(ch.level, ctx.currentTime, FADE_IN / 3);
      ch.current = { url: want, src, gain };
      if (ch.want === want) break;
    }
  } finally {
    ch.busy = false;
  }
  if (ch.want !== (ch.current?.url ?? null)) setChannel(ch, ch.want, ch.level); // a newer wish arrived
}

/** A one-shot sound effect (e.g. a car horn) from AUDIO_FILES.sfx, at the ambience volume. */
export async function playSfx(name, level = 1) {
  const url = AUDIO_FILES.sfx?.[name];
  if (!ctx || !url || settings.muted) return;
  const buf = await load(url);
  if (!buf) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = level;
  src.connect(gain).connect(channels.ambience.bus);
  src.start();
}

/** Start audio on the first user gesture (browsers block autoplay before that). Safe to call often. */
let unlockArmed = false;
export function unlockOnFirstGesture() {
  if (unlockArmed) return;
  unlockArmed = true;
  const go = () => {
    init();
    ctx?.resume();
    apply();
    window.removeEventListener("pointerdown", go, true);
    window.removeEventListener("keydown", go, true);
  };
  window.addEventListener("pointerdown", go, true);
  window.addEventListener("keydown", go, true);
}

let wanted = { music: null, ambience: null, rain: false, indoor: false };

function apply() {
  if (!ctx) return;
  setChannel(channels.music, wanted.music && AUDIO_FILES.music[wanted.music]);
  setChannel(channels.ambience, wanted.ambience && AUDIO_FILES.ambience[wanted.ambience]);
  channels.rain.filter.frequency.setTargetAtTime(wanted.indoor ? 700 : 12000, ctx.currentTime, 0.4);
  setChannel(channels.rain, wanted.rain ? AUDIO_FILES.ambience.rain : null, wanted.indoor ? 0.35 : 0.8);
}

const OUTDOOR = OUTDOOR_PLACES;

/** Where the player is: a place id from PLACE_AUDIO; rain on or off. Repeating the same place is free. */
export function setPlace(place, { rain = false } = {}) {
  const p = PLACE_AUDIO[place] || PLACE_AUDIO.street;
  const next = { music: p.music, ambience: p.ambience, rain, indoor: !OUTDOOR.has(place) };
  if (Object.keys(next).every(k => next[k] === wanted[k])) return;
  wanted = next;
  apply();
}

function applySettings() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.05);
  channels.music.bus.gain.setTargetAtTime(curve(settings.music), t, 0.1);
  channels.ambience.bus.gain.setTargetAtTime(curve(settings.ambience), t, 0.1);
}

export function setSound(next) {
  settings = { ...settings, ...next };
  applySettings();
}
export const sound = () => settings;

/** Lower the music while a character speaks. */
export function duck(on) {
  if (!ctx) return;
  duckBus.gain.setTargetAtTime(on ? 0.3 : 1, ctx.currentTime, on ? 0.08 : 0.5);
}

/** For checking: what each channel is playing and wants right now. */
export function audioDebug() {
  const name = u => u?.split("/").pop() || null;
  return { alive, ...Object.fromEntries(Object.entries(channels).map(([k, ch]) => [k, { playing: name(ch.current?.url), want: name(ch.want), busy: ch.busy }])) };
}
