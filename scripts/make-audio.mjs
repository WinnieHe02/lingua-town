// Generates Lingua Town's music and ambience as seamless WAV loops in public/audio/.
// Everything here is synthesized from scratch (oscillators, filtered noise, plucked-string
// synthesis), so the files are original works with no third-party samples: they're dedicated to
// the public domain (CC0) like the rest of the project's assets. Re-run to regenerate:
//   node scripts/make-audio.mjs
// To use your own recordings instead, change the paths in public/js/audioConfig.js.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "audio");
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- helpers
function rng(seed) { // deterministic, so the files are the same every time
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const TAU = Math.PI * 2;
const midi = n => 440 * Math.pow(2, (n - 69) / 12);

/** A 2-pole resonant bandpass / lowpass / highpass filter (RBJ biquad), run over a buffer in place. */
function biquad(buf, sr, type, freq, q = 0.7) {
  const w = TAU * freq / sr, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q);
  let b0, b1, b2;
  if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
  else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  else { b0 = a; b1 = 0; b2 = -a; } // bandpass
  const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    buf[i] = y;
  }
  return buf;
}

const noise = (n, r) => Float32Array.from({ length: n }, () => r() * 2 - 1);
function brown(n, r) {
  const b = new Float32Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) { v = (v + (r() * 2 - 1) * 0.02) * 0.998; b[i] = v * 6; }
  return b;
}
const mixInto = (dst, src, at = 0, gain = 1) => {
  for (let i = 0; i < src.length; i++) {
    const j = (at + i) % dst.length; // wraps around: anything past the end lands at the start (seamless loops)
    dst[j] += src[i] * gain;
  }
};

/** A short sound: f(t) for t in seconds, with an exponential decay. */
function tone(sr, dur, fn) {
  const n = Math.floor(sr * dur), b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = fn(i / sr);
  return b;
}

/** Plucked string (Karplus–Strong): koto, guitar-ish. Lower `bright` = darker, rounder tone. */
function pluck(sr, freq, dur, r, bright = 0.5, decay = 0.996) {
  const n = Math.floor(sr * dur), period = Math.max(2, Math.round(sr / freq));
  const line = Float32Array.from({ length: period }, () => r() * 2 - 1);
  for (let k = 1; k < period; k++) line[k] = line[k] * bright + line[k - 1] * (1 - bright); // soften the attack
  const out = new Float32Array(n);
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const next = (idx + 1) % period, v = line[idx];
    out[i] = v;
    line[idx] = decay * 0.5 * (v + line[next]);
    idx = next;
  }
  return out;
}

/** A soft electric-piano note. */
const epiano = (sr, freq, dur) => tone(sr, dur, t => {
  const env = Math.min(1, t / 0.006) * Math.exp(-t * 2.2);
  return env * (Math.sin(TAU * freq * t) + 0.25 * Math.sin(TAU * 2 * freq * t) * Math.exp(-t * 5) + 0.08 * Math.sin(TAU * 3 * freq * t) * Math.exp(-t * 9));
});
const bassNote = (sr, freq, dur) => tone(sr, dur, t => {
  const env = Math.min(1, t / 0.01) * Math.exp(-t * 1.6);
  return env * (Math.sin(TAU * freq * t) + 0.3 * Math.sin(TAU * 2 * freq * t));
});

/** A small room reverb (Schroeder: 4 combs + 2 allpasses), mixed in. */
function reverb(buf, sr, wet = 0.25) {
  const out = new Float32Array(buf.length);
  for (const [ms, fb] of [[29.7, 0.77], [37.1, 0.75], [41.1, 0.73], [43.7, 0.71]]) {
    const d = Math.floor(sr * ms / 1000), line = new Float32Array(d);
    let k = 0;
    for (let i = 0; i < buf.length * 1.0; i++) {
      const y = line[k];
      line[k] = buf[i] + y * fb;
      out[i] += y * 0.25;
      k = (k + 1) % d;
    }
  }
  for (const [ms, g] of [[5, 0.7], [1.7, 0.7]]) {
    const d = Math.floor(sr * ms / 1000), line = new Float32Array(d);
    let k = 0;
    for (let i = 0; i < out.length; i++) {
      const v = line[k];
      const x = out[i] + v * g;
      line[k] = x;
      out[i] = v - x * g;
      k = (k + 1) % d;
    }
  }
  for (let i = 0; i < buf.length; i++) buf[i] = buf[i] * (1 - wet) + out[i] * wet;
  return buf;
}

