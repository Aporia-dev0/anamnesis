// Skripte aus der Datenbank: Hängeregister, Abschnittsseiten, Admin-Editor
function skripteUebersicht() {
  const cab = h("div", "cabinet"), el = shell({ logo: "skripte", title: "Skripte" }, cab);
  Promise.all([db.from("scripts").select("id, slug, title").eq("published", true).order("position"), db.from("script_sections").select("script_id, slug, title, position").order("position")]).then(([s, sec]) => {
    if (s.error || !(s.data || []).length) return cab.replaceChildren(h("p", "muted", "Noch keine Skripte vorhanden."));
    cab.replaceChildren(...s.data.map((S, i) => {
      const reg = h("div", "reg", h("div", "tab", S.title), h("div", "wrap", h("div", "", h("ol", "", ...(sec.data || []).filter(x => x.script_id === S.id)
        .map(x => h("li", "", link("#/p/" + S.slug + "/skript/" + x.slug, x.title)))))));
      reg.style.setProperty("--i", i % 4);
      reg.tabIndex = 0;
      reg.onclick = e => { if (!e.target.closest("a")) reg.classList.toggle("open"); };
      return reg;
    }));
  });
  return el;
}

function skriptSeite(sid, secSlug) {
  const el = shell({ logo: "skripte", title: "…" });
  Promise.all([db.from("scripts").select("id, slug, title").eq("slug", sid).maybeSingle()]).then(async ([{ data: S }]) => {
    if (!S) return el.replaceChildren(pageTitle({ logo: "skripte", title: "Nicht gefunden" }, "h1"), link("#/skripte", "Alle Skripte", "inl"));
    const { data: secs } = await db.from("script_sections").select("slug, title, blocks").eq("script_id", S.id).order("position");
    const list = secs || [], i = Math.max(0, list.findIndex(x => x.slug === secSlug)), sec = list[i];
    if (!sec) return el.replaceChildren(pageTitle({ logo: "skripte", title: S.title }, "h1"), h("p", "muted", "Dieses Skript hat noch keine Abschnitte."), link("#/skripte", "Alle Skripte", "inl"));
    const to = x => "#/p/" + S.slug + "/skript/" + x.slug, nav = h("div", "pn");
    if (i > 0) nav.append(link(to(list[i - 1]), "← " + list[i - 1].title));
    if (i < list.length - 1) nav.append(link(to(list[i + 1]), list[i + 1].title + " →"));
    el.replaceChildren(pageTitle({ logo: "skripte", title: sec.title }, "h1"), h("p", "muted", S.title), ...renderBlocks(sec.blocks, S.slug + "/skript/" + sec.slug, "#/p/"), nav, link("#/skripte", "Alle Skripte", "inl"));
  });
  return el;
}

async function tabSkripte(box) {
  const { data: sc, error } = await db.from("scripts").select("id, slug, title, published").order("position");
  if (error) return say(error.message);
  const admin = ME.role === "admin", ti = h("input");
  const renumber = async () => { await Promise.all(sc.map((s, i) => db.from("scripts").update({ position: i }).eq("id", s.id))); adminOpen(); };
  box.replaceChildren(sc.length ? h("ul", "", ...sc.map((s, k) => h("li", "arow", h("span", "", s.title + (s.published ? "" : " (Entwurf)")),
    ...(admin ? [btn("↑", () => { move(sc, k, -1); renumber(); }, "ghost sm"), btn("↓", () => { move(sc, k, 1); renumber(); }, "ghost sm")] : []),
    btn("Bearbeiten", () => editScript(box, s.id), "sm"), link("#/skripte", "Öffnen", "inl"),
    ...(admin ? [btn("Löschen", async () => { if (!confirm("Skript „" + s.title + "“ samt Abschnitten löschen?")) return; const { error } = await db.from("scripts").delete().eq("id", s.id); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : [])))) : h("p", "muted", "Noch keine Skripte."),
    ...(admin ? [h("h3", "", "Neues Skript"), field("Titel", ti), btn("Anlegen", async () => {
      const t = ti.value.trim(); if (!t) return;
      let slug = slugify(t); if (sc.some(s => s.slug === slug)) slug += "-" + Date.now().toString(36).slice(-4);
      const { data, error } = await db.from("scripts").insert({ slug, title: t, position: sc.length, published: false }).select("id").single();
      if (error) return say(error.message); editScript(box, data.id);
    })] : []));
}

async function editScript(box, id) {
  const [{ data: s, error }, { data: secs }, { data: qz }] = await Promise.all([db.from("scripts").select("*").eq("id", id).single(),
    db.from("script_sections").select("id, slug, title, blocks").eq("script_id", id).order("position"), db.from("quizzes").select("slug, title")]);
  if (error) return say(error.message);
  const admin = ME.role === "admin", sections = secs || [], quizOpts = (qz || []).map(z => [z.slug, z.title]);
  const list = h("div"), paint = () => list.replaceChildren(...sections.map(card));
  const card = (sec, i) => h("div", "bcard", head("Abschnitt " + (i + 1), sections, i, paint), field("Titel", input(sec.title, v => sec.title = v)), blocksUI(sec, quizOpts));
  paint();
  box.replaceChildren(btn("← Zurück", adminOpen, "ghost"), link("#/p/" + s.slug + "/skript/" + ((sections[0] || {}).slug || ""), "Vorschau", "inl"),
    ...(admin ? [h("h3", "", "Skript"), field("Titel", input(s.title, v => s.title = v)), check("Veröffentlicht", s.published, v => s.published = v)] : [h("h3", "", s.title)]),
    h("h3", "", "Abschnitte"), list, btn("+ Abschnitt", () => { sections.push({ title: "", slug: "", blocks: [] }); paint(); }, "ghost"),
    btn("Speichern", async () => {
      if (sections.some(x => !x.title.trim())) return say("Jeder Abschnitt braucht einen Titel.");
      const used = new Set(sections.map(x => x.slug).filter(Boolean));
      sections.forEach(x => { if (!x.slug) { let b = slugify(x.title), n = b, k = 2; while (used.has(n)) n = b + "-" + k++; x.slug = n; used.add(n); } });
      if (admin) { const { error } = await db.from("scripts").update({ title: s.title, published: s.published }).eq("id", id); if (error) return say(error.message); }
      const { error } = await db.rpc("save_sections", { p_script: id, p_sections: sections.map(x => ({ id: x.id || "", slug: x.slug, title: x.title.trim(), blocks: x.blocks })) });
      say(error ? error.message : "Skript gespeichert."); if (!error) editScript(box, id);
    }));
}
