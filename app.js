const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
const say = text => $("msg").textContent = text;
const RANK = { neuling: "Neuling", mitglied: "Mitschüler", stammgast: "Stammgast", moderator: "Moderator", admin: "Admin" };
const PAGES = [
  { slug: "quiz", title: "Live-Quiz", logo: "quiz", desc: "Mitmachen per QR-Code" },
  { slug: "skripte", title: "Skripte", logo: "skripte", desc: "Zusatzwissen zu Vorträgen" },
  { slug: "archiv", title: "Archiv", logo: "archiv", desc: "Wissensdatenbank" },
  { slug: "forum", title: "Forum", logo: "forum", desc: "Fragen und Austausch" },
  { slug: "blog", title: "Blog", logo: "blog", desc: "Beiträge von Mitschülern" },
  { slug: "trophaeen", title: "Trophäen", logo: "troph", desc: "Badges und Rangliste" },
  { slug: "ideen", title: "Ideenlabor", logo: "ideen", desc: "Konzepte und Experimente" }
];
const svgEl = (logo, cls) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("class", cls);
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", "#l-" + logo);
  s.append(u);
  return s;
};
const pageTitle = (p, tag = "h2") => {
  const h = document.createElement(tag);
  h.className = "pt";
  h.append(svgEl(p.logo, "plogo"), p.title);
  return h;
};
let timer, isStaff = false;

function renderTiles() {
  $("tiles").replaceChildren(...PAGES.map(p => {
    const a = document.createElement("a");
    a.className = "tile";
    a.href = "#" + p.slug;
    const soon = document.createElement("span");
    soon.className = "soon";
    soon.textContent = "BALD";
    const d = document.createElement("p");
    d.textContent = p.desc;
    a.append(soon, pageTitle(p, "div"), d);
    return a;
  }));
  $("badges").replaceChildren(...["quiz", "troph", "forum", "blog", "archiv", "skripte"].map(l => {
    const b = document.createElement("div");
    b.className = "badge";
    b.append(svgEl(l, "l"));
    return b;
  }));
}

async function renderRecent() {
  const { data } = await db.from("site_pages").select("slug, updated_at").order("updated_at", { ascending: false }).limit(5);
  const rows = (data && data.length ? data : PAGES.slice(0, 5)).map(r => ({
    page: PAGES.find(p => p.slug === r.slug) || PAGES[0], date: r.updated_at
  }));
  $("slides").replaceChildren(...rows.map(({ page, date }) => {
    const d = document.createElement("div");
    d.className = "slide";
    const bg = svgEl(page.logo, "bg");
    const b = document.createElement("b");
    b.textContent = page.title;
    const s = document.createElement("small");
    s.textContent = date ? "geändert am " + new Date(date).toLocaleDateString("de-DE") : "in Planung";
    d.append(bg, b, s);
    return d;
  }));
  $("dots").replaceChildren(...rows.map(() => document.createElement("i")));
  let i = 0;
  const show = n => {
    i = n;
    [...$("slides").children].forEach((e, k) => e.classList.toggle("on", k === n));
    [...$("dots").children].forEach((e, k) => e.classList.toggle("on", k === n));
  };
  clearInterval(timer);
  show(0);
  timer = setInterval(() => show((i + 1) % rows.length), 4500);
}

async function render() {
  const { data: { session } } = await db.auth.getSession();
  $("auth").hidden = !!session;
  $("logout").hidden = !session;
  $("userview").hidden = !session;
  $("adminview").hidden = true;
  $("switch").hidden = true;
  $("switch").classList.remove("admin");
  if (!session) return;
  const { data: me, error } = await db.from("profiles").select("username, role, avatar, motto").eq("id", session.user.id).single();
  if (error) return say("Profil konnte nicht geladen werden: " + error.message);
  $("name").textContent = me.username;
  setAvatar($("avatar"), me.avatar, me.username);
  $("motto").textContent = me.motto || "";
  window.ME = { id: session.user.id, ...me };
  $("rank").textContent = RANK[me.role];
  $("since").textContent = new Date(session.user.created_at).toLocaleDateString("de-DE");
  $("unlock").hidden = me.role !== "neuling";
  isStaff = me.role === "admin" || me.role === "moderator";
  $("switch").hidden = !isStaff;
  renderTiles();
  renderRecent();
}

async function loadCodes() {
  const { data, error } = await db.from("invite_codes").select("code").is("used_by", null);
  if (error) return say(error.message);
  $("codes").replaceChildren(...data.map(row => {
    const li = document.createElement("li");
    li.textContent = row.code;
    return li;
  }));
}

$("switch").onclick = () => {
  const toAdmin = $("userview").hidden === false;
  $("userview").hidden = toAdmin;
  $("adminview").hidden = !toAdmin;
  $("switch").classList.toggle("admin", toAdmin);
  if (toAdmin) {
    $("admintitle").replaceChildren(svgEl("admin", "plogo"), "Kontrollraum");
    loadCodes();
  }
};
$("login").onclick = async () => {
  const { error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  say(error ? "Anmeldung fehlgeschlagen: " + error.message : "");
  render();
};
$("register").onclick = async () => {
  const username = $("username").value.trim();
  if (username.length < 3) return say("Der Benutzername braucht mindestens 3 Zeichen.");
  const { error } = await db.auth.signUp({ email: $("email").value, password: $("password").value, options: { data: { username } } });
  say(error ? "Konto nicht erstellt (Name vielleicht vergeben): " + error.message : "Konto erstellt.");
  render();
};
$("redeem").onclick = async () => {
  const { data, error } = await db.rpc("redeem_code", { input: $("code").value.trim() });
  say(error ? error.message : data ? "Freigeschaltet." : "Dieser Code ist ungültig oder schon benutzt.");
  render();
};
$("newcode").onclick = async () => {
  const { error } = await db.rpc("create_code");
  say(error ? error.message : "Neuer Code erzeugt.");
  loadCodes();
};
$("logout").onclick = async () => { await db.auth.signOut(); say(""); render(); };
render();