function normalise(buf, peak = 0.8) {
  let m = 0;
  for (const v of buf) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < buf.length; i++) buf[i] *= peak / m;
  return buf;
}

/** Make the end flow into the start: render `tail` extra seconds and fold them onto the beginning. */
function loopify(buf, sr, tail) {
  const n = buf.length - Math.floor(sr * tail);
  const out = buf.slice(0, n);
  for (let i = n; i < buf.length; i++) out[i - n] += buf[i];
  return out;
}

/** A gently-faded crossfade loop for noise beds (no audible seam). */
function crossfadeLoop(buf, sr, fade = 1.5) {
  const f = Math.floor(sr * fade), n = buf.length - f, out = buf.slice(0, n);
  for (let i = 0; i < f; i++) {
    const k = i / f;
    out[i] = buf[n + i] * Math.cos(k * Math.PI / 2) + buf[i] * Math.sin(k * Math.PI / 2);
  }
  return out;
}

function writeWav(name, buf, sr) {
  const n = buf.length, data = Buffer.alloc(44 + n * 2);
  data.write("RIFF", 0); data.writeUInt32LE(36 + n * 2, 4); data.write("WAVE", 8);
  data.write("fmt ", 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(sr, 24); data.writeUInt32LE(sr * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write("data", 36); data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(buf[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(path.join(OUT, name), data);
  console.log(`${name}: ${(n / sr).toFixed(1)} s, ${(data.length / 1024).toFixed(0)} KB`);
}

// ---------------------------------------------------------------- ambience building blocks
/** People talking: bandpassed noise shaped into syllables and phrases, several voices at once. */
function chatter(sr, dur, r, voices, loud = 1) {
  const n = Math.floor(sr * dur), out = new Float32Array(n);
  for (let v = 0; v < voices; v++) {
    const src = biquad(noise(n, r), sr, "bp", 280 + r() * 700, 2.5 + r() * 2);
    const rate = 3 + r() * 3;
    let phrase = r() < 0.5, next = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (t > next) { phrase = !phrase; next = t + (phrase ? 1.2 + r() * 3 : 0.4 + r() * 1.8); }
      const syl = Math.max(0, Math.sin(TAU * rate * t + v * 1.7) * 0.6 + 0.4 + Math.sin(TAU * 1.3 * t + v) * 0.2);
      src[i] *= (phrase ? 1 : 0.08) * syl * (0.6 + 0.4 * Math.sin(TAU * 0.07 * t + v));
    }
    mixInto(out, biquad(src, sr, "lp", 1500), 0, loud / voices);
  }
  return out;
}

const clink = (sr, r, base) => tone(sr, 0.5, t => {
  const e = Math.exp(-t * (9 + r() * 0.1));
  return e * (Math.sin(TAU * base * t) + 0.6 * Math.sin(TAU * base * 1.63 * t) + 0.35 * Math.sin(TAU * base * 2.48 * t));
});

function chirp(sr, r) {
  const notes = 2 + Math.floor(r() * 4), f0 = 2500 + r() * 2000, out = [];
  let len = 0;
  const parts = [];
  for (let k = 0; k < notes; k++) {
    const d = 0.05 + r() * 0.07, up = r() < 0.6;
    parts.push(tone(sr, d, t => {
      const p = t / d, f = f0 * (up ? 1 + p * 0.5 : 1.5 - p * 0.5);
      return Math.sin(TAU * f * t) * Math.sin(Math.PI * p);
    }));
    len += d + 0.04;
  }
  const buf = new Float32Array(Math.ceil(sr * len));
  let at = 0;
  for (const p of parts) { buf.set(p, at); at += p.length + Math.floor(sr * 0.04); }
  out.push(buf);
  return buf;
}

// ---------------------------------------------------------------- the ambience loops
function cafe() {
  const sr = 16000, dur = 24, r = rng(11), n = sr * dur;
  const out = chatter(sr, dur + 1.5, r, 6, 1);
  mixInto(out, biquad(brown(out.length, r), sr, "lp", 200), 0, 0.15); // room tone
  for (let t = 0.8; t < dur; t += 1.4 + r() * 2.6) mixInto(out, clink(sr, r, 1900 + r() * 1400), Math.floor(t * sr), 0.12 + r() * 0.08);
  // the espresso machine, once per loop
  const hiss = biquad(noise(sr * 3, r), sr, "hp", 2500);
  for (let i = 0; i < hiss.length; i++) hiss[i] *= Math.min(1, i / (sr * 0.3)) * Math.min(1, (hiss.length - i) / (sr * 0.6));
  mixInto(out, hiss, sr * 11, 0.12);
  return normalise(crossfadeLoop(out, sr), 0.6);
}

function restaurant() {
  const sr = 16000, dur = 24, r = rng(22);
  const out = chatter(sr, dur + 1.5, r, 9, 1.2);
  mixInto(out, biquad(brown(out.length, r), sr, "lp", 180), 0, 0.2);
  for (let t = 0.5; t < dur; t += 0.9 + r() * 2) mixInto(out, clink(sr, r, 1100 + r() * 900), Math.floor(t * sr), 0.1 + r() * 0.1);
  // sizzling from the kitchen, coming and going
  const sizzle = biquad(noise(out.length, r), sr, "hp", 3000);
  for (let i = 0; i < sizzle.length; i++) sizzle[i] *= (0.5 + 0.5 * Math.sin(TAU * i / sr / 8)) * (r() < 0.002 ? 4 : 1);
  mixInto(out, sizzle, 0, 0.05);
  return normalise(crossfadeLoop(out, sr), 0.6);
}

function indoor() {
  const sr = 16000, dur = 20, r = rng(33);
  const out = biquad(brown(sr * (dur + 1.5), r), sr, "lp", 300);
  mixInto(out, biquad(noise(out.length, r), sr, "bp", 900, 0.6), 0, 0.05); // ventilation
  mixInto(out, chatter(sr, dur + 1.5, r, 2, 0.25), 0, 1);                     // someone talking quietly
  // a door chime, once
  const chime = tone(sr, 1.6, t => Math.exp(-t * 3) * (Math.sin(TAU * 1318 * t) + (t > 0.25 ? Math.sin(TAU * 1046 * (t - 0.25)) * Math.exp(-(t - 0.25) * 3) : 0)));
  mixInto(out, chime, sr * 9, 0.18);
  return normalise(crossfadeLoop(out, sr), 0.45);
}

function street() {
  const sr = 16000, dur = 24, r = rng(44);
  const n = sr * (dur + 1.5), out = new Float32Array(n);
  mixInto(out, biquad(brown(n, r), sr, "lp", 250), 0, 0.35); // distant traffic hum
  // cars passing by
  for (let t = 1; t < dur; t += 3 + r() * 4) {
    const d = 3 + r() * 2, car = biquad(brown(Math.floor(sr * d), r), sr, "lp", 500 + r() * 300);
    for (let i = 0; i < car.length; i++) car[i] *= Math.pow(Math.sin(Math.PI * i / car.length), 2);
    mixInto(out, car, Math.floor(t * sr), 0.6);
  }
  mixInto(out, biquad(noise(n, r), sr, "hp", 4000), 0, 0.015); // a little wind
  for (let t = 0.5; t < dur; t += 0.7 + r() * 2.5) mixInto(out, chirp(sr, r), Math.floor(t * sr), 0.12 + r() * 0.1);
  return normalise(crossfadeLoop(out, sr), 0.55);
}

function market() {
  const sr = 16000, dur = 24, r = rng(55);
  const out = chatter(sr, dur + 1.5, r, 12, 1.6);
  mixInto(out, biquad(brown(out.length, r), sr, "lp", 220), 0, 0.2);
  // laughter now and then
  for (let t = 2; t < dur; t += 3 + r() * 5) {
    const f = 300 + r() * 200;
    mixInto(out, tone(sr, 0.9, x => Math.sin(TAU * f * x * (1 + 0.1 * Math.sin(TAU * 7 * x))) * Math.max(0, Math.sin(TAU * 6 * x)) * Math.exp(-x * 2.5)), Math.floor(t * sr), 0.08);
  }
  // sizzle and a distant pentatonic street musician
  const sizzle = biquad(noise(out.length, r), sr, "hp", 3500);
  mixInto(out, sizzle, 0, 0.03);
  const scale = [62, 64, 67, 69, 71, 74, 76];
  for (let t = 0; t < dur; t += 0.42) if (r() < 0.55) mixInto(out, pluck(sr, midi(scale[Math.floor(r() * scale.length)]), 1.2, r), Math.floor(t * sr), 0.06);
  return normalise(crossfadeLoop(out, sr), 0.6);
}

function rain() {
  const sr = 16000, dur = 20, r = rng(66);
  const n = sr * (dur + 1.5);
  const out = biquad(biquad(noise(n, r), sr, "hp", 600), sr, "lp", 5000);
  for (let i = 0; i < n; i++) out[i] *= 0.6 + 0.15 * Math.sin(TAU * i / sr / 6);
  mixInto(out, biquad(brown(n, r), sr, "lp", 150), 0, 0.3);
  // individual drops on things
  for (let k = 0; k < dur * 30; k++) {
    const f = 1500 + r() * 3500;
    mixInto(out, tone(sr, 0.03, t => Math.sin(TAU * f * t) * Math.exp(-t * 180)), Math.floor(r() * n), 0.15 + r() * 0.2);
  }
  return normalise(crossfadeLoop(out, sr), 0.6);
}

/** K-Town's streets: a busy crowd, sizzling street food, footsteps, a little traffic. */
function ktownStreet() {
  const sr = 16000, dur = 24, r = rng(55);
  const n = sr * (dur + 1.5), out = new Float32Array(n);
  mixInto(out, chatter(sr, dur + 1.5, r, 6, 0.55), 0, 1);
  mixInto(out, biquad(brown(n, r), sr, "lp", 260), 0, 0.2);
  const sizzle = biquad(noise(n, r), sr, "hp", 3500);
  for (let i = 0; i < n; i++) sizzle[i] *= 0.6 + 0.4 * Math.sin(TAU * 0.13 * i / sr) * (r() < 0.02 ? 1.8 : 1);
  mixInto(out, sizzle, 0, 0.03);
  for (let t = 1; t < dur; t += 0.35 + r() * 0.4) { // footsteps
    mixInto(out, tone(sr, 0.05, x => (r() * 2 - 1) * Math.exp(-x * 90)), Math.floor(t * sr), 0.05);
  }
  return normalise(crossfadeLoop(out, sr), 0.55);
}

/** The drive-through: idling engines, a car rolling forward now and then, the kiosk's faint chatter and beeps. */
function driveThru() {
  const sr = 16000, dur = 24, r = rng(77);
  const n = sr * (dur + 1.5), out = new Float32Array(n);
  // an idling engine: a low, slightly wobbly rumble
  const idle = tone(sr, dur + 1.5, t => {
    const f = 28 + Math.sin(TAU * 0.3 * t) * 1.5;
    return 0.5 * Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 2 * t + 0.3) + 0.1 * Math.sin(TAU * f * 3 * t);
  });
  mixInto(out, biquad(idle, sr, "lp", 180), 0, 0.5);
  mixInto(out, biquad(brown(n, r), sr, "lp", 220), 0, 0.25);
  for (let t = 2; t < dur; t += 5 + r() * 5) { // a car rolls forward in the lane
    const d = 2.5 + r(), car = biquad(brown(Math.floor(sr * d), r), sr, "lp", 400 + r() * 200);
    for (let i = 0; i < car.length; i++) car[i] *= Math.pow(Math.sin(Math.PI * i / car.length), 2);
    mixInto(out, car, Math.floor(t * sr), 0.5);
  }
  mixInto(out, chatter(sr, dur + 1.5, r, 2, 0.12), 0, 1);
  for (let t = 3; t < dur; t += 6 + r() * 6) { // the register beeps
    mixInto(out, tone(sr, 0.12, x => Math.sin(TAU * 1800 * x) * Math.exp(-x * 20)), Math.floor(t * sr), 0.06);
  }
  return normalise(crossfadeLoop(out, sr), 0.5);
}

/** A friendly double car horn (one shot). */
function honk() {
  const sr = 16000, out = new Float32Array(Math.floor(sr * 0.75));
  for (const [at, d] of [[0, 0.18], [0.28, 0.32]]) {
    const b = tone(sr, d, t => {
      const env = Math.min(1, t / 0.01) * Math.min(1, (d - t) / 0.03);
      return env * (Math.sign(Math.sin(TAU * 415 * t)) * 0.5 + Math.sign(Math.sin(TAU * 523 * t)) * 0.5);
    });
    mixInto(out, biquad(b, sr, "lp", 2200), Math.floor(at * sr), 0.8);
  }
  return normalise(out, 0.7);
}

/** Speaker static: a short crackle of filtered noise (one shot). */
function staticBurst() {
  const sr = 16000, r = rng(91), n = Math.floor(sr * 0.45);
  const b = biquad(noise(n, r), sr, "bp", 2200, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    b[i] *= Math.exp(-t * 4) * (r() < 0.12 ? 2.2 : 0.7);
  }
  return normalise(b, 0.5);
}

// ---------------------------------------------------------------- the music loops
/** K-Town: a bright, original K-pop-style loop: four-on-the-floor kick, claps, off-beat hats, a
 *  pumping synth bass, chord stabs and a catchy pentatonic hook (I–V–vi–IV in E-flat, 122 bpm). */
function ktownTheme() {
  const sr = 22050, bpm = 122, beat = 60 / bpm, bars = 8, dur = bars * 4 * beat, r = rng(31);
  const out = new Float32Array(Math.floor(sr * (dur + 2)));
  const chords = [[51, 55, 58], [46, 50, 53], [48, 51, 55], [44, 48, 51]]; // E♭, B♭, Cm, A♭
  const hook = [75, 77, 79, 82, 79, 77, 75, 72, 75, 77, 79, 84, 82, 79, 77, 79]; // two bars of eighths
  const kick = tone(sr, 0.35, t => Math.sin(TAU * (50 + 110 * Math.exp(-t * 25)) * t) * Math.exp(-t * 9));
  const clap = () => { const c = biquad(noise(Math.floor(sr * 0.18), r), sr, "bp", 1500, 0.9); for (let i = 0; i < c.length; i++) c[i] *= Math.exp(-i / sr * 22); return c; };
  const hat = () => { const h = biquad(noise(Math.floor(sr * 0.04), r), sr, "hp", 8000); for (let i = 0; i < h.length; i++) h[i] *= Math.exp(-i / sr * 80); return h; };
  const saw = (freq, d, bright = 1) => tone(sr, d, t => {
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 6);
    let v = 0; for (let k = 1; k <= 6; k++) v += Math.sin(TAU * freq * k * t) / k * (k > 2 ? bright : 1);
    return env * v * 0.5;
  });
  const lead = (freq, d) => tone(sr, d, t => {
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 4);
    const vib = 1 + 0.004 * Math.sin(TAU * 5.5 * t);
    return env * (Math.sin(TAU * freq * vib * t) + 0.35 * Math.sin(TAU * 2 * freq * vib * t) + 0.15 * Math.sign(Math.sin(TAU * freq * t)));
  });
  for (let bar = 0; bar < bars; bar++) {
    const ch = chords[bar % 4];
    for (let b = 0; b < 4; b++) {
      const at = Math.floor(sr * (bar * 4 + b) * beat);
      mixInto(out, kick, at, 0.55);
      if (b % 2) mixInto(out, clap(), at, 0.22);
      mixInto(out, hat(), Math.floor(sr * (bar * 4 + b + 0.5) * beat), 0.08);
      // pumping bass on the off-beats (ducks under the kick)
      mixInto(out, bassNote(sr, midi(ch[0] - 12), beat * 0.45), Math.floor(sr * (bar * 4 + b + 0.5) * beat), 0.3);
    }
    // chord stabs on the "and" of 2 and 4
    for (const st of [1.5, 3.5]) for (const note of ch) mixInto(out, saw(midi(note + 12), 0.28, 0.6), Math.floor(sr * (bar * 4 + st) * beat), 0.05);
    // the hook in bars 3–4 and 7–8 (call), quieter answers elsewhere
    if (bar % 4 >= 2) {
      for (let e = 0; e < 8; e++) {
        const note = hook[(bar % 2) * 8 + e];
        if ((bar % 4 === 3 && e === 7) || r() < 0.12) continue;
        mixInto(out, lead(midi(note), beat * 0.48), Math.floor(sr * (bar * 4 + e * 0.5) * beat), 0.12);
      }
    } else {
      for (const e of [0, 3, 6]) mixInto(out, pluck(sr, midi(hook[e] - 12 + 12), 0.5, r, 0.7, 0.993), Math.floor(sr * (bar * 4 + e * 0.5) * beat), 0.12);
    }
  }
  return normalise(loopify(reverb(out, sr, 0.18), sr, 2), 0.7);
}

