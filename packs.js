// Booster Packs: Inventar, Shop, Öffnen mit Animation, Mailbox, Wochenend-Geschenke, Karten-Rundgang
const PACKNAMES = { basic: "Basic Booster Pack", epic: "Epic Booster Pack", special_blut: "Spezial-Pack: Blut", special_vital: "Spezial-Pack: Vitalzeichen", special_kommunikation: "Spezial-Pack: Kommunikation" };
const PACKFX = { special_blut: "blut", special_vital: "vital", special_kommunikation: "kommunikation" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let INV = null, lastClaim = 0;
async function invLoad() { const { data } = await db.rpc("my_inventory"); INV = data || { points: 0, packs: {}, prices: [], unread: 0 }; return INV; }
function setMailCount(n) { const c = document.getElementById("mailcnt"); if (c) c.textContent = n > 0 ? String(n) : ""; }
async function refreshPoints() { await invLoad(); document.querySelectorAll(".pointsnum").forEach(e => e.textContent = INV.points); setMailCount(INV.unread); }
async function claimWeekend() {
  if (!window.ME || Date.now() - lastClaim < 60000) return;
  lastClaim = Date.now();
  if (window.ME.role !== "neuling") { const { data } = await db.rpc("claim_weekend_packs"); if (data > 0) toast("Wochenend-Geschenk: " + data + " Basic Booster Pack" + (data > 1 ? "s" : "")); }
  await refreshPoints().catch(() => {});
}
const legendMini = c => { const d = h("div", "bdg on lg"); d.title = "Legendäre Karte"; d.append(svgEl(LOGOS.includes(c.logo) ? c.logo : "karten", "")); return d; };
const bdgRow = p => ((p.badges || []).length + (p.cards || []).length) ? [h("div", "bdgs", ...(p.badges || []).map(badgeMini), ...(p.cards || []).map(legendMini))] : [];

function packEl(kind) {
  const th = PACKFX[kind], label = kind === "basic" ? "BASIC" : kind === "epic" ? "EPIC" : "SPEZIAL";
  const el = h("div", "pack pk-" + kind + (th ? " tfx tfx-" + th : ""), h("div", "pfoil"), h("div", "sp"), h("div", "sp sp2"),
    h("div", "pbody", svgEl(th ? { blut: "troph", vital: "puls", kommunikation: "forum" }[th] : kind === "epic" ? "ideen" : "karten", "pklogo"), h("b", "", label), h("small", "", th ? th.toUpperCase() : "Booster Pack")));
  if (th) el.append(h("div", "fxlayer", ...Array.from({ length: 9 }, (_, k) => { const i = h("i"); i.style.setProperty("--k", k); return i; })));
  return el;
}
function sparkleOver(el, big) {
  if (!el) return;
  const r = el.getBoundingClientRect(), box = h("div", "burst" + (big ? " big" : "")), host = el.closest("dialog") || document.body;
  box.style.left = r.left + r.width / 2 + "px"; box.style.top = r.top + r.height / 2 + "px";
  for (let k = 0; k < (big ? 38 : 16); k++) {
    const s = h("i"), a = Math.random() * 6.283, d = (big ? 90 : 45) + Math.random() * (big ? 130 : 50);
    s.style.setProperty("--dx", Math.cos(a) * d + "px"); s.style.setProperty("--dy", Math.sin(a) * d + "px"); s.style.animationDelay = Math.random() * 0.15 + "s"; box.append(s);
  }
  host.append(box); setTimeout(() => box.remove(), 1600);
}

async function openPackFlow(kind, onDone) {
  const { data, error } = await db.rpc("open_pack", { p_kind: kind });
  if (error) return toast(error.message);
  const dlg = h("dialog", "packstage"), stage = h("div", "pstage"), pulls = data.pulls || [];
  let finished = false, dupPts = 0, lost = 0; const won = [];
  dlg.append(stage);
  dlg.addEventListener("cancel", e => { if (!finished) e.preventDefault(); });
  dlg.onclose = () => { dlg.remove(); document.dispatchEvent(new CustomEvent("anamnesis:packopened")); if (onDone) onDone(); };
  document.body.append(dlg); dlg.showModal();
  const deckOf = p => ({ category: p.category, title: p.deck, logo: p.logo, fx: p.fx });
  const summary = async () => {
    finished = true; await refreshPoints();
    const more = (INV.packs[kind] || 0) > 0;
    stage.replaceChildren(h("h2", "", "Zusammenfassung"), h("p", "", won.length + " von " + pulls.length + " Karten freigeschaltet" + (dupPts ? " · +" + dupPts + " Punkte durch Duplikate" : "")),
      h("div", "wonrow", ...won.map(p => h("div", "wmini r-" + p.rarity, svgEl(LOGOS.includes(p.logo) ? p.logo : "karten", "artlogo"), h("small", "", p.question.slice(0, 30))))),
      btn("Fertig", () => dlg.close()), ...(more ? [btn("Noch eins öffnen", () => { dlg.close(); setTimeout(() => openPackFlow(kind, onDone), 60); }, "ghost")] : []));
  };
  const showPull = i => {
    if (i >= pulls.length) return summary();
    const p = pulls[i], pal = palFor({ fx: p.fx, category: p.category }), last = i === pulls.length - 1;
    const head = h("div", "pnum", "Karte " + (i + 1) + " von " + pulls.length), rar = h("div", "rartag r-" + p.rarity, RARITY[p.rarity][0] + " " + RARITY[p.rarity][1]);
    const next = () => btn(last ? "Zusammenfassung" : "Nächste Karte", () => showPull(i + 1));
    if (p.duplicate) {
      const face = tcgCard({ question: p.question, answer: p.answer, rarity: p.rarity }, deckOf(p), pal); face.classList.add("revealed", "flipin"); dupPts += p.dupPoints;
      return stage.replaceChildren(head, rar, face, h("p", "dupe", "Duplikat: +" + p.dupPoints + " Punkte"), next());
    }
    const back = h("div", "cardback r-" + p.rarity, h("div", "sp"), h("div", "sp sp2"), svgEl("karten", "backlogo")), opts = h("div", "opts pq"), msg = h("p", "pmsg");
    p.options.forEach((t, k) => opts.append(btn(t, async () => {
      [...opts.children].forEach(b => b.disabled = true);
      const { data: r, error } = await db.rpc("unlock_card", { p_pull: p.id, p_choice: k });
      if (error) { msg.textContent = error.message; return; }
      [...opts.children].forEach((b, n) => b.classList.add(n === r.correct ? "right" : n === k ? "wrong" : "dim"));
      if (r.ok) {
        won.push(p); const face = tcgCard({ question: p.question, answer: r.answer, rarity: p.rarity }, deckOf(p), pal); face.classList.add("revealed", "flipin");
        back.replaceWith(face); sparkleOver(face, p.rarity === "epic" || p.rarity === "legendary"); msg.textContent = "Freigeschaltet!";
      } else { lost++; back.classList.add("shatter"); msg.textContent = "Leider falsch. Richtig war: " + r.answer; }
      stage.append(next());
    }, "opt")));
    stage.replaceChildren(head, rar, back, h("h3", "qtext2", p.question), opts, msg);
  };
  if (!pulls.length) return summary();
  const sealed = h("div", "sealwrap", packEl(kind), h("p", "muted", "Antippen zum Öffnen"));
  stage.append(h("h2", "", PACKNAMES[kind]), sealed);
  sealed.onclick = async () => {
    if (sealed.dataset.go) return; sealed.dataset.go = "1"; sealed.classList.add("tear"); await sleep(650);
    dlg.append(h("div", "pflash")); await sleep(650); showPull(0);
  };
}

async function kartenTabs(body, decksView, data) {
  const member = isMember();
  if (member) await invLoad();
  const view = h("div"), tabsEl = h("div", "tabs ctabs"), ctx = {};
  const pts = member ? h("div", "pointsbox", h("span", "coin", "◈"), h("b", "pointsnum", String(INV.points)), h("small", "", "Punkte")) : null;
  const packsView = (opt = {}) => {
    const ov = opt.ov || {}, force = opt.force || [], q = k => ov[k] ?? INV.packs[k] ?? 0, kinds = Object.keys(PACKNAMES).filter(k => q(k) > 0 || force.includes(k));
    if (!kinds.length) return h("p", "muted", "Du hast keine Packs. Im Shop kaufst du welche, am Wochenende gibt es ein Gratis-Pack.");
    return h("div", "packgrid", ...kinds.map(k => { const b = btn("Öffnen", () => openPackFlow(k, async () => { await refreshPoints(); ctx.showTab("packs"); })); b.disabled = q(k) < 1;
      return h("div", "packinv " + k, packEl(k), h("div", "pmeta", h("b", "", PACKNAMES[k]), h("span", "num", String(q(k)))), b); }));
  };
  const shopView = () => h("div", "shop", ...INV.prices.map(p => { const b = btn("Kaufen", async () => {
    const { error } = await db.rpc("buy_pack", { p_kind: p.kind }); if (error) return toast(error.message);
    toast(p.label + " gekauft"); await refreshPoints(); ctx.showTab("shop"); }); b.disabled = INV.points < p.price;
    return h("div", "shopitem", h("div", "packthumb", packEl(p.kind)), h("div", "pmeta", h("b", "", p.label), h("span", "price", "◈ " + p.price)), b); }));
  ctx.showTab = (name, opt) => {
    if (window.__learnKey) { document.removeEventListener("keydown", window.__learnKey); window.__learnKey = null; }
    if (member) { const total = Object.values(INV.packs).reduce((a, b) => a + b, 0), pt = tabsEl.querySelector('[data-t="packs"]'); if (pt) pt.textContent = "Booster Packs" + (total ? " (" + total + ")" : ""); }
    [...tabsEl.children].forEach(b => b.classList.toggle("on", b.dataset.t === name));
    view.replaceChildren(name === "decks" ? decksView : name === "learn" ? learnView(data) : name === "packs" ? packsView(opt) : shopView());
  };
  [["decks", "Decks"], ["learn", "Lernsitzung"], ...(member ? [["packs", "Booster Packs"], ["shop", "Shop"]] : [])].forEach(([k, t]) => { const b = btn(t, () => ctx.showTab(k)); b.dataset.t = k; if (k === "shop") b.id = "shoptab"; tabsEl.append(b); });
  body.replaceChildren(h("div", "chead", tabsEl, ...(pts ? [pts] : [])), view);
  ctx.showTab("decks");
  window.cardsTourStart = member ? () => cardsTour(ctx, true) : null;
  if (member && (window.ME.cards_tour ?? 3) < 3) setTimeout(() => cardsTour(ctx, false), 900);
}

function cardsTour(ctx, replay) {
  if (window.__cardsTour) return;
  window.__cardsTour = true;
  const bump = async (kind, stage, big) => {
    if (!replay) await db.rpc("cards_tour_step", { p_stage: stage });
    await invLoad();
    const real = INV.packs[kind] || 0;
    ctx.showTab("packs", { ov: { [kind]: replay ? real : Math.max(0, real - 1) }, force: [kind] });
    await sleep(650);
    const num = document.querySelector(".packinv." + kind + " .num");
    if (!num) return;
    sparkleOver(num, big); await sleep(250);
    num.textContent = String(real); num.classList.add("bump");
    document.querySelectorAll(".packinv." + kind + " button").forEach(b => b.disabled = real < 1);
  };
  const hold = replay ? undefined : "anamnesis:packopened";
  runTour([
    { sel: ".decks", title: "Karteikasten", text: "Hier findest du alle Decks. Lerne die Karten durch Aufdecken und sammle sie mit „Gewusst“.", before: async () => ctx.showTab("decks") },
    { sel: ".packinv.basic", title: "Booster Packs", text: "Da scheint ein Booster Pack verfügbar zu sein. Öffne es mit dem Knopf. Der Rundgang geht weiter, sobald du es geöffnet hast.", before: () => bump("basic", 1, false), hold },
    { sel: ".packinv.epic", title: "Epic Booster Pack", text: "Wow, du hast ein Epic Booster Pack erhalten. Epic Packs enthalten bessere Karten. Öffne auch dieses.", before: () => bump("epic", 2, true), hold },
    { sel: ".pointsbox", title: "Punkte", text: "Für jede neue Karte, die du beim Lernen mit „Gewusst“ sammelst, bekommst du Punkte. Doppelte Karten aus Packs geben ebenfalls Punkte.", before: async () => { await refreshPoints(); ctx.showTab("packs"); } },
    { sel: "#shoptab", title: "Shop", text: "Im Shop tauschst du Punkte gegen Basic-, Epic- und Spezial-Packs. Jedes Wochenende gibt es ein Gratis-Pack, und neue Badges bringen weitere Packs in deine Mailbox.", before: async () => ctx.showTab("shop") }
  ], { onEnd: async () => { window.__cardsTour = false; if (!replay) { await db.rpc("cards_tour_step", { p_stage: 3 }); window.ME.cards_tour = 3; } ctx.showTab("decks"); } });
}

function mailboxPage() {
  const body = h("div"), el = shell({ logo: "blog", title: "Mailbox" }, body);
  db.from("inbox").select("id, title, body, link, created_at, read").order("created_at", { ascending: false }).limit(50).then(async ({ data, error }) => {
    if (error) return body.replaceChildren(h("p", "muted", error.message));
    body.replaceChildren(...(data.length ? data.map(m => h("div", "mail" + (m.read ? "" : " new"), h("b", "", m.title), h("small", "muted", " " + new Date(m.created_at).toLocaleString("de-DE")), h("p", "", m.body), ...(m.link ? [link(m.link, "Öffnen", "inl")] : []))) : [h("p", "muted", "Keine Nachrichten.")]));
    if (data.some(m => !m.read)) { await db.rpc("mark_inbox_read"); setMailCount(0); }
  });
  return el;
}

async function tabShop(box) {
  const { data, error } = await db.from("pack_prices").select("kind, price, label").order("price");
  if (error) return say(error.message);
  const prices = Object.fromEntries(data.map(p => [p.kind, p.price]));
  box.replaceChildren(...data.map(p => field(p.label + " (Punkte)", input(p.price, v => prices[p.kind] = +v, "number"))),
    btn("Speichern", async () => {
      for (const p of data) { const { error } = await db.rpc("admin_set_price", { p_kind: p.kind, p_price: Math.max(0, Math.round(prices[p.kind] || 0)) }); if (error) return say(error.message); }
      say("Preise gespeichert.");
    }));
}
