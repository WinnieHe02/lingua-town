// Research consent (asked once, after signing up), the 3-question confidence survey (now and again
// after a week), the 18+ question before chatting with other players, and the prompt for players
// from before accounts to pick a username and password. All text is in the player's own language.
import { request } from "../net.js";
import { t, langName } from "../i18n.js";
import { showToast } from "./hud.js";

const $ = id => document.getElementById(id);
let profile = null;
export const setResearchProfile = p => { profile = p; };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** Show the shared dialog with some content; resolves with what `wire` resolves. */
function dialog(build) {
  const body = $("rs-body");
  body.innerHTML = "";
  body.onsubmit = e => e.preventDefault();
  $("rs-modal").classList.remove("hidden");
  return new Promise(resolve => build(body, value => { $("rs-modal").classList.add("hidden"); body.onsubmit = null; resolve(value); }));
}

const buttons = (...list) => {
  const row = el("div", "fw-actions");
  for (const [cls, text, fn, type = "button"] of list) {
    const b = el("button", cls, text);
    b.type = type;
    if (fn) b.onclick = fn;
    row.appendChild(b);
  }
  return row;
};

// ---------------------------------------------------------------- consent
function askConsent() {
  return dialog((body, done) => {
    body.append(el("h2", "", `🔬 ${t("rsTitle")}`), el("p", "", t("rsText")));
    const label = el("label", "rs-check");
    const box = el("input");
    box.type = "checkbox";
    label.append(box, document.createTextNode(t("rsAdult")));
    const err = el("p", "error");
    body.append(label, err, buttons(
      ["btn-primary", t("rsYes"), async () => {
        if (!box.checked) { err.textContent = t("rsNeedAdult"); return; }
        const res = await request("research:consent", { consent: true, adult: true }).catch(() => null);
        done(res?.research || null);
      }],
      ["btn-small", t("rsNo"), async () => {
        const res = await request("research:consent", { consent: false, adult: box.checked ? true : undefined }).catch(() => null);
        done(res?.research || null);
      }],
    ));
  });
}

// ---------------------------------------------------------------- the survey
function askSurvey(wave) {
  return dialog((body, done) => {
    const lang = langName(profile.target);
    body.append(el("h2", "", `📝 ${t(wave === 2 ? "svWave2Title" : "svTitle")}`), el("p", "", t("svIntro")));
    const answers = {};
    for (const q of ["q1", "q2", "q3"]) {
      body.appendChild(el("div", "rs-q", t(`sv_${q}`, { lang })));
      const scale = el("div", "rs-scale");
      for (let v = 1; v <= 5; v++) {
        const l = el("label", "", String(v));
        const r = el("input");
        r.type = "radio"; r.name = q; r.value = v;
        l.prepend(r);
        r.onchange = () => { answers[q] = v; for (const x of scale.children) x.classList.toggle("selected", x === l); };
        scale.appendChild(l);
      }
      const ends = el("div", "rs-ends");
      ends.append(el("span", "", t("svLow")), el("span", "", t("svHigh")));
      body.append(scale, ends);
    }
    const err = el("p", "error");
    body.append(err, buttons(
      ["btn-primary", t("svSend"), async () => {
        if (!answers.q1 || !answers.q2 || !answers.q3) { err.textContent = t("svAll"); return; }
        const res = await request("research:survey", answers).catch(() => null);
        if (res?.ok) showToast(t("svThanks"));
        done(res?.research || null);
      }],
      ["btn-small", t("svLater"), () => done(null)],
    ));
  });
}

/** After logging in: ask for consent once, then the survey if one is due. */
export async function runResearch(state) {
  let r = state;
  if (!r) return;
  if (!r.asked) r = (await askConsent()) || r;
  if (r?.surveyDue) await askSurvey(r.surveyDue);
}

// ---------------------------------------------------------------- the age question before chatting
/** Ask once; resolves true if they may chat with other players. */
export function askAge() {
  return dialog((body, done) => {
    body.append(el("h2", "", `💬 ${t("ageTitle")}`), el("p", "", t("ageText")), buttons(
      ["btn-primary", t("ageYes"), async () => { await request("age:set", { adult: true }).catch(() => null); done(true); }],
      ["btn-small", t("ageNo"), async () => { await request("age:set", { adult: false }).catch(() => null); showToast(t("ageMinor"), 7000); done(false); }],
    ));
  });
}

// ---------------------------------------------------------------- claiming an old player
/** Players from before accounts: choose a username and password to keep their progress. */
export function askClaim() {
  return dialog((body, done) => {
    body.append(el("h2", "", `🔐 ${t("claimTitle")}`), el("p", "", t("claimText")));
    const user = el("input"), pass = el("input");
    user.autocomplete = "username"; user.maxLength = 20; user.autocapitalize = "off";
    pass.type = "password"; pass.autocomplete = "new-password";
    const l1 = el("label", "", t("obUsername")), l2 = el("label", "", t("obPassword"));
    const err = el("p", "error");
    body.append(l1, user, l2, pass, err, buttons(
      ["btn-primary", t("claimSave"), null, "submit"],
      ["btn-small", t("claimLater"), () => done(null)],
    ));
    body.onsubmit = async e => {
      e.preventDefault();
      const res = await request("auth:claim", { username: user.value.trim(), password: pass.value }).catch(() => null);
      if (!res?.ok) { err.textContent = authError(res?.error); return; }
      showToast(t("claimDone", { name: res.profile.username }), 6000);
      done({ token: res.token, username: res.profile.username });
    };
    setTimeout(() => user.focus(), 0);
  });
}

/** A message for an account error from the server. */
export function authError(error) {
  const key = { username: "err_username", password: "err_password", taken: "err_taken", wrong: "err_wrong",
    "too many": "err_too_many", "log in": "err_log_in", "has account": "err_has_account" }[error];
  return t(key || "errServer");
}

/** The account and research part of the profile editor. */
export function renderAccountInfo(box, { onLogout }) {
  box.innerHTML = "";
  const who = el("div", "row");
  who.append(el("span", "", profile?.username ? t("signedInAs", { name: profile.username }) : t("noAccount")));
  if (profile?.username) {
    const out = el("button", "btn-small", t("logOut"));
    out.type = "button";
    out.onclick = onLogout;
    who.appendChild(out);
  }
  box.appendChild(who);
  request("research:state", {}).then(res => {
    if (!res?.ok) return;
    const r = res.research, row = el("div", "row");
    row.append(el("span", "", `🔬 ${t("rsSetting")}: ${r.consent ? t("rsOn") : t("rsOff")}`));
    if (r.adult !== false) {
      const b = el("button", "btn-small", r.consent ? t("rsWithdraw") : t("rsJoin"));
      b.type = "button";
      b.onclick = async () => {
        if (r.consent) {
          await request("research:consent", { consent: false });
          showToast(t("rsWithdrawn"));
        } else {
          $("onboarding").classList.add("hidden");
          const now = await askConsent();
          $("onboarding").classList.remove("hidden");
          if (now?.surveyDue) { $("onboarding").classList.add("hidden"); await askSurvey(now.surveyDue); $("onboarding").classList.remove("hidden"); }
        }
        renderAccountInfo(box, { onLogout });
      };
      row.appendChild(b);
    }
    box.appendChild(row);
  }).catch(() => {});
}