/** A gentle lo-fi town theme: Cmaj7 – Am7 – Dm7 – G7, 96 bpm, 8 bars. */
function townTheme() {
  const sr = 22050, bpm = 96, beat = 60 / bpm, bars = 8, dur = bars * 4 * beat, r = rng(77);
  const out = new Float32Array(Math.floor(sr * (dur + 3)));
  const chords = [[48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]];
  const melodyNotes = [72, 74, 76, 79, 81, 84];
  for (let bar = 0; bar < bars; bar++) {
    const ch = chords[Math.floor(bar / 2) % 4];
    for (const b of [0, 2]) {
      const at = Math.floor(sr * (bar * 4 + b) * beat);
      for (const note of ch) mixInto(out, epiano(sr, midi(note + 12), 2.2), at + Math.floor(r() * 300), 0.11);
      mixInto(out, bassNote(sr, midi(ch[0] - 12), 1.4), at, 0.35);
    }
    // a soft melody on some eighth notes
    for (let e = 0; e < 8; e++) {
      if (r() < 0.42) mixInto(out, epiano(sr, midi(melodyNotes[Math.floor(r() * melodyNotes.length)]), 1.2), Math.floor(sr * (bar * 4 + e * 0.5) * beat), 0.13);
    }
    // a quiet shaker on the off-beats
    for (let e = 1; e < 8; e += 2) {
      const sh = biquad(noise(Math.floor(sr * 0.05), r), sr, "hp", 6000);
      for (let i = 0; i < sh.length; i++) sh[i] *= Math.exp(-i / sr * 60);
      mixInto(out, sh, Math.floor(sr * (bar * 4 + e * 0.5) * beat), 0.05);
    }
  }
  return normalise(loopify(reverb(out, sr, 0.3), sr, 3), 0.7);
}

