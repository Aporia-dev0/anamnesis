// Sammelkarten: Deck-Übersicht, Karten mit Aufdeck-Effekt, Admin-Editor
const THEMES = [["blut", "Blut (fallende Tropfen)"], ["vital", "Vitalzeichen (Pulslinien)"], ["kommunikation", "Kommunikation (Sprechblasen)"]];
const RARITY = { common: ["●", "Gewöhnlich"], rare: ["◆", "Selten"], epic: ["★", "Episch"], legendary: ["✦", "Legendär"] };
const FXPAL = { blut: COLORS.glut, vital: COLORS.gold, kommunikation: COLORS.eis };
const PALETTES = [["#10b981", "#39ff88", "#b6ff3c"], COLORS.eis, COLORS.glut, COLORS.violett, COLORS.gold, COLORS.rosa];
const palFor = (d, cats) => FXPAL[d.fx] || PALETTES[Math.abs(cats ? Math.max(0, cats.indexOf(d.category)) : hashStr(d.category || "")) % PALETTES.length];
const isMember = () => !!window.ME && window.ME.role !== "neuling";
const deckLogo = d => LOGOS.includes(d.logo) ? d.logo : "karten";
const setPal = (el, p) => { el.style.setProperty("--c1", p[0]); el.style.setProperty("--c2", p[1]); el.style.setProperty("--c3", p[2]); };

function tilt(el) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.addEventListener("pointermove", e => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%");
    el.style.transform = "perspective(800px) rotateY(" + (x - 0.5) * 14 + "deg) rotateX(" + (0.5 - y) * 14 + "deg)";
  });
  el.addEventListener("pointerleave", () => { el.style.transform = ""; });
}

function lockedFace(c, pal) {
  const el = h("div", "tcg locked r-" + c.rarity, h("div", "tin", h("div", "tbar", h("span", "tchip", "Gesperrt"), h("span", "rar", RARITY[c.rarity][0] + " " + RARITY[c.rarity][1])),
    h("div", "lockbox", svgEl("karten", "sealicon"), h("b", "", "Nur in Booster Packs"))));
  setPal(el, pal);
  return el;
}

function tcgCard(c, deck, pal) {
  const el = h("div", "tcg r-" + c.rarity);
  setPal(el, pal);
  const effect = h("div", "effect", h("small", "elabel", "Effekt"), h("div", "etext", c.answer), h("div", "seal", svgEl("karten", "sealicon"), h("span", "", "Aufdecken")));
  el.append(h("div", "tin", h("div", "tbar", h("span", "tchip", deck.category), h("span", "rar", RARITY[c.rarity][0] + " " + RARITY[c.rarity][1])),
    h("div", "qtext", c.question), h("div", "art", svgEl(deckLogo(deck), "artlogo")), h("div", "tline", deck.title), effect));
  if (deck.fx) { el.classList.add("tfx", "tfx-" + deck.fx); el.append(h("div", "fxlayer", ...Array.from({ length: 9 }, (_, k) => { const i = h("i"); i.style.setProperty("--k", k); return i; }))); }
  el.onclick = () => el.classList.add("revealed");
  tilt(el);
  return el;
}

async function loadDecks() {
  const [d, c, u] = await Promise.all([db.from("card_decks").select("id, title, category, tags, logo, special, fx, includes").eq("published", true).order("position"),
    db.from("cards").select("id, deck_id, question, answer, rarity"), isMember() ? db.from("user_cards").select("card_id") : Promise.resolve({ data: [] })]);
  return { decks: d.data || [], cards: c.data || [], owned: new Set((u.data || []).map(x => x.card_id)) };
}

function karteikasten(id) { return id ? deckPage(id) : decksUebersicht(); }

