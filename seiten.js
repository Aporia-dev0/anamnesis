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
  return [h("h3", "", "QR-Code"), qr];
}

function directory() {
  const wrap = h("div", "dir"), map = {};
  for (const g of GROUPS) {
    const t = h("div", "tiles small");
    map[g] = t;
    for (const p of PAGES.filter(p => p.group === g)) {
      const a = link(p.route, "", "tile");
      if (p.quiz) a.dataset.quiz = p.quiz;
      if (p.soon) a.append(h("span", "soon", "BALD"));
      a.append(pageTitle(p, "div"), h("p", "", p.desc));
      t.append(a);
    }
    wrap.append(h("h4", "grp", g), t);
  }
  decorateScores(wrap);
  addCustomTiles(map);
  return wrap;
}

function applyRoute() {
  stopPoll();
  const m = location.hash.match(/^#\/(.+)/);
  const pv = document.getElementById("pageview");
  if (!m) { pv.hidden = true; return false; }
  for (const id of ["auth", "userview", "adminview"]) document.getElementById(id).hidden = true;
  const [a, b, c, d] = m[1].split("/");
  let el;
  if (a === "skripte") el = skripte();
  else if (a === "verzeichnis") el = shell({ logo: "ideen", title: "Seitenverzeichnis" }, directory());
  else if (a === "p") el = c === "skript" ? skript(b, d) : projekt();
  else if (a === "quiz") el = quizPage(b || "vier-ohren", c === "ergebnis");
  else if (a === "c") el = customPage(b);
  else if (a === "u") el = profilPage(b);
  else if (a === "archiv") el = b ? archivModul(b) : archivUebersicht();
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

function skript(sid, id) {
  const S = SKRIPTE.find(x => x.id === sid) || SKRIPTE[0], secs = S.sections;
  const i = Math.max(0, secs.findIndex(x => x.id === id)), sec = secs[i], nav = h("div", "pn");
  const to = x => "#/p/" + S.id + "/skript/" + x.id;
  if (i > 0) nav.append(link(to(secs[i - 1]), "← " + secs[i - 1].title));
  if (i < secs.length - 1) nav.append(link(to(secs[i + 1]), secs[i + 1].title + " →"));
  return shell({ logo: "skripte", title: sec.title }, h("p", "muted", S.title), ...sec.text.map(t => h("p", "", t)), nav, link("#/skripte", "Alle Skripte", "inl"), ...qrBlock(to(sec)));
}

function skripte() {
  const cab = h("div", "cabinet");
  SKRIPTE.forEach((S, i) => {
    const reg = h("div", "reg", h("div", "tab", S.title), h("div", "wrap", h("div", "", h("ol", "", ...S.sections.map(x => h("li", "", link("#/p/" + S.id + "/skript/" + x.id, x.title)))))));
    reg.style.setProperty("--i", i % 4);
    reg.tabIndex = 0;
    reg.onclick = e => { if (!e.target.closest("a")) reg.classList.toggle("open"); };
    cab.append(reg);
  });
  return shell({ logo: "skripte", title: "Skripte" }, cab);
}

function karteikasten() {
  let q = shuffle(KARTEN.slice()), flip = false;
  const box = h("div");
  const draw = () => {
    if (!q.length) return box.replaceChildren(h("p", "", "Alle Karten gewusst."), btn("Neu mischen", () => { q = shuffle(KARTEN.slice()); draw(); }));
    const card = h("div", "card", flip ? q[0][1] : q[0][0]);
    card.onclick = () => { flip = !flip; draw(); };
    box.replaceChildren(h("p", "muted", q.length + " Karten übrig"), card,
      btn("Gewusst", () => { q.shift(); flip = false; draw(); }), btn("Nochmal", () => { q.push(q.shift()); flip = false; draw(); }, "ghost"));
  };
  draw();
  return shell({ logo: "karten", title: "Karteikasten" }, box);
}

const NORM = { p: [60, 100], s: [100, 129], d: [60, 84], t: [36, 37.4], a: [12, 20], o: [95, 100] };
const LABEL = { p: "Puls", s: "RR", d: "RR", t: "Temp.", a: "Atmung", o: "SpO₂" };
const CASES = [
  [72, 118, 76, 36.6, 14, 98], [88, 124, 80, 37.1, 18, 97], [64, 106, 66, 36.2, 13, 99], [95, 128, 82, 37.3, 20, 96],
  [78, 110, 70, 36.8, 16, 95], [60, 102, 62, 36.4, 12, 98], [112, 122, 78, 36.9, 16, 97], [48, 118, 74, 36.5, 14, 98],
  [76, 152, 96, 36.7, 15, 97], [70, 88, 54, 36.4, 14, 97], [82, 120, 78, 38.6, 18, 97], [104, 126, 80, 38.2, 22, 94],
  [80, 118, 76, 35.4, 14, 98], [86, 121, 79, 36.9, 26, 93], [74, 125, 80, 36.8, 16, 89], [118, 92, 58, 37.9, 24, 92],
  [92, 138, 88, 37.6, 19, 96], [66, 119, 77, 37.0, 10, 97]
];
function monitor() {
  const draw5 = () => shuffle(CASES.slice()).slice(0, 5);
  let round = 0, score = 0, pool = draw5();
  const box = h("div");
  const next = () => {
    if (round >= 5) return box.replaceChildren(h("h2", "", score + " von 5 richtig"), btn("Nochmal", () => { round = 0; score = 0; pool = draw5(); next(); }));
    const [p, s, d, t, a, o] = pool[round], v = { p, s, d, t, a, o };
    const bad = Object.keys(NORM).filter(k => v[k] < NORM[k][0] || v[k] > NORM[k][1]);
    const grid = h("div", "mon", ...["p", "s", "t", "a", "o"].map(k => h("div", "", h("small", "", LABEL[k]), h("b", "", k === "s" ? v.s + "/" + v.d : String(v[k]).replace(".", ",")))));
    const fb = h("div");
    const answer = auff => {
      const ok = auff === bad.length > 0; if (ok) score++;
      track("monitor", 1, ok ? 1 : 0);
      fb.replaceChildren(h("p", "", (ok ? "Richtig. " : "Leider falsch. ") + (bad.length ? "Auffällig: " + [...new Set(bad.map(k => LABEL[k]))].join(", ") + "." : "Alle Werte im Normbereich.")), btn("Weiter", () => { round++; next(); }));
      ctl.hidden = true;
    };
    const ctl = h("div", "", btn("Unauffällig", () => answer(false)), btn("Auffällig", () => answer(true), "ghost"));
    box.replaceChildren(h("p", "muted", "Fall " + (round + 1) + " von 5"), grid, ctl, fb);
  };
  next();
  return shell({ logo: "puls", title: "Vitalzeichen-Monitor" }, h("p", "muted", "Erkenne, ob die Werte eines Erwachsenen auffällig sind."), box);
}

function fallspiel() {
  const box = h("div");
  const go = key => {
    const n = FALL[key];
    if (n.end) track("fallspiel", 1, n.good ? 1 : 0);
    box.replaceChildren(h("p", "", n.text), ...(n.end ? [btn("Nochmal spielen", () => go("start")), link("#/p/vier-ohren", "Zur Projektseite", "btn ghost")] : n.ch.map(([t, to]) => btn(t, () => go(to), "opt"))));
  };
  go("start");
  return shell({ logo: "fall", title: "Fallspiel" }, box);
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
      if (!rest) track("duell", 1, fehler <= 2 ? 1 : 0);
      info.textContent = rest ? "Fehler: " + fehler : "Geschafft mit " + fehler + " Fehlern!";
    }, "opt"); return b;
  }));
  info.textContent = "Fehler: 0";
  return shell({ logo: "duell", title: "Fachbegriff-Duell" }, info, h("div", "duo", mk(L, "l"), mk(R, "r")));
}
