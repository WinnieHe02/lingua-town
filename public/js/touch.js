// Touch controls for phones and tablets (only switched on for touch screens; laptops are unchanged):
//  • an on-screen joystick (bottom left) to walk,
//  • tap the ground to walk there (tap a character to walk up and talk to them; see TownScene),
//  • the "talk" prompt becomes a big button,
//  • the town chat folds into a 💬 button (bottom right), with a dot when there's something new.
const $ = id => document.getElementById(id);

export const isTouch = () =>
  window.matchMedia?.("(pointer: coarse)").matches || (navigator.maxTouchPoints || 0) > 0 && !window.matchMedia?.("(pointer: fine)").matches;

const stick = { x: 0, y: 0 };
/** The joystick's direction in screen terms, each -1..1 (0, 0 when it's not being touched). */
export const joystick = () => stick;

function makeJoystick() {
  const pad = document.createElement("div");
  pad.id = "joystick";
  pad.innerHTML = '<div class="js-knob"></div>';
  document.body.appendChild(pad);
  const knob = pad.firstChild;
  const R = 46; // how far the knob can move (px)
  let id = null, cx = 0, cy = 0;
  const move = e => {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = Math.min(1, d / R);
    // a small dead zone, so resting a thumb on it doesn't drift
    stick.x = m < 0.18 ? 0 : dx / R;
    stick.y = m < 0.18 ? 0 : dy / R;
  };
  pad.addEventListener("pointerdown", e => {
    e.preventDefault();
    id = e.pointerId;
    const r = pad.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    try { pad.setPointerCapture(id); } catch { /* keeps working without capture */ }
    pad.classList.add("active");
    move(e);
  });
  pad.addEventListener("pointermove", e => { if (e.pointerId === id) move(e); });
  const end = e => {
    if (e.pointerId !== id) return;
    id = null;
    stick.x = stick.y = 0;
    knob.style.transform = "";
    pad.classList.remove("active");
  };
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
}

function makeChatButton() {
  const fab = document.createElement("button");
  fab.id = "chat-fab";
  fab.type = "button";
  fab.textContent = "💬";
  document.body.appendChild(fab);
  const box = $("chat-box");
  fab.addEventListener("click", () => {
    const open = !box.classList.contains("open");
    box.classList.toggle("open", open);
    fab.classList.toggle("open", open);
    fab.classList.remove("unread");
    if (open) $("chat-input-town").focus(); else $("chat-input-town").blur();
  });
  // a dot on the button when a message arrives while the chat is folded away
  new MutationObserver(() => { if (!box.classList.contains("open")) fab.classList.add("unread"); })
    .observe($("chat-messages"), { childList: true });
}

let started = false;
/** Turn on the touch controls (once) if this is a touch screen. Returns whether it did. */
export function initTouch() {
  if (started || !isTouch()) return started;
  started = true;
  document.body.classList.add("touch");
  makeJoystick();
  makeChatButton();
  $("tasks")?.classList.add("collapsed"); // more room for the town on a small screen
  return true;
}
