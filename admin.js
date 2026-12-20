// Admin-Panel: Codes, Seiten, Quizze, Nutzer
const BLOCK_DEF = {
  heading: { name: "Überschrift", f: [["text", "Text"]] },
  text: { name: "Textfeld", f: [["text", "Text (Absätze mit Enter)", "area"]] },
  box: { name: "Kasten", f: [["title", "Titel"], ["text", "Text", "area"]] },
  divider: { name: "Trennlinie", f: [] },
  spacer: { name: "Freies Feld (Abstand)", f: [["size", "Höhe in Pixel", "number"]] },
  button: { name: "Button", f: [["text", "Beschriftung"], ["url", "Ziel (#… oder https://…)"]] },
  quiz: { name: "Quiz einbetten", f: [["slug", "Quiz", "quiz"]] },
  results: { name: "Live-Ergebnisse", f: [["slug", "Quiz", "quiz"]] },
  qr: { name: "QR-Code (nur fürs Team sichtbar)", f: [] }
};
const field = (label, el) => h("label", "", label, el);
const input = (v, fn, type) => { const i = h("input"); i.type = type || "text"; i.value = v ?? ""; i.oninput = () => fn(type === "number" ? +i.value : i.value); return i; };
const area = (v, fn) => { const t = h("textarea"); t.value = v ?? ""; t.oninput = () => fn(t.value); return t; };
const select = (opts, v, fn) => { const s = h("select"); opts.forEach(([val, t]) => { const o = h("option", "", t); o.value = val; o.selected = val === v; s.append(o); }); s.onchange = () => fn(s.value); return s; };
const check = (label, v, fn) => { const i = h("input"); i.type = "checkbox"; i.checked = !!v; i.onchange = () => fn(i.checked); return h("label", "chk", i, label); };
const move = (arr, i, d) => { const j = i + d; if (j >= 0 && j < arr.length) [arr[i], arr[j]] = [arr[j], arr[i]]; };
const slugify = t => t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "seite";
const head = (title, arr, i, repaint) => h("div", "bhead", h("b", "", title), h("span", "",
  btn("↑", () => { move(arr, i, -1); repaint(); }, "ghost sm"), btn("↓", () => { move(arr, i, 1); repaint(); }, "ghost sm"),
  btn("✕", () => { arr.splice(i, 1); repaint(); }, "ghost sm")));

let aTab = "codes";
async function adminOpen() {
  const tabs = [["codes", "Codes"], ["users", "Nutzer"], ["pages", "Seiten"], ["skripte", "Skripte"], ["quiz", "Quizze"], ["archiv", "Archiv"], ["karten", "Karten"]];
  document.getElementById("atabs").replaceChildren(...tabs.map(([k, t]) => btn(t, () => { aTab = k; adminOpen(); }, k === aTab ? "on" : "")));
  const box = document.getElementById("acontent");
  box.replaceChildren(h("p", "muted", "Lädt …"));
  ({ codes: tabCodes, pages: tabPages, skripte: tabSkripte, quiz: tabQuiz, archiv: tabArchiv, karten: tabKarten, users: tabUsers })[aTab](box);
}

async function tabCodes(box) {
  const list = h("ul"), roles = ME.role === "admin" ? ["mitglied", "stammgast", "moderator", "admin"] : ["mitglied", "stammgast"];
  let role = "mitglied";
  const load = async () => {
    const { data, error } = await db.from("invite_codes").select("code, role").is("used_by", null);
    if (error) return say(error.message);
    list.replaceChildren(...data.map(r => h("li", "arow", h("span", "code", r.code), h("small", "pill", RANK[r.role] || r.role),
      btn("Löschen", async () => { const { error } = await db.rpc("delete_code", { p_code: r.code }); say(error ? error.message : "Code gelöscht."); load(); }, "ghost sm"))));
  };
  box.replaceChildren(h("div", "toolbar", select(roles.map(r => [r, RANK[r]]), role, v => role = v),
    btn("Code erzeugen", async () => { const { error } = await db.rpc("create_code", { p_role: role }); say(error ? error.message : "Neuer Code für " + RANK[role] + " erzeugt."); load(); })), list);
  load();
}

const GROUP_ORDER = [["admin", "Admins"], ["moderator", "Moderatoren"], ["stammgast", "Stammgäste"], ["mitglied", "Mitschüler"], ["neuling", "Neulinge"], ["gesperrt", "Gesperrt"]];

function dlg(title, body, onSave) {
  const d = h("dialog", "panel");
  d.append(h("h3", "", title), body, btn("Speichern", async () => { if ((await onSave()) !== false) d.close(); }), btn("Abbrechen", () => d.close(), "ghost"));
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}
function avatarGrid(current, onPick) {
  const grid = h("div", "avatars");
  [null, ...Object.keys(AV)].forEach(k => {
    const b = h("button", "ghost av" + (k === current ? " on" : ""));
    b.title = k || "Standard";
    if (k) b.append(avatarSvg(k)); else b.textContent = "Aa";
    b.onclick = () => { onPick(k); [...grid.children].forEach(c => c.classList.toggle("on", c === b)); };
    grid.append(b);
  });
  return grid;
}

