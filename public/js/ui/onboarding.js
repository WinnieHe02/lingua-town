// The start screen: create a player (name, languages, level, colour, plus a username and password),
// log in to an existing one, or edit your profile. The browser remembers the player and a login
// token in localStorage; the password itself is never stored here.
import { AVATAR_COLORS, LEVELS, LANGUAGES, LANG_IDS } from "/shared/world.js";
import { renderProfileInterests } from "./interests.js";
import { t, setUiLang, langName, levelName } from "../i18n.js";
import { renderBadgesTab } from "./badges.js";
import { wt } from "./wayText.js";

// "?slot=2" in the URL uses a separate saved profile, so you can test multiplayer with
// two tabs in the same browser (tabs normally share localStorage and thus the same player).
const slot = new URLSearchParams(location.search).get("slot");
export const STORAGE_KEY = `linguaTown.profile${slot && /^\w{1,12}$/.test(slot) ? `.${slot}` : ""}`;
const $ = id => document.getElementById(id);

export function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (p && !p.target) p.target = p.native === "en" ? "zh" : "en"; // profiles from before more languages
    return p && p.id && p.name && p.native && p.level ? p : null;
  } catch {
    return null;
  }
}

export function saveProfile(p) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

export function forgetProfile() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Show the form. mode: "signup" | "login" | "edit".
 * handlers: { signup(draft, username, password), login(username, password), save(draft), accountInfo(box) }.
 * Each handler may throw an Error whose message is shown. Resolves with the player's profile.
 */
