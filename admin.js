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
  await loadSections();
  const tabs = [["codes", "Codes"], ["users", "Nutzer"], ["pages", "Seiten"], ["skripte", "Skripte"], ["quiz", "Quizze"], ["archiv", "Archiv"], ["karten", "Karten"]];
  if (ME.role === "admin") tabs.push(["bereiche", "Bereiche"], ["shop", "Shop"]);
  document.getElementById("atabs").replaceChildren(...tabs.map(([k, t]) => btn(t, () => { aTab = k; adminOpen(); }, k === aTab ? "on" : "")));
  const box = document.getElementById("acontent");
  box.replaceChildren(h("p", "muted", "Lädt …"));
  ({ codes: tabCodes, pages: tabPages, skripte: tabSkripte, quiz: tabQuiz, archiv: tabArchiv, karten: tabKarten, shop: tabShop, bereiche: tabBereiche, users: tabUsers })[aTab](box);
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

function groupInput(value, sugg, onSave) {
  const wrap = h("div", "ginput"), i = h("input"), pop = h("div", "gpop");
  i.value = value || ""; i.placeholder = "Gruppe"; i.maxLength = 40; pop.hidden = true;
  const fill = () => { pop.replaceChildren(...sugg().filter(s => s !== i.value.trim()).map(s => { const b = h("button", "ghost sm", s); b.onmousedown = e => { e.preventDefault(); i.value = s; pop.hidden = true; onSave(s); }; return b; })); pop.hidden = !pop.children.length; };
  i.onfocus = fill; i.oninput = fill;
  i.onblur = () => { pop.hidden = true; if (i.value.trim() !== (value || "")) onSave(i.value.trim()); };
  i.onkeydown = e => { if (e.key === "Enter") i.blur(); };
  wrap.append(i, pop);
  return wrap;
}

async function tabBereiche(box) {
  const [{ data, error }, { data: pg }] = await Promise.all([db.from("site_sections").select("id, name, position, published").order("position"), db.from("site_pages").select("grp")]);
  if (error) return say(error.message);
  const count = n => (pg || []).filter(p => p.grp === n).length, nn = h("input");
  const renumber = async () => { await Promise.all(data.map((s, i) => db.from("site_sections").update({ position: i }).eq("id", s.id))); adminOpen(); };
  box.replaceChildren(h("ul", "", ...data.map((s, i) => h("li", "arow", h("span", "", s.name + (s.published ? "" : " (ausgeblendet)")), h("small", "muted", count(s.name) + " Seiten"),
    btn("↑", () => { move(data, i, -1); renumber(); }, "ghost sm"), btn("↓", () => { move(data, i, 1); renumber(); }, "ghost sm"),
    btn("Umbenennen", () => { let name = s.name; dlg("Bereich umbenennen", field("Name", input(name, v => name = v)), async () => { const { error } = await db.rpc("rename_section", { p_old: s.name, p_new: name }); say(error ? error.message : "Bereich umbenannt."); if (error) return false; adminOpen(); }); }, "sm"),
    btn(s.published ? "Ausblenden" : "Einblenden", async () => { const { error } = await db.from("site_sections").update({ published: !s.published }).eq("id", s.id); say(error ? error.message : "Gespeichert."); adminOpen(); }, "ghost sm"),
    btn("Löschen", async () => {
      if (count(s.name)) return say("Dieser Bereich enthält noch " + count(s.name) + " Seiten. Verschiebe sie zuerst in einen anderen Bereich.");
      if (!confirm("Bereich „" + s.name + "“ löschen?")) return;
      const { error } = await db.from("site_sections").delete().eq("id", s.id); say(error ? error.message : "Gelöscht."); adminOpen();
    }, "ghost sm")))),
    h("h3", "", "Neuer Bereich"), field("Name", nn), btn("Anlegen", async () => {
      const n = nn.value.trim(); if (!n) return;
      const { error } = await db.from("site_sections").insert({ name: n, position: data.length }); say(error ? (error.code === "23505" ? "Diesen Bereich gibt es schon." : error.message) : "Bereich angelegt."); adminOpen();
    }));
}