async function tabUsers(box) {
  const { data, error } = await db.from("profiles").select("id, username, role, avatar, xp, banned_until, created_at, avatar_color, avatar_fx").order("username");
  if (error) return say(error.message);
  const admin = ME.role === "admin", st = { q: "", sort: "name", group: true }, cmap = {};
  if (admin) { const { data: cs } = await db.rpc("admin_contacts"); (cs || []).forEach(c => cmap[c.id] = c); }
  const banned = p => p.banned_until && new Date(p.banned_until) > Date.now();
  const key = p => banned(p) ? "gesperrt" : p.role;
  const act = async (promise, ok) => { const { error } = await promise; say(error ? error.message : ok); tabUsers(box); };
  const closeMenu = () => document.querySelectorAll(".umenu").forEach(m => m.remove());

  const openMenu = (p, anchor) => {
    closeMenu();
    const team = p.role === "admin" || p.role === "moderator", self = p.id === ME.id;
    const m = h("div", "umenu");
    const item = (t, fn) => m.append(btn(t, () => { closeMenu(); fn(); }, "ghost sm"));
    item("Name und Icon ändern", () => {
      let name = p.username, av = p.avatar;
      dlg("Name und Icon", h("div", "", field("Benutzername", input(name, v => name = v)), avatarGrid(av, k => av = k)),
        async () => { const { error } = await db.rpc("admin_update_profile", { p_user: p.id, p_username: name, p_avatar: av || "" }); say(error ? error.message : "Profil geändert."); if (error) return false; tabUsers(box); });
    });
    if (admin) item("Kontaktdaten", () => {
      const c = cmap[p.id] || {}; let ph = c.phone || "", em = c.email || "";
      dlg("Kontakt von " + p.username, h("div", "", field("WhatsApp-Nummer", input(ph, v => ph = v)), field("E-Mail", input(em, v => em = v))),
        async () => { const { error } = await db.rpc("admin_set_contact", { p_user: p.id, p_phone: ph, p_email: em }); say(error ? error.message : "Kontakt gespeichert."); if (error) return false; tabUsers(box); });
    });
    if (!self && (admin || !team)) {
      if (admin) {
        item("Rolle ändern", () => { let r = p.role; dlg("Rolle von " + p.username, field("Rolle", select(Object.entries(RANK), r, v => r = v)),
          async () => { const { error } = await db.rpc("set_role", { p_user: p.id, p_role: r }); say(error ? error.message : "Rolle geändert."); if (error) return false; tabUsers(box); }); });
        item("XP bearbeiten", () => { let x = p.xp; dlg("XP von " + p.username, field("XP", input(x, v => x = v, "number")),
          async () => { const { error } = await db.rpc("set_xp", { p_user: p.id, p_xp: Math.max(0, Math.round(+x || 0)) }); say(error ? error.message : "XP gespeichert."); if (error) return false; tabUsers(box); }); });
      }
      if (p.role !== "admin") {
        [1, 7, 30].forEach(d => item(d + (d === 1 ? " Tag" : " Tage") + " sperren", () => act(db.rpc("ban_user", { p_user: p.id, p_days: d }), p.username + " ist gesperrt.")));
        if (banned(p)) item("Sperre aufheben", () => act(db.rpc("ban_user", { p_user: p.id, p_days: 0 }), "Sperre aufgehoben."));
      }
      if (admin) item("Konto löschen", () => { if (confirm("Konto von " + p.username + " samt Antworten endgültig löschen?")) act(db.rpc("delete_user", { p_user: p.id }), "Konto gelöscht."); });
    }
    document.body.append(m);
    const r = anchor.getBoundingClientRect();
    m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + "px";
    m.style.left = Math.max(8, r.right - m.offsetWidth) + "px";
  };

  const row = p => {
    const av = h("div", "mini"); setAvatar(av, p.avatar, p.username, p.avatar_color, p.avatar_fx);
    const menu = btn("⋯", e => { e.stopPropagation(); openMenu(p, menu); }, "ghost sm");
    return h("li", "arow urow", av, h("span", "", p.username, ...(banned(p) ? [h("small", "ban", " gesperrt bis " + new Date(p.banned_until).toLocaleDateString("de-DE"))] : []), ...(cmap[p.id] ? [h("small", "contact", [cmap[p.id].phone, cmap[p.id].email].filter(Boolean).join(" · "))] : [])),
      h("small", "pill", RANK[p.role]), h("small", "muted", p.xp + " XP"), h("small", "muted", new Date(p.created_at).toLocaleDateString("de-DE")), menu);
  };
  const out = h("div");
  const paint = () => {
    const rows = data.filter(p => p.username.toLowerCase().includes(st.q.toLowerCase()));
    const cmp = { name: (a, b) => a.username.localeCompare(b.username), neu: (a, b) => new Date(b.created_at) - new Date(a.created_at), alt: (a, b) => new Date(a.created_at) - new Date(b.created_at), xp: (a, b) => b.xp - a.xp }[st.sort];
    rows.sort(cmp);
    out.replaceChildren(...(st.group
      ? GROUP_ORDER.flatMap(([k, label]) => { const g = rows.filter(p => key(p) === k); return g.length ? [h("h4", "grp", label + " · " + g.length), h("ul", "", ...g.map(row))] : []; })
      : [h("ul", "", ...rows.map(row))]));
  };
  const chip = (t, n) => h("div", "chip", h("b", "", String(n)), t);
  box.replaceChildren(h("div", "chips", chip("Gesamt", data.length), chip("Neulinge", data.filter(p => p.role === "neuling" && !banned(p)).length), chip("Gesperrt", data.filter(banned).length)),
    h("div", "toolbar", input("", v => { st.q = v; paint(); }), select([["name", "Name A–Z"], ["neu", "Neueste zuerst"], ["alt", "Älteste zuerst"], ["xp", "Meiste XP"]], "name", v => { st.sort = v; paint(); }),
      check("Nach Rolle gruppieren", true, v => { st.group = v; paint(); })), out);
  box.querySelector(".toolbar input").placeholder = "Suchen …";
  paint();
}
document.addEventListener("click", () => document.querySelectorAll(".umenu").forEach(m => m.remove()));
