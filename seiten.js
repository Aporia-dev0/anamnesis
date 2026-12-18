// Router (#/…), Projektseite, Quiz und Prototypen
const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const link = (href, text, cls) => { const a = h("a", cls, text); a.href = href; return a; };
const btn = (text, fn, cls) => { const b = h("button", cls, text); b.onclick = fn; return b; };
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const pageBySlug = s => PAGES.find(p => p.slug === s);

const staffView = () => !!window.ME && ["admin", "moderator"].includes(window.ME.role);
function qrBlock(path) {
  if (!staffView()) return [];
  const qr = h("div", "qr");
  setTimeout(() => { if (window.QRCode) new QRCode(qr, { text: location.origin + location.pathname + path, width: 170, height: 170 }); }, 0);
  return [h("h3", "", "QR-Code für die Folie (nur für das Team sichtbar)"), qr, h("p", "muted", "Rechtsklick auf den QR-Code, Bild speichern, in PowerPoint einfügen.")];
}

function directory() {
  const wrap = h("div", "dir");
  for (const g of GROUPS) {
    const t = h("div", "tiles small");
    for (const p of PAGES.filter(p => p.group === g)) {
      const a = link(p.route, "", "tile");
      if (p.soon) a.append(h("span", "soon", "BALD"));
      a.append(pageTitle(p, "div"), h("p", "", p.desc));
      t.append(a);
    }
    wrap.append(h("h4", "grp", g), t);
  }
  return wrap;
}