async function tabPages(box) {
  const [r1, r2] = await Promise.all([
    db.from("site_pages").select("slug, title, grp, stack, position, published, custom, route").neq("slug", "ideen").order("position"),
    db.from("page_editors").select("page_slug, user_id")]);
  if (r1.error) return say(r1.error.message);
  const pages = r1.data, admin = ME.role === "admin";
  const mine = new Set((r2.data || []).filter(e => e.user_id === ME.id).map(e => e.page_slug));
  const groups = [...GROUPS, ...new Set(pages.map(p => p.grp).filter(g => g && !GROUPS.includes(g)))];
  const renumber = async list => { await Promise.all(list.map((p, i) => db.from("site_pages").update({ position: i }).eq("slug", p.slug))); adminOpen(); };
  const out = groups.flatMap(g => {
    const list = pages.filter(p => p.grp === g);
    const stacks = () => [...new Set(list.map(x => x.stack).filter(Boolean))].sort();
    const setStack = async (p, name) => {
      name = name || null;
      if (name && pages.filter(x => x.grp === p.grp && x.stack === name && x.slug !== p.slug).length >= 4) { say("Eine Gruppe kann höchstens 4 Kacheln enthalten."); return adminOpen(); }
      const { error } = await db.from("site_pages").update({ stack: name }).eq("slug", p.slug);
      say(error ? error.message : name ? "Gruppe gesetzt." : "Gruppe entfernt."); adminOpen();
    };
    return list.length ? [h("h4", "grp", g), h("ul", "", ...list.map((p, i) => h("li", "arow", h("span", "", p.title + (p.published ? "" : " (Entwurf)")),
      ...(admin || mine.has(p.slug) ? [groupInput(p.stack, stacks, v => setStack(p, v))] : [h("small", "muted", p.stack || "")]),
      ...(admin ? [btn("↑", () => { move(list, i, -1); renumber(list); }, "ghost sm"), btn("↓", () => { move(list, i, 1); renumber(list); }, "ghost sm")] : []),
      ...(admin || mine.has(p.slug) ? [btn("Bearbeiten", () => editPage(box, p.slug), "sm")] : []),
      link(p.route || "#/c/" + p.slug, "Öffnen", "inl"),
      ...(admin && p.custom ? [btn("Löschen", async () => { if (!confirm("Seite „" + p.title + "“ wirklich löschen?")) return; const { error } = await db.from("site_pages").delete().eq("slug", p.slug); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : []))))] : [];
  });
  const ti = h("input");
  box.replaceChildren(...out, ...(admin ? [h("h3", "", "Neue Seite"), field("Titel", ti), btn("Anlegen", async () => {
    const t = ti.value.trim(); if (!t) return;
    let slug = slugify(t); if (pages.some(p => p.slug === slug)) slug += "-" + Date.now().toString(36).slice(-4);
    const { error } = await db.from("site_pages").insert({ slug, title: t, grp: "Community", position: pages.length, custom: true, published: false });
    say(error ? error.message : "Seite angelegt (noch Entwurf)."); if (!error) editPage(box, slug);
  })] : []));
}

async function editPage(box, slug) {
  const [{ data: pg, error }, { data: qz }, { data: st }] = await Promise.all([db.from("site_pages").select("*").eq("slug", slug).single(),
    db.from("quizzes").select("slug, title"), db.from("site_pages").select("stack, grp")]);
  if (error) return say(error.message);
  if (!Array.isArray(pg.blocks)) pg.blocks = [];
  let stackText = pg.stack || "";
  const quizOpts = (qz || []).map(z => [z.slug, z.title]);
  const sugg = () => [...new Set((st || []).filter(x => x.grp === pg.grp).map(x => x.stack).filter(Boolean))].sort(), stackIn = groupInput(stackText, sugg, v => stackText = v);
  let editors = [];
  if (ME.role === "admin") {
    const mods = (await db.from("profiles").select("id, username").eq("role", "moderator")).data || [];
    const eds = new Set(((await db.from("page_editors").select("user_id").eq("page_slug", slug)).data || []).map(e => e.user_id));
    editors = [h("h3", "", "Moderatoren mit Bearbeitungsrecht"), mods.length ? h("div", "", ...mods.map(m => check(m.username, eds.has(m.id), async on => {
      const { error } = on ? await db.from("page_editors").insert({ page_slug: slug, user_id: m.id }) : await db.from("page_editors").delete().eq("page_slug", slug).eq("user_id", m.id);
      say(error ? error.message : "Berechtigung gespeichert.");
    }))) : h("p", "muted", "Es gibt noch keine Moderatoren (Rolle im Reiter Nutzer vergeben).")];
  }
  box.replaceChildren(btn("← Alle Seiten", adminOpen, "ghost"), link(pg.route || "#/c/" + slug, "Vorschau", "inl"),
    h("h3", "", "Kachel"), field("Titel", input(pg.title, v => pg.title = v)), field("Kurzbeschreibung", input(pg.descr, v => pg.descr = v)),
    field("Symbol", select(LOGOS.map(l => [l, l]), pg.logo, v => pg.logo = v)),
    field("Bereich im Verzeichnis", select(GROUPS.map(g => [g, g]), pg.grp, v => pg.grp = v)),
    field("Gruppe (leer lassen für eine einzelne Kachel)", stackIn),
    check("Veröffentlicht (sonst Entwurf)", pg.published, v => pg.published = v), ...editors,
    ...(pg.custom ? [h("h3", "", "Inhalte"), blocksUI(pg, quizOpts)] : [h("p", "muted", "Das ist eine System-Seite, nur die Kachel ist bearbeitbar.")]),
    btn("Speichern", async () => {
      const stack = stackText.trim() || null;
      if (stack) {
        const { count } = await db.from("site_pages").select("slug", { count: "exact", head: true }).eq("grp", pg.grp).eq("stack", stack).neq("slug", slug);
        if ((count || 0) >= 4) return say("Eine Gruppe kann höchstens 4 Kacheln enthalten.");
      }
      const upd = { title: pg.title, descr: pg.descr, logo: pg.logo, grp: pg.grp, stack, published: pg.published };
      if (pg.custom) upd.blocks = pg.blocks;
      const { error } = await db.from("site_pages").update(upd).eq("slug", slug);
      say(error ? error.message : "Seite gespeichert.");
    }));
}

async function tabQuiz(box) {
  const { data, error } = await db.from("quizzes").select("slug, title, position").order("position").order("title");
  if (error) return say(error.message);
  const ns = h("input"), nt = h("input");
  const reorder = async () => { const { error } = await db.rpc("reorder_quizzes", { p_slugs: data.map(z => z.slug) }); if (error) say(error.message); adminOpen(); };
  box.replaceChildren(h("ul", "", ...data.map((z, k) => h("li", "arow", h("span", "", z.title), h("small", "muted", z.slug),
    btn("↑", () => { move(data, k, -1); reorder(); }, "ghost sm"), btn("↓", () => { move(data, k, 1); reorder(); }, "ghost sm"),
    btn("Bearbeiten", () => editQuiz(box, z.slug, false), "sm"), link("#/quiz/" + z.slug, "Spielen", "inl"), link("#/quiz/" + z.slug + "/ergebnis", "Ergebnisse", "inl"),
    ...(ME.role === "admin" ? [btn("Löschen", async () => { if (!confirm("Quiz samt Antworten löschen?")) return; const { error } = await db.rpc("delete_quiz", { p_slug: z.slug }); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : [])))),
    h("h3", "", "Neues Quiz"), field("Kurzname (a-z, 0-9, Bindestrich)", ns), field("Titel", nt),
    btn("Anlegen", () => { if (!ns.value || !nt.value) return say("Kurzname und Titel angeben."); editQuiz(box, ns.value.trim(), true, nt.value.trim()); }));
}

async function editQuiz(box, slug, isNew, newTitle, mine) {
  let title = newTitle || "", Q = [];
  if (!isNew) {
    const [{ data: z }, { data: qs, error }] = await Promise.all([db.from("quizzes").select("title").eq("slug", slug).single(),
      db.from("quiz_questions").select("id, q, options, correct, explanation").eq("quiz_slug", slug).order("position")]);
    if (error) return say(error.message);
    title = z.title; Q = qs;
  } else Q = [{ q: "", options: ["", "", "", ""], correct: 0, explanation: "" }];
  const list = h("div"), paint = () => list.replaceChildren(...Q.map(card));
  const card = (q, qi) => {
    const c = h("div", "bcard", head("Frage " + (qi + 1), Q, qi, paint), field("Frage", input(q.q, v => q.q = v)));
    q.options.forEach((o, k) => {
      const r = h("input"); r.type = "radio"; r.name = "c" + qi; r.checked = q.correct === k; r.title = "richtige Antwort"; r.onchange = () => q.correct = k;
      c.append(h("div", "orow", r, input(o, v => q.options[k] = v), q.options.length > 2 ? btn("✕", () => { q.options.splice(k, 1); q.correct = q.correct === k ? 0 : q.correct > k ? q.correct - 1 : q.correct; paint(); }, "ghost sm") : ""));
    });
    c.append(btn("+ Antwort", () => { if (q.options.length < 6) { q.options.push(""); paint(); } }, "ghost sm"), field("Erklärung (nach der Antwort sichtbar)", input(q.explanation, v => q.explanation = v)));
    return c;
  };
  paint();
  box.replaceChildren(btn("← Zurück", mine ? loadCenter : adminOpen, "ghost"), h("h3", "", mine ? "" : slug), field("Titel", input(title, v => title = v)),
    list,
    btn("+ Frage", () => { Q.push({ q: "", options: ["", "", "", ""], correct: 0, explanation: "" }); paint(); }, "ghost"),
    btn("Speichern", async () => {
      if (Q.some(x => !x.q.trim() || x.options.some(o => !o.trim()))) return say("Alle Fragen und Antworten müssen ausgefüllt sein.");
      const { data: ns, error } = await db.rpc(mine ? "save_my_quiz" : "save_quiz", { p_slug: slug, p_title: title, p_questions: Q.map(x => ({ id: x.id || "", q: x.q.trim(), options: x.options.map(o => o.trim()), correct: x.correct, explanation: x.explanation || "" })) });
      say(error ? error.message : "Quiz gespeichert."); if (!error && isNew) editQuiz(box, (typeof ns === "string" && ns) || slug, false, "", mine);
    }));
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
  const { data, error } = await db.from("profiles").select("id, username, role, avatar, xp, banned_until, created_at, avatar_color, avatar_fx, points").order("username");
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
        item("Punkte bearbeiten", () => { let x = p.points || 0; dlg("Punkte von " + p.username, field("Punkte", input(x, v => x = v, "number")),
          async () => { const { error } = await db.rpc("admin_set_points", { p_user: p.id, p_points: Math.max(0, Math.round(+x || 0)) }); say(error ? error.message : "Punkte gespeichert."); if (error) return false; tabUsers(box); }); });
        item("Booster-Pack schenken", () => { let k = "basic", q = 1; dlg("Pack für " + p.username, h("div", "", field("Pack", select(Object.entries(PACKNAMES), k, v => k = v)), field("Anzahl (1 bis 20)", input(q, v => q = v, "number"))),
          async () => { const { error } = await db.rpc("admin_grant_pack", { p_user: p.id, p_kind: k, p_qty: Math.round(+q || 1) }); say(error ? error.message : "Pack verschenkt."); if (error) return false; }); });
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
