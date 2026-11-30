/* Where Is Her Name? — the records, restoring names, your own name, About */
(function () {
  "use strict";

  var C = window.WIHN_CONFIG;
  var W = window.WIHN;
  var desk = document.getElementById("desk");
  var intro = document.getElementById("intro");
  var hint = document.getElementById("hint");
  var announceEl = document.getElementById("announce");
  var reduceMotion = W.reduceMotion;

  var CALLIGRAPHY = '"' + C.fonts.calligraphy + '"';
  var LATIN_HAND = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  var ARABIC_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
  var RTL_SCRIPT = /[֐-ࣿיִ-﻿]/;

  // Hand-tuned "papers on a desk" scatter: small offsets and tilts per card.
  var scatter = [
    { dx: 6,   dy: 0,   rot: -2.4 },
    { dx: -4,  dy: 14,  rot: 1.6 },
    { dx: -10, dy: -6,  rot: -0.8 },
    { dx: 12,  dy: 4,   rot: 2.1 },
    { dx: -2,  dy: 18,  rot: -1.7 },
    { dx: -14, dy: 8,   rot: 1.1 }
  ];

  /* ---------- small DOM helpers ---------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function dari(text) {
    var s = el("span", "dari", text);
    s.lang = "fa";
    s.dir = "rtl";
    return s;
  }
  function labelWithDari(lbl, tag) {
    var l = el(tag || "div", "label", lbl.en);
    if (lbl.note) l.appendChild(el("span", "opt", lbl.note));
    if (lbl.fa) l.appendChild(dari(lbl.fa));
    return l;
  }
  function field(lbl, valueNode, cls) {
    var f = el("div", "field" + (cls ? " " + cls : ""));
    f.appendChild(labelWithDari(lbl));
    f.appendChild(valueNode);
    return f;
  }
  function fillName(node, en, fa) {
    node.textContent = "";
    var sep = el("span", "sep", "/");
    sep.setAttribute("aria-hidden", "true");
    var f = dari(fa);
    f.classList.add("name-fa");
    node.appendChild(el("span", "name-en", en));
    node.appendChild(sep);
    node.appendChild(f);
  }
  function announce(text) {
    announceEl.textContent = "";
    setTimeout(function () { announceEl.textContent = text; }, 60);
  }

  /* ---------- the six records ---------- */

  function buildCard(rec, i) {
    var L = C.labels;
    var card = el("article", "card");
    card.dataset.index = String(i);
    var s = scatter[i % scatter.length];
    card.style.setProperty("--dx", s.dx + "px");
    card.style.setProperty("--dy", s.dy + "px");
    card.style.setProperty("--rot", s.rot + "deg");
    card.style.zIndex = String(10 + i);

    var head = el("header", "card__head");
    var title = el("div", "card__title", L.title.en);
    title.appendChild(dari(L.title.fa));
    head.appendChild(title);
    head.appendChild(el("div", "card__no", "No. " + rec.no));
    card.appendChild(head);

    // The name field — always the same word.
    var name = el("div", "value value--name");
    fillName(name, C.bibi.en, C.bibi.fa);
    card.appendChild(field(L.name, name, "field--name"));
    card.appendChild(field(L.age, el("div", "value", String(rec.age))));
    card.appendChild(field(L.date, el("div", "value", rec.date)));
    card.appendChild(field(L.prescription, el("div", "value", rec.rx)));
    return card;
  }

  var cards = C.records.map(function (rec, i) {
    var c = buildCard(rec, i);
    desk.appendChild(c);
    return c;
  });

  intro.textContent = C.intro;
  hint.textContent = C.hint;

  /* ---------- arrival: cards one by one, then the sentence ---------- */

  var first = reduceMotion ? 0 : 500;
  var step = reduceMotion ? 0 : 750;
  cards.forEach(function (c, i) {
    setTimeout(function () { c.classList.add("is-placed"); }, first + i * step);
  });
  var introAt = first + cards.length * step + (reduceMotion ? 0 : 900);
  setTimeout(function () { intro.classList.add("is-visible"); }, introAt);

  // The calligraphy must be loaded before it can be drawn on the canvas.
  var fontsReady = Promise.all([
    document.fonts.load('48px ' + CALLIGRAPHY, C.names[0].fa),
    document.fonts.load('16px "' + C.fonts.dari + '"', C.bibi.fa)
  ]).catch(function () {});
  var introDone = new Promise(function (res) { setTimeout(res, introAt + (reduceMotion ? 0 : 1800)); });

  var anyRestored = false;
  var restored = [];
  var restoredCount = 0;

  Promise.all([fontsReady, introDone]).then(function () {
    cards.forEach(makeInteractive);
    if (!anyRestored) hint.classList.add("is-visible");
  });

  /* =====================================================================
     inscribe(): the shared ceremony — a name written by hand across a
     paper, its meaning beneath, then lifted off into the garden
     ===================================================================== */

  function inscribe(o) {
    var surface = o.surface;
    var f0 = W.cardFrame(surface);
    var fontPx = W.fitFontPx(o.text, o.fontCss, f0.w * 0.7, f0.h * (o.hRatio || 0.42), f0.w * 0.36, o.fontStyle, o.dir);
    var writing = W.makeWriting(o.text, fontPx, o.fontCss, o.dir, o.fontStyle);
    var caption = o.caption || "";

    var speed = reduceMotion ? 1.8 : 1;
    var T_WRITE = o.startAt, D_WRITE = 2.3 + 0.12 * Math.min(o.text.length, 14);
    var T_DONE = T_WRITE + D_WRITE;
    var T_LIFT = T_DONE + 1.7, D_LIFT = 1.1;
    var T_NAME = T_LIFT + 0.5;
    var T_END = T_LIFT + D_LIFT + 0.3;
    var yOff = f0.h * (o.yShift != null ? o.yShift : -0.06);

    var t = 0, lifted = false, named = false, said = false, tipPos = null;

    W.addFx({
      update: function (dt) {
        t += dt * speed;
        if (!said && t >= T_DONE) { said = true; if (o.announce) announce(o.announce); }
        if (!lifted && t >= T_LIFT) {
          lifted = true;
          var f = W.cardFrame(surface);
          var pts = writing.sample(reduceMotion ? 180 : 420).map(function (s) {
            var p = W.fromCentre(f, s.lx, s.ly + yOff);
            return { x: p[0], y: p[1], t: s.t, delay: D_LIFT / speed * (s.t * 0.85 + 0.075) };
          });
          W.transform(o.form, pts, f, { personal: !!o.personal });
          // on a phone (or below the desk) the garden may be out of view: bring it back
          if (W.geom.top + W.geom.height * 0.5 < window.scrollY) {
            window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
          }
        }
        if (!named && t >= T_NAME) { named = true; if (o.onNamed) o.onNamed(); }
        if (t >= T_END) { if (o.onEnd) o.onEnd(); return false; }
        return true;
      },

      draw: function (g) {
        if (t < T_WRITE) return;
        var f = W.cardFrame(surface);
        var p = Math.max(0, t - T_WRITE) / D_WRITE;
        var erase = t > T_LIFT ? (t - T_LIFT) / D_LIFT : 0;
        writing.render(Math.min(1.05, p), Math.min(1, erase));

        g.translate(f.cx, f.cy);
        g.rotate(f.rot);
        g.translate(0, yOff);
        g.drawImage(writing.cvs, -writing.wCss / 2, -writing.hCss / 2, writing.wCss, writing.hCss);

        // a faint warm glow where the pen is
        if (p > 0 && p < 1) {
          var tp = writing.tip(p);
          if (tp) tipPos = tipPos ? [tipPos[0] + (tp[0] - tipPos[0]) * 0.35, tipPos[1] + (tp[1] - tipPos[1]) * 0.35] : tp;
          if (tipPos) W.dot(g, W.P.gold, tipPos[0], tipPos[1], fontPx * 0.22, 0.32);
        }

        // what the name means, softly beneath
        var ca = Math.min(W.util.smooth((t - T_DONE + 0.3) / 0.9), 1 - W.util.smooth((t - T_LIFT) / 0.6));
        if (ca > 0 && caption) {
          g.font = "italic " + Math.round(Math.max(13, Math.min(18, f.w * 0.06))) + "px " + LATIN_HAND;
          g.textAlign = "center";
          g.textBaseline = "top";
          g.fillStyle = W.col("pomegranate", -0.55, ca * 0.9);
          g.fillText(caption, 0, writing.hCss / 2 + 6, f.w * 0.9);
        }
      }
    });
  }

  /* ---------- restoring one of the six names ---------- */

  function cardLabel(rec, nameObj) {
    var base = "Patient record number " + rec.no + ". ";
    return nameObj
      ? base + "Name: " + nameObj.en + ", meaning " + nameObj.meaning + "."
      : base + "Name recorded as " + C.bibi.en + ". Press to restore her name.";
  }

  function makeInteractive(card) {
    var i = +card.dataset.index;
    if (restored[i]) return;
    card.classList.add("is-ready");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", cardLabel(C.records[i]));
    card.addEventListener("click", function () { restore(i); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restore(i); }
    });
  }

  function restore(i) {
    if (restored[i]) return;
    restored[i] = true;
    anyRestored = true;
    hint.classList.remove("is-visible");

    var card = cards[i];
    var rec = C.records[i];
    var nm = C.names[rec.nameIndex];
    card.classList.remove("is-ready");
    card.classList.add("is-restoring", "is-quiet");
    card.setAttribute("aria-disabled", "true");
    card.style.zIndex = "60";

    W.dissolve(card);

    inscribe({
      surface: card,
      text: nm.fa,
      fontCss: CALLIGRAPHY,
      dir: "rtl",
      caption: nm.en + " — " + nm.meaning,
      form: nm.form,
      startAt: 0.9,
      announce: "Her name is restored: " + nm.en + ", " + nm.fa + ", meaning " + nm.meaning + ".",
      onNamed: function () {
        var fld = card.querySelector(".value--name");
        fillName(fld, nm.en, nm.fa);
        fld.classList.add("is-real", "is-arriving");
        fld.style.transition = "";
        fld.style.opacity = "";
        card.classList.remove("is-quiet");
        card.setAttribute("aria-label", cardLabel(rec, nm));
      },
      onEnd: function () {
        card.classList.remove("is-restoring");
        card.classList.add("is-restored");
        card.style.zIndex = String(10 + i);
        restoredCount++;
        if (restoredCount === cards.length) {
          setTimeout(showInvitation, reduceMotion ? 1500 : 6000);
        }
      }
    });
  }

  /* =====================================================================
     Milestone 3 — your name
     ===================================================================== */

  var I = C.invite;
  var invitation = document.getElementById("invitation");
  var inviteLine = document.getElementById("inviteLine");
  var inviteOpen = document.getElementById("inviteOpen");
  var invite = document.getElementById("invite");
  inviteLine.textContent = I.line;
  inviteOpen.textContent = I.open;

  // the blank record
  var paper = el("form", "paper");
  paper.setAttribute("autocomplete", "off");
  paper.noValidate = true;
  var head = el("header", "card__head");
  head.appendChild(el("div", "card__title", I.title));
  paper.appendChild(head);

  function inputField(id, lbl, maxLen) {
    var f = el("div", "field");
    var l = labelWithDari(lbl, "label");
    l.htmlFor = id;
    var inp = el("input");
    inp.type = "text";
    inp.id = id;
    inp.maxLength = maxLen;
    inp.spellcheck = false;
    inp.setAttribute("dir", "auto");
    f.appendChild(l);
    f.appendChild(inp);
    paper.appendChild(f);
    return inp;
  }
  var nameIn = inputField("yourName", { en: I.nameLabel, fa: C.labels.name.fa }, 40);
  var meaningIn = inputField("yourMeaning", { en: I.meaningLabel, note: I.meaningOptional, fa: I.meaningFa }, 60);

  var fs = el("fieldset", "forms");
  var lg = el("legend", "label", I.formLabel);
  fs.appendChild(lg);
  var chips = el("div", "chips");
  I.forms.forEach(function (fm, k) {
    var lab = el("label", "chip");
    var r = el("input");
    r.type = "radio";
    r.name = "form";
    r.value = fm.id;
    if (k === 0) r.checked = true;
    lab.appendChild(r);
    lab.appendChild(el("span", null, fm.label));
    chips.appendChild(lab);
  });
  fs.appendChild(chips);
  paper.appendChild(fs);

  var submit = el("button", "plant", I.submit);
  submit.type = "submit";
  paper.appendChild(submit);
  var msg = el("p", "invite__msg");
  msg.setAttribute("role", "status");
  paper.appendChild(msg);
  paper.appendChild(el("p", "invite__privacy", I.privacy));
  invite.appendChild(paper);

  function showInvitation() {
    invitation.hidden = false;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { invitation.classList.add("is-visible"); });
    });
    announce(I.line);
  }

  inviteOpen.addEventListener("click", function () {
    invite.hidden = false;
    paper.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    setTimeout(function () { nameIn.focus({ preventScroll: true }); }, reduceMotion ? 0 : 700);
  });

  var planting = false;
  paper.addEventListener("submit", function (e) {
    e.preventDefault();
    if (planting) return;
    var name = nameIn.value.replace(/\s+/g, " ").trim();
    var meaning = meaningIn.value.replace(/\s+/g, " ").trim();
    if (!name) { msg.textContent = I.empty; nameIn.focus(); return; }
    var checked = paper.querySelector('input[name="form"]:checked');
    var form = checked ? checked.value : "light";
    var formLabel = (I.forms.filter(function (f) { return f.id === form; })[0] || {}).label || form;

    planting = true;
    msg.textContent = "";
    paper.classList.add("is-quiet");
    paper.inert = true;

    var arabic = ARABIC_SCRIPT.test(name);
    document.fonts.load("48px " + (arabic ? CALLIGRAPHY : LATIN_HAND), name).catch(function () {}).then(function () {
      inscribe({
        surface: paper,
        text: name,
        fontCss: arabic ? CALLIGRAPHY : LATIN_HAND,
        fontStyle: arabic ? "" : "italic",
        dir: RTL_SCRIPT.test(name) ? "rtl" : "ltr",
        caption: meaning,
        form: form,
        personal: true,
        startAt: 0.3,
        hRatio: 0.36,
        yShift: -0.04,
        announce: "Your name, " + name + (meaning ? ", meaning " + meaning : "") +
          ", is written. It becomes " + formLabel.toLowerCase() + " in the garden.",
        onEnd: function () {
          planting = false;
          paper.inert = false;
          paper.classList.remove("is-quiet");
          paper.reset();
          msg.textContent = I.again;
        }
      });
    });
  });

  /* =====================================================================
     About
     ===================================================================== */

  var A = C.about;
  var aboutBtn = document.getElementById("aboutOpen");
  var aboutDlg = document.getElementById("about");
  var aboutBody = document.getElementById("aboutBody");
  aboutBtn.textContent = A.button;
  A.paragraphs.forEach(function (txt, k) {
    aboutBody.appendChild(el("p", k === A.paragraphs.length - 1 ? "about__credit" : null, txt));
  });
  var srcWrap = el("div", "about__sources");
  srcWrap.appendChild(el("h3", null, "Sources"));
  var src = el("ul");
  srcWrap.appendChild(src);
  A.sources.forEach(function (s) {
    var li = el("li");
    if (s.url) {
      var a = el("a", null, s.label);
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.appendChild(a);
    } else {
      li.appendChild(document.createTextNode(s.label + " — "));
      li.appendChild(el("span", "todo", "link to come"));
    }
    src.appendChild(li);
  });
  aboutBody.appendChild(srcWrap);

  aboutBtn.addEventListener("click", function () {
    if (typeof aboutDlg.showModal === "function") aboutDlg.showModal();
    else aboutDlg.setAttribute("open", "");
  });
  // click on the dimmed backdrop closes it too
  aboutDlg.addEventListener("click", function (e) {
    if (e.target !== aboutDlg) return;
    var r = aboutDlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) aboutDlg.close();
  });
})();