function applyRoute() {
  const m = location.hash.match(/^#\/(.+)/);
  const pv = document.getElementById("pageview");
  if (!m) { pv.hidden = true; return false; }
  for (const id of ["auth", "userview", "adminview"]) document.getElementById(id).hidden = true;
  const [a, b, c, d] = m[1].split("/");
  let el;
  if (a === "verzeichnis") el = shell({ logo: "ideen", title: "Seitenverzeichnis" }, directory());
  else if (a === "p") el = c === "skript" ? skript(d) : projekt();
  else if (a === "quiz") el = quiz();
  else if (a === "lab") el = ({ karteikasten, monitor, fallspiel, duell })[b]?.() || shell({ logo: "ideen", title: "Nicht gefunden" }, h("p", "muted", "Diese Seite gibt es nicht."));
  else if (a === "s") { const p = pageBySlug(b) || PAGES[0]; el = shell(p, h("p", "", "Diese Seite ist in Planung und kommt in einem der nächsten Schritte.")); }
  else el = shell({ logo: "ideen", title: "Nicht gefunden" }, h("p", "muted", "Diese Seite gibt es nicht."));
  const nav = h("div", "crumbs", link("#/", "← Dashboard"), " · ", link("#/verzeichnis", "Seitenverzeichnis"));
  pv.replaceChildren(nav, el);
  pv.hidden = false;
  window.scrollTo(0, 0);
  return true;
}
addEventListener("hashchange", () => render());

const shell = (page, ...kids) => { const s = h("section", "panel pagecard"); s.append(pageTitle(page, "h1"), ...kids); return s; };

function projekt() {
  const list = h("ol", "toc");
  PROJEKT.scripts.forEach(s => list.append(h("li", "", link("#/p/vier-ohren/skript/" + s.id, s.title))));
  const el = shell({ logo: "forum", title: PROJEKT.title },
    h("p", "", PROJEKT.intro),
    link("#/quiz/vier-ohren", "Zum Quiz starten", "btn big"),
    h("h3", "", "Inhalt"), list,
    h("h3", "", "Zusatzinfos"), ...PROJEKT.extra.map(t => h("p", "muted", t)),
    h("h3", "", "Dazu passt"),
    h("p", "", link("#/lab/karteikasten", "Karteikasten", "inl"), " · ", link("#/lab/fallspiel", "Fallspiel", "inl")),
    ...qrBlock("#/p/vier-ohren"));
  return el;
}

function skript(id) {
  const i = Math.max(0, PROJEKT.scripts.findIndex(s => s.id === id)), s = PROJEKT.scripts[i];
  const nav = h("div", "pn");
  if (i > 0) nav.append(link("#/p/vier-ohren/skript/" + PROJEKT.scripts[i - 1].id, "← " + PROJEKT.scripts[i - 1].title));
  if (i < PROJEKT.scripts.length - 1) nav.append(link("#/p/vier-ohren/skript/" + PROJEKT.scripts[i + 1].id, PROJEKT.scripts[i + 1].title + " →"));
  return shell({ logo: "skripte", title: s.title }, ...s.text.map(t => h("p", "", t)), nav, link("#/p/vier-ohren", "Zur Inhaltsangabe", "inl"), ...qrBlock("#/p/vier-ohren/skript/" + s.id));
}

function quiz() {
  const box = h("div"); let i = 0, score = 0;
  const el = shell({ logo: "quiz", title: "Quiz: 4-Ohren-Modell" }, box, ...qrBlock("#/quiz/vier-ohren"));
  const ask = () => {
    if (i >= QUIZ.length) {
      return box.replaceChildren(h("h2", "", score + " von " + QUIZ.length + " richtig"),
        h("p", "muted", score === QUIZ.length ? "Perfekt!" : score >= 4 ? "Stark, fast alles gewusst." : "Schau noch einmal in die Skripte."),
        btn("Nochmal", () => { i = 0; score = 0; ask(); }), link("#/p/vier-ohren", "Zur Projektseite", "btn ghost"));
    }
    const q = QUIZ[i], fb = h("div", "fb"), opts = h("div", "opts");
    q.o.forEach((t, k) => opts.append(btn(t, () => {
      [...opts.children].forEach((b, n) => { b.disabled = true; b.classList.add(n === q.a ? "right" : n === k ? "wrong" : "dim"); });
      if (k === q.a) score++;
      fb.append(h("p", "", (k === q.a ? "Richtig. " : "Leider falsch. ") + q.e), btn(i === QUIZ.length - 1 ? "Ergebnis" : "Weiter", () => { i++; ask(); }));
    }, "opt")));
    box.replaceChildren(h("p", "muted", "Frage " + (i + 1) + " von " + QUIZ.length), h("h2", "", q.q), opts, fb);
  };
  ask();
  return el;
}

function karteikasten() {
  let q = shuffle(KARTEN.slice()), flip = false;
  const box = h("div");
  const draw = () => {
    if (!q.length) return box.replaceChildren(h("p", "", "Alle Karten gewusst."), btn("Neu mischen", () => { q = shuffle(KARTEN.slice()); draw(); }));
    const card = h("div", "card", flip ? q[0][1] : q[0][0]);
    card.onclick = () => { flip = !flip; draw(); };
    box.replaceChildren(h("p", "muted", q.length + " Karten übrig · antippen zum Umdrehen"), card,
      btn("Gewusst", () => { q.shift(); flip = false; draw(); }), btn("Nochmal", () => { q.push(q.shift()); flip = false; draw(); }, "ghost"));
  };
  draw();
  return shell({ logo: "karten", title: "Karteikasten" }, h("p", "muted", "Prototyp: Unbekannte Karten kommen später in der Runde wieder."), box);
}

const NORM = { p: [60, 100], s: [100, 129], d: [60, 84], t: [36, 37.4], a: [12, 20], o: [95, 100] };
const LABEL = { p: "Puls", s: "RR", d: "RR", t: "Temp.", a: "Atmung", o: "SpO₂" };
function monitor() {
  let round = 0, score = 0;
  const box = h("div");
  const next = () => {
    if (round >= 5) return box.replaceChildren(h("h2", "", score + " von 5 richtig"), btn("Nochmal", () => { round = 0; score = 0; next(); }));
    const v = {};
    for (const k in NORM) { const [lo, hi] = NORM[k]; v[k] = +(lo + Math.random() * (hi - lo)).toFixed(k === "t" ? 1 : 0); }
    if (Math.random() < 0.6) { const k = shuffle(Object.keys(NORM))[0], [lo, hi] = NORM[k]; v[k] = +(Math.random() < 0.5 ? lo - (hi - lo) * (0.2 + Math.random() * 0.4) : hi + (hi - lo) * (0.2 + Math.random() * 0.4)).toFixed(k === "t" ? 1 : 0); if (k === "o") v[k] = Math.min(v[k], 93); }
    const bad = Object.keys(NORM).filter(k => v[k] < NORM[k][0] || v[k] > NORM[k][1]);
    const grid = h("div", "mon", ...["p", "s", "t", "a", "o"].map(k => h("div", "", h("small", "", LABEL[k]), h("b", "", k === "s" ? v.s + "/" + v.d : String(v[k])))));
    const fb = h("div");
    const answer = auff => {
      const ok = auff === bad.length > 0; if (ok) score++;
      fb.replaceChildren(h("p", "", (ok ? "Richtig. " : "Leider falsch. ") + (bad.length ? "Auffällig: " + [...new Set(bad.map(k => LABEL[k]))].join(", ") + "." : "Alle Werte im Normbereich.")), btn("Weiter", () => { round++; next(); }));
      ctl.hidden = true;
    };
    const ctl = h("div", "", btn("Unauffällig", () => answer(false)), btn("Auffällig", () => answer(true), "ghost"));
    box.replaceChildren(h("p", "muted", "Fall " + (round + 1) + " von 5"), grid, ctl, fb);
  };
  next();
  return shell({ logo: "puls", title: "Retro-Monitor" }, h("p", "muted", "Prototyp: Erkenne, ob die Werte eines Erwachsenen auffällig sind. Lernhilfe, keine Diagnose."), box);
}

function fallspiel() {
  const box = h("div");
  const go = key => {
    const n = FALL[key];
    box.replaceChildren(h("p", "", n.text), ...(n.end ? [btn("Nochmal spielen", () => go("start")), link("#/p/vier-ohren", "Zur Projektseite", "btn ghost")] : n.ch.map(([t, to]) => btn(t, () => go(to), "opt"))));
  };
  go("start");
  return shell({ logo: "fall", title: "Fallspiel" }, h("p", "muted", "Prototyp: Entscheide dich und sieh die Folgen."), box);
}

function duell() {
  const L = shuffle(DUELL.map((p, i) => [p[0], i])), R = shuffle(DUELL.map((p, i) => [p[1], i]));
  let pick = null, fehler = 0, rest = DUELL.length;
  const info = h("p", "muted");
  const mk = (arr, side) => h("div", "col", ...arr.map(([t, i]) => {
    const b = btn(t, () => {
      if (!pick) { pick = { i, b, side }; b.classList.add("sel"); return; }
      if (pick.side === side) { pick.b.classList.remove("sel"); pick = { i, b, side }; b.classList.add("sel"); return; }
      if (pick.i === i) { pick.b.classList.replace("sel", "right"); b.classList.add("right"); pick.b.disabled = b.disabled = true; rest--; }
      else { fehler++; pick.b.classList.remove("sel"); b.classList.add("wrong"); setTimeout(() => b.classList.remove("wrong"), 500); }
      pick = null;
      info.textContent = rest ? "Fehler: " + fehler : "Geschafft mit " + fehler + " Fehlern!";
    }, "opt"); return b;
  }));
  info.textContent = "Fehler: 0";
  return shell({ logo: "duell", title: "Fachbegriff-Duell" }, h("p", "muted", "Prototyp: Verbinde Fachwort und Bedeutung."), info, h("div", "duo", mk(L, "l"), mk(R, "r")));
}
