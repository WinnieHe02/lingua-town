// Community guidelines: shown once before your first message to other players (town chat or
// co-op chat). The server refuses chat until they're accepted, so this can't be skipped.
import { request } from "../net.js";
import { t } from "../i18n.js";
import { askAge } from "./research.js";
import { showToast } from "./hud.js";

const $ = id => document.getElementById(id);

/** Show the guidelines; resolves true once accepted (saved on the server), false if cancelled. */
export function askGuidelines() {
  $("gl-title").textContent = `🤝 ${t("glTitle")}`;
  $("gl-list").innerHTML = "";
  for (const line of t("glRules")) {
    const li = document.createElement("li");
    li.textContent = line;
    $("gl-list").appendChild(li);
  }
  $("gl-accept").textContent = t("glAccept");
  $("gl-cancel").textContent = t("glCancel");
  $("guidelines").classList.remove("hidden");
  return new Promise(resolve => {
    const done = ok => { $("guidelines").classList.add("hidden"); resolve(ok); };
    $("gl-accept").onclick = async () => {
      const res = await request("guidelines:accept", {}).catch(() => null);
      done(Boolean(res?.ok));
    };
    $("gl-cancel").onclick = () => done(false);
  });
}

/**
 * Send a chat request. Before the first chat with other players: the 18+ question, then the
 * guidelines (each asked once, then the message is sent).
 */
export async function sendWithGuidelines(event, payload) {
  let res = await request(event, payload);
  if (!res.ok && res.error === "age" && await askAge()) res = await request(event, payload);
  if (!res.ok && res.error === "guidelines" && await askGuidelines()) res = await request(event, payload);
  if (!res.ok && res.error === "minor") showToast(t("ageMinor"), 7000);
  return res;
}
