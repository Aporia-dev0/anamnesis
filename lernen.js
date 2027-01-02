// Lernsitzung: Decks und Themen wählen, Anzahl festlegen, zufällig lernen
const LEARN_KEY = "anamnesis_learn";
async function collectCard(cid, owned) {
  if (owned.has(cid)) return 0;
  owned.add(cid);
  if (!isMember()) return 0;
  const { data, error } = await db.rpc("collect_card", { p_card: cid });
  if (error) { owned.delete(cid); return 0; }
  if (data.points) toast("+" + data.points + " Punkte");
  return data.points || 0;
}

function learnView(data) {
  const { decks, cards, owned } = data, root = h("div", "learn");
  const dmap = Object.fromEntries(decks.map(d => [d.id, d])), cats = [...new Set(decks.map(d => d.category))].sort();
  let cfg = { sel: [], n: 10, onlyNew: false };
  try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(LEARN_KEY) || "{}") }; } catch {}
  const sel = new Set((cfg.sel || []).filter(id => dmap[id]));
  const expand = d => (d.includes && d.includes.length ? [...d.includes, d.id] : [d.id]);
  const nOf = d => cards.filter(c => expand(d).includes(c.deck_id) && (!(dmap[c.deck_id] || {}).special || owned.has(c.id))).length;
  const pool = () => {
    const ids = new Set(); decks.filter(d => sel.has(d.id)).forEach(d => expand(d).forEach(x => ids.add(x)));
    return cards.filter(c => ids.has(c.deck_id) && (!(dmap[c.deck_id] || {}).special || owned.has(c.id)) && (!cfg.onlyNew || !owned.has(c.id)));
  };
  const save = () => { try { localStorage.setItem(LEARN_KEY, JSON.stringify({ ...cfg, sel: [...sel] })); } catch {} };

  const setup = () => {
    const count = h("b", "pcount"), chipsAll = [];
    const upd = () => { const n = pool().length; count.textContent = n + " Karten verfügbar"; chipsAll.forEach(([d, c]) => c.classList.toggle("on", sel.has(d.id))); start.disabled = !n; };
    const metas = decks.filter(d => d.includes && d.includes.length), rest = decks.filter(d => !(d.includes && d.includes.length));
    const groups = [...(metas.length ? [["Sammlungen", metas]] : []), ...cats.map(c => [c, rest.filter(d => d.category === c)]).filter(g => g[1].length)];
    const groupEls = groups.map(([name, list]) => {
      const row = h("div", "lchips", ...list.map(d => { const c = h("button", "lchip", d.title, h("small", "", String(nOf(d)))); c.onclick = () => { sel.has(d.id) ? sel.delete(d.id) : sel.add(d.id); upd(); }; chipsAll.push([d, c]); return c; }));
      const all = btn("alle", () => { const full = list.every(d => sel.has(d.id)); list.forEach(d => full ? sel.delete(d.id) : sel.add(d.id)); upd(); }, "ghost sm");
      return h("div", "lgroup", h("div", "lgh", h("b", "", name), all), row);
    });
    const cnt = select([["5", "5 Karten"], ["10", "10 Karten"], ["15", "15 Karten"], ["20", "20 Karten"], ["30", "30 Karten"], ["50", "50 Karten"], ["0", "Alle verfügbaren"]], String(cfg.n), v => { cfg.n = +v; });
    const start = btn("Lernsitzung starten", () => { const list = pool(); if (!list.length) return; save(); run(shuffle(list.slice()).slice(0, cfg.n || list.length), list.length); });
    root.replaceChildren(h("h3", "", "Was möchtest du lernen?"), h("div", "ltools", btn("Alles auswählen", () => { decks.forEach(d => sel.add(d.id)); upd(); }, "ghost sm"), btn("Nichts", () => { sel.clear(); upd(); }, "ghost sm")), ...groupEls,
      h("div", "lopts", field("Anzahl der Karten in dieser Sitzung", cnt), ...(isMember() ? [check("Nur Karten, die ich noch nicht gesammelt habe", cfg.onlyNew, v => { cfg.onlyNew = v; upd(); })] : [])),
      h("div", "learnbar", count, start));
    upd();
  };

  const stopKeys = () => { if (window.__learnKey) { document.removeEventListener("keydown", window.__learnKey); window.__learnKey = null; } };
  const run = (list, poolSize) => {
    stopKeys();
    let queue = list.slice(), total = queue.length, known = 0, streak = 0, best = 0, pts = 0, cur = null;
    const again = new Set(), stage = h("div"), cs = cats;
    const show = () => {
      if (!queue.length) return finish();
      const c = queue[0], deck = dmap[c.deck_id] || {}, card = tcgCard(c, deck, palFor(deck, cs));
      const know = async () => { queue.shift(); known++; streak++; best = Math.max(best, streak); pts += await collectCard(c.id, owned); if (streak % 5 === 0) { toast("🔥 " + streak + " in Folge!"); sparkleOver(card, true); } show(); };
      const later = () => { queue.push(queue.shift()); again.add(c.id); streak = 0; show(); };
      cur = { know, later, card };
      const bar = h("div", "bar", Object.assign(h("i"), { style: "width:" + (known / total) * 100 + "%" }));
      stage.replaceChildren(h("div", "lhead", h("span", "", "Offen " + queue.length), h("span", "", "Gewusst " + known + " / " + total), h("span", streak > 1 ? "streak" : "", streak > 1 ? "🔥 " + streak : "")), bar,
        h("div", "stage3d", card), h("div", "ctl", btn("← Später nochmal", later, "ghost"), btn("Aufdecken", () => card.classList.add("revealed"), "ghost"), btn("Gewusst →", know)),
        h("p", "muted lkeys", "Tastatur: Leertaste aufdecken · → gewusst · ← später nochmal"));
    };
    window.__learnKey = e => { if (!cur || e.target.matches("input,select,textarea")) return; if (e.key === " ") { e.preventDefault(); cur.card.classList.add("revealed"); } else if (e.key === "ArrowRight" || e.key === "Enter") cur.know(); else if (e.key === "ArrowLeft") cur.later(); };
    document.addEventListener("keydown", window.__learnKey);
    const finish = () => {
      stopKeys(); cur = null;
      const first = Math.round(((total - again.size) / total) * 100), ring = h("div", "qring", h("b", "", first + "%"));
      ring.style.setProperty("--p", first);
      if (pts && typeof refreshPoints === "function") refreshPoints();
      stage.replaceChildren(h("h3", "", "Lernsitzung geschafft"), ring, h("p", "muted", "Beim ersten Mal gewusst"),
        h("div", "rstats", ...[["Karten", total], ["Nochmal gebraucht", again.size], ["Beste Serie", best], ...(isMember() ? [["Punkte", pts]] : [])].map(([t, v]) => h("div", "stat", h("b", "", String(v)), h("small", "", t)))),
        btn("Gleiche Auswahl nochmal", () => { const l = pool(); run(shuffle(l.slice()).slice(0, cfg.n || l.length), l.length); }), btn("Neue Auswahl", setup, "ghost"));
    };
    root.replaceChildren(stage);
    show();
  };
  setup();
  return root;
}
