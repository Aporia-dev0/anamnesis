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
  const tabs = [["codes", "Codes"], ["pages", "Seiten"], ["quiz", "Quizze"]];
  if (window.ME.role === "admin") tabs.push(["users", "Nutzer"]);
  document.getElementById("atabs").replaceChildren(...tabs.map(([k, t]) => btn(t, () => { aTab = k; adminOpen(); }, k === aTab ? "on" : "")));
  const box = document.getElementById("acontent");
  box.replaceChildren(h("p", "muted", "Lädt …"));
  ({ codes: tabCodes, pages: tabPages, quiz: tabQuiz, users: tabUsers })[aTab](box);
}

async function tabCodes(box) {
  const list = h("ul");
  const load = async () => {
    const { data, error } = await db.from("invite_codes").select("code").is("used_by", null);
    if (error) return say(error.message);
    list.replaceChildren(...data.map(r => h("li", "", r.code)));
  };
  box.replaceChildren(h("p", "muted", "Jeder Code gilt für genau eine Person."),
    btn("Code erzeugen", async () => { const { error } = await db.rpc("create_code"); say(error ? error.message : "Neuer Code erzeugt."); load(); }), list);
  load();
}

async function tabPages(box) {
  const [r1, r2] = await Promise.all([
    db.from("site_pages").select("slug, title, grp, published").eq("custom", true).order("position"),
    db.from("page_editors").select("page_slug, user_id")]);
  if (r1.error) return say(r1.error.message);
  const pages = r1.data, admin = ME.role === "admin";
  const mine = new Set((r2.data || []).filter(e => e.user_id === ME.id).map(e => e.page_slug));
  const renumber = async () => { await Promise.all(pages.map((p, i) => db.from("site_pages").update({ position: i }).eq("slug", p.slug))); adminOpen(); };
  const rows = pages.map((p, i) => h("li", "arow", h("span", "", p.title + (p.published ? "" : " (Entwurf)")), h("small", "muted", p.grp),
    ...(admin ? [btn("↑", () => { move(pages, i, -1); renumber(); }, "ghost sm"), btn("↓", () => { move(pages, i, 1); renumber(); }, "ghost sm")] : []),
    ...(admin || mine.has(p.slug) ? [btn("Bearbeiten", () => editPage(box, p.slug), "sm")] : []),
    link("#/c/" + p.slug, "Öffnen", "inl"),
    ...(admin ? [btn("Löschen", async () => { if (!confirm("Seite „" + p.title + "“ wirklich löschen?")) return; const { error } = await db.from("site_pages").delete().eq("slug", p.slug); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : [])));
  const ti = h("input");
  box.replaceChildren(pages.length ? h("ul", "", ...rows) : h("p", "muted", admin ? "Noch keine eigenen Seiten." : "Dir wurde noch keine Seite zugewiesen."),
    ...(admin ? [h("h3", "", "Neue Seite"), field("Titel", ti), btn("Anlegen", async () => {
      const t = ti.value.trim(); if (!t) return;
      let slug = slugify(t); if (pages.some(p => p.slug === slug)) slug += "-" + Date.now().toString(36).slice(-4);
      const { error } = await db.from("site_pages").insert({ slug, title: t, position: pages.length, custom: true, published: false });
      say(error ? error.message : "Seite angelegt (noch Entwurf)."); if (!error) editPage(box, slug);
    })] : []));
}

async function editPage(box, slug) {
  const [{ data: pg, error }, { data: qz }] = await Promise.all([db.from("site_pages").select("*").eq("slug", slug).single(), db.from("quizzes").select("slug, title")]);
  if (error) return say(error.message);
  if (!Array.isArray(pg.blocks)) pg.blocks = [];
  const quizOpts = (qz || []).map(z => [z.slug, z.title]);
  const list = h("div"), paint = () => list.replaceChildren(...pg.blocks.map(card));
  const card = (b, i) => {
    const c = h("div", "bcard", head(BLOCK_DEF[b.type].name, pg.blocks, i, paint));
    BLOCK_DEF[b.type].f.forEach(([k, lab, kind]) => c.append(field(lab, kind === "area" ? area(b[k], v => b[k] = v) : kind === "quiz" ? select(quizOpts, b[k], v => b[k] = v) : input(b[k], v => b[k] = v, kind))));
    return c;
  };
  paint();
  let editors = [];
  if (ME.role === "admin") {
    const mods = (await db.from("profiles").select("id, username").eq("role", "moderator")).data || [];
    const eds = new Set(((await db.from("page_editors").select("user_id").eq("page_slug", slug)).data || []).map(e => e.user_id));
    editors = [h("h3", "", "Moderatoren mit Bearbeitungsrecht"), mods.length ? h("div", "", ...mods.map(m => check(m.username, eds.has(m.id), async on => {
      const { error } = on ? await db.from("page_editors").insert({ page_slug: slug, user_id: m.id }) : await db.from("page_editors").delete().eq("page_slug", slug).eq("user_id", m.id);
      say(error ? error.message : "Berechtigung gespeichert.");
    }))) : h("p", "muted", "Es gibt noch keine Moderatoren (Rolle im Reiter Nutzer vergeben).")];
  }
  const typeSel = select(Object.entries(BLOCK_DEF).map(([k, d]) => [k, d.name]), "heading", () => {});
  box.replaceChildren(btn("← Alle Seiten", adminOpen, "ghost"), link("#/c/" + slug, "Vorschau", "inl"),
    h("h3", "", "Seite"), field("Titel", input(pg.title, v => pg.title = v)),
    field("Symbol", select(LOGOS.map(l => [l, l]), pg.logo, v => pg.logo = v)),
    field("Bereich im Verzeichnis", select(GROUPS.map(g => [g, g]), pg.grp, v => pg.grp = v)),
    check("Veröffentlicht (sonst Entwurf)", pg.published, v => pg.published = v), ...editors,
    h("h3", "", "Inhalte"), list,
    h("div", "addrow", typeSel, btn("Baustein hinzufügen", () => {
      const b = { type: typeSel.value }; if (b.type === "spacer") b.size = 24; if (b.type === "quiz" || b.type === "results") b.slug = quizOpts[0] ? quizOpts[0][0] : "";
      pg.blocks.push(b); paint();
    }, "ghost")),
    btn("Speichern", async () => {
      const { error } = await db.from("site_pages").update({ title: pg.title, logo: pg.logo, grp: pg.grp, published: pg.published, blocks: pg.blocks }).eq("slug", slug);
      say(error ? error.message : "Seite gespeichert.");
    }));
}

async function tabQuiz(box) {
  const { data, error } = await db.from("quizzes").select("slug, title").order("title");
  if (error) return say(error.message);
  const ns = h("input"), nt = h("input");
  box.replaceChildren(h("ul", "", ...data.map(z => h("li", "arow", h("span", "", z.title), h("small", "muted", z.slug),
    btn("Bearbeiten", () => editQuiz(box, z.slug, false), "sm"), link("#/quiz/" + z.slug, "Spielen", "inl"), link("#/quiz/" + z.slug + "/ergebnis", "Ergebnisse", "inl"),
    ...(ME.role === "admin" ? [btn("Löschen", async () => { if (!confirm("Quiz samt Antworten löschen?")) return; const { error } = await db.rpc("delete_quiz", { p_slug: z.slug }); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : [])))),
    h("h3", "", "Neues Quiz"), field("Kurzname (a-z, 0-9, Bindestrich)", ns), field("Titel", nt),
    btn("Anlegen", () => { if (!ns.value || !nt.value) return say("Kurzname und Titel angeben."); editQuiz(box, ns.value.trim(), true, nt.value.trim()); }));
}

async function editQuiz(box, slug, isNew, newTitle) {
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
  box.replaceChildren(btn("← Alle Quizze", adminOpen, "ghost"), h("h3", "", slug), field("Titel", input(title, v => title = v)),
    h("p", "muted", "Der Punkt links markiert die richtige Antwort."), list,
    btn("+ Frage", () => { Q.push({ q: "", options: ["", "", "", ""], correct: 0, explanation: "" }); paint(); }, "ghost"),
    btn("Speichern", async () => {
      if (Q.some(x => !x.q.trim() || x.options.some(o => !o.trim()))) return say("Alle Fragen und Antworten müssen ausgefüllt sein.");
      const { error } = await db.rpc("save_quiz", { p_slug: slug, p_title: title, p_questions: Q.map(x => ({ id: x.id || "", q: x.q.trim(), options: x.options.map(o => o.trim()), correct: x.correct, explanation: x.explanation || "" })) });
      say(error ? error.message : "Quiz gespeichert."); if (!error && isNew) editQuiz(box, slug, false);
    }));
}

async function tabUsers(box) {
  const { data, error } = await db.from("profiles").select("id, username, role, avatar").order("username");
  if (error) return say(error.message);
  box.replaceChildren(h("ul", "", ...data.map(p => {
    const av = h("div", "mini"); setAvatar(av, p.avatar, p.username);
    const s = select(Object.entries(RANK), p.role, async v => { const { error } = await db.rpc("set_role", { p_user: p.id, p_role: v }); say(error ? error.message : p.username + " ist jetzt " + RANK[v] + "."); });
    s.disabled = p.id === ME.id;
    return h("li", "arow", av, h("span", "", p.username), s);
  })));
}
