// Quiz-Editor: Einstellungen, Designs und sieben Fragetypen
const KINDS = [["single", "Einfachauswahl"], ["tf", "Wahr oder Falsch"], ["multi", "Mehrfachauswahl"], ["order", "Reihenfolge"], ["match", "Zuordnen"], ["free", "Freitext"], ["number", "Zahl"]];
const LOOKS = [["standard", "Standard"], ["arcade", "Arcade (bunte Kacheln)"], ["terminal", "Terminal"], ["karte", "Karte"]];
function blankQ(k) {
  return { kind: k, q: "", correct: 0, explanation: "",
    options: k === "tf" ? ["Wahr", "Falsch"] : k === "match" || k === "order" ? ["", ""] : k === "single" || k === "multi" ? ["", "", "", ""] : [],
    key: k === "multi" ? [] : k === "match" ? ["", ""] : k === "free" ? [""] : k === "number" ? { value: "", tol: 0 } : null };
}
const delRow = (arr, i, paint) => btn("✕", () => { arr.splice(i, 1); paint(); }, "ghost sm");

function kindEditor(q, repaint, staff) {
  const box = h("div"), k = q.kind;
  if (k === "single" || k === "tf") {
    q.options.forEach((o, n) => {
      const r = h("input"); r.type = "radio"; r.name = "r" + Math.random(); r.checked = q.correct === n; r.title = "richtige Antwort"; r.onchange = () => q.correct = n;
      box.append(h("div", "orow", r, k === "tf" ? h("span", "", o) : input(o, v => q.options[n] = v), k === "single" && q.options.length > 2 ? btn("✕", () => { q.options.splice(n, 1); q.correct = q.correct === n ? 0 : q.correct > n ? q.correct - 1 : q.correct; repaint(); }, "ghost sm") : ""));
    });
    if (k === "single") box.append(btn("+ Antwort", () => { if (q.options.length < 6) { q.options.push(""); repaint(); } }, "ghost sm"));
  } else if (k === "multi") {
    q.options.forEach((o, n) => {
      const c = h("input"); c.type = "checkbox"; c.checked = q.key.includes(n); c.title = "richtig"; c.onchange = () => { q.key = c.checked ? [...new Set([...q.key, n])] : q.key.filter(x => x !== n); };
      box.append(h("div", "orow", c, input(o, v => q.options[n] = v), q.options.length > 2 ? btn("✕", () => { q.options.splice(n, 1); q.key = q.key.filter(x => x !== n).map(x => x > n ? x - 1 : x); repaint(); }, "ghost sm") : ""));
    });
    box.append(btn("+ Antwort", () => { if (q.options.length < 6) { q.options.push(""); repaint(); } }, "ghost sm"));
  } else if (k === "order") {
    q.options.forEach((o, n) => box.append(h("div", "orow", h("span", "muted", (n + 1) + "."), input(o, v => q.options[n] = v), btn("↑", () => { move(q.options, n, -1); repaint(); }, "ghost sm"), btn("↓", () => { move(q.options, n, 1); repaint(); }, "ghost sm"),
      q.options.length > 2 ? delRow(q.options, n, repaint) : "")));
    box.append(h("p", "muted", "Trage die Einträge in der richtigen Reihenfolge ein. Beim Spielen werden sie gemischt."), btn("+ Eintrag", () => { if (q.options.length < 8) { q.options.push(""); repaint(); } }, "ghost sm"));
  } else if (k === "match") {
    q.options.forEach((o, n) => box.append(h("div", "orow", input(o, v => q.options[n] = v), h("span", "muted", "→"), input(q.key[n], v => q.key[n] = v),
      q.options.length > 2 ? btn("✕", () => { q.options.splice(n, 1); q.key.splice(n, 1); repaint(); }, "ghost sm") : "")));
    box.append(btn("+ Paar", () => { if (q.options.length < 6) { q.options.push(""); q.key.push(""); repaint(); } }, "ghost sm"));
  } else if (k === "free") {
    q.key.forEach((a, n) => box.append(h("div", "orow", input(a, v => q.key[n] = v), q.key.length > 1 ? delRow(q.key, n, repaint) : "")));
    box.append(h("p", "muted", "Groß- und Kleinschreibung spielt keine Rolle. Du kannst mehrere richtige Schreibweisen angeben."), btn("+ Weitere richtige Antwort", () => { q.key.push(""); repaint(); }, "ghost sm"));
  } else if (k === "number") {
    box.append(field("Richtige Zahl", input(q.key.value, v => q.key.value = v, "number")), field("Toleranz (± wie viel ist noch richtig)", input(q.key.tol, v => q.key.tol = v, "number")), field("Einheit (optional)", input(q.extra.unit || "", v => q.extra.unit = v)));
  }
  return box;
}