function decksUebersicht() {
  const body = h("div"), el = shell({ logo: "karten", title: "Karteikasten" }, body);
  el.classList.add("wide");
  loadDecks().then(({ decks, cards, owned }) => {
    const cats = [...new Set(decks.map(d => d.category))].sort(), tags = [...new Set(decks.flatMap(d => d.tags))].sort();
    const st = { q: "", cat: "", tag: "", prog: "", sort: "position" };
    const info = d => { const ids = d.includes && d.includes.length ? [...d.includes, d.id] : [d.id], cs = cards.filter(c => ids.includes(c.deck_id)); return { n: cs.length, got: cs.filter(c => owned.has(c.id)).length }; };
    const grid = h("div", "decks");
    const paint = () => {
      const rows = decks.filter(d => d.title.toLowerCase().includes(st.q.toLowerCase()) && (!st.cat || d.category === st.cat) && (!st.tag || d.tags.includes(st.tag))
        && (!st.prog || (({ neu: i => i.got === 0, begonnen: i => i.got > 0 && i.got < i.n, komplett: i => i.n > 0 && i.got === i.n })[st.prog])(info(d))));
      rows.sort({ position: () => 0, name: (a, b) => a.title.localeCompare(b.title), groesse: (a, b) => info(b).n - info(a).n,
        fortschritt: (a, b) => (info(b).got / (info(b).n || 1)) - (info(a).got / (info(a).n || 1)) }[st.sort]);
      grid.replaceChildren(...(rows.length ? rows.map(d => {
        const { n, got } = info(d), a = link("#/lab/karteikasten/" + d.id, "", "deck" + (n && got === n ? " full" : "") + (d.special ? " spec" : "") + (d.includes && d.includes.length ? " meta" : ""));
        setPal(a, palFor(d, cats));
        a.append(h("div", "dtop", h("span", "tchip", d.includes && d.includes.length ? "Sammlung" : d.category), ...(n && got === n ? [h("span", "ribbon", "KOMPLETT")] : [])), h("div", "dart", svgEl(deckLogo(d), "artlogo")),
          h("b", "dtitle", d.title), h("small", "dtags", d.tags.join(" · ")), h("div", "dfoot", h("span", "", n + " Karten"), h("b", "", got + " / " + n)),
          h("div", "bar", Object.assign(h("i"), { style: "width:" + (n ? (got / n) * 100 : 0) + "%" })));
        tilt(a);
        return a;
      }) : [h("p", "muted", "Keine Decks gefunden.")]));
    };
    const q = input("", v => { st.q = v; paint(); }); q.placeholder = "Suchen …";
    const opt = (label, list) => [["", label], ...list.map(x => [x, x])];
    const view = h("div", "", h("div", "toolbar", q, select(opt("Alle Kategorien", cats), "", v => { st.cat = v; paint(); }), select(opt("Alle Tags", tags), "", v => { st.tag = v; paint(); }),
      select([["", "Jeder Fortschritt"], ["neu", "Neu"], ["begonnen", "Begonnen"], ["komplett", "Komplett"]], "", v => { st.prog = v; paint(); }),
      select([["position", "Reihenfolge"], ["name", "Name A–Z"], ["groesse", "Meiste Karten"], ["fortschritt", "Fortschritt"]], "position", v => { st.sort = v; paint(); })), grid);
    paint();
    kartenTabs(body, view, { decks, cards, owned });
  });
  return el;
}

