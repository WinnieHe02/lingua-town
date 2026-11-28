// Speech-to-text, provider-swappable (like speech.js for text-to-speech). The game only calls
// canListen(), listen() and stopListening(); to use a cloud service later, write a provider with
// the same three functions (available, start, stop: see speech/browserListen.js) and pass it to
// setListenProvider(). Nothing is ever sent on its own: the text goes into the input box for the
// player to check.
import * as browserListen from "./speech/browserListen.js";
import { duck } from "./audio.js";

let PROVIDER = browserListen;
export function setListenProvider(provider) { PROVIDER?.stop?.(); PROVIDER = provider; }

export const canListen = () => Boolean(PROVIDER.available());

let active = false;
export const isListening = () => active;

/** Listen in `lang`; handlers as in browserListen.start. Music is lowered meanwhile. */
export function listen(lang, handlers = {}) {
  active = true;
  duck(true);
  PROVIDER.start(lang, {
    ...handlers,
    onEnd: () => { active = false; duck(false); handlers.onEnd?.(); },
  });
}

export function stopListening() { PROVIDER.stop(); }
