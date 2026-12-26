// Mehr Gestaltung: Varianten für Überschrift, Text, Kasten, Trennlinie, Button sowie Zitat, Banner, Link-Kacheln, Bild mit Text und Chips
const ALIGN = [["links", "Links"], ["mitte", "Mitte"], ["rechts", "Rechts"]];
const sel = (label, opts, b, k, dflt) => field(label, select(opts, b[k] || dflt, v => b[k] = v));

Object.assign(BLOCK_DEF.heading, { init: () => ({ text: "", look: "standard", align: "links" }), ui: b => h("div", "",
  sel("Stil", [["standard", "Standard"], ["unterstrich", "Mit Neon-Unterstrich"], ["label", "Kleines Label"], ["gross", "Groß"]], b, "look", "standard"), sel("Ausrichtung", ALIGN, b, "align", "links")) });
Object.assign(BLOCK_DEF.text, { init: () => ({ text: "", align: "links", size: "normal", lead: false }), ui: b => h("div", "",
  sel("Ausrichtung", ALIGN, b, "align", "links"), sel("Schriftgröße", [["klein", "Klein"], ["normal", "Normal"], ["gross", "Groß"]], b, "size", "normal"), check("Als Einleitungstext hervorheben", b.lead, v => b.lead = v)) });
Object.assign(BLOCK_DEF.box, { init: () => ({ title: "", text: "", look: "standard" }), ui: b => sel("Stil", [["standard", "Standard"], ["schlicht", "Schlicht"], ["neon", "Neon-Rahmen"], ["glas", "Glas"]], b, "look", "standard") });
Object.assign(BLOCK_DEF.divider, { init: () => ({ look: "linie" }), ui: b => sel("Stil", [["linie", "Leuchtende Linie"], ["gestrichelt", "Gestrichelt"], ["punkte", "Punkte"], ["doppelt", "Doppelt"], ["verlauf", "Dicker Verlauf"]], b, "look", "linie") });
Object.assign(BLOCK_DEF.button, { init: () => ({ text: "", url: "", look: "neon", size: "normal", align: "links" }), ui: b => h("div", "",
  sel("Stil", [["neon", "Neon (gefüllt)"], ["schlicht", "Schlicht (dunkel mit feiner Linie)"], ["umriss", "Umriss"], ["glas", "Glas"], ["pfeil", "Textlink mit Pfeil"]], b, "look", "neon"),
  sel("Größe", [["klein", "Klein"], ["normal", "Normal"], ["gross", "Groß"]], b, "size", "normal"), sel("Ausrichtung", ALIGN, b, "align", "links")) });

function renderExtra3(b) {
  switch (b.type) {
    case "quote": return [h("blockquote", "cms-quote", h("p", "", b.text || ""), ...(b.source ? [h("cite", "", b.source)] : []))];
    case "hero": {
      const el = h("div", "hero3 hg-" + (b.bg || "neon"), h("h2", "", b.title || ""), ...(b.sub ? [h("p", "", b.sub)] : []));
      if (b.btnText && b.btnUrl) el.append(link(safeUrl(b.btnUrl), b.btnText, "btn bt-glas bs-gross"));
      return [el];
    }
    case "linktiles": {
      const g = h("div", "ltgrid"); g.style.setProperty("--cols", Math.min(Math.max(+b.cols || 3, 2), 4));
      g.replaceChildren(...(b.items || []).map(x => { const a = link(safeUrl(x.url), "", "ltile"); a.append(svgEl(LOGOS.includes(x.logo) ? x.logo : "forum", "ltlogo"), h("div", "", h("b", "", x.title || ""), ...(x.desc ? [h("small", "", x.desc)] : []))); return a; }));
      return [g];
    }
    case "imagetext": {
      if (!httpsOnly(b.url)) return [];
      const img = h("img"); img.src = b.url; img.alt = b.title || ""; img.loading = "lazy";
      return sideBox(h("figure", "gimg", img), [...(b.title ? [h("h3", "", b.title)] : []), ...paras(b.text)], b.side === "rechts" ? "rechts" : "links");
    }
    case "chips": return [h("div", "chips2 cp-" + (b.look || "neon"), ...(b.items || []).filter(x => x.text).map(x => h("span", "chip2", x.text)))];
    default: return [];
  }
}

