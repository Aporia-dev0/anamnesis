// Gamification: XP-Hinweise, Badges, Center, eigene Quizze, Top 5
let toastBox = null;
function toast(t) {
  if (!toastBox) { toastBox = h("div", "toasts"); document.body.append(toastBox); }
  const el = h("div", "toast", t); toastBox.append(el); setTimeout(() => el.remove(), 5000);
}
function announce(r) {
  if (!r) return;
  if (r.xp) toast("+" + r.xp + " XP");
  (r.badges || []).forEach(id => { const b = BADGES.find(x => x.id === id); if (b) toast("Neues Badge: " + b.name); });
}
async function track(kind, played, correct) {
  if (!window.ME || window.ME.role === "neuling") return;
  const { data } = await db.rpc("record_game", { p_kind: kind, p_played: played, p_correct: correct });
  announce(data);
}
const badgeIcon = (b, on) => { const d = h("div", "bdg" + (on ? " on" : "")); d.title = b.name; d.append(avatarSvg(b.icon)); return d; };
const badgeMini = id => { const b = BADGES.find(x => x.id === id); return b ? badgeIcon(b, true) : h("span"); };

async function renderMyBadges() {
  const [{ data }, { data: pr }] = await Promise.all([db.from("user_badges").select("badge, earned_at, pinned").order("earned_at"), db.from("profiles").select("pinned_cards").eq("id", ME.id).single()]);
  db.rpc("my_results").then(({ data: r }) => { document.getElementById("qcount").textContent = (r || []).length; });
  const ids = (pr && pr.pinned_cards) || [], cd = ids.length ? (await db.from("cards").select("id, card_decks(logo)").in("id", ids)).data || [] : [];
  const all = data || [], pins = all.filter(x => x.pinned).map(x => BADGES.find(y => y.id === x.badge)).filter(Boolean).map(b => badgeIcon(b, true));
  const items = [...pins, ...cd.map(c => legendMini({ logo: c.card_decks && c.card_decks.logo }))];
  const show = (items.length ? items : all.slice(-5).map(x => BADGES.find(y => y.id === x.badge)).filter(Boolean).map(b => badgeIcon(b, true))).slice(0, 5);
  document.getElementById("badges").replaceChildren(...Array.from({ length: 5 }, (_, i) => show[i] || h("div", "bdg")));
}

async function decorateScores(root) {
  if (!window.ME || window.ME.role === "neuling") return;
  const { data } = await db.rpc("my_results"), m = {};
  (data || []).forEach(r => m[r.slug] = r);
  root.querySelectorAll("[data-quiz]").forEach(a => {
    const r = m[a.dataset.quiz];
    if (r) a.append(h("span", "score" + (r.correct === r.total && r.answered === r.total ? " perfect" : ""), r.correct + "/" + r.total));
  });
}

const sv = (tag, attrs) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
function ring(xp) {
  const C = 276.46, s = sv("svg", { viewBox: "0 0 100 100", class: "ring" });
  const t = sv("text", { x: 50, y: 56, "text-anchor": "middle", class: "rtext" }); t.textContent = "LVL " + level(xp);
  s.append(sv("circle", { cx: 50, cy: 50, r: 44, class: "rtrack" }),
    sv("circle", { cx: 50, cy: 50, r: 44, class: "rbar", "stroke-dasharray": ((xp % 100) / 100) * C + " " + C, transform: "rotate(-90 50 50)" }), t);
  return s;
}

async function medalOrNum(i) {
  return i < 3 ? svgEl("troph", "medal " + ["g", "s", "b"][i]) : h("span", "medal n", String(i + 1));
}

async function topQuizzesEl() {
  const sec = h("section", "panel", h("h3", "", "Quiz von Klassenkameraden"));
  const [{ data }, { data: res }] = await Promise.all([db.rpc("top_quizzes"), db.rpc("my_results")]);
  const mine = {}; (res || []).forEach(r => mine[r.slug] = r);
  if (!data || !data.length) return sec.append(h("p", "muted", "Noch keine Quizze von Klassenkameraden.")), sec;
  const list = h("div", "toplist");
  for (const [i, z] of data.entries()) {
    const av = h("div", "mini"); setAvatar(av, z.owner_avatar, z.owner_name, z.owner_color, z.owner_fx);
    const r = mine[z.slug];
    const a = link("#/quiz/" + z.slug, "", "trow");
    list.append(a);
    a.append(await medalOrNum(i), h("span", "sheet", "📝"), h("div", "tt", h("b", "", z.title), h("small", "", z.questions + " Fragen · von " + z.owner_name)), av,
      h("small", "muted", z.participants + " dabei"), ...(r ? [h("span", "score inl-score", r.correct + "/" + r.total)] : []));
  }
  sec.append(list);
  return sec;
}

