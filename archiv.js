// Archiv im Server-Design: Server (Kategorien) mit Modulen (Themenseiten)
// Archiv als Server-Wissensbank: Suche, Filter, Tags, Kapazitäts-Racks
function blockText(blocks) {
  const out = [], push = v => { if (typeof v === "string" && v.trim()) out.push(v); };
  (Array.isArray(blocks) ? blocks : []).forEach(b => {
    ["text", "title", "sub", "source", "desc", "term", "def", "label", "value", "btnText"].forEach(k => push(b[k]));
    (b.items || []).forEach(x => ["text", "title", "def", "term", "label", "value", "desc", "cap"].forEach(k => push(x[k])));
    (b.cols || []).forEach(c => { push(c.title); push(c.text); });
    (b.rows || []).forEach(r => r.forEach(c => push(String(c))));
  });
  return out.join(" ");
}
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function mark(text, terms) {
  if (!terms.length || !text) return [text || ""];
  return String(text).split(new RegExp("(" + terms.map(escRe).join("|") + ")", "gi")).map((part, i) => i % 2 ? h("mark", "", part) : part);
}
const logoOk = l => LOGOS.includes(l) ? l : "skripte";

function archivUebersicht() {
  const root = h("div", "arch"), el = shell({ logo: "archiv", title: "Archiv" }, root);
  el.classList.add("wide");
  Promise.all([db.from("archive_servers").select("id, title, description, logo").eq("published", true).order("position"),
    db.from("archive_modules").select("id, server_id, title, summary, logo, tags, blocks, updated_at").eq("published", true).order("position")]).then(([s, m]) => {
    if (s.error || !(s.data || []).length) return root.replaceChildren(h("p", "muted", "Noch keine Server vorhanden."));
    const servers = s.data, mods = (m.data || []).map(x => ({ ...x, tags: x.tags || [], text: blockText(x.blocks), server: servers.find(v => v.id === x.server_id) || {} }));
    mods.forEach(x => x.hay = [x.title, x.summary, x.tags.join(" "), x.server.title, x.text].join(" ").toLowerCase());
    const freq = {}; mods.forEach(x => x.tags.forEach(t => freq[t] = (freq[t] || 0) + 1));
    const topTags = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 18).map(x => x[0]);
    const st = { q: "", srv: new Set(), tag: "", sort: "relevanz" };
    try { const t = sessionStorage.getItem("archTag"); if (t) { st.tag = t; sessionStorage.removeItem("archTag"); } } catch {}
    const inp = h("input"); inp.placeholder = "Archiv durchsuchen: Name, Tag, Kategorie oder Inhalt …"; inp.autocomplete = "off";
    const out = h("div", "archout"), chipsS = h("div", "fchips"), chipsT = h("div", "fchips");
    const onKey = e => { if (!inp.isConnected) return document.removeEventListener("keydown", onKey); if (e.key === "/" && !e.target.matches("input,textarea,select")) { e.preventDefault(); inp.focus(); } };
    document.addEventListener("keydown", onKey);
    const score = (x, terms) => terms.reduce((a, t) => a + (x.title.toLowerCase().includes(t) ? 5 : 0) + (x.tags.some(g => g.toLowerCase().includes(t)) ? 3 : 0) + (x.server.title.toLowerCase().includes(t) ? 2 : 0) + ((x.summary || "").toLowerCase().includes(t) ? 2 : 0) + (x.text.toLowerCase().includes(t) ? 1 : 0), 0);
    const snippet = (x, terms) => { const low = x.text.toLowerCase(), t = terms.find(t => low.includes(t)); if (!t) return null; const i = low.indexOf(t); return [i > 45 ? "… " : "", ...mark(x.text.slice(Math.max(0, i - 45), i + 100), terms), "…"]; };
    const hit = (x, terms) => { const a = link("#/archiv/" + x.id, "", "hit"), sn = terms.length ? snippet(x, terms) : null;
      a.append(svgEl(logoOk(x.logo), "blogo"), h("div", "htxt", h("b", "", ...mark(x.title, terms)), h("small", "", ...mark(x.summary || "", terms)), ...(sn ? [h("p", "snip", ...sn)] : []),
        h("div", "hmeta", h("span", "spill", ...mark(x.server.title || "", terms)), ...x.tags.map(t => h("span", "tagchip" + (t === st.tag ? " on" : ""), ...mark(t, terms))))));
      return a; };
    const rack = (srv, i, list) => {
      const r = h("section", "rack", h("div", "rack-head", h("span", "led"), h("b", "", "SRV-" + String(i + 1).padStart(2, "0")), h("span", "rname", srv.title), h("small", "", list.length + " Module")), h("p", "rdesc", srv.description));
      list.forEach(mm => { const a = link("#/archiv/" + mm.id, "", "blade");
        a.append(h("span", "led"), svgEl(logoOk(mm.logo), "blogo"), h("div", "btxt", h("b", "", mm.title), h("small", "", mm.summary), ...(mm.tags.length ? [h("div", "btags", ...mm.tags.slice(0, 3).map(t => h("i", "", t)))] : []))); r.append(a); });
      if (!list.length) r.append(h("div", "slot"));
      const used = Math.min(100, Math.round((list.length / Math.max(1, mods.length)) * 100));
      r.append(h("div", "rackfoot", h("span", "", "Auslastung"), h("div", "bar", Object.assign(h("i"), { style: "width:" + used + "%" })), h("small", "", used + " %")));
      return r;
    };
    const paint = () => {
      const terms = st.q.toLowerCase().split(/\s+/).filter(Boolean), searching = terms.length || st.tag;
      let list = mods.filter(x => terms.every(t => x.hay.includes(t)) && (!st.srv.size || st.srv.has(x.server_id)) && (!st.tag || x.tags.includes(st.tag)));
      chipsS.querySelectorAll(".fchip").forEach(c => c.classList.toggle("on", st.srv.has(c.dataset.id)));
      chipsT.querySelectorAll(".fchip").forEach(c => c.classList.toggle("on", c.dataset.tag === st.tag));
      if (searching) {
        if (st.sort === "name") list.sort((a, b) => a.title.localeCompare(b.title)); else if (st.sort === "neu") list.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)); else if (terms.length) list.sort((a, b) => score(b, terms) - score(a, terms));
        out.replaceChildren(h("p", "muted rescount", list.length + (list.length === 1 ? " Treffer" : " Treffer") + (st.tag ? " für Tag „" + st.tag + "“" : "")), ...(list.length ? list.map(x => hit(x, terms)) : [h("p", "muted", "Nichts gefunden. Versuche einen anderen Begriff oder setze die Filter zurück.")]));
      } else {
        const shown = servers.filter(v => !st.srv.size || st.srv.has(v.id));
        out.replaceChildren(h("div", "racks", ...shown.map((v, i) => rack(v, servers.indexOf(v), mods.filter(x => x.server_id === v.id)))));
      }
    };
    inp.oninput = () => { st.q = inp.value; paint(); };
    servers.forEach(v => { const c = h("button", "fchip", v.title); c.dataset.id = v.id; c.onclick = () => { st.srv.has(v.id) ? st.srv.delete(v.id) : st.srv.add(v.id); paint(); }; chipsS.append(c); });
    topTags.forEach(t => { const c = h("button", "fchip tg", "#" + t, h("small", "", String(freq[t]))); c.dataset.tag = t; c.onclick = () => { st.tag = st.tag === t ? "" : t; paint(); }; chipsT.append(c); });
    const reset = btn("Filter zurücksetzen", () => { st.q = ""; inp.value = ""; st.srv.clear(); st.tag = ""; paint(); }, "ghost sm");
    root.replaceChildren(h("div", "archstat", h("span", "led"), h("b", "", "ARCHIV ONLINE"), h("span", "", servers.length + " SERVER · " + mods.length + " MODULE · " + Object.keys(freq).length + " TAGS")),
      h("div", "termbar", h("span", "prompt", "›"), inp, h("kbd", "", "/")),
      h("div", "filters", h("div", "frow", h("small", "", "Server"), chipsS), ...(topTags.length ? [h("div", "frow", h("small", "", "Tags"), chipsT)] : []), h("div", "frow", select([["relevanz", "Sortierung: Relevanz"], ["name", "Name A–Z"], ["neu", "Zuletzt geändert"]], "relevanz", v => { st.sort = v; paint(); }), reset)), out);
    paint();
  });
  return el;
}

