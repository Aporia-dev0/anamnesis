// Avatare, Profil bearbeiten, Tabs, Mein Labor und Ideenlabor
const SVGNS = "http://www.w3.org/2000/svg";
const AV = {
  schlange: "M12 40h16a8 8 0 000-16H20a6 6 0 010-12h18M36 8l4 4-4 4",
  eule: "M10 12l7 5h14l7-5v22a14 14 0 01-28 0zM18 26m-3 0a3 3 0 106 0a3 3 0 10-6 0M30 26m-3 0a3 3 0 106 0a3 3 0 10-6 0M24 32l-2 4h4z",
  herz: "M24 42S6 31 6 19a9 9 0 0118-4 9 9 0 0118 4c0 12-18 23-18 23z",
  kapsel: "M10 28L28 10a8 8 0 0111 11L21 39a8 8 0 01-11-11zM19 19l11 11",
  molekuel: "M14 14m-6 0a6 6 0 1012 0a6 6 0 10-12 0M36 18m-4 0a4 4 0 108 0a4 4 0 10-8 0M24 36m-6 0a6 6 0 1012 0a6 6 0 10-12 0M19 18l3 12M33 21l-6 11",
  puls: "M4 26h10l5-14 8 26 5-12h12",
  kreuz: "M18 6h12v12h12v12H30v12H18V30H6V18h12z",
  stern: "M24 5l5.5 12 13 1.5-9.7 8.8 2.7 12.9L24 33l-11.5 7.2 2.7-12.9L5.5 18.5l13-1.5z"
};
function avatarSvg(key) {
  const s = document.createElementNS(SVGNS, "svg");
  s.setAttribute("viewBox", "0 0 48 48");
  const p = document.createElementNS(SVGNS, "path");
  p.setAttribute("d", AV[key]);
  s.append(p);
  return s;
}
function setAvatar(el, key, name) {
  el.replaceChildren();
  if (AV[key]) el.append(avatarSvg(key)); else el.textContent = name[0].toUpperCase();
  el.classList.toggle("icon", !!AV[key]);
}

// Tabs
document.getElementById("tabs").onclick = e => {
  const t = e.target.dataset.t;
  if (!t) return;
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  document.querySelectorAll(".pane").forEach(p => p.hidden = p.id !== "pane-" + t);
  if (t === "labor") loadNotes();
};

// Profil bearbeiten
let chosen = null;
document.getElementById("pencil").onclick = () => {
  if (window.ME.role === "neuling") return say("Profil bearbeiten geht erst nach der Freischaltung.");
  chosen = window.ME.avatar;
  document.getElementById("e-motto").value = window.ME.motto || "";
  const box = document.getElementById("avatars");
  box.replaceChildren(...Object.keys(AV).map(k => {
    const b = document.createElement("button");
    b.className = "ghost av" + (k === chosen ? " on" : "");
    b.title = k;
    b.append(avatarSvg(k));
    b.onclick = () => { chosen = k; [...box.children].forEach(c => c.classList.toggle("on", c === b)); };
    return b;
  }));
  document.getElementById("edit").showModal();
};
document.getElementById("ecancel").onclick = () => document.getElementById("edit").close();
document.getElementById("esave").onclick = async () => {
  const { error } = await db.rpc("update_profile", { p_avatar: chosen, p_motto: document.getElementById("e-motto").value });
  say(error ? error.message : "Profil gespeichert.");
  document.getElementById("edit").close();
  render();
};

// Notizblock
async function loadNotes() {
  const { data } = await db.from("user_notes").select("body").eq("user_id", window.ME.id).maybeSingle();
  document.getElementById("notes").value = data ? data.body : "";
}
document.getElementById("savenotes").onclick = async () => {
  const { error } = await db.from("user_notes").upsert({ user_id: window.ME.id, body: document.getElementById("notes").value, updated_at: new Date().toISOString() });
  document.getElementById("notestate").textContent = error ? "Erst nach Freischaltung möglich." : "Gespeichert.";
};