/** Matcha House: koto-like plucks in a Japanese "in" scale over a soft drone, 72 bpm. */
function matchaTheme() {
  const sr = 22050, bpm = 72, beat = 60 / bpm, bars = 8, dur = bars * 4 * beat, r = rng(88);
  const out = new Float32Array(Math.floor(sr * (dur + 4)));
  const scale = [62, 63, 67, 69, 70, 74, 75, 79]; // D, Eb, G, A, Bb (in scale) over two octaves
  const drone = tone(sr, dur + 4, t => 0.5 * Math.sin(TAU * midi(50) * t) + 0.3 * Math.sin(TAU * midi(57) * t) * (0.7 + 0.3 * Math.sin(TAU * t / 8)));
  mixInto(out, drone, 0, 0.05);
  // a phrase that answers itself
  const phrase = [[0, 5], [1, 4], [1.5, 3], [2, 4], [3, 2], [4, 3], [5, 1], [5.5, 2], [6, 0], [7, 3]];
  for (let bar = 0; bar < bars; bar += 2) {
    for (const [b, i] of phrase) {
      const shift = bar === 4 ? 1 : 0;
      mixInto(out, pluck(sr, midi(scale[Math.min(scale.length - 1, i + shift)]), 2.5, r, 0.4, 0.998), Math.floor(sr * (bar * 4 + b) * beat), 0.28);
    }
    if (r() < 0.8) mixInto(out, pluck(sr, midi(scale[0] - 12), 3, r, 0.3, 0.999), Math.floor(sr * bar * 4 * beat), 0.22);
  }
  return normalise(loopify(reverb(out, sr, 0.4), sr, 4), 0.7);
}

