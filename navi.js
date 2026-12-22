// Navigationshilfen (Steuerkreuz, Nach-oben-Pfeil, Kapitel-Radar) und Rundgang
const NAVMODES = [["kreuz", "Steuerkreuz"], ["pfeil", "Nach-oben-Pfeil"], ["radar", "Kapitel-Radar"], ["aus", "Aus"]];
const navGet = () => { try { const m = localStorage.getItem("anamnesis_nav"); return NAVMODES.some(x => x[0] === m) ? m : "pfeil"; } catch { return "pfeil"; } };
let navDock, navRadar, radarSig = "", scrollQueued = false;
const scrollProgress = () => { const max = document.documentElement.scrollHeight - innerHeight; return max > 0 ? Math.min(1, scrollY / max) : 0; };
function navSet(m) { try { localStorage.setItem("anamnesis_nav", m); } catch {} radarSig = ""; navRender(); }

function dpad() {
  const wrap = h("div", "dpad"), svg = sv("svg", { viewBox: "0 0 100 100", class: "dpadbg" });
  svg.append(sv("path", { d: "M33 3h34v30h30v34H67v30H33V67H3V33h30z" }));
  const key = (cls, label, glyph, fn) => { const b = h("button", "dk " + cls, glyph); b.title = label; b.setAttribute("aria-label", label); b.onclick = fn; return b; };
  wrap.append(svg, key("up", "Zur vorherigen Überschrift", "▲", () => jump(-1)), key("down", "Zur nächsten Überschrift", "▼", () => jump(1)),
    key("left", "Zurück", "◀", () => history.back()), key("right", "Vor", "▶", () => history.forward()),
    key("mid", "Zum Dashboard", "◆", () => { location.hash = "#/"; scrollTo({ top: 0, behavior: "smooth" }); }));
  return wrap;
}

function upArrow() {
  const C = 144.5, svg = sv("svg", { viewBox: "0 0 56 56", class: "uaring" }), bar = sv("circle", { cx: 28, cy: 28, r: 23, class: "uabar", transform: "rotate(-90 28 28)", "stroke-dasharray": "0 " + C });
  svg.append(sv("circle", { cx: 28, cy: 28, r: 23, class: "uatrack" }), bar, sv("path", { d: "M19 32l9-9 9 9M19 40l9-9 9 9", class: "uaarrow" }));
  const b = h("button", "uparrow"); b.title = "Nach oben"; b.setAttribute("aria-label", "Nach oben"); b.append(svg);
  b.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
  b._upd = () => { bar.setAttribute("stroke-dasharray", scrollProgress() * C + " " + C); b.classList.toggle("show", scrollY > 100); };
  b._upd();
  return b;
}

const radarLabel = (base, t) => t ? base + " (" + t + ")" : base;
const radarMark = (el, t) => (el.dataset.radar = t, el);
const BIG = "main .dhead .sectitle, .pagecard h1, .pagecard .cms-h, .pagecard .cms-box h3, main h4.grp, main h3.sec, #userview .stage h3, #adminview .pt";
function navItems() {
  const bad = e => e.closest("[data-radar], .res, .rq, .tip, dialog, .me, .bcard");
  const big = [...document.querySelectorAll(BIG)].filter(e => e.getClientRects().length && e.textContent.trim() && !bad(e)).map(e => ({ el: e, big: true, label: e.textContent.trim().slice(0, 32) }));
  const small = [...document.querySelectorAll("main [data-radar]")].filter(e => e.getClientRects().length).map(e => ({ el: e, big: false, label: e.dataset.radar.slice(0, 40) }));
  return [...big, ...small].sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1).slice(0, 24);
}
const goTo = el => scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - 80), behavior: "smooth" });
function jump(dir) {
  const items = navItems(), tops = items.map(x => x.el.getBoundingClientRect().top - 80);
  if (dir < 0) { const k = tops.findLastIndex(t => t < -8); return k >= 0 ? goTo(items[k].el) : scrollTo({ top: 0, behavior: "smooth" }); }
  const k = tops.findIndex(t => t > 8);
  return k >= 0 ? goTo(items[k].el) : scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
}

function radarBuild() {
  if (navGet() !== "radar") return;
  const items = navItems(), sig = items.map(x => (x.big ? "B" : "s") + x.label).join("|"), stale = (navRadar._items || []).some(x => !x.el.isConnected);
  if (sig === radarSig && !stale) return;
  radarSig = sig; navRadar.replaceChildren(); navRadar._items = items; navRadar.hidden = items.length < 2;
  if (items.length < 2) return;
  navRadar.append(h("div", "rline", h("i")));
  items.forEach(x => { const b = h("button", "rdot" + (x.big ? "" : " s"), h("span", "rlabel", x.label)); b.setAttribute("aria-label", x.label); b.onclick = () => goTo(x.el); navRadar.append(b); });
  radarSpy();
}
function radarSpy() {
  const items = navRadar._items || []; let a = 0;
  items.forEach((x, k) => { if (x.el.getBoundingClientRect().top <= innerHeight * 0.35) a = k; });
  navRadar.querySelectorAll(".rdot").forEach((d, k) => d.classList.toggle("on", k === a));
  const f = navRadar.querySelector(".rline i"); if (f) f.style.height = scrollProgress() * 100 + "%";
}

