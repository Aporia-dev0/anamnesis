// Quiz spielen und Live-Auswertung (Daten aus Supabase)
let pollTimer = null;
const stopPoll = () => clearInterval(pollTimer);
const guestId = () => {
  try {
    let g = localStorage.getItem("anamnesis_guest");
    if (!g) { g = "g" + crypto.randomUUID().replace(/-/g, ""); localStorage.setItem("anamnesis_guest", g); }
    return g;
  } catch { return "g" + Math.random().toString(36).slice(2, 12) + Date.now(); }
};

function quizPlay(slug) {
  const box = h("div", "", h("p", "muted", "Lädt …"));
  box.dataset.radar = "Quiz";
  let data, i = 0, score = 0;
  const ask = () => {
    const qs = data.questions;
    if (!qs.length) return box.replaceChildren(h("p", "muted", "Dieses Quiz hat noch keine Fragen."));
    if (i >= qs.length) {
      return box.replaceChildren(h("h2", "", score + " von " + qs.length + " richtig"),
        h("p", "muted", score === qs.length ? "Perfekt!" : score >= qs.length * 0.7 ? "Stark, fast alles gewusst." : "Schau noch einmal in die Skripte."),
        btn("Nochmal üben", () => { i = 0; score = 0; ask(); }), link("#/quiz/" + slug + "/ergebnis", "Live-Ergebnisse", "btn ghost"));
    }
    const q = qs[i], fb = h("div", "fb"), opts = h("div", "opts");
    q.options.forEach((t, k) => opts.append(btn(t, async () => {
      [...opts.children].forEach(b => b.disabled = true);
      const { data: r, error } = await db.rpc("submit_answer", { p_question: q.id, p_choice: k, p_guest: window.ME ? null : guestId() });
      if (error) return fb.append(h("p", "", "Fehler: " + error.message));
      [...opts.children].forEach((b, n) => b.classList.add(n === r.correct ? "right" : n === k ? "wrong" : "dim"));
      if (r.right) score++;
      announce(r);
      fb.append(h("p", "", (r.right ? "Richtig. " : "Leider falsch. ") + r.explanation),
        btn(i === qs.length - 1 ? "Ergebnis" : "Weiter", () => { i++; ask(); }));
    }, "opt")));
    box.replaceChildren(h("p", "muted", "Frage " + (i + 1) + " von " + qs.length), h("h2", "", q.q), opts, fb);
  };
  db.rpc("get_quiz", { p_slug: slug }).then(({ data: d, error }) => {
    if (error || !d) return box.replaceChildren(h("p", "", "Quiz nicht gefunden."));
    data = d;
    box.dataset.radar = "Quiz (" + d.title + ")";
    const hint = window.ME ? "" : "Als Gast zählst du in der Auswertung mit, aber nicht im Ranking.";
    box.before(h("h3", "", d.title), ...(window.ME ? [] : [h("p", "muted", hint, " ", link("#/", "Anmelden", "inl"))]));
    ask();
  });
  return box;
}

function quizResults(slug) {
  const box = h("div", "res");
  box.dataset.radar = "Live-Auswertung";
  const paint = d => {
    const rank = h("ol", "rank", ...d.ranking.map(r => {
      const av = h("div", "mini");
      setAvatar(av, r.avatar, r.username, r.avatar_color, r.avatar_fx);
      return h("li", "", av, h("span", "", r.username), h("b", "", r.score + "/" + r.answered));
    }));
    const qs = d.questions.map(q => {
      const total = q.counts.reduce((a, b) => a + b, 0) || 1;
      return h("div", "rq", h("h4", "", q.q), ...q.options.map((o, k) => h("div", "bar-row" + (k === q.correct ? " right" : ""),
        h("span", "", o), h("div", "bar", Object.assign(h("i"), { style: "width:" + Math.round((q.counts[k] / total) * 100) + "%" })), h("b", "", String(q.counts[k])))));
    });
    box.replaceChildren(h("h3", "", d.title), h("p", "muted", d.participants + " Teilnehmende"),
      h("h3", "", "Ranking"), d.ranking.length ? rank : h("p", "muted", "Noch niemand angemeldet dabei."), h("h3", "", "Antworten"), ...qs);
  };
  const load = async () => {
    if (!box.isConnected && box.dataset.seen) return stopPoll();
    if (box.isConnected) box.dataset.seen = "1";
    const { data, error } = await db.rpc("quiz_results", { p_slug: slug });
    if (error || !data) return box.replaceChildren(h("p", "", "Keine Daten gefunden."));
    paint(data);
  };
  stopPoll();
  load();
  pollTimer = setInterval(load, 3000);
  return box;
}

function quizPage(slug, results) {
  return results
    ? shell({ logo: "quiz", title: "Live-Ergebnisse" }, quizResults(slug), link("#/quiz/" + slug, "Zum Quiz", "btn ghost"), ...qrBlock("#/quiz/" + slug))
    : shell({ logo: "quiz", title: "Quiz" }, quizPlay(slug), ...qrBlock("#/quiz/" + slug));
}