/** The evening market: an upbeat pentatonic tune with plucks, bass and a woodblock, 108 bpm. */
function marketTheme() {
  const sr = 22050, bpm = 108, beat = 60 / bpm, bars = 8, dur = bars * 4 * beat, r = rng(99);
  const out = new Float32Array(Math.floor(sr * (dur + 2)));
  const scale = [67, 69, 71, 74, 76, 79, 81];
  const roots = [43, 40, 45, 38];
  for (let bar = 0; bar < bars; bar++) {
    const root = roots[Math.floor(bar / 2) % 4];
    for (let b = 0; b < 4; b++) {
      mixInto(out, bassNote(sr, midi(root + (b % 2 ? 7 : 0)), 0.5), Math.floor(sr * (bar * 4 + b) * beat), 0.3);
      const wb = tone(sr, 0.08, t => Math.sin(TAU * (b % 2 ? 900 : 1300) * t) * Math.exp(-t * 60));
      mixInto(out, wb, Math.floor(sr * (bar * 4 + b + 0.5) * beat), 0.08);
    }
    for (let e = 0; e < 8; e++) {
      if (r() < 0.6) mixInto(out, pluck(sr, midi(scale[Math.floor(r() * scale.length)]), 0.9, r, 0.6, 0.995), Math.floor(sr * (bar * 4 + e * 0.5) * beat), 0.2);
    }
  }
  return normalise(loopify(reverb(out, sr, 0.2), sr, 2), 0.7);
}