function deckPage(id) {
  const body = h("div"), el = shell({ logo: "karten", title: "Karteikasten" }, body);
  Promise.all([db.from("card_decks").select("id, title, category, tags, logo, special, fx, includes").eq("id", id).maybeSingle(),
    db.from("card_decks").select("id, title, category, tags, logo, special, fx, includes").eq("published", true).order("position"),
    isMember() ? db.from("user_cards").select("card_id") : Promise.resolve({ data: [] })]).then(async ([d, all, u]) => {
    const deck = d.data;
    if (!deck) return body.replaceChildren(h("p", "muted", "Dieses Deck gibt es nicht."), link("#/lab/karteikasten", "Zur Übersicht", "inl"));
    const decks = all.data || [], dmap = Object.fromEntries(decks.map(x => [x.id, x])), ids = deck.includes && deck.includes.length ? [...deck.includes, deck.id] : [deck.id];
    const { data: cr } = await db.from("cards").select("id, deck_id, question, answer, rarity, position").in("deck_id", ids);
    const cs = (cr || []).sort((a, b) => ids.indexOf(a.deck_id) - ids.indexOf(b.deck_id) || a.position - b.position);
    const cats = [...new Set(decks.map(x => x.category))].sort(), owned = new Set((u.data || []).map(x => x.card_id)), deckOf = c => dmap[c.deck_id] || deck;
    let i = 0;
    const locked = c => !owned.has(c.id) && deckOf(c).special;
    const go = k => { i = Math.max(0, Math.min(cs.length - 1, k)); paint(); };
    const paint = () => {
      if (!cs.length) return body.replaceChildren(h("p", "muted", "Dieses Deck hat noch keine Karten."));
      const c = cs[i], got = cs.filter(x => owned.has(x.id)).length, dk = deckOf(c), pal = palFor(dk, cats);
      const strip = h("div", "strip", ...cs.map((x, k) => { const b = h("button", "mc r-" + x.rarity + (owned.has(x.id) ? " got" : "") + (locked(x) ? " lock" : "") + (k === i ? " on" : ""), String(k + 1)); b.onclick = () => go(k); return b; }));
      const sub = deck.includes && deck.includes.length ? "Sammlung aus: " + deck.includes.map(x => (dmap[x] || {}).title).filter(Boolean).join(", ") : deck.category + (deck.tags.length ? " · " + deck.tags.join(", ") : "");
      body.replaceChildren(h("div", "dhead", h("div", "", h("b", "dtitle2", deck.title), h("br"), h("small", "muted", sub)), h("b", "prog", got + " / " + cs.length + " gesammelt")),
        h("div", "bar", Object.assign(h("i"), { style: "width:" + (got / cs.length) * 100 + "%" })), h("div", "stage3d", locked(c) ? lockedFace(c, pal) : tcgCard(c, dk, pal)),
        h("div", "ctl", btn("← Zurück", () => go(i - 1), "ghost"), ...(locked(c) ? [] : [btn("Später", () => go(i + 1), "ghost"), btn("Gewusst", async () => { const pts = await collectCard(c.id, owned); if (pts && typeof refreshPoints === "function") refreshPoints(); if (cs.every(x => owned.has(x.id))) toast("Deck komplett: " + deck.title); go(i + 1); })]), btn("Weiter →", () => go(i + 1), "ghost")),
        strip, ...(isMember() ? [] : [h("p", "muted", window.ME ? "Sammeln ist nach der Freischaltung möglich." : "Als Gast wird dein Fortschritt nicht gespeichert. ", ...(window.ME ? [] : [link("#/", "Anmelden", "inl")]))]));
    };
    paint();
  });
  return el;
}

// Admin: Decks und Karten verwalten
async function tabKarten(box) {
  const [{ data: decks, error }, { data: cs }] = await Promise.all([db.from("card_decks").select("*").order("position"), db.from("cards").select("id, deck_id")]);
  if (error) return say(error.message);
  const admin = ME.role === "admin";
  const renumber = async () => { await Promise.all(decks.map((d, k) => db.from("card_decks").update({ position: k }).eq("id", d.id))); adminOpen(); };
  const t = h("input"), c = h("input"); let spec = false, theme = "blut";
  box.replaceChildren(decks.length ? h("ul", "", ...decks.map((d, k) => h("li", "arow", h("span", "", d.title + (d.published ? "" : " (Entwurf)")), h("small", "muted", (d.special ? "Spezial · " : "") + ((d.includes || []).length ? "Sammlung · " : "") + d.category + " · " + (cs || []).filter(x => x.deck_id === d.id).length + " Karten"),
    ...(admin ? [btn("↑", () => { move(decks, k, -1); renumber(); }, "ghost sm"), btn("↓", () => { move(decks, k, 1); renumber(); }, "ghost sm")] : []),
    btn("Bearbeiten", () => editDeck(box, d.id), "sm"), link("#/lab/karteikasten/" + d.id, "Öffnen", "inl"),
    ...(admin ? [btn("Löschen", async () => { if (!confirm("Deck „" + d.title + "“ samt Karten löschen?")) return; const { error } = await db.from("card_decks").delete().eq("id", d.id); say(error ? error.message : "Gelöscht."); adminOpen(); }, "ghost sm")] : [])))) : h("p", "muted", "Noch keine Decks."),
    ...(admin ? [h("h3", "", "Neues Deck"), field("Titel", t), field("Kategorie", c), check("Spezial-Deck (nur über Booster Packs)", false, v => spec = v), field("Thema des Spezial-Decks", select(THEMES, theme, v => theme = v)), btn("Anlegen", async () => {
      if (!t.value.trim() || !c.value.trim()) return say("Titel und Kategorie angeben.");
      const { data, error } = await db.from("card_decks").insert({ title: t.value.trim(), category: c.value.trim(), position: decks.length, published: false, special: spec, theme: spec ? theme : null, fx: spec ? theme : null }).select("id").single();
      if (error) return say(error.message); editDeck(box, data.id);
    })] : []));
}

