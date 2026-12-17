const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
const say = text => $("msg").textContent = text;
const ranks = { neuling: "Neuling (noch nicht freigeschaltet)", mitglied: "Mitglied",
  stammgast: "Stammgast", moderator: "Moderator", admin: "Admin" };

async function render() {
  const { data: { session } } = await db.auth.getSession();
  $("auth").hidden = !!session;
  $("home").hidden = !session;
  $("control").hidden = true;
  if (!session) return;
  const { data: me, error } = await db.from("profiles").select("username, role").eq("id", session.user.id).single();
  if (error) return say("Profil konnte nicht geladen werden: " + error.message);
  $("greeting").textContent = "Willkommen, " + me.username;
  $("rank").textContent = "Rang: " + ranks[me.role];
  $("unlock").hidden = me.role !== "neuling";
  if (me.role === "admin" || me.role === "moderator") {
    $("control").hidden = false;
    loadCodes();
  }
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

$("login").onclick = async () => {
  const { error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  say(error ? "Anmeldung fehlgeschlagen: " + error.message : "");
  render();
};
$("register").onclick = async () => {
  const username = $("username").value.trim();
  if (username.length < 3) return say("Der Benutzername braucht mindestens 3 Zeichen.");
  const { error } = await db.auth.signUp({ email: $("email").value, password: $("password").value,
    options: { data: { username } } });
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