// ---------------------------------------------------------------- Little Tokyo and the subway
/** Little Tokyo: an original city-pop / lo-fi loop: Fmaj7 – Em7 – Dm7 – Cmaj7 (the "royal road"
 *  feel without copying anything), 92 bpm, swung hats, a round bass and a soft electric-piano lead. */
function littleTokyoTheme() {
  const sr = 22050, bpm = 92, beat = 60 / bpm, bars = 8, dur = bars * 4 * beat, r = rng(57);
  const out = new Float32Array(Math.floor(sr * (dur + 3)));
  const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
  const lead = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 83, 81, 79, 76, 79];
  const kick = tone(sr, 0.3, t => Math.sin(TAU * (48 + 70 * Math.exp(-t * 22)) * t) * Math.exp(-t * 10));
  const snare = () => { const c = biquad(noise(Math.floor(sr * 0.2), r), sr, "bp", 1800, 0.7); for (let i = 0; i < c.length; i++) c[i] *= Math.exp(-i / sr * 18); return c; };
  const hat = () => { const h = biquad(noise(Math.floor(sr * 0.035), r), sr, "hp", 7500); for (let i = 0; i < h.length; i++) h[i] *= Math.exp(-i / sr * 90); return h; };
  for (let bar = 0; bar < bars; bar++) {
    const ch = chords[bar % 4];
    for (let b = 0; b < 4; b++) {
      const at = Math.floor(sr * (bar * 4 + b) * beat);
      if (b === 0 || b === 2) mixInto(out, kick, at, 0.45);
      if (b % 2) mixInto(out, snare(), at, 0.16);
      for (const sw of [0, 0.62]) mixInto(out, hat(), Math.floor(sr * (bar * 4 + b + sw) * beat), 0.06); // swung
      // the bass walks root – fifth – octave – fifth
      const step = [0, 7, 12, 7][b];
      mixInto(out, bassNote(sr, midi(ch[0] - 12 + step), beat * 0.9), at, 0.32);
    }
    // the chord on 1 and the "and" of 2 (a little late: lazy, laid-back)
    for (const st of [0, 1.55]) for (const note of ch) mixInto(out, epiano(sr, midi(note + 12), 1.6), Math.floor(sr * ((bar * 4 + st) * beat + 0.012)), 0.08);
    // the lead: a hook in bars 5–8, sparse notes before
    for (let e = 0; e < 8; e++) {
      const note = lead[(bar % 2) * 8 + e];
      if (bar >= 4 ? r() < 0.25 : r() < 0.7) continue;
      mixInto(out, epiano(sr, midi(note), 0.9), Math.floor(sr * (bar * 4 + e * 0.5) * beat), 0.12);
    }
  }
  // a little vinyl crackle (lo-fi)
  for (let i = 0; i < out.length; i++) if (r() < 0.0004) out[i] += (r() - 0.5) * 0.25;
  return normalise(loopify(reverb(out, sr, 0.28), sr, 3), 0.7);
}