Object.assign(BLOCK_DEF, {
  quote: { name: "Zitat", f: [], init: () => ({ text: "", source: "" }), ui: b => h("div", "", field("Zitat", area(b.text, v => b.text = v)), field("Quelle (optional)", input(b.source, v => b.source = v))) },
  hero: { name: "Banner", f: [], init: () => ({ title: "", sub: "", btnText: "", btnUrl: "", bg: "neon" }), ui: b => h("div", "", field("Titel", input(b.title, v => b.title = v)), field("Untertitel", input(b.sub, v => b.sub = v)),
    sel("Hintergrund", [["neon", "Neon"], ["smaragd", "Smaragd"], ["violett", "Violett"], ["dunkel", "Dunkel"]], b, "bg", "neon"), field("Button-Text (optional)", input(b.btnText, v => b.btnText = v)), field("Button-Ziel (#… oder https://…)", input(b.btnUrl, v => b.btnUrl = v))) },
  linktiles: { name: "Link-Kacheln", f: [], init: () => ({ cols: 3, items: [{ title: "", desc: "", url: "", logo: "forum" }] }), ui: b => {
    const box = h("div"), paint = () => box.replaceChildren(...b.items.map((it, i) => h("div", "litem", field("Titel", input(it.title, v => it.title = v)), field("Beschreibung", input(it.desc, v => it.desc = v)),
      field("Ziel (#… oder https://…)", input(it.url, v => it.url = v)), field("Symbol", select(LOGOS.map(l => [l, l]), it.logo || "forum", v => it.logo = v)),
      h("div", "lctl", btn("↑", () => { move(b.items, i, -1); paint(); }, "ghost sm"), btn("↓", () => { move(b.items, i, 1); paint(); }, "ghost sm"), btn("✕", () => { b.items.splice(i, 1); paint(); }, "ghost sm")))),
      btn("+ Kachel", () => { b.items.push({ title: "", desc: "", url: "", logo: "forum" }); paint(); }, "ghost sm"));
    paint();
    return h("div", "", field("Spalten", select([["2", "2"], ["3", "3"], ["4", "4"]], String(b.cols || 3), v => b.cols = +v)), box);
  } },
  imagetext: { name: "Bild mit Text", f: [], init: () => ({ url: "", title: "", text: "", side: "links" }), ui: b => {
    const status = h("small", "muted", b.url ? "Bild hinterlegt." : ""), file = fileInput("image/jpeg,image/png,image/gif,image/webp");
    file.onchange = async () => { const f = file.files[0]; if (!f) return; status.textContent = "Lade hoch …"; try { b.url = await uploadMedia(await shrink(f), "bilder"); status.textContent = "Hochgeladen."; } catch (e) { status.textContent = e.message || String(e); } };
    return h("div", "", field("Bild hochladen", file), status, field("Titel (optional)", input(b.title, v => b.title = v)), field("Text", area(b.text, v => b.text = v)), sel("Bild steht", [["links", "Links vom Text"], ["rechts", "Rechts vom Text"]], b, "side", "links"));
  } },
  chips: { name: "Chips (Schlagwörter)", f: [], init: () => ({ look: "neon", items: [{ text: "" }] }), ui: b => h("div", "", sel("Stil", [["neon", "Neon-Umriss"], ["schlicht", "Schlicht"], ["fuellung", "Gefüllt"]], b, "look", "neon"), listUI(b.items, [["text", "Text"]], { text: "" }, "+ Chip")) }
});

Object.assign(BLOCK_DEF.quiz, { ui: b => sel("Design", [["", "Wie im Quiz eingestellt"], ["standard", "Standard"], ["arcade", "Arcade"], ["terminal", "Terminal"], ["karte", "Karte"]], b, "look", "") });
Object.assign(BLOCK_DEF.results, { name: "Live-Auswertung (getrennt vom Quiz)", ui: b => h("div", "",
  sel("Design", [["standard", "Standard (Liste und Balken)"], ["podium", "Podium"], ["dashboard", "Dashboard (Kennzahlen, Podium, Ringe)"], ["kompakt", "Kompakt (nur Top 5)"]], b, "look", "standard"),
  sel("Anzeige", [["beides", "Ranking und Antworten"], ["ranking", "Nur Ranking"], ["antworten", "Nur Antworten"]], b, "show", "beides")) });