export function showOnboarding(existing, handlers, startMode = existing ? "edit" : "signup") {
  let mode = startMode;
  const draft = existing
    ? { ...existing }
    : { name: "", native: null, target: null, level: null, color: AVATAR_COLORS[0] };

  // Before a native language is picked, show the UI in the browser's language.
  const browserLang = (navigator.language || "en").slice(0, 2);
  setUiLang(draft.native || (LANG_IDS.includes(browserLang) ? browserLang : "en"));

  // Language buttons show each language in its own script, so everyone can find theirs.
  const langButtons = box => {
    box.innerHTML = "";
    for (const id of LANG_IDS) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.value = id;
      b.textContent = LANGUAGES[id].badge;
      box.appendChild(b);
    }
  };
  langButtons($("ob-native"));
  langButtons($("ob-target"));

  const overlay = $("onboarding");
  const form = $("onboarding-form");
  $("ob-name").value = draft.name;
  $("ob-username").value = "";
  $("ob-password").value = "";

  const levelBox = $("ob-level");
  levelBox.innerHTML = "";
  for (const l of LEVELS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.value = l.id;
    levelBox.appendChild(b);
  }

  const colorBox = $("ob-color");
  colorBox.innerHTML = "";
  for (const c of AVATAR_COLORS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.value = c;
    b.style.background = c;
    b.setAttribute("aria-label", c);
    colorBox.appendChild(b);
  }

  function render() {
    const target = draft.target;
    $("ob-profile-fields").classList.toggle("hidden", mode === "login");
    $("ob-account-fields").classList.toggle("hidden", mode === "edit");
    $("ob-account-info").classList.toggle("hidden", mode !== "edit");
    $("ob-mode").parentElement.classList.toggle("hidden", mode === "edit");
    $("ob-intro").textContent = mode === "login" ? t("obLoginIntro") : t("intro");
    $("ob-name-label").textContent = t("name");
    $("ob-native-label").textContent = t("native");
    $("ob-target-label").textContent = t("targetPick");
    for (const b of $("ob-target").children) {
      b.classList.toggle("selected", b.dataset.value === draft.target);
      b.disabled = b.dataset.value === draft.native;
    }
    $("ob-level-label").textContent = target ? t("level", { lang: langName(target) }) : t("levelPlain");
    $("ob-color-label").textContent = t("color");
    $("ob-username-label").textContent = t("obUsername");
    $("ob-password-label").textContent = t("obPassword");
    $("ob-password").autocomplete = mode === "signup" ? "new-password" : "current-password";
    $("ob-account-note").textContent = mode === "signup" ? t("obAccountNote") : "";
    $("ob-submit").textContent = mode === "edit" ? t("save") : mode === "login" ? t("obLogin") : t("start");
    $("ob-mode").textContent = mode === "login" ? t("obNewHere") : t("obHaveAccount");
    for (const b of $("ob-native").children) b.classList.toggle("selected", b.dataset.value === draft.native);
    for (const b of levelBox.children) {
      b.textContent = levelName(b.dataset.value);
      b.classList.toggle("selected", Number(b.dataset.value) === draft.level);
    }
    for (const b of colorBox.children) b.classList.toggle("selected", b.dataset.value === draft.color);
    // editing your profile: a 👤 Profile tab and a 🏅 Badges tab (ui/badges.js)
    const badgesTab = mode === "edit" && obTab === "badges";
    $("ob-tabs").classList.toggle("hidden", mode !== "edit");
    $("ob-tab-profile").textContent = wt("profileTab");
    $("ob-tab-badges").textContent = wt("badges");
    $("ob-closet").textContent = `👕 ${t("wardrobe")}`; // a shortcut to the Closet (saves, then opens it)
    $("ob-tab-profile").classList.toggle("active", !badgesTab);
    $("ob-tab-badges").classList.toggle("active", badgesTab);
    $("ob-badges").classList.toggle("hidden", !badgesTab);
    for (const id of ["ob-intro", "ob-error"]) $(id).classList.toggle("hidden", badgesTab); // (Save still closes the form)
    // your interests (task suggestions), editable here any time (ui/interests.js)
    $("ob-interests").classList.toggle("hidden", mode !== "edit" || badgesTab);
    if (mode === "edit" && !badgesTab) renderProfileInterests($("ob-interests"));
    if (badgesTab) { $("ob-profile-fields").classList.add("hidden"); $("ob-account-info").classList.add("hidden"); return; }
    if (mode === "edit") handlers.accountInfo?.($("ob-account-info"));
  }
  let obTab = "profile";
  let thenCloset = false;
  $("ob-closet").onclick = () => { thenCloset = true; form.requestSubmit(); };
  $("ob-tab-profile").onclick = () => { obTab = "profile"; render(); };
  $("ob-tab-badges").onclick = () => { obTab = "badges"; render(); renderBadgesTab($("ob-badges")); };

  $("ob-mode").onclick = () => {
    mode = mode === "login" ? "signup" : "login";
    $("ob-error").textContent = "";
    render();
    (mode === "login" ? $("ob-username") : $("ob-name")).focus();
  };
  $("ob-native").onclick = e => {
    const v = e.target.closest("button")?.dataset.value;
    if (!v) return;
    draft.native = v;
    if (draft.target === v) draft.target = null;
    setUiLang(v);
    render();
  };
  $("ob-target").onclick = e => {
    const v = e.target.closest("button")?.dataset.value;
    if (v && v !== draft.native) { draft.target = v; render(); }
  };
  levelBox.onclick = e => {
    const v = e.target.closest("button")?.dataset.value;
    if (v) { draft.level = Number(v); render(); }
  };
  colorBox.onclick = e => {
    const v = e.target.closest("button")?.dataset.value;
    if (v) { draft.color = v; render(); }
  };

  render();
  overlay.classList.remove("hidden");
  $("ob-error").textContent = "";
  setTimeout(() => (mode === "login" ? $("ob-username") : $("ob-name")).focus(), 0);

  return new Promise(resolve => {
    form.onsubmit = async e => {
      e.preventDefault();
      const username = $("ob-username").value.trim(), password = $("ob-password").value;
      let err = null;
      if (mode !== "login") {
        draft.name = $("ob-name").value.trim();
        err = !draft.name ? "errName" : !draft.native ? "errNative" : !draft.target ? "errTarget" : !draft.level ? "errLevel" : null;
      }
      if (!err && mode !== "edit") err = !/^[\p{L}\p{N}_.-]{3,20}$/u.test(username) ? "err_username" : password.length < 6 ? "err_password" : null;
      if (err) { $("ob-error").textContent = t(err); return; }
      let profile;
      $("ob-submit").disabled = true;
      try {
        profile = mode === "signup" ? await handlers.signup(draft, username, password)
          : mode === "login" ? await handlers.login(username, password)
            : await handlers.save(draft);
      } catch (ex) {
        $("ob-error").textContent = ex.message || t("errServer");
        return;
      } finally {
        $("ob-submit").disabled = false;
      }
      $("ob-password").value = "";
      overlay.classList.add("hidden");
      document.activeElement?.blur();
      resolve(profile);
      if (thenCloset) { thenCloset = false; setTimeout(() => document.getElementById("hud-wardrobe")?.click(), 50); }
    };
  });
}
