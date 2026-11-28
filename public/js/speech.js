// Speaking a character's line: the one place the game asks for speech.
//
//   speak(text, language, characterId, { slow })  → Promise<boolean> (false = no voice available)
//
// The provider does the actual speaking. Today it's the browser's built-in voices
// (speech/browserVoice.js). To use a cloud neural TTS later, add a provider with the same shape
// (available, say, stop) that asks the server for audio — the server can cache repeated lines and
// enforce a per-player limit — and switch PROVIDER below. Nothing else needs to change.
import * as browserVoice from "./speech/browserVoice.js";
import { duck, sound } from "./audio.js";

let PROVIDER = browserVoice;

/** For later: plug in another provider ({ available(lang), say(text, lang, id, opts), stop() }). */
export function setSpeechProvider(provider) {
  PROVIDER?.stop?.();
  PROVIDER = provider;
}

/** Can lines in this language be spoken on this device / with this provider? */
export const canSpeak = lang => Boolean(PROVIDER.available(lang));

/** Read a line once, in the character's voice. Music is lowered while it speaks. */
export function speak(text, language, characterId, { slow = false } = {}) {
  const s = sound();
  if (s.muted || s.voices <= 0) return Promise.resolve(false);
  return new Promise(resolve => {
    // words lost to drive-through static (▒▒▒) are a pause, not read out
    const ok = PROVIDER.say(String(text).replace(/▒+/g, "…"), language, characterId, {
      slow,
      volume: s.voices,
      onStart: () => duck(true),
      onEnd: () => { duck(false); resolve(true); },
    });
    if (!ok) resolve(false);
  });
}

export function stopSpeaking() {
  PROVIDER.stop();
  duck(false);
}
