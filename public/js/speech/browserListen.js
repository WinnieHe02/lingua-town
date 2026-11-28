// Speech-to-text provider: the browser's own speech recognition (Web Speech API, in Chrome, Edge
// and Safari; not in Firefox). This is the ONLY file that talks to SpeechRecognition; everything
// else goes through listen.js, so a cloud speech-to-text service can replace it later.
// Note: Chrome and Edge send the audio to their own speech service to recognise it.

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const LOCALE = { en: "en-US", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR", es: "es-ES" };

let current = null;

/** Can this browser recognise speech at all? */
export const available = () => Boolean(Recognition);

/**
 * Start listening in `lang`. Calls onInterim(text) while you speak, onFinal(text) with the result,
 * onError(code) ("denied" | "no-speech" | "network" | "unavailable" | "other") and onEnd() when it stops.
 */
export function start(lang, { onInterim, onFinal, onError, onEnd }) {
  stop();
  if (!Recognition) { onError?.("unavailable"); onEnd?.(); return; }
  const rec = new Recognition();
  rec.lang = LOCALE[lang] || lang;
  rec.interimResults = true;
  rec.continuous = true;      // keep listening until stop() (push-to-talk)
  rec.maxAlternatives = 1;
  let finalText = "";
  rec.onresult = e => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    onInterim?.((finalText + interim).trim());
  };
  rec.onerror = e => {
    const code = { "not-allowed": "denied", "service-not-allowed": "denied", "no-speech": "no-speech", network: "network", "audio-capture": "denied", aborted: null }[e.error];
    if (code !== null) onError?.(code || "other");
  };
  rec.onend = () => {
    if (current === rec) current = null;
    onFinal?.(finalText.trim());
    onEnd?.();
  };
  current = rec;
  try { rec.start(); } catch { current = null; onError?.("other"); onEnd?.(); }
}

/** Stop listening (the final result still arrives through onFinal). */
export function stop() {
  try { current?.stop(); } catch { /* already stopped */ }
}
