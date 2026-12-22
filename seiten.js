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
  qr.dataset.radar = "QR-Code";
  setTimeout(() => { if (window.QRCode) new QRCode(qr, { text: location.origin + location.pathname + path, width: 170, height: 170 }); }, 0);
  return [h("h3", "", "QR-Code"), qr];
}

const tileEl = p => {
  const route = p.route || "#/c/" + p.slug, a = link(route, "", "tile");
  if (p.quiz) a.dataset.quiz = p.quiz;
  if (route.startsWith("#/s/")) a.append(h("span", "soon", "BALD"));
  a.append(pageTitle({ logo: LOGOS.includes(p.logo) ? p.logo : "ideen", title: p.title }, "div"), h("p", "", p.descr || ""));
  return a;
};
async function loadSections() {
  const { data } = await db.from("site_sections").select("name").order("position");
  if (data && data.length) GROUPS = data.map(x => x.name);
  return GROUPS;
}
const chevron = () => { const s = sv("svg", { viewBox: "0 0 24 24", class: "chevsvg" }); s.append(sv("path", { d: "M6 9l6 6 6-6" })); return s; };
function dirSection(name, tiles, count) {
  const key = "anamnesis_sec_" + name; let closed = false;
  try { closed = localStorage.getItem(key) === "1"; } catch {}
  const sec = h("section", "dirsec" + (closed ? " collapsed" : "")), head = h("button", "dhead", h("span", "chev", chevron()), h("span", "sectitle", name), h("small", "dcount", String(count)));
  head.setAttribute("aria-expanded", String(!closed));
  head.onclick = () => {
    const c = sec.classList.toggle("collapsed"); head.setAttribute("aria-expanded", String(!c));
    try { localStorage.setItem(key, c ? "1" : "0"); } catch {}
    if (!c) { sec.classList.add("anim"); setTimeout(() => sec.classList.remove("anim"), 480); }
  };
  sec.append(head, h("div", "dbody", h("div", "dinner", tiles)));
  return sec;
}

function stackEl(name, items) {
  const n = Math.min(items.length, 4), fan = h("div", "fan");
  items.slice(0, 4).forEach((p, i) => { const t = tileEl(p); t.style.setProperty("--i", i); fan.append(t); });
  const st = h("div", "stack", fan, h("span", "stackname", h("span", "gtitle", svgEl("karten", "gicon"), name), Object.assign(h("span", "gcount", h("i"), h("i"), h("b", "", String(n))), { title: n + " Kacheln" })));
  st.style.setProperty("--n", n);
  st.addEventListener("pointerenter", () => {
    if (matchMedia("(max-width:700px)").matches) return;
    const box = st.parentElement.getBoundingClientRect(), r = st.getBoundingClientRect(), gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.6;
    st.classList.toggle("left", r.left + n * r.width + (n - 1) * gap > box.right + 2);
  });
  st.addEventListener("click", e => { if (matchMedia("(hover: none)").matches && !st.classList.contains("open")) { e.preventDefault(); st.classList.add("open"); } });
  return st;
}
function directory() {
  const wrap = h("div", "dir");
  Promise.all([db.from("site_sections").select("name").eq("published", true).order("position"),
    db.from("site_pages").select("slug, title, logo, descr, route, grp, stack, position, quiz").order("position")]).then(([sec, pg]) => {
    const names = !sec.error && sec.data && sec.data.length ? sec.data.map(x => x.name) : GROUPS;
    const rows = !pg.error && pg.data && pg.data.length ? pg.data : PAGES.map(p => ({ slug: p.slug, title: p.title, logo: p.logo, descr: p.desc, route: p.route, grp: p.group, stack: null, quiz: p.quiz }));
    wrap.replaceChildren(...names.flatMap(g => {
      const items = rows.filter(r => r.grp === g), tiles = h("div", "tiles small"), seen = new Set();
      items.forEach(p => {
        if (p.stack) { if (seen.has(p.stack)) return; seen.add(p.stack); const grp = items.filter(x => x.stack === p.stack); tiles.append(grp.length > 1 ? stackEl(p.stack, grp) : tileEl(p)); }
        else tiles.append(tileEl(p));
      });
      return items.length ? [dirSection(g, tiles, items.length)] : [];
    }));
    decorateScores(wrap);
  });
  return wrap;
}

function applyRoute() {
  stopPoll();
  window.cardsTourStart = null;
  const m = location.hash.match(/^#\/(.+)/);
  const pv = document.getElementById("pageview");
  if (!m) { pv.hidden = true; return false; }
  for (const id of ["auth", "landing", "userview", "adminview"]) document.getElementById(id).hidden = true;
  const [a, b, c, d] = m[1].split("/");
  let el;
  if (a === "mailbox") el = mailboxPage();
  else if (a === "skripte") el = skripteUebersicht();
  else if (a === "verzeichnis") el = shell({ logo: "ideen", title: "Seitenverzeichnis" }, directory());
  else if (a === "p") el = c === "skript" ? skriptSeite(b, d) : customPage(b);
  else if (a === "quiz") el = quizPage(b || "vier-ohren", c === "ergebnis");
  else if (a === "c") el = customPage(b);
  else if (a === "u") el = profilPage(b);
  else if (a === "archiv") el = b ? archivModul(b) : archivUebersicht();
  else if (a === "lab") el = ({ karteikasten, monitor, fallspiel, duell })[b]?.(c) || shell({ logo: "ideen", title: "Nicht gefunden" }, h("p", "muted", "Diese Seite gibt es nicht."));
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