/** On the train: the low rumble of the wheels, the clack of rail joints, a soft hiss. */
function train() {
  const sr = 16000, dur = 16, r = rng(64);
  const n = sr * (dur + 1.5), out = new Float32Array(n);
  mixInto(out, biquad(brown(n, r), sr, "lp", 180), 0, 0.9);
  mixInto(out, biquad(noise(n, r), sr, "bp", 900, 0.5), 0, 0.05);
  for (let t = 0.4; t < dur; t += 1.1) { // clack-clack
    for (const dt of [0, 0.13]) mixInto(out, tone(sr, 0.09, x => (r() * 2 - 1) * Math.exp(-x * 60)), Math.floor((t + dt) * sr), 0.35);
  }
  return normalise(crossfadeLoop(out, sr), 0.6);
}

/** The announcement chime: two soft bell notes. */
function chime() {
  const sr = 22050, out = new Float32Array(Math.floor(sr * 1.6));
  for (const [at, note] of [[0, 76], [0.45, 72]]) {
    mixInto(out, tone(sr, 1.1, t => Math.exp(-t * 3) * (Math.sin(TAU * midi(note) * t) + 0.3 * Math.sin(TAU * midi(note) * 2.76 * t) * Math.exp(-t * 6))), Math.floor(at * sr), 0.6);
  }
  return normalise(out, 0.6);
}

