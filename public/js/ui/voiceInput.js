// The 🎤 push-to-talk button in conversations. Hold it and speak (or tap once to start and again
// to stop); what you said appears in the message box in the language you're learning, so you can
// check or fix it before sending. It never sends by itself. Browsers without speech recognition
// (e.g. Firefox) don't show the button, and get a one-time tip instead.
import { request } from "../net.js";
import { loc, langName } from "../i18n.js";
import { canListen, listen, stopListening, isListening } from "../listen.js";
import { showToast } from "./hud.js";

const $ = id => document.getElementById(id);
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
const VT = {
  title: n("Hold to speak in {lang} (or tap to start / stop)", "按住说{lang}（或点一下开始、再点一下停止）", "押している間{lang}で話す（タップで開始／停止も可）", "누르고 있는 동안 {lang}로 말하기 (탭해서 시작/정지도 가능)", "Mantén pulsado para hablar en {lang} (o toca para empezar / parar)"),
  listening: n("Listening… speak {lang}", "正在听……请说{lang}", "聞いています…{lang}で話してください", "듣고 있어요… {lang}로 말하세요", "Escuchando… habla en {lang}"),
  check: n("Check what you said, fix it if needed, then press Enter to send.", "看看识别得对不对，需要的话改一改，再按回车发送。", "認識された文を確認して、必要なら直してから Enter で送信。", "인식된 문장을 확인하고 필요하면 고친 다음 Enter로 보내세요.", "Revisa el texto, corrígelo si hace falta y pulsa Enter para enviar."),
  checkTouch: n("Check what you said, fix it if needed, then tap Send.", "看看识别得对不对，需要的话改一改，再点发送。", "認識された文を確認して、必要なら直してから送信。", "인식된 문장을 확인하고 필요하면 고친 다음 보내기를 누르세요.", "Revisa el texto, corrígelo si hace falta y toca Enviar."),
  unsupported: n("🎤 Tip: speaking instead of typing works in Chrome or Edge. This browser doesn't support it, so type for now.", "🎤 小提示：用 Chrome 或 Edge 浏览器可以直接说话输入。这个浏览器不支持，先打字吧。", "🎤 ヒント：Chrome か Edge なら声で入力できます。このブラウザは未対応なので、今は入力してください。", "🎤 팁: Chrome이나 Edge에서는 말로 입력할 수 있어요. 이 브라우저는 지원하지 않으니 지금은 입력해 주세요.", "🎤 Consejo: en Chrome o Edge puedes hablar en vez de escribir. Este navegador no lo permite, así que escribe por ahora."),
  denied: n("Allow the microphone for this site to use voice input.", "请允许这个网站使用麦克风，才能语音输入。", "音声入力を使うには、このサイトにマイクを許可してください。", "음성 입력을 쓰려면 이 사이트에 마이크를 허용해 주세요.", "Permite el micrófono para este sitio para usar la voz."),
  noSpeech: n("Didn't catch anything. Try again, a little closer to the mic.", "没听清，靠近麦克风再试一次。", "聞き取れませんでした。マイクに近づいてもう一度どうぞ。", "잘 안 들렸어요. 마이크에 조금 더 가까이 대고 다시 해 보세요.", "No se oyó nada. Prueba otra vez, más cerca del micro."),
  network: n("Voice input can't reach the speech service right now. Please type instead.", "现在连不上语音识别服务，请先打字。", "今は音声認識サービスにつながりません。入力してください。", "지금은 음성 인식 서비스에 연결할 수 없어요. 입력해 주세요.", "Ahora no se puede conectar con el servicio de voz. Escribe, por favor."),
  other: n("Voice input stopped. Try again.", "语音输入中断了，再试一次。", "音声入力が止まりました。もう一度どうぞ。", "음성 입력이 멈췄어요. 다시 해 보세요.", "La entrada por voz se detuvo. Inténtalo otra vez."),
};
const say = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), loc(VT[key]));
const TIP_KEY = "linguaTown.voiceTipShown";
const HOLD_MS = 300; // pressed longer than this = push-to-talk (release to stop); shorter = tap to toggle

let profile = null;
let before = "";        // what was in the box before speaking (kept; speech is added after it)
let fromVoice = null;   // the text speech produced, to see whether the player edited it before sending
let pressedAt = 0;
let toggleMode = false;
let placeholder = "";

const mic = () => $("chat-mic");
const input = () => $("chat-input");

function setUi(on) {
  mic().classList.toggle("listening", on);
  mic().setAttribute("aria-pressed", String(on));
  input().classList.toggle("listening", on);
  if (on) { placeholder = input().placeholder; input().placeholder = say("listening", { lang: langName(profile.target) }); }
  else if (placeholder) input().placeholder = placeholder;
}

function begin() {
  if (isListening()) return;
  before = input().value.trim();
  setUi(true);
  listen(profile.target, {
    onInterim: text => { input().value = [before, text].filter(Boolean).join(" "); },
    onFinal: text => {
      input().value = [before, text].filter(Boolean).join(" ");
      if (text) {
        fromVoice = input().value;
        showToast(say(document.body.classList.contains("touch") ? "checkTouch" : "check"), 4500);
        input().focus();
        input().setSelectionRange(input().value.length, input().value.length);
        request("voice:used", { phase: "heard", chars: text.length }).catch(() => {});
      }
    },
    onError: code => showToast(say(code === "denied" ? "denied" : code === "no-speech" ? "noSpeech" : code === "network" ? "network" : "other"), 5000),
    onEnd: () => { setUi(false); toggleMode = false; },
  });
}

function end() { if (isListening()) stopListening(); }

/** Called by the dialogue just before a message is sent: was it spoken, and was it changed first? */
export function voiceSent(text) {
  if (fromVoice == null) return;
  request("voice:used", { phase: "sent", edited: text.trim() !== fromVoice.trim() }).catch(() => {});
  fromVoice = null;
}

/** A conversation opened: show the 🎤 (or, once, the tip for browsers without it). */
export function setupVoiceInput(p, addNote) {
  profile = p;
  fromVoice = null;
  const ok = canListen();
  mic().classList.toggle("hidden", !ok);
  if (ok) { mic().title = say("title", { lang: langName(p.target) }); return; }
  if (!localStorage.getItem(TIP_KEY)) {
    localStorage.setItem(TIP_KEY, "1");
    addNote(say("unsupported"));
  }
}

/** The conversation closed: stop listening. */
export function stopVoiceInput() { end(); }

// Push-to-talk: press and hold, release to stop. A quick tap starts it; tap again to stop.
mic().addEventListener("pointerdown", e => {
  e.preventDefault();
  if (isListening()) { if (toggleMode) end(); return; }
  pressedAt = performance.now();
  toggleMode = false;
  try { mic().setPointerCapture(e.pointerId); } catch { /* fine without */ }
  begin();
});
const release = () => {
  if (!isListening() || toggleMode) return;
  if (performance.now() - pressedAt < HOLD_MS) toggleMode = true; // a tap: keep listening until the next tap
  else end();
};
mic().addEventListener("pointerup", release);
mic().addEventListener("pointercancel", release);
mic().addEventListener("contextmenu", e => e.preventDefault()); // long-press on phones
// Keyboard users: Space / Enter on the focused button toggles.
mic().addEventListener("keydown", e => {
  if (e.key !== " " && e.key !== "Enter") return;
  e.preventDefault();
  if (isListening()) end(); else { toggleMode = true; begin(); }
});