async function loadCenter() {
  const pane = document.getElementById("pane-center");
  if (window.ME.role === "neuling") return pane.replaceChildren(h("p", "muted", "Das Center ist nach der Freischaltung verfügbar."));
  pane.replaceChildren(h("p", "muted", "Lädt …"));
  const [{ data: st }, { data: mb }, { data: mq }, { data: pr }, { data: lc }] = await Promise.all([db.rpc("my_stats"), db.from("user_badges").select("badge, earned_at, pinned"),
    db.rpc("my_quizzes"), db.from("profiles").select("xp, pinned_cards").eq("id", ME.id).single(), db.from("user_cards").select("card_id, cards!inner(id, question, rarity, card_decks(logo, title))").eq("cards.rarity", "legendary")]);
  const xp = pr ? pr.xp : 0; ME.xp = xp; document.getElementById("xp").textContent = xp;
  const row = (label, played, correct) => h("div", "srow", h("span", "", label), h("b", "", played ? "✔️ " + correct + " | " + played + (correct === played ? " 🔥" : "") : "–"));
  const g = (st && st.games) || {}, q = (st && st.quiz) || { answered: 0, correct: 0 };
  const hud = h("section", "panel hud", ring(xp), h("div", "hinfo", h("h3", "", "Gamification-Center"), h("div", "", h("b", "bigxp", xp + " XP")), h("small", "muted", (xp % 100) + " / 100 XP bis LVL " + (level(xp) + 1))), 
    h("div", "stats", row("Quiz", q.answered, q.correct), row("Vitalzeichen-Monitor", (g.monitor || {}).played, (g.monitor || {}).correct),
      row("Fallspiel", (g.fallspiel || {}).played, (g.fallspiel || {}).correct), row("Fachbegriff-Duell", (g.duell || {}).played, (g.duell || {}).correct)));
  const owned = new Map((mb || []).map(x => [x.badge, x])), pins = new Set((mb || []).filter(x => x.pinned).map(x => x.badge)), cpins = new Set((pr && pr.pinned_cards) || []);
  const cnt = h("small", "muted"), cab = h("div", "trophies");
  const paint = () => {
    cnt.textContent = (pins.size + cpins.size) + " / 5 im Profil";
    cab.replaceChildren(...BADGES.map(b => {
      const own = owned.has(b.id), t = h("button", "trophy" + (own ? " on" : "") + (pins.has(b.id) ? " pin" : ""), badgeIcon(b, own), h("b", "", b.name), h("small", "", b.desc));
      t.onclick = async () => {
        if (!own) return;
        if (pins.has(b.id)) pins.delete(b.id); else { if (pins.size + cpins.size >= 5) return toast("Höchstens 5 im Profil"); pins.add(b.id); }
        const { error } = await db.rpc("set_pinned_badges", { p_badges: [...pins], p_cards: [...cpins] });
        if (error) toast(error.message);
        paint(); renderMyBadges();
      };
      return t;
    }));
  };
  const lcab = h("div", "trophies"), paintL = () => lcab.replaceChildren(...(lc || []).map(x => {
    const c = x.cards, on = cpins.has(c.id), t = h("button", "trophy on" + (on ? " pin" : ""), legendMini({ logo: c.card_decks && c.card_decks.logo }), h("b", "", (c.card_decks || {}).title || "Karte"), h("small", "", c.question));
    t.onclick = async () => {
      if (on) cpins.delete(c.id); else { if (pins.size + cpins.size >= 5) return toast("Höchstens 5 im Profil"); cpins.add(c.id); }
      const { error } = await db.rpc("set_pinned_badges", { p_badges: [...pins], p_cards: [...cpins] });
      if (error) toast(error.message);
      paint(); paintL(); renderMyBadges();
    };
    return t;
  }));
  paint();
  paintL();
  const mine = mq || [], nb = btn("+ Neues Quiz", () => editQuiz(pane, "", true, "Mein Quiz", true), "ghost");
  nb.disabled = mine.length >= 3;
  const qsec = h("section", "panel", h("h3", "", "Meine Quizze · " + mine.length + " / 3"), ...mine.map(z => h("div", "qrow",
    h("div", "", h("b", "", z.title), h("br"), h("small", "muted", z.questions + " Fragen · " + z.participants + " Teilnehmende")),
    h("span", "", link("#/quiz/" + z.slug, "Starten", "btn sm"), link("#/quiz/" + z.slug + "/ergebnis", "Ergebnisse", "btn ghost sm"),
      btn("Bearbeiten", () => editQuiz(pane, z.slug, false, "", true), "ghost sm"),
      btn("Löschen", async () => { if (!confirm("Quiz „" + z.title + "“ samt Antworten löschen?")) return; const { error } = await db.rpc("delete_my_quiz", { p_slug: z.slug }); say(error ? error.message : "Quiz gelöscht."); loadCenter(); }, "ghost sm")))), nb);
  pane.replaceChildren(hud, h("section", "panel", h("h3", "", "Badges und Trophäen "), cnt, cab), ...(lc && lc.length ? [h("section", "panel", h("h3", "", "Legendäre Karten"), lcab)] : []), qsec);
}