/** The ticket machine printing: a quick whirr and a click. */
function ticketPrint() {
  const sr = 16000, r = rng(12), out = new Float32Array(Math.floor(sr * 0.7));
  const whirr = biquad(noise(Math.floor(sr * 0.5), r), sr, "bp", 1400, 2);
  for (let i = 0; i < whirr.length; i++) whirr[i] *= 0.6 + 0.4 * Math.sin(TAU * 38 * i / sr);
  mixInto(out, whirr, 0, 0.5);
  mixInto(out, tone(sr, 0.05, t => (r() * 2 - 1) * Math.exp(-t * 120)), Math.floor(0.55 * sr), 0.8);
  return normalise(out, 0.5);
}

/** A transit card at the gate: a short high beep. */
function cardBeep() {
  const sr = 16000;
  return normalise(tone(sr, 0.16, t => Math.min(1, t / 0.005) * Math.min(1, (0.16 - t) / 0.02) * Math.sin(TAU * 2350 * t)), 0.45);
}

writeWav("amb-cafe.wav", cafe(), 16000);
writeWav("amb-restaurant.wav", restaurant(), 16000);
writeWav("amb-indoor.wav", indoor(), 16000);
writeWav("amb-street.wav", street(), 16000);
writeWav("amb-market.wav", market(), 16000);
writeWav("amb-rain.wav", rain(), 16000);
writeWav("amb-drivethru.wav", driveThru(), 16000);
writeWav("amb-ktown.wav", ktownStreet(), 16000);
writeWav("sfx-honk.wav", honk(), 16000);
writeWav("sfx-static.wav", staticBurst(), 16000);
writeWav("music-town.wav", townTheme(), 22050);
writeWav("music-matcha.wav", matchaTheme(), 22050);
writeWav("music-market.wav", marketTheme(), 22050);
writeWav("music-ktown.wav", ktownTheme(), 22050);
writeWav("music-littletokyo.wav", littleTokyoTheme(), 22050);
writeWav("amb-train.wav", train(), 16000);
writeWav("sfx-chime.wav", chime(), 22050);
writeWav("sfx-ticket.wav", ticketPrint(), 16000);
writeWav("sfx-beep.wav", cardBeep(), 16000);