async function editDeck(box, id) {
  const [{ data: d, error }, { data: cs }, { data: all }] = await Promise.all([db.from("card_decks").select("*").eq("id", id).single(),
    db.from("cards").select("id, question, answer, rarity").eq("deck_id", id).order("position"), db.from("card_decks").select("id, title, category")]);
  if (error) return say(error.message);
  const admin = ME.role === "admin", cards = cs || [];
  let tagText = d.tags.join(", ");
  const incl = new Set(d.includes || []);
  const list = h("div"), paint = () => list.replaceChildren(...cards.map(card));
  const card = (c, k) => h("div", "bcard", head("Karte " + (k + 1), cards, k, paint), field("Frage", input(c.question, v => c.question = v)), field("Antwort (Effekt)", area(c.answer, v => c.answer = v)),
    field("Seltenheit", select(Object.entries(RARITY).map(([key, v]) => [key, v[0] + " " + v[1]]), c.rarity, v => c.rarity = v)));
  paint();
  const dl = h("datalist"); dl.id = "catlist";
  [...new Set((all || []).map(x => x.category))].forEach(x => { const o = h("option"); o.value = x; dl.append(o); });
  const cat = input(d.category, v => d.category = v); cat.setAttribute("list", "catlist");
  box.replaceChildren(btn("← Zurück", adminOpen, "ghost"), link("#/lab/karteikasten/" + id, "Vorschau", "inl"), dl,
    ...(admin ? [h("h3", "", "Deck"), field("Titel", input(d.title, v => d.title = v)), field("Kategorie", cat), field("Tags (mit Komma getrennt)", input(tagText, v => tagText = v)),
      field("Symbol", select(LOGOS.map(l => [l, l]), d.logo, v => d.logo = v)), check("Spezial-Deck (nur über Booster Packs)", d.special, v => d.special = v), field("Thema des Spezial-Decks", select(THEMES, d.theme || "blut", v => d.theme = v)), check("Veröffentlicht", d.published, v => d.published = v),
      h("h3", "", "Sammlung (optional)"), h("p", "muted", "Wähle Decks, deren Karten dieses Deck zusätzlich enthält, zum Beispiel für ein Schulaufgaben-Deck."),
      ...(all || []).filter(o => o.id !== id).map(o => check(o.title + " (" + o.category + ")", incl.has(o.id), on => on ? incl.add(o.id) : incl.delete(o.id)))] : []),
    h("h3", "", "Karten"), list, btn("+ Karte", () => { cards.push({ question: "", answer: "", rarity: "common" }); paint(); }, "ghost"),
    btn("Speichern", async () => {
      if (cards.some(c => !c.question.trim() || !c.answer.trim())) return say("Alle Karten brauchen Frage und Antwort.");
      if (admin) {
        const { error } = await db.from("card_decks").update({ title: d.title, category: d.category, tags: tagText.split(",").map(x => x.trim()).filter(Boolean), logo: d.logo, published: d.published, special: !!d.special, theme: d.special ? (d.theme || "blut") : null, fx: d.special ? (d.theme || "blut") : null, includes: [...incl] }).eq("id", id);
        if (error) return say(error.message);
      }
      const { error } = await db.rpc("save_cards", { p_deck: id, p_cards: cards.map(c => ({ id: c.id || "", question: c.question.trim(), answer: c.answer.trim(), rarity: c.rarity })) });
      say(error ? error.message : "Deck gespeichert.");
    }));
}
