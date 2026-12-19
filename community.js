// Community: Klassenliste mit Hover-Vorschau und Profilseiten
const level = xp => 1 + Math.floor((xp || 0) / 100);
const xpBar = xp => h("div", "bar", Object.assign(h("i"), { style: "width:" + ((xp || 0) % 100) + "%" }));
const dateDe = d => new Date(d).toLocaleDateString("de-DE");
let previewEl = null;
const hidePreview = () => { if (previewEl) previewEl.remove(); previewEl = null; };
function showPreview(p, anchor) {
  hidePreview();
  const av = h("div", "avatar"); setAvatar(av, p.avatar, p.username, p.avatar_color, p.avatar_fx);
  previewEl = h("div", "hcard", av, h("b", "", p.username), h("small", "pill", RANK[p.role]), h("div", "lvline", "LVL " + level(p.xp) + " · " + p.xp + " XP"), xpBar(p.xp),
    ...(p.badges && p.badges.length ? [h("div", "bdgs", ...p.badges.map(badgeMini))] : []),
    ...(p.motto ? [h("p", "muted", p.motto)] : []), h("small", "muted", "Dabei seit " + dateDe(p.created_at)));
  document.body.append(previewEl);
  const r = anchor.getBoundingClientRect(), w = previewEl.offsetWidth, ph = previewEl.offsetHeight;
  previewEl.style.left = Math.min(innerWidth - w - 8, r.right + 8 + w > innerWidth ? r.left - w - 8 : r.right + 8) + "px";
  previewEl.style.top = Math.max(8, Math.min(innerHeight - ph - 8, r.top)) + "px";
}

async function loadCommunity() {
  const pane = document.getElementById("pane-comm");
  if (window.ME.role === "neuling") return pane.replaceChildren(h("p", "muted", "Die Klassenliste ist nach der Freischaltung verfügbar."));
  pane.replaceChildren(h("p", "muted", "Lädt …"));
  const { data, error } = await db.rpc("class_list");
  if (error) return pane.replaceChildren(h("p", "", error.message));
  const st = { q: "", sort: "name", rank: "" }, grid = h("div", "members");
  const card = p => {
    const av = h("div", "mini big"); setAvatar(av, p.avatar, p.username, p.avatar_color, p.avatar_fx);
    const a = link("#/u/" + p.id, "", "member");
    a.append(av, h("div", "mi", h("b", "", p.username + (p.id === ME.id ? " (du)" : "")), h("small", "", RANK[p.role])), h("span", "lv", "LVL " + level(p.xp)));
    a.onmouseenter = a.onfocus = () => showPreview(p, a);
    a.onmouseleave = a.onblur = hidePreview;
    return a;
  };
  const paint = () => {
    hidePreview();
    const rows = data.filter(p => p.username.toLowerCase().includes(st.q.toLowerCase()) && (!st.rank || p.role === st.rank));
    rows.sort({ name: (a, b) => a.username.localeCompare(b.username), xp: (a, b) => b.xp - a.xp, neu: (a, b) => new Date(b.created_at) - new Date(a.created_at) }[st.sort]);
    grid.replaceChildren(...rows.map(card));
  };
  const q = input("", v => { st.q = v; paint(); }); q.placeholder = "Suchen …";
  const topQ = h("div"); topQuizzesEl().then(el => topQ.replaceChildren(el)).catch(() => {});
  const xpTop = [...data].sort((a, b) => b.xp - a.xp).slice(0, 5);
  const xpPanel = h("section", "panel", h("h3", "", "XP-Rangliste"), h("div", "toplist", ...xpTop.map((p, i) => {
    const av = h("div", "mini"); setAvatar(av, p.avatar, p.username, p.avatar_color, p.avatar_fx);
    const a = link("#/u/" + p.id, "", "trow");
    a.append(i < 3 ? svgEl("troph", "medal " + ["g", "s", "b"][i]) : h("span", "medal n", String(i + 1)), av, h("div", "tt", h("b", "", p.username), h("small", "", "LVL " + level(p.xp) + " · " + p.xp + " XP")));
    return a;
  })));
  pane.replaceChildren(h("div", "two", topQ, xpPanel), h("div", "toolbar", q,
    select([["name", "Name A–Z"], ["xp", "Meiste XP"], ["neu", "Neueste zuerst"]], "name", v => { st.sort = v; paint(); }),
    select([["", "Alle Rollen"], ["mitglied", "Mitschüler"], ["stammgast", "Stammgäste"], ["moderator", "Moderatoren"], ["admin", "Admins"]], "", v => { st.rank = v; paint(); })), grid);
  paint();
}

function profilPage(id) {
  const el = shell({ logo: "ideen", title: "Profil" }, h("p", "muted", "Lädt …"));
  db.rpc("get_profile", { p_user: id }).then(({ data: p, error }) => {
    if (error || !p) return el.replaceChildren(h("p", "muted", error ? error.message : "Profil nicht gefunden."), link("#/", "Zum Dashboard", "inl"));
    const av = h("div", "avatar xl"); setAvatar(av, p.avatar, p.username, p.avatar_color, p.avatar_fx);
    const contact = (label, href, adminOnly) => {
      const a = link(href, label, "btn ghost"); a.target = "_blank"; a.rel = "noopener";
      return adminOnly ? h("span", "cwrap", a, h("small", "muted", " nur für Admins sichtbar")) : a;
    };
    const cs = [];
    if (p.phone) cs.push(contact("WhatsApp", "https://wa.me/" + p.phone.replace(/\D/g, ""), p.phone_vis === "admin"));
    if (p.email) cs.push(contact("E-Mail", "mailto:" + p.email, p.email_vis === "admin"));
    el.replaceChildren(h("div", "hero", av, h("div", "hinfo", h("h2", "pname", p.username),
      h("div", "", h("span", "pill", RANK[p.role]), " ", h("span", "lv", "LVL " + level(p.xp))), xpBar(p.xp),
      h("small", "muted", (p.xp % 100) + " / 100 XP bis LVL " + (level(p.xp) + 1)), ...(p.badges && p.badges.length ? [h("div", "bdgs", ...p.badges.map(badgeMini))] : []))),
      ...(p.motto ? [h("blockquote", "", p.motto)] : []),
      h("div", "facts", h("div", "", h("small", "", "XP"), h("b", "", String(p.xp))), h("div", "", h("small", "", "Level"), h("b", "", String(level(p.xp)))), h("div", "", h("small", "", "Dabei seit"), h("b", "", dateDe(p.created_at)))),
      ...(cs.length ? [h("h3", "", "Kontakt"), h("div", "cbtns", ...cs)] : []),
      ...(p.id === ME.id ? [btn("Profil bearbeiten", () => document.getElementById("pencil").click())] : []));
  });
  return el;
}
