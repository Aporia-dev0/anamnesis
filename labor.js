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
function setAvatar(el, key, name, color, fx) {
  el.replaceChildren();
  if (AV[key]) el.append(avatarSvg(key)); else el.textContent = name[0].toUpperCase();
  el.classList.toggle("icon", !!AV[key]);
  [...el.classList].filter(c => c.startsWith("fx-")).forEach(c => el.classList.remove(c));
  const g = COLORS[color];
  ["--g1", "--g2", "--g3"].forEach((v, i) => g ? el.style.setProperty(v, g[i]) : el.style.removeProperty(v));
  if (fx) el.classList.add("fx-" + fx);
}
function applyTheme(me) {
  const r = document.documentElement.style, c = me && me.site_theme && COLORS[me.avatar_color];
  if (c) { r.setProperty("--neon", c[1]); r.setProperty("--acid", c[2]); } else { r.removeProperty("--neon"); r.removeProperty("--acid"); }
}

// Tabs
document.getElementById("tabs").onclick = e => {
  const t = e.target.dataset.t;
  if (!t) return;
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  document.querySelectorAll(".pane").forEach(p => p.hidden = p.id !== "pane-" + t);
  if (t === "labor") loadNotes();
  if (t === "center") loadCenter();
  if (t === "comm") loadCommunity();
};

// Profil bearbeiten
document.getElementById("pencil").onclick = async () => {
  const m = window.ME;
  if (m.role === "neuling") return say("Profil bearbeiten geht erst nach der Freischaltung.");
  const { data: c } = await db.rpc("my_contact");
  const f = { avatar: m.avatar || null, color: m.avatar_color || null, fx: m.avatar_fx || null, motto: m.motto || "", theme: !!m.site_theme,
    phone: (c && c.phone) || "", phoneVis: (c && c.phone_vis) || "admin", email: (c && c.email) || "", emailVis: (c && c.email_vis) || "admin" };
  const pv = h("div", "avatar"), mot = h("small", "muted"), err = h("p", "ban");
  const phoneBox = h("div", "fbox"), emailBox = h("div", "fbox"), motBox = h("div", "fbox hl");
  const refresh = () => {
    setAvatar(pv, f.avatar, m.username, f.color, f.fx);
    mot.textContent = f.motto;
    phoneBox.classList.toggle("hl", f.phoneVis === "klasse");
    emailBox.classList.toggle("hl", f.emailVis === "klasse");
  };
  const sw = h("div", "swatches");
  [null, ...Object.keys(COLORS)].forEach(k => {
    const b = h("button", "sw" + (k === f.color ? " on" : "")), g = k ? COLORS[k] : ["#10b981", "#39ff88", "#b6ff3c"];
    b.style.background = "linear-gradient(135deg," + g.join(",") + ")";
    b.title = k || "Standard";
    b.onclick = () => { f.color = k; [...sw.children].forEach(x => x.classList.toggle("on", x === b)); refresh(); };
    sw.append(b);
  });
  const vis = (v, fn) => select([["admin", "Nur Admins"], ["klasse", "Klassenkameraden"]], v, fn);
  motBox.append(field("Motto (max. 60 Zeichen)", input(f.motto, v => { f.motto = v; refresh(); })));
  phoneBox.append(field("WhatsApp-Nummer mit Vorwahl, z. B. +49…", input(f.phone, v => f.phone = v)), field("Sichtbar für", vis(f.phoneVis, v => { f.phoneVis = v; refresh(); })));
  emailBox.append(field("E-Mail", input(f.email, v => f.email = v)), field("Sichtbar für", vis(f.emailVis, v => { f.emailVis = v; refresh(); })));
  const body = h("div", "", h("p", "legend", "Neon markierte Angaben sehen alle Klassenkameraden. Telefon und E-Mail kannst du auf „Nur Admins“ stellen."),
    h("div", "pcard hl", pv, h("div", "", h("b", "", m.username), " ", h("small", "pill", RANK[m.role]), h("br"), mot)),
    avatarGrid(f.avatar, k => { f.avatar = k; refresh(); }), sw,
    field("Effekt", select([["", "Kein Effekt"], ["puls", "Pulsieren"], ["dreh", "Rotierend"], ["glanz", "Glanz"]], f.fx || "", v => { f.fx = v || null; refresh(); })),
    check("Farbschema auch auf der Website nutzen", f.theme, v => f.theme = v),
    field("Navigationshilfe (gilt für dieses Gerät)", select(NAVMODES, navGet(), v => navSet(v))),
    motBox, h("h4", "grp", "Kontakt (optional)"), phoneBox, emailBox, err);
  refresh();
  dlg("Profil bearbeiten", body, async () => {
    const phone = f.phone.replace(/[\s-]/g, "");
    if (phone && !/^\+?\d{6,15}$/.test(phone)) { err.textContent = "Die Nummer braucht 6 bis 15 Ziffern, optional mit + am Anfang."; return false; }
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) { err.textContent = "Bitte eine gültige E-Mail eingeben."; return false; }
    const { error } = await db.rpc("update_my_profile", { p_avatar: f.avatar || "", p_motto: f.motto, p_color: f.color || "", p_fx: f.fx || "", p_theme: f.theme,
      p_phone: phone, p_phone_vis: f.phoneVis, p_email: f.email.trim(), p_email_vis: f.emailVis });
    if (error) { err.textContent = error.message; return false; }
    say("Profil gespeichert.");
    render();
  });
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

document.getElementById("gc-open").onclick = () => document.querySelector('[data-t="center"]').click();