function navRender() {
  const mode = navGet();
  navDock.replaceChildren(); navRadar.replaceChildren(); navRadar.hidden = true;
  if (mode === "kreuz") navDock.append(dpad());
  if (mode === "pfeil") navDock.append(upArrow());
  const gear = h("button", "navgear"); gear.title = "Steuerung einstellen"; gear.setAttribute("aria-label", "Steuerung einstellen");
  const g = sv("svg", { viewBox: "0 0 24 24", class: "gearsvg" });
  g.append(sv("path", { d: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" }));
  gear.append(g);
  const pop = h("div", "navpop", ...NAVMODES.map(([k, t]) => { const b = h("button", "ghost sm" + (k === mode ? " on" : ""), t); b.onclick = () => navSet(k); return b; }));
  pop.hidden = true;
  gear.onclick = e => { e.stopPropagation(); pop.hidden = !pop.hidden; };
  navDock.append(gear, pop);
  radarBuild();
  onNavScroll();
}
function onNavScroll() {
  const u = navDock.querySelector(".uparrow"); if (u) u._upd();
  if (!navRadar.hidden) radarSpy();
}

function navInit() {
  navDock = h("div", "navdock"); navRadar = h("nav", "radar"); navRadar.hidden = true; navRadar.setAttribute("aria-label", "Kapitel");
  document.body.append(navDock, navRadar);
  addEventListener("scroll", () => { if (scrollQueued) return; scrollQueued = true; requestAnimationFrame(() => { scrollQueued = false; onNavScroll(); }); }, { passive: true });
  document.addEventListener("click", e => { const p = navDock.querySelector(".navpop"); if (p && !e.target.closest(".navdock")) p.hidden = true; });
  let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(radarBuild, 300); }).observe(document.querySelector("main"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "data-radar"] });
  navRender();
}
addEventListener("DOMContentLoaded", navInit);

// ---------- Rundgang ----------
const TOUR = [
  { sel: ".me", title: "Dein Profil", text: "Hier siehst du deinen Rang, deine XP und deine Badges." },
  { sel: "#pencil", title: "Profil bearbeiten", text: "Mit dem Stift änderst du Profilbild, Farbe, Motto und Kontaktdaten und legst fest, was Klassenkameraden sehen." },
  { sel: "#tabs", title: "Bereiche", text: "Dashboard, Center, Mein Labor, Community und Ideenlabor erreichst du über diese Reiter." },
  { sel: "#gc-open", title: "Gamification-Center", text: "Hier findest du XP, Badges, Statistiken und deine eigenen Quizze." },
  { sel: "#unlock", title: "Freischalten", text: "Mit dem Code von deinem Admin oder Moderator schaltest du alle Funktionen frei." },
  { sel: ".navdock", title: "Steuerung", text: "Hier steuerst du die Seite. Über das Zahnrad wählst du Steuerkreuz, Nach-oben-Pfeil oder Kapitel-Radar oder schaltest die Steuerung aus." }
];
function runTour(steps, opts = {}) {
  if (!steps.length) return;
  let i = 0, dead = false;
  const veil = h("div", "tourveil"), spot = h("div", "spot"), tip = h("div", "tip");
  document.body.append(veil, spot, tip);
  const end = () => { if (dead) return; dead = true; veil.remove(); spot.remove(); tip.remove(); removeEventListener("resize", place); removeEventListener("keydown", key); if (opts.onEnd) opts.onEnd(); };
  const key = e => { if (e.key === "Escape") end(); };
  function place() {
    const e = document.querySelector(steps[i].sel); if (!e || dead) return;
    const r = e.getBoundingClientRect();
    spot.style.cssText = "left:" + (r.left - 8) + "px;top:" + (r.top - 8) + "px;width:" + (r.width + 16) + "px;height:" + (r.height + 16) + "px";
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let top = r.bottom + 14; if (top + th > innerHeight - 8) top = r.top - th - 14; if (top < 8) top = Math.max(8, innerHeight - th - 12);
    tip.style.top = top + "px"; tip.style.left = Math.min(Math.max(8, r.left), innerWidth - tw - 8) + "px";
  }
  async function show() {
    const s = steps[i];
    if (s.before) { await s.before(); if (dead) return; }
    const e = document.querySelector(s.sel);
    if (!e || !e.getClientRects().length) { if (i < steps.length - 1) { i++; return show(); } return end(); }
    veil.style.pointerEvents = s.hold ? "none" : "";
    e.scrollIntoView({ block: "center" });
    const last = i === steps.length - 1;
    tip.replaceChildren(h("small", "", (i + 1) + " / " + steps.length), h("h3", "", s.title), h("p", "", s.text),
      h("div", "tipbtns", ...(i > 0 && !s.hold ? [btn("←", () => { i--; show(); }, "ghost sm back")] : []),
        ...(s.hold ? [] : [btn(last ? "Fertig" : "Weiter", () => { if (last) end(); else { i++; show(); } })]), btn("Überspringen", end, "ghost")));
    setTimeout(place, 60);
    if (s.hold) document.addEventListener(s.hold, () => { if (!dead && steps[i] === s) { i++; show(); } }, { once: true });
  }
  addEventListener("resize", place); addEventListener("keydown", key);
  show();
}
function startTour() {
  const steps = TOUR.filter(s => { const e = document.querySelector(s.sel); return e && e.getClientRects().length; });
  runTour(steps, { onEnd: () => { try { localStorage.setItem("anamnesis_tour_" + window.ME.id, "1"); } catch {} } });
}
function maybeTour() {
  if (!window.ME || document.getElementById("userview").hidden) return;
  try { if (localStorage.getItem("anamnesis_tour_" + ME.id)) return; } catch { return; }
  setTimeout(() => { if (!document.getElementById("userview").hidden && !document.querySelector(".tip")) startTour(); }, 900);
}
document.getElementById("helpbtn").onclick = () => {
  if (window.cardsTourStart && /^#\/lab\/karteikasten\/?$/.test(location.hash)) return window.cardsTourStart();
  if (document.getElementById("userview").hidden) { location.hash = "#/"; setTimeout(startTour, 800); } else startTour();
};
