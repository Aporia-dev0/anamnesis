// Avatare, Profil bearbeiten, Tabs, Mein Labor und Ideenlabor
const SVGNS = "http://www.w3.org/2000/svg";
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
  chosen = window.ME.avatar || null;
  document.getElementById("e-motto").value = window.ME.motto || "";
  const box = document.getElementById("avatars");
  const pv = document.getElementById("e-preview");
  const show = () => setAvatar(pv, chosen, window.ME.username);
  box.replaceChildren(...[null, ...Object.keys(AV)].map(k => {
    const b = document.createElement("button");
    b.className = "ghost av" + (k === chosen ? " on" : "");
    b.title = k || "Standard";
    if (k) b.append(avatarSvg(k)); else b.textContent = window.ME.username[0].toUpperCase();
    b.onclick = () => { chosen = k; [...box.children].forEach(c => c.classList.toggle("on", c === b)); show(); };
    return b;
  }));
  show();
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
  ["quiz", "Vitalzeichen-Monitor", "Ein Patientenmonitor zeigt Werte, du erkennst Auffälliges und handelst."]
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