function archivModul(id) {
  const el = shell({ logo: "archiv", title: "…" });
  db.from("archive_modules").select("title, logo, blocks, tags, server_id, updated_at, archive_servers(title)").eq("id", id).maybeSingle().then(async ({ data }) => {
    if (!data) return el.replaceChildren(pageTitle({ logo: "archiv", title: "Nicht gefunden" }, "h1"), link("#/archiv", "Zum Archiv", "inl"));
    const tags = data.tags || [], rel = tags.length ? ((await db.from("archive_modules").select("id, title, summary, logo").overlaps("tags", tags).neq("id", id).eq("published", true).limit(6)).data || []) : [];
    el.replaceChildren(pageTitle({ logo: logoOk(data.logo), title: data.title }, "h1"),
      h("p", "muted", link("#/archiv", "Archiv", "inl"), data.archive_servers ? " › " + data.archive_servers.title : "", " · geändert am " + new Date(data.updated_at).toLocaleDateString("de-DE")),
      ...(tags.length ? [h("div", "hmeta mtags", ...tags.map(t => { const c = h("button", "tagchip", t); c.onclick = () => { try { sessionStorage.setItem("archTag", t); } catch {} location.hash = "#/archiv"; }; return c; }))] : []),
      ...renderBlocks(data.blocks, id, "#/archiv/"),
      ...(rel.length ? [h("h3", "", "Verwandte Module"), h("div", "archrel", ...rel.map(r => { const a = link("#/archiv/" + r.id, "", "hit"); a.append(svgEl(logoOk(r.logo), "blogo"), h("div", "htxt", h("b", "", r.title), h("small", "", r.summary || ""))); return a; }))] : []));
  });
  return el;
}