async function editQuiz(box, slug, isNew, newTitle, mine) {
  let title = newTitle || "", Q = [], S = { look: "standard", shuffleQ: false, shuffleA: false, explain: true, timer: 0, intro: "", outro: "" };
  const staff = !mine;
  if (!isNew) {
    const [{ data: z }, { data: qs, error }] = await Promise.all([db.from("quizzes").select("title, settings").eq("slug", slug).single(),
      db.from("quiz_questions").select("id, q, kind, options, correct, key, extra, explanation").eq("quiz_slug", slug).order("position")]);
    if (error) return say(error.message);
    title = z.title; S = { ...S, ...(z.settings || {}) };
    Q = qs.map(x => ({ ...x, extra: x.extra || {}, key: x.key ?? blankQ(x.kind).key }));
  } else Q = [blankQ("single")];
  Q.forEach(q => q.extra = q.extra || {});
  const list = h("div"), paint = () => list.replaceChildren(...Q.map(card));
  const card = (q, qi) => {
    const kindSel = select(KINDS, q.kind, v => { const keep = { q: q.q, explanation: q.explanation, extra: q.extra }; Object.keys(q).forEach(x => { if (x !== "id") delete q[x]; }); Object.assign(q, blankQ(v), keep); paint(); });
    const c = h("div", "bcard", head("Frage " + (qi + 1), Q, qi, paint), field("Fragetyp", kindSel), field("Frage", input(q.q, v => q.q = v)), kindEditor(q, paint, staff));
    const extra = h("div", "qextra", field("Zeitlimit in Sekunden (0 = Quiz-Standard)", input(q.extra.time || 0, v => q.extra.time = +v, "number")),
      field("Punkte-Gewicht", select([["1", "Normal (×1)"], ["2", "Doppelt (×2)"], ["3", "Dreifach (×3)"]], String(q.extra.points || 1), v => q.extra.points = +v)));
    c.append(extra);
    if (staff) {
      const st = h("small", "muted", q.extra.image ? "Bild hinterlegt." : ""), f = fileInput("image/jpeg,image/png,image/gif,image/webp");
      f.onchange = async () => { const file = f.files[0]; if (!file) return; st.textContent = "Lade hoch …"; try { q.extra.image = await uploadMedia(await shrink(file), "bilder"); st.textContent = "Hochgeladen."; } catch (e) { st.textContent = e.message || String(e); } };
      c.append(field("Bild zur Frage (optional)", f), st, ...(q.extra.image ? [btn("Bild entfernen", () => { delete q.extra.image; paint(); }, "ghost sm")] : []));
    }
    c.append(field("Erklärung (nach der Antwort sichtbar)", input(q.explanation, v => q.explanation = v)));
    return c;
  };
  paint();
  const settings = h("div", "bcard", h("b", "", "Quiz-Einstellungen"), sel("Design", LOOKS, S, "look", "standard"),
    field("Standard-Zeitlimit pro Frage in Sekunden (0 = kein Limit)", input(S.timer || 0, v => S.timer = +v, "number")),
    check("Fragen mischen", S.shuffleQ, v => S.shuffleQ = v), check("Antworten mischen (bei Einfachauswahl)", S.shuffleA, v => S.shuffleA = v), check("Erklärung nach jeder Frage zeigen", S.explain !== false, v => S.explain = v),
    field("Einleitung (optional)", area(S.intro, v => S.intro = v)), field("Abschlusstext (optional)", area(S.outro, v => S.outro = v)));
  box.replaceChildren(btn("← Zurück", mine ? loadCenter : adminOpen, "ghost"), h("h3", "", mine ? "" : slug), field("Titel", input(title, v => title = v)), settings, list,
    h("div", "addrow", ...[["+ Frage", "single"]].map(([t, k]) => btn(t, () => { Q.push(blankQ(newKind.value)); paint(); }, "ghost")), (window.newKind = select(KINDS, "single", () => {}))),
    btn("Speichern", async () => {
      const bad = Q.findIndex(x => !x.q.trim() || (["single", "multi", "order", "match", "tf"].includes(x.kind) && x.options.some(o => !String(o).trim())) || (x.kind === "match" && x.key.some(r => !String(r).trim())) || (x.kind === "free" && x.key.some(r => !String(r).trim())) || (x.kind === "number" && (x.key.value === "" || x.key.value == null)));
      if (bad >= 0) return say("Bitte Frage " + (bad + 1) + " vollständig ausfüllen.");
      const payload = Q.map(x => ({ id: x.id || "", kind: x.kind, q: x.q.trim(), options: x.options.map(o => String(o).trim()), correct: x.correct || 0,
        key: x.kind === "free" ? x.key.map(a => String(a).trim()) : x.kind === "match" ? x.key.map(a => String(a).trim()) : x.kind === "number" ? { value: +x.key.value, tol: +x.key.tol || 0 } : x.kind === "multi" ? x.key : null,
        extra: { ...(x.extra.image ? { image: x.extra.image } : {}), ...(+x.extra.time > 0 ? { time: +x.extra.time } : {}), ...(+x.extra.points > 1 ? { points: +x.extra.points } : {}), ...(x.extra.unit ? { unit: x.extra.unit } : {}) },
        explanation: x.explanation || "" }));
      const { data: ns, error } = await db.rpc(mine ? "save_my_quiz" : "save_quiz", { p_slug: slug, p_title: title, p_questions: payload, p_settings: S });
      say(error ? error.message : "Quiz gespeichert."); if (!error && isNew) editQuiz(box, (typeof ns === "string" && ns) || slug, false, "", mine);
    }));
}
