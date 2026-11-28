// Speech provider: the browser's own speech synthesis (Web Speech API). This is the ONLY file
// that talks to speechSynthesis; everything else goes through speech.js. Each character always
// gets the same voice for a language (by language, then gender, preferring natural / premium /
// neural voices and skipping novelty ones), with pitch and speed tuned to their age.

// Who the characters are (for choosing a voice) and how they sound: places/<id>.js → characters[].voice.
import { CHARACTERS as ALL_CHARACTERS } from "/shared/places.js";
const CHARACTERS = Object.fromEntries(ALL_CHARACTERS.filter(c => c.voice).map(c => [c.id, c.voice]));

// Voice names that are clearly female / male on common systems (macOS, iOS, Windows, Android, Chrome).
const FEMALE = /\bflo\b|sandy|shelley|samantha|karen|moira|tessa|victoria|allison|ava|susan|zoe|fiona|kate|serena|veena|tingting|ting-ting|meijia|mei-jia|sinji|yaoyao|huihui|xiaoxiao|xiaoyi|kyoko|o-ren|haruka|ayumi|nanami|yuna|heami|sun-hi|sunhi|monica|mónica|paulina|marisol|helena|laura|elvira|lucia|female|woman|zira|aria|jenny|sara|nora|amelie|anna|alice|ellen|joana|luciana|milena|sora/i;
const MALE = /\beddy\b|\breed\b|rocko|alex|daniel|fred|tom|aaron|arthur|gordon|rishi|otoya|hattori|ichiro|keita|jorge|diego|juan|carlos|pablo|li-mu|kangkang|yunxi|yunyang|injoon|minsu|reed|eddy|rocko|male|\bman\b|david|mark|guy|thomas|oliver|lee/i;
// Novelty voices that would sound silly.
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|junior|ralph|kathy|princess|grandma|grandpa/i;

const LANG_TAGS = { en: ["en-US", "en-GB", "en"], zh: ["zh-CN", "zh-TW", "zh-HK", "zh", "cmn"], ja: ["ja-JP", "ja"], ko: ["ko-KR", "ko"], es: ["es-ES", "es-MX", "es-US", "es"] };

let voices = [];
const load = () => { voices = window.speechSynthesis?.getVoices() || []; };
if (window.speechSynthesis) {
  load();
  window.speechSynthesis.addEventListener?.("voiceschanged", load);
}

const genderOf = v => (FEMALE.test(v.name) ? "f" : MALE.test(v.name) ? "m" : null);
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function voicesFor(lang) {
  const tags = LANG_TAGS[lang] || [lang];
  for (const tag of tags) {
    const list = voices.filter(v => v.lang.replace("_", "-").toLowerCase().startsWith(tag.toLowerCase()) && !NOVELTY.test(v.name));
    if (list.length) return list;
  }
  return [];
}

/** Is there a voice for this language on this device? */
export function canSpeak(lang) {
  if (!window.speechSynthesis) return false;
  if (!voices.length) load();
  return voicesFor(lang).length > 0;
}

const chosen = new Map(); // `${npcId}:${lang}` -> { voice, pitch, rate }

/** The voice a character uses for a language: same every time. */
function voiceFor(npcId, lang) {
  const k = `${npcId}:${lang}`;
  if (chosen.has(k)) return chosen.get(k);
  const ch = CHARACTERS[npcId] || { gender: "f", pitch: 1, rate: 1 };
  const all = voicesFor(lang);
  if (!all.length) return null;
  // Prefer the character's gender, and nicer ("Premium" / "Enhanced" / online) voices.
  const quality = v => (/premium|enhanced|neural|natural|google|online/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  const same = all.filter(v => genderOf(v) === ch.gender);
  const pool = (same.length ? same : all).slice().sort((a, b) => quality(b) - quality(a) || a.name.localeCompare(b.name));
  // Characters of the same gender get different voices where the device has enough of them.
  const sameGender = Object.keys(CHARACTERS).filter(id => CHARACTERS[id].gender === ch.gender);
  const slot = Math.max(0, sameGender.indexOf(npcId));
  const voice = pool[(slot + hash(lang)) % pool.length];
  // If we had to use a voice of the other gender, move the pitch toward the character.
  let pitch = ch.pitch;
  const g = genderOf(voice);
  if (g && g !== ch.gender) pitch *= ch.gender === "f" ? 1.25 : 0.75;
  const picked = { voice, pitch: Math.max(0.5, Math.min(1.8, pitch)), rate: ch.rate };
  chosen.set(k, picked);
  return picked;
}

/** For checking: the voice name a character uses in a language. */
export const voiceName = (npcId, lang) => voiceFor(npcId, lang)?.voice.name || null;

/**
 * Read a line once. Resolves when it has finished (or failed); false if there's no voice.
 * hooks: { onStart, onEnd } (speech.js uses them to lower the music while speaking).
 */
export function say(text, lang, npcId, { slow = false, volume = 1, onStart, onEnd } = {}) {
  const synth = window.speechSynthesis;
  const v = synth && voiceFor(npcId, lang);
  if (!v) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v.voice;
  u.lang = v.voice.lang;
  u.pitch = v.pitch;
  u.rate = v.rate * (slow ? 0.7 : 1);
  u.volume = Math.max(0, Math.min(1, volume));
  u.onstart = () => onStart?.();
  u.onend = u.onerror = () => onEnd?.();
  synth.speak(u);
  return true;
}

export function stop() {
  window.speechSynthesis?.cancel();
}

/** Is there a voice for this language on this device? */
export function available(lang) {
  return canSpeak(lang);
}