async function moveToArchive(slug, after) {
  const [{ data: pg, error }, { data: srv }] = await Promise.all([db.from("site_pages").select("*").eq("slug", slug).single(), db.from("archive_servers").select("id, title").order("position")]);
  if (error) return say(error.message);
  if (!pg.custom) return say("System-Seiten lassen sich nicht ins Archiv verschieben.");
  if (!(srv || []).length) return say("Lege zuerst im Reiter Archiv einen Server an.");
  let sid = srv[0].id, tagText = "", del = true;
  dlg("Ins Archiv verschieben: " + pg.title, h("div", "", field("Server", select(srv.map(x => [x.id, x.title]), sid, v => sid = v)), field("Tags (mit Komma getrennt)", input(tagText, v => tagText = v)), check("Originalseite danach löschen", true, v => del = v)),
    async () => {
      const { count } = await db.from("archive_modules").select("id", { count: "exact", head: true }).eq("server_id", sid);
      const { error } = await db.from("archive_modules").insert({ server_id: sid, title: pg.title, summary: pg.descr || "", logo: pg.logo, blocks: pg.blocks || [], published: pg.published, position: count || 0, tags: tagText.split(",").map(x => x.trim()).filter(Boolean) });
      if (error) { say(error.message); return false; }
      if (del) { const r = await db.from("site_pages").delete().eq("slug", slug); if (r.error) say("Modul angelegt, die Seite konnte nicht gelöscht werden: " + r.error.message); }
      say("Ins Archiv verschoben."); after();
    });
}

// Bausteine-Editor für Module
function blocksUI(obj, quizOpts) {
  if (!Array.isArray(obj.blocks)) obj.blocks = [];
  const list = h("div"), paint = () => list.replaceChildren(...obj.blocks.map(card));
  const card = (b, i) => {
    const c = h("div", "bcard", head(BLOCK_DEF[b.type].name, obj.blocks, i, paint));
    BLOCK_DEF[b.type].f.forEach(([k, lab, kind]) => c.append(field(lab, kind === "area" ? area(b[k], v => b[k] = v) : kind === "quiz" ? select(quizOpts, b[k], v => b[k] = v) : input(b[k], v => b[k] = v, kind))));
    if (BLOCK_DEF[b.type].ui) c.append(BLOCK_DEF[b.type].ui(b));
    return c;
  };
  const typeSel = select(Object.entries(BLOCK_DEF).map(([k, d]) => [k, d.name]), "text", () => {});
  paint();
  return h("div", "", list, h("div", "addrow", typeSel, btn("Baustein hinzufügen", () => {
    const b = { type: typeSel.value }; if (b.type === "spacer") b.size = 24; if (b.type === "quiz" || b.type === "results") b.slug = quizOpts[0] ? quizOpts[0][0] : "";
    if (BLOCK_DEF[b.type].init) Object.assign(b, BLOCK_DEF[b.type].init());
    obj.blocks.push(b); paint();
  }, "ghost")));
}