// Lernzeit
let left = 1500, tick = null, base = 1500;
const clock = document.getElementById("clock");
const draw = () => clock.textContent = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
document.getElementById("tstart").onclick = e => {
  if (tick) { clearInterval(tick); tick = null; e.target.textContent = "Start"; return; }
  e.target.textContent = "Pause";
  tick = setInterval(() => { left--; draw(); if (left <= 0) { clearInterval(tick); tick = null; e.target.textContent = "Start"; say("Zeit ist um!"); left = base; draw(); } }, 1000);
};
document.getElementById("treset").onclick = () => { left = base; draw(); };
document.querySelectorAll(".mode").forEach(b => b.onclick = () => { base = left = +b.dataset.m * 60; draw(); });

// Vitalzeichen-Check
const rate = (v, rules) => { for (const [test, text, level] of rules) if (test(v)) return { text, level }; };
document.getElementById("vcheck").onclick = () => {
  const n = id => parseFloat(document.getElementById(id).value);
  const out = [];
  const add = (label, v, rules) => { if (!isNaN(v)) { const r = rate(v, rules); out.push([label + " " + v, r.text, r.level]); } };
  add("Puls", n("v-p"), [[v => v < 60, "niedrig (Bradykardie)", "warn"], [v => v <= 100, "normal", "ok"], [v => true, "erhöht (Tachykardie)", "warn"]]);
  const s = n("v-s"), d = n("v-d");
  if (!isNaN(s) && !isNaN(d)) {
    const r = s >= 140 || d >= 90 ? ["erhöht (Hypertonie-Bereich)", "warn"] : s >= 130 || d >= 85 ? ["hochnormal", "warn"] : s < 100 || d < 60 ? ["niedrig", "warn"] : ["normal", "ok"];
    out.push(["RR " + s + "/" + d, r[0], r[1]]);
  }
  add("Temp.", n("v-t"), [[v => v < 36, "erniedrigt", "warn"], [v => v < 37.5, "normal", "ok"], [v => v <= 38, "subfebril", "warn"], [v => v <= 39, "Fieber", "warn"], [v => true, "hohes Fieber", "warn"]]);
  add("Atmung", n("v-a"), [[v => v < 12, "niedrig", "warn"], [v => v <= 20, "normal", "ok"], [v => true, "erhöht", "warn"]]);
  add("SpO₂", n("v-o"), [[v => v >= 95, "normal", "ok"], [v => v >= 90, "erniedrigt", "warn"], [v => true, "kritisch niedrig", "warn"]]);
  document.getElementById("vout").replaceChildren(...out.map(([a, b, lvl]) => {
    const li = document.createElement("li");
    li.className = lvl;
    li.textContent = a + ": " + b;
    return li;
  }));
};

// Ideenlabor (Platzhalter)
const IDEAS = [
  ["quiz", "Fallspiel", "Textadventure mit erfundenen Bewohnern: Du entscheidest, die Folgen siehst du sofort."],
  ["archiv", "Pflegeplanungs-Baukasten", "Problem, Ressource, Ziel, Maßnahme per Drag-and-drop zusammenstecken und prüfen lassen."],
  ["skripte", "Hygiene-Parcours", "Schritte der Händedesinfektion oder des Verbandwechsels in die richtige Reihenfolge ziehen."],
  ["forum", "Fachbegriff-Duell", "Memory und Duell gegen Mitschüler: Fachwort, Latein und Alltagssprache zuordnen."],
  ["troph", "Dienst-Rangliste", "Wöchentliche Liga mit Streaks, damit regelmäßiges Üben Spaß macht."],
  ["ideen", "Stille Frage", "Anonyme Fragen an die Referentin, live auf dem Beamer."],
  ["blog", "Karteikasten", "Falsch beantwortete Fragen kommen nach wenigen Tagen automatisch wieder."],
  ["quiz", "Retro-Monitor", "Ein Patientenmonitor zeigt Werte, du erkennst Auffälliges und handelst."]
];
addEventListener("DOMContentLoaded", () => document.getElementById("ideas").replaceChildren(...IDEAS.map(([logo, title, text]) => {
  const a = document.createElement("div");
  a.className = "tile";
  const soon = document.createElement("span");
  soon.className = "soon";
  soon.textContent = "IDEE";
  const p = document.createElement("p");
  p.textContent = text;
  a.append(soon, pageTitle({ logo, title }, "div"), p);
  return a;
})));
