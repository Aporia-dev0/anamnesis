// Nachrichten an Mitglieder senden (nur Admins)
async function sendMessage(scope, users, title, body, link) {
  const { data, error } = await db.rpc("admin_send_message", { p_scope: scope, p_users: users, p_title: title, p_body: body, p_link: link || null });
  return { n: data, error };
}
function msgDialog(users) {
  let title = "", body = "", lnk = "";
  const err = h("p", "ban");
  dlg("Nachricht an " + users.map(u => u.username).join(", ").slice(0, 60), h("div", "", field("Betreff", input(title, v => title = v)), field("Nachricht", area(body, v => body = v)), field("Link (optional, #… oder https://…)", input(lnk, v => lnk = v)), err),
    async () => { const r = await sendMessage("selected", users.map(u => u.id), title, body, lnk); if (r.error) { err.textContent = r.error.message; return false; } say("Nachricht an " + r.n + " Person(en) gesendet."); });
}
async function tabNachrichten(box) {
  const { data, error } = await db.from("profiles").select("id, username, role").order("username");
  if (error) return say(error.message);
  const st = { scope: "members", sel: new Set(), q: "" }; let title = "", body = "", lnk = "";
  const members = data.filter(u => u.role !== "neuling").length, listBox = h("div", "msgusers"), cnt = h("small", "muted");
  const num = () => st.scope === "members" ? members : st.scope === "everyone" ? data.length : st.sel.size;
  const upd = () => { cnt.textContent = "Empfänger: " + num(); };
  const paintList = () => { const shown = data.filter(u => u.username.toLowerCase().includes(st.q.toLowerCase())); listBox.replaceChildren(...shown.map(u => check(u.username + " (" + RANK[u.role] + ")", st.sel.has(u.id), on => { on ? st.sel.add(u.id) : st.sel.delete(u.id); upd(); })));
    return shown; };
  const pick = h("div", "msgpick", h("input"), h("div", "", btn("Alle sichtbaren", () => { paintList().forEach(u => st.sel.add(u.id)); paintList(); upd(); }, "ghost sm"), btn("Keine", () => { st.sel.clear(); paintList(); upd(); }, "ghost sm")), listBox);
  const search = pick.querySelector("input"); search.placeholder = "Person suchen …"; search.oninput = () => { st.q = search.value; paintList(); };
  pick.hidden = true; paintList(); upd();
  const err = h("p", "ban");
  box.replaceChildren(h("h3", "", "Nachricht senden"), field("Betreff", input(title, v => title = v)), field("Nachricht", area(body, v => body = v)), field("Link (optional, #… oder https://…)", input(lnk, v => lnk = v)),
    field("Empfänger", select([["members", "Alle Mitglieder (freigeschaltet)"], ["everyone", "Alle, auch Neulinge"], ["selected", "Ausgewählte Personen"]], st.scope, v => { st.scope = v; pick.hidden = v !== "selected"; upd(); })), pick, cnt, err,
    btn("Senden", async () => {
      err.textContent = "";
      if (!num()) return err.textContent = "Bitte mindestens einen Empfänger wählen.";
      if (!confirm("Nachricht an " + num() + " Person(en) senden?")) return;
      const r = await sendMessage(st.scope, [...st.sel], title, body, lnk);
      if (r.error) return err.textContent = r.error.message;
      say("Nachricht an " + r.n + " Person(en) gesendet."); tabNachrichten(box);
    }));
}