async function tabArchiv(box) {
  const [rs, rm] = await Promise.all([db.from("archive_servers").select("*").order("position"), db.from("archive_modules").select("id, server_id, title, published").order("position")]);
  if (rs.error) return say(rs.error.message);
  const servers = rs.data, mods = rm.data || [], admin = ME.role === "admin";
  const renumber = async (table, rows) => { await Promise.all(rows.map((r, i) => db.from(table).update({ position: i }).eq("id", r.id))); adminOpen(); };
  const rows = servers.map((s, si) => {
    const ms = mods.filter(m => m.server_id === s.id);
    return h("div", "bcard", h("div", "bhead", h("b", "", "SRV-" + String(si + 1).padStart(2, "0") + " · " + s.title + (s.published ? "" : " (Entwurf)")),
      h("span", "", ...(admin ? [btn("↑", () => { move(servers, si, -1); renumber("archive_servers", servers); }, "ghost sm"), btn("↓", () => { move(servers, si, 1); renumber("archive_servers", servers); }, "ghost sm"),
        btn("Bearbeiten", () => editServer(box, s), "sm"),
        btn("Löschen", async () => { if (!confirm("Server samt allen Modulen löschen?")) return; const { error } = await db.from("archive_servers").delete().eq("id", s.id); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : []))),
      h("ul", "", ...ms.map((m, mi) => h("li", "arow", h("span", "", m.title + (m.published ? "" : " (Entwurf)")),
        btn("↑", () => { move(ms, mi, -1); renumber("archive_modules", ms); }, "ghost sm"), btn("↓", () => { move(ms, mi, 1); renumber("archive_modules", ms); }, "ghost sm"),
        btn("Bearbeiten", () => editModule(box, m.id), "sm"), link("#/archiv/" + m.id, "Öffnen", "inl"),
        btn("Löschen", async () => { if (!confirm("Modul „" + m.title + "“ löschen?")) return; const { error } = await db.from("archive_modules").delete().eq("id", m.id); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")))),
      btn("+ Modul", async () => {
        const { data, error } = await db.from("archive_modules").insert({ server_id: s.id, title: "Neues Modul", position: ms.length, published: false }).select("id").single();
        if (error) return say(error.message); editModule(box, data.id);
      }, "ghost sm"));
  });
  const ti = h("input");
  box.replaceChildren(...rows, ...(admin ? [h("h3", "", "Neuer Server"), field("Titel", ti), btn("Anlegen", async () => {
    const t = ti.value.trim(); if (!t) return;
    const { error } = await db.from("archive_servers").insert({ title: t, position: servers.length, published: false });
    say(error ? error.message : "Server angelegt (noch Entwurf)."); adminOpen();
  })] : []));
}

function editServer(box, s) {
  box.replaceChildren(btn("← Zurück", adminOpen, "ghost"), h("h3", "", "Server"),
    field("Titel", input(s.title, v => s.title = v)), field("Beschreibung", input(s.description, v => s.description = v)),
    field("Symbol", select(LOGOS.map(l => [l, l]), s.logo, v => s.logo = v)), check("Veröffentlicht", s.published, v => s.published = v),
    btn("Speichern", async () => {
      const { error } = await db.from("archive_servers").update({ title: s.title, description: s.description, logo: s.logo, published: s.published }).eq("id", s.id);
      say(error ? error.message : "Server gespeichert.");
    }));
}

async function editModule(box, id) {
  const [{ data: m, error }, { data: srv }, { data: qz }] = await Promise.all([db.from("archive_modules").select("*").eq("id", id).single(),
    db.from("archive_servers").select("id, title").order("position"), db.from("quizzes").select("slug, title")]);
  if (error) return say(error.message);
  let tagText = (m.tags || []).join(", ");
  box.replaceChildren(btn("← Zurück", adminOpen, "ghost"), link("#/archiv/" + id, "Vorschau", "inl"), h("h3", "", "Modul"),
    field("Titel", input(m.title, v => m.title = v)), field("Kurzbeschreibung", input(m.summary, v => m.summary = v)),
    field("Server", select((srv || []).map(x => [x.id, x.title]), m.server_id, v => m.server_id = v)), field("Tags (mit Komma getrennt)", input(tagText, v => tagText = v)),
    field("Symbol", select(LOGOS.map(l => [l, l]), m.logo, v => m.logo = v)), check("Veröffentlicht", m.published, v => m.published = v),
    h("h3", "", "Inhalte"), blocksUI(m, (qz || []).map(z => [z.slug, z.title])),
    btn("Speichern", async () => {
      const { error } = await db.from("archive_modules").update({ title: m.title, summary: m.summary, server_id: m.server_id, logo: m.logo, published: m.published, blocks: m.blocks, tags: tagText.split(",").map(x => x.trim()).filter(Boolean), updated_at: new Date().toISOString() }).eq("id", id);
      say(error ? error.message : "Modul gespeichert.");
    }));
}
